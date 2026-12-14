"""Rank public thumbnails, not individuals. No image embeddings are published."""

from pathlib import Path
from retrieval_set import CLIPS
import json, subprocess, os

os.environ["HF_HUB_OFFLINE"] = "1"
REV = "7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed"
folder = Path("work/six/siglip")
queries = [
    ("construction workers wearing helmets", ["works", "helmet"]),
    ("an outdoor parking lot with parked cars", ["parking"]),
    ("pedestrians walking inside a train station", ["hall"]),
    ("a crowded city crosswalk", ["crowd", "crossing"]),
    ("a street with vehicles at night", ["night"]),
    ("a house during a firefighting exercise", ["burn"]),
    ("a person in a room with a blue tiled floor", ["fall", "pickup", "ppe"]),
    ("a small open flame", ["fire"]),
]


def run():
    import torch
    from PIL import Image
    from transformers import AutoModel, AutoProcessor

    torch.set_num_threads(4)
    model = AutoModel.from_pretrained(folder, local_files_only=True).eval()
    processor = AutoProcessor.from_pretrained(folder, local_files_only=True)
    paths = sorted(Path("media", key + ".jpg") for key in CLIPS)
    images = [Image.open(f).convert("RGB") for f in paths]
    batch = processor(
        text=[q for q, _ in queries],
        images=images,
        padding="max_length",
        return_tensors="pt",
    )
    with torch.inference_mode():
        out = model(**batch)

    def rank(scores):
        return [paths[i].stem for i in scores.argsort(descending=True)]

    report = []
    for (q, targets), scores in zip(queries, out.logits_per_text):
        ranked = rank(scores)
        report.append(
            dict(
                q=q,
                targets=targets,
                ranked=ranked,
                recall=len(set(targets) & set(ranked[:5])) / len(targets),
            )
        )
    similar = {
        p.stem: [k for k in rank(row) if k != p.stem]
        for p, row in zip(paths, out.image_embeds @ out.image_embeds.T)
    }
    Path("outputs/retrieval.json").write_text(
        json.dumps(dict(queries=report, similar=similar), indent=2) + "\n"
    )


if __name__ == "__main__":
    import sys

    if "--install" in sys.argv:
        folder.mkdir(parents=True, exist_ok=True)
        for name in "config.json preprocessor_config.json special_tokens_map.json spiece.model tokenizer.json tokenizer_config.json model.safetensors".split():
            if (folder / name).exists():
                continue
            tmp = folder / (name + ".partial")
            subprocess.run(
                [
                    "curl",
                    "-fsSL",
                    "--retry",
                    "3",
                    "https://huggingface.co/google/siglip-base-patch16-224/resolve/"
                    + REV
                    + "/"
                    + name,
                    "-o",
                    str(tmp),
                ],
                check=True,
            )
            tmp.replace(folder / name)
    run()
