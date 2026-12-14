"""Audit the frame shapes in the paired Chrome trial. No inference or downloads.

python3 research/aspect_audit.py --metadata work/ab/val.json --check
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / "research/aspect-plan.json"
OUTPUT = ROOT / "outputs/browser-aspects.json"
PARTS = ("portrait", "standard", "wide")
SUBSET = "near169"


def bins(width, height):
    if type(width) is not int or type(height) is not int or min(width, height) <= 0:
        raise ValueError("Expected positive integer dimensions")
    if width < height:
        return ("portrait",)
    if 5 * width < 8 * height:
        return ("standard",)
    if 100 * abs(9 * width - 16 * height) <= 16 * height:
        return ("wide", SUBSET)
    return ("wide",)


def membership(metadata, target):
    groups = {key: [] for key in (*PARTS, SUBSET)}
    seen = set()
    for row in metadata:
        image = row["id"]
        if image not in target:
            continue
        if image in seen:
            raise ValueError(f"Duplicate image {image}")
        seen.add(image)
        for key in bins(row["width"], row["height"]):
            groups[key].append(image)
    if seen != target:
        raise ValueError("Incomplete metadata")
    return {key: sorted(ids) for key, ids in groups.items()}


def inputs():
    plan = json.loads(PLAN.read_bytes())
    files = {}
    for path, digest in plan["inputs"].items():
        raw = (ROOT / path).read_bytes()
        if sha256(raw).hexdigest() != digest:
            raise ValueError(f"Changed input {path}")
        files[path] = json.loads(raw)
    browser = files["outputs/browser-inputs.json"]
    truth = files["outputs/detector-holdout.json"]
    if browser["reference"] != plan["inputs"]["outputs/detector-holdout.json"]:
        raise ValueError("Mismatched references")
    annotations = {r[0]: r[2] for r in truth["rows"]}
    paired = {r[0]: r[1:] for r in browser["rows"]}
    if (len(paired) != len(browser["rows"]) or len(annotations) != len(truth["rows"])
            or len(paired) != 300 or annotations.keys() != paired.keys()):
        raise ValueError("Expected two sets of 300 unique, matched image IDs")
    return annotations, paired, [s["policy"] for s in browser["summary"]]


def compute(groups, annotations, paired, policies):
    all_ids = [i for key in PARTS for i in groups[key]]
    if (len(all_ids) != len(annotations) or set(all_ids) != set(annotations)
            or not set(groups[SUBSET]) <= set(groups["wide"])
            or len(groups[SUBSET]) != len(set(groups[SUBSET]))):
        raise ValueError("Invalid partition or subset")
    report = {}
    for key in (*PARTS, SUBSET):
        ids = groups[key]
        rows = []
        for policy in range(len(policies)):
            old = [paired[i][0][policy] for i in ids]
            new = [paired[i][1][policy] for i in ids]
            changes = [y[2] - x[2] for x, y in zip(old, new)]
            rows.append({
                "smallTP": [sum(row[2] for row in run) for run in (old, new)],
                "personFP": [sum(row[1] for row in run) for run in (old, new)],
                "gained": sum(d > 0 for d in changes),
                "tied": changes.count(0),
                "lost": sum(d < 0 for d in changes),
            })
        report[key] = {
            "photos": len(ids),
            "withSmall": sum(annotations[i] > 0 for i in ids),
            "small": sum(annotations[i] for i in ids),
            "results": rows,
        }
    return {
        "planSHA256": sha256(PLAN.read_bytes()).hexdigest(),
        "policies": policies,
        "paths": ["viewport", "source"],
        "partition": list(PARTS),
        "subsetOfWide": SUBSET,
        "groups": report,
        "imageIDs": groups,
    }


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--metadata", type=Path, default=ROOT / "work/ab/val.json")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    annotations, paired, policies = inputs()
    images = json.loads(args.metadata.read_bytes())["images"]
    result = compute(membership(images, set(annotations)), annotations, paired, policies)
    if args.check:
        if result != json.loads(OUTPUT.read_bytes()):
            raise SystemExit("Stored results do not match the input data")
    else:
        OUTPUT.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    for key, group in result["groups"].items():
        print(key, group["photos"], group["withSmall"], group["small"])
        for name, row in zip(policies, group["results"]):
            print(" ", name, row["smallTP"], row["personFP"], row["gained"], row["lost"])


if __name__ == "__main__":
    main()
