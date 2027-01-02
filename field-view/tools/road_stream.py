"""Append image-only measurements for the side cameras between LiDAR sweeps.

The two existing camera tracks add 136 exposures. This pass needs the same
local detector registry as road_objects.py. It reads no track positions.
"""
from argparse import ArgumentParser
from pathlib import Path
import json

from road_objects import ROOT, CLASSES, networks, rectangles, photo


def capture(strip, predict):
    records = []
    names = set()
    for cam in strip['cameras']:
        name = cam['id']
        if name in names or name not in ('right_forward', 'right_rearward'):
            raise ValueError('Unexpected side camera')
        names.add(name)
        timeline = {}
        for stamp, encoded in zip(cam['stamps'], cam['photos'], strict=True):
            tick = round(stamp / 100)
            if tick in timeline or tick <= 0 or tick >= 85 or tick % 5 == 0 or abs(stamp - 100*tick) >= 1:
                raise ValueError('Bad intermediate timestamp')
            timeline[tick] = predict(encoded, name, tick)
        if len(timeline) != 68:
            raise ValueError('Missing intermediate exposure')
        records.append(dict(id=name, boxes=timeline))
    if len(names) != 2:
        raise ValueError('Incomplete camera pair')
    return records


def extend(source, extra, predict):
    if (source.get('id') != 'aura-vision' or extra.get('id') != 'aura-flow'
            or source['scene'] != extra['scene'] or list(CLASSES) != source['classes']):
        raise ValueError('Incompatible recordings')
    return dict(source, side=capture(extra, predict))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('weights', type=Path)
    parser.add_argument('records', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    source = json.loads(args.records.read_text(encoding='utf-8'))
    extra = json.loads((ROOT.parent/'street'/'data'/'aura-flow.json').read_text(encoding='utf-8'))
    _, full = networks(args.weights)
    result = extend(source, extra, lambda encoded, name, tick: rectangles(full, photo(encoded)))
    args.output.write_text(json.dumps(result, separators=(',', ':'), allow_nan=False)+'\n',
                           encoding='utf-8')


if __name__ == '__main__':
    main()
