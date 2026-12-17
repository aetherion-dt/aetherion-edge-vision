# Aetherion Edge Vision

**English**　·　[한국어](README.ko.md)　·　[日本語](README.ja.md)

**Two detectors found the same truck. Why did only one get credit?** Inspect their boxes on a single frame, run models on your own video, or review events across four channels. Aetherion Edge Vision is an open-source computer vision lab for research and teaching.

[**Open the web demo ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=en)　/　[Sample library](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en)　/　[Four-channel monitor](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=en)　/　[Hardware and setup](docs/hardware.md)　/　[Experiment notebook](docs/notebook.md)　/　[Explore the four processing orders](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#reserve)

**Missing frames**　[One fall at 4.00 s](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en&clip=forward&tick=20)　·　[126 recordings, eight offsets](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en#study)　·　[Check the calculations](docs/dropouts.md)

**Fall alert replay**　[Start at 3.80 s](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76)　·　[View the skeleton without loading video](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76&mode=pose)　·　[Change the alarm duration](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&method=trend&iou=0.3&tail=plus800#analysis)

[**Explore three studies**](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=en#researchNow)　[Can motion help distinguish a fall?](https://aetherion-dt.github.io/aetherion-edge-vision/fall-study.html) · [Two-page PDF](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Fall-Study-EN.pdf) · [Try the interval test](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=en) · [Four-channel timing](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en) · [Timing data v1](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1)

**Research note**　[What changes when you recompress a photo?](https://aetherion-dt.github.io/aetherion-edge-vision/findings.html)　·　[Download the PDF](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Edge-Vision-Study-EN.pdf)　·　[Methods and data](docs/detector-trial.md)

<!-- clocks -->
## When did this frame actually play?

[**Read three clocks**](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=en&view=read&sample=S04&step=4) · [Inspect the missing frames](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=en&view=trace&sample=S04&packet=1081) · [Run a detector on a construction site](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local&still=s09-3) · [Methods](docs/clocks.md)

On the same decoded frame, average FPS suggests **33.598 s**, playback says **43.315 s**, and the clock printed on the picture has advanced **170 s**. Only the presentation timestamp tells us where this frame plays. We cannot verify the elapsed time on site.

[![Chrome running person detection at a construction site with two ways to combine boxes.](docs/images/clocks/inference.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local&still=s09-3)

[Arman Keresh · IITU v1 · CC BY 4.0 · Cropped still and model overlays](media/SOURCES.md#clock-credits) · [Recorded timing comparison](docs/images/clocks/read.jpg) · [Mobile](docs/images/clocks/phone.jpg)
<!-- /clocks -->

## Which box belongs to the person by the cones?

[**Look by the cones**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G424&box=4) · [My file or camera](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local) · [900 frames](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=study) · [Track at 1 Hz](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=motion&rate=sparse) · [Why 128.86?](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=score&condition=aligned)

The person bent over near the cones is just **52 pixels tall** in the annotation. Look at the white dashed rectangle. In this example only the green F2 box meets the overlap rule. Switch to [Behind the cars](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G340&box=5) for a counterexample. Choose **Analyze this frame** to replace the saved CPU result with a run on your device.

[![One distant worker in the same crop. NMS misses annotation 4 and SCAHI F2 matches it.](docs/images/tiles/frame.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G424&box=4)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · Selected frames, crops and overlays](media/SOURCES.md#tiles-credits) · [Try it on a phone](docs/images/tiles/phone.jpg) · [Method and limits](docs/tiles.md) · [Compare all eight cameras](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=audit) · [Does fixing a ranking score help find people?](docs/support.md)

**What changes across 900 frames?** With YOLO26s and IoU ≥ 0.50, F2 matched 171 annotations NMS missed and lost 141 that NMS matched at the 12-box limit. Raise the limit to 24 and the difference flips from +30 to −44. All three views are from one staged facility. The annotations are incomplete.

## Two cameras. Same moment?

[Watch the white SUV turn](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=pair&at=36.0&clock=filename) · [Check 80 clip pairs](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=study) · [Use two local videos](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=local) · [Method and evidence](docs/offsets.md)

Hold A at 36 s. Switch between **Published formula** and **File start times** to see B jump between 42 and 30 s. The two calculations differ by 12 seconds. The actual camera times remain unknown. Select **Try vehicle AI**, run both detectors, then switch the boxes above the two views.

[![Chrome running YOLO26s on the two parking views with the file start times selected](docs/images/offsets/direct.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=pair&at=36.0&clock=filename)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · two cropped views with overlays](media/SOURCES.md#offsets-credits) · [Mobile](docs/images/offsets/phone.jpg) · [Distant person study](docs/tiles.md)

## Same second, different hard-hat decision?

[**Run the models in your browser**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=local&sample=bridge&at=4&model=ppe) · [Inspect box 1](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=scene&sample=bridge&at=4&slot=1) · [Rotate a simulated scene](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=lab&angle=90&zoom=0) · [Explore the warehouse results](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=study)

At 4 seconds on the bridge, choose **Load and run**, then **Run with reference pixels**. Compare the same worker in the video and a lossless image of that frame. The two inputs can produce different decisions. A withheld decision tells us nothing conclusive about whether the person is wearing a hard hat.

[![Two browser runs and a saved CPU result alongside a magnified view of the RGB differences](docs/images/ceiling/pixels.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=local&sample=bridge&at=4&model=ppe)

[Bridge video and edits](media/SOURCES.md#focus) · Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [Reproduce the browser comparison](docs/ceiling-pixels.md)

In a separate test on [72 warehouse frames](docs/ceiling.md), we ran YOLO26s PPE on tight person crops. Whether we used the top 40% or torso direction to assign candidates, we matched the same 10 of 59 uncovered-head labels. For 43 labels, no candidate of the right class overlapped enough to qualify for assignment. This is research on one recording. Do not use it for safety decisions.

## Why did two smoke detectors disagree at 3.00 seconds?

[**See the car park ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=scene&clip=windsor&tick=15)　·　[Recount 49 clips](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=study&task=flame)　·　[Run two models](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=local)　·　[Read the study](docs/plume.md)

At the same instant one model marked the smoke and the other stayed below the threshold. Toggle the boxes or tap the image to zoom. These eight practice clips have precomputed scores. **Run in browser** starts real inference only when you ask.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/plume/phone.jpg">
  <img src="docs/images/plume/scene.jpg" alt="A public car park scene at 3.00 seconds. Only the right-hand model signals smoke. Precomputed results.">
</picture>

<sub>Chrome screenshots · Edited excerpts, thumbnails and overlays · [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm), Huangdan2060, Media News, Local Black Biz, Vandross01 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · LarsMueller, Mostafameraji · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [Public video and credits](media/SOURCES.md)</sub>

On a separate FIRESENSE sample, both models signalled on all 11 flame-positive clips. Among 16 flame-negative clips, Flame 640 signalled on 15 and YOLO26s 928 on 2. On the nine smoke-negative clips, the 320-pixel baseline signalled on three and YOLO26s 928 on none. These are clip counts at 5 Hz with two hits required. The labels give no timing or box accuracy. Research only. Never use for safety decisions.

## Can a tracker still follow the same person a second later?

[**Move the divider ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=24&rate=3&mask=1)　·　[Compare both starting decisions](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=24&rate=3&mask=1#paired)　·　[Method and data](docs/bands.md)

Drag across a parking scene. Compare five tracking methods on exactly the same detections. The two-second replay shows a synthetic obstruction. The precomputed counts cover all selected intervals in that view.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/bands/mobile.jpg">
  <img src="docs/images/bands/compare.jpg" alt="Parking scene, movable mask and paired link counts in Chrome" width="100%">
</picture>

Correct links at 3 observations/s with YOLO26s and the synthetic mask. Each reference pair is one annotated person at two instants. The second comparison is a smaller group selected after scoring.

| View | All · OC-SORT → ARC-SORT¹ | Both started · same order |
| --- | ---: | ---: |
| [17](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=17&rate=3&mask=1) | 63/432 → 96/432 | 63/92 → 77/92 |
| [24](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=24&rate=3&mask=1) | 84/279 → 104/279 | 84/97 → 86/97 |

In camera 24 the difference falls from **20 to 2**. The decision to start a track matters. Both cameras cover the same staged session. This test does not measure performance under natural occlusion.

¹ Motion only. Preview adapted from — [ToCaDa 2.0.0 · CC BY 4.0](media/SOURCES.md#bands-credits).

## Why can a box line up with the flames and still miss the cutoff?

[**Open all four channels ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en)　·　[Jump to the parking lot](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&moment=windsor)　·　[Run the monitor](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&view=monitor)　·　[How to read the results](docs/incident.md)

Open **CH 02** and switch from **4.00 s** to **7.00 s**. The box with the most overlap has a score of **0.247**, just below **0.25**. Move one frame forward and the saved boxes disappear. Step back to see exactly which frame the numbers describe.

[![Four clips aligned to an event in each recording. Select the bridge, the parking lot fire, the truck or the staged fall.](docs/images/incident/channels.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en)

<sub>Chrome · Precomputed examples · Mikael Maffei / Sounds of Changes · Marius Nilsen · Ds02006 · Alam et al. · [Sources, licenses and edits](media/SOURCES.md#incident)</sub>

The four public clips come from different recordings. Each starts at its own example. Select **Open live monitoring → Start AI** to run separate monitor models on the same clips in your browser. **For research only. Never use for safety decisions.**

## Can the model see a hard hat from here?

[**Open the bridge at 9 s ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=bridge&at=9&slot=1)　·　[Try the chart](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en#results)　·　[Method, limits and reproduction](docs/focus.md)

At 9 seconds, the full frame gives no answer for person 01. A crop of the same frame brings out a hard hat signal. Step back to an earlier second to see when the model holds its decision. Select **Run AI here** to try the model locally.

[![At 9 seconds, the same person is marked as on hold on the left and has a hard hat signal on the right](docs/images/focus/bridge.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=bridge&at=9&slot=1)

<sub>Chrome · precomputed example, with crops and overlays · [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [All three source credits](media/SOURCES.md#focus)</sub>

In a separate pilot on 200 images, YOLO26s PPE matched **30 → 56 of 179** visible no-helmet labels. The crop gained 33 matches, lost 7 and still missed 123. On nine worksite images, the same model held its decision on **all 14** small people it located, even with a crop. No individual helmet labels exist there. **For research only. Never use these outputs for safety decisions.**

[**Camera recovery check ↗**](docs/focus.md#camera-recovery)　On one Mac, the simulated camera recovered **36 times in 36 attempts**. We saw **no old result reappear after clearing**. When only the picture stalled, clearing still took **3,447–3,593 ms**. This does not test a physical unplug or operating-system sleep.

## Two boxes on one truck

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/guide/mobile.jpg">
  <img src="docs/images/guide/frame.jpg" alt="The demo at frame 112. Two truck boxes have overlap scores of 0.8844 and 0.4998 against the white reference box.">
</picture>

*At 5.60 seconds, the orange box includes part of the machinery behind the truck. It overlaps less of the hand-drawn reference relative to their combined area.* [Ds02006 · public domain · excerpt with overlays](media/SOURCES.md#guide-visuals)

## When would you mark the start?

[**Mark a public scene ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=windsor)　·　[Road work at 0.40 s](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=paver&tick=8&reveal=1#anWorkspace)　·　[Results and private review guide](docs/annotation.md)

Mark the visible interval, then reveal two precomputed signals. On the road work clip, one detector produces a hard-hat signal at **8 of 40 samples**, the other at **0 of 40**. Check the 17 × 17 pixel box in the magnified view. Neither count tells us which model is right. The separate field form hides predictions and checks the assigned original on the reviewer's device.

[![Chrome screenshot of the same fire at 2.80 s with two precomputed predictions. Marius Nilsen, CC BY 3.0.](docs/images/annotation/scene.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=windsor&tick=56&reveal=1#anWorkspace)

## Inspect a disagreement in 30 seconds

1. Open **Why do the boxes differ?** on the comparison page. Use the legend on the video to toggle each prediction and the white reference box.
2. Move the **overlap threshold** from 0.50 to 0.49. At frame 112, YOLO26n scores 0.4998. The box stays put and the verdict changes.
3. Choose **Reset**, then **Next disagreement** to visit frames 48, 112 and 144. **Copy link** preserves the public sample position, cutoff and visible layers.

![On ten observations of the same truck at 0.8-second intervals, YOLO11n matched ten times and YOLO26n seven times.](docs/images/guide/frames.svg)

We sampled **one truck** ten times and used unrounded intersection over union (IoU) for scoring. This check excludes false positives on other vehicles. [Reference boxes](outputs/truck-reference.json) · [Predictions](outputs/home-compare.json) · [Mobile view](docs/images/guide/mobile.jpg)

## Run both models on your device

![The browser sends one decoded frame to two workers and updates the split view when both models return.](docs/images/guide/pipeline.svg)

| Try it | Where to start | What to look for |
|---|---|---|
| Inspect two overlays | [Comparison](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=en) | Drag the divider. **Next difference** jumps to unequal box counts. Extra detections can include false positives. |
| Use a file or webcam | [Comparison](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=en) | Pick a model pair and a target, then **Choose video** or **Start webcam**. |
| Explore flames, helmets and poses | [Live AI](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=en) | Pick a task, run a sample and check flagged frames against the video. |
| Try occlusion and lower frame rates | [Pose replay](https://aetherion-dt.github.io/aetherion-edge-vision/replay.html?lang=en) | Compare a single-frame rule and a temporal rule on the same joints. Watch for deferred decisions. |
| Measure device speed | [Device benchmark](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html?lang=en) | Time model runs without a camera and download the individual timings as JSON. |

**Precomputed** shows stored outputs for the original pair. **Run both models** starts browser inference for the selected pair. The first run downloads the runtime and model files. Worker timings describe individual computations. Playback speed can differ. [Split-view screenshot](docs/images/guide/compare.jpg)

## Review events across four channels

Open the [distant fire examples](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=en) and choose **Start AI**. Open **Channel health** to check freshness and latency. Filter by event type, inspect a candidate and mark it as confirmed, a false alarm or uncertain. Export the filtered list as CSV or JSON before stopping.

![Four public videos running through browser inference, with flame and smoke candidates and the event review list.](docs/images/guide/monitor.jpg)

*The browser processes four independent clips in rotation. Each clip has its own timeline.* [Marius Nilsen · Media News · Huangdan2060 · Local Black Biz · CC BY 3.0 · excerpts with overlays](media/SOURCES.md#guide-visuals)

Flames, smoke, missing helmets and falls are **candidates for human review**. The smoke model can respond to brightness changes. Do not rely on this research demo for emergency alerts or decisions about individuals.

In a separate test on one Mac, four public clips played at 1× for 35 minutes. The monitor displayed 11,986 results, or 1.426–1.428 updates/s per channel. Across all four channels, 11 gaps exceeded one second. The longest lasted 1.58 seconds. Short events can fall between updates. [Timing data](outputs/four-streams.json) · [Method and limits](docs/detector-trial.md)

## Pause and reconnect a feed without a webcam

[![A synthetic pattern and live YOLO11n inference. Two rows show input and AI updates over the last 12 seconds.](docs/images/camera-check/live.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=en)

The browser generates the test video and **runs YOLO11n on your device**. No camera permission is needed. Select **Start AI → Pause input → Resume input**. Watch for a gap on both rows. Time to the next result includes scheduling and inference. Hardware reliability and detection accuracy need separate tests.

[**Run the check**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=en) · [Connect a camera or file](docs/camera-check.md)

## Why did two fall signals yield only one match?

[Replay in the browser](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en&tick=20)　·　[Two at a time](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en&run=2#study)　·　[Four actions](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en#actions)　·　[Study notes](docs/dropouts.md)

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/dropouts/phone.jpg">
  <img src="docs/images/dropouts/replay.jpg" alt="The same 21 inputs by count, with 70.0% versus 22.9% interval overlap in the browser" width="100%">
</picture>

At **4.00 s**, both timelines flag the same staged fall. Both kept 21 of 33 observations. Skipping every other pose gave one interval with **70.0%** overlap. Skipping four at a time split it in two. Even the best possible interval at those input times reached only **22.9%** against a 30% threshold.

With pose history and no mask, the mean number of matches across eight offsets fell from **32 to 5.5 out of 61**. Of these 61 falls, 47.375 on average could never meet the score with those missing inputs and the fixed merge rule. These are precomputed decisions with simulated gaps. [Skeleton diagram from Alam et al. · GMDCSA-24 · CC BY 4.0](media/SOURCES.md#fall-review-examples)

## When did each method first raise an alert?

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/fall-review/mobile.jpg">
  <img src="docs/images/fall-review/player.jpg" alt="At frame 76, the single-frame card shows daily activity while the motion-history card shows a fall alert. Both use the same pose.">
</picture>

In the [backward fall](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76), **motion history first alerts at 3.80 s and the single frame at 4.20 s**. Click the two first-alert times to jump between them. Mask joints in the bottom 35% of the image or halve the sampling rate to see which decisions change. These six examples use precomputed decisions from the distributed video files. [Skeleton-only mode](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76&mode=pose) loads no video.

In [live monitoring](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=en), select **Start AI** to run the model in your browser. On three public fall clips, select a possible fall and then **Compare at this time**. Inspect up to five seconds on each side of the alert, then return with the same channels and filters. Live monitoring and the two recorded classifiers use different decision rules.

In a [separate analysis of 126 source recordings](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&method=trend&iou=0.3&tail=plus800#analysis), we extended the motion alarms by 0.8 s. Matches rose from **34 to 45**, and time in alarm during daily activities rose from **95.8 to 129.0 s**. Every first alarm still started at the same time. [Methods and limits](docs/fall-review.md) · [Results chart](docs/images/fall-review/analysis.jpg) · [Mobile view](docs/images/fall-review/mobile.jpg)

*Actual browser capture. GMDCSA-24 by Alam et al., CC BY 4.0. [Credits and edits](media/SOURCES.md#fall-review-examples) cover excerpts, resizing and pose overlays.*

## Does an alert cover the fall?

[![The same 61 falls scored four ways. The selected motion method matched 34, had insufficient overlap on 20 and never alerted on seven.](docs/images/cadence/alerts.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=trend&iou=0.3&lang=en)

**Try changing one thing.** Open the [interval comparison](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=tcn16&iou=0.3&lang=en) with TCN 16 selected. Lower the required overlap from **0.3 to 0.1**. The same alerts now match 10 falls instead of zero. In the fall clips, 48 of 55 alerts were too short to meet the original criterion even with perfect placement.

| Question | Current pose | Motion trend |
|---|---:|---:|
| [Four actions](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=actions&lang=en) · mean recall, CAUCAFall v5 | 77% | 73% |
| Same clips with joints in the bottom 35% of the image hidden | 32.5% | 40% |
| [Fall intervals](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=en) · matches at temporal IoU ≥ 0.3 | 34 / 61 | 34 / 61 |
| Alerts without a match, including extra alerts | 85 | 105 |
| Estimated median delay among matches | 0.65 s | 0.60 s |

The first test holds out two of ten participants at a time. It scores falls, sitting, kneeling and picking up an object equally, including abstentions. The second uses 126 previously examined GMDCSA-24 clips and v2.1 annotations. It estimates video time on a 200 ms grid. The 50 ms difference cannot establish faster inference. [Study design and limits](docs/pose-actions.md) · [Clip counts](outputs/action-study.json) · [Event counts](outputs/alert-study.json)

## Inspect four distant views

Open [the loading docks, rail yard, airport walkway and parking lot](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=distance&lang=en). Select **Start AI**. Follow a worker behind a column, then compare cars in shadow and in sunlight. The walkway camera is moving. The drone stays in place. Each clip loops independently every eight seconds. [Open one clip](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=en)

[![The library cards show a partly obscured loading dock, railway crew, moving walkway and parking lot seen from above](docs/images/cadence/distance.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=en)

*Four source frames resized for the catalogue.* [domdomegg · ŠJů, Wikimedia Commons · Frank Vincentz · Lukas Sevcik · CC BY-SA 4.0](media/SOURCES.md#distance)

**How small is a hard hat after resizing?** On the SARD v1 annotation grid, at 640 pixels wide the median projected height is **7.67 pixels**. With one coordinate convention, 50.94% of the 2,245,512 helmet boxes are shorter than 8 pixels. Counting the bottom coordinate too changes this to 46.22%. These are annotation rows, often from adjacent frames. [Change the width and counting rule](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=scale&width=640&limit=8&lang=en) · [Assumptions and data](docs/input-resolution.md)

<details>
<summary><strong>What can enter the next evaluation?</strong></summary>

The [production dataset](https://data.mendeley.com/datasets/xjmtb22pff/1) lists 691 MP4 entries with 658 distinct SHA-256 values. Nine hashes appear in both the training and test folders. We still need to check for shared scenes and participants. **We have admitted 0 new recordings to the independent evaluation.**

[![Catalog showing 658 unique hashes, 9 of them shared by both folders](docs/images/field-intake/candidates.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en#field-check)

[Switch how files are counted](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en#field-check) · [Registration, splits and independent review](research/field-intake.md)

**Does 20 seconds of video last 0.02 seconds?** An average-rate field suggests it might. The timestamps tell a different story. Compare all nine files, including a time-lapse we excluded. We checked the files without publishing images or running predictions.

[![Compare the timing of nine originals](docs/images/source-clock/airport.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=walkway&using=avg#source-clock)

[**Compare the clocks ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=walkway&using=avg#source-clock)　·　[Inspect the long gap](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=factory4&using=avg&packet=21#source-clock)　·　[Excluded time-lapse](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=park&using=avg#source-clock)　·　[Source audit](docs/source-clock.md)

**Do out-of-order timestamps mean a video is damaged?** Of 42 excavation files, 40 had timestamps that moved backwards in file order. All 40 passed the display-order check. Two different files had malformed packets, including one with an apparently regular clock.

[![Packet checks and exclusions](docs/images/streams/order.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&archive=0&frame=4#field-streams)

[Follow the simulated frames ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&archive=0&frame=4#field-streams) · [Packet checks and exclusions](docs/field-streams.md)

<!-- scene-audit -->
The construction workbook lists at least two people in **68 rows with an image count**. In the campus annotations, **19 of 35 camera files** left after the source checks contain two person entries and a car entry at the same time. These figures describe which records to inspect. They add **zero** approved recordings to the independent evaluation.

[Filter the scene records](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0#source-audit) · [Method and credits](research/scene-audit.md)
<!-- /scene-audit -->

<!-- construction-labels -->
Of 12,135 images, 178 from nine scenes had at least two boxes around people measuring at most one ninth of the image height, with every box fully inside the frame. A single scene accounted for 100 of those images. [Check the boundary choice](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=strict#source-audit) · [How many images contain at least two small boxes around people?](research/site-labels.md)
<!-- /construction-labels -->

</details>

<!-- field-pair -->
## Two cameras and nine worksite scenes

[**Explore both cameras ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)　·　[**Explore nine scenes ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0)　·　[Two calls each · halves → overlap](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180)

The two cameras share a 15-second clock. Choose a model, turn on the crop guides or move the divider through real browser detections. The previews are sampled once per second. The recorded measurements below use the originals.

[![WASM inference on both resized previews with a synchronized divider between the two sets of detections](docs/images/field-pair/campus-actual.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)

Each cell gives the matched small boxes with the full frame and then overlapping windows, followed by the number of small reference boxes. The cutoff is 0.35. Overlap requires one additional call per image.

| Model | Campus · 17 | Campus · 24 | Worksites |
| --- | ---: | ---: | ---: |
| YOLO11n | 0 → 5 / 37 | 5 → 19 / 45 | 6 → 12 / 21 |
| YOLO26s | 4 → 8 / 37 | 17 → 30 / 45 | 8 → 14 / 21 |
| RT-DETRv4-S | 17 → 19 / 37 | 27 → 37 / 45 | 13 → 14 / 21 |

What if both layouts take two model calls? For YOLO26s, moving from halves to overlapping crops raised the count from 7 to 8 on camera 17 and lowered it from 31 to 30 on camera 24. On camera 24, RT-DETRv4-S matched 37 in both cases. Each layout picked up three boxes the other missed.

The first two columns cover different views of one staged scene. A person can appear more than once. The worksite column uses one photo per selected scene and does not show any source photos. The helmet signals have no person-level ground truth. These samples cannot establish field accuracy or compliance.

**Helmet signals were concentrated in the flagged scenes.** At 0.35, overlapping crops yielded helmet-only signals for 3/21 small boxes with YOLO11n PPE and 1/21 with YOLO26s PPE. After removing the three images flagged before inference, neither model returned an assigned helmet or no-helmet signal for any of the remaining 15 boxes in either layout. Missing signals cannot establish whether someone wore a helmet.

[Explore 84 subsets](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0#ws-recheck) · [Explore both cameras · Experiment and results](docs/two-views.md) · [Explore nine scenes · Experiment and results](docs/site-trial.md) · [Source credits and changes](media/SOURCES.md#field-pair-credits)
<!-- /field-pair -->

<!-- prior-history -->
## Does a real earlier frame help more than a copy?

[F2C24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) · [F2C17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) · [1 earlier frame → 5 earlier frames](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3) · [Methods and complete tables](docs/prior-history.md)

**Precomputed** · A receives a copy of the first detections. B receives the detections from 0.2 seconds earlier. Both get one extra update. We used YOLO26s on overlapping crops with ByteTrack and withheld detections to create a final gap of 800 ms.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/prior-history/phone.jpg">
  <img src="docs/images/prior-history/compare.jpg" alt="ByteTrack on camera 24, with the two input sequences and 11 versus 12 correct links among 27 reference pairs">
</picture>

| Camera | All pairs | Both detected | Start numbers · A → B | Correct links · A → B | Correct links · 5 earlier frames |
| --- | ---: | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 29 | 5 | 5 → 2 | 2 → 1 | [0](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 27 | 17 | 17 → 13 | 11 → 12 | [16](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) |

One view gained a correct link and the other lost one. Drop the single interval in each view where counts differed and the other 12 show no net change. The gaps are simulated. [Compare six trackers and five starts](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) or export all 35,100 rows.
<!-- /prior-history -->

<!-- tracker-start -->
## How much does the first tracker update matter?

[Compare six trackers](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [Read the methods and controls](docs/tracker-start.md) · [Plan published before tracker replay · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)

**A precomputed startup experiment.** Some trackers confirm a new track only on a later update. Our one-second test resets at the start of each interval. We ask whether the tracker can even report a number at that first instant, then measure how often the number reaches the annotated destination.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/tracker-start/phone.jpg">
  <img src="docs/images/tracker-start/compare.jpg" alt="The same ByteTrack inputs with the first frame used once and twice, followed by a six-way comparison">
</picture>

Both views are from one staged recording. A person may appear many times. The main comparison uses YOLO26s with overlapping crops and a final gap of 800 ms. Each cell shows links reaching the correct box, out of 32 reference pairs in camera 17 and 29 in camera 24. A missing detection or missing start number remains in the denominator.

The first input was supplied once → twice. A second copy adds no new image or motion. This artificial control can change initialization, track age and filter state. A zero at startup cannot by itself diagnose a detector failure or predict performance once a tracker is running.

| Method | F2C17 · n = 32 | F2C24 · n = 29 |
| --- | ---: | ---: |
| [Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) |
| [SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) |
| [ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) |
| [OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) |
| [BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) |
| [C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [8 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) |

**Camera 24.** ByteTrack had detections at both ends in 18 of 29 pairs under both conditions. With one input it issued no starting numbers for those 18 pairs. With the extra copy it issued 18 and correctly linked 12. The local rule kept 8 in both cases. The difference in correct links changed from −8 to +4. In camera 17 the corresponding difference changed from −2 to 0.
<!-- /tracker-start -->

<!-- one-second -->
## Can a tracker keep the right box across an 800 ms gap?

[Explore the one-second test](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [Read the method and counts](docs/one-second.md) · [F2C24 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180)

**Precomputed results.** The images come from a staged recording. We simulated loss by removing observations. The camera kept recording. These data do not measure real occlusion.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/continuity/phone.jpg">
  <img src="docs/images/continuity/compare.jpg" alt="The 800 ms test in camera 17. The timing diagram marks the three omitted observations and the matrix compares five rules.">
</picture>

The same people can appear repeatedly in 32 pairs from camera 17 and 29 from camera 24. We start a new tracker every second. The primary comparison uses YOLO26s, two overlapping crops, a 0.35 endpoint threshold and an 800 ms gap. The first fraction counts pairs detected at both ends. The next three count correct links. All four use every eligible pair as the denominator, including those missed by the detector.

| View | Both ends | Motion | Recovery | Two directions |
| --- | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5/32 | 0/32 | 2/32 | 1/32 |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18/29 | 0/29 | 8/29 | 5/29 |

**Read the striped cells first.** The motion rule forgets a box after 610 ms. An 800 ms gap exceeds that limit, so the motion column must be zero. Recovery extends the limit to 950 ms and changes the matching criteria. The comparison cannot isolate the effect of a longer timeout.

- F2C17 · The change from motion to recovery was **+2** for correct links and **0** for links to another matched box. A reverse check left 1 correct links and withheld 1 proposed links.
- F2C24 · The change from motion to recovery was **+8** for correct links and **0** for links to another matched box. A reverse check left 5 correct links and withheld 3 proposed links.
<!-- /one-second -->

<!-- parking-aerial -->
## Can two views help a detector find more people in a parking lot?

We ran three detectors locally on the **same 11 first frames**. The 177 person boxes and 679 car boxes are annotations across stills from a single parking area. People and vehicles can reappear. The online chart uses precomputed counts, with no photographs, video playback or inference.

[![Captured comparison of full-frame and tiled detection with recall, precision, false positives and time per still](docs/images/parking-aerial/compare.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1)

| Detector | Matched / 177 | Recall | Extra | Gained / lost | More / tie / fewer | ms per still |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 1 → 24 | 0.6% → 13.6% | 2 → 8 | 23 / 0 | 5 / 6 / 0 | 23.0 → 46.5 |
| [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=person&cut=0.35&view=squares&still=1) | 18 → 51 | 10.2% → 28.8% | 9 → 24 | 34 / 1 | 8 / 3 / 0 | 44.0 → 88.9 |
| [RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 51 → 81 | 28.8% → 45.8% | 44 → 51 | 33 / 3 | 11 / 0 / 0 | 78.3 → 157.2 |

Each arrow reads from full image to overlapping squares. Gained and lost count the labelled boxes matched by only one of those layouts. The last three counts describe how many stills had more, the same or fewer matches. All 11 stills are included, with no selection by appearance or prediction.

At the same two calls per image and a threshold of 0.35, overlapping squares matched the same number of people as simple halves or one fewer, depending on the model. For cars, they kept or increased the number of matches and produced 20 to 28 fewer false positives across 11 images. The crop shape also changed.

[Explore the 96 settings](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1) · [How we measured](docs/parking-aerial.md) · [Input manifest](outputs/aerial-inputs.json) · [JSON](outputs/aerial-study.json)
<!-- /parking-aerial -->

## Why can the video keep playing when the motion score disappears?

[Open the timing lab](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=en) and select **Start AI**. Watch channel 4, then switch **Channel order** from **Round robin** to **Pose first** or **Adaptive**. A gap longer than 550 ms in the video breaks the pose sequence. The image can still look current for up to 3.5 seconds. The monitor shows the last 60 updates and distinguishes a new TCN 16 score from a repeated value. Changing the order clears the counters.

[![Three ways to schedule four video feeds. The trace distinguishes newly computed scores from repeated values.](docs/images/cadence/timing.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&layout=four&repeat=1&lang=en)

**The cost of keeping a score on screen.** On one M4 Pro, the two 75-second WASM runs showed a motion score on **0%** of eligible pose updates in rotation and **87.1% / 89.6%** with adaptive scheduling. The share of one-second windows with two vehicle observations fell from **37.5% / 43.4% to zero**. Rotation remains the default.

[Explore the 30-minute runs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&metric=coverage&minute=11&lang=en#long). WebGPU met all four targets twice. WASM met them once. This measures how often the model gets a usable sequence. See the separate fall test above for accuracy. [Swap the two pose feeds](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WebGPU&lang=en#swap) · [Results, method and screenshot credits](docs/channel-cadence.md) · [62 runs](outputs/cadence.json) · [8 follow-ups](outputs/crossover.json)

### [Reproduce the 70 timing runs](data/browser-timing-v1/README.md)

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/?lang=en#researchNow">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/study-index/mobile.jpg">
    <img src="docs/images/study-index/desktop.jpg" alt="Three studies on the demo home page. The middle chart shows the lowest one-minute motion score coverage, 41.3%.">
  </picture>
</a>

The middle chart shows a low of **41.3%**. In minute 11 of the first WASM run, the browser displayed a score on 50 of 121 eligible updates. The original **385,193 updates** cover 62 main trials and 8 follow-ups on one Mac. Check both reports offline with Python 3.10+.

[**Download data and verifier · ZIP**](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [Per channel · CSV](data/browser-timing-v1/all-channels.csv) · [Per minute · CSV](data/browser-timing-v1/minute-totals.csv) · [48 software check groups](data/browser-timing-v1/quality-checks.csv)

~~~sh
python3 -B research/verify_browser_timing.py
~~~

**Where did the footage come from?** [Open the construction example](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=en). Two excerpts came from one recording. Three more show the same site. We keep all five together when splitting the data. The [library and close-up study](research/data-manifest.md) together use 41 excerpts from 37 recordings in 31 groups, plus two stills in the close-up study. We exclude all of them from tests on unseen sites.

## What changes when a video scrolls out of view?

We ran fire, vehicle, hard hat and pose models on four public videos. For each channel we compared **the timestamp of the frame sent to the model with the player position**. Open the chart and switch between the top row, all four channels and the bottom row.

[![Measured differences between frame time and playhead for four channels with only the top row in view](docs/images/frame-clock/viewport.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#viewport-test)

We recorded **3,172 updates** in Chrome with WASM on one Mac. The median absolute difference was larger offscreen in **all 24 pairs** across six sessions and four channels. The median increase by channel ranged from **139.8 to 141.5 ms**. Detection accuracy and alert latency need separate tests.

[Compare scroll positions](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#viewport-test) · [Explore four separate timing runs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#frame-time) · [Measure in this browser](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=en) · [Methods and verification](docs/frame-clock.md)

## Can we keep motion scores and still sample the vehicle feed twice in a second?

On one Mac, **reserved turns met all six criteria in all four groups**. The share of one-second windows containing at least two distinct vehicle frames was 45.1–45.4% with reserved turns and 46.8–47.5% with round robin. A motion score appeared on 155 of 173 eligible pose updates (89.6%) in each reserved run. Round robin showed no motion scores in these four runs.

**Other feeds lost sampling opportunities.** With round robin, the same two-frame measure was 46.6–47.4% for fire and 46.7–47.3% for hard hats. With reserved turns, it fell to 0% on both. The feeds still updated 42–43 and 45 times per minute, respectively. Only the vehicle feed had a two-sample requirement. All other feeds had gap limits.

**Zero windows with two observations does not mean the feed stopped.** In the four reserved runs, 69.6–69.8% of eligible one-second windows contained at least one fire-feed frame, 100% contained a vehicle-feed frame and 69.7–70.3% contained a hard-hat-feed frame. These shares use input frame timestamps. The available start time can differ across feeds. [Explore 0.25 to 2 seconds](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame&windowMs=1000#sampling)

The clips have no vehicle incident labels. The measurements cannot tell us how often a detector missed an event. Round robin remains the default.

[![Four orders in four matched groups and the six checks for the selected run](docs/images/reserved-turns/matrix.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame#reserve)

[Compare 16 recorded runs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&order=reserve&group=1&basis=frame#reserve) · [Run the models in your browser](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=en) · [Protocol and channel trade-offs](docs/reserved-turns.md)

<!-- worker-pairs -->
## What happens when pose gets its own browser worker?

On four feeds, a motion score appeared on **0/348 (0.0%)** eligible updates with one worker and **1155/1315 (87.8%)** with two. All criteria were met in **0/4 → 4/4** matched runs per setup. These are short measurements from one browser. They say how often the display received a score, without testing whether it was correct.

[![Seven channel combinations in a 14-cell matrix, with one and two worker results side by side](docs/images/browser-workers/pairs.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=1&basis=frame#workers)

[Explore all 28 pairs](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&feeds=1234&workers=2&block=1&basis=frame#workers) · [Run on your device](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=en) · [How we counted observations](docs/browser-workers.md) · [JSON](outputs/worker-study.json)
<!-- /worker-pairs -->

<!-- half-hour-workers -->
## Can four channels keep up for half an hour?

With one worker, **0 of 60 minutes** passed all 16 checks. With two, **60 of 60** passed. Entire runs meeting the target were **0/2** and **2/2**, respectively. Both runs must pass to meet the sustained criterion. These are repeated measurements on the same Mac with the same four public clips.

[![Minute-by-minute results for four half-hour runs](docs/images/browser-workers/bars.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=shown#worker-minutes)

The default stays at one worker. This is a browser scheduling test on one machine. It does not establish better detection accuracy or performance on other devices.

[Explore all 120 minutes](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) · [Protocol and full results](docs/worker-endurance.md) · [JSON](outputs/worker-endurance.json)
<!-- /half-hour-workers -->

## Can a newer detector find more people when they occupy very few pixels?

We ran [RT-DETRv4-S, ECCV 2026](https://arxiv.org/abs/2510.25257) and YOLO26s on the same COCO val2017 photographs. We used 300 images to select score cutoffs, then evaluated on 300 other images with distinct IDs and file hashes. We counted a person in the small-object group when the reference box covered less than 1,024 square pixels.

![On the 300 evaluation photos, recall for small people was 40.7%, 58.2% and 37.2% at the three settings, with 101, 434 and 112 false positives. The bottom panel shows separate CPU timings.](docs/images/guide/costs.svg)

**The choice of cutoff changes the comparison.** At 0.35 for both models, RT-DETRv4-S found 122 more people in that group and produced 333 additional false positives. After we fixed its cutoff at 0.51 to meet the development set’s false-positive budget, it found 25 fewer people in that group and produced 11 more false positives on the evaluation set.

![After JPEG recompression at quality 30, correct small-person detections fell from 284 to 145 and from 259 to 170. False positives fell from 101 to 68 and from 112 to 80.](docs/images/guide/compression.svg)

Recompressing the images reversed the order of the two detectors on small-object recall. This exploratory check reuses the same photos. It cannot establish a ranking on other datasets, measure real camera distance or predict performance on fall and fire events.

[Methods, confidence intervals and reproduction](docs/detector-trial.md) · [Recall view](docs/images/guide/recall.jpg) · [Image quality view](docs/images/guide/quality.jpg) · [Held-out results](outputs/detector-holdout.json) · [Sensitivity data](outputs/detector-stress.json)

## What changes when the browser resizes an image twice?

The comparison view fits each frame to a 960 × 540 canvas. What if the models get the source pixels first? We ran both paths in Chrome on the same 300 photos. **YOLO26s matched 93 more small person boxes** using the source path, with 9 additional false positives. At 0.51, RT-DETRv4-S picked up 69 more with 22 additional false positives.

![Recorded Chrome results for YOLO26s. Small matches rose from 190 to 283 and false positives from 96 to 105. The diagrams show the space a portrait photo occupies in each input.](docs/images/guide/input.jpg)

[Inspect the browser measurements](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=en#input-path) · [Counts by image](outputs/browser-inputs.json) · [Protocol](research/browser-input-plan.json)

**How much carries over to 16:9 cameras?** Of the net gain of 93 matches with YOLO26s, 91 came from photos narrower than 1.6 times their height. Just eight photos were within 1% of 16:9. On those eight, YOLO26s matched 5 of 15 small figures with either input. That sample is too small to predict gains on widescreen video. [Compare frame shapes](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=en#frame-shape) · [Counts](outputs/browser-aspects.json)

With the local study profile, choose **Source** or **16:9** and start the model pair. Pause a scene with people, then switch B between 0.35 and 0.51. The boxes update on the same frame without another inference. The change in count alone cannot tell you which predictions were correct.

**Repeated seeks in Chrome.** Over 7.5 hours, the source-input session completed 900 paired checks on 40 positions of one public clip. Median seek-to-display time was 685 ms. [Session observations and matched pairs](outputs/browser-endurance.json) · [Timing method and limits](docs/detector-trial.md)

## Does a smaller frame change what the detector sees?

[![At two seconds in a London construction clip, YOLO26s returned three person boxes from the original and one from the public MP4. Both overlays use the same public frame.](docs/images/cadence/video.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=en)

**London, 2 seconds.** The count dropped from three to one when YOLO26s went through a [960 × 540 canvas](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-viewport&lang=en), before video compression. At the [parking area, 4 seconds](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=80&net=scale35&pair=direct-viewport&lang=en), each side had 27 vehicle boxes, but only 26 pairs matched. Try the split view or select a box to zoom in on both sides.

Six videos, two fixed times per excerpt. Switching from the original to the public file changed the count on **9 of 12** frames for YOLO26s (0.35) and **8 of 12** for RT-DETRv4-S (0.51). There are no reference boxes here to tell us which detections were correct. The initial view uses saved predictions. **Run this frame here** loads YOLO26s on your device and compares its result with the stored output on the public clip. RT-DETRv4-S runs locally in the study profile.

[All 216 comparisons](outputs/video-agreement.json) · [Methods and credits](docs/input-resolution.md#video) · [View the clip’s source](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=works&lang=en). Screenshot adapted from Acabashi, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Run this checkout locally

From the repository root, use Python 3.9 or later. The local links below follow this checkout even when the hosted demo runs an earlier version.

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[Frame 112](http://127.0.0.1:8787/evidence.html?frame=112&lang=en) · [Recall and false positives](http://127.0.0.1:8787/evidence.html?lang=en#holdout) · [JPEG recompression](http://127.0.0.1:8787/evidence.html?lang=en&condition=jpeg#quality)

- **Offline use**　Follow the [hardware and setup guide](docs/hardware.md). Prepare and verify a cache for the chosen profile while online before disconnecting.
- **Live RT-DETRv4-S inference**　The standard build shows the study’s aggregate results. To run the weights, [export the official checkpoint locally](docs/detector-trial.md) and start the `study` profile. Third-party weights are excluded from this repository.
- **Verification**　Run `python3 -m unittest test_home test_detector_evidence test_offline` and `python3 research/render_guide.py --check` to check annotations, aggregates, serving boundaries and plots. [Browser test](research/check-evidence.cjs) · [Capture script](research/capture-guide.cjs)
- **Build a portable ZIP**　With Python 3.10 or later, run `python3 research/package_demo.py --check` to validate files and guide links. Omit `--check` to bundle the demo and [published measurements](data/browser-timing-v1/README.md) in `work/release/`. After extraction, run `python3 research/verify_browser_timing.py` to reproduce the reports. Private data and model weights stay out of the archive.

To check the [action and alert analyses](docs/pose-actions.md), use Python 3.12 with NumPy and Node. The offline tests run with `python -m unittest test_action_study test_alert_study test_cadence`. Rebuild the research pages with `python3 research/render_fall_brief.py`. Chrome and `playwright-core` are needed for [PDFs and preview cards](research/print-fall-brief.cjs) and [real browser captures](research/capture-studies.cjs).

## Privacy and reuse

The comparison page processes frames locally, with no video upload or recording. It requests no audio and releases the webcam when the tab is hidden. The monitor can keep up to 40 event snapshots in memory. Enable **metadata only** to clear them and stop saving new snapshots. Use footage you have permission to process. Synthetic scenes and edited composites are labeled and excluded from independent field observations.

- [Project code and original charts · Apache-2.0](LICENSE) · [Footage, attribution and edits](media/SOURCES.md) · [Browser model sources and hashes](browser-models.json). Media and external weights have separate terms.
- [Dataset manifest](research/data-manifest.md) · [Subject splits and event metrics](research/validation-protocol.md) · [Fall pilot](outputs/GMDCSA24-PILOT.md) · [Full experiment notebook](docs/notebook.md)

**Aetherion Co., Ltd.**　[Website](https://atrn.ai/) · [YouTube](https://www.youtube.com/@aetherion-dt)
