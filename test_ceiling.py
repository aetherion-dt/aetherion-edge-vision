"""Synthetic fixtures only. No images, models or downloads."""
import copy
import unittest
from unittest.mock import patch

from research import ceiling_report as stats

run, rules, spec, core = stats.run, stats.rules, stats.source, stats.core
SLOT = (0.9, (0, 0, 120, 160))
PERSON = [SLOT]
# Seated sideways in an artificial coordinate system. No real landmarks.
POINTS = [(50, 90, .7), (50, 110, .9), (90, 90, .8), (90, 110, .5)]
TORSO = [(.83, SLOT[1], POINTS)]
A, B = (26, 90, 46, 110), (50, 10, 70, 30)


def mock_record():
    cfg = spec.plan()["partition"]
    blocks = {k: dict(first=a, last=b, frames=b-a+1) for k, (a, b) in cfg["blocks"].items()}
    table = {str(i): split for split, (start, end) in cfg["blocks"].items() for i in range(start, end+1)}
    return dict(temporal=[dict(source=cfg["warehouse"], frames_unique=815,
                               duplicated_frames=0, gap=10, dropped_boundary_frames=20, blocks=blocks,
                               assignment=table)])


class Input(unittest.TestCase):
    def test_conditions_and_graphs(self):
        plan = spec.plan()
        self.assertEqual(len(spec.assets(plan)), 6)
        self.assertEqual(len(stats.ARMS), 48)
        self.assertEqual(set(plan["images"]), set(rules.VARIANTS))
        self.assertEqual(set(plan["rules"])-{"common"}, set(rules.RULES))
        self.assertEqual(len(plan["source"]["members"]), 4)
        with self.assertRaises(ValueError):
            spec.local(spec.WORK/".."/".."/"research")

    def test_split(self):
        plan, fake = spec.plan(), mock_record()
        t = spec.assignment(plan, fake)
        self.assertEqual(min(i for i in t if t[i] == "test"), 744)
        self.assertEqual(sum(name == "test" for name in t.values()), 72)
        self.assertEqual(set(range(1, 816))-t.keys(), set(range(571, 581)) | set(range(734, 744)))
        for key, split in [("735", "test"), ("744", "train"), ("570", "valid")]:
            changed = copy.deepcopy(fake)
            changed["temporal"][0]["assignment"][key] = split
            with self.assertRaises(ValueError):
                spec.assignment(plan, changed)

    def test_label_direction(self):
        row = dict(id=1, image_id=10, category_id=0, bbox=[4, 5, 6, 7], iscrowd=0)
        data = spec.truth([row, dict(row, id=2, category_id=1, bbox=[10, 2, 1, 1])], {10})
        self.assertEqual(data[10], [[(10, 2, 11, 3)], [(4, 5, 10, 12)]])
        for changed in [dict(row, category_id=2), dict(row, category_id=True), dict(row, iscrowd=1),
                        dict(row, bbox=[0, 1, 10, 640]), dict(row, bbox=[0, 1, float("nan"), 21])]:
            with self.assertRaises(ValueError):
                spec.truth([changed], {10})

    def test_transforms(self):
        self.assertEqual(rules.transform(A, "half"), (13, 45, 23, 55))
        self.assertEqual(rules.transform(A, "roll"), (530, 26, 550, 46))
        b = A
        for _ in range(4):
            b = rules.transform(b, "roll")
        self.assertEqual(b, A)


class Geometry(unittest.TestCase):
    def test_torso_head_is_ignored(self):
        logits = [0.]*56
        logits[:5] = [320, 320, 340, 360, .35]
        for j, p in zip((5, 6, 11, 12), POINTS, strict=True):
            logits[5+3*j:8+3*j] = p
        a = run.torso(logits, 640)
        self.assertEqual(a[2], POINTS)
        logits[5:20] = [123.]*15
        self.assertEqual(run.torso(logits, 640), a)
        self.assertEqual(run.torso(logits, 320)[2][0], (25, 45, .7))
        logits[4] = .34999
        self.assertIsNone(run.torso(logits, 640))

    def test_nms_and_association(self):
        self.assertEqual(run.suppress(TORSO+TORSO), TORSO)
        a, b = rules.regions(PERSON*2, TORSO, 640)
        self.assertEqual((a[0], b[0]), ("usable", "unmatched"))
        self.assertEqual(a[1]["axis"], (36, 100, 20))
        self.assertEqual(a[1]["upright"], (50, 86, 20))

    def test_direction_and_bounds(self):
        regions = rules.regions(PERSON, TORSO, 640)
        accepted = lambda rect: [k for k in rules.RULES if rules.locate(PERSON, regions, k, rect)]
        self.assertEqual(accepted((16, 90, 36, 110)), ["box", "axis"])
        self.assertEqual(accepted(B), ["band", "box"])
        self.assertEqual(accepted((119, 5, 121, 7)), [])
        self.assertEqual(accepted((10, 63, 12, 65)), ["box"])
        self.assertEqual(accepted((15, 99, 17, 101)), ["box", "axis"])

    def test_unclear_falls_back(self):
        for pts, why in [(None, "unmatched"), (POINTS[:3]+[(90, 110, .49)], "unclear"),
                         (POINTS[:3]+[(640, 2, 1)], "unclear"), (POINTS[:2]*2, "short")]:
            a = rules.anchor(SLOT[1], pts, 640)
            self.assertEqual(a, (why, None))
            for rect in [A, B]:
                self.assertEqual(rules.locate(PERSON, [a], "axis", rect), core.locate(PERSON, rect))

    def test_conflicts_and_ambiguity(self):
        pair = [(None, 0, .9, B), (0, 1, .6, B)]
        hits, reasons = rules.assign(PERSON, [("unmatched", None)], "band", pair)
        self.assertEqual(reasons["accepted"], 2)
        self.assertEqual(rules.count_states(hits), [0, 0, 1, 0])
        result = rules.matching(hits, [[B], [B]])
        self.assertEqual(result, [dict(hit=[], extra=0)]*2)
        hits, reasons = rules.assign(PERSON*2, [("unmatched", None)]*2, "band", pair)
        self.assertEqual(reasons["ambiguous"], 2)
        self.assertEqual(rules.count_states(hits), [0, 0, 0, 2])

    def test_no_body_never_creates_an_alert(self):
        rows, why = rules.assign([], [], "axis", [(None, 1, .92, A)])
        self.assertEqual(rows, [])
        self.assertEqual(why["outside"], 1)
        self.assertEqual(rules.diagnostics([], [], [[A], [B]])["axis"], [[0], [0]])

    def test_gate_and_classification_are_separate(self):
        fixture = [(None, 1, .81, B), (None, 0, .77, B), (None, 1, .90, A)]
        areas = rules.regions(PERSON, TORSO, 640)
        with patch.object(run, "equipment", return_value=(fixture, 1, 0)):
            r, _ = run.evaluate("full", None, None, PERSON, areas, [[], [B, A]], False)
        fixed, axis = [r["rules"][key]["evidence"][1] for key in ("band", "axis")]
        self.assertEqual(fixed["raw"], [0, 1])
        self.assertEqual(fixed["accepted"], [0])
        self.assertEqual(fixed["ranked"], [0])
        self.assertEqual(fixed["chosen"], [])
        self.assertEqual(axis["hit"], [1])
        self.assertEqual(rules.compare([r["rules"][k] for k in ("band", "axis")], [0, 2])[1],
                         [0, 1, 0, 1])


class Report(unittest.TestCase):
    def frame(self, count):
        labels = [[B]*count[0], [A]*count[1]]
        areas = rules.regions(PERSON, TORSO, 640)
        record = dict(variant="native", labels=count, slots=1, overflow=0, poses=1, reasons=[0, 0, 0, 1],
                      centers=rules.diagnostics(PERSON, areas, labels), methods={})
        for m in run.old.METHODS:
            entries = record["methods"][m] = {}
            for v in core.VIEWS:
                obs = [(None, 1, .9, A)]
                with patch.object(run, "equipment", return_value=(obs, 2 if v == "squares" else 1, int(m == "rf"))):
                    entries[v] = run.evaluate(v, None, None, PERSON, areas, labels, False)[0]
        stats.verify_frame(record, "native")
        return record

    def test_pair_invariants(self):
        group = stats.report([self.frame([1, 1])]*53 + [self.frame([1, 0])]*13 + [self.frame([0, 1])]*6)
        stats.check_summary(group)
        self.assertEqual(group["paired"]["newppe"]["orientation"]["noHelmet"]["gain"], 59)
        self.assertEqual(group["paired"]["rf"]["orientation"]["noHelmet"]["extraB"], 13)
        group["blocks"][0]["rf"]["orientation"]["noHelmet"]["gain"] += 1
        with self.assertRaises(ValueError):
            stats.check_summary(group)

    def test_no_double_count(self):
        item = self.frame([1, 1])
        item["methods"]["newppe"]["full"]["rules"]["axis"]["evidence"][1]["hit"].append(0)
        with self.assertRaises(ValueError):
            stats.verify_frame(item, "native")


if __name__ == "__main__":
    unittest.main()
