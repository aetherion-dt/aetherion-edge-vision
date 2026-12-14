import json
import unittest
from pathlib import Path


def load(name):
    return json.loads(Path(name).read_bytes())


class TrialTests(unittest.TestCase):
    def test_contract(self):
        public = load('public-files.json')
        for name in ('frame', 'temporal', 'scale'):
            self.assertIn('outputs/'+name+'-trial.json',public)
        self.assertIn('trials.js',public)
        self.assertIn(load('browser-models.json')['scale'][1],Path('research/scale_trial.py').read_text())

    def test_temporal(self):
        data = load('outputs/temporal-trial.json')
        inventory = data['inventory']
        self.assertEqual(len({a for a,_,_ in inventory}),160)
        self.assertEqual(sum(n for _,n,_ in inventory),6487)
        train=set(data['trajectoryModel']['trainingSHA256'])
        self.assertEqual(len(train),48)
        for item,desc in zip(inventory,load('outputs/catalogue.json')['items']):
            if desc['path'].startswith('Subject 4/'):
                self.assertNotIn(item[0],train)
        other={r['sha256'] for r in load('research/cauca5.json')}
        self.assertEqual(len(other),100)
        self.assertFalse(train & other)
        for group,n in [('s4',37),('extension',13),('external',100),('four',40)]:
            rows=data['results'][group]
            self.assertEqual(len(rows),4)
            for condition in rows:
                for method in ('instant','temporal','trajectory'):
                    self.assertEqual(sum(condition[method].values()),n)
        self.assertEqual(data['results']['external'][0]['trajectory']['tp'],44)

    def test_detection(self):
        report=load('outputs/scale-trial.json')
        self.assertEqual(len(set(r[0] for r in report['rows'])),300)
        for i,s in enumerate(report['summary']):
            for j,k in enumerate(['tp','fp','fn','small','miss']):
                self.assertEqual(sum(row[2][i][0][j] for row in report['rows']),s[k])
            self.assertEqual(s['small']+s['miss'],764)

    def test_events(self):
        rows=load('outputs/frame-trial.json')
        self.assertEqual(rows[0]['metrics']['instant']['frames'],19939)
        for row in rows:
            for m in row['metrics'].values():
                self.assertEqual(m['eventTP']+m['eventFN'],50)
                self.assertEqual(sum(m.get(k,0) for k in ['tn','tp','fn','fp','held']),m['frames'])
