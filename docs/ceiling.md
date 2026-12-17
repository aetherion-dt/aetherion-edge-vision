**English**　·　[한국어](ceiling.ko.md)　·　[日本語](ceiling.ja.md)

# Is the top of a person box a good place to look for a hard hat?

[Fixed protocol](../research/ceiling-plan.json) · [Original commit](https://github.com/aetherion-dt/aetherion-edge-vision/tree/e23f49bcb79cff411ef8973671f7435762ed584c) · [Earlier crop study](focus.md) · [Source record](https://data.mendeley.com/datasets/3gsccdgbjw/1)

[**See the bridge at 4 s**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=scene&sample=bridge&at=4) · [Explore the warehouse counts](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=study) · [Run on this device](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=local&sample=bridge&at=4) · [Test the effect of decoding](ceiling-pixels.md)

**Changing the region around a person recovered no additional uncovered heads in the primary comparison.** With YOLO26s PPE on tight crops, the top band and the torso rule matched the same 10 of 59 uncovered-head labels. We followed each label through the pipeline to understand why. Research only. Never use these outputs to make safety decisions.

## For 43 of 59 labels, the limiting step came before assignment

| Uncovered-head labels still eligible | Top 40% | Torso axis |
|---|---:|---:|
| Same-class candidate nearby · IoU ≥ 0.10 | 23 | 23 |
| Candidate overlaps enough · IoU ≥ 0.50 | 16 | 16 |
| Center accepted by exactly one person and consistent with crop | 11 | 11 |
| Highest score for that class and person | 11 | 11 |
| No competing hard-hat signal | 10 | 10 |
| Final one-to-one matches | 10 | 10 |

The table counts **labels**. The same candidate can overlap several labels until the last step. For 43 labels, no candidate of the right class covered enough of the box at IoU 0.50. A different region cannot recover these cases. The detector may have missed the head, placed the box poorly or predicted the other class.

Both rules matched exactly the same labels. Ten of 17 uncovered-head predictions matched, giving 58.8% precision. Ten of 59 labels were found, giving 16.9% recall. Separately, the system withheld 50 of 136 person boxes. Forty-nine lacked evidence and one received conflicting signals. The torso estimate was usable in 122 boxes. Eleven boxes had no matching pose and three had an uncertain joint, so both used the upper band in those 14 cases.

[![Warehouse results with paired matches, candidate counts and six consecutive blocks](images/ceiling/study.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=study&target=noHelmet&pair=orientation)

## What did cropping and orientation change?

| Change on the original 640 × 640 images | Uncovered matched / 59 | Uncovered extras | Helmet matched / 66 | Helmet extras | Withheld / 136 |
|---|---:|---:|---:|---:|---:|
| YOLO26s PPE · band → axis | 10 → 10 | 7 → 7 | 43 → 43 | 26 → 26 | 50 → 50 |
| YOLO26s PPE · full frame → tight crop | 2 → 10 | 1 → 7 | 51 → 43 | 17 → 26 | 65 → 50 |
| YOLO11n PPE · band → axis | 0 → 0 | 44 → 46 | 16 → 16 | 49 → 49 | 27 → 25 |
| RF-DETR + DINOv2 · band → axis | 39 → 41 | 15 → 15 | 58 → 58 | 3 → 3 | 21 → 19 |
| RF-DETR + DINOv2 · vertical → axis | 41 → 41 | 15 → 15 | 56 → 58 | 3 → 3 | 21 → 19 |

- [Change the crop](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=study&pair=crop) while keeping the upper band fixed. YOLO26s PPE gained eight uncovered-head matches and lost eight helmet matches. Both classes produced more unmatched predictions. PPE detector calls rose from 72 to 136.
- [Locate heads and classify each one](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=study&model=rf&pair=orientation). This approach recovered two uncovered heads with the torso region. Placing a circle of the same size [straight above the shoulders](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=study&model=rf&pair=direction) recovered the same two. We cannot credit the tilt of the torso for that gain.
- [Rotate the whole image 90°](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=study&model=rf&condition=roll&target=helmet). In this stress test, the same head detector and classifier gained helmet matches from 13 to 25, while uncovered-head matches fell from two to one. Only 60 of 133 person boxes had usable torso estimates. This transformation tells us little about falls or new sites.

The results depend on one recording, the chosen threshold and how the boxes are defined. Models can differ in training data and target geometry. Without full-body reference boxes we cannot score ownership directly. The default rule is unchanged.

## Three things to try

1. [Open the bridge at 4 s](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=scene&sample=bridge&at=4) and select box 1. The center of the stored YOLO11n detection falls in the top 40% but lies about 14 pixels outside the torso circle. **Next difference** takes you to a case with overlapping boxes.
2. [Rotate the illustration](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=lab&angle=90&zoom=0) to 90°. Make one joint uncertain and the circle falls back to the upper band. The drawing uses simulated inputs and runs no models.
3. [Run inference in the browser](ceiling-pixels.md) on a video frame and its lossless reference. Local files and camera images stay in the browser.

<picture>
  <source media="(max-width: 600px)" srcset="images/ceiling/phone.jpg">
  <img src="images/ceiling/scene.jpg" alt="The top band accepts the bridge worker’s hard hat candidate and the torso rule withholds a decision">
</picture>

[Credits and edits for the three sources](../media/SOURCES.md#focus) · Bridge video by Mikael Maffei / Sounds of Changes, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). These examples have no verified hard-hat labels. They are excluded from the warehouse test.

![Synthetic drawing with an adjustable camera angle and configurable signals](images/ceiling/lab.jpg)

[Aggregate counts](../outputs/ceiling.json) · [Browser checks](../research/check-ceiling.cjs) · [Release tests](../test_ceiling_release.py). We ran 48 combinations per input condition on the original, reduced and rotated versions. The two CPU runs produced byte-identical local outcome and metadata files.

## What counts as a new observation?

The test uses **one recording**, represented by 72 consecutive 640 × 640 images from an overhead warehouse camera. Across them, 66 labels show a helmet, 59 show an uncovered head. These are repeated observations. There are no person identities or full-body boxes in the evaluation labels. We cannot infer a violation or count unique workers. Training overlap with the models is unknown. This sample cannot count towards the separate [field collection](../research/field-intake.md). Do not use this research for safety decisions.

The archive contains two sources. We use only the warehouse series from Esalab at Universidad de Salamanca. We inspected the manifest and annotation counts when designing the experiment. The [protocol](../research/ceiling-plan.json) was published before inspecting model scores or decoding those images.

| Warehouse frame numbers | Use |
|---|---|
| 1–570 | Training split, metadata only |
| 571–580 | Gap |
| 581–733 | Validation split, metadata only |
| 734–743 | Gap |
| 744–815 | All 72 official test frames |

One easy mistake is to group by `roboflow_split`. This column describes a previous export. In today's test set it says train on 52 images, valid on 11 and test on nine. Match **both** the published temporal assignment in `split_manifest.json` and the COCO split directory instead. The other 706 test photos are excluded. The original COCO id 0 is `head` and id 1 is `helmet`. Our analysis uses explicit names.

## The comparison

1. Detect people once per input with two overlapping YOLO26s passes. Keep up to four candidates at or above 0.35. A missing person supplies no helmet decision. Compare the whole frame, two tiles, a wider crop and the earlier tight crop. Each view produces one fixed set of equipment candidates per model.
2. Test **Band** (top 40% of each person box), **Box** (the entire box), **Upright** (a circle above the shoulders) and **Axis** (the same circle in the direction from hips to shoulders). The last two require four confident torso points from YOLO26n-pose. Each falls back to Band when the pose is missing, unreliable or foreshortened. The [equations and limits](../research/ceiling-plan.json) are fixed. There is no need for face landmarks or an identity across frames.
3. A candidate center must be accepted by exactly one person and must agree with its crop owner. Keep the strongest signal per class in that slot. Opposite signals or no evidence mean withhold. Match the remaining boxes one to one, per class, in confidence order at IoU ≥ 0.50.
4. The main comparison is **Band → Axis** on identical YOLO26s PPE candidates from tight crops. Check **whole frame → tight crop** separately under Band. Keep hits gained and lost, unmatched predictions and withheld slots separate. The other models are YOLO11n PPE and RF-DETR Small with the DINOv2-based classifier. Half-size input and a 90° clockwise rotation are simulated stresses. All six 12-frame blocks belong to the same recording.

As a supplemental diagnostic, trace each reference through overlapping same-class candidates (IoU ≥ 0.10), candidates reaching 0.50, assignment, top score, conflict checks and one-to-one matching. Several labels can share the same candidate until that last step. The 0.10 check never awards a match. A missing reference and a withheld person slot have different denominators.

[Pose-guided helmet detection](https://doi.org/10.1038/s41598-026-66580-4) and [domain shift and temporal separation in CCTV](https://doi.org/10.3390/app162110544) motivate the questions. The geometry control is our own experiment. We do not reuse the papers’ images, train the published networks or reproduce their reported metrics.

## Repeat locally

[Source checks](../research/ceiling_input.py) · [Geometry](../research/ceiling_rules.py) · [CPU inference](../research/ceiling_run.py) · [Aggregation](../research/ceiling_report.py) · [Synthetic tests](../test_ceiling.py)

Review the terms below. Use Python 3.12.11 in the project root with a POSIX shell. Both `--fetch` lines are optional if the exact bytes are already available. The first downloads the publisher’s entire ZIP to verify its hash. Only the test subset described above is decoded. The second retrieves six ONNX files. The scoring steps are offline. Use new run directories and keep all of `work/` private.

```sh
python3.12 -S -m unittest test_ceiling
python3.12 -m venv work/ceiling/env
py=work/ceiling/env/bin/python
"$py" -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 \
  onnxruntime==1.32.0 pillow==13.0.0
"$py" -S research/ceiling_input.py --fetch dataset
"$py" -S research/ceiling_input.py --fetch graphs
"$py" -S research/ceiling_input.py
"$py" research/ceiling_run.py --run first
"$py" research/ceiling_run.py --run second
cmp work/ceiling/first/local.jsonl work/ceiling/second/local.jsonl
cmp work/ceiling/first/meta.json work/ceiling/second/meta.json
"$py" -S research/ceiling_report.py --recount
```

## Credits and terms

The [project code](../LICENSE) and model weights have separate terms. Check framework, training-data and base-model restrictions before use. The warehouse archive, model files, image coordinates and individual decisions stay local.

[Arturo Álvarez Sánchez, Sergio García González, David Cruz García & Gabriel Villarrubia González (2026). *Helmet Detection Dataset for Industrial Warehouses: Hard Hat Workers Extended with Proprietary Warehouse Video Frames*, v1, Mendeley Data](https://doi.org/10.17632/3gsccdgbjw.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO26n-pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

[RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) · Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
