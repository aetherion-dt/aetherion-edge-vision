"""Checks on the public aggregates, no video decoding or network access."""

import hashlib
import json
from pathlib import Path
import unittest


def load(name):
    return json.loads(Path("outputs", name + ".json").read_text())


class LabTests(unittest.TestCase):
    def test_cohort(self):
        report = load("locked")
        train, test = report["train"], report["test"]
        self.assertEqual((len(train), len(test)), (16, 24))
        for key in ["room", "subject", "sha256", "pose"]:
            self.assertFalse({r[key] for r in train} & {r[key] for r in test})
        self.assertEqual(
            hashlib.sha256(json.dumps(train, sort_keys=True).encode()).hexdigest(),
            report["approved"],
        )
        self.assertEqual(len(report["scores"]), 16)
        for s in report["scores"]:
            counts = dict(tp=0, fp=0, tn=0, fn=0, hold=0)
            for pred, row in zip(s["predictions"], test, strict=True):
                if pred is None:
                    counts["hold"] += 1
                elif row["label"]:
                    counts["tp" if pred else "fn"] += 1
                else:
                    counts["fp" if pred else "tn"] += 1
            for k, n in counts.items():
                self.assertEqual(s[k], n)

    def test_grounding(self):
        report = load("retrieval")
        audit = load("captions")
        ids = set(audit["captions"])
        self.assertEqual(len(ids), 16)
        for k, item in audit["captions"].items():
            self.assertEqual(
                hashlib.sha256(Path("media", k + ".jpg").read_bytes()).hexdigest(),
                item["frameSHA256"],
            )
            self.assertEqual(set(report["similar"][k]), ids - {k})
        self.assertEqual(
            sum(bool(x["warning"]) for x in audit["captions"].values()),
            audit["flagged"],
        )
        for q in report["queries"]:
            self.assertEqual(set(q["ranked"]), ids)
            self.assertEqual(
                len(set(q["targets"]) & set(q["ranked"][:5])) / len(q["targets"]),
                q["recall"],
            )


class ReportTests(unittest.TestCase):
    def test_report(self):
        from tempfile import TemporaryDirectory
        import time
        from journal import Journal
        from research.pilot_report import report

        with TemporaryDirectory() as d:
            path = Path(d) / "events.sqlite3"
            journal = Journal(path)
            uid = journal.begin("private", "file", 1, "fall", 0, 0, time.time(), "demo")
            journal.review(uid, 0, "false", "private")
            result = report(path, time.time() + 1)
            self.assertEqual(result["groups"]["1/fall"]["false"], 1)
            self.assertNotIn("private", json.dumps(result))
            self.assertNotIn(uid, json.dumps(result))
