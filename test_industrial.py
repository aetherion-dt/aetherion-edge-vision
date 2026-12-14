import hashlib, json, unittest
from pathlib import Path
from quickstart import public_path

def load(name):
    return json.loads(Path(name).read_text())

class IndustrialTests(unittest.TestCase):
    def test_sources(self):
        items=load('media/industrial.json')
        self.assertEqual(set(items),{'mdina','antenna','warehouse'})
        for name,clip in items.items():
            source=public_path('/media/'+name+'.mp4')
            self.assertEqual(hashlib.sha256(source.read_bytes()).hexdigest(),clip['sha256'])
            self.assertTrue(public_path('/media/'+name+'.jpg').is_file())
            for locale in ('','.ko','.ja'):
                self.assertIn(clip['source'],Path(f'media/SOURCES{locale}.md').read_text())

    def test_selected_points(self):
        labels=load('research/industrial-truth.json')
        scores=load('research/industrial-scores.json')
        self.assertEqual(len(scores),9)
        self.assertEqual({(r['clip'],r['frame']) for r in scores},
                         {(k,i) for k in labels['clips'] for i in labels['frames']})
        for r in scores:
            i=labels['frames'].index(r['frame'])
            points=labels['clips'][r['clip']]['heads']
            for option in ['matched','two','six']:
                self.assertEqual(len(r[option]),len(points[i]) if points else 0)

    def test_causal(self):
        for f in ['visual-prompts.json','visual-worker.js','visual-live.js']:
            self.assertTrue(public_path('/'+f).is_file())
        prompts=load('visual-prompts.json')
        self.assertEqual(len(prompts['vectors']),5)
        for v in prompts['vectors']:
            self.assertEqual(len(v),768)
            self.assertAlmostEqual(sum(x*x for x in v),1,places=5)
        for clip in load('research/causal-results.json').values():
            matches=[r for r in clip['rows'] if r['margin']>0 and r['tcn']>=.5]
            self.assertEqual(len(matches),clip['both'])
            self.assertEqual(matches[0]['frame']/20 if matches else None,clip['firstPair'])
