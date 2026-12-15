# Validation protocol

[English](validation-protocol.md) · [한국어](validation-protocol.ko.md) · [日本語](validation-protocol.ja.md)

[Results and limits](../docs/pose-actions.md) · [Source and exposure history](data-manifest.md) · [Clip settings](action-plan.json) · [Event settings](alert-plan.json)

## What we measured

Extract the 2D joints once per input. Give both methods the same timestamps, joint scores, masks and selected person. Compare what a current pose tells us with what the previous 1.5 s add. Reserve a separate outcome for insufficient evidence. The [interactive pose illustration](https://aetherion-dt.github.io/aetherion-edge-vision/pose.html?lang=en) uses synthetic poses to explain the rules. Only the two studies below contribute to the new counts.

1. **Whole clips.** [Five-way classification](../outputs/action-study.json) uses CAUCAFall v5. Each of five folds trains on eight people and evaluates two. Hold out participants (1,6), (2,7), (3,8), (4,9), (5,10) in turn. Keep every clip and perturbation with its participant. Weights, normalization and fitting use the training fold only. Show falls, sitting, kneeling, pickup and other with a separate hold column. The primary score is the mean of the first four recalls. Pooling the best three scores per class requires the whole clip and cannot supply alert times.
2. **Transfer.** Fit all 100 CAUCAFall clips and test a common binary task on GMDCSA-24 v2.0 participants 2–4, excluding the participant-1 pilot. Preserve holds. This evaluates transfer to previously examined recordings. Participants 2 and 3 shared a room. Earlier experiments trained on parts of both datasets.
3. **Fall intervals.** [Causal event scoring](../outputs/alert-study.json) uses the same cached GMDCSA-24 recording set and v2.1 times. Retain 61 timed falls and 65 everyday clips. Exclude two clips without unambiguous fall bounds. Use the clip training fits, with a separate decision at each time. Show the torso rule and TCN 16 separately because their training differs. TCN 48 would overlap the evaluation participants.

The cache runs at 5 Hz. We also sample every other point starting at index 0 or 1 and independently hide joints in the bottom 35% of the frame. History resets after more than 550 ms without a usable pose. Compute time from the original sample index, without filling gaps. An absent pose stays in the denominator. Channel update frequency, whole-clip classification and interval overlap answer different questions.

## Count matches, misses and delays

- Use half-open intervals. A decision covers one sample period, up to the recording end. Join successive positive spans with gaps of at most 300 ms within one recording, one label and one local track. Never join across loops, cameras or files.
- Temporal IoU equals intersection duration divided by union duration. Match one to one at ≥0.3 and show 0.1 and 0.5 separately. With one reference per clip, choose the largest qualifying overlap, earliest on a tie. The current evaluator rejects multiple disjoint references. For a future multi-event study, maximize pair count first, then total overlap, within each class and recording.
- Precision = TP / (TP + FP). Recall = TP / (TP + FN). Unmatched predictions include fragments and duplicates. A missed event stays in FN even if every sample was held. Use an unavailable value for an empty denominator. For multiclass work report per-class scores, macro averages and 95% participant bootstrap intervals. Three people are insufficient for the interval estimate here.
- Delay = first matched alert time minus annotated onset. Report the signed median, quartiles and p90, the number of early alerts, and the median after removing early alerts. Never insert zeros for misses. Use source presentation timestamps when available. Our nominal 200 ms grid gives an estimate of video time only.
- Sample hold rate = withheld decisions / sampled instants. Count missing poses, warm-up and low margins separately. Event hold rate = reference events with no decided sample inside / all references. Count unsampled intervals separately. Neither rate is the percentage of display refreshes with a score.

## Requirements for a new field study

These steps are pending. Reserve sites and participants before anyone tunes a model on their recordings. Check exact hashes, perceptual duplicates, derivatives and overlapping time ranges. Document permissions and removal procedures. Keep raw media local, use temporary track labels only within a clip, and release reviewed aggregates. Freeze the model and weights, licenses, thresholds, splits, exclusions, random seeds, code hashes and matching policy before testing. Log damaged files explicitly. A missed person is an outcome, never an automatic exclusion.

Have two reviewers independently annotate at least 20% of the material, then resolve disagreements. Record visibility, subject scale, start, impact, end and time spent on the floor separately. Measure false alarms on unique uneventful hours. Sample the original time axis at 15, 10 and 5 fps where the source permits. Compare fixed lower, torso and seeded random masks at 20%, 40% and 60%. Keep RGB re-inference, joint removal and combined impairments in separate tables. Repeating the same clip adds no new evidence about sites or participants.

## Paired follow-up

The [paired analysis](paired-alert-plan.json) counts the same falls and daily clips across both methods. A first alarm can precede the reference. Count it separately from a first start within the first second. Test longer alert intervals with unchanged decisions. Preserve abstentions and report the added time over them. The [playback protocol](alert-playback-plan.json) uses six public examples outside this scoring run. The [input comparison](../outputs/playback-inputs.json) was added after observing a discrepancy between local environments.
