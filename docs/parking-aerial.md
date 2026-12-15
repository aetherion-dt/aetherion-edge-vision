# Can two views help a detector find more people in a parking lot?

[English](parking-aerial.md) · [한국어](parking-aerial.ko.md) · [日本語](parking-aerial.ja.md)

We ran three detectors locally on the **same 11 first frames**. The 177 person boxes and 679 car boxes are annotations across stills from a single parking area. People and vehicles can reappear. The online chart uses precomputed counts, with no photographs, video playback or inference.

[![Captured comparison of full-frame and tiled detection with recall, precision, false positives and time per still](images/parking-aerial/compare.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1)

[Explore the 96 settings](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1) · [Input manifest](../outputs/aerial-inputs.json) · [Plan](../research/aerial-plan.json) · [JSON](../outputs/aerial-study.json)

## Primary comparison

The preselected comparison is two overlapping squares against a full image for people at 0.35. Look at false positives and time alongside recall. The same numeric cutoff does not give the models the same error budget. Timing is for the entire image, including all crop calls.

| Detector | Matched / 177 | Recall | Extra | Gained / lost | More / tie / fewer | ms per still |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 1 → 24 | 0.6% → 13.6% | 2 → 8 | 23 / 0 | 5 / 6 / 0 | 23.0 → 46.5 |
| [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=person&cut=0.35&view=squares&still=1) | 18 → 51 | 10.2% → 28.8% | 9 → 24 | 34 / 1 | 8 / 3 / 0 | 44.0 → 88.9 |
| [RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 51 → 81 | 28.8% → 45.8% | 44 → 51 | 33 / 3 | 11 / 0 / 0 | 78.3 → 157.2 |

Each arrow reads from full image to overlapping squares. Gained and lost count the labelled boxes matched by only one of those layouts. The last three counts describe how many stills had more, the same or fewer matches. All 11 stills are included, with no selection by appearance or prediction.

## What changes if both layouts get two calls?

Subtract the two non-overlapping halves from the two squares. This holds the number of calls fixed. The margins and crop aspect ratio both change, so the difference cannot be attributed to overlap alone. Only three person boxes cross the middle line. A box touching the line without crossing it is excluded from that subset.

| Detector | People Δ matched | People Δ extra | Cars Δ matched | Cars Δ extra |
| --- | ---: | ---: | ---: | ---: |
| YOLO11n | -1 | -1 | +3 | -20 |
| YOLO26s | -1 | +5 | +11 | -28 |
| RT-DETRv4-S | 0 | +3 | 0 | -26 |

At the same two calls per image and a threshold of 0.35, overlapping squares matched the same number of people as simple halves or one fewer, depending on the model. For cars, they kept or increased the number of matches and produced 20 to 28 fewer false positives across 11 images. The crop shape also changed.

## All four layouts at 0.35

The number of matched boxes is pooled across frames. A dash marks rates that cannot be calculated, such as precision when a detector makes no predictions. The web chart and CSV also include 0.15, 0.51 and 0.65. The 0.51 cutoff came from a previous COCO person experiment. We did not tune thresholds here. These stills cannot establish model superiority, reliability at a new site, detection of an incident or tracking quality.

### [People · 177](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1)

| Detector | Layout | Matched | Extra | Missed | Precision | Recall | Midline | ms per still |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | [Full image](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=full&still=1) | 1 | 2 | 176 | 33.3% | 0.6% | 0/3 | 23.0 |
| YOLO11n | [Halves](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=halves&still=1) | 25 | 9 | 152 | 73.5% | 14.1% | 0/3 | 46.1 |
| YOLO11n | [Overlap](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 24 | 8 | 153 | 75.0% | 13.6% | 0/3 | 46.5 |
| YOLO11n | [Nine tiles](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=grid&still=1) | 57 | 12 | 120 | 82.6% | 32.2% | 1/3 | 201.4 |
| YOLO26s | [Full image](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=person&cut=0.35&view=full&still=1) | 18 | 9 | 159 | 66.7% | 10.2% | 0/3 | 44.0 |
| YOLO26s | [Halves](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=person&cut=0.35&view=halves&still=1) | 52 | 19 | 125 | 73.2% | 29.4% | 0/3 | 88.8 |
| YOLO26s | [Overlap](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=person&cut=0.35&view=squares&still=1) | 51 | 24 | 126 | 68.0% | 28.8% | 0/3 | 88.9 |
| YOLO26s | [Nine tiles](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=person&cut=0.35&view=grid&still=1) | 81 | 25 | 96 | 76.4% | 45.8% | 2/3 | 392.2 |
| RT-DETRv4-S | [Full image](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=person&cut=0.35&view=full&still=1) | 51 | 44 | 126 | 53.7% | 28.8% | 1/3 | 78.3 |
| RT-DETRv4-S | [Halves](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=person&cut=0.35&view=halves&still=1) | 81 | 48 | 96 | 62.8% | 45.8% | 1/3 | 156.8 |
| RT-DETRv4-S | [Overlap](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 81 | 51 | 96 | 61.4% | 45.8% | 2/3 | 157.2 |
| RT-DETRv4-S | [Nine tiles](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=person&cut=0.35&view=grid&still=1) | 112 | 55 | 65 | 67.1% | 63.3% | 3/3 | 703.8 |

### [Cars · 679](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=car&cut=0.35&view=squares&still=1)

| Detector | Layout | Matched | Extra | Missed | Precision | Recall | Midline | ms per still |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | [Full image](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=car&cut=0.35&view=full&still=1) | 179 | 11 | 500 | 94.2% | 26.4% | 16/52 | 23.0 |
| YOLO11n | [Halves](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=car&cut=0.35&view=halves&still=1) | 325 | 44 | 354 | 88.1% | 47.9% | 15/52 | 46.1 |
| YOLO11n | [Overlap](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=car&cut=0.35&view=squares&still=1) | 328 | 24 | 351 | 93.2% | 48.3% | 27/52 | 46.5 |
| YOLO11n | [Nine tiles](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=car&cut=0.35&view=grid&still=1) | 363 | 52 | 316 | 87.5% | 53.5% | 30/52 | 201.4 |
| YOLO26s | [Full image](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=car&cut=0.35&view=full&still=1) | 302 | 18 | 377 | 94.4% | 44.5% | 24/52 | 44.0 |
| YOLO26s | [Halves](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=car&cut=0.35&view=halves&still=1) | 431 | 51 | 248 | 89.4% | 63.5% | 21/52 | 88.8 |
| YOLO26s | [Overlap](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=car&cut=0.35&view=squares&still=1) | 442 | 23 | 237 | 95.1% | 65.1% | 35/52 | 88.9 |
| YOLO26s | [Nine tiles](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=car&cut=0.35&view=grid&still=1) | 489 | 84 | 190 | 85.3% | 72.0% | 41/52 | 392.2 |
| RT-DETRv4-S | [Full image](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=car&cut=0.35&view=full&still=1) | 371 | 4 | 308 | 98.9% | 54.6% | 30/52 | 78.3 |
| RT-DETRv4-S | [Halves](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=car&cut=0.35&view=halves&still=1) | 469 | 48 | 210 | 90.7% | 69.1% | 23/52 | 156.8 |
| RT-DETRv4-S | [Overlap](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=car&cut=0.35&view=squares&still=1) | 469 | 22 | 210 | 95.5% | 69.1% | 34/52 | 157.2 |
| RT-DETRv4-S | [Nine tiles](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=car&cut=0.35&view=grid&still=1) | 530 | 161 | 149 | 76.7% | 78.1% | 47/52 | 703.8 |

<details>
<summary>Full desktop capture</summary>

[![Complete results page with all eleven paired changes and the preset comparison for each model](images/parking-aerial/page.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1)

</details>

## Data, selection and limitations

Alexandros Vasileiadis, Antonis Savva, Christos Kyrkou (2026). [Aerial Dataset for Car and Person Detection v1](https://zenodo.org/records/21216709) · [10.5281/zenodo.21216709](https://doi.org/10.5281/zenodo.21216709) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The recordings cover one parking area. Sequences 01–05 are from 60 m, 06–10 from 40 m and 11 from the 60 m group walk. The heights are drone altitudes. They cannot stand in for a ground camera's viewing distance. People and site conditions may repeat. This entire location belongs to development only.

Before fixing the rule, we inspected metadata, the archive index and sample annotation counts, including midpoint counts. We fixed the plan locally before acquiring pixels. We then took the first regular JPEG in physical archive order from each nested archive. Every selection turned out to be frame 000000. The sample is deterministic and nonrandom. We had no independent annotation review.

The two complete label archives enumerate 13,755 frame keys each. We matched the **11 selected images** to both PASCAL and YOLO using the sequence, frame number and 1920 × 1080 dimensions. XML filenames say PNG while the stored files are JPEG. All selected labels agreed by class and the largest coordinate mismatch was 0.00144 px. We scored the continuous PASCAL coordinates, including valid occluded boxes. The tracking attributes were ignored.

Only bounded byte ranges were read from the three image archives. Selected JPEGs passed member size and CRC checks. The input manifest records their SHA-256. We verified both complete label archives but cannot confirm the whole-image-archive digests from partial downloads. We provide aggregate results, code and input fingerprints. Photos, individual boxes and identities are absent from the site and the public ZIP.

## Scoring and timing

- Full, halves, squares and grid use 1, 2, 2 and 9 calls per image. Halves meet at x = 960. The squares start at x = 0 and 840, with 240 px in common. The predicted centre chooses the side, with ties assigned to the right. The 640 × 360 grid tiles do not overlap. These are fixed crops. We use no fine-tuning or extra whole-frame merger.
- All models use 640 × 640 RGB in [0, 1]. YOLO uses letterboxing and RT-DETRv4-S stretches to square. YOLO11n keeps the best class per anchor and applies class-wise NMS at IoU 0.50 inside each crop. YOLO26s and RT-DETRv4-S supply their own decoded outputs. We clip to the crop before mapping back. There is no suppression across crops.
- Match in decreasing confidence to a still-unmatched annotation of the same class with the highest IoU ≥ 0.50. Break ties in output order and then XML order. Count every extra box, including duplicate detections. An error is relative to the supplied labels.
- CPUExecutionProvider on one macOS arm64 machine. One inference thread and one OpenCV thread. Two blank warm-ups per model, then three passes with rotating layout order. The predictions had to match exactly across passes. Times include resizing, inference and box processing. File loading, decoding and evaluation against labels are excluded. Report the median of 11 per-image medians.
- We also ran an independent local implementation for the 1,056 per-image rows and checked all 96 aggregates. The public verifier repeats the arithmetic and provenance checks. For an inference rerun, prepare the weights and images separately. Absolute times can change.

The initial check stopped before model loading. The macOS GCD build reported the CPU count when asked for one thread. We disabled parallel regions explicitly with `cv2.setNumThreads(0)`, verified that OpenCV reported one thread, and then started the measurement. The design and input hashes stayed fixed. [OpenCV 4.12.0](https://github.com/opencv/opencv/blob/4.12.0/modules/core/src/parallel.cpp#L595-L625)

[`aerial_metrics.py`](../research/aerial_metrics.py) · [`aerial_trial.py`](../research/aerial_trial.py) · [`aerial-runs.json`](../research/aerial-runs.json)

## Verify the table without downloading images

From the project root with Python 3.10 or later. These checks require no models, downloads or third-party Python packages.

~~~sh
python3 research/verify_aerial.py
python3 -m unittest -q test_aerial
~~~

## Rerun on the original data

First review the dataset and weight terms. In a new checkout follow the [RT-DETRv4-S export steps](detector-trial.md) through `python research/export_rtv4.py`. The source revision, upstream checkpoint and exported ONNX graph are pinned. Do not substitute a different graph. The tested environment uses Python 3.12, NumPy 2.2.6, OpenCV 4.12 and ONNX Runtime 1.32.0. If the verified graph already exists, a clean environment with [the inference dependencies](../research/aerial-requirements.txt) is sufficient.

The `pair` profile fetches the standard YOLO files and browser runtime. This comparison uses only `vehicle.onnx` and `scale.onnx` from that profile. The dataset setup requests the publisher metadata, both label archives (about 63 MB), the ZIP indexes and at most 2 MiB of the start of each of 11 nested image archives. It requires HTTP range support. The private directory under `work/` holds the labels and 11 JPEGs. Do not serve or publish it. Use a new directory name for a repeat measurement. Use `--check` to validate a prepared copy without the network.

~~~sh
python offline.py prepare --profile pair
python research/aerial_inputs.py --prepare parking-run
python research/aerial_inputs.py --check parking-run
python research/aerial_trial.py --run parking-run
python research/verify_aerial.py --run parking-run
~~~

## Licenses and related work

Project code is Apache-2.0. The selected images and labels are from the CC BY 4.0 dataset credited above. The YOLO weight cards specify AGPL-3.0. The RT-DETRv4 source is Apache-2.0. We make no independent redistribution claim for its checkpoint or export. No weights are bundled. The sliced-inference paper below is background reading. The fixed layouts here use our own implementation.

[Apache-2.0](../LICENSE) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [RT-DETRv4 · arXiv](https://arxiv.org/abs/2510.25257) · [SAHI · arXiv](https://arxiv.org/abs/2202.06934)
