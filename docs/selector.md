[**English**](selector.md) · [한국어](selector.ko.md) · [日本語](selector.ja.md)

# Can a camera learn where to zoom?

[**Compare the two rules**](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en) · [Gained matches](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en&filter=gain#slStudy) · [RF-DETR losses](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en&detector=rf&filter=loss#slStudy) · [Test another detector](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en&detector=rf) · [Try it on an image](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&policy=learned&model=1&refs=1)

> Research and education only. All study images are synthetic. Do not use for safety decisions.

**If you can zoom in just once, where should you look?** On 2,872 small boxes across paired synthetic views, YOLO26s matched **0** in both renders using the motion rule. A selector trained on the other scenes matched **11 (0.38%)**. It still missed **2,861** in at least one view. Across all sizes, there were **0.75 fewer unmatched predictions per 100 images**. With RF-DETR Seg Nano the total stayed at **5**, but four new matches replaced four that were lost.

[![New and lost matches, with a schematic of the same camera at one instant](images/selector/compare.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en)

**The effect changes with height.** YOLO26s gained 11 paired matches at 1–47 px and 30 at 48–95 px, but lost 27 at 96 px and above. That leaves **14 more matches across 7,260 boxes**. For RF-DETR Seg Nano the three net changes were 0, +67 and −36. We set the small-box test in advance. The other bands show what the choice can cost.

Start with a new match for YOLO26s or a lost match for RF-DETR. Choose a camera and time, then click a small reference. The diagram uses measured coordinates. Switch A and B, move the crop and see which other boxes change. The study replays saved CPU predictions, recomputes the selections and checks the counts in this tab. It downloads no footage or detector weights. You can copy a link to the selected moment or save the table as CSV.

<details>

<summary>Phone view</summary>

[![Choose one of 15 regions on a phone](images/selector/mobile.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en#slStudy)

</details>

Each synthetic warehouse scene was rendered twice. The same reference box has to match a person detection in both A and B. An appearance at a later time counts again. Height means the visible part of the person in the original image. The main comparison uses 1–47 pixels. All matches use a minimum intersection over union of 0.50 and each box can be paired once per image.

| Detector | Motion | Learned | Gains | Losses | Net | Δ / 100 refs | Δ unmatched / 100 images |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 0 | 11 | 11 | 0 | +11 | +0.38 | −0.75 |
| RF-DETR Seg Nano | 5 | 5 | 4 | 4 | 0 | 0.00 | −0.83 |

The primary test uses YOLO26s at 0.35. RF-DETR Seg Nano at 0.50 is a second check with a different input size and threshold. Read across each row. Gains and losses describe exactly which paired references changed. A positive value in the last column means more predictions had no match, across all sizes. Annotation limits and duplicate boxes can also contribute to that count.

## Training on the other three pairs

All 76 camera views, 15 times per view and both renders came from the source training split. We held out one entire pair at a time, including all cameras and earlier frames, and fitted a separate model on the other three. Each image contributes once to the total. The 1,140 paired moments include 98 with no visible person. These are four related synthetic pairs in the same domain. They give limited evidence about a new layout and no test of real camera performance.

| Detector | Held out | Small refs | Motion | Learned | Gains | Losses | Net | Δ / 100 refs | Δ unmatched / 100 images |
| :-- | :-- | --: | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 000 / 001 | 919 | 0 | 6 | 6 | 0 | +6 | +0.65 | −0.53 |
| YOLO26s | 002 / 003 | 972 | 0 | 2 | 2 | 0 | +2 | +0.21 | +0.67 |
| YOLO26s | 004 / 005 | 657 | 0 | 3 | 3 | 0 | +3 | +0.46 | −1.23 |
| YOLO26s | 006 / 007 | 324 | 0 | 0 | 0 | 0 | 0 | 0.00 | −2.04 |
| RF-DETR Seg Nano | 000 / 001 | 919 | 4 | 5 | 4 | 3 | +1 | +0.11 | +1.23 |
| RF-DETR Seg Nano | 002 / 003 | 972 | 0 | 0 | 0 | 0 | 0 | 0.00 | −0.17 |
| RF-DETR Seg Nano | 004 / 005 | 657 | 0 | 0 | 0 | 0 | 0 | 0.00 | −1.40 |
| RF-DETR Seg Nano | 006 / 007 | 324 | 1 | 0 | 0 | 1 | −1 | −0.31 | −3.15 |

## Does location alone explain the result?

Location alone matched **2** of the small references with YOLO26s. Using only motion and box counts matched **8**. The full selector changed the motion rule’s choice on **2,066 of 2,280 images**. It chose the same region in A and B for **769 of 1,140 pairs**. A fixed location may work when camera layouts repeat. Check the individual pairs before drawing conclusions about motion.

| Detector | Choice | 1–47 px | 48–95 px | 96+ px | Unmatched | On empty | Same A/B | Changed |
| :-- | :-- | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | Full frame | 0 | 140 | 1,457 | 248 | 46 | — | — |
| YOLO26s | Random, mean | 1.73 | 165.93 | 1,482.2 | 271.4 | 47.13 | — | — |
| YOLO26s | Motion rule | 0 | 185 | 1,521 | 319 | 53 | 499 | — |
| YOLO26s | Position only | 2 | 182 | 1,492 | 292 | 47 | 1,140 | 2,102 |
| YOLO26s | Motion and boxes | 8 | 212 | 1,501 | 311 | 49 | 405 | 1,898 |
| YOLO26s | Shifted targets | 0 | 140 | 1,459 | 252 | 46 | 1,031 | 2,204 |
| YOLO26s | Learned | 11 | 215 | 1,494 | 302 | 47 | 769 | 2,066 |
| RF-DETR Seg Nano | Full frame | 0 | 84 | 1,282 | 202 | 39 | — | — |
| RF-DETR Seg Nano | Random, mean | 2.47 | 122.13 | 1,329.53 | 231.67 | 40.4 | — | — |
| RF-DETR Seg Nano | Motion rule | 5 | 130 | 1,393 | 277 | 49 | 489 | — |
| RF-DETR Seg Nano | Position only | 2 | 148 | 1,355 | 251 | 39 | 1,140 | 2,105 |
| RF-DETR Seg Nano | Motion and boxes | 8 | 174 | 1,364 | 264 | 45 | 378 | 1,569 |
| RF-DETR Seg Nano | Shifted targets | 0 | 85 | 1,287 | 208 | 39 | 952 | 2,174 |
| RF-DETR Seg Nano | Learned | 5 | 197 | 1,357 | 258 | 39 | 850 | 2,039 |

The first three numeric columns give matches in both renders for 2,872, 1,998 and 2,390 references respectively. Unmatched counts cover all 2,280 images. The next column restricts that count to 196 empty images. The last two columns count shared locations across renders and changes relative to motion. For the random reference we average all 15 shared locations analytically. The shifted control moves each training target seven places round a 15-position cycle. It is a diagnostic control.

[![Selected regions, reasons for missed boxes and the control methods](images/selector/folds.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en)

## What could one more crop recover?

YOLO26s with learned selection missed **2,861** small references in at least one render. Of those, **11** could each be matched in both renders with some shared crop. **2,592** were missed in both renders with every full-frame-plus-one-crop choice. The diagnostic checks each reference separately. Two people can require mutually exclusive crops, so adding these possibilities would overstate what one crop could recover.

| Detector | All missed | One shared | Separate | A only | B only | Neither |
| :-- | --: | --: | --: | --: | --: | --: |
| YOLO26s | 2,861 | 11 | 0 | 255 | 3 | 2,592 |
| RF-DETR Seg Nano | 2,867 | 25 | 1 | 271 | 5 | 2,565 |

## What the selector can see

Each method sees the full image, then one 480 × 480 crop from a 5 × 3 grid of overlapping windows. The motion rule excludes the full-frame person boxes and an extra 6 pixels around them, then takes the largest remaining brightness change from half a second earlier. The learned selector sees one render at a time, before running the detector on any crop. A single choice needs no labels, second render, later frame or predictions from any crop.

Each region gets 67 integer features. There are 15 location indicators and 13 content features. These comprise three summaries each for raw, remaining and removed motion, plus four counts of detected box centers by height. We also interact the 13 features with each of the three rows, adding 39 terms. The score is for ranking only. Ties go to the window nearest the image center, then the lower index.

During training only, try the same window in both renders. Use the increase in paired small matches over the full image as the target for both inputs. Subtract each image’s mean over its 15 windows, scaling by 15 to keep integers. Fit ridge regression with λ = 14,400 × N for N training rows. We solve the normal equations exactly, multiply coefficients by 10⁹ and round ties to even. The 15 integer dot products give the ranking. A full grid was scored offline to compare possible actions. The two-pass budget describes the selected policy. It does not measure latency.

## Run the model on another image

[RF-DETR Seg Nano · WASM / WebGPU](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&policy=learned&model=1&refs=1) · [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&policy=learned&model=0&refs=1) · [Local video](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&view=local&input=file&start=learned&model=0) · [Camera](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&view=local&input=camera&start=learned&model=0) · [Original test](zoom.md)

After evaluation we fitted one new selector per detector using all four pairs. Those coefficients are used only by the separate zoom demo. The first view uses stored detector outputs for the 020/021 gallery. Choose **Run AI** to execute the detector on this device. The capture below is an actual browser run in WASM. No gallery prediction enters the tables above.

[![RF-DETR Seg Nano and a learned selector running in the browser with WASM on a different synthetic image](images/selector/run.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&policy=learned&model=1&refs=1)

For a local test, choose a video you have permission to use or explicitly connect a camera. Let it play so the model can compare with an earlier frame. This option needs motion and a full-frame detection pass. The browser reads pixels locally. It may fetch runtime files and model weights over the network. Choose **Close input** to release the camera.

### Did a browser run choose the same region?

We ran both detectors on 12 gallery images in each configuration on one machine. The worker processed the full frame and exactly one chosen crop, giving 144 returned detector outputs. The four rightmost columns count images that differ from the stored CPU result in at least one ranking score, the chosen region, which references matched, or the number of unmatched boxes. Zero means agreement for that field. Box coordinates may still differ. WebGPU may share work with WASM.

| Browser | Detector | Provider (images) | Scores | Region | Matched set | Unmatched count |
| :-- | :-- | :-- | --: | --: | --: | --: |
| Chrome 159.0.8154.112 | YOLO26s | WASM (12) | 0 | 0 | 0 | 0 |
| Chrome 159.0.8154.112 | RF-DETR Seg Nano | WASM (12) | 0 | 0 | 0 | 0 |
| Chrome 159.0.8154.112 · GPU requested | YOLO26s | WebGPU + WASM (12) | 0 | 0 | 0 | 0 |
| Chrome 159.0.8154.112 · GPU requested | RF-DETR Seg Nano | WebGPU + WASM (12) | 0 | 0 | 0 | 0 |
| WebKit 26.4 | YOLO26s | WASM (12) | 0 | 0 | 0 | 0 |
| WebKit 26.4 | RF-DETR Seg Nano | WASM (12) | 0 | 0 | 0 | 0 |

[Returned boxes and scores](../outputs/zoom-choice-devices.json) · [Check each choice](../research/zoom_choice_devices.py)

## Reproduce and audit

The supplementary plan was fixed during data collection, after the input counts were known and before we inspected predictions. We use the first pass of the separate two-run study. The browser checks the hashes, then independently recomputes all four fitted choices for each of two detectors and both renders. It checks each of the 273,600 integer scores in order via a SHA-256 digest. The study uses held-out coefficients only.

[Frozen plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/679348b5d0a693cf092f12722fead82b04c90771/research/zoom-selector-plan.json) · [Saved boxes and motion](../outputs/zoom-proposals.json) · [Fold weights and results](../outputs/zoom-selector.json) · [Demo coefficients](../outputs/zoom-weights.json)

[Training](../research/zoom_selector.py) · [Browser ranking](../zoom-route.js) · [Independent replay](../selector-counts.js) · [Tests](../test_zoom_selector.py) · [Capture](../research/capture-selector.cjs)

Divide each `outcomes` value by 15. Each of the three height bands contains both, A only, B only, neither, gains and losses. Gains and losses always compare that row with `residual`. The final four entries are unmatched predictions in A and B and the subset on empty images. All other count arrays use whole numbers. Region counts run from the top left to the bottom right.

Run from the repository root with Python 3.12. The first command needs no detector or additional packages. Refit in a fresh environment with NumPy. The last command writes both files to a new directory, so an existing release cannot be overwritten.

~~~sh
python3 research/zoom_selector.py --check
python3 -m venv work/selector/fit
work/selector/fit/bin/python -m pip install numpy==2.2.6
work/selector/fit/bin/python research/zoom_selector.py --refit
work/selector/fit/bin/python research/zoom_selector.py --out work/selector/rebuilt
~~~

Use the zoom guide to start the offline server, set up Node.js and install the matching browsers. Then run the checks in a second terminal. The capture script also performs browser inference on synthetic examples.

~~~sh
node research/check-selector.cjs
ENGINE=webkit node research/check-selector.cjs
ZOOM_AI=1 node research/check-zoom.cjs
ENGINE=webkit ZOOM_AI=1 node research/check-zoom.cjs
node research/capture-selector.cjs http://127.0.0.1:8787/
~~~

~~~sh
mkdir -p work/selector
ZOOM_ROUTE=1 node research/check-zoom-worker.cjs > work/selector/chrome.json
ZOOM_ROUTE=1 ZOOM_GPU=1 node research/check-zoom-worker.cjs > work/selector/gpu.json
ZOOM_ROUTE=1 ENGINE=webkit node research/check-zoom-worker.cjs > work/selector/webkit.json
python3 research/zoom_choice_devices.py --records work/selector/chrome.json work/selector/gpu.json work/selector/webkit.json --out work/selector/local-check.json
python3 research/zoom_choice_devices.py --check
~~~

## Code, coefficients and sources

Our project code and original linear selector coefficients are published under Apache-2.0. The repository includes the fitted selector, with separate coefficients for held-out tests and for the demo. It includes no third-party detector weights. RF-DETR Seg Nano and its ONNX conversion are labeled Apache-2.0, YOLO26s AGPL-3.0. The synthetic images and reference boxes retain their CC BY 4.0 attribution. We derived motion summaries, changed box coordinates to the published convention, removed identifiers and redrew diagrams. The live example overlays predicted outlines on a separate cropped synthetic image.

[NVIDIA Physical AI Smart Spaces · 000–007](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train) · [020/021](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Source credits](../media/SOURCES.md) · [Apache-2.0](../LICENSE)

Further reading on where to spend an extra detector call. This is our own linear experiment. We did not reproduce the papers’ systems or compare reported scores.

[DenseScout](https://arxiv.org/abs/2604.25300) · [ROI-Gated SAHI](https://arxiv.org/abs/2608.23923) · [When Does Sliced Inference Pay Off?](https://arxiv.org/abs/2611.12657)

[All demos](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en) · [Repository](../README.md)
