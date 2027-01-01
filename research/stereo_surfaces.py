"""Rebuild the two hand and object records from local Humanola stereo pairs.

The surface extractor has no hand input. Selecting a target near a visible
hand happens later in the browser, after the occlusion test has removed data.
See docs/motion-stage.md for source files, units and calibration assumptions.
"""

import argparse
import json
from pathlib import Path

import cv2
import duckdb
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

# Frame ranges are half open. Each recording has a different origin.
RANGES = {4: (2300, 2780, "transfer"), 5: (4560, 4800, "return")}
BOUNDS = {
    4: ([-195, 408, -223], [381, 918, 855]),
    5: ([-150, 395, -550], [510, 940, 190]),
}
# Cubic vertical registration from matched image features, in half-size
# pixels. Order: x**a * y**b for a in 0..3, b in 0..3-a.
ROW_FIT = {
    4: (22.406930059340088, -0.3637889624825054, 0.6032933194185407,
        -0.5769020597849491, -1.1095890760732152, -4.288852542940023,
        2.750227899403507, 0.60067994118817, -0.24975853628373645,
        1.5204527996211694),
    5: (22.316774105814964, -0.2005984577461905, 0.8651933255151734,
        -0.5799461925119355, 0.16336340605711844, -3.0822002016685337,
        0.6172767743784752, 1.0531765980459586, 0.7033478117686721,
        -0.8867095150801111),
}


def pixels(video, start, end):
    """Read a complete episode or a local contiguous slice, indexed from zero."""
    if video.suffix == ".npy":
        frames = np.load(video, mmap_mode="r", allow_pickle=False)
        if frames.dtype != np.uint8 or frames.shape[1:] != (600, 960, 3):
            raise ValueError("Expected 960 × 600 uint8 BGR frames")
        if len(frames) < end:
            raise ValueError("Incomplete stereo slice")
        yield from frames[start:end]
        return
    reader = cv2.VideoCapture(str(video))
    try:
        if not reader.isOpened() or abs(reader.get(cv2.CAP_PROP_FPS) - 30) > .01:
            raise ValueError("Expected a 30 Hz video")
        if start and not reader.set(cv2.CAP_PROP_POS_FRAMES, start):
            raise ValueError("Cannot seek in this recording")
        for _ in range(start, end):
            ok, frame = reader.read()
            if not ok or frame.shape != (1200, 1920, 3):
                raise ValueError("Incomplete or incorrectly sized stereo pair")
            yield cv2.resize(frame, (960, 600), interpolation=cv2.INTER_AREA)
    finally:
        reader.release()


def rectified_grid(episode):
    yy, xx = np.mgrid[:600, :960].astype(np.float32)
    powers = [(a, b) for a in range(4) for b in range(4 - a)]
    source_y = yy
    for _ in range(5):
        x, y = xx / 480 - 1, source_y / 300 - 1
        shift = sum(c * x**a * y**b for c, (a, b) in zip(ROW_FIT[episode], powers))
        source_y = yy - np.clip(shift, 3, 40)
    return xx, yy, source_y


def stereo_solver():
    return cv2.StereoSGBM_create(
        minDisparity=25, numDisparities=128, blockSize=5, P1=200, P2=820,
        disp12MaxDiff=1, preFilterCap=45, uniquenessRatio=6, speckleWindowSize=64,
        speckleRange=2, mode=cv2.STEREO_SGBM_MODE_SGBM_3WAY,
    )


def depth_mm(left, right, grid, solvers, baseline, focal):
    xx, yy, y_right = grid
    a = cv2.cvtColor(left, cv2.COLOR_BGR2GRAY)
    b = cv2.remap(cv2.cvtColor(right, cv2.COLOR_BGR2GRAY), xx, y_right, cv2.INTER_LINEAR)
    disparity = solvers[0].compute(a, b).astype(np.float32) / 16
    reverse = solvers[1].compute(np.ascontiguousarray(b[:, ::-1]),
                                 np.ascontiguousarray(a[:, ::-1]))[:, ::-1].astype(np.float32) / 16
    opposing = cv2.remap(reverse, xx - disparity, yy, cv2.INTER_NEAREST)
    delta = abs(cv2.remap(b, xx - disparity, yy, cv2.INTER_LINEAR).astype(np.float32) - a)
    ok = ((disparity > 25) & (opposing > 25) & (abs(opposing - disparity) <= 1.5)
          & (delta < 32))
    z = baseline * focal / np.maximum(1, disparity)
    middle = cv2.medianBlur(z, 5)
    dense = cv2.boxFilter(ok.astype(np.float32), cv2.CV_32F, (5, 5)) > .33
    ok &= (abs(middle - z) < .017) & dense & (z < 1.28)
    return np.where(ok, np.rint(middle * 1000), 0).astype(np.uint16)


def components(frame, board):
    h, s, v = cv2.split(cv2.cvtColor(frame, cv2.COLOR_BGR2HSV))
    if board:
        colour = (h >= 93) & (h <= 119) & (s > 54) & (v > 55)
    else:
        colour = (h >= 6) & (h <= 21) & (s > 195) & (v > 66)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    closed = cv2.morphologyEx(colour.astype(np.uint8), cv2.MORPH_CLOSE, kernel)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(closed, 8)
    return colour & (stats[labels, 4] > (300 if board else 48)), labels


def point(centre, support, spread):
    return np.rint(centre).astype(int).tolist() + [int(support), round(spread)]


def board_centre(cloud):
    """Refit a thin surface, trimming depth outliers after every fit."""
    if len(cloud) < 300:
        return [], None
    for _ in range(3):
        if len(cloud) < 200:
            return [], None
        origin = cloud.mean(axis=0)
        normal = np.linalg.eigh(np.cov(cloud.T))[1][:, 0]
        cloud = cloud[abs((cloud - origin) @ normal) < 18]
    if normal[1] > 0:
        normal = -normal
    axis = np.array([-.375, 0, -.927])
    axis -= normal * np.dot(axis, normal)
    if len(cloud) < 12 or np.linalg.norm(axis) < 1e-6:
        return [], None
    axis /= np.linalg.norm(axis)
    basis = np.array([axis, np.cross(axis, normal)])
    bounds = np.percentile((cloud - origin) @ basis.T, [2, 98], axis=0)
    centre = origin + bounds.mean(axis=0) @ basis
    support = (np.linalg.norm(cloud - centre, axis=1) < 72).sum()
    spread = np.median(abs((cloud - centre) @ normal))
    if support < 12 or spread > 19:
        return [], None
    return [point(centre, support, spread)], np.array([axis, normal]).round(4).tolist()


def fragments(cloud):
    cells, reverse = np.unique(np.rint(cloud / 9).astype(int), axis=0, return_inverse=True)
    edges = cKDTree(cells).query_pairs(2.48, output_type="ndarray")
    graph = csr_matrix((np.ones(len(edges)), (edges[:, 0], edges[:, 1])),
                       shape=(len(cells), len(cells)))
    _, region = connected_components(graph, directed=False)
    labels = region[reverse.reshape(-1)]
    for k, count in enumerate(np.bincount(labels)):
        if count >= 13:
            yield cloud[labels == k]


def surface_modes(cloud, axis):
    """Keep distinct peaks on a pile instead of assuming one rigid body."""
    middle = np.median(cloud, axis=0)
    starts = [middle]
    if len(cloud) > 90 and np.max(np.linalg.norm(cloud - middle, axis=1)) > 56:
        starts += [cloud[np.argmin(cloud[:, 2])], cloud[np.argmax(cloud[:, 2])]]
    centres = []
    for centre in starts:
        for _ in range(4):
            dist = np.linalg.norm(cloud - centre, axis=1)
            centre = np.average(cloud, axis=0, weights=np.exp(-.5 * (dist / 25)**2))
        if any(np.linalg.norm(centre - other) < 25 for other in centres):
            continue
        centres.append(centre)
        near = np.linalg.norm(cloud - centre, axis=1) < 35
        if near.sum() < 12:
            continue
        spread = np.median(abs((cloud[near] - centre) @ axis))
        if spread <= 40:
            yield point(centre, near.sum(), spread)


def candidates(episode, left, depth, lens, camera):
    fx, cx, cy = lens
    rotation = Rotation.from_quat(camera[3:]).as_matrix()
    valid, labels = components(left, episode == 5)
    y, x = np.nonzero(valid & (depth > 0))
    z = depth[y, x].astype(float)
    local = np.column_stack(((x - cx) / fx * z, (y - cy) / fx * z, z))
    world = local @ rotation.T + camera[:3] * 1000
    low, high = BOUNDS[episode]
    keep = ((world > low) & (world < high)).all(axis=1)
    cloud = world[keep]
    if episode == 5:
        return board_centre(cloud)
    colours = labels[y, x][keep]
    hits = []
    for key in np.unique(colours):
        group = cloud[colours == key]
        if len(group) >= 13:
            for fragment in fragments(group):
                hits.extend(surface_modes(fragment, rotation[:, 2]))
    return hits, None


def inputs(parquet, first, end):
    config = {"threads": 2, "autoload_known_extensions": "false",
              "autoinstall_known_extensions": "false"}
    with duckdb.connect(":memory:", config=config) as db:
        rows = db.execute(
            'SELECT frame_index, timestamp, "observation.head_pose", "observation.state" '
            'FROM read_parquet(?) WHERE frame_index >= ? AND frame_index < ? '
            'ORDER BY frame_index', [str(parquet), first, end]
        ).fetchall()
    if len(rows) != end - first:
        raise ValueError("Missing source rows")
    for expected, (index, timestamp, head, state) in enumerate(rows, first):
        if index != expected or abs(index / 30 - timestamp) > .001:
            raise ValueError("Unaligned source rows")
        if len(head) != 7 or len(state) != 188:
            raise ValueError("Unexpected joint format")
        hands = np.array([state[:63], state[94:157]]).reshape(2, 21, 3)
        yield np.array(head), np.rint(hands * 1000).astype(int).tolist()


def save_depth(path, tiles):
    atlas = np.stack(tiles).reshape(12, 10, 120, 192).transpose(0, 2, 1, 3)
    ok = cv2.imwrite(str(path), atlas.reshape(1440, 1920), [cv2.IMWRITE_PNG_COMPRESSION, 8])
    if not ok:
        raise OSError("Depth atlas could not be written")


def build(args):
    first, end, name = RANGES[args.episode]
    if not 0 <= args.origin <= first:
        raise ValueError("The first video frame must precede or equal the start of the excerpt")
    args.out.mkdir(exist_ok=False, parents=True)
    key = f"episode_{args.episode:06d}"
    settings = json.loads(args.intrinsics.read_bytes())[key]["main_stereo"]
    cam = settings["left"]
    intrinsics = (cam["fx"]/2, cam["cx"]/2 - .25, cam["cy"]/2 - .25)
    baseline = settings["stereo"]["baseline_m"]
    grid = rectified_grid(args.episode)
    solvers = (stereo_solver(), stereo_solver())
    streams = [pixels(p, first - args.origin, end - args.origin) for p in (args.left, args.right)]
    rows, tiles = [], []
    for left, right, (head, hands) in zip(*streams, inputs(args.records, first, end), strict=True):
        z = depth_mm(left, right, grid, solvers, baseline, intrinsics[0])
        surfaces, axes = candidates(args.episode, left, z, intrinsics, head)
        row = {"head": head.round(6).tolist(), "hands": hands, "surfaces": surfaces}
        if axes is not None:
            row["axes"] = axes
        rows.append(row)
        sub = z[2::5, 2::5]
        codes = np.rint((sub.astype(float) - 180) / 4).clip(1, 254)
        tiles.append(np.where(sub > 0, codes, 0).astype(np.uint8))
        if len(tiles) == 120:
            save_depth(args.out / f"{name}-{len(rows) // 120 - 1}.png", tiles)
            tiles.clear()
    record = {"episode": args.episode, "first": first, "fps": 30,
              "cal": [round(x, 4) for x in intrinsics], "frames": rows}
    if len(rows) != end - first or tiles:
        raise ValueError("Incomplete output")
    (args.out / (name + ".json")).write_text(
        json.dumps(record, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8"
    )
    print(f"{len(rows)} stereo pairs, {sum(bool(r['surfaces']) for r in rows)} with candidates")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--episode", type=int, choices=RANGES, required=True)
    for field in ("records", "intrinsics", "left", "right", "out"):
        parser.add_argument("--" + field, type=Path, required=True)
    parser.add_argument("--origin", type=int, default=0, help="Source frame at index zero in both videos")
    options = parser.parse_args()
    for path in (options.records, options.intrinsics, options.left, options.right):
        if not path.is_file():
            parser.error(f"Missing local input: {path.name}")
    cv2.setNumThreads(2)
    build(options)
