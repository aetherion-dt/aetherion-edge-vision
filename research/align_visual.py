"""Reuse pinned SigLIP and the original prompts. RGB is temporary and hash-verified."""
from fusion import ROOT,folder,visual,torch,AutoModel,AutoProcessor,Path,json
torch.set_num_threads(4)
model=AutoModel.from_pretrained(folder,local_files_only=True).eval()
proc=AutoProcessor.from_pretrained(folder,local_files_only=True)
scores={r['id']:r['rgb'] for r in json.loads(Path('outputs/fusion.json').read_text())['rows'] if r['id'].startswith('4-')}
for kind in ['ADL','Fall']:
    for i in range(1,9):
        k=f'4-{kind}-{i:02}'
        meta=json.loads((ROOT/(k+'.json')).read_text())
        dest=ROOT/(k+'.margin')
        if not dest.exists():
            dest.write_text(json.dumps(visual(meta,model,proc)))
        scores[k]=json.loads(dest.read_text())
        print(k,flush=True)
Path('research/visual24.json').write_text(json.dumps(scores,indent=1)+'\n')
