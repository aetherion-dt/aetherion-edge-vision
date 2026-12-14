"""Launch a local, public-files-only static demo. No Python dependencies."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote
import argparse, webbrowser, json

ROOT = Path(__file__).resolve().parent
PUBLIC = set(json.loads((ROOT / "public-files.json").read_text()))


def public_path(url):
    name = unquote(urlsplit(url).path).lstrip("/") or "index.html"
    if name not in PUBLIC:
        return None
    file = (ROOT / name).resolve()
    if file != ROOT / name:
        return None
    if file.parent == ROOT and (
        file.suffix in (".html", ".css", ".js") or file.name in ("visual-prompts.json", "browser-models.json", "expanded-head.json", "expanded-report.json", "gap-head.json", "gap-summary.json")
    ):
        return file
    if file.parent == ROOT / "media" and file.suffix in (".mp4", ".jpg", ".json"):
        return file
    if file.parent == ROOT / "outputs" and file.suffix == ".json":
        return file
    return None


class Handler(SimpleHTTPRequestHandler):
    def send_head(self):
        file = public_path(self.path)
        if not file or not file.is_file():
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(str(file)))
        self.send_header("Content-Length", str(file.stat().st_size))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        return file.open("rb")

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
