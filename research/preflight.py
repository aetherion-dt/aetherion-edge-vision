"""Offline startup checks, no camera or external service access."""

import json, platform, sys, threading
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from quickstart import Handler, PUBLIC, ThreadingHTTPServer


def check():
    print(platform.system(), platform.machine(), platform.python_version())
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            for name in sorted(PUBLIC):
                with urlopen(
                    f"http://127.0.0.1:{server.server_port}/" + name, timeout=10
                ) as response:
                    if (
                        int(response.headers["Content-Length"])
                        != (ROOT / name).stat().st_size
                    ):
                        raise ValueError(name)
                    if name.endswith(".json"):
                        json.load(response)
                    else:
                        while response.read(1024 * 1024):
                            pass
        finally:
            server.shutdown()
            thread.join()
    print(len(PUBLIC), "demo assets served on loopback")


if __name__ == "__main__":
    check()
