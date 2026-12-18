"""Audit public numbers and clips without any network or camera."""
import json
from pathlib import Path
from shutil import which
import subprocess
import unittest

ROOT = Path(__file__).resolve().parent


class FieldDesk(unittest.TestCase):
    def test_saved_device_samples(self):
        doc = json.loads((ROOT / 'outputs/watch-device.json').read_bytes())
        self.assertEqual(len(doc['runs']), 2)
        for run in doc['runs'].values():
            self.assertEqual((run['backend'], run['warmup'], run['input']), ('WASM', 1, [960, 540]))
            self.assertEqual([row['model'] for row in run['rows']], ['YOLO26n', 'YOLO26s'])
            for row in run['rows']:
                times = sorted(row['ms'])
                self.assertEqual(len(times), 12)
                self.assertGreater(times[0], 0)
                self.assertEqual((row['p50'], row['p95']), (times[5], times[11]))

    def test_cover_values(self):
        scene = json.loads((ROOT/'outputs/watch.json').read_bytes())['cases']['G424']
        self.assertEqual([len(frames[30]) for frames in scene['boxes']], [2, 4])

    @unittest.skipUnless(which('node'), 'Node.js required for script checks')
    def test_public_replay(self):
        subprocess.run(['node', 'research/watch-review.cjs'], cwd=ROOT, check=True)
