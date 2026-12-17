**English**　·　[한국어](dropouts.ko.md)　·　[日本語](dropouts.ja.md)

# What breaks when missing frames arrive in bursts?

[**Compare the two timelines ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en&clip=forward&tick=20)　·　[All 126 recordings](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en#study)　·　[Four actions](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en#actions)　·　[Results](../outputs/loss-study.json)

At **4.00 s** both timelines show a fall signal. One qualifies as a match and the other cannot. The difference in this example comes from how we turn observations into intervals.

<picture>
  <source media="(max-width: 600px)" srcset="images/dropouts/phone.jpg">
  <img src="images/dropouts/replay.jpg" alt="The same forward fall at 4.00 seconds. Both timelines have 21 inputs. Their best overlaps are 70.0% and 22.9%." width="100%">
</picture>

## Follow one fall

The annotation covers 2.50–6.00 s. Each positive observation contributes up to 0.20 s. Join intervals if the gap between them is at most 0.30 s. Temporal intersection over union (tIoU) is their shared duration divided by the duration covered by either the predicted or annotated interval.

| History rule, first offset | Inputs | Merged intervals (s) | Best tIoU | Highest possible tIoU |
|---|---:|---|---:|---:|
| A · Skip every other time | 21/33 | 3.20–6.50 | 70.0% | 97.2% |
| B · Skip four in a row | 21/33 | 4.00–4.80, 5.60–6.50 | 22.9% | 22.9% |

B leaves a 0.80 s gap between two pieces of evidence. Neither piece covers 30% of the union. Even with freedom to choose which supplied times to call positive, no interval can clear 30%. [Try 10%](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en&threshold=1&tick=20). The decision at each instant stays the same. The match changes because the scoring rule changed.

The player redraws six existing, staged excerpts using [precomputed decisions](../outputs/loss-examples.json). The original files have a verified 20 fps time base. The displayed pose clock steps by 0.20 s. The nearest tick at or after 2.50 s is 2.60 s. Faint silhouettes trace the previous 1.2 s for context. Disable them to see just the current pose. In skeleton mode the player requests only diagrams and data, with no video, tracking identity or upload. Choosing **Video** or **Overlay** fetches the selected public excerpt. The chair fall has an incomplete annotation and carries no interval score. The two daily actions show false alerts, if any.

## How much of the difference survives across clips?

The [protocol frozen before scoring](https://github.com/aetherion-dt/aetherion-edge-vision/blob/eeed3a12307e274cd61af4b1cb6f2591135f467f/research/loss-plan.json) specified four consecutive losses versus alternating losses at tIoU ≥ 0.30 without a mask. We had seen the datasets and their baseline scores. This is an exploratory analysis. The comparison pairs each clip with itself. Several recordings come from the same person.

![Chrome capture with all eight offsets and the breakdown of the 61 falls](images/dropouts/phase.jpg)

The external dataset is GMDCSA-24 v2.0 with v2.1 labels. We fit on all 100 unmodified CAUCAFall clips. After excluding the pilot participant and two incomplete intervals, three people contributed 61 staged falls and 65 daily clips. The six illustrations above add no observations. Each row below is a mean over eight offsets of those same recordings. A short pattern repeats. Every offset gets equal weight. Count ranges describe variation over offsets, with no inference about new people.

| Rule · pattern | Matched / 61 | Range | Precision | Recall | Holds per input |
| --- | ---: | ---: | ---: | ---: | ---: |
| Single pose · All | 34 | 34 | 28.57% | 55.74% | 20.77% |
| Single pose · A | 30.5 | 30–31 | 26.07% | 50.00% | 21.35% |
| Single pose · Skip 2 | 2 | 0–6 | 0.73% | 3.28% | 21.35% |
| Single pose · B | 5.25 | 2–12 | 2.87% | 8.61% | 21.35% |
| Pose history · All | 34 | 34 | 24.46% | 55.74% | 27.17% |
| Pose history · A | 32 | 32 | 23.46% | 52.46% | 27.81% |
| Pose history · Skip 2 | 2 | 0–6 | 0.64% | 3.28% | 26.98% |
| Pose history · B | 5.5 | 2–12 | 2.69% | 9.02% | 27.19% |

With pose history, B picked up 0.75 matches and lost 27.25 on average relative to A, a net **−26.5** per offset (range −30 to −20). The match status of 34 distinct falls changed at least once. With single poses the net change was −25.25 (−28 to −19), across 33 affected falls.

* **A timing question.** The first alert of the clip began within the first second of the annotated fall in 26.5 cases under A and 20.875 under B with history. A start before onset does not qualify. A separate counter admits any positive tick in that window. Neither requires a tIoU match.
* **A delay trap.** At the first offset the median signed delay on matches was 800 ms under A (32 matches, 5 early) and 500 ms under B (2 matches, none early). Inferring a speed gain would compare different subsets. The JSON includes paired timing on common matches. Negative delays indicate an early start.
* **False alerts.** One prediction may match each fall. Unmatched fragments and alerts outside the annotation count against precision. On the 65 daily clips the history rule produced 55 versus 82.5 intervals per offset, spread over 26.5 versus 28.125 clips. These clips total 638 nominal seconds and reset between recordings. The hourly conversion in the details panel cannot estimate a site's false-alarm rate.

## Separate the scoring constraint from the classifier

For each fall, check the full time grid, then supplied times, usable poses, and times where the rule issued a decision. At each step split observations into connected groups whenever the step between available samples exceeds **500 ms**. Enumerate every ordered pair of endpoints in a group, including identical endpoints. Declaring all available observations between them positive would yield that interval. No interval can bridge two groups. Bound the last tick by the end of the recording and compare fractions with integer arithmetic. Only the offline score calculation uses the annotation.

Count a fall at its first failed check. With history under B, the average counts were 0 for the original grid, **47.375 for missing input**, 5.25 for pose quality and 0.75 for withheld decisions. Another 2.125 could have qualified but did not. The remaining 5.5 matched. The order of the checks matters. The upper bound is a property of these samples and this scorer, with no claim about real-world causes.

* **Two versus four.** [Skipping two adjacent times](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en&run=2#study) leaves repeated short islands. The gap exceeds the merge allowance and the retained islands are shorter than with four consecutive skips. The average number of unattainable matches due to input alone rose to 55.5. With history, 2 of 61 matched on average. Increasing burst length need not decrease this score monotonically.
* **Threshold and mask.** With history, A and B matched 40 and 38 at 10%, then 24.5 and 0.5 at 50%. Hiding joints in the bottom 35% after estimation reduced the 30% counts to 3.5 and 1.375. This intervention does not reproduce the effect of covering a lens.

## A whole-clip question gives a different answer

CAUCAFall v5 contributes 100 clips in five participant-disjoint folds, 80 training and 20 test clips per fold. Fit only on clean training inputs. Average each class's three strongest scores and withhold the clip when there are too few scores or the margin is insufficient. The four-action mean weights fall, sit, kneel and pick up equally. Walking and jumping make up the fifth class. Withheld clips stay in the denominators. See [all matrices, including holds](../outputs/loss-study.json).

| Rule · pattern | Fall | Sit | Kneel | Pick up | Mean recall | Held / 100 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Single pose · All | 88.00% | 70.00% | 90.00% | 60.00% | 77.00% | 15 |
| Single pose · A | 87.00% | 85.00% | 90.00% | 60.00% | 80.50% | 11 |
| Single pose · Skip 2 | 87.00% | 77.50% | 90.00% | 60.00% | 78.63% | 12.5 |
| Single pose · B | 87.25% | 80.00% | 82.50% | 57.50% | 76.81% | 12.375 |
| Pose history · All | 82.00% | 80.00% | 70.00% | 60.00% | 73.00% | 9 |
| Pose history · A | 80.00% | 85.00% | 80.00% | 55.00% | 75.00% | 6.5 |
| Pose history · Skip 2 | 81.00% | 92.50% | 77.50% | 67.50% | 79.63% | 9.75 |
| Pose history · B | 82.00% | 86.25% | 76.25% | 63.75% | 77.06% | 7.25 |

An event can fragment without erasing the best three poses in a clip. A clip-level metric does not tell us when the first signal arrived.

## Inputs and checks

Both rules use the same cached YOLO26n Pose observations. One uses only the current pose. The second uses up to 1.5 s of causal history and resets after a gap over 550 ms between usable poses. The maximum score gap that can be merged is a separate setting. These times use a nominal 200 ms grid. They cannot recover original presentation timestamps, live inference latency or transport loss.

Reserve the edges, form as many interior blocks of eight as possible while leaving at least one sample at each end, and split the remainder between the two ends with the odd sample at the end. For an interior position `j`, keep it if `(j − offset) mod (2k) < k` for k = 1, 2, 4. Each block supplies four inputs per offset. Each interior time appears at four of the eight offsets. Across 126 clips each loss pattern keeps 3,051 of 5,411 observations. Among 100 action clips each keeps 2,766 of 5,006. Quality is evaluated after selecting these times. Holds include unusable poses and insufficient margins. Their denominator excludes skipped times.

The [offline verifier](../research/verify_loss.py) needs only Python 3.12. The [tests](../test_loss.py) also need NumPy to load the original scorer. Together they reconcile the older no-loss controls and compare the upper bound to exhaustive decisions on short grids. The optional Chrome check uses Node.js 25 and `playwright-core` 1.66. It independently checks 2,304 timeline settings, simulated file corruption, navigation and zero video requests through the pose-only tests.

~~~sh
python3.12 -S research/verify_loss.py
python3.12 -m venv work/drop-check
work/drop-check/bin/python -m pip install numpy==2.2.6
work/drop-check/bin/python -m unittest test_loss
python3.12 quickstart.py --no-open --port 8787
~~~

~~~sh
npm install --prefix work/drop-ui --ignore-scripts --no-audit --no-fund playwright-core@1.66.0
NODE_PATH="$PWD/work/drop-ui/node_modules" node research/check-dropouts.cjs http://127.0.0.1:8787/
~~~

To recompute, first follow the [pose-cache instructions](pose-actions.md) and [public replay setup](fall-review.md). You need the verified annotation files, model and private pose caches, FFmpeg and ffprobe 8.1.1. The aggregate run uses NumPy 2.2.6. The example run uses NumPy 2.5.5, OpenCV 5.1.0.95 and ONNX Runtime 1.32.0. Choose unused output names. Two local processes produced identical bytes for each file. Differences in a source digest stop the run.

~~~sh
work/pose-env/bin/python research/loss_trials.py --controls
work/pose-env/bin/python research/loss_trials.py --write work/drop-study-1.json
cmp work/drop-study-1.json outputs/loss-study.json
work/render-env/bin/python research/loss_examples.py work/drop-examples-1.json
cmp work/drop-examples-1.json outputs/loss-examples.json
~~~

## Sources and use

* [CAUCAFall v5](https://data.mendeley.com/datasets/7w7fccy7ky/5) by Eraso et al. and [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) with [v2.1 annotations](https://zenodo.org/records/13354453) by Alam et al. are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The diagrams in the Chrome captures are derived from cropped or resized public examples. [Clip credits and changes](../media/SOURCES.md#fall-review-examples).
* [Project code](../LICENSE) is Apache-2.0. [YOLO26n Pose weights](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) are AGPL-3.0 and distributed separately. This study adds no weights, raw video, pose coordinates or participant-level scores.
* [From Frames to Events](https://arxiv.org/abs/2604.09327) discusses the distinction between frame and event evaluation. Our schedules and bounds are specified in this repository.

**Research preview. Do not use for safety decisions or emergency alerts.**
