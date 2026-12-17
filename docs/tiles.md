**English**　·　[한국어](tiles.ko.md)　·　[日本語](tiles.ja.md)

# One person, several tiles. Which box survives?

[Registered comparison](../research/tiles-plan.json) · [Two clocks in the parking lot](offsets.md) · [Earlier tracking experiment](bands.md)

A person at a tile boundary may appear in several boxes. Greedy non-maximum suppression (NMS) keeps a high-scoring box and removes close overlaps. SCAHI combines evidence across views of the same frame. **Both get the same input boxes and can return at most 12 per frame.** We count newly matched and lost references separately.

## What changed at the same output limit?

On YOLO26s, SCAHI F2 matched **171 additional rectangles but lost 141**, a net gain of 30 over NMS. One parking view accounts for the gain. Leave out G424 and the difference falls to −31. Across the three leave-one-camera checks it ranges from −31 to +47. We are keeping the current defaults. This is an exploratory comparison at one site.

| View | Labels | Whole | 4 tiles | NMS | F2 | F3 | F2 only¹ | NMS only¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G340 | 879 | 212 | 379 | 389 | 372 | 370 | 23 | 40 |
| G424 | 2,326 | 969 | 1,247 | 1,192 | 1,253 | 1,236 | 140 | 79 |
| G423 | 424 | 296 | 333 | 335 | 321 | 321 | 8 | 22 |
| YOLO26s | 3,629 | 1,477 | 1,959 | 1,916 | 1,946 | 1,927 | 171 | 141 |
| YOLO11n | 3,629 | 1,068 | 1,598 | 1,572 | 1,580 | 1,550 | 168 | 160 |

¹ Pairwise comparison between F2 and NMS. Each model row pools the three views. At most 12 boxes per frame, IoU ≥ 0.50. Whole, tiles and the three combined methods cost one, four and five calls respectively. On YOLO26s, among the 3,012 labels shorter than 64 pixels, F2 matched 1,566 and NMS matched 1,524. On 357 keyframe labels the counts were 189 and 188.

| Model | Limit | NMS outputs | F2 outputs | NMS matches | F2 matches | Difference |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | 4 | 3,279 | 3,217 | 1,241 | 1,316 | +75 |
| YOLO26s | 12 | 8,534 | 7,696 | 1,916 | 1,946 | +30 |
| YOLO26s | 24 | 13,229 | 11,682 | 2,100 | 2,056 | −44 |
| YOLO11n | 4 | 3,416 | 3,334 | 1,019 | 1,071 | +52 |
| YOLO11n | 12 | 9,465 | 8,783 | 1,572 | 1,580 | +8 |
| YOLO11n | 24 | 15,624 | 13,798 | 1,816 | 1,748 | −68 |

The limit is a ceiling. Actual counts vary. With a limit of 24, NMS matched more on both detectors. Even at 12, changing the minimum IoU to 0.30 put F2 behind NMS by 24 on YOLO26s. The labels are incomplete, so fewer outputs do not establish a lower false alarm rate.

<details>
<summary>How much did F2 gain or lose in each 30-second segment?</summary>

| YOLO26s | 0 s | 30 s | 60 s | 90 s | 120 s | 150 s | 180 s | 210 s | 240 s | 270 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G340 | -1 | 2 | -2 | 0 | 0 | -1 | -2 | -5 | -9 | 1 |
| G424 | 0 | 12 | 11 | 14 | 8 | 2 | 3 | 4 | 1 | 6 |
| G423 | 0 | -1 | 0 | -5 | 0 | -8 | 2 | -4 | 1 | 1 |

Column headers are start times. Each cell is F2 minus NMS at 12 boxes and 0.50 IoU. Adjacent segments share subjects.

</details>

## Could the tracker keep the same link for one second?

Each row covers 3,132 pairs across 625 overlapping windows. At 1 Hz the motion-only ARC-SORT variant kept 97 more links than OC-SORT, but links to other labeled destinations rose from 6 to 23. In 2,285 pairs at least one endpoint lacked a qualifying detection. A different annotation can still refer to the same person. Unverified means the linked box was outside the labeled matches.

| Input | Tracker | Same | Unverified | Other label | Lost | Start withheld | Missing endpoint |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3 Hz | OC-SORT | 778 | 10 | 5 | 20 | 34 | 2,285 |
| 3 Hz | ARC-SORT | 809 | 13 | 4 | 21 | 0 | 2,285 |
| 1 Hz | OC-SORT | 593 | 8 | 6 | 48 | 192 | 2,285 |
| 1 Hz | ARC-SORT | 690 | 27 | 23 | 107 | 0 | 2,285 |
| 1 Hz + empty updates | OC-SORT | 596 | 6 | 7 | 46 | 192 | 2,285 |
| 1 Hz + empty updates | ARC-SORT | 702 | 26 | 26 | 93 | 0 | 2,285 |
| 3 Hz with a gap | OC-SORT | 764 | 7 | 8 | 34 | 34 | 2,285 |
| 3 Hz with a gap | ARC-SORT | 778 | 13 | 8 | 48 | 0 | 2,285 |

Both trackers received the same YOLO26s NMS boxes from all five views, up to 24 with score ≥ 0.15. Endpoints required a score ≥ 0.35 and IoU ≥ 0.50. We reset state for every window and allowed one second of history. Empty updates keep the clock at 3 Hz. The gap removes two inputs between endpoints after a full history. These are simulated interruptions. A box touching another box does not prove occlusion.

Two passes through the recordings produced identical hashes for the inputs, proposals, rankings and counts. Across **54,000 forward calls** on one Apple M4 Pro, the YOLO26s full-frame path averaged 34.1 and 34.7 ms per call, plus 33.6 and 34.4 ms per tile. NMS on all five views took 0.20 and 0.21 ms per frame on average. F2 took 3.10 and 3.23 ms after assembling its inputs. NMS timing covers 3 Hz and F2 timing 1 Hz. These CPU timings include processing specific to the experiment and do not estimate live browser latency.

[Counts for every setting](../outputs/tiles.json) · [Verification code](../research/tiles_report.py) · [Frozen plan in Git](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f8de7310b9fb7ddc35ed4b45481ab84ef108f9a1/research/tiles-plan.json)

## How we measured it

1. Use five minutes each from two parking cameras and one passage camera. Each second, process the whole frame once and four overlapping corner crops with about 20% overlap. Each forward pass uses 640 × 640 pixels.
2. Read YOLO26s scores in memory before the limit on the number of outputs. On the same combined pool of person candidates, compare greedy NMS with SCAHI F2, which gives less weight to evidence near internal tile edges. Count one-to-one matches with an intersection over union (IoU) of at least 0.50.
3. Check the whole frame alone, tiles alone, scale weighting with F3, and a second detector, YOLO11n. Vary the limit to 4 and 24 and group results by person size and tile boundaries. In a separate motion test, give OC-SORT and ARC-SORT identical NMS outputs. Check links one second apart with three updates per second, one update per second and artificial gaps.

## What this sample can tell us

We selected these development clips after inspecting the scenes and the distribution of annotations. Both parking cameras cover the same session. All three views come from one training site. The passage falls short of our field requirement at 1,072 pixels high. We do not link people across cameras.

At 900 time points, 3,866 person records reduce to 3,629 distinct rectangles after merging identical coordinates within each frame. A person can appear many times. These annotations focus on activities and can omit bystanders. **We cannot count every unpaired prediction as a false positive or estimate field accuracy.** This research preview must not be used for safety decisions.

## Sources and terms

We use just the CPU file below from a recent preprint. Its license does not cover the entire upstream repository. This one-class adaptation cannot establish a state-of-the-art result or replicate the paper's benchmark. [Our code](../LICENSE) and model weights have separate licenses.

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · Kitware Inc. / Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [KPF](https://gitlab.kitware.com/meva/meva-data-repo/-/tree/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware)

[YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

S. Becker, J. Bayer, D. Münch, W. Hübner. [When Does Sliced Inference Pay Off? Resolution, Tiling and Dense Fusion for Small Object Detection](https://arxiv.org/abs/2611.12657) (2026). [scalespace.py](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/scahi/fusion/scalespace.py) · © 2026 Fraunhofer IOSB · [NOTICE](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/NOTICE) · [Apache-2.0](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/LICENSES/Apache-2.0.txt)

SHA-256 · [tiles-plan.json](../research/tiles-plan.json) · `35b134fd3d92298324353d4e892aeadc57e352676e9e3794bf27955448f6b10c`

## Reproduce the person detection study

Use a separate Python 3.12 environment. These hash-locked wheels target Apple Silicon on macOS. Review the data and upstream terms first. The commands retrieve three recordings and their annotations under `work/tiles/raw`, one CPU file and its notices under `work/tiles/vendor`, and the weights and browser runtime under `work/offline`. The [protocol](../research/tiles-plan.json) pins the 13 source and license files separately from the weights.

```sh
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python research/tiles_inputs.py --get core
python offline.py prepare --profile offsets
python research/tiles_inputs.py
python -m unittest test_tiles
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
export NUMEXPR_NUM_THREADS=1 SUPERVISION_NO_ANALYTICS=1
for pass in first second; do
  for model in scale vehicle; do
    for camera in G340 G424 G423; do
      python -B research/tiles_trial.py "$pass" "$camera" "$model" || exit 1
    done
  done
done
python research/tiles_report.py --compare
```

`scale` means YOLO26s and `vehicle` means YOLO11n. The second run checks the pixel, proposal and ranked-list digests and the full counts for each camera. Timings are recorded separately. After diagnosing a failure, rerun just the missing invocation. Keep originals private. The trial does not export individual tracks.

To verify the published counts without any downloads, run `python -S research/tiles_report.py` and `python -S -m unittest test_tiles_report`. The full comparison checks the two local reruns against the release, excluding times.
