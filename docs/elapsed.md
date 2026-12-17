**English**　·　[한국어](elapsed.ko.md)　·　[日本語](elapsed.ja.md)

# Does the time between frames change who stays in view?

[Try the two clocks · 24 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&study=elapsed&cam=24&pace=early&mask=1&step=3)　·　[17 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&study=elapsed&cam=17&pace=early&mask=1&step=3)　·　[Plan published before this run](https://github.com/aetherion-dt/aetherion-edge-vision/blob/bec963960b6617ed5d156b30465d2abbd18032a0/research/elapsed-plan.json)　·　[JSON](../outputs/elapsed.json)

**The average was three observations per second.** In camera 24, two observations came close together, then the tracker waited two thirds of a second. With the same boxes, passing the recorded gaps instead of an equal step changed 12 decisions about whether a link was correct. Three pairs became correct and nine stopped being correct. The total fell from **55 to 49 out of 279**.

Select the third dot on either line, zoom in and step forward. Both dots point to the same image. One clock advances by 333 ms at each step. The other advances by 167, 167 and 667 ms, rounded for display. The player illustrates a window selected by annotation count before scoring. The numbers cover all eligible windows in that view. This page replays saved CPU results.

<picture>
  <source media="(max-width: 640px)" srcset="images/elapsed/phone.jpg">
  <img src="images/elapsed/clock.jpg" alt="Chrome view of the parking lot, linked clocks and counts. The mobile view shows a masked intermediate frame." width="100%">
</picture>

## What changed in the paired run?

We reused one staged parking scene from ToCaDa 2.0.0. A pair is one person annotated one second apart, at most 120 pixels tall at both ends of a 1920 × 1080 image. Cameras 17 and 24 contribute 263 and 192 windows. The same person can appear in several pairs. Windows overlap and the cameras share a scene. These are 711 pairs from a known session. No one is matched across cameras.

We restarted the motion tracker for each two-second sequence. For the primary comparison we used YOLO26s, one clear second of history and two clear endpoints. Before detection we covered 20% of each intermediate image with six synthetic gray strips. We fed exactly the same boxes to Ultralytics Tracker (UT) 8.4.244 twice. Only the elapsed time passed to each update varied. We used no appearance features or camera motion compensation. This tests a specific input setting of the tracker.

| Camera | Pairs | Equal steps | Video time | Gained | Lost | Net | Δ (pp) | Omit one block |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | 432 | 46 | 35 | 2 | 13 | −11 | −2.5 | −11 … −7 |
| 24 | 279 | 55 | 49 | 3 | 9 | −6 | −2.2 | −6 … −3 |

The final column leaves out each occupied 30-second block in turn, grouping pairs by the start of the measured second. It shows how sensitive the net count is to individual blocks. With no synthetic strips, both views had two gains and two losses each. Unchanged totals can hide changes in which links were correct.

## Change the gap, then change the denominator

When the long gap came first in camera 24, the two clocks gave **57 and 60** correct links. With the gap in the middle, they gave **57 and 58**. The direction of the difference depends on the condition. Moving the gap also changes the images. Compare the two columns within a row to isolate the clock input. At a uniform cadence, both clocks gave identical associations at 1, 2, 3 and 6 Hz.

In camera 24, select ARC-SORT in the table. Of 279 pairs, 154 lacked a qualifying detection at one or both ends. Of the remaining 125, UT declined to start 59 and ARC-SORT started all 125. Across all pairs, ARC-SORT and UT with video time linked **88 and 49** correctly. Among the 66 shared starts the counts were **47 and 49**. Conditioning on starts changes the question. Neither comparison supports a general ranking.

[![Six outcomes by method and the two denominators for ARC-SORT and UT](images/elapsed/methods.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&study=elapsed&cam=24&pace=early&mask=1&step=3&rule=arc)

Both endpoints require a match at confidence ≥ 0.35 and IoU ≥ 0.50. The input list starts at 0.15. UT uses 0.55 for new tracks. After missing detections and withheld starts, a pair can lose its track, end at a different label, end at an unmatched box, or connect correctly. A destination with no matched label stays unverified. Zero links to a different label cannot rule out identity switches.

The second detector (YOLO11n) had only 4 and 12 common UT starts in views 17 and 24 under the primary schedule. Treat its results as exploratory. This experiment measures short links, with no event labels, independent site or field safety test. Do not use it to make safety decisions.

[Selection, detector settings and previous methods](bands.md)　·　[6 × 6](../research/elapsed-runs.json)　·　[verify_elapsed.py](../research/verify_elapsed.py)

## Reproduce the counts

Two complete CPU passes produced byte-identical records for all four detector and view combinations. Each pass covered 11,830 sequences across 13 conditions per detector and window. Decoded pixels and detector lists matched the previous experiment by SHA-256. Run these checks from the repository root using Python 3.9 or later. They need no images, weights or tracker installation.

```sh
python3 research/verify_elapsed.py
python3 -m unittest test_elapsed
```

<details>
<summary><strong>Rerun inference locally</strong></summary>

The pinned example used macOS arm64, Python 3.12.11, Node.js 25.4.0 and FFmpeg 8.1.1. Read the terms below before downloading. The preparation step retrieves the pair bundle, two source videos and their annotations. Skip those two prepare commands if the files are already verified. Keep work/ private and use fresh run names each time.

```sh
set -e
umask 077
python3.12 -m venv work/clock-parent
python3.12 -m venv work/clock-peer
. work/clock-parent/bin/activate
peer="$PWD/work/clock-peer/bin/python"
python -m pip install --only-binary=:all: --require-hashes -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt
"$peer" -m pip install --only-binary=:all: --require-hashes -r research/elapsed-macos-arm64.txt
python offline.py prepare --profile pair
python research/campus_source.py --prepare campus-v2
python research/campus_source.py --check campus-v2
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
export TRACKERS_DISABLE_TELEMETRY=1 SUPERVISION_NO_ANALYTICS=1
python research/elapsed_trial.py --peer "$peer" --smoke
for pass in clock-a clock-b; do
  for cam in 17 24; do
    for model in scale vehicle; do
      python research/elapsed_trial.py --peer "$peer" --source campus-v2 --camera "$cam" --model "$model" --run "$pass-$cam-$model"
    done
  done
done
python research/verify_elapsed.py --collect clock-a clock-b clock-audit
cmp work/clock-audit/elapsed-runs.json research/elapsed-runs.json
cmp work/clock-audit/elapsed.json outputs/elapsed.json
```

[Chrome · Playwright Core · QA](../research/check-elapsed.cjs)　·　[Chrome · JPEG](../research/capture-elapsed.cjs)

</details>

## Code, video and weights

UT runs as an unmodified, optional external package in a separate local process. It receives timestamps and anonymous boxes and returns row matches. The browser loads no tracker package. Only counts and fingerprints are published from these runs. Review third-party licenses separately before reuse.

- The project’s own scripts use · [Apache-2.0](../LICENSE) · [elapsed_trial.py](../research/elapsed_trial.py) · [elapsed_peer.py](../research/elapsed_peer.py)
- [Malon et al. · Toulouse Campus Surveillance Dataset 2.0.0](https://zenodo.org/records/3697806) · [CC BY 4.0](../media/SOURCES.md#bands-credits) · [SHA-256](../media/bands-assets.json) · The parking footage is cropped or resized in the screenshots. Some views add a synthetic mask and timing marks.
- AGPL-3.0 · [Ultralytics Tracker 8.4.244](https://pypi.org/project/ultralytics/8.4.244/) · [v8.4.244](https://github.com/ultralytics/ultralytics/tree/v8.4.244) · [arXiv 2612.14102v1](https://arxiv.org/abs/2612.14102v1) · [SHA-256](../research/elapsed-macos-arm64.txt)
- AGPL-3.0 · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [SHA-256](../browser-models.json)
- [trackers 2.7.1](https://pypi.org/project/trackers/2.7.1/) · [ARC-SORT 0.1.1](https://pypi.org/project/arcsort/0.1.1/) · [SHA-256](../research/bands-macos-arm64.txt)
