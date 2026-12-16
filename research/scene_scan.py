"""Audit published file lists, two annotation archives and a scene workbook.

Offline by default. --remote compares the aggregates using bounded metadata
only. No video endpoint is requested and no archive member is extracted.
"""
import argparse
from collections import Counter, defaultdict
from decimal import Decimal
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
import sys
from xml.etree import ElementTree
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PLAN_PATH = Path(__file__).with_name("scene-plan.json")
PLAN = json.loads(PLAN_PATH.read_bytes())
REPORT = ROOT / "outputs/scene-index.json"
ENDPOINT = "https://zenodo.org/api/records/"
RECORDS = {
    "workers": ("1218695", "cc-by-4.0"),
    "construction": ("14884208", "cc-by-sa-4.0"),
    "campus": ("3697806", "cc-by-4.0"),
    "corridor": ("15817431", "cc-by-4.0"),
}
ALLOWED = {
    "construction": ["video_scene_descriptions.xlsx"],
    "campus": ["Scenario1VideoAnnotations.zip", "Scenario2VideoAnnotations.zip"],
}


def check(condition, message):
    if not condition:
        raise ValueError(message)


def sha(blob):
    return hashlib.sha256(blob).hexdigest()


def fingerprint(value):
    return sha(json.dumps(value, sort_keys=True, separators=(",", ":")).encode())


def design():
    check(PLAN["schema"] == 1 and set(PLAN["sources"]) == set(RECORDS), "Unexpected sources")
    for key, (code, license_id) in RECORDS.items():
        p = PLAN["sources"][key]
        check(p["id"] == code and p["doi"] == "10.5281/zenodo."+code and
              p["license"] == license_id, "Use pinned releases")
        supplements = p.get("supplements", [])
        check([s["name"] for s in supplements] == ALLOWED.get(key, []), "Unexpected metadata file")
        for s in supplements:
            check(0 < s["bytes"] <= 280_000 and re.fullmatch(r"[0-9a-f]{64}", s["sha256"]),
                  "Unexpected supplement length or checksum")
    for i in (1, 2):
        note = PLAN["cameraNotes"][str(i)]
        check(note["expected"] == list(range(i, 26)) and note["lower"] == [3, 4, 15, 20]
              and note["padding"] == ([3, 5, 8, 13, 15, 19] if i == 1 else [6, 16]),
              "Review the camera exceptions before changing the subset")


def remote(key, name=None):
    """Only fixed Zenodo record JSON and the three named supplements."""
    code, _ = RECORDS[key]
    url = ENDPOINT+code
    limit = 1_200_000
    if name is not None:
        check(name in ALLOWED.get(key, []), "Only the three public metadata supplements are allowed")
        url += "/files/"+name+"/content"
        limit = 280_000
    return subprocess.check_output([
        "curl", "-q", "-fsSL", "--max-time", "45", "--proto", "=https", "--proto-redir", "=https",
        "--max-filesize", str(limit), "--user-agent", "Aetherion-Edge-Vision/source-audit", url,
    ], timeout=50)


def record(key, raw):
    doc = json.loads(raw)
    md = doc["metadata"]
    code, license_id = RECORDS[key]
    source = PLAN["sources"][key]
    files = sorted([[f["key"], f["size"], f["checksum"]] for f in doc["files"]])
    obj = dict(id=str(doc["id"]), doi=doc["doi"], display=md.get("version"), title=md["title"],
               authors=[r["name"] for r in md["creators"]], licence=md["license"]["id"],
               access=md["access_right"], files=files)
    check(obj["id"] == code and obj["doi"] == source["doi"] and obj["access"] == "open" and
          obj["licence"] == license_id and fingerprint(obj) == source["listing"],
          "Source citation, listing or terms changed")
    if key == "corridor":
        check("only for research purposes" in md["description"].lower(), "Review purpose note again")
    if key == "campus":
        check(all(f"F{scene}C{cam}" in md["description"]
                  for scene in [1, 2] for field in ["padding", "lower"]
                  for cam in PLAN["cameraNotes"][str(scene)][field]),
              "Review the publisher's exception list")
    mapping = {f: (count, sig) for f, count, sig in files}
    check(len(mapping) == len(files), "Repeated filename in listing")
    check(all(type(n) is int and n > 0 and re.fullmatch(r"md5:[a-f0-9]{32}", h)
              for n, h in mapping.values()), "Unexpected publisher checksum")
    return mapping


def xml(blob):
    check(b"<!DOCTYPE" not in blob.upper() and b"<!ENTITY" not in blob.upper(),
          "Unexpected XML declaration")
    return ElementTree.fromstring(blob)


def safe_members(blob):
    check(len(blob) <= 280_000, "Oversized metadata file")
    with zipfile.ZipFile(BytesIO(blob)) as archive:
        members = [f for f in archive.infolist() if not f.is_dir()]
        check(len(members) == len({m.filename for m in members}) <= 64 and
              sum(f.file_size for f in members) <= 8_000_000 and
              all(0 <= m.file_size <= 2_000_000 and not (m.flag_bits & 1) for m in members),
              "Unexpected metadata archive layout")
        # Read by member object. No filesystem paths are created.
        return {m.filename: archive.read(m) for m in members}


def workbook(blob):
    files = safe_members(blob)
    strings = ["".join(s.itertext()) for s in xml(files["xl/sharedStrings.xml"])]
    sheet = xml(files["xl/worksheets/sheet1.xml"])
    values = {}
    for row in sheet.findall(".//{*}sheetData/{*}row"):
        n = int(row.get("r"))
        cells = {}
        for cell in row.findall("{*}c"):
            raw = cell.findtext("{*}v")
            if raw is None:
                continue
            col = re.sub(r"[0-9]", "", cell.get("r"))
            if col not in ("A", "C", "F", "N", "P", "Q", "U"):
                continue
            cells[col] = (strings[int(raw)] if cell.get("t") == "s" else raw).strip()
        if cells:
            check(n not in values, "Repeated worksheet row")
            values[n] = cells
    check([values[5][k] for k in ("F", "N", "P", "Q")] ==
          ["Persons", "helmet", "Image interference", "dataset imges"], "Column labels changed")
    rows = [v for k, v in values.items() if k >= 6]
    check({i for i in values if i >= 6} == set(range(6, 142)) and
          len({r["A"] for r in rows}) == 136, "Scene rows changed")
    count = construction(rows)
    check(count["images"] == int(values[6]["U"]) == int(values[4]["U"])+int(values[5]["U"]),
          "Image total differs from the workbook")
    return count


def construction(rows):
    settings = {"construction site": "site", "industrial workshop": "workshop"}
    groups = {k: [] for k in settings.values()}
    for r in rows:
        check(r["C"] in settings and r["N"] in ("yes", "no") and r["P"] and
              re.fullmatch("[1-9][0-9]*", r["F"]) and
              (r["Q"] == "-" or re.fullmatch("[1-9][0-9]*", r["Q"])), "Unknown scene fields")
        groups[settings[r["C"]]].append(r)

    def count(part):
        numeric = [r for r in part if r["Q"] != "-"]
        multi = [r for r in numeric if int(r["F"]) >= 2]
        yes = [r for r in multi if r["N"] == "yes"]
        no = [r for r in multi if r["N"] == "no"]
        return dict(rows=len(part), reported=len(numeric), images=sum(int(r["Q"]) for r in numeric),
                    multiple=len(multi), helmetYes=len(yes), helmetNo=len(no),
                    interference=sum(r["P"] != "no" for r in multi))

    return dict(**count(rows), **{k: count(v) for k, v in groups.items()})


def merge(spans):
    """Treat each row once, including when its own intervals overlap."""
    ordered = []
    for item in spans:
        a, b = item["from"], item["to"]
        check(all(type(x) in (int, Decimal) and Decimal(x).is_finite() for x in (a, b))
              and 0 <= a < b, "Invalid visible interval")
        ordered.append((a, b))
    check(ordered, "Missing visible interval")
    out = []
    for a, b in sorted(ordered):
        if out and out[-1][1] >= a:
            out[-1] = (out[-1][0], max(out[-1][1], b))
        else:
            out.append((a, b))
    return out


def view(rows):
    edges = defaultdict(lambda: [0, 0])
    counts = Counter()
    for row in rows:
        tag = row["category"].strip().casefold()
        role = {"person": 0, "human": 0, "car": 1}.get(tag)
        counts["blank"] += int(not tag)
        counts["rows"] += 1
        spans = merge(row["visible_times"])
        if role is None:
            continue
        counts[("people", "cars")[role]] += 1
        for start, end in spans:
            edges[start][role] += 1
            edges[end][role] -= 1
    # Apply all starts and ends at one time together. Contact at just one
    # endpoint never increases the number with positive-duration overlap.
    people = cars = 0
    pair = with_car = False
    for tick in sorted(edges):
        dp, dc = edges[tick]
        people += dp
        cars += dc
        check(min(people, cars) >= 0, "Inconsistent visible intervals")
        pair |= people >= 2
        with_car |= people >= 2 and cars > 0
    check(not people and not cars, "Unclosed interval")
    return dict(rows=counts["rows"], blank=counts["blank"], people=counts["people"],
                cars=counts["cars"], pair=int(pair), pairAndCar=int(with_car))


def campus(blob, scene):
    notes = PLAN["cameraNotes"][str(scene)]
    cameras = {}
    for name, member in safe_members(blob).items():
        code = re.fullmatch(r"(?:[^/]+/)?bboxF"+str(scene)+r"C([1-9][0-9]?)\.json", name)
        check(code, "Unexpected camera metadata")
        cam = int(code[1])
        check(cam not in cameras, "Repeated view")
        data = json.loads(member, parse_float=Decimal)
        cameras[cam] = view(data["visualObj"])
    check(sorted(cameras) == notes["expected"], "Unexpected camera list")
    skipped = set(notes["lower"] + notes["padding"])

    def gather(keys):
        fields = ("rows", "blank", "people", "cars", "pair", "pairAndCar")
        return dict(views=len(keys), **{k: sum(cameras[i][k] for i in keys) for k in fields})

    return dict(listed=gather(set(cameras)), filtered=gather(set(cameras)-skipped),
                lower=len(notes["lower"]), padded=len(notes["padding"]), excluded=len(skipped))


def collect(get=remote):
    design()
    scans = {}
    for key in RECORDS:
        entries = record(key, get(key))
        packets = []
        for spec in PLAN["sources"][key].get("supplements", []):
            n = spec["name"]
            buf = get(key, n)
            check(len(buf) == spec["bytes"] and sha(buf) == spec["sha256"], "Supplement changed")
            check((len(buf), "md5:"+hashlib.md5(buf, usedforsecurity=False).hexdigest()) == entries[n],
                  "Different from publisher listing")
            packets.append(buf)
        if key == "workers":
            check(all(k.endswith(".mp4") for k in entries), "Check worker file types")
            rows = Counter(h for n, h in entries.values())
            scans[key] = dict(entries=len(entries), distinctMD5=len(rows),
                              repeatedGroups=sum(v > 1 for v in rows.values()))
        elif key == "construction":
            scans[key] = workbook(packets[0])
        elif key == "campus":
            scans[key] = [campus(buf, i) for i, buf in enumerate(packets, 1)]
        else:
            check(len(entries) == 1 and next(iter(entries)).endswith(".zip"), "Check corridor source")
            scans[key] = dict(archives=len(entries), listingOnly=True)
    return dict(schema=1, planSHA256=sha(PLAN_PATH.read_bytes()),
                audit="metadata-only", newRecordings=0, reviewedQuietMS=0, **scans)


def validate(result):
    design()
    check(set(result) == {"schema", "planSHA256", "audit", "newRecordings", "reviewedQuietMS", *RECORDS}
          and result["schema"] == 1 and result["audit"] == "metadata-only" and
          result["planSHA256"] == sha(PLAN_PATH.read_bytes()) and
          result["newRecordings"] == result["reviewedQuietMS"] == 0, "Unexpected report")
    check(result["workers"] == dict(entries=16, distinctMD5=14, repeatedGroups=2)
          and result["corridor"] == dict(archives=1, listingOnly=True), "Unexpected listing count")
    w = result["construction"]
    fields = {"rows", "reported", "images", "multiple", "helmetYes", "helmetNo", "interference"}
    check(set(w) == fields | {"site", "workshop"} and set(w["site"]) == set(w["workshop"]) == fields
          and all(w[f] == w["site"][f] + w["workshop"][f] for f in fields)
          and w["rows"] == 136 and w["images"] == 12135, "Workbook totals disagree")
    for sub in [w, w["site"], w["workshop"]]:
        check(all(type(sub[f]) is int and sub[f] >= 0 for f in fields) and
              sub["interference"] <= sub["multiple"] == sub["helmetYes"]+sub["helmetNo"]
              <= sub["reported"] <= sub["rows"] and sub["images"] >= sub["reported"],
              "Invalid scene counts")
    check(len(result["campus"]) == 2, "Require both scenarios")
    for scene, r in enumerate(result["campus"], 1):
        notes = PLAN["cameraNotes"][str(scene)]
        a, b = r["listed"], r["filtered"]
        check(set(r) == {"listed", "filtered", "lower", "padded", "excluded"}
              and r["lower"] == len(notes["lower"]) and r["padded"] == len(notes["padding"])
              and r["excluded"] == len(set(notes["padding"]+notes["lower"]))
              and a["views"] == len(notes["expected"]) == b["views"]+r["excluded"],
              "Wrong camera subset")
        check(set(a) == set(b) == {"views", "rows", "blank", "people", "cars", "pair", "pairAndCar"}
              and all(type(a[k]) is int and type(b[k]) is int and 0 <= b[k] <= a[k] for k in a),
              "Unexpected camera aggregate")
        for part in (a, b):
            check(part["rows"] >= part["blank"]+part["people"]+part["cars"] and
                  part["pairAndCar"] <= part["pair"] <= part["views"] and
                  2*part["pair"] <= part["people"] and part["pairAndCar"] <= part["cars"],
                  "Invalid overlap count")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--remote", action="store_true",
                     help="Fetch four Zenodo records and the three pinned metadata supplements")
    args = cli.parse_args()
    report = json.loads(REPORT.read_bytes())
    validate(report)
    if args.remote:
        check(collect() == report, "New observations differ from the published result")
        print("Publisher metadata and the three checksummed supplements match")
    print("Scene rows", report["construction"]["rows"], "camera files",
          sum(r["listed"]["views"] for r in report["campus"]))
    print("New evaluation recordings", report["newRecordings"])


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, IndexError, zipfile.BadZipFile,
            subprocess.SubprocessError, ElementTree.ParseError) as exc:
        sys.exit(str(exc))
