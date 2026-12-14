"""Hash-pinned smoke detector. CPU, CUDA or TensorRT provider. Never stores frames."""
import argparse, json, platform, time
from pathlib import Path
import cv2, numpy as np, onnxruntime as ort
from compare_data import download

def prepare(im):
    out=np.full((320,320,3),114,np.uint8)
    out[70:250]=cv2.resize(im,(320,180))
    return cv2.dnn.blobFromImage(out,1/255,swapRB=True)

def run(provider):
    if provider not in ort.get_available_providers():
        raise RuntimeError(f'{provider} missing. Found {ort.get_available_providers()}')
    url,digest=json.loads(Path('browser-models.json').read_text())['smoke']
    model=download('https://huggingface.co/'+url,Path('work/ab/smoke.onnx'),digest)
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=2
    opts.enable_profiling=True
    opts.profile_file_prefix='work/ab/edge_profile'
    session=ort.InferenceSession(str(model),opts,providers=[provider])
    session.disable_fallback()
    name=session.get_inputs()[0].name
    def infer(im):
        y=session.run(None,{name:prepare(im)})[0]
        assert y.shape==(1,6,2100)
        return y[0,5].max()
    for _ in range(3):
        infer(np.zeros((540,960,3),np.uint8))
    timings=[]
    labels={}
    for key in ('roof','facade','deck','rig','works','crane','platform','gate','puri'):
        video=cv2.VideoCapture('media/'+key+'.mp4')
        scores=[]
        for frame in [20,80,140]:
            video.set(1,frame)
            ok,im=video.read()
            assert ok and im.shape[:2]==(540,960)
            start=time.perf_counter()
            score=infer(im)
            timings.append((time.perf_counter()-start)*1000)
            scores.append(round(float(score),5))
        video.release()
        labels[key]=dict(visible=key in ('roof','facade'),scores=scores)
    path=Path(session.end_profiling())
    providers=sorted({a['args']['provider'] for a in json.loads(path.read_text()) if a.get('args',{}).get('provider')})
    path.unlink()
    if provider not in providers:
        raise RuntimeError(f'No nodes executed on {provider}. Observed {providers}')
    return dict(host=platform.system()+' '+platform.machine(),runtime=ort.__version__,providers=providers,
                median_ms=round(float(np.median(timings)),2),p95_ms=round(float(np.percentile(timings,95)),2),clips=labels)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--provider',choices=['CPU','CUDA','Tensorrt'],default='CPU')
    args=parser.parse_args()
    print(json.dumps(run(args.provider+'ExecutionProvider'),indent=2))
