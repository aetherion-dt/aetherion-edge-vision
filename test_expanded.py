import json,unittest
from pathlib import Path
from quickstart import public_path


def read(path):
    return json.loads(Path(path).read_text())


class ExpandedTests(unittest.TestCase):
    def test_people_and_rooms(self):
        db=read('expanded-report.json')
        self.assertEqual((len(db['train']),len(db['test'])),(48,24))
        for field in ['subject','room','sha256']:
            self.assertTrue({r[field] for r in db['train']}.isdisjoint(r[field] for r in db['test']))
        self.assertEqual(set(read('research/visual24.json')),{r['id'] for r in db['test']})

    def test_fusion(self):
        db=read('expanded-report.json')
        for method,counts in db['summary']['paired24'].items():
            self.assertEqual(sum(counts.values()),24)
            for y,k in [(0,'fp'),(1,'tp')]:
                self.assertEqual(counts[k],sum(r['y']==y and r[method] is True for r in db['rows']))
        self.assertTrue(all(not r['aligned'] or r['expanded'] for r in db['rows']))

    def test_synthetic(self):
        data=read('research/synthetic80.json')
        self.assertEqual(len(data['rows']),80)
        for k,name in enumerate(['lying','standing']):
            n=sum(r['truth'].count(k) for r in data['rows'])
            self.assertEqual(n,data['summary'][name][0])
            self.assertEqual(sum(j==k for r in data['rows'] for j,v in r['matches']),data['summary'][name][1])

    def test_assets(self):
        for f in ['expanded-head.json','expanded-report.json']:
            self.assertTrue(public_path('/'+f).is_file())
        self.assertEqual(len(read('expanded-head.json')['layers']),4)
        self.assertEqual(len(read('browser-models.json')['smoke'][1]),64)
        self.assertEqual(len(read('research/smoke-probe.json')['clips']),9)
