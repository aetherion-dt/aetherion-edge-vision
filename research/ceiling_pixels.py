"""Pipe only the three credited public samples and CPU tensor hashes to a local test.

Not a server. No filenames or image paths are accepted. No output files.
"""
import argparse
from hashlib import sha256
import json
import struct
import sys

if __package__:
    from . import ceiling_examples as examples
else:
    import ceiling_examples as examples

src = examples.src
PIN = "bfe23d6333e64f2402b6a628440f5b8293c5f42243850e102113c23f403be481"


def pixel_plan():
    path = src.PLAN.with_name("ceiling-decode-plan.json")
    src.check(src.digest(path) == PIN, "Audit changed")
    spec = json.loads(path.read_bytes())
    for p, k in ((examples.DEST, "scene"), (examples.ASSETS, "graph"),
                 (src.ROOT/"media/focus-sources.json", "source")):
        src.check(src.digest(p) == spec[k+"SHA256"], "Different examples")
    return spec


def tensor(image, region):
    """The reference letterbox operation, before any graph executes."""
    import cv2
    import numpy as np
    l, t, r, b = region[:4]
    w, h = r-l, b-t
    ratio = 640/max(w, h)
    sw, sh = round(w*ratio), round(h*ratio)
    x, y = (640-sw)//2, (640-sh)//2
    pixels = np.full((640, 640, 3), 114, np.uint8)
    pixels[y:y+sh, x:x+sw] = cv2.resize(image[t:b, l:r], (sw, sh), interpolation=cv2.INTER_LINEAR)
    blob = cv2.dnn.blobFromImage(pixels, 1/255, swapRB=True)
    return sha256(blob.astype("<f4", copy=False).tobytes()).hexdigest()


def samples():
    import cv2
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    spec = pixel_plan()
    ref = json.loads(examples.DEST.read_bytes())["examples"]
    sources = examples.examples.media.manifest()
    examples.examples.media.verify(sources)
    for item in sources["sources"]:
        name = item["key"]
        for k, image in examples.examples.frames(item):
            frame = ref[name][k]
            w, h = frame["width"], frame["height"]
            src.check(image.shape == (h, w, 3) and k < spec["scenes"][name], "Wrong scene")
            bounds = [b for view in ("squares", "full", "focus")
                      for _, b in examples.core.tiles(frame["slots"], w, h, view)]
            buf = cv2.cvtColor(image, cv2.COLOR_BGR2RGBA).tobytes()
            meta = dict(name=name, tick=k, width=w, height=h, sha256=sha256(buf).hexdigest(),
                        hashes=[tensor(image, b) for b in bounds])
            yield meta, buf


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--pipe", action="store_true", help="Internal binary stream to the test only")
    args = p.parse_args()
    src.check(not args.pipe or not sys.stdout.isatty(), "Use compare-ceiling.cjs for binary input")
    sys.addaudithook(examples.run.offline)
    total = count = 0
    for meta, buf in samples():
        if args.pipe:
            data = src.encode(meta)
            sys.stdout.buffer.write(struct.pack("<II", len(data), len(buf)))
            sys.stdout.buffer.write(data)
            sys.stdout.buffer.write(buf)
        total += len(meta["hashes"])
        count += 1
    src.check(count == 14, "Expected the complete sample list")
    if not args.pipe:
        print("Public frames", count, "reference inputs", total)


if __name__ == "__main__":
    main()

