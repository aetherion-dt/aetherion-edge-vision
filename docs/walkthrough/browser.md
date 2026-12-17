# Run a model and review the evidence

**English** · [한국어](browser.ko.md) · [日本語](browser.ja.md)

[← Project overview](../../README.md)　·　[Explore the demos ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)　·　Demo guide 2 / 7

Research use only. Do not use these examples for safety decisions. Run commands from the repository root.

## Compare the same person in both views

[Run the two pose models](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=en)　Choose **Two views** to see both estimates for the selected time. Try **Skeleton only** to hide the frame. The square stop button disconnects a private source.

[Does shifting the image affect the pose?](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=en)　Explore the saved measurements on a distant construction site. Jump to a frame where the counts change, then run both models locally.

[Instructions, counts and limits](../camera-lab.md)

## Two boxes on one truck

<picture>
  <source media="(max-width: 600px)" srcset="../images/guide/mobile.jpg">
  <img src="../images/guide/frame.jpg" alt="The demo at frame 112. Two truck boxes have overlap scores of 0.8844 and 0.4998 against the white reference box.">
</picture>

*At 5.60 seconds, the orange box includes part of the machinery behind the truck. It overlaps less of the hand-drawn reference relative to their combined area.* [Ds02006 · public domain · excerpt with overlays](../../media/SOURCES.md#guide-visuals)

## When would you mark the start?

[**Mark a public scene ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=windsor)　·　[Road work at 0.40 s](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=paver&tick=8&reveal=1#anWorkspace)　·　[Results and private review guide](../annotation.md)

Mark the visible interval, then reveal two precomputed signals. On the road work clip, one detector produces a hard-hat signal at **8 of 40 samples**, the other at **0 of 40**. Check the 17 × 17 pixel box in the magnified view. Neither count tells us which model is right. The separate field form hides predictions and checks the assigned original on the reviewer's device.

[![Chrome screenshot of the same fire at 2.80 s with two precomputed predictions. Marius Nilsen, CC BY 3.0.](../images/annotation/scene.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=windsor&tick=56&reveal=1#anWorkspace)

## Inspect a disagreement in 30 seconds

1. Open **Why do the boxes differ?** on the comparison page. Use the legend on the video to toggle each prediction and the white reference box.
2. Move the **overlap threshold** from 0.50 to 0.49. At frame 112, YOLO26n scores 0.4998. The box stays put and the verdict changes.
3. Choose **Reset**, then **Next disagreement** to visit frames 48, 112 and 144. **Copy link** preserves the public sample position, cutoff and visible layers.

![On ten observations of the same truck at 0.8-second intervals, YOLO11n matched ten times and YOLO26n seven times.](../images/guide/frames.svg)

We sampled **one truck** ten times and used unrounded intersection over union (IoU) for scoring. This check excludes false positives on other vehicles. [Reference boxes](../../outputs/truck-reference.json) · [Predictions](../../outputs/home-compare.json) · [Mobile view](../images/guide/mobile.jpg)

## Run both models on your device

![The browser sends one decoded frame to two workers and updates the split view when both models return.](../images/guide/pipeline.svg)

| Try it | Where to start | What to look for |
|---|---|---|
| Inspect two overlays | [Comparison](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=en) | Drag the divider. **Next difference** jumps to unequal box counts. Extra detections can include false positives. |
| Use a file or webcam | [Comparison](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=en) | Pick a model pair and a target, then **Choose video** or **Start webcam**. |
| Explore flames, helmets and poses | [Live AI](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=en) | Pick a task, run a sample and check flagged frames against the video. |
| Try occlusion and lower frame rates | [Pose replay](https://aetherion-dt.github.io/aetherion-edge-vision/replay.html?lang=en) | Compare a single-frame rule and a temporal rule on the same joints. Watch for deferred decisions. |
| Measure device speed | [Device benchmark](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html?lang=en) | Time model runs without a camera and download the individual timings as JSON. |

**Precomputed** shows stored outputs for the original pair. **Run both models** starts browser inference for the selected pair. The first run downloads the runtime and model files. Worker timings describe individual computations. Playback speed can differ. [Split-view screenshot](../images/guide/compare.jpg)

## Review events across four channels

Open the [distant fire examples](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=en) and choose **Start AI**. Open **Channel health** to check freshness and latency. Filter by event type, inspect a candidate and mark it as confirmed, a false alarm or uncertain. Export the filtered list as CSV or JSON before stopping.

![Four public videos running through browser inference, with flame and smoke candidates and the event review list.](../images/guide/monitor.jpg)

*The browser processes four independent clips in rotation. Each clip has its own timeline.* [Marius Nilsen · Media News · Huangdan2060 · Local Black Biz · CC BY 3.0 · excerpts with overlays](../../media/SOURCES.md#guide-visuals)

Flames, smoke, missing helmets and falls are **candidates for human review**. The smoke model can respond to brightness changes. Do not rely on this research demo for emergency alerts or decisions about individuals.

In a separate test on one Mac, four public clips played at 1× for 35 minutes. The monitor displayed 11,986 results, or 1.426–1.428 updates/s per channel. Across all four channels, 11 gaps exceeded one second. The longest lasted 1.58 seconds. Short events can fall between updates. [Timing data](../../outputs/four-streams.json) · [Method and limits](../detector-trial.md)

## Pause and reconnect a feed without a webcam

[![A synthetic pattern and live YOLO11n inference. Two rows show input and AI updates over the last 12 seconds.](../images/camera-check/live.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=en)

The browser generates the test video and **runs YOLO11n on your device**. No camera permission is needed. Select **Start AI → Pause input → Resume input**. Watch for a gap on both rows. Time to the next result includes scheduling and inference. Hardware reliability and detection accuracy need separate tests.

[**Run the check**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=en) · [Connect a camera or file](../camera-check.md)

---

[← What can a distant camera show?](views.md)　·　[Follow the timing of a fall →](falls.md)
