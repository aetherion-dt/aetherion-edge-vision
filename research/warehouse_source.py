"""Verify and decode the two synthetic validation renders. Never fetch a test scene."""
from __future__ import annotations

from argparse import ArgumentParser
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from hashlib import file_digest, sha256
from http.client import HTTPException
import json
from pathlib import Path
import subprocess
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

HERE = Path(__file__).resolve().parent
PLAN_HASH = "65cac1996c560f6ab8540253c8d8b17712de022cc20e843542410692c7adbb39"
SCENES = ("Warehouse_020", "Warehouse_021")
WIDTH, HEIGHT = 1920, 1080


def check(condition, message):
    if not condition:
        raise ValueError(message)


def digest(path):
    with path.open("rb") as handle:
        return file_digest(handle, "sha256").hexdigest()


def compact(obj):
    return (json.dumps(obj, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n").encode()


def specs():
    raw = (HERE / "warehouse-plan.json").read_bytes()
    check(sha256(raw).hexdigest() == PLAN_HASH, "Changed warehouse protocol")
    plan = json.loads(raw)
    buf = (HERE / "warehouse-sources.json").read_bytes()
    check(sha256(buf).hexdigest() == plan["manifestSHA256"], "Changed input manifest")
    return plan, json.loads(buf)


PLAN, SOURCE = specs()
CAMERAS = tuple(PLAN["cohort"]["cameras"])
FRAMES = tuple(range(75, 9000, 150))
INPUTS = {x["path"]: x for x in SOURCE["files"]}


def movie(camera, version):
    check(camera in CAMERAS and version in (0, 1), "Unknown camera or render")
    return f"{SCENES[version]}/videos/Camera_{camera:04d}.mp4"


def local(root, name, allow=INPUTS):
    check(name in allow, "File outside the requested synthetic manifest")
    path = root / name
    check(path.resolve() == path, "Use a direct, absolute path")
    return path


def fetch(root, name):
    url = (SOURCE["repository"] + "/resolve/" + SOURCE["revision"]
           + "/" + SOURCE["prefix"] + name)
    fetch_checked(local(root, name), url, INPUTS[name])


def fetch_checked(path, url, info):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        try:
            with NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
                pending = Path(tmp.name)
                with urlopen(url, timeout=120) as r:
                    check(r.status == 200 and r.geturl().startswith("https://"),
                          "Expected a complete file over HTTPS")
                    for buf in iter(lambda: r.read(1 << 20), b""):
                        check(tmp.tell() + len(buf) <= info["size"], "File too large")
                        tmp.write(buf)
            verify_file(pending, info)
            check(not path.exists(), "Destination changed during download")
            pending.replace(path)
        except (OSError, HTTPException):
            raise ValueError(f"Download incomplete, retry {info['path']}") from None
        finally:
            if "pending" in locals():
                pending.unlink(missing_ok=True)
    verify_file(path, info)


def verify_file(path, info):
    check(path.is_file() and path.stat().st_size == info["size"]
          and digest(path) == info["sha256"], f"Changed input {info['path']}")


def check_clock(path, view=None):
    cmd = ["ffprobe", "-v", "error", "-protocol_whitelist", "file", "-format_whitelist", "mov",
           "-show_entries", "stream=codec_type,codec_name,time_base,start_pts,width,height,"
           "pix_fmt,color_range,color_space:packet=stream_index,pts,duration",
           "-of", "json", str(path)]
    proc = subprocess.run(cmd, check=True, capture_output=True, timeout=90)
    check(not proc.stderr.strip(), "ffprobe reported damaged packets")
    raw = json.loads(proc.stdout)
    check(len(raw["streams"]) == 1, "Expected only one video stream")
    s = raw["streams"][0]
    check((s["codec_type"], s["codec_name"], s["width"], s["height"], s["time_base"],
           s["start_pts"]) == ("video", "h264", WIDTH, HEIGHT, "1/15360", 0),
          "Changed stream metadata")
    color = dict(pixelFormat=s["pix_fmt"], range=s.get("color_range", "unspecified"),
                 matrix=s.get("color_space", "unspecified"))
    if view is not None:
        check(all(view[k] == v for k, v in color.items()), "Changed color metadata")
    clock = sorted((p["stream_index"], p["pts"], p["duration"]) for p in raw["packets"])
    check(clock == [(0, i*512, 512) for i in range(9000)], "Unexpected frame timestamps")
    return color


def verify(root):
    def audit(name):
        path = local(root, name)
        verify_file(path, INPUTS[name])
        if name.endswith(".mp4"):
            version = SCENES.index(name.split("/")[0])
            check_clock(path, SOURCE["views"][version])
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(audit, INPUTS))
    for name in ("calibration.json", "ground_truth.json"):
        a, b = [INPUTS[f"{scene}/{name}"]["sha256"] for scene in SCENES]
        check(a == b, "The two renders must share camera and reference files")
    cal = json.loads(local(root, SCENES[0] + "/calibration.json").read_bytes())
    check(sorted(s["id"] for s in cal["sensors"]) ==
          [f"Camera_{c:04d}" for c in CAMERAS], "Camera list mismatch")


def band(box):
    h = box[3] - box[1]
    return int(h >= 48) + int(h >= 96)


def edge(box):
    return box[0] == 0 or box[1] == 0 or box[2] == WIDTH or box[3] == HEIGHT


def frame_boxes(rows, cameras=CAMERAS):
    # Deliberately discard identities and all cross-view associations.
    out = {f"Camera_{c:04d}": [] for c in cameras}
    for item in rows:
        if item["object type"] != "Person":
            continue
        for key, coords in item["2d bounding box visible"].items():
            x, y, r, b = coords
            check(key in out and all(type(v) is int for v in coords)
                  and 0 <= x <= r < WIDTH and 0 <= y <= b < HEIGHT,
                  "Invalid visible reference")
            out[key].append([x, y, r+1, b+1])
    return {c: sorted(out[f"Camera_{c:04d}"]) for c in cameras}


def references(root):
    raw = json.loads(local(root, SCENES[0] + "/ground_truth.json").read_bytes())
    check(set(raw) == {str(i) for i in range(9000)}, "Frame list mismatch")
    refs = {}
    for f in FRAMES:
        for c, boxes in frame_boxes(raw[str(f)]).items():
            refs[c, f] = boxes
    boxes = [box for row in refs.values() for box in row]
    counts = Counter(map(band, boxes))
    obs = dict(pairs=len(refs), referenceBoxes=len(boxes),
               emptyViews=sum(not b for b in refs.values()),
               maxBoxesPerView=max(map(len, refs.values())),
               bandCounts=[counts[i] for i in range(3)],
               edge=sum(map(edge, boxes)),
               onePixelExtent=sum(min(r-x, b-y) == 1 for x, y, r, b in boxes))
    check(all(PLAN["cohort"][k] == v for k, v in obs.items()), "Reference drift")
    return refs


def decode(path, frames=FRAMES):
    """Read sequentially with no timestamp seeking. Assert both frame index and PTS."""
    import cv2
    check(tuple(sorted(set(frames))) == tuple(frames) and frames and
          0 <= frames[0] <= frames[-1] < 9000, "Invalid frame list")
    cap = cv2.VideoCapture(str(path), cv2.CAP_FFMPEG, [
        cv2.CAP_PROP_HW_ACCELERATION, cv2.VIDEO_ACCELERATION_NONE,
        cv2.CAP_PROP_N_THREADS, 2,
    ])
    try:
        check(cap.isOpened(), "OpenCV FFmpeg decoder unavailable")
        cap.set(cv2.CAP_PROP_ORIENTATION_AUTO, 0)
        need = set(frames)
        for i in range(frames[-1] + 1):
            check(cap.grab(), f"Cannot decode frame {i}")
            if i in need:
                ok, frame = cap.retrieve()
                check(ok and frame.shape == (HEIGHT, WIDTH, 3) and frame.dtype.name == "uint8",
                      "Changed image layout")
                check(cap.get(cv2.CAP_PROP_POS_FRAMES) == i+1
                      and abs(cap.get(cv2.CAP_PROP_PTS) - i) < 1e-5
                      and abs(cap.get(cv2.CAP_PROP_POS_MSEC) - 1000*i/30) < 0.01,
                      "Decoded presentation position mismatch")
                yield i, frame
    finally:
        cap.release()


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path)
    cli.add_argument("--download", action="store_true", help="Fetch 36 named files (4.64 GB)")
    args = cli.parse_args()
    folder = args.root.resolve()
    if args.download:
        for i, name in enumerate(INPUTS, 1):
            print(f"{i:02d}/{len(INPUTS)} {name}", flush=True)
            fetch(folder, name)
    verify(folder)
    pairs = references(folder)
    print(len(INPUTS), "files,", len(pairs), "view pairs,",
          sum(map(len, pairs.values())), "paired person references")
