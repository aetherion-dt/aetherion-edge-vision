# Media and model credits

[English](SOURCES.md) · [한국어](SOURCES.ko.md) · [日本語](SOURCES.ja.md)

We transcoded short excerpts to silent H.264 MP4 at 960 × 540 and 20 FPS. The JPEG previews use the two-second frame. Detection boxes, scores, and pose coordinates are derived separately. Original media retain their stated licenses. No affiliation or endorsement is implied.

| Clip | Author and original | Terms |
| --- | --- | --- |
| berlin | LarsMueller, [Berlin Bundesautobahn 100 2026-03-25 mov03](https://commons.wikimedia.org/wiki/File:Berlin_Bundesautobahn_100_2026-03-25_mov03.webm), first 8 s | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| fire | Mostafameraji, [Fire آتش 08](https://commons.wikimedia.org/wiki/File:Fire_آتش_08.ogv), first 8 s | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| ppe | [GMDCSA-24 v2.0](https://zenodo.org/records/12921216), Subject 1, ADL/13.mp4, indoor sitting activity used to illustrate bare-head detection | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| fall | [GMDCSA-24 v2.0](https://zenodo.org/records/12921216), Subject 1, Fall/05.mp4, staged fall | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo and Ibrahim A. Hameed, [GMDCSA-24: A dataset for human fall detection in videos](https://doi.org/10.1016/j.dib.2024.110892), Data in Brief, 2024. [Source tree](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/tree/d3edb5d8d5c1d047270c11139396796469d08fbc). The actor is demonstrating everyday activity and simulated falls. No workplace safety violation is alleged.

## Weights and code

- Browser pose · 브라우저 자세 · ブラウザ姿勢 — [mobilint/YOLO11n-pose](https://huggingface.co/mobilint/YOLO11n-pose), AGPL-3.0 model card. [Versions / 버전 / バージョン](../browser-models.json). [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.22.0, MIT.

- [haroonx02/construction-ppe-yolo11n](https://huggingface.co/haroonx02/construction-ppe-yolo11n), model card AGPL-3.0, class 2.
- [webnn/yolo11n](https://huggingface.co/webnn/yolo11n), model card AGPL-3.0, COCO classes 2, 3, 5 and 7.
- [sumit96verma/fire_detection](https://huggingface.co/sumit96verma/fire_detection), model card MIT, class 0. Upstream training provenance is limited.
- [rtmlib](https://github.com/Tau-J/rtmlib) code Apache-2.0, RTMPose-s and YOLOX-tiny weights downloaded via rtmlib. [Checkpoint hashes](../research/experiment-v02.md).
- Repository code is Apache-2.0. Model cards describe their respective artifacts. Weights are not bundled. Check upstream conditions before distribution. [Revision pins and SHA-256](../research/models.py).

## Reproduction

Run from the repository root with the Python environment in the README. The three object models use letterboxing at 640 pixels, a 0.35 score cutoff and class-aware NMS at IoU 0.5. Each JSON row holds the timestamp in seconds and a list of [class, score, left, top, right, bottom] in normalized coordinates. The pose JSON contains timestamps and COCO joints 5–16 with confidence. The browser evaluates the pose sequence from the past 1.5 seconds, requiring eight consecutive horizontal samples and hip descent over 10% of image height from an earlier upright posture.

```sh
python research/models.py
python research/detect.py media/berlin.mp4 work/models/vehicle.onnx work/berlin.json --classes 2 3 5 7 --hz 20
python research/detect.py media/fire.mp4 work/models/fire.onnx work/fire.json --classes 0 --hz 20
python research/detect.py media/ppe.mp4 work/models/ppe.onnx work/ppe.json --classes 2 --hz 20
python research/extract_pose.py media/fall.mp4 work/fall-full.json
jq -c '[.frames|to_entries[]|[.key/20, (.value[5:]|map(map(. *10000|round/10000)))]]' work/fall-full.json > work/fall.json
```

[sit.json · masked.json](../research/review.md) — GMDCSA-24 v2.0, CC BY 4.0.
