"""Exercise four loopback 720p MJPEG channels. Requires a free port 8765."""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen

import cv2

ROOT = Path(__file__).resolve().parents[1]
CLIPS = ['berlin', 'fire', 'ppe', 'fall']


class Replay(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        frames = self.server.clips[self.path[1:]]
        self.send_response(200)
        self.send_header('Content-Type', 'multipart/x-mixed-replace; boundary=frame')
        self.end_headers()
        start = time.monotonic()
        i = 0
        try:
            while True:
                self.wfile.write(frames[i % len(frames)])
                i += 1
                time.sleep(max(0, start+i/10-time.monotonic()))
        except (BrokenPipeError, ConnectionResetError):
            pass


def prepare(clip):
    video = cv2.VideoCapture(str(ROOT/'media'/(clip+'.mp4')))
    frames = []
    while video.isOpened():
        ok, image = video.read()
        if not ok:
            break
        ok, jpg = cv2.imencode('.jpg', cv2.resize(image, (1280,720)), [cv2.IMWRITE_JPEG_QUALITY,75])
        if not ok:
            raise RuntimeError('JPEG failure')
        body = jpg.tobytes()
        frames.append(b'--frame\r\nContent-Type: image/jpeg\r\nContent-Length: '
                      + str(len(body)).encode()+b'\r\n\r\n'+body+b'\r\n')
        video.grab()
    video.release()
    if not frames:
        raise RuntimeError(clip)
    return frames


def check(seconds):
    with tempfile.TemporaryDirectory() as tmp, ThreadingHTTPServer(('127.0.0.1',0), Replay) as server:
        server.clips = {name: prepare(name) for name in CLIPS}
        threading.Thread(target=server.serve_forever, daemon=True).start()
        folder = Path(tmp)
        for filename in ['edge.py','capture_tools.py','journal.py','operations.py','wall.html','fall-series.js']:
            shutil.copy(ROOT/filename, folder)
        env = os.environ.copy()
        env['PYTHONPATH'] = str(ROOT)
        env.setdefault('XDG_CACHE_HOME', str(ROOT/'work/cache'))
        sources = ['http://127.0.0.1:%d/%s' % (server.server_port,c) for c in CLIPS]
        proc = subprocess.Popen([sys.executable,'edge.py',*sources], cwd=tmp,
                                env=env, stdout=subprocess.DEVNULL)
        try:
            start = None
            deadline = time.monotonic()+90
            stats = {str(i):{'samples':0,'stale':0,'age_ms':[]} for i in range(1,5)}
            while True:
                time.sleep(.5)
                if proc.poll() is not None:
                    raise RuntimeError('Worker stopped. Check port 8765.')
                if start is None and time.monotonic()>deadline:
                    raise RuntimeError('Startup timeout')
                try:
                    with urlopen('http://127.0.0.1:8765/api/state', timeout=5) as r:
                        state = json.load(r)
                except OSError:
                    if start is None:
                        continue
                    raise
                if start is None:
                    if len(state['channels']) != 4 or not all(
                            c['status']=='running' for c in state['channels'].values()):
                        continue
                    start = time.monotonic()
                for key, channel in state['channels'].items():
                    row = stats[key]
                    row['samples'] += 1
                    row['stale'] += int(channel['status']!='running' or state['now']-channel['updated']>2)
                    row['age_ms'].append(channel['ageMs'])
                    for field in ['fps','inputFps','retries','dropped']:
                        row[field] = channel[field]
                if time.monotonic()-start >= seconds:
                    break
            for row in stats.values():
                times = sorted(row.pop('age_ms'))
                row['sampled_processing_p95_ms'] = times[(95*len(times)-1)//100]
            print(json.dumps(dict(seconds=seconds, mode='pose-only', channels=stats),indent=2))
        finally:
            proc.terminate()
            proc.wait(timeout=10)
            server.shutdown()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--seconds', type=int, default=30)
    args = parser.parse_args()
    if args.seconds < 1:
        parser.error('Use at least one second')
    check(args.seconds)
