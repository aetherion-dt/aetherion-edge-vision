"""Audit SARD annotation geometry and separate feature-extraction metadata.

Only checksum-pinned local files are accepted. Nothing is extracted to disk.
Run with Python 3.10+ and NumPy. See site-scale-plan.json for the assumptions.
"""

import argparse
from collections import Counter, defaultdict
from hashlib import md5, sha256
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile

PLAN_PATH = Path(__file__).with_name("site-scale-plan.json")
PLAN = json.loads(PLAN_PATH.read_bytes())
W, H = PLAN["grid"]
LABELS = PLAN["labels"]


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def verify(path, entry):
    require(path.stat().st_size == entry["bytes"], "Unexpected archive size")
    source = md5(usedforsecurity=False)
    local = sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1 << 20), b""):
            source.update(block)
            local.update(block)
    require(source.hexdigest() == entry["md5"] and local.hexdigest() == entry["sha256"],
            f"Check archive version for {entry['name']}")


def nearest(hist, percentile):
    """Nearest-rank quantile on integer heights, before scaling."""
    total = sum(hist.values())
    if not total:
        return None
    count = 0
    for height, n in sorted(hist.items()):
        count += n
        if count * 100 >= total * percentile:
            return height
    raise AssertionError("Impossible quantile")


def projection(hist, widths, cutoffs, include_endpoint=False):
    """Exact integer comparisons, including non-integer heights after scaling."""
    extra = int(include_endpoint)
    return [[sum(n for h, n in hist.items() if (h + extra) * width < threshold * W)
             for threshold in cutoffs] for width in widths]


def distribution(hist):
    return dict(rows=sum(hist.values()), p10=nearest(hist, 10), p50=nearest(hist, 50),
                p90=nearest(hist, 90), below=projection(hist, PLAN["widths"], PLAN["thresholds"]),
                belowInclusive=projection(hist, PLAN["widths"], PLAN["thresholds"], True))


def scan(rows):
    """One text member. Retain aggregate statistics, no identifiers or box coordinates."""
    groups = defaultdict(int)
    classes = Counter()
    excluded, repeated = Counter(), Counter()
    hist = {label: Counter() for label in LABELS}
    tag_keys = {key: i for i, key in enumerate(LABELS)}
    geometries = set()
    previous = -1
    decreases = 0
    min_x, min_y, max_x, max_y = W, H, -1, -1
    for line in rows:
        fields = line.split()
        if not fields:
            continue
        require(len(fields) in {7, 8}, "Unexpected column count")
        key = int(fields[0])
        tag = fields[2].decode("ascii")
        require(len(fields) == 7 + (tag == "person") and tag.isalpha() and key >= 0,
                "Review annotation schema")
        l, t, r, b = map(int, fields[-4:])
        classes[tag] += 1
        # Multiple rows with the same first integer can reappear later in a file.
        groups[key] += tag == "person"
        decreases += key < previous
        previous = key
        min_x, min_y = min(min_x, l, r), min(min_y, t, b)
        max_x, max_y = max(max_x, l, r), max(max_y, t, b)
        if not (0 <= l < r < W and 0 <= t < b < H):
            excluded[tag] += 1
            continue
        if tag in hist:
            hist[tag][b - t] += 1
            # Mixed-radix code for an exact repeated rectangle. It ignores
            # the unused fields and is discarded when this member is done.
            code = key * len(tag_keys) + tag_keys[tag]
            code = (((code * W + l) * H + t) * W + r) * H + b
            if code in geometries:
                repeated[tag] += 1
            geometries.add(code)
    require(groups, "Empty member")
    for name in LABELS:
        require(sum(hist[name].values()) + excluded[name] == classes[name],
                "Geometry denominator changed")
    return dict(rows=sum(classes.values()), classes=dict(sorted(classes.items())),
                excluded=dict(sorted(excluded.items())),
                duplicates={k: repeated[k] for k in LABELS},
                coordinateLimits=[min_x, min_y, max_x, max_y], decreases=decreases,
                keys=len(groups), keysWithPerson=sum(n > 0 for n in groups.values()),
                keysWithSeveral=sum(n >= 2 for n in groups.values())), hist


def scalar_metadata(data):
    """No pickle, paths, embeddings, per-person arrays or score arrays."""
    import numpy as np

    fields = {}
    with np.load(BytesIO(data), allow_pickle=False) as values:
        for key in ("frame_count", "fps", "requested_duration_seconds",
                    "extraction_complete", "decoded_frame_count"):
            if key == "decoded_frame_count" and key not in values.files:
                fields[key] = None
                continue
            item = values[key]
            require(item.ndim == 0, "Expected scalar metadata")
            if key == "extraction_complete":
                require(item.dtype.kind == "b", "Expected boolean completion flag")
            else:
                require(item.dtype.kind in "iuf" and np.isfinite(item) and item > 0,
                        "Unexpected scalar value")
            fields[key] = item.item()
    return fields


def supplement(archive):
    with ZipFile(archive) as z:
        names = [f"per_video/{i}.npz" for i in range(1, 10)]
        require(sorted(z.namelist()) == names, "Unexpected feature archive layout")
        items = [dict(member=name, **scalar_metadata(z.read(name))) for name in names]
    return dict(files=items, complete=sum(v["extraction_complete"] for v in items),
                frameCount=sum(v["frame_count"] for v in items),
                decodedWhenReported=sum(v["decoded_frame_count"] or 0 for v in items),
                decodedUnreported=sum(v["decoded_frame_count"] is None for v in items))


def audit(annotations, features):
    verify(annotations, PLAN["files"]["annotations"])
    verify(features, PLAN["files"]["supplement"])
    members = []
    total = {k: Counter() for k in LABELS}
    prefix = "frame_by_frame_annotations/"
    with ZipFile(annotations) as z:
        names = [f"{prefix}{i}.txt" for i in range(1, 10)]
        require(sorted(z.namelist()) == [prefix, *names], "Unexpected text archive layout")
        for name in names:
            with z.open(name) as stream:
                stats, hist = scan(stream)
            for label in LABELS:
                total[label].update(hist[label])
            members.append(dict(member=name, **stats,
                                scales={k: distribution(hist[k]) for k in LABELS}))
    summary = {k: sum(row[k] for row in members)
               for k in ["rows", "keys", "keysWithPerson", "keysWithSeveral", "decreases"]}
    for key in ("classes", "excluded", "duplicates"):
        summary[key] = {k: sum(r[key].get(k, 0) for r in members)
                        for k in sorted(set().union(*(r[key] for r in members)))}
    return dict(schema=1, scope="annotation-geometry-only", record=PLAN["record"],
                files=PLAN["files"], planSHA256=sha256(PLAN_PATH.read_bytes()).hexdigest(),
                codeSHA256=sha256(Path(__file__).read_bytes()).hexdigest(),
                grid=PLAN["grid"], widths=PLAN["widths"], thresholds=PLAN["thresholds"],
                text=summary, scales={k: distribution(total[k]) for k in LABELS},
                members=members, featureMetadata=supplement(features))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("annotations", type=Path)
    p.add_argument("supplement", type=Path)
    p.add_argument("output", type=Path)
    args = p.parse_args()
    if args.output.resolve() in {args.annotations.resolve(), args.supplement.resolve()}:
        p.error("Choose a different destination for the aggregate report")
    report = audit(args.annotations, args.supplement)
    args.output.write_text(json.dumps(report, separators=(",", ":"), allow_nan=False) + "\n")
    print(report["text"])
    for label, data in report["scales"].items():
        print(label, data["rows"], "height p10/p50/p90", data["p10"], data["p50"], data["p90"])


if __name__ == "__main__":
    main()
