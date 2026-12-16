# Does splitting the image help in both camera views?

**English**　·　[한국어](two-views.ko.md)　·　[日本語](two-views.ja.md)

Two cameras recorded the same staged scenario at one campus. We chose 15 timestamps with many small person annotations. In camera 17 we found 37 eligible small boxes. In camera 24 there were 45. A person can appear repeatedly or in both views. These 82 boxes are observations, and we never match identities between cameras.

[Open the comparison](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=full-squares&t=180) · [Two calls each · halves → overlap](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180) · [Published selection](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/two-view-plan.json) · [Explore nine scenes](site-trial.md)

![Two synchronized ToCaDa previews with a shared timeline and precomputed matches for both layouts](images/field-pair/campus.jpg)

Start with **Full frame / Overlap**, then try **Two calls per layout**. The first comparison gives B a second call. In the second comparison, both layouts get two calls. Select a second to see the paired counts. A zero in the timeline means the total stayed the same. Different boxes may still have matched. **Next difference** finds the next second when either camera has a reference found on just one side. The time controls advance by one second. Show the crop guides to check the boundaries.

## Full frame → overlap

A and B refer to the first and second layouts in each heading. The last column counts seconds in which B matched more, the same number or fewer boxes than A. These 15 neighboring seconds are correlated. We show the two cameras separately.

| Camera · model | A / ref. | B / ref. | Both | A only | B only | Neither | More / equal / fewer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=vehicle&cut=0.35&subset=small&pair=full-squares&t=180) | 0/37 | 5/37 | 0 | 0 | 5 | 32 | 5 / 10 / 0 |
| [17 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=full-squares&t=180) | 4/37 | 8/37 | 3 | 1 | 5 | 28 | 5 / 9 / 1 |
| [17 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=rtv4&cut=0.35&subset=small&pair=full-squares&t=180) | 17/37 | 19/37 | 14 | 3 | 5 | 15 | 4 / 9 / 2 |
| [24 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=vehicle&cut=0.35&subset=small&pair=full-squares&t=180) | 5/45 | 19/45 | 5 | 0 | 14 | 26 | 9 / 6 / 0 |
| [24 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=full-squares&t=180) | 17/45 | 30/45 | 17 | 0 | 13 | 15 | 9 / 6 / 0 |
| [24 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=rtv4&cut=0.35&subset=small&pair=full-squares&t=180) | 27/45 | 37/45 | 27 | 0 | 10 | 8 | 9 / 6 / 0 |

F2C17　YOLO11n **+5** · YOLO26s **+4** · RT-DETRv4-S **+2**

F2C24　YOLO11n **+14** · YOLO26s **+13** · RT-DETRv4-S **+10**

## Two calls each · halves → overlap

The changes below compare counts of small matches. Neither case keeps the pixels per crop fixed. The two-call comparison changes window width, how much of the scene falls near the center and how the model rescales each crop.

| Camera · model | A / ref. | B / ref. | Both | A only | B only | Neither | More / equal / fewer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=vehicle&cut=0.35&subset=small&pair=halves-squares&t=180) | 6/37 | 5/37 | 4 | 2 | 1 | 30 | 1 / 12 / 2 |
| [17 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180) | 7/37 | 8/37 | 6 | 1 | 2 | 28 | 2 / 12 / 1 |
| [17 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=rtv4&cut=0.35&subset=small&pair=halves-squares&t=180) | 17/37 | 19/37 | 17 | 0 | 2 | 18 | 2 / 13 / 0 |
| [24 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=vehicle&cut=0.35&subset=small&pair=halves-squares&t=180) | 18/45 | 19/45 | 17 | 1 | 2 | 25 | 2 / 12 / 1 |
| [24 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180) | 31/45 | 30/45 | 30 | 1 | 0 | 14 | 0 / 14 / 1 |
| [24 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=rtv4&cut=0.35&subset=small&pair=halves-squares&t=180) | 37/45 | 37/45 | 34 | 3 | 3 | 5 | 3 / 9 / 3 |

F2C17　YOLO11n **−1** · YOLO26s **+1** · RT-DETRv4-S **+2**

F2C24　YOLO11n **+1** · YOLO26s **−1** · RT-DETRv4-S **0**

![Counts of matched and unverified detections, including boxes found only with one layout](images/field-pair/campus-results.jpg)

## Which detections still need review?

The full set contains 37 eligible person boxes in camera 17 and 46 in camera 24. The extra box in the second view exceeds the size limit. Unverified counts use **all** eligible boxes, irrespective of the size filter. Unverified does not establish that a detection is wrong.

| Camera · model | Full | Halves | Overlap | Grid |
| --- | ---: | ---: | ---: | ---: |
| 17 · YOLO11n | 0 | 0 | 1 | 9 |
| 17 · YOLO26s | 0 | 3 | 5 | 13 |
| 17 · RT-DETRv4-S | 15 | 19 | 15 | 23 |
| 24 · YOLO11n | 7 | 49 | 48 | 96 |
| 24 · YOLO26s | 51 | 84 | 82 | 90 |
| 24 · RT-DETRv4-S | 82 | 105 | 105 | 101 |

## Run the model in the browser

Choose a YOLO model and press the run button. The tab verifies the WebAssembly runtime and model, then processes two **960 × 540 JPEG previews** with the selected layouts. No account, camera access or installation is required. The first use needs network access for the files. Drag the divider on either image, or move the slider with the arrow keys. The same split applies to both cameras. Use the A, B and side-by-side views to check boxes close to the divider.

![WASM inference on both resized previews with a synchronized divider between the two sets of detections](images/field-pair/campus-actual.jpg)

The live counter is the number of predicted person boxes across all sizes, with no label comparison. The timeline and report still show the offline evaluation of **1920 × 1080 originals**. JPEG compression, scaling and browser decoding may change predictions. Switching the time or a model setting clears the live result. Links restore settings and time. They never start inference or include predictions. RT-DETRv4-S runs only on a prepared local study server.

## Design fixed before viewing the images

We inspected the annotations and archive descriptions before picking the sample. We published both the rule and the chosen entries before retrieving these video members. The protocol intentionally favors scenes with many small people. The study is exploratory and provides no independent site or held-out event test.

[Published selection · 44de55f](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/two-view-selection.json) · [two-view-plan.json](../research/two-view-plan.json) · [two-view-selection.json](../research/two-view-selection.json) · [two-view-inputs.json](../research/two-view-inputs.json)

1. In ToCaDa scenario 2 we excluded entire views flagged for padding or reduced resolution. Among the remaining cameras, 17 and 24 had the largest counts of person or human annotations no taller than 60 units in the 960 × 540 annotation space.
2. For each of 316 integer starts we checked 15 common seconds. At each second we used the smaller count across cameras, capped at four. We chose the window with the largest sum, breaking ties by the number of seconds with at least two small boxes in both views, then by the earliest start. The chosen times are **03:00 through 03:14**. Both views have at least two such boxes at 14 of those times.
3. Count only positive-area annotations marked fully_visible=1 at exact integer times. Double the annotation coordinates to map to full resolution. Do not interpolate, fill missing categories, link people or align scenes using detections.
4. Index presentation timestamps from the first displayed frame of each stream. Use the nearest frame, preferring the earlier frame on a tie. Reject an absolute error over 50 ms. The offsets below measure sampling error within each video. They cannot establish that two shutters fired at the same instant.

| Camera | Time base | Minimum µs | Maximum µs | Max. absolute µs |
| --- | ---: | ---: | ---: | ---: |
| F2C17 | 1/30000 | 0 | 0 | 0 |
| F2C24 | 1/30000 | 0 | 0 | 0 |

Four layouts use one, two, two and nine calls per image. The two disjoint halves split at the middle. The overlapping windows each take 9/16 of the width and share the middle 1/8. After clipping, only centers on a window’s own side count. A center exactly on the midline belongs to the right. Grid tiles meet without overlap. Each view is processed at 640 × 640.

At each score cutoff (0.15, **0.35**, 0.51 or 0.65), match detections in descending score order, at most once per annotation, at intersection over union (IoU) ≥ 0.50. Match against all eligible person annotations before selecting the small ones. The main comparison uses 0.35 and small boxes. Unmatched detections are unverified. They can include people the annotations omit. The tables do not estimate precision, incident recall or false alarms per hour.

## Runtime per image

We used a single CPU thread. Each model ran twice to warm up, then processed every image three times in rotating layout order. Repeats had to return identical predictions. Timing covers input preparation, inference, decoding model outputs and mapping boxes back into the image. It excludes loading files, decoding videos and comparing annotations. Elapsed time varies by device.

Each cell shows a median over 45 measured images for one model, layout and camera. In total we timed 3,780 model calls and excluded six warm-ups.

| Model · ms | Full ×1 | Halves ×2 | Overlap ×2 | Grid ×9 |
| --- | ---: | ---: | ---: | ---: |
| 17 · YOLO11n | 23.0 | 46.9 | 47.1 | 204.8 |
| 17 · YOLO26s | 45.0 | 89.8 | 90.6 | 402.9 |
| 17 · RT-DETRv4-S | 79.6 | 159.3 | 159.7 | 714.0 |
| 24 · YOLO11n | 23.4 | 46.8 | 47.1 | 204.4 |
| 24 · YOLO26s | 45.3 | 90.6 | 90.8 | 401.3 |
| 24 · RT-DETRv4-S | 80.2 | 159.8 | 159.3 | 715.1 |

Darwin arm64 · Python 3.12.11 · OpenCV 4.12.0 · NumPy 2.2.6 · ONNX Runtime 1.32.0 · FFmpeg 8.1.1

## Rebuild the tables without images or models

From the project root with Python 3.10 or later. These checks recompute the counts, verify the selected inputs by digest and compare the saved results. They do not rerun neural networks.

The raw numerical log stores one four-bit match pattern per bin. Bits 0–3 mean full, halves, overlap and grid. Each bin gives a count and contains no positions. With three models, two cameras, four cutoffs, two size filters and six layout pairs, we obtain 288 settings. The page exports 4,320 rows, one per setting and second. The two CPU columns give the median of three runs on that frame, in microseconds. The CPU table above uses all 45 runs per view.

[two-view-runs.json](../research/two-view-runs.json) · [verify_campus.py](../research/verify_campus.py) · [two-view-study.json](../outputs/two-view-study.json)

~~~sh
python3 research/verify_campus.py
python3 -m unittest -q test_campus
~~~

## Repeat the inference locally

Review the terms first. Use the [export instructions](detector-trial.md) through the RT-DETRv4-S export and install the [CPU packages](../research/aerial-requirements.txt) in a Python 3.12 environment. The study profile retrieves the browser runtime and models and checks the locally exported graph. The local inputs stay under a private subdirectory of `work/`. Do not expose that directory. Use a new run name to repeat timings.

FFmpeg and FFprobe must be on PATH. The source server must honor HTTP range requests. The two selected compressed members total about 960 MB, plus the annotation file and headers. Allow at least 2 GB of free space. The input check covers CRC32, SHA-256, frame times and hashes of the 30 decoded BGR24 frames. If these differ, investigate the decoder version and stream before comparing results. The last two commands are optional. They use Node.js to build previews under the work folder and check the packaged sheets against the web page.

~~~sh
python offline.py prepare --profile study
python research/campus_source.py --prepare campus-run
python research/campus_source.py --check campus-run
python research/campus_frames.py --decode campus-run
python research/campus_trial.py --run campus-run
python research/verify_campus.py --run campus-run
node research/campus-previews.cjs --make campus-run
node research/campus-previews.cjs --check
~~~

[campus_source.py](../research/campus_source.py) · [campus_frames.py](../research/campus_frames.py) · [campus_trial.py](../research/campus_trial.py) · [campus-previews.cjs](../research/campus-previews.cjs)

## Two follow-up studies on brief gaps

We have fixed two further protocols. The first compares five local rules. The second compares the local recovery rule and five implementations in [Roboflow Trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1). A synthetic check showed that some trackers initially emit no number. We will report the number available at the start separately, then repeat the first observation once as a controlled intervention. Both studies reset after each second and use only detections. The two-view tables above measure detection at individual timestamps.

[one-second-plan.json](../research/one-second-plan.json) · [association-plan.json](../research/association-plan.json)

## Data, code and weights

Thierry Malon, Geoffrey Roman-Jimenez, Patrice Guyot, Sylvie Chambon, Vincent Charvillat, Alain Crouzil, André Péninon, Julien Pinquier, Florence Sèdes, Christine Sénac (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The archive notes report face and plate blurring. The [authors describe the recording and permissions](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/). Our CC BY 4.0 adaptation uses 15 stills per camera, one per second, from scenario 2, views F2C17 and F2C24. We omitted audio, resized to 960 × 540 and recompressed as two 3 × 5 JPEG sheets. The screenshots include these previews and our graphics. No original video, individual coordinates, filenames from a user’s device or model weights are served.

[F2C17](../media/campus-17.jpg) · [F2C24](../media/campus-24.jpg) · [ToCaDa / Source audit](../research/scene-audit.md)

The project code uses [Apache-2.0](../LICENSE). The linked YOLO model cards identify AGPL-3.0. RT-DETRv4 code is Apache-2.0. Check the checkpoint and export terms separately. No model file is included in this repository or demo archive.

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292)

<!-- scale-bands -->
## Which box heights account for the change?

We inspected the 30 images with reference outlines before running any detector. In F2C17, some boxes marked `fully_visible=1` cover the small part of a person visible behind parked vehicles. In F2C24, the supplied labels leave some visible people outside the eligible set. We kept all the original entries selected by the protocol. No timing or geometry adjustments were made.

[Published supplement · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/scale-strata-plan.json) · [scale_strata.py](../research/scale_strata.py) · [scale-strata.json](../outputs/scale-strata.json)

After the visual check and before inference we fixed three bands using the original height h in the 960 × 540 annotation grid. This describes the annotated box. It cannot establish distance or visibility. The score cutoff is 0.35. Each cell counts matches with the full frame → two halves → two overlapping crops. Camera 17 has just one box above 40 and at most 60 units high.

**One annotation on the boundary.** The published plan used binary64 coordinates and counted 20, 18 and 7 boxes in camera 24. The first check stopped before supplemental inference. One height is 20.000000000000001 when the original decimal coordinates are subtracted exactly. Subtracting their binary64 values gives 20. This table uses the written decimals, giving 19, 19 and 7. The demo lets you switch between both calculations. From the height chart, download the 36-row CSV with 18 rows for each calculation. We independently verified all 288 histogram cells for each calculation. The 45-box total, camera 17 and the main comparison stay the same.

| Camera | Height | Count | YOLO11n | YOLO26s | RT-DETRv4-S |
| --- | ---: | ---: | ---: | ---: | ---: |
| F2C17 | 0 < h ≤ 20 | 26 | 0 → 2 → 1 | 0 → 2 → 3 | 12 → 11 → 12 |
| F2C17 | 20 < h ≤ 40 | 10 | 0 → 3 → 3 | 3 → 4 → 5 | 4 → 5 → 6 |
| F2C17 | 40 < h ≤ 60 | 1 | 0 → 1 → 1 | 1 → 1 → 0 | 1 → 1 → 1 |
| F2C24 | 0 < h ≤ 20 | 19 | 0 → 1 → 0 | 0 → 5 → 4 | 3 → 12 → 12 |
| F2C24 | 20 < h ≤ 40 | 19 | 0 → 11 → 13 | 10 → 19 → 19 | 18 → 19 → 19 |
| F2C24 | 40 < h ≤ 60 | 7 | 5 → 6 → 6 | 7 → 7 → 7 | 6 → 6 → 6 |

[![Chart from the working demo comparing three annotated height bands for both cameras](images/field-pair/campus-height.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)

The supplement makes 1,260 additional inference calls on the verified frames. It preserves the larger box during matching and groups only the small subset afterwards. The three bands reconstruct all 96 small-box histogram cells at 0.35. A separate preprocessing and scoring implementation matched every one of the 288 cells across the three bands. The CSV adds 3 × 3 tiling and the boxes matched by only one layout.

After the primary local run, use the same work directory for the last command.

~~~sh
python3 research/scale_strata.py
python3 research/scale_strata.py --csv
python3 -m unittest -q test_scale_strata
python research/scale_strata.py --run campus-run
~~~
<!-- /scale-bands -->

<!-- one-second -->
## One-second study

**Precomputed results.** The images come from a staged recording. We simulated loss by removing observations. The camera kept recording. These data do not measure real occlusion.

[Explore the one-second test](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [Read the method and counts](one-second.md)
<!-- /one-second -->
