"""Optional nine-pass vehicle experiment using equal grids without overlap."""
import json
from pathlib import Path
import cv2
import numpy as np
from model_duel import CACHE, CUTS, LABELS, Detector, dataset, photo, match, perf_counter


def tiled(detector, frame):
    boxes = []
    h,w = frame.shape[:2]
    y = 0
    for row in np.array_split(frame,3):
        x = 0
        for crop in np.array_split(row,3,axis=1):
            ch,cw = crop.shape[:2]
            for label, score, l,t,r,b in detector(crop):
                corners = [(x+l*cw)/w,(y+t*ch)/h,(x+r*cw)/w,(y+b*ch)/h]
                boxes.append([label,score,*[round(v,4) for v in corners]])
            x += cw
        y += ch
    return boxes


def main():
    net = Detector(CACHE/"newcar.onnx",[2,3,5,7],.10)
    report = Path("outputs/model-duel.json")
    pairs = Path("outputs/vehicle-pairs.json")
    results = json.loads(report.read_text())
    data = json.loads(pairs.read_text())
    for sample, (im,anns) in zip(data,dataset(),strict=True):
        assert sample['id']==im['id']
        image = cv2.imread(str(photo((im,anns))))
        pred = tiled(net,image)
        truth = []
        for a in anns:
            x,y,w,h = a['bbox']
            W,H = im['width'],im['height']
            truth.append((LABELS[a['category_id']],[x/W,y/H,(x+w)/W,(y+h)/H]))
        for i,c in enumerate(CUTS):
            sample['scores'][i][2:] = [dict(match(truth,pred,c))]
    for i in range(len(CUTS)):
        results['coco'][i][2:] = [{k:sum(s['scores'][i][2].get(k,0) for s in data)
                                   for k in ['tp','fp','fn']}]
    for key,clip in results['clips'].items():
        if clip['task']!='vehicle':
            continue
        cap = cv2.VideoCapture('media/'+key+'.mp4')
        idx = -1
        for row in clip['frames']:
            while idx<row['frame']:
                if not cap.grab():
                    raise ValueError(key)
                idx+=1
            ok,frame=cap.retrieve()
            assert ok
            start = perf_counter()
            boxes = tiled(net,frame)
            row['pair'][2:] = [dict(boxes=boxes,ms=round(1000*(perf_counter()-start),3))]
        cap.release()
    for file,obj in [(report,results),(pairs,data)]:
        file.write_text(json.dumps(obj,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
