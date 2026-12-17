"""Export the exact CPU ONNX graph for the annotated torso experiment.

Use a separate offline Python 3.12 environment with research/torso-export.txt.
The only accepted input is the frozen official checkpoint. The browser path
never reads a pickle. It assembles the same byte stream from safetensors.
"""
from argparse import ArgumentParser
from hashlib import sha256
import os
from pathlib import Path

SOURCE = "2b70ddf51d2b9e026b340030c7d9bd2cdca2532d081ec16fce8d1695b0ce6d98"
GRAPH = "e27b4391d79a120e0b2f7ff7aec37e7be36fbdcd7e993e799386d5c1f393ac58"


def main(checkpoint, folder):
    if checkpoint.is_symlink() or sha256(checkpoint.read_bytes()).hexdigest() != SOURCE:
        raise ValueError("The official RF-DETR Keypoint Preview fingerprint is required")
    if folder.exists():
        raise ValueError("Choose an unused local output directory")
    os.environ.update(TORCH_FORCE_WEIGHTS_ONLY_LOAD="1", HF_HUB_OFFLINE="1",
                      TRANSFORMERS_OFFLINE="1", DO_NOT_TRACK="1",
                      RFDETR_DISABLE_TELEMETRY="1", RFDETR_NO_TELEMETRY="1",
                      HF_HUB_DISABLE_TELEMETRY="1")
    import torch
    import onnx
    from rfdetr import RFDETRKeypointPreview

    if torch.serialization.get_unsafe_globals_in_checkpoint(checkpoint):
        raise ValueError("Unexpected PyTorch globals")
    torch.manual_seed(8874)
    torch.set_num_threads(2)
    torch.set_num_interop_threads(1)
    net = RFDETRKeypointPreview(device="cpu", pretrain_weights=str(checkpoint.resolve()), trust_checkpoint=False)
    folder.mkdir(mode=0o700)
    out = net.export(output_dir=str(folder.resolve()), batch_size=1, opset_version=17, verbose=False, format="onnx")
    onnx.checker.check_model(str(out))
    if sha256(Path(out).read_bytes()).hexdigest() != GRAPH:
        raise ValueError("Export differs from reference. Check dependencies and platform")
    print(GRAPH, Path(out).name)


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("checkpoint", type=Path)
    cli.add_argument("folder", type=Path)
    args = cli.parse_args()
    main(args.checkpoint, args.folder)
