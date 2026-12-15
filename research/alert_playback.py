"""Generate six face-free pose diagrams and decision timelines for public clips.

Use the distributed MP4s, never the cached source-recording poses as an overlay.
Work locally with verified caches. --fetch only permits the annotation tables
and Git inventories specified by the two plans. No weights are exported.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from urllib.parse import quote

if __package__:
    from . import paired_alerts as paired
else:
    import paired_alerts as paired

study = paired.study
labels, require, ROOT = study.labels, study.REQUIRE, study.ROOT
PLAN_FILE = ROOT / "research/alert-playback-plan.json"
PLAN = json.loads(PLAN_FILE.read_bytes())
WIDTH, HEIGHT, COLUMNS = 384, 216, 8
STATES = dict(fall="F", daily="D", missing="X", margin="U")
LINKS = ((0, 1), (0, 2), (2, 4), (1, 3), (3, 5), (0, 6), (1, 7),
         (6, 7), (6, 8), (8, 10), (7, 9), (9, 11))


def annotations(fetch=False):
    """Keep the additional pilot rows out of the 126-clip evaluation."""
    result = dict(labels.load(fetch))
    new = labels.PLAN["revisions"]["v2.1"]
    repo = labels.PLAN["repository"]
    tree = json.loads((labels.CACHE / "v2.1.json").read_bytes())
    csv_ids = {item["path"]: item["sha"] for item in tree["tree"] if item["path"].endswith(".csv")}
    for key, fingerprint in PLAN["extraTables"].items():
        url = f"https://raw.githubusercontent.com/{repo}/{new}/{quote(key)}"
        table = labels.local(fingerprint + ".csv", url, fetch, lambda body:
                             labels.read_csv(body, fingerprint, csv_ids[key]))
        for name, value in table.items():
            path = key[:-4] + "/" + name
            require(path not in result, "Repeated annotation")
            result[path] = value
    require(len(result) == 160, "Incomplete source labels")
    return result


def public_cases(rows):
    path = ROOT / "media/provenance.json"
    require(study.source.digest(path) == PLAN["ledgerSHA256"], "Review the updated ledger")
    ledger = json.loads(path.read_bytes())
    require(ledger["transform"]["fps"] == 20 and ledger["transform"]["size"] == [960, 540],
            "Unexpected presentation format")
    catalogue = study.source.read_cache(ROOT, "catalogue")["items"]
    original = {v["path"]: v["sha"] for v in catalogue}
    cases = {}
    for key in PLAN["clips"]:
        entry = ledger["clips"][key]
        source, = entry["origin"]
        origin = ledger["origins"][source]
        name = origin["path"]
        require(origin["dataset"] == "gmd" and origin["license"] == "CC BY 4.0" and
                original[name] == origin["gitBlob"] and entry["start"] == 0 and
                entry["split"] == "diagnostic" and "public-demo" in entry["exposure"],
                "Unsupported excerpt")
        movie = ROOT / "media" / (key + ".mp4")
        require(movie.resolve() == movie and study.source.digest(movie) == entry["sha256"],
                "Public excerpt changed")
        count = entry["frames"]
        ref, status, _, _ = labels.reference(rows[name], "/Fall/" in name, count * 50)
        cases[key] = dict(frames=count, sha256=entry["sha256"], status=status, reference=ref)
    return cases


# All six H.264 excerpts signal full range, with no explicit conversion
# matrix. Use the same documented conversion on every machine instead of
# letting each OpenCV distribution select its bundled decoder and scaler.
CONVERSION = ("scale=iw:ih:in_range=full:out_range=full:in_color_matrix=bt601:"
              "flags=bilinear+accurate_rnd+bitexact,format=bgr24")


def check_timestamps(path, count):
    from fractions import Fraction
    raw = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "stream=codec_name,width,height,start_time,color_range,time_base,pix_fmt:"
        "frame=best_effort_timestamp", "-of", "json", str(path)])
    values = json.loads(raw)
    video, = values["streams"]
    require((video["width"], video["height"], video["codec_name"]) == (960, 540, "h264")
            and video["color_range"] == "pc" and video["pix_fmt"] in ("yuvj420p", "yuv420p"),
            "Review input size or color range")
    clock = Fraction(video["time_base"])
    require([int(f["best_effort_timestamp"])*clock for f in values["frames"]] ==
            [Fraction(i, 20) for i in range(count)], "Unexpected presentation timestamps")


def shared_frames(key, count):
    import numpy as np
    path = ROOT / "media" / (key + ".mp4")
    check_timestamps(path, count)
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(path),
           "-map", "0:v:0", "-filter_threads", "1", "-vf", CONVERSION,
           "-fps_mode", "passthrough", "-f", "rawvideo", "pipe:1"]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as stream:
        try:
            for number in range(count):
                raw = stream.stdout.read(960*540*3)
                require(len(raw) == 960*540*3, "Truncated frame")
                if number % 4 == 0:
                    yield np.frombuffer(raw, dtype=np.uint8).reshape(540, 960, 3)
            require(not stream.stdout.read(1) and stream.wait(timeout=20) == 0,
                    "Unexpected frame count or decode error")
        finally:
            if stream.poll() is None:
                stream.terminate()


def resize_for_model(image):
    # field.poses receives a 640×360 image. Its resize to the *same*
    # dimensions is a no-op. Keep the original normalization and NMS.
    import cv2
    return cv2.resize(image, (640, 360), interpolation=cv2.INTER_LINEAR_EXACT)


def extract(key, count, net, frames=shared_frames, resize=resize_for_model):
    from field import poses
    samples, pixel_hash, scaled_hash = [], sha256(), sha256()
    for image in frames(key, count):
        pixel_hash.update(image.tobytes())
        reduced = resize(image)
        scaled_hash.update(reduced.tobytes())
        best = max(poses(net, reduced), key=lambda p: p["p"], default=None)
        samples.append([[x/960, y/540, p] for x, y, p in best["points"][5:]]
                       if best and best["p"] >= .25 else None)
    require(len(samples) == (count+3)//4, "Unexpected sample count")
    return samples, pixel_hash.hexdigest(), scaled_hash.hexdigest()


def quality(frame, cleaned, bottom):
    if cleaned is not None:
        return "ok"
    if frame is None:
        return "noPerson"
    if bottom and study.clean(frame, 0) is not None:
        return "masked"
    if any(frame[i][2] < .3 or frame[i][1] >= 1 for i in (0, 1, 6, 7)):
        return "joints"
    return "scale"


def diagram(tile, pose):
    """Draw a new, transparent line chart from twelve non-facial landmarks."""
    if pose is None:
        return
    import cv2
    points = [(round(x*WIDTH), round(y*HEIGHT)) if p >= .3 else None for x, y, p in pose]
    # BGRA. Draw a dark outline so the plot is legible on both themes and RGB.
    for color, width in [((34, 32, 9, 255), 5), ((188, 247, 76, 255), 2)]:
        for i, j in LINKS:
            if points[i] is not None and points[j] is not None:
                cv2.line(tile, points[i], points[j], color, width, cv2.LINE_8)
    for p in points:
        if p is not None:
            cv2.circle(tile, p, 4, (47, 35, 9, 255), -1)
            cv2.circle(tile, p, 2, (255, 255, 255, 255), -1)


def render(samples, end, heads):
    import cv2
    import numpy as np
    rows = (len(samples)+COLUMNS-1)//COLUMNS
    sheet = np.zeros((rows*2*HEIGHT, COLUMNS*WIDTH, 4), dtype=np.uint8)
    settings = {}
    reference_poses = {}
    for opt in study.actions.PLAN["conditions"]:
        ticks, clean, streams = study.sequence(samples, opt, heads)
        require(ticks == list(range(opt["phase"]*200, end, opt["stride"]*200)),
                "Unexpected sample grid")
        half = int(bool(opt["bottom"]))
        if opt["stride"] == 1:
            reference_poses[half] = clean
            for idx, pose in enumerate(clean):
                x = idx % COLUMNS * WIDTH
                y = (idx//COLUMNS + half*rows) * HEIGHT
                diagram(sheet[y:y+HEIGHT, x:x+WIDTH], pose)
        else:
            require(clean == reference_poses[half][opt["phase"]::2], "Different pose inputs")
        statuses = [quality(samples[t // 200], p, opt["bottom"])
                    for t, p in zip(ticks, clean, strict=True)]
        result = dict(quality=statuses)
        for method in paired.METHODS:
            values = streams[method]
            require(all((s == "missing") == (q != "ok")
                        for s, q in zip(values, statuses, strict=True)), "Bad pose gate")
            result[method] = dict(decisions="".join(STATES[s] for s in values),
                                  alerts=study.scoring.merge(ticks, values, opt["stride"]*200, end))
        settings[opt["name"]] = result
    ok, image = cv2.imencode(".png", sheet, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    require(ok, "Cannot encode pose diagram")
    return settings, image.tobytes()


def build(output, fetch=False):
    import cv2
    import numpy as np
    import onnxruntime as ort
    from field import model
    require(Path.cwd() == ROOT, "Run at repository root")
    paired.verify()
    cases = public_cases(annotations(fetch))
    clips, _ = study.source.load()
    heads = study.training(clips["cauca"])
    weights = ROOT / "work/ab/multi.onnx"
    require(weights.is_file() and study.source.digest(weights) ==
            study.actions.PLAN["inputs"]["weightsSHA256"], "Prepare the verified pose weights first")
    net = model("multi", [0])
    out = dict(schema=1, kind="public-excerpt-replay", priorExposure=True, fps=20,
               stepMS=200, mergeMS=study.PLAN["mergeMS"], tile=[WIDTH, HEIGHT, COLUMNS],
               plan=study.source.digest(PLAN_FILE), script=study.source.digest(Path(__file__)),
               poseModel=study.source.digest(weights), numpy=np.__version__, opencv=cv2.__version__,
               ffmpeg=subprocess.check_output(["ffmpeg", "-version"], text=True).split()[2],
               conversion=CONVERSION, resize="INTER_LINEAR_EXACT",
               onnxruntime=ort.__version__, codes={v: k for k, v in STATES.items()},
               settings=study.actions.PLAN["conditions"], clips=cases)
    output.mkdir(parents=True, exist_ok=False)
    for key, case in cases.items():
        samples, case["pixelSHA256"], case["resizedSHA256"] = extract(key, case["frames"], net)
        results, image = render(samples, case["frames"]*50, heads)
        (output / ("alert-pose-" + key + ".png")).write_bytes(image)
        case.update(diagramSHA256=sha256(image).hexdigest(), conditions=results)
        print(key, case["status"], len(samples), [results["full"][k]["alerts"] for k in paired.METHODS])
    (output / "alert-playback.json").write_text(json.dumps(
        out, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, help="New folder below work/")
    parser.add_argument("--fetch", action="store_true", help="Fetch missing Git trees and label tables")
    args = parser.parse_args()
    target = args.folder.absolute()
    require(target.resolve() == target and target.is_relative_to(ROOT / "work")
            and not target.exists(), "Use a new folder below work/")
    build(target, args.fetch)
