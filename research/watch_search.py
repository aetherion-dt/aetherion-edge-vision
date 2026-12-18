"""Multilingual scene retrieval with SigLIP 2. No generative event labels."""

from pathlib import Path
import json
import sys
import cv2
from PIL import Image
import torch
from transformers import AutoModel, AutoProcessor

REV = "75de2d55ec2d0b4efc50b3e9ad70dba96a7b2fa2"
QUERIES = [
    [
        "an excavator at a construction site",
        "공사 현장의 굴착기",
        "工事現場のショベルカー",
    ],
    ["people walking down a hallway", "복도를 걸어가는 사람들", "廊下を歩く人たち"],
    ["a white van in a parking lot", "주차장의 흰색 승합차", "駐車場の白いワゴン車"],
    ["a grassy strip next to a road", "도로 옆의 잔디밭", "道路脇の芝生"],
]


def main(model_dir, queries):
    torch.set_num_threads(4)
    processor = AutoProcessor.from_pretrained(
        model_dir, use_fast=True, local_files_only=True
    )
    model = AutoModel.from_pretrained(model_dir, local_files_only=True).eval()
    keys = ["G424", "bridge", "G423", "G340"]
    texts = queries or sum(QUERIES, [])
    text = processor(
        text=texts,
        padding="max_length",
        max_length=64,
        truncation=True,
        return_tensors="pt",
    )
    scores = []
    for key in keys:
        v = cv2.VideoCapture("media/watch/" + key + ".mp4")
        images = []
        for i in range(150):
            ok, im = v.read()
            if not ok:
                raise ValueError(key)
            if not i % 15:
                images.append(Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)))
        v.release()
        with torch.inference_mode():
            logits = model(
                **text, **processor(images=images, return_tensors="pt")
            ).logits_per_text
        scores.append(logits)
    rows = []
    for query, values in zip(texts, torch.stack(scores, 1)):
        rows.append(
            dict(
                query=query,
                clips={
                    k: [round(x, 4) for x in r.tolist()] for k, r in zip(keys, values)
                },
            )
        )
        print(query, keys[values.max(1).values.argmax().item()], flush=True)
    if not queries:
        Path("outputs/watch-search.json").write_text(
            json.dumps(
                dict(model="google/siglip2-base-patch16-224", revision=REV, rows=rows),
                ensure_ascii=False,
            )
            + "\n"
        )
    else:
        print(json.dumps(rows, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
