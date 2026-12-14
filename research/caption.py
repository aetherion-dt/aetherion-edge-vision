"""Optional local VLM on fixed public previews. Never calls a remote inference service."""

from pathlib import Path
from retrieval_set import CLIPS
import json, subprocess, time, os

os.environ["HF_HUB_OFFLINE"] = "1"
REV = "d039ab0d4b9311b617e8ffec1d06c8464364aeb3"
folder = Path("work/six/vlm")


def install():
    folder.mkdir(parents=True, exist_ok=True)
    for name in "added_tokens.json chat_template.json config.json generation_config.json merges.txt preprocessor_config.json processor_config.json special_tokens_map.json tokenizer.json tokenizer_config.json vocab.json model.safetensors".split():
        if (folder / name).exists():
            continue
        target = folder / (name + ".partial")
        subprocess.run(
            [
                "curl",
                "-fsSL",
                "--retry",
                "3",
                "https://huggingface.co/HuggingFaceTB/SmolVLM-256M-Instruct/resolve/"
                + REV
                + "/"
                + name,
                "-o",
                str(target),
            ],
            check=True,
        )
        target.replace(folder / name)


def run():
    from transformers import AutoProcessor, AutoModelForVision2Seq
    from PIL import Image
    import torch, psutil

    torch.set_num_threads(4)
    proc = AutoProcessor.from_pretrained(folder, local_files_only=True)
    model = AutoModelForVision2Seq.from_pretrained(folder, local_files_only=True).eval()
    prompt = proc.apply_chat_template(
        [
            {
                "role": "user",
                "content": [
                    {"type": "image"},
                    {
                        "type": "text",
                        "text": "Describe the visible setting in one brief sentence.",
                    },
                ],
            }
        ],
        add_generation_prompt=True,
    )
    data = {}
    for path in sorted(Path("media", key + ".jpg") for key in CLIPS):
        start = time.perf_counter()
        inputs = proc(
            text=prompt,
            images=[Image.open(path).convert("RGB").resize((480, 270))],
            return_tensors="pt",
        )
        with torch.inference_mode():
            tokens = model.generate(**inputs, max_new_tokens=30, do_sample=False)
        caption = proc.decode(
            tokens[0, inputs.input_ids.shape[1] :], skip_special_tokens=True
        )
        data[path.stem] = dict(
            text=caption,
            ms=round((time.perf_counter() - start) * 1000),
            rssMiB=round(psutil.Process().memory_info().rss / 2**20),
        )
        print(path.stem, caption, flush=True)
    Path("work/six/captions.json").write_text(json.dumps(data, indent=2))


if __name__ == "__main__":
    import sys

    if "--install" in sys.argv:
        install()
    run()
