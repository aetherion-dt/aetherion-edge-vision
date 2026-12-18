"""Make three synchronized, silent, synthetic warehouse excerpts and twelve lossless stills.

NVIDIA Physical AI Smart Spaces, MTMC_Tracking_2026 validation, CC BY 4.0.
See warehouse-sources.json for the revision, changes and file digests.
"""
from __future__ import annotations

from argparse import ArgumentParser
import json
from hashlib import sha256
from pathlib import Path
import subprocess

if __package__:
    from . import warehouse_source as src
else:
    import warehouse_source as src

CAMERAS = (0, 3, 16)
ANCHORS = (75, 225)
SAMPLES = tuple(range(0, 240, 3))
check = src.check


def rgb_hash(bgr):
    return sha256(bgr[:, :, ::-1].tobytes()).hexdigest()


def still(folder, camera, frame, version, bgr):
    import cv2
    import numpy as np

    path = folder / f"c{camera:02d}-{frame}-{version}.webp"
    ok, buf = cv2.imencode(".webp", bgr, [cv2.IMWRITE_WEBP_QUALITY, 101])
    check(ok and np.array_equal(cv2.imdecode(buf, cv2.IMREAD_COLOR), bgr),
          "WebP must be lossless")
    path.write_bytes(buf.tobytes())
    # 1920x1080 to 640x360 bilinear samples the central pixel of every 3x3 square.
    small = cv2.resize(bgr, (640, 360), interpolation=cv2.INTER_LINEAR)
    check(np.array_equal(small, bgr[1::3, 1::3]), "Native padded input centers changed")
    padded = cv2.copyMakeBorder(small, 140, 140, 0, 0, cv2.BORDER_CONSTANT,
                                value=(114, 114, 114))
    return dict(file=path.name, sha256=src.digest(path), bytes=path.stat().st_size,
                bgr=sha256(bgr).hexdigest(), rgb=rgb_hash(bgr), padded=rgb_hash(padded),
                stretched=rgb_hash(cv2.resize(bgr, (640, 640), interpolation=cv2.INTER_LINEAR)))


def excerpt(root, folder, camera):
    import cv2
    import numpy as np

    target = folder / f"c{camera:02d}.mp4"
    cmd = ["ffmpeg", "-v", "error", "-nostdin", "-n", "-f", "rawvideo", "-pix_fmt", "bgr24",
           "-video_size", "1920x540", "-framerate", "10", "-i", "pipe:0",
           "-an", "-sn", "-dn", "-map_metadata", "-1", "-c:v", "libx264", "-threads", "2",
           "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
           "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
           "-preset", "slow", "-crf", "19", "-g", "10", "-bf", "0",
           "-movflags", "+faststart", str(target)]
    streams = [src.decode(src.local(root, src.movie(camera, render)), SAMPLES)
               for render in (0, 1)]
    frames = []
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as p:
        try:
            for (f, a), (g, b) in zip(*streams, strict=True):
                check(f == g, "Unpaired movie frame")
                small = [cv2.resize(v, (960, 540), interpolation=cv2.INTER_AREA)
                         for v in (a, b)]
                p.stdin.write(np.hstack(small).tobytes())
                if f in ANCHORS:
                    images = [still(folder, camera, f, j, v) for j, v in enumerate((a, b))]
                    frames.append(dict(frame=f, views=images))
                if f == ANCHORS[0]:
                    cover = np.hstack((small[0][:, :480], small[1][:, 480:]))
                    thumb = cv2.resize(cover, (480, 270), interpolation=cv2.INTER_AREA)
                    check(cv2.imwrite(str(target.with_suffix(".jpg")), thumb,
                                      [cv2.IMWRITE_JPEG_QUALITY, 91]), "Preview encoding failed")
        finally:
            p.stdin.close()
            for stream in streams:
                stream.close()
        check(p.wait() == 0, "Movie encoding failed")
    data = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-show_packets", "-of", "json", str(target)
    ]))
    s = data["streams"][0]
    check(len(data["streams"]) == 1 and s["codec_name"] == "h264" and
          (s["width"], s["height"]) == (1920, 540) and s["pix_fmt"] == "yuv420p" and
          float(s["duration"]) == 8 and len(frames) == 2, "Unexpected presentation")
    check([float(v["pts_time"]) for v in data["packets"]] == [k/30 for k in SAMPLES],
          "Changed presentation timestamps")
    return dict(camera=camera, film=target.name, sha256=src.digest(target),
                bytes=target.stat().st_size, poster=src.digest(target.with_suffix(".jpg")),
                anchors=frames)


def build(root, out):
    import cv2
    cv2.setNumThreads(1)
    cv2.ocl.setUseOpenCL(False)
    src.verify(root)
    out.mkdir(parents=True, exist_ok=False)
    data = dict(plan=src.PLAN_HASH,
                source="NVIDIA Physical AI Smart Spaces · MTMC_Tracking_2026 · CC BY 4.0",
                synthetic=True,
                changes="First 8 s. Left 020 and right 021. Each view 960×540, 10 fps, silent. "
                "Wipe posters at frame 75. Unscaled decoded RGB stills at frames 75 and 225.",
                views=[excerpt(root, out, c) for c in CAMERAS])
    (out / "media.json").write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    print(3, "paired movies,", 12, "lossless views,", sum(p.stat().st_size for p in out.iterdir()),
          "bytes")


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path)
    cli.add_argument("out", type=Path)
    args = cli.parse_args()
    build(args.root.resolve(), args.out.resolve())
