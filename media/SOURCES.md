# Media and model credits

[English](SOURCES.md) · [한국어](SOURCES.ko.md) · [日本語](SOURCES.ja.md)

## Demo previews

The [start page](https://vision.atrn.ai/) uses silent excerpts and crops of the browser views. Each image and clip retains its source terms. The camera view in the upper left of the board replay is synchronized to the 3D reconstruction.

- **Hands and bodies.** [Humanola, Egocentric Hand-Pose Dataset](https://huggingface.co/datasets/humanola-inc/egocentric-sample/tree/3c6e782911b4e82a56b288f6830d3a43bdb85d49) · episodes 2, 4 and 5 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The crossing uses pose estimates from [Luke Burrage, Combat juggling Berlin 2011](https://commons.wikimedia.org/wiki/File:Combat_juggling_Berlin-2011.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). [Frame ranges and terms](../docs/motion-stage.md#recording-credits-and-terms).
- **Robots.** [Paddy Data](industry/README.md) · episode 2, front view of the lift and a wrist frame of the handoff · CC BY 4.0. The part image uses the wrist view from the REBOOT bar trial `roll`, source frame 408. The REBOOT and synthetic warehouse credits below apply. The link previews `docs/images/handling-card.jpg` (REBOOT) and `docs/images/industry-card.jpg` (Paddy Data) are crops of their pages under the same terms.
- **Model comparison and monitoring.** The Mdina crop includes detection overlays on a recording by Frank Vincentz · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The four-view still uses the [four incident recordings](#incident) and keeps each panel’s original terms. The hard-hat crop uses Hämeensilta by Mikael Maffei / Sounds of Changes · CC BY 3.0. The parking crop is from MEVA KF1 camera G340, Kitware Inc. / IARPA · CC BY 4.0.

[Robot recordings](industry/README.md) include eight silent 15 fps atlases, paired bin crops and change masks, depth grids, calibrated arm trajectories, wrist signals and three replay screenshots. [Paddy Data · RGB-D](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full) · [Paddy Data · RGB](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Unless a section specifies a different format, we transcoded short excerpts to silent H.264 MP4 at 960 × 540 and 20 FPS. JPEG previews use the two-second frame except where noted. Detection boxes, scores, and pose coordinates are derived separately. Original media retain their stated licenses. No affiliation or endorsement is implied.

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

New excerpts, resized previews and screenshots retain their respective media terms. The night and junction video adaptations and previews are CC BY-SA 4.0. The burn poster is taken at 4.8 s. Labels are model outputs. No violation is alleged. [SHA-256](field-manifest.json)

Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo and Ibrahim A. Hameed, [GMDCSA-24: A dataset for human fall detection in videos](https://doi.org/10.1016/j.dib.2024.110892), Data in Brief, 2024. [Source tree](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/tree/d3edb5d8d5c1d047270c11139396796469d08fbc). The actor is demonstrating everyday activity and simulated falls. No workplace safety violation is alleged.

## Weights and code

- Browser pose · 브라우저 자세 · ブラウザ姿勢 — [mobilint/YOLO11n-pose](https://huggingface.co/mobilint/YOLO11n-pose), AGPL-3.0 model card. [Versions / 버전 / バージョン](../browser-models.json). [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.22.0, MIT.

- [haroonx02/construction-ppe-yolo11n](https://huggingface.co/haroonx02/construction-ppe-yolo11n), model card AGPL-3.0, classes 0 and 2.
- [webnn/yolo11n](https://huggingface.co/webnn/yolo11n), model card AGPL-3.0, COCO classes 2, 3, 5 and 7.
- [sumit96verma/fire_detection](https://huggingface.co/sumit96verma/fire_detection), model card MIT, class 0. Upstream training provenance is limited.
- [rtmlib](https://github.com/Tau-J/rtmlib) code Apache-2.0, RTMPose-s and YOLOX-tiny weights downloaded via rtmlib. [Checkpoint hashes](../research/experiment-v02.md).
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

[sit.json · masked.json](../research/review.md) — GMDCSA-24 v2.0, CC BY 4.0.

## Phase 4 · Model comparison

Two excerpts from one source. Muted, resized and transcoded, with previews at 1 s and an annotated screenshot. These adaptations remain CC BY-SA 4.0. Weights are downloaded separately and checked against pinned hashes. COCO photos are local evaluation inputs only.

- Basile Morin · [Shibuya Crossing, Tokyo, Japan (video)](https://commons.wikimedia.org/wiki/File:Shibuya_Crossing,_Tokyo,_Japan_%28video%29.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · crowd 0–12 s, crossing 54.5–58.5 s · MP4, JPG, docs/images/duel.png
- [YOLO26n ONNX](https://huggingface.co/Younicorn/yolo26n-ONNX) · [YOLO26s Construction PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe) · AGPL-3.0 · [SHA-256](../browser-models.json)
- [COCO val2017](https://cocodataset.org/#termsofuse) · [merve/coco](https://huggingface.co/datasets/merve/coco/tree/9e50abcdc1361852f34841af4939cbcd2d37c92f) · [IDs + SHA-256](../outputs/vehicle-pairs.json)

## Phase 5 · Field tracking

We excerpted, resized and muted the sources. The works adaptation, previews and annotated screenshot are freely available under CC BY-SA 4.0. Keep the original attribution, changes and same license when sharing. No warranty or endorsement. The paired sample is a side-by-side composite of two clips of one participant.

- works · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 19](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · 0–8 s · MP4, JPG, docs/images/field-tracks.png · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- hall · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · 9–17 s · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- parking · Supercircuits · [BLK-HDPTZ12](https://commons.wikimedia.org/wiki/File:BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm) · 8–14 s · Wikimedia Commons PD-automated
- paired · Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · fall + pickup · 0–5.85 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [YOLO26n Pose ONNX](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) · AGPL-3.0 · [SHA-256](../browser-models.json)

## Phases 6–12 · Validation lab

- [Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [40 MP4 → SHA-256 + 5 Hz pose classification](../outputs/locked.json)
- [SigLIP B/16 224](https://huggingface.co/google/siglip-base-patch16-224/tree/7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed) · Apache-2.0 · [16 JPG → 8 × Recall@5](../outputs/retrieval.json)
- [SmolVLM 256M Instruct](https://huggingface.co/HuggingFaceTB/SmolVLM-256M-Instruct/tree/d039ab0d4b9311b617e8ffec1d06c8464364aeb3) · Apache-2.0 · [16 JPG → 16 captions](../outputs/captions.json)

## 13–20 · Research workspace

The overview screenshot contains a resized video frame with detection overlays. The range screenshot shows station footage. Retain attribution and share-alike terms for the construction footage and its adaptations. COCO evaluation photographs and external model weights are not distributed.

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

Muted excerpts, scaled to 960×540 at 20 fps with preview stills and a dashboard screenshot. Each excerpt and its still retain their source license. The composite screenshot is offered under CC BY-SA 4.0.

- deck.mp4 · deck.jpg · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 13.webm](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_13.webm) · 1–10 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- rig.mp4 · rig.jpg · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 21.webm](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_21.webm) · 270–279 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- puri.mp4 · puri.jpg · © Government of Odisha · [Two Wheeler Parking at Puri for Suna Besha in 2023.webm](https://commons.wikimedia.org/wiki/File:Two_Wheeler_Parking_at_Puri_for_Suna_Besha_in_2023.webm) · 4–13 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- gate.mp4 · gate.jpg · © Sounds of Changes · [Parking space in Ljubljana.webm](https://commons.wikimedia.org/wiki/File:Parking_space_in_Ljubljana.webm) · 2–11 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- [docs/images/dispatch.png](../docs/images/dispatch.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SHA-256](dispatch.json)

## Scenes

Each excerpt was muted, resized to fit 960×540 and converted to 20 fps. Thumbnails and gallery screenshots use frames from these clips. Each clip and thumbnail retains its original license. Gallery screenshots are licensed under CC BY-SA 4.0.

- roof.mp4 · roof.jpg · © Local Black Biz · [House on fire in Lithonia GA 9-25-2017.webm](https://commons.wikimedia.org/wiki/File:House_on_fire_in_Lithonia_GA_9-25-2017.webm) · 16–25 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- facade.mp4 · facade.jpg · © Local Black Biz · [House on fire in Lithonia GA 9-25-2017.webm](https://commons.wikimedia.org/wiki/File:House_on_fire_in_Lithonia_GA_9-25-2017.webm) · 248–257 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- crane.mp4 · crane.jpg · © Acabashi · [Building construction crane Moira Close Broadwater Farm Haringey 2025 92.webm](https://commons.wikimedia.org/wiki/File:Building_construction_crane_Moira_Close_Broadwater_Farm_Haringey_2025_92.webm) · 91–100 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- platform.mp4 · platform.jpg · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 13.webm](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_13.webm) · 209–218 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- forward.mp4 · forward.jpg · © Alam et al. · [Subject 2/Fall/17.mp4](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/Subject%202/Fall/17.mp4) · 0–6.5 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- backward.mp4 · backward.jpg · © Alam et al. · [Subject 2/Fall/13.mp4](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/Subject%202/Fall/13.mp4) · 0–8.9 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- seated.mp4 · seated.jpg · © Alam et al. · [Subject 4/Fall/15.mp4](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/Subject%204/Fall/15.mp4) · 0–4.85 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [SHA-256](scenes.json) · [docs/images/scenes.png](../docs/images/scenes.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Gap TCN · CC BY 4.0

The bundled [gap-head.json](../gap-head.json) contains the project’s temporal coefficients trained on derived poses from subject 1. Credit Alam et al. for the source videos. External detector weights are downloaded separately. [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [ONNX → JSON](../research/export_gap.py)

## Mixed

[Mixed](../docs/images/mixed.png) · © Local Black Biz (CC BY 3.0) · Acabashi (CC BY-SA 4.0) · Alam et al. (CC BY 4.0) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [roof / facade / crane / forward](../media/scenes.json) · 4 × 960×540 → UI + overlays.

The smoke model card lists MIT and a YOLOv8 base. Review upstream terms before redistribution. No third-party detector weights are included. The new temporal coefficients are trained on poses from subjects 1–3 and shared under CC BY 4.0. External synthetic images are not bundled.

- [Smoke](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke/tree/343990e42d99a5d27e9f35fc7c80880dc5f43f45) · [SHA-256](../browser-models.json)
- [TCN 48](../expanded-head.json) · [Alam et al. GMDCSA-24 v2.0](https://zenodo.org/records/12921216) → YOLO26n Pose → TCN · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Simuletic · 80 synthetic stills](https://huggingface.co/datasets/Simuletic/fall-detection-dataset/tree/90eb96768c2ffdee1f531ad194b272a9aee6a10a) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Industrial

Muted eight-second excerpts resized to 960×540 at 20 fps, with padding as needed. The head points were annotated manually. The screenshot combines the three excerpts with a staged GMDCSA-24 fall and live overlays. Each adapted video and preview retains the listed license. The screenshot is shared under CC BY-SA 4.0. The vision encoder downloads separately. The repository includes five derived text vectors, not external model weights.

- [warehouse](https://commons.wikimedia.org/wiki/File:Smoke_from_a_warehouse_fire_in_Changsha,_Hunan,_China_2021060501.webm) · © Huangdan2060 · 7–15 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)
- [mdina](https://commons.wikimedia.org/wiki/File:Malta_-_Mdina_-_Lorenzo_Calleja_ditch_-_Il-Foss_tal-Imdina_(construction)_02_(1)_ies.webm) · © Frank Vincentz · 54–62 s · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- [antenna](https://commons.wikimedia.org/wiki/File:Fitting_cellular_network_mobile_phone_antenna_mounts.webm) · © Acabashi · 94–102 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [forward](https://zenodo.org/records/12921216) · Alam et al. · CC BY 4.0
- [visual.png](../docs/images/visual.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SHA-256](industrial.json)
- [Google SigLIP B/16](https://huggingface.co/google/siglip-base-patch16-224/tree/7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed) · Apache-2.0 · [5 prompts → vectors](../research/visual_prompts.py)
- [Xenova ONNX](https://huggingface.co/Xenova/siglip-base-patch16-224/tree/4649052661e53c7000355844105f8a1792088239) · [SHA-256](../browser-models.json)

## Roads and parking

Muted excerpts and thumbnails. Each adaptation retains the indicated terms. 960×540 · 20 fps · [SHA-256](roads.json)

- [garage](https://commons.wikimedia.org/wiki/File:Two_level_parking_operation,_Central_mall,_Bellandur,_Bangalore.ogv) · Rameshng · 14–22 s · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- [paver](https://commons.wikimedia.org/wiki/File:Las_Vegas,_Nevada_-_Paving_the_road_with_asphalt,_Weiler_E2850B.webm) · Alexis Jazz · 19–27 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0)
- [tipper](https://commons.wikimedia.org/wiki/File:NewAsphaltToleBi.ogv) · Ds02006 · 2–10 s · [Public domain](https://creativecommons.org/publicdomain/mark/1.0/)
- [asphalt](https://commons.wikimedia.org/wiki/File:Asphalt_Paving_Soundscape.webm) · Antti Makkonen · Sounds of Changes · 59–67 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)

<a id="fire-distance"></a>

## Distant fires

Muted excerpts and thumbnails · 960×540 · 20 fps · [SHA-256](fire-distance.json)

- [windsor](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · © Marius Nilsen · 0–8 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)
- [grozny](https://commons.wikimedia.org/wiki/File:Grozny_Publishing_House_on_fire.webm) · © Media News · 3–11 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)

<a id="trials"></a>

## Explore three offline studies

Project code uses Apache-2.0. We distribute aggregate results and derived model coefficients. The new source videos, COCO images and third-party detector weights are excluded.

- [YOLO26s · qtpose](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) · [SHA-256](../browser-models.json)
- [CAUCAFall v5](https://doi.org/10.17632/7w7fccy7ky.5) · Jose Camilo Eraso, Elena Muñoz, Mariela Muñoz, Jesus Pinto · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Kaggle](https://www.kaggle.com/datasets/thanhtung09t2/caucafall) · [SHA-256](../research/cauca5.json) · 5 Hz
- [khoadole · CAUCAFall v4](https://huggingface.co/datasets/khoadole/CAUCAFall-17-keypoints/tree/cd6b0673817d8ca3fec7d805fd1a08ab4656c5da) · Apache-2.0 (CSV) · [Eraso et al.](https://doi.org/10.17632/7w7fccy7ky.4) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [5 Hz / trajectoryModel](../outputs/temporal-trial.json)
- [COCO 2017](https://cocodataset.org/#termsofuse) · Lin et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [300 IDs](../outputs/scale-trial.json)

<a id="guide-visuals"></a>

## Guide screenshots and plots

The [guide gallery](../docs/images/guide) contains actual Chrome screenshots. Each name also has a Korean and a Japanese version. The screenshots document the interface and its outputs. Source footage was excerpted, muted, resized and transcoded. The interface adds boxes, labels and controls. The monitor views use the four CC BY 3.0 works below, with inference running in the browser. Keep the attribution and linked terms when reusing them.

| View | Original and creator | Excerpt | Source terms |
|---|---|---:|---|
| frame · mobile · compare | [tipper](https://commons.wikimedia.org/wiki/File:NewAsphaltToleBi.ogv) · Ds02006 | 2–10 s | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) |
| monitor · CH 01 | [windsor](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · Marius Nilsen | 0–8 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| monitor · CH 02 | [grozny](https://commons.wikimedia.org/wiki/File:Grozny_Publishing_House_on_fire.webm) · Media News | 3–11 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| monitor · CH 03 | [warehouse](https://commons.wikimedia.org/wiki/File:Smoke_from_a_warehouse_fire_in_Changsha,_Hunan,_China_2021060501.webm) · Huangdan2060 | 7–15 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| monitor · CH 04 | [roof](https://commons.wikimedia.org/wiki/File:House_on_fire_in_Lithonia_GA_9-25-2017.webm) · Local Black Biz | 16–25 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |

The recall and quality screens show aggregate results. The input and aspect screenshots show the [paired browser runs](../outputs/browser-inputs.json) and [counts by frame shape](../outputs/browser-aspects.json). The four SVGs are original project illustrations generated from [the truck annotations](../outputs/truck-reference.json), [predictions](../outputs/home-compare.json), [development timings](../outputs/detector-trial.json), [held-out counts](../outputs/detector-holdout.json) and [controlled changes](../outputs/detector-stress.json). No COCO photographs or third-party model weights are included in this set. Code and charts are covered by the project license. Third-party media retain their own terms.

To reproduce the screenshots, use Chrome, Node.js and playwright-core 1.66.0. Serve the public demo on port 8787 and the prepared offline all or study profile on 8788 in separate terminals. The capture script uses only public samples, waits for actual worker output on four channels, and sizes each viewport to the rendered content. Event counts, timings and frame positions can vary. It writes to a temporary directory here.

~~~sh
node research/capture-guide.cjs http://127.0.0.1:8787/ http://127.0.0.1:8788/ work/guide-check
python3 research/render_guide.py --check
~~~

[Model and data notes](../docs/detector-trial.md) · [Playwright](../research/capture-guide.cjs) · [SVG](../research/render_guide.py) · [SHA-256](../docs/images/guide/sha256.txt)

<a id="distance"></a>

## Distant views

These four silent excerpts are displayed at 960×540, 20 fps. Starts are inclusive. The poster number is zero-based in the excerpt. We kept the whole view and corrected the airport file’s non-square pixels for display. No labels confirm protective equipment use or an incident.

| Clip | Author and original | Excerpt in seconds | Poster frame | Terms for excerpt and preview |
|---|---|---:|---:|---|
| [docks](docks.mp4) | domdomegg · [Amazon warehouse BHX4 loading docks 1](https://commons.wikimedia.org/wiki/File:Amazon_warehouse_BHX4_loading_docks_1.webm) | 4–12 | [101](docks.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [railcrew](railcrew.mp4) | ŠJů, Wikimedia Commons · [Bubeneč, zastávka Praha-Podbaba, kolejový jeřáb EDK 750](https://commons.wikimedia.org/wiki/File:Bubene%C4%8D,_zast%C3%A1vka_Praha-Podbaba,_kolejov%C3%BD_je%C5%99%C3%A1b_EDK_750.webm) | 57–65 | [100](railcrew.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [passage](passage.mp4) | Frank Vincentz · [Frankfurt aM - airport - tunnel (1) 02 ies](https://commons.wikimedia.org/wiki/File:Frankfurt_aM_-_airport_-_tunnel_(1)_02_ies.ogv) | 2–10 | [89](passage.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [aerial](aerial.mp4) | Lukas Sevcik · [Sc3_Parking lot.mp4](https://zenodo.org/records/10663664) | 1–9 | [88](aerial.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

For the walkway we chose the CC BY-SA 3.0 option. The excerpt and its preview remain under those terms. The [catalogue screenshot](../docs/images/cadence/distance.jpg) incorporates all four resized frames with captions and is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Sc3 comes from Lukas Sevcik, [UHD database focus on smart cities and smart transport](https://doi.org/10.5281/zenodo.10663664), 15 February 2024. The [acquisition paper](https://www.mdpi.com/2079-9292/13/5/904) describes a drone holding its position. We leave the exact site unassigned.

To reproduce the cuts with local originals named by the [ledger](provenance.json), run the following from the project root. We used FFmpeg 8.1.1. Encoders can differ across builds.

```sh
python3 research/extract_distance.py /path/to/originals /path/to/new-directory
```

<a id="fall-review-examples"></a>

## Fall review · six public excerpts

Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo, Ibrahim A. Hameed · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) + [v2.1](https://zenodo.org/records/13354453) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The six alert-pose PNG sheets and [decision timelines](../outputs/alert-playback.json) use the v2.0 videos and v2.1 annotations credited above. We sampled the distributed, silent 960×540 files at 5 Hz, drew the limbs without facial features, simulated missing joints and reduced sampling, and computed both decisions on the same input. No additional recordings or pose model weights are bundled.

The [desktop and mobile screenshots](../docs/images/fall-review) show the distributed backward-fall excerpt at 3.80 s with a face-free joint overlay and decision timelines. The separate analysis screenshots show aggregate results. These [browser captures](../research/capture-fall-review.cjs) retain the GMDCSA-24 credits and CC BY 4.0 terms above. [Methods and limits](../docs/fall-review.md).

<!-- field-pair -->
<a id="field-pair-credits"></a>

## Two cameras and nine worksite scenes

Thierry Malon, Geoffrey Roman-Jimenez, Patrice Guyot, Sylvie Chambon, Vincent Charvillat, Alain Crouzil, André Péninon, Julien Pinquier, Florence Sèdes, Christine Sénac (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The archive notes report face and plate blurring. The [authors describe the recording and permissions](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/). Our CC BY 4.0 adaptation uses 15 stills per camera, one per second, from scenario 2, views F2C17 and F2C24. We omitted audio, resized to 960 × 540 and recompressed as two 3 × 5 JPEG sheets. The screenshots include these previews and our graphics. No original video, individual coordinates, filenames from a user’s device or model weights are served.

[F2C17](campus-17.jpg) · [F2C24](campus-24.jpg) · [Explore both cameras](../docs/two-views.md)

Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

We derived the scene register, counts, result tables, charts and corresponding screenshots from the workbook and person annotations and share these adaptations under CC BY-SA 4.0. The source photographs, workbook, label coordinates and classifier weights stay out of the public bundle. The workbook is never used as personal ground truth.

[Explore nine scenes](../docs/site-trial.md) · [Source audit](../research/site-labels.md)

The project code uses [Apache-2.0](../LICENSE). The linked YOLO model cards identify AGPL-3.0. RT-DETRv4 code is Apache-2.0. Check the checkpoint and export terms separately. No model file is included in this repository or demo archive.

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/blob/ca72a12b15efcbcac31b5f4664f7bd9771914459/README.md) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/blob/c96a0853f101d74fee5f253b62922b0f38cf86d0/README.md)
<!-- /field-pair -->

<a id="focus"></a>

## Hard hat close-up

[Open the bridge at 9 s](https://vision.atrn.ai/focus.html?lang=en&sample=bridge&at=9&slot=1) · [Method, limits and reproduction](../docs/focus.md) · [SHA-256](focus-sources.json)

The three samples below are separate from the research datasets. Both photos were resized, re-encoded and stripped of metadata. All three have new thumbnails. The demo and captures add crops, boxes and status indicators. The bridge clip uses the reviewed YouTube CC BY 3.0 grant on Commons. The description also mentions CC BY 4.0.

- [I-69 Construction Indiana](focus/road.jpg) · [ITB495](https://commons.wikimedia.org/wiki/File:I-69_Construction_Indiana_-_53263467569.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · 1800 × 1080 JPEG
- [Hämeensilta Bridge Construction Site](focus/bridge.mp4) · [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · 48–60 s, 1920 × 1080, silent H.264 at 20 fps
- [Himeji Castle Construction Workers](focus/crew.jpg) · [Kojach](https://commons.wikimedia.org/wiki/File:Himeji_Castle_Construction_Workers_(4060073031).jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · 1620 × 1080 JPEG

The [lossless bridge test frame](ceiling-bridge-04.png) is frame 80 (4.00 s) of this same credited excerpt. The browser can compare its decoded RGB values with the saved CPU input. See the [hashes and license](../outputs/ceiling-reference.json) and [method](../docs/ceiling.md). Crops, boxes and magnified color differences illustrate the same input. This derivative adds no independent scene. [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

The source terms above still apply to the material in the captures. Aetherion releases its own additions to these captures under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) — AGPL-3.0
- [RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) — Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
- [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/blob/v1.22.0/LICENSE) — MIT

Model files are fetched separately. The head model’s attribution file also lists training images under share-alike terms. No training images or weights are packaged here.

<a id="incident"></a>

## Follow an event back to its frame

[Screenshots](../docs/images/incident) · [Follow an event back to its frame](../docs/incident.md)

Silent excerpts with boxes, close-ups, pose overlays and timing labels. Each source keeps its own license. No new footage is distributed with these screenshots.

| CH | Clip and author | Terms |
| --- | --- | --- |
| 01 | [Hämeensilta Bridge Construction Site](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · 48–60 s · Mikael Maffei / Sounds of Changes | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 02 | [Car fire in Parking Lot, WINDSOR](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · 0–8 s · Marius Nilsen | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 03 | [NewAsphaltToleBi](https://commons.wikimedia.org/wiki/File:NewAsphaltToleBi.ogv) · 2–10 s · Ds02006 | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) |
| 04 | GMDCSA-24 · [v2.0](https://zenodo.org/records/12921216) · [v2.1](https://zenodo.org/records/13354453) · Subject 2/Fall/13.mp4 · 0–8.9 s · Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo, Ibrahim A. Hameed | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

[Chrome](../research/capture-incident.cjs) · `channels` — CH 01–04 · `closeup` — CH 01 · `fire` — CH 02 · `phone` — CH 03

<a id="bands-credits"></a>

## Parking scene with a synthetic mask

Thierry Malon, Geoffrey Roman-Jimenez, Patrice Guyot, Sylvie Chambon, Vincent Charvillat, Alain Crouzil, André Péninon, Julien Pinquier, Florence Sèdes, Christine Sénac (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The publisher reports that faces and plates were blurred. We kept that processing and took 13 frames from each of F2C17 and F2C24, scenario 2, from 218 to 220 seconds inclusive at 6 Hz. We removed audio, reduced each frame to 768 × 432 and encoded each view as a 4 × 4 JPEG sheet, leaving three cells unused. The viewer draws the six artificial strips. The browser screenshots contain excerpts and our charts. The excerpts and adaptations retain CC BY 4.0. No endorsement is implied.

[bands-17.jpg](bands-17.jpg) · [bands-24.jpg](bands-24.jpg) · [SHA-256](bands-assets.json) · [ToCaDa](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/)

<a id="offsets-credits"></a>

## Two MEVA parking views and activity times

Multiview Extended Video with Activities (MEVA), Kitware Inc. and the Intelligence Advanced Research Projects Activity (IARPA) · [KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · [drops-123-r13](https://mevadata.org/transcoding-faq.html) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt)

[A · G340](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi) · [B · G424](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-06.17-00-06.school.G424.r13.avi) · [SHA-256](../outputs/offsets-media.json)

Staged recordings from 7 March 2018. We selected [31, 47) seconds of A and cropped 896 × 384 at (256, 0). For B we took [23, 55) seconds and cropped 560 × 240 at (648, 140). We excluded close views of people and plates, removed audio and metadata, then re-encoded as 30 fps H.264. The chart measures the fraction of pixels whose luma changed by at least 20 in 100 ms. The first sample has no prior frame.

[The clock study](../docs/offsets.md) aggregates activity labels released by the same project. The two examples belong to the exploratory group, outside the primary comparison. Separate terms apply to code and model weights.

[Browser captures](../research/capture-offsets.cjs) use these excerpts. `turn` shows playback and pixel changes. `phone` uses a mobile viewport. `direct` shows the YOLO26s overlay after running both models in Chrome. `study` shows aggregate action labels. We added elapsed times, charts and detector overlays.

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) · [ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) · MIT · [Apache-2.0](../LICENSE)

<a id="tiles-credits"></a>

## MEVA · Original and annotated frames

Multiview Extended Video with Activities (MEVA), Kitware Inc. and the Intelligence Advanced Research Projects Activity (IARPA) · [KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · [drops-123-r13](https://mevadata.org/transcoding-faq.html) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [KPF](https://gitlab.kitware.com/meva/meva-data-repo/-/tree/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware)

The three views are drawn from the same licensed material as the CPU comparison. Each is one decoded frame saved as lossless PNG, with no audio or image metadata. Boxes were clipped, exact duplicates merged, and annotation keys removed. The interactive interface adds labels, inference boxes and a zoom view. The examples were chosen to illustrate differences after the measurements.

The region selection study reuses the same three stills. The screenshots include cropped and enlarged views, estimated regions, predictions, label overlays and counts. Earlier frames contribute only block brightness summaries. The study adds no source video or individual tracks. [Camera study](../docs/transfer.md) · [Example data](../outputs/zoom-transfer-examples.json) · [Parking view](../docs/images/transfer/camera.jpg) · [Passage view](../docs/images/transfer/run.jpg)

- [G424 · 113 s · 3390](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-06.17-00-06.school.G424.r13.avi) · [PNG](tiles/g424.png)
- [G340 · 10 s · 300](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi) · [PNG](tiles/g340.png)
- [G423 · 207 s · 6210](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-09/10/2018-03-09.10-10-00.10-15-00.school.G423.r13.avi) · [PNG](tiles/g423.png)

[SHA-256 · KPF · ONNX](../research/tiles-plan.json) · [PNG · RGBA](../outputs/tiles-frames.json) · [SCAHI · Apache-2.0](../research/scahi-NOTICE.txt) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) · [ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) · MIT · [Apache-2.0](../LICENSE)

The seven [Chrome captures](../docs/images/tiles) per language show the interface and counts. Frame, phone and score use G424. Live uses G340 after one local ONNX run. Study, motion and audit show aggregates. JPEG crops include labels and overlays. No personal input or camera feed appears in these captures.

<!-- clocks -->
<a id="clock-credits"></a>

## Fixed construction camera and time displays

Arman Keresh · [IITU Multi-Temporal Building Floor-Count Dataset, v1](https://data.mendeley.com/datasets/ww7rt2rnk6/1) · 2026-06-01 · [DOI 10.17632/ww7rt2rnk6.1](https://doi.org/10.17632/ww7rt2rnk6.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[Video](field/slab.mp4) · [Poster](field/slab.jpg) · [Timing and hashes](../outputs/site-excerpt.json) · [Reproduction](../research/site_excerpt.py). One additional moving excerpt from S09. Frames 374–623 inclusive (zero based), 14.999–25.026 s with the end excluded. We kept a 960 × 540 crop starting at (550, 110), removed the audio and metadata from the source, and re-encoded as H.264. All 250 presentation times retain their original spacing. The JPEG shows frame 212 within the excerpt. Demo captures may include further crops and model overlays. This previously viewed building scene has no event or equipment labels.

Eight JPEGs and the related page captures use two public videos. From S04 and S09 we took decoded frame indices 0, 410, 661 and 820. Each still is cropped to 1,440 × 864 at (392, 8) and resized to 960 × 576. The displayed time is transcribed at second precision. The captures also include timing marks, crops and detector outputs. No audio, full recording or equipment identifier is included. The asset license applies separately from the code and model terms.

[Member hashes](../research/site-clock-inputs.json) · [JPEG hashes](../outputs/site-stills.json) · [Clock analysis](../docs/clocks.md) · [Recreate the views](../research/capture-clocks.cjs)
<!-- /clocks -->

## Indoor recordings with physical readings

Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang, Gang Wang. [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1), Figshare, 2026-03-28. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The six clips in `indoor/` show R03 (cotton rope), R15 (dry ice), R22 (polyurethane), R23 (wood), R28 (humidifier) and R33 (polyurethane with the camera obstructed). We cropped out the text along the edges, resized and re-encoded each silent excerpt as 301 H.264 frames at 25 fps and 1280 × 720. Each poster comes from the second sampled frame in its clip. Camera scores, block medians, plots and screenshots also derive from this source.

[Original files and grouping](../research/indoor-sources.json) · [Source timestamps and edits](../outputs/indoor-media.json) · [Models and evaluation scope](../docs/indoor.md). Full recordings, individual sensor CSVs and model weights are excluded. The Apache-2.0 license for the code does not cover the footage or models.

## Paired synthetic warehouse views

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · Warehouse_020 / Warehouse_021 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Source files and edits](../research/warehouse-sources.json) · [Study plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/73d96a513b5acfdf4f388449f9c14e7c87165822/research/warehouse-plan.json)

The three silent MP4s in `media/warehouse/` are 8-second, 10 fps side-by-side composites (1920 × 540). Each uses one view from 020 and the same view from 021. The JPGs are split previews. The 12 WebP stills preserve the decoded pixels at frames 75 and 225, on cameras 00, 03 and 16. The app adds crops and overlays. The numerical records use selected visible 2D boxes with identities removed. The renders share one recording timeline. No real-world test footage is included.

AGPL-3.0 · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26n](https://huggingface.co/Younicorn/yolo26n-ONNX/tree/739a09c8295ae9bcfc52aba35b9452178de317d3) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4-S](../docs/detector-trial.md) · [Methods and limitations](../docs/warehouse.md)

## A second look at one region

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The [browser demo](../docs/zoom.md) reuses the 12 lossless 020/021 images credited above. The [card](zoom-preview.jpg) and [screenshots](../docs/images/zoom/scene.jpg) show resized crops with predicted outlines, boxes, selection and score overlays. [Example records](../outputs/zoom-examples.json) include 6 × 6 block brightness from 0.5 s earlier and model outputs. No additional video is included.

Apache-2.0 covers the project code. The separately downloaded RF-DETR Seg Nano model and ONNX mirror are marked Apache-2.0. YOLO26s is a separate AGPL-3.0 download. No third-party detector weights are redistributed.

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5)

## Synthetic warehouse, selection study

NVIDIA · [Four evaluation pairs and annotations](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train) · Warehouse_000–007 · MTMC_Tracking_2026 · CC BY 4.0 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Sampled 15 instants from every camera in four synthetic training pairs. Dropped identity fields and all classes except visible person boxes. Converted the box endpoints, derived motion summaries and detector proposals, then redrew spatial diagrams and captured the interface. The source video, private timing logs and detection weights are not redistributed. The upstream reference boxes in the JSON and diagrams retain CC BY 4.0 attribution. The project code is Apache-2.0. The two detectors keep their separate terms above.

[Records](../outputs/zoom-proposals.json) · [Inputs](../research/zoom-inputs.json) · [Diagram](../docs/images/zoom/recount.jpg)

## HARE · Aggregate research results only

R. Rabbi, F. M. Siraj, U. M. Chaman, A. Noor, Z. Ahmed & A. N. Zereen (2026). [HARE](https://doi.org/10.5281/zenodo.24432867) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Sample selection and exclusions](../research/hare-plan.json)

The authors request research use, attribution and no attempt to identify participants. We used 87 CSV-listed clips, changed the sampling and visibility of some observations, ran two pose models locally and compared three decision rules. No HARE video, still, pose array, participant label or individual prediction is shipped. The screenshots show our own aggregate charts. [Methods and counts](../docs/fall-transfer.md)

## Can a camera learn where to zoom?

The tables and region diagrams reuse labels and coordinates from 000–007. The browser capture uses the separate 020/021 gallery credited above. We fitted the selector on synthetic motion summaries, box counts and per-region labels, without modifying either detector. Both sets of original selector coefficients use Apache-2.0.

[Study and edits](../docs/selector.md) · [Fit by scene](../outputs/zoom-selector.json) · [Demo fit](../outputs/zoom-weights.json) · [Schematic](../docs/images/selector/compare.jpg) · [Browser run](../docs/images/selector/run.jpg)

## Field desk

Silent 1280 × 720 H.264 excerpts at 15 fps. Posters at 6 s. G423 adds eight black rows before resizing. Figures add detection overlays. All sources have been seen before.

MEVA KF1 1.0 · Kitware Inc. / IARPA · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt)

- [G424](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-06.17-00-06.school.G424.r13.avi) · [93–103 s](watch/G424.mp4)
- [G423](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-09/10/2018-03-09.10-10-00.10-15-00.school.G423.r13.avi) · [160–170 s](watch/G423.mp4)
- [G340](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi) · [270–280 s](watch/G340.mp4)

[Hämeensilta Bridge Construction Site](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [32–42 s](watch/bridge.mp4)

[SHA-256](../outputs/watch.json)

## Robot handling and recovery

[**Cases, processing and evaluation**](../research/handling/README.md) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache 2.0](../LICENSE)

* **[REBOOT](https://nanayawoa.github.io/REBOOT/)** · Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou, Joseph Thekinen (2026) · [16mm-bar](https://huggingface.co/datasets/REBOOT26/16mm-bar_recovery_install) · [16mm-cylinder](https://huggingface.co/datasets/REBOOT26/16mm-cylinder_recovery_install). Selected silent wrist and overhead excerpts. Re-encoded color, sampled depth, synchronized joint trace, derived scores and annotations. The project website lists CC BY 4.0 and the distribution cards list Apache 2.0. Both notices are retained. Wrist image on the first page and the guide previews come from bar episode 5 at frames 266, 278 and 510. The yellow frame shows the analysis region.
* **[A robot dataset of successful and failed placement executions](https://doi.org/10.5281/zenodo.4578539)** · Santosh Thoduka, Juergen Gall, Paul G. Plöger (2021) · CC BY 4.0 · [HSR](https://sthoduka.github.io/motion_anomaly_detection/) · [Camera](https://github.com/sthoduka/motion_anomaly_detection/blob/204d91e1ea0f7012e27400fb0842e44debc035f2/apps/robot_render/rgb_camera_calibration.txt). Book placement excerpts, cropped time window, WebP color, sampled depth, selected sensor channels and derived alerts. The camera intrinsics come from the project calibration file.
* **Amazon.com, Inc. – [ARMBench](https://www.armbench.com/)** · CC BY 4.0 · [Defect video](https://huggingface.co/datasets/amazon/armbench-defect-video) · [Stow success](https://huggingface.co/datasets/amazon/armbench-stow-success-prediction) · [Blade insertion](https://huggingface.co/datasets/amazon/armbench-blade-insertion-affordance). Packaging video excerpts with inspection crops, motion vectors and selected source marks. Stow examples show re-encoded photos and a retrospective model rank. Blade insertion examples use undistorted photos, measured depths, and rounded arm and tool positions. The three datasets describe different cycles. [Chaitanya Mitash et al. (2023)](https://arxiv.org/abs/2303.16382) · [Nicolas Hudson et al. (2025)](https://arxiv.org/abs/2505.04572).

## USB-A · Episode 0

Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou, Joseph Thekinen · [REBOOT](https://nanayawoa.github.io/REBOOT/) (2026) · [USB-A_recovery_install](https://huggingface.co/datasets/REBOOT26/USB-A_recovery_install/tree/cfa3498a3982eb24554e88e77140247871eee3eb)

Two windows from episode 0. Wrist and cropped context frames were re-encoded and aligned with sampled depth and joint readings. The midpoint overlay and image offsets are derived.

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache 2.0](../LICENSE) · [connector.py](../research/handling/connector.py) · [usb-pair.bin](industry/usb-pair.bin) · [usb-pair.jpg](industry/usb-pair.jpg) · [USB](../docs/images/usb.jpg)

## AddArt Billboards · Rennes

Image sequence with tracking overlays and a simulated post · [AddArt Billboards](https://huggingface.co/datasets/vogloblinsky/addart-billboards/tree/5ed4324ced2fe163fcf9a11c7b9ffba2e5b982e7) · © Vincent Ogloblinsky · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[IMG_2426 · IMG_2428 · IMG_9928](../research/signs/README.md) · [WebP](../research/signs/frames/) · [JPEG](previews/signs-preview.jpg)

## Camera coverage

[NavWareSet](previews/field-corner.jpg) · [two-view replay](previews/field-corner.mp4) · [Chicago](previews/field-chicago.jpg) · [Shibuya](previews/field-tokyo.jpg) · [TalTech](previews/field-campus.jpg) · [Lausanne](previews/field-market.jpg) · [Frick](previews/field-frick.jpg) · [Parking](previews/field-parking.jpg) · [Songdo](previews/field-songdo.jpg) · [Indoor drones](previews/field-flight.jpg)

Fonod et al., [Songdo Traffic v3](https://doi.org/10.5281/zenodo.24528900) · Rosner et al., [Multimodal dataset for indoor 3D drone tracking](https://doi.org/10.1038/s41597-025-04521-y), *Scientific Data* **12**, 257 (2025) · [DPJAIT](https://doi.org/10.5281/zenodo.14748573) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [3D + RGB](../field-view/SOURCES.md#songdo-junction)

Resized camera excerpts and rendered views share the same playback clock. The NavWareSet and TalTech previews retain CC BY 4.0. Chicago and Shibuya imagery retains CC BY-SA 4.0. See [source records, modifications and map attribution](../field-view/SOURCES.md).

[Bus shelter](previews/field-depot.jpg) · [MEVA, Kitware, Inc. & IARPA](../field-view/SOURCES.md#mutc-bus-shelter) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[Roof survey](previews/field-sion.jpg) · [Gilbert Maître, PTZcalDB](https://doi.org/10.23728/b2share.1474166f2e024413a181089253d58a83) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [©swisstopo](../field-view/SOURCES.md#sion-rooftop)

[Atrium crossing](previews/field-atrium.jpg) · [TBDLab Admin, CMU · Set 2](https://doi.org/10.1184/R1/25745987.v3) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [3D](../field-view/SOURCES.md#atrium-crossing)

[Delivery robot at a crossing](previews/field-tallinn.jpg) · [Sillerkiil · Tallinn 2022 · adapted](../field-view/SOURCES.md#tallinn-crossing) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [Republic of Estonia Land and Spatial Development Board · Orthophotos & elevation data 2022](https://geoportaal.maaruum.ee/opendata-licence).

[Warehouse visibility](previews/field-warehouse.jpg) · [Awasthi et al. · THUIL · MD21 · adapted](../field-view/SOURCES.md#an-indoor-drone-and-a-worker) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[One drone, three cameras](previews/field-lenses.jpg) · [Vasileiadis, Savva & Kyrkou · KIOS · Waypoint 2 · adapted](../field-view/SOURCES.md#three-lenses-on-a-drone) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[JB3D · Dortmund](previews/field-plaza.jpg) · [Hermann et al. · 2026 · adapted](../field-view/SOURCES.md#dortmund-entrance-plaza) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[Vehicle cameras, mobile LiDAR and stylised renderings](previews/field-drive.jpg) · [Street in motion](previews/field-styles-drive.jpg) · [Rupert Polley et al. · FZI Forschungszentrum Informatik · FZI-AURA 1.0.3](../field-view/SOURCES.md#a-car-with-eight-cameras) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
