"""Frozen external evaluation inputs. No images or keypoints in published results."""
import json
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
from urllib.parse import quote
import sys
import cv2
import numpy as np
from field import model, poses
from compare_data import download

API = 'https://data.mendeley.com/public-api/datasets/7w7fccy7ky'
CACHE = Path('work/cauca5')
MANIFEST = Path('research/cauca5.json')


def api(suffix):
    return json.loads(subprocess.check_output(['curl','--retry','2','-fsSL',API+suffix]))


def inventory():
    folders = api('/folders/5')
    names = {d['id']:d['name'] for d in folders}
    def read(d):
        files = api('/files?folder_id='+d['id']+'&version=5')
        videos = [f for f in files if f['filename'].lower().endswith('.avi')]
        assert len(videos)==1, (d['name'],len(videos))
        meta = videos[0]['content_details']
        return dict(filename=videos[0]['filename'],subject=int(names[d['parent_id']].split('.')[-1]), action=d['name'],
                    url=meta['download_url'], sha256=meta['sha256_hash'])
    selected = [d for d in folders if names.get(d.get('parent_id'),'').startswith('Subject.')]
    with ThreadPoolExecutor(3) as pool:
        rows=sorted(pool.map(read,selected),key=lambda r:(r['subject'],r['action']))
    assert len(rows)==100
    MANIFEST.write_text(json.dumps(rows,indent=2)+'\n')


def extract(row):
    dest=CACHE/(row['sha256']+'.json')
    if dest.exists():
        return
    with tempfile.TemporaryDirectory() as folder:
        url=row['url']
        if '--mirror' in sys.argv:
            name=f"Dataset CAUCAFall/CAUCAFall/Subject.{row['subject']}/{row['action']}/{row['filename']}"
            url='https://www.kaggle.com/api/v1/datasets/download/thanhtung09t2/caucafall/'+quote(name,safe='')
        path=download(url,Path(folder)/'clip.avi',row['sha256'])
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
        dest.write_text(json.dumps(dict(label=int(row['action'].startswith('Fall')),samples=seq)))
        print(row['subject'],row['action'],len(seq),flush=True)


if __name__=='__main__':
    if not MANIFEST.exists() or '--refresh' in sys.argv:
        inventory()
    CACHE.mkdir(parents=True,exist_ok=True)
    net=model('multi',[0])
    with ThreadPoolExecutor(2) as pool:
        futures=[pool.submit(extract,r) for r in json.loads(MANIFEST.read_bytes())]
        for task in futures:
            task.result()
