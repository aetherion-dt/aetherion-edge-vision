"""Paired FP32 CPU evaluation. Run at repository root after compare_data.py."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
from time import perf_counter

import cv2
import numpy as np
import onnxruntime as ort

from compare_data import CACHE, LABELS, dataset, download, photo
from detect import Detector

MODELS = json.loads(Path('browser-models.json').read_text())
TASKS = {'vehicle': (['vehicle','newcar'],['berlin','night','junction']),
         'ppe': (['ppe','newppe'],['site','helmet'])}
# One reference point on the foreground head or hardhat every 10 frames, 960x540.
POINTS = {
    'site': [(408,19),(420,60),(443,92),(438,54),(432,40),(442,42),
             (465,111),(458,80),(429,36),(438,54),(439,33)],
    'helmet': [(560,89),(555,89),(547,89),(540,88),(531,88),(535,86),
               (537,91),(554,94),(555,90),(539,89),(554,95),(550,92),
               (544,83),(536,89),(543,93),(542,90)]
}
ALIASES = {'Hardhat':'helmet','NO-Hardhat':'no-helmet'}


def iou(a,b):
    x,y,r,d = a
    u,v,s,t = b
    inter = max(0,min(r,s)-max(x,u))*max(0,min(d,t)-max(y,v))
    return inter / max((r-x)*(d-y)+(s-u)*(t-v)-inter,1e-12)


def match(truth, pred, cutoff):
    remaining = list(truth)
    count = Counter()
    for label,score,*rect in sorted(pred,key=lambda z:-z[1]):
        if score < cutoff:
            continue
        best = max((iou(rect,gt),i) for i,(name,gt) in enumerate(remaining)
                   if name==label) if any(name==label for name,_ in remaining) else (0,None)
        if best[0]>=.5:
            remaining.pop(best[1])
            count['tp']+=1
        else:
            count['fp']+=1
    count['fn']+=len(remaining)
    return count


def classify(point, boxes, cutoff):
    x,y = point
    hits = [(score,label) for label,score,l,t,r,b in boxes
            if score>=cutoff and l*960<=x<=r*960 and t*540<=y<=b*540]
    return max(hits)[1] if hits else 'miss'


def run_pair(models, image, n):
    out = [None,None]
    for i in [n%2,1-n%2]:
        before = perf_counter()
        boxes = models[i](image)
        ms = (perf_counter()-before)*1000
        for box in boxes:
            box[0] = ALIASES.get(box[0],box[0])
        out[i] = dict(ms=round(ms,3),boxes=boxes)
    return out


def evaluate(models):
    raw = []
    for n,entry in enumerate(dataset()):
        im,anns = entry
        path = photo(entry)
        image = cv2.imread(str(path))
        w,h = im['width'],im['height']
        assert image.shape[:2]==(h,w)
        truth = []
        for a in anns:
            x,y,bw,bh = a['bbox']
            truth.append((LABELS[a['category_id']],[x/w,y/h,(x+bw)/w,(y+bh)/h]))
        preds = run_pair(models,image,n)
        raw.append(dict(id=im['id'],sha256=sha256(path.read_bytes()).hexdigest(),
                        scores=[[dict(match(truth,p['boxes'],c)) for p in preds] for c in CUTS]))
    return raw


CUTS = [.15,.25,.35,.45,.55,.65,.75,.85]


def main():
    result = dict(thresholds=CUTS,clips={},sizes={},runtime=ort.__version__)
    for task,(keys,clips) in TASKS.items():
        models = []
        for k in keys:
            url,digest = MODELS[k]
            file = download("https://huggingface.co/"+url,CACHE/(k+".onnx"),digest)
            result['sizes'][k] = file.stat().st_size
            ids = [2,3,5,7] if task=='vehicle' else ([0,2] if k=='ppe' else [0,1])
            models.append(Detector(file,ids,.1))
        for clip in clips:
            video = cv2.VideoCapture('media/'+clip+'.mp4')
            assert video.isOpened() and video.get(cv2.CAP_PROP_FPS)==20
            rows = []
            index = 0
            while video.grab():
                if index%4==0 or (clip in POINTS and index%10==0):
                    ok,image = video.retrieve()
                    assert ok
                    if not rows:
                        for i in range(4):
                            run_pair(models,image,i)
                    pair = run_pair(models,image,len(rows))
                    row = dict(frame=index,pair=pair)
                    if clip in POINTS and index%10==0:
                        row['point'] = POINTS[clip][index//10]
                    rows.append(row)
                index+=1
            video.release()
            assert len(rows)>0
            result['clips'][clip] = dict(task=task,models=keys,frames=rows)
            print(clip, len(rows),flush=True)
        if task=='vehicle':
            raw = evaluate(models)
            Path('outputs/vehicle-pairs.json').write_text(json.dumps(raw,separators=(',',':'))+'\n')
            result['coco'] = [[dict(sum((Counter(r['scores'][j][i]) for r in raw),Counter()))
                               for i in range(2)] for j in range(len(CUTS))]
    Path('outputs/model-duel.json').write_text(json.dumps(result,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
