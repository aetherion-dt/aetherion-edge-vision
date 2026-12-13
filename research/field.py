"""Field replays. Coordinates in 960 x 540 pixels, 5 Hz."""
import json
from pathlib import Path
import cv2
import onnxruntime as ort
from model_duel import MODELS, CACHE, Detector, download, ALIASES

def model(k,ids):
    path,digest=MODELS[k]
    if k in ("fall","multi"):
        opts=ort.SessionOptions()
        opts.intra_op_num_threads=4
        return ort.InferenceSession(str(download("https://huggingface.co/"+path,CACHE/(k+".onnx"),digest)),opts,providers=["CPUExecutionProvider"])
    return Detector(download('https://huggingface.co/'+path,CACHE/(k+'.onnx'),digest),ids,.1)

def poses(det,im):
    image=cv2.copyMakeBorder(cv2.resize(im,(640,360)),140,140,0,0,cv2.BORDER_CONSTANT,value=(114,114,114))
    net=det
    pred=net.run(None,{net.get_inputs()[0].name:cv2.dnn.blobFromImage(image,1/255,swapRB=True)})[0][0].T
    assert pred.shape[1]==56
    pred=pred[pred[:,4]>=.1]
    pred[:,:2]-=pred[:,2:4]/2
    out=[]
    for i in cv2.dnn.NMSBoxes(pred[:,:4].tolist(),pred[:,4].tolist(),.1,.5):
        x,y,w,h,p=map(float,pred[i,:5])
        points=[[round(float(a)*1.5),round((float(b)-140)*1.5),round(float(c),3)] for a,b,c in pred[i,5:].reshape(-1,3)]
        out.append(dict(x=round(x*1.5),y=round((y-140)*1.5),r=round((x+w)*1.5),d=round((y+h-140)*1.5),p=round(p,3),points=points))
    return out

def hats(net,im,x=0,w=960):
    return [[ALIASES.get(k,k),p,round(x+l*w),round(t*540),round(x+r*w),round(b*540)]
            for k,p,l,t,r,b in net(im[:,x:x+w])]

def main():
    pose=[model(k,[0]) for k in ('fall','multi')]
    a,b=model('ppe',[0,2]),model('newppe',[0,1])
    data={}
    for k in ['works','hall','parking','fall','pickup','ppe','paired','site','helmet']:
        cap=cv2.VideoCapture('media/'+k+'.mp4')
        assert cap.get(5)==20
        rows=[]
        while cap.grab():
            i=int(cap.get(1))-1
            if i%4 and not (k in ("site","helmet") and i%10==0):continue
            ok,im=cap.retrieve()
            assert ok and im.shape[:2]==(540,960)
            row=dict(t=i/20,pose=[poses(m,im) for m in pose])
            if k in ['works','site','helmet','parking']:
                base=hats(a,im)
                extra=hats(b,im)+hats(a,im,0,540)+hats(a,im,420,540)+hats(a,im,210,540)
                row['ppe']=[base,extra]
            rows.append(row)
        cap.release()
        data[k]=rows
        print(k,len(rows),[sum(len(r['pose'][j]) for r in rows) for j in range(2)],flush=True)
    Path('outputs/field.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

if __name__=='__main__':
    main()
