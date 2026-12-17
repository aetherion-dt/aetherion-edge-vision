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

## Reproduce the CPU comparison locally

[Check or obtain inputs](../research/plume_fetch.py) · [Collect traces](../research/plume_collect.py) · [Score clips](../research/plume_score.py) · [Small synthetic tests](../test_plume_protocol.py) · [Protocol before scoring](https://github.com/aetherion-dt/aetherion-edge-vision/tree/a788dd74fbe2466d186466d5d8d691aa5be1f683)

Start in the project root. Use a fresh work directory on a local filesystem, Python 3.12.11 and both FFmpeg and ffprobe 8.1.1. The commands below use a POSIX shell and the package versions tested on Apple silicon. Read the source terms first. Each `--fetch` line downloads the selected group. Omit it if you already have those exact files. Without arguments the helper only verifies local bytes. The first unit test run skips tensor checks if NumPy or OpenCV is absent.

```sh
python3.12 -m unittest test_plume_protocol
python3.12 research/plume_fetch.py --fetch archives
python3.12 research/plume_fetch.py --fetch onnx
python3.12 research/plume_fetch.py --fetch checkpoint
python3.12 -m venv work/plume/build-env
python3.12 -m venv work/plume/score-env
build=work/plume/build-env/bin/python
run=work/plume/score-env/bin/python
"$build" -m pip install ultralytics==8.4.226 torch==2.15.0 torchvision==0.29.2 \
  onnx==1.23.2 protobuf==7.37.0 numpy==2.5.5 onnxruntime==1.32.0
"$run" -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
"$build" research/plume_export.py --size 640
"$build" research/plume_export.py --size 928
"$run" research/plume_fetch.py
"$run" -m unittest test_plume_protocol
"$run" research/plume_collect.py first
"$run" research/plume_collect.py second
cmp work/plume/first/scores.json work/plume/second/scores.json
```

The optional conversion reads only a single checksum-pinned checkpoint and extracts numeric EMA arrays. It checks 708 entries against the installed architecture, then compares each graph with its unfused PyTorch reference on two procedural inputs. Both graph sizes were built twice with identical hashes per size. Across all four checks the largest absolute difference was below 0.0053 pixel for coordinates and 0.00000014 for scores. This checks conversion fidelity only. A different export hash stops collection. Do not edit the manifest to force acceptance.

Run names create private directories under `work/plume/`. Use `--resume` only for your own interrupted run with intact, trusted local rows. Use a second empty directory to test reproducibility. Every model sees the same image at a given tick. A score of `-1` means no fresh observation. A gap still takes a slot in the three-position window. A clip with no possible pair is held, even if every visible frame scores zero. Scores are integers scaled by 10,000. Do not compare their numerical values across models as calibrated probabilities.
