"""Verify the demo provenance ledger without uploading or fetching any video.

Run from any directory. By default only local files are read. --remote checks
publisher metadata and CSVs. --originals accepts a private directory containing
<origin-key>.src files. The short prefix recorded for one origin is deliberate.
"""

import argparse
import csv
from collections import Counter, defaultdict
from hashlib import md5, sha1, sha256
from io import StringIO
import json
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import quote, urlencode

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return json.loads((ROOT / name).read_bytes())


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(filename):
    return sha256((ROOT / filename).read_bytes()).hexdigest()


def git_blob(data):
    return sha1(f"blob {len(data)}\0".encode() + data).hexdigest()


def participant(source):
    # Only the participant grouping already present in the research dataset.
    # No image features, face matching or persistent camera identifiers.
    if source.get("dataset") == "gmd":
        return source["path"].split("/")[0]
    return None


def components(clips, origins):
    """Transitive closure of identical files, source, site, actor and composition."""
    parent = {key: key for key in clips}

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def join(a, b):
        parent[root(a)] = root(b)

    seen = {}
    for key, clip in clips.items():
        anchors = [("asset", clip["sha256"])]
        for origin in clip["origin"]:
            item = origins[origin]
            anchors.extend([
                ("source", origin),
                ("url", item["url"]),
                ("asset", item["verifiedSHA256"]),
                ("file", item.get("sourceSHA1")),
                ("site", item.get("location")),
                ("participant", participant(item)),
            ])
        for tag in anchors:
            if tag[1]:
                join(key, seen.setdefault(tag, key))
        for ancestor in clip.get("composition", []):
            require(ancestor in clips and ancestor != key, f"Invalid parent of {key}")
            join(key, ancestor)
    result = defaultdict(list)
    for key in clips:
        result[root(key)].append(key)
    return sorted(sorted(items) for items in result.values())


def validate_groups(clips, origins):
    families = components(clips, origins)
    used = set()
    for members in families:
        group = clips[members[0]]["group"]
        require(group and group not in used, f"Duplicate group {group}")
        used.add(group)
        for k in members:
            clip = clips[k]
            require(clip["group"] == group, f"Broken source linkage at {k}")
            require(clip["split"] == clips[members[0]]["split"], f"Split overlap in {group}")
            if clip["split"] == "holdout":
                require(not clip["exposure"], f"Previous exposure at {k}")
                require(all(origins[i].get("location") for i in clip["origin"]),
                        f"Unverified site for {k}")
    return families


def verify_splits(ledger):
    gmd = ledger["datasets"]["gmd"]
    catalogue = read(gmd["inventory"])
    require(catalogue["rev"] == gmd["commit"], "GMDCSA release changed")
    entries = catalogue["items"]
    hashes = read("outputs/temporal-trial.json")["inventory"]
    require(len(entries) == len(hashes) == gmd["seen"] == 160, "GMDCSA inventory size")
    require(len(set(i[0] for i in hashes)) == len(hashes), "Duplicate video digest")
    require(Counter(i["path"].split("/")[1] for i in entries) == gmd["folderCounts"],
            "GMDCSA class folders")
    by_path = {r["path"]: (r["sha"], s[0]) for r, s in zip(entries, hashes)}
    require(len(by_path) == len(entries), "Duplicate dataset path")
    for row, (_, _, label) in zip(entries, hashes):
        require(label == int("/Fall/" in row["path"]), "Class / path mismatch")
    experiments = {"16": read("outputs/locked.json"), "48": read("expanded-report.json")}
    partitions = {}
    for key, trial in experiments.items():
        train, test = trial["train"], trial["test"]
        require(len(train) == int(key) and len(test) == 24, f"TCN {key} cohort sizes")
        for col in ("sha256", "subject", "room"):
            overlap = {r[col] for r in train} & {r[col] for r in test}
            require(not overlap, f"TCN {key} overlap in {col}")
        require(len({r["sha256"] for r in train + test}) == len(train) + len(test),
                f"TCN {key} duplicate row")
        for row in train + test:
            subject, kind, num = row["id"].split("-")
            require(int(subject) == row["subject"] and row["room"] == [0, 1, 2, 2, 3][int(subject)],
                    "Participant / room mapping")
            require(by_path[f"Subject {subject}/{kind}/{num}.mp4"][1] == row["sha256"],
                    f"Different GMDCSA bytes in TCN {key}")
        partitions[key] = [{v["sha256"] for v in part} for part in (train, test)]
    for source in ledger["origins"].values():
        if source.get("dataset") != "gmd":
            continue
        require(by_path[source["path"]] == (source["gitBlob"], source["verifiedSHA256"]),
                "GMDCSA origin mismatch")
        same = [k for k, (tr, _) in partitions.items() if source["verifiedSHA256"] in tr]
        actors = [k for k, exp in experiments.items() if any(
            participant(source) == f"Subject {row['subject']}" for row in exp["train"])]
        require(source["trainClip"] == same and source["trainParticipant"] == actors,
                f"Wrong training history for {source['path']}")
    return {"earlierTestInLaterTraining": len(partitions["16"][1] & partitions["48"][0]),
            "sharedTest": len(partitions["16"][1] & partitions["48"][1])}


def verify_original(key, source, path):
    size, total = source["verifiedBytes"], source["sourceBytes"]
    require(path.stat().st_size in {size, total}, f"Unexpected byte length for {key}")
    with path.open("rb") as f:
        data = f.read(size)
    require(sha256(data).hexdigest() == source["verifiedSHA256"], f"Original digest at {key}")
    if source.get("gitBlob"):
        require(git_blob(data) == source["gitBlob"], f"Git blob mismatch at {key}")
    elif key == "zenodo-10663664-sc3":
        require(md5(data, usedforsecurity=False).hexdigest() == source["sourceMD5"],
                "Zenodo publisher digest changed")
    elif path.stat().st_size == total:
        full = sha1()
        with path.open("rb") as f:
            for block in iter(lambda: f.read(1024 * 1024), b""):
                full.update(block)
        require(full.hexdigest() == source["sourceSHA1"], f"Commons digest at {key}")


def verify(ledger, originals=None):
    sources, clips = ledger["origins"], ledger["clips"]
    require(ledger["scope"] == "published-diagnostics" and ledger["newHoldoutCount"] == 0,
            "Published examples cannot form a fresh holdout")
    require(set(clips) == {p.stem for p in (ROOT / "media").glob("*.mp4")}, "Missing demo entry")
    require(set(sources) == {k for c in clips.values() for k in c["origin"]}, "Unlinked source")
    for item in ledger["datasets"].values():
        require(digest(item["inventory"]) == item["inventorySHA256"], "Dataset manifest changed")
    cauca = read(ledger["datasets"]["cauca"]["inventory"])
    require(len(cauca) == len(set(r["sha256"] for r in cauca)) == 100, "CAUCA inventory")
    require(len(set((r["subject"], r["action"]) for r in cauca)) == 100, "CAUCA duplicates")
    for k, s in sources.items():
        require(s["url"].startswith("https://") and s["author"] and s["license"] and
                s["terms"].startswith("https://") and s["reuse"], f"Missing credit for {k}")
        require(0 < s["verifiedBytes"] <= s["sourceBytes"], f"Source byte range for {k}")
        require(re.fullmatch(r"[a-f0-9]{64}", s["verifiedSHA256"]), f"Digest for {k}")
        if k.startswith("wc-"):
            require(s["revision"] and s["fileVersion"] and
                    re.fullmatch(r"[0-9a-f]{40}", s["sourceSHA1"]), f"Unpinned source {k}")
        if k == "zenodo-10663664-sc3":
            require(s["doi"] == "10.5281/zenodo.10663664" and
                    s["sourceFile"] == "Sc3_Parking lot.mp4" and
                    s["verifiedBytes"] == s["sourceBytes"] and s["license"] == "CC BY 4.0" and
                    re.fullmatch(r"[0-9a-f]{32}", s["sourceMD5"]),
                    "Unpinned Sc3 source or rights")
        if "BY-SA" in s["license"]:
            require(s["reuse"] == "share-alike", f"Missing share-alike condition for {k}")
        if originals is not None:
            verify_original(k, s, originals / f"{k}.src")
    for k, c in clips.items():
        require(c["split"] == "diagnostic" and "seen" in c["exposure"], f"Review status at {k}")
        require(c["origin"] and c["start"] >= 0 and c["frames"] > 0, f"Clip boundary at {k}")
        for ext, col in (("mp4", "sha256"), ("jpg", "previewSHA256")):
            require(digest(f"media/{k}.{ext}") == c[col], f"Media mismatch: {k}.{ext}")
        if c.get("composition"):
            expected = [ref for parent in c["composition"] for ref in clips[parent]["origin"]]
            require(c["origin"] == expected, f"Missing parent source for {k}")
    for manifest in ("dispatch", "industrial", "scenes", "roads", "fire-distance", "distance"):
        for k, item in read("media/" + manifest + ".json").items():
            src = sources[clips[k]["origin"][0]]
            require(item["originalSHA256"] == src["verifiedSHA256"] and
                    item["sha256"] == clips[k]["sha256"] and item["license"] == src["license"],
                    f"Source disagreement for {k}")
            if manifest == "distance":
                require(item["terms"] == src["terms"] and item["by"] == src["author"] and
                        item["source"] == src["url"] and item["start"] == clips[k]["start"] and
                        0 <= clips[k]["posterFrame"] < clips[k]["frames"] and
                        item["seconds"] * ledger["transform"]["fps"] == clips[k]["frames"],
                        f"Excerpt or attribution mismatch at {k}")
    require(set(read("media/distance.json")) == {"docks", "railcrew", "passage", "aerial"},
            "Incomplete distant views")
    for item in read("media/field-manifest.json"):
        key = item["id"]
        require(item["sha256"]["mp4"] == clips[key]["sha256"] and
                item["sha256"]["jpg"] == clips[key]["previewSHA256"], f"Field mismatch for {key}")
    groups = validate_groups(clips, sources)
    return dict(clips=len(clips), origins=len(sources), knownGroups=len(groups),
                partial=sum(o["verifiedBytes"] < o["sourceBytes"] for o in sources.values()),
                unknownLocations=sum(o["location"] is None for o in sources.values()),
                excerptsSeconds=sum(c["frames"] for c in clips.values()) / ledger["transform"]["fps"],
                **verify_splits(ledger))


# Metadata only. Do not follow URLs supplied by a clip, webcam or local manifest.
def fetch(url):
    return subprocess.check_output([
        "curl", "-fsSL", "--proto", "=https", "--proto-redir", "=https",
        "--max-time", "40", "--retry", "2", "--max-filesize", "5000000",
        "--user-agent", "EdgeVisionResearch/1.0 (https://github.com/aetherion-dt/aetherion-edge-vision)",
        url,
    ])


def verify_publishers(ledger):
    wc = {key[3:]: s for key, s in ledger["origins"].items() if key.startswith("wc-")}
    ids = sorted(wc)
    seen = set()
    for offset in range(0, len(ids), 7):
        args = dict(action="query", prop="info|imageinfo", iiprop="sha1|size|timestamp|extmetadata",
                    iiextmetadatafilter="LicenseShortName", format="json", formatversion=2,
                    pageids="|".join(ids[offset:offset + 7]))
        result = json.loads(fetch("https://commons.wikimedia.org/w/api.php?" + urlencode(args)))
        for page in result["query"]["pages"]:
            key = str(page["pageid"])
            seen.add(key)
            info = page["imageinfo"][0]
            pinned = wc[key]
            require(info["sha1"] == pinned["sourceSHA1"] and info["size"] == pinned["sourceBytes"]
                    and info["timestamp"] == pinned["fileVersion"]
                    and [info["width"], info["height"]] == pinned["size"], f"Recheck Commons file {key}")
            license_label = info["extmetadata"]["LicenseShortName"]["value"]
            require(license_label == pinned["license"].replace(" (US)", ""), f"Review rights for {key}")
            if page["lastrevid"] != pinned["revision"]:
                print(f"Description revised since the review. Check Commons page {key} for credit changes.")
    require(seen == set(wc), "Incomplete Commons response")

    sc = ledger["origins"]["zenodo-10663664-sc3"]
    record = json.loads(fetch("https://zenodo.org/api/records/10663664"))
    require(record["doi"] == sc["doi"] and
            record["metadata"]["license"]["id"] == "cc-by-4.0" and
            record["metadata"]["publication_date"] == sc["release"] and
            record["metadata"]["creators"][0]["name"] == "Sevcik, Lukas",
            "Review Sc3 metadata and terms")
    file, = [v for v in record["files"] if v["key"] == sc["sourceFile"]]
    require(file["id"] == sc["fileID"] and file["size"] == sc["sourceBytes"] and
            file["checksum"] == "md5:" + sc["sourceMD5"], "Recheck Sc3 version")
    print("Matched the Zenodo Sc3 file, checksum and license.")

    spec = ledger["datasets"]["gmd"]
    repo = "ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos"
    api = "https://api.github.com/repos/" + repo + "/git/"
    tag = json.loads(fetch(api + "refs/tags/v2.0"))
    require(tag["object"]["sha"] == spec["commit"], "GMDCSA-24 tag moved")
    tree = json.loads(fetch(api + "trees/" + spec["commit"] + "?recursive=1"))
    require(not tree["truncated"], "Incomplete tree")
    files = {v["path"]: v["sha"] for v in tree["tree"] if v["type"] == "blob"}
    clips = {k: v for k, v in files.items() if k.endswith(".mp4")}
    require({v["path"]: v["sha"] for v in read(spec["inventory"])["items"]} == clips,
            "Published MP4 inventory differs from v2.0")
    referenced = set()
    for path, expected in spec["csvBlobs"].items():
        require(re.fullmatch(r"Subject [1-4]/(ADL|Fall)\.csv", path), "Unexpected label path")
        data = fetch("https://raw.githubusercontent.com/" + repo + "/" + spec["commit"] +
                     "/" + quote(path, safe="/"))
        require(git_blob(data) == expected == files[path], f"CSV digest changed for {path}")
        rows = csv.reader(StringIO(data.decode("utf-8-sig")))
        next(rows)
        for row in rows:
            if not row:
                continue
            filename = path[:-4] + "/" + row[0].strip()
            require(filename not in referenced, f"Duplicate label at {filename}")
            referenced.add(filename)
    require(referenced == set(clips), "CSV and folder names disagree")
    print(f"Matched {len(seen)} Commons file versions and {len(referenced)} GMDCSA-24 CSV entries.")


def verify_cauca(ledger):
    api = "https://data.mendeley.com/public-api/datasets/7w7fccy7ky"
    expected = read(ledger["datasets"]["cauca"]["inventory"])
    folders = json.loads(fetch(api + "/folders/5"))
    names = {row["id"]: row["name"] for row in folders}
    checked = set()
    for folder in folders:
        parent = names.get(folder.get("parent_id"), "")
        if not parent.startswith("Subject."):
            continue
        params = urlencode({"folder_id": folder["id"], "version": "5"})
        listing = json.loads(fetch(api + "/files?" + params))
        videos = [r for r in listing if r["filename"].lower().endswith(".avi")]
        require(len(videos) == 1, "Check CAUCAFall release layout")
        item = videos[0]
        content = item["content_details"]
        row = dict(filename=item["filename"], subject=int(parent.split(".")[-1]),
                   action=folder["name"], url=content["download_url"], sha256=content["sha256_hash"])
        require(row in expected and row["sha256"] not in checked, "Unexpected CAUCAFall file")
        checked.add(row["sha256"])
        time.sleep(0.35)
    require(len(checked) == len(expected), "Incomplete CAUCAFall inventory")
    print(f"Matched {len(checked)} CAUCAFall v5 file records.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--originals", type=Path, help="Private directory of <origin-key>.src files")
    parser.add_argument("--remote", action="store_true", help="Check Commons and Zenodo metadata, GMDCSA tags and CSVs")
    parser.add_argument("--cauca", action="store_true", help="Check the 100 Mendeley file records")
    opts = parser.parse_args()
    data = read("media/provenance.json")
    print(json.dumps(verify(data, opts.originals), indent=2))
    if opts.remote:
        verify_publishers(data)
    if opts.cauca:
        verify_cauca(data)


if __name__ == "__main__":
    main()
