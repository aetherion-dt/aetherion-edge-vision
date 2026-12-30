"""Reproduce synchronized Paddy Data clips and calibrated depth grids.

The sampler keeps every second 30 Hz row. The same row indexes all cameras,
robot state and depth. Missing returns stay zero. No temporal hole filling.
"""

import argparse
import json
import subprocess
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
import pyarrow.parquet as pq
from scipy.spatial.transform import Rotation

if __package__:
    from .industry_wrist import aperture, descriptor
else:
    from industry_wrist import aperture, descriptor

CAMERAS = ("bottom", "top", "left", "right")
# (full episode, inclusive first and last row)
CLIPS = {
    "lift": (2, 432, 792),
    "carry": (3, 264, 474),
    "drop": (2, 802, 1078),
    "bin": (3, 504, 880),
}
# source x, y, width, height, grid dimensions, tile in H.264 atlas
GRIDS = (
    (0, 0, 1280, 720, 192, 108, 0, 0, 960, 540),
    (0, 0, 1920, 1080, 192, 108, 0, 540, 960, 540),
    (352, 396, 576, 324, 80, 45, 0, 1080, 480, 270),
    (352, 396, 576, 324, 80, 45, 480, 1080, 480, 270),
)


def stream(root, ep, name, depth=False):
    directory, key, ext = ("depth", "depth", "mkv") if depth else ("videos", "images", "mp4")
    return (
        root / directory / f"observation.{key}.camera_{name}" / "chunk-000" / f"file-{ep:03}.{ext}"
    )


def movie(root, dst, ep, first, last):
    cmd = ["ffmpeg", "-v", "error", "-y"]
    filters = []
    for i, name in enumerate(CAMERAS):
        cmd += ["-threads", "3", "-i", str(stream(root, ep, name))]
        x, y, w, h, _, _, _, _, tw, th = GRIDS[i]
        filters.append(
            f"[{i}:v]trim=start_frame={first}:end_frame={last + 1},"
            f"select='not(mod(n,2))',setpts=N/(15*TB),crop={w}:{h}:{x}:{y},"
            f"scale={tw}:{th}:flags=lanczos,setsar=1,format=yuv420p[c{i}]"
        )
    filters += ["[c2][c3]hstack[w]", "[c0][c1][w]vstack=inputs=3[out]"]
    cmd += [
        "-filter_complex",
        ";".join(filters),
        "-map",
        "[out]",
        "-r",
        "15",
        "-an",
        "-map_metadata",
        "-1",
        "-map_chapters",
        "-1",
        "-c:v",
        "libx264",
        "-threads",
        "4",
        "-preset",
        "medium",
        "-crf",
        "23",
        "-g",
        "15",
        "-colorspace",
        "smpte170m",
        "-movflags",
        "+faststart",
        str(dst),
    ]
    subprocess.run(cmd, check=True)
    cap = cv2.VideoCapture(str(dst))
    try:
        if (cap.get(7), cap.get(5), cap.get(3), cap.get(4)) != (
            (last - first) // 2 + 1,
            15,
            960,
            1350,
        ):
            raise ValueError("Unexpected atlas size or time base")
    finally:
        cap.release()


def below(gray, previous, tips):
    """Largest newly darkened region below both tips in the fixed scene view."""
    (ax, ay), (bx, by) = tips
    left, right = max(0, int(min(ax, bx)) - 90), min(1280, int(max(ax, bx)) + 80)
    top, bottom = max(0, int(max(ay, by)) + 50), 560
    if top >= bottom or right <= left:
        return None
    region = np.s_[top:bottom, left:right]
    diff = cv2.subtract(previous[region], gray[region])
    change = np.uint8((gray[region] < 85) & (diff > 22))
    blobs = cv2.morphologyEx(change, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    n, _, stats, centers = cv2.connectedComponentsWithStats(blobs)
    if n < 2:
        return None
    j = 1 + np.argmax(stats[1:, 4])
    x, y, w, h, area = map(int, stats[j])
    if area < 800:
        return None
    return [left + x, top + y, w, h, area, round(float(centers[j, 1]) + top, 1)]


def silhouette(gray, tip):
    """Dark fraction in the scene view just below/right of the left tip."""
    x, y = np.rint(tip).astype(int)
    x += 23
    y += 12
    if x < 0 or y < 0 or x + 130 > gray.shape[1] or y + 86 > 416:
        return None
    area = gray[y : y + 86, x : x + 130]
    return [int(x), int(y), 130, 86, round(float(np.mean(area < 55)), 4)]


def geometry(cameras, table, indexes):
    def vector(key):
        return np.array(table[key].to_pylist())[indexes].astype(float)

    def base(cam, side):
        return np.asarray(cameras["camera_" + cam]["extrinsics"][side + "_link_base"]["base_T_cam"])

    def intrinsics(cam):
        k = cameras["camera_" + cam]
        return np.array(k["K"]).reshape(3, 3), np.array(k["D"])

    def flatten(affine):
        a = affine[:3].copy()
        a[:, 3] *= 1000
        return a.ravel().round(7).tolist()

    def wrist(poses, transform):
        mats = np.tile(np.eye(4), (len(poses), 1, 1))
        mats[:, :3, 3] = poses[:, :3]
        mats[:, :3, :3] = Rotation.from_quat(poses[:, 3:]).as_matrix()
        return [flatten(m) for m in transform @ mats]

    arms = ("Left", "Right")
    tools = [vector("observation.eef_pose." + arm.lower())[:, :3] for arm in arms]
    transforms = {cam: [np.linalg.inv(base(cam, arm)) for arm in arms] for cam in CAMERAS[:2]}
    centers, pixels = {}, {}
    for cam, view in transforms.items():
        centers[cam] = np.stack(
            [t @ mat[:3, :3].T + mat[:3, 3] for t, mat in zip(tools, view)], axis=1
        )
        pixels[cam] = cv2.projectPoints(
            centers[cam].reshape(-1, 3), np.zeros(3), np.zeros(3), *intrinsics(cam)
        )[0].reshape(-1, 2, 2)

    # Shared coordinate system is the front (bottom) color camera: right, down, forward.
    view = transforms["bottom"]
    top_to_front = view[0] @ base("top", "Left")
    reprojection = centers["top"] @ top_to_front[:3, :3].T + top_to_front[:3, 3]
    discrepancy = np.linalg.norm(reprojection - centers["bottom"], axis=2) * 1000
    specs = []
    for i, name in enumerate(CAMERAS):
        k, d = intrinsics(name)
        specs.append(
            {
                "camera": name,
                "grid": GRIDS[i],
                "lens": [k[0, 0], k[1, 1], k[0, 2], k[1, 2], *d],
                "fixed": flatten((np.eye(4), top_to_front)[i]) if i < 2 else None,
            }
        )
    moving = [
        wrist(vector("paddy.camera_pose.camera_" + arm.lower()), mat)
        for arm, mat in zip(arms, view)
    ]
    openings = vector("observation.state")[:, [7, 15]] * 84
    wrench = vector("observation.force_torque.right")
    valid = vector("paddy.force_torque_valid").reshape(-1)
    age = np.column_stack([vector("paddy.frame_age.camera_" + cam) for cam in CAMERAS]) * 1000
    if not np.isfinite(age).all() or not np.isfinite(openings).all():
        raise ValueError("Missing camera/arm state")
    result = []
    for j, row in enumerate(indexes):
        result.append(
            {
                "row": int(row),
                "xyz": (centers["bottom"][j] * 1000).round(2).tolist(),
                "gap": openings[j].round(1).tolist(),
                "wrench": wrench[j].round(6).tolist()
                if valid[j] and np.isfinite(wrench[j]).all()
                else None,
                "uv": [pixels[cam][j].round(1).tolist() for cam in CAMERAS[:2]],
                "wrists": [m[j] for m in moving],
                "age": age[j].round(2).tolist(),
            }
        )
    return specs, result, round(float(discrepancy.max()), 3)


def video_features(root, ep, cam, rows):
    cap = cv2.VideoCapture(str(stream(root, ep, cam)))
    history = []
    indices = {r["row"]: r for r in rows}
    try:
        if not cap.isOpened():
            raise ValueError("Missing camera video")
        cap.set(cv2.CAP_PROP_POS_FRAMES, rows[0]["row"])
        for index in range(rows[0]["row"], rows[-1]["row"] + 1):
            if not cap.grab():
                raise ValueError("Short camera video")
            if index not in indices:
                continue
            row = indices[index]
            image = cap.retrieve()[1]
            if cam == "bottom":
                gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
                history.append(cv2.GaussianBlur(gray, (5, 5), 0))
                history = history[-4:]
                row["motion"] = below(history[-1], history[0], row["uv"][0])
                # Visible portion of the right collection bin in the second layout.
                row["binDark"] = round(float(np.mean(gray[385:519, 1032:1220] < 55)), 4)
                row["patch"] = silhouette(gray, row["uv"][0][0])
            else:
                features = descriptor(aperture(image))
                row[cam + "RGB"] = np.round(features * 10000).astype(int).tolist()
    finally:
        cap.release()


def depth_grid(root, ep, cam, rows):
    # Use FFmpeg directly. No conversion to an 8-bit preview or logarithmic depth.
    i = CAMERAS.index(cam)
    x, y, w, h, nx, ny = GRIDS[i][:6]
    u = x + ((np.arange(nx) + 0.5) * w / nx).astype(int)
    v = y + ((np.arange(ny) + 0.5) * h / ny).astype(int)
    width, height = (1920, 1080) if cam == "top" else (1280, 720)
    valid = ((140, 780), (140, 970), (65, 235), (65, 235))[i]
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-threads",
        "3",
        "-i",
        str(stream(root, ep, cam, True)),
        "-vf",
        f"trim=start_frame={rows[0]['row']}:end_frame={rows[-1]['row'] + 1},select='not(mod(n,2))'",
        "-fps_mode",
        "passthrough",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "gray16le",
        "-",
    ]
    sampled = []
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as process:
        for row in rows:
            raw = process.stdout.read(width * height * 2)
            mm = np.frombuffer(raw, dtype="<u2").reshape(height, width)
            grid = mm[v[:, None], u[None, :]]
            grid[(grid < valid[0]) | (grid > valid[1])] = 0
            sampled.append(grid.ravel())
            row[cam + "Points"] = int(np.count_nonzero(grid))
            if i >= 2:
                # Projected tool centres in the wrist sensor crops.
                cx, cy = (685, 647) if i == 2 else (670, 645)
                patch = mm[cy - 82 : cy + 48, cx - 72 : cx + 72]
                row[cam + "Range"] = [
                    round(float(np.mean(m)), 4)
                    for m in ((patch > 90) & (patch < 202), patch == 0, patch > 260)
                ]
        if process.stdout.read(1) or process.wait():
            raise ValueError("Depth stream length mismatch")
    return np.stack(sampled)


def pack_depth(file, data):
    # Predictor resets at each frame. Unsigned differences wrap modulo 65536.
    # Each deflate stream is independently decodable for progressive loading.
    delta = np.diff(data, axis=1, prepend=np.zeros((len(data), 1), dtype="<u2")).astype("<u2")
    blocks = []
    with file.open("wb") as f:
        for j in range(0, len(data), 15):
            block = zlib.compress(delta[j : j + 15].tobytes(), 7)
            f.write(block)
            blocks.append(len(block))
    return blocks


def write_clip(root, output, stem, encode=True):
    ep, first, last = CLIPS[stem]
    table = pq.read_table(root / f"data/chunk-000/file-{ep:03}.parquet")
    indexes = np.arange(first, last + 1, 2)
    np.testing.assert_array_equal(table["frame_index"].to_numpy()[indexes], indexes)
    np.testing.assert_allclose(table["timestamp"].to_numpy()[indexes], indexes / 30, atol=0.00001)
    cameras = json.loads((root / "meta/cameras.json").read_text())["cameras"]
    specs, rows, err = geometry(cameras, table, indexes)
    if encode:
        movie(root, output / f"{stem}.mp4", ep, first, last)
    with ThreadPoolExecutor(max_workers=2) as pool:
        planes = list(pool.map(lambda c: depth_grid(root, ep, c, rows), CAMERAS))
        list(pool.map(lambda c: video_features(root, ep, c, rows), ("bottom", "left", "right")))
    data = np.concatenate(planes, axis=1)
    blocks = pack_depth(output / f"{stem}.bin", data)
    result = {
        "version": 1,
        "episode": ep,
        "fps": 15,
        "sourceHz": 30,
        "cameras": specs,
        "frames": rows,
        "stride": int(data.shape[1]),
        "blocks": blocks,
        "maxBaseDifferenceMm": err,
        "credit": "Paddy Data · CC BY 4.0",
        "dataset": "PaddyDataCollection/cable_sorting_sample_full",
    }
    (output / f"{stem}.json").write_text(
        json.dumps(result, allow_nan=False, separators=(",", ":")) + "\n", encoding="utf-8"
    )
    print(stem, len(rows), data.shape[1], sum(blocks), "bytes", err, "mm", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("full", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("--reuse-video", action="store_true")
    parser.add_argument("--clip", choices=tuple(CLIPS))
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    for key in [args.clip] if args.clip else CLIPS:
        write_clip(args.full, args.out, key, not args.reuse_video)
