"""Bound live decoding to one waiting frame; optionally retain sampled evidence."""
import base64
import json
import os
import re
import tempfile
import threading
import time
from collections import deque
from pathlib import Path


class Latest:
    def __init__(self, video):
        self.video = video
        self.cv = threading.Condition()
        self.pending = None
        self.closed = False
        self.dropped = self.count = 0
        self.started = time.monotonic()
        threading.Thread(target=self.read, daemon=True).start()

    def read(self):
        try:
            while True:
                ok, image = self.video.read()
                if not ok:
                    break
                with self.cv:
                    if self.closed:
                        break
                    self.dropped += self.pending is not None
                    self.pending = (image, time.time(), time.monotonic())
                    self.count += 1
                    self.cv.notify()
        finally:
            with self.cv:
                self.closed = True
                self.cv.notify_all()
            self.video.release()

    def get(self):
        with self.cv:
            self.cv.wait_for(lambda: self.closed or self.pending is not None)
            item, self.pending = self.pending, None
            return item


class Archive:
    """One atomic file per event. The first line contains absolute expiry."""
    def __init__(self, folder):
        self.lock = threading.Lock()
        self.folder = Path(folder)
        self.folder.mkdir(parents=True, exist_ok=True, mode=0o700)

    def save(self, uid, frames, ttl):
        if not frames:
            return
        data = json.dumps([[round(t, 3), base64.b64encode(b).decode("ascii")]
                           for t, b in frames], separators=(",", ":")).encode()
        tmp = None
        try:
            with tempfile.NamedTemporaryFile(dir=self.folder, suffix=".part", delete=False) as f:
                tmp = Path(f.name)
                f.write(str(time.time()+ttl).encode()+b"\n"+data)
            with self.lock:
                os.replace(tmp, self.folder / (uid+".frames"))
        finally:
            if tmp:
                tmp.unlink(missing_ok=True)

    def read(self, uid, check_only=False):
        if not re.fullmatch("[a-f0-9]{64}", uid):
            return None
        p = self.folder / (uid+".frames")
        try:
            with p.open("rb") as f:
                if float(f.readline(64)) > time.time():
                    return True if check_only else f.read()
        except (FileNotFoundError, ValueError):
            return None
        return None

    def sweep(self):
        for p in self.folder.glob("*.frames"):
            with self.lock:
                if not self.read(p.stem, True):
                    p.unlink(missing_ok=True)
        for p in self.folder.glob("*.part"):
            try:
                if time.time()-p.stat().st_mtime > 600:
                    p.unlink(missing_ok=True)
            except FileNotFoundError:
                pass


class Window:
    """Sample up to 5 Hz around the start of each selected event."""
    def __init__(self, archive, ttl):
        self.archive, self.ttl = archive, ttl
        self.buffer = deque(maxlen=32)
        self.pending = {}
        self.last = -1

    def push(self, t, encode, starts):
        if t-self.last >= .199 or starts:
            self.buffer.append((t, encode()))
            self.last = t
        for uid in starts:
            self.pending[uid] = t
        for uid, start in list(self.pending.items()):
            if t >= start+3:
                self.flush(uid)

    def flush(self, uid):
        start = self.pending.pop(uid)
        frames = [(t, b) for t,b in self.buffer if start-2 <= t <= start+3]
        self.archive.save(uid, frames, self.ttl)

    def close(self):
        for uid in list(self.pending):
            self.flush(uid)
