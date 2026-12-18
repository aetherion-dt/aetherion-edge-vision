[**English**](transfer.md) · [한국어](transfer.ko.md) · [日本語](transfer.ja.md)

# Where should the camera take a second look?

[**Open the parking photo ↗**](https://vision.atrn.ai/transfer.html?lang=en&camera=G340&choice=tap&region=01) · [Run both detectors](https://vision.atrn.ai/transfer.html?lang=en&camera=G423&choice=tap&region=08&pair=1#tfPair) · [Recount 897 frames without loading images](https://vision.atrn.ai/transfer.html?lang=en&study=1#tfStudy)

> Research and teaching only. Do not use these results for safety decisions. These scenes were staged and filmed with physical cameras.

**On these recordings, following motion worked better.** Across three camera views, YOLO26s matched 151 of 1,074 small reference boxes when the second pass followed motion outside its existing detections. A model trained to choose a crop in simulated warehouses matched 80. The learned choice picked up 17 boxes the motion rule missed and lost 88 the rule had found.

[![Parking lot G340, second 10. Adding region 01 brings five previously unmatched labels into view.](images/transfer/camera.jpg)](https://vision.atrn.ai/transfer.html?lang=en&camera=G340&choice=tap&region=01)

## Try it on the same frame

1. Open parking camera G340 at 10 s. The full image alone matches 0 of 8 labels. Select **Motion rule**. Region 01 adds 5 matches, including 3 of the 6 small labels. The detector also produces 2 boxes without a matching label.
2. [Choose the learned region](https://vision.atrn.ai/transfer.html?lang=en&camera=G340&choice=full). The same detector looks at region 04 and matches 0. The grid ranks locations for the next pass. Its colors do not express detection confidence.
3. Choose your own region, open **Enlarge crop** and move with the arrow keys. Turn on **Original** to check what is behind the outlines. The counts cover the full photo plus one crop and include all sizes.

<details>
<summary>Phone view</summary>

[![Mobile crop inspector and its 15 region keys](images/transfer/phone.jpg)](https://vision.atrn.ai/transfer.html?lang=en&camera=G340&choice=tap&region=01)

</details>

The page starts with saved CPU predictions. **Run AI** fetches the selected model and performs inference in a browser worker. For a controlled comparison, [open the passage at 207 s](https://vision.atrn.ai/transfer.html?lang=en&camera=G423&choice=tap&region=08&pair=1#tfPair) and select **Run both models**. Each detector sees the same full frame and region 08. The models run one after the other. Reopening a shared link restores the saved view. A live result must be run again.

[![Two real browser runs with WASM on the same passage crop](images/transfer/run.jpg)](https://vision.atrn.ai/transfer.html?lang=en&camera=G423&choice=tap&region=08&pair=1#tfPair)

On this passage photo the two detectors match 3 and 4 of 6 labels. There are **no** 1–47 px labels in that frame. It illustrates browser inference but contributes no small matches to the primary comparison. All three example photos had been published before this test.

## Follow the 1,074 small boxes

Open the study to recompute counts in the browser. It needs just the saved numbers. A box is small when its original height is **1–47 pixels**. We count each appearance in a sampled frame, so one person can contribute many boxes. We never link people across frames or cameras.

[Primary comparison](https://vision.atrn.ai/transfer.html?lang=en&study=1#tfStudy) · [Second detector](https://vision.atrn.ai/transfer.html?lang=en&study=1&studyModel=rf#tfStudy) · [Plan saved before the run](https://github.com/aetherion-dt/aetherion-edge-vision/blob/5223c228f8ad49dcd62b43330a41c3abafb6f6df/research/zoom-transfer-plan.json)

[![Gains, losses and shared matches for 897 images, with counts for each camera](images/transfer/study.jpg)](https://vision.atrn.ai/transfer.html?lang=en&study=1#tfStudy)

| Detector | Motion rule | Learned region | Gained | Lost | Both | Neither | Net |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 151 | 80 | 17 | 88 | 63 | 906 | −71 |
| RF-DETR Seg Nano | 127 | 58 | 14 | 83 | 44 | 933 | −69 |

Switching from the motion rule to the learned choice cost **6.61 matches per 100 small boxes** with YOLO26s and **6.42** with RF-DETR Seg Nano. Across all sizes, unmatched predictions fell by **20.85** and **30.21 per 100 images**. These two rates have different denominators.

**Why count unmatched predictions separately?** The dataset labels selected activities. On the 221 frames with no person label, the motion rule and learned choice returned 197 and 143 boxes with YOLO26s, 220 and 190 with RF-DETR Seg Nano. Some may cover unlabeled people. A lower count alone cannot establish fewer false alarms.

### Which cameras drive the difference?

Read each arrow as motion → learned. The last two columns remove that camera and show the change in matches over the small labels left. G340 and G424 overlook the same parking lot. G423 faces a passage.

| Camera | Small labels | YOLO26s | RF-DETR Seg Nano | Omit · YOLO | Omit · RF |
| :-- | --: | --: | --: | --: | --: |
| G340 | 494 | 40 → 4 | 34 → 24 | −35 / 580 | −59 / 580 |
| G424 | 551 | 101 → 69 | 88 → 30 | −39 / 523 | −11 / 523 |
| G423 | 29 | 10 → 7 | 5 → 4 | −68 / 1,045 | −68 / 1,045 |

[![G424 timeline at 113 seconds and region frequencies on both grids](images/transfer/detail.jpg)](https://vision.atrn.ai/transfer.html?lang=en&study=1&trace=G424&sec=113#tfLine)

At 113 s in G424 the two choices differ, yet each matches 0 of 3 small boxes. Use **Next gain** and **Next loss** to see when that difference matters. A gap in the denominator is shown as a dash. The five intervals cover seconds 1–59, 60–119, 120–179, 180–239 and 240–299. The photo view is available for one time per camera.

[![YOLO26s matches 151 versus 80 of 1,074 small labels. The grids count how often each region was chosen across 897 frames.](images/transfer/card.jpg)](https://vision.atrn.ai/transfer.html?lang=en&study=1#tfStudy)

The two maps share a color scale. Each cell counts selections of a crop, even when no person was found there. [Build the chart from public counts](../research/render-transfer-card.cjs)

The learned selector went to the top row **847 of 897** times for YOLO26s and **891** for RF-DETR Seg Nano. Motion chose the top row 566 and 574 times. The two approaches agreed on 174 and 240 choices. Within each camera, changes from the previous second totaled 206 → 193 and 211 → 255 across 894 adjacent pairs. The concentration at the top is a clue for the next test. These counts cannot tell us whether the layout caused the losses.

## What if the selector only learned a location?

A selector trained with position alone always chose region 04. Adding image cues changed YOLO26s from 28 to 80 matches, with 68 gains and 16 losses. RF-DETR Seg Nano went from 18 to 58, with 46 gains and 6 losses. Both improved on the fixed location. Neither caught up with the motion rule on these recordings.

For each detector, the first column counts small matches across 897 images. The second shows unmatched predictions of **any size per 100 images**. Both use IoU ≥ 0.50. The two detectors use their own fixed settings. Compare rows within a detector.

| Choice | YOLO · Matches | YOLO · Unmatched / 100 | RF · Matches | RF · Unmatched / 100 |
| :-- | --: | --: | --: | --: |
| Full frame only | 3 | 71.91 | 2 | 35.90 |
| Center crop | 14 | 83.72 | 7 | 52.51 |
| Uniform average | 25.67 | 83.92 | 20 | 49.42 |
| Most motion | 138 | 137.90 | 114 | 113.82 |
| **Motion outside detections** | **151** | **141.47** | **127** | **118.06** |
| Position only | 28 | 89.86 | 18 | 56.19 |
| Image cues only | 73 | 118.06 | 112 | 114.83 |
| Shifted target | 3 | 73.47 | 2 | 37.12 |
| **Learned region** | **80** | **120.62** | **58** | **87.85** |
| Best crop using labels | 276 | 138.91 | 226 | 106.91 |
| Full frame + all 15 | 290 | 218.17 | 239 | 201.11 |

The uniform row averages all 15 possible choices exactly. It uses no random sample. The final two rows are diagnostics. One uses the labels to choose a crop after seeing the outcomes. The other takes all 16 passes. Merging all the boxes can change which predictions survive. It need not win every comparison.

### How closely must the boxes overlap?

| Overlap required | Small labels | YOLO26s | RF-DETR Seg Nano |
| :-- | --: | --: | --: |
| IoU 0.30 | 1,074 | 214 → 114 | 204 → 108 |
| IoU 0.50 | 1,074 | 151 → 80 | 127 → 58 |
| IoU 0.70 | 1,074 | 44 → 23 | 24 → 11 |
| IoU 0.50 · keyframes | 149 | 19 → 7 | 21 → 6 |

Each arrow again runs from motion to learned selection. IoU divides the overlapping area by the area covered by either box. The choices and detector scores stay fixed. Only the one-to-one match is rerun. The last row filters already matched boxes by their annotation keyframe flag.

## How the test was run

**Learn on synthetic scenes.** We refit the [original linear selector](selector.md) for each detector on all four synthetic warehouse pairs. The fit used no real frames, labels, times or camera IDs. The earlier test required a match in two synthetic views together. Here we score each camera image separately. Pooling the two studies would mix different questions.

**Choose before looking.** We use the full image, its detections and brightness changes over the preceding half second. The selector cannot see the output of any crop, a future image or a label. Each main rule buys one 480 × 480 crop from 15 overlapping positions. We computed all positions to replay alternatives. YOLO26s used a person score of at least 0.35. The secondary RF-DETR Seg Nano check used 0.50. Matches from the full image are kept.

**Check timing and labels.** We decoded each 30 Hz recording in presentation order and used frame 30 × s and its predecessor 15 frames earlier for s = 1…299. We extended the last row of G423 by eight pixels at the bottom. An independent FFmpeg decode matched all 1,794 pixel hashes. Collapsing 237 exact repeats left 3,611 boxes from 3,848. Heights split into 1,074 / 2,234 / 303 at 1–47 / 48–95 / 96+ pixels. We retained 116 distinct pairs with IoU ≥ 0.80 in 99 images. A single visible person can therefore have several overlapping labels.

**Limits.** We had already examined these three views for another study. Two share a site, and adjacent images can show the same people. The counts describe these recordings only. They do not establish how another site would perform, or how well a system could issue alerts.

## Verify the numbers

[Tables](../outputs/zoom-transfer.json) · [By second](../outputs/zoom-transfer-seconds.json) · [Three stills and predictions](../outputs/zoom-transfer-examples.json) · [Decode and label audit](../outputs/zoom-transfer-alignment.json) · [Browser checks](../outputs/zoom-transfer-browsers.json)

Two independent CPU runs each made 28,704 measured calls (897 × 16 × 2), after five warmups per detector. The input pixels, detector records excluding timings and final counts agreed. The first run supplies the tables. Divide the integers in each aggregate `values` row by 15. The per-second file, reference counts and region histograms already use natural counts.

**Recount from the repository root.** Use Python 3.12. The first two checks need only its standard library. The test suite also runs JavaScript with Node.js. These checks need no video or detector files.

~~~sh
python3.12 -S research/zoom_transfer.py --check outputs
python3.12 -S research/zoom_transfer_browsers.py
python3.12 -m unittest test_zoom_transfer
~~~

**Try local inference.** With Python 3.12, cache both models and the browser runtime. Open `http://127.0.0.1:8787/transfer.html?lang=en`. Keep this server running for the browser checks.

~~~sh
python3.12 offline.py prepare --profile zoom
python3.12 offline.py check --profile zoom
python3.12 offline.py serve --profile zoom --port 8787
~~~

<details>
<summary>Repeat both CPU runs from the recordings</summary>

Use a fresh Python 3.12 environment on Apple Silicon macOS. These pinned packages target that platform. Install FFmpeg, review the [recording manifest](../research/tiles-plan.json) and use new output directories. The downloads include all three recordings. Add `--resume` only after an interrupted measurement. Keep raw files and working records local.

~~~sh
python3.12 -m venv work/transfer/venv
. work/transfer/venv/bin/activate
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python offline.py prepare --profile zoom
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
python research/zoom_transfer_measure.py work/transfer/a
python research/zoom_transfer_measure.py work/transfer/b
python research/zoom_transfer.py --runs work/transfer/a work/transfer/b --out work/transfer/out
python research/zoom_transfer_examples.py --first work/transfer/a --folder work/transfer/out
python research/zoom_transfer_alignment.py --run work/transfer/a \
  --save work/transfer/out/zoom-transfer-alignment.json
python research/zoom_transfer.py --check work/transfer/out
~~~

</details>

### Do the browser and CPU agree?

On three stills we made 324 browser calls with Chrome WASM, Chrome WebGPU + WASM and WebKit WASM. In the 288 full-frame and region comparisons, **65 candidate lists differed numerically** from the CPU records. Candidate counts, matched labels, unmatched totals and learned choices stayed the same. We separately reran the learned route for 36 calls. Three stills provide a compatibility check. They cannot validate all 897 images or other devices.

<details>
<summary>Run the browser checks and capture the interface</summary>

Use a second terminal, Node.js and installed Chrome. The GPU check needs WebGPU. Run once in a fresh output directory. The last two commands save the screenshots and the three charts to `work/transfer/screens`.

~~~sh
mkdir -p work/transfer/qa
npm install --prefix work/transfer/qa playwright-core@1.66.0
export NODE_PATH="$PWD/work/transfer/qa/node_modules"
TRANSFER_AI=1 node research/check-transfer.cjs
node research/check-transfer-worker.cjs > work/transfer/ch.json
ZOOM_GPU=1 node research/check-transfer-worker.cjs > work/transfer/gpu.json
npm install --prefix work/transfer/qa/wk playwright-core@1.59.1
node work/transfer/qa/wk/node_modules/playwright-core/cli.js install webkit
NODE_PATH="$PWD/work/transfer/qa/wk/node_modules" ENGINE=webkit \
  node research/check-transfer-worker.cjs > work/transfer/wk.json
python3.12 research/zoom_transfer_browsers.py work/transfer/ch.json work/transfer/gpu.json \
  work/transfer/wk.json --save work/transfer/qa/zoom-transfer-browsers.json
node research/capture-transfer.cjs
node research/render-transfer-card.cjs
~~~

</details>

## Data, code and weights

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · drops-123-r13 · Kitware Inc. / Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [Sources and edits](../media/SOURCES.md)

We reused three decoded frames, cropped and resized the views, summarized brightness changes and added model predictions and annotation overlays. The recording-wide release has counts and digests only. It contains no source videos, raw annotation files, tracks or personal identifiers.

Our code and the [selector coefficients](../outputs/zoom-weights.json) use Apache-2.0. Detector files are separate downloads. RF-DETR Seg Nano and its ONNX conversion are marked Apache-2.0. YOLO26s is marked AGPL-3.0.

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [Research code](../research/zoom_transfer.py) · [Project overview](../README.md)
