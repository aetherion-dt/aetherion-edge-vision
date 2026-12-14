"""Recompute the frame shape breakdown using public, paired count data only."""
from pathlib import Path
import json
import unittest

from research.aspect_audit import PARTS, SUBSET, bins, compute, inputs, membership

ROOT = Path(__file__).resolve().parent


class TestAspectAudit(unittest.TestCase):
    def test_boundaries(self):
        self.assertEqual(bins(480, 640), ("portrait",))
        self.assertEqual(bins(480, 480), ("standard",))
        self.assertEqual(bins(1599, 1000), ("standard",))
        self.assertEqual(bins(16, 10), ("wide",))
        self.assertEqual(bins(1280, 720), ("wide", "near169"))
        for w in (1584, 1616):
            self.assertIn("near169", bins(w, 900))
        for w in (1583, 1617):
            self.assertNotIn("near169", bins(w, 900))
        for size in ((-1, 9), (1, 0), (True, 1), (None, 3)):
            with self.assertRaises(ValueError):
                bins(*size)

    def test_join_and_missing_groups(self):
        row = {"id": 1, "width": 160, "height": 90}
        with self.assertRaises(ValueError):
            membership([row], {1, 2})
        with self.assertRaises(ValueError):
            membership([row, row], {1})
        ids = membership([row], {1})
        self.assertEqual(ids["wide"], ids[SUBSET])
        no_people = {1: [[[0, 1, 0]], [[0, 0, 0]]]}
        data = compute(ids, {1: 0}, no_people, ["test"])["groups"]
        self.assertEqual(data["wide"]["results"][0]["personFP"], [1, 0])
        self.assertEqual(data["portrait"]["photos"], 0)
        self.assertEqual(data["portrait"]["results"][0]["smallTP"], [0, 0])
        ids["standard"].append(1)
        with self.assertRaises(ValueError):
            compute(ids, {1: 0}, no_people, ["test"])

    def test_conservation_and_membership(self):
        fixture = json.loads((ROOT / "outputs/browser-aspects.json").read_bytes())
        trial = json.loads((ROOT / "outputs/browser-inputs.json").read_bytes())
        expected = compute(fixture["imageIDs"], *inputs())
        self.assertEqual(fixture, expected)
        groups = fixture["groups"]
        self.assertEqual(sum(groups[k]["photos"] for k in PARTS), len(trial["rows"]))
        self.assertEqual(sum(groups[k]["small"] for k in PARTS), trial["truth"][1])
        for i, policy in enumerate(trial["summary"]):
            for k in (*PARTS, SUBSET):
                row = groups[k]["results"][i]
                self.assertEqual(row["gained"] + row["lost"] + row["tied"], groups[k]["photos"])
                self.assertLessEqual(max(row["smallTP"]), groups[k]["small"])
            for j, path in enumerate(fixture["paths"]):
                for metric, column in (("smallTP", 2), ("personFP", 1)):
                    total = sum(groups[k]["results"][i][metric][j] for k in PARTS)
                    self.assertEqual(total, policy[path][column])
