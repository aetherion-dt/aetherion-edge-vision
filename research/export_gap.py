"""Export only the project's frozen temporal head. No video or detector weights."""
import json,hashlib,onnx
from pathlib import Path
from onnx import numpy_helper
p=Path('work/six/gap.onnx')
digest=hashlib.sha256(p.read_bytes()).hexdigest()
assert digest==json.loads(Path('outputs/locked.json').read_text())['hashes']['gap']
a={x.name:numpy_helper.to_array(x) for x in onnx.load(p).graph.initializer}
layers=[]
for i,d in zip([1,4,7,9],[1,2,4,1]):
    w=a[f'net.{i}.weight']
    layers.append(dict(d=d,shape=w.shape,w=w.flatten().tolist(),b=a[f'net.{i}.bias'].tolist()))
Path('gap-head.json').write_text(json.dumps(dict(license='CC BY 4.0',source='Alam et al. GMDCSA-24 v2.0 https://zenodo.org/records/12921216',onnx=digest,layers=layers),separators=(',',':'))+'\n')
