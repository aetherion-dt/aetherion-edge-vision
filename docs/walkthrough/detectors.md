# Compare detectors under changing input conditions

**English** · [한국어](detectors.ko.md) · [日本語](detectors.ja.md)

[← Project overview](../../README.md)　·　[Explore the demos ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)　·　Demo guide 6 / 7

Research use only. Do not use these examples for safety decisions. Run commands from the repository root.

## Can a camera learn where to zoom?

[**Compare the two rules**](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en) · [Gained matches](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en&filter=gain#slStudy) · [RF-DETR losses](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en&detector=rf&filter=loss#slStudy) · [Test another detector](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en&detector=rf) · [Try it on an image](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&policy=learned&model=1&refs=1)

Select RF-DETR Seg Nano. Inspect one lost match, then a new match. Move one crop on the diagram and switch renders. Now run the browser model on a different scene. The comparison reuses saved detections. The example runs a detector on your device when requested.

[Method](../selector.md)

## One more crop on four other pairs

[**Open the study**](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1#zStudy) · [Region choices](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1&detail=maps#zStudy) · [CPU timings](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1&detail=times#zStudy) · [Recount in your browser](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1&detail=verify#zStudy)

Try a pair, then change the height band. Compare automatic selection with the average of 15 choices. Switch to the second detector and check whether the change in unmatched boxes goes the same way. Click the recount button to inspect one paired moment.

[Study guide](../zoom.md)

## Can a newer detector find more people when they occupy very few pixels?

We ran [RT-DETRv4-S, ECCV 2026](https://arxiv.org/abs/2510.25257) and YOLO26s on the same COCO val2017 photographs. We used 300 images to select score cutoffs, then evaluated on 300 other images with distinct IDs and file hashes. We counted a person in the small-object group when the reference box covered less than 1,024 square pixels.

![On the 300 evaluation photos, recall for small people was 40.7%, 58.2% and 37.2% at the three settings, with 101, 434 and 112 false positives. The bottom panel shows separate CPU timings.](../images/guide/costs.svg)

**The choice of cutoff changes the comparison.** At 0.35 for both models, RT-DETRv4-S found 122 more people in that group and produced 333 additional false positives. After we fixed its cutoff at 0.51 to meet the development set’s false-positive budget, it found 25 fewer people in that group and produced 11 more false positives on the evaluation set.

![After JPEG recompression at quality 30, correct small-person detections fell from 284 to 145 and from 259 to 170. False positives fell from 101 to 68 and from 112 to 80.](../images/guide/compression.svg)

Recompressing the images reversed the order of the two detectors on small-object recall. This exploratory check reuses the same photos. It cannot establish a ranking on other datasets, measure real camera distance or predict performance on fall and fire events.

[Methods, confidence intervals and reproduction](../detector-trial.md) · [Recall view](../images/guide/recall.jpg) · [Image quality view](../images/guide/quality.jpg) · [Held-out results](../../outputs/detector-holdout.json) · [Sensitivity data](../../outputs/detector-stress.json)

## What changes when the browser resizes an image twice?

The comparison view fits each frame to a 960 × 540 canvas. What if the models get the source pixels first? We ran both paths in Chrome on the same 300 photos. **YOLO26s matched 93 more small person boxes** using the source path, with 9 additional false positives. At 0.51, RT-DETRv4-S picked up 69 more with 22 additional false positives.

![Recorded Chrome results for YOLO26s. Small matches rose from 190 to 283 and false positives from 96 to 105. The diagrams show the space a portrait photo occupies in each input.](../images/guide/input.jpg)

[Inspect the browser measurements](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=en#input-path) · [Counts by image](../../outputs/browser-inputs.json) · [Protocol](../../research/browser-input-plan.json)

**How much carries over to 16:9 cameras?** Of the net gain of 93 matches with YOLO26s, 91 came from photos narrower than 1.6 times their height. Just eight photos were within 1% of 16:9. On those eight, YOLO26s matched 5 of 15 small figures with either input. That sample is too small to predict gains on widescreen video. [Compare frame shapes](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=en#frame-shape) · [Counts](../../outputs/browser-aspects.json)

With the local study profile, choose **Source** or **16:9** and start the model pair. Pause a scene with people, then switch B between 0.35 and 0.51. The boxes update on the same frame without another inference. The change in count alone cannot tell you which predictions were correct.

**Repeated seeks in Chrome.** Over 7.5 hours, the source-input session completed 900 paired checks on 40 positions of one public clip. Median seek-to-display time was 685 ms. [Session observations and matched pairs](../../outputs/browser-endurance.json) · [Timing method and limits](../detector-trial.md)

## Does a smaller frame change what the detector sees?

[![At two seconds in a London construction clip, YOLO26s returned three person boxes from the original and one from the public MP4. Both overlays use the same public frame.](../images/cadence/video.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=en)

**London, 2 seconds.** The count dropped from three to one when YOLO26s went through a [960 × 540 canvas](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-viewport&lang=en), before video compression. At the [parking area, 4 seconds](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=80&net=scale35&pair=direct-viewport&lang=en), each side had 27 vehicle boxes, but only 26 pairs matched. Try the split view or select a box to zoom in on both sides.

Six videos, two fixed times per excerpt. Switching from the original to the public file changed the count on **9 of 12** frames for YOLO26s (0.35) and **8 of 12** for RT-DETRv4-S (0.51). There are no reference boxes here to tell us which detections were correct. The initial view uses saved predictions. **Run this frame here** loads YOLO26s on your device and compares its result with the stored output on the public clip. RT-DETRv4-S runs locally in the study profile.

[All 216 comparisons](../../outputs/video-agreement.json) · [Methods and credits](../input-resolution.md#video) · [View the clip’s source](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=works&lang=en). Screenshot adapted from Acabashi, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## More experiments

[**Open the web demo ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=en)　/　[Sample library](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en)　/　[Four-channel monitor](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=en)　/　[Hardware and setup](../hardware.md)　/　[Experiment notebook](../notebook.md)　/　[Explore the four processing orders](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#reserve)

**Missing frames**　[One fall at 4.00 s](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en&clip=forward&tick=20)　·　[126 recordings, eight offsets](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en#study)　·　[Check the calculations](../dropouts.md)

**Fall alert replay**　[Start at 3.80 s](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76)　·　[View the skeleton without loading video](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76&mode=pose)　·　[Change the alarm duration](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&method=trend&iou=0.3&tail=plus800#analysis)

[**Explore three studies**](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=en#researchNow)　[Can motion help distinguish a fall?](https://aetherion-dt.github.io/aetherion-edge-vision/fall-study.html) · [Two-page PDF](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Fall-Study-EN.pdf) · [Try the interval test](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=en) · [Four-channel timing](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en) · [Timing data v1](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1)

**Research note**　[What changes when you recompress a photo?](https://aetherion-dt.github.io/aetherion-edge-vision/findings.html)　·　[Download the PDF](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Edge-Vision-Study-EN.pdf)　·　[Methods and data](../detector-trial.md)

---

[← Measure updates across four feeds](channels.md)　·　[Run, verify and package the demo →](local.md)
