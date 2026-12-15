# Can four channels keep up for half an hour?

[English](worker-endurance.md) · [한국어](worker-endurance.ko.md) · [日本語](worker-endurance.ja.md)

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
