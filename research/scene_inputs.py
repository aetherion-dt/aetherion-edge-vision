"""Cache full and overlapping crops for paired policy replay. No raw imagery written."""
import json
from pathlib import Path
import cv2
from field import model, poses

truth = json.loads(Path('research/scene_truth.json').read_text())
out = {}
for task, ids in [('multi',[0]),('ppe',[0,2]),('fire',[0])]:
    net = model(task, ids)
    for clip in truth['fallWindowsSeconds'] if task=='multi' else truth['labels']:
        cap = cv2.VideoCapture('media/'+clip+'.mp4')
        fps = cap.get(5)
        assert fps > 0
        rows = []
        targets = truth['overrides'].get(clip, truth['frames'])
        indices = set(n-offset for n in targets for offset in (8,4,0))
        i = -1
        while cap.grab():
            i += 1
            if (i%4 if task=='multi' else i not in indices):
                continue
            ok, im = cap.retrieve()
            assert ok
            im = cv2.resize(im,(960,540))
            if task=='multi':
                # Controlled distance proxy, not new footage.
                if clip=='paired':
                    small = cv2.resize(im,(480,270))
                    im[:] = 10
                    im[135:405,240:720] = small
                rows.append(dict(i=i,t=i/fps,full=poses(net,im)))
                continue
            row = dict(i=i,t=i/fps)
            for name,x,w in [('full',0,960),('left',0,540),('right',420,540)]:
                row[name] = [dict(label={'fire':'FLAME','Hardhat':'HELMET','NO-Hardhat':'NO HELMET'}[label],
                                  p=p,x=x+l*w,r=x+r*w,y=t*540,d=b*540)
                             for label,p,l,t,r,b in net(im[:,x:x+w])]
            rows.append(row)
        cap.release()
        if task!='multi':
            assert len(rows)==9, (clip,len(rows))
        out.setdefault(task,{})[clip]=rows
        print(task,clip,len(rows),fps,flush=True)
Path('work').mkdir(exist_ok=True)
Path('work/scene-inputs.json').write_text(json.dumps(out))
