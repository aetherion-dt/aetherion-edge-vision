"""Synthetic and recorded arithmetic checks for one-second consistency."""
from copy import deepcopy
from fractions import Fraction
import json
from unittest import TestCase

from research import second_trial as trial, verify_seconds as verify


class SyntheticSeconds(TestCase):
    def test_selection_is_earlier_on_ties(self):
        values = trial.pick(
            [2*t for t in range(19450) if t not in (18000,)], Fraction(1,200))
        self.assertEqual(values[0],[17999,35998,-10000])
        self.assertEqual(values[1],[18019,36040,0])
        self.assertEqual(len(values),71)

    def test_frame_order_tolerance_and_gaps(self):
        with self.assertRaises(ValueError):
            trial.pick(list(range(195)), Fraction(1,1))
        with self.assertRaises(ValueError):
            trial.pick(list(range(19400))+[1], Fraction(1,100))
        with self.assertRaisesRegex(ValueError,"tolerance"):
            trial.pick([n for n in range(19500) if abs(n-18420)>7], Fraction(1,100))

    def test_assignment_compares_all_boxes_before_subset(self):
        refs=[(True,[0,0,40,40]),(False,[100,100,150,180])]
        detections=[[.35,0,0,40,40],[.4,100,100,150,180],[.2,0,0,40,40],[.91,900,500,980,595]]
        fixed=dict(other=[0,1]+[0]*14, small=[0,1]+[0]*14, unverified=[1]*4)
        self.assertEqual(trial.align(refs,detections,fixed,0),{0:0,1:1})
        fixed["unverified"][0]=0
        with self.assertRaisesRegex(ValueError,"unverified"):
            trial.align(refs,detections,fixed,0)

    def test_timebase_and_endpoints(self):
        stamps=[9000+10*i for i in range(5000)]
        times=trial.pick(stamps,Fraction(1,200))
        data=dict(timing=times,bgrSHA256=['e'*64]*71)
        meta=dict(timeBase="1/200",firstPTS=9000,frameCount=5000,
                  frames=[dict(index=i,pts=t,errorUS=e,bgrSHA256='e'*64) for i,t,e in times[::5]])
        verify.clock(data,meta)
        data["timing"][54][2]=300
        with self.assertRaisesRegex(ValueError,"tolerance"):
            verify.clock(data,meta)
        data["timing"][54][2]=0
        data["bgrSHA256"][55]="a"*64
        with self.assertRaisesRegex(ValueError,"Endpoint"):
            verify.clock(data,meta)

    def test_no_reverse_addition(self):
        cube=[[[2,1,0,0,1,0] for _ in range(5)]for _ in range(5)]
        cube[3][3]=[2,1,1,0,0,0]
        cube[3][4]=[2,1,0,0,1,1]
        verify.valid_for_window(cube,2)
        cube[3][4]=[2,1,0,1,0,0]
        with self.assertRaisesRegex(ValueError,"reverse"):
            verify.valid_for_window(cube,2)

    def test_resets_mandatory_and_endpoints_fixed(self):
        empty=[[[0]*6 for _ in range(5)]for _ in range(5)]
        verify.valid_for_window(empty,0)
        cube=[[[1,1,0,0,1,0] for _ in range(5)]for _ in range(5)]
        verify.valid_for_window(cube,1)
        for miss,mode in [(4,3),(3,1),(2,0),(1,0)]:
            v=deepcopy(cube)
            v[miss][mode]=[1,1,1,0,0,0]
            with self.assertRaisesRegex(ValueError,"reset"):
                verify.valid_for_window(v,1)
        cube[0][1]=[1,0,0,0,0,0]
        with self.assertRaisesRegex(ValueError,"denominator"):
            verify.valid_for_window(cube,1)


class PublishedSeconds(TestCase):
    def test_full_report(self):
        data=verify.derive()
        self.assertEqual(verify.REPORT.read_bytes(),verify.encoded(data))
        self.assertEqual((data["ticks"],data["calls"],len(data["rows"])),(71,2130,450))
        self.assertEqual(sum(len(x["windows"]) for x in data["rows"]),6300)
        self.assertEqual(data["primary"],json.loads(trial.SPEC.read_bytes())["primary"])
        for row in data["rows"]:
            self.assertEqual(row["reference"],32 if row["camera"]==17 else 29)
            self.assertEqual(row["paired"],row["reference"]-row["missing"])
            if row["gapMS"]==1000:
                self.assertEqual(row["retained"]+row["elsewhere"],0)

    def test_malformed_logs(self):
        sample=json.loads(verify.RAW.read_bytes())
        sample["cameras"][0]["series"][0]["windows"][1][1][1][2]+=10
        with self.assertRaises(ValueError):
            verify.inspect(sample)
