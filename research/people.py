"""Use the same COCO exports, selecting only the person class."""
from tile_check import tiled, perf_counter
from model_duel import CACHE, MODELS, Detector, Path, json, cv2, run_pair, download, match, CUTS, Counter
from compare_data import dataset, photo

def main():
    path = Path('outputs/model-duel.json')
    results = json.loads(path.read_text())
    keys = ['vehicle','newcar']
    models = [Detector(download('https://huggingface.co/'+MODELS[k][0],CACHE/(k+'.onnx'),MODELS[k][1]),[0],.1) for k in keys]
    for clip in ['crowd','crossing']:
        video = cv2.VideoCapture('media/'+clip+'.mp4')
        frames = []
        for i in range(240 if clip=="crowd" else 80):
            ok,image = video.read()
            assert ok
            if i%4==0:
                if not i:
                    for j in range(4):
                        run_pair(models,image,j)
                frames.append(dict(frame=i,pair=run_pair(models,image,i//4)))
                start = perf_counter()
                boxes = tiled(models[1],image)
                frames[-1]["pair"].append(dict(ms=1000*(perf_counter()-start),boxes=boxes))
        video.release()
        results['clips'][clip] = dict(task='person',models=keys,frames=frames)
    entries = dataset()
    groups = {im['id']:[] for im,_ in entries}
    for a in json.loads((CACHE/'val.json').read_bytes())['annotations']:
        if a['category_id']==1 and a['image_id'] in groups:
            groups[a['image_id']].append(a)
    rows = []
    for entry in entries:
        im = entry[0]
        anns = groups[im['id']]
        if any(a['iscrowd'] for a in anns):
            continue
        w,h = im['width'],im['height']
        truth = [('person',[x/w,y/h,(x+b)/w,(y+d)/h]) for x,y,b,d in (a['bbox'] for a in anns)]
        pair = run_pair(models,cv2.imread(str(photo(entry))),len(rows))
        pair.append(dict(boxes=tiled(models[1],cv2.imread(str(photo(entry))))))
        rows.append(dict(id=im['id'],scores=[[dict(match(truth,p['boxes'],c)) for p in pair] for c in CUTS]))
    results['peopleN'] = len(rows)
    results['people'] = [[dict(sum((Counter(r['scores'][j][i]) for r in rows),Counter())) for i in range(3)] for j in range(len(CUTS))]
    Path('outputs/person-pairs.json').write_text(json.dumps(rows,separators=(',',':'))+'\n')
    path.write_text(json.dumps(results,separators=(',',':'))+'\n')
    print(len(rows),results['people'][2])

if __name__=='__main__':
    main()
