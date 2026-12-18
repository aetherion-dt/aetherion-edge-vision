"""Independent input check for three previously studied MEVA recordings.

Decode the pinned streams with FFmpeg's command line and compare raw BGR24
bytes to the recorded hashes. Verify all sampled rectangles, flags, clipping
and exact duplicates with a separate reader. Do not use overlap to change a
single label. Only aggregate counts and digests are emitted.
"""
from __future__ import annotations

from argparse import ArgumentParser
import ast
from hashlib import sha256
from itertools import combinations
import json
from pathlib import Path
import subprocess

if __package__:
    from . import zoom_transfer as study
else:
    import zoom_transfer as study

check = study.check
clips = study.inp.clips


def overlap(a, b):
    """Describe nearly coincident annotations without trying to identify anyone."""
    w = max(0, min(a[2], b[2])-max(a[0], b[0]))
    h = max(0, min(a[3], b[3])-max(a[1], b[1]))
    total = sum((r-x)*(s-y) for x, y, r, s in (a, b))
    return 5*w*h >= 4*(total-w*h)


def boxes(name, spec):
    def parse(kind):
        path = clips.verify(clips.WORK/"raw"/(name+"."+kind+".yml"), spec["annotations"][kind])
        for s in path.read_text().splitlines():
            check(s.startswith("- {") and len(s) < 400, "Expected a short KPF record")
            yield ast.literal_eval(s[2:])[kind]

    people = {r["id1"] for r in parse("types") if r["cset3"].get("person") == 1.0}
    buckets = [{} for _ in range(300)]
    raw = clipped = 0
    for r in parse("geom"):
        t = r["ts0"]
        if r["id1"] not in people or t < 30 or t > 8970 or t % 30:
            continue
        x, y, u, v = map(int, r["g0"].split())
        box = (max(x, 0), max(y, 0), min(u, spec["width"]), min(v, spec["height"]))
        check(box[0] < box[2] and box[1] < box[3], "Out-of-bounds annotation")
        raw += 1
        clipped += box != (x, y, u, v)
        cell = buckets[t//30]
        cell[box] = cell.get(box, False) or r["keyframe"]

    check_boxes = clips.references(name)
    nearby = nframes = total = flags = 0
    table = []
    for second in range(1, 300):
        found = sorted(buckets[second].items())
        check(found == [(entry.box, entry.keyframe) for entry in check_boxes[second]],
              "Re-reading KPF changed a rectangle or keyframe flag")
        count = sum(overlap(a, b) for a, b in combinations(buckets[second], 2))
        nearby += count
        nframes += count > 0
        total += len(found)
        flags += sum(bool(k) for _, k in found)
        table.append(found)
    return dict(raw=raw, clipped=clipped, merged=raw-total, references=total, keyframes=flags,
                pairsAt80=nearby, framesAt80=nframes, geometrySHA256=study.stamp(table))


def pixels(name, spec, rows):
    source = clips.verify(clips.WORK/"raw"/(name+".avi"), spec["video"])
    check([r[0] for r in rows] == list(range(1, 300)), "Incomplete clock")
    width, height = spec["width"], spec["height"]
    n = width*height*3
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-threads", "1",
           "-protocol_whitelist", "file", "-i", str(source), "-map", "0:v:0",
           "-vf", r"select=between(n\,15\,8970)*not(mod(n\,15))",
           "-fps_mode", "passthrough", "-an", "-pix_fmt", "bgr24", "-threads", "1",
           "-f", "rawvideo", "pipe:1"]
    agreement = [0, 0]
    h = sha256()
    primary = sha256()
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
        try:
            for _, expected, *_ in rows:
                for k in range(2):
                    buf = proc.stdout.read(n)
                    check(len(buf) == n, "Short video")
                    if height < 1080:
                        buf += buf[-width*3:]*(1080-height)
                    value = sha256(buf).digest()
                    agreement[k] += value.hex() == expected[k]
                    h.update(value)
                    primary.update(bytes.fromhex(expected[k]))
            check(not proc.stdout.read(1), "Unexpected tail")
            check(proc.wait(timeout=30) == 0, "Decoder error")
        except BaseException:
            if proc.poll() is None:
                proc.kill()
            raise
    return dict(images=len(rows), previousMatches=agreement[0], currentMatches=agreement[1],
                ffmpegSHA256=h.hexdigest(), primarySHA256=primary.hexdigest())


def collect(run):
    study.fixed()
    streams = clips.plan()["data"]["streams"]
    data, _ = study.read_run(run)
    version = subprocess.check_output(["ffmpeg", "-version"], text=True).split()[2]
    values = []
    for name, rows in zip(study.ORDER, data, strict=True):
        spec = streams[name]
        item = dict(camera=name, **boxes(name, spec), **pixels(name, spec, rows))
        print(name, item["references"], item["currentMatches"], item["previousMatches"], flush=True)
        values.append(item)
    return dict(schema=1, plan=study.inp.PIN, primaryRun=study.stamp(data), source=study.LABEL,
                ffmpeg=version, checks=values,
                scope="Post-plan diagnostic only. Each digest covers a sequence in camera order. "
                      "Within a camera, count pairs of distinct rectangles with IoU at least "
                      "0.80 after exact duplicate removal. Keep both rectangles. No identity links, "
                      "relabeling, selection or changes to the fixed study.")


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("--run", type=Path, required=True)
    cli.add_argument("--save", type=Path)
    args = cli.parse_args()
    doc = collect(args.run)
    if args.save:
        with args.save.open("xb") as out:
            out.write(study.compact(doc))
    else:
        print(json.dumps(doc, indent=2))


if __name__ == "__main__":
    main()
