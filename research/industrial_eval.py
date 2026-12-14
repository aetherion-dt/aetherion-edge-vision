"""Score only the selected heads and frame-level smoke. Never infer PPE obligations."""
from edge_probe import prepare
from field import model
from compare_data import download
import json, cv2, onnxruntime as ort
from pathlib import Path
from hashlib import sha256

db=json.loads(Path('research/industrial-truth.json').read_text())
meta=json.loads(Path('media/industrial.json').read_text())
url,digest=json.loads(Path('browser-models.json').read_text())['smoke']
smoke=ort.InferenceSession(str(download('https://huggingface.co/'+url,Path('work/ab/smoke.onnx'),digest)),providers=['CPUExecutionProvider'])
ppe=model('ppe',[0,2])
rows=[]
for k,truth in db['clips'].items():
    path=Path('media')/(k+'.mp4')
    assert sha256(path.read_bytes()).hexdigest()==meta[k]['sha256']
    v=cv2.VideoCapture(str(path))
    for j,i in enumerate(db['frames']):
        v.set(1,i)
        ok,im=v.read()
        assert ok and im.shape[:2]==(540,960)
        score=float(smoke.run(None,{smoke.get_inputs()[0].name:prepare(im)})[0][0,5].max())
        points=truth['heads'][j] if truth['heads'] else []
        def detect(x,y,size):
            return [(cls,p,(x+l*size)/2,(y+t*size)/2,(x+r*size)/2,(y+b*size)/2)
                    for cls,p,l,t,r,b in ppe(im[y:y+size,x:x+size])]
        def match(boxes):
            found=[]
            for x,y,label in points:
                for b in boxes:
                    cls,p,l,t,r,d=b
                    if cls==label and p>=.35 and l<=x<=r and t<=y<=d:
                        found.append(True)
                        boxes.remove(b)
                        break
                else:
                    found.append(False)
            return found
        full=[(cls,p,l*480,t*270,r*480,b*270) for cls,p,l,t,r,b in ppe(im)] if points else []
        strips=[box for x in [0,420] for box in detect(x,0,540)] if points else []
        grid=[box for x in [0,300,600] for y in [0,180] for box in detect(x,y,360)] if points else []
        rows.append(dict(clip=k,frame=i,smokeScore=round(score,5),smoke=score>=.1,
                         matched=match(full.copy()),two=match(full+strips),six=match(full+grid)))
    v.release()
Path('research/industrial-scores.json').write_text(json.dumps(rows,indent=2)+'\n')
for r in rows:
    print(r['clip'],r['matched'],r['two'],r['six'])
