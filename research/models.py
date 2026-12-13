"""Fetch fixed releases and verify the exact ONNX weights used by the viewer."""
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen

MODELS = {
    "ppe": ("haroonx02/construction-ppe-yolo11n/resolve/ca72a12b15efcbcac31b5f4664f7bd9771914459/onnx/yolo11n_ppe.onnx",
            "86b1681ce1142e35c34ce9330a83d0ea17db7039b9b576ad2256c84737ad85e5"),
    "vehicle": ("webnn/yolo11n/resolve/9c5acfdd74aaff2d0f47c51b878506361039a51f/onnx/yolo11n.onnx",
                "7d8fd1717d9d5bbab6986cd134afb620649c7a394303d55b1e09fc00804cc5c1"),
    "fire": ("sumit96verma/fire_detection/resolve/dcbb35294c4357cba4b30e85a8ae46b0b5513054/models/fire_detection.onnx",
             "ffd84518c8942daa0c2a1efee6947150d26d32fa3606170debbb51598637429e"),
}

if __name__ == "__main__":
    folder = Path("work/models")
    folder.mkdir(parents=True, exist_ok=True)
    for name, (source, digest) in MODELS.items():
        target = folder / (name + ".onnx")
        if target.exists():
            data = target.read_bytes()
        else:
            with urlopen("https://huggingface.co/" + source, timeout=90) as response:
                data = response.read()
        if sha256(data).hexdigest() != digest:
            raise ValueError(f"Checksum failed for {name}")
        if not target.exists():
            with target.open("xb") as output:
                output.write(data)
        print(name, digest)
