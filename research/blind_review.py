"""Prepare a local, single-file annotation form per registered interval.

No network, model input, screenshot, reviewer name or source path in the form.
The custodian keeps the originals, assignment ledger and responses private.
Use only on material authorized for the assigned reviewers. See docs/annotation.md.
"""
import argparse
from base64 import b64encode
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import tempfile

if __package__:
    from . import annotation_spec as spec
else:
    import annotation_spec as spec

field = spec.intake
check, read, encode, digest = field.require, field.read, field.canonical, field.digest
ROOT = field.ROOT
BLOCK = 8 << 20
ROLES = ("primary", "second", "resolution")
FILES = ["annotation.html", "annotation.css", "annotation-copy.js", "annotation.js"]
LOCAL = ("ledger", "forms", "returns", "notes")


def local(path):
    check(path.resolve() == path, "Use local paths without symbolic links")
    return path


def get_frozen(study):
    field.run("verify", study)
    base = field.folder(study)
    lock = read(base/"freeze.json")
    registry = read(base/"register.json")
    check(digest(registry) == lock["intakeSHA256"], "Recording set changed")
    return base, lock, registry["records"]


def read_clock(path):
    args = ["ffprobe", "-v", "error", "-protocol_whitelist", "file", "-format_whitelist",
            "mov,matroska,webm", "-select_streams", "v:0", "-show_entries",
            "stream=codec_name,time_base,start_pts,width,height,duration,sample_aspect_ratio:"
            "stream_side_data=rotation:packet=pts,dts,flags:format=format_name",
            "-of", "json", str(path)]
    p = subprocess.run(args, capture_output=True, timeout=240)
    check(not p.stderr.strip() and p.returncode == 0, "Cannot verify the source clock")
    return json.loads(p.stdout)


def chunk_manifest(path, size=BLOCK):
    value, parts, count = sha256(), [], 0
    with local(path).open("rb") as src:
        for b in iter(lambda: src.read(size), b""):
            count += len(b)
            value.update(b)
            parts.append(sha256(b).hexdigest())
    check(count > 0, "Empty recording")
    return value.hexdigest(), parts, count


def task_for(source, row, ticket):
    spec.policy()
    meta = read_clock(local(source))
    v, = meta["streams"]
    check(v.get("sample_aspect_ratio") in (None, "1:1", "N/A"), "Check non-square pixels first")
    fmt = meta["format"]["format_name"]
    mp4 = "mov" in fmt.split(",") and v["codec_name"] in ("h264", "hevc", "av1")
    webm = fmt == "matroska,webm" and v["codec_name"] in ("vp8", "vp9", "av1")
    check(mp4 or webm, "Check browser support. Preserve the original source")
    check(intake_token(ticket, field.DIGEST), "Unknown assignment")
    a, b = row["inMS"], row["outMS"]
    schedule = spec.grid(meta, a, b)
    h, hashes, n = chunk_manifest(source)
    check(h == row["sha256"], "The source file changed")
    return dict(schema=1, mode="private", ticket=ticket, policy=spec.RULE, begin=a, end=b,
                width=v["width"], height=v["height"], timeline=spec.pack(schedule),
                bytes=n, chunks=hashes, block=BLOCK, mime="video/mp4" if mp4 else "video/webm")


def intake_token(v, pattern=field.TOKEN):
    return field.matches(v, pattern)


def render(task):
    """Only local markup, style and inline scripts on a restrictive CSP."""
    check(field.exact(task, spec.TASK) and task["mode"] == "private"
          and task["policy"] == spec.RULE, "Unexpected task")
    markup, css, copy, app = [(ROOT/f).read_text(encoding="utf-8") for f in FILES]
    check("<!-- review-start -->" in markup and "<!-- review-end -->" in markup,
          "Missing public page delimiters")
    body = markup.split("<!-- review-start -->", 1)[1].split("<!-- review-end -->", 1)[0]
    setup = "window.privateTask=" + encode(task).decode().replace("<", "\\u003c") + ";"
    scripts = [setup, copy.strip(), app.strip()]
    check(all("</script" not in s.lower() for s in scripts), "Unexpected script tag")
    pins = ["'sha256-"+b64encode(sha256(s.encode()).digest()).decode()+"'" for s in scripts]
    policy = ("default-src 'none'; script-src "+" ".join(pins)+"; style-src 'unsafe-inline'; "
              "media-src blob:; img-src data:; connect-src 'none'; frame-src 'none'; "
              "object-src 'none'; form-action 'none'; base-uri 'none'; worker-src 'none'")
    extra = '<meta http-equiv="Content-Security-Policy" content="'+policy+'">'
    page = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'+extra+
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<meta name="referrer" content="no-referrer"><link rel="icon" href="data:,">'
            '<title>Offline review</title><style>'+css+'</style></head><body class="an-local">'+
            body+"".join("<script>"+s+"</script>" for s in scripts)+"</body></html>\n")
    check(not re.search(r'(?i)https?://|<script[^>]+src=|\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(',
                        page), "Unexpected network dependency in offline form")
    return page.encode("utf-8")


def names(base):
    directory = local(base/"blind")
    return {k: local(directory/k) for k in LOCAL}


def job_map(base, lock):
    ledger = names(base)["ledger"]
    assignments = lock["assignments"]
    index = {}
    if not ledger.exists():
        return index
    for file in sorted(ledger.glob("*.json")):
        entry = read(file)
        check(field.exact(entry, ["reviewer", "role", "key", "assignment", "html", "freeze"]),
              "Unexpected ledger entry")
        ticket = entry["assignment"]["ticket"]
        key, role = entry["key"], entry["role"]
        check(entry["freeze"] == digest(lock) and role in ROLES and key in assignments
              and intake_token(entry["reviewer"]) and intake_token(ticket, field.DIGEST)
              and intake_token(entry["html"], field.DIGEST) and file.stem == ticket,
              "Unknown or stale assignment")
        check((key, role) not in index, "Duplicate review assignment")
        check(all(e["reviewer"] != entry["reviewer"] for (k, _), e in index.items() if k == key),
              "A reviewer cannot take two roles for an interval")
        index[(key, role)] = entry
    return index


def assign(study, number, role, reviewer):
    base, lock, rows = get_frozen(study)
    check(role in ROLES and intake_token(reviewer), "Supply one opaque study-local reviewer code")
    check(type(number) is int and 1 <= number <= len(rows), "Check the register row")
    lookup = lock["assignments"]
    key, = [k for k, v in lookup.items() if v["row"] == number]
    check(not (base/"final.json").exists() and
          encode(read(base/"reviews.json")) == encode(field.review_form(lock)),
          "Cannot extend an installed review")
    index = job_map(base, lock)
    check((key, role) not in index and all(e["reviewer"] != reviewer
          for (k, _), e in index.items() if k == key), "Repeated role or reviewer")
    if role == "resolution":
        _, needed = collect(base, lock, rows, report=True)
        check({"row": number, "action": "assign", "role": "resolution"} in needed["pending"],
              "Resolution requires two differing independent returns")
    ticket = secrets.token_hex(32)
    row = rows[number-1]
    task = task_for(base/"media"/row["sha256"], row, ticket)
    page = render(task)
    summary = dict(reviewer=reviewer, role=role, key=key, assignment=task,
                   html=sha256(page).hexdigest(), freeze=digest(lock))
    directories = names(base)
    local(base/"blind").mkdir(mode=0o700, exist_ok=True)
    for folder in directories.values():
        folder.mkdir(mode=0o700, exist_ok=True)
    target = directories["forms"]/(ticket+".html")
    entry = directories["ledger"]/(ticket+".json")
    check(not target.exists() and not entry.exists(), "Use an unused ticket")
    with local(target).open("xb") as f:
        f.write(page)
    field.write_new(entry, summary)
    return {"form": "blind/forms/"+target.name, "return": "blind/returns/"+ticket+".json"}


def collect(base, lock, rows, report=False):
    """Inspect the private ledger. Status output never includes answers or codes."""
    index = job_map(base, lock)
    folders = names(base)
    tickets = {e["assignment"]["ticket"] for e in index.values()}
    returned = {f.stem for f in folders["returns"].glob("*.json")}
    check(returned <= tickets, "Unexpected response file")
    check({f.stem for f in folders["forms"].glob("*.html")} == tickets,
          "Missing or extra review form")
    form = field.review_form(lock)
    pending = []
    for key, assigned in lock["assignments"].items():
        number = assigned["row"]
        item = form["decisions"][key]
        row = rows[number-1]
        rebuilt = None
        before = len(pending)
        for role in ROLES:
            job = index.get((key, role))
            if role == "resolution":
                if len(pending) != before:
                    check(not job, "Recheck the independent responses before resolution")
                    continue
                mismatch = bool(item["second"] and
                                item["primary"]["labels"] != item["second"]["labels"])
                check(mismatch or not job, "Only differing labels need resolution")
                if not mismatch:
                    continue
            if not job:
                if role != "second" or assigned["double"] or item["primary"]["borderline"]:
                    pending.append(dict(row=number, role=role, action="assign"))
                continue
            task = job["assignment"]
            ticket = task["ticket"]
            if rebuilt is None:
                rebuilt = task_for(base/"media"/row["sha256"], row, ticket)
            check(encode(task) == encode(dict(rebuilt, ticket=ticket)), "Task or source changed")
            raw = local(folders["forms"]/(ticket+".html")).read_bytes()
            check(sha256(raw).hexdigest() == job["html"] and raw == render(task),
                  "Review form changed. Use the original version")
            if ticket not in returned:
                pending.append(dict(row=number, role=role, action="return"))
                continue
            reply = read(folders["returns"]/(ticket+".json"))
            flags, _ = spec.validate(task, reply)
            if role != "resolution":
                item[role] = dict(flags, reviewer=job["reviewer"])
            else:
                note = local(folders["notes"]/(ticket+".txt"))
                if not note.is_file() or not note.read_bytes().strip():
                    pending.append(dict(row=number, role=role, action="reason"))
                    continue
                item["resolution"] = dict(labels=flags["labels"], eventFree=flags["eventFree"],
                                          reason=sha256(note.read_bytes()).hexdigest())
    if report:
        return None, dict(forms=len(tickets), returned=len(returned), pending=pending)
    check(not pending, "Finish the pending reviews first. Run status for the required steps")
    return form, field.check_review(form, lock, rows)


def audit(study):
    """Repeat field audit, then verify the installed form against the individual files."""
    field.run("audit", study)
    base, lock, rows = get_frozen(study)
    value, counts = collect(base, lock, rows)
    check(encode(value) == encode(read(base/"reviews.json")), "Installed review does not match returns")
    return dict(verified=True, **counts)


def assemble(study, install=False):
    base, lock, rows = get_frozen(study)
    value, counts = collect(base, lock, rows)
    if install:
        original = base/"reviews.json"
        check(not (base/"final.json").exists() and
              encode(read(original)) == encode(field.review_form(lock)),
              "Refusing to replace an edited or completed review")
        backup = base/"blind"/"blank-reviews.json"
        field.write_new(backup, read(original))
        with tempfile.TemporaryDirectory(dir=base) as directory:
            path = Path(directory)/"reviews.json"
            field.write_new(path, value)
            check(encode(read(original)) == encode(read(backup)), "Review changed during assembly")
            os.replace(path, original)
    return {"prepared": True, "installed": install, **counts}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cmd = cli.add_subparsers(dest="command", required=True)
    create = cmd.add_parser("assign", help="Create one offline HTML in a private study folder")
    create.add_argument("study")
    create.add_argument("row", type=int)
    create.add_argument("role", choices=ROLES)
    create.add_argument("reviewer", help="Unique 16-character lowercase hexadecimal code")
    status = cmd.add_parser("status", help="List pending steps by register row only")
    status.add_argument("study")
    verify = cmd.add_parser("audit", help="Rebuild and verify the finalized private ledger")
    verify.add_argument("study")
    aggregate = cmd.add_parser("assemble", help="Dry run by default")
    aggregate.add_argument("study")
    aggregate.add_argument("--install", action="store_true",
                           help="Back up and fill only an unchanged blank reviews.json")
    args = cli.parse_args()
    os.umask(0o077)
    try:
        if args.command == "assign":
            result = assign(args.study, args.row, args.role, args.reviewer)
        elif args.command == "status":
            _, result = collect(*get_frozen(args.study), report=True)
        elif args.command == "audit":
            result = audit(args.study)
        else:
            result = assemble(args.study, args.install)
        print(json.dumps(result, indent=2))
    except (OSError, LookupError, TypeError, ValueError, ArithmeticError, subprocess.SubprocessError) as e:
        message = str(e) if type(e) is ValueError else "Check the private study inputs."
        raise SystemExit(message) from None


if __name__ == "__main__":
    main()
