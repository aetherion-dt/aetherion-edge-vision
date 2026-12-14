"""CAUCAFall v5 S1. Use temporary verified clips. Keep only derived data locally."""
import json
import tempfile,sys
from pathlib import Path
import cv2
import numpy as np
from field import model,poses
from compare_data import download

net=model('multi',[0])
with tempfile.TemporaryDirectory() as tmp:
    for name,source in json.loads(Path('research/external-four.json').read_text()).items():
        dest=(Path(sys.argv[1]) if len(sys.argv)>1 else Path(tmp))/name
        if len(sys.argv)>1 and not dest.is_file():
            raise FileNotFoundError(dest)
        path=download(source['url'],dest,source['sha256'])
        cap=cv2.VideoCapture(str(path))
        fps=cap.get(5)
        assert fps>=5
        seq=[]
        while cap.grab():
            if (cap.get(1)-1)/fps+1e-6<len(seq)/5:
                continue
            ok,im=cap.retrieve()
            assert ok
            h,w=im.shape[:2]
            s=min(960/w,540/h)
            w,h=round(s*w),round(s*h)
            x,y=(960-w)//2,(540-h)//2
            frame=np.full((540,960,3),10,np.uint8)
            frame[y:y+h,x:x+w]=cv2.resize(im,(w,h))
            best=max(poses(net,frame),key=lambda b:b['p'],default=None)
            seq.append([[a/960,b/540,c] for a,b,c in best['points'][5:]] if best and best['p']>=.25 else None)
        cap.release()
        assert len(seq)>5
        dest=Path('work/six')/(name+'.json')
        dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_text(json.dumps(dict(id=name,label=int(name.startswith('Fall')),samples=seq)))
        print(name,len(seq))

# Report separately. Never mix this four-clip check with the development set.
from locked import tensor
import onnxruntime as ort
from hashlib import sha256
weights=Path('work/six/gap.onnx')
assert sha256(weights.read_bytes()).hexdigest()==json.loads(Path('outputs/locked.json').read_text())['hashes']['gap']
session=ort.InferenceSession(str(weights),providers=['CPUExecutionProvider'])
result={}
for name in json.loads(Path('research/external-four.json').read_text()):
    row=json.loads((Path('work/six')/(name+'.json')).read_text())
    features,rule=tensor(row)
    valid=features[0,37].numpy()>0
    logits=session.run(None,{'pose':features.numpy()})[0][0,valid]
    result[name]=dict(label=row['label'],valid=int(valid.sum()),rule=rule if len(logits)>=3 else None,
                      gapTop3=bool(np.sort(logits)[-3:].mean()>=0) if len(logits)>=3 else None)
print(json.dumps(result,indent=2))
