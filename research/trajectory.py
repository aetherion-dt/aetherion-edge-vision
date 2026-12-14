"""Exploratory offline fall screening. Fit a regularized linear clip classifier on 48 clips.
No event timing claims. Leave missing joints unknown. Never bridge a long pose gap.
"""
from pathlib import Path
import json
import numpy as np

NAMES=['trunk_tilt_p90','trunk_tilt_last','shoulder_drop','hip_drop',
       'shoulder_speed','hip_speed','ankle_height_last','knee_height_last',
       'knee_height_change','ankle_height_change','low_trunk_fraction']


def features(row,step,mask):
    valid=[]
    for j,p in enumerate(row['samples']):
        if j%step or not p:
            continue
        def mean(indices):
            v=[(p[i][0]*16/9,p[i][1]) for i in indices if p[i][2]>=.3 and p[i][1]<1-mask]
            return np.mean(v,axis=0) if v else np.full(2,np.nan)
        if any(p[k][2]<.3 or p[k][1]>=1-mask for k in (0,1,6,7)):
            continue
        sh,hip,knee,foot=[mean(pair) for pair in [(0,1),(6,7),(8,9),(10,11)]]
        size=float(np.linalg.norm(sh-hip))
        if size<.025:
            continue
        valid.append([j/5,size,abs(sh[0]-hip[0])/size,sh[1],hip[1],foot[1]-sh[1],knee[1]-sh[1]])
    if len(valid)<3:
        return None
    a=np.array(valid)
    scale=np.percentile(a[:,1],75)
    a[:,3:]/=scale
    def mid(x):
        return float(np.median(x[np.isfinite(x)])) if np.isfinite(x).any() else np.nan
    def speed(k):
        return max([0]+[(r[k]-q[k])/(r[0]-q[0]) for i,r in enumerate(a)
                        for q in a[:i] if .39<=r[0]-q[0]<=.81])
    length=max(2,len(a)//4)
    def change(k):
        return mid(a[-length:,k])-mid(a[:length,k])
    return np.array([np.percentile(a[:,2],90),mid(a[-length:,2]),change(3),change(4),
                     speed(3),speed(4),mid(a[-length:,5]),mid(a[-length:,6]),
                     change(6),change(5),np.mean(a[:,2]>.7071)])


def fit(rows):
    pairs=[(features(r,1,0),r['label']) for r in rows]
    x,y=map(np.array,zip(*[(f,y) for f,y in pairs if f is not None]))
    center=np.nanmean(x,axis=0)
    scale=np.maximum(np.nanstd(x,axis=0),.01)
    x=np.nan_to_num((x-center)/scale).clip(-3,3)
    w=np.zeros(x.shape[1])
    for _ in range(500):
        p=1/(1+np.exp(-x@w))
        w-=.1*(x.T@(p-y)/len(y)+.1*w)
    return dict(features=NAMES,mean=center.tolist(),std=scale.tolist(),weights=w.tolist(),
                trainingCount=len(y),trainingSHA256=[r['sha256'] for r in rows])


if __name__=='__main__':
    rows=[json.loads(Path(f'work/six/{s}-{k}-{n:02}.json').read_bytes())
          for s in range(1,4) for k in ('ADL','Fall') for n in range(1,9)]
    assert len({r['sha256'] for r in rows})==48 and all(r['subject']<4 for r in rows)
    head=fit(rows)
    report=json.loads(Path('outputs/temporal-trial.json').read_bytes())
    cases=[json.loads(p.read_bytes()) for p in sorted(Path('work/six').glob('4-*-??.json'))]
    external=[dict(json.loads(Path(f"work/cauca5/{r['sha256']}.json").read_bytes()),**r)
              for r in json.loads(Path('research/cauca5.json').read_bytes())]
    groups=dict(s4=cases,extension=[r for r in cases if int(r['id'][-2:])>12],external=external,
                four=[r for r in external if r['action'] in ['Fall backwards','Kneel','Sit down','Pick up object']])
    for name,group in groups.items():
        assert not set(head['trainingSHA256']).intersection(r['sha256'] for r in group)
        for condition in report['results'][name]:
            a=dict(tp=0,tn=0,fp=0,fn=0,holdPos=0,holdNeg=0)
            for row in group:
                f=features(row,condition['step'],condition['mask'])
                y=row['label']
                if f is None:
                    a['holdPos' if y else 'holdNeg']+=1
                    continue
                x=np.nan_to_num((f-head['mean'])/head['std']).clip(-3,3)
                pred=x@head['weights']>=0
                a[('t' if pred==y else 'f')+('p' if pred else 'n')]+=1
            condition['trajectory']=a
        print(name,report['results'][name][0]['trajectory'])
    report['trajectoryModel']=head
    Path('outputs/temporal-trial.json').write_text(json.dumps(report)+'\n')
