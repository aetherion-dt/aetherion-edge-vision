"""Collect independent surface estimates for the camera detections.

Input --xyz is a directory of 00.npy through 17.npy. Each holds XYZ (m)
in the calibrated vehicle frame, from both complete motion-compensated roof
sweeps, at the end of the measurement interval. Subsampled display clouds
are unsuitable because their sampling policy uses the reference labels.
"""
from argparse import ArgumentParser
from pathlib import Path
import json

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]


def scan(xyz, camera):
    # Project depth into the pinhole images and remove distant returns behind
    # an already observed surface. Nearby pixels can contain several depths.
    pose = np.asarray(camera['matrix'])
    q = (xyz - pose[:, 3]) @ pose[:, :3]
    local = q[:, 2] > .15
    q = q[local]
    xyz = xyz[local]
    W, H = camera['dimensions']
    fx, fy, cx, cy = camera['K']
    u, v = (q[:, 0]*fx/q[:, 2]+cx)/W, (q[:, 1]*fy/q[:, 2]+cy)/H
    ok = (u >= 0) & (v >= 0) & (u < 1) & (v < 1)
    u, v, d, xyz = u[ok], v[ok], q[ok, 2], xyz[ok]
    cols = 640
    rows = round(H*cols/W)
    x, y = (u*cols).astype(int), (v*rows).astype(int)
    nearest = np.full((rows, cols), 999., dtype='float32')
    np.minimum.at(nearest, (y, x), d)
    depth = cv2.erode(nearest, np.ones((3, 3), np.uint8))[y, x]
    keep = (d < depth + .34 + d*.014) & (xyz[:, 2] > -.14) & (xyz[:, 2] < 3.8)
    return u[keep], v[keep], d[keep], xyz[keep], camera


def estimate(points, detection):
    """Densest depth band nearest the image centre of a box.

    The result is a return on the visible object surface. It is not the
    annotated object centre or an estimate of the free distance to travel.
    """
    label, _, left, top, right, bottom = detection[:6]
    u, v, d, xyz, camera = points
    w, h = right-left, bottom-top
    keep = (u >= left+w*.05) & (u < right-w*.05) & (v >= top+h*.07) & (v < bottom-h*.08)
    if np.count_nonzero(keep) < 5:
        return []
    u, v, d, xyz = u[keep], v[keep], d[keep], xyz[keep]
    # A thin frame leaves the background visible through a bicycle. Test a
    # depth hypothesis by lifting each vertical box edge onto a plane at that
    # depth. Reject implausible top and foot heights without looking at labels.
    fx, fy, cx, cy = camera['K']
    W, H = camera['dimensions']
    row = camera['matrix'][2]
    axis = (left+right)*W*.5
    def height(vv):
        return row[3] + d*(row[2] + row[0]*(axis-cx)/fx + row[1]*(vv*H-cy)/fy)
    upper, lower = height(top), height(bottom)
    depth_extent = upper-lower
    max_h = [2.65, 2., 3.25, 2.6, 4.9, 5.5][label]
    min_h = [.92, .46, .75, .58, 1.3, 1.2][label]
    visible = (lower > -.72 - .018*d) & (upper > min_h - .18 - .012*d)
    truncated = bottom > .985 or top < .015
    if not truncated:
        visible &= (lower < .76 + .018*d) & (depth_extent >= min_h)
    visible &= depth_extent < max_h + .012*d
    if np.count_nonzero(visible) < 5:
        return []
    u, v, d, xyz = u[visible], v[visible], d[visible], xyz[visible]
    x, y = (u-left)/w-.5, (v-top)/h-.5
    weight = np.exp(-7*x*x-5*y*y)
    order = np.argsort(d)
    distances = d[order]
    # Maximise the mass in an interval, not the density of a single return.
    width = [.68, 1.25, 1.35, 1.4, 1.6, 1.6][label]
    ends = np.searchsorted(distances, distances+width, side='right')
    sums = np.r_[0, np.cumsum(weight[order])]
    scores = (sums[ends]-sums[:-1]) / np.maximum(1., distances)**.18
    start = int(np.argmax(scores))
    chosen = order[start:ends[start]]
    mass = weight[chosen].sum()/weight.sum()
    if len(chosen) < 5 or mass < .35:
        return []
    # Componentwise median resists isolated returns on either side.
    p = np.median(xyz[chosen], axis=0)
    return [*np.rint(100*p).astype(int).tolist(), int(len(chosen)), round(float(mass), 3)]


def attach(frame, points_by_camera):
    def annotate(j, boxes):
        for box in boxes:
            box[6:] = estimate(points_by_camera[j], box)
    for key in ('small', 'full', 'tiles'):
        for j, boxes in enumerate(frame[key]):
            annotate(j, boxes)
    for scope in frame['scopes']:
        if scope:
            annotate(scope[0], scope[2])


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--xyz', type=Path, required=True)
    parser.add_argument('records', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    records = json.loads(args.records.read_text(encoding='utf-8'))
    calibration = json.loads((ROOT.parent/'street'/'data'/'aura.json').read_text(encoding='utf-8'))
    if records['scene'] != calibration['scene'] or len(records['frames']) != 18:
        raise ValueError('Detection scene mismatch')
    for i, frame in enumerate(records['frames']):
        xyz = np.load(args.xyz/f'{i:02d}.npy', allow_pickle=False)
        if xyz.shape != (calibration['frames'][i]['scans'], 3) or not np.isfinite(xyz).all():
            raise ValueError('Invalid sweep')
        attach(frame, [scan(xyz, cam) for cam in calibration['cameras']])
    args.output.write_text(json.dumps(records, separators=(',', ':'), allow_nan=False)+'\n',
                           encoding='utf-8')


if __name__ == '__main__':
    main()
