# Aetherion Edge Vision · Experiment notebook

[English](notebook.md) · [한국어](notebook.ko.md) · [日本語](notebook.ja.md)
[← Back to Edge Vision](../README.md)

> This is the earlier, chronological project record. Counts, screens and commands below describe the version under discussion. For the current setup, data scope and interpretation, start with the guide. Run commands from the repository root.

**Aetherion Co., Ltd. · 에테리온**

Compare computer vision models in your browser, review events from four video sources and reproduce the research locally. Start with one of 40 bundled samples. The six scenes on the home page support paired inference. This is an experimental tool for research and teaching.

[**Start here**](https://aetherion-dt.github.io/aetherion-edge-vision/) · [Video library](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html) · [Live monitor](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=tipper) · [Research results](https://aetherion-dt.github.io/aetherion-edge-vision/#trials) · [Test your device](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html) · [Setup](hardware.md) · [Licenses](../media/SOURCES.md)

## [Compare models on your own video](https://aetherion-dt.github.io/aetherion-edge-vision/)

Choose the model pair and target, then choose a local video or start the webcam. Both models receive the same image with its aspect ratio preserved. The tab releases the camera when hidden or stopped. No audio, video upload or recording. Allow downloads from Hugging Face and jsDelivr. The larger pair needs about 48 MB of weights. Sample replay always uses the original pair until you start inference.

![Compare models on your own video](images/focus.png)

© Frank Vincentz · [Mdina · CC BY-SA 3.0](../media/SOURCES.md#industrial) · [Playwright](../research/check-local.cjs)

## [Review four channels and export decisions](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=tipper)

Open **Channel health** after starting AI. Each channel retains the last 60 analyses. Hz uses video time. P95 includes image transfer and processing. Long gaps count intervals over one second between analyses. A loop or source change resets the window.

![Review four channels and export decisions](images/health.png)

Ds02006 · Rameshng · Alexis Jazz · Antti Makkonen · Sounds of Changes · [CC BY-SA 3.0 / Credits](../media/SOURCES.md) · [Playwright](../research/check-health.cjs)

Choose metadata only to discard event snapshots. Mark an event confirmed, false alarm or uncertain. Filter by channel and decision, then save CSV or JSON before stopping. Both omit images, filenames, camera IDs and wall-clock times. JSON includes channel metrics. Stop clears the list. Retention is limited to 40 events.

## [Explore three offline studies](https://aetherion-dt.github.io/aetherion-edge-vision/#trials)

![Explore three offline studies](images/studies.png)

We selected 240 images containing small people and 60 without people from COCO 2017 validation, excluding the two previous slices. At score ≥ 0.35 and IoU ≥ 0.50, the extra crop ran on 191 images. Small means box area below 1,024 px². Timing is the local CPU median. The paired 95% bootstrap interval for the small-person recall gain over YOLO26n was +21.60 to +29.35 percentage points across 2,000 image resamples. These figures apply to this slice only.

| Model | Small recall | False positives | CPU |
|---|---|---|---|
| YOLO26n | 25.0% | 73 | 15.0 ms |
| YOLO26s | 42.0% | 114 | 33.1 ms |
| YOLO26s + ROI | 50.5% | 151 | 62.5 ms |

The GMDCSA-24 inventory covers 160 recordings. We trained a regularized linear model on 48 clips from subjects 1–3 using 11 whole-clip motion features. The 37 clips from subject 4 gave 11 true positives, 5 false positives and 6 misses. On 100 external CAUCAFall v5 clips, the model caught 44 of 50 falls with 8 false positives. We developed this classifier after inspecting earlier baselines. It needs the full clip. Prospective validation and live alert timing remain open.

The separate v4-derived dataset contains 19,939 labeled pose rows. Requiring three consecutive horizontal poses raised first-alert recall from 30% to 40% but increased median lag from 4 to 5 source indices. A premature first alert counts as a false alarm and a missed fall. No interpolation. The v4 and v5 sets may overlap.

[ONNX](../research/scale_trial.py) · [GMDCSA-24](../research/full_cohort.py) · [CAUCAFall v5](../research/cauca5.json) · [CAUCAFall v4](../research/frame_trial.py) · [CC BY 4.0 / AGPL-3.0](../media/SOURCES.md#trials)

```sh
python3 research/scale_trial.py
python3 research/full_cohort.py
python3 research/external_all.py --mirror
node research/temporal-trial.cjs
python3 research/trajectory.py
python3 research/frame_trial.py
```

## [Benchmark your device and run offline](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html)

Try **Run benchmark** on the device page. No camera or installation is needed for the online test. Each model processes three public images in a fixed order, one warm-up and 12 timed passes. Export the individual durations as JSON. P50 and P95 include transfer to the worker. They describe one stream in the browser.

![Benchmark your device and run offline](images/device-bench.png)

For offline use, install Python 3.9 or later and open the repository directory. Run the first command while online. The other commands work without internet. Open [the local demo](http://127.0.0.1:8787/) and press Ctrl+C in the terminal to stop it.

```sh
python3 offline.py prepare
python3 offline.py check
python3 offline.py serve
```

The default pair profile downloads 93 MB for home comparisons, this benchmark and vehicle monitoring. Add `--profile all` to all three commands for all 13 model files and the runtime (419 MB total). Files stay under `work/offline` and are checked against SHA-256 before serving. The archive excludes this cache. Keep the local server on loopback. External documentation and source links still need internet.

[ONNX Runtime Web 1.22.0](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) · [SHA-256](../research/ort-web.json) · [Playwright](../research/check-offline.cjs) · [Hardware](hardware.md) · [Licenses](../media/SOURCES.md)

## [Run both models in your browser](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper)

Choose one of six clips and select **Run both models**. The first run downloads about 21 MB of weights plus ONNX Runtime. Two WASM workers process the same image. The divider reveals each result once both are ready. Pause and seek to rerun a frame. The bars show elapsed worker time including preprocessing. Playback can skip samples on slower devices. Ending the comparison restores the 5 Hz replay.

![Run both models in your browser](images/dual.png)

Ds02006 · [Public domain](../media/SOURCES.md) · [Playwright](../research/check-dual.cjs)

### [Distant fires](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=fires) · [4 CH](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor)

Eight frames per clip at one-second intervals. We marked one region around all visible flames in each frame. The table counts frames with a box center inside that region and frames with a box matching its extent (IoU ≥ 0.50). Separate windows can produce several small boxes. Both scenes contain flames throughout, so this does not measure false alarms on ordinary footage.

| Distant fires | Score ≥ | Center inside | IoU ≥ 0.50 |
|---|---|---|---|
| [Windsor](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=windsor) | 0.10 / 0.25 | 8 / 8 | 5 / 3 |
| [Grozny](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=grozny) | 0.10 / 0.25 | 8 / 8 | 0 / 0 |

[python3 research/fire_distance.py](../research/fire_distance.py) · [CC BY 3.0](../media/SOURCES.md#fire-distance)

## [Compare two models on the same frame](https://aetherion-dt.github.io/aetherion-edge-vision/)

Drag the divider, then scrub through six scenes. The overlays are precomputed at 5 Hz over 260 paired samples. Counts cover the full frame. Bars show median CPU processing time after warm-up. Choose **Run AI in your browser** for local inference with the scene’s browser preset.

![Compare two models on the same frame](images/home-v2.png)

© Frank Vincentz · [Mdina · CC BY-SA 3.0](../media/SOURCES.md#industrial) · [40 clips](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html) · [4 road clips](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=roads)

### [One truck, ten frames](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper)

A filled square means a truck detection matched the hand-drawn box (score ≥ 0.25, IoU ≥ 0.50). These are repeated views of one vehicle. False positives elsewhere are unscored. This pilot cannot establish overall accuracy.

| Time (s) | 0 | 0.8 | 1.6 | 2.4 | 3.2 | 4 | 4.8 | 5.6 | 6.4 | 7.2 | Σ |
|---|---|---|---|---|---|---|---|---|---|---|---|
| YOLO11n | ■ | ■ | ■ | ■ | ■ | ■ | ■ | ■ | ■ | ■ | 10/10 |
| YOLO26n | ■ | ■ | ■ | □ | ■ | ■ | ■ | □ | ■ | □ | 7/10 |

[python3 test_home.py](../test_home.py) · [ONNX](../research/home_compare.py) · [JSON](../outputs/home-compare.json)

## [Review industrial footage with live TCN + SigLIP](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=warehouse&compare=live)

Select **Start AI**. Three real industrial clips play alongside a staged indoor fall. For your own file or webcam, choose **YOLO26n · Pose** on its channel. The optional vision model downloads about 99 MB on first use. Only the pose channel runs the combined check.

![Review industrial footage with live TCN + SigLIP](images/visual.png)

© Huangdan2060 · Frank Vincentz · Acabashi · Alam et al. · [CC BY-SA 4.0 / Credits](../media/SOURCES.md#industrial) · [3 / 40](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=industrial)

The worker compares a crop of one tracked person against five descriptions. A joint signal requires a fresh TCN 48 score ≥0.50 and a positive SigLIP margin for lying on the floor over the other four descriptions. Both refer to the same media timestamp. No future frames are used. Busy workers skip frames, and results more than 1.5 seconds behind the analyzed frame are discarded. Scores are for review only. Crops stay in the browser.

**Fixed 5 Hz replay** · Both models responded to the forward fall at 3.2 s and the seated fall at 2.8 s. Neither produced a joint signal in the backward fall, half-scale composite, pickup or sitting controls. These are video timestamps, not detection delays. Browser timing and resizing differ from this offline run.

### [Compare crops in Mdina](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=ppe&clip=mdina)

| Selected targets | Full | Full + 2 crops | Full + 6 crops |
|---|---:|---:|---:|
| Mdina · Helmet | 0/3 | 2/3 | 3/3 |
| Rooftop · Bare head | 6/6 | 6/6 | 6/6 |

Select the crop comparison and choose two or six regions. Each frame requires three or seven passes. A reviewer marked selected head centers before inference at 1, 4 and 7 s. A same-class box at score ≥0.35 must contain the point. Other detections are unscored. This measures selected targets, not precision, a safety violation or independent subjects. At 0.10, smoke appeared in 3/3 warehouse samples and 0/6 control samples. All positives come from a single event.

[Media](../media/industrial.json) · [Labels](../research/industrial-truth.json) · [PPE / Smoke](../research/industrial-scores.json) · [TCN + SigLIP](../research/causal-results.json)

<details><summary>Python 3.12 · Node.js · Chrome · playwright-core</summary>

```sh
python research/industrial_eval.py
python research/scene_inputs.py
node research/causal.cjs
python research/causal.py
# quickstart.py + Chrome
node research/check-visual.cjs
```

</details>

## [Seven new clips for live inference](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=new)

Open a clip and select **Run on sample**. The two fire excerpts show the same incident from a distance. Both construction clips show workers wearing helmets. Use them to examine missed helmets and false alarms. Three staged falls show a person falling forward, falling backward and falling from a seated position. These are demonstration clips, with no frame-level ground truth.

[Open four cameras](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=roof) · [Flames between buildings](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=roof) · [Roof and wall](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=facade) · [Crane crew](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=ppe&clip=crane) · [Work platform](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=ppe&clip=platform) · [Walking forward](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fall&clip=forward) · [Falling backward](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fall&clip=backward) · [From a seated position](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fall&clip=seated)

![Seven new clips for live inference](images/scenes.png)

**Distant objects** · In the browser demo, select Fire or PPE and enable the two extra crops. On 45 frames per clip at 5 Hz, adding both crops raised the number of frames with a helmet candidate from 37 to 44 (crane) and a flame candidate from 39 to 40 (roof). Platform helmets and façade flames stayed at 45. No-helmet flags on the crane clip rose from 24 to 29. These are unverified detections, not accuracy scores.

`python research/strip_eval.py work/ab` · ONNX Runtime CPU · `ppe.onnx` / `fire.onnx` ([SHA-256](../browser-models.json)) · ≥ 0.35 · 960×540 + 2 × 540×540

© Local Black Biz · Acabashi · Alam et al. · [CC BY-SA 4.0 / Credits](../media/SOURCES.md#scenes) · [SHA-256](../media/scenes.json)

## [Four-channel incident review](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=mixed)

Select **Start AI** to watch flames, smoke, helmet use and a staged fall in four separate feeds. Select a counter to filter the event list. Each channel runs one model. Enable WebGPU before starting, or leave it off for WASM. Turn on the TCN comparison for two live pose scores, trained on 16 and 48 clips respectively. Neither score raises an alert.

![Four-channel incident review](images/mixed.png)

© Local Black Biz · Acabashi · Alam et al. · [CC BY-SA 4.0 / Credits](../media/SOURCES.md#mixed)

**Offline evaluation** · We reused subject 4 from GMDCSA-24 for all three methods. The larger model trained on subjects 1–3. The 24 clips come from a separate room, but were already examined in prior experiments. The table uses the mean of the top three valid logits per clip. The fusion rule also requires a positive SigLIP floor-lying margin within 0.4 s of a nonnegative pose logit. This can use future frames.

| Method | Falls found | False alarms | Precision |
|---|---:|---:|---:|
| TCN 16 | 5/12 | 5/12 | 50.0% |
| TCN 48 | 6/12 | 5/12 | 54.5% |
| TCN 48 + SigLIP | 6/12 | 4/12 | 60.0% |

[TCN 16 / 48](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=paired&compare=tcn) · [JSON](../expanded-report.json) · [SigLIP](../research/visual24.json)

**Tracking** · Optional reconnection retains a local track number for up to 0.95 s. It discards old pose history after 0.55 s. Suppressing three samples at 5 Hz produced 51 reconnections across 34 overlapping construction windows and 56 across 34 corridor windows. The parking sample had no eligible windows. These counts do not establish that identities were matched correctly.

**External check** · On 80 synthetic stills, YOLO26n Pose matched 79/80 lying and 2/6 standing annotations at score ≥0.25 and IoU ≥0.5. This tests localization only. No synthetic footage is presented as real.

**Smoke** · A low exploratory threshold of 0.10 flagged four of six frames from one fire and all three glare-heavy night parking frames. No visible smoke was flagged in the 18 other construction and gate control frames. At 0.35 the model missed all six fire frames. Review every alert. Do not use this demo as a fire alarm.

[YOLOv8n](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke) · [Simuletic](https://huggingface.co/datasets/Simuletic/fall-detection-dataset) · [IoU](../research/synthetic80.json) · [ID](../research/recovery.json) · [CPU](../research/smoke-probe.json)

<details>
<summary>Edge deployment and reproduction</summary>

For a CPU trial, use a small computer with Python 3.12 and curl. Run the commands from the repository root. The probe checks the model hash, reads 27 frames and reports the execution providers and latency. On an Apple M4 Pro with two CPU threads, median / p95 was 5.98 / 7.15 ms including preprocessing and inference but excluding video decoding. This is a smoke-only test.

```sh
python3.12 -m venv work/edge
work/edge/bin/python -m pip install numpy opencv-python-headless onnxruntime
work/edge/bin/python research/edge_probe.py
```

For Jetson Orin Nano Developer Kit, install a compatible JetPack image with TensorRT using NVIDIA’s instructions. Check firmware compatibility before flashing. The first command below inspects the board, the second runs a 20-second TensorRT FP16 benchmark on generated inputs. It requires trtexec. The final command is optional and requires a JetPack-compatible ONNX Runtime build with the TensorRT provider in a separate environment. If no TensorRT nodes execute the probe fails. Jetson hardware has not been measured.

[NVIDIA JetPack 6.2.1](https://developer.nvidia.com/embedded/jetpack-sdk-621) · [ONNX Runtime TensorRT](https://onnxruntime.ai/docs/execution-providers/TensorRT-ExecutionProvider.html)

```sh
python3 research/jetson.py
python3 research/jetson.py --run
python3 research/edge_probe.py --provider Tensorrt
```

Python 3.12 · [lab-requirements.txt](../research/lab-requirements.txt) · Node.js · curl · [gap.onnx](../research/locked.py) · [SigLIP](../research/search.py)

```sh
python research/cohort.py --extend
python research/drop_eval.py --extract
python research/align_visual.py
python research/expanded.py
node research/test-expanded.cjs --compare
node research/recovery.cjs
python research/pose_external.py
```

</details>

## [Compare live pose scores and GPU inference](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=paired&compare=tcn)

Enable **WebGPU** before starting and select **Fall samples at 1×** for normal playback. Each channel shows its execution provider. If WebGPU is unavailable the worker tries WASM. TCN scores use up to five observations per second per track. Missing joints, a new track or a gap over 0.55 s may interrupt scoring. The scores are uncalibrated and never trigger events.

**Offline comparison** · The frozen time-aware temporal convolutional network (TCN) was trained on 16 clips of subject 1. We replayed the same 5 Hz poses for both methods on 72 previously studied GMDCSA-24 clips from subjects 2–4. The single-person rule found 11/36 falls and flagged 2/36 daily activities. The streaming TCN found 26/36 but flagged 23/36 daily activities. A clip counts once if a score reaches 0.5 after three consecutive valid samples. This evaluation uses the highest-confidence pose per frame and retains missing steps. The live desk tracks each person separately. CAUCAFall v5 is pending because the host returned HTTP 403.

**Runtime** · Apple M4 Pro, Chrome 158, YOLO26n Pose, 20 matched frames after three warm-ups per provider. Median / p95 worker time was 174 / 176 ms for single-thread WASM and 16 / 18 ms for WebGPU. Some operations may use the CPU. Decode, model loading, tracking and display are excluded. The number of detections at 0.25 matched on 20/20 frames. This does not measure accuracy or end-to-end throughput.

![Compare live pose scores and GPU inference](images/gap-desk.png)

© Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [TCN](../research/gap_results.json) · [WebGPU / WASM](../research/runtime-results.json) · [CAUCAFall v5](../research/external-four.json)

The bundled [gap-head.json](../gap-head.json) contains the project’s temporal coefficients trained on derived poses from subject 1. Credit Alam et al. for the source videos. External detector weights are downloaded separately. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

<details>
<summary>Chrome · playwright-core · Node.js · Python 3.12 · work/six/gap.onnx</summary>

```sh
# quickstart.py + Chrome
node research/bench-runtime.cjs
node research/test-gap.cjs
# research/locked.py → work/six/gap.onnx
python research/cohort.py --extend
python research/drop_eval.py --extract
python research/export_gap.py
python research/gap_check.py
node research/gap_eval.cjs
# CAUCAFall v5 · optional
python research/external_four.py /path/to/verified-avi-directory
```

</details>

## [Four-channel pose review](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=paired)

Select **Start AI**. The four public pose clips play at 0.25× to preserve more observations. Local files and cameras run at normal speed. A gap over 0.55 s breaks pose history. Dashed boxes mark the last position after a sudden drop and loss of tracking. Review these separately from fall candidates. The paired clip combines two takes of one actor.

![Four-channel pose review](images/pose-desk.png)

© Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [ONNX](../browser-models.json)

**Frame precision / recall (%)** · One visual review of 27 frames from nine clips. Exclude six ambiguous bare-head labels. A bare head alone does not establish a violation. A hit anywhere in the frame counts, so incorrect locations can still score. This is a small development set with repeated scenes. The two flame excerpts share one incident.

| Method | Passes | Flame | Helmet | Bare head |
|---|---:|---:|---:|---:|
| Full frame | 162 | 66.7 / 100.0 | 100.0 / 100.0 | 100.0 / 100.0 |
| Both crops + full | 486 | 42.9 / 100.0 | 81.8 / 100.0 | 100.0 / 100.0 |
| Adaptive + full | 267 | 50.0 / 100.0 | 90.0 / 100.0 | 100.0 / 100.0 |
| Full + spatial check | 162 | 83.3 / 83.3 | 100.0 / 77.8 | 100.0 / 83.3 |
| Adaptive + spatial check | 267 | 50.0 / 83.3 | 100.0 / 77.8 | 100.0 / 83.3 |

The offline replay uses a 0.35 cutoff. Each scored frame has two preceding samples 0.2 s apart. Adaptive mode adds one crop for a weak, narrow detection or periodically probes alternating sides. The spatial check requires a same-class overlap (IoU ≥ 0.15) in one of the last two observations within 2 s. Full frame with spatial confirmation had fewer flame false positives (3 → 1), but missed one positive. Passes are model calls, not elapsed time.

**Fall review at 5 Hz** · Score only the first candidate per clip against a coarse onset window. Forward and backward falls triggered at 3.6 and 4.6 s. The seated fall and half-scale composite were missed. Neither pickup nor sitting triggered an alert. Precision 2/2, recall 2/4. The composite produced a separate lost-track review at 2.6 s. It simulates smaller subjects and cannot validate real crowds. In 39/201 frames at least one pose was uncertain or no person was tracked. Browser timing varies.

[scene_truth.json](../research/scene_truth.json) · [scene_results.json](../research/scene_results.json)

```sh
python research/scene_inputs.py
node research/scene_eval.cjs
node research/check-scene.cjs
```

## [Live camera desk](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html)

Select **Start AI** to run four public clips. Use the source menu on each tile for a local video or an available camera. Grant access only to cameras you intend to use. Choose distinct device names after granting permission. HTTPS or localhost is required. The camera menu uses browser media devices. Network streams require the local edge service.

![Live camera desk](images/dispatch.png)

© Acabashi · Government of Odisha · Sounds of Changes · [CC BY-SA 4.0 / Credits](../media/SOURCES.md#dispatch)

One worker analyzes channels in turn. Choose person, vehicle, helmet absence or flame detection per channel. Switch to live video for smooth playback. The analysis view shows boxes on the sampled image, processing milliseconds and the latest per-channel sampling rate. Models download separately. Low rates can miss brief events.

In standard mode, two successive observations at or above the limit create a candidate. Two below the limit rearm it. A new playback loop resets the rule. The threshold for flame and missing helmets is one. Select an event to inspect the capture and mark it reviewed. The tab keeps at most 40 snapshots in memory. Stop and erase disconnects cameras and removes the list. No video upload or persistent identity. Use only with permission. Research use only.

The two construction views are from the same site. The parking examples cover night-time two-wheeler parking and a vehicle gate control. Numbers below count frames with at least two detections out of 45 at 5 Hz, with score ≥ 0.35. There are no reference counts or measured distances. The original retrieval study still uses 16 samples.

| 9 s × 5 Hz | YOLO11n · Person | RF-DETR Nano + ROI · Person | YOLO11n · Vehicle |
|---|---:|---:|---:|
| [Deck](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=deck) | 0 | 45 | 0 |
| [Rig](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=rig) | 44 | 45 | 0 |
| [Puri](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=puri) | 0 | 12 | 0 |
| [Gate](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=gate) | 0 | 2 | 43 |

[SHA-256](../media/dispatch.json) · [JSON](../outputs/dispatch.json) · [Python](../research/dispatch.py) · `python3 research/dispatch.py`

## [21–30 · Motion and detection](https://aetherion-dt.github.io/aetherion-edge-vision/experiments.html)

[RF-DETR Nano · ONNX Runtime Web](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=rf&clip=works) · [A/B · 5 Hz](https://aetherion-dt.github.io/aetherion-edge-vision/range.html) · [JSON](../outputs/extension.json) · [CC BY 4.0](../media/SOURCES.md)

Choose English, 한국어 or 日本語 in the public demo. Selection stays in this browser. The catalogue links to 160 source clips by metadata. The 40 bundled samples include one synthetic clip.

![Motion and detection](images/experiments.png)

Zoom raised small-person hits from 82 to 132 of 276 and false positives from 70 to 96 on 100 COCO images. The temporal classifier detected 7 of 12 falls and flagged 9 of 12 daily activities on new clips of the same three test subjects. These are clip labels. Field alert latency and cross-site performance remain unverified. Tracking scores use synthetic inputs only.

### [Fall evidence · TCN × SigLIP](https://aetherion-dt.github.io/aetherion-edge-vision/fusion.html)

Select a clip, load its original from GitHub on demand and scrub the 5 Hz graph. The browser verifies SHA-256. No additional RGB clips are bundled. TCN uses the mean of its three highest valid logits. SigLIP compares lying on the floor with standing or walking, sitting, lying on a bed and bending over. Keep a TCN alert if the highest visual margin exceeds the threshold. On the same 24 clips, a zero threshold left all decisions unchanged. Raising it to 1 reduced false alarms but doubled misses. These are exploratory clip decisions, with no event onset labels.

![Fall evidence](images/fusion.png)

| SigLIP Δ | TP | FP | FN | TN |
|---|---:|---:|---:|---:|
| TCN | 9 | 6 | 3 | 6 |
| > 0 | 9 | 6 | 3 | 6 |
| > 0.5 | 7 | 4 | 5 | 8 |
| > 1 | 6 | 2 | 6 | 10 |

[JSON](../outputs/fusion.json) · [Python](../research/fusion.py) · [GMDCSA-24 v2.0 · CC BY 4.0](https://zenodo.org/records/12921216) · [SigLIP · Apache-2.0](https://huggingface.co/google/siglip-base-patch16-224/tree/7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed)

```sh
# work/six/tcn.onnx + outputs/locked.json
python3 research/drop_eval.py --extract
python3 research/search.py --install
python3 research/fusion.py
```

### [Missed falls and false alarms](https://aetherion-dt.github.io/aetherion-edge-vision/experiments.html#paired-eval)

GMDCSA-24 subjects 2–4, clips 09–12 per class. On 12 falls and 12 daily activities at 5 Hz without masking, the frozen TCN missed 3 falls and raised 6 false alarms. The torso-relative descent rule missed 9 and raised 1. This trade-off does not support changing the live default. The lower 20% mask removes keypoints after inference. The test reuses participants and rooms.

![Missed falls and false alarms](images/paired-check.png)

[JSON](../outputs/drop-eval.json) · [Python](../research/drop_eval.py) · `python3 research/drop_eval.py --extract`

| COCO · score ≥ 0.35 · IoU ≥ 0.5 | TP | FP | FN | Recall · < 1024 px² |
|---|---:|---:|---:|---:|
| YOLO26n | 246 | 27 | 259 | 26.4% |
| D-FINE Nano | 350 | 272 | 155 | 48.6% |
| RF-DETR Nano · 384 | 275 | 70 | 230 | 29.7% |
| RF-DETR Nano + ROI | 333 | 96 | 172 | 47.8% |

Run the offline server check with Python 3, then open the demo. Browser inference downloads model weights on demand.

```sh
python3 research/preflight.py
python3 quickstart.py
```

[COCO](../research/range_eval.py) · [PPE CNN](../research/safety_train.py) · [TrackEval 1.3.0](../research/world.py) · [GMDCSA-24](../research/catalogue.py)

```sh
node research/world.cjs
python3 research/world.py
python3 research/catalogue.py
python3 research/safety_train.py
python3 research/range_eval.py
# GMDCSA-24 · locked.json + work/six/*.onnx
python3 research/cohort.py --extend
python3 research/locked.py --extend
```

## [13–20 · Research workspace](https://aetherion-dt.github.io/aetherion-edge-vision/)

[Distance experiment](https://aetherion-dt.github.io/aetherion-edge-vision/range.html) · [D-FINE Nano](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=dfine&clip=works) · [Video library](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html) · [Device checks](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html)

![13–20 · Research workspace](images/overview.png)

© [Acabashi](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SOURCES](../media/SOURCES.md)

Run the public replay with Python 3. Browser inference fetches weights separately. No camera or network stream starts automatically.

```sh
python3 quickstart.py
```

| COCO · 100 | Small-person recall | Precision | F1 | CPU p50 |
|---|---:|---:|---:|---:|
| YOLO11n | 27.5% | 88.9% | 64.4% | 14.0 ms |
| YOLO26n | 26.4% | 90.1% | 63.2% | 15.0 ms |
| D-FINE Nano | 48.6% | 56.3% | 62.1% | 23.5 ms |
| YOLO26n + ROI | 34.8% | 88.3% | 67.8% | 29.9 ms |

**13–14**　A new COCO val2017 slice excludes all 200 previous IDs. In descending ID order take 80 non-crowd images with ≥2 people and at least one person box under 1,024 px², plus 20 without people. These are small image regions, not physical distances. Greedy score ordering at 0.35, IoU ≥0.50, 505 people including 276 small boxes. D-FINE uses 640-square resize and person argmax, YOLO uses letterboxing and NMS. Different score calibration and postprocessing limit comparisons. The zoom pass uses one half-width, half-height crop around clustered small candidates on 75 images. It improved F1 here at roughly twice the processing time.

![Distance experiment](images/range.png)

Slleong · [CC0](../media/SOURCES.md)

**15–16**　Removing two observations before each endpoint reduced overlap-only continuity to 16/18 links. Optional local velocity prediction retained 18/18 on these five sparse paths. No HOTA or IDF1 claim. With a temporal overlap gate, bare-head matches fell from 5/11 to 4/11. At 5 Hz the flame filter reduced crowd candidate samples from 57 to 23, but also reduced small-flame samples from 36 to 6. These are candidate counts. No change to live PPE or fire defaults. The earlier fall benchmark remains the reference.

**17–20**　The library shows precomputed SigLIP peaks at 1 Hz for eight prompts. Run custom English queries locally. The spatial view draws normalized image coordinates with an optional tilt. No metric calibration. In a separate alternating CPU test D-FINE INT8 was smaller but slower than FP32 (4.81 vs 15.43 MB, 31.2 vs 23.0 ms median). The tested browser lacked ConvInteger support, so only FP32 runs in the browser. This research preview still needs independent site evaluation, long runs and hardware validation.

<details>
<summary>Reproduce · Python 3.12 / uv / Node.js / curl</summary>

```sh
uv venv work/arena --python 3.12
uv pip install --python work/arena/bin/python -r research/lab-requirements.txt
work/arena/bin/python research/distant.py
work/arena/bin/python research/range_eval.py
work/arena/bin/python research/edge_precision.py
work/arena/bin/python research/signal_eval.py
node research/monitor.cjs
work/arena/bin/python research/search.py --install
work/arena/bin/python research/moments.py
work/arena/bin/python research/moments.py --query "people walking at a train station"
python3 -m unittest test_range
python3 research/package_demo.py --check
python3 research/package_demo.py
```

[COCO](../outputs/range.json) · [FP32 / INT8](../outputs/precision.json) · [SigLIP](../outputs/moments.json) · [JSON](../outputs/monitor.json)

</details>

## [Phases 6–12 · Validation lab](https://aetherion-dt.github.io/aetherion-edge-vision/lab.html)

[Scene retrieval](https://aetherion-dt.github.io/aetherion-edge-vision/lab.html#search) · [Recovery](https://aetherion-dt.github.io/aetherion-edge-vision/lab.html#checks) · [ONNX](../outputs/locked.json) · [SigLIP](../outputs/retrieval.json) · [SmolVLM](../outputs/captions.json)

On 24 held-out clips, the time-gap TCN found 9/12 falls but raised 6 false alarms in 12 daily activities. The rule found 6/12 with no false alarms. The live default is unchanged. Compare all four methods by participant, sampling rate and joint masking.

![Phases 6–12 · Validation lab](images/validation.png)

<details>
<summary>Methods and reproduction</summary>

**06 · Operations**　Filter up to 100 pending alerts by channel alias, type and time. The tab retries failed audio scheduling on refresh and suppresses duplicate IDs. Admins can download the last 50 scoped audit entries. Use one normalized rectangle per input. Keep the service on loopback.

**07–08 · Evaluation**　GMDCSA-24 v2.0, first eight files per class for participant 1 in room 1. First four per class for each of participants 2–4 in rooms 2 and 3, evaluated after freezing. Class labels come from folders. Check participant, room and content hashes. Same data source throughout. No independent dataset, event onset or four-action evaluation. Use this split only as a development reference in future rounds.

YOLO26n Pose, highest score ≥0.25, 5 Hz, no face points. The rule checks posture and hip drop. Frame MLP, causal TCN and TCN with time since valid observation use binary clip labels and mean top-three logits at cutoff zero. Fewer than three valid samples produce abstention. Recall includes abstained positives. Removing the lowest 20% of joints by image height is a coordinate mask. The setting at 2.5 Hz skips alternate observations. These small, mostly single-person clips do not measure crowd tracking.

**09–10 · Search and evidence**　SigLIP ranked 16 previews for eight curated English queries. Mean Recall@5 was 1.00 on this tiny list. The text box filters titles. Image similarity uses the same embeddings. SmolVLM ran locally on one still per clip. A conservative single review flagged unsupported details in 10/16 drafts. Median generation including preprocessing was 2,631 ms, highest sampled process RSS 2,664 MiB. Descriptions are optional and never change alerts. Review again if text changes.

**11–12 · Local shadow test**　Three CPU ONNX exports passed numerical checks at two lengths. Two clean temporary slots on one Mac switched from frame to gap and back, then rejected corruption. No live switch. The 60 s four-input loopback run used pose only. A separate two-input run recovered ten times in ≤3.113 s. The report measures time until first review, including queueing. A new physical device, 24 h soak, seven-day field run, operator time and independent testing remain open.

Review local train.json and pass its printed digest only after accepting the labels. The public report records the original approval hash. Keep external weights and private samples in work/. Use the existing edge environment for the final commands, one at a time.

```sh
uv venv work/six/env --python 3.12
uv pip install --python work/six/env/bin/python -r research/lab-requirements.txt
work/six/env/bin/python research/cohort.py
work/six/env/bin/python research/locked.py
cat work/six/train.json
read -r APPROVED_SHA256
work/six/env/bin/python research/locked.py --approve "$APPROVED_SHA256"
work/six/env/bin/python research/shadow.py test
work/six/env/bin/python research/search.py --install
work/six/env/bin/python research/caption.py --install
work/six/env/bin/python research/audit_captions.py
```

```sh
python research/wall_check.py --seconds 60
python research/reconnect_check.py
python edge.py --region 1:0.3,0.25,0.7,0.85 media/fall.mp4
python research/pilot_report.py work/events.sqlite3 --days 7
```

[Alam et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC11416611/) · [CC BY 4.0](https://zenodo.org/records/12921216) · [ONNX / SigLIP / SmolVLM](../media/SOURCES.md)

</details>

## [Phase 5 · Field tracking](https://aetherion-dt.github.io/aetherion-edge-vision/field.html)

[Station walkway](https://aetherion-dt.github.io/aetherion-edge-vision/field.html?clip=hall) · [Parking control](https://aetherion-dt.github.io/aetherion-edge-vision/field.html?clip=parking) · [Composite fall](https://aetherion-dt.github.io/aetherion-edge-vision/field.html?clip=paired) · [Run locally in your browser](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi)

Use the shared menu to return home, go back or change themes. The synchronized videos use precomputed predictions. Live mode runs YOLO26n Pose and local tracking on a sample, webcam or file. Track numbers expire and may change after occlusion. The multi-model PPE experiment is replay only.

![Phase 5 · Field tracking](images/field-tracks.png)

© Acabashi · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SOURCES](../media/SOURCES.md)

A uses YOLO11n Pose, simple IoU links for display and a single-person fall rule. B uses YOLO26n Pose with two-pass IoU association, separate posture histories and a body-relative drop with a wide-box check. Of 18 one-second links on five hand-picked paths, A retained 14 IDs across adjacent samples and B retained 18. This sparse diagnostic cannot establish tracking accuracy across the scene.

The staged fall first triggered at 2.8 s in both runs. Only B triggered on the side-by-side composite of the same participant falling and picking up an object. Only A triggered during sitting. For PPE, B combines YOLO11n full frame and overlapping crops with YOLO26s full frame, checks the upper body and abstains on bare-head boxes under 20 px on the short side. Bare-head point matches went from 4/11 to 5/11 and helmet matches stayed 16/16. Small real hazards may be missed. These clips informed tuning. No independent test or production safety claim.

<details>
<summary>Reproduce · Node.js + uv + curl</summary>

```sh
uv run --python 3.12 --with opencv-python --with onnxruntime==1.32.0 python research/field.py
node research/check-field.cjs
```

[ONNX SHA-256](../browser-models.json) · [JSON](../outputs/field.json) · [IoU](../track.js)

</details>

## [Phase 4 · Model comparison](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html)

[Distant pedestrians](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=crossing) · [3×3](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=crowd&tile=1) · [Vehicles](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=berlin) · [PPE points](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=site)

Compare the same decoded frame. Try the distant pedestrians, change the score cutoff or switch B to nine tiles. The green button downloads both models and runs them locally in sequence, once after warm-up. The lower panel always shows offline CPU results. Candidate counts are not a crowd census.

![Phase 4 · Model comparison](images/duel.png)

Basile Morin · [CC BY-SA 4.0](../media/SOURCES.md) · Shibuya

| Task | A · YOLO11n | B · YOLO26n / PPE 26s |
|---|---:|---:|
| People F1 (191) | 70.06% | 68.36% |
| Vehicles F1 (200) | 58.48% | 61.02% |
| PPE points | 20/27 | 16/27 |

COCO val2017, ascending image IDs. First 150 with car, motorcycle, bus or truck and first 50 without, excluding target crowds. For people, remove 9 more images with crowd annotations. Micro F1 at score ≥ 0.35, same-class greedy IoU ≥ 0.50, 640 px FP32, NMS 0.50. Vehicle delta +2.53 pp, paired stratified image bootstrap 95% interval −0.25 to +5.41 pp (2,000 draws). Nine disjoint tiles raised person false positives from 25 to 425 vs full-frame B. No general superiority claim.

PPE uses the highest scoring box covering a manual head point. Both matched 16/16 helmet points. Bare head matches fell from 4/11 to 0/11. Two clips, different training sets and sizes. These are repeated observations, not independent subjects.

<details>
<summary>Reproduce locally · curl + uv</summary>

```sh
for step in compare_data model_duel tile_check paired_summary people test_duel; do
  uv run --python 3.12 --with opencv-python --with onnxruntime==1.32.0 python "research/$step.py" || break
done
```

[JSON](../outputs/model-duel.json) · [People](../outputs/person-pairs.json) · [Vehicles](../outputs/vehicle-pairs.json) · [SHA-256](../browser-models.json)

</details>

## [Operations center](https://aetherion-dt.github.io/aetherion-edge-vision/operations.html)

Try three roles with simulated alerts. The public demo stores changes in memory. Start the Python server for actual channel permissions and a persistent alert inbox.

![Operations center](images/operations.png)

<details>
<summary>Local · 127.0.0.1 · SQLite</summary>

Before the first account is created, any local client has full access. Create an admin first. Each command prints a fresh random password once. Running it again replaces the previous credential. Use the browser login prompt on localhost. Basic authentication over loopback is intended for a trusted computer only. Do not expose the service or serve the work directory. Permissions follow input slot numbers, so check assignments after swapping sources.

```sh
python operations.py lead admin 1234
python operations.py desk reviewer 12
python operations.py lobby viewer 1
```

Viewers see assigned live channels and alerts. Reviewers also acknowledge alerts, inspect recordings and save decisions. Admins also rename channel slots, mute sounds for 15 or 60 minutes and see the last 50 audit entries. To disable an account run `python operations.py desk revoke`. The inbox shows the latest 100 unacknowledged fall, flame and missing-hard-hat events. Sound is opt-in while the page is open. No external delivery.

[Local](http://127.0.0.1:8765/operations.html)

</details>

## Ten public videos

[site](https://aetherion-dt.github.io/aetherion-edge-vision/#site) · [helmet](https://aetherion-dt.github.io/aetherion-edge-vision/#helmet) · [burn](https://aetherion-dt.github.io/aetherion-edge-vision/#burn) · [night](https://aetherion-dt.github.io/aetherion-edge-vision/#night) · [junction](https://aetherion-dt.github.io/aetherion-edge-vision/#junction) · [pickup](https://aetherion-dt.github.io/aetherion-edge-vision/#pickup) · [sit](https://aetherion-dt.github.io/aetherion-edge-vision/#sit) · [fall](https://aetherion-dt.github.io/aetherion-edge-vision/#fall) · [berlin](https://aetherion-dt.github.io/aetherion-edge-vision/#berlin) · [fire](https://aetherion-dt.github.io/aetherion-edge-vision/#fire)

Compare helmet labels on a building site and in a training interview. Review false positives on the fire truck and background figures. Small distant vehicles are frequently missed. The seated control retains its original file name ppe.mp4. Counts show flagged frames, not accuracy.

![PPE · ONNX Runtime Web](images/field.png)

## [Four-channel monitor](https://aetherion-dt.github.io/aetherion-edge-vision/wall.html)

Play four public clips on one clock. The recordings are unrelated and use precomputed outputs. Select a candidate to seek all clips, focus one view or hide overlays.

![Four-channel monitor](images/wall.png)

[Local · 127.0.0.1](http://127.0.0.1:8765/wall.html) · [SQLite](http://127.0.0.1:8765/journal.html) · [Test](../outputs/wall-60s.json)

For live processing, run these commands from the repository with uv. Replace file paths with camera indices or @ for private stream prompts. Open the local monitor before short files finish. Preview and recording are independent and off by default. Enable only for authorized footage. JPEG preview and overlays can differ in time.

```sh
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py --preview --record-events fall --retain-hours 24 media/berlin.mp4 media/burn.mp4 media/helmet.mp4 media/fall.mp4
```

The example records fall candidates only. Other labels include zone, horizontal, fire, NO-Hardhat, car, truck, bus and motorcycle. Object labels require --models. In the journal select a recorded event, open the sequence and scrub. A maximum of 32 sampled JPEGs covers up to 2 seconds before and 3 seconds after onset. Gaps, early termination or rapid triggers may shorten coverage. No audio. Files are unencrypted under work/evidence. Expiry defaults to 24 hours (1–168), checked on read and cleaned every 30 seconds while running. Expired files on a stopped server remain until restart. Previously saved frames remain readable until expiry even if recording is later disabled. Review notes have separate retention. Avoid sharing the work folder.

<details>
<summary>720p · 4 × 10 FPS · RTMPose-s · 60 s</summary>

60-second local test on macOS arm64 using four loopback MJPEG streams upscaled from the demo to 720p at 10 FPS. Pose only, preview and recording disabled. Processing p95 samples frame receipt to state update every 0.5 s. It excludes camera transport and browser display. A separate two-stream test deliberately dropped one stream ten times. All ten resumed in 3.043–3.158 s while the other was active at each recovery. Hardware camera and 24-hour validation remain open. Stop the server before either test.

| CH | FPS | p95 (ms) | Dropped |
|---|---:|---:|---:|
| 01 | 9.8 | 138 | 12 |
| 02 | 9.6 | 154 | 24 |
| 03 | 9.8 | 124 | 11 |
| 04 | 9.8 | 113 | 11 |

```sh
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 research/wall_check.py --seconds 60
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 research/reconnect_check.py
```

</details>

[Evidence review](https://aetherion-dt.github.io/aetherion-edge-vision/review.html) · [FPS study](../research/review.md)

Search eleven cases, jump to a candidate and export your review. Green indicates a candidate, amber indicates insufficient joint confidence. Search uses keywords and reports use templates. No VLM runs here.

![Evidence review](images/review.png)

![ONNX Runtime Web](images/browser.png)

**Run a model without installing anything.** Open Browser AI over HTTPS. Choose vehicle, missing hard hat, flame or fall, then select **공개 영상으로 실행** for a public clip, **내 동영상 열기** for a file or **웹캠 연결** for camera access. Allow the camera only when prompted. **종료 및 화면 지우기** stops capture and clears the view. Changing models also stops capture.

One model runs at a time. The browser downloads ONNX Runtime Web from jsDelivr and verifies the selected Hugging Face weights against [SHA-256](../browser-models.json). Video stays in the tab. Processing FPS estimates throughput from inference and rendering time. Slow devices skip frames. Chrome tests used public clips, a local MP4 and a virtual camera. Physical webcams remain unverified.

Boxes show model scores. The fall view uses YOLO11n Pose and a 1.5 s history of shoulder orientation and hip descent. Missing joints or multiple people can trigger abstention. Sitting, occlusion and camera angle can cause errors. Use recorded falls only. This research demo cannot provide emergency alerts.

**Explore the evidence.** Replay displays precomputed detections or RTMPose joints. The counts below measure flagged samples. The synthetic warehouse lets you inspect events and export reviewed labels. Pose Replay compares frame and temporal rules on identical joints. Adjust FPS and occlusion, or load a constant-rate video followed by its matching JSON. JSON alone supports skeleton-only review.

**Reproduce locally.** Follow the shared command blocks below for USB camera 0, multiple detectors, pose extraction and training, in that order. The edge server exposes the latest 200 events at `/api/state`. Split by subject before training. The [pilot](../outputs/GMDCSA24-PILOT.md) covers one person and three clips. See the [protocol](../research/validation-protocol.md) before interpreting results.

[PPE](https://aetherion-dt.github.io/aetherion-edge-vision/#site) · [Fire](https://aetherion-dt.github.io/aetherion-edge-vision/#fire) · [Traffic](https://aetherion-dt.github.io/aetherion-edge-vision/#berlin) · [Pose](https://aetherion-dt.github.io/aetherion-edge-vision/#fall) · [Simulation](https://aetherion-dt.github.io/aetherion-edge-vision/simulation.html) · [Pose Replay](https://aetherion-dt.github.io/aetherion-edge-vision/pose.html)

Positive samples at 20 Hz

| Clip | Model | + / N |
|---|---|---|
| site · NO-Hardhat | YOLO11n | 36 / 105 |
| helmet · Hardhat | YOLO11n | 159 / 159 |
| burn | Fire ONNX | 132 / 160 |
| night | COCO | 160 / 160 |
| junction | COCO | 1 / 160 |
| pickup | RTMPose-s | 0 / 143 |
| sit | RTMPose-s | 0 / 126 |
| Fire | ONNX | 140 / 160 |
| Berlin | COCO | 152 / 160 |
| Fall | RTMPose-s | 12 / 117 |

![Berlin](images/road.png)

![Fire](images/flame.png)

![Simulation](images/console.jpg)

![Pose Replay](images/web-demo.jpg)

## v0.3

**Pilot results**　At 23 FPS, the frame rule flagged 16 samples across the two daily activities and the temporal rule flagged zero. On the fall clip they flagged 79 and 11 of 135 samples. Masking the bottom 20% of the video before pose extraction reduced the counts to 8 and 0. The first temporal flag lagged the frame rule by about 0.39 seconds. Ground-truth onset was unavailable. CAUCAFall v5 returned HTTP 403.

![23 FPS](images/pilot-results.svg)

```mermaid
flowchart LR
  Video --> RTMPose --> COCO17 --> FPS
  FPS --> Frame --> Replay
  FPS --> Temporal --> Replay
  COCO17 --> MLP
  COCO17 --> PoseTCN
```

## Local event journal

Run the local Python server below and open [Event journal](http://127.0.0.1:8765/journal.html). Search by channel, decision time, event type, review state or note. Save a decision and check its revision history. JSON exports the current page of up to 50 rows, including notes. GitHub Pages only serves the sample review.

![SQLite](images/journal.png)

`work/events.sqlite3` · `GET /api/events` · `POST /api/review`

The local database retains event metadata and all note revisions until manually removed. No raw frames, keypoints or stream URLs are written to it. Do not enter sensitive notes. Stop the server before removing the database and associated WAL/SHM files. A file replay is deduplicated by file digest, channel, label, first frame, model and rule. Stream sessions are independent.

## Local setup with Git and uv

### USB

```sh
git clone https://github.com/aetherion-dt/aetherion-edge-vision.git
cd aetherion-edge-vision
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py 0
```

### Multi-model

```sh
uv run --python 3.12 research/models.py
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py --models work/models media/fire.mp4
```

### Web

```sh
python3 quickstart.py --port 4173
```

### Pose extraction

```sh
uv venv --python 3.12 work/pose-env
uv pip install --python work/pose-env/bin/python rtmlib==0.0.16 onnxruntime==1.32.0
work/pose-env/bin/python research/extract_pose.py /path/to/clip.mp4 work/clip-pose.json
```

### Training

**Training**　Use a JSON array with dataset-qualified subject IDs. Mark fully annotated intervals in seconds with `fall`, `sit`, `kneel` or `pick`. Gaps become `other`. The script checks for shared subjects across train, test and external splits. It writes per-class event precision, recall, delay and abstention to JSONL and verifies two exported .pt2 models against PyTorch. Use the inputs function in research/compare.py for 10 Hz tensors shaped [1, 51, time]. Deployment still uses geometric rules.

```sh
uv pip install --python work/pose-env/bin/python torch==2.15.0
work/pose-env/bin/python research/compare.py work/manifest.json --epochs 15 --export-dir work/run-01
```

### Manifest

```json
{"subject":"caucafall:s01","split":"train","pose":"clip-pose.json","events":[[1.3,2.8,"fall"]]}
```

**Licensing**　Apache-2.0 covers project code. CAUCAFall v5 and GMDCSA-24 v2.0 list CC BY 4.0. Refer to [individual media and model terms](../media/SOURCES.md). External weights are downloaded separately.

## Documents

- [Hardware and setup](hardware.md)
- [Media and model credits](../media/SOURCES.md)
- [Pilot results](../outputs/GMDCSA24-PILOT.md)
- [Dataset manifest](../research/data-manifest.md)
- [Pose experiments](../research/experiment-v02.md)
- [Monitoring workflows](../research/product-flow-notes.md)
- [Validation protocol](../research/validation-protocol.md)
