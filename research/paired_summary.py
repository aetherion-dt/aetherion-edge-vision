"""Image-level paired bootstrap for vehicle F1. Descriptive, not an official COCO score."""
import json
from pathlib import Path
import numpy as np

def summarize(rows, cut):
    counts = np.array([[[r.get(k,0) for k in ('tp','fp','fn')] for r in row['scores'][cut]] for row in rows])
    if counts.shape != (200,3,3):
        raise ValueError('Run model_duel.py and tile_check.py first')
    rng = np.random.default_rng(42)
    scores = []
    for _ in range(2000):
        idx = np.r_[rng.integers(0,150,150),rng.integers(150,200,50)]
        tp,fp,fn = counts[idx].sum(0).T
        scores.append(200*tp/(2*tp+fp+fn))
    delta = np.array(scores)[:,1:]-np.array(scores)[:,0:1]
    return np.percentile(delta,[2.5,97.5],axis=0).T.round(2).tolist()


if __name__ == '__main__':
    file = Path('outputs/model-duel.json')
    results = json.loads(file.read_text())
    rows = json.loads(Path('outputs/vehicle-pairs.json').read_text())
    results['intervals'] = [summarize(rows,i) for i in range(len(results['thresholds']))]
    file.write_text(json.dumps(results,separators=(',',':'))+'\n')
    print(results['intervals'][2])
