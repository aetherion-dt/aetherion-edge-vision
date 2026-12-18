"""Build silent diagnostic excerpts and matched person detections. Run from repo root."""
import ast
import json
from pathlib import Path
import subprocess
import sys
from time import perf_counter
import cv2
import numpy as np
import detector_trial as trial

CASES = [('G424','court',93),('bridge','75155627',32),('G423','passage',160),('G340','lot',270)]
ROOT = Path('media/watch')
CUTS = [.35,.51]

def references(folder,key,start):
    if key=='bridge':
        return None
    def records(kind):
        path=next(folder.glob('*'+key+'.'+kind+'.yml'))
        for row in path.read_text().splitlines():
            if row.startswith("- {"):
                yield ast.literal_eval(row[2:])[kind]
    ids={x['id1'] for x in records('types') if 'person' in x['cset3']}
    out=[[] for _ in range(50)]
    for x in records('geom'):
        f=x['ts0']-30*start
        if x['id1'] in ids and 0<=f<300 and f%6==0:
            out[f//6].append([round(float(n)/d,6) for n,d in zip(x['g0'].split(),[1920,1080]*2)]+[x['id1']])
    return out

def build(src,folder):
    ROOT.mkdir(exist_ok=True)
    for key,name,start in CASES:
        source=src/('commons/75155627.webm' if key=='bridge' else 'meva/original/'+name+'.avi')
        dest=ROOT/(key+'.mp4')
        subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(start),'-i',str(source),'-t','10','-an','-map_metadata','-1','-vf','pad=iw:1080:0:0,fps=15,scale=1280:720','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-g','15','-movflags','+faststart',str(dest)],check=True)
        cap=cv2.VideoCapture(str(dest))
        cap.set(1,90)
        cv2.imwrite(str(ROOT/(key+'.jpg')),cv2.resize(cap.read()[1],(640,360)))
        cap.release()
        print(key,flush=True)
        folder[key]=dict(start=start,original=trial.digest(source),clip=trial.digest(dest),ref=references(src/'meva',key,start))

def measure(folder):
    for model,(path,sha) in enumerate([(Path('work/offline/scale.onnx'),trial.SHA),(trial.RT,trial.RT_SHA)]):
        if trial.digest(path)!=sha:
            raise ValueError(path)
        net=trial.session(path)
        for key,item in folder.items():
            cap=cv2.VideoCapture(str(ROOT/(key+'.mp4')))
            frames=[]
            elapsed=[]
            for f in range(150):
                ok,image=cap.read()
                if not ok:
                    raise ValueError(key)
                if f%3: continue
                if f==0: trial.infer(net,image,bool(model))
                t=perf_counter()
                rows=trial.infer(net,image,bool(model))
                elapsed.append((perf_counter()-t)*1000)
                frames.append([[round(n,6) for n in row] for row in rows if row[4]>=CUTS[model]])
            cap.release()
            item.setdefault('boxes',[]).append(frames)
            item.setdefault('cpuMedianMs',[]).append(round(float(np.median(elapsed)),2))
            print(key,model,sum(map(len,frames)),flush=True)

def evaluate(item):
    # Annotations are partial. Count matches, never classify unmatched proposals as errors.
    refs=item.pop('ref')
    if refs is None:
        return
    def iou(a,b):
        w,h=[max(0,min(a[i+2],b[i+2])-max(a[i],b[i])) for i in (0,1)]
        return w*h/max(1e-10,sum((r[2]-r[0])*(r[3]-r[1]) for r in [a,b])-w*h)
    item['labels']=list(map(len,refs))
    item['matched']=[]
    for frames in item['boxes']:
        counts=[]
        for frame,targets in zip(frames,refs):
            pool=targets.copy()
            for box in frame:
                if not pool: break
                best=max(pool,key=lambda a:iou(a,box))
                if iou(best,box)>=.5:
                    pool.remove(best)
            counts.append(len(targets)-len(pool))
        item['matched'].append(counts)

if __name__=='__main__':
    folder={}
    build(Path(sys.argv[1]),folder)
    measure(folder)
    for item in folder.values(): evaluate(item)
    Path('outputs/watch.json').write_text(json.dumps(dict(fps=5,models=trial.NAMES,cuts=CUTS,cases=folder),separators=(',',':'))+'\n')
