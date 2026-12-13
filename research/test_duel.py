"""Check the published counts independently of inference."""
import json
from pathlib import Path
import unittest
from model_duel import classify, match

class Comparison(unittest.TestCase):
    def test_matching(self):
        truth = [('car',[0,0,1,1])]
        pred = [['car',.35,0,0,1,1],['car',.6,0,0,.5,1],['bus',.9,0,0,1,1]]
        self.assertEqual(match(truth,pred,.35), {'tp':1,'fp':2,'fn':0})
        self.assertEqual(match(truth,pred,.8), {'fn':1,'fp':1})
        self.assertEqual(classify([480,270],pred,.35), 'bus')
        self.assertEqual(classify([480,270],pred,.99), 'miss')

    def test_counts(self):
        report = json.loads(Path('outputs/model-duel.json').read_text())
        for source,field,n,truth in [('person','people',191,493),('vehicle','coco',200,534)]:
            rows = json.loads(Path('outputs/'+source+'-pairs.json').read_text())
            self.assertEqual(len({r['id'] for r in rows}), n)
            for j in range(len(report['thresholds'])):
                for i in range(3):
                    total = {k:sum(r['scores'][j][i].get(k,0) for r in rows) for k in ('tp','fp','fn')}
                    self.assertEqual(total, {k:report[field][j][i].get(k,0) for k in total})
                    self.assertEqual(total['tp']+total['fn'], truth)

if __name__=='__main__':
    unittest.main()
