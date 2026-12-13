"""Atomic, hash-checked ONNX deployment to a local shadow slot only."""

from pathlib import Path
from hashlib import sha256
import json, tempfile, os, argparse
import numpy as np
import onnxruntime as ort

ROOT = Path("work/six")


def verified(blob, digest):
    if sha256(blob).hexdigest() != digest:
        raise ValueError("Unexpected model digest")
    session = ort.InferenceSession(blob, providers=["CPUExecutionProvider"])
    x = np.random.default_rng(7).normal(size=(1, 38, 30)).astype("float32")

    def run(a):
        result = session.run(["logit"], {"pose": a})[0]
        if result.shape != (1, a.shape[-1]) or not np.isfinite(result).all():
            raise ValueError("Invalid output")
        return result

    y = run(x)
    np.testing.assert_allclose(y[:, :12], run(x[:, :, :12]), atol=1e-4, rtol=1e-4)
    return session


def atomic(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, path)


def switch(folder, action):
    hashes = json.loads((ROOT / "freeze.json").read_text())
    pointer = folder / "slot.json"
    old = json.loads(pointer.read_text()) if pointer.exists() else {}
    if action == "rollback":
        target = old.get("previous")
        if not target:
            raise ValueError("No previous model")
        digest = target["sha256"]
        if len(digest) != 64 or not all(c in "0123456789abcdef" for c in digest):
            raise ValueError("Bad pointer")
        blob = (folder / (digest + ".onnx")).read_bytes()
    else:
        digest = hashes[action]
        target = {"name": action, "sha256": digest}
        blob = (ROOT / (action + ".onnx")).read_bytes()
    verified(blob, digest)
    folder.mkdir(parents=True, exist_ok=True)
    atomic(folder / (digest + ".onnx"), blob)
    if old.get("active") != target:
        atomic(
            pointer,
            json.dumps(dict(active=target, previous=old.get("active"))).encode(),
        )
    return target


def exercise():
    runs = []
    for _ in range(2):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            a = switch(folder, "frame")
            b = switch(folder, "gap")
            assert switch(folder, "rollback") == a
            bad = folder / (b["sha256"] + ".onnx")
            bad.write_bytes(b"invalid")
            try:
                switch(folder, "rollback")
            except ValueError:
                pass
            else:
                raise AssertionError("Corruption accepted")
            assert json.loads((folder / "slot.json").read_text())["active"] == a
            runs.append(
                dict(sequence=[a["name"], b["name"], a["name"]], corruptRejected=True)
            )
    return runs


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["frame", "tcn", "gap", "rollback", "test"])
    action = parser.parse_args().action
    print(
        json.dumps(exercise() if action == "test" else switch(ROOT / "shadow", action))
    )
