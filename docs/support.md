**English**　·　[한국어](support.ko.md)　·　[日本語](support.ja.md)

# Does fixing a ranking score help find people?

[**Compare all eight cameras**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=audit) · [Why did 0.00893 become 128.86?](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=score) · [Protocol](../research/support-plan.json) · [JSON](../outputs/tiles-support.json) · [Python](../research/support_report.py)

We changed one calculation after the detector had finished. On the original three MEVA views, the adjusted YOLO26s ranking gained **18 matches** and lost **one**. On five campus views it gained **none** and lost **one**. The formula now bounds the score. This did not give a consistent improvement in label matches. The demo keeps the original methods.

[![Compare all eight cameras](images/tiles/audit.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=audit)

## One frame prompted the test

In a teaching frame from G424 at 113 s, a cluster whose strongest input was 0.00893 ranked first at **128.86**. The adjusted score moved that box to **27th of 37**. At up to 12 boxes and IoU ≥ 0.50, both orders matched the same **5 of 7** labels. Nothing tells us whether an unmatched box really contained a person.

[![Why did 0.00893 become 128.86?](images/tiles/score.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=score)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · Crops and overlays](../media/SOURCES.md#tiles-credits)

The original MEVA study and two campus videos were already familiar. We published the [follow-up design](../research/support-plan.json) after seeing that extreme score and before measuring how often it recurred or testing the new rankings. We selected three more views from ToCaDa scenario 1 using the archive listing and annotations before viewing the videos. This is exploratory work.

## What changed at a limit of 12 boxes?

A frame is one sampled second from one camera, including seconds without labels. Both detectors use the same frames. Do not add the two model rows or count the indented scenarios twice. A label is one annotated rectangle in one frame. It can recur.

| Detector | Data | Frames >1 / all | Boxes >1 / kept | C=0 | Both | Labels | F3 | Adjusted | New / lost |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | MEVA | 109 / 900 | 137 / 7,605 | 146 | 136 | 3,629 | 1,927 | 1,944 | +18 / −1 |
| YOLO26s | ToCaDa | 197 / 1,467 | 215 / 14,174 | 232 | 213 | 1,056 | 635 | 634 | 0 / −1 |
| YOLO26s | ↳ 2 | 142 / 600 | 158 / 7,120 | 165 | 157 | 942 | 545 | 544 | 0 / −1 |
| YOLO26s | ↳ 1 | 55 / 867 | 57 / 7,054 | 67 | 56 | 114 | 90 | 90 | 0 / 0 |
| YOLO11n | MEVA | 45 / 900 | 45 / 8,900 | 45 | 45 | 3,629 | 1,550 | 1,561 | +11 / 0 |
| YOLO11n | ToCaDa | 56 / 1,467 | 57 / 15,823 | 59 | 55 | 1,056 | 585 | 584 | 0 / −1 |
| YOLO11n | ↳ 2 | 19 / 600 | 20 / 7,190 | 24 | 20 | 942 | 494 | 493 | 0 / −1 |
| YOLO11n | ↳ 1 | 37 / 867 | 37 / 8,633 | 35 | 35 | 114 | 91 | 91 | 0 / 0 |

Counts above 1 refer to the original F3 scores. C = 0 means zero coverage at the scale-space peak. Both counts boxes satisfying both conditions. The control F2 also exceeded 1, once on each dataset for YOLO26s and once on ToCaDa for YOLO11n. The largest of these F2 scores was 1.1262. Removing only zero-coverage peaks cannot bound every score.

## Which calculation changed?

The detector sees a whole frame and four overlapping tiles. Keep F3 peaks, members and coordinates fixed. For each of the five passes take the largest weight times class score and sum over passes to get A. Sum the largest weights per pass to get U. Empty passes contribute zero. With M the largest score of any member, A ≤ M U. The two adjusted formulas therefore cannot exceed M. Set ε = 0.000001.

| Rule | Formula |
| --- | --- |
| F3 | `A / (C + ε)` |
| aligned | `A / (max(C, U) + ε)` |
| floor | `A / (max(1, C, U) + ε)` |
| omit | `F3 if C > 0` |

Ties keep their original order. The next table counts changed leaders and changed top-12 sets under **aligned**. The final four columns give label matches for all rules at IoU ≥ 0.50. The diagnostic omit rule can return fewer boxes.

| Detector | Data | Leader | Set | F3 | aligned | floor | omit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | MEVA | 139 | 116 | 1,927 | 1,944 | 1,949 | 1,937 |
| YOLO26s | ToCaDa | 235 | 146 | 635 | 634 | 635 | 636 |
| YOLO11n | MEVA | 52 | 110 | 1,550 | 1,561 | 1,568 | 1,553 |
| YOLO11n | ToCaDa | 86 | 42 | 585 | 584 | 584 | 585 |

## The limit can reverse the result

Each cell below is adjusted matches minus F3 matches. The column pairs the box limit with minimum IoU. At 4 boxes and 0.50 both datasets gained matches on both detectors. At 12, both detectors lost one match on campus. At 24, all six campus differences were zero. The 4-box result is a sensitivity check. We did not replace the planned 12-box setting.

| Detector | Data | 4/0.30 | 4/0.50 | 4/0.70 | 12/0.30 | 12/0.50 | 12/0.70 | 24/0.30 | 24/0.50 | 24/0.70 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | MEVA | +82 | +68 | +9 | +20 | +17 | +2 | 0 | +1 | 0 |
| YOLO26s | ToCaDa | +14 | +12 | +9 | −3 | −1 | +1 | 0 | 0 | 0 |
| YOLO11n | MEVA | +36 | +25 | +2 | +15 | +11 | +2 | +2 | +1 | 0 |
| YOLO11n | ToCaDa | +4 | +2 | 0 | −1 | −1 | 0 | 0 | 0 | 0 |

<details>
<summary>Camera by camera, 12 boxes and IoU ≥ 0.50</summary>

| Detector | Camera | Frames | Affected | Boxes >1 | C=0 | Peak | Leader | Set | Labels | F3 | Adjusted |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | G340 | 300 | 32 | 39 | 42 | 5,098.33 | 36 | 16 | 879 | 370 | 372 |
| YOLO26s | G424 | 300 | 67 | 85 | 89 | 12,793.58 | 90 | 99 | 2,326 | 1,236 | 1,251 |
| YOLO26s | G423 | 300 | 10 | 13 | 15 | 161.44 | 13 | 1 | 424 | 321 | 321 |
| YOLO26s | F2C17 | 300 | 103 | 118 | 119 | 61,367.42 | 117 | 54 | 583 | 304 | 303 |
| YOLO26s | F2C24 | 300 | 39 | 40 | 46 | 17,250.08 | 53 | 62 | 359 | 241 | 241 |
| YOLO26s | F1C1 | 289 | 19 | 21 | 30 | 937.70 | 22 | 25 | 33 | 31 | 31 |
| YOLO26s | F1C2 | 289 | 17 | 17 | 16 | 1,900.41 | 20 | 5 | 46 | 44 | 44 |
| YOLO26s | F1C12 | 289 | 19 | 19 | 21 | 4,045.84 | 23 | 0 | 35 | 15 | 15 |
| YOLO11n | G340 | 300 | 0 | 0 | 0 | 0.93 | 3 | 16 | 879 | 271 | 272 |
| YOLO11n | G424 | 300 | 44 | 44 | 44 | 1,735.02 | 47 | 94 | 2,326 | 953 | 963 |
| YOLO11n | G423 | 300 | 1 | 1 | 1 | 425.08 | 2 | 0 | 424 | 326 | 326 |
| YOLO11n | F2C17 | 300 | 12 | 13 | 16 | 10,321.65 | 22 | 12 | 583 | 265 | 264 |
| YOLO11n | F2C24 | 300 | 7 | 7 | 8 | 701.43 | 13 | 25 | 359 | 229 | 229 |
| YOLO11n | F1C1 | 289 | 35 | 35 | 35 | 2,109.93 | 39 | 4 | 33 | 31 | 31 |
| YOLO11n | F1C2 | 289 | 1 | 1 | 0 | 1.13 | 9 | 1 | 46 | 43 | 43 |
| YOLO11n | F1C12 | 289 | 1 | 1 | 0 | 1.11 | 3 | 0 | 35 | 17 | 17 |

</details>

## What the cameras show

MEVA includes two views of the same parking session and a corridor. ToCaDa has five views from a single campus. Two were used earlier. For the other scenario, we excluded cameras with documented padding or resolution exceptions, then kept the three with the most fully visible person annotations at integer seconds. They are not three independent sites. The camera sets and people may overlap.

One run contains 2,367 frames per detector and five passes per frame. Across two detectors and two independent decodes, this is 47,340 ONNX calls. For each camera and model we matched both runs byte for byte, including frame, candidate and output digests. The CPU implementation and the JavaScript port matched on the original ranks and label assignments at the registered tolerances. Input video, identities, trajectories and weights are excluded from the results file.

For ToCaDa we read only the named ZIP members. We checked the directory, offsets, member lengths and CRC32, and published each video SHA-256. We did not verify the entire ZIP archives. We inspected annotated frames locally, using presentation times and fully visible person or human labels at integer seconds. Some input regions are blurred by the source. Cameras run at different frame rates, and coverage is uneven. For example, F1C12 had only 35 labels in 289 samples.

Numbers are dependent counts of matches to partial annotations. They cannot establish precision, false alarms, unique people, cross-camera identity, or detection performance at another site. The two camera groups differ in scene geometry and annotation practice. Neither rule is intended for real safety decisions.

## Sources and terms

T. Malon et al. · [Toulouse Campus Surveillance Dataset 2.0.0](https://zenodo.org/records/3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Scenario 1](../research/support-plan.json) · [Scenario 2](../research/two-view-inputs.json)

We used the implementation of scale-space fusion by S. Becker et al. The changes to the denominator and the zero-coverage test here are our experiments. This report describes only the pinned implementation, models and inputs.

[MEVA KF1 · CC BY 4.0](../media/SOURCES.md#tiles-credits) · [SCAHI](https://arxiv.org/abs/2611.12657) · [Apache-2.0 · Fraunhofer IOSB](../research/scahi-NOTICE.txt) · [JS](../tiles-bounds.js) · [YOLO26s / YOLO11n · AGPL-3.0](tiles.md) · [Apache-2.0](../LICENSE)

## Check without video or weights

SHA-256 · [tiles-support.json](../outputs/tiles-support.json) · `608679b8373b5352bac1f8b65246dc04ce1da04815f4c0963f53da2e9f5b9b89`

The CSV has 432 settings. Do not sum repeated frame totals across variants or thresholds. The JSON also contains the two height bands, 30-second blocks, the G424 example and both run digests.

```sh
python3.12 -S research/support_report.py
python3.12 -S -m unittest test_support
node research/support_bridge.cjs
node research/check-tiles.cjs
python3.12 -S research/support_report.py --csv > score-check.csv
```

## Repeat the experiment

Use a fresh checkout and review the terms first. Python 3.12.11, macOS on Apple Silicon and Node 25.4.0 were used here. The following commands fetch the source material and external weights separately. They also create local contact sheets in `work/support`. Review the alignment before inference. Do not include these sheets in the release.

```sh
python3.12 -m venv work/score-env
. work/score-env/bin/activate
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python research/tiles_inputs.py --get core
python offline.py prepare --profile offsets
python research/tiles_inputs.py
python research/campus_source.py --prepare campus-v2
python research/campus_source.py --check campus-v2
python research/support_campus.py --get
python research/support_campus.py
for cam in F1C1 F1C2 F1C12 F2C17 F2C24; do
  python -B research/support_sample.py "$cam" --preview || exit 1
done
```

Once the inputs match, run the two passes independently. Each pass starts from the original files. Results are written once and never overwritten.

The comparison first checks both run digests within each environment. If the Python or Node version string differs, it reports this separately and compares every other field except the enclosing run digests. Input, candidate and output digests, package versions and counts must still match exactly.

```sh
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
export NUMEXPR_NUM_THREADS=1 TRACKERS_DISABLE_TELEMETRY=1 SUPERVISION_NO_ANALYTICS=1
python -B research/support_cases.py --replay
for run in first second; do
  for model in scale vehicle; do
    for cam in G340 G424 G423 F2C17 F2C24 F1C1 F1C2 F1C12; do
      python -B research/support_trial.py "$run" "$cam" "$model" || exit 1
    done
  done
done
python -S research/support_report.py --compare
```
