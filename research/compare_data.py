"""Deterministic local-only validation slice. No COCO photos are published."""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import subprocess

CACHE = Path("work/ab")
BASE = "https://huggingface.co/datasets/merve/coco/resolve/9e50abcdc1361852f34841af4939cbcd2d37c92f/"
LABELS = {3:"car",4:"motorcycle",6:"bus",8:"truck"}


def download(url, dest, expected=None):
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        tmp = dest.with_suffix(".partial")
        subprocess.run(["curl","--retry","3","--max-time","120","-fsSL",url,"-o",str(tmp)],check=True)
        tmp.replace(dest)
    if expected and sha256(dest.read_bytes()).hexdigest()!=expected:
        raise ValueError(f"Checksum mismatch for {dest}")
    return dest


def dataset():
    annotations = download(BASE+"annotations/instances_val2017.json", CACHE/"val.json",
        "e8c7f7908f1d7278341fae127d0da654f102f11bd7b21d8aeefa635b8c810b6f")
    obj = json.loads(annotations.read_bytes())
    groups = defaultdict(list)
    for a in obj["annotations"]:
        if a["category_id"] in LABELS:
            groups[a["image_id"]].append(a)
    pos, neg = [], []
    for im in sorted(obj["images"],key=lambda x:x["id"]):
        anns = groups[im["id"]]
        if any(a["iscrowd"] for a in anns):
            continue
        (pos if anns else neg).append((im,anns))
    return pos[:150]+neg[:50]


def photo(entry):
    name = entry[0]["file_name"]
    return download(BASE+"val2017/"+name,CACHE/name)


if __name__ == "__main__":
    with ThreadPoolExecutor(6) as pool:
        print("Local validation photos:", len(list(pool.map(photo,dataset()))))
