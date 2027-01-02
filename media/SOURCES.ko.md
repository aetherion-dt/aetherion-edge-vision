# 영상과 모델 출처

[English](SOURCES.md) · [한국어](SOURCES.ko.md) · [日本語](SOURCES.ja.md)

## 데모 미리보기

[첫 화면](https://vision.atrn.ai/?lang=ko)의 무음 영상과 화면 일부를 잘라 만든 미리보기에는 각 원본의 이용 조건이 적용됩니다. 도마를 내려놓는 장면의 왼쪽 위 영상과 3D 동작은 같은 시각을 보여 줍니다.

- **손과 전신 동작** — [Humanola의 1인칭 손 관절 기록](https://huggingface.co/datasets/humanola-inc/egocentric-sample/tree/3c6e782911b4e82a56b288f6830d3a43bdb85d49) 2·4·5번을 재구성했습니다. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 두 사람의 동작은 [Luke Burrage의 Combat juggling Berlin 2011](https://commons.wikimedia.org/wiki/File:Combat_juggling_Berlin-2011.webm)에서 추정했습니다. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [사용 구간과 조건](../docs/motion-stage.md#recording-credits-and-terms)
- **로봇** — [Paddy Data](industry/README.md)의 2번 실험에서 케이블을 들어 올리는 정면 영상과 넘겨주는 순간의 손목 영상을 잘라 썼습니다. CC BY 4.0. 막대 사진은 REBOOT `roll`의 손목 카메라 원본 408번 프레임입니다. 아래의 REBOOT와 합성 창고 이용 조건을 따릅니다.
- **모델 비교와 관제** — 프랑크 빈첸츠(Frank Vincentz)의 몰타 공사장 영상에 검출 결과를 표시한 화면은 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)입니다. [사건 영상 네 편](#incident)은 각각의 조건을 유지합니다. 안전모 화면은 Mikael Maffei / Sounds of Changes의 Hämeensilta 영상(CC BY 3.0), 주차장은 Kitware Inc. / IARPA의 MEVA KF1 G340 영상(CC BY 4.0)에서 가져왔습니다.

[로봇 작업 기록](industry/README.md)에는 초당 15장으로 재구성한 무음 영상 8개, 분류함 전후 사진과 비교 영역, 깊이 격자, 로봇팔 궤적, 손목 신호, 화면 캡처 3장이 포함됩니다. [Paddy Data · RGB-D](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full) · [Paddy Data · RGB](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

별도 규격을 적지 않은 공개 영상은 960×540, 20 FPS 무음 H.264로 변환했고 별도 표기가 없으면 2초 지점을 미리보기로 사용합니다. 베를린과 불꽃은 첫 8초입니다. 실내 앉기와 연출된 낙상은 안전 위반을 의미하지 않습니다. 아래 표의 원저자와 라이선스를 유지하세요. 코드와 모델의 조건은 별개이며 외부 모델 가중치는 포함하지 않습니다. 재현 명령은 아래와 같습니다. 객체는 640 입력, 점수 0.35, 클래스별 NMS 0.5를 사용합니다. 리플레이는 관절 5–16에서 1.5초 내 수평 8회 연속과 골반 10% 초과 하강을 확인합니다.

| Clip | Author and original | Terms |
| --- | --- | --- |
| site | Akum20 · [Men_at_work_in_building_site.webm](https://commons.wikimedia.org/wiki/File:Men_at_work_in_building_site.webm) · 0–5.25 s · pillarbox | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| helmet | NIOSH · [A_construction_framer_talks_about_protecting_his_crew_from_falls.webm](https://commons.wikimedia.org/wiki/File:A_construction_framer_talks_about_protecting_his_crew_from_falls.webm) · 109–117 s | [Public domain (US)](https://commons.wikimedia.org/wiki/File:A_construction_framer_talks_about_protecting_his_crew_from_falls.webm) |
| burn | Vandross01 · [House_Fire._A_firefighter_training_exercise.webm](https://commons.wikimedia.org/wiki/File:House_Fire._A_firefighter_training_exercise.webm) · 38–46 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| night | Maximilian Schönherr · [Cars_Passing_by_at_Night.webm](https://commons.wikimedia.org/wiki/File:Cars_Passing_by_at_Night.webm) · 6–14 s | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| junction | Sea Cow · [Jane_M._Byrne_Interchange_Traffic.webm](https://commons.wikimedia.org/wiki/File:Jane_M._Byrne_Interchange_Traffic.webm) · 4–12 s | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| pickup | Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · Subject 1 · ADL/15.mp4 · 0–7.15 s | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| berlin | LarsMueller, [Berlin Bundesautobahn 100 2026-03-25 mov03](https://commons.wikimedia.org/wiki/File:Berlin_Bundesautobahn_100_2026-03-25_mov03.webm), first 8 s | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| fire | Mostafameraji, [Fire آتش 08](https://commons.wikimedia.org/wiki/File:Fire_آتش_08.ogv), first 8 s | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| ppe | [GMDCSA-24 v2.0](https://zenodo.org/records/12921216), Subject 1, ADL/13.mp4, seated control (sit.json, legacy filename ppe.mp4) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| fall | [GMDCSA-24 v2.0](https://zenodo.org/records/12921216), Subject 1, Fall/05.mp4, staged fall | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

새 발췌본과 미리보기, 화면에 포함된 영상에는 각 원본의 이용 조건이 적용됩니다. 야간·교차로 영상과 미리보기는 CC BY-SA 4.0입니다. 소방 훈련 미리보기는 4.8초 장면입니다. 모델 출력만으로 위반을 판단하지 않습니다. [SHA-256](field-manifest.json)

Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo and Ibrahim A. Hameed, [GMDCSA-24: A dataset for human fall detection in videos](https://doi.org/10.1016/j.dib.2024.110892), Data in Brief, 2024. [Source tree](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/tree/d3edb5d8d5c1d047270c11139396796469d08fbc). The actor is demonstrating everyday activity and simulated falls. No workplace safety violation is alleged.

## Weights and code

- Browser pose · 브라우저 자세 · ブラウザ姿勢 — [mobilint/YOLO11n-pose](https://huggingface.co/mobilint/YOLO11n-pose), AGPL-3.0 model card. [Versions / 버전 / バージョン](../browser-models.json). [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.22.0, MIT.

- [haroonx02/construction-ppe-yolo11n](https://huggingface.co/haroonx02/construction-ppe-yolo11n), model card AGPL-3.0, classes 0 and 2.
- [webnn/yolo11n](https://huggingface.co/webnn/yolo11n), model card AGPL-3.0, COCO classes 2, 3, 5 and 7.
- [sumit96verma/fire_detection](https://huggingface.co/sumit96verma/fire_detection), model card MIT, class 0. Upstream training provenance is limited.
- [rtmlib](https://github.com/Tau-J/rtmlib) code Apache-2.0, RTMPose-s and YOLOX-tiny weights downloaded via rtmlib. [Checkpoint hashes](../research/experiment-v02.ko.md).
- Repository code is Apache-2.0. Model cards describe their respective artifacts. Third-party weights are not bundled. Check upstream conditions before distribution. [Revision pins and SHA-256](../research/models.py).

## Reproduction

Run from the repository root with the Python environment in the README. The three object models use letterboxing at 640 pixels, a 0.35 score cutoff and class-aware NMS at IoU 0.5. Each JSON row holds the timestamp in seconds and a list of [class, score, left, top, right, bottom] in normalized coordinates. The pose JSON contains timestamps and COCO joints 5–16 with confidence. The browser evaluates the pose sequence from the past 1.5 seconds, requiring eight consecutive horizontal samples and hip descent over 10% of image height from an earlier upright posture.

```sh
python research/models.py
python research/detect.py media/berlin.mp4 work/models/vehicle.onnx work/berlin.json --classes 2 3 5 7 --hz 20
python research/detect.py media/fire.mp4 work/models/fire.onnx work/fire.json --classes 0 --hz 20
for sample in site helmet; do
  python research/detect.py media/$sample.mp4 work/models/ppe.onnx work/$sample.json --classes 0 2 --hz 20
done
for sample in night junction; do
  python research/detect.py media/$sample.mp4 work/models/vehicle.onnx work/$sample.json --classes 2 3 5 7 --hz 20
done
python research/detect.py media/burn.mp4 work/models/fire.onnx work/burn.json --classes 0 --hz 20
python research/extract_pose.py media/pickup.mp4 work/pickup-full.json
python research/extract_pose.py media/fall.mp4 work/fall-full.json
jq -c '[.frames|to_entries[]|[.key/20, (.value[5:]|map(map(. *10000|round/10000)))]]' work/fall-full.json > work/fall.json
jq -c '[.frames|to_entries[]|[.key/20, (.value[5:]|map(map(. *10000|round/10000)))]]' work/pickup-full.json > work/pickup.json
```


[sit.json · masked.json](../research/review.ko.md) — GMDCSA-24 v2.0, CC BY 4.0.

## 4단계 · 모델 비교 실험실

하나의 원본에서 두 구간을 발췌해 무음·축소·변환했습니다. 1초 미리보기와 검출 표시가 있는 캡처를 포함한 파생 영상 및 이미지는 CC BY-SA 4.0입니다. 가중치는 별도 다운로드 후 고정 해시로 검증합니다. COCO 사진은 로컬 평가에만 사용합니다.

- Basile Morin · [Shibuya Crossing, Tokyo, Japan (video)](https://commons.wikimedia.org/wiki/File:Shibuya_Crossing,_Tokyo,_Japan_%28video%29.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · crowd 0–12 s, crossing 54.5–58.5 s · MP4, JPG, docs/images/duel.png
- [YOLO26n ONNX](https://huggingface.co/Younicorn/yolo26n-ONNX) · [YOLO26s Construction PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe) · AGPL-3.0 · [SHA-256](../browser-models.json)
- [COCO val2017](https://cocodataset.org/#termsofuse) · [merve/coco](https://huggingface.co/datasets/merve/coco/tree/9e50abcdc1361852f34841af4939cbcd2d37c92f) · [IDs + SHA-256](../outputs/vehicle-pairs.json)

## 5단계 · 현장 다중 추적

무음 발췌·축소 및 재인코딩했습니다. works 파생 영상·미리보기·검출 표시 캡처는 CC BY-SA 4.0으로 자유롭게 이용할 수 있습니다. 재배포 시 원저작자·원본 링크·변경 사항·동일 라이선스를 유지하세요. 보증이나 추천을 의미하지 않습니다. paired는 한 참가자의 두 영상을 나란히 배치한 합성입니다.

- works · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 19](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · 0–8 s · MP4, JPG, docs/images/field-tracks.png · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- hall · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · 9–17 s · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- parking · Supercircuits · [BLK-HDPTZ12](https://commons.wikimedia.org/wiki/File:BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm) · 8–14 s · Wikimedia Commons PD-automated
- paired · Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · fall + pickup · 0–5.85 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [YOLO26n Pose ONNX](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) · AGPL-3.0 · [SHA-256](../browser-models.json)

## 6~12단계 · 연구 검증실

- [Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [40 MP4 → SHA-256 + 5 Hz pose classification](../outputs/locked.json)
- [SigLIP B/16 224](https://huggingface.co/google/siglip-base-patch16-224/tree/7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed) · Apache-2.0 · [16 JPG → 8 × Recall@5](../outputs/retrieval.json)
- [SmolVLM 256M Instruct](https://huggingface.co/HuggingFaceTB/SmolVLM-256M-Instruct/tree/d039ab0d4b9311b617e8ffec1d06c8464364aeb3) · Apache-2.0 · [16 JPG → 16 captions](../outputs/captions.json)

## 13~20 · 영상 연구 워크스페이스

개요 캡처는 건설 영상 프레임을 축소하고 검출을 표시했습니다. 비교 캡처에는 역 통로 영상이 포함됩니다. 공사장 영상과 파생물을 공유할 때 출처와 동일조건변경허락을 유지하세요. COCO 평가 사진과 외부 모델 가중치는 배포하지 않습니다.

- docs/images/overview.png · © Acabashi · [Moira Close](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- docs/images/range.png · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · CC0
- [D-FINE Nano ONNX FP32 / INT8](https://huggingface.co/onnx-community/dfine-nano-coco-ONNX/tree/89df95b0e8575ff9879f13351bafe69bbe8e6823) · Apache-2.0 · [SHA-256](../browser-models.json)
- [COCO val2017](https://cocodataset.org/#termsofuse) · [IDs + SHA-256](../outputs/range.json)

## 21–30

- [Ultralytics Construction-PPE Dataset](https://docs.ultralytics.com/datasets/detect/construction-ppe/) · Ultralytics team · November 2026 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [ZIP](https://github.com/ultralytics/assets/releases/download/v0.0.0/construction-ppe.zip) · SHA-256 `e5817aa9c73f33e525d76ca6bc6af4e4eac9dcea9bcfef1cfd1a71c09fbc1232` · 800 train / 200 val · 48×48 crops → [metrics](../outputs/safety.json)
- Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [160 links and derived tags](../outputs/catalogue.json) · [Subject 2–4 · 05–08 · ADL + Fall](../outputs/extension.json)
- [RF-DETR Nano ONNX](https://huggingface.co/onnx-community/rfdetr_nano-ONNX/tree/eae21cee0687a91bcf9fa071605c48d7705d2d91) · Apache-2.0 · [SHA-256](../browser-models.json)
- [TrackEval](https://github.com/JonathonLuiten/TrackEval) · HOTA / IDF1 · [synthetic 3D](../research/world.cjs)
- [M2M100 418M](https://huggingface.co/facebook/m2m100_418M) · local translation drafts / 로컬 번역 초안 / ローカル翻訳草案

## Dispatch

무음 발췌, 960×540·20 fps 변환, 미리보기 이미지와 관제 화면 캡처를 제작했습니다. 각 발췌 영상과 미리보기에는 해당 원본 라이선스를 유지합니다. 관제 화면 캡처는 CC BY-SA 4.0입니다.

- deck.mp4 · deck.jpg · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 13.webm](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_13.webm) · 1–10 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- rig.mp4 · rig.jpg · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 21.webm](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_21.webm) · 270–279 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- puri.mp4 · puri.jpg · © Government of Odisha · [Two Wheeler Parking at Puri for Suna Besha in 2023.webm](https://commons.wikimedia.org/wiki/File:Two_Wheeler_Parking_at_Puri_for_Suna_Besha_in_2023.webm) · 4–13 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- gate.mp4 · gate.jpg · © Sounds of Changes · [Parking space in Ljubljana.webm](https://commons.wikimedia.org/wiki/File:Parking_space_in_Ljubljana.webm) · 2–11 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- [docs/images/dispatch.png](../docs/images/dispatch.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SHA-256](dispatch.json)

## Scenes

각 원본에서 구간을 발췌해 음성을 제거하고 960×540 화면에 맞춰 20 fps로 변환했습니다. 썸네일과 영상 목록 캡처에도 이 장면을 사용했습니다. 영상과 썸네일은 원본별 라이선스를 따릅니다. 목록 캡처에는 CC BY-SA 4.0을 적용합니다.

- roof.mp4 · roof.jpg · © Local Black Biz · [House on fire in Lithonia GA 9-25-2017.webm](https://commons.wikimedia.org/wiki/File:House_on_fire_in_Lithonia_GA_9-25-2017.webm) · 16–25 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- facade.mp4 · facade.jpg · © Local Black Biz · [House on fire in Lithonia GA 9-25-2017.webm](https://commons.wikimedia.org/wiki/File:House_on_fire_in_Lithonia_GA_9-25-2017.webm) · 248–257 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- crane.mp4 · crane.jpg · © Acabashi · [Building construction crane Moira Close Broadwater Farm Haringey 2025 92.webm](https://commons.wikimedia.org/wiki/File:Building_construction_crane_Moira_Close_Broadwater_Farm_Haringey_2025_92.webm) · 91–100 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- platform.mp4 · platform.jpg · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 13.webm](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_13.webm) · 209–218 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- forward.mp4 · forward.jpg · © Alam et al. · [Subject 2/Fall/17.mp4](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/Subject%202/Fall/17.mp4) · 0–6.5 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- backward.mp4 · backward.jpg · © Alam et al. · [Subject 2/Fall/13.mp4](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/Subject%202/Fall/13.mp4) · 0–8.9 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- seated.mp4 · seated.jpg · © Alam et al. · [Subject 4/Fall/15.mp4](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/Subject%204/Fall/15.mp4) · 0–4.85 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [SHA-256](scenes.json) · [docs/images/scenes.ko.png](../docs/images/scenes.ko.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Gap TCN · CC BY 4.0

저장소에 포함한 [gap-head.json](../gap-head.json)은 대상자 1의 관절 좌표로 학습한 자체 시계열 모델 계수입니다. 원본 영상은 Alam 외 연구진이 제작했습니다. 외부 검출기 가중치는 별도로 내려받습니다. [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [ONNX → JSON](../research/export_gap.py)

## Mixed

[Mixed](../docs/images/mixed.png) · © Local Black Biz (CC BY 3.0) · Acabashi (CC BY-SA 4.0) · Alam et al. (CC BY 4.0) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [roof / facade / crane / forward](../media/scenes.json) · 4 × 960×540 → UI + overlays.

연기 모델 카드에는 MIT와 기반 모델 YOLOv8이 기재돼 있습니다. 재배포 전 상위 프로젝트 조건을 확인하세요. 외부 검출기 가중치는 포함하지 않습니다. 대상자 1~3의 관절 좌표로 학습한 새 시계열 계수는 CC BY 4.0으로 공개합니다. 외부 합성 이미지는 저장소에 포함하지 않습니다.

- [Smoke](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke/tree/343990e42d99a5d27e9f35fc7c80880dc5f43f45) · [SHA-256](../browser-models.json)
- [TCN 48](../expanded-head.json) · [Alam et al. GMDCSA-24 v2.0](https://zenodo.org/records/12921216) → YOLO26n Pose → TCN · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Simuletic · 80 synthetic stills](https://huggingface.co/datasets/Simuletic/fall-detection-dataset/tree/90eb96768c2ffdee1f531ad194b272a9aee6a10a) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Industrial

각 영상은 8초를 발췌해 음성을 제거하고 초당 20장, 960×540으로 변환했습니다. 필요한 경우 여백을 넣었습니다. 머리 지점은 직접 표시했습니다. 화면 캡처에는 세 영상과 GMDCSA-24의 연출 낙상, 실시간 분석 표시가 포함됩니다. 영상과 미리보기에는 개별 원본 라이선스를 유지하며 캡처는 CC BY-SA 4.0으로 공유합니다. 영상 인코더는 별도로 내려받습니다. 저장소에는 문장 벡터 5개를 포함하며 외부 모델 가중치는 포함하지 않습니다.

- [warehouse](https://commons.wikimedia.org/wiki/File:Smoke_from_a_warehouse_fire_in_Changsha,_Hunan,_China_2021060501.webm) · © Huangdan2060 · 7–15 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)
- [mdina](https://commons.wikimedia.org/wiki/File:Malta_-_Mdina_-_Lorenzo_Calleja_ditch_-_Il-Foss_tal-Imdina_(construction)_02_(1)_ies.webm) · © Frank Vincentz · 54–62 s · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- [antenna](https://commons.wikimedia.org/wiki/File:Fitting_cellular_network_mobile_phone_antenna_mounts.webm) · © Acabashi · 94–102 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [forward](https://zenodo.org/records/12921216) · Alam et al. · CC BY 4.0
- [visual.png](../docs/images/visual.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SHA-256](industrial.json)
- [Google SigLIP B/16](https://huggingface.co/google/siglip-base-patch16-224/tree/7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed) · Apache-2.0 · [5 prompts → vectors](../research/visual_prompts.py)
- [Xenova ONNX](https://huggingface.co/Xenova/siglip-base-patch16-224/tree/4649052661e53c7000355844105f8a1792088239) · [SHA-256](../browser-models.json)

## 도로와 주차장

무음 발췌 영상과 미리보기 이미지에 아래 각 원본의 이용 조건을 적용합니다. 960×540 · 20 fps · [SHA-256](roads.json)

- [garage](https://commons.wikimedia.org/wiki/File:Two_level_parking_operation,_Central_mall,_Bellandur,_Bangalore.ogv) · Rameshng · 14–22 s · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- [paver](https://commons.wikimedia.org/wiki/File:Las_Vegas,_Nevada_-_Paving_the_road_with_asphalt,_Weiler_E2850B.webm) · Alexis Jazz · 19–27 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0)
- [tipper](https://commons.wikimedia.org/wiki/File:NewAsphaltToleBi.ogv) · Ds02006 · 2–10 s · [Public domain](https://creativecommons.org/publicdomain/mark/1.0/)
- [asphalt](https://commons.wikimedia.org/wiki/File:Asphalt_Paving_Soundscape.webm) · Antti Makkonen · Sounds of Changes · 59–67 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)

<a id="fire-distance"></a>

## 원거리 화재

무음 발췌 영상과 미리보기 · 960×540 · 20 fps · [SHA-256](fire-distance.json)

- [windsor](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · © Marius Nilsen · 0–8 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)
- [grozny](https://commons.wikimedia.org/wiki/File:Grozny_Publishing_House_on_fire.webm) · © Media News · 3–11 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)

<a id="trials"></a>

## 세 가지 실험 결과 살펴보기

프로젝트 코드는 Apache-2.0입니다. 집계 결과와 학습한 계수를 공개합니다. 새 평가 원본 영상, COCO 이미지와 외부 검출기 가중치는 포함하지 않습니다.

- [YOLO26s · qtpose](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) · [SHA-256](../browser-models.json)
- [CAUCAFall v5](https://doi.org/10.17632/7w7fccy7ky.5) · Jose Camilo Eraso, Elena Muñoz, Mariela Muñoz, Jesus Pinto · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Kaggle](https://www.kaggle.com/datasets/thanhtung09t2/caucafall) · [SHA-256](../research/cauca5.json) · 5 Hz
- [khoadole · CAUCAFall v4](https://huggingface.co/datasets/khoadole/CAUCAFall-17-keypoints/tree/cd6b0673817d8ca3fec7d805fd1a08ab4656c5da) · Apache-2.0 (CSV) · [Eraso et al.](https://doi.org/10.17632/7w7fccy7ky.4) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [5 Hz / trajectoryModel](../outputs/temporal-trial.json)
- [COCO 2017](https://cocodataset.org/#termsofuse) · Lin et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [300 IDs](../outputs/scale-trial.json)

<a id="guide-visuals"></a>

## 안내 문서의 캡처와 도표

[이미지 모음](../docs/images/guide)은 Chrome에서 실제로 캡처했습니다. 같은 화면을 영어·한국어·일본어로 제공합니다. 원본 영상은 필요한 구간만 무음으로 추출해 크기와 형식을 바꿨고, 화면에 검출 상자와 설명, 조작 버튼을 겹쳤습니다. 관제 이미지는 아래 CC BY 3.0 영상 네 편을 브라우저에서 추론하던 중 캡처했습니다. 다시 사용할 때 원저작자와 이용 조건 링크를 함께 표시하세요.

| 화면 | 원본과 저작자 | 사용 구간 | 원본 이용 조건 |
|---|---|---:|---|
| frame · mobile · compare | [tipper](https://commons.wikimedia.org/wiki/File:NewAsphaltToleBi.ogv) · Ds02006 | 2–10 s | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) |
| monitor · CH 01 | [windsor](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · Marius Nilsen | 0–8 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| monitor · CH 02 | [grozny](https://commons.wikimedia.org/wiki/File:Grozny_Publishing_House_on_fire.webm) · Media News | 3–11 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| monitor · CH 03 | [warehouse](https://commons.wikimedia.org/wiki/File:Smoke_from_a_warehouse_fire_in_Changsha,_Hunan,_China_2021060501.webm) · Huangdan2060 | 7–15 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| monitor · CH 04 | [roof](https://commons.wikimedia.org/wiki/File:House_on_fire_in_Lithonia_GA_9-25-2017.webm) · Local Black Biz | 16–25 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |

recall과 quality는 집계 결과를 보여 줍니다. input과 aspect에서는 [브라우저 측정값](../outputs/browser-inputs.json)과 [화면 비율별 집계](../outputs/browser-aspects.json)를 확인할 수 있습니다. SVG 도표 네 종류는 [트럭 기준 상자](../outputs/truck-reference.json), [검출 결과](../outputs/home-compare.json), [기준 설정용 처리 시간](../outputs/detector-trial.json), [평가용 결과](../outputs/detector-holdout.json), [화질 실험](../outputs/detector-stress.json)으로 직접 그렸습니다. 이 자료에 COCO 사진과 외부 모델의 가중치는 포함하지 않았습니다. 코드와 도표에는 프로젝트 라이선스, 외부 영상에는 원본 이용 조건이 적용됩니다.

Chrome과 Node.js, playwright-core 1.66.0으로 캡처를 재현할 수 있습니다. 터미널을 따로 열어 일반 데모를 8787 포트에서, 준비된 오프라인 all 또는 study 프로필을 8788 포트에서 실행하세요. 스크립트는 공개 샘플만 열고 4채널 모두의 실제 추론 결과를 기다린 뒤 화면 내용에 맞춰 캡처합니다. 측정 시간, 이벤트 수, 영상 시점은 달라질 수 있습니다. 아래 명령은 임시 폴더에 저장합니다.

~~~sh
node research/capture-guide.cjs http://127.0.0.1:8787/ http://127.0.0.1:8788/ work/guide-check
python3 research/render_guide.py --check
~~~

[모델과 데이터 설명](../docs/detector-trial.ko.md) · [Playwright](../research/capture-guide.cjs) · [SVG](../research/render_guide.py) · [SHA-256](../docs/images/guide/sha256.txt)

<a id="distance"></a>

## 원거리 영상 네 편

영상 네 편을 음성 없이 960×540, 20fps로 변환했습니다. 시작 시점부터 8초씩 발췌했고, 미리보기 프레임 번호는 발췌본의 첫 프레임을 0으로 셉니다. 원본 전체 화각을 유지하고 공항 통로 영상의 픽셀 종횡비를 보정했습니다. 보호구 착용이나 사고 여부를 판정할 정답 표시는 없습니다.

| 클립 | 촬영자와 원본 | 발췌 구간(초) | 미리보기 프레임 | 클립과 미리보기 이용 조건 |
|---|---|---:|---:|---|
| [docks](docks.mp4) | domdomegg · [Amazon warehouse BHX4 loading docks 1](https://commons.wikimedia.org/wiki/File:Amazon_warehouse_BHX4_loading_docks_1.webm) | 4–12 | [101](docks.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [railcrew](railcrew.mp4) | ŠJů, Wikimedia Commons · [Bubeneč, zastávka Praha-Podbaba, kolejový jeřáb EDK 750](https://commons.wikimedia.org/wiki/File:Bubene%C4%8D,_zast%C3%A1vka_Praha-Podbaba,_kolejov%C3%BD_je%C5%99%C3%A1b_EDK_750.webm) | 57–65 | [100](railcrew.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [passage](passage.mp4) | Frank Vincentz · [Frankfurt aM - airport - tunnel (1) 02 ies](https://commons.wikimedia.org/wiki/File:Frankfurt_aM_-_airport_-_tunnel_(1)_02_ies.ogv) | 2–10 | [89](passage.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [aerial](aerial.mp4) | Lukas Sevcik · [Sc3_Parking lot.mp4](https://zenodo.org/records/10663664) | 1–9 | [88](aerial.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

공항 통로는 두 라이선스 중 CC BY-SA 3.0을 선택해 클립과 미리보기에 그대로 적용했습니다. [라이브러리 화면 캡처](../docs/images/cadence/distance.ko.jpg)에는 네 편에서 발췌해 축소한 프레임과 설명이 들어갑니다. 캡처에는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 적용합니다.

주차장 영상은 Lukas Sevcik이 2024년 2월 15일 공개한 [UHD 데이터셋](https://doi.org/10.5281/zenodo.10663664)의 Sc3입니다. [촬영 방법을 설명한 논문](https://www.mdpi.com/2079-9292/13/5/904)에 따르면 드론이 공중에서 한곳에 머물며 촬영했습니다. 정확한 장소는 지정하지 않았습니다.

원본이 있다면 [출처 기록](provenance.json)의 원본 키에 맞춰 파일 이름을 지정하고 프로젝트 최상위 폴더에서 실행하세요. 여기서는 FFmpeg 8.1.1을 사용했습니다. 인코더 빌드에 따라 출력 파일의 해시가 달라질 수 있습니다.

```sh
python3 research/extract_distance.py /path/to/originals /path/to/new-directory
```

<a id="fall-review-examples"></a>

## 낙상 경보 검토 · 공개 영상 6편

Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo, Ibrahim A. Hameed · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) + [v2.1](https://zenodo.org/records/13354453) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

alert-pose로 시작하는 PNG 6개와 [시간대별 판정](../outputs/alert-playback.json)은 위 저자들의 v2.0 영상과 v2.1 주석을 사용했습니다. 960×540 무음 배포본을 초당 5회 분석하고 얼굴을 제외한 관절을 선으로 그렸습니다. 일부 관절을 가리거나 표본 간격을 바꾼 뒤 같은 입력으로 두 판정을 계산했습니다. 영상이나 포즈 모델 가중치를 추가로 배포하지 않습니다.

[데스크톱·모바일 캡처](../docs/images/fall-review)는 뒤로 넘어지는 배포 영상의 3.80초 장면에 얼굴 관절을 제외한 도식과 판정 시간축을 더한 화면입니다. 별도 분석 캡처에는 집계값이 표시됩니다. [브라우저 캡처](../research/capture-fall-review.cjs)에도 위 GMDCSA-24 저자 표시와 CC BY 4.0 조건을 유지합니다. [방법과 한계](../docs/fall-review.ko.md).

<!-- field-pair -->
<a id="field-pair-credits"></a>

## 두 카메라와 산업현장 9개 장면

Thierry Malon, Geoffrey Roman-Jimenez, Patrice Guyot, Sylvie Chambon, Vincent Charvillat, Alain Crouzil, André Péninon, Julien Pinquier, Florence Sèdes, Christine Sénac (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

배포처는 얼굴과 번호판에 흐림 처리를 했다고 기록했습니다. [제작진의 촬영·동의 설명](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/)도 확인할 수 있습니다. CC BY 4.0으로 제공하는 발췌본은 시나리오 2의 F2C17과 F2C24에서 1초 간격으로 15장씩 골랐습니다. 음성은 제외하고 960 × 540으로 줄인 뒤 각각 3열 5행으로 묶어 JPEG로 다시 압축했습니다. 캡처에는 이 사진과 자체 그래픽이 포함됩니다. 원본 영상, 개별 좌표, 사용자 기기의 파일 이름과 모델 가중치는 제공하지 않습니다.

[F2C17](campus-17.jpg) · [F2C24](campus-24.jpg) · [두 카메라 비교](../docs/two-views.ko.md)

Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

장면 목록과 집계, 결과 표, 차트, 해당 화면 캡처는 장면표와 사람 주석에서 가공한 자료로 CC BY-SA 4.0으로 공유합니다. 원본 사진, 장면표 파일, 개인별 주석 좌표, 모델 가중치는 공개 묶음에서 제외했습니다. 장면표를 개인별 정답으로 사용하지 않습니다.

[산업현장 9개 장면](../docs/site-trial.ko.md) · [자료 검증](../research/site-labels.ko.md)

프로젝트 코드는 [Apache-2.0](../LICENSE)입니다. 아래 YOLO 모델 배포처는 AGPL-3.0을 명시합니다. RT-DETRv4의 소스 코드는 Apache-2.0입니다. 체크포인트와 변환본의 이용 조건은 따로 확인하세요. 저장소와 데모 압축 파일에는 가중치를 넣지 않았습니다.

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/blob/ca72a12b15efcbcac31b5f4664f7bd9771914459/README.md) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/blob/c96a0853f101d74fee5f253b62922b0f38cf86d0/README.md)
<!-- /field-pair -->

<a id="focus"></a>

## 안전모 확대 비교

[교량 공사 9초 지점 열기](https://vision.atrn.ai/focus.html?lang=ko&sample=bridge&at=9&slot=1) · [실험 방법·한계·재현 절차](../docs/focus.ko.md) · [SHA-256](focus-sources.json)

아래 공개 예시 3개는 집계에 사용한 연구 자료와 별개입니다. 두 사진은 크기를 줄이고 메타데이터를 제거해 다시 저장했습니다. 모두 썸네일을 제작했고 데모와 캡처에는 확대 영역, 검출 상자와 상태를 표시했습니다. 교량 영상은 Commons에서 확인한 YouTube CC BY 3.0 허락을 적용했습니다. 원문 설명에는 CC BY 4.0도 적혀 있습니다.

- [I-69 Construction Indiana](focus/road.jpg) · [ITB495](https://commons.wikimedia.org/wiki/File:I-69_Construction_Indiana_-_53263467569.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · 1800 × 1080 JPEG
- [Hämeensilta Bridge Construction Site](focus/bridge.mp4) · [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · 48~60초, 1920 × 1080, 무음 H.264, 초당 20프레임
- [Himeji Castle Construction Workers](focus/crew.jpg) · [Kojach](https://commons.wikimedia.org/wiki/File:Himeji_Castle_Construction_Workers_(4060073031).jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · 1620 × 1080 JPEG

[교량 검사용 무손실 화면](ceiling-bridge-04.png)은 위 발췌 영상의 4.00초 지점(0부터 센 80번 프레임)입니다. 브라우저에서 영상을 읽은 색상값과 사전 계산에 사용한 값을 비교할 수 있습니다. [해시와 이용 조건](../outputs/ceiling-reference.json) · [검증 방법](../docs/ceiling.ko.md). 확대 화면, 상자, 색상 차이 강조는 모두 같은 자료에서 만들었습니다. 별도 장면으로 세지 않습니다. [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

캡처 안의 원저작물에는 위 조건이 적용됩니다. 에테리온이 화면 캡처에 추가한 부분의 이용 조건은 다음과 같습니다. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

- [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) — AGPL-3.0
- [RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) — Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
- [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/blob/v1.22.0/LICENSE) — MIT

모델 파일은 별도 다운로드합니다. 머리 검출·분류 모델의 출처 목록에는 동일조건변경허락 자료도 포함돼 있습니다. 저장소에는 학습 이미지와 가중치를 넣지 않았습니다.

<a id="incident"></a>

## 4채널 관제에서 사건이 감지된 장면 찾기

[화면 캡처](../docs/images/incident) · [4채널 관제에서 사건이 감지된 장면 찾기](../docs/incident.ko.md)

무음 발췌 영상에 검출 상자, 확대 화면, 자세 표시와 시간을 덧붙였습니다. 원본별 이용 조건이 유지됩니다. 이 캡처를 위해 새 원본 영상을 배포하지 않습니다.

| CH | 영상·제작자 | 조건 |
| --- | --- | --- |
| 01 | [Hämeensilta Bridge Construction Site](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · 48–60 s · Mikael Maffei / Sounds of Changes | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 02 | [Car fire in Parking Lot, WINDSOR](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · 0–8 s · Marius Nilsen | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 03 | [NewAsphaltToleBi](https://commons.wikimedia.org/wiki/File:NewAsphaltToleBi.ogv) · 2–10 s · Ds02006 | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) |
| 04 | GMDCSA-24 · [v2.0](https://zenodo.org/records/12921216) · [v2.1](https://zenodo.org/records/13354453) · Subject 2/Fall/13.mp4 · 0–8.9 s · Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo, Ibrahim A. Hameed | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

[Chrome](../research/capture-incident.cjs) · `channels` — CH 01–04 · `closeup` — CH 01 · `fire` — CH 02 · `phone` — CH 03

<a id="bands-credits"></a>

## 주차장 화면 일부를 인위적으로 가린 실험

Thierry Malon, Geoffrey Roman-Jimenez, Patrice Guyot, Sylvie Chambon, Vincent Charvillat, Alain Crouzil, André Péninon, Julien Pinquier, Florence Sèdes, Christine Sénac (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

배포처에서 얼굴과 번호판을 흐리게 처리한 영상을 사용했습니다. 시나리오 2의 F2C17과 F2C24에서 218초부터 220초까지 양끝을 포함해 초당 6장 간격으로 각각 13장을 뽑았습니다. 소리를 제외하고 768 × 432로 축소해 카메라마다 4 × 4 JPEG 한 장에 배열했습니다. 세 칸은 비웠습니다. 여섯 개의 가림띠는 브라우저가 그립니다. 캡처에는 발췌 화면과 자체 그래프가 들어 있습니다. 발췌·편집한 이미지는 CC BY 4.0입니다. 원저자가 이 실험을 보증한다는 의미는 없습니다.

[bands-17.jpg](bands-17.jpg) · [bands-24.jpg](bands-24.jpg) · [SHA-256](bands-assets.json) · [ToCaDa](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/)

<a id="offsets-credits"></a>

## MEVA 주차장 두 화면과 동작 시각

Multiview Extended Video with Activities (MEVA), Kitware Inc. and the Intelligence Advanced Research Projects Activity (IARPA) · [KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · [drops-123-r13](https://mevadata.org/transcoding-faq.html) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt)

[A · G340](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi) · [B · G424](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-06.17-00-06.school.G424.r13.avi) · [SHA-256](../outputs/offsets-media.json)

2018년 3월 7일 연출 영상입니다. A는 [31, 47)초에서 왼쪽 256, 위 0픽셀을 기준으로 896 × 384만 남겼고 B는 [23, 55)초에서 왼쪽 648, 위 140픽셀을 기준으로 560 × 240만 남겼습니다. 가까운 인물과 번호판이 있는 부분을 제외하고 음성 및 부가 정보를 제거한 뒤 30 fps H.264로 다시 인코딩했습니다. 그래프는 0.1초 사이에 밝깃값이 20 이상 바뀐 픽셀의 비율입니다. 첫 시점은 비교할 이전 프레임이 없습니다.

[동작 주석 분석](../docs/offsets.ko.md)은 같은 배포처의 공개 기록을 집계했습니다. 두 편집 영상은 탐색용 예시이고 주 비교에서는 제외했습니다. 코드와 모델의 이용 조건은 별도입니다.

[브라우저 캡처](../research/capture-offsets.cjs)는 이 편집본을 사용했습니다. `turn`은 재생과 화소 변화, `phone`은 모바일 폭, `direct`는 Chrome에서 두 모델을 직접 실행한 뒤 YOLO26s를 선택한 화면, `study`는 동작 기록을 집계한 화면입니다. 촬영 시각 표기와 차트, 검출 상자를 덧붙였습니다.

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) · [ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) · MIT · [Apache-2.0](../LICENSE)

<a id="tiles-credits"></a>

## MEVA · 원본과 주석

Multiview Extended Video with Activities (MEVA), Kitware Inc. and the Intelligence Advanced Research Projects Activity (IARPA) · [KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · [drops-123-r13](https://mevadata.org/transcoding-faq.html) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [KPF](https://gitlab.kitware.com/meva/meva-data-repo/-/tree/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware)

CPU 실험에 사용한 공개 영상 세 편에서 한 프레임씩 추출했습니다. 영상의 해당 프레임을 음성과 메타데이터 없이 무손실 PNG로 저장했습니다. 화면을 벗어난 주석을 자르고 중복 상자를 합친 뒤 원래 추적 번호를 제거했습니다. 데모는 주석과 검출 상자를 그리고 선택한 영역을 확대합니다. 차이를 설명하려고 실험 후에 고른 사례입니다.

확대 위치 실험에서도 같은 사진 세 장을 썼습니다. 캡처에는 잘라서 확대한 화면과 선택 구역, 예측, 정답 표시, 집계가 들어 있습니다. 이전 프레임에서는 구역별 밝기 요약만 사용합니다. 원본 영상이나 개인별 동선은 추가로 공개하지 않습니다. [카메라 실험](../docs/transfer.ko.md) · [예시 데이터](../outputs/zoom-transfer-examples.json) · [주차장 화면](../docs/images/transfer/camera.ko.jpg) · [통로 화면](../docs/images/transfer/run.ko.jpg)

- [G424 · 113 s · 3390](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-06.17-00-06.school.G424.r13.avi) · [PNG](tiles/g424.png)
- [G340 · 10 s · 300](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi) · [PNG](tiles/g340.png)
- [G423 · 207 s · 6210](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-09/10/2018-03-09.10-10-00.10-15-00.school.G423.r13.avi) · [PNG](tiles/g423.png)

[SHA-256 · KPF · ONNX](../research/tiles-plan.json) · [PNG · RGBA](../outputs/tiles-frames.json) · [SCAHI · Apache-2.0](../research/scahi-NOTICE.txt) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) · [ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) · MIT · [Apache-2.0](../LICENSE)

언어별 [Chrome 화면 7장](../docs/images/tiles) 중 frame·phone·score에는 G424, live에는 G340 장면을 넣었습니다. live는 브라우저에서 ONNX 모델을 직접 실행한 결과입니다. study·motion·audit은 집계 화면입니다. 주석과 상자를 포함한 화면 영역만 JPEG로 저장했습니다. 개인 파일과 웹캠 화면은 쓰지 않았습니다.

<!-- clocks -->
<a id="clock-credits"></a>

## 고정형 공사 현장 카메라와 화면 속 시계

Arman Keresh · [IITU Multi-Temporal Building Floor-Count Dataset, v1](https://data.mendeley.com/datasets/ww7rt2rnk6/1) · 2026-06-01 · [DOI 10.17632/ww7rt2rnk6.1](https://doi.org/10.17632/ww7rt2rnk6.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[영상](field/slab.mp4) · [미리보기](field/slab.jpg) · [시각과 해시](../outputs/site-excerpt.json) · [재현 코드](../research/site_excerpt.py). S09에서 움직이는 장면 한 구간을 더 발췌했습니다. 0부터 세어 374~623번 프레임으로, 시작 시각은 14.999초이고 25.026초 직전까지입니다. (550, 110)에서 960 × 540픽셀을 잘라내고 원본의 음성과 메타데이터를 제거한 뒤 H.264로 인코딩했습니다. 250프레임의 표시 간격은 그대로 유지했습니다. 미리보기는 발췌본의 212번 프레임입니다. 데모 캡처에는 추가 확대와 모델 출력이 포함될 수 있습니다. 이전에 확인한 현장이며 사건이나 안전 장비에 관한 정답 주석은 없습니다.

공개 영상 S04와 S09에서 디코딩 순번 0, 410, 661, 820의 화면을 골랐습니다. 왼쪽 392, 위 8픽셀 지점부터 1,440 × 864 영역을 잘라 960 × 576 JPEG 8장으로 줄였습니다. 사진의 시각을 초 단위로 읽었습니다. 화면 캡처에 시각 표시와 일부 영역 확대, 검출 결과가 포함됩니다. 소리와 전체 영상, 기기 식별자는 포함하지 않았습니다. 이미지와 코드, 모델의 이용 조건은 각각 다릅니다.

[파일별 해시](../research/site-clock-inputs.json) · [사진 해시](../outputs/site-stills.json) · [시각 분석](../docs/clocks.ko.md) · [화면 캡처 재현](../research/capture-clocks.cjs)
<!-- /clocks -->

## 영상과 물리 센서를 함께 기록한 실내 실험

Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang, Gang Wang. [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1), Figshare, 2026-03-28. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

`indoor/` 아래의 R03(면 로프), R15(드라이아이스), R22(폴리우레탄), R23(목재), R28(가습기), R33(시야가 가려진 폴리우레탄 실험)은 공개 자료에서 발췌했습니다. 각각 301프레임, 25 fps, 1280 × 720 크기의 무음 H.264 영상입니다. 가장자리 글자를 잘라내고 크기를 줄여 다시 인코딩했습니다. 미리보기는 각 영상의 두 번째 표본 프레임을 사용합니다. 카메라 관측값, 센서 구간별 중앙값, 그래프와 화면 캡처에도 같은 자료를 사용했습니다.

[원본 파일과 실험 구분](../research/indoor-sources.json) · [영상별 원본 시각과 변경 내역](../outputs/indoor-media.json) · [모델과 검증 범위](../docs/indoor.ko.md). 원본 전체와 개별 센서 CSV, 가중치는 포함하지 않습니다. 코드의 Apache-2.0 라이선스는 영상이나 모델에 적용되지 않습니다.

## 같은 창고의 합성 영상 두 버전

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · Warehouse_020 / Warehouse_021 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [원본 파일과 편집 내역](../research/warehouse-sources.json) · [실험 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/73d96a513b5acfdf4f388449f9c14e7c87165822/research/warehouse-plan.json)

`media/warehouse/`에는 020과 021의 같은 카메라를 좌우로 합친 8초 무음 MP4 세 편이 있습니다. 해상도는 1920 × 540, 초당 10프레임입니다. JPG는 나눠 보기용 미리보기입니다. 00·03·16번 카메라의 75·225번 프레임은 무손실 WebP 12장으로 저장했습니다. 확대와 상자 표시는 앱에서 처리합니다. 수치 자료에는 식별자를 뺀 2D 정답 상자를 사용했습니다. 두 버전은 같은 시간축을 공유하며 실사 시험 영상은 포함하지 않습니다.

AGPL-3.0 · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26n](https://huggingface.co/Younicorn/yolo26n-ONNX/tree/739a09c8295ae9bcfc52aba35b9452178de317d3) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4-S](../docs/detector-trial.ko.md) · [방법과 한계](../docs/warehouse.ko.md)

## 한 구역만 다시 탐지하기

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[브라우저 실험](../docs/zoom.ko.md)은 위에서 밝힌 020·021의 무손실 이미지 12장을 다시 사용합니다. [소개 카드](zoom-preview.jpg)와 [화면 캡처](../docs/images/zoom/scene.ko.jpg)는 화면을 확대·축소하고 예측 윤곽, 상자, 선택 구역과 점수를 표시한 것입니다. [예시 기록](../outputs/zoom-examples.json)에는 0.5초 전 화면에서 구한 6 × 6픽셀 블록의 밝기와 모델 출력이 들어 있습니다. 영상은 추가로 배포하지 않습니다.

프로젝트 코드는 Apache-2.0입니다. 별도로 받는 RF-DETR Seg Nano와 ONNX 변환본에는 Apache-2.0, YOLO26s에는 AGPL-3.0이 명시돼 있습니다. 외부 검출기 가중치는 배포본에 넣지 않습니다.

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5)

## 합성 창고 구역 선택 실험

NVIDIA · [평가 자료 네 쌍과 정답 상자](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train) · Warehouse_000–007 · MTMC_Tracking_2026 · CC BY 4.0 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

학습용 합성 장면 네 쌍의 모든 카메라에서 15개 시각을 추출했습니다. 식별자와 다른 범주는 제거하고 화면에 보이는 사람 상자의 끝 좌표를 변환했습니다. 움직임과 모델 예측을 계산하고 위치도를 다시 그린 뒤 화면을 캡처했습니다. 원본 영상과 내부 실행별 시간 기록, 검출기 가중치는 배포하지 않습니다. JSON과 위치도에 활용한 원본 정답 상자는 CC BY 4.0 저작자 표시를 유지합니다. 프로젝트 코드는 Apache-2.0이며 두 검출기의 이용 조건은 위와 같습니다.

[상자 기록](../outputs/zoom-proposals.json) · [입력 자료](../research/zoom-inputs.json) · [위치도](../docs/images/zoom/recount.ko.jpg)

## HARE · 연구용 집계만 공개

R. Rabbi, F. M. Siraj, U. M. Chaman, A. Noor, Z. Ahmed & A. N. Zereen (2026). [HARE](https://doi.org/10.5281/zenodo.24432867) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [표본과 제외 기준](../research/hare-plan.json)

제공자는 연구 목적 사용, 출처 표기, 참여자 신원 확인 금지를 요청했습니다. 원본 분할표에 있는 영상 87편에서 관측 주기와 가림 조건을 바꿔 두 모델로 자세를 추정하고 세 가지 규칙으로 판정했습니다. 원본 영상, 화면, 관절 좌표, 참여자 표기, 개별 판정은 배포하지 않습니다. 문서의 캡처는 직접 만든 집계 그래프입니다. [방법과 결과표](../docs/fall-transfer.ko.md)

## 어디를 확대할지 학습할 수 있을까요?

표와 위치도에는 000~007에서 얻은 주석과 좌표를 다시 사용했습니다. 브라우저 실행 캡처는 위의 별도 020·021 예시를 사용합니다. 두 검출기를 그대로 두고 합성 영상의 움직임 요약, 상자 수, 구역별 목표값으로 구역 선택 모델을 학습했습니다. 자체 학습한 평가용과 데모용 계수에는 Apache-2.0을 적용합니다.

[실험과 편집 내역](../docs/selector.ko.md) · [장면별 학습](../outputs/zoom-selector.json) · [데모용 학습](../outputs/zoom-weights.json) · [위치도](../docs/images/selector/compare.ko.jpg) · [브라우저 실행](../docs/images/selector/run.ko.jpg)

## 현장 영상 분석

15fps 무음 H.264 영상으로 1280 × 720으로 줄였습니다. 6초 지점을 표지로 쓰고 G423은 아래 8행을 검게 채운 뒤 축소했습니다. 그림에는 검출 결과를 덧그렸습니다. 모두 기존 연구에 사용한 원본입니다.

MEVA KF1 1.0 · Kitware Inc. / IARPA · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt)

- [G424](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-06.17-00-06.school.G424.r13.avi) · [93–103 s](watch/G424.mp4)
- [G423](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-09/10/2018-03-09.10-10-00.10-15-00.school.G423.r13.avi) · [160–170 s](watch/G423.mp4)
- [G340](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi) · [270–280 s](watch/G340.mp4)

[Hämeensilta Bridge Construction Site](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [32–42 s](watch/bridge.mp4)

[SHA-256](../outputs/watch.json)

## 로봇 작업과 재시도

[**사례별 원본, 분석 방법과 검증 결과**](../research/handling/README.md) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache 2.0](../LICENSE)

* **[REBOOT](https://nanayawoa.github.io/REBOOT/)** · Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou, Joseph Thekinen (2026) · [16mm-bar](https://huggingface.co/datasets/REBOOT26/16mm-bar_recovery_install) · [16mm-cylinder](https://huggingface.co/datasets/REBOOT26/16mm-cylinder_recovery_install). 손목과 위쪽 카메라의 영상을 소리 없이 발췌해 압축했습니다. 일부 지점의 깊이와 관절 기록, 모델 점수, 장면별 해설을 함께 표시했습니다. 프로젝트 사이트는 CC BY 4.0, 배포 페이지는 Apache 2.0을 명시해 두 조건을 모두 안내합니다. 프로젝트 소개와 체험 안내에 쓰인 손목 영상은 막대 실험 5번의 266번, 278번, 510번 프레임입니다. 노란 테두리는 AI가 분석한 범위입니다.
* **[A robot dataset of successful and failed placement executions](https://doi.org/10.5281/zenodo.4578539)** · Santosh Thoduka, Juergen Gall, Paul G. Plöger (2021) · CC BY 4.0 · [HSR](https://sthoduka.github.io/motion_anomaly_detection/) · [Camera](https://github.com/sthoduka/motion_anomaly_detection/blob/204d91e1ea0f7012e27400fb0842e44debc035f2/apps/robot_render/rgb_camera_calibration.txt). 책을 선반에 놓는 실험 영상에서 일부 구간을 발췌해 WebP로 변환했습니다. 깊이 측정값 일부와 장비 기록, 모델이 경보를 낸 구간도 보여 줍니다. 카메라 보정값은 연구팀의 공개 자료를 사용했습니다.
* **Amazon.com, Inc. – [ARMBench](https://www.armbench.com/)** · CC BY 4.0 · [Defect video](https://huggingface.co/datasets/amazon/armbench-defect-video) · [Stow success](https://huggingface.co/datasets/amazon/armbench-stow-success-prediction) · [Blade insertion](https://huggingface.co/datasets/amazon/armbench-blade-insertion-affordance). 포장 검사 영상은 일부 구간을 확대해 이동 방향과 원본에 표시된 시점을 덧붙였습니다. 창고 적재 사례는 사진과 과거 기록으로 계산한 점검 순위를 보여 줍니다. 로봇 경로 사례에는 왜곡을 보정한 사진과 깊이 측정값, 반올림한 로봇팔과 밀판의 위치를 사용했습니다. 세 자료의 작업 기록은 각각 다릅니다. [Chaitanya Mitash et al. (2023)](https://arxiv.org/abs/2303.16382) · [Nicolas Hudson et al. (2025)](https://arxiv.org/abs/2505.04572).

## USB-A · 에피소드 0

Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou, Joseph Thekinen · [REBOOT](https://nanayawoa.github.io/REBOOT/) (2026) · [USB-A_recovery_install](https://huggingface.co/datasets/REBOOT26/USB-A_recovery_install/tree/cfa3498a3982eb24554e88e77140247871eee3eb)

에피소드 0의 두 구간에서 손목 영상, 작업대 영상 일부, 깊이와 관절 기록을 골랐습니다. 색 영상을 다시 압축하고 깊이 표본을 추출해 시점을 맞췄습니다. 가운데 선과 픽셀 차이는 추가 분석입니다.

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache 2.0](../LICENSE) · [connector.py](../research/handling/connector.py) · [usb-pair.bin](industry/usb-pair.bin) · [usb-pair.jpg](industry/usb-pair.jpg) · [USB](../docs/images/usb.ko.jpg)

## AddArt Billboards · Rennes

광고판 영상에 추적 결과와 가상의 기둥을 표시한 화면 · [AddArt Billboards](https://huggingface.co/datasets/vogloblinsky/addart-billboards/tree/5ed4324ced2fe163fcf9a11c7b9ffba2e5b982e7) · © Vincent Ogloblinsky · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[IMG_2426 · IMG_2428 · IMG_9928](../research/signs/README.md) · [WebP](../research/signs/frames/) · [JPEG](previews/signs-preview.jpg)

## 카메라 시야 분석

[NavWareSet](previews/field-corner.jpg) · [두 카메라 영상](previews/field-corner.mp4) · [시카고](previews/field-chicago.jpg) · [시부야](previews/field-tokyo.jpg) · [탈린공대](previews/field-campus.jpg) · [로잔](previews/field-market.jpg) · [프리크](previews/field-frick.jpg) · [주차장](previews/field-parking.jpg) · [송도](previews/field-songdo.jpg) · [실내 드론](previews/field-flight.jpg)

Fonod et al., [Songdo Traffic v3](https://doi.org/10.5281/zenodo.24528900) · Rosner et al., [Multimodal dataset for indoor 3D drone tracking](https://doi.org/10.1038/s41597-025-04521-y), *Scientific Data* **12**, 257 (2025) · [DPJAIT](https://doi.org/10.5281/zenodo.14748573) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [3D + RGB](../field-view/SOURCES.md#songdo-junction)

촬영본을 축소하고 같은 시각의 3D 모델과 나란히 배치했습니다. NavWareSet과 탈린공대 자료는 CC BY 4.0, 시카고와 시부야 영상은 CC BY-SA 4.0을 따릅니다. [원본, 편집 내역과 지도 출처](../field-view/SOURCES.md)를 확인해 주세요.

[버스 정류장](previews/field-depot.jpg) · [MEVA, Kitware, Inc. & IARPA](../field-view/SOURCES.md#mutc-bus-shelter) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[옥상 카메라](previews/field-sion.jpg) · [Gilbert Maître, PTZcalDB](https://doi.org/10.23728/b2share.1474166f2e024413a181089253d58a83) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [©swisstopo](../field-view/SOURCES.md#sion-rooftop)

[로비 횡단](previews/field-atrium.jpg) · [TBDLab Admin, CMU · Set 2](https://doi.org/10.1184/R1/25745987.v3) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [3D](../field-view/SOURCES.md#atrium-crossing)

[횡단보도의 배송 로봇](previews/field-tallinn.jpg) · [Sillerkiil · Tallinn 2022 · adapted](../field-view/SOURCES.md#tallinn-crossing) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [Republic of Estonia Land and Spatial Development Board · Orthophotos & elevation data 2022](https://geoportaal.maaruum.ee/opendata-licence).

[물류창고의 사각지대](previews/field-warehouse.jpg) · [Awasthi et al. · THUIL · MD21 · adapted](../field-view/SOURCES.md#an-indoor-drone-and-a-worker) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[광각·줌·열화상으로 본 주차장](previews/field-lenses.jpg) · [Vasileiadis, Savva & Kyrkou · KIOS · Waypoint 2 · adapted](../field-view/SOURCES.md#three-lenses-on-a-drone) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[JB3D · Dortmund](previews/field-plaza.jpg) · [Hermann et al. · 2026 · adapted](../field-view/SOURCES.md#dortmund-entrance-plaza) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[차량 카메라와 라이다를 활용한 장면 재구성 및 화풍 변환](previews/field-drive.jpg) · [두 화풍으로 본 같은 거리](previews/field-styles-drive.jpg) · [Rupert Polley et al. · FZI Forschungszentrum Informatik · FZI-AURA 1.0.3](../field-view/SOURCES.md#a-car-with-eight-cameras) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
