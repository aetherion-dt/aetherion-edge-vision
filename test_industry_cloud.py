"""Run with python3 -B -m unittest test_industry_cloud.
Set MPLOG_ROOT to verify the packed results against the original scans too.
The halves, floor residuals and camera reprojection share a source and are
not independent ground truth. No tracking identities or safe passage inferred.
"""
import base64
import json
import os
from pathlib import Path
import subprocess
import unittest

import numpy as np

from research.industry_cloud import bands, level

ROOT = Path(__file__).resolve().parent
FILES = [ROOT / "media" / "industry" / f"cloud{i}.json" for i in (1,5)]


class Cloud(unittest.TestCase):
    def test_slab_edges_and_height(self):
        xyz = np.array([[1,.5,.12],[1,-1,1.8],[2,.2,.5],[3,.1,.11],
                        [4,-.3,1.81],[5,.1,.3],[3,-.6,0]])
        rows = bands(xyz, np.array([4,4,4,4,4,4,1]))
        self.assertEqual(rows[0]["left"]["cm"],50)
        self.assertEqual(rows[0]["right"]["cm"],100)
        self.assertEqual(rows[1]["left"]["cm"],20)
        self.assertIsNone(rows[1]["right"])
        self.assertIsNone(rows[2]["left"])
        self.assertEqual(rows[2]["floorHits"],1)
        self.assertIsNone(rows[3]["right"])
        self.assertIsNone(rows[3]["left"])

    def test_assets(self):
        self.assertLess(sum(f.stat().st_size for f in FILES),1800000)
        for path in FILES:
            data=json.loads(path.read_text())
            self.assertEqual([r["frame"] for r in data["frames"]],list(range(70,121,10)))
            for r in data["frames"]:
                self.assertEqual(len(base64.b64decode(r["cloud"],validate=True)),14400*7)
                self.assertLess(r["floorRmsCm"],1)
                self.assertEqual(len(r["bands"]),4)
                self.assertEqual([b["floorHits"] for b in r["bands"][:2]],[0,0])
                for i,row in enumerate(r["bands"],1):
                    for key,sign in (("left",1),("right",-1)):
                        hit=row[key]
                        if not hit:
                            continue
                        x,y,h=hit["point"]
                        self.assertTrue(i<=x<=i+1 and .12<=h<=1.8)
                        self.assertAlmostEqual(sign*y*100,hit["cm"],delta=.011)
        data=json.loads(FILES[0].read_text())
        first=data["frames"][0]
        x,y,h=first["bands"][3]["left"]["point"]
        z=h+np.dot(first["plane"],[x,y,1])
        u,v,d=np.array(data["camera"]) @ [x,y,z,1]
        np.testing.assert_allclose([u/d,v/d],[645,466],atol=4)

    @unittest.skipUnless(os.getenv("MPLOG_ROOT"),"Raw scans not supplied")
    def test_raw(self):
        for path in FILES:
            data=json.loads(path.read_text())
            for frame in data["frames"]:
                src=Path(os.environ["MPLOG_ROOT"])/str(data["warehouse"])/str(frame["frame"])
                raw=np.load(src/"scan.npy",allow_pickle=False)
                xyz,plane,_=level(raw)
                np.testing.assert_allclose(plane,frame["plane"],atol=1e-7)
                # Compare every stored boundary with full-resolution extrema.
                x,y,z=xyz.T
                for i,row in enumerate(frame["bands"],1):
                    slab=(x>=i)&(x<i+1)&(z>=.12)&(z<=1.8)
                    for key,sign in (("left",1),("right",-1)):
                        side=y*sign
                        values=side[slab&(side>=0)&(side<=6)]
                        if values.size:
                            self.assertAlmostEqual(row[key]["cm"],100*values.min(),delta=.006)
                        else:
                            self.assertIsNone(row[key])

    def test_decisions(self):
        subprocess.run(["node","--input-type=module","-e", """
import { assessCloud as check } from './industry-cloud.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [a,b]=[1,5].map(site=>JSON.parse(readFileSync('media/industry/cloud'+site+'.json')).frames);
const states=rows=>rows.map(f=>check(f,120,10).state);
assert.deepEqual(states(a),['blocked','fits','blocked','blocked','uncertain','fits']);
assert.deepEqual(states(b),[...Array(5).fill('unknown'),'blocked']);
const first=check(a[0],120,10);
assert.equal(first.widthCm,115);
assert.equal(first.offsetCm,-18);
assert.equal(first.deficitCm,13);
for(const row of first.bands){
  assert.ok(row.leftCm-first.offsetCm>=75);
  assert.ok(row.rightCm+first.offsetCm>=75);
}
assert.equal(check(b[5],120,10).target.label,11);
assert.equal(check(b[5],120,10).offsetCm,null);
assert.equal(check(b[5],120,10).widthCm,null);
assert.equal(check(b[0],120,10).widthCm,null);
assert.equal(check(a[0],-1,10).state,'unknown');
assert.equal(check(a[0],500,10).offsetCm,null);
assert.equal(check(a[0],100,10).state,'uncertain');
assert.equal(check(a[0],80,10).state,'fits');
"""],cwd=ROOT,check=True)


if __name__ == "__main__":
    unittest.main()
