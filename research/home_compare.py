"""Five-Hz synchronized precomputation. Identical inputs and thresholds, no identity tracking."""
from field import model
from pathlib import Path
import cv2,json,time,statistics

nets=[model(k,[0,2,3,5,7]) for k in ['vehicle','newcar']]
data={}
for clip in ['crowd','mdina','tipper','asphalt','garage','paver']:
    cap=cv2.VideoCapture('media/'+clip+'.mp4')
    assert cap.get(5)==20
    frames=[]
    times=[[],[]]
    while cap.grab():
        index=int(cap.get(1))-1
        if index%4: continue
        ok,im=cap.retrieve()
        assert ok
        if not frames:
            for net in nets: net(im)
        pair=[None,None]
        for i in ([0,1] if len(frames)%2==0 else [1,0]):
            start=time.perf_counter()
            boxes=nets[i](im)
            times[i].append((time.perf_counter()-start)*1000)
            pair[i]=[b for b in boxes if b[1]>=.25 and (b[0]=='person')==(clip in ('crowd','mdina'))]
        frames.append(pair)
    cap.release()
    data[clip]=dict(frames=frames,median=[round(statistics.median(t),1) for t in times])
    print(clip,len(frames),data[clip]['median'],[len(p) for p in frames[5]],flush=True)
Path('outputs/home-compare.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
