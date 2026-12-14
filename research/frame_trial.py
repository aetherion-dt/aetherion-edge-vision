"""Separate v4-derived pose-only test. No tuning or interpolation of missing frames."""
from collections import defaultdict,Counter
from statistics import median
import json,csv
from pathlib import Path
from compare_data import download

URL='https://huggingface.co/datasets/khoadole/CAUCAFall-17-keypoints/resolve/cd6b0673817d8ca3fec7d805fd1a08ab4656c5da/keypoints_raw.csv'
SHA='ec766ee3c8108bacc67ba0fa140f981c0738d71546bfadc54c70ca8209c50ae6'


def evaluate(groups,stride,mask):
    methods=['instant','persistent']
    metrics={method:Counter() for method in methods}
    delays={method:[] for method in methods}
    actions=defaultdict(Counter)
    for (_,action),sequence in groups.items():
        rows=sorted(sequence.items())
        start=rows[0][0]
        positives=[i for i,r in rows if int(r['is_fall'])]
        alert={method:None for method in methods}
        streak=0
        last=None
        for i,row in rows:
            if (i-start)%stride:
                continue
            if last is None or i-last!=stride:
                streak=0
            last=i
            points=[(float(row[s+'_'+j+'_x']),float(row[s+'_'+j+'_y']))
                    for j in ['Shoulder','Hip'] for s in ['Left','Right']]
            valid=(float(row['detection_score'])>=.3 and
                   all(0<x<720 and 0<y<480*(1-mask) for x,y in points))
            dx,dy=[abs(sum(p[k] for p in points[:2])-sum(p[k] for p in points[2:]))/2 for k in [0,1]]
            flat=valid and dx>dy and dx>480*.045
            streak=streak+1 if flat else 0
            y=int(row['is_fall'])
            for method,p in zip(methods,[flat,streak>=3]):
                c=metrics[method]
                c['frames']+=1
                if not valid:
                    c['held']+=1
                else:
                    c[('t' if p==bool(y) else 'f')+('p' if p else 'n')]+=1
                if p and alert[method] is None:
                    alert[method]=i
        for method in methods:
            c=metrics[method]
            a=alert[method]
            # One alarm budget per recording. An early alarm consumes the budget.
            if a in positives:
                c['eventTP']+=1
                delays[method].append(a-positives[0])
            else:
                if a is not None:
                    c['eventFP']+=1
                if positives:
                    c['eventFN']+=1
            actions[action]['clips_'+method]+=1
            actions[action]['alerts_'+method]+=int(a is not None)
    for method in methods:
        metrics[method]['medianIndexLag']=median(delays[method]) if delays[method] else None
    return dict(stride=stride,mask=mask,metrics=metrics,actions=actions)


if __name__=='__main__':
    path=download(URL,Path('work/frame-v4.csv'),SHA)
    groups=defaultdict(dict)
    with path.open() as f:
        for row in csv.DictReader(f):
            key=row['subject'],row['action']
            i=int(row['frame_idx'])
            assert i not in groups[key] and row['img_width']=='720' and row['img_height']=='480'
            groups[key][i]=row
    assert len(groups)==100 and sum(map(len,groups.values()))==19939
    report=[evaluate(groups,s,m) for s,m in [(1,0),(4,0),(1,.35),(4,.35)]]
    print(report[0]['metrics'])
    Path('outputs/frame-trial.json').write_text(json.dumps(report,indent=2)+'\n')
