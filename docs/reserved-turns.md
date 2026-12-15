# Can we keep motion scores and still sample the vehicle feed twice in a second?

[English](reserved-turns.md) · [한국어](reserved-turns.ko.md) · [日本語](reserved-turns.ja.md)

[Compare 16 recorded runs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame#reserve) · [Run the models in your browser](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=en) · [Frame timestamps](frame-clock.md)

On one Mac, **reserved turns met all six criteria in all four groups**. The share of one-second windows containing at least two distinct vehicle frames was 45.1–45.4% with reserved turns and 46.8–47.5% with round robin. A motion score appeared on 155 of 173 eligible pose updates (89.6%) in each reserved run. Round robin showed no motion scores in these four runs.

The clips have no vehicle incident labels. The measurements cannot tell us how often a detector missed an event. Round robin remains the default.

[![Four orders in four matched groups and the six checks for the selected run](images/reserved-turns/matrix.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame#reserve)

## Read the comparison

1. Select a cell. Each column contains one run per order.
2. Switch between the timestamp of the exact frame copied for inference and the playhead just before capture. Both clocks count toward the six criteria, whichever one you display.
3. Expand the channel details to see the available start times. Open the live monitor and press **Start AI**. The first run downloads the runtime and model weights. Live figures use up to 60 seconds of recent playhead observations. They include warm-up and can differ from the controlled runs.

[![Live browser inference showing the last eight updates and the two rolling shares](images/reserved-turns/live.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=en)

## Timing and sampling by run

|Group|Run|Order|Pose P95, ms|Score shown, %|New/s|Worst other P95, ms|Vehicle playhead, %|Vehicle frame, %|Met|
|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
|1|1|[Round robin](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=round&group=1&basis=frame#reserve)|670.9|0.0|0.00|670.4|47.2|46.8|3/6|
|1|2|[Pose first](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=pose&group=1&basis=frame#reserve)|360.9|89.3|2.50|1032.3|2.1|2.1|4/6|
|1|3|[Reserved turns](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame#reserve)|361.3|89.6|2.58|1364.0|45.0|45.1|6/6|
|1|4|[Adaptive](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=deadline&group=1&basis=frame#reserve)|361.7|89.7|2.60|1030.2|0.0|0.0|4/6|
|2|5|[Pose first](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=pose&group=2&basis=frame#reserve)|362.0|89.3|2.50|1031.0|0.8|0.9|4/6|
|2|6|[Adaptive](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=deadline&group=2&basis=frame#reserve)|359.6|89.5|2.57|1026.7|0.0|0.1|4/6|
|2|7|[Round robin](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=round&group=2&basis=frame#reserve)|675.5|0.0|0.00|676.3|46.9|47.1|3/6|
|2|8|[Reserved turns](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=2&basis=frame#reserve)|359.1|89.6|2.58|1363.8|45.2|45.3|6/6|
|3|9|[Adaptive](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=deadline&group=3&basis=frame#reserve)|358.4|89.6|2.58|1023.5|0.0|0.0|4/6|
|3|10|[Reserved turns](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=3&basis=frame#reserve)|359.9|89.6|2.58|1360.3|45.1|45.4|6/6|
|3|11|[Pose first](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=pose&group=3&basis=frame#reserve)|361.4|89.3|2.50|1033.4|0.4|0.4|4/6|
|3|12|[Round robin](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=round&group=3&basis=frame#reserve)|672.1|0.0|0.00|673.9|47.1|47.5|3/6|
|4|13|[Reserved turns](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=4&basis=frame#reserve)|359.6|89.6|2.58|1356.8|45.2|45.4|6/6|
|4|14|[Round robin](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=round&group=4&basis=frame#reserve)|675.3|0.0|0.00|676.3|47.3|47.5|3/6|
|4|15|[Adaptive](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=deadline&group=4&basis=frame#reserve)|359.3|89.6|2.58|1023.4|0.0|0.0|4/6|
|4|16|[Pose first](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=pose&group=4&basis=frame#reserve)|360.0|89.5|2.55|1024.0|0.0|0.5|4/6|

## What changed for other feeds?

**Other feeds lost sampling opportunities.** With round robin, the same two-frame measure was 46.6–47.4% for fire and 46.7–47.3% for hard hats. With reserved turns, it fell to 0% on both. The feeds still updated 42–43 and 45 times per minute, respectively. Only the vehicle feed had a two-sample requirement. All other feeds had gap limits.

## One or two observations in a short window

**Follow-up analysis.** We revisited the same 16 runs after seeing the trade-off. Changing the window does not change the original six criteria or trigger new inference. The two bars overlap because two samples also count as at least one. A dash means that no complete window fit between the first and last sample of a continuous segment.

**Zero windows with two observations does not mean the feed stopped.** In the four reserved runs, 69.6–69.8% of eligible one-second windows contained at least one fire-feed frame, 100% contained a vehicle-feed frame and 69.7–70.3% contained a hard-hat-feed frame. These shares use input frame timestamps. The available start time can differ across feeds.

[Explore 0.25 to 2 seconds](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame&windowMs=1000#sampling) · [Try it live](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=en&study=slots&policy=reserve&windowMs=1000) · [All 480 combinations](../outputs/slot-windows.json) · [Calculation](../research/slot_windows.py)

[![Three channels with separate bars for one or more observations and two or more](images/reserved-turns/windows.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame&windowMs=1000#sampling)

The table shows run 03 in group 1 with reserved turns. Each pair gives the percentages for at least one and at least two observations, in that order. The live monitor uses playhead time and up to 60 seconds of recent observations. Changing the duration recomputes these bars without restarting the model.

|Window|Fire, %|Vehicle, %|Hard hat, %|
|---:|---:|---:|---:|
|250 ms|15.5 / 0.0|34.5 / 0.0|15.6 / 0.0|
|500 ms|32.2 / 0.0|71.9 / 0.0|32.3 / 0.0|
|1000 ms|69.7 / 0.0|100.0 / 45.1|69.7 / 0.0|
|1500 ms|100.0 / 8.3|100.0 / 100.0|100.0 / 8.9|
|2000 ms|100.0 / 40.9|100.0 / 100.0|100.0 / 41.8|

## Protocol and six checks

Only the order of work changed. In the reserved sequence, the four public clips run at 1×. Pose gets four of eight turns and the vehicle feed gets two. Fire and hard hats alternate in the other two turns. In channel numbers the cycle is **4 → 2 → 4 → 1 → 4 → 2 → 4 → 3**. If a new frame is unavailable, the worker skips ahead. The capacity is not guaranteed. Different orders can see different frames of the same media.

1. Pose gaps at the 95th percentile must be ≤ 500 ms.
2. At least 85% of eligible pose updates must show a score, new or reused. An update is eligible when at least one tracked pose is available for a decision.
3. New scores divided by all 60 seconds, including loop resets, must be ≥ 1.5 per second.
4. The maximum P95 gap across the three other channels must be ≤ 1,500 ms. Gaps use the nearest rank on playhead differences inside a loop.
5. On the playhead, the vehicle channel’s two-sample share must be positive and no more than 5 percentage points below that group’s round-robin value.
6. Apply the same vehicle condition to the copied frame timestamps. On both clocks we also require a positive round-robin reference. Evaluate the unrounded values in each of four groups separately.

For each uninterrupted playback segment, consider all start times from its first observation to one second before its last. For adjacent distinct observations at times A and B, the valid starts lie between B minus one second and A. Clip those intervals to the available range. Add the union lengths, then divide by the total available start time. A missing denominator stays unavailable. This excludes unobserved edges, so a discarded job near a reset can change the denominator.

## Measurement conditions

Mac arm64 · Chrome 159.0.8154.59 · WASM · 1440 × 1024 · 20 fps

Each order occupied every position once and followed each of the other three orders once within groups. We launched a fresh browser for each cell. After three or more updates per channel, we centered all four feeds, waited four seconds, then counted 60 seconds of displayed results. Across all runs there were 5,553 updates, 481 loop boundaries, 139 discarded responses and 0 stale segment updates. The study is separate from earlier runs. It does not establish performance on other devices, in long sessions or on real cameras.

## Recompute the results

[Plan](../research/slot-plan.json) · [Trace](../research/slot-runs.json) · [Report](../outputs/slot-study.json) · [Schedule](../slot-order.js) · [Verifier](../research/verify_slots.py)

Python 3.10 or later is enough to recompute the report and compare every cell against the embedded web data. No network or model is required. In a full Git clone, append `--git-sources` to the verification command to check the measured revision.

~~~sh
python3 research/verify_slots.py
python3 research/slot_windows.py
python3 -m unittest -q test_slots test_slot_windows
~~~

## Measure on your device

Start in the project root with Chrome, Node.js, npm, Python and curl. Read the [hardware guide](hardware.md) and [model and video terms](../media/SOURCES.md) first. The setup downloads the assets separately. The original measurements used Node.js 25.4.0 and Playwright Core 1.66.0.

~~~sh
npm install --prefix work/repeat-tools --ignore-scripts playwright-core@1.66.0
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

Use a second terminal at the same root. The first three checks are excluded from the 16 measured runs. Keep the tab visible. Choose a new directory name for each independent run. The 16 observation periods take 16 minutes plus warm-up and launch time.

~~~sh
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
node research/check-slot-order.cjs
node research/check-window-counts.cjs
node research/check-slots.cjs http://127.0.0.1:8787/
node research/measure-slots.cjs http://127.0.0.1:8787/ local-slots
python3 research/verify_slots.py --run local-slots
~~~

The screenshots show controls and aggregated timings. The repository code is under [Apache-2.0](../LICENSE). Model weights and source videos have their own licenses. The traces store timing fields and status labels only.

## Run the original panel

The live window controls were added after the scheduled comparison. To use the original panel instead, run the following command in the project root. It verifies the 51 measured inputs and creates a separate folder called work/slot-v1 without replacing existing files. Start the offline preparation and server in that folder. From a second terminal at the project root, set the same NODE_PATH as above, switch to work/slot-v1 and run only the last two commands for measurement and verification. The current panel checks require the current interface.

~~~sh
python3 research/clock_replay.py --slots
~~~

[What if the pose feed has its own worker?](browser-workers.md) · [Explore all 28 pairs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=1&basis=frame#workers) · [Run on your device](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=en)
