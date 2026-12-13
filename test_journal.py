import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from journal import Journal


class JournalTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "data/events.sqlite3"
        self.db = Journal(self.path)

    def event(self, frame=10, channel=1, model="test-model"):
        return self.db.begin("file-key", "file", channel, "fall", frame, frame/20, 123, model)

    def test_replay_and_restart(self):
        uid = self.event()
        self.db.finish(uid, 2.5)
        self.assertTrue(self.db.review(uid, 0, "confirmed", "확인"))
        self.db = Journal(self.path)
        self.assertEqual(uid, self.event())
        self.db.finish(uid, 1.0)
        result = self.db.search({"id":uid})
        self.assertEqual(result["total"], 1)
        row = result["events"][0]
        self.assertEqual(row["end_s"], 2.5)
        self.assertEqual(row["history"][0]["note"], "확인")
        self.assertNotIn("file-key", str(row))
        self.assertFalse(self.db.review(uid, 0, "pending", "stale"))
        self.assertTrue(self.db.review(uid, 1, "uncertain", "검토"))
        self.assertEqual(self.db.search({"q":"검토","decision":"uncertain"})["total"], 1)

    def test_channels_and_filters(self):
        self.event()
        self.event(channel=2)
        self.event(model="new")
        self.assertEqual(self.db.search({"channel":1})["total"], 2)
        self.assertEqual(self.db.search({"before":1})["total"], 0)
        self.assertEqual(self.db.search({"label":"' OR 1=1"})["total"], 0)
        self.assertEqual(len(self.db.search({}, limit=1, offset=2)["events"]), 1)

    def test_concurrent_edits(self):
        with ThreadPoolExecutor(max_workers=4) as pool:
            ids = list(pool.map(self.event, [10]*4))
            self.assertEqual(len(set(ids)), 1)
            saved = list(pool.map(lambda uid: self.db.review(uid, 0, "pending", "test"), ids))
            self.assertEqual(sum(saved), 1)
        with self.assertRaises(ValueError):
            self.db.review(ids[0], 1, "confirmed", "x"*801)
        with self.assertRaises(ValueError):
            self.db.review(ids[0], 1, "invalid", "")


if __name__ == "__main__":
    unittest.main()
