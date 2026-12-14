"""Precomputed per-clip agreement, using only the matching crop and past pose."""
from pathlib import Path
import cv2,json,numpy as np,onnxruntime as ort
from compare_data import download

url,digest=json.loads(Path('browser-models.json').read_text())['visual']
path=download('https://huggingface.co/'+url,Path('work/ab/visual.onnx'),digest)
opt=ort.SessionOptions()
opt.intra_op_num_threads=4
net=ort.InferenceSession(str(path),opt,providers=['CPUExecutionProvider'])
prompts=json.loads(Path('visual-prompts.json').read_text())
text=np.array(prompts['vectors'])
out={}
for key,rows in json.loads(Path('work/causal.json').read_text()).items():
    cap=cv2.VideoCapture('media/'+key+'.mp4')
    frame=-1
    for row in rows:
        while frame<row['frame']:
            ok,im=cap.read()
            assert ok
            frame+=1
        canvas=cv2.resize(im,(960,540))
        if key=='paired':
            small=cv2.resize(canvas,(480,270))
            canvas[:]=10
            canvas[135:405,240:720]=small
        x,y,r,d=row['rect']
        crop=cv2.resize(canvas[y:d,x:r],(224,224),interpolation=cv2.INTER_CUBIC)
        pixel=cv2.dnn.blobFromImage(crop,1/127.5,mean=(127.5,)*3,swapRB=True)
        vector=net.run(['pooler_output'],{'pixel_values':pixel})[0][0]
        logits=text@vector*(prompts['scale']/np.linalg.norm(vector))
        row['margin']=round(float(logits[0]-max(logits[1:])),5)
        row['tcn']=round(row['tcn'],7)
        del row['rect']
    cap.release()
    alerts=[r for r in rows if r['tcn']>=.5]
    both=[r for r in alerts if r['margin']>0]
    out[key]=dict(valid=len(rows),pose=len(alerts),both=len(both),firstPair=both[0]['frame']/20 if both else None,rows=rows)
    print(key,len(rows),len(alerts),len(both),flush=True)
Path('research/causal-results.json').write_text(json.dumps(out,indent=1)+'\n')
