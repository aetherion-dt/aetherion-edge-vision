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

## A separate test of the selection rule

Before viewing the new cases, we fixed the question and sampling rules for four other synthetic scene pairs in the training split, held aside for this experiment. Can one extra region, chosen by motion outside existing boxes, recover more 1–47 px references in both renders than choosing the same region uniformly at random? We average the 15 possible fixed locations exactly. The automatic rules never read the labels. A separate hindsight comparison can use the labels, so it cannot run as a detector.

The plan includes 76 camera views, 15 moments each, two renders per moment, and a second independent CPU pass. This is a different sample from 020/021. It does not cover real cameras, falls, hard hats, fire or tracking. No image from that group appears in this gallery.

[Frozen protocol](https://github.com/aetherion-dt/aetherion-edge-vision/blob/20f345ea474883307eafb94b1c9dc2b92aaf33e5/research/zoom-plan.json) · [Input manifest](../research/zoom-inputs.json) · [Selector and matching](../research/zoom_rules.py) · [Recount code](../research/zoom_score.py)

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

## Source and reuse

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · Warehouse_020 / 021 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The project code is Apache-2.0. We sampled, cropped and resized the synthetic images, computed block brightness and overlaid model outputs. The data and reference annotations use CC BY 4.0. The model files are fetched separately. The RF-DETR Seg Nano checkpoint and ONNX mirror are marked Apache-2.0, YOLO26s AGPL-3.0. No weights are bundled.

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [Source notes](../media/SOURCES.md) · [Engineering notes](warehouse.md) · [Repository](../README.md)
