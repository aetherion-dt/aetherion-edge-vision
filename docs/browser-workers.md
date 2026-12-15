# What happens when pose gets its own browser worker?

[English](browser-workers.md) · [한국어](browser-workers.ko.md) · [日本語](browser-workers.ja.md)

On four feeds, a motion score appeared on **0/348 (0.0%)** eligible updates with one worker and **1155/1315 (87.8%)** with two. All criteria were met in **0/4 → 4/4** matched runs per setup. These are short measurements from one browser. They say how often the display received a score, without testing whether it was correct.

[![Seven channel combinations in a 14-cell matrix, with one and two worker results side by side](images/browser-workers/pairs.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=1&basis=frame#workers)

[Explore all 28 pairs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=1&basis=frame#workers) · [Run on your device](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=en) · [Recorded results](../outputs/worker-study.json) · [Timing traces](../research/worker-runs.json)

**What happened to the other feeds?** Across fire, vehicle and hard hat video, the share of possible one-second windows containing two or more distinct frame observations ranged from 47.0%–47.7% with one worker and 95.0%–100.0% with two. These ranges span three feeds and four blocks per arm. A sampling opportunity can still contain a missed detection.

Each cell counts runs meeting every condition. Select one to open the same combination. A channel count qualifies only when all its combinations meet all checks in all four blocks. Here that holds for **2** channels with one worker and **2, 3, 4** with two.

| Active feeds | One worker | Two workers |
| --- | ---: | ---: |
| Fire · Vehicle · Hard hat · Pose | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=1&basis=frame#workers) |
| Fire · Vehicle · Pose | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=124&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=124&workers=2&block=1&basis=frame#workers) |
| Fire · Hard hat · Pose | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=134&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=134&workers=2&block=1&basis=frame#workers) |
| Vehicle · Hard hat · Pose | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=234&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=234&workers=2&block=1&basis=frame#workers) |
| Fire · Pose | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=14&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=14&workers=2&block=1&basis=frame#workers) |
| Vehicle · Pose | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=24&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=24&workers=2&block=1&basis=frame#workers) |
| Hard hat · Pose | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=34&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=34&workers=2&block=1&basis=frame#workers) |

## How we counted observations

**One worker** visits every active feed in turn. **Two workers** give the pose feed a separate worker, while the first worker cycles through the other feeds. Each uses one WASM thread and accepts one frame at a time. A fresh frame is picked when the worker is ready. The same 20 fps videos loop at normal speed. A faster schedule can sample different frames. We kept the single-worker default.

Each of the seven combinations appears once as a pair in each of four blocks. Each pair is adjacent. The first 28 runs are reversed for the last 28. Each setup goes first twice per combination. A new Chrome window runs alone in the foreground at 1440 × 1024. After at least three updates per active feed and a four-second settling period, we count 60 seconds of display updates. All 56 runs passed the input, visibility, worker and cleanup checks. No measured slot was replaced. Setup and fault-injection checks are separate.

[Chrome 159.0.8154.59 · macOS arm64 · WASM](../research/worker-plan.json) · [`1af1dd3`](https://github.com/aetherion-dt/aetherion-edge-vision/tree/1af1dd328000f43d8415f5cb1b0bb9817081a033) · [`VideoFrame`](frame-clock.md)

1. The P95 of successive input gaps must be ≤ 500 ms for pose and ≤ 1,500 ms for every other active feed. This test uses playback position within a continuous segment and the nearest-rank percentile.
2. At least 85% of eligible pose updates must display a fresh or reused score. An update is eligible when at least one person is outside the hold state. New scores alone must average at least 1.5 per second. The headline pools eligible updates. Each run is judged separately.
3. For each other active feed, look at one-second windows that fit between its first and last observations. Split at loop boundaries and backward jumps. Count the share of start times that yield at least one sample and the share that yield two distinct samples. Compute both on the playhead and again on the input frame timestamps. Both the reference and comparison shares must be positive. The decrease from the one-worker run in the same pair must be at most 5 percentage points. A missing denominator fails the check.
4. There are 8, 12 or 16 checks per run depending on the active channels. We evaluate all 608 checks before rounding. The four-feed table shows two-sample shares on the frame clock. The details panel also shows playback results, denominators and both one-sample shares. The CSV covers all 56 runs.

## Four feeds, all eight runs

| Block | Run | Workers | Shown | New/s | Gap P95, ms | Fire | Vehicle | Hard hat | Checks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=1&block=1&basis=frame#workers) | 1 | 0/88 | 0.00 | 671.8 | 47.7% | 47.5% | 47.5% | 13/16 |
| 1 | [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=1&basis=frame#workers) | 2 | 300/340 | 2.58 | 175.9 | 100.0% | 100.0% | 100.0% | 16/16 |
| 2 | [23](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=2&basis=frame#workers) | 2 | 280/320 | 2.47 | 196.2 | 95.0% | 95.5% | 95.3% | 16/16 |
| 2 | [24](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=1&block=2&basis=frame#workers) | 1 | 0/86 | 0.00 | 673.3 | 47.2% | 47.6% | 47.0% | 13/16 |
| 3 | [33](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=1&block=3&basis=frame#workers) | 1 | 0/88 | 0.00 | 672.9 | 47.5% | 47.0% | 47.5% | 13/16 |
| 3 | [34](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=3&basis=frame#workers) | 2 | 294/334 | 2.50 | 181.8 | 100.0% | 99.9% | 99.9% | 16/16 |
| 4 | [55](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=4&basis=frame#workers) | 2 | 281/321 | 2.42 | 189.1 | 96.9% | 97.0% | 97.2% | 16/16 |
| 4 | [56](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=1&block=4&basis=frame#workers) | 1 | 0/86 | 0.00 | 675.6 | 47.2% | 47.3% | 47.1% | 13/16 |

Across 56 sessions we logged **28,990** display updates, 1,253 video loop boundaries and 552 discarded replies. No stale results reached the display. In the four-feed comparison, capture-to-DOM P95 ranged from 182.5–183.4 ms with one worker to 181.2–195.1 ms with two. In the split setup, two accepted jobs were in flight together for 56.79–57.41 seconds out of 60. This interval includes transfer and waiting. It does not show CPU utilisation, energy usage or the time a screen actually lit up.

The earlier turn-reservation study improved pose scores, but the fire and hard hat feeds had no one-second windows with two distinct observations in that schedule. Here the second worker gives pose its own processing time. This changes the compute budget. Do not merge the two experiments. A longer trial on another device must check memory, power, heat, dropped frames and real event labels before changing the default. [Previous study](reserved-turns.md)

## Try it in Chrome

Open the live link and start AI. All four inputs are bundled public clips. Only this mode runs ONNX in the browser. This worker experiment does not request a camera or local files. The live screenshot shows one separate check. The matrix above replays stored measurements. In the live panel, the first minute is a growing window and then it rolls.

[![Actual Chrome window during the live two-worker WASM test](images/browser-workers/live.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=en)

## Recompute without the models

Python 3.10 or later, standard library only. The verifier checks the 55 input hashes, recalculates the measurements and checks the data embedded in the page. In a complete Git checkout add `--git-sources` to verify the measured revision.

~~~sh
python3 research/verify_workers.py
python3 -m unittest -q test_workers
~~~

## Repeat the measurements

For a new measurement, stage the measured monitor and install the test dependency. Start in a clean location with Python, Chrome, Node.js, npm and curl. The offline setup downloads the runtime and models under their own terms. It can take several minutes. The new directory is never overwritten.

~~~sh
python3 research/clock_replay.py --workers worker-replay
cd work/worker-replay
npm install --prefix work/repeat-tools --ignore-scripts playwright-core@1.66.0
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

Then, in a second terminal from the repository root, run the following commands. Keep the browser visible and avoid other workloads. The first two checks are excluded. The 56 one-minute runs take over an hour including startup and warm-up. A different machine can produce different results.

~~~sh
cd work/worker-replay
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
node research/check-worker-results.cjs http://127.0.0.1:8787/
node research/check-workers.cjs http://127.0.0.1:8787/
node research/measure-workers.cjs http://127.0.0.1:8787/ local-workers
python3 research/verify_workers.py --run local-workers
~~~

The measurements contain channel numbers, update categories and times relative to each run. They contain no images, personal identifiers or device names. Video, code, runtime and model terms are separate. [Apache-2.0](../LICENSE) · [Media and model terms](../media/SOURCES.md) · [Hardware](hardware.md)

[Can four channels keep up for half an hour?](worker-endurance.md)
