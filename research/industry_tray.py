"""Prepare a retrospective receiver check from the four Paddy Data RGB-D trials.

The first and second layouts have different box positions. One rectangular
patch per layout is fixed across trials and windows. The operator's result is
kept outside the detector, so it can be revealed only after the comparison.
"""

import argparse
import base64
import json
import subprocess
import warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq

if __package__:
    from .industry_rgbd import depth_grid, geometry, pack_depth, stream, video_features
else:
    from industry_rgbd import depth_grid, geometry, pack_depth, stream, video_features

# Top camera, 1920 x 1080. Per layout: visible black-cable compartment.
ROI = ((1344, 382, 258, 390), (1452, 350, 296, 314))
# Start of the before/after windows and the first frame of a separate clip.
ROWS = ((720, 1126, 1020), (590, 962, 860), (802, 1064, 918), (504, 866, 744))
LEVELS = (10, 15, 30)
TILE = 480


def run(*args):
    return subprocess.check_output(["ffmpeg", "-v", "error", "-y", *map(str, args)])


def sample(root, ep, depth):
    a, b, _ = ROWS[ep]
    x, y, w, h = ROI[ep // 2]
    frames = [start + j for start in (a - 18, a, b) for j in range(0, 14, 2)]
    pick = "+".join(f"eq(n,{k})" for k in frames)
    raw = run(
        "-threads",
        "3",
        "-i",
        stream(root, ep, "top", depth),
        "-vf",
        f"select='{pick}',crop={w}:{h}:{x}:{y}",
        "-fps_mode",
        "passthrough",
        "-pix_fmt",
        "gray16le" if depth else "rgb24",
        "-f",
        "rawvideo",
        "-",
    )
    return np.frombuffer(raw, dtype="<u2" if depth else "u1").reshape(
        (3, 7, h, w) + (() if depth else (3,))
    )


def median_depth(depth):
    ok = (depth >= 140) & (depth <= 970)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)
        z = np.nanmedian(np.where(ok, depth, np.nan), axis=1)
    z[ok.sum(axis=1) < 4] = np.nan
    return z


def count(mask):
    return int(np.count_nonzero(mask))


def regions(rgb, depth):
    z = median_depth(depth)
    gray = np.median(np.sum(rgb * np.array([0.299, 0.587, 0.114]), axis=-1), axis=1)
    dark = gray < 55
    valid = np.isfinite(z[1]) & np.isfinite(z[2])
    fresh = dark[2] & ~dark[1]
    closer = z[1] - z[2]
    control = z[0] - z[1]
    bands = [fresh, ~valid, (z[1] < 550) | (z[2] < 550)]
    values = []
    for mm in LEVELS:
        approaching = closer >= mm
        common = fresh & approaching
        bands.append(approaching)
        values.append(
            {
                "mm": mm,
                "near": count(approaching),
                "both": count(common),
                "control": count(dark[1] & ~dark[0] & (control >= mm)),
            }
        )
    # Preserve individual pixels: six bit planes, each row-major, MSB first.
    return {
        # Pixel centres sampled by the shared RGB-D ray grid at 2 px pitch.
        # Positive values are half millimetres. Missing medians remain zero.
        "surface": [
            base64.b64encode(
                np.nan_to_num(part[1::2, 1::2] * 2).astype("<u2").tobytes()
            ).decode("ascii")
            for part in z[1:]
        ],
        "area": fresh.size,
        "dark": [count(m) for m in dark],
        "paired": count(valid),
        "newDark": count(fresh),
        "obstruction": count(bands[2]),
        "levels": values,
        "masks": [
            base64.b64encode(np.packbits(m).tobytes()).decode("ascii") for m in bands
        ],
    }


def source(root, ep):
    a, b, first = ROWS[ep]
    table = pq.read_table(root / f"data/chunk-000/file-{ep:03}.parquet")
    cameras = json.loads((root / "meta/cameras.json").read_text())["cameras"]
    indexes = np.arange(a, b + 13, 2)
    np.testing.assert_array_equal(table["frame_index"].to_numpy()[indexes], indexes)
    np.testing.assert_allclose(
        table["timestamp"].to_numpy()[indexes], indexes / 30, atol=0.00001
    )
    _, rows, _ = geometry(cameras, table, indexes)
    with ThreadPoolExecutor(max_workers=3) as pool:
        work = [
            pool.submit(video_features, root, ep, name, rows)
            for name in ("right", "bottom")
        ] + [pool.submit(depth_grid, root, ep, "right", rows)]
        for future in work:
            future.result()
    # Only the right wrist, tool positions and front evidence are needed here.
    keep = (
        "row",
        "xyz",
        "gap",
        "age",
        "uv",
        "motion",
        "binDark",
        "rightRange",
        "rightRGB",
    )
    return {
        "roi": list(ROI[ep // 2]),
        "starts": [a - 18, a, b],
        "movie": [first, b + 12],
        "frames": [{key: row[key] for key in keep} for row in rows],
    }


def origin(ep):
    x, y, w, h = ROI[ep // 2]
    # The displayed 480 px square includes context around the sampled area.
    return (x + w // 2 - TILE // 2) // 2 * 2, (y + h // 2 - TILE // 2) // 2 * 2


def imagery(root, ep):
    a, b, _ = ROWS[ep]
    fn = stream(root, ep, "top")
    x, y = origin(ep)
    stills = run(
        "-threads",
        "3",
        "-i",
        fn,
        "-vf",
        f"select='eq(n,{a + 6})+eq(n,{b + 6})',crop={TILE}:{TILE}:{x}:{y},tile=2x1",
        "-frames:v",
        "1",
        "-pix_fmt",
        "rgb24",
        "-f",
        "rawvideo",
        "-",
    )
    assert len(stills) == TILE * TILE * 6
    return stills


def replay(root, dest, ep):
    """Same-row front/overhead playback and two aligned metric grids."""
    _, b, first = ROWS[ep]
    indexes = np.arange(first, b + 13, 2)
    rows = [{"row": int(k)} for k in indexes]
    with ThreadPoolExecutor(max_workers=2) as pool:
        planes = list(
            pool.map(lambda c: depth_grid(root, ep, c, rows), ("bottom", "top"))
        )
    blocks = pack_depth(dest / f"tray-{ep}.bin", np.concatenate(planes, axis=1))
    chain = f"trim=start_frame={first}:end_frame={b + 13},select='not(mod(n,2))',setpts=N/(15*TB),scale=960:540:flags=lanczos,setsar=1"
    run(
        "-threads",
        "3",
        "-i",
        stream(root, ep, "bottom"),
        "-threads",
        "3",
        "-i",
        stream(root, ep, "top"),
        "-filter_complex",
        f"[0:v]{chain}[front];[1:v]{chain}[top];[front][top]vstack=inputs=2,format=yuv420p[out]",
        "-map",
        "[out]",
        "-r",
        "15",
        "-an",
        "-sn",
        "-dn",
        "-map_metadata",
        "-1",
        "-map_chapters",
        "-1",
        "-c:v",
        "libx264",
        "-threads",
        "3",
        "-g",
        "15",
        "-crf",
        "21",
        "-movflags",
        "+faststart",
        dest / f"tray-{ep}.mp4",
    )
    return blocks


def build(root, dest):
    trials = []
    pictures = []
    dest.mkdir(exist_ok=True, parents=True)
    info = pq.read_table(
        root / "meta/episodes/chunk-000/file-000.parquet",
        columns=["episode_index", "paddy/outcome"],
    ).to_pylist()
    assert [row["episode_index"] for row in info] == list(range(4))
    for ep in range(4):
        print(f"Checking compartment {ep}", flush=True)
        with ThreadPoolExecutor(max_workers=2) as pool:
            planes = list(
                pool.map(lambda d, episode=ep: sample(root, episode, d), [False, True])
            )
        trials.append(
            {**source(root, ep), **regions(*planes), "crop": list(origin(ep))}
        )
        pictures.append(imagery(root, ep))
        trials[-1]["blocks"] = replay(root, dest, ep)
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-pix_fmt",
            "rgb24",
            "-s",
            "960x1920",
            "-f",
            "rawvideo",
            "-i",
            "-",
            "-frames:v",
            "1",
            "-flags:v",
            "+bitexact",
            "-map_metadata",
            "-1",
            "-q:v",
            "2",
            dest / "tray.jpg",
        ],
        input=b"".join(pictures),
        check=True,
    )
    doc = {
        "version": 1,
        "trials": trials,
        "outcomes": [row["paddy/outcome"] for row in info],
        "credit": "Paddy Data · CC BY 4.0 · front and overhead excerpts, depth, masks and handoff features",
    }
    (dest / "tray.json").write_text(
        json.dumps(doc, allow_nan=False, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path, help="cable_sorting_sample_full directory")
    parser.add_argument("dest", type=Path)
    args = parser.parse_args()
    build(args.root, args.dest)
