**English**　·　[한국어](plume.ko.md)　·　[日本語](plume.ja.md)

# Can a second observation change a fire or smoke signal?

[Study plan and fixed inputs](../research/plume-plan.json) · [Local parameter reader](../research/plume_parameters.py) · [Optional conversion](../research/plume_export.py) · [Practice on public scenes](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=warehouse&reveal=1)

## Protocol frozen on 17 December 2026

At the time we fixed this plan, we had checked the file hashes and the presentation times of 39,614 decoded frames across 49 recordings. We tested the conversion on procedural charts. We had not inspected any model scores on FIRESENSE. This section defines the analysis in advance.

**One clip gets one vote.** The publisher labels 11 flame-positive and 16 flame-negative recordings, plus 13 smoke-positive and 9 smoke-negative recordings. Keep the tasks separate. The negative label for one task says nothing about the other. We use the specific Zenodo record 836749 dated 31 July 2017. Its metadata has no separate version number.

- At 5 Hz, look for a score of at least 0.25 on two distinct observations within three scheduled positions. Compare that rule with one qualifying observation on the same predictions.
- Compare Flame 640 for flame and Fire + smoke 320 for smoke with Fire Viewer YOLO26s at its published 928-pixel input. Run the same YOLO26s checkpoint at 640 to isolate input size. Add D-Fire YOLOv8n for both tasks and a dedicated YOLO11n smoke model for smoke only.
- Report hits on positive clips, false signals on negative clips, disagreements and unavailable decisions. Keep all thresholds and all five offsets of the 1 Hz check visible. Do not select settings from these results.
- The source labels provide no onset times or boxes. They cannot measure response delay, location accuracy or false alarms per field hour. Training overlap, related cameras and related recordings may be unknown. Research use only. Do not use this work for real safety decisions or emergency alerts.

## Source terms

No source videos, checkpoints or converted models are distributed in this study. The two earlier cards list MIT. The three other cards list AGPL-3.0. The optional local export uses Ultralytics 8.4.226. Check the terms of the framework, model, base model and training data separately before use. The [project license](../LICENSE) does not grant rights to those third-party artifacts.

[FIRESENSE · Nikos Grammalidis, Kosmas Dimitropoulos, Enis Cetin](https://doi.org/10.5281/zenodo.836749) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Flame 640](https://huggingface.co/sumit96verma/fire_detection) · [Fire + smoke 320](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke) · [D-Fire YOLOv8n](https://huggingface.co/tanzfisch/fire-smoke-yolov8n-onnx) · [Lookout YOLO11n](https://huggingface.co/TianchenGuan/FireSmockDetect-models) · [Fire Viewer YOLO26s](https://huggingface.co/fireviewer/yolo26s-flame-smoke-V3-928px-v3-e30/tree/7aa537cdd47be36d628f8a9b5636caa4d98f0799) · [Ultralytics](https://www.ultralytics.com/license) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)
