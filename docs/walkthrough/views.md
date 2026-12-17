# What can a distant camera show?

**English** · [한국어](views.ko.md) · [日本語](views.ja.md)

[← Project overview](../../README.md)　·　[Explore the demos ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)　·　Demo guide 1 / 7

Research use only. Do not use these examples for safety decisions. Run commands from the repository root.

<!-- clocks -->
## When did this frame actually play?

[**Read three clocks**](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=en&view=read&sample=S04&step=4) · [Inspect the missing frames](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=en&view=trace&sample=S04&packet=1081) · [Run a detector on a construction site](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local&still=s09-3) · [Methods](../clocks.md)

On the same decoded frame, average FPS suggests **33.598 s**, playback says **43.315 s**, and the clock printed on the picture has advanced **170 s**. Only the presentation timestamp tells us where this frame plays. We cannot verify the elapsed time on site.

[![Chrome running person detection at a construction site with two ways to combine boxes.](../images/clocks/inference.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local&still=s09-3)

[Arman Keresh · IITU v1 · CC BY 4.0 · Cropped still and model overlays](../../media/SOURCES.md#clock-credits) · [Recorded timing comparison](../images/clocks/read.jpg) · [Mobile](../images/clocks/phone.jpg)
<!-- /clocks -->

## Which box belongs to the person by the cones?

[**Look by the cones**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G424&box=4) · [My file or camera](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local) · [900 frames](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=study) · [Track at 1 Hz](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=motion&rate=sparse) · [Why 128.86?](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=score&condition=aligned)

The person bent over near the cones is just **52 pixels tall** in the annotation. Look at the white dashed rectangle. In this example only the green F2 box meets the overlap rule. Switch to [Behind the cars](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G340&box=5) for a counterexample. Choose **Analyze this frame** to replace the saved CPU result with a run on your device.

[![One distant worker in the same crop. NMS misses annotation 4 and SCAHI F2 matches it.](../images/tiles/frame.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G424&box=4)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · Selected frames, crops and overlays](../../media/SOURCES.md#tiles-credits) · [Try it on a phone](../images/tiles/phone.jpg) · [Method and limits](../tiles.md) · [Compare all eight cameras](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=audit) · [Does fixing a ranking score help find people?](../support.md)

**What changes across 900 frames?** With YOLO26s and IoU ≥ 0.50, F2 matched 171 annotations NMS missed and lost 141 that NMS matched at the 12-box limit. Raise the limit to 24 and the difference flips from +30 to −44. All three views are from one staged facility. The annotations are incomplete.

## Two cameras. Same moment?

[Watch the white SUV turn](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=pair&at=36.0&clock=filename) · [Check 80 clip pairs](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=study) · [Use two local videos](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=local) · [Method and evidence](../offsets.md)

Hold A at 36 s. Switch between **Published formula** and **File start times** to see B jump between 42 and 30 s. The two calculations differ by 12 seconds. The actual camera times remain unknown. Select **Try vehicle AI**, run both detectors, then switch the boxes above the two views.

[![Chrome running YOLO26s on the two parking views with the file start times selected](../images/offsets/direct.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=pair&at=36.0&clock=filename)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · two cropped views with overlays](../../media/SOURCES.md#offsets-credits) · [Mobile](../images/offsets/phone.jpg) · [Distant person study](../tiles.md)

## Same second, different hard-hat decision?

[**Run the models in your browser**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=local&sample=bridge&at=4&model=ppe) · [Inspect box 1](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=scene&sample=bridge&at=4&slot=1) · [Rotate a simulated scene](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=lab&angle=90&zoom=0) · [Explore the warehouse results](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=study)

At 4 seconds on the bridge, choose **Load and run**, then **Run with reference pixels**. Compare the same worker in the video and a lossless image of that frame. The two inputs can produce different decisions. A withheld decision tells us nothing conclusive about whether the person is wearing a hard hat.

[![Two browser runs and a saved CPU result alongside a magnified view of the RGB differences](../images/ceiling/pixels.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=local&sample=bridge&at=4&model=ppe)

[Bridge video and edits](../../media/SOURCES.md#focus) · Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [Reproduce the browser comparison](../ceiling-pixels.md)

In a separate test on [72 warehouse frames](../ceiling.md), we ran YOLO26s PPE on tight person crops. Whether we used the top 40% or torso direction to assign candidates, we matched the same 10 of 59 uncovered-head labels. For 43 labels, no candidate of the right class overlapped enough to qualify for assignment. This is research on one recording. Do not use it for safety decisions.

## Why did two smoke detectors disagree at 3.00 seconds?

[**See the car park ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=scene&clip=windsor&tick=15)　·　[Recount 49 clips](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=study&task=flame)　·　[Run two models](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=local)　·　[Read the study](../plume.md)

At the same instant one model marked the smoke and the other stayed below the threshold. Toggle the boxes or tap the image to zoom. These eight practice clips have precomputed scores. **Run in browser** starts real inference only when you ask.

<picture>
  <source media="(max-width: 600px)" srcset="../images/plume/phone.jpg">
  <img src="../images/plume/scene.jpg" alt="A public car park scene at 3.00 seconds. Only the right-hand model signals smoke. Precomputed results.">
</picture>

<sub>Chrome screenshots · Edited excerpts, thumbnails and overlays · [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm), Huangdan2060, Media News, Local Black Biz, Vandross01 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · LarsMueller, Mostafameraji · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [Public video and credits](../../media/SOURCES.md)</sub>

On a separate FIRESENSE sample, both models signalled on all 11 flame-positive clips. Among 16 flame-negative clips, Flame 640 signalled on 15 and YOLO26s 928 on 2. On the nine smoke-negative clips, the 320-pixel baseline signalled on three and YOLO26s 928 on none. These are clip counts at 5 Hz with two hits required. The labels give no timing or box accuracy. Research only. Never use for safety decisions.

## Can a tracker still follow the same person a second later?

[**Move the divider ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=24&rate=3&mask=1)　·　[Compare both starting decisions](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=24&rate=3&mask=1#paired)　·　[Method and data](../bands.md)

Drag across a parking scene. Compare five tracking methods on exactly the same detections. The two-second replay shows a synthetic obstruction. The precomputed counts cover all selected intervals in that view.

<picture>
  <source media="(max-width: 600px)" srcset="../images/bands/mobile.jpg">
  <img src="../images/bands/compare.jpg" alt="Parking scene, movable mask and paired link counts in Chrome" width="100%">
</picture>

Correct links at 3 observations/s with YOLO26s and the synthetic mask. Each reference pair is one annotated person at two instants. The second comparison is a smaller group selected after scoring.

| View | All · OC-SORT → ARC-SORT¹ | Both started · same order |
| --- | ---: | ---: |
| [17](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=17&rate=3&mask=1) | 63/432 → 96/432 | 63/92 → 77/92 |
| [24](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=24&rate=3&mask=1) | 84/279 → 104/279 | 84/97 → 86/97 |

In camera 24 the difference falls from **20 to 2**. The decision to start a track matters. Both cameras cover the same staged session. This test does not measure performance under natural occlusion.

¹ Motion only. Preview adapted from — [ToCaDa 2.0.0 · CC BY 4.0](../../media/SOURCES.md#bands-credits).

## Why can a box line up with the flames and still miss the cutoff?

[**Open all four channels ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en)　·　[Jump to the parking lot](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&moment=windsor)　·　[Run the monitor](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&view=monitor)　·　[How to read the results](../incident.md)

Open **CH 02** and switch from **4.00 s** to **7.00 s**. The box with the most overlap has a score of **0.247**, just below **0.25**. Move one frame forward and the saved boxes disappear. Step back to see exactly which frame the numbers describe.

[![Four clips aligned to an event in each recording. Select the bridge, the parking lot fire, the truck or the staged fall.](../images/incident/channels.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en)

<sub>Chrome · Precomputed examples · Mikael Maffei / Sounds of Changes · Marius Nilsen · Ds02006 · Alam et al. · [Sources, licenses and edits](../../media/SOURCES.md#incident)</sub>

The four public clips come from different recordings. Each starts at its own example. Select **Open live monitoring → Start AI** to run separate monitor models on the same clips in your browser. **For research only. Never use for safety decisions.**

## Can the model see a hard hat from here?

[**Open the bridge at 9 s ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=bridge&at=9&slot=1)　·　[Try the chart](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en#results)　·　[Method, limits and reproduction](../focus.md)

At 9 seconds, the full frame gives no answer for person 01. A crop of the same frame brings out a hard hat signal. Step back to an earlier second to see when the model holds its decision. Select **Run AI here** to try the model locally.

[![At 9 seconds, the same person is marked as on hold on the left and has a hard hat signal on the right](../images/focus/bridge.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=bridge&at=9&slot=1)

<sub>Chrome · precomputed example, with crops and overlays · [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [All three source credits](../../media/SOURCES.md#focus)</sub>

In a separate pilot on 200 images, YOLO26s PPE matched **30 → 56 of 179** visible no-helmet labels. The crop gained 33 matches, lost 7 and still missed 123. On nine worksite images, the same model held its decision on **all 14** small people it located, even with a crop. No individual helmet labels exist there. **For research only. Never use these outputs for safety decisions.**

[**Camera recovery check ↗**](../focus.md#camera-recovery)　On one Mac, the simulated camera recovered **36 times in 36 attempts**. We saw **no old result reappear after clearing**. When only the picture stalled, clearing still took **3,447–3,593 ms**. This does not test a physical unplug or operating-system sleep.

---

[← Project overview](../../README.md)　·　[Run a model and review the evidence →](browser.md)
