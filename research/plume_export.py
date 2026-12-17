"""Optional research-only conversion of a separately obtained, pinned checkpoint.

Read docs/plume.md and the upstream license before use. No network access,
remote code, training files or public deployment. The output stays in work/.
"""
import argparse
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import sys

if __package__:
    from . import plume_parameters as params
else:
    import plume_parameters as params

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT/"work"/"plume"
check = params.check
SIZES = (640, 928)


def block_network(event, _args):
    if event in ("socket.connect", "socket.getaddrinfo", "socket.bind", "socket.sendto"):
        raise PermissionError("Offline conversion only")


def local_config():
    check(WORK.resolve() == WORK and WORK.is_dir(), "Supply the local model first")
    for name, value in (("YOLO_OFFLINE", "true"), ("YOLO_AUTOINSTALL", "false"),
                        ("YOLO_VERBOSE", "false"), ("YOLO_CONFIG_DIR", str(WORK/"local"/"ultra")),
                        ("MPLCONFIGDIR", str(WORK/"local"/"plt"))):
        os.environ[name] = value


def graph():
    """Use the locally installed framework's architecture and the card's dense head."""
    import torch
    import ultralytics
    from ultralytics.nn.tasks import DetectionModel
    check(ultralytics.__version__ == "8.4.226", "Use the checkpoint's framework version")
    torch.manual_seed(0)
    torch.set_num_threads(4)
    net = DetectionModel("yolo26s.yaml", nc=2, verbose=False)
    w = params.load(WORK/"viewer.pt", net.yaml)
    check(len(w) == 708 and sum(v.size for v in w.values()) == 9987510)
    state = net.state_dict()
    check(set(state) == set(w) and all(tuple(state[k].shape) == v.shape for k, v in w.items()))
    net.load_state_dict({k: torch.from_numpy(v) for k, v in w.items()}, strict=True)
    net.eval().requires_grad_(False)
    head = net.model[-1]
    check(head.reg_max == 1 and not head.end2end and head.nc == 2)
    head.export, head.format, head.dynamic = True, "onnx", False
    return net


def charts(size):
    """Fixed procedural test signals. No evaluation or rehearsal images."""
    import numpy as np
    y, x = np.mgrid[0:size, 0:size]
    pattern = np.stack([x % 256, y % 256, (31*(x//7)+11*(y//19)) % 256]).astype(np.uint8)
    return [np.full((1, 3, size, size), 114/255, np.float32),
            pattern[None, ...].astype(np.float32)/255]


def build(size):
    import numpy as np
    import onnx
    import onnxruntime as ort
    import torch
    check(size in SIZES)
    anchors = sum((size//stride)**2 for stride in (8, 16, 32))
    net = graph()
    data = charts(size)
    inp = [torch.from_numpy(a) for a in data]
    with torch.inference_mode():
        reference = [net(item).numpy().copy() for item in inp]
        net.fuse(verbose=False)
        check(net(inp[0]).shape == (1, 6, anchors))
    payload = BytesIO()
    with torch.no_grad():
        torch.onnx.export(net, (inp[0],), payload, input_names=["images"],
                          output_names=["output0"], opset_version=18, dynamo=False,
                          export_params=True, do_constant_folding=True)
    graph_file = onnx.load_model_from_string(payload.getvalue())
    check(all(not node.domain for node in graph_file.graph.node))
    check(not any(v.external_data for v in graph_file.graph.initializer))
    check(not any("dfl" in n.name.lower() for n in graph_file.graph.node))
    onnx.helper.set_model_props(graph_file, {
        "source": "fireviewer/yolo26s-flame-smoke-V3-928px-v3-e30",
        "revision": params.REVISION,
        "source_sha256": params.VIEWER,
        "license": "AGPL-3.0",
        "names": "{0: 'flame', 1: 'smoke'}",
        "branch": "dense, end2end=False, no NMS, inference only",
    })
    onnx.checker.check_model(graph_file)
    blob = graph_file.SerializeToString(deterministic=True)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    sess = ort.InferenceSession(blob, options, providers=["CPUExecutionProvider"])
    tests = []
    for a, vec in zip(data, reference):
        out, = sess.run(None, {"images": a})
        check(vec.shape == out.shape == (1, 6, anchors) and np.isfinite(out).all())
        diff = np.abs(out-vec)
        bbox = float(diff[:, :4].max())
        scores = float(diff[:, 4:].max())
        check(bbox < .1 and scores < .0001, "Check export parity")
        tests.append({"boxesPX": bbox, "scores": scores})
    log = dict(source=params.VIEWER, onnx=onnx.__version__, torch=torch.__version__,
               runtime=ort.__version__, numpy=np.__version__, graphs=len(graph_file.graph.node),
               sha256=sha256(blob).hexdigest(), size=len(blob), testCharts=tests)
    return blob, log


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--size", choices=SIZES, type=int, default=928)
    cli.add_argument("--repeat", action="store_true")
    args = cli.parse_args()
    sys.addaudithook(block_network)
    os.umask(0o077)
    local_config()
    base = "repeat" if args.repeat else "viewer"
    target = WORK/(base+("640" if args.size == 640 else "")+".onnx")
    check(not target.exists() and not target.is_symlink(), "Use a new file in work/plume")
    value, log = build(args.size)
    with target.open("xb") as f:
        f.write(value)
    print(json.dumps(log, sort_keys=True, allow_nan=False))


if __name__ == "__main__":
    main()
