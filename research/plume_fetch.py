"""Verify the frozen inputs to the optional fire and smoke pilot.

No network by default. With --fetch, obtain only selected original artifacts,
one at a time. Read docs/plume.md and the upstream terms first. Converted
graphs are produced separately, locally. No files are overwritten.
"""
import argparse
from dataclasses import dataclass
from hashlib import sha256
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

if __package__:
    from . import plume_score as score
else:
    import plume_score as score

WORK = score.ROOT/"work"
GROUPS = ("archives", "onnx", "checkpoint", "converted")
SIZES = {"fire": 12265181, "smoke": 12139911, "dual": 12239248, "lookout": 11108812,
         "viewer": 38307406, "viewer640": 38122182}
check = score.check


@dataclass(frozen=True)
class Artifact:
    group: str
    target: Path
    size: int
    digest: str
    url: str = ""


def sources():
    spec = score.plan()
    for item in spec["archives"].values():
        name = item["name"]
        yield Artifact("archives", WORK/"plume"/"sources"/name, item["bytes"], item["sha256"],
                       "https://zenodo.org/api/records/836749/files/"+name+"/content")
    for key, row in spec["models"].items():
        if key == "viewer":
            yield Artifact("checkpoint", WORK/"plume"/"viewer.pt", 100271109,
                           row["sourceSHA256"], row["url"])
        group = "converted" if key.startswith("viewer") else "onnx"
        location = "ab" if key in ("fire", "smoke") else "plume"
        yield Artifact(group, WORK/location/(key+".onnx"), SIZES[key], row["graphSHA256"],
                       "" if group == "converted" else row["url"])


def allowed(url):
    link = urlsplit(url)
    host = link.hostname or ""
    check(link.scheme == "https" and link.port in (None, 443) and not link.username
          and not link.password and (host in ("zenodo.org", "huggingface.co", "hf.co") or
                                     host.endswith((".hf.co", ".huggingface.co", ".zenodo.org"))),
          "Unexpected download host")


class Redirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        allowed(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def verify(item):
    path = item.target
    check(path.resolve() == path, "No linked paths")
    if not path.exists():
        return False
    check(path.is_file() and path.stat().st_size == item.size, "Unexpected existing file")
    h = sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1 << 20), b""):
            h.update(block)
    check(h.hexdigest() == item.digest, "Checksum mismatch")
    return True


def transfer(data, destination, item):
    total = 0
    h = sha256()
    for block in iter(lambda: data.read(1 << 20), b""):
        total += len(block)
        check(total <= item.size, "Larger than expected")
        h.update(block)
        destination.write(block)
    check(total == item.size and h.hexdigest() == item.digest, "Recheck the source file")


def fetch(item):
    allowed(item.url)
    if verify(item):
        return
    folder = item.target.parent
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    check(folder.resolve() == folder and folder.is_dir(), "Invalid folder")
    headers = {"User-Agent": "AetherionEdgeVision/1.0 (https://github.com/aetherion-dt/"
                             "aetherion-edge-vision)", "Accept-Encoding": "identity"}
    op = build_opener(ProxyHandler({}), Redirects())
    with NamedTemporaryFile(dir=folder) as partial:
        try:
            with op.open(Request(item.url, headers=headers), timeout=90) as response:
                allowed(response.geturl())
                check(response.status == 200, "Expected complete download")
                transfer(response, partial, item)
        except (URLError, TimeoutError, OSError) as e:
            raise ValueError("Download failed for "+item.target.name+" ("+type(e).__name__+")") from None
        partial.flush()
        os.link(partial.name, item.target)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--fetch", choices=GROUPS[:3], help="Read the source terms before downloading")
    p.add_argument("--check", choices=GROUPS, help="Verify just one group, offline")
    args = p.parse_args()
    check(not (args.fetch and args.check), "Select one operation")
    complete = True
    for item in sources():
        group = args.fetch or args.check
        if group and group != item.group:
            continue
        if args.fetch:
            fetch(item)
        ok = verify(item)
        complete &= ok
        print(item.group, item.target.name, "verified" if ok else "missing")
    if not complete:
        raise SystemExit(1)


if __name__ == "__main__":
    os.umask(0o077)
    main()
