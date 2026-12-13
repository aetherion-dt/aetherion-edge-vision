# Aetherion Edge Vision

[English](README.md) · [한국어](README.ko.md) · [日本語](README.ja.md)

**Aetherion Co., Ltd. · 에테리온**

[Browser AI](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html) · [Replay](https://aetherion-dt.github.io/aetherion-edge-vision/) · [Hardware](docs/hardware.md) · [Licenses](media/SOURCES.md)

[Evidence review](https://aetherion-dt.github.io/aetherion-edge-vision/review.html) · [FPS study](research/review.md)

Search six cases, jump to a candidate and export your review. Green indicates a candidate, amber indicates insufficient joint confidence. Search uses keywords and reports use templates. No VLM runs here.

![Evidence review](docs/images/review.png)

![ONNX Runtime Web](docs/images/browser.png)

**Run a model without installing anything.** Open Browser AI over HTTPS. Choose vehicle, missing hard hat, flame or fall, then select **공개 영상으로 실행** for a public clip, **내 동영상 열기** for a file or **웹캠 연결** for camera access. Allow the camera only when prompted. **종료 및 화면 지우기** stops capture and clears the view. Changing models also stops capture.

One model runs at a time. The browser downloads ONNX Runtime Web from jsDelivr and verifies the selected Hugging Face weights against [SHA-256](browser-models.json). Video stays in the tab. Processing FPS estimates throughput from inference and rendering time. Slow devices skip frames. Chrome tests used public clips, a local MP4 and a virtual camera. Physical webcams remain unverified.

Boxes show model scores. The fall view uses YOLO11n Pose and a 1.5 s history of shoulder orientation and hip descent. Missing joints or multiple people can trigger abstention. Sitting, occlusion and camera angle can cause errors. Use recorded falls only. This research demo cannot provide emergency alerts.

**Explore the evidence.** Replay displays precomputed detections or RTMPose joints. The counts below measure flagged samples. The synthetic warehouse lets you inspect events and export reviewed labels. Pose Replay compares frame and temporal rules on identical joints. Adjust FPS and occlusion, or load a constant-rate video followed by its matching JSON. JSON alone supports skeleton-only review.

**Reproduce locally.** Follow the shared command blocks below for USB camera 0, multiple detectors, pose extraction and training, in that order. The edge server exposes the latest 200 events at `/api/state`. Split by subject before training. The [pilot](outputs/GMDCSA24-PILOT.md) covers one person and three clips. See the [protocol](research/validation-protocol.md) before interpreting results.

[PPE](https://aetherion-dt.github.io/aetherion-edge-vision/#ppe) · [Fire](https://aetherion-dt.github.io/aetherion-edge-vision/#fire) · [Traffic](https://aetherion-dt.github.io/aetherion-edge-vision/#berlin) · [Pose](https://aetherion-dt.github.io/aetherion-edge-vision/#fall) · [Simulation](https://aetherion-dt.github.io/aetherion-edge-vision/simulation.html) · [Pose Replay](https://aetherion-dt.github.io/aetherion-edge-vision/pose.html)

Positive samples at 20 Hz

| Clip | Model | + / N |
|---|---|---|
| PPE | YOLO11n | 122 / 126 |
| Fire | ONNX | 140 / 160 |
| Berlin | COCO | 152 / 160 |
| Fall | RTMPose-s | 12 / 117 |

![Berlin](docs/images/road.png)

![Fire](docs/images/flame.png)

![Simulation](docs/images/console.jpg)

![Pose Replay](docs/images/web-demo.jpg)

## v0.3

**Pilot results**　At 23 FPS, the frame rule flagged 16 samples across the two daily activities and the temporal rule flagged zero. On the fall clip they flagged 79 and 11 of 135 samples. Masking the bottom 20% of the video before pose extraction reduced the counts to 8 and 0. The first temporal flag lagged the frame rule by about 0.39 seconds. Ground-truth onset was unavailable. CAUCAFall v5 returned HTTP 403.

![23 FPS](docs/images/pilot-results.svg)

```mermaid
flowchart LR
  Video --> RTMPose --> COCO17 --> FPS
  FPS --> Frame --> Replay
  FPS --> Temporal --> Replay
  COCO17 --> MLP
  COCO17 --> PoseTCN
```

## Local event journal

Run the local Python server below and open [Event journal](http://127.0.0.1:8765/journal.html). Search by channel, decision time, event type, review state or note. Save a decision and check its revision history. JSON exports the current page of up to 50 rows, including notes. GitHub Pages only serves the sample review.

![SQLite](docs/images/journal.png)

`work/events.sqlite3` · `GET /api/events` · `POST /api/review`

The local database retains event metadata and all note revisions until manually removed. No raw frames, keypoints or stream URLs are written to it. Do not enter sensitive notes. Stop the server before removing the database and associated WAL/SHM files. A file replay is deduplicated by file digest, channel, label, first frame, model and rule. Stream sessions are independent.

## Local setup with Git and uv

### USB

```sh
git clone https://github.com/aetherion-dt/aetherion-edge-vision.git
cd aetherion-edge-vision
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py 0
```

### Multi-model

```sh
uv run --python 3.12 research/models.py
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py --models work/models media/fire.mp4
```

### Web

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

### Pose extraction

```sh
uv venv --python 3.12 work/pose-env
uv pip install --python work/pose-env/bin/python rtmlib==0.0.16 onnxruntime==1.32.0
work/pose-env/bin/python research/extract_pose.py /path/to/clip.mp4 work/clip-pose.json
```

### Training

**Training**　Use a JSON array with dataset-qualified subject IDs. Mark fully annotated intervals in seconds with `fall`, `sit`, `kneel` or `pick`. Gaps become `other`. The script checks for shared subjects across train, test and external splits. It writes per-class event precision, recall, delay and abstention to JSONL and verifies two exported .pt2 models against PyTorch. Use the inputs function in research/compare.py for 10 Hz tensors shaped [1, 51, time]. Deployment still uses geometric rules.

```sh
uv pip install --python work/pose-env/bin/python torch==2.15.0
work/pose-env/bin/python research/compare.py work/manifest.json --epochs 15 --export-dir work/run-01
```

### Manifest

```json
{"subject":"caucafall:s01","split":"train","pose":"clip-pose.json","events":[[1.3,2.8,"fall"]]}
```

**Licensing**　Apache-2.0 covers project code. CAUCAFall v5 and GMDCSA-24 v2.0 list CC BY 4.0. Refer to [individual media and model terms](media/SOURCES.md). Weights are downloaded separately.

## Documents

- [Hardware and setup](docs/hardware.md)
- [Media and model credits](media/SOURCES.md)
- [Pilot results](outputs/GMDCSA24-PILOT.md)
- [Dataset manifest](research/data-manifest.md)
- [Pose experiments](research/experiment-v02.md)
- [Monitoring workflows](research/product-flow-notes.md)
- [Validation protocol](research/validation-protocol.md)
