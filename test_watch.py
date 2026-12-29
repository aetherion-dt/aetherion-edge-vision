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

    def test_local_video_seek(self):
        """Optional browser regression against a running loopback HTTP server."""
        import os
        port = os.environ.get("WATCH_TEST_PORT")
        if not port:
            self.skipTest("Set WATCH_TEST_PORT to run the browser test")
        from playwright.sync_api import sync_playwright
        base = f"http://127.0.0.1:{int(port)}/"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="chrome")
            page = browser.new_page()
            page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
            page.goto(base + "watch.html?lang=ko&cam=G424&f=30")
            page.click("#maxPeak")
            page.click("#unmatched")
            samples = []
            for n in (1, 2, 3):
                page.click(f"#moments button:nth-child({n})")
                page.wait_for_function("""seconds => {
                    const v = document.querySelector('#video');
                    return !v.seeking && v.readyState >= 2 &&
                      Math.abs(v.currentTime - seconds) < 0.01 &&
                      !document.querySelector('#lensResult').textContent.includes('…');
                }""", arg=(9+n)/5, timeout=12000)
                pixels = page.evaluate("""() => {
                    const v = document.querySelector('#video');
                    const view = document.createElement('canvas');
                    view.width = view.height = 32;
                    const ctx = view.getContext('2d');
                    return [v, ...document.querySelectorAll('#twins canvas')].map(source => {
                        ctx.clearRect(0, 0, 32, 32);
                        ctx.drawImage(source, 0, 0, 32, 32);
                        const data = ctx.getImageData(0, 0, 32, 32).data;
                        return data.reduce((sum, x, i) => i % 4 === 3 ? sum : sum + x, 0);
                    });
                }""")
                self.assertEqual(len(pixels), 3)
                self.assertTrue(all(x > 0 for x in pixels))
                samples.append(pixels)
            for stream in zip(*samples):
                self.assertGreater(len(set(stream)), 1)
            page.click("#lensClose")
            page.click("#cams button:nth-child(2)")
            page.click("#cams button:nth-child(3)")
            page.wait_for_function("""() => {
                const v = document.querySelector('#video');
                return v.readyState >= 2 && !v.seeking && Math.abs(v.currentTime - 6) < .01;
            }""", timeout=12000)
            self.assertIn("cam=G423", page.url)
            browser.close()
