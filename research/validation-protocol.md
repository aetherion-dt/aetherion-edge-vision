# Validation protocol

[English](validation-protocol.md) · [한국어](validation-protocol.ko.md) · [日本語](validation-protocol.ja.md)

Generate 2D joints once per input. Compare normalized torso angle, hip height, knee angle and hand proximity against the same features plus 1.5 s of past descent, persistence and transitions. Abstain on ties or unreliable joints. Include falls, sitting, kneeling, pickup, other and abstention in the confusion matrix.

Plan five subject folds on CAUCAFall (8 development, 2 test). Tune only within development. Freeze rules before external GMDCSA evaluation excluding subject 1. Check exact and perceptual duplicates. Preregister splits, exclusions, model versions, licenses, thresholds, seeds and hashes. Resample by time to 15/10/5 FPS. Mask lower body, torso and random rectangles at 20/40/60%. Separate RGB re-inference, joint removal and combined conditions.

Merge same-label gaps ≤300 ms. Use maximum one-to-one matching at temporal IoU ≥0.3 and test 0.1/0.5. Report per-class and macro precision TP/(TP+FP), recall TP/(TP+FN), 95% subject bootstrap intervals, first alert minus onset (median, IQR, p90, early alerts separately), abstained frame fraction and undecided event fraction.
