"""External synthetic stills. Evaluate localization and torso availability only."""
from field import model,poses
from compare_data import download
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import cv2,numpy as np,json
rev='90eb96768c2ffdee1f531ad194b272a9aee6a10a'
repo='Simuletic/fall-detection-dataset'
cache=Path('work/synthetic')
def get(key):
    return download(f'https://huggingface.co/datasets/{repo}/resolve/{rev}/laying_dataset/'+key,cache/key)
def fetch(name):
    return get('images/'+name+'.png'),get('labels/'+name+'.txt')
def iou(a,b):
    x,y,r,d=a
    w=max(0,min(r,b['r'])-max(x,b['x']))
    h=max(0,min(d,b['d'])-max(y,b['y']))
    return w*h/((r-x)*(d-y)+(b['r']-b['x'])*(b['d']-b['y'])-w*h)
index=download(f'https://huggingface.co/api/datasets/{repo}/revision/{rev}',cache/(rev+'.json'))
names=sorted(Path(i['rfilename']).stem for i in json.loads(index.read_text())['siblings'] if i['rfilename'].startswith('laying_dataset/images/'))
assert len(names)==80
net=model('multi',[0])
rows=[]
with ThreadPoolExecutor(4) as pool:
    for image,label in pool.map(fetch,names):
        im=cv2.imread(str(image))
        H,W=im.shape[:2]
        s=min(960/W,540/H)
        w,h=round(s*W),round(s*H)
        x,y=(960-w)//2,(540-h)//2
        frame=np.full((540,960,3),10,np.uint8)
        frame[y:y+h,x:x+w]=cv2.resize(im,(w,h))
        preds=[b for b in poses(net,frame) if b['p']>=.25]
        truth=[]
        for line in label.read_text().splitlines():
            k,cx,cy,bw,bh,*_=map(float,line.split())
            truth.append((int(k),[x+(cx-bw/2)*w,y+(cy-bh/2)*h,x+(cx+bw/2)*w,y+(cy+bh/2)*h]))
        used=set()
        matches=[]
        for b in sorted(preds,key=lambda b:-b['p']):
            score,j=max(((iou(a,b),i) for i,(_,a) in enumerate(truth) if i not in used),default=(0,None))
            if score>=.5:
                used.add(j)
                matches.append([truth[j][0],all(b['points'][i][2]>=.3 for i in [5,6,11,12])])
        rows.append(dict(id=image.stem,sha256=sha256(image.read_bytes()).hexdigest(),labels=sha256(label.read_bytes()).hexdigest(),truth=[k for k,_ in truth],matches=matches,unmatched=len(preds)-len(matches)))
summary={name:[sum(r['truth'].count(k) for r in rows),sum(i==k for r in rows for i,v in r['matches']),sum(i==k and v for r in rows for i,v in r['matches'])] for k,name in enumerate(['lying','standing'])}
print(summary)
Path('research/synthetic80.json').write_text(json.dumps(dict(repo=repo,revision=rev,summary=summary,rows=rows),indent=1)+'\n')
