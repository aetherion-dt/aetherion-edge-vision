# Does motion help distinguish a fall from everyday actions?

[English](pose-actions.md) · [한국어](pose-actions.ko.md) · [日本語](pose-actions.ja.md)

[Compare four actions](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=actions&lang=en) · [Examine fall alerts](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=en) · [Protocol](../research/validation-protocol.md) · [Data history](../research/data-manifest.md)

[Read the two-page brief](https://aetherion-dt.github.io/aetherion-edge-vision/fall-study.html) · [PDF](research/Fall-Study-EN.pdf)

**Recent motion helped with some clips and hurt on others.** On 100 staged clips, mean recall across four actions was 77% for current pose and 73% with motion trends. On a separate set of timed recordings both matched 34 of 61 falls. Motion trends produced 20 more unmatched alerts. These are small, previously examined datasets. Neither result establishes how often a deployed system would alert correctly.

## 1. Which action appears in the clip?

[![Actual browser capture of the participant-separated clip comparison.](images/cadence/actions.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=actions&method=trend&lang=en)

[CAUCAFall v5](https://data.mendeley.com/datasets/7w7fccy7ky/5) contains ten clips per participant. We held out two participants at a time, fitting on the other eight. Each person appeared in the evaluation once. We combined five fall types and kept sitting, kneeling and picking up an object distinct. Walking and hopping form a fifth class. The primary measure averages recall for the first four classes with equal weight. A withheld judgment counts against recall.

| Input at each step | Fall / 50 | Sit / 10 | Kneel / 10 | Pickup / 10 | Other / 20 | Mean recall | Correct · wrong · held |
|---|---:|---:|---:|---:|---:|---:|---:|
| Current pose | 44 | 7 | 9 | 6 | 11 | **77%** | 77 · 8 · 15 |
| Recent poses | 42 | 7 | 7 | 6 | 17 | 71% | 79 · 17 · 4 |
| Motion trend | 41 | 8 | 7 | 6 | 17 | **73%** | 79 · 12 · 9 |

**Why did total correct increase while recall fell?** The motion method got six more walks and hops right. It missed three additional falls and two additional kneeling clips, and picked up one more sitting clip. In a paired comparison, both methods were right on 70 clips. Motion alone was right on nine, current pose alone on seven, and neither on 14. The difference in mean recall was −4 percentage points. A 95% participant bootstrap interval ranged from −13 to +4.5 points. We resampled the same ten participants 5,000 times without refitting.

### When fewer joints survive

At 5 Hz, 4,183 of 5,006 samples met the quality rule. After suppressing joints in the bottom 35% of the image, 3,162 remained. Mean recall dropped to 32.5%, 37.5% and 40% respectively. With the mask, the motion classifier called **14 of 50 falls** and **8 of 10 pickups** kneeling. At 2.5 Hz, changing which alternating samples we kept changed the motion prediction on 15 clips without the mask and 22 with it. These variants reuse the same clips. We removed joints after extraction. A physical obstruction in front of a camera could change pose extraction itself.

We then fitted each method to all 100 unmodified clips and collapsed the output to fall, everyday activity or hold. In [128 GMDCSA-24 v2.0 clips](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=actions&dataset=gmd&lang=en) from participants 2–4, current pose and motion both got 84 correct. They agreed on 74 correct clips and each solved ten that the other missed. With the lower mask, correct fall calls dropped from 43 to 10 for current pose and from 45 to 7 for motion, out of 63. Participant 1 was the early pilot. We used no GMDCSA data in these ridge fits.

<a id="intervals"></a>

## 2. Did the alert overlap the fall?

[![Four methods, event counts and alert lengths in the browser.](images/cadence/alerts.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=en)

[GMDCSA-24 v2.1](https://zenodo.org/records/13354453) adds timed labels. The 160 video files have the same Git blob IDs as v2.0. Of the same 128 clips, two lack an unambiguous fall interval. We kept the other **61 fall clips and 65 everyday clips**. We joined two contiguous directions of a single fall and capped one end time at the available sample window. There is one reference interval per retained positive clip. We used only fall times. The other action labels do not provide a four-action event test.

| At 5 Hz, temporal IoU ≥ 0.3 | Matches | Unmatched alerts | Misses | Precision | Recall | Median delay | Held samples |
|---|---:|---:|---:|---:|---:|---:|---:|
| Current pose | 34 | 85 | 27 | 28.6% | 55.7% | 0.65 s | 20.8% |
| Motion trend | 34 | 105 | 27 | 24.5% | 55.7% | 0.60 s | 27.2% |
| Torso tilt | 35 | 126 | 26 | 21.7% | 57.4% | 0.60 s | 11.5% |
| TCN 16 | 0 | 107 | 61 | 0% | 0% | — | 17.7% |

**An alarm sounded in 54 of 61 fall clips with motion. Why only 34 matches?** In 20 clips it never overlapped the labeled interval enough. Seven had no alarm. Of 105 unmatched alerts, 55 occurred in 28 everyday clips. The other 50 came from fall clips, including extra fragments. With current pose, 33 of 85 unmatched alerts came from 18 everyday clips. These short examples cannot estimate false alarms per hour.

**The TCN emitted alerts but none met the main interval criterion.** Its training objective pools the largest three scores per clip. It does not teach the model when a fall ends. A follow-up check found a median alert length of 0.6 s across all clips and a median reference length of 3.6 s. Of 55 alerts in positive clips, 48 were too short to reach 0.3 even inside the reference. At [0.1](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=tcn16&iou=0.1&lang=en), ten matched. At [0.5](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=tcn16&iou=0.5&lang=en), none matched. Annotations can include time spent lying down. This is a limitation of the task definition and a reason to score onset and duration separately in future studies.

**Latency has a limited meaning here.** We measured the first point in a matched alert minus the annotated onset, using sample index × 200 ms. The original frame presentation timestamps were unavailable in this cache. Six current-pose matches and four motion matches started early. With those removed, both medians were 0.7 s. Both signed p90s were 1.17 s. Interpolation between order statistics can produce fractions below the sample interval. A 50 ms difference in medians gives no evidence of faster device inference. At 5 Hz with the [lower mask](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&mask=35&lang=en), both matched only 4 of 61 events.

## Methods and scope

We fixed the [clip plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/5e9ae9b35e242eff54e6a5940b98efe9cd4d3d78/research/action-plan.json) before fitting and the [alert plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/73dc2f39f32aa7ff473b79c67ffa43147a67bd06/research/alert-plan.json) after inspecting annotation quality but before computing alert metrics. The plans are local commit records in an exploratory study. Earlier binary outcomes were already known. The duration and boundary checks were added after the first event run.

- **Shared input.** Use the highest-scoring YOLO26n Pose detection at ≥0.25 and 12 joints below the face. Require shoulders and hips at ≥0.30 and a torso spanning ≥2.5% of frame height. The cache contains 5 Hz poses. Use only available past poses within 1.5 s. Clear history after a gap over 550 ms. No interpolation.
- **Classifiers.** Fit five-output ridge regressions to 15 current features, 47 with recent means and variability, or 64 including signed slopes. Each usable pose gets the clip label. Weight classes equally, then clips within each class, then observations within a clip. Only the training group determines normalization. Keep the penalty at 0.1. No training clip fell below the minimum.
- **Clip decisions.** Average the three largest scores per class over the entire clip. Hold if fewer than three poses were usable or the top two scores differ by less than 0.05. The features are causal. The full-clip verdict needs the entire recording.
- **Alerts.** Use each step’s scores without pooling. Apply the same margin before collapsing labels. Join positive spans ≤300 ms apart and match the highest qualifying temporal IoU, breaking ties by earliest start. Extra alerts remain false positives. Report undecided samples and falls without a decision separately.
- **Controls.** The earlier torso rule and [TCN 16](../gap-head.json) are descriptive controls. TCN 16 trained on participant 1 and needs three usable observations after a reset. TCN 48 saw participants 2 and 3 during training, so we left it out. The TCN discards points at or beyond the bottom edge. Applying this additional test to the two ridge inputs changed 6 and 4 decisions respectively out of 5,411 at 5 Hz. The primary inputs were left unchanged.

## Reproduce the aggregates

Use `curl`, Node.js (tested with 25.4.0) and Python 3.12. Run in a fresh local checkout. The first two scripts need source access and fetch clips temporarily. They keep local pose caches and a verified model under `work/`. The site shows the published aggregates without running this pipeline.

The original file endpoint returned HTTP 403 for our access check. The command below uses the [Kaggle copy](https://www.kaggle.com/datasets/thanhtung09t2/caucafall) and checks each file against its [Mendeley v5 SHA-256](../research/cauca5.json) before extraction. Omit `--mirror` if you have direct source access. Cached poses are checked separately.

~~~sh
python3.12 -m venv work/pose-env
. work/pose-env/bin/activate
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
python research/external_all.py --mirror
python research/full_cohort.py
python research/alert_labels.py --fetch
python research/action_study.py work/action-replication.json
python research/alert_study.py work/alert-replication.json
python -m unittest test_action_study test_alert_study
~~~

The last two study scripts check inventory, code and pose hashes. For a fresh extraction with different numerical values, use `--reproduction` and a new destination under `work/`. The report records the new hashes. Keep raw videos and person-level data private. The public [clip counts](../outputs/action-study.json) and [alert counts](../outputs/alert-study.json) contain no individual predictions. CSV exports contain the same aggregate counts.

[Code](../LICENSE) · Apache-2.0. [YOLO26n Pose ONNX](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) · AGPL-3.0, downloaded separately. CAUCAFall by Eraso et al., GMDCSA-24 by Alam et al., and [TCN 16](../gap-head.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [source credits](../media/SOURCES.md) for changes and model terms. No new learned weights are included.
