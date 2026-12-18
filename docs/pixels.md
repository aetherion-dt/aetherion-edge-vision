# One JPEG, two readings

**English** · [한국어](pixels.ko.md) · [日本語](pixels.ja.md)

> **Research release. Do not use it for safety decisions or emergency alerts.**

**[Open the color map](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=en) · [Check the 296 photos](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=en#pxStudy) · [Compare the two browsers](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=en&path=cd-wd&inspectModel=rf#pxStudy)**

A small change in the way a browser reads a photo can reach the pose model. At this station, two readings of the same JPEG differed by at most **one level** on any color channel. We counted **9 and 11 eligible poses** in Chrome. Two extra boxes may come from duplicate detections. The actual number of travelers is unknown.

[![The station platform on the left and a mint map of changed RGB values on the right. No inference yet.](images/pixels/map.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=en)

## Try the station scene

1. Drag the divider or use the arrow keys. The right side highlights **differences in the input**. Mint means a change of one level in at least one channel, amber means two or more. Dark blue means the RGB values agree. At this point no model has run.
2. Choose **RF-DETR Keypoint Preview** and **Run on A and B**. The first download includes about 163 MB of weights. You can choose a smaller pose model. A single worker processes the two inputs in sequence. The 2.5× magnifier only changes the display.
3. Use **Next** below the image to inspect a box with no counterpart, if present. We pair eligible boxes across readings in descending order of intersection over union (IoU ≥ 0.50), using each box once. Gold outlines the same area on both sides. A slight position change can also break a match.

<picture>
  <source media="(max-width: 640px)" srcset="images/pixels/phone.jpg">
  <img src="images/pixels/live.jpg" alt="Chrome after two runs on the station photo. A gold outline marks a box that appears on just one side." width="100%">
</picture>

<sub>Chrome 159 · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [Extracted frame, crop and overlays](../media/SOURCES.md)</sub>

With Chrome 159.0.8154.112 on one Mac, 131,104 of 518,400 pixels differed. Both WebGPU + WASM and WASM alone gave 9 → 11. With WebKit 26.4 and WASM, the pixel arrays were identical and the counts were 9 → 9. A blank difference map is a valid result. The browser can choose how to handle the [`willReadFrequently` hint](https://html.spec.whatwg.org/dev/canvas.html) on a fresh 2D canvas. The page reads each canvas once at its original size. We cannot isolate the cause to a particular decoder, color profile or processor.

## How often did the count change?

The chart shows **saved measurements**. The station photo is separate. We reused the [torso study](pose-check.md) sample of 296 COCO val2017 photos. Of these, 246 had 469 labeled torsos in total and 50 had no person annotations. On the same machine, we fed the full-size RGB values to the same native CPU models without any shifts. This isolates the inputs from differences in browser inference engines.

**Primary comparison** · Chrome default → Chrome frequent reads. RGB values changed in 189 photos, across 8,434,688 pixels. The next three columns count photos. The last two count poses and labeled targets, respectively.

| Model | Fewer | Equal | More | Eligible poses | Correct targets |
|---|---:|---:|---:|---:|---:|
| YOLO11n Pose | 0 | 296 | 0 | 515 → 515 | 402 → 403 |
| YOLO26n Pose | 0 | 296 | 0 | 500 → 500 | 402 → 402 |
| RF-DETR Keypoint Preview | 3 | 289 | 4 | 853 → 849 | 426 → 428 |

[![The saved chart shows three decreases, 289 ties and four increases in RF-DETR counts.](images/pixels/study.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=en#pxStudy)

- **Counts can hide changes.** With [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=en&inspectModel=fall#pxStudy), the total stayed the same in every photo, yet one additional labeled torso met the criterion. With RF-DETR, seven photos changed. Four increases and three decreases added up to a net loss of four candidates.
- **Secondary checks.** In WebKit, switching the hint changed RGB values in 55 photos and RF-DETR counts in 10. Comparing [browser defaults](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=en&path=cd-wd&inspectModel=rf#pxStudy) changed RGB values in all 296 photos and RF-DETR counts in 47. All seven primary RF-DETR changes fell within the 144 images carrying ICC data. The grouping is descriptive.
- **Control.** We encoded the OpenCV RGB values as lossless PNGs without the JPEG metadata. All four browser paths reproduced every pixel of all 296 controls. We ran no models on these PNGs.

A candidate needs a person score ≥ 0.25 and scores ≥ 0.30 for both shoulders and both hips. Eligible counts precede annotation exclusions. A correct target needs a one-to-one box match at IoU ≥ 0.50 and a root mean square distance over the four joints within 10% of the longer reference box side. This is a custom measure. These results on a previously studied sample cannot establish model superiority, field accuracy or emergency response times.

## Reproduce the comparison

[Plan fixed before this test](https://github.com/aetherion-dt/aetherion-edge-vision/blob/7c54b210cffff2bd13aab1c8a551427a6094f6f5/research/decoder-plan.json) · [Two runs](../research/decoder-runs.json) · [Per-photo counts](../research/decoder-records.json) · [Chart data](../outputs/decoder-check.json) · [Capture script](../research/capture-pixels.cjs)

Recompute the chart without photos or weights. We publish one copy of the identical records. This checks the arithmetic. Use separate files below to verify repeatability.

~~~sh
python research/decoder_score.py
python -m unittest test_decoder
~~~

For a full run, follow the [data, environment and export steps](pose-check.md) through the RF export and parity checks. Keep `LAB` and `RF` in that shell. Add Pillow 13.0.0 and make `playwright-core` 1.66.0 available to Node 25.4.0. Set `PW_WEBKIT` to the absolute module path of a separate Playwright Core 1.59.1 installation with its matching WebKit engine. We used system Chrome and local pipes. The browser page made no external requests. Each run used 2,667 forward passes, reusing results only for identical RGB bytes within one photo. The OpenCV baseline reproduced the earlier per-photo counts.

~~~sh
for pass in a b
do
  python research/decoder_collect.py "$LAB/read-$pass.json" --cache "$LAB" --rf "$RF"
done
python research/decoder_score.py --input "$LAB/read-a.json" "$LAB/read-b.json"
~~~

Start the [local server](pose-check.md) and use a second terminal for UI checks. The last WebKit check needs a matching `playwright-core` resolved by Node. The capture command uses Chrome.

~~~sh
node research/check-pixels.cjs http://127.0.0.1:8787/
PIXEL_RUN=1 GPU=1 node research/check-pixels.cjs http://127.0.0.1:8787/
ENGINE=webkit PIXEL_RUN=1 node research/check-pixels.cjs http://127.0.0.1:8787/
node research/capture-pixels.cjs http://127.0.0.1:8787/
~~~

## Credits and licenses

The [project code](../LICENSE) uses Apache-2.0. The [weights and runtime](pose-check.md) have separate terms. The station image is CC0. [COCO Consortium](https://cocodataset.org/dataset/termsofuse.htm) person keypoint annotations, val2017 v1.0, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We selected a subset and derived counts. The study photos have separate [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) terms and remain local. Neither the photos nor model weights are bundled here.
