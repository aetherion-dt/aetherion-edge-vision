"""The HARE preregistration can be tested without downloading any research footage."""
from __future__ import annotations

import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from research import hare_sample as h


def sample(group, *, skip=None, copies=4, split="test"):
    return [h.Clip("DAY", f"{tag}/{group}-{n}.mp4", tag, split, group,
                   h.digest(f"{tag}.{group}.{n}".encode()))
            for tag in h.CLASSES if tag != skip for n in range(copies)]


class Sampling(TestCase):
    def test_manifest(self):
        h.check_files()
        self.assertEqual(len(h.prior()), 260)
        self.assertEqual(len(h.PLAN["source"]["files"]), 7)
        self.assertEqual(h.PLAN["source"]["license"], "CC BY 4.0")
        self.assertEqual(h.PLAN["source"]["doi"], "https://doi.org/10.5281/zenodo.24432867")
        models = json.loads((h.ROOT / "browser-models.json").read_bytes())
        for name, model in h.PLAN["models"].items():
            self.assertEqual([model["path"], model["sha256"]], models[name])
        for side in h.SESSIONS:
            spec = h.DESIGN[side]
            self.assertEqual(spec["eligible"], 3)
            self.assertEqual(spec["n"], [9, 9, 9, 9 if side == "DAY" else 6, 9])
            self.assertEqual(sum(spec["n"]), spec["complete"] * 3 + spec["eligible"] * 12)

    def test_groups_and_rows(self):
        eligible = sample("a") + sample("b", skip="SIT")
        unused = (sample("c", skip="NGU") + sample("d", copies=2) +
                  sample("e", split="train") + sample("f", split="val") +
                  sample("g") + sample("") + sample("h", split="excluded"))
        _, expected = h.subset(eligible, set(), set())
        _, selected = h.subset(reversed(eligible + unused), {"g"}, set())
        self.assertEqual(expected, selected)
        self.assertEqual(len(expected), 27)
        self.assertEqual(h.groups(expected), {"a", "b"})
        self.assertEqual(h.selection_digest(expected), h.selection_digest(reversed(expected)))
        self.assertNotEqual(h.selection_digest(expected), h.selection_digest(expected[1:]))

    def test_content_exclusions(self):
        data = sample("a", copies=3)
        self.assertFalse(h.subset(data, set(), {data[0].sha256})[1])
        full = sample("a")
        banned = h.subset(full, set(), set())[1][0]
        choices = h.subset(full, set(), {banned.sha256})[1]
        self.assertEqual(len(choices), 15)
        self.assertNotIn(banned, choices)

    def test_fail_closed(self):
        with TemporaryDirectory() as d:
            folder = Path(d)
            (folder / "SHA256SUMS_DAY.txt").write_bytes(b"edited")
            with self.assertRaises(ValueError):
                h.read_session(folder, "DAY")
            probe = sample("a")[0]
            file = folder / probe.path
            file.parent.mkdir()
            file.write_bytes(b"checksum mismatch")
            with self.assertRaises(ValueError):
                h.verify_clips(folder, [probe], len(file.read_bytes()))
            file.write_bytes(b"Fall.a.0")
            h.verify_clips(folder, [probe], 8)
            with self.assertRaises(ValueError):
                h.verify_clips(folder, [probe], 7)


class SampleAccess(TestCase):
    def test_reject_full_response(self):
        from unittest.mock import patch, MagicMock
        from research import hare_fetch as source
        with patch.object(source, "urlopen") as request:
            answer = MagicMock(status=200)
            request.return_value.__enter__.return_value = answer
            with self.assertRaises(ValueError):
                source.fetch("https://example.test/sample", 100, 124, 200)
            answer.read.assert_not_called()

    def test_member_verification(self):
        from research import hare_fetch as source
        import io
        from zipfile import ZipFile
        clip = sample("a")[0]
        buffer = io.BytesIO()
        with ZipFile(buffer, "w") as z:
            z.writestr(clip.path, b"Fall.a.0")
        with ZipFile(buffer) as z:
            member, = z.infolist()
            end = z.start_dir
        table = ("unused", len(buffer.getvalue()), {clip.path: (0, end, member)})
        raw = buffer.getvalue()[:end]
        self.assertEqual(source.member(clip, table, lambda *x: raw), b"Fall.a.0")
        with self.assertRaises(ValueError):
            source.member(clip, table, lambda *x: raw[:-1] + b"1")

    def test_local_path_safety(self):
        from dataclasses import replace
        from research import hare_fetch as source
        with TemporaryDirectory() as d:
            folder = Path(d)
            ok = replace(sample("a")[0], path="HARE/DAY/FALL/a.mp4")
            self.assertEqual(source.private_target(folder, ok), folder / ok.path)
            for name in ("HARE/DAY/FALL/../a.mp4", "HARE/DAY/NGD/a.mp4", "/a.mp4",
                         "HARE/DAY/FALL/a.exe", "HARE/DAY/FALL/sub\\a.mp4"):
                with self.assertRaises(ValueError):
                    source.private_target(folder, replace(ok, path=name))
            with self.assertRaises(ValueError):
                source.private_target(h.ROOT, ok)


class ExternalRules(TestCase):
    def test_sync_stream_rule(self):
        original = (h.HERE / "temporal-trial.cjs").read_text()
        live = (h.HERE / "hare_rules.cjs").read_text()
        expected = original[original.index("function score("):original.index("const external =")]
        self.assertIn(expected, live)

    def test_nearest(self):
        from fractions import Fraction
        from research.hare_measure import ticks
        self.assertEqual(ticks(10, Fraction(30)), (0, 6))
        self.assertEqual(ticks(30, Fraction(30)), (0, 6, 12, 18, 24))
        self.assertEqual(ticks(12, Fraction(25, 2)), (0, 3, 5, 8, 10))
        self.assertEqual(ticks(31, Fraction(30)), (0, 6, 12, 18, 24, 30))
        with self.assertRaises(ValueError):
            ticks(100, Fraction(0))

    def test_no_faces_or_multi_assignment(self):
        from research.hare_measure import accept
        one = dict(p=.25, points=[[99, 100, 1]] * 5 + [[480, 270, .4]] * 12)
        self.assertEqual(accept([one]), ([[.5, .5, .4]] * 12, 1))
        self.assertEqual(accept([one, one]), (None, 2))
        self.assertEqual(accept([dict(p=.249)]), (None, 0))

    def test_paired_hold_denominators(self):
        from research import hare_report as lib
        coverage = dict(ticks=3, usable=3, absent=0, multiple=0)
        group = lib.aggregate([
            ("Fall", ("flag", "hold", "hold"), coverage),
            ("Fall", ("flag", "flag", "hold"), coverage),
            ("SIT", ("flag", "clear", "clear"), coverage),
            ("NGD", ("clear", "hold", "hold"), coverage),
        ])
        self.assertEqual(group["paired"]["Fall"], [1, 0, 1, 0, 0, 0, 0, 0, 0])
        self.assertEqual(lib.deltas(group), dict(falseFlagRate=-.5, recall=-.5, holdRate=.5))
        self.assertEqual(lib.metrics(group, "temporal")["precision"], 1)
        self.assertIsNone(lib.metrics(group, "trajectory")["precision"])
        self.assertEqual(lib.metrics(group, "trajectory")["recall"], 0)

    def test_aggregate_audit(self):
        from research import hare_report as lib
        from dataclasses import replace
        rows = [replace(r, session="DAY" if group < 3 else "NIGHT") for group in range(6)
                for r in sample(str(group), copies=3, skip="SIT" if group == 5 else None)]
        coverage = lambda s: dict(ticks=6 // s, absent=0, multiple=0, usable=6 // s)
        predictions = [{v: (("flag", "clear", "hold"), coverage(v[1]))
                        for v in lib.VARIANTS} for _ in rows]
        mock = dict(planSHA256=h.digest((h.HERE / "hare-plan.json").read_bytes()),
                    **lib.report(rows, predictions))
        self.assertTrue(lib.check(mock))
        mock["panels"][0]["groups"]["all"]["paired"]["Fall"][0] += 1
        with self.assertRaises(ValueError):
            lib.check(mock)


class ResearchRelease(TestCase):
    def test_inconsistent_input_is_never_written(self):
        from unittest.mock import patch, MagicMock
        from research import hare_fetch as source
        with TemporaryDirectory() as place:
            target = Path(place) / "fake"
            wrong = MagicMock()
            wrong.read.return_value = b"partial"
            good = MagicMock()
            good.read.return_value = b"source content"
            with patch.object(source.time, "sleep"), patch.object(source, "urlopen") as get:
                get.return_value.__enter__.side_effect = [wrong] * 4
                with self.assertRaises(ValueError):
                    source.get_resource("https://example.test/", target, h.digest(b"source content"), 32)
                self.assertFalse(target.exists())
                get.return_value.__enter__.side_effect = [wrong, good]
                source.get_resource("https://example.test/", target, h.digest(b"source content"), 32)
            self.assertEqual(target.read_bytes(), b"source content")

    def test_record(self):
        from research import hare_verify as verify
        proof = verify.check()
        a, b = proof["cpuRuns"]
        self.assertEqual(a, b)
        public = json.loads((h.ROOT / "public-files.json").read_bytes())
        for f in ("fall-transfer.html", "hare-core.js", "hare.js", "hare-copy.js", "hare.css",
                  "outputs/hare-results.json", "outputs/hare-repeats.json"):
            self.assertIn(f, public)
        self.assertIn(a["aggregateSHA256"], (h.ROOT / "hare.js").read_text())
        self.assertIn(verify.FROZEN, (h.ROOT / "fall-transfer.html").read_text())
        self.assertFalse(any("/HARE/" in p or p.endswith("/hare_day_split.csv") for p in public))

    def test_corruption(self):
        from research import hare_verify as verify
        path = verify.OUTPUT / "hare-results.json"
        raw = path.read_bytes()
        with self.assertRaises(ValueError):
            verify.compare(path, path)
        row = json.loads(raw)
        for key, value in (("video", "x"), ("layoutTest", True), ("ticks", 1),
                           ("forwards", 2), ("sources", {}), ("runSHA256", "0" * 64)):
            with self.assertRaises(ValueError):
                verify.proof(raw, json.dumps(dict(row, **{key: value})).encode())

    def test_web_counts(self):
        from shutil import which
        from subprocess import run
        if not which("node"):
            self.skipTest("local Node.js required")
        script = """
        const lib = require("./hare-core.js"),
           assert = require("node:assert/strict"),
           report = require("./outputs/hare-results.json");
        lib.validate(report);
        assert.equal(lib.csv(report).trim().split("\\n").length,1837);
        for(const p of report.panels) {
          const all = p.groups.all, n = lib.paired(all,'daily');
          assert.equal(lib.sum(n),69);
          for(const method of lib.methods) {
            const result=lib.score(all,method);
            assert.equal(result.tp+result.fn+result.holdPos,18);
            assert.equal(result.fp+result.tn+result.holdNeg,69);
          }
        }
        report.panels[4].groups.NIGHT.paired.Fall[0]++;
        assert.throws(()=>lib.validate(report));
        """
        run(["node", "-e", script], cwd=h.ROOT, check=True)

    def test_reader_links_and_counts(self):
        from research import hare_report as lib
        from urllib.parse import parse_qs, urlsplit
        import re
        data = json.loads((h.ROOT / "outputs/hare-results.json").read_bytes())
        for lang, suffix in (("en", ""), ("ko", ".ko"), ("ja", ".ja")):
            guide = (h.ROOT / f"docs/fall-transfer{suffix}.md").read_text(encoding="utf-8")
            self.assertIn("10.5281/zenodo.24432867", guide)
            self.assertIn("AGPL-3.0", guide)
            self.assertIn("CC BY 4.0", guide)
            self.assertIn("Apache-2.0", guide)
            self.assertNotRegex(guide, r"%(URL|PHOTO|CODECHECK|AUTHOR|ENV|LICENSE)%")
            for view in ("paths", "phone", "coverage"):
                src = f"images/fall-transfer/{view}{suffix}.jpg"
                self.assertIn(src, guide)
                self.assertTrue((h.ROOT / "docs" / src).is_file())
            rows = [line for line in guide.splitlines()
                    if line.startswith("| [") and "#hRecord)" in line]
            self.assertEqual(len(rows), len(lib.VARIANTS))
            for line, panel in zip(rows, data["panels"], strict=True):
                href = re.search(r"\]\(([^)]+)\)", line)[1]
                params = parse_qs(urlsplit(href).query)
                self.assertEqual(params, dict(lang=[lang], model=[panel["model"]],
                                              step=[str(panel["step"])], input=[panel["input"]]))
                block = panel["groups"]["all"]
                a, b = (lib.metrics(block, name) for name in lib.RULES[:2])
                obs = block["inputs"]
                self.assertIn(f'| {obs["usable"]} / {obs["ticks"]} |', line)
                self.assertIn(f'| {a["tp"]} → {b["tp"]} | {a["fp"]} → {b["fp"]} |', line)
                self.assertTrue(line.endswith(f'{a["holdPos"] + a["holdNeg"]} → '
                                              f'{b["holdPos"] + b["holdNeg"]} |'))
