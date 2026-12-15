"""Publisher metadata tests use only the local report and invented records."""
from copy import deepcopy
from hashlib import sha256
import json
from unittest import TestCase
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit
from uuid import UUID

from research import field_candidates as check


def example(n=1, part="train", label="alpha", value=1, size=100):
    return (["study", part, label], str(UUID(int=n)), ".mp4",
            sha256(str(value).encode()).hexdigest(), size)


class Counts(TestCase):
    def test_partition_counts_and_order(self):
        rows = [example(), example(2, "test", "beta"), example(3, "train", "gamma", 2),
                example(4, "test", "beta", 3), example(5, "test", "beta", 3)]
        known = {rows[0][3]}
        observed = check.summarize(rows, True, known)
        self.assertEqual(observed, check.summarize(reversed(rows), True, known))
        self.assertEqual([observed[k] for k in ("entries", "distinctSHA256", "repeatedSHA256",
                         "extraEntries", "inBoth", "inMultipleClasses", "exactKnownSHA256")],
                         [5, 3, 2, 2, 1, 1, 1])
        self.assertEqual(observed["partitions"]["test"], {"entries": 3, "distinctSHA256": 2})
        self.assertNotIn(rows[0][1], json.dumps(observed))
        self.assertNotIn(rows[0][3], json.dumps(observed))
        moved = rows[:]
        moved[0] = example(label="delta")
        self.assertNotEqual(check.summarize(moved, True, known)["listingSHA256"],
                            observed["listingSHA256"])

    def test_archives_have_no_claim_about_videos(self):
        rows = [([], str(UUID(int=i)), suffix, example(value=i)[3], 42)
                for i, suffix in enumerate([".rar", ".txt"])]
        observed = check.summarize(rows, False, set())
        self.assertEqual(observed["extensions"], {".txt": 1, ".rar": 1})
        self.assertNotIn("partitions", observed)
        with self.assertRaises(ValueError):
            check.summarize(rows + [example(3)], False, set())

    def test_bad_or_incomplete_input(self):
        for rows in ([], [example()], [example(), example(2, "other")],
                     [example(), example(1, "test")], [example(), example(2, "test", size=200)],
                     [example(), example(2, "test", size=True)], [example(), example(2, "test", "")],
                     [example(), (*example(2, "test")[:3], "wrong", 100)]):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                check.summarize(rows, True, set())

    def test_reads_metadata_only(self):
        folder = str(UUID(int=2))
        calls = []

        def listing(url):
            u = urlsplit(url)
            self.assertEqual((u.scheme, u.netloc), ("https", "data.mendeley.com"))
            calls.append(u.path)
            if u.path.endswith("/folders/2"):
                return json.dumps([{"id": folder, "name": "root-folder"}])
            self.assertTrue(u.path.endswith("/files"))
            args = parse_qs(u.query)
            self.assertEqual(args["version"], ["2"])
            if args["folder_id"] == ["root"]:
                return "[]"
            self.assertEqual(args["folder_id"], [folder])
            return json.dumps([{"id": example()[1], "filename": "local-example.MP4",
                                "content_details": {"size": 100, "sha256_hash": example()[3],
                                                    "download_url": "never-follow-this"}}])

        with patch.object(check.intake.media_audit, "fetch", side_effect=listing):
            result = list(check.metadata("xjm2czccx9", 2))
        self.assertEqual(result[0], (["root-folder"], *example()[1:]))
        self.assertEqual(len(calls), 3)

    def test_folder_cycle_rejected(self):
        folder = str(UUID(int=2))
        cycle = [{"id": folder, "parent_id": folder, "name": "loop"}]
        with patch.object(check.intake.media_audit, "fetch", side_effect=[json.dumps(cycle), "[]"]):
            with self.assertRaisesRegex(ValueError, "hierarchy"):
                list(check.metadata("xjm2czccx9", 2))


class Report(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report = check.intake.read(check.REPORT)

    def test_aggregate_and_browser_pin(self):
        check.check(self.report)
        p = self.report["candidates"]["production"]
        self.assertEqual((p["entries"], p["distinctSHA256"], p["inBoth"]), (691, 658, 9))
        self.assertEqual(p["partitions"]["train"]["distinctSHA256"], 544)
        self.assertEqual(p["partitions"]["test"]["distinctSHA256"], 123)
        self.assertEqual(self.report["candidates"]["excavation"]["extensions"][".rar"], 21)
        self.assertIn(sha256(check.REPORT.read_bytes()).hexdigest(),
                      (check.ROOT / "field-candidates.js").read_text())

    def test_scope_or_misleading_counts(self):
        for field, value in [("inBoth", 0), ("inBoth", True), ("inMultipleClasses", -2),
                             ("exactKnownSHA256", 659), ("entries", 692), ("filename", "private"),
                             ("extensions", {".rar": 691}), ("partitions", {})]:
            report = deepcopy(self.report)
            report["candidates"]["production"][field] = value
            with self.subTest(field=field), self.assertRaises(ValueError):
                check.check(report)
        for field, value in [("schema", True), ("newQuietMS", 1), ("newFieldRecordings", 1),
                             ("scope", "all"), ("plan", "edited"), ("script", "edited")]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                check.check({**self.report, field: value})
