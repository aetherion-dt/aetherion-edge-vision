# A hard hat in eight pixels

[English](input-resolution.md) · [한국어](input-resolution.ko.md) · [日本語](input-resolution.ja.md)

[Explore object sizes](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=scale&width=640&lang=en) · [Compare boxes](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&lang=en) · [Project home](../README.md)

A person may still be easy to see when the details around their head have all but disappeared. How much height does a hard hat retain at the input to a detector? Then, if we change the route from video to model, which detections move? We answer those two questions with **different data**. Neither experiment measures compliance with helmet rules.

<a id="scale"></a>

## How much height survives a resize?

The median height in the helmet annotations was 23 coordinate units. On the assumed 1920 × 1080 grid, a 640-pixel-wide image gives a median height of **7.67 px**. The same calculation for people gives **39.67 px**. The median for one label says nothing about a particular person's head. We never paired the labels.

![Chrome showing the median height, eight widths and two coordinate conventions.](images/cadence/scale.jpg)

In the recorded example we count helmet rows below 8 px and person rows below 24 px. These cutoffs describe the distribution. No detector was run on this dataset. Choose another height or select a file in the interactive view.

| Active width | Helmet < 8 px · 2,245,512 rows | Person < 24 px · 2,004,306 rows |
|---:|---:|---:|
| 320 | 2,209,373 (98.39%) | 1,330,770 (66.40%) |
| 512 | 1,645,564 (73.28%) | 455,574 (22.73%) |
| 640 | 1,143,908 (50.94%) | 205,396 (10.25%) |
| 960 | 270,969 (12.07%) | 23,910 (1.19%) |
| 1280 | 32,421 (1.44%) | 4,041 (0.20%) |

**What moves the number?** We compare `(bottom − top) × width / 1920` with the selected height before rounding. A box exactly 8 px tall is excluded from the count below 8. Counting the bottom pixel too changes 50.94% to 46.22% (1,037,959 rows), with the same valid rows. Giving each of the nine files equal weight changes 50.94% to 52.61%. Individual files range from 37.67% to 71.01%. A file does not necessarily represent an independent site.

This is the width of the active image at a fixed aspect ratio. Padding adds no detail. Resizing to 960 px first and then shrinking a second time to 640 px still leaves a 640-pixel-wide input. Use the size estimate to plan a trial with larger inputs or a crop, then measure coverage outside the crop and latency.

### Why the counts disagree

[Chengfeng Wu and Khalid Mosalam, SARD v1](https://zenodo.org/records/23457780), 18 October 2026, Zenodo record 23457780, metadata revision 6, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Our transformations are filtering, counting and geometric projection. The chart and its screenshot show these derived counts. No SARD footage, individual coordinates, identifiers or feature vectors are included.

| Source | Unit | Count |
|---|---|---|
| Publisher's supplementary subset | Annotated frames and person boxes | 67,098 frames, 1,018,232 boxes |
| Nine text files | Lines with a label and coordinates | 6,705,147 rows, including 2,004,313 person rows |
| Text index | Distinct pairs of file name and first integer | 1,452,025 keys, including 521,518 with two or more person rows |
| Feature archive | Scalar metadata only | 75,965 requested frames in total. Seven files report complete extraction and 60,740 decoded frames in total. Two omit the decoded count. |

The public record does not resolve the mismatch. We keep the text keys separate from video frames and the feature files. We treated the final four values as left, top, right and bottom on a grid suggested by the observed limits. Requiring a positive area and coordinates inside that grid excluded 10 helmet and 7 person rows. We kept two repeated helmet geometries and one repeated person geometry within the same key and class. These repeats cannot explain the difference in counts. The audit was designed after the mismatch first appeared.

[Assumptions and archive hashes](../research/site-scale-plan.json) · [Aggregated JSON](../outputs/site-scale.json) · [Counting code](../research/site_scale.py)

<a id="video"></a>

## Does the same detector return the same boxes?

This second study uses six separately licensed clips. At 2 s and 4 s in each excerpt, we keep the detector and score threshold fixed and change the input. We check **people** in the two construction clips, station hall and warehouse, and **vehicles** in the two parking lots. The vehicle category includes cars, buses, trucks and motorcycles. The two scenes with smoke are not fire tests. The twelve observations come from six previously inspected sources and have no reference labels for this comparison.

[![At two seconds in the London construction clip, review detections using the original and the published excerpt. Both overlays use the published frame as a common background.](images/cadence/video.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=en)

*Screenshot from Chrome. We resized and annotated a frame from [Acabashi’s original](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm). The screenshot is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).*

**The count can change before compression.** For [YOLO26s at 0.35](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-viewport&lang=en), three person boxes became one when the image passed through a 960 × 540 canvas. One box remained at each subsequent stage. In the same scene, [RT-DETRv4-S at 0.51](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=rtv451&pair=fit-replica&lang=en) kept two through the first resize and produced one after H.264 encoding and decoding. These are predictions on one frame. The number of people present was not annotated.

**Equal counts can conceal different detections.** Try [the parking area at four seconds](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=80&net=scale35&pair=direct-viewport&lang=en). YOLO26s produced 27 vehicle boxes on each path. Only 26 paired by label and overlap. Across all 12 observations the direct and published paths differed in count on 9 frames for YOLO26s at 0.35 and 8 for RT-DETRv4-S at 0.51. Both times in the warehouse clip, neither model produced a person box at any tested cutoff on those two paths. Agreement alone cannot establish correctness.

**Checks on the inputs.** Chrome 159.0.8154.59, ONNX Runtime Web 1.22.0, WASM and FFmpeg 8.1.1. The 144 instrumented calls (12 frames × 6 paths × 2 models) all agreed with their unmodified worker controls. The second RT-DETRv4-S cutoff reuses the same predictions. All six re-encodes matched the corresponding public video frame by frame in decoded YUV. In 11 of 12 alignment checks the nominal frame was the unique closest luma match. At [parking, 2 s](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=40&net=rtv435&pair=direct-shipped&lang=en) the next frame (+50 ms) was slightly closer, 0.954201 versus 0.955608. We kept the specified timestamp and flagged it.

### What changed at each step

The first four numeric columns count **frames**. Read each row across to account for all 12. The next column counts box pairs and unpaired detections on each side, summed over the same frames. The last column is the mean absolute channel difference over the entire 640 × 640 RGB input (0–255). Each model is compared only to itself.

#### [YOLO26s · 0.35](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=en)

| A → B | All paired | Both empty | Equal count, unpaired | Count changed | Pairs / A only / B only | RGB MAE |
|---|---:|---:|---:|---:|---:|---:|
| direct → viewport | 2 | 2 | 2 | 6 | 107 / 10 / 2 | 12.279 |
| viewport → fit | 5 | 2 | 1 | 4 | 106 / 3 / 3 | 1.547 |
| fit → replica | 9 | 2 | 0 | 1 | 108 / 1 / 0 | 0.775 |
| replica → shipped | 10 | 2 | 0 | 0 | 108 / 0 / 0 | 0.000 |
| direct → shipped | 1 | 2 | 0 | 9 | 106 / 11 / 2 | 13.666 |
| direct → crop | 1 | 4 | 2 | 5 | 39 / 5 / 30 | — |

#### [RT-DETRv4-S · 0.51](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=rtv451&pair=direct-shipped&lang=en)

| A → B | All paired | Both empty | Equal count, unpaired | Count changed | Pairs / A only / B only | RGB MAE |
|---|---:|---:|---:|---:|---:|---:|
| direct → viewport | 4 | 2 | 1 | 5 | 88 / 3 / 11 | 17.862 |
| viewport → fit | 7 | 2 | 0 | 3 | 98 / 1 / 3 | 2.771 |
| fit → replica | 5 | 2 | 1 | 4 | 96 / 5 / 1 | 1.398 |
| replica → shipped | 10 | 2 | 0 | 0 | 97 / 0 / 0 | 0.000 |
| direct → shipped | 2 | 2 | 0 | 8 | 85 / 6 / 12 | 20.439 |
| direct → crop | 1 | 4 | 0 | 7 | 37 / 2 / 30 | — |

#### [RT-DETRv4-S · 0.35](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=rtv435&pair=direct-shipped&lang=en)

| A → B | All paired | Both empty | Equal count, unpaired | Count changed | Pairs / A only / B only | RGB MAE |
|---|---:|---:|---:|---:|---:|---:|
| direct → viewport | 2 | 2 | 0 | 8 | 144 / 7 / 10 | 17.862 |
| viewport → fit | 5 | 2 | 1 | 4 | 149 / 5 / 2 | 2.771 |
| fit → replica | 3 | 2 | 1 | 6 | 144 / 7 / 2 | 1.398 |
| replica → shipped | 10 | 2 | 0 | 0 | 146 / 0 / 0 | 0.000 |
| direct → shipped | 2 | 2 | 1 | 7 | 141 / 10 / 5 | 20.439 |
| direct → crop | 1 | 4 | 1 | 6 | 56 / 9 / 20 | — |

### Reading the comparison

The default view uses **precomputed** Chrome results. Both panels use the same public MP4 as their background. Only the coordinates, classes and scores come from the selected processing paths. A solid pair shares a P number. Dashed A or B boxes have no partner. Choose a number to zoom both panels to the same place. The zoom never changes the input to the detector.

**Run this frame here** loads YOLO26s and ONNX Runtime Web on demand. A keeps the recorded result from the public file decoded by FFmpeg. B runs the same model now on the browser-decoded frame using WebAssembly. Where WebCodecs is available, the preview checks the frame presentation time. Otherwise the UI warns that only the seek position was checked. Color handling and runtime versions can differ. No frame is uploaded. The model worker is terminated after each run. The study profile also supports a local RT-DETRv4-S export. The 12-frame table, CSV and links always refer to saved results.

### What each input path changes

| A → B | What changed |
|---|---|
| direct → viewport | Insert a Chrome RGB canvas at 960 × 540 before resizing for the model. |
| viewport → fit | Replace the canvas with FFmpeg bicubic scaling in YUV420. Interpolation, color conversion, padding and rounding may differ. |
| fit → replica | Encode the full resized excerpt with H.264, then decode it. This isolates one controlled encode and decode. |
| replica → shipped | Compare the fresh encode with the public MP4. Only identical YUV over every decoded frame qualifies as an exact reconstruction. |
| direct → shipped | Compare the endpoints. Any difference can span several stages. |
| direct → crop | Use the central half in each dimension. Keep boxes whose centers fall within that area and clip both sides to its edges. We exclude the outer 75% and skip the pixel comparison. |

After choosing frames at 20 fps, the offline decoder applies BT.709 where tagged and assumes BT.601 when the matrix is missing. We compare the scheduled frame with the public file at offsets of −100, −50, 0, +50 and +100 ms using the mean absolute luma difference. A tie or closer neighbor triggers an alignment warning. We never shift the timestamp to improve agreement.

We measure 640 × 640 RGB bytes right before normalization. YOLO26s preserves aspect ratio with padding. RT-DETRv4-S stretches the supplied image to a square. A pixel differs if any channel differs. For mean absolute error we divide the sum of channel differences in absolute value by three times the pixel count. The optional mask uses the projected active rectangle of the 960 × 540 input. The portrait video has 304 × 540 pixels of picture inside that frame. See the per-route image hashes and the worker control check in [the saved observations](../outputs/video-inputs.json).

We map the detections to the original unpadded image. Within one class, pair boxes greedily from highest intersection over union (IoU), requiring **IoU ≥ 0.50**. Break ties by A index then B index. A box is used at most once. We report all paired, both empty, equal counts with unpaired boxes, and different counts separately. Two empty outputs give no evidence that a scene was empty.

### Reproduce without downloading source videos

Use Python 3.12 from the repository root. The first command reads only the committed numeric observations and local provenance. It verifies the code and media digests and recomputes all 216 frame comparisons. The web demos and the previous command do not require either SARD archive.

~~~sh
mkdir -p work/input-lab
python3 research/video_input_report.py outputs/video-inputs.json work/input-lab/verified.json
cmp outputs/video-agreement.json work/input-lab/verified.json
python3 -m unittest test_prepare_inputs test_video_input_report
~~~

To recompute **object sizes**, install NumPy and curl. Listing the files is offline. The optional `--fetch` command checks the publisher metadata, then downloads just the two ZIP files (146,884,104 bytes). It verifies SHA-256 before installing each new file in the ignored `work/` directory. No archive is unpacked onto disk.

~~~sh
python3 research/prepare_inputs.py scale
python3 research/prepare_inputs.py scale --fetch
python3 research/prepare_inputs.py scale --check
python3 research/site_scale.py work/input-lab/scale/frame_by_frame_annotations.zip work/input-lab/scale/supplementset.zip work/input-lab/site-scale.json
cmp outputs/site-scale.json work/input-lab/site-scale.json
python3 -m unittest test_site_scale
~~~

### Rerun the Chrome workers

To recompute model outputs, use the [local study setup](detector-trial.md) through the RT-DETRv4 export, then prepare and serve the `study` profile. Skip the COCO runs. The measurement script needs FFmpeg and ffprobe with libx264 support, Python with NumPy and Pillow, Node.js, Chrome and `playwright-core`. The optional video download is 645,620,210 bytes. Only the **first 30,000,001 bytes** of the London source were pinned. The downloader requests precisely that range and refuses a whole-file response. The published clip uses the first eight seconds. No source upload is involved.

~~~sh
python offline.py prepare --profile study
python offline.py serve --profile study --port 8787
~~~

In a second terminal with the same environment, use a new output name for each run. The harness accepts only loopback requests on the selected port. The Python decoder passes frames in memory to the local test process. One worker captures model-input bytes. A second worker runs the unchanged app code and must produce the same boxes. Re-encoding can vary with the FFmpeg build. Keep any residuals visible.

~~~sh
python research/prepare_inputs.py video
python research/prepare_inputs.py video --fetch
python research/prepare_inputs.py video --check
PYTHON="$(command -v python)" node research/video-inputs.cjs http://127.0.0.1:8787/ work/input-lab/video work/input-lab/run-01.json
python research/video_input_report.py work/input-lab/run-01.json work/input-lab/comparison-01.json
node research/check-video-inputs.cjs http://127.0.0.1:8787/ --offline-inference
node research/check-site-scale.cjs http://127.0.0.1:8787/
~~~

### Sources and terms

The [project license](../LICENSE) applies to our code. Read the [media credits](../media/SOURCES.md) and the [ledger](../media/provenance.json) for excerpt times, authors, transformations and separate reuse terms. The footage and model weights each have their own terms. The [YOLO26s export](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) is listed under AGPL-3.0. For RT-DETRv4, check [upstream and export notes](detector-trial.md) before obtaining the weights. Neither model is bundled in this repository.

| Excerpt | Creator | Terms for the source |
|---|---|---|
| [works](../media/works.mp4) | Acabashi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [mdina](../media/mdina.mp4) | Frank Vincentz | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [hall](../media/hall.mp4) | Slleong | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [warehouse](../media/warehouse.mp4) | Huangdan2060 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [parking](../media/parking.mp4) | Supercircuits | [Public domain](../media/SOURCES.md) |
| [windsor](../media/windsor.mp4) | Marius Nilsen | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

[Study plan](../research/video-input-plan.json) · [Frame extraction](../research/video_input_frames.py) · [Chrome test](../research/video-inputs.cjs) · [Matching code](../research/video_input_report.py) · [Results](../outputs/video-agreement.json) · [Channel timing](channel-cadence.md)
