"""Measure per-frame 2D pose work on local Shibuya crops. No network access."""
from argparse import ArgumentParser
from base64 import b64decode
from hashlib import sha256
from pathlib import Path
from time import perf_counter_ns
import json

import cv2
import numpy as np
import onnxruntime as ort


DATA = Path(__file__).resolve().parents[1] / 'data'
REFERENCE = '9aeb635b83f86aea45cf45d85798f7eba1a162de8e0d721c44e54fe5eebaf47d'
FIELDS = ('one', 'three', 'all')


def decode(source):
    for frame in source['frames']:
        buf = np.frombuffer(b64decode(frame.split(',', 1)[1]), np.uint8)
        yield cv2.cvtColor(cv2.imdecode(buf, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB)


def people(row, focus):
    ids = [key for key in row if key.startswith('P')]
    return sorted(ids, key=lambda key: (key != focus, row[key][1] - row[key][3], -row[key][4], key))


def build(model, threads, offset):
    weights = model.read_bytes()
    if sha256(weights).hexdigest() != REFERENCE:
        raise ValueError('Use the RTMPose-s Body7 256 × 192 model listed in SOURCES.md')
    opt = ort.SessionOptions()
    opt.inter_op_num_threads = 1
    opt.intra_op_num_threads = threads
    opt.add_session_config_entry('session.intra_op.allow_spinning', '0')
    sess = ort.InferenceSession(weights, opt, providers=['CPUExecutionProvider'])
    name = sess.get_inputs()[0].name
    mean = np.float32([123.675, 116.28, 103.53])
    gain = 1 / np.float32([58.395, 57.12, 57.375])

    def run(image, box):
        left, top, right, bottom = box[:4]
        scale = 256 / (2.5 * max(bottom - top, (right - left) * 4 / 3))
        transform = np.float32([[scale, 0, 96 - (left + right) * scale],
                                [0, scale, 128 - (top + bottom - offset) * scale]])
        rgb = cv2.warpAffine(image, transform, (192, 256))
        batch = np.ascontiguousarray(((rgb - mean) * gain).transpose(2, 0, 1)[None])
        x, y = sess.run(None, {name: batch})
        # SimCC outputs use a split ratio of 2.
        centers = np.column_stack([x[0].argmax(-1), y[0].argmax(-1)]) * .5
        return (centers - transform[:, 2]) / scale, np.minimum(x[0].max(-1), y[0].max(-1))

    return run


def measure(args):
    cv2.setNumThreads(1)
    site = json.loads((DATA / 'tokyo.json').read_text())
    source = json.loads((DATA / 'crossing.json').read_text())
    images = list(decode(source))
    if len(images) != len(site['marks']):
        raise ValueError('Observation and image counts differ')
    infer = build(args.model, args.threads, source['offset'])
    requests = []
    for obs in site['marks']:
        ids = people(obs, args.focus)
        requests.append([[obs[key] for key in group] for group in (ids[:1], ids[:3], ids)])
    for box in requests[0][-1][:10]:
        infer(images[0], box)
    elapsed = {k: [] for k in FIELDS}
    for trial in range(args.passes):
        for i, image in enumerate(images):
            # Balance the order of the three workloads.
            for step in range(3):
                j = (step + i + trial) % 3
                boxes = requests[i][j]
                start = perf_counter_ns()
                for box in boxes:
                    uv, scores = infer(image, box)
                elapsed[FIELDS[j]].append(round((perf_counter_ns() - start) * 1e-6, 3))
                if boxes and not (np.isfinite(scores).all() and np.isfinite(uv).all()):
                    raise ArithmeticError('Invalid keypoint')
    return {
        'model': 'RTMPose-s Body7 256x192', 'sha256': REFERENCE,
        'provider': 'CPUExecutionProvider', 'threads': args.threads,
        'runtime': ort.__version__, 'opencv': cv2.__version__,
        'passes': args.passes, 'frames': len(images), 'focus': args.focus,
        'boxes': [sum(len(row[i]) for row in requests) for i in range(3)],
        'milliseconds': elapsed,
        'summary': {k: np.percentile(v, [50, 90]).round(2).tolist() for k, v in elapsed.items()}
    }


if __name__ == '__main__':
    ap = ArgumentParser(description=__doc__)
    ap.add_argument('model', type=Path, help='Local end2end.onnx file')
    ap.add_argument('--focus', default='P01')
    ap.add_argument('--threads', type=int, default=2)
    ap.add_argument('--passes', type=int, default=3)
    args = ap.parse_args()
    if min(args.passes, args.threads) < 1:
        ap.error('Threads and passes must be positive')
    print(json.dumps(measure(args), separators=(',', ':')))
