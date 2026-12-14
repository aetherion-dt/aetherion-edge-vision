"""Score one RGB frame per second for local text queries. No frame export."""

import argparse, json
from pathlib import Path
from retrieval_set import CLIPS
import cv2
import torch
from PIL import Image
from search import folder, queries
from transformers import AutoModel, AutoProcessor


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--query", help="English description. Results are printed only.")
    cli.add_argument("--video", type=Path, help="Single local file, requires --query")
    args = cli.parse_args()
    if args.video and (not args.query or not args.video.is_file()):
        cli.error("Use --video FILE --query TEXT")
    torch.set_num_threads(4)
    net = AutoModel.from_pretrained(folder, local_files_only=True).eval()
    proc = AutoProcessor.from_pretrained(folder, local_files_only=True)
    prompts = [args.query] if args.query else [q for q, _ in queries]
    hits = [[] for _ in prompts]
    inputs = [args.video] if args.video else sorted(Path("media", key + ".mp4") for key in CLIPS)
    for path in inputs:
        cap = cv2.VideoCapture(str(path))
        if not cap.isOpened():
            raise ValueError("Unreadable video")
        frames = []
        times = []

        def flush():
            batch = proc(
                text=prompts,
                images=frames,
                return_tensors="pt",
                padding="max_length",
                truncation=True,
            )
            with torch.inference_mode():
                scores = net(**batch).logits_per_text
            for row, values in zip(hits, scores):
                peak = int(values.argmax())
                row.append(
                    dict(
                        clip=path.stem if not args.video else "local",
                        t=times[peak],
                        score=round(float(values[peak]), 3),
                    )
                )
            frames.clear()
            times.clear()

        tick = 0
        while cap.grab():
            t = cap.get(cv2.CAP_PROP_POS_MSEC) / 1000
            if t + 1e-5 < tick:
                continue
            ok, image = cap.retrieve()
            if not ok:
                break
            tick += 1
            frames.append(Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB)))
            times.append(round(t, 3))
            if len(frames) == 8:
                flush()
        if frames:
            flush()
        cap.release()
    output = []
    for q, items in zip(prompts, hits):
        ranked = sorted(items, key=lambda r: -r["score"])
        seen = set()
        peaks = []
        for item in ranked:
            if not args.video and item["clip"] in seen:
                continue
            seen.add(item["clip"])
            peaks.append(item)
        output.append(dict(query=q, peaks=peaks[:5]))
    if args.query:
        print(json.dumps(output, indent=2))
    else:
        Path("outputs/moments.json").write_text(json.dumps(output, indent=2) + "\n")


if __name__ == "__main__":
    main()
