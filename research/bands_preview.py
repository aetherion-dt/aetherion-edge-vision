"""Rebuild two silent contact sheets for the predefined time illustration.

Only after the privacy and licence review. Neither annotations nor model
outputs are drawn on the pictures. The viewer applies the artificial mask.
"""
import argparse
import json

if __package__:
    from . import bands_inputs as data
else:
    import bands_inputs as data

START = 219
WIDTH, HEIGHT = 768, 432
MANIFEST = data.ROOT / "media/bands-assets.json"


def encode(rows):
    return (json.dumps(rows, indent=2)+"\n").encode()


def create(name, output):
    import cv2
    import numpy as np
    data.protocol()
    pins = data.source.pinned()
    data.source.load(name, pins)
    root = data.local.workspace(name)
    data.check(data.illustration(data.source.annotations(root)) == START, "Wrong example")
    out = data.local.workspace(output, create=True)
    cv2.setNumThreads(0)
    cv2.ocl.setUseOpenCL(False)
    rows = {}
    ticks = list(range(START*6-6, START*6+7))
    for cam in data.CAMERAS:
        sheet = np.full((HEIGHT*4, WIDTH*4, 3), 32, dtype=np.uint8)
        n = 0
        for k, bgr in data.stream(root, cam, set(ticks)):
            data.check(k == ticks[n], "Unexpected tick")
            frame = np.frombuffer(bgr, dtype=np.uint8).reshape((1080, 1920, 3))
            y, x = divmod(n, 4)
            sheet[y*HEIGHT:(y+1)*HEIGHT, x*WIDTH:(x+1)*WIDTH, :] = cv2.resize(
                frame, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)
            n += 1
        data.check(n == len(ticks), "Truncated preview")
        ok, jpeg = cv2.imencode(".jpg", sheet, [cv2.IMWRITE_JPEG_QUALITY, 89])
        data.check(ok, "Encoding failed")
        f = out / f"bands-{cam}.jpg"
        raw = jpeg.tobytes()
        data.local.save(f, raw)
        rows[str(cam)] = dict(file=f.name, bytes=len(raw), sha256=data.sha(raw))
    doc = dict(schema=1, origin="https://zenodo.org/records/3697806", license="CC BY 4.0",
               source="scenario 2, F2C17 and F2C24, version 2.0.0", plan=data.PIN,
               selection="annotation counts before prediction", start=START,
               ticks=ticks, hz=6, width=WIDTH, height=HEIGHT, columns=4, rows=4,
               frames="Publisher blur, no audio. Resized and tiled. No detector overlays.",
               images=rows)
    data.local.save(out / MANIFEST.name, encode(doc))
    return doc


def verify():
    data.protocol()
    raw = MANIFEST.read_bytes()
    doc = json.loads(raw)
    data.check(encode(doc) == raw and doc["license"] == "CC BY 4.0" and doc["plan"] == data.PIN
               and doc["ticks"] == list(range(1308, 1321)) and doc["start"] == START
               and doc["hz"] == 6 and doc["width"] == WIDTH and doc["height"] == HEIGHT
               and doc["columns"] == doc["rows"] == 4, "Preview metadata changed")
    for cam in data.CAMERAS:
        row = doc["images"][str(cam)]
        data.check(row["file"] == f"bands-{cam}.jpg", "Unknown preview path")
        jpg = (MANIFEST.parent / row["file"]).read_bytes()
        data.check(len(jpg) == row["bytes"] and data.sha(jpg) == row["sha256"] and
                   jpg.startswith(b"\xff\xd8") and b"Exif\x00\x00" not in jpg, "Preview changed")
    return doc


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--create", nargs=2, metavar=("SOURCE", "OUT"))
    args = cli.parse_args()
    result = create(*args.create) if args.create else verify()
    print("Two 13-frame contact sheets.", [v["bytes"] for v in result["images"].values()])
