"""Extract ARMBench transfer tracks, a four-view audit and MPLog RGB replays.

Run with a directory containing armmini.tgz, arm/006050001653576183360.mp4,
armlabels and mplog/{1,5}/{70..120}/c_rgb.jpg. See media/industry/README.md.
OpenCV, NumPy and ffmpeg are required only to rebuild the fixtures.
"""
from pathlib import Path
import argparse
import csv
import hashlib
import json
import subprocess
import tarfile

import cv2
import numpy as np

ID = "006050001653576183360"
ARCHIVE = "180440107183d4518288e643a3555d0701d4c561ed3707540313ff1e3ec2b79c"


def candidates(image):
    b, g, r = cv2.split(image.astype("int16"))
    mask = ((r >= 90) & (r > g * 1.5) & (r > b * 1.27) & (r-g > 39)).astype('uint8')
    mask[:110] = mask[430:] = 0
    mask[:, :92] = mask[:, 900:] = 0
    count, _, stats, centers = cv2.connectedComponentsWithStats(
        cv2.dilate(mask, np.ones((7, 7), np.uint8)))
    return [(centers[i], int(stats[i, 4])) for i in range(1, count)
            if stats[i, 4] >= 235]


def track(movie):
    """Follow the selected red patch from the input tote, not the largest blob."""
    source = cv2.VideoCapture(str(movie))
    assert source.get(cv2.CAP_PROP_FPS) == 30
    out, lost = [], 0
    pos, velocity = np.array([154., 307.]), np.zeros(2)
    while True:
        ok, frame = source.read()
        if not ok:
            break
        assert frame.shape == (560, 1280, 3)
        blobs = candidates(frame)
        prediction = pos + velocity * (1 + lost)
        eligible = [(np.linalg.norm(p-prediction), p, a) for p, a in blobs
                    if np.linalg.norm(p-prediction) < min(130, 80 + 16*lost)]
        naive = max(blobs, key=lambda v: v[1])[0].round().tolist() if blobs else None
        if not eligible or lost >= 5:
            out.append([None, None, 0, naive])
            lost += 1
            continue
        _, point, area = min(eligible, key=lambda r: r[0] - min(9, r[2]/300))
        velocity = .45*velocity + .55*(point-pos)/(1+lost)
        pos, lost = point, 0
        out.append([*point.round().astype(int).tolist(), area, naive])
    source.release()
    return out


def encode(inputs, dest, filters):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-an", "-map_metadata", "-1",
                    "-vf", filters, "-pix_fmt", "yuv420p", "-c:v", "libx264",
                    "-crf", "18", "-movflags", "+faststart", str(dest)], check=True)


def build(root, dest):
    dest.mkdir(exist_ok=True, parents=True)
    movie = root / "arm" / (ID + ".mp4")
    with (root/"armlabels").open() as f:
        label = next(r for r in csv.DictReader(f) if r["pick_id"] == ID)
    assert label["label"] == "nominal"
    frames = track(movie)
    assert len(frames) == 140
    encode(["-i", str(movie)], dest/"pick.mp4", "scale=960:420")
    tiny = root / "armmini.tgz"
    assert hashlib.sha256(tiny.read_bytes()).hexdigest() == ARCHIVE
    groups = {}
    with tarfile.open(tiny) as archive:
        for item in archive:
            if not item.name.endswith(".jpg"):
                continue
            key, camera = Path(item.name).stem.split("_")
            kind = Path(item.name).parent.name
            assert kind in ("nominal", "multi_pick", "package_defect")
            assert key.isdigit() and camera in "1234"
            groups.setdefault(key, {})[camera] = kind
            data = archive.extractfile(item).read()
            # Decode by signature: some .jpg members contain PNG bytes.
            codec = "png" if data[1:4]==b"PNG" else "mjpeg"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-c:v",
                            codec, "-i", "-", "-map_metadata", "-1", "-vf", "scale=612:512",
                            "-flags", "+bitexact", "-q:v", "3", str(dest/(key+"-"+camera+".jpg"))], input=data, check=True)
    assert len(groups) == 13 and all(len(v) == 4 for v in groups.values())
    data = {"id": ID, "fps": 30, "frames": frames, "groups": groups}
    (dest/"pick.json").write_text(json.dumps(data, sort_keys=True, separators=(',', ':'))+"\n")
    for seq in (1, 5):
        images = [root / "mplog" / str(seq) / str(i) / "c_rgb.jpg" for i in range(70, 121, 10)]
        # Keep the original 1 Hz cadence. Reduce distant faces and signs in the
        # upper half of the image without changing its aspect or crop.
        filters = "scale=720:540,split[a][b];[a]crop=720:236:0:94,boxblur=5[top];[b][top]overlay=0:94,fps=24"
        subprocess.run(["ffmpeg","-v","error","-y","-f","image2pipe","-framerate","1",
                        "-c:v","mjpeg","-i","-","-vf",filters,"-map_metadata","-1","-an",
                        "-pix_fmt","yuv420p","-c:v","libx264","-g","24","-crf","17",
                        "-movflags","+faststart",str(dest/f"warehouse-{seq}.mp4")],
                       input=b"".join(img.read_bytes() for img in images),check=True)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("root", type=Path)
    cli.add_argument("dest", type=Path)
    args = cli.parse_args()
    build(args.root, args.dest)
