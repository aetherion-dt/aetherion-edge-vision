"""Check two public posters against the upstream RF-DETR postprocessor and network.

Run in the inference environment. Use --export-python for the separate
rfdetr environment. Never load an unverified checkpoint or unpickle the
intermediate tensors. The two processes exchange arrays through a pipe.
"""
import argparse
from hashlib import sha256
from io import BytesIO
import os
from pathlib import Path
import subprocess
import sys

import numpy as np

POSTERS = {
    "media/hall.jpg": "0deec94cdb77e7fcc207cc8e61a2f0f961289e1a3a43335bbfb98758549b464c",
    "media/field/slab.jpg": "dffea5c7e0120070e25a550827c676522b7e37256088aa29fe593effd1ecf3c9",
}
CHECKPOINT = "2b70ddf51d2b9e026b340030c7d9bd2cdca2532d081ec16fce8d1695b0ce6d98"


def require(ok, kind):
    if not ok:
        raise ValueError(kind)


def collect(graph):
    if __package__:
        from . import torso_collect as c
    else:
        import torso_collect as c
    model = c.open_model(graph, "rf", c.verified_plan())
    payload = {}
    for i, (name, digest) in enumerate(POSTERS.items()):
        path = c.d.ROOT / name
        require(sha256(path.read_bytes()).hexdigest() == digest, "Changed public poster")
        image = c.cv2.cvtColor(c.cv2.imread(str(path)), c.cv2.COLOR_BGR2RGB)
        x, geom = c.prepare(image, "rf", (0, 0))
        a, b, e = model.run(None, {"input": x})
        rows = c.rf_pose((a, b, e), geom)
        values = dict(x=x, size=[geom[1], geom[0]], pred_boxes=a, pred_logits=b, pred_keypoints=e,
                      index=[p.index for p in rows], score=[p.score for p in rows],
                      points=[p.points for p in rows], boxes=[p.box for p in rows])
        payload.update({str(i) + k: v for k, v in values.items()})
    stream = BytesIO()
    np.savez(stream, **payload)
    return stream.getvalue()


def compare(checkpoint):
    require(not checkpoint.is_symlink() and sha256(checkpoint.read_bytes()).hexdigest() == CHECKPOINT,
            "Official checkpoint required")
    os.environ.update(TORCH_FORCE_WEIGHTS_ONLY_LOAD="1", HF_HUB_OFFLINE="1",
                      TRANSFORMERS_OFFLINE="1", DO_NOT_TRACK="1",
                      RFDETR_DISABLE_TELEMETRY="1", RFDETR_NO_TELEMETRY="1",
                      HF_HUB_DISABLE_TELEMETRY="1")
    import torch
    from rfdetr import RFDETRKeypointPreview
    from rfdetr.models.postprocess import PostProcess

    require(not torch.serialization.get_unsafe_globals_in_checkpoint(checkpoint), "Unexpected globals")
    torch.manual_seed(8874)
    torch.set_num_threads(2)
    torch.set_num_interop_threads(1)
    model = RFDETRKeypointPreview(device="cpu", pretrain_weights=str(checkpoint.resolve()), trust_checkpoint=False)
    net = model.model.model.eval()
    decoder = PostProcess(num_select=100, num_keypoints_per_class=[0, 17], trace_alpha=.2)
    with np.load(BytesIO(sys.stdin.buffer.read()), allow_pickle=False) as bank, torch.no_grad():
        for i, name in enumerate(POSTERS):
            def get(key):
                return bank[str(i) + key]

            size = torch.from_numpy(get("size")[None, :])
            h, w = size[0].tolist()
            raw = {k: torch.from_numpy(get(k)) for k in ("pred_boxes", "pred_logits", "pred_keypoints")}
            out = decoder(raw, size)[0]
            ids = {int(q): j for j, (q, label) in enumerate(zip(out["query_indices"], out["labels"])) if label == 1}
            take = [ids[int(q)] for q in get("index")]
            score = np.abs(out["scores"][take].numpy() - get("score")).max()
            boxes = np.abs(out["boxes"][take].numpy() - np.clip(get("boxes"), [0]*4, [w, h, w, h])).max()
            points = np.abs(out["keypoints"][take].numpy() - get("points")).max()
            require(len(take) == len(ids) and score < 1e-6 and max(boxes, points) < .001, "Decoder disagreement")

            def selected(outputs):
                use = (outputs["labels"] == 1) & (outputs["scores"] >= .25)
                idx = outputs["scores"][use].argsort(descending=True)
                return [outputs[k][use][idx].numpy() for k in ("scores", "boxes", "keypoints")]

            ref = selected(decoder(net(torch.from_numpy(get("x"))), size)[0])
            actual = selected(out)
            require(len(ref[0]) == len(actual[0]), "Count mismatch")
            delta = [float(np.max(np.abs(x-y), initial=0)) for x, y in zip(actual, ref)]
            require(delta[0] < .0001 and max(delta[1:]) < .01, "Export disagreement")
            print(name, len(ids), "queries", "decoder maxima", *(float(v) for v in (score, boxes, points)))
            print(name, len(actual[0]), "scores at least 0.25", "export maxima", delta)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("checkpoint", type=Path)
    cli.add_argument("--onnx", type=Path)
    cli.add_argument("--export-python", type=Path)
    cli.add_argument("--reference", action="store_true", help=argparse.SUPPRESS)
    args = cli.parse_args()
    if args.reference:
        compare(args.checkpoint)
    elif args.onnx and args.export_python:
        subprocess.run([args.export_python, "-I", "-B", __file__, args.checkpoint, "--reference"],
                       input=collect(args.onnx), check=True)
    else:
        cli.error("Provide --onnx and --export-python")
