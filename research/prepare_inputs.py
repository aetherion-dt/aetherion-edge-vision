"""Prepare the exact local inputs for either resolution study.

The default command only lists source records. --metadata checks the
publisher. --fetch adds verified files under the ignored work/input-lab/.
Neither mode extracts archives, accepts URLs on the command line or needs
the original videos to inspect published results.
"""

from argparse import ArgumentParser
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import NamedTemporaryFile
from urllib.parse import urlencode, urlsplit

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / "work" / "input-lab"
COMMONS = "https://commons.wikimedia.org/w/api.php?"
ZENODO = "https://zenodo.org/api/records/23457780"
AGENT = "EdgeVisionResearch/1.0 (https://github.com/aetherion-dt/aetherion-edge-vision)"
ARCHIVES = {"frame_by_frame_annotations.zip", "supplementset.zip"}
SOURCES = {"wc-165663582", "wc-37243335", "wc-198394225", "wc-120169041", "wc-77989854", "wc-106350925"}


def require(ok, why):
    if not ok:
        raise ValueError(why)


def read(path):
    return json.loads((ROOT / path).read_bytes())


def entries(study):
    if study == "scale":
        plan = read("research/site-scale-plan.json")
        record = plan["record"]
        items = []
        for file in plan["files"].values():
            items.append(dict(key=file["name"], name=file["name"], size=file["bytes"],
                              sha=file["sha256"], md5=file["md5"], origin=record,
                              label=file["name"], partial=False))
        require({v["key"] for v in items} == ARCHIVES and len(items) == 2, "Unexpected archive set")
        return items
    require(study == "video", "Unknown study")
    ledger = read("media/provenance.json")
    items = []
    for row in read("research/video-input-plan.json")["inputs"]:
        key, = ledger["clips"][row["clip"]]["origin"]
        source = ledger["origins"][key]
        items.append(dict(key=key, name=key + ".src", size=source["verifiedBytes"],
                          sha=source["verifiedSHA256"], origin=source, label=row["clip"],
                          partial=source["verifiedBytes"] < source["sourceBytes"]))
    require({v["key"] for v in items} == SOURCES and len(items) == 6, "Unexpected source set")
    return items


def request(url, limit, extra=(), seconds=45):
    # No redirect following. The fixed metadata services and checked public
    # file hosts return the assets directly. Never forward credentials.
    return subprocess.check_output([
        "curl", "--disable", "--globoff", "-fsS", "--proto", "=https", "--max-time", str(seconds),
        "--max-filesize", str(limit), "--user-agent", AGENT, *extra, url,
    ])


def publisher(study, items):
    urls = {}
    if study == "scale":
        data = json.loads(request(ZENODO, 5000000))
        require(data["doi"] == "10.5281/zenodo.23457780" and data["id"] == 23457780
                and data["metadata"]["access_right"] == "open"
                and data["metadata"]["license"]["id"] == "cc-by-4.0",
                "Review the SARD record and terms")
        records = {v["key"]: v for v in data["files"]}
        for item in items:
            name = item["key"]
            record = records[name]
            target = ZENODO + "/files/" + name + "/content"
            require(record["size"] == item["size"] and record["checksum"] == "md5:" + item["md5"]
                    and record["links"]["self"] == target, "SARD archive changed")
            urls[name] = target
        return urls
    args = dict(action="query", prop="info|imageinfo", iiprop="sha1|size|timestamp|extmetadata|url",
                iiextmetadatafilter="LicenseShortName", format="json", formatversion=2,
                pageids="|".join(sorted(v["key"][3:] for v in items)))
    data = json.loads(request(COMMONS + urlencode(args), 3000000))
    pages = {"wc-" + str(v["pageid"]): v for v in data["query"]["pages"]}
    for item in items:
        key, source = item["key"], item["origin"]
        page = pages[key]
        info = page["imageinfo"][0]
        require(info["sha1"] == source["sourceSHA1"] and info["timestamp"] == source["fileVersion"]
                and info["size"] == source["sourceBytes"] and [info["width"], info["height"]] == source["size"],
                f"Source file changed for {key}")
        require(info["extmetadata"]["LicenseShortName"]["value"] == source["license"].replace(" (US)", ""),
                f"Review the current license for {key}")
        if page["lastrevid"] != source["revision"]:
            print(f"Description updated for {key}. Check attribution on the linked source page.")
        url = urlsplit(info["url"])
        require(url.scheme == "https" and url.netloc == "upload.wikimedia.org"
                and re.fullmatch(r"/wikipedia/commons/[0-9a-f]/[0-9a-f]{2}/[a-zA-Z0-9%._()-]+\.webm", url.path)
                and not url.fragment, "Unexpected Commons media URL")
        # Omit attribution campaign parameters from the public API response.
        urls[key] = "https://upload.wikimedia.org" + url.path
    return urls


def verify(path, item):
    require(path.is_file() and not path.is_symlink() and path.stat().st_size == item["size"],
            f"Unexpected byte length for {item['key']}")
    h = sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    require(h.hexdigest() == item["sha"], f"SHA-256 mismatch for {item['key']}")


def install(directory, item, url):
    target = directory / item["name"]
    require(not target.is_symlink(), "Refusing a linked destination")
    if target.exists():
        verify(target, item)
        return "present"
    limit = item["size"]
    bounds = ("--range", f"0-{limit-1}") if item["partial"] else ()
    with NamedTemporaryFile(dir=directory) as tmp:
        status = request(url, limit, (*bounds, "--output", tmp.name, "--write-out", "%{http_code}"), 600)
        require(status == (b"206" if bounds else b"200"), "Unexpected response or range ignored")
        verify(Path(tmp.name), item)
        # Exclusive link prevents overwriting an existing local file.
        os.link(tmp.name, target)
    return "fetched"


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("study", choices=["scale", "video"])
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument("--metadata", action="store_true", help="Check publisher metadata without fetching files")
    mode.add_argument("--fetch", action="store_true", help="Download verified files into work/input-lab")
    mode.add_argument("--check", action="store_true", help="Verify an existing local input set without internet")
    args = cli.parse_args()
    items = entries(args.study)
    print(f"{sum(v['size'] for v in items):,} bytes · work/input-lab/{args.study}")
    for v in items:
        s = v["origin"]
        print(v["label"], s.get("author") or ", ".join(s["creators"]), s["license"], s["url"])
        print(" ", v["name"], f"{v['size']:,} bytes", "(prefix only)" if v["partial"] else "")
    if args.metadata or args.fetch:
        urls = publisher(args.study, items)
        print("Publisher metadata verified")
    if not (args.fetch or args.check):
        return
    dest = LAB / args.study
    require(dest.resolve() == dest, "Unexpected linked work directory")
    if args.fetch:
        dest.mkdir(mode=0o700, parents=True, exist_ok=True)
    for item in items:
        if args.check:
            verify(dest / item["name"], item)
            state = "verified"
        else:
            state = install(dest, item, urls[item["key"]])
        print(item["name"], state, flush=True)


if __name__ == "__main__":
    main()
