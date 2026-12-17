"""Synthetic manifests only. No user files, internet access or model inference."""
from copy import deepcopy
from hashlib import sha1, sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from quickstart import public_path
from research import field_intake as field


def token(value):
    return field.digest(value)[:16]


def fixture(n=0, scene="industrial", split="reserved", **options):
    code = f"{scene}-{split}-{n}"
    item = dict(sha256=field.digest(code), receipt=field.digest("permission"),
                scene=scene, split=split, purpose="sample", exposure="unseen",
                family=token(code+"family"), site=token(code+"site"), session=token(code+"time"),
                pools=[token(code+"pool")], inMS=0, outMS=4000, sessionMS=0,
                farView=True, multiplePeople=True, borderline=False,
                checks=dict.fromkeys(field.ATTESTATIONS, True))
    item.update(options)
    return item


def inspect(_):
    return 1080, 1920, 30_000_000


def annotation(i, content="labels", **keywords):
    result = dict(reviewer=token(i), labels=field.digest(content), blinded=True,
                  eventFree=True, borderline=False)
    result.update(keywords)
    return result


def registered(rows):
    assignments, totals = field.allocate(rows, inspect)
    return field.freeze_document(dict(schema=1, records=rows), assignments, {}, totals)


class History(TestCase):
    def test_prior_inventory(self):
        counts, hashes, legacy, prefixes = field.history()
        self.assertEqual(counts["demoExcerpts"], 41)
        self.assertEqual(counts["reusableAsUnseen"], 0)
        self.assertEqual((len(hashes), len(legacy), len(prefixes)), (348, 36, 1))
        self.assertEqual((counts["extraPhotos"], counts["additionalScreened"]), (2, 4))
        self.assertTrue(field.campus_sources() <= hashes)
        self.assertEqual((counts["campusOriginals"], counts["campusSheets"],
                          counts["campusSessions"]), (2, 4, 1))
        for row in field.media_audit.read("research/two-view-inputs.json")["videos"].values():
            with self.assertRaisesRegex(ValueError, "Previously used"):
                field.inspect_source(Path("none"), row["sha256"], ({}, hashes, legacy, prefixes))
        extra = field.focus_media.manifest()
        for row in extra["sources"] + extra["alsoViewed"]:
            self.assertIn(row["originSHA256"], hashes)
            self.assertIn(row["originSHA1"], legacy)
        for row in extra["sources"]:
            self.assertIn(row["sha256"], hashes)
        for sample in (field.media_audit.read("media/provenance.json")["clips"].values()):
            self.assertIn(sample["sha256"], hashes)
        key = field.media_audit.read("research/cauca5.json")[0]["sha256"]
        with self.assertRaisesRegex(ValueError, "Previously used"):
            field.inspect_source(Path("nonexistent"), key, ({}, hashes, legacy, prefixes))

    def test_raw_sha1_and_prefix_before_probe(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp).resolve() / "local"
            raw = b"synthetic test"
            path.write_bytes(raw)
            key = sha256(raw).hexdigest()
            for old, prefixes in [({sha1(raw, usedforsecurity=False).hexdigest()}, []),
                                  (set(), [(5, sha256(raw[:5]).hexdigest())])]:
                with self.assertRaisesRegex(ValueError, "Previously"):
                    field.inspect_source(path, key, ({}, set(), old, prefixes))
            with self.assertRaisesRegex(ValueError, "mismatch"):
                field.inspect_source(path, field.digest("wrong"), ({}, set(), set(), []))

    def test_video_end_does_not_include_extra_audio(self):
        with TemporaryDirectory() as tmp, patch.object(field.subprocess, "run") as probe:
            path = Path(tmp).resolve() / "fixture"
            path.write_bytes(b"metadata stub")
            key = sha256(path.read_bytes()).hexdigest()
            args = (path, key, ({}, set(), set(), []))
            stream = dict(width=1080, height=1920)
            meta = dict(streams=[stream], format=dict(duration="60"))
            probe.return_value.stdout = json.dumps(meta)
            with self.assertRaisesRegex(ValueError, "video stream duration"):
                field.inspect_source(*args)
            for video, duration, ms in (("1.2459", "60", 1245), ("4", "3", 3000), ("3", "N/A", 3000)):
                stream.update(duration=video)
                meta["format"]["duration"] = duration
                probe.return_value.stdout = json.dumps(meta)
                self.assertEqual(field.inspect_source(*args), (1080, 1920, ms))
            self.assertIn("-protocol_whitelist", probe.call_args.args[0])

    def test_private_directory_not_served(self):
        self.assertIsNone(public_path("/work/field/test/register.json"))
        self.assertIsNone(public_path("/work/field/test/reviews.json"))
        for code in ("", "../../demo", ".", "name@example.org", "x/y", None):
            with self.assertRaises(ValueError):
                field.folder(code)
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            field.unique([("ok", True), ("ok", False)])


class Separation(TestCase):
    def test_unknown_fields_and_invalid_declarations(self):
        for change in ({"site": "unknown"}, {"email": "invalid"}, {"outMS": 0},
                       {"inMS": True}, {"sessionMS": -1}, {"sessionMS": 2**53-1},
                       {"site": "0"*16}, {"pools": []},
                       {"outMS": 31_000_000}, {"receipt": "wrong"}, {"farView": False},
                       {"multiplePeople": False}, {"exposure": "unknown"}, {"exposure": "seen"},
                       {"checks": {}}, {"checks": dict.fromkeys(field.ATTESTATIONS, 1)}):
            with self.subTest(fields=list(change)), self.assertRaises(ValueError):
                field.allocate([fixture(**change)], inspect)
        with self.assertRaisesRegex(ValueError, "below collection"):
            field.allocate([fixture()], lambda _: (720, 1280, 10000))

    def test_sites_sessions_sources_and_pools_never_straddle_splits(self):
        a = fixture(1, split="development", exposure="seen")
        for name in ["site", "session", "family", "sha256", "pools"]:
            with self.subTest(collision=name), self.assertRaisesRegex(ValueError, "Conflicting"):
                field.allocate([a, fixture(2, inMS=5000, outMS=9000, sessionMS=5000,
                                           **{name: a[name]})], inspect)
        b = fixture(3, pools=[token("remote"), a["pools"][0]])
        with self.assertRaisesRegex(ValueError, "pool"):
            field.allocate([a, b], inspect)

    def test_quiet_clock_union_and_disjoint_recordings(self):
        a = fixture(1, purpose="quiet", outMS=10000, multiplePeople=False)
        b = fixture(2, purpose="quiet", site=a["site"], session=a["session"],
                    sessionMS=5000, outMS=11000)
        c = fixture(3, purpose="quiet", site=a["site"], session=a["session"], sessionMS=20000)
        d = fixture(4, purpose="quiet")
        _, totals = field.allocate([c, a, b, d], inspect)
        self.assertEqual(totals["proposedQuietMS"], 24000)
        self.assertEqual(totals["sampleByScene"]["industrial"]["originalFamilies"], 0)
        self.assertNotIn("reviewedQuietMS", totals)
        for change in (dict(split="development"), dict(purpose="sample")):
            with self.assertRaises(ValueError):
                field.allocate([a, {**b, **change}], inspect)

    def test_duplicate_intervals_or_different_source_clocks(self):
        a = fixture()
        for start, clock in [(0, 0), (3000, 3000), (4000, 8000)]:
            b = dict(a, inMS=start, outMS=start+4000, sessionMS=clock)
            with self.assertRaises(ValueError):
                field.allocate([a, b], inspect)
        _, t = field.allocate([a, dict(a, inMS=4000, outMS=8000, sessionMS=4000)], inspect)
        self.assertEqual(t["sampleByScene"]["industrial"]["originalFamilies"], 1)

    def test_quotas_and_strata(self):
        rows = [fixture(i, s) for s in field.PLAN["classes"] for i in range(8)]
        rows += [fixture(25, purpose="quiet", outMS=21_600_000)]
        first, counts = field.allocate(rows, inspect)
        self.assertEqual(counts["belowTarget"], [])
        self.assertEqual(counts["doubleReviewRequired"], 7)
        selected = {key for key, item in first.items() if item["double"]}
        unused = next(a["row"] for a in first.values() if not a["double"])
        rows[unused-1]["borderline"] = True
        second, revised = field.allocate(rows[::-1], inspect)
        self.assertTrue(selected < {key for key, item in second.items() if item["double"]})
        self.assertEqual(revised["doubleReviewRequired"], 8)
        other = fixture(80, split="development")
        self.assertEqual(field.allocate(rows+[other], inspect)[1]["doubleReviewRequired"], 9)
        self.assertIn("additionalQuietMS", field.allocate(rows[:-1], inspect)[1]["belowTarget"])


class Review(TestCase):
    def setUp(self):
        self.rows = [fixture(purpose="quiet")]
        self.lock = registered(self.rows)
        self.form = field.review_form(self.lock)
        self.item = next(iter(self.form["decisions"].values()))
        self.item.update(primary=annotation(1), second=annotation(2))

    def verify(self):
        return field.check_review(self.form, self.lock, self.rows)

    def test_agreement(self):
        self.assertEqual(self.verify(), dict(reviewed=1, doubleReviewed=1, exactLabelAgreement=1,
                                            adjudicated=0, reviewedQuietMS=4000))
        for value in (None, annotation(1), annotation(2, blinded=False), annotation(2, reviewer="")):
            self.item["second"] = value
            with self.assertRaises(ValueError):
                self.verify()

    def test_decisions_and_resolution(self):
        self.item["second"] = annotation(2, "other")
        with self.assertRaisesRegex(ValueError, "Adjudicate"):
            self.verify()
        self.item["resolution"] = dict(reason=field.digest("reason"), labels=field.digest("adjudicated"),
                                       eventFree=True)
        self.assertEqual(self.verify()["adjudicated"], 1)
        self.assertEqual(self.verify()["exactLabelAgreement"], 0)
        self.item["resolution"]["eventFree"] = False
        with self.assertRaisesRegex(ValueError, "Unexpected event"):
            self.verify()

    def test_late_uncertainty_triggers_second_review(self):
        rows = [fixture(i) for i in range(7)]
        lock = registered(rows)
        form = field.review_form(lock)
        for d in form["decisions"].values():
            d["primary"] = annotation(1, borderline=True)
            if d["second"] is not None:
                d["second"] = annotation(2)
        with self.assertRaisesRegex(ValueError, "Missing second"):
            field.check_review(form, lock, rows)

    def test_unchecked_and_changed_review(self):
        self.form["freezeSHA256"] = field.digest("other")
        with self.assertRaisesRegex(ValueError, "frozen"):
            self.verify()
        self.form = field.review_form(self.lock)
        self.form["decisions"] = {}
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            self.verify()

    def test_file_lifecycle_and_same_digest_after_copy(self):
        with TemporaryDirectory() as tmp, patch.object(field, "folder", return_value=Path(tmp).resolve()/"study"), \
                patch.object(field, "local_inspector", return_value=inspect):
            folder = Path(tmp).resolve()/"study"
            field.run("init", "test")
            self.assertEqual(field.run("preview", "test")["registeredIntervals"], 0)
            with self.assertRaisesRegex(ValueError, "No recordings"):
                field.run("freeze", "test")
            register = folder/"register.json"
            register.write_text(json.dumps(dict(schema=1, records=self.rows)))
            result = field.run("freeze", "test")
            self.assertEqual(result["stage"], "registered")
            self.assertNotIn(self.rows[0]["sha256"], json.dumps(result))
            self.assertEqual(result, field.run("verify", "test"))
            with self.assertRaises(ValueError):
                field.run("freeze", "test")
            with self.assertRaises(ValueError):
                field.run("finalize", "test")
            reviews = folder/"reviews.json"
            form = json.loads(reviews.read_bytes())
            item = next(iter(form["decisions"].values()))
            item.update(self.item)
            reviews.write_text(json.dumps(form))
            final = field.run("finalize", "test")
            self.assertEqual(field.run("audit", "test"), final)
            item["primary"]["reviewer"] = token(7)
            reviews.write_text(json.dumps(form))
            with self.assertRaisesRegex(ValueError, "Review record changed"):
                field.run("audit", "test")
            changed = deepcopy(self.rows)
            changed[0]["site"] = token("changed")
            register.write_text(json.dumps(dict(schema=1, records=changed)))
            with self.assertRaisesRegex(ValueError, "Registration or protocol changed"):
                field.run("verify", "test")
