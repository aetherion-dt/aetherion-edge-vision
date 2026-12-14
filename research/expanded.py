"""Train on GMDCSA subjects 1–3 only. Never tune thresholds on subject 4."""
from locked import ROOT,fit,tensor,manifest,torch,ort,np,json,Path,sha
torch.set_num_threads(1)
def load(people,n):
    rows=[]
    for s in people:
        for kind in ['ADL','Fall']:
            for i in range(1,n+1):
                name=f'{s}-{kind}-{i:02}'
                row=json.loads((ROOT/(name+'.json')).read_text())
                assert row['id']==name and row['subject']==s and row['label']==int(kind=='Fall')
                rows.append(row)
    return rows
train=load([1,2,3],8)
test=load([4],12)
assert len(set(r['sha256'] for r in train+test))==72
assert not {r['room'] for r in train}&{r['room'] for r in test}
net=fit(train,'gap')
layers=[]
for i,d in zip([1,4,7,9],[1,2,4,1]):
    layer=net.net[i]
    layers.append(dict(d=d,shape=list(layer.weight.shape),w=layer.weight.detach().flatten().tolist(),b=layer.bias.detach().tolist()))
Path('expanded-head.json').write_text(json.dumps(dict(license='CC BY 4.0',source='Alam et al. GMDCSA-24 v2.0 https://zenodo.org/records/12921216',layers=layers),separators=(',',':'))+'\n')
ref=ROOT/'gap.onnx'
assert sha(ref.read_bytes())==json.loads(Path('outputs/locked.json').read_text())['hashes']['gap']
old=ort.InferenceSession(str(ref),providers=['CPUExecutionProvider'])
fusion=json.loads(Path('research/visual24.json').read_text())
rows=[]
for row in test:
    x,_=tensor(row)
    valid=x[0,37].numpy()>0
    before=old.run(None,{'pose':x.numpy()})[0][0]
    after=net(x).detach().numpy()[0]
    def decision(z):
        return bool(np.sort(z[valid])[-3:].mean()>=0) if valid.sum()>=3 else None
    rgb=fusion.get(row['id'])
    agree=None
    if rgb is not None:
        assert len(rgb)==len(after)
        agree=decision(after) and any(ok and z>=0 and max(rgb[max(0,i-2):i+3])>0 for i,(z,ok) in enumerate(zip(after,valid)))
    rows.append(dict(id=row['id'],y=row['label'],old=decision(before),expanded=decision(after),aligned=agree))
    (ROOT/(row['id']+'.expanded')).write_text(json.dumps(after.tolist()))
def score(items,key):
    out=dict(tp=0,fp=0,tn=0,fn=0,hold=0)
    for r in items:
        p=r[key]
        out['hold' if p is None else ('t' if p==r['y'] else 'f')+('p' if p else 'n')]+=1
    return out
subset=[r for r in rows if r['id'] in fusion]
summary=dict(all24={k:score(rows,k) for k in ['old','expanded']},paired24={k:score(subset,k) for k in ['old','expanded','aligned']})
print(summary)
Path('expanded-report.json').write_text(json.dumps(dict(summary=summary,rows=rows,train=manifest(train),test=manifest(test)),indent=2)+'\n')
