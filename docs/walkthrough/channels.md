# Measure updates across four feeds

**English** · [한국어](channels.ko.md) · [日本語](channels.ja.md)

[← Project overview](../../README.md)　·　[Explore the demos ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)　·　Demo guide 5 / 7

Research use only. Do not use these examples for safety decisions. Run commands from the repository root.

## Why can the video keep playing when the motion score disappears?

[Open the timing lab](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=en) and select **Start AI**. Watch channel 4, then switch **Channel order** from **Round robin** to **Pose first** or **Adaptive**. A gap longer than 550 ms in the video breaks the pose sequence. The image can still look current for up to 3.5 seconds. The monitor shows the last 60 updates and distinguishes a new TCN 16 score from a repeated value. Changing the order clears the counters.

[![Three ways to schedule four video feeds. The trace distinguishes newly computed scores from repeated values.](../images/cadence/timing.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&layout=four&repeat=1&lang=en)

**The cost of keeping a score on screen.** On one M4 Pro, the two 75-second WASM runs showed a motion score on **0%** of eligible pose updates in rotation and **87.1% / 89.6%** with adaptive scheduling. The share of one-second windows with two vehicle observations fell from **37.5% / 43.4% to zero**. Rotation remains the default.

[Explore the 30-minute runs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&metric=coverage&minute=11&lang=en#long). WebGPU met all four targets twice. WASM met them once. This measures how often the model gets a usable sequence. See the separate fall test above for accuracy. [Swap the two pose feeds](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WebGPU&lang=en#swap) · [Results, method and screenshot credits](../channel-cadence.md) · [62 runs](../../outputs/cadence.json) · [8 follow-ups](../../outputs/crossover.json)

### [Reproduce the 70 timing runs](../../data/browser-timing-v1/README.md)

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/?lang=en#researchNow">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/study-index/mobile.jpg">
    <img src="../images/study-index/desktop.jpg" alt="Three studies on the demo home page. The middle chart shows the lowest one-minute motion score coverage, 41.3%.">
  </picture>
</a>

The middle chart shows a low of **41.3%**. In minute 11 of the first WASM run, the browser displayed a score on 50 of 121 eligible updates. The original **385,193 updates** cover 62 main trials and 8 follow-ups on one Mac. Check both reports offline with Python 3.10+.

[**Download data and verifier · ZIP**](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [Per channel · CSV](../../data/browser-timing-v1/all-channels.csv) · [Per minute · CSV](../../data/browser-timing-v1/minute-totals.csv) · [48 software check groups](../../data/browser-timing-v1/quality-checks.csv)

~~~sh
python3 -B research/verify_browser_timing.py
~~~

**Where did the footage come from?** [Open the construction example](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=en). Two excerpts came from one recording. Three more show the same site. We keep all five together when splitting the data. The [library and close-up study](../../research/data-manifest.md) together use 41 excerpts from 37 recordings in 31 groups, plus two stills in the close-up study. We exclude all of them from tests on unseen sites.

## What changes when a video scrolls out of view?

We ran fire, vehicle, hard hat and pose models on four public videos. For each channel we compared **the timestamp of the frame sent to the model with the player position**. Open the chart and switch between the top row, all four channels and the bottom row.

[![Measured differences between frame time and playhead for four channels with only the top row in view](../images/frame-clock/viewport.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#viewport-test)

We recorded **3,172 updates** in Chrome with WASM on one Mac. The median absolute difference was larger offscreen in **all 24 pairs** across six sessions and four channels. The median increase by channel ranged from **139.8 to 141.5 ms**. Detection accuracy and alert latency need separate tests.

[Compare scroll positions](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#viewport-test) · [Explore four separate timing runs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#frame-time) · [Measure in this browser](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=en) · [Methods and verification](../frame-clock.md)

## Can we keep motion scores and still sample the vehicle feed twice in a second?

On one Mac, **reserved turns met all six criteria in all four groups**. The share of one-second windows containing at least two distinct vehicle frames was 45.1–45.4% with reserved turns and 46.8–47.5% with round robin. A motion score appeared on 155 of 173 eligible pose updates (89.6%) in each reserved run. Round robin showed no motion scores in these four runs.

**Other feeds lost sampling opportunities.** With round robin, the same two-frame measure was 46.6–47.4% for fire and 46.7–47.3% for hard hats. With reserved turns, it fell to 0% on both. The feeds still updated 42–43 and 45 times per minute, respectively. Only the vehicle feed had a two-sample requirement. All other feeds had gap limits.

**Zero windows with two observations does not mean the feed stopped.** In the four reserved runs, 69.6–69.8% of eligible one-second windows contained at least one fire-feed frame, 100% contained a vehicle-feed frame and 69.7–70.3% contained a hard-hat-feed frame. These shares use input frame timestamps. The available start time can differ across feeds. [Explore 0.25 to 2 seconds](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame&windowMs=1000#sampling)

The clips have no vehicle incident labels. The measurements cannot tell us how often a detector missed an event. Round robin remains the default.

[![Four orders in four matched groups and the six checks for the selected run](../images/reserved-turns/matrix.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame#reserve)

[Compare 16 recorded runs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame#reserve) · [Run the models in your browser](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=en) · [Protocol and channel trade-offs](../reserved-turns.md)

<!-- worker-pairs -->
## What happens when pose gets its own browser worker?

On four feeds, a motion score appeared on **0/348 (0.0%)** eligible updates with one worker and **1155/1315 (87.8%)** with two. All criteria were met in **0/4 → 4/4** matched runs per setup. These are short measurements from one browser. They say how often the display received a score, without testing whether it was correct.

[![Seven channel combinations in a 14-cell matrix, with one and two worker results side by side](../images/browser-workers/pairs.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=1&basis=frame#workers)

[Explore all 28 pairs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=1&basis=frame#workers) · [Run on your device](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=en) · [How we counted observations](../browser-workers.md) · [JSON](../../outputs/worker-study.json)
<!-- /worker-pairs -->

<!-- half-hour-workers -->
## Can four channels keep up for half an hour?

With one worker, **0 of 60 minutes** passed all 16 checks. With two, **60 of 60** passed. Entire runs meeting the target were **0/2** and **2/2**, respectively. Both runs must pass to meet the sustained criterion. These are repeated measurements on the same Mac with the same four public clips.

[![Minute-by-minute results for four half-hour runs](../images/browser-workers/bars.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=shown#worker-minutes)

The default stays at one worker. This is a browser scheduling test on one machine. It does not establish better detection accuracy or performance on other devices.

[Explore all 120 minutes](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) · [Protocol and full results](../worker-endurance.md) · [JSON](../../outputs/worker-endurance.json)
<!-- /half-hour-workers -->

---

[← Follow people across gaps and camera views](tracking.md)　·　[Compare detectors under changing input conditions →](detectors.md)
