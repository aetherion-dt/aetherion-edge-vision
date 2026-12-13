"""Local multi-source pose service. Raw frames never leave the capture worker."""
import argparse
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
    while True:
        video = cv2.VideoCapture(int(source) if source.isdecimal() else source)
        previous = set()
        started = time.monotonic()
        frames = 0
        history = deque()
        while video.isOpened():
            ok, image = video.read()
            if not ok:
                break
            points, scores = detector(image)
            h, w = image.shape[:2]
            poses = []
            flags = set()
            boxes = [box for model in models for box in model(image)]
            flags.update(box[0] for box in boxes)
            stamp = time.monotonic() if live else frames / max(video.get(cv2.CAP_PROP_FPS), 1)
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
        with lock:
            channels[index] = dict(status="reconnecting" if live else "ended", poses=[], flags=[])
        if not live:
            return
        time.sleep(3)


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") not in ("127.0.0.1:8765", "localhost:8765"):
            return self.send_error(403)
        if self.path == "/":
            data = (ROOT / "live.html").read_bytes()
            mime = "text/html; charset=utf-8"
        elif self.path == "/api/state":
            with lock:
                data = json.dumps(dict(channels=channels, events=list(events))).encode()
            mime = "application/json"
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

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
    models = []
    if args.models:
        for name, classes in [("ppe",[2]), ("fire",[0]), ("vehicle",[2,3,5,7])]:
            models.append(Detector(args.models / (name+".onnx"), classes, .35))
    for i, value in enumerate(args.sources, 1):
        source = getpass("Stream URL: ") if value == "@" else value
        channels[i] = dict(status="loading", poses=[], flags=[])
        detector = Body(mode="lightweight", backend="onnxruntime", device="cpu")
        threading.Thread(target=capture, args=(i,source,detector,models), daemon=True).start()
    print("http://127.0.0.1:8765/", flush=True)
    server.serve_forever()
