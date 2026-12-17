"""Make a weights-free reconstruction recipe for one RF-DETR ONNX export.

The graph remains Apache-2.0. Remove every initializer payload, record how to
recover each from the exact fp32 safetensors conversion and verify the result.
Requires NumPy and ONNX. No network access and no checkpoint unpickling.
"""
from __future__ import annotations

import argparse
import base64
from hashlib import sha256
import json
from pathlib import Path
import zlib

import numpy as np
import onnx

SRC = "3ff440f626de4640ecc88e22eb824dcd76efbfae3d62806289d863151910a80e"
GRAPH = "e27b4391d79a120e0b2f7ff7aec37e7be36fbdcd7e993e799386d5c1f393ac58"
HUB = ("mnmly/rfdetr-keypoint-preview-mlx-fp32/resolve/"
       "ce617da80eed70b765b07b0a9988ecdaeaa6b9cd/model.safetensors")
CREDIT = ("RF-DETR Keypoint Preview, Roboflow, Inc., Apache-2.0. Converted with RF-DETR 1.13.2 "
          "to ONNX opset 17. Aetherion removed all initializer payloads and added a reconstruction "
          "table for mnmly's FP32 conversion. Model weights are obtained separately.")


def require(ok):
    if not ok:
        raise ValueError("Unexpected RF-DETR graph or source")


def digest(data):
    return sha256(data).hexdigest()


def lookup(raw):
    start = 8 + int.from_bytes(raw[:8], "little")
    tensors = json.loads(raw[8:start])
    tensors.pop("__metadata__", None)
    table = {}
    for name, spec in tensors.items():
        a, b = spec["data_offsets"]
        require(spec["dtype"] == "F32" and start % 4 == a % 4 == b % 4 == 0)
        v = np.frombuffer(raw, "<f4", offset=start + a, count=(b - a) // 4).reshape(spec["shape"])

        def part(value, pos):
            table[digest(value.tobytes())] = [pos, value.size, 0]
            if value.ndim == 2:
                table[digest(value.T.tobytes())] = [pos, *value.shape]

        part(v, start + a)
        if v.ndim in (1, 2) and v.shape[0] % 3 == 0:
            for j, chunk in enumerate(np.split(v, 3)):
                part(chunk, start + a + j * chunk.nbytes)
        if name in ("model.query_feat.weight", "model.refpoint_embed.weight"):
            part(v[:100], start + a)
    return table


def assemble(header, ops, source):
    """Independent local reconstruction. The web implementation uses uint32."""
    out = bytearray()
    cursor = 0
    for ptr, off, rows, cols in ops:
        size = ptr - len(out)
        require(0 <= size <= len(header) - cursor)
        out.extend(header[cursor:cursor+size])
        cursor += size
        part = source[off:off + rows * max(1, cols) * 4]
        if cols:
            part = np.frombuffer(part, "<u4").reshape(rows, cols).T.tobytes()
        out.extend(part)
    out.extend(header[cursor:])
    return bytes(out)


def build(graph, weights):
    require(digest(graph) == GRAPH and digest(weights) == SRC)
    model = onnx.load_model_from_string(graph)
    g = model.graph
    require(model.SerializeToString() == graph and len(g.initializer) == 538 and not g.sparse_initializer)
    table = lookup(weights)
    cursor, header, ops = 0, bytearray(), []
    for tensor in g.initializer:
        buf = tensor.raw_data
        require(buf and tensor.data_type == onnx.TensorProto.FLOAT and not tensor.external_data)
        serial = tensor.SerializeToString()
        # Locate the whole TensorProto first so even a scalar is unambiguous.
        node = graph.find(serial, cursor)
        require(node >= cursor and serial.endswith(buf))
        ptr = node + len(serial) - len(buf)
        header.extend(graph[cursor:ptr])
        offset, n, m = table[digest(buf)]
        require(n * max(1, m) * 4 == len(buf))
        ops.append([ptr, offset, n, m])
        cursor = ptr + len(buf)
    header.extend(graph[cursor:])
    require(len(graph) - len(header) == 143793720)
    require(assemble(header, ops, weights) == graph)
    zipper = zlib.compressobj(9, wbits=31)
    packed = bytearray(zipper.compress(header) + zipper.flush())
    packed[9] = 255
    return dict(schema=1, credit=CREDIT, license="Apache-2.0",
                source=[HUB, len(weights), SRC], output=[len(graph), GRAPH],
                structure=[len(header), digest(header), base64.b64encode(packed).decode("ascii")],
                ops=ops)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("onnx", type=Path)
    parser.add_argument("safetensors", type=Path)
    parser.add_argument("--write", type=Path)
    args = parser.parse_args()
    recipe = build(args.onnx.read_bytes(), args.safetensors.read_bytes())
    if args.write:
        args.write.open("x").write(json.dumps(recipe, separators=(",", ":")) + "\n")
    else:
        old = json.loads((Path(__file__).resolve().parents[1] / "outputs/torso-layout.json").read_bytes())
        # zlib versions may compress identically structured graphs differently.
        ref = old["structure"]
        require(digest(zlib.decompress(base64.b64decode(ref[2]), 31)) == ref[1])
        recipe["structure"][2] = ref[2]
        require(recipe == old)
    print(len(recipe["ops"]), "reconstructed tensors,", recipe["structure"][0], "structure bytes")


if __name__ == "__main__":
    main()
