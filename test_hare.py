"""The HARE preregistration can be tested without downloading any research footage."""
from __future__ import annotations

import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from research import hare_sample as h


def sample(group, *, skip=None, copies=4, split="test"):
    return [h.Clip("DAY", f"{tag}/{group}-{n}.mp4", tag, split, group,
                   h.digest(f"{tag}.{group}.{n}".encode()))
            for tag in h.CLASSES if tag != skip for n in range(copies)]


class Sampling(TestCase):
    def test_manifest(self):
        h.check_files()
        self.assertEqual(len(h.prior()), 260)
        self.assertEqual(len(h.PLAN["source"]["files"]), 7)
        self.assertEqual(h.PLAN["source"]["license"], "CC BY 4.0")
        self.assertEqual(h.PLAN["source"]["doi"], "https://doi.org/10.5281/zenodo.24432867")
        models = json.loads((h.ROOT / "browser-models.json").read_bytes())
        for name, model in h.PLAN["models"].items():
            self.assertEqual([model["path"], model["sha256"]], models[name])
        for side in h.SESSIONS:
            spec = h.DESIGN[side]
            self.assertEqual(spec["eligible"], 3)
            self.assertEqual(spec["n"], [9, 9, 9, 9 if side == "DAY" else 6, 9])
            self.assertEqual(sum(spec["n"]), spec["complete"] * 3 + spec["eligible"] * 12)

    def test_groups_and_rows(self):
        eligible = sample("a") + sample("b", skip="SIT")
        unused = (sample("c", skip="NGU") + sample("d", copies=2) +
                  sample("e", split="train") + sample("f", split="val") +
                  sample("g") + sample("") + sample("h", split="excluded"))
        _, expected = h.subset(eligible, set(), set())
        _, selected = h.subset(reversed(eligible + unused), {"g"}, set())
        self.assertEqual(expected, selected)
        self.assertEqual(len(expected), 27)
        self.assertEqual(h.groups(expected), {"a", "b"})
        self.assertEqual(h.selection_digest(expected), h.selection_digest(reversed(expected)))
        self.assertNotEqual(h.selection_digest(expected), h.selection_digest(expected[1:]))

    def test_content_exclusions(self):
        data = sample("a", copies=3)
        self.assertFalse(h.subset(data, set(), {data[0].sha256})[1])
        full = sample("a")
        banned = h.subset(full, set(), set())[1][0]
        choices = h.subset(full, set(), {banned.sha256})[1]
        self.assertEqual(len(choices), 15)
        self.assertNotIn(banned, choices)

    def test_fail_closed(self):
        with TemporaryDirectory() as d:
            folder = Path(d)
            (folder / "SHA256SUMS_DAY.txt").write_bytes(b"edited")
            with self.assertRaises(ValueError):
                h.read_session(folder, "DAY")
            probe = sample("a")[0]
            file = folder / probe.path
            file.parent.mkdir()
            file.write_bytes(b"checksum mismatch")
            with self.assertRaises(ValueError):
                h.verify_clips(folder, [probe], len(file.read_bytes()))
            file.write_bytes(b"Fall.a.0")
            h.verify_clips(folder, [probe], 8)
            with self.assertRaises(ValueError):
                h.verify_clips(folder, [probe], 7)
