**English**　·　[한국어](tiles.ko.md)　·　[日本語](tiles.ja.md)

# One person, several tiles. Which box survives?

[Registered comparison](../research/tiles-plan.json) · [Two clocks in the parking lot](offsets.md) · [Earlier tracking experiment](bands.md)

A person at a tile boundary may appear in several boxes. Greedy non-maximum suppression (NMS) keeps a high-scoring box and removes close overlaps. SCAHI combines evidence across views of the same frame. **Both get the same input boxes and can return at most 12 per frame.** We count newly matched and lost references separately.

## What we will measure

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
```

`scale` means YOLO26s and `vehicle` means YOLO11n. The second run checks the pixel, proposal and ranked-list digests and the full counts for each camera. Timings are recorded separately. After diagnosing a failure, rerun just the missing invocation. Keep originals private. The trial does not export individual tracks.
