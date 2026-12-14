"""Reference inference for the 72 existing subject-disjoint recordings."""
from locked import ROOT,tensor,sha
import json,onnxruntime as ort
from pathlib import Path
path=ROOT/'gap.onnx'
assert sha(path.read_bytes())==json.loads(Path('outputs/locked.json').read_text())['hashes']['gap']
net=ort.InferenceSession(str(path),providers=['CPUExecutionProvider'])
out={}
for subject in (2,3,4):
    for kind in ('ADL','Fall'):
        for i in range(1,13):
            key=f'{subject}-{kind}-{i:02}'
            row=json.loads((ROOT/(key+'.json')).read_text())
            assert row['subject']==subject and row['label']==int(kind=='Fall')
            x,rule=tensor(row)
            out[key]=dict(rule=rule,logits=net.run(None,{'pose':x.numpy()})[0][0].tolist())
(ROOT/'gap-reference.json').write_text(json.dumps(out))
