[**English**](warehouse.md) · [한국어](warehouse.ko.md) · [日本語](warehouse.ja.md)

# The same count can hide a different detection

[Move the divider](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=en&cam=16&frame=225&model=vehicle&box=2) · [Compare all 16 cameras](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=en&chart=scale#whStudy) · [Inspect small boxes](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=en&group=low&chart=scale#whStudy) · [Download the counts](../outputs/warehouse-study.json)

> Research and teaching only. Do not use this demo to make safety decisions. The camera footage is synthetic.

At 7.50 s on camera 16, YOLO11n returns three boxes in each render. **Only two match the same reference locations.** One box drops out on the left of the frame while another appears nearby. The model has no way to tell us from the total alone.

[![The same synthetic scene in two renders. At one selected location the score rises from 0.206 to 0.500.](images/warehouse/pair.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=en&cam=16&frame=225&model=vehicle&box=2)

1. Select **B only** by opening the link above. In the first crop the closest candidate overlaps the reference well (IoU 0.864) but scores 0.206. In the other it scores 0.500 with IoU 0.847. A score of 0.35 is required.
2. [Lower the cutoff to 0.15](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=en&cam=16&frame=225&model=vehicle&box=2&cut=15). The first candidate now qualifies. The stored boxes and input pixels have stayed the same. Scores are rounded for display.
3. Select **Next change** at the default cutoff, or pick a reference by tapping the image. A reference number only locates a box in this still. It does not identify a person.
4. Play the eight-second excerpt for context. Both sides are encoded in a single silent video. The app hides predictions during playback and returns to an exact measurement frame. The detector runs on the verified lossless stills at 2.50 and 7.50 s.

## What the browser actually does

The viewer starts with saved detections. **Run both frames** fetches a model and ONNX Runtime Web, checks the hashes of the graph, the decoded RGB images and the resized inputs, then processes the pair locally in a worker. The inference panel shows the backend requested for the session and the duration of each call, including the first. WebGPU may run some operations in WASM. A fallback reruns both frames on WASM. The four-model table and the 16-camera study always use saved outputs.

[![Chrome running YOLO11n on both frames with WASM. The dashed reference stays in the same place.](images/warehouse/local.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=en&cam=16&frame=225&model=vehicle&box=2)

Three YOLO graphs are available on demand. RT-DETRv4-S runs in the browser only with a separately prepared local graph. You can inspect its saved predictions on the public page. No camera, file picker, account or upload is required. Changes in browser kernels can still affect scores after input verification.

## What was paired

The [protocol](https://github.com/aetherion-dt/aetherion-edge-vision/blob/73d96a513b5acfdf4f388449f9c14e7c87165822/research/warehouse-plan.json) precedes the detector runs. We had already checked the metadata, annotation counts, presentation clocks and one sample frame per featured camera. **This is one synthetic warehouse**, rendered twice in the [2026 validation release](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val). A is Warehouse_020, B is Warehouse_021 with Cosmos Transfer 2.5. The ground-truth files are byte-identical, as are the calibration files. The [source inventory](../research/warehouse-sources.json) pins the revision and all 36 files. Only these two validation renders were used. No real test footage was downloaded or evaluated.

Each of 16 cameras supplies 9,000 frames at 30 fps. We use frames 75, 225, …, 8925 in each stream. There are 960 paired views including 47 with no person reference, 1,920 model inputs per condition and 7,754 paired visible boxes. A person can contribute multiple boxes over time and across cameras. The material covers five minutes, not 16 independent sites. It adds no field hours.

Each model receives both versions of a 1920 × 1080 frame. Native input is 640 × 640 with padding for the YOLO graphs and direct resizing for RT-DETRv4-S. We use the [earlier detector settings](detector-trial.md). Score scales and the internal suppression rules differ. We did not select a threshold on these scenes. The YOLO26s graph filters scores at or below 0.25 before the user threshold. Choosing 0.15 cannot recover those candidates.

## Which boxes stay matched?

A prediction can match at most one reference with IoU ≥ 0.50. We match in descending score order and use the highest available overlap. Each reference enters exactly one column. Both / all is the fraction of the 7,754 references that match in both renders. A-only plus B-only measures how often the match changes. The difference B minus A can hide changes in opposite directions.

| Model · score | Both | A only | B only | Neither | Both / all | Δ B − A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n · 0.35 | 1,295 | 425 | 122 | 5,912 | 16.7% | −3.91 pp |
| YOLO26n · 0.35 | 1,286 | 345 | 117 | 6,006 | 16.6% | −2.94 pp |
| YOLO26s · 0.35 | 1,779 | 619 | 84 | 5,272 | 22.9% | −6.90 pp |
| RT-DETRv4-S · 0.51 | 1,415 | 757 | 79 | 5,503 | 18.2% | −8.74 pp |

Here is a second view of the same counts. A matched prediction is a box assigned to the supplied reference. Extra predictions may correspond to changed content or incomplete visible boxes. The fraction matched among predictions can be high even when most annotated locations are missed.

| Model · score | A · Matched / predicted | B · Matched / predicted |
| --- | ---: | ---: |
| YOLO11n · 0.35 | 1,720 / 1,745 (98.6%) | 1,417 / 1,469 (96.5%) |
| YOLO26n · 0.35 | 1,631 / 1,654 (98.6%) | 1,403 / 1,450 (96.8%) |
| YOLO26s · 0.35 | 2,398 / 2,484 (96.5%) | 1,863 / 1,960 (95.1%) |
| RT-DETRv4-S · 0.51 | 2,172 / 2,212 (98.2%) | 1,494 / 1,546 (96.6%) |

[![Camera-level agreement with four detectors and a breakdown of shared and changed matches.](images/warehouse/grid.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=en&chart=scale#whStudy)

## How much of the person can be seen?

We group by the height of the **visible bounding box** in the original image. A person behind a shelf may have only a thin strip visible. Height is an imperfect proxy for camera distance. We kept even the 193 references with a one-pixel extent. Zero in the first column means no reference was matched in **both** renders. There were some matches on just one side.

| Matched in both | 1–47 px | 48–95 px | ≥ 96 px |
| --- | ---: | ---: | ---: |
| YOLO11n · 0.35 | 0 / 2,757 (0.0%) | 28 / 2,519 (1.1%) | 1,267 / 2,478 (51.1%) |
| YOLO26n · 0.35 | 0 / 2,757 (0.0%) | 32 / 2,519 (1.3%) | 1,254 / 2,478 (50.6%) |
| YOLO26s · 0.35 | 0 / 2,757 (0.0%) | 136 / 2,519 (5.4%) | 1,643 / 2,478 (66.3%) |
| RT-DETRv4-S · 0.51 | 0 / 2,757 (0.0%) | 72 / 2,519 (2.9%) | 1,343 / 2,478 (54.2%) |

[![A blue re-render on camera 03. Zooming reveals one of the boxes that changes.](images/warehouse/blue.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=en&cam=3&frame=75&model=scale&box=18)

## What else can change the result?

- In the sensitivity tests we changed one factor at a time. Select a common score cutoff, a different IoU, grayscale or the opposite resize method. For YOLO26s the shared matches change from 1,779 to 1,786 in grayscale and 1,284 with direct stretching. The same model can respond differently to preprocessing.
- Interpreting the final coordinate as exclusive removes 193 zero-area references. YOLO26s then has 1,780 shared matches with a smaller denominator of 7,561. The separate interior view excludes the 345 boxes touching a frame edge after assignment.
- Leaving out one camera at a time gives YOLO26s a B-minus-A range of −7.85 to −6.13 percentage points. This describes sensitivity to the view mix. Repeated views of one scene cannot establish uncertainty across sites.
- B was generated separately for each view. Texture, lighting, compression and color-range signaling differ, and local shapes may shift or vanish. A shared label file cannot guarantee that every new pixel still agrees with its reference. These are results against the supplied boxes, with no causal attribution to lighting.

**An extra question after inspecting the example.** When the number of predictions is tied and the two positive match counts are also tied, do the sets of matched references differ? For YOLO11n this happens in 22 of 390 qualifying pairs. The corresponding counts are 24/438 for YOLO26n, 12/385 for YOLO26s and 17/333 for RT-DETRv4-S. We picked the opening example after seeing this behavior. This follow-up and the crossed camera and height filters are exploratory. The 2.50 s examples on cameras 00, 03 and 16 were fixed in advance.

## Reproduce the comparison

The browser can recompute the counts from [saved proposals](../outputs/warehouse-records.json) without running a model. Choose **Recount all 960 pairs**. A separate JavaScript implementation checks all 44 combinations, including the camera and height slices. The command below uses only Python 3.12 and the repository.

```sh
python3 research/warehouse_score.py --check outputs
```

For a complete rerun, install [the pinned dependencies](../research/detector-requirements.txt) and FFmpeg with ffprobe. Prepare the local [RT-DETRv4-S export](detector-trial.md) first. Downloads are explicit. The validation manifest is about 4.64 GB. Use empty output folders. Keep the full source material and weights outside the public site.

```sh
python3 offline.py prepare --profile warehouse
python3 research/warehouse_source.py work/warehouse/data --download
python3 research/warehouse_measure.py work/warehouse/data work/warehouse/run1
python3 research/warehouse_measure.py work/warehouse/data work/warehouse/run2
python3 research/warehouse_media.py work/warehouse/data work/warehouse/gallery
python3 research/warehouse_score.py --source work/warehouse/data \
  --runs work/warehouse/run1 work/warehouse/run2 \
  --media work/warehouse/gallery --out work/warehouse/report
python3 offline.py serve --profile warehouse-rt --port 8787
```

[localhost · 8787](http://127.0.0.1:8787/warehouse.html?lang=en)

Each repeat has 23,040 detector calls plus five warmups per model. The two independent CPU runs produced identical frame hashes and identical coordinates and scores at the stored precision of 0.001 pixel and 0.000001 score. Runtime varies. The summary includes both sets of median and p95 CPU times, from preprocessing through box decoding. The first timing is shown in the web study. These measurements do not predict camera throughput.

[Collection and clocks](../research/warehouse_source.py) · [Model runner](../research/warehouse_measure.py) · [Scoring](../research/warehouse_score.py) · [Media preparation](../research/warehouse_media.py) · [Browser checks](../research/check-warehouse.cjs)

## Source and rights

Adapted from [NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val), MTMC_Tracking_2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Dataset paper](https://arxiv.org/abs/2610.02580) · [Attribution, edits and model sources](../media/SOURCES.md). The images, excerpts and reference data were sampled, resized, cropped or overlaid. The license for the project code is Apache-2.0. The three YOLO graphs are separate AGPL-3.0 assets. The upstream RT-DETRv4 code is Apache-2.0. Review checkpoint terms separately. No weights are distributed here.
