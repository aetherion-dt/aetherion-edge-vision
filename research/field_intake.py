"""Check local field-study intake. No model, network, media export or identification.

See field-intake.md. Commands with a study name only read from work/field/<name>/.
History is available from a plain checkout without private recordings or FFmpeg.
"""

import argparse
from collections import defaultdict
from decimal import Decimal, InvalidOperation
from hashlib import sha1, sha256
import json
from pathlib import Path
import re
import subprocess

if __package__:
    from . import field_exposure, focus_media, media_audit, packet_clock
else:
    import field_exposure, focus_media, media_audit, packet_clock


ROOT = Path(__file__).resolve().parents[1]
PLAN_FILE = ROOT / "research/field-intake-plan.json"
PLAN = json.loads(PLAN_FILE.read_bytes())
GOAL, SAMPLE = PLAN["collection"], PLAN["sampling"]
TOKEN = r"[a-f0-9]{16}"
DIGEST = r"[a-f0-9]{64}"
COLUMNS = """sha256 receipt scene split purpose exposure family site session pools
             inMS outMS sessionMS farView multiplePeople borderline checks""".split()
ATTESTATIONS = """originVerified researchPermitted withdrawalPlan reviewedForOverlap
                  groupingsVerified clocksVerified""".split()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()


def digest(value):
    return sha256(canonical(value)).hexdigest()


def matches(value, pattern):
    return isinstance(value, str) and bool(re.fullmatch(pattern, value)) and len(set(value)) > 1


def exact(obj, fields):
    return type(obj) is dict and set(obj) == set(fields)


def unique(pairs):
    data = dict(pairs)
    require(len(data) == len(pairs), "Duplicate JSON field")
    return data


def read(path):
    require(path.is_file() and path.resolve() == path, "Missing file or symbolic link")
    return json.loads(path.read_bytes(), object_pairs_hook=unique)


def write_new(path, value):
    require(path.resolve() == path, "Unexpected destination")
    with path.open("x", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, indent=2, allow_nan=False)
        f.write("\n")


# These precise files and their parent recordings were seen in development.
# The frozen collection plan remains unchanged. This supplementary check
# cannot identify a re-encode, a different angle or the same site by itself.
CAMPUS = {
    "research/two-view-inputs.json": "fed0bf652361f8631a3231b56866ab121775245d26ab0558c47d23cee4993838",
    "media/bands-assets.json": "cce8b2d3291598483228e4abf403251a9acefb22f1798a1692644e7cc43663b9",
    "media/campus-17.jpg": "39e309cb80aa30e16267079b4145686586ab1d81c37a720fb0aa3e637f570f9c",
    "media/campus-24.jpg": "23bb41aa8ea787bb4ad0a19fe7fb0aff450eae3a7b82b34a809894a4c8108ebf",
}
# A regular output clock does not turn a time-lapse into real-time footage.
TIME_LAPSE_SHA1 = "8a8ff1d4206da72424d33f52fe8c334445b5957d"


def campus_sources():
    for filename, expected in CAMPUS.items():
        require(media_audit.digest(filename) == expected, "Changed campus source list")
    items = media_audit.read("media/bands-assets.json")["images"]
    movies = media_audit.read("research/two-view-inputs.json")["videos"]
    hashes = set()
    for camera in ("17", "24"):
        row = items[camera]
        require(row["file"] == f"bands-{camera}.jpg" and
                media_audit.digest("media/"+row["file"]) == row["sha256"], "Changed contact sheet")
        hashes.update([row["sha256"], movies[camera]["sha256"], CAMPUS[f"media/campus-{camera}.jpg"]])
    require(len(hashes) == 6, "Missing campus recordings or excerpts")
    return hashes


def history():
    """Keep the discovery snapshot reproducible. For registration use current_history()."""
    for name, expected in PLAN["history"].items():
        require(media_audit.digest(name) == expected, "Recheck the prior inventory before adding data")
    ledger = media_audit.read("media/provenance.json")
    summary = media_audit.verify(ledger)
    originals, clips = ledger["origins"].values(), ledger["clips"].values()
    cauca = media_audit.read(ledger["datasets"]["cauca"]["inventory"])
    gmd = media_audit.read("outputs/temporal-trial.json")["inventory"]
    full = ({r["sha256"] for r in clips} | {r["sha256"] for r in cauca} |
            {r[0] for r in gmd} |
            {r["verifiedSHA256"] for r in originals if r["sourceBytes"] == r["verifiedBytes"]})
    # Retain the one partial digest explicitly as a prefix, never as a whole-file hash.
    prefixes = [(r["verifiedBytes"], r["verifiedSHA256"])
                for r in originals if r["sourceBytes"] > r["verifiedBytes"]]
    legacy = {r["sourceSHA1"] for r in originals if r.get("sourceSHA1")}
    # The frozen ledger is a historical snapshot. Include all later examples
    # and the original files screened and rejected during media selection.
    supplement = focus_media.manifest()
    screened, screened_sha1 = focus_media.verify(supplement)
    full.update(screened)
    full.update(campus_sources())
    legacy.update(screened_sha1)
    additions = sum(bool(x["seconds"]) for x in supplement["sources"])
    counts = dict(demoExcerpts=summary["clips"]+additions, demoOrigins=summary["origins"]+additions,
                  campusOriginals=2, campusSheets=4, campusSessions=1,
                  extraPhotos=len(supplement["sources"])-additions,
                  additionalScreened=len(supplement["alsoViewed"]), focusManifest=focus_media.PIN,
                  relatedGroups=summary["knownGroups"]+additions, unknownLocations=summary["unknownLocations"],
                  cauca=len(cauca), gmd=len(gmd), fullSHA256=len(full),
                  sourceSHA1=len(legacy), prefixSHA256=len(prefixes),
                  reusableAsUnseen=ledger["newHoldoutCount"])
    return counts, full, legacy, prefixes


def current_history():
    """Include later exclusions before registering or verifying any private study."""
    return field_exposure.supplement(history())


def inspect_source(path, expected, prior):
    """Check the original bytes, then read container metadata on this host."""
    _, full, legacy, prefixes = prior
    require(expected not in full, "Previously used recording or excerpt")
    require(path.is_file() and path.resolve() == path, "Missing source or symbolic link")
    whole = sha256()
    old = sha1(usedforsecurity=False)
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            whole.update(block)
            old.update(block)
        require(whole.hexdigest() == expected, "Source digest mismatch")
        require(old.hexdigest() != TIME_LAPSE_SHA1, "Time-lapse cannot establish elapsed time")
        require(old.hexdigest() not in legacy, "Previously used source")
        for count, known in prefixes:
            if f.tell() >= count:
                f.seek(0)
                require(sha256(f.read(count)).hexdigest() != known, "Previously verified source prefix")
                f.seek(0, 2)
    cmd = ["ffprobe", "-v", "error", "-protocol_whitelist", "file",
           "-format_whitelist", "mov,avi,matroska,webm,mpegts,mpeg",
           "-select_streams", "v:0", "-show_entries", "stream=width,height,duration:format=duration,format_name",
           "-of", "json", str(path)]
    raw = subprocess.run(cmd, check=True, capture_output=True, timeout=90)
    meta = json.loads(raw.stdout)
    stream = meta["streams"][0]
    # Do not use the container (which can include an audio tail) as the
    # video duration. Only a narrow packet-based fallback is permitted.
    w, h = stream["width"], stream["height"]
    require(type(w) is type(h) is int and min(w, h) > 0, "Unknown video size")
    reported = stream.get("duration")
    if reported in (None, "", "N/A") and meta.get("format", {}).get("format_name") == "matroska,webm":
        local = packet_clock.probe(path)
        video = local["streams"][0]
        require((video["width"], video["height"]) == (w, h), "Video stream changed")
        return min(w, h), max(w, h), packet_clock.webm_limit(local)
    require(reported not in (None, "", "N/A"), "Missing video stream duration")
    duration = Decimal(reported)
    require(duration.is_finite() and duration > 0, "Unknown video stream duration")
    container = meta.get("format", {}).get("duration")
    if container not in (None, "", "N/A"):
        bound = Decimal(container)
        require(bound.is_finite() and bound > 0, "Invalid container duration")
        duration = min(duration, bound)
    return min(w, h), max(w, h), int(duration*1000)


def local_inspector(directory, prior):
    sources, receipts = {}, set()

    def inspect(row):
        key = row["sha256"]
        receipt = row["receipt"]
        if receipt not in receipts:
            path = directory / "rights" / receipt
            require(path.resolve() == path and path.is_file() and path.stat().st_size > 0,
                    "Missing rights documentation")
            require(sha256(path.read_bytes()).hexdigest() == receipt, "Rights document changed")
            receipts.add(receipt)
        if key not in sources:
            sources[key] = inspect_source(directory / "media" / key, key, prior)
        return sources[key]

    return inspect


def union_ms(spans):
    total = end = 0
    for a, b in sorted(spans):
        total += max(0, b - max(a, end))
        end = max(end, b)
    return total


def validate(row, inspect):
    require(exact(row, COLUMNS), "Missing or unexpected field")
    require(exact(row["checks"], ATTESTATIONS) and all(v is True for v in row["checks"].values()),
            "Incomplete source, permission or overlap review")
    for key in ("sha256", "receipt"):
        require(matches(row[key], DIGEST), "Use a checked SHA-256")
    require(row["scene"] in PLAN["classes"], "Unknown scene")
    require(row["split"] in ("development", "reserved"), "Unknown split")
    require(row["purpose"] in ("sample", "quiet"), "Unknown purpose")
    require(row["exposure"] in ("unseen", "seen"), "Unknown exposure")
    require(row["split"] != "reserved" or row["exposure"] == "unseen", "Exposed reserved data")
    for key in ("site", "session", "family"):
        require(matches(row[key], TOKEN), "Unknown grouping code")
    pools = row["pools"]
    require(type(pools) is list and pools and all(matches(p, TOKEN) for p in pools)
            and len(pools) == len(set(pools)), "Missing or repeated participation pools")
    require(all(type(row[k]) is bool for k in ("farView", "multiplePeople", "borderline")),
            "Record visibility and ambiguity")
    require(row["farView"], "Field view not confirmed")
    if row["purpose"] == "quiet":
        require(row["split"] == "reserved", "Quiet denominator must be separate and unseen")
    else:
        require(row["multiplePeople"], "Multiple people not confirmed")
    for key in ("inMS", "outMS", "sessionMS"):
        require(type(row[key]) is int and 0 <= row[key] < 2**53, "Invalid clock")
    require(row["sessionMS"] + row["outMS"] - row["inMS"] < 2**53, "Session clock overflow")
    short, long, duration = inspect(row)
    require(short >= GOAL["shortEdgePixels"] and long >= GOAL["longEdgePixels"],
            "Frame below collection target")
    require(row["inMS"] < row["outMS"] <= duration, "Out of bounds or empty interval")


def allocate(records, inspect):
    """Check separation across the entire register before counting any material."""
    assignments = {}
    strata, quiet, source_spans = defaultdict(list), defaultdict(list), defaultdict(list)
    bindings = {}

    def bind(kind, key, value):
        require(bindings.setdefault((kind, key), value) == value, f"Conflicting {kind} grouping")

    for number, r in enumerate(records, 1):
        try:
            validate(r, inspect)
            key = digest([r["sha256"], r["inMS"], r["outMS"]])
            require(key not in assignments, "Repeated recording interval")
            split, scene, source, session = r["split"], r["scene"], r["sha256"], r["session"]
            # The same participant pool may appear at several sites, all on the same side.
            for pool in r["pools"]:
                bind("pool", pool, split)
            bind("site", r["site"], split)
            bind("session", session, (r["site"], split, r["purpose"]))
            bind("family", r["family"], (session, scene, split, r["purpose"]))
            bind("source", source, (r["family"], r["receipt"], r["exposure"],
                                    r["sessionMS"]-r["inMS"]))
            source_spans[source].append((r["inMS"], r["outMS"]))
            if r["purpose"] == "quiet":
                quiet[session].append((r["sessionMS"], r["sessionMS"] + r["outMS"] - r["inMS"]))
            strata[tuple(r[k] for k in SAMPLE["strata"])].append(key)
            assignments[key] = {"row": number, "double": r["borderline"]}
        except ValueError as e:
            raise ValueError(f"Row {number}. {e}") from None

    # Never inflate review quotas by registering overlapping ranges of the same file.
    for spans in source_spans.values():
        require(union_ms(spans) == sum(b-a for a, b in spans), "Overlapping intervals in one source")
    for group in strata.values():
        n = (len(group)*SAMPLE["numerator"] + SAMPLE["denominator"] - 1)//SAMPLE["denominator"]
        for key in sorted(group, key=lambda k: digest([SAMPLE["seed"], k]))[:n]:
            assignments[key]["double"] = True

    by_scene = {}
    shortfalls = []
    for scene in PLAN["classes"]:
        items = [r for r in records if r["scene"] == scene and r["purpose"] == "sample"]
        counts = dict(originalFamilies=len({r["family"] for r in items}),
                      sites=len({r["site"] for r in items}),
                      reservedSites=len({r["site"] for r in items if r["split"] == "reserved"}))
        by_scene[scene] = counts
        for field, count in counts.items():
            if count < GOAL[field+"PerClass"]:
                shortfalls.append(scene+"."+field)
    duration = sum(union_ms(spans) for spans in quiet.values())
    if duration < GOAL["additionalQuietMS"]:
        shortfalls.append("additionalQuietMS")
    result = dict(registeredIntervals=len(records), sampleByScene=by_scene,
                  proposedQuietMS=duration, doubleReviewRequired=sum(a["double"] for a in assignments.values()),
                  belowTarget=shortfalls)
    return assignments, result


def freeze_document(registry, assignments, prior_counts, totals):
    """Private record. Only the counts can be considered for publication."""
    return dict(schema=1, intakeSHA256=digest(registry),
                implementationSHA256=sha256(Path(__file__).read_bytes()).hexdigest(),
                packetClockSHA256=sha256(Path(packet_clock.__file__).read_bytes()).hexdigest(),
                planSHA256=sha256(PLAN_FILE.read_bytes()).hexdigest(),
                history=prior_counts, counts=totals, assignments=assignments)


def review_form(lock):
    def blank():
        return dict(reviewer=None, labels=None, blinded=None, eventFree=None, borderline=None)
    return {"freezeSHA256": digest(lock), "decisions": {
        k: dict(primary=blank(), second=blank() if a["double"] else None, resolution=None)
        for k, a in lock["assignments"].items()}}


def check_review(form, lock, records):
    """Count exact label agreement before adjudication, never output reviewer tokens."""
    assignments = lock["assignments"]
    require(exact(form, ["freezeSHA256", "decisions"]) and form["freezeSHA256"] == digest(lock),
            "Review does not match the frozen register")
    require(exact(form["decisions"], assignments), "Incomplete or extra review rows")
    require(assignments, "No recordings registered")
    dual = agreements = resolutions = 0

    def checked(value):
        require(exact(value, ["reviewer", "blinded", "labels", "eventFree", "borderline"]) and
                matches(value["reviewer"], TOKEN) and matches(value["labels"], DIGEST)
                and value["blinded"] is True and type(value["eventFree"]) is bool
                and type(value["borderline"]) is bool,
                "Missing blinded review or label digest")
        return value

    for key, assignment in assignments.items():
        record = records[assignment["row"] - 1]
        item = form["decisions"][key]
        require(exact(item, ["primary", "second", "resolution"]), "Invalid review fields")
        primary = checked(item["primary"])
        second, resolution = item["second"], item["resolution"]
        require(not (assignment["double"] or primary["borderline"]) or second is not None,
                "Missing second review")
        final = primary
        disagree = False
        if second is not None:
            second = checked(second)
            require(second["reviewer"] != primary["reviewer"], "Repeated reviewer")
            dual += 1
            disagree = primary["labels"] != second["labels"] or primary["eventFree"] != second["eventFree"]
            agreements += int(not disagree)
        if disagree:
            require(exact(resolution, ["labels", "reason", "eventFree"])
                    and matches(resolution["labels"], DIGEST) and matches(resolution["reason"], DIGEST)
                    and type(resolution["eventFree"]) is bool, "Adjudicate before counting")
            final = resolution
            resolutions += 1
        else:
            require(resolution is None, "Unnecessary adjudication")
        if record["purpose"] == "quiet":
            require(final["eventFree"], "Unexpected event in quiet denominator")
    return dict(reviewed=len(records), doubleReviewed=dual, exactLabelAgreement=agreements,
                adjudicated=resolutions, reviewedQuietMS=lock["counts"]["proposedQuietMS"])


def folder(name):
    require(isinstance(name, str) and re.fullmatch("[a-z][a-z0-9-]{0,39}", name),
            "Choose a lowercase study code")
    path = ROOT / "work" / "field" / name
    require(path.resolve() == path, "Study directory must be local and direct")
    return path


def run(action, name=None):
    if action == "history":
        require(name is None, "History takes no study name")
        return dict(previouslyUsed=current_history()[0], collectionGoal=GOAL)
    directory = folder(name)
    registry_file = directory / "register.json"
    freeze_file = directory / "freeze.json"
    review_file = directory / "reviews.json"
    if action == "init":
        directory.mkdir(parents=True, exist_ok=False, mode=0o700)
        for sub in ("media", "rights"):
            (directory / sub).mkdir(mode=0o700)
        write_new(registry_file, dict(schema=1, records=[]))
        template = dict.fromkeys(COLUMNS)
        template["checks"] = dict.fromkeys(ATTESTATIONS)
        write_new(directory / "row-template.json", template)
        return dict(initialized=True, reservedRecordings=0)
    registry = read(registry_file)
    require(exact(registry, ["schema", "records"]) and type(registry["schema"]) is int
            and registry["schema"] == 1 and type(registry["records"]) is list, "Invalid register")
    prior = current_history()
    records = registry["records"]
    assignments, totals = allocate(records, local_inspector(directory, prior))
    lock = freeze_document(registry, assignments, prior[0], totals)
    if action == "preview":
        return dict(stage="proposed", **totals)
    require(records, "No recordings registered")
    if action == "freeze":
        require(not review_file.exists(), "Review file already exists")
        write_new(freeze_file, lock)
        write_new(review_file, review_form(lock))
    else:
        require(canonical(read(freeze_file)) == canonical(lock), "Registration or protocol changed")
    if action in ("freeze", "verify"):
        return dict(stage="registered", **totals)
    form = read(review_file)
    reviewed = check_review(form, lock, records)
    record = dict(freezeSHA256=digest(lock), reviewSHA256=digest(form), counts=reviewed)
    if action == "finalize":
        write_new(directory / "final.json", record)
    else:
        require(action == "audit", "Unsupported action")
        final = read(directory / "final.json")
        require(canonical(final) == canonical(record), "Review record changed")
    return dict(stage="review-checked", **totals, **reviewed)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("action", choices=["history", "init", "preview", "freeze", "verify", "finalize", "audit"])
    cli.add_argument("study", nargs="?")
    args = cli.parse_args()
    try:
        result = run(args.action, args.study)
    except (OSError, subprocess.SubprocessError, InvalidOperation, ArithmeticError,
            LookupError, TypeError, json.JSONDecodeError, UnicodeError):
        cli.exit(1, "Could not verify local files, metadata or JSON. Check the directory and ffprobe.\n")
    except ValueError as e:
        cli.exit(1, str(e)+"\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
