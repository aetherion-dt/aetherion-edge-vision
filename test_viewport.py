"""Matched viewport tests, with failure cases kept separate from the observations."""
from copy import deepcopy
from unittest import TestCase
from research import verify_viewport as study


class Viewport(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.runs = study.read(study.TRACES)

    def test_all_conditions_and_ui_data(self):
        study.verify_plan()
        report = study.read(study.REPORT)
        self.assertEqual(study.derive(study.TRACES), study.REPORT.read_bytes())
        study.verify_web(report)
        self.assertEqual([report[k] for k in ("sessions","blocks","blockMS","measuredSources")],
                         [6,18,30000,46])
        totals=report["totals"]
        self.assertEqual(totals["checks"],totals["updates"])
        self.assertEqual(totals["comparisons"],24)
        self.assertEqual(len(report["channels"]),4)
        for channel in report["channels"]:
            self.assertEqual(len(channel["sessions"]),6)
            self.assertEqual(channel["larger"]+channel["smaller"]+channel["tied"],6)

    def test_roles_and_median_of_paired_differences(self):
        self.assertEqual(study.role("top",2),"visible")
        self.assertEqual(study.role("top",3),"outside")
        self.assertEqual(study.role("bottom",1),"outside")
        self.assertEqual(study.role("all",4),"all")
        self.assertEqual(study.middle([0,1,None,2,3]),1.5)
        self.assertIsNone(study.middle([None]))
        self.assertIsNone(study.subtract(8,None))

        def block(us):
            v=dict(absoluteUS=us,paired=1,updates=1,unavailable=0,outside25=0,domUS=42)
            return dict(channels=[v]*4)

        # Deliberately different order statistics. Subtracting the two group
        # medians gives 20. The three correct paired changes have median 10.
        groups=[{"top":block(a),"bottom":block(b),"all":block(0)}
                for a,b in [(10,20),(20,70),(40,40)]]
        data=study.by_channel(groups,1)
        self.assertEqual(data["medianPairedDifferenceUS"],10)
        self.assertEqual((data["larger"],data["tied"]),(2,1))

    def test_incorrect_visibility_or_scroll_order(self):
        for key,value in [("condition","bottom"),("visibility",[0,0,1,1]),("checks",0),
                          ("geometryErrors",1),("checks",True),("other",[])]:
            r=deepcopy(self.runs["sessions"][0])
            r["blocks"][0][key]=value
            with self.subTest(change=key), self.assertRaises(ValueError):
                study.verify_session(r,1)

    def test_incomplete_cleanup_or_stale_frames(self):
        for key,value in [("hidden",1),("wrong",1),("stale",1),("cleared",False),("slot",2),
                          ("blocks",[])]:
            r={**self.runs["sessions"][0],key:value}
            with self.subTest(change=key), self.assertRaises(ValueError):
                study.verify_session(r,1)
        r=deepcopy(self.runs["sessions"][0])
        rows = r["blocks"][1]["rows"]
        channel, first = rows[0][:2]
        for row in rows:
            if row[0] == channel and row[1] == first:
                row[1] = 0
        with self.assertRaisesRegex(ValueError, "Older channel segment"):
            study.verify_session(r,1)
        r=deepcopy(self.runs["sessions"][0])
        r["blocks"][0]["rows"][-1][-2]=30000000
        with self.assertRaisesRegex(ValueError, "observation window"):
            study.verify_session(r,1)
