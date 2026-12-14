"""Launch the two short control sessions against a running source-input trace.

Use an identical offline study server and Chrome version. This command may block
for more than seven hours. It does not start the server or change sleep settings.
"""

import argparse
from datetime import datetime
import json
from pathlib import Path
import subprocess
import time
from urllib.parse import urlsplit


HERE = Path(__file__).resolve().parent
PLAN = HERE / "session-age-plan.json"


def schedule(info, plan, warmup, second_warmup=None):
    if not (
        info["kind"] == "setup"
        and info["minutes"] == plan["long"]["minutes"]
        and info["cadence"] == 30
        and info.get("plan") == "source"
        and info["clip"] == "mdina"
    ):
        raise ValueError("Expected a 450-minute source trace at 30-second intervals")
    estimates = [warmup, warmup if second_warmup is None else second_warmup]
    if not all(0 <= delay <= 60 for delay in estimates):
        raise ValueError("Warm-up estimate must be between 0 and 60 seconds")
    start = datetime.fromisoformat(info["start"].replace("Z", "+00:00"))
    if start.utcoffset() is None:
        raise ValueError("Trace has no timezone")
    return [
        (
            block["slots"][0],
            start.timestamp() + block["slots"][0] * info["cadence"] + block["offsetSeconds"] - estimate,
            block["minutes"],
        )
        for block, estimate in zip(plan["fresh"], estimates)
    ]


def run(host, trace, warmup, second_warmup=None):
    parts = urlsplit(host)
    if parts.hostname != "127.0.0.1" or parts.scheme != "http" or parts.path not in ("", "/"):
        raise ValueError("Use the loopback study server")
    with trace.open(encoding="utf8") as src:
        info = json.loads(src.readline())
    plan = json.loads(PLAN.read_bytes())
    windows = schedule(info, plan, warmup, second_warmup)
    dest = trace.parent
    if any((dest / f"fresh-{slot}.jsonl").exists() for slot, _, _ in windows):
        raise FileExistsError("Use a new trace directory for each experiment")
    for slot, launch, minutes in windows:
        delay = launch - time.time()
        if delay < 0:
            raise RuntimeError(f"Window {slot} already started. Do not shift it.")
        print("Control for slot", slot, "launch in seconds", round(delay, 2), flush=True)
        time.sleep(delay)
        subprocess.run(
            [
                "node", str(HERE / "check-endurance.cjs"), host, str(minutes), "30",
                str(dest / f"fresh-{slot}.jsonl"), "source",
            ],
            check=True,
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("host")
    parser.add_argument("trace", type=Path)
    parser.add_argument("--warmup", type=float, default=2.75, help="Estimate from node launch to setup, seconds")
    parser.add_argument("--second-warmup", type=float, help="Optional launch estimate for the second control only")
    args = parser.parse_args()
    run(args.host, args.trace, args.warmup, args.second_warmup)
