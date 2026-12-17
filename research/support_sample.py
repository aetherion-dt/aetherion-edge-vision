"""Select displayed frames and label boxes for the score follow-up."""
import argparse
from fractions import Fraction
from hashlib import sha256
import json

if __package__:
    from . import support_campus as campus
else:
    import support_campus as campus

data, old, check = campus.tiles, campus.old, campus.check
GROUP = {v: row["id"] for row in campus.design()["inputs"]["sources"] for v in row["views"]}
CAMS = tuple(GROUP)
WORK = data.ROOT/"work"/"support"


def source(cam):
    check(cam in CAMS, "Unregistered view")
    group = GROUP[cam]
    if group == "meva":
        meta = data.plan()["data"]["streams"][cam]
        refs = data.references(cam)
        return meta["video"]["sha256"], None, meta["rawPersonRows1Hz"], refs
    n = int(cam.split("C")[1])
    if group == "campus1":
        name = campus.file(n)
        file = old.local.workspace("campus-1")/name
        a = campus.design()["inputs"]["campus"]["archive1"]
        _, _, size, crc = a["members"][name]
        digest = old.file_digest(file, size, crc)
    else:
        file = old.local.workspace("campus-v2")/old.filename(n)
        _, _, size, crc = old.FILES[n]
        digest = old.file_digest(file, size, crc)
        check(old.pinned()["videos"][str(n)]["sha256"] == digest, "Unexpected second scenario")
    raw = campus.labels(group, n)
    refs = [[data.Reference(box, False, None) for box in sorted(set(row))] for row in raw]
    return digest, file, sum(map(len, raw)), refs


def annotate_clock(seconds, index, stamp, step):
    check(abs(stamp-seconds) <= Fraction(1, 20), "No frame within 50 ms")
    return [seconds, index, stamp.numerator, stamp.denominator, step.numerator, step.denominator]


def closest(last, current, t):
    if t-last[0] <= current[0]-t:
        return last
    return current


def pictures(cam, file, stamps):
    if GROUP[cam] == "meva":
        for n, img in data.pictures(cam):
            if n % 30 == 0:
                tick = n//30
                stamps.append(annotate_clock(tick, n, Fraction(tick), Fraction(1, 30)))
                yield tick, img
        return
    import av
    with av.open(str(file), "r", format="mov", options={"protocol_whitelist": "file"}) as container:
        check(len(container.streams.video) == 1, "Ambiguous campus video")
        v = container.streams.video[0]
        v.thread_count = 1
        check(v.time_base and 1 < v.average_rate <= 120, "Missing presentation clock")
        step = 1/Fraction(v.average_rate)
        prev, first, tick = None, None, 0
        for ix, frame in enumerate(container.decode(v)):
            check((frame.width, frame.height) == (1920, 1080) and not frame.is_corrupt and
                  frame.pts is not None, "Different campus picture or missing timestamp")
            if first is None:
                first = frame.pts
            stamp = Fraction(frame.pts-first)*v.time_base
            check(prev is None or stamp > prev[0], "Presentation order changed")
            current = (stamp, ix, frame)
            if tick < 300 and stamp >= tick:
                t, position, best = closest(prev or current, current, tick)
                stamps.append(annotate_clock(tick, position, t, step))
                yield tick, best.to_ndarray(format="bgr24")
                tick += 1
            prev = current
        if tick < 300 and prev is not None and prev[0]+step/2 >= tick:
            stamps.append(annotate_clock(tick, prev[1], prev[0], step))
            yield tick, prev[2].to_ndarray(format="bgr24")
        check(240 <= len(stamps) <= 300, "Unexpected campus duration")


def samples(cam, summary):
    digest, path, raw, refs = source(cam)
    pixels, clock, labels = sha256(), [], sha256()
    count = 0
    for index, bgr in pictures(cam, path, clock):
        check(index == len(clock)-1 and bgr.flags.c_contiguous, "Missing input")
        pixels.update(memoryview(bgr))
        labels.update(data.encode([r.box for r in refs[index]]))
        count += len(refs[index])
        yield index, bgr, refs[index]
    total = len(clock)
    check(total >= 240 and total <= 300, "Unexpected second count")
    summary.update(video=digest, seconds=total, pixels=pixels.hexdigest(), times=data.digest(data.encode(clock)),
                   maxOffsetUs=max(round(abs(Fraction(n, d)-s)*1000000) for s, _, n, d, _, _ in clock),
                   originalRows=raw, distinctRows=sum(map(len, refs)), included=count, geometry=labels.hexdigest())


def inspect(cam, preview):
    # Only local contact sheets. Never part of the distribution.
    table = []
    record = {}
    import cv2
    import numpy as np
    cv2.setNumThreads(1)
    for sec, frame, refs in samples(cam, record):
        if not preview or not refs:
            continue
        pic = cv2.resize(frame, (480, 270), interpolation=cv2.INTER_AREA)
        for r in refs:
            x, y, a, b = [round(u/4) for u in r.box]
            cv2.rectangle(pic, (x, y), (a, b), (15, 245, 255), 1)
        cv2.putText(pic, f"{cam}  {sec} s", (8, 253), cv2.FONT_HERSHEY_SIMPLEX, .68, (255, 255, 255), 2)
        table.append(pic)
    if preview:
        check(len(table) >= 4, "Too few frames to review")
        picks = [table[round((len(table)-1)*i/3)] for i in range(4)]
        board = np.vstack([np.hstack(picks[:2]), np.hstack(picks[2:])])
        ok, buffer = cv2.imencode(".jpg", board)
        check(ok, "Preview creation failed")
        folder = old.local.workspace("support", create=True)
        old.local.save(folder/f"review-{cam}.jpg", buffer.tobytes())
    return record


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("camera", choices=CAMS)
    p.add_argument("--preview", action="store_true", help="Create a private contact sheet for a visual check.")
    args = p.parse_args()
    print(json.dumps(inspect(args.camera, args.preview), sort_keys=True))
