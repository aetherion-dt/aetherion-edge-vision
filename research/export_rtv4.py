"""Local, verified RT-DETRv4-S export for the person trial. Run from the repo root.

Uses the upstream config and deployment API, without distributing either the
upstream implementation or its checkpoint. See docs/detector-trial.md.
"""

import hashlib
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
import onnx
import onnxruntime as ort
import torch

ROOT = Path("work/evidence/rtv4")
REPO = ROOT / "upstream"
PTH = ROOT / "rtv4_s.pth"
OUT = ROOT / "rtv4-s.onnx"
REV = "55fefaaed7efe2a5f72d0a18fd4e05965e35c292"
CHECKPOINT = "238a3f6537bf3b75b55e73f91f9d4cec8d21259b4908b3f21896f3e038b5a3ee"


def export():
    rev = subprocess.check_output(
        ["git", "-C", str(REPO), "rev-parse", "HEAD"], text=True
    ).strip()
    if rev != REV or subprocess.check_output(
        ["git", "-C", str(REPO), "status", "--porcelain", "-uno"]
    ):
        raise ValueError("Expected a clean pinned upstream checkout")
    if hashlib.sha256(PTH.read_bytes()).hexdigest() != CHECKPOINT:
        raise ValueError("Unexpected checkpoint")
    sys.path.insert(0, str(REPO.resolve()))
    from engine.core import YAMLConfig

    torch.manual_seed(26)
    torch.set_num_threads(4)
    config = YAMLConfig(
        str(REPO / "configs/rtv4/rtv4_hgnetv2_s_coco.yml"), resume=str(PTH)
    )
    config.yaml_cfg["HGNetv2"]["pretrained"] = False
    params = torch.load(PTH, weights_only=True, map_location="cpu")["ema"]["module"]
    config.model.load_state_dict(params, strict=True)

    class Deployment(torch.nn.Module):
        def __init__(self):
            super().__init__()
            self.net = config.model.deploy()
            self.decode = config.postprocessor.deploy()
            # Scale xyxy to [0, 1] for browser drawing and COCO matching.
            self.register_buffer("size", torch.ones((1, 2), dtype=torch.long))

        def forward(self, pixels):
            labels, boxes, scores = self.decode(self.net(pixels), self.size)
            return torch.cat(
                [boxes, scores.unsqueeze(-1), labels.float().unsqueeze(-1)], dim=-1
            )

    model = Deployment().eval()
    sample = torch.rand(1, 3, 640, 640)
    with torch.no_grad():
        reference = model(sample).numpy()
        torch.onnx.export(
            model,
            sample,
            OUT,
            input_names=["images"],
            output_names=["detections"],
            opset_version=17,
            dynamo=False,
            do_constant_folding=True,
        )
    onnx.checker.check_model(str(OUT))
    sess = ort.InferenceSession(str(OUT), providers=["CPUExecutionProvider"])
    result = sess.run(None, {"images": sample.numpy()})[0]
    assert result.shape == reference.shape == (1, 300, 6)
    # Ties between the lowest ranked classes can reorder queries.
    np.testing.assert_allclose(
        result[0, :, 4], reference[0, :, 4], rtol=1e-3, atol=1e-4
    )
    actual = hashlib.sha256(OUT.read_bytes()).hexdigest()
    expected = json.loads(Path("outputs/detector-trial.json").read_bytes())["weights"][
        1
    ]
    print(OUT, OUT.stat().st_size, actual)
    if actual != expected:
        raise ValueError(
            "Export differs from the study profile. Check upstream commit and toolchain."
        )


if __name__ == "__main__":
    export()
