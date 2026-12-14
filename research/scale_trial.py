"""Held-out COCO slice, not the official COCO evaluation. Never publish photos."""
import json
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from time import perf_counter
import cv2
import numpy as np
import onnxruntime as ort
from compare_data import dataset, photo, download, CACHE
from distant import distant
from range_eval import model, count, iou

URL = "https://huggingface.co/qtpose/yolo26s-detect-onnx/resolve/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5/yolo26s_detect.onnx"
SHA = "f13b5ed01c2db50b6cd0009422ad3ae672b45f51f5536bb9c4f910b154f3ce80"


def cohort():
    seen = {im['id'] for im, _ in dataset()+distant()}
    raw = json.loads((CACHE/'val.json').read_bytes())
    groups = defaultdict(list)
    for a in raw['annotations']:
        if a['category_id'] == 1:
            groups[a['image_id']].append(a)
    pos, neg = [], []
    for im in sorted(raw['images'], key=lambda x:x['id']):
        anns = groups[im['id']]
        if im['id'] in seen or any(a['iscrowd'] for a in anns):
            continue
        if not anns:
            neg.append((im,anns))
        elif any(a['bbox'][2]*a['bbox'][3] < 1024 for a in anns):
            pos.append((im,anns))
    assert len(pos)>=240 and len(neg)>=60
    return pos[:240]+neg[:60]


def large():
    opt = ort.SessionOptions()
    opt.intra_op_num_threads = 4
    net = ort.InferenceSession(str(download(URL,CACHE/'26s.onnx',SHA)),opt,providers=['CPUExecutionProvider'])
    def predict(im):
        h,w = im.shape[:2]
        sw,sh = round(w*640/max(w,h)),round(h*640/max(w,h))
        x,y = (640-sw)//2,(640-sh)//2
        buf = np.full((640,640,3),114,np.uint8)
        buf[y:y+sh,x:x+sw] = cv2.resize(im,(sw,sh))
        blob = cv2.dnn.blobFromImage(buf,1/255,swapRB=True)
        rows = net.run(None,{net.get_inputs()[0].name:blob})[0][0]
        return [['person',round(float(p),3),*np.clip([(l-x)/sw,(t-y)/sh,(r-x)/sw,(b-y)/sh],0,1).tolist()]
                for l,t,r,b,p,k in rows if k==0 and p>=.1]
    return predict


def focus(net, im, boxes):
    # Prefer clusters of uncertain, small boxes. Spend at most one extra pass.
    seeds = [((l+r)/2,(t+b)/2,1-p) for _,p,l,t,r,b in boxes if (r-l)*(b-t)<.025 and p<.8]
    if not seeds:
        return boxes, False
    cx,cy,_ = max(seeds,key=lambda a:sum(q for x,y,q in seeds
                                          if abs(x-a[0])<.22 and abs(y-a[1])<.22))
    h,w = im.shape[:2]
    x,y = int(np.clip(cx-.25,0,.5)*w),int(np.clip(cy-.25,0,.5)*h)
    sw,sh = w//2,h//2
    out = boxes.copy()
    for k,p,l,t,r,b in net(im[y:y+sh,x:x+sw]):
        if p<.35 or min(l,t,1-r,1-b)<.015:
            continue
        box = [(x+sw*l)/w,(y+sh*t)/h,(x+sw*r)/w,(y+sh*b)/h]
        if not any(iou(box,a[2:])>.45 for a in out if a[1]>=.35):
            out.append([k,p,*box])
    return out,True


if __name__=='__main__':
    entries=cohort()
    with ThreadPoolExecutor(4) as pool:
        paths=list(pool.map(photo,entries))
    nets=[model('newcar'),large()]
    for net in nets:
        net(cv2.imread(str(paths[0])))
    rows=[]
    for j,((im,anns),path) in enumerate(zip(entries,paths)):
        image=cv2.imread(str(path))
        assert image.shape[:2]==(im['height'],im['width'])
        stats=[None]*3
        for i in [j%2,1-j%2]:
            start=perf_counter()
            boxes=nets[i](image)
            elapsed=(perf_counter()-start)*1000
            stats[i]=[count(boxes,im,anns),round(elapsed,2)]
            if i:
                start=perf_counter()
                merged,used=focus(nets[i],image,boxes)
                stats[2]=[count(merged,im,anns),round(elapsed+(perf_counter()-start)*1000,2)]
        rows.append([im['id'],used,stats])
    result=[]
    boot=np.random.default_rng(26).integers(0,len(rows),(2000,len(rows)))
    for i in range(3):
        a=np.array([r[2][i][0] for r in rows])
        tp,fp,fn,small,miss=map(int,a.sum(0))
        draws=a[boot].sum(1)
        recall=draws[:,3]/(draws[:,3]+draws[:,4])
        if i==0:
            baseline=recall
        result.append(dict(tp=tp,fp=fp,fn=fn,small=small,miss=miss,
          ms=round(float(np.median([r[2][i][1] for r in rows])),1),
          deltaCI=np.percentile(100*(recall-baseline),[2.5,97.5]).round(2).tolist()))
    print(result,sum(r[1] for r in rows))
    Path('outputs/scale-trial.json').write_text(json.dumps(dict(summary=result,rows=rows))+'\n')
