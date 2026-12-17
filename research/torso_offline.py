"""Optional loopback-only server for the three-model torso lab.

Uses the existing offline server policy, keeping older study profiles frozen.
Only prepare is allowed to fetch assets. The benchmark photo cache is never served.
"""
import argparse
from hashlib import sha256
import io
import json
import os
from pathlib import Path
import sys
import tempfile
from urllib.parse import urlsplit
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import offline as base

LAYOUT = "97d0347370a232dc7a7757f47404efaef0eb7a0f761cd9ee0c18ed51e14558ac"
CATALOG = "6e0f72db2a038ad8548ac7d9d863bcf95d4d03d38d8cde0d3bd51c4facb4e636"


def manifest(path, pin):
    raw = (ROOT / path).read_bytes()
    if sha256(raw).hexdigest() != pin:
        raise ValueError("Unexpected asset manifest")
    return json.loads(raw)


def assets():
    catalog = manifest("browser-models.json", CATALOG)
    spec = manifest("outputs/torso-layout.json", LAYOUT)
    result = {k: v for k, v in base.plume_assets().items() if k.startswith("/plume-runtime/")}
    for key in ("fall", "multi"):
        path, digest = catalog[key]
        result["/weights/" + path] = (key + ".onnx", base.HF + path, digest)
    path, _, digest = spec["source"]
    result["/weights/" + path] = ("torso.safetensors", base.HF + path, digest)
    return result


def prepare(fetch=False):
    if base.CACHE.resolve() != base.CACHE:
        raise ValueError("Check local cache path")
    if fetch:
        base.CACHE.mkdir(parents=True, exist_ok=True)
    known = {}
    for route, (name, url, digest) in assets().items():
        dest = base.CACHE / name
        if not base.verified(dest, digest):
            if not fetch:
                raise ValueError("Missing or changed asset. Run prepare after reviewing model terms")
            if dest.is_symlink() or dest.exists():
                raise ValueError(f"Move the mismatched {name} out of the cache and retry")
            print("Fetching", name, flush=True)
            with tempfile.TemporaryDirectory(dir=base.CACHE) as temp:
                out = Path(temp) / "asset"
                with urlopen(url, timeout=120) as res, out.open("xb") as stream:
                    if urlsplit(res.geturl()).scheme != "https":
                        raise ValueError("Expected secure source")
                    while True:
                        block = res.read(1024 ** 2)
                        if not block:
                            break
                        stream.write(block)
                        if stream.tell() > 162993440:
                            raise ValueError("Unexpected asset size")
                if not base.verified(out, digest):
                    raise ValueError("Unexpected asset fingerprint")
                os.replace(out, dest)
        known[route] = dest
    return known


class Torso(base.Offline):
    def send_head(self):
        path = urlsplit(self.path).path
        file = base.public_path(self.path)
        asset = self.server.assets.get(path)
        if file == ROOT / "torso-worker.js" or file == ROOT / "browser.html":
            origin = f"http://127.0.0.1:{self.server.server_port}"
            text = file.read_text(encoding="utf-8")
            if file.suffix == ".js":
                text = text.replace(base.PLUME_CDN, origin + "/plume-runtime/").replace(base.HF, origin + "/weights/")
                mime = "application/javascript"
            else:
                text = text.replace("<head>", '<head><meta name="edge-local" content="on">', 1)
                mime = "text/html"
            body = text.encode("utf-8")
            stream, self.remaining = io.BytesIO(body), len(body)
        elif asset and asset.suffix == ".safetensors":
            if not asset.is_file() or asset.resolve() != asset:
                self.send_error(404)
                return
            stream = asset.open("rb")
            mime = "application/octet-stream"
            self.remaining = asset.stat().st_size
        else:
            return super().send_head()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(self.remaining))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        return stream


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("action", choices=["prepare", "check", "serve"])
    cli.add_argument("--port", type=int, default=8787)
    args = cli.parse_args()
    try:
        local = prepare(args.action == "prepare")
    except (ValueError, OSError) as exc:
        cli.exit(1, str(exc) + "\n")
    print("Verified", len(local), "local assets")
    if args.action == "serve":
        with base.ThreadingHTTPServer(("127.0.0.1", args.port), Torso) as server:
            server.assets = local
            print(f"http://127.0.0.1:{server.server_port}/browser.html?study=torso", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == "__main__":
    main()
