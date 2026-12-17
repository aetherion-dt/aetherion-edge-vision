# Person detection and helmet signals in nine worksite scenes

**English**　·　[한국어](site-trial.ko.md)　·　[日本語](site-trial.ja.md)


[Can the model see a hard hat from here?](focus.md) · [Open the bridge at 9 s](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=bridge&at=9&slot=1)

What can a model detect when people occupy little of a worksite image? We took one still from each of nine scene entries, eight construction scenes and one workshop. All have person annotations. The workbook describes helmet use for whole scenes. **It cannot tell us whether a particular person is wearing a helmet.**

[Open the comparison](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0) · [Two calls each · halves → overlap](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0&baseline=halves) · [Published selection](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/site-trial-plan.json) · [Explore both cameras](two-views.md)

![Person matches and four helmet-signal states for nine scenes, using recorded data only](images/field-pair/worksite.jpg)

The page contains **precomputed counts**. No source photograph, individual coordinate, raw label file or weight is part of the page. Select a layout and a scene, then set the reference to **Two halves** to compare two layouts with the same number of calls. Change the size filter to include all 30 boxes. The small subset has 21 boxes at most one ninth of the image height.

## How many small boxes match at a score threshold of 0.35?

| Person model | Full | Halves | Overlap | Grid | Added / lost vs full | Added / lost vs halves |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | 6/21 | 12/21 | 12/21 | 13/21 | 6 / 0 | 1 / 1 |
| YOLO26s | 8/21 | 14/21 | 14/21 | 15/21 | 6 / 0 | 1 / 1 |
| RT-DETRv4-S | 13/21 | 14/21 | 14/21 | 16/21 | 2 / 1 | 1 / 1 |

The last two columns follow the same annotations across layouts. An added box matched only with overlap. A lost box matched only with the reference layout. These are changes in person detection, regardless of the helmet signals.

![One-, two- and nine-call layouts compared on the same reference boxes](images/field-pair/worksite-grid.jpg)

### Can one scene change the overall result?

We added a descriptive check after designing the pilot. For full → overlap, count scenes where more, the same number or fewer boxes matched. Then leave out one scene at a time and recompute the total change for the other eight. The range describes sensitivity to the selected scenes. It provides no confidence interval or estimate for unseen sites.

| Model | More | Same | Fewer | 9 scenes | 8 scenes · range |
| --- | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | 6 | 3 | 0 | +6 | +5 … +6 |
| YOLO26s | 5 | 4 | 0 | +6 | +4 … +6 |
| RT-DETRv4-S | 2 | 6 | 1 | +1 | 0 … +2 |

## What did the helmet models report?

Each row partitions the **same 21 small person boxes** at 0.35. The two PPE models ran independently on the same input. Their signals are assigned to the top of a manual box, even if a person detector missed it. A row with more no-helmet signals could reflect better visibility or more mistakes. No signal does not imply that a helmet is absent. Two conflicting signals need human review. Neither the workbook nor this procedure can establish a violation or a false alarm rate.

| Model | Layout | Helmet only | No-helmet only | Both | Neither |
| --- | ---: | ---: | ---: | ---: | ---: |
| YOLO11n PPE | [Full frame](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=full&cut=0.35&scope=small&scene=0) | 0 | 0 | 0 | 21 |
| YOLO11n PPE | [Two halves](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=halves&cut=0.35&scope=small&scene=0) | 3 | 0 | 0 | 18 |
| YOLO11n PPE | [Overlap](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0) | 3 | 0 | 0 | 18 |
| YOLO11n PPE | [Nine tiles](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=grid&cut=0.35&scope=small&scene=0) | 2 | 0 | 0 | 19 |
| YOLO26s PPE | [Full frame](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=full&cut=0.35&scope=small&scene=0) | 0 | 0 | 0 | 21 |
| YOLO26s PPE | [Two halves](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=halves&cut=0.35&scope=small&scene=0) | 1 | 0 | 0 | 20 |
| YOLO26s PPE | [Overlap](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0) | 1 | 0 | 0 | 20 |
| YOLO26s PPE | [Nine tiles](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=grid&cut=0.35&scope=small&scene=0) | 1 | 0 | 0 | 20 |

### What changes when three ambiguous scenes are set aside?

After the sample was fixed, one visual review identified three images that warranted caution. A box overlaps a striped traffic marker in Video26. Two boxes overlap behind a person in Video29. In Video36 a small box covers the head and part of the upper body of someone close to the camera. We kept the original labels and registered this additional comparison before inference. The other six images may also contain ambiguous labels.

[Review before inference](https://github.com/aetherion-dt/aetherion-edge-vision/blob/bdcfb04616addfa72eea9be2bb914bcd7f1ac50e/research/site-labels.md) · [Explore 84 subsets](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0#ws-recheck) · [site-sensitivity-plan.json](../research/site-sensitivity-plan.json) · [site_sensitivity.py](../research/site_sensitivity.py)

**Helmet signals were concentrated in the flagged scenes.** At 0.35, overlapping crops yielded helmet-only signals for 3/21 small boxes with YOLO11n PPE and 1/21 with YOLO26s PPE. After removing the three images flagged before inference, neither model returned an assigned helmet or no-helmet signal for any of the remaining 15 boxes in either layout. Missing signals cannot establish whether someone wore a helmet.

[![Match changes across 84 six-image subsets and the four helmet signal states for the six retained scenes](images/field-pair/worksite-review.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0#ws-recheck)

The first two columns of counts use the six retained images and 15 small boxes. The last four columns cover all 84 ways to choose six of the nine images. Each comparison uses the same images for both layouts. More, tied and fewer count subsets. The range gives the smallest and largest changes in matches. Images recur in multiple subsets and the number of boxes varies. These are sensitivity checks, with no statistical inference.

| Model | Full | Overlap | More | Tied | Fewer | Change across subsets |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | 5/15 | 10/15 | 84 | 0 | 0 | +3 … +6 |
| YOLO26s | 8/15 | 12/15 | 84 | 0 | 0 | +2 … +6 |
| RT-DETRv4-S | 10/15 | 12/15 | 47 | 31 | 6 | −1 … +2 |

The second CSV contains 320 rows. Each combines one of the 160 settings with one of two reference layouts. Blank fields are inapplicable.

~~~sh
python3 research/site_sensitivity.py
python3 research/site_sensitivity.py --csv
python3 -m unittest -q test_site_sensitivity
~~~

To try real inference, open the separate construction clip below, press Start on the browser AI page and compare the two models. You can select your own local file or grant camera access there. This **different clip** cannot verify the counts in this study.

[YOLO11n PPE](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=en&model=ppe&clip=works) · [YOLO26s PPE](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=en&model=newppe&clip=works)

## Design fixed before viewing the images

The [label audit](../research/site-labels.md) covered 12,135 image–label pairs. We required class 0 only, positive areas and no edge overrun in the whole file. At least two person boxes in each selected image had to meet the size limit. Of 178 qualifying images, 100 came from a single scene entry. We chose the middle numeric frame suffix within each scene, choosing the earlier middle for even counts. We kept all nine, without substituting photos after looking at pixels or predictions. Scene labels are not unique site IDs.

[Published selection · 44de55f](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/site-trial-selection.json) · [site-trial-plan.json](../research/site-trial-plan.json) · [site-trial-selection.json](../research/site-trial-selection.json) · [site-trial-inputs.json](../research/site-trial-inputs.json)

| Scene | Source frame | Native dimensions | Candidates | Boxes | Small |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Video25](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=1) | 312 | 1920 × 1080 | 7 | 3 | 2 |
| [Video26](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=2) | 287 | 1920 × 1080 | 2 | 2 | 2 |
| [Video27](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=3) | 285 | 1920 × 1080 | 57 | 4 | 3 |
| [Video29](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=4) | 345 | 1920 × 1080 | 1 | 3 | 2 |
| [Video35](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=5) | 511 | 1920 × 1080 | 100 | 5 | 3 |
| [Video36](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=6) | 242 | 1920 × 1080 | 1 | 3 | 2 |
| [Video38](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=7) | 592 | 1920 × 1080 | 1 | 4 | 3 |
| [Video47](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=8) | 538 | 1920 × 1080 | 4 | 3 | 2 |
| [Video86](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=9) | 2955 | 1920 × 1080 | 5 | 3 | 2 |

Four layouts use one, two, two and nine calls per image. The two disjoint halves split at the middle. The overlapping windows each take 9/16 of the width and share the middle 1/8. After clipping, only centers on a window’s own side count. A center exactly on the midline belongs to the right. Grid tiles meet without overlap. Each view is processed at 640 × 640.

At each score cutoff (0.15, **0.35**, 0.51 or 0.65), match detections in descending score order, at most once per annotation, at intersection over union (IoU) ≥ 0.50. Match against all eligible person annotations before selecting the small ones. The main comparison uses 0.35 and small boxes. Unmatched detections are unverified. They can include people the annotations omit. The tables do not estimate precision, incident recall or false alarms per hour.

For each anchor use the highest scoring class. For YOLO11n PPE use classes 0 and 2, with class-wise non-maximum suppression at IoU 0.50. For YOLO26s PPE use 0 and 1, with 0.70. For each class separately take detections in descending score order. Assign each center at most once to an unused label whose upper 40% contains the center. The top and left edges are inclusive. For overlaps prefer the nearest point at 50% of the box width and 18% of its height, scaling x and y by that box’s dimensions. Break ties by annotation order. Bending and overlap can associate a signal with the wrong person.

## Runtime per image

We used a single CPU thread. Each model ran twice to warm up, then processed every image three times in rotating layout order. Repeats had to return identical predictions. Timing covers input preparation, inference, decoding model outputs and mapping boxes back into the image. It excludes loading files, decoding videos and comparing annotations. Elapsed time varies by device.

Medians over 27 image runs per cell. The 1,890 measured model calls exclude ten warm-ups.

| Model · ms | Full ×1 | Halves ×2 | Overlap ×2 | Grid ×9 |
| --- | ---: | ---: | ---: | ---: |
| YOLO11n | 23.2 | 46.5 | 47.1 | 204.4 |
| YOLO26s | 45.4 | 90.5 | 90.9 | 404.8 |
| RT-DETRv4-S | 79.7 | 160.3 | 159.5 | 719.2 |
| YOLO11n PPE | 22.2 | 44.4 | 44.9 | 193.8 |
| YOLO26s PPE | 44.8 | 90.2 | 89.7 | 395.4 |

Darwin arm64 · Python 3.12.11 · OpenCV 4.12.0 · NumPy 2.2.6 · ONNX Runtime 1.32.0

## Rebuild the tables without images or models

From the project root with Python 3.10 or later. These checks recompute the counts, verify the selected inputs by digest and compare the saved results. They do not rerun neural networks.

The web page expands 160 combinations into 1,440 CSV rows. A model only populates the fields relevant to its task. Empty cells are inapplicable.

[site-trial-runs.json](../research/site-trial-runs.json) · [verify_site_trial.py](../research/verify_site_trial.py) · [site-trial.json](../outputs/site-trial.json)

~~~sh
python3 research/verify_site_trial.py
python3 -m unittest -q test_site_trial
~~~

## Repeat the inference locally

Review the terms first. Use the [export instructions](detector-trial.md) through the RT-DETRv4-S export and install the [CPU packages](../research/aerial-requirements.txt) in a Python 3.12 environment. The study profile retrieves the browser runtime and models and checks the locally exported graph. The local inputs stay under a private subdirectory of `work/`. Do not expose that directory. Use a new run name to repeat timings.

The selection check requests the workbook, archive index and label ranges only. Preparing the inputs also requests the nine selected JPEG members, about 6 MB of photos. The server must support HTTP ranges.

~~~sh
python offline.py prepare --profile study
python research/site_inputs.py --selection
python research/site_inputs.py --prepare site-run
python research/site_inputs.py --check site-run
python research/site_trial.py --run site-run
python research/verify_site_trial.py --run site-run
~~~

[site_labels.py](../research/site_labels.py) · [site_inputs.py](../research/site_inputs.py) · [site_trial.py](../research/site_trial.py)

## Data, code and weights

Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

We derived the scene register, counts, result tables, charts and corresponding screenshots from the workbook and person annotations and share these adaptations under CC BY-SA 4.0. The source photographs, workbook, label coordinates and classifier weights stay out of the public bundle. The workbook is never used as personal ground truth.

The project code uses [Apache-2.0](../LICENSE). The linked YOLO model cards identify AGPL-3.0. RT-DETRv4 code is Apache-2.0. Check the checkpoint and export terms separately. No model file is included in this repository or demo archive.

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/blob/ca72a12b15efcbcac31b5f4664f7bd9771914459/README.md) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/blob/c96a0853f101d74fee5f253b62922b0f38cf86d0/README.md)
