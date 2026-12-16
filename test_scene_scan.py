"""Synthetic fixtures for the published metadata audit. No network calls."""
from copy import deepcopy
from decimal import Decimal
from io import BytesIO
import json
from unittest import TestCase
from unittest.mock import patch
import zipfile

from research import scene_scan as scan


def obj(tag, *intervals):
    return dict(category=tag, visible_times=[{"from": a, "to": b} for a, b in intervals])


def scene(people, helmet, count, interference="no", location="construction site"):
    return dict(F=str(people), N=helmet, Q=str(count), P=interference, C=location)


class Visibility(TestCase):
    def test_contact_is_not_overlap(self):
        a = obj("person", (0, 2))
        b = obj("Human", (2, 3))
        c = obj("car", (0, 4))
        self.assertEqual(scan.view([a, b, c])["pair"], 0)

    def test_overlapping_spans_inside_one_row_are_unioned(self):
        a = obj(" Person ", (3, 4), (2, 5), (1, 4))
        c = obj("Car", (2, 7))
        self.assertEqual(scan.view([a, c])["pair"], 0)
        self.assertEqual(scan.merge(a["visible_times"]), [(1, 5)])

    def test_exact_time_overlap(self):
        a = obj("person", (0, Decimal("1.00000000000000001")))
        b = obj("huMan", (1, 2))
        c = obj("car", (1, 2))
        self.assertEqual(scan.view([a, b, c])["pairAndCar"], 1)

    def test_do_not_fill_blanks_or_other_categories(self):
        values = [obj(s, (0, 4)) for s in ["", " ", "person", "rider", "vehicle", " car "]]
        self.assertEqual(scan.view(values),
                         dict(rows=6, blank=2, people=1, cars=1, pair=0, pairAndCar=0))

    def test_pair_and_car_must_coincide(self):
        v = scan.view([obj("human", (0, 3)), obj("human", (2, 4)), obj("car", (3, 5))])
        self.assertEqual((v["pair"], v["pairAndCar"]), (1, 0))

    def test_no_association_across_views(self):
        first = [obj("human", (1, 5)), obj("car", (0, 3))]
        second = [obj("person", (1, 5))]
        self.assertEqual(sum(scan.view(x)["pair"] for x in (first, second)), 0)

    def test_invalid_intervals(self):
        for a, b in ((1, 1), (3, 1), (-1, 1), (True, 2), (0, Decimal("Infinity"))):
            with self.assertRaises(ValueError):
                scan.view([obj("human", (a, b))])
        with self.assertRaises(ValueError):
            scan.view([obj("human")])


class SceneAudit(TestCase):
    def test_unknown_image_count_is_never_a_zero(self):
        a = scan.construction([scene(5, "yes", "-"), scene(2, "no", 1, "dirt"),
                               scene(1, "yes", 50), scene(2, "yes", 10, location="industrial workshop")])
        self.assertEqual((a["rows"], a["reported"], a["images"], a["multiple"]), (4, 3, 61, 2))
        self.assertEqual(a["site"]["interference"], 1)
        self.assertEqual(a["site"]["helmetYes"], 0)
        self.assertEqual(a["workshop"]["helmetYes"], 1)
        for field, val in (("Q", "0"), ("F", "-1"), ("N", "maybe"), ("C", "unverified")):
            with self.assertRaises(ValueError):
                scan.construction([dict(scene(1, "yes", 6), **{field: val})])

    def test_only_three_supplements_allowed(self):
        for key in scan.RECORDS:
            with patch.object(scan.subprocess, "check_output") as call:
                for name in ("Scenario1FullRes.zip", "clip.mp4", "/root", "../raw.csv", "upload_data.zip"):
                    with self.assertRaises(ValueError):
                        scan.remote(key, name)
                call.assert_not_called()
        plan = deepcopy(scan.PLAN)
        plan["sources"]["campus"]["supplements"][0]["name"] = "extra"
        with patch.object(scan, "PLAN", plan), self.assertRaises(ValueError):
            scan.design()

    def test_reject_unexpected_xml_or_member(self):
        with self.assertRaises(ValueError):
            scan.xml(b'<!DOCTYPE s><s/>')
        body = BytesIO()
        with zipfile.ZipFile(body, "w") as output:
            output.writestr("../unknown.json", b"{}")
        with self.assertRaises(ValueError):
            scan.campus(body.getvalue(), 1)

    def test_report_and_known_exceptions(self):
        data = json.loads(scan.REPORT.read_bytes())
        scan.validate(data)
        self.assertEqual(sum(a["listed"]["views"] for a in data["campus"]), 49)
        self.assertEqual(sum(a["filtered"]["views"] for a in data["campus"]), 35)
        self.assertEqual(sum(a["filtered"]["pairAndCar"] for a in data["campus"]), 19)
        self.assertEqual(data["construction"]["multiple"], 68)
        for path in (("newRecordings",), ("campus", 0, "excluded"), ("campus", 1, "filtered", "pair"),
                     ("construction", "site", "helmetYes")):
            value = deepcopy(data)
            sub = value
            for step in path[:-1]:
                sub = sub[step]
            sub[path[-1]] = 999
            with self.assertRaises(ValueError):
                scan.validate(value)
