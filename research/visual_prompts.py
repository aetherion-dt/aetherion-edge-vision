"""Freeze five normalized text vectors. The browser only needs the vision encoder."""
from fusion import AutoModel,AutoProcessor,torch,folder,prompts,json,Path
from search import REV
torch.set_num_threads(4)
model=AutoModel.from_pretrained(folder,local_files_only=True).eval()
proc=AutoProcessor.from_pretrained(folder,local_files_only=True)
batch=proc(text=prompts,padding='max_length',truncation=True,return_tensors='pt')
with torch.inference_mode():
    output=model.text_model(input_ids=batch['input_ids'])
    vectors=torch.nn.functional.normalize(output.pooler_output,dim=-1)
    scale=model.logit_scale.exp().item()
assert vectors.shape==(5,768)
Path('visual-prompts.json').write_text(json.dumps(dict(prompts=prompts,revision=REV,scale=scale,vectors=vectors.tolist()),separators=(',',':'))+'\n')
