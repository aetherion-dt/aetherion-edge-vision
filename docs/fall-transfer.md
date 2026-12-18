[**English**](fall-transfer.md) · [한국어](fall-transfer.ko.md) · [日本語](fall-transfer.ja.md)

# The motion rule raised fewer false flags. How many falls did it miss?

[Explore the pairs](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en) · [Staged falls](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&activity=Fall) · [Frozen plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f85bf6bf8e7579071ff2afc9f9a30f36cbad9f10/research/hare-plan.json) · [Aggregate tables](../outputs/hare-results.json)

> Research only. Do not use these results to make safety decisions. The page displays precomputed aggregate counts. It never loads the recordings.

**False flags on daily activities fell from 40 to 11 out of 69. The number of staged falls flagged also dropped, from 13 to 5 out of 18.** The motion rule missed 10 falls and abstained on 3. Across all 87 clips, abstentions rose from 1 to 6. The reduction in false flags came at a substantial cost in this small external study.

<picture>
  <source media="(max-width: 640px)" srcset="images/fall-transfer/phone.jpg">
  <img src="images/fall-transfer/paths.jpg" alt="Lines and a three-by-three table connect single-pose and motion decisions on 69 daily clips." width="100%">
</picture>

The prespecified comparison used YOLO11n-pose on unmodified frames sampled at 5 Hz. We analyzed 18 staged falls and 69 clips of everyday activities from six participants. The first two rows are the primary comparison. The last uses the entire clip.

| Rule | Falls flagged / 18 | Daily clips flagged / 69 | Held falls + daily clips | Precision | Recall | Hold rate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Single pose | 13 | 40 | 0 + 1 | 24.5% | 72.2% | 1.1% |
| Motion history | 5 | 11 | 3 + 3 | 31.3% | 27.8% | 6.9% |
| Whole clip | 7 | 13 | 0 + 3 | 35.0% | 38.9% | 3.4% |

## Which daily activities changed?

Each cell counts clips. Read across a row to see how the motion rule treated the same clips. Below it are the numbers flagged by each rule.

| Pose ↓ / Motion → | Flagged | No flag | Undecided |
| --- | ---: | ---: | ---: |
| Flagged | 6 | 33 | 1 |
| No flag | 5 | 22 | 1 |
| Undecided | 0 | 0 | 1 |

Of the 40 daily clips flagged by a single pose, the motion rule cleared 33, kept 6 flagged and abstained on 1. It also flagged 5 other daily clips. Of the 13 falls flagged by a single pose, only 3 stayed flagged. Eight lost their flags and 2 became undecided. The motion rule picked up 2 falls that the single-pose rule missed.

| Activity | Clips | Single pose | Motion history | Whole clip |
| --- | ---: | ---: | ---: | ---: |
| [Getting down](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&activity=NGD) | 18 | 13 | 0 | 5 |
| [Getting up](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&activity=NGU) | 18 | 16 | 2 | 2 |
| [Sitting](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&activity=SIT) | 15 | 2 | 3 | 0 |
| [Walking](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&activity=WALK) | 18 | 9 | 6 | 6 |

## Do the results depend on who was in the sample?

Arrows run from the single-pose rule to the motion rule. The first two groups are disjoint. The five-person subset overlaps both. Each range below comes from omitting one participant at a time. These ranges describe sensitivity and do not give confidence intervals.

| Subset | Flagged falls | Flagged daily activities | Undecided |
| --- | ---: | ---: | ---: |
| [Bright](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&cohort=DAY) | 6 → 2 / 9 | 22 → 5 / 36 | 1 → 3 / 45 |
| [Low light](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&cohort=NIGHT) | 7 → 3 / 9 | 18 → 6 / 33 | 0 → 3 / 42 |
| [Complete set](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&cohort=complete) | 10 → 5 / 15 | 32 → 9 / 60 | 1 → 6 / 75 |

| Temporal minus single pose (pp) | All 6 | Minimum after omission | Maximum after omission |
| --- | ---: | ---: | ---: |
| Recall | -44.44 | -60.00 | -33.33 |
| Daily false flag rate | -42.03 | -47.37 | -35.09 |
| Hold rate | +5.75 | +4.17 | +6.94 |

## Change the pose model, sampling rate or occlusion

11n and 26n denote YOLO11n-pose and YOLO26n-pose. Torso availability counts sampled frames. The last three columns count clips, with single pose on the left and motion history on the right.

| Input | Hz | Torso available | Falls flagged / 18 | Daily clips flagged / 69 | Undecided / 87 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [11n · Intact](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=fall&input=intact&step=1#hRecord) | 5 | 2525 / 3290 | 13 → 5 | 40 → 11 | 1 → 6 |
| [11n · Image](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=fall&input=blackout&step=1#hRecord) | 5 | 2129 / 3290 | 11 → 6 | 35 → 23 | 2 → 7 |
| [11n · Joints](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=fall&input=censor&step=1#hRecord) | 5 | 2253 / 3290 | 13 → 6 | 37 → 26 | 4 → 11 |
| [11n · Intact](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=fall&input=intact&step=2#hRecord) | 2.5 | 1268 / 1662 | 12 → 5 | 37 → 11 | 1 → 9 |
| [11n · Image](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=fall&input=blackout&step=2#hRecord) | 2.5 | 1071 / 1662 | 10 → 5 | 31 → 13 | 2 → 13 |
| [11n · Joints](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=fall&input=censor&step=2#hRecord) | 2.5 | 1131 / 1662 | 11 → 5 | 34 → 17 | 4 → 14 |
| [26n · Intact](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=multi&input=intact&step=1#hRecord) | 5 | 2660 / 3290 | 14 → 5 | 45 → 15 | 2 → 5 |
| [26n · Image](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=multi&input=blackout&step=1#hRecord) | 5 | 2237 / 3290 | 10 → 5 | 38 → 23 | 2 → 8 |
| [26n · Joints](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=multi&input=censor&step=1#hRecord) | 5 | 2391 / 3290 | 14 → 5 | 42 → 20 | 5 → 8 |
| [26n · Intact](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=multi&input=intact&step=2#hRecord) | 2.5 | 1336 / 1662 | 11 → 2 | 41 → 11 | 3 → 8 |
| [26n · Image](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=multi&input=blackout&step=2#hRecord) | 2.5 | 1127 / 1662 | 10 → 5 | 35 → 17 | 3 → 15 |
| [26n · Joints](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&model=multi&input=censor&step=2#hRecord) | 2.5 | 1198 / 1662 | 11 → 4 | 37 → 16 | 6 → 13 |

**More usable poses did not guarantee more detected falls.** At 5 Hz without occlusion, YOLO26n-pose supplied 2,660 usable observations versus 2,525 for YOLO11n-pose. With the motion rule, each flagged 5 falls. With YOLO11n-pose, blacking out the bottom of the canvas increased the number of observations without a person detection from 430 to 752. Removing joints after pose estimation left that count at 430. Neither intervention is a substitute for testing real occlusion.

## What the comparison can tell us

The cameras were fixed in the corners of a room. Each clip follows one person performing one action. The volunteers staged the falls on a mattress under supervision. There are no camera identifiers or timestamps for the start of a fall. The unit is a **labeled clip**. A positive result means the rule flagged something in that clip. The flag might have occurred before the person fell. These counts cannot establish detection delay, falls per hour, or performance on a crowded floor.

We used the published test partitions of [HARE](https://doi.org/10.5281/zenodo.24432867), with a stricter overlap check than the original benchmark. Two labels in the low-light test table also occur in the bright session, one in training and one in validation. We retained only known participants who appeared in a single session. There were 782 such test clips in bright light and 646 in low light. The two groups differ in participants and recording mode, so a difference between them cannot be attributed to lighting alone.

| Selection | Bright, color | Low light, grayscale |
|---|---:|---:|
| Test clips in the CSV | 864 | 1,439 |
| Unattributed | 82 | 26 |
| Participant also appears in the other session | 0 | 767 |
| Known, disjoint test clips | 782 | 646 |
| Participants sampled | 3 | 3 |
| Staged falls / daily activities | 9 / 36 | 9 / 33 |

The [sampling script](../research/hare_sample.py) uses full paths. In the low-light table, 133 file names recur in different directories. One archive member does not appear in the table and is never read. The screening step removes duplicate content across CSV rows and checks against prior experiment hashes. Hashes cannot tell us whether two recordings depict the same event.

Participants needed three recordings per activity, except that sitting could be missing. Within each participant and activity, we sorted paths by a salted SHA-256 digest fixed in advance and kept the first three. One participant had no sitting clips. The 75-clip view includes only the five people who performed all five actions. The sample changes the class distribution deliberately. Precision here depends on that choice.

## Reading the three rules

- **Single pose** flags a clip if the torso meets the tilt and width thresholds even once. It requires at least one usable observation.
- **Motion history** uses a causal temporal convolutional network. It sees only the current and earlier observations. Three usable observations in a row are required before a non-negative logit can trigger a flag.
- **Whole clip** uses a linear model on features such as torso tilt and vertical movement. It needs the end of the clip and at least three usable poses under its own size filter. It cannot give a live timestamp.

The two learned rules were fitted on 48 GMDCSA-24 v2.0 clips from the first three participants. No HARE recording was used to fit them or tune a threshold. Each pose model gets a separate comparison. Within one comparison, the three rules see exactly the same body joints. The [original classifier checks](../research/hare_regression.py) reproduced all 48 earlier count tables on 37 GMDCSA-24 clips and 100 CAUCAFall v5 clips.

One box with a rounded score of at least 0.25 must remain. Frames with no box or multiple boxes yield a missing observation. The first two rules need both shoulders and hips at confidence 0.30 or higher. We discard facial landmarks. There is no cross-clip tracking or face matching.

### Two different tests of missing information

[Cover the image](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&input=blackout#hLayers) sets the bottom 35% of the 960 × 540 canvas to black before running the pose model again. The source keeps its aspect ratio with padding. [Hide lower joints](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en&input=censor#hLayers) removes coordinates in the same region after inference on the original. The first intervention can change whether a person is detected at all. The second preserves the original detections. At 2.5 Hz, only every other 5 Hz observation is used. Neither intervention measures a live network outage or real occlusion by another person.

![The three clip rules are compared above the coverage of each intervention. Chrome in dark mode.](images/fall-transfer/coverage.jpg)

The percentages inside the paired table use the whole selected activity as their denominator. The highlighted sentence divides by the selected **row**. In the rule summary, recall counts flagged falls divided by all staged falls. The false flag rate divides flagged daily clips by all daily clips. Both denominators include abstentions. Precision is the fraction of flags on fall clips and is unavailable when there are no flags. The hold rate uses all clips.

## Reproduce the study

From the repository root, these commands verify the public tables and checksums without network access, models or videos. They cannot independently establish that inference took place.

```sh
python3 research/hare_report.py
python3 research/hare_verify.py
python3 -m unittest test_hare
```

To repeat the inference, read the [data authors’ instructions](https://zenodo.org/records/24432867/files/README.md?download=1) and the [model terms](https://www.ultralytics.com/license) first. Use a private folder outside the repository. The example uses a POSIX shell, Python 3.12, Node.js and FFprobe. The two [measurement runs](../outputs/hare-repeats.json) used Python 3.12.11, NumPy 2.2.6, OpenCV 4.12.0, ONNX Runtime 1.32.0 (CPU), FFprobe 8.1.1, Node.js v25.4.0. Preprocessing and threading details are in the [measurement code](../research/hare_measure.py).

```sh
set -eu
umask 077
d=$(mktemp -d)
python3.12 -m venv "$d/env"
. "$d/env/bin/activate"
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
python research/hare_fetch.py --metadata "$d/tables" --fetch-tables
python research/hare_fetch.py --metadata "$d/tables" --pose-weights "$d/models" --clips "$d/clips"
for run in a b; do
  python research/hare_measure.py --metadata "$d/tables" --clips "$d/clips" \
    --models "$d/models" --output "$d/$run.json"
done
python research/hare_verify.py --runs "$d/a.json" "$d/b.json"
python research/hare_report.py "$d/a.json"
```

The first download requests the small source tables only. The second requests the two pose exports and byte ranges for the selected clips. If ranges are unavailable, verify the full archives from the source and put their contents under `$d/clips/HARE/`. Pass `--metadata` and `--clips` to [the selection check](../research/hare_sample.py). Existing files with different hashes stop the run. Compare the published count tables separately if another platform gives a different digest. After verification remove the private downloads you no longer need.

## Credits and reuse

R. Rabbi, F. M. Siraj, U. M. Chaman, A. Noor, Z. Ahmed & A. N. Zereen (2026). [HARE. An Indoor CCTV Video Dataset for Fall Detection under Bright and Dark Lighting Sessions](https://doi.org/10.5281/zenodo.24432867).

The source record is revision 7, updated 2026-12-08. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) covers the recordings. We honor the authors’ request for research use, citation and no identification of participants. We selected a subset, applied controlled input changes, estimated poses and released aggregate tables only. The repository does not distribute HARE clips, frames, coordinates, individual results or participant labels.

Original code is [Apache-2.0](../LICENSE). The two ONNX exports carry separate AGPL-3.0 terms and are not bundled. [YOLO11n-pose](https://huggingface.co/mobilint/YOLO11n-pose/tree/b7515e6c4ff0d30d5b3893dd668df2b2570fb581) · [YOLO26n-pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1). The [causal model parameters](../expanded-head.json) credit [Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216) under CC BY 4.0.
