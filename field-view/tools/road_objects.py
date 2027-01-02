"""Run local image detectors against the eight calibrated street cameras.

Pass a local directory holding newcar.onnx and scale.onnx from the weight
registry. No fetching or packaging of models. Full-image and fixed-tile
inference use only pixels. One optional crop per subject uses *prior* 3D
annotations and the pose at exposure. This is an assisted comparison.
"""
from argparse import ArgumentParser
from base64 import b64decode
from hashlib import sha256
from pathlib import Path
from time import perf_counter
import json
import sys

import cv2
import numpy as np
from scipy.spatial.transform import Rotation

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / 'research'))
from detect import Detector

REGISTRY = ROOT.parent / 'browser-models.json'
TARGETS = ('bicycle:3', 'portable-rider:6', 'person:2', 'motorcycle:1', 'car:6', 'car:1')
CLASSES = ('person', 'bicycle', 'car', 'motorcycle', 'bus', 'truck')
SCORES = [0, 1, 2, 3, 5, 7]


def networks(folder):
    registry = json.loads(REGISTRY.read_text(encoding='utf-8'))
    models = []
    for key in ('newcar', 'scale'):
        path = folder / (key + '.onnx')
        if sha256(path.read_bytes()).hexdigest() != registry[key][1]:
            raise ValueError('Unrecognised weights for ' + key)
        models.append(Detector(path, SCORES, .12))
    return models


def frame_matrix(v):
    out = np.eye(4)
    out[:3, :3] = Rotation.from_quat(v[3:]).as_matrix()
    out[:3, 3] = v[:3]
    return out


def xyz(frame, point):
    return frame[:3, :3] @ point + frame[:3, 3]


def focus(prior, before, base, rigs, shapes):
    """Project the previous centre with one-step velocity, then pick one view."""
    if prior is None:
        return None
    point, span = prior
    if before is not None:
        point = point + (point - before[0])
    point = xyz(np.linalg.inv(base), point)
    best = None
    for j, (camera, shape) in enumerate(zip(rigs, shapes)):
        x, y, z = xyz(camera['to_camera'], point)
        if z < .4:
            continue
        W, H = camera['dimensions']
        h, w = shape[:2]
        fx, fy, cx, cy = camera['K']
        u, v = (x * fx / z + cx) / W, (y * fy / z + cy) / H
        if not (.0 < u < 1 and .0 < v < 1):
            continue
        size = span * fx / z * w / W
        margin = min(u, v, 1 - u, 1 - v)
        # Keep a wide view of close subjects, prefer pixel density at distance.
        inside = min(1., (min(u, 1-u)*w + .12*size) / max(size*.58, 1))
        merit = min(size, 145) * (.8 + min(.2, margin * .8)) * inside
        d = round(min(h * .94, max(330, size * 3.1)))
        x0 = max(0, min(w - d, round(u * w - d * .5)))
        y0 = max(0, min(h - d, round(v * h - d * .5)))
        if best is None or merit > best[0]:
            best = merit, j, (x0, y0, d, d)
    return best[1:] if best else None


def rectangles(model, image, region=None):
    """Suppress partial boxes at internal crop boundaries before merging."""
    height, width = image.shape[:2]
    x, y, w, h = region or (0, 0, width, height)
    boxes = []
    for label, score, a, b, c, d in model(image[y:y+h, x:x+w]):
        if (x and a < .009 or y and b < .009 or
                x+w < width and c > .991 or y+h < height and d > .991):
            continue
        position = [(x+a*w)/width, (y+b*h)/height, (x+c*w)/width, (y+d*h)/height]
        rect = [round(float(n), 5) for n in position]
        if (rect[2] - rect[0]) * (rect[3] - rect[1]) > .00004:
            boxes.append([CLASSES.index(label), float(score), *rect])
    return boxes


def regions(image):
    height, width = image.shape[:2]
    w, h = round(width * .605), round(height * .605)
    return [(x, y, w, h) for x in (0, width-w) for y in (0, height-h)]


def photo(encoded):
    raw = np.frombuffer(b64decode(encoded, validate=True), dtype=np.uint8)
    return cv2.imdecode(raw, cv2.IMREAD_COLOR)


def timed(times, label, op):
    start = perf_counter()
    result = op()
    times[label].append((perf_counter() - start) * 1e3)
    return result


def capture(source, weights):
    small, detail = networks(weights)
    rigs = [dict(c, to_camera=np.linalg.inv(np.vstack([c['matrix'], [0, 0, 0, 1]])))
            for c in source['cameras']]
    warmup = photo(rigs[0]['photos'][0])
    for model in (small, detail):
        for _ in range(3):
            model(warmup)
    rows = []
    times = dict(small=[], full=[], extra=[], tiles=[])
    previous, older = {}, {}
    targets = [source['tracks'].index(key) for key in TARGETS]
    for i, frame in enumerate(source['frames']):
        base = frame_matrix(source['poses'][i*5])
        images = [photo(cam['photos'][i]) for cam in rigs]
        simple = timed(times, 'small', lambda: [rectangles(small, im) for im in images])
        all_views = timed(times, 'full', lambda: [rectangles(detail, im) for im in images])

        def four():
            return [[box for rect in regions(im) for box in rectangles(detail, im, rect)]
                    for im in images]

        tiled = timed(times, 'tiles', four)
        scopes = []
        for key in targets:
            choice = focus(previous.get(key), older.get(key), base, rigs,
                           [im.shape for im in images])
            if not choice:
                scopes.append(None)
                continue
            j, rect = choice
            boxes = timed(times, 'extra', lambda: rectangles(detail, images[j], rect))
            x, y, w, h = rect
            H, W = images[j].shape[:2]
            crop = [round(n, 5) for n in (x/W, y/H, (x+w)/W, (y+h)/H)]
            scopes.append([j, crop, boxes])

        rows.append(dict(small=simple, full=all_views, tiles=tiled, scopes=scopes))
        older, previous = previous, {}
        for box in frame['boxes']:
            if box[0] in targets:
                previous[box[0]] = (xyz(base, np.array(box[2:5])), max(box[5:8]))
        print('sample', i+1, flush=True)
    return dict(id='aura-vision', schema=1, scene=source['scene'], classes=CLASSES,
                targets=TARGETS, frames=rows), times


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('weights', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--timing', type=Path)
    args = parser.parse_args()
    data = json.loads((ROOT.parent/'street'/'data'/'aura.json').read_text(encoding='utf-8'))
    records, times = capture(data, args.weights)
    args.output.write_text(json.dumps(records, separators=(',', ':'), allow_nan=False)+'\n',
                           encoding='utf-8')
    if args.timing:
        args.timing.write_text(json.dumps(times, allow_nan=False), encoding='utf-8')
    for label, readings in times.items():
        print(label, np.round(np.percentile(readings, [50, 90]), 2), 'ms')


if __name__ == '__main__':
    main()
