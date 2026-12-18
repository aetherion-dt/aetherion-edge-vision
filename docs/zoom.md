[**English**](zoom.md) · [한국어](zoom.ko.md) · [日本語](zoom.ja.md)

# Where would you look for a person the camera missed?

[Try a sample](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en) · [Use a file](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&view=local&input=file) · [Connect a camera](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&view=local&input=camera) · [All demos](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)

> Research and teaching only. Never use this for safety decisions. The warehouse scenes are synthetic.

Zoom in on the far side of the pallets. On camera 03 at 2.50 s, RF-DETR Seg Nano finds three of the 19 annotated locations. A second pass over region 04 adds four matches. **Twelve are still missing.** A green outline is the model’s estimate of a person’s shape. Use the reference boxes to see what the model overlooked.

[![Full frame on the left, region 04 on the right with four extra matches](images/zoom/scene.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en)

We chose this example after seeing the results. Try another time or the B render to see the limits. The numbers below refer to this one A frame. One region costs two model calls including the full frame. All 15 cost 16. Equal call counts can still take different amounts of time.

| Detector | Whole frame | Add region 04 | No match to a reference after adding 04 |
|:--|--:|--:|--:|
| RF-DETR Seg Nano · 0.50 | 3 | 7 | 0 |
| YOLO26s · 0.35 | 3 | 6 | 0 |

The table counts matched reference boxes, not unique workers. A box can match one annotation at intersection over union (IoU) ≥ 0.50. Each annotation can be used once. The two models use different score cutoffs, inputs and output filters. Their counts are specific to these settings.

[Show the 19 reference boxes](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&refs=1) · [Try YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&model=0) · [Inspect the saved inputs](../outputs/zoom-examples.json)

## Which patch of motion matters?

On camera 16, render A, at 7.50 s, switch from **Most motion** to **Outside boxes**. The first choice points to region 07. The second ignores movement inside and just outside boxes already found, then selects region 06. With RF-DETR Seg Nano, matches rise from 3 to 5. Both choices leave one box without a match. A moving pallet or a lighting change can also draw the model away from a person.

[![Heat map on camera 16 with a new region highlighted after masking previous detections](images/zoom/motion.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&cam=16&frame=225&motion=1&policy=residual)

[Most motion](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&cam=16&frame=225&motion=1&policy=motion) · [Outside boxes](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&cam=16&frame=225&motion=1&policy=residual) · [Sweep all 15 regions](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&policy=all) · [Compare renders](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=en&cam=16&frame=225)

There is also a counterexample on camera 03. Both automatic rules point to 05, where RF-DETR Seg Nano reaches just 4 matches. The manually chosen 04 reaches 7, and all 15 reach 8. The 04 choice used information an automatic selector would not have.

1. **Measure change.** For each 6 × 6 block, compare brightness with the frame 0.50 s earlier. Subtract 14 from the absolute change and clip to 0–63. Ignore the outer 24 pixels of each 480 × 480 region. Regions overlap, with steps of 360 pixels across and 300 down.
2. **Choose once.** Optional masking removes blocks centered in a first-pass box with a 6 px margin. Choose the largest sum. Break ties by distance to the image center, then reading order. No activity selects region 08. The UI starts at 01, the code at 0.
3. **Merge conservatively.** Keep all full-image candidates above the cutoff. Reject crop candidates within two source pixels of an internal crop edge. Consider the rest in descending score order and skip any with IoU > 0.50 against a retained box. New boxes never displace existing ones.

## Run the detector in your browser

The example opens with **Precomputed** results. Select **Run AI** to load ONNX Runtime Web and the chosen model. The page verifies the files, runs a worker and reports the backend used. WebGPU can share work with WASM. A fallback can be slower. Change the sample, model or region to clear the live result. **Saved results** returns to the saved predictions.

[![Chrome after running the same detector with WASM](images/zoom/live.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en)

- **Local file.** Choose a supported video or JPEG, PNG or WebP. Press Play before Run AI for continuous sampling. A paused frame runs once. Motion needs prior frames. Seeking clears the history. With no annotations, the counts are proposals only.
- **Camera.** The link never requests permission on its own. Choose Connect camera to request video only. Leaving the tab, disconnecting, a muted track or a stalled signal clears the camera and its results. These tests used simulated camera input. We did not test a physical camera here.
- **Timing.** The analyzed picture stays paired with its own boxes. The age label starts when the page copies the frame. It excludes device buffering. The displayed motion interval is the actual spacing of samples, which can differ from 0.50 s. The image is fitted inside 1920 × 1080 with padding.
- **Privacy.** File contents, camera frames and names stay in the tab. There is no persistent person ID or face matching. A model mask does not anonymize a person. The hosted version contacts the site and downloads runtime code and weights on demand. Only open footage you have permission to use. Use the offline option for an isolated network.

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en"><img src="images/zoom/phone.jpg" width="340" alt="Phone layout with counts followed by the wide shot and enlarged crop"></a>

## Do the downloaded weights preserve what the original model sees?

Two checks use the same 12 previously seen validation images. They cover three camera views, two times and two renderings of one synthetic warehouse. Crops overlap and repeats reuse the same inputs. They cannot tell us the accuracy of the masks or predict performance on new cameras.

**Upstream to ONNX.** We paired all 100 queries per input by minimizing total L1 distance between normalized center boxes. We then compared person candidates passing the same top-100 query/class filter and 0.50 score cutoff before merging. Across 12 full frames and 180 crops, 179 candidates passed in each model, with 179 pairs and zero changed bits in the paired 78 × 78 binary masks. The maximum retained corner shift was under 0.021 pixel. Across *all* queries, including discarded ones, it reached 272.91 pixels. A pairing of low-score queries need not describe the same object.

**Resize matters.** On the 12 full images, OpenCV bilinear resizing yielded 35 retained detections. PIL bilinear resizing yielded 33. Both implementations agreed on the count for each choice. A model conversion check needs the same input bytes on both sides.

**CPU to browser.** We used Chrome 159 with WASM, Chrome 159 with WebGPU and WASM, and WebKit 26.4 with WASM on one machine. Each browser configuration ran both models on 12 × 16 inputs, 384 model calls per configuration. All three reproduced the CPU counts, sets of matched references and choices after masking. For 179 paired RF-DETR masks per configuration, zero bits changed. This test does not require identical raw floating-point outputs. Driver and device changes can affect other runs.

[Conversion records](../outputs/zoom-conversion.json) · [Browser records](../outputs/zoom-devices.json) · [Export check](../research/zoom_export_check.py) · [Browser check](../research/check-zoom-worker.cjs)

## One more crop on four other pairs

[**Open the study**](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1#zStudy) · [Region choices](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1&detail=maps#zStudy) · [CPU timings](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1&detail=times#zStudy) · [Recount in your browser](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1&detail=verify#zStudy)

**One extra crop across 76 camera views.** In four other synthetic scene pairs, YOLO26s followed motion outside boxes it had already found. It matched **0 of 2,872** small boxes in both renders. A random region averaged **1.73** matches. Following motion lowered paired recall by **0.06 percentage points** and added **2.09 unmatched predictions per 100 images** across all sizes.

[![Measured matches from both renders, gains and losses for the prespecified rule](images/zoom/study.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1#zStudy)

**Does zero mean the detector saw no people?** With the motion rule, YOLO26s matched 67 small boxes in A alone and four in B alone. None overlapped across renders. Even using every region, it matched 277 in A and 25 in B, with only 22 in common. RF-DETR Seg Nano matched five in common with the motion rule. The same reference coordinates can cover very different visual detail. The comparison cannot isolate the cause of a miss.

Before looking at the new frames, we set aside four synthetic pairs in the source training split. Each of 76 camera views contributes 15 moments from 10 to 290 seconds at 20-second intervals. A and B share the same reference boxes. We count a hit only if the very same box is matched in both. There are 7,260 references across 1,140 pairs, including 98 pairs with none. These are repeated observations, not unique people.

The primary test uses YOLO26s at 0.35 and IoU 0.50. Height is visible height at 1920 × 1080. For 1–47 px boxes, compare motion outside full-frame detections with the exact average over 15 equally likely positions. Random choice uses the same position on A and B, so the baseline, gains and losses can be fractional. The motion rule chooses independently on each render. The second model uses a different input size and a 0.50 cutoff.

| Model | Random | Outside | Gained | Lost | Δ / 100 refs | Δ unmatched / 100 images |
| :-- | --: | --: | --: | --: | --: | --: |
| YOLO26s | 1.73 | 0 | 0 | 1.73 | −0.06 | +2.09 |
| RF-DETR Seg Nano | 2.47 | 5 | 4.6 | 2.07 | +0.09 | +1.99 |

The two changes have different denominators. Extra boxes of any size are divided by all 2,280 images. They include duplicates and localization errors. This experiment cannot assess incidents, real sites, falls, protective equipment or tracking. The four pairs can share visual features. We make no significance claim.

[Frozen protocol](https://github.com/aetherion-dt/aetherion-edge-vision/blob/20f345ea474883307eafb94b1c9dc2b92aaf33e5/research/zoom-plan.json) · [Input manifest](../research/zoom-inputs.json) · [Selector and matching](../research/zoom_rules.py) · [Recount code](../research/zoom_score.py)

### What if one pair is left out?

YOLO26s, outside boxes minus random. The first two change columns use just that pair. The last two pool the other three. Each hit difference is per 100 small references and each unmatched difference per 100 images.

| Pair | Refs | Random | Outside | Δ hits | Δ extra | Omit pair, Δ hits | Omit pair, Δ extra |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| 000 / 001 | 919 | 0.6 | 0 | −0.07 | +0.65 | −0.06 | +2.57 |
| 002 / 003 | 972 | 0.47 | 0 | −0.05 | +1.13 | −0.07 | +2.43 |
| 004 / 005 | 657 | 0.67 | 0 | −0.10 | +2.07 | −0.05 | +2.09 |
| 006 / 007 | 324 | 0 | 0 | 0.00 | +4.68 | −0.07 | +1.28 |

### Eight choices on the same inputs

Y = YOLO26s and R = RF-DETR Seg Nano. AB, A, B and Ø count a small reference in both, in only A, in only B or in neither. U counts unmatched predictions of all sizes across both renders. The label-guided choice uses one common region with hindsight. It cannot be deployed. All 15 costs 16 passes including the full field. The first pass has priority during merging.

| Area | Y · AB | Y · A | Y · B | Y · Ø | Y · U | R · AB | R · A | R · B | R · Ø | R · U |
| :-- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Full frame | 0 | 10 | 1 | 2,861 | 248 | 0 | 3 | 0 | 2,869 | 202 |
| Center | 1 | 23 | 2 | 2,846 | 275 | 1 | 16 | 1 | 2,854 | 231 |
| Random, mean | 1.73 | 32.33 | 1.27 | 2,836.67 | 271.4 | 2.47 | 26.67 | 0.6 | 2,842.27 | 231.67 |
| Most motion | 0 | 55 | 3 | 2,814 | 310 | 4 | 46 | 1 | 2,821 | 274 |
| Outside boxes | 0 | 67 | 4 | 2,801 | 319 | 5 | 59 | 0 | 2,808 | 277 |
| Swap A and B choices | 0 | 55 | 5 | 2,812 | 302 | 5 | 51 | 2 | 2,814 | 251 |
| Use reference labels | 22 | 76 | 2 | 2,772 | 271 | 29 | 77 | 0 | 2,766 | 237 |
| All 15 | 22 | 255 | 3 | 2,592 | 513 | 31 | 271 | 5 | 2,565 | 577 |

Masking previously found people changed the chosen region on 466 of 2,280 YOLO26s images and 456 RF-DETR images. The two renders led to the same masked-motion choice in 499 and 489 of the 1,140 pairs, respectively.

[![How often each of 15 regions was selected with and without masking](images/zoom/tiles.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1&detail=maps#zStudy)

### Which part depends on the scoring rule?

Keep the chosen regions fixed. Compare motion outside boxes with random choice and with maximum motion before masking. Each cell is the change in paired hits per 100 small references. For the interior check we keep the original assignments and count only boxes at least 12 px tall and 3 px wide that do not touch the image border.

| Change | Refs | Y − random | Y − motion | R − random | R − motion |
| :-- | --: | --: | --: | --: | --: |
| Original | 2,872 | −0.06 | 0.00 | +0.09 | +0.03 |
| IoU 0.30 | 2,872 | −0.03 | 0.00 | +0.08 | +0.03 |
| IoU 0.70 | 2,872 | −0.04 | 0.00 | +0.02 | 0.00 |
| Score 0.35 | 2,872 | −0.06 | 0.00 | +0.06 | +0.03 |
| Score 0.50 | 2,872 | −0.02 | 0.00 | +0.09 | +0.03 |
| Interior | 1,909 | −0.09 | 0.00 | +0.13 | +0.05 |

<details>

<summary>All sizes, one render at a time</summary>

N is matched references, P is box precision and R is box recall. U0 is the prediction count on 98 empty images in that render. The model initials are the same as above. The JSON file includes all eight choices.

|  | Rule | A · N | A · P % | A · R % | A · U0 | B · N | B · P % | B · R % | B · U0 |
| :-- | :-- | --: | --: | --: | --: | --: | --: | --: | --: |
| Y | Full frame | 2,134 | 95.52 | 29.39 | 3 | 1,685 | 91.93 | 23.21 | 43 |
| Y | Random, mean | 2,254.6 | 95.11 | 31.06 | 3.4 | 1,731.47 | 91.75 | 23.85 | 43.73 |
| Y | Most motion | 2,380 | 94.44 | 32.78 | 5 | 1,778 | 91.27 | 24.49 | 48 |
| Y | Outside boxes | 2,433 | 94.23 | 33.51 | 5 | 1,787 | 91.31 | 24.61 | 48 |
| Y | All 15 | 3,395 | 92.63 | 46.76 | 8 | 2,193 | 90.02 | 30.21 | 52 |
| R | Full frame | 1,853 | 96.11 | 25.52 | 2 | 1,486 | 92.13 | 20.47 | 37 |
| R | Random, mean | 2,016.07 | 95.50 | 27.77 | 2.2 | 1,566.13 | 91.97 | 21.57 | 38.2 |
| R | Most motion | 2,191 | 94.64 | 30.18 | 5 | 1,643 | 91.63 | 22.63 | 44 |
| R | Outside boxes | 2,266 | 94.85 | 31.21 | 5 | 1,654 | 91.48 | 22.78 | 44 |
| R | All 15 | 3,555 | 91.46 | 48.97 | 5 | 2,366 | 90.62 | 32.59 | 51 |

</details>

### How much time did a second look cost?

Two fresh CPU decodes and 72,960 model calls per run, excluding warm-up. **0 of 2,280 image records changed** at the stored precision. We scored the first pass. For each column read median / 95th percentile in ms. Call times cover formatting, inference and box extraction. Motion and full selection overhead are separate columns. Never add percentiles. Decode, I/O, merging and drawing are excluded. This machine also ran other work. These offline costs cannot predict a camera frame rate.

| Run | Full | Full + 1 | Full + 15 | Motion | Choice incl. motion |
| :-- | --: | --: | --: | --: | --: |
| YOLO26s · 1 | 33.22 / 46.44 | 69.11 / 93.33 | 571.15 / 736.63 | 3.55 / 5.11 | 3.64 / 5.19 |
| RF-DETR Seg Nano · 1 | 80.08 / 111.38 | 162.20 / 218.05 | 1,309.44 / 1,748.37 | 3.55 / 5.11 | 3.63 / 5.22 |
| YOLO26s · 2 | 32.01 / 40.07 | 66.93 / 79.24 | 554.10 / 623.00 | 3.46 / 3.99 | 3.54 / 4.10 |
| RF-DETR Seg Nano · 2 | 74.29 / 93.80 | 152.15 / 183.39 | 1,235.09 / 1,438.42 | 3.46 / 3.99 | 3.53 / 4.07 |

**Additional check after scoring.** We parsed both copies of the labels independently and checked all 14,520 boxes. Seeking directly to the current and preceding frames reproduced 4,560 of 4,560 sequential frame hashes with OpenCV. A second decode using PyAV at the same presentation times differed by at most 3 channel levels out of 255. This checks alignment with the supplied files. It does not establish that every box depicts a recognizable person. To repeat with PyAV 19.1.0 and the original videos, run `python3 research/zoom_alignment.py work/zoom/data`.

### Recount without video or weights

The browser verifies the hashes and recomputes 2 detectors × 8 choices × 5 scoring settings. It also lets you inspect each moment. Clicking a point brings up its match in A and B. The copied link records a box number valid only for that moment. No images are fetched by the study-only link. Alternatively run Python from the repository root.

[![Recount of all settings and a location diagram for one synthetic moment](images/zoom/recount.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1&detail=verify#zStudy)

[Results](../outputs/zoom-results.json) · [Reference boxes and detector outputs](../outputs/zoom-proposals.json) · [Independent JavaScript recount](../zoom-counts.js) · [Reproducible captures](../research/capture-zoom-study.cjs)

~~~sh
python3 research/zoom_score.py --check outputs
~~~

<details>

<summary>Phone view</summary>

[![Study summary on a phone](images/zoom/narrow.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&study=1#zStudy)

</details>

A separate learned-selector experiment was specified during data collection, before inspecting predictions. It leaves this primary comparison unchanged. [Follow-up plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/679348b5d0a693cf092f12722fead82b04c90771/research/zoom-selector-plan.json)

**Can a model learn where to zoom?** With one extra crop and YOLO26s, the motion rule matched **0** small boxes in both synthetic views. Learning from the other scenes raised that to **11 of 2,872 (0.38%)**. For RF-DETR Seg Nano the count stayed at **5**. Four gains canceled out four losses. [Results and weights](selector.md) · [RF-DETR misses](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=en&detector=rf&filter=loss#slStudy) · [Try learned selection](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=en&policy=learned&model=1&refs=1)

## Reproduce the checks

You can use the web demo without installing anything. To serve the same demo offline, run these commands from the repository root using Python 3.12. The first command downloads about 205 MB of runtime and model files. The server listens on the loopback address.

```sh
python3 offline.py prepare --profile zoom
python3 offline.py check --profile zoom
python3 offline.py serve --profile zoom --port 8787
```

[localhost · 8787](http://127.0.0.1:8787/zoom.html?lang=en)

For the optional conversion check, create a separate environment. This uses a different Transformers version from the original detector experiments. Use a new output path each time. Only the final command below fetches the pinned model files, after installing dependencies.

```sh
python3 -m venv work/zoom/convert-env
work/zoom/convert-env/bin/python -m pip install -r research/zoom-check-requirements.txt
work/zoom/convert-env/bin/python research/zoom_export_check.py work/zoom/conversion.json --download
```

For the browser sweep, use a second terminal with Node.js, playwright-core 1.66.0, installed Chrome and the matching Playwright WebKit. Start the zoom server above first. The test drives a worker with synthetic samples. The additional interaction test uses an in-page video stream in place of physical camera access.

```sh
mkdir -p work/zoom
node research/check-zoom-worker.cjs > work/zoom/chrome.json
ZOOM_GPU=1 node research/check-zoom-worker.cjs > work/zoom/gpu.json
ENGINE=webkit node research/check-zoom-worker.cjs > work/zoom/webkit.json
python3 research/zoom_devices.py work/zoom/chrome.json work/zoom/gpu.json work/zoom/webkit.json work/zoom/devices.json
ZOOM_AI=1 node research/check-zoom.cjs
ENGINE=webkit ZOOM_AI=1 node research/check-zoom.cjs
```

Rebuilding the samples also needs the 020/021 validation sources (about 4.64 GB), ffprobe and the measurement dependencies. The separate four-pair download is about 20.60 GB and is unnecessary for the demo. Keep source videos and models out of the public site.

```sh
python3 -m pip install -r research/zoom-measure-requirements.txt
python3 research/warehouse_source.py work/warehouse/data --download
python3 research/zoom_examples.py work/warehouse/data work/zoom-examples.json
```

To rerun the four-pair study, first prepare the zoom profile and the CPU measurement packages above. Install ffprobe. These commands download 20.60 GB of synthetic inputs and perform two full passes. Use new output directories. Timing and the hashes of timing logs vary by machine.

~~~sh
python3 research/zoom_source.py work/zoom/data --download
python3 research/zoom_measure.py work/zoom/data work/zoom/run-a
python3 research/zoom_measure.py work/zoom/data work/zoom/run-b
python3 research/zoom_score.py --runs work/zoom/run-a work/zoom/run-b --data work/zoom/data --out work/zoom/recount
python3 research/zoom_score.py --check work/zoom/recount
~~~

## Source and reuse

[Four evaluation pairs and annotations](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train) · Warehouse_000–007 · MTMC_Tracking_2026 · CC BY 4.0

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · Warehouse_020 / 021 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The project code is Apache-2.0. We sampled, cropped and resized the synthetic images, computed block brightness and overlaid model outputs. The data and reference annotations use CC BY 4.0. The model files are fetched separately. The RF-DETR Seg Nano checkpoint and ONNX mirror are marked Apache-2.0, YOLO26s AGPL-3.0. The detector weights are separate. The optional [selector coefficients](../outputs/zoom-weights.json) are included under Apache-2.0.

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [Source notes](../media/SOURCES.md) · [Engineering notes](warehouse.md) · [Repository](../README.md)

Further reading on region selection and resolution · [ROI-Gated SAHI](https://arxiv.org/abs/2608.23923) · [When Does Sliced Inference Pay Off?](https://arxiv.org/abs/2611.12657)
