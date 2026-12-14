"""Local multi-source pose service. Recording and preview require independent opt-ins."""
import argparse
from capture_tools import Archive, Latest, Window
from uuid import uuid4
from urllib.parse import parse_qs, urlsplit
from journal import Journal, digest
from operations import Operations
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


previews = {}


def jpeg(image):
    h, w = image.shape[:2]
    scale = min(1, 640/max(h,w))
    small = cv2.resize(image, (max(1,round(w*scale)),max(1,round(h*scale))))
    ok, data = cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, 76])
    if not ok:
        raise ValueError("JPEG encoding failed")
    return data.tobytes()


def cleanup():
    while True:
        try:
            archive.sweep()
        except OSError:
            print("Evidence cleanup failed", flush=True)
        time.sleep(30)


def region(value):
    try:
        channel, rect = value.split(":")
        left, top, right, bottom = map(float, rect.split(","))
        if channel in ("1","2","3","4") and 0 <= left < right <= 1 and 0 <= top < bottom <= 1:
            return int(channel), (left,top,right,bottom)
    except ValueError:
        pass
    raise argparse.ArgumentTypeError("Expected channel:left,top,right,bottom within [0,1]")


def capture(index, source, detector, models):
    bounds = dict(getattr(args,"region",[])).get(index,(.3,.25,.7,.85))
    left,top,right,bottom = bounds
    live = source.isdecimal() or source.startswith(("rtsp://", "https://", "http://"))
    try:
        key = None if live else digest(source)
    except OSError:
        with lock:
            channels[index].update(status="error")
        return
    origin = time.monotonic()
    retries = 0
    while True:
        if live and not source.isdecimal():
            video = cv2.VideoCapture(source, cv2.CAP_FFMPEG, [
                cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 6000, cv2.CAP_PROP_READ_TIMEOUT_MSEC, 6000])
        else:
            video = cv2.VideoCapture(int(source) if source.isdecimal() else source)
        input_fps = video.get(cv2.CAP_PROP_FPS)
        if not np.isfinite(input_fps) or input_fps < 1:
            input_fps = 25
        feed = Latest(video) if live and video.isOpened() else None
        window = Window(archive, args.retain_hours*3600) if args.record_events else None
        last_preview = -1
        session_key = uuid4().hex if live else key
        previous = set()
        active = {}
        last = 0
        started = time.monotonic()
        frames = 0
        history = deque()
        while feed is not None or video.isOpened():
            if feed:
                packet = feed.get()
                if packet is None:
                    break
                image, received, arrival = packet
            else:
                ok, image = video.read()
                if not ok:
                    break
                received, arrival = time.time(), time.monotonic()
            points, scores = detector(image)
            h, w = image.shape[:2]
            poses = []
            flags = set()
            boxes = [box for model in models for box in model(image)]
            flags.update(box[0] for box in boxes)
            stamp = arrival-origin if live else frames / input_fps
            if len(points) != 1 or min(scores[0][[5,6,11,12]]) < .35:
                history.clear()
            for body, confidence in zip(points, scores):
                coords = np.column_stack((body[:, 0]/w, body[:, 1]/h, confidence))
                if not np.isfinite(coords).all() or min(confidence[11:13]) < .35:
                    continue
                coords[:5] = 0
                poses.append(coords.round(4).tolist())
                hip = coords[11:13, :2].mean(axis=0)
                if left < hip[0] < right and top < hip[1] < bottom:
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
                active[label] = journal.begin(session_key, "stream" if live else "file", index, label,
                    frames, stamp, received, model_ids.get(label, pose_id) + (":"+str(bounds) if label=="zone" else ""),
                    reason if label == "abstain" else "")
            if int(last) != int(stamp):
                for uid in active.values():
                    journal.finish(uid, stamp)
            encoded = None
            if args.preview and stamp-last_preview >= .099:
                encoded = jpeg(image)
                with lock:
                    previews[index] = encoded
                last_preview = stamp
            if window:
                starts = [active[k] for k in flags - previous if k in args.record_events]
                try:
                    window.push(stamp, lambda: encoded or jpeg(image), starts)
                except OSError:
                    window = None
                    print("Event recording failed on channel", index, flush=True)
            last = stamp
            frames += 1
            with lock:
                for label in sorted(flags - previous):
                    events.appendleft(dict(channel=index, time=time.time(), label=label))
                channels[index] = dict(status="running", poses=poses, boxes=boxes, flags=sorted(flags),
                                       fps=round(frames/max(.001,time.monotonic()-started),1),
                                       inputFps=round(feed.count/max(.001,time.monotonic()-started),1) if feed else round(input_fps,1),
                                       dropped=feed.dropped if feed else 0, retries=retries,
                                       ageMs=round(1000*(time.monotonic()-arrival)), updated=time.time(),
                                       recording=bool(window), width=w, height=h)
            previous = flags
            if not live:
                target = frames / input_fps
                time.sleep(max(0, target - (time.monotonic()-started)))
        if feed is None:
            video.release()
        if window:
            try:
                window.close()
            except OSError:
                print("Event recording failed on channel", index, flush=True)
        for uid in active.values():
            journal.finish(uid, last)
        with lock:
            previews.pop(index, None)
            retries += int(live)
            channels[index].update(status="reconnecting" if live else ("ended" if frames else "error"),
                                   poses=[], boxes=[], flags=[], retries=retries)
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
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            # The viewer can leave the dashboard while its last poll is in flight.
            return

    def account(self):
        user = operations.identify(self.headers.get("Authorization"))
        if not user:
            self.send_response(401)
            self.send_header("WWW-Authenticate", 'Basic realm="Local Edge"')
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
        return user

    def do_POST(self):
        host = self.headers.get("Host")
        if (host not in ("127.0.0.1:8765", "localhost:8765") or
                self.headers.get("Origin") != "http://" + host or
                self.path not in ("/api/review","/api/ack","/api/device") or self.headers.get_content_type() != "application/json"):
            return self.send_error(403)
        user = self.account()
        if not user:
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 12000:
                raise ValueError()
            body = json.loads(self.rfile.read(size))
            if self.path == "/api/device":
                operations.device(user, body["channel"], body["alias"], body["minutes"])
                saved = True
            elif self.path == "/api/ack":
                operations.acknowledge(user, body["id"])
                saved = True
            else:
                if not user.permits(operations.channel(body["id"]), "reviewer"):
                    raise PermissionError()
                saved = journal.review(body["id"], body["revision"], body["decision"], body["note"], user.name)
        except PermissionError:
            return self.send_error(403)
        except (ValueError, TypeError, KeyError, OverflowError):
            return self.send_error(400)
        if not saved:
            return self.send_error(409)
        self.reply(b'{"saved":true}')

    def do_GET(self):
        if self.headers.get("Host") not in ("127.0.0.1:8765", "localhost:8765"):
            return self.send_error(403)
        user = self.account()
        if not user:
            return
        if self.path == "/operations.html":
            return self.reply((ROOT / "operations.html").read_bytes().replace(b'<html lang="ko"', b'<html data-edge lang="ko"'), "text/html; charset=utf-8")
        if self.path == "/api/operations":
            return self.reply(json.dumps(operations.snapshot(user)).encode())
        if self.path == "/":
            data = (ROOT / "live.html").read_bytes()
            mime = "text/html; charset=utf-8"
        elif self.path == "/fall-series.js":
            return self.reply((ROOT / "fall-series.js").read_bytes(), "text/javascript")
        elif self.path == "/wall.html":
            return self.reply((ROOT / "wall.html").read_bytes().replace(b'<html lang="ko"', b'<html data-edge lang="ko"'), "text/html; charset=utf-8")
        elif self.path.startswith(("/preview/", "/evidence/")):
            if self.headers.get("Sec-Fetch-Site") != "same-origin":
                return self.send_error(403)
            token = urlsplit(self.path).path.split("/")[-1]
            if self.path.startswith("/preview/"):
                if token not in ("1","2","3","4") or not user.permits(int(token)):
                    return self.send_error(403)
                with lock:
                    data = previews.get(int(token)) if token in ("1","2","3","4") else None
                mime = "image/jpeg"
            else:
                if not user.permits(operations.channel(token), "reviewer"):
                    return self.send_error(403)
                data = archive.read(token)
                mime = "application/json"
            if not data:
                return self.send_error(404)
            return self.reply(data, mime)
        elif self.path in ("/journal.html",) or urlsplit(self.path).path == "/api/events":
            if user.role == "viewer":
                return self.send_error(403)
            if self.path == "/journal.html":
                return self.reply((ROOT / "journal.html").read_bytes(), "text/html; charset=utf-8")
            query = {k:v[0] for k,v in parse_qs(urlsplit(self.path).query).items()}
            try:
                offset = max(0, int(query.get("offset",0)))
                result = journal.search(query, offset=offset, scope=user.channels)
                for event in result["events"]:
                    event["evidence"] = bool(archive.read(event["id"], True))
            except (ValueError, OverflowError):
                return self.send_error(400)
            return self.reply(json.dumps(result).encode())
        elif self.path == "/api/state":
            with lock:
                data = json.dumps(dict(channels={i:c for i,c in channels.items() if i in user.channels}, events=[e for e in events if e["channel"] in user.channels], role=user.role, preview=args.preview, recording=args.record_events, now=time.time())).encode()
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
    parser.add_argument("--preview", action="store_true", help="Send local JPEG previews to the loopback dashboard")
    parser.add_argument("--record-events", type=lambda s:s.split(","), default=[],
                        help="Comma-separated labels to save short JPEG sequences, e.g. fall,fire")
    parser.add_argument("--retain-hours", type=int, choices=range(1,169), metavar="1-168", default=24)
    parser.add_argument("--region", type=region, action="append", default=[], help="1:0.3,0.25,0.7,0.85")
    args = parser.parse_args()
    if len(dict(args.region))!=len(args.region) or any(k>len(args.sources) for k,_ in args.region):
        parser.error("Use one region per existing channel")
    if set(args.record_events)-{"fall","fire","zone","horizontal","NO-Hardhat","car","truck","bus","motorcycle"}:
        parser.error("Unsupported event type")
    if len(args.sources) > 4:
        parser.error("Choose up to four inputs")
    from getpass import getpass
    server = ThreadingHTTPServer(("127.0.0.1", 8765), Handler)
    journal = Journal(ROOT / "work/events.sqlite3")
    operations = Operations(journal)
    archive = Archive(ROOT / "work/evidence")
    threading.Thread(target=cleanup, daemon=True).start()
    models, model_ids = [], {}
    if args.models:
        for name, classes in [("ppe",[2]), ("fire",[0]), ("vehicle",[2,3,5,7])]:
            labels = {"ppe":["NO-Hardhat"], "fire":["fire"],
                      "vehicle":["car","truck","bus","motorcycle"]}[name]
            model_ids.update(dict.fromkeys(labels, name+":"+digest(args.models / (name+".onnx"))))
            models.append(Detector(args.models / (name+".onnx"), classes, .35))
    workers = []
    for i, value in enumerate(args.sources, 1):
        source = getpass("Stream URL: ") if value == "@" else value
        channels[i] = dict(status="loading", poses=[], flags=[])
        detector = Body(mode="lightweight", backend="onnxruntime", device="cpu")
        cache = Path(os.environ["XDG_CACHE_HOME"]) / "rtmlib/hub/checkpoints"
        pose_id = "RTMPose-s+YOLOX-tiny:" + "+".join(
            digest(cache / filename) if (cache / filename).is_file() else "unverified"
            for filename in ("rtmpose-s_simcc-body7_pt-body7_420e-256x192-acd4a1ef_20230504.onnx",
                             "yolox_tiny_8xb8-300e_humanart-6f3252f9.onnx"))
        workers.append(threading.Thread(target=capture, args=(i,source,detector,models), daemon=True))
    for worker in workers:
        worker.start()
    print("http://127.0.0.1:8765/", flush=True)
    server.serve_forever()
