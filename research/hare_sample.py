"""Derive a private HARE sample from the official exports. No network or IDs in the report."""
from __future__ import annotations

import argparse
from collections import Counter
import csv
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path, PurePosixPath
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PLAN = json.loads((HERE / "hare-plan.json").read_bytes())
DESIGN = PLAN["design"]
CLASSES = tuple(DESIGN["classes"])
SESSIONS = ("DAY", "NIGHT")


def require(value, message):
    if not value:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check_files():
    for key, h in PLAN["files"].items():
        require(digest((ROOT / key).read_bytes()) == h, "pinned file changed: " + key)


def metadata(folder, name):
    pin = PLAN["source"]["files"][name]
    raw = (folder / name).read_bytes()
    require(len(raw) == pin["size"] and digest(raw) == pin["sha256"],
            "source metadata mismatch: " + name)
    return raw.decode("utf-8-sig").splitlines()


@dataclass(frozen=True, repr=False)
class Clip:
    session: str
    path: str
    activity: str
    split: str
    group: str
    sha256: str

    @property
    def order(self):
        return digest(b"AEV-HARE-1\0" + self.path.encode("utf-8")), self.path


def read_session(folder, side):
    hashes = {}
    for line in metadata(folder, f"SHA256SUMS_{side}.txt"):
        h, path = line.split("  ", 1)
        require(path not in hashes and re.fullmatch("[0-9a-f]{64}", h), "checksum list")
        hashes[path] = h
    rows = []
    paths = set()
    table = csv.DictReader(metadata(folder, f"hare_{side.lower()}_split.csv"))
    for row in table:
        path = row["rel_path"]
        act, split, group = row["class"], row["split"], row["participant"]
        base = row["file"]
        require(path in hashes and path not in paths and act in CLASSES and
                path == f"HARE/{side}/{act.upper()}/{base}" and
                PurePosixPath(base).name == base and "\\" not in base and
                PurePosixPath(base).suffix.lower() in (".mov", ".mp4"), "invalid CSV path")
        require(split in ("train", "val", "test", "excluded"), "unknown partition")
        require(group in ("", "unattributed") or re.fullmatch(r"P\d+", group), "participant")
        paths.add(path)
        rows.append(Clip(side, path, act, split, "" if group == "unattributed" else group,
                         hashes[path]))
    require(len(paths) == DESIGN[side]["csv"] and len(hashes) == DESIGN[side]["archives"],
            "unexpected row count")
    # An unlisted copy is never an extra observation.
    require(all(hashes[p] in {c.sha256 for c in rows} for p in set(hashes) - paths),
            "unexpected unlisted content")
    return rows


def groups(rows):
    return {c.group for c in rows if c.group}


def subset(test, excluded, banned):
    safe = [c for c in test if c.split == "test" and c.group and c.group not in excluded]
    chosen = []
    for group in sorted(groups(safe)):
        buckets = [[c for c in safe if c.group == group and c.activity == a and
                    c.sha256 not in banned] for a in CLASSES]
        if all(len(b) >= 3 or (a == "SIT" and not b) for a, b in zip(CLASSES, buckets)):
            for bucket in buckets:
                chosen.extend(sorted(bucket, key=lambda c: c.order)[:3])
    return safe, sorted(chosen, key=lambda c: c.order)


def selection_digest(rows):
    return digest("".join(h + "\n" for h in sorted(c.sha256 for c in rows)).encode("ascii"))


def prior():
    old = json.loads((ROOT / "outputs/temporal-trial.json").read_bytes())
    external = json.loads((HERE / "cauca5.json").read_bytes())
    return {r[0] for r in old["inventory"]} | {r["sha256"] for r in external}


def verify_clips(folder, rows, wanted):
    size = 0
    for row in rows:
        path = folder / row.path
        require(path.resolve().is_relative_to(folder.resolve()) and path.is_file(),
                "missing local clip")
        raw = path.read_bytes()
        require(digest(raw) == row.sha256, "selected clip checksum")
        size += len(raw)
    require(size == wanted, "total byte count")


def prepare(folder, clips=None):
    check_files()
    batches = {k: read_session(folder, k) for k in SESSIONS}
    day, night = (batches[k] for k in SESSIONS)
    seen = groups(day) & groups(night)
    partitions = [groups(c for c in day if c.split == name) for name in ("train", "val", "test")]
    require(sum(map(len, partitions)) == len(set.union(*partitions)), "overlapping DAY groups")
    require([len(s & seen) for s in partitions] == [1, 1, 0], "session overlaps")
    require(not {c.sha256 for c in day} & {c.sha256 for c in night}, "session duplicate")
    replicas = Counter(c.sha256 for c in day + night)
    banned = prior() | {h for h in replicas if replicas[h] > 1}
    sample, report = [], {}
    for side, rows in batches.items():
        test = [c for c in rows if c.split == "test"]
        known, take = subset(test, seen, banned)
        count = Counter(c.group for c in take)
        summary = dict(test=len(test), knownDisjoint=len(known), eligible=len(count),
                       complete=sum(n == 3 * len(CLASSES) for n in count.values()),
                       n=[sum(c.activity == a for c in take) for a in CLASSES],
                       sha256=selection_digest(take))
        require(all(DESIGN[side][key] == val for key, val in summary.items()), "sample mismatch")
        if clips is not None:
            verify_clips(clips, take, DESIGN[side]["bytes"])
        report[side] = dict(summary, unnamed=sum(not c.group for c in test),
                            overlapping=sum(c.group in seen for c in test),
                            repeatedNames=len(rows) - len({PurePosixPath(c.path).name for c in rows}),
                            repeatedBytes=len(rows) - len({c.sha256 for c in rows}))
        sample.extend(take)
    require(len(sample) == len(set(c.sha256 for c in sample)) == 87 and
            len(groups(sample)) == 6, "invalid cohort")
    return sample, report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--metadata", required=True, type=Path,
                        help="Local directory with the original split CSVs and SHA256SUMS files")
    parser.add_argument("--clips", type=Path, help="Optional private parent of HARE/")
    args = parser.parse_args()
    _, counts = prepare(args.metadata, args.clips)
    print(json.dumps(dict(sessions=counts, verifiedClips=bool(args.clips)), indent=2))
