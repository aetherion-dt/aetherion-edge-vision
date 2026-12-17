**English**　·　[한국어](bands.ko.md)　·　[日本語](bands.ja.md)

# What does a one-second tracking score measure?

[17 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=17&rate=3&mask=1)　·　[24 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=24&rate=3&mask=1)　·　[Fixed comparison](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&cam=24&rate=3&mask=1#paired)　·　[JSON](../outputs/bands-study.json)

**A policy for starting new tracks can change the result.** In one view ARC-SORT linked 20 more pairs than OC-SORT. In the subset where both reported a starting track the gap was just 2. Only 125 of 279 pairs had a person detection at both ends. The other 154 never reached the association test.

Drag the divider on an intermediate frame. Zoom in on the parked cars. Change the sampling rate, detector and two methods, then change the denominator. The player is a two-second illustration selected from the annotations before scoring. The numbers cover all eligible windows in the selected view. This is a replay of local CPU experiments. No model runs in this page.

<picture>
  <source media="(max-width: 600px)" srcset="images/bands/mobile.jpg">
  <img src="images/bands/compare.jpg" alt="Parking scene, movable mask and paired link counts in Chrome" width="100%">
</picture>

## The comparison specified before the run

One staged parking scene, two cameras, 455 partly overlapping windows and 711 pairs. A pair represents the same annotated person at t and t + 1 s, at most 120 pixels tall at each end of a 1920 × 1080 image. The same person may contribute many pairs. We never link across cameras. An earlier 15-second example and any windows touching it are excluded. This is a known session, so it cannot establish performance at another site.

We fixed YOLO26s, 3 Hz and a synthetic mask. Only the two intermediate frames have six gray strips covering 20% of each image. Both ends and the preceding second stay clear. The last column drops each occupied 30-second block in turn and reports the range of differences in counts. This is a sensitivity check. The overlapping views and shared frames preclude treating each pair as an independent trial.

| Camera | Pairs | Both ends | OC-SORT | ARC-SORT | ARC only | OC only | Net | Drop one block |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | 432 | 128 | 63 | 96 | 36 | 3 | +33 | +24 – +33 |
| 24 | 279 | 125 | 84 | 104 | 22 | 2 | +20 | +14 – +20 |

Read from left to right. If one endpoint lacks a matched detection, the pair is a miss. If there is no starting track, count a withheld start. If its number disappears, count a loss. Otherwise check the destination against a different annotation, no matched annotation, or the correct one. An unverified destination might hide a switch. Zero links to another **marked** person does not rule out switches.

| View | Method | Miss | No start | Lost | Other | Unverified | Correct |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | OC-SORT | 304 | 36 | 28 | 0 | 1 | 63 |
| 17 | ARC-SORT | 304 | 0 | 31 | 0 | 1 | 96 |
| 24 | OC-SORT | 154 | 28 | 9 | 0 | 4 | 84 |
| 24 | ARC-SORT | 154 | 0 | 14 | 0 | 7 | 104 |

## Why the gap narrows

**Additional analysis chosen after scoring.** In camera 17, OC-SORT had withheld the start in 19 of the 36 pairs only ARC-SORT linked. In camera 24 that accounts for 18 of 22. Keeping just the pairs with both starts leaves 63 vs 77 out of 92, and 84 vs 86 out of 97. This conditions on each method’s output. It cannot isolate the effect of motion prediction.

![One-second links when both methods start](images/bands/starts.jpg)

## Five methods on the same boxes

Correct links, 3 Hz with strips. ¹ ARC-SORT with both the interacting multiple model (IMM) and adaptive EIoU disabled. ² Both enabled. Both versions use only motion and box data. Re-identification, camera motion compensation and appearance weights are disabled. These are custom controls. The detector and its thresholds are identical within each row.

| View | Detector | Both ends | Local | ByteTrack | OC-SORT | ARC¹ | ARC² |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | YOLO26s | 128 | 72 | 87 | 63 | 85 | 96 |
| 17 | YOLO11n | 40 | 19 | 29 | 19 | 26 | 32 |
| 24 | YOLO26s | 125 | 85 | 107 | 84 | 98 | 104 |
| 24 | YOLO11n | 65 | 38 | 54 | 39 | 50 | 53 |

## How many pictures arrived?

YOLO26s. Each cell gives the count **clear / masked**. At 1 Hz there is no intermediate frame to cover. The last column supplies the same three images per second, with an empty detection list at each skipped tick on a 6 Hz clock. For ARC-SORT in camera 24, the masked count moves from 104 to 114 without another observed image. Updating the tracker clock deserves its own control. The local rule uses elapsed time and expires at 0.95 s.

| View | Method | 6 Hz | 3 Hz | 2 Hz | 1 Hz | 3 Hz + empty |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | OC-SORT | 94 / 86 | 65 / 63 | 53 / 52 | 24 | 64 / 62 |
| 17 | ARC-SORT | 111 / 103 | 101 / 96 | 86 / 79 | 56 | 99 / 97 |
| 24 | OC-SORT | 111 / 101 | 88 / 84 | 63 / 58 | 17 | 89 / 85 |
| 24 | ARC-SORT | 111 / 108 | 109 / 104 | 94 / 84 | 52 | 114 / 114 |

The groups overlap. In camera 17 only 31 pairs touch another person’s box at either end. In camera 24 only 2 do. A box intersection is a weak proxy for obstruction. Natural occlusion, long-term tracking and different sites still need independent review. No defaults changed. Use this page for research only. Never rely on it for safety decisions.

<details>
<summary>Phone view of camera 17, both endpoints detected</summary>

<img src="images/bands/mobile.jpg" width="345" alt="Phone view of camera 17, both endpoints detected">

</details>

## Reproduce and audit

We sampled exact video timestamps at 6 Hz before subsampling. Each detector processed four square crops. We reran it on each changed image. Tracker input starts at score 0.15. We match endpoints from score 0.35, by descending confidence then best remaining IoU ≥ 0.50. All fully visible people compete for matches, including large boxes. Each window starts fresh with one second of prior observations. Two full passes agreed exactly on this host. Each used 2,963 original images and 2,275 altered copies for 41,904 crop evaluations across two detectors.

[2026-12-17 · Plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/a0da213ae12e24c26a8a72bc4f8765b4a69ccdca/research/bands-plan.json) · [bands-plan.json](../research/bands-plan.json) · [bands-runs.json](../research/bands-runs.json) · [verify_bands.py](../research/verify_bands.py)

Check the published counts without model weights or a network connection.

```sh
python3 research/verify_bands.py
python3 research/bands_preview.py
python3 -m unittest test_bands
```

To rerun inference, review the licenses below. Use a clean macOS arm64 environment with Python 3.12.11, FFmpeg 8.1.1 and Node.js 25.4.0. Preparation downloads the model bundle and two source videos plus annotations. Keep the private work directory off public servers. Use new run names for each repeat. The pair bundle also includes a YOLO26n graph which this study does not use.

```sh
set -e
python3.12 -m venv work/bands-env
. work/bands-env/bin/activate
python -m pip install --only-binary=:all: --require-hashes -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt
python offline.py prepare --profile pair
python research/campus_source.py --prepare campus-v2
python research/campus_source.py --check campus-v2
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
python research/bands_methods.py
for pass in bands-a bands-b; do
  for cam in 17 24; do
    for model in scale vehicle; do
      python research/bands_trial.py --source campus-v2 --camera "$cam" --model "$model" --run "$pass-$cam-$model"
    done
  done
done
python research/verify_bands.py --collect bands-a bands-b bands-verify
python research/bands_preview.py --create campus-v2 bands-sheets
```

[Chrome · Playwright Core · QA](../research/check-bands.cjs) · [Chrome · JPEG](../research/capture-bands.cjs)

Our scripts use Apache-2.0. Video excerpts, packages and weights have separate terms. No detector weights or full recordings are distributed here.

- [Apache-2.0](../LICENSE) · [trackers 2.7.1](https://pypi.org/project/trackers/2.7.1/) · [ARC-SORT 0.1.1](https://pypi.org/project/arcsort/0.1.1/) · [ARC-SORT](https://github.com/Athlitix/arcsort/tree/3f7ca1c1d112e01788efd178a4a31a6444e78263) · [arXiv:2610.22306](https://arxiv.org/abs/2610.22306)
- [Malon et al. · Toulouse Campus Surveillance Dataset 2.0.0](https://zenodo.org/records/3697806) · [CC BY 4.0](../media/SOURCES.md#bands-credits) · [JPEG · SHA-256](../media/bands-assets.json)
- AGPL-3.0 · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [SHA-256](../browser-models.json)
