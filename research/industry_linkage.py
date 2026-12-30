"""Joint centres and calibrated landmarks for the visual reconstruction.

The meshes are illustrative; these positions are derived from Paddy Data's
kinematics and selected stereo correspondences. The decision rules never
read this file. No external meshes, paths or robot controls are used.
"""

import argparse
import json
import xml.etree.ElementTree as ET
from pathlib import Path

import cv2
import numpy as np
import pyarrow.parquet as pq
from scipy.spatial.transform import Rotation

if __package__:
    from .industry_rgbd import CLIPS
else:
    from industry_rgbd import CLIPS

# Manually marked corresponding pixels in each 320x180 review frame. Some are
# blurred or occluded. Static marks are bin rim corners and the divider. Moving
# marks approximate the loose end before transfer and the bundle during a fall.
LANDMARKS = {
    "leftBack": [44, 103, 31, 29],
    "leftInner": [147, 105, 150, 27],
    "leftRim": [139, 134, 154, 140],
    "rightBack": [152, 81, 156, 3],
    "rightRim": [155, 130, 164, 120],
    "divider": [255, 131, 235, 117],
}
ANCHORS = {
    2: {
        510: [113, 176, 139, 121],
        580: [113, 172, 143, 116],
        710: [117, 135, 139, 93],
        760: [102, 89, 108, 61],
        816: [98, 90, 98, 55],
        866: [117, 51, 116, 27],
        916: [118, 48, 126, 27],
        970: [118, 49, 116, 24],
        980: [92, 70, 97, 47],
        982: [94, 82, 103, 65],
        984: [89, 131, 104, 86],
        988: [90, 146, 103, 96],
    },
    3: {
        440: [86, 100, 86, 74],
        528: [104, 46, 99, 24],
        590: [114, 34, 110, 17],
        662: [72, 44, 80, 54],
        734: [98, 40, 101, 37],
        758: [176, 43, 191, 56],
        778: [218, 52, 233, 58],
        804: [232, 64, 251, 46],
        816: [245, 77, 259, 57],
        818: [269, 85, 273, 61],
        820: [275, 105, 270, 80],
        824: [285, 117, 276, 86],
    },
}
FLIP = np.diag([1, -1, -1])


def arm_pose(joints, transform, state, side, expected):
    matrix = transform.copy()
    chain = [matrix[:3, 3]]
    for k in range(7):
        joint = joints[f"{side}_link{k + 1}"]
        offset = joint.find("origin")
        pose = np.eye(4)
        pose[:3, 3] = np.fromstring(offset.get("xyz"), sep=" ")
        orientation = Rotation.from_euler("xyz", np.fromstring(offset.get("rpy"), sep=" "))
        angle = Rotation.from_rotvec(
            np.fromstring(joint.find("axis").get("xyz"), sep=" ") * state[k]
        )
        pose[:3, :3] = (orientation * angle).as_matrix()
        matrix = matrix @ pose
        chain.append(matrix[:3, 3])
    tip = matrix.copy()
    for name in ["_xarm_gripper_base_link", "_link_tcp"]:
        offset = joints[side + name].find("origin")
        tip[:3, 3] += tip[:3, :3] @ np.fromstring(offset.get("xyz"), sep=" ")
    actual = transform[:3, :3] @ expected[:3] + transform[:3, 3]
    error_mm = float(np.linalg.norm(tip[:3, 3] - actual) * 1000)
    if error_mm > 0.01:
        raise ValueError("Forward kinematics mismatch")
    xyz = np.array(chain) @ FLIP * 1000
    axes = FLIP @ matrix[:3, :3]
    return np.r_[xyz.ravel().round(2), axes.ravel().round(6)].tolist(), error_mm


def build(root):
    joints = {
        j.find("child").get("link"): j
        for j in ET.parse(root / "meta/paddy/robot_description.urdf").getroot().findall("joint")
    }
    cameras = json.loads((root / "meta/cameras.json").read_text())["cameras"]

    def to_camera(name, side):
        ext = cameras["camera_" + name]["extrinsics"][side + "_link_base"]
        return np.linalg.inv(np.array(ext["base_T_cam"]))

    front = [to_camera("bottom", s) for s in ("Left", "Right")]
    top = to_camera("top", "Left") @ np.linalg.inv(front[0])

    def pair(pixels):
        params, uv = [], []
        for j, (sensor, scale) in enumerate((("bottom", 4.0), ("top", 6.0))):
            cam = cameras["camera_" + sensor]
            k, d = np.array(cam["K"]).reshape(3, 3), np.array(cam["D"])
            params.append((k, d, scale))
            coords = np.array(pixels[j * 2 : j * 2 + 2]) * scale
            uv.append(cv2.undistortPoints(coords.reshape(1, 1, 2), k, d).reshape(2, 1))
        h = cv2.triangulatePoints(np.eye(3, 4), top[:3], *uv).ravel()
        point = h / h[3]
        errors = []
        for j, (p, (k, d, scale)) in enumerate(zip([point, top @ point], params)):
            reproj = cv2.projectPoints(p[:3], np.zeros(3), np.zeros(3), k, d)[0].ravel() / scale
            errors.append(round(float(np.linalg.norm(reproj - pixels[j * 2 : j * 2 + 2])), 2))
        return {"xyz": (FLIP @ point[:3] * 1000).round(2).tolist(), "residual": errors}

    result = {
        "credit": "Paddy Data · CC BY 4.0",
        "marks": {k: pair(p) for k, p in LANDMARKS.items()},
    }
    worst = 0
    for key, (ep, first, last) in CLIPS.items():
        table = pq.read_table(root / f"data/chunk-000/file-{ep:03}.parquet")
        parts = []
        for row in range(first, last + 1, 2):
            state = table["observation.state"][row].as_py()
            arms = []
            for i, side in enumerate(("Left", "Right")):
                expected = table["observation.eef_pose." + side.lower()][row].as_py()
                pose, error = arm_pose(joints, front[i], state[8 * i :], side, np.array(expected))
                arms.append(pose)
                worst = max(worst, error)
            parts.append(arms)
        result[key] = {
            "start": first,
            "poses": parts,
            "anchors": {k: pair(p) for k, p in ANCHORS[ep].items()},
        }
    result["maxFkResidualMm"] = worst
    return result


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("full", type=Path)
    ap.add_argument("out", type=Path)
    options = ap.parse_args()
    data = build(options.full)
    options.out.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")
    print(data["maxFkResidualMm"])
