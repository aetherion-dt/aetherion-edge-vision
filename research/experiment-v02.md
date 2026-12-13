# Pose experiments

[English](experiment-v02.md) · [한국어](experiment-v02.ko.md) · [日本語](experiment-v02.ja.md)

Test whether causal history reduces false fall flags on sitting, kneeling and pickup at different abstention thresholds. RTMPose-s and YOLOX-tiny produced one COCO-17 pose on each of six repeated still frames using rtmlib 0.0.16 and ONNX Runtime 1.32.0. This checks plumbing only. The PyTorch 2.15.0 MLP and left-padded dilated TCN share preprocessing. At 5 FPS the 10 Hz input holds the last observation. Changing future inputs did not alter past outputs.

Freeze thresholds on CAUCAFall. Compare shared classes, separating joint loss from RGB occlusion. Current evaluation greedily matches same-class intervals at tIoU ≥ 0.3. Abstentions break events. Full matching and subject bootstrap remain planned. Checkpoint hashes follow. Weights are downloaded separately.

| ONNX | SHA-256 |
| --- | --- |
| RTMPose-s | `9aeb635b83f86aea45cf45d85798f7eba1a162de8e0d721c44e54fe5eebaf47d` |
| YOLOX-tiny HumanArt | `ceb11c07298f95c50d7c5abeb906d03340c85f23aa79e3e66966e7fb6c307250` |


- <https://github.com/Tau-J/rtmlib>
- <https://arxiv.org/abs/2611.19156>
- <https://dsch.ai/omnifall/>
- <https://arxiv.org/abs/2609.08038>
