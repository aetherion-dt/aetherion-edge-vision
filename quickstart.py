"""Launch a local, public-files-only static demo. No Python dependencies."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer as HTTPThreads
from socketserver import TCPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote
import argparse, webbrowser, json

ROOT = Path(__file__).resolve().parent
PUBLIC = set(json.loads((ROOT / "public-files.json").read_text()))


def public_path(url):
    name = unquote(urlsplit(url).path).lstrip("/") or "index.html"
    if name in ("motion-stage/", "street/", "field-view/"):
        name += "index.html"
    if name not in PUBLIC:
        return None
    file = (ROOT / name).resolve()
    if file != ROOT / name:
        return None
    if file.parent == ROOT / "research" / "signs" and file.suffix in (".mjs", ".json", ".css", ".csv"):
        return file
    if file.parent == ROOT / "research" / "signs" / "frames" and file.suffix == ".webp":
        return file
    if name.startswith("street/") and (
        file.suffix in {".css", ".html", ".mjs", ".jpg", ".json", ".mp4"} or name == "street/data/LICENSE"
    ):
        return file
    if name.startswith("field-view/") and file.suffix in {".css", ".html", ".json", ".mjs"}:
        return file
    if name.startswith("motion-stage/") and (
        file.suffix in {".css", ".html", ".js", ".mjs", ".jpg", ".json", ".png", ".mp4", ".txt", ".wasm"}
        or file.name in {"LICENSE", "NOTICE"}
    ):
        return file
    # The allowlist is checked above. No other files in docs are served.
    if file.parent == ROOT / "docs" / "research" and file.suffix in (".pdf", ".png"):
        return file
    if name in ("crossings-core.mjs", "handling-bins.mjs", "handling-core.mjs", "handling-cases.mjs", "retry-core.mjs"):
        return file
    if file.parent == ROOT / "media" / "handling" and file.suffix == ".bin":
        return file
    if name in ("industry-evidence.mjs", "industry-range.mjs", "industry-pick.mjs", "industry-aisle.mjs", "industry-trace.mjs", "three-LICENSE.txt",
                "research/industry-events.json", "research/motion-counts.json", "docs/images/watch-share.jpg", "sitemap.xml", "media/ceiling-bridge-04.png",
                "favicon.ico", "favicon.svg", "apple-touch-icon.png"):
        return file
    if file.parent == ROOT and (
        file.suffix in (".html", ".css", ".js") or file.name in ("visual-prompts.json", "browser-models.json", "expanded-head.json", "expanded-report.json", "gap-head.json", "gap-summary.json")
    ):
        return file
    if (file.parent == ROOT / "media" / "watch" and file.suffix in (".mp4", ".jpg")
            and file.stem in {"G340", "G424", "G423", "bridge"}):
        return file
    if name in ("media/tiles/g340.png", "media/tiles/g424.png", "media/tiles/g423.png"):
        return file
    if name in ("media/offsets/a.mp4", "media/offsets/b.mp4",
                "media/field/slab.mp4", "media/field/slab.jpg"):
        return file
    if (file.parent == ROOT / "media" / "indoor" and file.suffix in (".mp4", ".jpg")
            and file.stem in {"r03", "r15", "r22", "r23", "r28", "r33"}):
        return file
    if file.parent == ROOT / "media" / "industry" and file.name in ("lift.bin", "carry.bin", "drop.bin", "bin.bin",
            "tray-0.bin", "tray-1.bin", "tray-2.bin", "tray-3.bin", "usb-pair.bin"):
        return file
    if file.parent == ROOT / "media" / "industry" and file.suffix in (".mp4", ".jpg", ".json"):
        return file
    if file.parent == ROOT / "media" / "warehouse":
        cameras = ("c00", "c03", "c16")
        if ((file.suffix in (".mp4", ".jpg") and file.stem in cameras)
                or (file.suffix == ".webp" and file.stem in {
                    f"{c}-{f}-{v}" for c in cameras for f in (75, 225) for v in (0, 1)
                })):
            return file
    if file.parent == ROOT / "media" / "previews" and file.suffix in (".mp4", ".jpg"):
        return file
    if file.parent == ROOT / "media" / "focus" and file.suffix in (".mp4", ".jpg"):
        return file
    if file.parent == ROOT / "media" and (
        file.suffix in (".mp4", ".jpg", ".json")
        or (file.name.startswith("alert-pose-") and file.suffix == ".png")
    ):
        return file
    if file.parent == ROOT / "outputs" / "pose-layers" and file.suffix == ".png":
        return file
    if file.parent == ROOT / "outputs" and file.suffix == ".json":
        return file
    return None


class ThreadingHTTPServer(HTTPThreads):
    """The local launcher uses a literal address. No reverse DNS is needed."""

    request_queue_size = 64

    def server_bind(self):
        if self.server_address[0] != "127.0.0.1":
            raise ValueError("This demo serves loopback only")
        TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address[:2]


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript",
        ".wasm": "application/wasm",
    }

    def handle(self):
        # Seeking, switching a source or closing the page can cancel an MP4
        # range request while this connection is still writing the old range.
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True

    def send_head(self):
        file = public_path(self.path)
        if not file or not file.is_file():
            self.send_error(404)
            return
        size = file.stat().st_size
        header = self.headers.get("Range", "")
        self.remaining = size
        start = 0
        if file.suffix == ".mp4" and header.startswith("bytes="):
            try:
                left, right = header[6:].split("-")
                if not left.isdecimal() or (right and not right.isdecimal()):
                    raise ValueError
                start = int(left)
                end = min(int(right), size-1) if right else size-1
                if not 0 <= start <= end:
                    raise ValueError
            except ValueError:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return None
            self.remaining = end-start+1
            self.send_response(206)
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        else:
            self.send_response(200)
        if file.suffix == ".mp4":
            self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Type", self.guess_type(str(file)))
        self.send_header("Content-Length", str(self.remaining))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        stream = file.open("rb")
        stream.seek(start)
        return stream

    def copyfile(self, source, outputfile):
        while self.remaining:
            block = source.read(min(self.remaining, 65536))
            if not block:
                break
            outputfile.write(block)
            self.remaining -= len(block)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--port", type=int, default=8787)
    cli.add_argument("--no-open", action="store_true")
    args = cli.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(url, flush=True)
        if not args.no_open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
