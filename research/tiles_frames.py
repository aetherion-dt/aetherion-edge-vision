"""Build three explicitly selected teaching stills after the aggregate study.

Never publish a tracking key. Each rectangle is local to a single image.
The pictures are the exact decoded RGB inputs. Write with --write to an
empty target, check with --replay to run the models or use no flags for
a lightweight distribution check.
"""
import argparse
import struct
import sys

if __package__:
    from . import tiles_crosscheck as bridge
else:
    import tiles_crosscheck as bridge

report, data, detect = bridge.report, bridge.data, bridge.detect
check = data.check
EXAMPLES = {"G424": (113, 3), "G340": (10, 4), "G423": (207, 0)}
DEST = data.ROOT/"media"/"tiles"
TABLE = data.ROOT/"outputs"/"tiles-frames.json"
MATCHES = {"G340": (8, 2, 7, 6), "G424": (7, 0, 1, 4), "G423": (6, 3, 5, 3)}


def safe_png(raw, width, height):
    import zlib
    check(raw[:8] == b"\x89PNG\r\n\x1a\n" and len(raw) < 4000000, "Expected a single PNG")
    offset = 8
    chunks = []
    while offset < len(raw):
        size = int.from_bytes(raw[offset:offset+4], "big")
        key = raw[offset+4:offset+8]
        chunk = raw[offset+8:offset+8+size]
        crc = int.from_bytes(raw[offset+8+size:offset+12+size], "big")
        check(len(chunk) == size and crc == zlib.crc32(key+chunk), "Chunk length or CRC")
        if key == b"IHDR":
            check(chunk == struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0), "Unexpected PNG encoding")
        chunks.append(key)
        offset += 12+size
    check(offset == len(raw) and chunks[0] == b"IHDR" and chunks[-1] == b"IEND" and
          set(chunks[1:-1]) == {b"IDAT"}, "Unexpected image metadata")


def name(cam):
    check(cam in EXAMPLES, "Unknown view")
    return DEST/(cam.lower()+".png")


def verify(doc):
    report.keys(doc, ("schema", "plan", "results", "license", "frames"))
    check(doc["schema"] == 1 and doc["plan"] == data.PIN and doc["results"] == report.PUBLISHED and
          doc["license"] == "CC BY 4.0", "Different study or license")
    report.keys(doc["frames"], EXAMPLES)
    import math
    for cam, item in doc["frames"].items():
        report.keys(item, ("file", "bytes", "sha256", "rgba", "second", "width", "height",
                           "boxes", "selection", "rankings", "proposals"))
        f = name(cam)
        check(item["file"] == f.relative_to(data.ROOT).as_posix() and f.resolve() == f,
              "Unexpected public file path")
        raw = f.read_bytes()
        check(len(raw) == item["bytes"] and data.digest(raw) == item["sha256"], "Still changed")
        info = data.plan()["data"]["streams"][cam]
        w, h = info["width"], info["height"]
        safe_png(raw, w, h)
        check((item["width"], item["height"]) == (w, h) and
              (item["second"], item["selection"]) == EXAMPLES[cam], "Different time or selection")
        refs = item["boxes"]
        for box in refs:
            check(len(box) == 4 and all(report.natural(v) for v in box) and data.valid(box) and
                  box[2] <= w and box[3] <= h, "Invalid rectangle")
        report.keys(item["rankings"], data.MODELS)
        report.keys(item["proposals"], data.MODELS)
        for key in data.MODELS:
            counts = item["proposals"][key]
            check(len(counts) == 5 and all(report.natural(n) and n <= 8400 for n in counts),
                  "Different proposal counts")
            rank = item["rankings"][key]
            report.keys(rank, data.MERGES)
            for rows in rank.values():
                check(len(rows) <= 24 and sorted(rows, key=lambda r: -r[0]) == rows, "Invalid ranks")
                for r in rows:
                    check(len(r) == 5 and all(map(math.isfinite, r)) and r[0] > 0 and
                          data.valid(r[1:]) and 0 <= r[1] and 0 <= r[2] and r[3] <= w and r[4] <= h,
                          "Invalid ranking")
        geom = [data.Reference(x, False, None) for x in refs]
        counts, _ = bridge.score.compare(geom, item["rankings"]["scale"], .5, 12, {})
        check(tuple(counts[k] for k in ("ref", "whole", "nms", "F2")) == MATCHES[cam],
              "Unexpected teaching example")


def frames(write):
    import numpy as np
    import cv2
    output = dict(schema=1, plan=data.PIN, results=report.PUBLISHED, license="CC BY 4.0", frames={})
    if write:
        check(not TABLE.exists() and not TABLE.is_symlink(), "Cannot overwrite release")
        DEST.mkdir(exist_ok=True)
        check(DEST.resolve() == DEST and not list(DEST.iterdir()), "Use a fresh folder")
    engine = detect.Fusion()
    sessions = {key: detect.Session(key) for key in data.MODELS}
    for cam, (second, choice) in EXAMPLES.items():
        refs = [list(r.box) for r in data.references(cam)[second]]
        for num, img in data.pictures(cam):
            if num == second*30:
                break
        check(num == second*30, "Missing frame")
        h, w = img.shape[:2]
        ok, encoded = cv2.imencode(".png", img, [cv2.IMWRITE_PNG_COMPRESSION, 6])
        check(ok and np.array_equal(cv2.imdecode(encoded, cv2.IMREAD_COLOR), img), "Changed pixels")
        raw = encoded.tobytes()
        safe_png(raw, w, h)
        if write:
            with name(cam).open("xb") as file:
                file.write(raw)
        item = dict(file=name(cam).relative_to(data.ROOT).as_posix(), bytes=len(raw), sha256=data.digest(raw),
                    rgba=data.digest(cv2.cvtColor(img, cv2.COLOR_BGR2RGBA).tobytes()), second=second,
                    width=w, height=h, boxes=refs, selection=choice, rankings={}, proposals={})
        regions = detect.views(w, h)
        for key, session in sessions.items():
            arrays, gains = zip(*(session.run(img, area) for area in regions))
            item["proposals"][key] = list(map(len, arrays))
            item["rankings"][key] = bridge.evaluate(w, h, regions, arrays, gains, engine)
        output["frames"][cam] = item
    verify(output)
    if write:
        with TABLE.open("xb") as f:
            f.write(data.encode(output))
    return output


def main():
    p = argparse.ArgumentParser(description=__doc__)
    group = p.add_mutually_exclusive_group()
    group.add_argument("--write", action="store_true")
    group.add_argument("--replay", action="store_true")
    opts = p.parse_args()
    sys.addaudithook(report.trial.reject)
    if opts.write:
        frames(True)
    doc = report.read(TABLE)
    verify(doc)
    if opts.replay:
        check(doc == frames(False), "Recreated cases differ")
    print("Verified three demonstration frames", data.digest(data.encode(doc)))


if __name__ == "__main__":
    main()
