"""A separate teaching collection. No FIRESENSE media or outcome labels here."""
import argparse
from hashlib import sha256
import json
import os
import sys

if __package__:
    from . import plume_collect as collect, plume_score as score, practice_signals as practice
else:
    import plume_collect as collect
    import plume_score as score
    import practice_signals as practice

KEYS = ("windsor", "warehouse", "grozny", "roof", "facade", "burn", "fire", "berlin")
MEDIA = score.ROOT/"media"
FIXED = MEDIA/"provenance.json"
DEMO = score.ROOT/"outputs"/"plume-scenes.json"
check = score.check


def clips():
    source = json.loads(FIXED.read_bytes())
    check(source["transform"]["fps"] == 20 and source["transform"]["size"] == [960, 540],
          "Changed teaching clock")
    examples = {}
    for key in KEYS:
        v = source["clips"][key]
        origin, = v["origin"]
        r = source["origins"][origin]
        check(r["license"] in ("CC BY 3.0", "CC0") and r["url"].startswith(
            "https://commons.wikimedia.org/wiki/File:") and v["frames"] in (160, 180),
            "Recheck the permissions and recording")
        collect.verified(MEDIA/(key+".mp4"), v["sha256"])
        examples[key] = dict(sha256=v["sha256"], frames=v["frames"], source=r["url"],
                             by=r["author"], license=r["license"], start=v["start"])
    return examples


def best(raw, category, area):
    """Save only the strongest matching anchor. All coordinates use the display grid."""
    import numpy as np
    peak = collect.reduce_output(raw, category, area)
    if peak < 1000:
        return [peak]
    pred = raw[0]
    left, top, right, bottom = area
    w0, h0 = right-left, bottom-top
    x, y, w, h = pred[:4]
    x0 = np.maximum(x-w/2, left)
    x1 = np.minimum(x+w/2, right)
    y0 = np.maximum(y-h/2, top)
    y1 = np.minimum(y+h/2, bottom)
    allowed = (x0 < x1) & (y0 < y1) & (pred[4:].argmax(axis=0) == category)
    index = int(np.where(allowed, pred[category+4], -1).argmax())
    check(peak == int(float(pred[category+4, index])*10000), "Inconsistent peak")
    a = min(959, max(0, round((float(x0[index])-left)*960/w0)))
    b = min(539, max(0, round((float(y0[index])-top)*540/h0)))
    c = max(a+1, min(960, round((float(x1[index])-left)*960/w0)))
    d = max(b+1, min(540, round((float(y1[index])-top)*540/h0)))
    return [peak, a, b, c, d]


def run(spec):
    import cv2
    cv2.setNumThreads(1)
    sources = clips()
    engines = {k: collect.session(spec, k) for k in spec["models"]}
    for key, clip in sources.items():
        src = MEDIA/(key+".mp4")
        length = clip["frames"]
        practice.clock(src, length)
        sample = list(range(0, length, 4))
        series = {k: {m: [] for m in v["outputs"]} for k, v in spec["models"].items()}
        # The verified files here are H.264 in MP4 and are distinct from the AVI study.
        for tick, frame in teaching_frames(src, length):
            cache = {}
            for name, item in spec["models"].items():
                n = item["size"]
                if n not in cache:
                    cache[n] = collect.fit(frame, n)
                data, bounds = cache[n]
                net, input_name = engines[name]
                raw, = net.run(None, {input_name: data})
                for index, target in enumerate(item["outputs"]):
                    seq = series[name][target]
                    check(len(seq) == tick, "Unexpected time grid")
                    seq.append(best(raw, index, bounds))
        check(all(len(seq) == len(sample) for outputs in series.values() for seq in outputs.values()),
              "Missing teaching observations")
        clip.update(scores=series)
        print("Finished", key, len(sample), "teaching ticks", flush=True)
    return dict(schema=1, plan=score.PIN, rate=5, kind="teaching", clips=sources)


def teaching_frames(src, expected):
    import subprocess
    import tempfile
    import numpy as np
    args = ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-threads", "1",
            "-protocol_whitelist", "file", "-format_whitelist", "mov", "-noautorotate",
            "-i", str(src), "-map", "0:v:0", "-an", "-sn", "-dn", "-fps_mode", "passthrough",
            "-pix_fmt", "bgr24", "-threads", "1", "-f", "rawvideo", "pipe:1"]
    size = 960*540*3
    with tempfile.TemporaryFile() as errors, subprocess.Popen(
            args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=errors) as p:
        try:
            for i in range(expected):
                raw = p.stdout.read(size)
                check(len(raw) == size, "Missing decoded image")
                if i % 4 == 0:
                    yield i//4, np.frombuffer(raw, dtype=np.uint8).reshape(540, 960, 3)
            check(not p.stdout.read(1) and p.wait(timeout=20) == 0
                  and not errors.tell(), "Incomplete teaching sequence")
        finally:
            if p.poll() is None:
                p.kill()


def verify(data, spec):
    check(set(data) == {"schema", "plan", "rate", "kind", "clips"} and
          data["schema"] == 1 and data["plan"] == score.PIN and data["rate"] == 5 and
          data["kind"] == "teaching" and set(data["clips"]) == set(KEYS), "Teaching data only")
    count = 0
    for key, meta in clips().items():
        c = data["clips"][key]
        check(score.encode({k: v for k, v in c.items() if k != "scores"}) == score.encode(meta)
              and set(c["scores"]) == set(spec["models"]), "Unexpected scene fields")
        for method, info in spec["models"].items():
            outputs = c["scores"][method]
            check(set(outputs) == set(info["outputs"]), "Wrong model classes")
            for seq in outputs.values():
                check(len(seq)*4 == meta["frames"], "Inconsistent number of ticks")
                for v in seq:
                    check(isinstance(v, list) and len(v) in (1, 5) and
                          all(type(n) is int for n in v) and 0 <= v[0] <= 10000 and
                          (v[0] < 1000) == (len(v) == 1), "Invalid score")
                    if len(v) == 5:
                        check(0 <= v[1] < v[3] <= 960 and 0 <= v[2] < v[4] <= 540, "Box bounds")
                    count += 1
    return count


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--compute", choices=("one", "two"), help="Run all six verified ONNX graphs")
    args = cli.parse_args()
    os.umask(0o077)
    sys.addaudithook(collect.deny)
    spec = score.plan()
    if args.compute:
        target = collect.WORK/("scenes-"+args.compute+".json")
        check(target.parent.resolve() == collect.WORK and not target.exists(), "Fresh output only")
        data = run(spec)
        n = verify(data, spec)
        blob = score.encode(data)
        with target.open("xb") as f:
            f.write(blob)
    else:
        blob = DEMO.read_bytes()
        n = verify(json.loads(blob), spec)
    print(n, "task observations", sha256(blob).hexdigest())


if __name__ == "__main__":
    main()
