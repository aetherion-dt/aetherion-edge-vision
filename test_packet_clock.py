"""Boundary checks on synthetic packet metadata, without FFmpeg or footage."""
from hashlib import sha256
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from research import packet_clock as clock
from research import field_intake as intake


def example(pts=(17, 50, 84, 117), *, time_base="1/1000", codec="vp9", end="9.00"):
    return dict(streams=[dict(time_base=time_base, start_pts=pts[0], codec_name=codec,
                              width=1920, height=1080)],
                packets=[dict(pts=t, flags="K__" if n == 0 else "___") for n, t in enumerate(pts)],
                format=dict(format_name="matroska,webm", duration=end))


class PacketTests(unittest.TestCase):
    def test_excludes_audio_tail_and_last_picture(self):
        self.assertEqual(clock.webm_limit(example()), 100)
        self.assertEqual(clock.webm_limit(example(end="0.1169")), 99)
        self.assertEqual(clock.webm_limit(example(end="N/A")), 100)
        self.assertEqual(clock.webm_limit(example((0, 1001, 2002), time_base="1/30000")), 66)
        real_scale = tuple(round(n*1001/30) for n in range(600))
        self.assertEqual(clock.webm_limit(example(real_scale, end="21")), 19987)

    def test_missing_reordered_or_gapped(self):
        for pts in [(8,), (-2, 8), (1, 2, 2), (1, 3, 2), (0, 1, 100, 101),
                    (0, 251, 502, 753)]:
            with self.subTest(pts=pts), self.assertRaises(ValueError):
                clock.webm_limit(example(pts))

    def test_unsupported_or_unverified(self):
        for key, index, field, value in (
            ("packets", 1, "flags", "_D_"), ("packets", 1, "flags", "__C"),
            ("packets", 1, "pts", None), ("packets", 1, "pts", True),
            ("streams", 0, "duration", "0.2"), ("streams", 0, "codec_name", "h264"),
            ("streams", 0, "start_pts", None), ("streams", 0, "time_base", "0/1"),
            ("format", None, "format_name", "mp4"), ("format", None, "duration", "0.01"),
        ):
            data = example()
            record = data[key] if index is None else data[key][index]
            record[field] = value
            with self.subTest(change=field, value=value), self.assertRaises(ValueError):
                clock.webm_limit(data)

    def test_fallback_in_intake_uses_video_only(self):
        data = example()
        meta = {k: data[k] for k in ("streams", "format")}
        prior = (None, set(), set(), [])
        with tempfile.TemporaryDirectory() as tmp, patch.object(clock, "probe") as probe, \
                patch.object(intake.subprocess, "run") as run:
            path = Path(tmp).resolve() / "stub"
            path.write_bytes(b"packet test")
            digest = sha256(path.read_bytes()).hexdigest()
            probe.return_value = data
            run.return_value.stdout = json.dumps(meta)
            self.assertEqual(intake.inspect_source(path, digest, prior), (1080, 1920, 100))
            probe.assert_called_once_with(path)
            meta["format"]["format_name"] = "avi"
            run.return_value.stdout = json.dumps(meta)
            with self.assertRaisesRegex(ValueError, "Missing video"):
                intake.inspect_source(path, digest, prior)
            probe.assert_called_once_with(path)
            meta["streams"][0]["duration"] = "0.120"
            run.return_value.stdout = json.dumps(meta)
            self.assertEqual(intake.inspect_source(path, digest, prior), (1080, 1920, 120))
            probe.assert_called_once_with(path)


if __name__ == "__main__":
    unittest.main()
