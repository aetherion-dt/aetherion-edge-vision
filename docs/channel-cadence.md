# Four video feeds in one browser

[English](channel-cadence.md) · [한국어](channel-cadence.ko.md) · [日本語](channel-cadence.ja.md)

[Inspect recorded timings](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=four&provider=WASM&repeat=1&lang=en) · [Run on your device](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&lang=en) · [Evaluate fall alerts separately](pose-actions.md#intervals)

In two follow-up studies we [checked frame timestamps](frame-clock.md) in four runs and [varied the scroll position](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#viewport-test) in six more. We keep those results separate from the 70 runs below.

[Follow-up with four processing orders](reserved-turns.md) · [Reserved turns](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame#reserve)

**The monitor can show a recent frame while the motion model has lost its history.** The display treats a result as recent for 3.5 seconds. A gap of more than 550 ms in video time clears the motion history for that track. In the two short four-channel WASM trials with the default rotation, the pose feed updated but displayed no TCN score. Adapting the schedule let the browser show a score on 87.1% and 89.6% of eligible updates. The other feeds were sampled less often. We kept rotation as the default.

[![Recorded 75-second trials with three channel orders and an eight-second timeline.](images/cadence/timing.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=four&provider=WASM&repeat=1&lang=en)

## Four inputs at normal speed

The four feeds show fire (`roof`), a vehicle (`tipper`), construction work (`crane`) and a staged fall (`forward`). Each pair below lists the first and second 75-second runs for one inference backend. The final column is the largest of the three non-pose channel P95 values in that run. No values were pooled across repeats.

| Backend and order | Pose P95, ms | Visible | Fresh / s | Largest other P95, ms |
|---|---:|---:|---:|---:|
| WASM · Rotation | 861.3 / 821.8 | 0.0% / 0.0% | 0.00 / 0.00 | 878.1 / 827.7 |
| WASM · Pose first | 468.1 / 365.4 | 85.8% / 89.4% | 1.93 / 2.48 | 1349.6 / 1040.0 |
| WASM · Adaptive | 404.4 / 365.6 | 87.1% / 89.6% | 2.35 / 2.52 | 1198.8 / 1039.4 |
| WebGPU · Rotation | 63.1 / 64.0 | 93.0% / 93.2% | 3.99 / 4.01 | 98.9 / 100.3 |
| WebGPU · Pose first | 80.1 / 72.2 | 93.2% / 92.7% | 4.00 / 4.01 | 117.0 / 104.8 |
| WebGPU · Adaptive | 73.1 / 63.4 | 92.8% / 92.9% | 3.83 / 3.99 | 75.6 / 71.7 |

**Check what other channels lose.** We asked how often two observations would fall inside a hypothetical one-second interval on the vehicle feed. In WASM this was possible for 37.5% and 43.4% of possible start times with rotation, and for 0% in both runs with either form of pose priority. With WebGPU it was 100% in all six runs. These fractions describe sampling opportunities. There were no annotated vehicle events in this test.

The [coverage calculation](../research/opportunity-plan.json) was added after looking at early timing results. Place the start time uniformly over all positions where the whole interval fits between the first and last measured samples of one loop. For a duration `L` and `k` samples, take the union of `[tᵢ₊ₖ₋₁ − L, tᵢ]` clipped to those positions. Use the total length across loops as denominator. No eligible starting time means the value is unavailable. The [browser](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#window) lets you change the duration and required observations.

## Two 30-minute runs per backend

The [timing plan](../research/cadence-plan.json) tests the adaptive order only in the long runs. We required a pose gap P95 ≤500 ms, a displayed score on ≥85% of eligible updates, ≥1.5 fresh scores per second, and a P95 gap ≤1,500 ms on each other channel. Both runs must meet all four targets. These thresholds concern this workload and do not certify a safety system.

| Run | Pose P95, ms | Shown / eligible | Visible | Fresh / s | Largest other P95, ms | Targets |
|---|---:|---:|---:|---:|---:|---|
| 1 · WASM | 475.0 | 3,707 / 4,575 | 81.0% | 2.06 | 1265.8 | Miss |
| 2 · WebGPU | 65.3 | 30,080 / 32,353 | 93.0% | 4.00 | 71.3 | Pass |
| 3 · WebGPU | 68.4 | 29,176 / 31,425 | 92.8% | 3.99 | 71.6 | Pass |
| 4 · WASM | 370.2 | 4,544 / 5,096 | 89.2% | 2.52 | 1107.1 | Pass |

**Only WebGPU met all four targets in both runs on this machine.** The first WASM run missed on visibility. In 14 of its 30 one-minute windows, fewer than 85% of eligible updates showed a score. At [10–11 minutes](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&repeat=1&metric=coverage&minute=11&lang=en#long) the score appeared on just 50 of 121 updates (41.3%). The second WASM run stayed between 87.7% and 89.7% minute by minute. The pass criterion applies to an entire run. The minute view shows when it varied.

A visible score can be an earlier result. In the first WebGPU run, 7,201 of 30,080 displayed scores were newly computed. This is why the chart separates visibility from fresh scores per second. Across the 62 main runs, the display agreed with the recorded state on all 365,517 updates. This checks the display logic. It says nothing about whether a fall occurred.

[![Minute-by-minute view with separate targets and measured results.](images/cadence/sustained.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&repeat=1&metric=coverage&minute=11&lang=en#long)

## If the two pose feeds trade places

In the two-pose layout we kept fire and vehicle and replaced the construction scene with `backward`. Early WebGPU measurements showed a difference between the two pose feeds. After seeing 36 of the 48 short trials, we wrote a [separate plan](../research/crossover-plan.json) to exchange `forward` and `backward` between CH3 and CH4, retaining the adaptive order. The two clips feature the same participant. They differ in motion, original sampling and loop length. A persistent difference cannot isolate any one cause.

| Run | Forward · channel | Backward · channel | Forward minus backward, pp | Fresh / s, forward · backward |
|---|---:|---:|---:|---:|
| 1 · WASM | 55.4% · CH4 | 38.6% · CH3 | +16.8 | 0.96 · 0.43 |
| 2 · WASM | 0.0% · CH3 | 1.3% · CH4 | -1.3 | 0.00 · 0.01 |
| 3 · WebGPU | 93.3% · CH3 | 78.5% · CH4 | +14.8 | 4.03 · 2.28 |
| 4 · WebGPU | 92.4% · CH4 | 79.5% · CH3 | +12.9 | 3.76 · 2.19 |
| 5 · WebGPU | 92.8% · CH4 | 77.7% · CH3 | +15.1 | 3.87 · 2.23 |
| 6 · WebGPU | 92.8% · CH3 | 78.8% · CH4 | +13.9 | 3.81 · 2.20 |
| 7 · WASM | 0.0% · CH3 | 0.0% · CH4 | 0.0 | 0.00 · 0.00 |
| 8 · WASM | 57.8% · CH4 | 58.9% · CH3 | -1.1 | 1.04 · 0.71 |

**The sign stayed the same on WebGPU.** The forward clip showed a score 12.9 to 15.1 percentage points more often on eligible updates across the four runs. Neither pose stream had a gap over 550 ms. The backward clip had 151 to 162 updates per run that were still building a sequence, compared with 74 to 88 for the forward clip. Both clips produced a new score on every complete loop. Switching channels alone did not remove the difference.

**WASM varied more.** In the two swapped runs ([2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=dual&provider=WASM&lang=en#swap-2) and [7](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=dual&provider=WASM&lang=en#swap-7)), only one new score appeared across both feeds combined, outside the complete loops. The pose gap P95 exceeded 550 ms on both feeds in all four WASM runs. The sign varied or the difference vanished. The 19,676 updates belong to this follow-up alone. These runs cannot isolate an ordering effect from changes in processing load or the recordings themselves.

[![Eight additional runs, grouped by backend and channel position.](images/cadence/swap.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WebGPU&lang=en#swap)

Expand a run to inspect each pose feed. For complete loops, measure from the first displayed sample of the loop to its first fresh score, using video time. Omit partial loops at the start and end. The median includes only loops with a fresh score. We also report how many complete loops never had one.

Open a row and choose **Try in live monitor**. The monitor loads those four sample clips in the same order. Press **Start AI** to run inference. **View recorded runs** returns to that row. Your live session uses the current app and hardware, so the recorded timings are a reference.

## What we counted

- **Schedule.** [Rotation](../cadence.js) visits each ready input. Pose first alternates pose and other inputs, rotating within each group. Adaptive estimates service time with a moving average. At normal speed it aims to return to pose within 465 ms and to other inputs within 1,300 ms. These are scheduling targets. With one active input all three orders perform the same work.
- **Eligible updates.** Count a pose update if at least one tracked person is outside the hold state. A displayed score may be newly computed or retained from a previous update. If both occur in one update, count it as new once. Divide new updates by all elapsed seconds, including restarts. Separately report empty, missing, sparse and held results. The monitor shows a moving window of 60 updates. The study uses whole runs.
- **Gaps.** Use the nearest-rank 95th percentile of positive changes in the captured video playhead within uninterrupted segments. Exclude loop boundaries. Per-minute plots include pairs within the same minute only. The full-run P95 also includes valid pairs crossing minute boundaries. Display timing ends at DOM and canvas submission, before any physical display latency.
- **Conditions.** Ten 75-second regression checks in the order `ABCCBALRRL` reproduce the four-channel, solo, quarter-speed, pose-first and rotation checks. The main 48 comparisons use four layouts, three schedules and four blocks. Use WASM, WebGPU, WebGPU, WASM in that order and reverse the layout sequence for blocks two and four. The long tests use the same backend order. Each trial starts in a fresh Chrome instance. Start measurement after all feeds respond and CH4 updates at least three times.

**Machine and limits.** Apple M4 Pro, 64 GB, macOS 27.2.1, Chrome 159.0.8154.59, ONNX Runtime Web 1.22.0, one WASM thread, 1440 × 1024 viewport. This was a shared development computer. Other coding, local checks and page captures ran during parts of the measurement. Scheduling, model initialization, video decoding and host load can vary between runs. The provider label records the selected inference session and does not identify the hardware executing each operator. Repeated playback gives no extra independent participants, sites or camera hours. We did not measure physical camera feeds.

## Verify the published measurements

For a quick check, download the ZIP below. It contains the 70 original timing traces and the analysis code. Run the command from the unpacked folder to regenerate both reports and the CSV tables. Python 3.10+ is the only dependency. This checks the recorded results without loading any video or model.

[**Download data and verifier · ZIP**](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [Reproduce the 70 timing runs](../data/browser-timing-v1/README.md) · [Per channel · CSV](../data/browser-timing-v1/all-channels.csv) · [Per minute · CSV](../data/browser-timing-v1/minute-totals.csv)

~~~sh
python3 -B research/verify_browser_timing.py
~~~

## Reproduce the runs

Use a full Git clone, Python 3.12, Node, Chrome, npm and curl. Allow downloads only for the initial setup. Review [model and video terms](../media/SOURCES.md) first. The two [source](https://github.com/aetherion-dt/aetherion-edge-vision/tree/5f9615f4e0dd97e635c13fe7e95b68976cddc0cb) [revisions](https://github.com/aetherion-dt/aetherion-edge-vision/tree/21d11f33bdd869bce4465a59370b73632f38bd14) keep the measured code separate from later changes to the viewer. The example uses two empty directories inside the ignored `work` tree. A fresh measurement will produce different timing values.

~~~sh
set -e
mkdir -p work
mkdir work/repeat-main work/repeat-swap
git archive 5f9615f4e0dd97e635c13fe7e95b68976cddc0cb | tar -xf - -C work/repeat-main
git archive 21d11f33bdd869bce4465a59370b73632f38bd14 | tar -xf - -C work/repeat-swap
npm install --prefix work/repeat-tools --ignore-scripts playwright-core@1.66.0
(cd work/repeat-main && python3 offline.py prepare --profile all)
mkdir -p work/repeat-swap/work
cp -R work/repeat-main/work/offline work/repeat-swap/work/
(cd work/repeat-swap && python3 offline.py check --profile all)
cd work/repeat-main
python3 offline.py serve --profile all --port 8787
~~~

In a second terminal, start in the current repository root. The ten regression checks, 48 short trials and four 30-minute runs need at least 3 h 12 min 30 s plus model loading. The harness launches Chrome on each run. Keep the computer awake, record its use and leave the test page visible.

~~~sh
set -e
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
(
  cd work/repeat-main
  export CADENCE_REVISION=5f9615f4e0dd97e635c13fe7e95b68976cddc0cb
  for suite in regression matrix soak
  do
    node research/check-cadence.cjs http://127.0.0.1:8787/ "$suite" "work/recorded/$suite"
  done
)
python3 research/summarize_cadence.py work/repeat-main/work/recorded work/repeat-main.json --measured work/repeat-main
~~~

Stop the first server with Ctrl+C. From the repository root run `cd work/repeat-swap && python3 offline.py serve --profile all --port 8787`. The eight separate crossover trials take at least ten minutes. In the second terminal, run the commands below.

~~~sh
set -e
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
(
  cd work/repeat-swap
  export CADENCE_REVISION=21d11f33bdd869bce4465a59370b73632f38bd14
  node research/check-cadence.cjs http://127.0.0.1:8787/ crossover work/recorded/crossover
)
python3 research/summarize_cadence.py work/repeat-swap/work/recorded work/repeat-swap.json --suite crossover --measured work/repeat-swap
python3 -m unittest test_cadence
node research/check-cadence-unit.cjs
~~~

[Main results](../outputs/cadence.json) · [Channel swap](../outputs/crossover.json) · [Validation and aggregation](../research/summarize_cadence.py) · [Chrome UI checks](../research/check-timing.cjs). The reports retain aggregate results, SHA-256 values and eight-second previews for the short comparisons. The full traces contain timings and channel states. They exclude video frames, joint coordinates and track identifiers.

The figures are actual browser captures. In the first figure the resized excerpts come from Local Black Biz (`roof`, CC BY 3.0), Ds02006 (`tipper`, public domain), Acabashi (`crane`, CC BY-SA 4.0) and Alam et al. (`forward`, CC BY 4.0). See [credits and changes](../media/SOURCES.md), the [clip ledger](../media/provenance.json) and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) for the combined screenshot. [Project code](../LICENSE) is Apache-2.0. Model weights have separate terms.
