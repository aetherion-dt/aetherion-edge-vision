"""Local multi-source pose service. Raw frames never leave the capture worker."""
import argparse
from uuid import uuid4
from urllib.parse import parse_qs, urlsplit
from journal import Journal, digest
import json
import os
import threading
import time
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import cv2
import numpy as np
from rtmlib import Body
from research.detect import Detector

ROOT = Path(__file__).resolve().parent
os.environ.setdefault("XDG_CACHE_HOME", str(ROOT / "work/cache"))
lock = threading.Lock()
channels = {}
events = deque(maxlen=200)


def capture(index, source, detector, models):
    live = source.isdecimal() or source.startswith(("rtsp://", "https://", "http://"))
    key = uuid4().hex if live else digest(source)
    origin = time.monotonic()
    while True:
        video = cv2.VideoCapture(int(source) if source.isdecimal() else source)
        previous = set()
        active = {}
        last = 0
        started = time.monotonic()
        frames = 0
        history = deque()
        while video.isOpened():
            ok, image = video.read()
            if not ok:
                break
            received = time.time()
            points, scores = detector(image)
            h, w = image.shape[:2]
            poses = []
            flags = set()
            boxes = [box for model in models for box in model(image)]
            flags.update(box[0] for box in boxes)
            stamp = time.monotonic()-origin if live else frames / max(video.get(cv2.CAP_PROP_FPS), 1)
            if len(points) != 1 or min(scores[0][[5,6,11,12]]) < .35:
                history.clear()
            for body, confidence in zip(points, scores):
                coords = np.column_stack((body[:, 0]/w, body[:, 1]/h, confidence))
                if not np.isfinite(coords).all() or min(confidence[11:13]) < .35:
                    continue
                coords[:5] = 0
                poses.append(coords.round(4).tolist())
                hip = coords[11:13, :2].mean(axis=0)
                if .3 < hip[0] < .7 and .25 < hip[1] < .85:
                    flags.add("zone")
                if min(confidence[5:7]) >= .35:
                    dx, dy = (hip - coords[5:7, :2].mean(axis=0)) * [w, h]
                    if abs(dx) > 1.75 * abs(dy):
                        flags.add("horizontal")
                    if len(points) == 1:
                        angle = np.arctan2(abs(dx), abs(dy))
                        history.append((stamp, hip[1], angle))
                        while history and history[0][0] < stamp - 1.5:
                            history.popleft()
                        recent = [a for t, _, a in history if t >= stamp - .36]
                        if (len(recent) >= 2 and all(a > 1.05 for a in recent)
                                and any(angle0 < .55 and hip[1]-y > .1 and t <= stamp-.35
                                        for t,y,angle0 in history)):
                            flags.add("fall")
            reason = ""
            if len(points) != 1:
                reason = "multiple" if len(points) else "no_pose"
            elif not np.isfinite(scores[0][[5,6,11,12]]).all() or min(scores[0][[5,6,11,12]]) < .35:
                reason = "low_confidence"
            if reason:
                flags.add("abstain")
            for label in previous - flags:
                journal.finish(active.pop(label), last)
            for label in sorted(flags - previous):
                active[label] = journal.begin(key, "stream" if live else "file", index, label,
                    frames, stamp, received, model_ids.get(label, pose_id),
                    reason if label == "abstain" else "")
            if int(last) != int(stamp):
                for uid in active.values():
                    journal.finish(uid, stamp)
            last = stamp
            frames += 1
            with lock:
                for label in sorted(flags - previous):
                    events.appendleft(dict(channel=index, time=time.time(), label=label))
                channels[index] = dict(status="running", poses=poses, boxes=boxes, flags=sorted(flags),
                                       fps=round(frames/max(.001,time.monotonic()-started),1))
            previous = flags
            if not live:
                target = frames / max(video.get(cv2.CAP_PROP_FPS), 1)
                time.sleep(max(0, target - (time.monotonic()-started)))
        video.release()
        for uid in active.values():
            journal.finish(uid, last)
        with lock:
            channels[index] = dict(status="reconnecting" if live else "ended", poses=[], flags=[])
        if not live:
            return
        time.sleep(3)


class Handler(BaseHTTPRequestHandler):
    def reply(self, data, mime="application/json"):
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        host = self.headers.get("Host")
        if (host not in ("127.0.0.1:8765", "localhost:8765") or
                self.headers.get("Origin") != "http://" + host or
                self.path != "/api/review" or self.headers.get_content_type() != "application/json"):
            return self.send_error(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 12000:
                raise ValueError()
            body = json.loads(self.rfile.read(size))
            saved = journal.review(body["id"], body["revision"], body["decision"], body["note"])
        except (ValueError, TypeError, KeyError, OverflowError):
            return self.send_error(400)
        if not saved:
            return self.send_error(409)
        self.reply(b'{"saved":true}')

    def do_GET(self):
        if self.headers.get("Host") not in ("127.0.0.1:8765", "localhost:8765"):
            return self.send_error(403)
        if self.path == "/":
            data = (ROOT / "live.html").read_bytes()
            mime = "text/html; charset=utf-8"
        elif self.path == "/journal.html":
            return self.reply((ROOT / "journal.html").read_bytes(), "text/html; charset=utf-8")
        elif urlsplit(self.path).path == "/api/events":
            query = {k:v[0] for k,v in parse_qs(urlsplit(self.path).query).items()}
            try:
                offset = max(0, int(query.get("offset",0)))
                result = journal.search(query, offset=offset)
            except (ValueError, OverflowError):
                return self.send_error(400)
            return self.reply(json.dumps(result).encode())
        elif self.path == "/api/state":
            with lock:
                data = json.dumps(dict(channels=channels, events=list(events))).encode()
            mime = "application/json"
        else:
            return self.send_error(404)
        self.reply(data, mime)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--models", type=Path, help="Directory with ppe.onnx, fire.onnx and vehicle.onnx")
    parser.add_argument("sources", nargs="+", help="USB index, video path or @ for hidden stream URL")
    args = parser.parse_args()
    if len(args.sources) > 4:
        parser.error("Choose up to four inputs")
    from getpass import getpass
    server = ThreadingHTTPServer(("127.0.0.1", 8765), Handler)
    journal = Journal(ROOT / "work/events.sqlite3")
    models, model_ids = [], {}
    if args.models:
        for name, classes in [("ppe",[2]), ("fire",[0]), ("vehicle",[2,3,5,7])]:
            labels = {"ppe":["NO-Hardhat"], "fire":["fire"],
                      "vehicle":["car","truck","bus","motorcycle"]}[name]
            model_ids.update(dict.fromkeys(labels, name+":"+digest(args.models / (name+".onnx"))))
            models.append(Detector(args.models / (name+".onnx"), classes, .35))
    for i, value in enumerate(args.sources, 1):
        source = getpass("Stream URL: ") if value == "@" else value
        channels[i] = dict(status="loading", poses=[], flags=[])
        detector = Body(mode="lightweight", backend="onnxruntime", device="cpu")
        cache = Path(os.environ["XDG_CACHE_HOME"]) / "rtmlib/hub/checkpoints"
        pose_id = "RTMPose-s+YOLOX-tiny:" + "+".join(
            digest(cache / filename) if (cache / filename).is_file() else "unverified"
            for filename in ("rtmpose-s_simcc-body7_pt-body7_420e-256x192-acd4a1ef_20230504.onnx",
                             "yolox_tiny_8xb8-300e_humanart-6f3252f9.onnx"))
        threading.Thread(target=capture, args=(i,source,detector,models), daemon=True).start()
    print("http://127.0.0.1:8765/", flush=True)
    server.serve_forever()
