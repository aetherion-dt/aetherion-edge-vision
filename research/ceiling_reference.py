"""Lossless reference input for the bridge discrepancy. No extra recording.

Frame 80 of the previously licensed 20 fps excerpt is the same frame as
the 4-second example. The PNG carries no labels, crops, coordinates or EXIF.
Check the original and RGB raster separately from the PNG encoder.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path

if __package__:
    from . import ceiling_examples as make
else:
    import ceiling_examples as make

src = make.src
DEST = src.ROOT/"media/ceiling-bridge-04.png"
META = src.ROOT/"outputs/ceiling-reference.json"


def build():
    import cv2
    import numpy as np
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    sources = make.examples.media.manifest()
    make.examples.media.verify(sources)
    item, = [q for q in sources["sources"] if q["key"] == "bridge"]
    src.check(item["fps"] == 20 and item["license"] == "CC BY 3.0", "Use the credited bridge excerpt")
    image = next(img for k, img in make.examples.frames(item) if k == 4)
    ok, result = cv2.imencode(".png", image, [cv2.IMWRITE_PNG_COMPRESSION, 6])
    src.check(ok and np.array_equal(cv2.imdecode(result, cv2.IMREAD_COLOR), image), "PNG differs")
    data = result.tobytes()
    identity = sha256(cv2.cvtColor(image, cv2.COLOR_BGR2RGBA).tobytes()).hexdigest()
    record = {k: item[k] for k in ("title", "credit", "license", "terms", "source", "width", "height")}
    record.update(schema=1, path=DEST.relative_to(src.ROOT).as_posix(), seconds=4, frame=80,
                  excerptHash=item["sha256"], sources=make.examples.media.PIN,
                  sha256=sha256(data).hexdigest(), bytes=len(data), rgba=identity,
                  change="One decoded frame at 4 s of the resized, silent excerpt saved losslessly for a pixel-level test.")
    return data, record


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--write", action="store_true")
    args = p.parse_args()
    data, record = build()
    if args.write:
        with DEST.open("xb") as out:
            out.write(data)
        with META.open("xb") as out:
            out.write(src.encode(record))
    prior = json.loads(META.read_bytes())
    src.check(prior == record and DEST.read_bytes() == data, "Reference file or encoder changed")
    print("Verified reference image", record["bytes"], src.digest(DEST), src.digest(META))


if __name__ == "__main__":
    main()
