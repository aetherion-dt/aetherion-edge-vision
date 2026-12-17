# Can four channels keep up for half an hour?

[English](worker-endurance.md) · [한국어](worker-endurance.ko.md) · [日本語](worker-endurance.ja.md)

<!-- half-hour-workers -->
## Per-run results

With one worker, **0 of 60 minutes** passed all 16 checks. With two, **60 of 60** passed. Entire runs meeting the target were **0/2** and **2/2**, respectively. Both runs must pass to meet the sustained criterion. These are repeated measurements on the same Mac with the same four public clips.

[![Four 30-minute rows, individual check results and the corresponding minute with the other worker configuration](images/browser-workers/long.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=shown#worker-minutes)

[Explore all 120 minutes](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) · [Inspect the final minute](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=4&longMinute=30&longMeasure=delay#worker-minutes)

Of the pose updates eligible for a score, 0/5,251 (0.0%) displayed one with one worker and 17,582/19,798 (88.8%) with two. Faster runs can produce more eligible updates. This pooled fraction is descriptive. It cannot reverse a minute that failed, and it does not measure detection accuracy.

| Run | Workers | Minutes meeting all checks | Longest streak (min) | Lowest display rate | Median rate | Updates | Capture to update P95 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=1&longMinute=1&longMeasure=shown#worker-minutes) | 1 | 0/30 | 0 | 0.0% | 0.0% | 10,577 | 182.8 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) | 2 | 30/30 | 30 | 87.7% | 89.1% | 20,559 | 187.2 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=3&longMinute=1&longMeasure=shown#worker-minutes) | 2 | 30/30 | 30 | 87.8% | 89.1% | 20,586 | 186.4 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=4&longMinute=1&longMeasure=shown#worker-minutes) | 1 | 0/30 | 0 | 0.0% | 0.0% | 10,533 | 183.5 |

Run numbers open the first minute below target, or minute one if all passed. The lowest and median rates use the 30 minute-by-minute display fractions. Capture-to-update time covers the browser pipeline up to the DOM change.

### Minutes below each threshold

Each entry counts minutes. The first four columns after worker count refer to four separate timing checks. The sampling column counts a minute once if any of the 12 sampling checks failed. Several checks can fail in the same minute.

| Run | Workers | Pose gap | Displayed | New scores | Other gaps | Any sampling test | Unpaired |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=1&longMinute=1&longMeasure=fresh#worker-minutes) | 1 | 30 | 30 | 30 | 0 | 0 | 0 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=fresh#worker-minutes) | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=3&longMinute=1&longMeasure=fresh#worker-minutes) | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=4&longMinute=1&longMeasure=fresh#worker-minutes) | 1 | 30 | 30 | 30 | 0 | 0 | 0 |

### First and last five minutes

Each minute has the same weight. Display rates average the per-minute fractions. Changes are last minus first, before rounding. Updates count the four feeds combined per minute. No temperature or power data was collected.

| Run | Workers | Display · first | Display · last | Change (pp) | Updates · first | Updates · last | Change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=1&longMinute=1&longMeasure=update#worker-minutes) | 1 | 0.0% | 0.0% | 0.00 | 353.0 | 353.0 | 0.00 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=update#worker-minutes) | 2 | 88.7% | 88.8% | +0.11 | 682.4 | 685.6 | +3.20 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=3&longMinute=1&longMeasure=update#worker-minutes) | 2 | 88.8% | 88.9% | +0.09 | 685.2 | 687.4 | +2.20 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=4&longMinute=1&longMeasure=update#worker-minutes) | 1 | 0.0% | 0.0% | 0.00 | 350.2 | 352.8 | +2.60 |

### Gaps on the browser clock

Gaps here span all 30 minutes, including boundaries between minutes and loops. The first and last margins run from the start to the first display and from the last display to the end. They are separate from the gaps between updates. Discards are responses dropped without updating the display. These measures do not enter the 16 checks.

| Run | Feed | Before first (ms) | After last (ms) | P95 gap (ms) | Longest gap (ms) | Loop cuts | Discards |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | Fire | 193.1 | 385.4 | 673.6 | 1345.3 | 200 | 53 |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | Vehicles | 348.7 | 230.9 | 673.6 | 1350.7 | 225 | 60 |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | Hard hats | 500.2 | 78.4 | 673.7 | 1343.1 | 200 | 47 |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | Pose | 673.0 | 568.0 | 674.9 | 1344.9 | 276 | 78 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | Fire | 43.9 | 204.4 | 518.4 | 1051.0 | 200 | 80 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | Vehicles | 197.8 | 45.9 | 518.5 | 1039.8 | 225 | 65 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | Hard hats | 346.9 | 391.1 | 520.2 | 1033.0 | 200 | 70 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | Pose | 45.3 | 103.3 | 189.2 | 391.3 | 277 | 189 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | Fire | 159.6 | 5.9 | 516.7 | 1061.9 | 200 | 74 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | Vehicles | 317.5 | 340.0 | 515.3 | 1042.4 | 225 | 67 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | Hard hats | 469.8 | 187.3 | 516.8 | 1028.7 | 200 | 64 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | Pose | 152.5 | 91.0 | 188.5 | 380.0 | 277 | 193 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | Fire | 167.6 | 595.6 | 678.3 | 1371.6 | 200 | 63 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | Vehicles | 324.8 | 439.1 | 678.5 | 1350.4 | 225 | 62 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | Hard hats | 478.7 | 287.2 | 678.1 | 1353.5 | 200 | 59 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | Pose | 658.1 | 112.3 | 678.5 | 1375.0 | 276 | 70 |

### Verify the published results

macOS · Apple silicon · Chrome 159.0.8154.59 · WASM

All four runs finished on the first attempt. We recorded 62,255 updates, 3,606 loop boundaries and 1,294 discarded responses. The page remained in the foreground. No stale or misrouted result reached the display. All 120 minutes were paired. An independent calculation agreed on all 1,920 checks. No other browser tests or model runs were started during recording. Ordinary background activity was uncontrolled.

[Measurement commit](https://github.com/aetherion-dt/aetherion-edge-vision/tree/f5524b428e872ccb7eadb8e6e91d9f6ca9bbcb99) · [Timestamps](../research/worker-endurance-runs.json) · [Report](../outputs/worker-endurance.json) · [Verifier](../research/verify_endurance.py)

The demo menu has changed since the measurements. The verifier uses the [original navigation code](../research/worker-v1/navigation.js.txt) for this revision and checks its SHA-256 against the recorded file digest. The measured timestamps and numerical results are unchanged.

The verifier needs Python 3.10 or later. It reads the saved browser timestamps and rebuilds the report without loading any video or model. A complete Git clone can also check the files at the measured commit with `--git-sources`. Timing logs do not contain video frames.

~~~sh
python3 research/verify_endurance.py
python3 -m unittest -q test_worker_endurance
~~~

- Timestamps SHA-256　`f29a60ca813e285b6461106fd3c94d2b823885f2ee90cc82aa223751a086fbca`
- Report SHA-256　`cc504734bfda088fd246b62ab48983b75002763f15f2f386b1500802a9e0e227`

## Protocol fixed before measurement
<!-- /half-hour-workers -->

The [56 one-minute trials](browser-workers.md) led to this follow-up. A dedicated pose worker met the short-run criteria on four public clips. One good minute leaves open what happens during longer playback. This protocol fixes the decision before the four longer trials. We keep the two experiments separate.

## Run order

Open a fresh instance of Chrome for each run. Use the same fire, vehicle, hard hat and pose clips at normal speed, with the four panels in view. Keep the tab visible. Wait for three updates on every feed, then allow four seconds to settle. With one worker, all feeds take turns. With two, the second worker handles only pose. Each worker uses one WebAssembly thread.

| Pair | First 30 minutes | Next 30 minutes |
| --- | --- | --- |
| 1 | Run 1 · one worker | Run 2 · two workers |
| 2 | Run 3 · two workers | Run 4 · one worker |

## What counts as sustained?

Both runs with the same worker count must pass all 16 checks in **every one of the 30 minutes**. A single failed minute rules out a pass. Split by the time the page updates the display. An update at exactly 60 seconds belongs to minute two, even when the input was read earlier. Never restart playback or reset model state between minutes. Compare minute 1 with minute 1 in the same pair, and so on. These 120 minutes are repeated observations in four runs.

- **Four timing checks.** Within a clip segment, the 95th percentile of playhead gaps must be at most 500 ms for pose and 1,500 ms on each other feed. At least 85% of eligible pose updates must show a score. At least 90 scores per minute must be new.
- **Twelve sampling checks.** On each of the three other feeds, count opportunities for at least one or two distinct timestamps in a second. Do this on both the playhead and input frame clocks. Use the share of possible start times, split at loops and reversals, and never fill a window across minutes. Both the measured share and its one-worker reference must be positive. A drop of more than five percentage points fails. Use exact fractions.
- **Missing observations.** A missing feed or minute prevents a pass for both sides of that comparison. Missing denominators fail their checks. Record invalid runs and interruptions separately. Keep every valid run regardless of outcome.
- **Other measurements.** Report the worst and median minutes, first and last five, the longest gap between display updates on each feed including minute boundaries, and time from capture to page update. Log loop boundaries and discarded responses by minute.

We do not score events, measure heat or energy, or infer what a different device can sustain. Other system activity is uncontrolled. The default stays at one worker.

## Run locally

Use a clean copy of the project with Python 3.10 or newer, Node.js, npm, Chrome and curl. Work at the project root. The first terminal downloads assets under their own terms and starts a loopback server. Do not use the older short-trial snapshot.

~~~sh
python3 -m unittest -q test_worker_endurance test_workers
npm install --prefix work/endurance-tools --ignore-scripts playwright-core@1.66.0
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

In a second terminal at the project root, pick a new run name. Allow a little over two hours. Avoid running other inference or browser tests during the measurement. The verifier uses the Python standard library. No camera or local video is requested.

~~~sh
export NODE_PATH="$PWD/work/endurance-tools/node_modules"
node research/measure-workers.cjs http://127.0.0.1:8787/ local-30m --endurance
python3 research/verify_endurance.py --run local-30m
~~~

[Protocol JSON](../research/worker-endurance-plan.json) · [Thresholds](../research/worker-plan.json) · [Model and video terms](../media/SOURCES.md)
