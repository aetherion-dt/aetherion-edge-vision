"""Offline integration check: break a loopback MJPEG stream ten times."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
FRAME = (ROOT / 'media/berlin.jpg').read_bytes()
disconnected = []
connections = []


class Fixture(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        flaky = self.path == '/flaky'
        if flaky:
            connections.append(time.monotonic())
        self.send_response(200)
        self.send_header('Content-Type', 'multipart/x-mixed-replace; boundary=frame')
        self.end_headers()
        try:
            for _ in range(10 if flaky and len(connections) <= 10 else 1800):
                self.wfile.write(b'--frame\r\nContent-Type: image/jpeg\r\nContent-Length: '
                                 + str(len(FRAME)).encode() + b'\r\n\r\n' + FRAME + b'\r\n')
                time.sleep(.1)
            if flaky:
                disconnected.append(time.monotonic())
        except (BrokenPipeError, ConnectionResetError):
            pass


def check():
    with tempfile.TemporaryDirectory() as tmp, ThreadingHTTPServer(('127.0.0.1', 0), Fixture) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = 'http://127.0.0.1:' + str(server.server_port)
        folder = Path(tmp)
        for filename in ['edge.py', 'capture_tools.py', 'journal.py','operations.py']:
            shutil.copy(ROOT / filename, folder)
        env = os.environ.copy()
        env['PYTHONPATH'] = str(ROOT)
        env.setdefault('XDG_CACHE_HOME', str(ROOT / 'work/cache'))
        proc = subprocess.Popen([sys.executable, 'edge.py', url+'/flaky', url+'/steady'],
                                cwd=tmp, env=env, stdout=subprocess.DEVNULL)
        try:
            delays = []
            end = time.monotonic()+150
            while time.monotonic() < end:
                if proc.poll() is not None:
                    raise RuntimeError('Edge worker exited. Check port 8765.')
                time.sleep(.1)
                try:
                    with urlopen('http://127.0.0.1:8765/api/state', timeout=2) as response:
                        state = json.load(response)
                except OSError:
                    continue
                first, other = state['channels']['1'], state['channels']['2']
                if first['status'] == 'running' and first['retries'] == len(delays)+1:
                    assert other['status'] == 'running' and state['now']-other['updated'] < 2
                    delays.append(round(time.monotonic()-disconnected[len(delays)], 3))
                    if len(delays) == 10:
                        break
            assert len(delays) == 10 and max(delays) < 60, delays
            assert not list((folder/'work/evidence').iterdir())
            print(json.dumps({'fixture':'loopback-mjpeg', 'recovery_seconds':delays}))
        finally:
            proc.terminate()
            proc.wait(timeout=10)
            server.shutdown()


if __name__ == '__main__':
    check()
