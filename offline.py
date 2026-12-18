"""Prepare and serve a private, verified ONNX cache on loopback. Python 3.9+."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import tempfile
from urllib.parse import urlsplit
from urllib.request import urlopen
from quickstart import Handler, ROOT, ThreadingHTTPServer, public_path

CACHE = ROOT / 'work' / 'offline'
CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/'
HF = 'https://huggingface.co/'
PLUME_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/'
PLUME_PIN = '3c5873eceac0e3b453f0079119f0a2abcf476df9724d404a44dbeeb80330af24'
MODELS = json.loads((ROOT/'browser-models.json').read_bytes())
RUNTIME = json.loads((ROOT/'research/ort-web.json').read_bytes())
PROFILES = {'pair': ('vehicle','newcar','scale'), 'all': tuple(MODELS), 'study': tuple(MODELS),
            'focus': ('scale','ppe','newppe'), 'plume': (), 'offsets': ('vehicle', 'scale'),
            'zoom': ('scale','segment'),
            'warehouse': ('vehicle','newcar','scale'),
            'warehouse-rt': ('vehicle','newcar','scale'),
            'ceiling': ('scale','multi','ppe','newppe')}
# The experimental graph is generated locally. It is never fetched by this server.
STUDY_ROUTE = '/weights/rtv4-s.onnx'
STUDY_FILE = ROOT / 'work' / 'evidence' / 'rtv4' / 'rtv4-s.onnx'


def plume_assets():
    """Keep the newer runtime in separate files. Only pinned public ONNX files are fetched."""
    raw = (ROOT/'outputs/plume-assets.json').read_bytes()
    if hashlib.sha256(raw).hexdigest() != PLUME_PIN:
        raise ValueError("Check the fire and smoke model manifest")
    config = json.loads(raw)
    paths = {'/plume-runtime/'+name: ('plume-'+name, PLUME_CDN+name, digest)
             for name, (_, digest) in config['runtime'].items()}
    for key, model in config['models'].items():
        path = model['path']
        if path:
            paths['/plume-weights/'+path] = ('plume-'+key+'.onnx', HF+path, model['graphSHA256'])
    return paths


def assets(profile):
    if profile == 'zoom':
        plan = (ROOT/'research/zoom-plan.json').read_bytes()
        if hashlib.sha256(plan).hexdigest() != (
                '15ae54835db71772b9b219771d0508a1d7dea1385e5e9d36d68c49d7a84d16ec'):
            raise ValueError("Changed one-crop protocol")
        paths = {k:v for k,v in plume_assets().items() if k.startswith('/plume-runtime/')}
        for network in json.loads(plan)['models']:
            key, source = network['key'], network['source']
            if not source.startswith(HF):
                raise ValueError("Expected a Hugging Face model")
            paths['/weights/'+source[len(HF):]] = (key+'.onnx', source, network['sha256'])
        return paths
    if profile == 'plume':
        return plume_assets()
    if profile in ('offsets', 'warehouse', 'warehouse-rt'):
        if hashlib.sha256((ROOT/'browser-models.json').read_bytes()).hexdigest() != (
                '6e0f72db2a038ad8548ac7d9d863bcf95d4d03d38d8cde0d3bd51c4facb4e636'):
            raise ValueError("Check the browser model manifest")
        paths = {k:v for k,v in plume_assets().items() if k.startswith('/plume-runtime/')}
        for key in PROFILES[profile]:
            path,digest = MODELS[key]
            paths['/weights/'+path] = (key+'.onnx', HF+path, digest)
        return paths
    if profile == 'ceiling':
        raw = (ROOT/'outputs/ceiling-assets.json').read_bytes()
        if hashlib.sha256(raw).hexdigest() != "9f0b108a5e0fd6e703e72dcaabd054e9993d71b89716ea59fa818d3385a2e966":
            raise ValueError("Check the pose and helmet manifest")
        paths = {k:v for k,v in plume_assets().items() if k.startswith('/plume-runtime/')}
        for key, (path, _, digest) in json.loads(raw)['models'].items():
            if key not in PROFILES[profile] or [path,digest] != MODELS[key]:
                raise ValueError("Different browser model")
            paths['/weights/'+path] = (key+'.onnx', HF+path, digest)
        return paths
    paths = {'/runtime/'+name:(name,CDN+name,digest) for name,digest in RUNTIME.items()}
    for key in PROFILES[profile]:
        path,digest=MODELS[key]
        paths['/weights/'+path]=(key+'.onnx',HF+path,digest)
    if profile == 'focus':
        raw=(ROOT/'outputs/focus-assets.json').read_bytes()
        if hashlib.sha256(raw).hexdigest() != "75424e7460a6169eeec1de246ef9f497ff9dad40911264fb5ee4e5471ef99616":
            raise ValueError("Check the focus model manifest")
        models=json.loads(raw)['models']
        for key in ('head', 'classify'):
            path,digest,_=models[key]
            paths['/weights/'+path]=(path.rsplit('/',1)[-1],HF+path,digest)
    return paths


def verified(file,digest):
    if not file.is_file() or file.is_symlink():
        return False
    sha=hashlib.sha256()
    with file.open('rb') as stream:
        for block in iter(lambda:stream.read(1024*1024),b''):
            sha.update(block)
    return sha.hexdigest()==digest


def prepare(profile,fetch=False):
    if CACHE.resolve()!=CACHE:
        raise ValueError('Use a local cache directory without symbolic links')
    if fetch:
        CACHE.mkdir(parents=True,exist_ok=True)
    paths={}
    for route,(name,url,digest) in assets(profile).items():
        target=CACHE/name
        if not verified(target,digest):
            if not fetch:
                raise ValueError(f'{name} missing or changed. Run python3 offline.py prepare --profile {profile}')
            print('Preparing',name,flush=True)
            with tempfile.TemporaryDirectory(dir=CACHE) as folder:
                tmp=Path(folder)/'asset'
                with urlopen(url,timeout=120) as src, tmp.open('wb') as dst:
                    if urlsplit(src.geturl()).scheme!='https':
                        raise ValueError('HTTPS required')
                    shutil.copyfileobj(src,dst)
                if not verified(tmp,digest):
                    raise ValueError('SHA-256 mismatch for '+name)
                os.replace(tmp,target)
        paths[route]=target
    if profile in ('study', 'warehouse-rt'):
        digest=json.loads((ROOT/'outputs/detector-trial.json').read_bytes())['weights'][1]
        if STUDY_FILE.resolve()!=STUDY_FILE or not verified(STUDY_FILE,digest):
            raise ValueError('Generate the pinned local graph first. See docs/detector-trial.md')
        paths[STUDY_ROUTE]=STUDY_FILE
    return paths


class Offline(Handler):
    def end_headers(self):
        self.send_header('Content-Security-Policy', "connect-src 'self' blob: data:; media-src 'self' blob:; img-src 'self' blob: data:; worker-src 'self' blob:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:")
        super().end_headers()

    def send_head(self):
        route=urlsplit(self.path).path
        asset=self.server.assets.get(route)
        file=public_path(self.path)
        if asset is not None:
            if asset.resolve()!=asset or not asset.is_file():
                self.send_error(404)
                return
            stream=asset.open('rb')
            self.remaining=asset.stat().st_size
            mime={'.js':'application/javascript','.mjs':'application/javascript',
                  '.wasm':'application/wasm','.onnx':'application/octet-stream'}[asset.suffix]
        elif file and file.suffix in ('.html','.js'):
            base=f'http://127.0.0.1:{self.server.server_port}'
            content=file.read_text(encoding='utf-8').replace(CDN,base+'/runtime/')
            if file.name == 'plume-worker.js':
                content=content.replace(PLUME_CDN,base+'/plume-runtime/').replace(HF,base+'/plume-weights/')
            if file.name in ('ceiling-worker.js','offsets-worker.js','tiles-worker.js','warehouse-worker.js','zoom-worker.js'):
                content=content.replace(PLUME_CDN,base+'/plume-runtime/').replace(HF,base+'/weights/')
            if file.name in ('onnx-common.js','focus-worker.js','camera-worker.js'):
                content=content.replace(HF,base+'/weights/')
            if file.suffix=='.html':
                content=content.replace('<title>','<title>[Offline] ')
                if file.name in ('plume.html','ceiling.html','offsets.html','tiles.html','warehouse.html','zoom.html'):
                    content=content.replace('<head>', '<head><meta name="edge-local" content="on">', 1)
                if STUDY_ROUTE in self.server.assets:
                    content=content.replace('<head>', '<head><meta name="edge-study" content="rtv4">', 1)
            body=content.encode('utf-8')
            stream=io.BytesIO(body)
            self.remaining=len(body)
            mime='application/javascript' if file.suffix=='.js' else 'text/html'
        else:
            return super().send_head()
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(self.remaining))
        self.send_header('Cache-Control','no-cache')
        self.end_headers()
        return stream


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('action',choices=['prepare','check','serve'])
    cli.add_argument('--profile',choices=PROFILES,default='pair')
    cli.add_argument('--port',type=int,default=8787)
    args=cli.parse_args()
    try:
        paths=prepare(args.profile,args.action=='prepare')
    except (OSError,ValueError) as e:
        cli.exit(1,str(e)+'\n')
    print('Verified',len(paths),'assets,',sum(p.stat().st_size for p in paths.values()),'bytes')
    if args.action=='serve':
        with ThreadingHTTPServer(('127.0.0.1',args.port),Offline) as server:
            server.assets=paths
            print(f'http://127.0.0.1:{server.server_port}/',flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__=='__main__':
    main()
