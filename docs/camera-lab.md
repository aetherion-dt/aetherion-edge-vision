# Tracking people and testing pose stability in the browser

**English** · [한국어](camera-lab.ko.md) · [日本語](camera-lab.ja.md)

[Compare pose models](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=en)　·　[Explore 250 saved frames](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=en)　·　[Run on the same crop](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=slab&pair=1&zoom=3&at=4.071&inspect=1&panes=both&lang=en)

> **Research preview only. Never use these signals for safety decisions or emergency alerts.**

**[Can a pose be stable and still be wrong?](pose-check.md)** · [Three models](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&layout=trio&detail=1&lang=en) · [See the counts](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=labels&lang=en)

**Start at the station.** Open the comparison above and run the sample at 2.80 s. Slide the divider over one traveler. Choose **Two views** to see both predictions for that person at once. On a narrow screen the views stack. A and B have separate track numbers that last only for that run.

<picture>
  <source media="(max-width: 640px)" srcset="images/camera-lab/phone.jpg">
  <img src="images/camera-lab/pair.jpg" width="76%" alt="The Chrome demo at 2.80 s in a station concourse. The mobile view shows only the skeletons.">
</picture>

<sub>Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · Silent excerpt, 9–17 s, with overlays.</sub>

## Try another input

**Local file or webcam.** Pick a task before connecting the source. Only use video you have permission to process. The app requests video without audio and sends no source frames to a server. The hosted version can contact model and runtime providers to download public files. For disconnected use prepare the local cache below.

**Skeleton only** hides the image in the viewer and the overview. The model still needs the local pixels. Pausing leaves the input connected. Use the square stop button to release it and clear the frame, tracks and history. Hiding the tab also closes a private file or webcam. Sharing is limited to public sample settings.

**Other tasks.** Try [hard hats](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=newppe&clip=bridge&pair=1&lang=en), [vehicles](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=newcar&clip=tipper&pair=1&lang=en) or [flames](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=windsor&lang=en). In single-model hard hat, flame and smoke modes, extra tiles run the same graph on smaller regions. A missing helmet signal cannot establish compliance. A flame or smoke box needs review.

## How to read the live signals

The browser captures one frame. A worker uses those pixels for each model in turn. **Horizontal** counts poses from this instant. A **fall signal** also needs a recent upright pose, downward hip motion and sustained horizontal posture on the same short track. Both models in a pair use the same tracking and fall rules. Each model produces its own joints. To isolate a rule change, use [one fixed pose sequence](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?clip=forward&tick=20&lang=en).

Low scores at the shoulders or hips can put a pose on hold. A missed detection can leave no box at all. Fast playback may skip observations. The 0.2 s option waits for each result before moving forward in a file. It does not promise five updates a second. A manual seek resets tracking. Use the [timing study](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?study=elapsed&cam=24&pace=early&mask=1&step=3&lang=en) to inspect uneven sampling.

## Does enlarging the center help?

The camera does not gain detail. A 320 × 180 crop replaces the full 960 × 540 image as input. Each fits into the same 640 × 640 square. A worker occupies more of the grid while the model sees less of the surrounding scene. The mint rectangle shows only the scoring area, 288 × 144 source pixels in both views.

[![Precomputed study with both fields of view, the scoring area, and four lanes of frame counts.](images/camera-lab/study.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=en)

**Look at frames 61 and 149.** The two models trade places. On the crop at 2.447 s, YOLO11n matched all four shifts and YOLO26n returned no qualifying box. At 5.976 s, YOLO26n matched three and YOLO11n returned no qualifying box. The aggregate alone hides this reversal.

[#61 · 2.447 s](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=61&metric=repeat&lang=en)　·　[#101 · 4.051 s](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=en)　·　[#149 · 5.976 s](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=149&metric=repeat&lang=en)

The saved study compares both models on every frame. The control underneath runs a new check in this browser. It seeks to the middle of the selected frame’s display interval. Frame 101 starts at **4.051 s** and the target is **4.071 s**. The app displays that seek position rounded to 4.07 s. A native decoder, a different graph backend or color conversion may change a score.

[![Live Chrome inference on the same 3× crop. YOLO11n shows 4/4 and YOLO26n 3/4 on this frame.](images/camera-lab/shift.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=slab&pair=1&zoom=3&at=4.071&inspect=1&panes=both&lang=en)

<sub>Both site screenshots use a silent excerpt from [Arman Keresh, IITU v1](https://data.mendeley.com/datasets/ww7rt2rnk6/1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Frames 374–623 of S09 were cropped and re-encoded. We added controls and overlays. The four shifts are simulated.</sub>

## Frames that met each condition, out of 250

| Model | View | Box | Four joints | At least 3 shifts | All 4 |
| --- | --- | ---: | ---: | ---: | ---: |
| YOLO11n | Full frame | 0 | 0 | 0 | 0 |
| YOLO11n | 3× crop | 103 | 103 | 39 | 23 |
| YOLO26n | Full frame | 0 | 0 | 0 | 0 |
| YOLO26n | 3× crop | 15 | 15 | 8 | 0 |

Per consecutive 50-frame block, the 3-of-4 counts for the crop were **1, 6, 17, 15, 0** and **0, 0, 8, 0, 0**, respectively. Every qualifying crop frame was a gain over the full view. No qualifying full-view frame was lost. Both models failed this test on most frames.

One box must score at least 0.25 with its center in the common area. Both shoulders and both hips must reach 0.30. Shift the input right, left, down and up by four source pixels, separately. Undo each shift and match by decreasing box IoU, without reuse. Require IoU ≥ 0.50 and a root mean square distance for the four corresponding joints no larger than 10% of the original box’s longer side. The main test needs one reference pose to match in at least three directions.

**Limits.** We chose this previously viewed scene and area by eye. There are no reference joints or event labels. A wrong pose can repeat. Neighboring frames share people and background. The counts do not measure accuracy, missed workers, fall recall or safety. The plots contain aggregate counts per frame. No joint coordinates or track identifiers are published for this experiment.

## Audit the result

The [study plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ad8977a6bc2def35f287f155ed0671d626fa7830/research/crop-stability-plan.json) was published before running these two models on this crop. Both passes used the same FFmpeg 8.1.1 RGBA bytes, ONNX Runtime Web 1.22.0 and one WASM thread in Chrome 159.0.8154.60 on macOS arm64. Each pass made **5,000 predictions** across 250 frames, two views, two models and five positions. Both passes produced identical count files, including the input and output digests.

[Raw counts](../research/crop-stability-runs.json) follow frame, view, then model order. A record holds five box counts, five torso counts, four matched-pair counts, and a histogram of reference torsos with 0–4 matching directions. In the [display file](../outputs/crop-stability.json), each digit in `levels` represents a frame. 0 means no qualifying box, 1 means no qualifying torso, and 2–6 encode the largest support count plus two. The primary rule is at least 5. A per-direction total can count different people and cannot replace the histogram.

To verify counts and the [frame timestamps](../outputs/site-excerpt.json) with the bundled files, run these commands from the repository root. This check uses Python 3.10 or later and no weights.

~~~sh
python3 research/site_excerpt.py
python3 research/verify_crop_stability.py
python3 -m unittest test_site_excerpt test_crop_stability
~~~

To run inference again, review the terms below. The `all` profile downloads the demo models and runtime to a private local cache. Leave the server running.

~~~sh
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

In a second terminal use FFmpeg **8.1.1**, Chrome and Node.js with `playwright-core` available. We used Node.js 25.4.0 and playwright-core 1.66.0. Choose unused folder names each time. Compare the counts as well as the runtime versions. A different build may change the hashes.

~~~sh
node research/check-camera-review.cjs
node research/check-camera-geometry.cjs
node research/crop-stability.cjs http://127.0.0.1:8787/ crop-first
node research/crop-stability.cjs http://127.0.0.1:8787/ crop-second
python3 research/verify_crop_stability.py --collect crop-first crop-second crop-check
cmp work/crop-check/crop-stability.json outputs/crop-stability.json
~~~

For the [browser checks](../research/check-crop-study.cjs), the seek option compares changing pixels with adjacent source frames. Use `ENGINE=webkit` with a matching Playwright browser installation to repeat on WebKit. The [private input tests](../research/check-camera-lab.cjs) use a synthetic stream without opening a physical camera. The [capture script](../research/capture-camera-lab.cjs) uses only the released clips.

~~~sh
node research/check-camera-lab.cjs http://127.0.0.1:8787/
CAMERA_RUNS=1 node research/check-camera-routes.cjs http://127.0.0.1:8787/
CHECK_SEEKS=1 CAMERA_RUNS=1 node research/check-crop-study.cjs http://127.0.0.1:8787/
~~~

## Sources, weights and related work

The original project code is [Apache-2.0](../LICENSE). The [media credits](../media/SOURCES.md) cover footage separately. The two [pinned graphs](../browser-models.json) are downloaded separately. The model cards for [YOLO11n Pose](https://huggingface.co/mobilint/YOLO11n-pose/tree/b7515e6c4ff0d30d5b3893dd668df2b2570fb581) and [YOLO26n Pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) each list AGPL-3.0. Other demo weights have their own terms. Review upstream licenses before use or redistribution.

[Manfredi and Wang](https://arxiv.org/abs/2008.05787) study small image translations in detection. [Klushyn et al.](https://arxiv.org/abs/2607.26921v3) model keypoint uncertainty after inference. Here we measure repeatability with a fixed rule. We have no calibrated probabilities of correctness.
