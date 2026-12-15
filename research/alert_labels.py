"""Verify GMDCSA-24 timing annotations without fetching any video.

Run with --fetch to populate work/alert-labels from two immutable Git trees
and six pinned CSVs. Later runs read only the verified local files.
"""

import argparse
from collections import Counter
import csv
from decimal import Decimal
from hashlib import sha1, sha256
from io import StringIO
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import quote

if __package__:
    from . import action_inputs as source
else:
    import action_inputs as source

ROOT = source.ROOT
REQUIRE = source.require
FILE = ROOT / "research/alert-plan.json"
PLAN = json.loads(FILE.read_bytes())
CACHE = ROOT / "work/alert-labels"
LABEL = re.compile(r"\bFall(?:ing)?\b")
# Direction punctuation is inconsistent. Require both numeric bounds AND
# the explicit separator. Do not infer a stop time from the recording length.
SPAN = re.compile(r"\bFall(?:ing)?\s*\([BFS]W\)?\s*"
                  r"\[\s*(\d+(?:\.\d{1,3})?)\s+to\s+(\d+(?:\.\d{1,3})?)\s*\]")


def local(name, url, fetch, validate):
    path = CACHE / name
    REQUIRE(path.resolve() == path and path.parent == CACHE, "Unsafe annotation path")
    if not path.exists():
        REQUIRE(fetch, "Run research/alert_labels.py --fetch once")
        raw = subprocess.check_output([
            "curl", "--max-time", "60", "--fail", "--silent", "--show-error",
            "--retry", "2", "--proto", "=https", url,
        ])
        REQUIRE(len(raw) <= 2_000_000, "Unexpected annotation size")
        validate(raw)
        CACHE.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as handle:
            handle.write(raw)
    return validate(path.read_bytes())


def video_tree(raw, revision, expected):
    obj = json.loads(raw)
    REQUIRE(obj["sha"] == revision and obj["truncated"] is False, "Incomplete Git tree")
    paths = [r for r in obj["tree"] if r["type"] == "blob"]
    videos = {r["path"]: r["sha"] for r in paths if r["path"].endswith(".mp4")}
    REQUIRE(len(paths) == len({r["path"] for r in paths}) and
            len(videos) == 160 and videos == expected, "Version changes video identity")
    return {r["path"]: r["sha"] for r in paths if r["path"].endswith(".csv")}


def read_csv(raw, pinned, blob_id):
    REQUIRE(sha256(raw).hexdigest() == pinned and
            sha1(b"blob %d\0" % len(raw) + raw).hexdigest() == blob_id,
            "Annotation checksum mismatch")
    rows = csv.reader(StringIO(raw.decode("utf-8-sig"), newline=""), strict=True)
    columns = [s.strip() for s in next(rows)]
    REQUIRE(len(columns) == 6 and columns[0] == "File Name" and columns[-1] == "Classes",
            "Unexpected v2.1 columns")
    by_name = {}
    for row in rows:
        REQUIRE(len(row) == 6 and re.fullmatch(r"\d{2}\.mp4", row[0]) and
                row[0] not in by_name and row[-1].strip(), "Malformed annotation row")
        by_name[row[0]] = row[-1]
    return by_name


def load(fetch=False):
    catalog = source.read_cache(ROOT, "catalogue")
    repo = PLAN["repository"]
    REQUIRE(catalog["repo"] == repo and catalog["rev"] == PLAN["revisions"]["v2.0"],
            "Catalogue moved")
    videos = {e["path"]: e["sha"] for e in catalog["items"]}
    REQUIRE(len(videos) == len(catalog["items"]) == 160, "Incomplete video inventory")
    csv_blobs = {}
    for v, rev in PLAN["revisions"].items():
        url = f"https://api.github.com/repos/{repo}/git/trees/{rev}?recursive=1"
        csv_blobs[v] = local(v + ".json", url, fetch, lambda b: video_tree(b, rev, videos))
    old, new = csv_blobs["v2.0"], csv_blobs["v2.1"]
    REQUIRE(len(old) == 8 and old.keys() == new.keys() and all(old[k] != new[k] for k in old),
            "Expected eight revised tables")
    labels = {}
    for key, hexd in PLAN["annotations"].items():
        url = f"https://raw.githubusercontent.com/{repo}/{PLAN['revisions']['v2.1']}/{quote(key)}"
        table = local(hexd + ".csv", url, fetch, lambda b: read_csv(b, hexd, new[key]))
        for file, text in table.items():
            labels[key[:-4] + "/" + file] = text
    subset = [name for name in videos if not name.startswith("Subject 1/")]
    REQUIRE(len(subset) == 128 and set(subset) == set(labels), "Annotation coverage changed")
    return [(name, labels[name]) for name in subset]


def reference(text, positive, end):
    tokens = LABEL.findall(text)
    REQUIRE(bool(tokens) == positive, "Disagreement between file class and timed label")
    if not positive:
        return None, "daily", 0, 0
    spans = sorted((int(Decimal(a)*1000), int(Decimal(b)*1000))
                   for a, b in SPAN.findall(text))
    if len(spans) != len(tokens):
        return None, "missing", 0, 0
    REQUIRE(all(a < b for a, b in spans), "Invalid interval")
    start, stop = spans[0]
    for a, b in spans[1:]:
        REQUIRE(a <= stop, "Multiple independent events need a new matching protocol")
        stop = max(stop, b)
    REQUIRE(start < end, "Reference begins outside the available recording")
    return (start, min(end, stop)), "fall", len(spans)-1, int(stop > end)


def records(clips):
    kept = []
    counts = Counter()
    for clip, (path, text) in zip(clips, load(), strict=True):
        positive = "/Fall/" in path
        REQUIRE(positive == (clip.label == 0) and path.startswith(f"Subject {clip.subject}/"),
                "Input ordering changed")
        ref, status, joins, cuts = reference(text, positive, 200*len(clip.samples))
        counts[status] += 1
        counts["joined"] += joins
        counts["clipped"] += cuts
        if status != "missing":
            kept.append((clip, ref))
    REQUIRE((counts["fall"], counts["daily"], counts["missing"]) == (61, 65, 2),
            "Unexpected assessment set")
    return kept, dict(counts)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true")
    print("Verified video inventory and", len(load(parser.parse_args().fetch)), "time annotation rows")
