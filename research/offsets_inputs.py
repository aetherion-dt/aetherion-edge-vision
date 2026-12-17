"""Read the exact public MEVA KF1 annotation revision specified before the test.

Download only clock metadata and action labels. No pixel data, geometry,
trajectories, actor table, identity or GPS data are needed for this audit.
Keep the local cache private and separate from the demonstration.
"""
import argparse
from collections import Counter
from dataclasses import dataclass
from datetime import datetime
from hashlib import sha256
from http.client import IncompleteRead
import json
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.parse import quote, urlencode
from urllib.request import Request

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT/"work"/"offsets"
PIN = "c54752da872ee683d881962cbe3212253c812ce4d6d0378071348f1039c0bd5d"
SOURCE = ROOT/"research"/"offsets-plan.json"
API = "https://gitlab.kitware.com/api/v4/projects/meva%2Fmeva-data-repo/repository/"
NAME = re.compile(r"2018-03-\d\d\.\d\d-\d\d-\d\d\.\d\d-\d\d-\d\d\.(school|admin|hospital|bus)\.G\d{3}")
LIMIT = 1_000_000


def check(value, message):
    if not value:
        raise ValueError(message)


def unique(items):
    out = {}
    for k, v in items:
        check(k not in out, "Duplicate field")
        out[k] = v
    return out


def encode(data):
    return (json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False)+"\n").encode()


def digest(raw):
    return sha256(raw).hexdigest()


def plan():
    raw = SOURCE.read_bytes()
    check(digest(raw) == PIN, "Different registration")
    return json.loads(raw, object_pairs_hook=unique)


def valid(path, create=False):
    parent = path.parent
    check(parent == WORK and path.name and not path.is_symlink(), "Expected a private cache file")
    for folder in (ROOT/"work", WORK):
        check(not folder.is_symlink(), "Do not use a redirected work directory")
        if create:
            folder.mkdir(mode=0o700, exist_ok=True)
        check(folder.is_dir() and folder.resolve() == folder, "Missing private cache directory")
    if path.exists():
        info = path.stat()
        check(path.is_file() and info.st_nlink == 1 and info.st_size <= LIMIT, "Unsafe input file")


def create(path, data):
    valid(path, True)
    check(len(data) <= LIMIT, "Oversized cache entry")
    with open(path, "xb", opener=lambda name, flags: os.open(name, flags, 0o600)) as f:
        f.write(data)


def request(tail):
    # Never send an API credential or follow a redirect out of the repository.
    from urllib.request import HTTPRedirectHandler, build_opener

    class Fixed(HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            return None

    req = Request(API+tail, headers={
        "User-Agent": "AetherionEdgeVision/1.0 (+https://github.com/aetherion-dt/aetherion-edge-vision)",
        "Accept-Encoding": "identity"})
    for trial in range(4):
        time.sleep(0.85)
        try:
            with build_opener(Fixed()).open(req, timeout=35) as f:
                check(f.status == 200 and f.geturl() == req.full_url, "Unexpected response")
                content = f.read(LIMIT+1)
                check(len(content) <= LIMIT and not content.lstrip().startswith(b"<"), "Bad input")
                h = f.headers.get("X-Gitlab-Content-Sha256")
                check(not h or h == digest(content), "Response hash mismatch")
                return content
        except HTTPError as e:
            if e.code == 404:
                return None
            if e.code not in (408, 429, 500, 502, 503, 504) or trial == 3:
                raise
            delay = e.headers.get("Retry-After", "")
            time.sleep(int(delay) if delay.isdecimal() else 15*(trial+1))
        except (OSError, IncompleteRead):
            if trial == 3:
                raise
            time.sleep(5*(trial+1))


def resource(spec, path):
    return request("files/"+quote(path, safe="")+"/raw?ref="+spec["source"]["revision"])


def metadata(spec, fetch=False):
    result = {}
    for tag, pin in spec["source"]["files"].items():
        dst = WORK/(tag+".txt")
        valid(dst, fetch)
        existing = dst.exists()
        check(existing or fetch, "Run offsets_inputs.py --fetch table first")
        raw = dst.read_bytes() if existing else resource(spec, pin["path"])
        check(raw is not None and len(raw) == pin["bytes"] and digest(raw) == pin["sha256"],
              "Unexpected source bytes for "+tag)
        if not existing:
            create(dst, raw)
        result[tag] = raw.decode("utf-8").splitlines()
    return result


@dataclass(frozen=True, order=True)
class Pair:
    a: str
    b: str
    slot: str
    offset: int
    precision: int

    @property
    def cameras(self):
        return self.a[-4:]+"-"+self.b[-4:]

    @property
    def group(self):
        if self.cameras == "G340-G424":
            return "discovery"
        return "comparison" if self.offset else "zero"


def stamp(name):
    check(NAME.fullmatch(name), "Malformed MEVA ground clip name")
    return datetime.strptime(name[:19], "%Y-%m-%d.%H-%M-%S")


def filename_offset(a, b):
    return int((stamp(a)-stamp(b)).total_seconds())*30


def ids(pairs):
    return sorted({k for p in pairs for k in (p.a, p.b)})


def inventory(spec, meta):
    check(meta["clips"][:2] == ["769 meva clips", "760 eo, 9 ir"], "Unknown annotation list")
    labels = set(meta["clips"][2:])
    check(len(labels) == len(meta["clips"])-2 and all(NAME.fullmatch(i) for i in labels),
          "Invalid clip list")
    check(len(meta["classes"]) == len(set(meta["classes"])) == 37, "Unknown action vocabulary")
    table = unique((a, vals) for a, *vals in (r.split() for r in meta["clock"]))
    c = Counter(rows=len(table), labelSet=len(labels), labelSetInTable=len(labels & table.keys()))
    groups = {}
    pairs = []
    for a, (slot, _, group, b, shift, prec) in table.items():
        stamp(a)
        if b in ("self", "no-reference-clip"):
            check(shift == "0" and prec == ("0" if b == "self" else "-1"), "Unexpected sentinel")
            c["self" if b == "self" else "none"] += 1
            continue
        offset = int(shift)
        check(offset == -filename_offset(a, b) and prec == "30", "Unexpected offset convention")
        c["named"] += 1
        c["namedNonzero" if offset else "namedZero"] += 1
        row = Pair(a, b, slot, offset, int(prec))
        counts = groups.setdefault(row.cameras, Counter())
        counts["zero" if offset == 0 else "opposite"] += 1
        if b not in table:
            c["orphan"] += 1
            counts["missingTarget"] += 1
            continue
        if offset:
            c["bothListedNonzero"] += 1
        check(table[b][0] == slot and table[b][3] == "self" and table[b][2] == group,
              "Inconsistent reference or time slot")
        if a in labels and b in labels:
            check(abs(offset) <= 240, "Comparison windows would be truncated")
            pairs.append(row)
            c["nonzero"] += bool(offset)
            c[row.group] += 1
    c["paired"] = len(pairs)
    c["pairedInputs"] = len(ids(pairs))
    c["primarySlots"] = len({r.slot for r in pairs if r.group == "comparison"})
    check(c == spec["known"]["counts"], "Cohort counts differ from the registration")
    discovery = set(ids(r for r in pairs if r.group == "discovery"))
    check(set(spec["known"]["inspectedParkingFiles"]) <= discovery and
          discovery.isdisjoint(ids(r for r in pairs if r.group != "discovery")), "Cohorts overlap")
    return sorted(pairs), c, groups


def activities(raw, vocabulary):
    """Return only class, first frame and duplicate count from each public label file."""
    import yaml
    check(len(raw) <= LIMIT and len(vocabulary) == 37, "Input outside the registered bounds")
    text = raw.decode("utf-8-sig")
    # No constructors, aliases or secondary documents. Only simple, flat
    # records are expected from this release. Limit depth before loading.
    for token in yaml.scan(text, Loader=yaml.SafeLoader):
        check(not isinstance(token, (yaml.tokens.AliasToken, yaml.tokens.AnchorToken,
                                     yaml.tokens.TagToken)), "Unexpected metadata token")
    depth = 0
    for e in yaml.parse(text, Loader=yaml.SafeLoader):
        if isinstance(e, yaml.events.CollectionStartEvent):
            depth += 1
        if isinstance(e, yaml.events.CollectionEndEvent):
            depth -= 1
        check(0 <= depth <= 20, "Unexpected label nesting")
    entries = yaml.safe_load(text)
    check(type(entries) is list and 0 < len(entries) <= 5000, "Unexpected label list")
    found = []
    marked_empty = meta_empty = False
    for obj in entries:
        check(type(obj) is dict and len(obj) == 1, "Unexpected KPF record")
        if "meta" in obj:
            # Older files mark an empty clip in a single metadata line.
            if isinstance(obj["meta"], str) and re.search(r" was marked empty[-_]37$", obj["meta"]):
                meta_empty = True
            continue
        row = obj.get("act")
        check(type(row) is dict and type(row.get("act2")) is dict and len(row["act2"]) == 1,
              "Unrecognized action type")
        key, = row["act2"]
        # The source status table lists empty_37 separately from the 37
        # actions. This explicit no-action marker must never become an onset.
        if key == "empty_37":
            check(not marked_empty and not row.get("actors"), "Bad empty marker")
            marked_empty = True
            continue
        check(key in vocabulary, "Action outside the registered vocabulary")
        spans = row.get("timespan")
        check(type(spans) is list and spans, "Missing activity timespan")
        instants = []
        for part in spans:
            check(type(part) is dict and set(part) == {"tsr0"}, "Unknown time convention")
            limits = part["tsr0"]
            check(type(limits) is list and len(limits) == 2 and all(type(x) is int for x in limits)
                  and 0 <= limits[0] <= limits[1] <= 18000, "Invalid frame interval")
            instants.append(limits[0])
        found.append((vocabulary.index(key), min(instants)))
    check(bool(found) != (marked_empty or meta_empty), "Expected actions or one explicit empty marker")
    return dict(bytes=len(raw), sha256=digest(raw), duplicates=len(found)-len(set(found)),
                starts=[list(v) for v in sorted(set(found))])


def label_file(spec, name):
    stamp(name)
    folder = spec["source"]["labelFolder"]+name[:10]+"/"
    tail = name+".activities.yml"
    for hh in dict.fromkeys((name.split(".")[2][:2], name[11:13])):
        body = resource(spec, folder+hh+"/"+tail)
        if body is not None:
            return body
    matches = []
    for page in range(1, 55):
        req = "tree?"+urlencode(dict(ref=spec["source"]["revision"], path=folder.rstrip("/"),
                                    recursive="true", page=page, per_page=100))
        raw = request(req)
        check(raw is not None, "Missing label day")
        group = json.loads(raw, object_pairs_hook=unique)
        check(type(group) is list, "Expected tree listing")
        matches.extend(item["path"] for item in group if item["name"] == tail)
        if len(group) < 100:
            break
    else:
        raise ValueError("Incomplete directory listing")
    check(len(matches) == 1 and re.fullmatch(re.escape(folder)+r"\d\d/"+re.escape(tail), matches[0]),
          "Missing or ambiguous activity file")
    content = resource(spec, matches[0])
    check(content is not None, "Missing activity file")
    return content


def file_for(name):
    stamp(name)
    return WORK/(digest(name.encode())+".json")


def verify_label(record):
    check(type(record) is dict and set(record) == {"sha256", "bytes", "duplicates", "starts"}
          and re.fullmatch(r"[0-9a-f]{64}", record["sha256"]), "Corrupt local digest")
    starts = record["starts"]
    check(type(record["bytes"]) is int and 0 <= record["bytes"] <= LIMIT
          and type(record["duplicates"]) is int and record["duplicates"] >= 0 and
          type(starts) is list and len(starts)+record["duplicates"] <= 5000, "Corrupt counts")
    check(all(type(v) is list and len(v) == 2 and type(v[0]) is type(v[1]) is int
              and 0 <= v[0] < 37 and 0 <= v[1] <= 18000 for v in starts), "Invalid reduced times")
    check(all(a < b for a, b in zip(starts, starts[1:])), "Repeated or unordered start")


def records(spec, meta, pairs, fetch=False):
    docs = {}
    names = ids(pairs)
    for i, name in enumerate(names):
        path = file_for(name)
        valid(path, fetch)
        if not path.exists():
            check(fetch, "Run offsets_inputs.py --fetch actions first")
            try:
                doc = activities(label_file(spec, name), meta["classes"])
                verify_label(doc)
                create(path, encode(doc))
            except Exception as exc:
                raise ValueError(f"Activity input {i+1} of {len(names)} failed verification") from exc
        raw = path.read_bytes()
        saved = json.loads(raw, object_pairs_hook=unique)
        verify_label(saved)
        check(raw == encode(saved), "Noncanonical record")
        docs[name] = saved
        if fetch and ((i+1) % 20 == 0 or i+1 == len(names)):
            print("Verified public activity files", i+1, "of", len(names), flush=True)
    return docs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", choices=["table", "actions"])
    args = parser.parse_args()
    spec = plan()
    meta = metadata(spec, bool(args.fetch))
    pairs, counts, _ = inventory(spec, meta)
    print(counts["rows"], "table rows,", len(pairs), "paired clips")
    if args.fetch != "table":
        docs = records(spec, meta, pairs, args.fetch == "actions")
        print(len(docs), "inputs", digest(encode(docs)))


if __name__ == "__main__":
    main()
