"""Compare RF-DETR Seg Nano's pinned Transformers weights with the ONNX mirror.

Uses only the 12 previously published synthetic validation stills. Neither
checkpoint nor renderer is a ground truth. Nothing is downloaded by default.
"""
from __future__ import annotations

from argparse import ArgumentParser
from hashlib import sha256
from importlib.metadata import version
import json
import os
from pathlib import Path

if __package__:
    from . import zoom_measure as det
else:
    import zoom_measure as det

z, check = det.z, det.check
MODEL = det.MODELS[1]
GRAPH, WEIGHTS, CONFIG = (MODEL, MODEL["check"]["weights"], MODEL["check"]["config"])
ROOT = z.HERE.parent
EXAMPLES = ROOT / "outputs/zoom-examples.json"
PIN = "2e3ed9e42b68ede576e088c6f6a896c4a336c652a2399378fc1ba532e10bf012"


def verify(directory, download):
    paths = []
    for info in (GRAPH, WEIGHTS, CONFIG):
        url = info["source"]
        name = url.rsplit("/", 1)[1]
        local = directory / name
        check(local.resolve() == local, "Expected a plain local cache")
        spec = dict(path=name, **info)
        if download:
            z.src.fetch_checked(local, url, spec)
        z.src.verify_file(local, spec)
        paths.append(local)
    return paths


def models(directory, download):
    graph, weights, config = verify(directory, download)
    os.environ.update(HF_HUB_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1")
    import onnxruntime as ort
    import torch
    from transformers import RfDetrConfig, RfDetrForInstanceSegmentation
    from safetensors.torch import load_file

    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    opts = ort.SessionOptions()
    opts.intra_op_num_threads, opts.inter_op_num_threads = 4, 1
    net = ort.InferenceSession(str(graph), opts, providers=["CPUExecutionProvider"])
    # Load only the two verified upstream files, never arbitrary Python from the cache.
    cfg = RfDetrConfig.from_json_file(str(config))
    official, info = RfDetrForInstanceSegmentation.from_pretrained(
        None, config=cfg, state_dict=load_file(str(weights), device="cpu"),
        local_files_only=True, trust_remote_code=False, attn_implementation="eager",
        output_loading_info=True,
    )
    check(not any(info.values()), "Unexpected parameters loading the upstream model")
    official.eval()
    return net, official


def pair_data(graph, official, tile):
    import numpy as np
    from scipy.optimize import linear_sum_assignment

    check([list(a.shape) for a in graph] == [[1, 100, 4], [1, 100, 91], [1, 100, 78, 78]]
          and all(a.shape == b.shape and np.isfinite(a).all() and np.isfinite(b).all()
                  for a, b in zip(graph, official)), "Unexpected model output")
    u, v, w = [a[0] for a in graph]
    a, b, d = [x[0] for x in official]
    ids, lookup = linear_sum_assignment(np.abs(u[:, None] - a[None]).sum(-1))
    check(np.array_equal(np.arange(len(ids)), ids), "Incomplete assignment")

    def kept(out):
        return {row for box, row in det.unpack(out, 1, tile) if box[4] >= det.CUTS[1]}

    left, right = kept(graph), kept(official)
    l = np.array([j in left for j in ids])
    r = np.array([j in right for j in lookup])
    common = l & r
    x0 = w[common] > 0
    x1 = d[lookup[common]] > 0
    union = np.logical_or(x0, x1).sum((1, 2))
    overlap = np.logical_and(x0, x1).sum((1, 2))
    # When both masks are empty, count them but leave the IoU undefined.
    mask = overlap[union > 0] / union[union > 0]

    def corners(box):
        return np.column_stack((box[:, :2] - box[:, 2:]/2, box[:, :2] + box[:, 2:]/2))

    wh = [det.SIDE]*2 if tile is not None else [det.WIDTH, det.HEIGHT]
    diff = np.abs(corners(u.astype("d")) - corners(a[lookup].astype("d"))) * (wh*2)

    def probability(logits):
        return 1/(1 + np.exp(-np.clip(logits[:, 1].astype("d"), -80, 80)))

    scores = np.abs(probability(v) - probability(b[lookup]))

    def peak(values):
        return round(float(np.max(values)), 9) if values.size else None

    return dict(onnx=len(left), upstream=len(right), common=int(common.sum()),
                onnxOnly=int((l & ~r).sum()), upstreamOnly=int((r & ~l).sum()),
                changedBits=int((x0 != x1).sum()), bothEmpty=int((union == 0).sum()),
                minMaskIoU=round(float(np.min(mask)), 9) if mask.size else None,
                maxCornerPx=peak(diff[common]), maxScoreGap=peak(scores[common]),
                allQueryMaxCornerPx=peak(diff), allQueryMaxScoreGap=peak(scores))


def summary(rows):
    totals = {k: sum(v[k] for v in rows) for k in
              ("onnx", "upstream", "common", "onnxOnly", "upstreamOnly", "changedBits", "bothEmpty")}
    for k in ("minMaskIoU", "maxCornerPx", "maxScoreGap", "allQueryMaxCornerPx", "allQueryMaxScoreGap"):
        totals[k] = (min if k == "minMaskIoU" else max)((v[k] for v in rows if v[k] is not None), default=None)
    return dict(passes=len(rows), **totals)


def run(cache, download=False):
    check(z.src.digest(EXAMPLES) == PIN, "Unexpected prior examples")
    cases = json.loads(EXAMPLES.read_bytes())["examples"]
    check(len(cases) == 12, "Expected 12 images")
    net, official = models(cache, download)
    import cv2
    import numpy as np
    import torch
    from PIL import Image

    cv2.setNumThreads(1)
    samples, crops, alternate = [], [], []

    @torch.inference_mode()
    def compare(pixels, name, tile=None, record=None):
        tensor = det.tensor(pixels, 1)
        graph = net.run(None, {"input": tensor})
        if record is not None:
            check(sha256(tensor.astype("<f4", copy=False)).hexdigest() == record["tensor"],
                  "Different input tensor")
        ref = official(pixel_values=torch.from_numpy(tensor))
        fields = (ref.pred_boxes, ref.logits, ref.pred_masks)
        row = pair_data(graph, [v.detach().numpy() for v in fields], tile)
        return dict(file=name, region=None if tile is None else tile+1, **row)

    for case in cases:
        name = case["still"]
        path = ROOT / "media/warehouse" / name
        check(z.src.digest(path) == case["sha256"], "Changed preview")
        image = cv2.imread(str(path))
        views = case["methods"][1]["views"]
        samples.append(compare(image, name, record=views[0]))
        for j, (x, y) in enumerate(det.WINDOWS):
            tile = image[y:y+det.SIDE, x:x+det.SIDE]
            crops.append(compare(tile, name, j, views[j+1]))
        with Image.open(path) as im:
            pil = im.convert("RGB").resize((312, 312), Image.Resampling.BILINEAR)
            alternate.append(compare(np.asarray(pil)[:, :, ::-1], name))
        print(name, flush=True)
    return dict(
        schema=1, model=MODEL["name"], plan=z.PLAN_HASH, examples=PIN,
        source="NVIDIA Physical AI Smart Spaces · MTMC_Tracking_2026 · 020/021 · CC BY 4.0",
        note="Synthetic validation examples only. Candidate agreement does not measure mask accuracy.",
        package={name: version(name) for name in ("torch", "torchvision", "transformers", "safetensors",
                 "scipy", "numpy", "pillow", "onnxruntime", "opencv-python-headless")},
        digests={k: v["sha256"] for k, v in zip(("onnx", "upstream", "config"), (GRAPH, WEIGHTS, CONFIG))},
        pairing="One-to-one minimum total L1 over 100 normalized cx,cy,w,h rows per image, before filtering.",
        retain="Top 100 query-class logits, class 1, score rounded to 1e-6 >= 0.50, positive clipped area. Before merging.",
        units="Common retained pairs. Absolute unrounded corner shift in source pixels, score difference, mask logits > 0. All-query maxima include rejected queries.",
        resize="OpenCV INTER_LINEAR for full and crops. PIL bilinear is a separate full-frame cross-check.",
        full=summary(samples), crops=summary(crops), both=summary(samples+crops), pil=summary(alternate),
        comparisons=samples+crops, pilComparisons=alternate,
    )


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path, default=ROOT/"work/zoom/weights")
    parser.add_argument("--download", action="store_true")
    args = parser.parse_args()
    result = run(args.cache.resolve(), args.download)
    det.save_one(args.output, result)
    print(json.dumps(result["both"], indent=2))
