"""Check the construction label audit without loading images or accessing the network."""
import json
from unittest import TestCase
from unittest.mock import patch
from research import site_labels as study


class BoxAudit(TestCase):
    def test_coordinates_and_inclusive_height(self):
        self.assertEqual(study.label("0 .4 .4 .2 .11"), ("inside", True))
        self.assertEqual(study.label("0 .4 .4 .2 .111112"), ("inside", False))
        self.assertEqual(study.label("0 .20 .50 .4 1"), ("inside", False))
        self.assertEqual(study.label("0 .20 .50 .400002 .1"), ("edge", True))
        self.assertEqual(study.label("0 .20 .50 .4000021 .1"), ("outside", True))
        self.assertEqual(study.label("0 .2 .4 .12 0"), ("outside", None))

    def test_unmapped_category_and_malformed_record(self):
        self.assertEqual(study.label("1 0.5 0.5 0.9 0.8"), ("unknown", None))
        for line in ["2 0 0 1 1", "0 1 2 3", "0 .5 0 .112 NaN", "0 .4 .9 1 Infinity"]:
            with self.assertRaises(ValueError):
                study.label(line)

    def test_one_bad_box_quarantines_whole_file(self):
        small = "0 .4 .4 .1 .1\n"
        border = "0 .499999 .6 1 .1\n"
        large = "0 .4 .4 .2 .5\n"
        rows = [("a", small*2), ("a", small+border), ("b", ""), ("b", small+large),
                ("b", small*2+"1 0 0 1 1"), ("b", small*2+"0 2 .5 .5 .5")]
        info = study.tally(rows, {"a": ("site", "yes", 2), "b": ("workshop", "no", 4)})
        exact = info["rows"][0]
        loose = info["rows"][3]
        self.assertEqual(exact["excluded"], 3)
        self.assertEqual(exact["empty"], 1)
        self.assertEqual(exact["usable"], 2)
        self.assertEqual(exact["smallPair"], 1)
        self.assertEqual(loose["smallPair"], 2)
        self.assertEqual(loose["groups"], 1)
        self.assertEqual(loose["helmetYes"], 2)
        self.assertEqual(loose["helmetNo"], 0)
        self.assertEqual(info["rows"][5]["pair"], 1)

    def test_no_full_archive_fallback(self):
        with patch.object(study, "ZipFile", side_effect=AssertionError("Should not parse")):
            with self.assertRaisesRegex(ValueError, "tail"):
                list(study.records(b"wrong archive", {}))

    def test_aggregate_and_scope_preservation(self):
        data = json.loads(study.REPORT.read_bytes())
        self.assertEqual(study.encoded(data), study.REPORT.read_bytes())
        self.assertEqual([row["smallPair"] for row in data["rows"]], [178, 173, 5, 201, 196, 5])
        self.assertEqual([row["groups"] for row in data["rows"]], [9, 8, 1, 9, 8, 1])
        self.assertEqual(data["records"]["unknown"], 107)
        self.assertEqual(data["newRecordings"], 0)
        data["rows"][3]["helmetNo"] += 1
        with self.assertRaisesRegex(ValueError, "Group"):
            study.validate(data)

    def test_web_page_digest(self):
        script = (study.ROOT/"scene-coverage.js").read_text(encoding="utf-8")
        self.assertEqual(script.count(study.sha(study.REPORT.read_bytes())), 1)
        self.assertIn("outputs/site-labels.json", script)
