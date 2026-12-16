"""Audit the construction labels and workbook without retrieving image pixels.

The --remote option reads a fixed Zenodo record, the workbook and the small
tail of the ZIP starting at classes.txt. No member name is extracted to disk.
Only aggregate counts are saved with the project. Python 3.10+.
"""
import argparse
from collections import Counter
from decimal import Decimal, InvalidOperation
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from urllib.request import HTTPRedirectHandler, build_opener, Request
from zipfile import ZipFile, BadZipFile

if __package__:
    from . import scene_scan as scan
else:
    import scene_scan as scan

check, sha = scan.check, scan.sha
ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT/"outputs/site-labels.json"
ARCHIVE = "person_detection_construction_sites_dataset.zip"
URL = "https://zenodo.org/api/records/14884208/files/"+ARCHIVE+"/content"
LENGTH = 6960752905
BEGIN = 6956318484
DIRECTORY = 6958290151
INDEX_SHA = "9a8571ff744e16805bfc70b2a0404b561dc462d4c2b1dcd497a2963c58d6b147"
LABELS_SHA = "dc9d3fdd7ea9448e1d81e1b808a2f2731d92d51d80b434dac54ba99a3e430428"
BOOK = scan.PLAN["sources"]["construction"]["supplements"][0]
SCOPES = ("both", "site", "workshop")
TOLERANCE = {"strict": Decimal(0), "tolerant": Decimal("0.000001")}
FIELDS = ("files", "excluded", "empty", "usable", "personBoxes", "smallBoxes",
          "pair", "smallPair", "helmetYes", "helmetNo")
NAME = r"Video[1-9][0-9]*(?:_[LR])?"
CLASS = "0"


class SameSource(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError("Unexpected redirect")


def remote():
    scan.design()
    listing = scan.record("construction", scan.remote("construction"))
    check(listing[ARCHIVE] == (LENGTH, "md5:4a4933aaead561235f88f5ee64b833c7"),
          "Archive listing changed")
    book = scan.remote("construction", BOOK["name"])
    check(sha(book) == BOOK["sha256"] and len(book) == BOOK["bytes"], "Workbook changed")
    headers = {"User-Agent": "Aetherion-Edge-Vision/labels", "Accept-Encoding": "identity",
               "Range": f"bytes={BEGIN}-{LENGTH-1}"}
    req = Request(URL, headers=headers)
    with build_opener(SameSource()).open(req, timeout=100) as response:
        check(response.status == 206 and response.geturl() == URL and
              response.headers.get("Content-Range") == f"bytes {BEGIN}-{LENGTH-1}/{LENGTH}" and
              response.headers.get("Content-Encoding", "identity") == "identity",
              "No bounded access to the annotation tail")
        buf = response.read(LENGTH-BEGIN+1)
        check(len(buf) == LENGTH-BEGIN, "Wrong length")
    return book, buf


def settings(book):
    check(sha(book) == BOOK["sha256"], "Workbook digest changed")
    scan.workbook(book)
    files = scan.safe_members(book)
    strings = ["".join(s.itertext()) for s in scan.xml(files["xl/sharedStrings.xml"])]
    sheet = scan.xml(files["xl/worksheets/sheet1.xml"])
    groups = {}
    for row in sheet.findall(".//{*}row"):
        if not 6 <= int(row.get("r")) <= 141:
            continue
        cells = {}
        for c in row.findall("{*}c"):
            ref = re.sub("[0-9]", "", c.get("r"))
            if ref not in ("A", "C", "N", "Q"):
                continue
            v = c.findtext("{*}v")
            cells[ref] = (strings[int(v)] if c.get("t") == "s" else v).strip()
        if cells["Q"] == "-":
            continue
        key = cells["A"].replace(" ", "")
        place = {"construction site": "site", "industrial workshop": "workshop"}[cells["C"]]
        check(key not in groups and re.fullmatch(NAME, key), "Unknown scene identifier")
        groups[key] = (place, cells["N"], int(cells["Q"]))
    check(len(groups) == 110, "Different workbook groups")
    return groups


def records(buf, meta):
    check(len(buf) == LENGTH-BEGIN and sha(buf[:DIRECTORY-BEGIN]) == LABELS_SHA
          and sha(buf[DIRECTORY-BEGIN:]) == INDEX_SHA, "Label tail or ZIP listing changed")
    with ZipFile(BytesIO(buf)) as z:
        files = [entry for entry in z.infolist() if not entry.is_dir()]
        check(len(files) == len({s.filename for s in files}) == 24271, "Repeated member name")
        images, labels = set(), {}
        for row in files:
            name = row.filename
            if name == "classes.txt":
                check(row.header_offset == 0 and row.file_size == 8 and
                      z.read(row).strip() == b"person", "Changed class listing")
                continue
            pair = re.fullmatch(r"(images|labels)/(("+NAME+r")_[0-9]+)\.(jpeg|txt)", name)
            check(pair and not row.flag_bits & 1, "Unexpected archive member")
            if pair[1] == "images":
                check(pair[4] == "jpeg" and row.header_offset < 0 and row.file_size > 0,
                      "Unexpected image entry")
                images.add(pair[2])
            else:
                check(pair[4] == "txt" and 0 < row.header_offset < DIRECTORY-BEGIN and
                      0 <= row.file_size < 1024 and row.compress_size < 1024,
                      "Unexpected label member")
                labels[pair[2]] = (pair[3], row)
        check(len(images) == len(labels) == 12135 and images == labels.keys(),
              "Image/label pairing failed")
        counted = Counter(scene for scene, _ in labels.values())
        check(counted == {k: v[2] for k, v in meta.items()}, "Workbook image counts differ")
        for scene, entry in labels.values():
            yield scene, z.read(entry).decode("ascii")


def label(text):
    values = text.split()
    check(len(values) == 5 and values[0] in ("0", "1"), "Unexpected class or field count")
    if values[0] != CLASS:
        return "unknown", None
    x, y, w, h = [Decimal(v) for v in values[1:]]
    check(all(v.is_finite() for v in (x, y, w, h)), "Non-finite coordinate")
    if w <= 0 or h <= 0:
        return "outside", None
    # Interpret the five fields as class, center x/y, width and height.
    excess = max(w/2-x, h/2-y, x+w/2-1, y+h/2-1)
    status = "inside" if excess <= 0 else "edge" if excess <= TOLERANCE["tolerant"] else "outside"
    return status, (h*9 <= 1)


def tally(rows, meta):
    totals = Counter()
    buckets = {(mode, scope): Counter() for mode in TOLERANCE for scope in SCOPES}
    used = {k: set() for k in buckets}
    for scene, text in rows:
        place, helmet, _ = meta[scene]
        points = [label(line) for line in text.splitlines() if line.strip()]
        totals.update(s for s, tiny in points)
        for mode in TOLERANCE:
            reject = any(state in ("outside", "unknown") or
                         (state == "edge" and mode == "strict") for state, _ in points)
            for key in ((mode, "both"), (mode, place)):
                b = buckets[key]
                b["files"] += 1
                if reject:
                    b["excluded"] += 1
                    continue
                if not points:
                    b["empty"] += 1
                    continue
                small = sum(tiny for _, tiny in points)
                b["usable"] += 1
                b["personBoxes"] += len(points)
                b["smallBoxes"] += small
                b["pair"] += len(points) >= 2
                if small >= 2:
                    b["smallPair"] += 1
                    b["helmetYes" if helmet == "yes" else "helmetNo"] += 1
                    used[key].add(scene)
    result = []
    for (mode, place), values in buckets.items():
        result.append(dict(mode=mode, place=place, groups=len(used[mode, place]),
                           **{k: values[k] for k in FIELDS}))
    issues = {k: totals[k] for k in ("inside", "edge", "outside", "unknown")}
    return dict(records=issues, rows=result)


def collect(book, buf):
    meta = settings(book)
    return dict(schema=1, record="10.5281/zenodo.14884208", version="v2", license="CC BY-SA 4.0",
                workbookSHA256=BOOK["sha256"], labelsSHA256=LABELS_SHA, directorySHA256=INDEX_SHA,
                annotationBytes=DIRECTORY-BEGIN, directoryBytes=LENGTH-DIRECTORY,
                smallHeight="1/9", edgeTolerance=str(TOLERANCE["tolerant"]), newRecordings=0,
                **tally(records(buf, meta), meta))


def validate(report):
    check(report["schema"] == 1 and report["record"] == "10.5281/zenodo.14884208" and
          report["version"] == "v2" and report["license"] == "CC BY-SA 4.0"
          and report["workbookSHA256"] == BOOK["sha256"] and report["labelsSHA256"] == LABELS_SHA
          and report["directorySHA256"] == INDEX_SHA and report["annotationBytes"] == DIRECTORY-BEGIN
          and report["directoryBytes"] == LENGTH-DIRECTORY and report["smallHeight"] == "1/9"
          and report["edgeTolerance"] == "0.000001" and report["newRecordings"] == 0, "Wrong source")
    data = report["records"]
    check(set(data) == {"inside", "edge", "outside", "unknown"} and
          all(type(n) is int and n >= 0 for n in data.values()) and sum(data.values()) == 17576,
          "Check category and coordinate counts")
    matrix = report["rows"]
    check(len(matrix) == 6, "Missing filters")
    for i, row in enumerate(matrix):
        check(set(row) == set(FIELDS) | {"mode", "place", "groups"} and
              row["mode"] == list(TOLERANCE)[i//3] and row["place"] == SCOPES[i%3] and
              all(type(row[k]) is int and row[k] >= 0 for k in FIELDS+("groups",)),
              "Invalid row")
        check(row["excluded"]+row["empty"]+row["usable"] == row["files"] and
              row["usable"] >= row["pair"] >= row["smallPair"] >= row["groups"] and
              row["personBoxes"] >= row["smallBoxes"] >= 2*row["smallPair"] and
              row["smallPair"] == row["helmetYes"]+row["helmetNo"], "Group totals do not add up")
    for j in [0, 3]:
        a, b, c = matrix[j:j+3]
        check(a["files"] == 12135 and all(a[k] == b[k]+c[k] for k in FIELDS+("groups",)),
              "Mismatched scene totals")
    for strict, loose in zip(matrix[:3], matrix[3:]):
        check(strict["files"] == loose["files"] and strict["excluded"] >= loose["excluded"] and
              all(strict[k] <= loose[k] for k in ("usable", "smallBoxes", "smallPair", "pair")),
              "Tolerance cannot remove a retained file")
    return report


def encoded(data):
    return (json.dumps(validate(data), indent=2)+"\n").encode("ascii")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--remote", action="store_true", help="Verify the workbook and label-only ranges")
    args = parser.parse_args()
    material = REPORT.read_bytes()
    expected = collect(*remote()) if args.remote else json.loads(material)
    check(encoded(expected) == material, "Label census differs")
    print("12,135 paired filenames, 110 scene rows,", expected["records"])
    for row in expected["rows"][::3]:
        print(row["mode"], row["smallPair"], "candidate images in", row["groups"], "scene rows")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, BadZipFile, InvalidOperation) as error:
        sys.exit(str(error))
