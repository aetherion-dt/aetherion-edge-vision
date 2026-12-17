"""Post-hoc error audit and optional local worksheet. No model is run here.

The worksheet crops the upper part of labelled small people. It stays
in a private folder. Do not commit the sheet, marks or local predictions.
"""
import argparse
from base64 import b64encode
from collections import Counter
from hashlib import sha256
import json
from math import floor

if __package__:
    from . import focus_report as report
else:
    import focus_report as report

trial, core, check = report.trial, report.core, report.check
TAGS = ("rough8to16", "otherSize", "occluder", "glare", "contrast", "uncertain")
REASONS = ("noOwner", "manyOwners", "absent", "conflict", "otherClass", "unmatchedBox")


def reason(slots, evidence, box, cls):
    """Describe the location of a missed reference, not the cause of a miss."""
    owners = core.locate(slots, box)
    if not owners:
        return "noOwner"
    if len(owners) > 1:
        return "manyOwners"
    state = core.state(evidence[owners[0]])
    if state > 1:
        return core.STATES[state]
    return "unmatchedBox" if state == cls else "otherClass"


def summarize(rows, which, view):
    counts = {k: 0 for k in REASONS}
    matched = 0
    for row in rows:
        if row["kind"] != which:
            continue
        truth = row["refs"]["truth"][1]
        evidence = row["byArm"]["newppe", view]["evidence"]
        _, hits = core.labels(1, evidence, truth)
        matched += len(hits)
        for j, box in enumerate(truth):
            if j not in hits:
                counts[reason(row["slots"], evidence, box, 1)] += 1
    return dict(matched=matched, missed=sum(counts.values()), **counts)


def visibility(rows, marks):
    cases = [row for row in rows if row["kind"] == "site" and row["refs"]["keep"]]
    required = sum(sm for row in cases for sm, _ in row["refs"]["people"])
    check(required == len(marks) == 15 and all(x in TAGS for x in marks), "Check 15 visibility marks")
    tally = Counter(marks)
    return dict(scenes=len(cases), small=required, **{k: tally[k] for k in TAGS})


def sheet(name, site):
    """Independent reviewers can generate the same unlabelled view offline."""
    import cv2
    from PIL import Image, ImageDraw
    from io import BytesIO
    folder = trial.site.local.workspace(name, create=True)
    body = [
        '<!doctype html><html lang="en"><meta charset="utf-8">',
        '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:">',
        '<title>Private visual review</title><h1>Local worksheet · do not publish</h1>',
        '<p>Read the original pixel grid. The green box marks a person reference. '
        'Do not label gear or infer identity. Choose one category per crop. '
        'Use uncertain if necessary.</p>',
        '<p>Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny. '
        'Person Detection on Construction Sites, v2. https://doi.org/10.5281/zenodo.14884208 '
        '· cropped and annotated · https://creativecommons.org/licenses/by-sa/4.0/</p>',
    ]
    marks = []
    for _, _, pixels, refs in trial.sample_site(site):
        if not refs["keep"]:
            continue
        im = Image.fromarray(cv2.cvtColor(pixels, cv2.COLOR_BGR2RGB))
        for small, (l, t, r, b) in refs["people"]:
            if not small:
                continue
            x, y = floor((l+r)/2)-42, floor(t)-16
            crop = im.crop((x, y, x+84, y+76)).resize((336, 304), Image.Resampling.NEAREST)
            card = Image.new("RGB", (395, 360), "#1a2432")
            card.paste(crop, (30, 32))
            draw = ImageDraw.Draw(card)
            marks.append("uncertain")
            draw.text((1, 1), str(len(marks)), fill="#ffcc60")
            for k in range(0, 84, 5):
                draw.text((26+4*k, 10), str(k), fill="white")
                draw.line([(30+4*k, 27), (30+4*k, 31)], fill="white")
            for k in range(0, 76, 5):
                for pos in (7, 370):
                    draw.text((pos, 26+k*4), str(k), fill="white")
                draw.line([(25, 32+k*4), (29, 32+k*4)], fill="white")
            draw.rectangle((30+4*(l-x), 32+4*(t-y), 30+4*(r-x), 32+4*(b-y)), outline="#37f4ae")
            buf = BytesIO()
            card.save(buf, "PNG")
            body.append(f'<img alt="Crop {len(marks)}" src="data:image/png;base64,'
                        +b64encode(buf.getvalue()).decode()+'">')
    check(len(marks) == 15, "Changed worksheet selection")
    body.append('<p>Categories: '+', '.join(TAGS)+'</p></html>')
    trial.site.local.save(folder/"private-review.html", "\n".join(body).encode())
    trial.site.local.save(folder/"visibility.json", report.encode(marks))


def review(name, marks):
    meta, rows = report.load(name)
    errors = {k: {v: summarize(rows, k, v) for v in ("full", "focus")}
              for k in ("native", "stress")}
    local = trial.site.local
    target = local.workspace(marks)/"visibility.json"
    data = local.raw_file(target, 4096)
    return dict(schema=1, plan=trial.HASH, trace=meta["trace"],
                scope="Post-hoc / YOLO26s PPE / missed visible no-helmet references",
                proximity=errors, marks=sha256(data).hexdigest(),
                review="One AI-assisted visual pass after aggregate analysis. Not ground truth.",
                visibility=visibility(rows, json.loads(data)))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("name", help="Worksheet folder below work/")
    cli.add_argument("--site", default="construction-v2")
    cli.add_argument("--study", help="Generate aggregates from a study plus a completed worksheet")
    args = cli.parse_args()
    if args.study:
        print(report.encode(review(args.study, args.name)).decode(), end="")
    else:
        sheet(args.name, args.site)
