# Does a higher recall survive a false-positive constraint?

[English](detector-trial.md) · [한국어](detector-trial.ko.md) · [日本語](detector-trial.ja.md)

**Research note**　[Read on the web](https://aetherion-dt.github.io/aetherion-edge-vision/findings.html) · [Download the PDF](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Edge-Vision-Study-EN.pdf) · [Compare the results](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?condition=jpeg&lang=en#quality) · [Project home](../README.md)

We compared YOLO26s and RT-DETRv4-S (ECCV 2026) on small people. On the held-out sample, changing only the transformer score cutoff from 0.35 to 0.51 removed 322 false positives and 147 correct small-person detections. Pick a cutoff on separate data before judging a model.

## What changed on 300 held-out photos?

| Model | Score | Small people found | Person FP | All-person precision | All-person recall |
|---|---:|---:|---:|---:|---:|
| YOLO26s | 0.35 | 284 / 697 (40.7%) | 101 | 89.1% | 61.3% |
| RT-DETRv4-S | 0.35 | 406 / 697 (58.2%) | 434 | 69.6% | 73.4% |
| RT-DETRv4-S | 0.51 | 259 / 697 (37.2%) | 112 | 87.7% | 58.9% |

Small means a bounding box area below 1,024 pixels². There were 697 such boxes among 1,353 annotated people. FP counts cover every person size. Each prediction claims at most one remaining box in descending confidence order at IoU ≥ 0.50. No crowd annotations are included.

We fixed YOLO26s at 0.35. On the [development slice](../outputs/detector-trial.json), it produced 113 FP. We then chose the lowest RT-DETRv4-S cutoff from 0.25 to 0.85 in steps of 0.01 meeting that budget. At 0.50 it produced 117 FP, at 0.51 it produced 107. We locked 0.51 before running the [holdout](../outputs/detector-holdout.json). Equal budgets on development data do not imply equal errors on new data.

On held-out images, the calibrated model’s small-person recall minus the baseline was −3.59 percentage points (95% paired image bootstrap interval −6.58 to −0.61). The FP count difference was +11 (interval −9 to +31). We drew 5,000 samples with replacement, seed 2601. Images within each pair stay together. This was an exploratory choice after viewing the development results.

Both slices come from COCO val2017. Each contains 240 photos with small people and 60 without people. For the second slice we excluded earlier image IDs, sorted remaining IDs by SHA-256 of the text ev-holdout-1/ followed by the decimal ID, then verified image digests against the development slice. These are selected photos from a single dataset. This trial does not estimate physical distance, video event rates or official COCO AP.

## How sensitive is each policy to image quality?

The same 300 images were used again. We kept the original size labels, IoU rule and score thresholds fixed. Each cell below shows **small people found out of 697 / false positives across all sizes**. A lower count of false positives can coincide with a much larger loss in correct detections.

| Input | YOLO26s · 0.35 | RT-DETRv4-S · 0.35 | RT-DETRv4-S · 0.51 |
|---|---:|---:|---:|
| Original | 284 / 101 | 406 / 434 | 259 / 112 |
| Half width and height | 196 / 76 | 306 / 310 | 178 / 85 |
| JPEG quality 30 | 145 / 68 | 290 / 308 | 170 / 80 |
| Half size, then JPEG 30 | 44 / 52 | 125 / 231 | 59 / 50 |
| Swap resizing methods | 265 / 97 | 368 / 406 | 241 / 98 |

For the first change, we halved each dimension with area interpolation, rounding down, then restored the original size with bilinear interpolation. The JPEG condition adds one encode and decode to the already decoded image. The combined condition compresses the smaller image before upsampling. In the last row, YOLO26s stretches to a square and RT-DETRv4-S preserves aspect ratio and pads the image. Both models lost small-person matches when we swapped their resizing methods.

**A reversal worth testing on a new source.** With cutoffs fixed at 0.35 and 0.51, the transformer went from 25 fewer correct small-person detections on the originals to 25 more on JPEG 30. It still produced 12 more false positives on JPEG 30. The change in the recall gap was +7.17 percentage points, with a paired 95% bootstrap interval of +2.96 to +11.58. We calculated this contrast after seeing the measurements. Each draw samples images with replacement and retains the original and modified versions together.

We specified the conditions before the rerun, after seeing the original results. These are repeated measurements of one sample. The intervals use 5,000 draws with seed 261214, without adjustment for multiple comparisons. This check did not measure real camera range, video compression, low frame rates or event detection.

[Experiment plan](../research/stress-plan.json) · [Measurements and intervals](../outputs/detector-stress.json) · [Reproduction script](../research/detector_stress.py)

## Timing and reproducibility

We used the same decoded frames, RGB, 640 × 640, FP32 ONNX Runtime CPU with four intra-op threads. YOLO26s uses letterboxing and its exported NMS. RT-DETRv4-S uses square resize and the top 300 queries. Scores are not calibrated across models. The graph may suppress low-confidence predictions before filtering. We do not round scores before matching.

On development data, we warmed each model on five images and alternated order across three passes per image. Median / p95 of image medians including preprocessing and decoding of model outputs, excluding file I/O and JPEG decoding, were 36.26 / 44.82 ms and 54.78 / 70.14 ms respectively. Browser timing is separate. An earlier [scale trial](../outputs/scale-trial.json) reported 114 baseline FP. At image 260106 we observed a score near the cutoff shift from 0.3492 to 0.3582 between OpenCV 4.12 and 5.1 environments.

Run from the repository root in a fresh environment. The tested export used Python 3.12 on macOS arm64. Keep the pinned checkout clean. The scripts verify hashes and write recomputed results under work/evidence/rtv4 without replacing the published tables. The study server also requires the full offline cache. Start the two models explicitly. Until then the view shows the original recorded pair.

~~~sh
python3.12 -m venv work/evidence/.venv
. work/evidence/.venv/bin/activate
python -m pip install -r research/detector-requirements.txt
mkdir -p work/evidence/rtv4
git clone https://github.com/AIMIA-PKU/RT-DETRv4.git work/evidence/rtv4/upstream
git -C work/evidence/rtv4/upstream checkout --detach 55fefaaed7efe2a5f72d0a18fd4e05965e35c292
curl -fL 'https://drive.usercontent.google.com/download?id=1jDAVxblqRPEWed7Hxm6GwcEl7zn72U6z&export=download&confirm=t' -o work/evidence/rtv4/rtv4_s.pth
python research/export_rtv4.py
python research/detector_trial.py
python research/detector_holdout.py --development work/evidence/rtv4/recomputed.json
python research/detector_stress.py
python -m unittest test_detector_evidence
~~~

~~~sh
python offline.py prepare --profile study
python offline.py serve --profile study --port 8787
~~~

[YOLO26s × RT-DETRv4-S · localhost](http://127.0.0.1:8787/?clip=mdina&plan=transformer)

[export](../research/export_rtv4.py) · [trial](../research/detector_trial.py) · [holdout](../research/detector_holdout.py) · [Chrome](../research/check-transformer.cjs)

## Does the browser input path matter?

The browser comparison first fits video to a 960 × 540 canvas. The **Source** option gives each worker the same decoded frame before this step. YOLO26s preserves aspect ratio with padding. RT-DETRv4-S stretches the input to 640 × 640. Both return coordinates in the same view. To isolate the choice of path, we decoded each JPEG once in Chrome, ran both variants in alternating order and evaluated the same boxes at fixed score cutoffs. The test used two CPU workers with ONNX Runtime Web 1.22.0 and one WASM thread per worker.

| Policy | Small hits / 697, canvas → source | Change in recall, pp [95% interval] | All person FP | Photos with a count change / 300 |
|---|---:|---:|---:|---:|
| YOLO26s · 0.35 | 190 → 283 | +13.34 [10.51, 16.19] | 96 → 105 | 137 |
| RT-DETRv4-S · 0.35 | 328 → 410 | +11.76 [8.77, 14.93] | 355 → 427 | 163 |
| RT-DETRv4-S · 0.51 | 187 → 256 | +9.90 [6.91, 12.97] | 89 → 111 | 115 |

One run involved 1,200 inferences. A second run reproduced every per-image count. We counted a photo once if TP, FP or small TP changed. We used 5,000 paired draws of the 300 photos for the intervals. For YOLO26s the FP difference interval includes zero (−11 to +29.02). These photos have already been analyzed. Results may differ on live video. Even when the model receives source pixels, the browser and the offline CPU path differ on 8, 40 and 19 images in table order. Their decoders, resizing and inference backends differ.

After the holdout run, keep the local study server open. With Node, Chrome and playwright-core available, run the following in a separate terminal. The script accepts only loopback reads and passes decoded inputs to the workers in memory. The image cache stays outside the server's public paths. Use new filenames for each run.

~~~sh
node research/browser-inputs.cjs http://127.0.0.1:8787/ work/evidence/inputs-1.json
node research/browser-inputs.cjs http://127.0.0.1:8787/ work/evidence/inputs-2.json
python research/browser_inputs.py work/evidence/inputs-1.json work/evidence/inputs-2.json
~~~

The portrait and camera checks use a synthetic pattern generated with FFmpeg and a fake Chrome camera. No personal video is needed.

~~~sh
node research/check-transformer.cjs http://127.0.0.1:8787/
node research/check-source-local.cjs http://127.0.0.1:8787/
~~~

[Chrome · 16:9 · localhost](http://127.0.0.1:8787/?clip=mdina&plan=transformer&lang=en) · [Chrome · SOURCE · localhost](http://127.0.0.1:8787/?clip=mdina&plan=source&lang=en) · [JSON](../outputs/browser-inputs.json) · [WASM](../research/browser-inputs.cjs) · [Python](../research/browser_inputs.py)

## Where did the additional matches come from?

**How much carries over to 16:9 cameras?** Of the net gain of 93 matches with YOLO26s, 91 came from photos narrower than 1.6 times their height. Just eight photos were within 1% of 16:9. On those eight, YOLO26s matched 5 of 15 small figures with either input. That sample is too small to predict gains on widescreen video.

We grouped the same 300 photos by their original width divided by height. Each model column gives **correct small detections / all person false positives** for the 16:9 canvas → direct input. The first three rows partition the sample. The last row is part of the third and should not be counted twice.

| Width / height | Photos | Small annotations | YOLO26s 0.35 | RT-DETRv4-S 0.35 | RT-DETRv4-S 0.51 |
|---|---:|---:|---:|---:|---:|
| < 1 | 58 | 125 | 26 / 14 → 47 / 20 | 47 / 71 → 73 / 80 | 25 / 17 → 49 / 19 |
| 1 ≤ w/h < 1.6 | 226 | 538 | 155 / 70 → 225 / 73 | 267 / 255 → 324 / 313 | 154 / 59 → 199 / 74 |
| ≥ 1.6 | 16 | 34 | 9 / 12 → 11 / 12 | 14 / 29 → 13 / 34 | 8 / 13 → 8 / 18 |
| ↳ 16:9 ±1% | 8 | 15 | 5 / 10 → 5 / 10 | 7 / 23 → 7 / 28 | 5 / 12 → 5 / 15 |

For YOLO26s, 76 photos had more correct small detections with direct input, 4 had fewer and 220 had the same number. Identical counts need not refer to the same people or boxes. A narrow photo can occupy less of the square input after the intermediate canvas step. Content, resolution and crowding also vary. This follow-up is descriptive. It does not isolate the effect of shape.

![Eight photos near 16:9, with matched counts and false positives shown separately for three settings](images/guide/aspect.jpg)

[Compare frame shapes](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=en#frame-shape) · [Counts](../outputs/browser-aspects.json) · [Plan](../research/aspect-plan.json) · [Run the audit](../research/aspect_audit.py)

~~~sh
python3 research/aspect_audit.py --metadata work/ab/val.json --check
python3 -m unittest test_aspect_audit
~~~

## How consistent was a browser session over several hours?

We kept YOLO26s and RT-DETRv4-S in separate Chrome workers. After two warm-up results, each session cycled through 40 positions in the same eight-second [Mdina clip](../media/SOURCES.md). We timed each seek until both results were visible. The two sessions overlapped on one Mac and used different revisions. One used a 16:9 canvas and the other used source frames. Times include seeking, preprocessing, workers, display and automation overhead. The rows describe each session separately.

| Input and revision | Interval | Observed / planned | Median, ms | p95, ms | Maximum, ms | First → last hour median, ms |
|---|---:|---:|---:|---:|---:|---:|
| 16:9 · b88fc36 | 10 s | 2880 / 2880 | 678 | 938 | 2223 | 620 → 798.5 |
| Source · 4e011a9 | 30 s | 900 / 900 | 685 | 957.1 | 2736 | 629 → 813 |

No scheduled observations were missed or ran past the next interval. The number of boxes for a given frame stayed the same at each fixed cutoff. In the source session, raising the cutoff on B changed the count in 877 of 900 visits. Restoring it returned the original counts without advancing playback. These are repeated views of one clip. They tell us nothing about whether the boxes were correct.

### Did a new session help?

After noticing an increase in latency, we [fixed two comparison windows](../research/session-age-plan.json). We opened a separate Chrome session for each window using the same source-input build. The new session visited each frame after the existing session in the first window and before it in the second. We matched all 40 frames per window and required a separation of at most 12 seconds. Each difference is fresh minus existing for one position. Reported medians of those differences can differ from the difference of the two medians.

| Fresh session | Gap | Existing median, ms | Fresh median, ms | Median difference, ms | Excluding first pair, ms |
|---|---:|---:|---:|---:|---:|
| After | 10.28–10.294 s | 739.5 | 747.5 | +3.5 | +3 |
| Before | 4.106–4.13 s | 917 | 911 | −12 | −12 |

Counts agreed at both cutoffs. The windows do not isolate session age from other activity on the same computer. They cannot establish a memory leak, equivalent runtimes, continuous video throughput or event latency.

For a short check, start the local study server, create a new directory and run the first block. For the complete experiment, use a fresh folder, start the viewport and source commands in separate terminals and run the controls after the source setup record appears. Leave them running until all sessions finish, then run the final command. Warm-up estimates affect when Chrome is launched. The comparison script rejects an incorrect order or a gap greater than 12 seconds. We updated the second estimate after seeing the first launch take about eight seconds. The matched frame ranges stayed fixed. Timing varies by machine.

~~~sh
mkdir -p work/endurance
node research/check-endurance.cjs http://127.0.0.1:8787/ 1 10 work/endurance/short.jsonl source
python research/summarize_endurance.py work/endurance/short.jsonl
~~~

~~~sh
node research/check-endurance.cjs http://127.0.0.1:8787/ 480 10 work/endurance/viewport.jsonl transformer
node research/check-endurance.cjs http://127.0.0.1:8787/ 450 30 work/endurance/source.jsonl source
python research/run_session_controls.py http://127.0.0.1:8787/ work/endurance/source.jsonl --warmup 2.75 --second-warmup 7.50
python research/compare_sessions.py work/endurance/source.jsonl work/endurance/viewport.jsonl work/endurance/fresh-760.jsonl work/endurance/fresh-840.jsonl --output work/endurance/recomputed.json
~~~

[JSON](../outputs/browser-endurance.json) · [Chrome](../research/check-endurance.cjs) · [Python](../research/compare_sessions.py)

## Four channels in continuous playback

We timed the monitor separately from the seek tests on one Apple M4 Pro Mac. Other tasks, including interface checks, ran on the same machine. Four public clips looped at 1× for 35 minutes in a single Chrome tab. A shared worker processed one channel at a time in rotation. WebGPU, adaptive crops and the optional temporal and visual review modes were off. Metadata-only review was on. Counting began when all four channels had a recent result. A DOM observer counted updates to the displayed measurement. A result can contain zero detections.

| Clip | Updates | Updates/s | Median gap, ms | p95 gap, ms | Longest gap, ms | Gaps >1 s |
|---|---:|---:|---:|---:|---:|---:|
| Roof fire · fire | 2,997 | 1.427 | 670.7 | 858 | 1148.2 | 2 |
| Dump truck · vehicle | 2,996 | 1.427 | 670.5 | 860.5 | 1582.2 | 3 |
| Crane crew · ppe | 2,995 | 1.426 | 670.5 | 861.8 | 1349.4 | 4 |
| Staged fall · multi | 2,998 | 1.428 | 670.7 | 859.1 | 1015.5 | 2 |

Updates per second use wall time. The gaps are between consecutive completed results on the same channel. These values do not describe camera frame rate, incident latency or detection accuracy. A short event can fall between updates. Actual cameras, additional devices and live network feeds need separate evaluation. Only timings and counts are retained in the [report](../outputs/four-streams.json). See [clip credits](../media/SOURCES.md) and the [monitor test](../research/check-four-streams.cjs).

~~~sh
node research/check-four-streams.cjs http://127.0.0.1:8787/ 2100 work/four-streams.json
~~~

## Rebuild the research brief

You can rebuild the three language editions from the published measurements without retrieving photos or model weights. Run these commands from the repository root with Python, Node.js, Chrome, and `playwright-core` installed. The second command replaces the PDFs and preview images in `docs/research/`. The final check expects [the local demo](../README.md) on port 8787 and runs with browser scripts disabled.

~~~sh
python3 research/render_findings.py
node research/print-findings.cjs
python3 research/render_findings.py --check
node research/check-findings.cjs http://127.0.0.1:8787/
~~~

## Assets and rights

This repository includes measurements and scripts. It does not distribute the checkpoint, ONNX export, COCO photos or labels. Review third-party terms independently. The upstream code license alone does not establish rights for all weights. Research only. No safety certification.

[RT-DETRv4 · paper](https://arxiv.org/abs/2510.25257) · [AIMIA-PKU · checkpoint and source](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [Apache-2.0 · upstream code](https://github.com/AIMIA-PKU/RT-DETRv4/blob/55fefaaed7efe2a5f72d0a18fd4e05965e35c292/LICENSE) · [YOLO26s ONNX · AGPL-3.0](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [COCO](https://cocodataset.org/#termsofuse)

[Can two views help a detector find more people in a parking lot?](parking-aerial.md) · [Explore the 96 settings](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1)
