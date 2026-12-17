"""Offline UI test only. Binary frame numbers in a synthetic variable-rate movie.

This does not create a study, any field labels or an entry in a review ledger.
"""
from pathlib import Path
import argparse
import json
import os
import re
import subprocess
from hashlib import sha256

if __package__:
    from . import blind_review as blind
else:
    import blind_review as blind

check = blind.check
N = 48
TICKET = sha256(b"synthetic form only").hexdigest()


def setup(folder):
    folder.mkdir(mode=0o700, parents=True)
    movie = folder / "synthetic.mp4"
    # Frame number plus a sentinel stripe. Alternating irregular intervals,
    # reordered decode packets and both partially included boundary frames.
    data = bytearray()
    for n in range(N):
        stripe = b"".join(bytes([245 if (n | 128) >> i & 1 else 12])*80 for i in range(8))
        data.extend(stripe*360)
    subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-v", "error", "-f", "rawvideo",
                    "-s", "640x360", "-pix_fmt", "gray", "-framerate", "30", "-i", "pipe:0",
                    "-vf", "setpts=N+floor(N/3)", "-fps_mode", "vfr", "-an",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-threads", "1",
                    "-video_track_timescale", "90000", "-n", str(movie)],
                   input=data, check=True, timeout=30)
    altered = bytearray(movie.read_bytes())
    altered[-1] ^= 1
    (folder / "different.mp4").write_bytes(altered)
    end = 2081
    row = dict(sha256=blind.chunk_manifest(movie)[0], inMS=11, outMS=end)
    task = blind.task_for(movie, row, TICKET)
    # Exercise multiple chunk decisions without needing a large fixture.
    task["block"] = 1024
    task["chunks"] = blind.chunk_manifest(movie, task["block"])[1]
    times = blind.spec.unpack(task)
    check(len(times) == N+1 and len({r[0] for r in task["timeline"]}) > 3,
          "The video encoder changed the test clock")
    blind.field.write_new(folder / "test.json", task)
    (folder / "form.html").write_bytes(blind.render(task))
    return {"testOnly": True, "clock": times, "ticket": TICKET}


def verify(folder):
    task = blind.read(folder / "test.json")
    check(task["ticket"] == TICKET and (folder / "form.html").read_bytes() == blind.render(task),
          "Unexpected test fixture")
    flags, parsed = blind.spec.validate(task, blind.read(folder / "test-return.json"))
    check(flags["borderline"] and not flags["eventFree"] and len(parsed["events"]) == 1,
          "The ambiguous test entry was not preserved")
    check(parsed["events"][0]["kind"] == "smoke" and
          parsed["events"][0]["fromMS"] == task["begin"] and
          parsed["events"][0]["toMS"] == task["end"], "Interval boundary changed")
    return {"testOnly": True, "validated": True}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("step", choices=("setup", "verify"))
    cli.add_argument("name")
    opts = cli.parse_args()
    os.umask(0o077)
    check(re.fullmatch("test-form-[a-f0-9]{16}", opts.name), "Use a disposable test folder")
    area = blind.local(blind.ROOT / "work" / opts.name)
    print(json.dumps(setup(area) if opts.step == "setup" else verify(area)))
