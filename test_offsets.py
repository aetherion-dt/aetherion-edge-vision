"""Synthetic controls for a clock audit. No videos, labels or model weights."""
import importlib.util
from itertools import combinations, product
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from research import offsets_eval as audit, offsets_inputs as src


def maximum(a, b, tol):
    """Small exhaustive oracle. Includes crossings and unmatched starts."""
    if not a:
        return 0
    best = maximum(a[1:], b, tol)
    for j, t in enumerate(b):
        if abs(a[0]-t) <= tol:
            best = max(best, 1+maximum(a[1:], b[:j]+b[j+1:], tol))
    return best


class ClockConventions(unittest.TestCase):
    def setUp(self):
        self.spec = src.plan()
        self.a = "2018-03-07.16-55-00.17-00-00.bus.G340"
        self.b = "2018-03-07.16-55-06.17-00-06.school.G424"
        self.pair = src.Pair(self.a, self.b, "2018-03-07.16-55-00", 180, 30)

    def test_sign(self):
        self.assertEqual(src.filename_offset(self.a, self.b), -180)
        self.assertEqual(src.filename_offset(self.b, self.a), 180)
        self.assertEqual(src.filename_offset(self.a, self.a), 0)
        self.assertEqual(self.pair.group, "discovery")
        self.assertEqual(self.pair.cameras, "G340-G424")
        for bad in ("../../README", "2018-03-07.16-55-00.17-00-00.bus.G340.yml",
                    self.a.replace(".16-", ".26-"), self.b+"\n"):
            with self.assertRaises(ValueError):
                src.stamp(bad)

    def test_core_and_wrap(self):
        s = [(3, x) for x in (0, 1, 449, 450, 6750, 8549, 8550, 8999, 9000, 9001)]
        f = self.spec["exposure"]
        self.assertEqual(audit.group_starts(s, f["a"]), {3: [450, 6750, 8549]})
        self.assertEqual(audit.group_starts(s, f["b"]), {3: [1, 449, 450, 6750, 8549, 8550, 8999]})
        self.assertEqual(audit.group_starts(s, f["b"], 2250),
                         {3: [0, 1799, 1800, 2249, 2251, 2699, 2700]})

    def test_competing_clocks(self):
        docs = {self.a: {"starts": [[0, 1200], [1, 1200], [1, 1220]]},
                self.b: {"starts": [[0, 1020], [0, 1200], [1, 1050], [1, 1410], [2, 1020]]}}
        a = audit.match(self.pair, docs, self.spec, 30, 0, audit.greedy)
        self.assertEqual(a, dict(a=3, b=5, filename=2, written=1, elapsed=1,
                                 pairs=1, empty=0, noInput=0))
        docs[self.a]["starts"] = []
        b = audit.match(self.pair, docs, self.spec, 30, 0, audit.optimal)
        self.assertEqual((b["pairs"], b["empty"], b["noInput"]), (1, 1, 1))
        self.assertEqual(audit.wins([a, b]), dict(wins=1, losses=0, ties=1))

    def test_zero_control(self):
        a = self.a.replace("G340", "G341")
        b = self.a.replace("bus.G340", "school.G336")
        p = src.Pair(a, b, self.pair.slot, 0, 30)
        docs = {a: {"starts": [[1, 1000]]}, b: {"starts": [[1, 1030]]}}
        self.assertEqual(p.group, "zero")
        for tol, shift in audit.policies(self.spec):
            counts = audit.match(p, docs, self.spec, tol, shift, audit.greedy)
            self.assertEqual(set(counts[k] for k in audit.KEYS), {int(shift == 0 and tol >= 30)})
        with self.assertRaises(ValueError):
            audit.check_wins({"wins": 0, "ties": 1, "losses": 1}, 2, True)

    def test_exhaustive(self):
        pool = [a for k in range(5) for a in combinations(range(6), k)]
        for a, b, tol in product(pool, pool, range(3)):
            optimum = maximum(a, b, tol)
            self.assertEqual(audit.greedy(a, b, tol), optimum)
            self.assertEqual(audit.optimal(a, b, tol), optimum)
        self.assertEqual(audit.greedy([3, 4], [1, 3], 2), 2)

    def test_safety_and_order(self):
        with self.assertRaises(ValueError):
            src.valid(src.WORK.parent/"other.json")
        with self.assertRaises(ValueError):
            src.unique([("one", 1), ("one", 2)])
        base = dict(bytes=4, sha256="a"*64, duplicates=0, starts=[[0, 10], [1, 10]])
        src.verify_label(base)
        for starts in ([[0, True]], [[0, -1]], [[37, 0]], [[0, 0], [0, 0]], [[2, 1], [1, 0]]):
            with self.assertRaises(ValueError):
                src.verify_label(dict(base, starts=starts))
        with self.assertRaises(ValueError):
            src.verify_label(dict(base, actors=[]))

    def test_cache(self):
        from unittest.mock import patch
        with TemporaryDirectory() as d:
            root = Path(d).resolve()
            work = root/"work"/"offsets"
            with patch.object(src, "ROOT", root), patch.object(src, "WORK", work):
                f = work/"file.txt"
                src.create(f, b"test")
                with self.assertRaises(FileExistsError):
                    src.create(f, b"test")
                g = work/"copy.txt"
                g.symlink_to(f)
                with self.assertRaises(ValueError):
                    src.valid(g)
                g.unlink()
                g.hardlink_to(f)
                with self.assertRaises(ValueError):
                    src.valid(f)

    @unittest.skipUnless(importlib.util.find_spec("yaml"), "Install PyYAML only for the input parser")
    def test_discard_actors(self):
        vocab = ["name"+str(i) for i in range(37)]
        one = b"- {act: {act2: {name6: 1.0}, timespan: [{tsr0: [41, 52]}, {tsr0: [9, 15]}], actors: [{id1: 123}]}}\n"
        doc = src.activities(one*2, vocab)
        self.assertEqual(doc["starts"], [[6, 9]])
        self.assertEqual(doc["duplicates"], 1)
        self.assertEqual(doc.keys(), {"starts", "sha256", "bytes", "duplicates"})
        empty = b"- {act: {act2: {empty_37: 1.0}, timespan: [{tsr0: [0, 9000]}]}}\n"
        self.assertEqual(src.activities(empty, vocab)["starts"], [])
        for style in (b"empty-37", b"empty_37"):
            meta = b"- {meta: sample was marked "+style+b"}\n"
            self.assertEqual(src.activities(meta, vocab)["starts"], [])
            self.assertEqual(src.activities(meta+empty, vocab)["starts"], [])
        for bad in (one+meta, one+empty, empty+empty, b"", b"- {meta: info}", one.replace(b"name6", b"name99"), one.replace(b"[9,", b"[-1,"),
                    one.replace(b"tsr0", b"tsr1"), b"- {act: &a value}\n- *a"):
            with self.assertRaises(ValueError):
                src.activities(bad, vocab)


if __name__ == "__main__":
    unittest.main()
