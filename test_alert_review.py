"""Check the public reports without video decoding, weights or private caches."""
import json
from pathlib import Path
import struct
from unittest import TestCase

from quickstart import public_path
from research import alert_playback as playback
from research import paired_alerts as p
from research import playback_inputs as audit

ROOT = Path(__file__).resolve().parent
digest = p.study.source.digest


def get(name):
    return json.loads(public_path("/outputs/" + name + ".json").read_bytes())


class TimingRules(TestCase):
    def test_merge_once_and_clip_at_end(self):
        spans = [(0, 200), (800, 1000)]
        self.assertEqual(p.extend(spans, [], 1150, 400, False), [(0, 600), (800, 1150)])
        self.assertEqual(p.extend(spans, [], 1150, 600, False), [(0, 1150)])
        self.assertEqual(p.extend([], [], 300, 800, False), [])

    def test_bound_at_abstention_without_erasing_merged_gaps(self):
        spans = [(0, 600), (1400, 1600)]
        held = [(200, 400), (600, 800), (1800, 2000)]
        bounded = p.extend(spans, held, 2000, 400, True)
        self.assertEqual(bounded, [(0, 600), (1400, 1800)])
        self.assertEqual(p.overlap(bounded, held)-p.overlap(spans, held), 0)
        self.assertEqual(p.overlap(p.extend(spans, held, 2000, 400, False), held), 600)

    def test_start_is_half_open_independent_of_alignment(self):
        ref = (500, 1900)
        self.assertEqual([p.first_start(ref, [(t, t+200)]) for t in [499, 500, 1499, 1500, 1900]],
                         ["before", "withinSecond", "withinSecond", "later", "after"])
        self.assertEqual(p.first_start((0, 100), [(100, 200)]), "after")
        self.assertEqual(p.first_start(ref, []), "absent")
        self.assertEqual(p.miss_type(ref, [(0, 419)], .3), "short")
        self.assertEqual(p.miss_type(ref, [(0, 420)], .3), "other")
        self.assertEqual(p.miss_type(ref, [], .3), "noAlert")

    def test_observed_cases_with_no_alert(self):
        self.assertEqual(p.no_alert((0, 500), [0, 200], ["margin", "daily"]), "daily")
        self.assertEqual(p.no_alert((0, 200), [0, 200], ["margin", "daily"]), "margin")
        self.assertEqual(p.no_alert((0, 200), [0, 200], ["missing", "daily"]), "missing")
        self.assertEqual(p.no_alert((0, 200), [200], ["daily"]), "unsampled")

    def test_extension_can_also_lose_a_match(self):
        row = [((0, 400), {"base": ([(0, 200)], 0), "long": ([(0, 1600)], 0)})]
        result = p.timing_variant(row, .3, "long")
        self.assertEqual((result["lost"], result["tp"], result["p50MS"]), (1, 0, None))


class PairedData(TestCase):
    def test_pairs_and_controls_balance_against_frozen_reports(self):
        r = get("paired-alerts")
        original = p.verify()
        self.assertEqual(r["sources"], original["sources"])
        self.assertTrue(r["priorExposure"])
        self.assertEqual(r["plan"], digest(p.FILE))
        self.assertEqual(r["script"], digest(Path(p.__file__)))
        self.assertEqual(r["baseline"], digest(ROOT / "outputs/alert-study.json"))
        self.assertEqual(list(r["results"]), p.PLAN["settings"])
        checked = 0
        for cond, item in r["results"].items():
            for cutoff, cell in item["thresholds"].items():
                falls, daily, delays = (cell[k] for k in ("falls", "daily", "pairedDelay"))
                self.assertEqual(sum(falls.values()), 61)
                self.assertEqual(sum(daily.values()), 65)
                self.assertEqual(sum(cell["moreDailyAlerts"].values()), 65)
                self.assertEqual(sum(delays[k] for k in ("instantEarlier", "trendEarlier", "equal")),
                                 falls["both"])
                for method in p.METHODS:
                    base = original["results"][cond][cutoff][method]
                    self.assertEqual(falls["both"]+falls[method+"Only"], base["tp"])
                    self.assertEqual(daily["both"]+daily[method+"Only"], base["dailyWithAlarm"])
                    self.assertEqual(sum(cell["commonMisses"][method].values()), falls["neither"])
                    self.assertEqual(sum(cell["misses"][method].values()), base["fn"])
                    self.assertEqual(sum(item["timing"][method]["first"].values()), 61)
                    self.assertEqual(sum(item["timing"][method]["noAlert"].values()), base["noAlarm"])
                    variants = cell["controls"][method]
                    self.assertEqual(list(variants), [t["id"] for t in p.PLAN["tails"]])
                    for k in ("tp", "fp", "fn", "predictions", "dailyAlarms", "dailyWithAlarm",
                              "precision", "recall"):
                        self.assertEqual(variants["base"][k], base[k])
                    self.assertEqual(variants["bounded400"]["extraHeldMS"], 0)
                    self.assertLessEqual(variants["bounded400"]["alarmMS"],
                                         variants["plus400"]["alarmMS"])
                    for v in variants.values():
                        checked += 1
                        self.assertEqual(v["dailyWithAlarm"], base["dailyWithAlarm"])
                        self.assertEqual(v["tp"], base["tp"]+v["gained"]-v["lost"])
                        self.assertEqual(v["tp"]+v["fp"], v["predictions"])
                        self.assertEqual(v["tp"]+v["fn"], 61)
                        self.assertEqual(v["precision"], p.score.rate(v["tp"], v["predictions"]))
                        self.assertEqual(v["recall"], p.score.rate(v["tp"], 61))
                        self.assertGreaterEqual(v["dailyMS"], variants["base"]["dailyMS"])
                        self.assertLessEqual(v["extraHeldMS"], v["alarmMS"]-variants["base"]["alarmMS"])
        self.assertEqual(checked, 180)

    def test_primary_result(self):
        main = get("paired-alerts")["results"]["full"]
        cell = main["thresholds"]["0.3"]
        self.assertEqual(cell["falls"], dict(both=34, neither=27, instantOnly=0, trendOnly=0))
        self.assertEqual(cell["daily"], dict(both=16, neither=35, instantOnly=2, trendOnly=12))
        self.assertEqual(cell["commonMisses"]["trend"], dict(noAlert=7, short=17, other=3))
        self.assertEqual(cell["pairedDelay"]["medianMS"], 0)
        self.assertEqual(main["timing"]["trend"]["first"]["withinSecond"], 30)
        trend = cell["controls"]["trend"]
        self.assertEqual([(z["tp"], z["dailyMS"], z["dailyAlarms"]) for z in
                          [trend["base"], trend["plus800"]]], [(34, 95800, 55), (45, 129000, 40)])
        self.assertFalse(set(cell).intersection({"clip", "poses", "frames", "records", "samples"}))


class PublicPlayback(TestCase):
    def test_annotated_public_files_and_face_free_diagrams(self):
        data = get("alert-playback")
        self.assertEqual(data["script"], digest(Path(playback.__file__)))
        self.assertEqual(data["plan"], digest(playback.PLAN_FILE))
        self.assertEqual(data["poseModel"], p.study.actions.PLAN["inputs"]["weightsSHA256"])
        self.assertEqual(data["settings"], p.study.actions.PLAN["conditions"])
        self.assertEqual(list(data["clips"]), playback.PLAN["clips"])
        manifest = json.loads(public_path("/media/provenance.json").read_bytes())
        expected = {"forward": [2500, 6000], "backward": [2500, 8000], "fall": [1800, 5000]}
        self.assertEqual(digest(public_path("/media/provenance.json")), playback.PLAN["ledgerSHA256"])
        for k, item in data["clips"].items():
            self.assertEqual(set(item), {"status", "reference", "frames", "sha256", "conditions",
                                         "pixelSHA256", "resizedSHA256", "diagramSHA256"})
            self.assertEqual(item["sha256"], digest(public_path(f"/media/{k}.mp4")))
            self.assertEqual(item["frames"], manifest["clips"][k]["frames"])
            self.assertEqual(item["reference"], expected.get(k))
            status = "fall" if k in expected else "missing" if k == "seated" else "daily"
            self.assertEqual(item["status"], status)
            sprite = public_path(f"/media/alert-pose-{k}.png")
            self.assertEqual(digest(sprite), item["diagramSHA256"])
            tile, height, columns = data["tile"]
            n = (item["frames"]+3)//4
            self.assertEqual(struct.unpack(">II", sprite.read_bytes()[16:24]),
                             (tile*columns, height*2*((n+columns-1)//columns)))
        self.assertIsNone(public_path("/work/alert-labels/v2.1.json"))
        self.assertIsNone(public_path("/media/alert-pose-secret.png"))

    def test_every_alert_on_the_published_grid(self):
        report = get("alert-playback")
        total = 0
        for clip in report["clips"].values():
            end = clip["frames"] * 50
            self.assertEqual(list(clip["conditions"]), p.PLAN["settings"])
            for spec in report["settings"]:
                sample = clip["conditions"][spec["name"]]
                self.assertEqual(set(sample), {"quality", "instant", "trend"})
                step = spec["stride"]*200
                ticks = list(range(spec["phase"]*200, end, step))
                self.assertEqual(len(sample["quality"]), len(ticks))
                for method in p.METHODS:
                    stream = sample[method]
                    self.assertEqual(set(stream), {"decisions", "alerts"})
                    statuses = [report["codes"][x] for x in stream["decisions"]]
                    self.assertEqual([i == "missing" for i in statuses],
                                     [i != "ok" for i in sample["quality"]])
                    spans = p.score.merge(ticks, statuses, step, end)
                    self.assertEqual([list(v) for v in spans], stream["alerts"])
                    total += len(statuses)
        self.assertEqual(total, 1608)
        self.assertEqual(report["clips"]["backward"]["conditions"]["full"]["trend"]["alerts"],
                         [[3800, 6200]])

    def test_input_reproduction_report(self):
        r = get("playback-inputs")
        self.assertEqual(r["playback"], digest(public_path("/outputs/alert-playback.json")))
        self.assertEqual(r["script"], digest(Path(audit.__file__)))
        self.assertEqual((r["frames"], r["decisions"], r["timelines"]), (201, 1608, 72))
        paths = list(r["measurements"].values())
        self.assertEqual([x["decisions"] for x in paths], [27, 4, 0])
        self.assertEqual([x["timelines"] for x in paths], [4, 1, 0])
        self.assertEqual([x["different"]["bgr"] for x in paths], [201, 0, 0])
        self.assertEqual([x["different"]["resized"] for x in paths], [201, 201, 0])
        self.assertEqual(paths[-1]["vsShipped"], [dict(decisions=0, timelines=0)]*2)
        self.assertFalse(any(paths[-1]["different"].values()))
