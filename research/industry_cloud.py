"""MPLog single-scan derivatives. Python 3 + NumPy. Run with the mplog directory.
Coordinates: forward, left, height above this scan's fitted floor, in metres.
The alternating halves check sensitivity only: same sensor, annotation and
viewpoint. Neither half nor the camera projections independently verify width.
"""
import base64
import json
from pathlib import Path
import sys

import numpy as np


def camera(root):
    images = json.loads((root / "cali.json").read_text())["images"]
    c = next(i for i in images if i["sensor_id"] == "c_rgb")
    assert c["camera_model"] == "pin_hole" and not any(c[k] for k in ("p1","p2","k1","k2","k3","k4"))
    x,y,z,w = [c["device_heading"][k] for k in "xyzw"]
    rotation = np.array([
        [1-2*(y*y+z*z), 2*(x*y-w*z), 2*(x*z+w*y)],
        [2*(x*y+w*z), 1-2*(x*x+z*z), 2*(y*z-w*x)],
        [2*(x*z-w*y), 2*(y*z+w*x), 1-2*(x*x+y*y)]])
    pos = np.array([c["device_position"][k] for k in "xyz"])
    intr = np.array([[c["fx"],0,c["cx"]],[0,c["fy"],c["cy"]],[0,0,1]])
    return intr @ rotation.T @ np.column_stack((np.eye(3),-pos))


def level(scan):
    xyz = np.stack([scan[k] for k in "xyz"],axis=1).astype(float)
    if not np.isfinite(xyz).all():
        raise ValueError("Nonfinite scan")
    floor = xyz[(scan["class_id"] == 1) & (abs(xyz[:,0]) < 7) & (abs(xyz[:,1]) < 6)]
    design = np.c_[floor[:,:2],np.ones(len(floor))]
    plane,_,rank,_ = np.linalg.lstsq(design, floor[:,2], rcond=None)
    if len(floor)<100 or rank<3:
        raise ValueError("Insufficient floor support")
    residual = floor[:,2] - np.sum(design * plane, axis=1)
    xyz[:,2] -= np.sum(xyz[:,:2] * plane[:2],axis=1) + plane[2]
    return xyz, plane, round(float(np.sqrt(np.mean(residual**2))*100),2)


def bands(points, labels):
    x,y,h = points.T
    result = []
    for start in range(1,5):
        slab = (x>=start)&(x<start+1)
        visible = slab & (h>=.12)&(h<=1.8)&(abs(y)<=6)
        row = {"floorHits":int(np.sum(slab & (abs(y)<.7) & (labels==1)))}
        for key,sign in (("left",1),("right",-1)):
            ids = np.flatnonzero(visible & (sign*y>=0))
            row[key] = None
            if not len(ids):
                continue
            idx = ids[np.argmin(abs(y[ids]))]
            near = ids[np.sum((points[ids]-points[idx])**2,axis=1)<=.12**2]
            # Never remove a lone close return or replace it with a wider gap.
            row[key] = {"cm":round(float(abs(y[idx])*100),2),
                        "point":points[idx].round(4).tolist(),
                        "hits":len(near),"label":int(labels[idx])}
        result.append(row)
    return result


def frame(path, seed):
    scan = np.load(path, allow_pickle=False)
    points, plane, rms = level(scan)
    labels = scan["class_id"]
    rows = bands(points, labels)
    halves = [bands(points[i::2],labels[i::2]) for i in (0,1)]
    for j,row in enumerate(rows):
        for side in ("left","right"):
            item = row[side]
            if item:
                pair = [half[j][side] for half in halves]
                item["spread"] = round(abs(pair[0]["cm"]-pair[1]["cm"]),2) if all(pair) else None
    # Display-only subsample: three signed little-endian centimetres + category.
    x,y,h = points.T
    ids = np.flatnonzero((x>.3)&(x<10)&(abs(y)<6)&(h>-.12)&(h<4.8))
    rng = np.random.default_rng(seed)
    ids = rng.choice(ids,min(len(ids),14400),replace=False)
    packed = np.empty(len(ids),dtype=[("xyz","<i2",3),("class","u1")])
    packed["xyz"] = np.rint(points[ids]*100)
    packed["class"] = labels[ids]
    return dict(frame=seed%1000,plane=plane.round(7).tolist(),floorRmsCm=rms,
                bands=rows,cloud=base64.b64encode(packed.tobytes()).decode("ascii"))


def build(root, output):
    output.mkdir(exist_ok=True,parents=True)
    for site in (1,5):
        frames = [frame(root/str(site)/str(n)/"scan.npy",site*1000+n) for n in range(70,121,10)]
        data = dict(source="MPLog, Pang et al., Zenodo 21296275, CC BY-SA 4.0; derived scans",
                    warehouse=site,camera=camera(root).round(8).tolist(),frames=frames)
        (output/f"cloud{site}.json").write_text(json.dumps(data,separators=(",",":"),allow_nan=False))


if __name__ == "__main__":
    build(Path(sys.argv[1]),Path(__file__).resolve().parents[1]/"media"/"industry")
