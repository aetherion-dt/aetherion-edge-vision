"""Synthetic, in-memory examples and disposable review fixtures. No field material."""
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import re
from shutil import which
import subprocess
from tempfile import TemporaryDirectory
from unittest import TestCase, skipUnless
from unittest.mock import patch

from quickstart import public_path
from research import annotation_spec as spec, blind_review as blind, practice_signals as practice
from test_field_intake import fixture, registered, token

field = spec.intake


def job(ticket=None):
    return dict(schema=1, mode="private", ticket=ticket or field.digest(5), policy=spec.RULE,
                width=1920, height=1080, timeline=[[40, 100]], bytes=9, chunks=[field.digest(2)],
                begin=0, end=4000, block=blind.BLOCK, mime="video/mp4")


def event(**changes):
    result = dict(kind="flame", fromMS=80, toMS=200, certainty="observed", visibility="full",
                  heightPX=None, measureMS=None, impactMS=None, floorInMS=None, floorOutMS=None,
                  leftOpen=False, rightOpen=False)
    result.update(changes)
    return result


def reply(task, events):
    return dict(schema=1, mode="private", policy=spec.RULE, ticket=task["ticket"],
                events=events, checkedAll=True, blinded=True, empty=not events, borderline=False)


class ScenePolicy(TestCase):
    def test_clock_is_display_order_not_decode_order(self):
        p = [{"dts": i-1, "pts": n, "flags": "___"} for i, n in enumerate([0, 3, 1, 2, 4])]
        stream = dict(time_base="1001/30000", start_pts=0, duration="0.166833")
        data = dict(streams=[stream], packets=p)
        ts = spec.grid(data, 12, 152)
        self.assertEqual(ts, [12, 33, 67, 100, 133, 152])
        self.assertEqual(spec.unpack(dict(begin=12, end=152, timeline=spec.pack(ts))), ts)
        for change in [dict(start_pts=1), dict(side_data_list=[{"rotation": 90}]),
                       dict(duration="0.1510"), dict(time_base="1/5000")]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                spec.grid({**data, "streams": [{**stream, **change}]}, 12, 152)
        for change in [dict(pts=3), dict(dts=0), dict(pts=90), dict(flags="K_D")]:
            bad = deepcopy(data)
            bad["packets"][2].update(change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                spec.grid(bad, 12, 152)
        with self.assertRaisesRegex(ValueError, "last frame"):
            spec.grid({**data, "streams": [{**stream, "duration": "N/A"}]}, 0, 140)
        for t in [[0, 0], [1], [1, 252]]:
            with self.assertRaises(ValueError):
                spec.pack(t)
        with self.assertRaises(ValueError):
            spec.unpack(dict(begin=1, end=9, timeline=[[4, 99]]))

    def test_reject_side_information_and_ineligible_replies(self):
        task = job()
        original = reply(task, [event()])
        for change in [dict(schema=True), dict(mode="practice"), dict(policy=field.digest(9)),
                       dict(ticket=field.digest("other")), dict(blinded=False), dict(checkedAll=1),
                       dict(empty=True), dict(borderline="no"), dict(author="no"), dict(events={})]:
            with self.subTest(fields=list(change)), self.assertRaises(ValueError):
                spec.validate(task, {**original, **change})
        with self.assertRaises(ValueError):
            spec.validate({**task, "mode": "practice"}, {**original, "mode": "practice"})
        for name in ["subject", "reviewer", "pixels", "note", "coordinates", "embedding"]:
            with self.assertRaises(ValueError):
                spec.validate(task, reply(task, [event(**{name: 2})]))

    def test_intervals_and_censoring(self):
        t = job()
        for changes in [dict(kind="other"), dict(kind=2), dict(fromMS=84), dict(toMS=4020),
                        dict(toMS=80), dict(toMS=True), dict(leftOpen=True), dict(rightOpen=True),
                        dict(heightPX=19), dict(measureMS=120), dict(visibility="blocked"),
                        dict(heightPX=1081, measureMS=80), dict(heightPX=23, measureMS=200),
                        dict(heightPX=14.5, measureMS=120), dict(impactMS=80),
                        dict(kind="fall", impactMS=200), dict(kind="fall", floorOutMS=120),
                        dict(kind="fall", impactMS=120, floorInMS=80),
                        dict(kind="fall", floorInMS=120, floorOutMS=120),
                        dict(kind="fall", floorInMS=240, floorOutMS=4050)]:
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                spec.validate(t, reply(t, [event(**changes)]))
        with self.assertRaisesRegex(ValueError, "Overlapping"):
            spec.validate(t, reply(t, [event(), event(fromMS=160, toMS=400)]))
        a = event(kind="fall", impactMS=160, floorInMS=200, floorOutMS=4000)
        b = event(visibility="partial", measureMS=80, heightPX=7)
        c = event(fromMS=200, toMS=4000, rightOpen=True)
        d = event(fromMS=0, toMS=80, leftOpen=True)
        first, details = spec.validate(t, reply(t, [c, b, d, a]))
        self.assertFalse(first["eventFree"])
        self.assertEqual(details["events"], [d, a, b, c])
        other = job(field.digest("independent"))
        repeated, _ = spec.validate(other, reply(other, [b, a, c, d]))
        self.assertEqual(first, repeated)
        changed, _ = spec.validate(other, reply(other, [a, {**b, "heightPX": 9}, c, d]))
        self.assertNotEqual(first["labels"], changed["labels"])

    def test_empty_context_ambiguous_and_target(self):
        t = job()
        for items, quiet, extra in [([], True, False), ([event(kind="sit")], True, False),
                                     ([event(kind="smoke")], False, False),
                                     ([event(kind="noHelmet")], False, False),
                                     ([event(kind="helmet", visibility="blocked", certainty="unclear")],
                                      False, True)]:
            flags, _ = spec.validate(t, reply(t, items))
            self.assertEqual((flags["eventFree"], flags["borderline"]), (quiet, extra))
        flags, _ = spec.validate(t, {**reply(t, []), "borderline": True})
        self.assertFalse(flags["eventFree"])

    def test_form_has_no_external_dependencies(self):
        page = blind.render(job()).decode()
        for needle in ["connect-src 'none'", "media-src blob:", "sha256-", "window.privateTask",
                       "requestVideoFrameCallback", "application/json"]:
            self.assertIn(needle, page)
        for bad in ("http:", "https:", "fetch(", "localStorage", "sessionStorage",
                    "sendBeacon", "IndexedDB", "serviceWorker", "captureStream", "getUserMedia",
                    "deviceId", "prediction.json", "practice-signals.json", "innerHTML"):
            self.assertNotIn(bad, page)
        self.assertNotRegex(page, r"(?i)<script[^>]*\bsrc=")
        self.assertEqual(len(re.findall(r"<script>", page)), 3)
        self.assertIsNone(public_path("/work/field/fiction/blind/returns/123.json"))
        self.assertIsNone(public_path("/research/annotation-policy.json"))

    def test_fixed_public_clips_and_output(self):
        raw = (field.ROOT/"outputs/practice-signals.json").read_bytes()
        expected = "d2f065c1cb5a175fc547ed10e835402cb28d86e4bee6ed622f01d63fe767f37e"
        self.assertEqual(sha256(raw).hexdigest(), expected)
        self.assertIn(expected, (field.ROOT/"annotation-practice.js").read_text())
        data = json.loads(raw)
        self.assertEqual(practice.clips(), data["files"])
        self.assertEqual(data["script"], practice.checksum(Path(practice.__file__)))
        self.assertEqual((data["threshold"], data["stepMS"], data["fps"]), (.25, 200, 20))
        self.assertEqual(data["scope"], "practice-only")
        clips = data["files"]
        self.assertEqual(len(clips), 8)
        weights = json.loads((field.ROOT/"browser-models.json").read_bytes())
        for name, digest in data["models"].items():
            self.assertEqual(digest, weights[name][1])
        for key, methods in data["predictions"].items():
            self.assertEqual(len(methods), 2)
            for tasks in methods.values():
                for values in tasks.values():
                    self.assertEqual(len(values), (clips[key]["frames"]+3)//4)
                    if key == "forward":
                        self.assertLessEqual(set(values), set("FDUX"))
                        continue
                    for box in filter(None, values):
                        score, l, t, r, b = box
                        self.assertTrue(.25 <= score <= 1 and 0 <= l < r <= 960 and 0 <= t < b <= 540)
        w = data["predictions"]["windsor"]
        self.assertEqual([sum(map(bool, item["flame"])) for item in w.values()], [37, 38])
        self.assertNotIn("smoke", w["fire"])
        self.assertEqual(sum(map(bool, data["predictions"]["paver"]["ppe"]["helmet"])), 8)


class HandOff(TestCase):
    def setUp(self):
        area = TemporaryDirectory()
        self.addCleanup(area.cleanup)
        self.base = Path(area.name).resolve()
        self.rows = [fixture()]
        self.lock = registered(self.rows)
        self.form = self.base/"reviews.json"
        field.write_new(self.form, field.review_form(self.lock))
        for context in [patch.object(blind, "get_frozen", side_effect=lambda _: (self.base, self.lock, self.rows)),
                        patch.object(blind, "task_for", side_effect=lambda src, row, key: job(key))]:
            context.start()
            self.addCleanup(context.stop)

    def submit(self, role, n, events):
        assignment = blind.assign("test", 1, role, token(n))
        target = self.base/assignment["return"]
        task = job(target.stem)
        field.write_new(target, reply(task, events))
        return target

    def status(self):
        return blind.collect(self.base, self.lock, self.rows, True)[1]["pending"]

    def test_different_returns_need_distinct_reviewers_and_private_resolution(self):
        self.assertEqual(len(self.status()), 2)
        self.submit("primary", "a", [])
        with self.assertRaisesRegex(ValueError, "Repeated"):
            self.submit("second", "a", [])
        self.submit("second", "b", [event()])
        self.assertEqual(self.status(), [dict(role="resolution", action="assign", row=1)])
        with self.assertRaisesRegex(ValueError, "pending"):
            blind.assemble("test")
        third = self.submit("resolution", "c", [])
        self.assertEqual(self.status()[0]["action"], "reason")
        note = self.base / "blind" / "notes" / (third.stem+".txt")
        note.write_text("Synthetic explanation", encoding="utf-8")
        self.assertEqual(self.status(), [])
        trial = blind.assemble("test")
        self.assertEqual((trial["adjudicated"], trial["exactLabelAgreement"]), (1, 0))
        self.assertEqual(field.read(self.form), field.review_form(self.lock))
        self.assertFalse(trial["installed"])
        self.assertTrue(blind.assemble("test", True)["installed"])
        self.assertEqual(field.read(self.base/"blind"/"blank-reviews.json"), field.review_form(self.lock))
        with self.assertRaisesRegex(ValueError, "replace"):
            blind.assemble("test", True)
        with self.assertRaisesRegex(ValueError, "installed"):
            blind.assign("test", 1, "resolution", token(9))
        with patch.object(field, "run"):
            self.assertTrue(blind.audit("test")["verified"])
            note.write_text("Changed", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "does not match"):
                blind.audit("test")

    def test_only_any_new_borderline_requires_extra_assignment(self):
        key, = self.lock["assignments"]
        self.lock["assignments"][key]["double"] = False
        self.form.unlink()
        field.write_new(self.form, field.review_form(self.lock))
        self.assertEqual(len(self.status()), 1)
        self.submit("primary", "p", [event(visibility="blocked", certainty="unclear")])
        self.assertEqual(self.status(), [dict(role="second", action="assign", row=1)])
        self.submit("second", "s", [event(visibility="blocked", certainty="unclear")])
        self.assertEqual(blind.assemble("test")["exactLabelAgreement"], 1)
        with self.assertRaisesRegex(ValueError, "differing"):
            self.submit("resolution", "z", [])

    def test_reject_wrong_form_unknown_reply_and_modified_file(self):
        response = self.submit("primary", "p", [])
        self.submit("second", "q", [])
        correct = response.read_bytes()
        wrong = {**field.read(response), "mode": "practice"}
        response.write_text(json.dumps(wrong))
        with self.assertRaisesRegex(ValueError, "Wrong review"):
            self.status()
        response.write_bytes(correct)
        extra = response.with_name("extra.json")
        extra.write_bytes(correct)
        with self.assertRaisesRegex(ValueError, "Unexpected response"):
            self.status()
        extra.unlink()
        file = self.base/"blind"/"forms"/(response.stem+".html")
        file.write_bytes(file.read_bytes()+b"\n")
        with self.assertRaisesRegex(ValueError, "form changed"):
            self.status()

    def test_quiet_denominator_cannot_accept_event(self):
        self.rows[0]["purpose"] = "quiet"
        self.submit("primary", "x", [event()])
        self.submit("second", "y", [event()])
        with self.assertRaisesRegex(ValueError, "quiet denominator"):
            blind.assemble("test")

    def test_unreturned_form_and_symlink(self):
        result = blind.assign("test", 1, "primary", token("a"))
        self.assertIn(dict(role="primary", action="return", row=1), self.status())
        response = self.base/result["return"]
        try:
            response.symlink_to(self.form)
        except OSError:
            self.skipTest("Cannot create a test symlink")
        with self.assertRaisesRegex(ValueError, "symbolic link"):
            self.status()


@skipUnless(which("ffmpeg") and which("ffprobe"), "FFmpeg with x264 and ffprobe required")
class SyntheticStudy(TestCase):
    def test_end_to_end_without_any_field_record(self):
        enc = subprocess.run(["ffmpeg", "-encoders", "-v", "error"], capture_output=True)
        if b"libx264 " not in enc.stdout:
            self.skipTest("No x264 codec")
        with TemporaryDirectory() as tmp:
            path = Path(tmp).resolve()/"synthetic-test"
            with patch.object(field, "folder", return_value=path):
                field.run("init", "synthetic-test")
                src = subprocess.check_output([
                    "ffmpeg", "-nostdin", "-v", "error", "-f", "lavfi", "-i",
                    "color=c=blue:s=1920x1080:r=25:d=1", "-an", "-pix_fmt", "yuv420p",
                    "-c:v", "libx264", "-preset", "ultrafast", "-threads", "1", "-f", "mp4",
                    "-movflags", "frag_keyframe+empty_moov", "pipe:1"], timeout=30)
                digest = sha256(src).hexdigest()
                rights = b"Synthetic test chart only"
                receipt = sha256(rights).hexdigest()
                (path/"media"/digest).write_bytes(src)
                (path/"rights"/receipt).write_bytes(rights)
                record = fixture(sha256=digest, receipt=receipt, inMS=11, outMS=960)
                (path/"register.json").write_bytes(field.canonical(dict(schema=1, records=[record])))
                field.run("freeze", "synthetic-test")
                for num, role in enumerate(("primary", "second")):
                    result = blind.assign("synthetic-test", 1, role, token(num))
                    ret = path/result["return"]
                    ledger = field.read(path/"blind"/"ledger"/ret.name)
                    task = ledger["assignment"]
                    page = (path/result["form"]).read_text(encoding="utf-8")
                    self.assertNotIn(digest, page.replace(task["chunks"][0], ""))
                    for sensitive in [role, token(num), receipt, "synthetic-test"]:
                        self.assertNotIn('"'+sensitive+'"', page)
                    field.write_new(ret, reply(task, []))
                counts = blind.assemble("synthetic-test", install=True)
                self.assertEqual((counts["adjudicated"], counts["doubleReviewed"]), (0, 1))
                field.run("finalize", "synthetic-test")
                self.assertEqual(blind.audit("synthetic-test")["exactLabelAgreement"], 1)
