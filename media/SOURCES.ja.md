# 映像とモデルの出典

[English](SOURCES.md) · [한국어](SOURCES.ko.md) · [日本語](SOURCES.ja.md)

## デモのプレビュー

[トップページ](https://vision.atrn.ai/?lang=ja)の無音の映像と画面の切り抜きには各素材の利用条件が適用されます。まな板を下ろす場面では、左上の映像と3Dの動きを同じ時刻に合わせています。

- **手と全身の動き** — [Humanolaの一人称映像と手の関節記録](https://huggingface.co/datasets/humanola-inc/egocentric-sample/tree/3c6e782911b4e82a56b288f6830d3a43bdb85d49)の記録2・4・5を使用。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。すれ違う2人の姿勢は[Luke Burrage, Combat juggling Berlin 2011](https://commons.wikimedia.org/wiki/File:Combat_juggling_Berlin-2011.webm)から推定しました。[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [使用区間と条件](../docs/motion-stage.md#recording-credits-and-terms)
- **ロボット** — [Paddy Data](industry/README.md)の記録2から、持ち上げる場面の正面映像と受け渡しの手首映像を切り出しました。CC BY 4.0。棒の画像はREBOOTの試行`roll`の手首カメラ、元の408フレーム目です。下記のREBOOTと合成倉庫の条件が適用されます。
- **モデル比較と監視** — Frank Vincentzによるマルタの工事現場に検出枠を重ねた画像は[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)です。[4画面の記録](#incident)には各映像の条件が適用されます。ヘルメットの画像はMikael Maffei / Sounds of ChangesのHämeensilta（CC BY 3.0）、駐車場はKitware Inc. / IARPAのMEVA KF1 G340（CC BY 4.0）から切り出しました。

[ロボットの作業記録](industry/README.md)には15 fpsの無音映像8本、箱の前後の画像と変化のマスク、深度グリッド、軌跡、手首の記録、画面例3点を収録しています。 [Paddy Data · RGB-D](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full) · [Paddy Data · RGB](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

個別の記載がない限り、公開動画は無音 H.264、960×540、20 FPS に変換し、特記がなければ 2 秒地点をプレビューに使います。ベルリンと炎は冒頭 8 秒です。室内の着座と演技による転倒は安全違反を意味しません。下表の著作者とライセンスを保持してください。コードと重みの条件は別で、外部モデルの重みは同梱しません。再現コマンドは下記にあります。物体検出は入力 640、スコア 0.35、クラス別 NMS 0.5 です。再生時は関節 5–16 で 1.5 秒以内に水平姿勢が 8 回続き、腰が画面高の 10% を超えて下がったか確認します。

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

新しい抜粋、プレビュー、画面内の映像にはそれぞれの条件が適用されます。夜間とインターチェンジの編集動画とプレビューは CC BY-SA 4.0 です。消火訓練のプレビューは 4.8 秒です。モデル出力のみで違反を判定しません。 [SHA-256](field-manifest.json)

Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo and Ibrahim A. Hameed, [GMDCSA-24: A dataset for human fall detection in videos](https://doi.org/10.1016/j.dib.2024.110892), Data in Brief, 2024. [Source tree](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/tree/d3edb5d8d5c1d047270c11139396796469d08fbc). The actor is demonstrating everyday activity and simulated falls. No workplace safety violation is alleged.

## Weights and code

- Browser pose · 브라우저 자세 · ブラウザ姿勢 — [mobilint/YOLO11n-pose](https://huggingface.co/mobilint/YOLO11n-pose), AGPL-3.0 model card. [Versions / 버전 / バージョン](../browser-models.json). [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.22.0, MIT.

- [haroonx02/construction-ppe-yolo11n](https://huggingface.co/haroonx02/construction-ppe-yolo11n), model card AGPL-3.0, classes 0 and 2.
- [webnn/yolo11n](https://huggingface.co/webnn/yolo11n), model card AGPL-3.0, COCO classes 2, 3, 5 and 7.
- [sumit96verma/fire_detection](https://huggingface.co/sumit96verma/fire_detection), model card MIT, class 0. Upstream training provenance is limited.
- [rtmlib](https://github.com/Tau-J/rtmlib) code Apache-2.0, RTMPose-s and YOLOX-tiny weights downloaded via rtmlib. [Checkpoint hashes](../research/experiment-v02.ja.md).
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


[sit.json · masked.json](../research/review.ja.md) — GMDCSA-24 v2.0, CC BY 4.0.

## 第4段階 · モデル比較

同一映像から2区間を抜粋し、消音・縮小・変換しました。1秒地点のプレビューと検出枠付き画面を含む派生映像・画像は CC BY-SA 4.0 です。重みは別途取得してハッシュを検証します。COCO 写真はローカル評価専用です。

- Basile Morin · [Shibuya Crossing, Tokyo, Japan (video)](https://commons.wikimedia.org/wiki/File:Shibuya_Crossing,_Tokyo,_Japan_%28video%29.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · crowd 0–12 s, crossing 54.5–58.5 s · MP4, JPG, docs/images/duel.png
- [YOLO26n ONNX](https://huggingface.co/Younicorn/yolo26n-ONNX) · [YOLO26s Construction PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe) · AGPL-3.0 · [SHA-256](../browser-models.json)
- [COCO val2017](https://cocodataset.org/#termsofuse) · [merve/coco](https://huggingface.co/datasets/merve/coco/tree/9e50abcdc1361852f34841af4939cbcd2d37c92f) · [IDs + SHA-256](../outputs/vehicle-pairs.json)

## 第5段階 · 複数人の追跡

抜粋・消音・縮小・再変換しました。works の派生動画、プレビュー、検出表示のキャプチャは CC BY-SA 4.0 で自由に利用できます。再配布時は原著作者・原典リンク・変更内容・同一ライセンスを維持してください。保証や推奨はありません。paired は同一参加者の2映像を並べた合成です。

- works · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 19](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · 0–8 s · MP4, JPG, docs/images/field-tracks.png · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- hall · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · 9–17 s · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- parking · Supercircuits · [BLK-HDPTZ12](https://commons.wikimedia.org/wiki/File:BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm) · 8–14 s · Wikimedia Commons PD-automated
- paired · Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · fall + pickup · 0–5.85 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [YOLO26n Pose ONNX](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) · AGPL-3.0 · [SHA-256](../browser-models.json)

## 第6〜12段階 · 検証ラボ

- [Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [40 MP4 → SHA-256 + 5 Hz pose classification](../outputs/locked.json)
- [SigLIP B/16 224](https://huggingface.co/google/siglip-base-patch16-224/tree/7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed) · Apache-2.0 · [16 JPG → 8 × Recall@5](../outputs/retrieval.json)
- [SmolVLM 256M Instruct](https://huggingface.co/HuggingFaceTB/SmolVLM-256M-Instruct/tree/d039ab0d4b9311b617e8ffec1d06c8464364aeb3) · Apache-2.0 · [16 JPG → 16 captions](../outputs/captions.json)

## 13〜20 · 映像研究ワークスペース

概要の画面は建設映像を縮小して検出枠を追加しました。比較画面には駅の映像を含みます。建設映像・派生物は出典表示と同一条件の共有を維持してください。COCO 評価写真と外部モデルの重みは配布しません。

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

無音抜粋、960×540・20 fpsへの変換、サムネイル作成と監視画面の撮影を行いました。各抜粋と静止画には原本のライセンスを適用します。監視画面の画像はCC BY-SA 4.0です。

- deck.mp4 · deck.jpg · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 13.webm](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_13.webm) · 1–10 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- rig.mp4 · rig.jpg · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 21.webm](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_21.webm) · 270–279 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- puri.mp4 · puri.jpg · © Government of Odisha · [Two Wheeler Parking at Puri for Suna Besha in 2023.webm](https://commons.wikimedia.org/wiki/File:Two_Wheeler_Parking_at_Puri_for_Suna_Besha_in_2023.webm) · 4–13 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- gate.mp4 · gate.jpg · © Sounds of Changes · [Parking space in Ljubljana.webm](https://commons.wikimedia.org/wiki/File:Parking_space_in_Ljubljana.webm) · 2–11 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- [docs/images/dispatch.png](../docs/images/dispatch.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SHA-256](dispatch.json)

## Scenes

原本から一部を抜粋し、音声を除いて960×540の画面に収まるように調整し、20 fpsに変換しました。サムネイルと一覧画面の画像も同じ映像を使用しています。各映像とサムネイルには原本のライセンス、一覧画面の画像にはCC BY-SA 4.0を適用します。

- roof.mp4 · roof.jpg · © Local Black Biz · [House on fire in Lithonia GA 9-25-2017.webm](https://commons.wikimedia.org/wiki/File:House_on_fire_in_Lithonia_GA_9-25-2017.webm) · 16–25 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- facade.mp4 · facade.jpg · © Local Black Biz · [House on fire in Lithonia GA 9-25-2017.webm](https://commons.wikimedia.org/wiki/File:House_on_fire_in_Lithonia_GA_9-25-2017.webm) · 248–257 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- crane.mp4 · crane.jpg · © Acabashi · [Building construction crane Moira Close Broadwater Farm Haringey 2025 92.webm](https://commons.wikimedia.org/wiki/File:Building_construction_crane_Moira_Close_Broadwater_Farm_Haringey_2025_92.webm) · 91–100 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- platform.mp4 · platform.jpg · © Acabashi · [Building construction Moira Close Broadwater Farm Haringey 2025 13.webm](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_13.webm) · 209–218 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- forward.mp4 · forward.jpg · © Alam et al. · [Subject 2/Fall/17.mp4](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/Subject%202/Fall/17.mp4) · 0–6.5 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- backward.mp4 · backward.jpg · © Alam et al. · [Subject 2/Fall/13.mp4](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/Subject%202/Fall/13.mp4) · 0–8.9 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- seated.mp4 · seated.jpg · © Alam et al. · [Subject 4/Fall/15.mp4](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/Subject%204/Fall/15.mp4) · 0–4.85 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [SHA-256](scenes.json) · [docs/images/scenes.ja.png](../docs/images/scenes.ja.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Gap TCN · CC BY 4.0

同梱の [gap-head.json](../gap-head.json) は被験者1の関節座標から学習した独自の時系列モデルの係数です。原映像の著作者は Alam ほかです。外部検出器の重みは別途取得します。 [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [ONNX → JSON](../research/export_gap.py)

## Mixed

[Mixed](../docs/images/mixed.png) · © Local Black Biz (CC BY 3.0) · Acabashi (CC BY-SA 4.0) · Alam et al. (CC BY 4.0) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [roof / facade / crane / forward](../media/scenes.json) · 4 × 960×540 → UI + overlays.

煙検出モデルのカードにはMITとベースモデルYOLOv8が記載されています。再配布の前に元のプロジェクトの条件を確認してください。外部検出器の重みは同梱していません。被験者1〜3の関節座標から学習した時系列モデルの係数はCC BY 4.0で公開します。外部の合成画像は同梱していません。

- [Smoke](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke/tree/343990e42d99a5d27e9f35fc7c80880dc5f43f45) · [SHA-256](../browser-models.json)
- [TCN 48](../expanded-head.json) · [Alam et al. GMDCSA-24 v2.0](https://zenodo.org/records/12921216) → YOLO26n Pose → TCN · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Simuletic · 80 synthetic stills](https://huggingface.co/datasets/Simuletic/fall-detection-dataset/tree/90eb96768c2ffdee1f531ad194b272a9aee6a10a) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Industrial

各映像から8秒を抜き出し、音声を除いて毎秒20枚、960×540に変換し、必要に応じて余白を加えました。頭部の点は手作業で記録しました。画面キャプチャには映像3本とGMDCSA-24の転倒の実演、解析結果が含まれます。動画とプレビューには元のライセンスを適用し、画面キャプチャはCC BY-SA 4.0で共有します。画像エンコーダーは別途取得します。同梱するのは説明文のベクトル5個で、外部モデルの重みは含みません。

- [warehouse](https://commons.wikimedia.org/wiki/File:Smoke_from_a_warehouse_fire_in_Changsha,_Hunan,_China_2021060501.webm) · © Huangdan2060 · 7–15 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)
- [mdina](https://commons.wikimedia.org/wiki/File:Malta_-_Mdina_-_Lorenzo_Calleja_ditch_-_Il-Foss_tal-Imdina_(construction)_02_(1)_ies.webm) · © Frank Vincentz · 54–62 s · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- [antenna](https://commons.wikimedia.org/wiki/File:Fitting_cellular_network_mobile_phone_antenna_mounts.webm) · © Acabashi · 94–102 s · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- [forward](https://zenodo.org/records/12921216) · Alam et al. · CC BY 4.0
- [visual.png](../docs/images/visual.png) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SHA-256](industrial.json)
- [Google SigLIP B/16](https://huggingface.co/google/siglip-base-patch16-224/tree/7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed) · Apache-2.0 · [5 prompts → vectors](../research/visual_prompts.py)
- [Xenova ONNX](https://huggingface.co/Xenova/siglip-base-patch16-224/tree/4649052661e53c7000355844105f8a1792088239) · [SHA-256](../browser-models.json)

## 道路と駐車場

抜粋映像（音声なし）とサムネイルには、各原作と同じ利用条件が適用されます。 960×540 · 20 fps · [SHA-256](roads.json)

- [garage](https://commons.wikimedia.org/wiki/File:Two_level_parking_operation,_Central_mall,_Bellandur,_Bangalore.ogv) · Rameshng · 14–22 s · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- [paver](https://commons.wikimedia.org/wiki/File:Las_Vegas,_Nevada_-_Paving_the_road_with_asphalt,_Weiler_E2850B.webm) · Alexis Jazz · 19–27 s · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0)
- [tipper](https://commons.wikimedia.org/wiki/File:NewAsphaltToleBi.ogv) · Ds02006 · 2–10 s · [Public domain](https://creativecommons.org/publicdomain/mark/1.0/)
- [asphalt](https://commons.wikimedia.org/wiki/File:Asphalt_Paving_Soundscape.webm) · Antti Makkonen · Sounds of Changes · 59–67 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)

<a id="fire-distance"></a>

## 遠方の火災

音声を除いた抜粋映像とサムネイル · 960×540 · 20 fps · [SHA-256](fire-distance.json)

- [windsor](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · © Marius Nilsen · 0–8 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)
- [grozny](https://commons.wikimedia.org/wiki/File:Grozny_Publishing_House_on_fire.webm) · © Media News · 3–11 s · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0)

<a id="trials"></a>

## 3つのオフライン評価を比較

プロジェクトのコードはApache-2.0です。集計結果と学習済みの係数を公開します。新しい評価用動画、COCO画像、外部検出器の重みは含めていません。

- [YOLO26s · qtpose](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) · [SHA-256](../browser-models.json)
- [CAUCAFall v5](https://doi.org/10.17632/7w7fccy7ky.5) · Jose Camilo Eraso, Elena Muñoz, Mariela Muñoz, Jesus Pinto · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Kaggle](https://www.kaggle.com/datasets/thanhtung09t2/caucafall) · [SHA-256](../research/cauca5.json) · 5 Hz
- [khoadole · CAUCAFall v4](https://huggingface.co/datasets/khoadole/CAUCAFall-17-keypoints/tree/cd6b0673817d8ca3fec7d805fd1a08ab4656c5da) · Apache-2.0 (CSV) · [Eraso et al.](https://doi.org/10.17632/7w7fccy7ky.4) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [5 Hz / trajectoryModel](../outputs/temporal-trial.json)
- [COCO 2017](https://cocodataset.org/#termsofuse) · Lin et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [300 IDs](../outputs/scale-trial.json)

<a id="guide-visuals"></a>

## ガイドの画面とグラフ

[画像一覧](../docs/images/guide)にはChromeで撮影した実際の画面を英語・韓国語・日本語で収録しました。元の映像は一部を抜き出し、音声を除いてサイズと形式を変換しています。画面には検出枠、説明、操作ボタンが重なります。監視画面は、下記のCC BY 3.0の映像4本をブラウザーで解析中に撮影しました。再利用の際は原著作者と利用条件へのリンクを明記してください。

| 画面 | 原典と著作者 | 使用区間 | 原典の利用条件 |
|---|---|---:|---|
| frame · mobile · compare | [tipper](https://commons.wikimedia.org/wiki/File:NewAsphaltToleBi.ogv) · Ds02006 | 2–10 s | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) |
| monitor · CH 01 | [windsor](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · Marius Nilsen | 0–8 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| monitor · CH 02 | [grozny](https://commons.wikimedia.org/wiki/File:Grozny_Publishing_House_on_fire.webm) · Media News | 3–11 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| monitor · CH 03 | [warehouse](https://commons.wikimedia.org/wiki/File:Smoke_from_a_warehouse_fire_in_Changsha,_Hunan,_China_2021060501.webm) · Huangdan2060 | 7–15 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| monitor · CH 04 | [roof](https://commons.wikimedia.org/wiki/File:House_on_fire_in_Lithonia_GA_9-25-2017.webm) · Local Black Biz | 16–25 s | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |

recallとqualityの画面には集計結果を表示しています。inputとaspectには[ブラウザーでの測定結果](../outputs/browser-inputs.json)と[縦横比別の集計](../outputs/browser-aspects.json)を示しています。4種類のSVGは[トラックの正解枠](../outputs/truck-reference.json)、[検出結果](../outputs/home-compare.json)、[調整用画像の処理時間](../outputs/detector-trial.json)、[評価結果](../outputs/detector-holdout.json)、[画質の実験](../outputs/detector-stress.json)から作図しました。この資料にCOCOの写真や外部モデルの重みは含まれていません。コードとグラフには本プロジェクトのライセンスが、外部の映像にはそれぞれの利用条件が適用されます。

再撮影にはChrome、Node.js、playwright-core 1.66.0を使用します。別々のターミナルで通常版をポート8787、準備済みのオフライン版のallまたはstudyプロファイルをポート8788で起動します。公開サンプルだけを開き、全4チャンネルの推論結果がそろってから、表示内容に合わせて撮影します。イベント数や処理時間、映像の時点は実行ごとに変わります。以下の例では一時フォルダーに保存します。

~~~sh
node research/capture-guide.cjs http://127.0.0.1:8787/ http://127.0.0.1:8788/ work/guide-check
python3 research/render_guide.py --check
~~~

[モデルとデータの詳細](../docs/detector-trial.ja.md) · [Playwright](../research/capture-guide.cjs) · [SVG](../research/render_guide.py) · [SHA-256](../docs/images/guide/sha256.txt)

<a id="distance"></a>

## 遠景映像4本の出典

いずれも音声を除き、960×540、20 fpsに変換しました。開始時点から8秒を切り出し、先頭を0としてプレビューのフレーム番号を示しています。画角を保ち、空港の映像は画素の縦横比を補正しました。保護具の着用や事故の有無を確認した正解ラベルはありません。

| クリップ | 撮影者と元映像 | 抜粋区間（秒） | プレビューのフレーム番号 | 抜粋とプレビューの利用条件 |
|---|---|---:|---:|---|
| [docks](docks.mp4) | domdomegg · [Amazon warehouse BHX4 loading docks 1](https://commons.wikimedia.org/wiki/File:Amazon_warehouse_BHX4_loading_docks_1.webm) | 4–12 | [101](docks.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [railcrew](railcrew.mp4) | ŠJů, Wikimedia Commons · [Bubeneč, zastávka Praha-Podbaba, kolejový jeřáb EDK 750](https://commons.wikimedia.org/wiki/File:Bubene%C4%8D,_zast%C3%A1vka_Praha-Podbaba,_kolejov%C3%BD_je%C5%99%C3%A1b_EDK_750.webm) | 57–65 | [100](railcrew.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [passage](passage.mp4) | Frank Vincentz · [Frankfurt aM - airport - tunnel (1) 02 ies](https://commons.wikimedia.org/wiki/File:Frankfurt_aM_-_airport_-_tunnel_(1)_02_ies.ogv) | 2–10 | [89](passage.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [aerial](aerial.mp4) | Lukas Sevcik · [Sc3_Parking lot.mp4](https://zenodo.org/records/10663664) | 1–9 | [88](aerial.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

空港の映像は2つのライセンスからCC BY-SA 3.0を選び、抜粋とプレビューにも同じ条件を適用しました。4本の縮小画像に説明を添えた[ライブラリのスクリーンショット](../docs/images/cadence/distance.ja.jpg)には[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)を適用します。

駐車場の映像はLukas Sevcikが2024年2月15日に公開した[UHDデータセット](https://doi.org/10.5281/zenodo.10663664)のSc3です。[撮影方法を記載した論文](https://www.mdpi.com/2079-9292/13/5/904)によると、ドローンを上空の一点にとどめて撮影しています。撮影地点の特定はしていません。

手元に元ファイルがある場合は、[出典の記録](provenance.json)のキーに合わせて名前を付け、プロジェクトのルートで実行します。作成時のFFmpegは8.1.1です。エンコーダーのビルドによってハッシュ値が異なる場合があります。

```sh
python3 research/extract_distance.py /path/to/originals /path/to/new-directory
```

<a id="fall-review-examples"></a>

## 転倒アラートの検証に使った公開映像6本

Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo, Ibrahim A. Hameed · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) + [v2.1](https://zenodo.org/records/13354453) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

ファイル名が alert-pose で始まる6枚のPNGと[各時点の判定](../outputs/alert-playback.json)は、上記の v2.0 の映像と v2.1 の注釈に基づきます。無音の配布映像（960×540）から毎秒5回、顔を除く関節を抽出し、線で結びました。一部の関節を隠す条件や観測間隔を変える条件でも、両方式に同じ入力を与えました。追加の映像や姿勢推定モデルの重みは同梱していません。

[デスクトップとスマートフォンの画面](../docs/images/fall-review)には、後方に倒れる配布映像の3.80秒の場面に顔を除く骨格と判定の時間軸を重ねました。分析画面は集計結果を示します。[画面のキャプチャ](../research/capture-fall-review.cjs)でも上記の GMDCSA-24 の著作者表示と CC BY 4.0 の条件を維持します。[手法と限界](../docs/fall-review.ja.md)。

<!-- field-pair -->
<a id="field-pair-credits"></a>

## 2台のカメラと作業現場の9シーン

Thierry Malon, Geoffrey Roman-Jimenez, Patrice Guyot, Sylvie Chambon, Vincent Charvillat, Alain Crouzil, André Péninon, Julien Pinquier, Florence Sèdes, Christine Sénac (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

配布元は顔とナンバープレートにぼかし処理を施したと記載しています。[撮影と同意に関する著者の説明](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/)も参照できます。CC BY 4.0 で公開する抜粋にはシナリオ2の F2C17 と F2C24 から1秒ごとに各15枚を使いました。音声を除き、960 × 540 に縮小し、それぞれ3列5行にまとめて JPEG に再圧縮しました。画面キャプチャにはこの画像と独自の図が含まれます。元の映像、個別の座標、利用者の端末内のファイル名、モデルの重みは配布しません。

[F2C17](campus-17.jpg) · [F2C24](campus-24.jpg) · [2台のカメラで比較](../docs/two-views.ja.md)

Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

シーン一覧、集計、結果表、グラフ、該当する画面キャプチャはシーン表と人物注釈を加工したもので、CC BY-SA 4.0 で共有します。元の画像、シーン表のファイル、個別の座標、モデルの重みは公開用のファイルに含みません。シーン表は個人別の正解として使いません。

[作業現場の9シーン](../docs/site-trial.ja.md) · [資料の検証](../research/site-labels.ja.md)

プロジェクトのコードは [Apache-2.0](../LICENSE) です。リンク先の YOLO モデルには AGPL-3.0 と記載されています。RT-DETRv4 のコードは Apache-2.0 です。チェックポイントと変換後のファイルの条件は別途ご確認ください。リポジトリとデモ用の圧縮ファイルには重みを含めていません。

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/blob/ca72a12b15efcbcac31b5f4664f7bd9771914459/README.md) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/blob/c96a0853f101d74fee5f253b62922b0f38cf86d0/README.md)
<!-- /field-pair -->

<a id="focus"></a>

## ヘルメットの拡大比較

[橋の工事現場を9秒から見る](https://vision.atrn.ai/focus.html?lang=ja&sample=bridge&at=9&slot=1) · [検証方法・限界・再現手順](../docs/focus.ja.md) · [SHA-256](focus-sources.json)

以下の3点は集計用の研究データとは別の公開サンプルです。写真2枚は縮小し、メタデータを除いて再保存しました。3点ともサムネイルを作成し、デモと画面キャプチャには切り出し、検出枠、判定の表示を加えました。橋の映像にはCommonsで確認済みのYouTubeのCC BY 3.0を適用しています。説明欄にはCC BY 4.0の記載もあります。

- [I-69 Construction Indiana](focus/road.jpg) · [ITB495](https://commons.wikimedia.org/wiki/File:I-69_Construction_Indiana_-_53263467569.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · 1800 × 1080 JPEG
- [Hämeensilta Bridge Construction Site](focus/bridge.mp4) · [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · 48～60秒、1920 × 1080、音声なし、H.264、20 fps
- [Himeji Castle Construction Workers](focus/crew.jpg) · [Kojach](https://commons.wikimedia.org/wiki/File:Himeji_Castle_Construction_Workers_(4060073031).jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · 1620 × 1080 JPEG

[橋の工事の検証用画像](ceiling-bridge-04.png)は上記の抜粋の4.00秒（0から数えた80番目のフレーム）を可逆形式で保存したものです。ブラウザーで動画から得られる画素値を事前計算に用いた値と比べられます。[ハッシュと利用条件](../outputs/ceiling-reference.json)・[検証方法](../docs/ceiling.ja.md)。切り出し、枠、色の差の強調にも同じ資料を使い、独立した場面には数えません。 [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

キャプチャに含まれる原著作物には上記の条件が適用されます。エテリオンが画面に加えた部分のライセンスは [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) です。

- [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) — AGPL-3.0
- [RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) — Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
- [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/blob/v1.22.0/LICENSE) — MIT

モデルは別途取得します。頭部検出・分類モデルの出典一覧には継承条件付きの学習画像も含まれます。学習画像と重みは同梱していません。

<a id="incident"></a>

## 4つの映像から検出の瞬間をたどる

[画面例](../docs/images/incident) · [4つの映像から検出の瞬間をたどる](../docs/incident.ja.md)

音声を除いた抜粋に、検出枠、拡大図、姿勢の図、時刻を重ねました。映像ごとの利用条件が引き続き適用されます。この画面例のために新たな元映像は配布していません。

| CH | 映像・制作者 | 利用条件 |
| --- | --- | --- |
| 01 | [Hämeensilta Bridge Construction Site](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · 48–60 s · Mikael Maffei / Sounds of Changes | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 02 | [Car fire in Parking Lot, WINDSOR](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · 0–8 s · Marius Nilsen | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 03 | [NewAsphaltToleBi](https://commons.wikimedia.org/wiki/File:NewAsphaltToleBi.ogv) · 2–10 s · Ds02006 | [Public domain](https://creativecommons.org/publicdomain/mark/1.0/) |
| 04 | GMDCSA-24 · [v2.0](https://zenodo.org/records/12921216) · [v2.1](https://zenodo.org/records/13354453) · Subject 2/Fall/13.mp4 · 0–8.9 s · Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo, Ibrahim A. Hameed | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

[Chrome](../research/capture-incident.cjs) · `channels` — CH 01–04 · `closeup` — CH 01 · `fire` — CH 02 · `phone` — CH 03

<a id="bands-credits"></a>

## 駐車場映像に人工的な遮蔽を加えた実験

Thierry Malon, Geoffrey Roman-Jimenez, Patrice Guyot, Sylvie Chambon, Vincent Charvillat, Alain Crouzil, André Péninon, Julien Pinquier, Florence Sèdes, Christine Sénac (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

配布元が顔とナンバープレートをぼかした映像を使用しました。シナリオ2のF2C17とF2C24から、218～220秒の両端を含め、毎秒6枚の間隔で各13枚を抽出しました。音声を除き、各画像を768 × 432に縮小して4行4列のJPEGにまとめ、3枠は空けました。6本の帯はブラウザー上で描画します。画面のキャプチャーには抜粋と独自のグラフが含まれます。抜粋・加工した画像はCC BY 4.0です。原著者の推奨を意味するものではありません。

[bands-17.jpg](bands-17.jpg) · [bands-24.jpg](bands-24.jpg) · [SHA-256](bands-assets.json) · [ToCaDa](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/)

<a id="offsets-credits"></a>

## MEVA の駐車場映像2本と動作の時刻

Multiview Extended Video with Activities (MEVA), Kitware Inc. and the Intelligence Advanced Research Projects Activity (IARPA) · [KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · [drops-123-r13](https://mevadata.org/transcoding-faq.html) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt)

[A · G340](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi) · [B · G424](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-06.17-00-06.school.G424.r13.avi) · [SHA-256](../outputs/offsets-media.json)

2018年3月7日に撮影した演技映像です。A は31秒から47秒の直前まで、左上 (256, 0) から896 × 384ピクセルを切り出しました。B は23秒から55秒の直前まで、左上 (648, 140) から560 × 240ピクセルを使いました。人物や車のナンバーが大きく映る部分を除き、音声と付加情報を削除して30 fps の H.264 に再圧縮しました。グラフは0.1秒の間に輝度が20以上変わった画素の割合です。最初の時点には比較する前のフレームがありません。

[時刻の比較](../docs/offsets.ja.md)は同じ配布元の公開注釈を集計したものです。2本の編集映像は探索用で、主な比較から除いています。コードとモデルの重みには別の利用条件が適用されます。

[ブラウザーでの画面収録](../research/capture-offsets.cjs)にはこの編集映像を使いました。`turn` は再生画面と画素の変化、`phone` はスマートフォン幅の表示、`direct` は Chrome で2モデルを実行して YOLO26s の枠を選んだ画面、`study` は動作の記録を集計した画面です。経過時間、グラフ、検出枠を追加しました。

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) · [ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) · MIT · [Apache-2.0](../LICENSE)

<a id="tiles-credits"></a>

## MEVA · 画像と注釈

Multiview Extended Video with Activities (MEVA), Kitware Inc. and the Intelligence Advanced Research Projects Activity (IARPA) · [KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · [drops-123-r13](https://mevadata.org/transcoding-faq.html) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [KPF](https://gitlab.kitware.com/meva/meva-data-repo/-/tree/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware)

CPU 実験と同じ公開動画3本から1フレームずつ取り出し、音声や画像メタデータのない可逆圧縮の PNG で保存しました。注釈枠は画面内に収め、座標の重複をまとめて元の追跡番号を除きました。デモでは注釈と検出枠を重ね、選んだ領域を拡大します。いずれも違いを説明するために、測定後に選んだ場面です。

拡大位置の実験にも同じ3枚を使いました。画面には切り抜いて拡大した画像、選択区画、予測、正解枠、集計を重ねています。過去のフレームからは区画ごとの明るさの要約だけを使います。元の映像や人物ごとの軌跡は追加していません。 [カメラでの実験](../docs/transfer.ja.md) · [例のデータ](../outputs/zoom-transfer-examples.json) · [駐車場の画面](../docs/images/transfer/camera.ja.jpg) · [通路の画面](../docs/images/transfer/run.ja.jpg)

- [G424 · 113 s · 3390](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-06.17-00-06.school.G424.r13.avi) · [PNG](tiles/g424.png)
- [G340 · 10 s · 300](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi) · [PNG](tiles/g340.png)
- [G423 · 207 s · 6210](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-09/10/2018-03-09.10-10-00.10-15-00.school.G423.r13.avi) · [PNG](tiles/g423.png)

[SHA-256 · KPF · ONNX](../research/tiles-plan.json) · [PNG · RGBA](../outputs/tiles-frames.json) · [SCAHI · Apache-2.0](../research/scahi-NOTICE.txt) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html) · [ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) · MIT · [Apache-2.0](../LICENSE)

各言語の [Chrome 画面7枚](../docs/images/tiles) のうち、frame・phone・score は G424、live は G340 の画像を使用しています。live はブラウザー上で ONNX モデルを実行した結果です。study、motion、audit は集計画面です。注釈と枠を含む部分を JPEG に切り出しました。個人のファイルやウェブカメラの映像は使用していません。

<!-- clocks -->
<a id="clock-credits"></a>

## 工事現場の定点カメラと映像内の時計

Arman Keresh · [IITU Multi-Temporal Building Floor-Count Dataset, v1](https://data.mendeley.com/datasets/ww7rt2rnk6/1) · 2026-06-01 · [DOI 10.17632/ww7rt2rnk6.1](https://doi.org/10.17632/ww7rt2rnk6.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[映像](field/slab.mp4) · [プレビュー](field/slab.jpg) · [時刻とハッシュ](../outputs/site-excerpt.json) · [再現コード](../research/site_excerpt.py)。S09から動画を1区間追加しました。0始まりの374〜623番で、14.999秒から25.026秒の直前までです。左から550、上から110画素の位置から960 × 540画素を切り出し、元の音声とメタデータを除いてH.264で再圧縮しました。全250コマの表示間隔を保持しています。プレビューは抜粋内の212番です。デモの画面には拡大や検出結果が加わる場合があります。すでに調べた現場で、事象や安全装備に関する正解の注釈はありません。

公開映像S04とS09から、0始まりで数えた0、410、661、820番のコマを選びました。左から392、上から8ピクセルの位置を起点に1,440 × 864の範囲を切り抜き、960 × 576のJPEG 8枚に縮小しています。写真の時計は秒単位で読みました。キャプチャーには時刻表示や拡大画像、検出結果が含まれます。音声、元映像全体、機器識別子は含みません。画像、コード、モデルにはそれぞれの利用条件があります。

[各ファイルのハッシュ](../research/site-clock-inputs.json) · [静止画のハッシュ](../outputs/site-stills.json) · [時刻の調査](../docs/clocks.ja.md) · [画面を再現](../research/capture-clocks.cjs)
<!-- /clocks -->

## 映像と物理センサーを同時に記録した室内実験

Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang, Gang Wang. [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1), Figshare, 2026-03-28. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

`indoor/` に収録した6本は、R03（綿ロープ）、R15（ドライアイス）、R22（ポリウレタン）、R23（木材）、R28（加湿器）、R33（カメラの視界を遮ったポリウレタンの実験）です。画面端の文字を切り落とし、縮小して音声なしのH.264で再エンコードしました。各301フレーム、毎秒25フレーム、1280 × 720です。プレビューには各映像の2番目の標本フレームを使いました。映像のスコア、区間ごとのセンサー中央値、グラフ、画面キャプチャーも同じ資料から作成しました。

[元ファイルと実験の区分](../research/indoor-sources.json) · [元映像の時刻と編集内容](../outputs/indoor-media.json) · [モデルと検証範囲](../docs/indoor.ja.md)。収録映像の全編、個別のセンサーCSV、モデルの重みは含みません。コードのApache-2.0ライセンスは映像やモデルには適用されません。

## 同じ倉庫を二通りに描画した合成映像

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · Warehouse_020 / Warehouse_021 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [原本と編集内容](../research/warehouse-sources.json) · [実験計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/73d96a513b5acfdf4f388449f9c14e7c87165822/research/warehouse-plan.json)

`media/warehouse/`の3本は、020と021の同じカメラを左右に並べた8秒の無音MP4です（1920 × 540、毎秒10フレーム）。JPGは左右を分けたプレビューです。カメラ00、03、16のフレーム75と225を可逆圧縮のWebPで計12枚保存しました。拡大と枠の表示はアプリ側で行います。集計には識別子を除いた2D正解枠を使用しています。二つの映像の時間軸は共通で、実写テスト映像は含みません。

AGPL-3.0 · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26n](https://huggingface.co/Younicorn/yolo26n-ONNX/tree/739a09c8295ae9bcfc52aba35b9452178de317d3) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4-S](../docs/detector-trial.ja.md) · [手順と限界](../docs/warehouse.ja.md)

## 1区画を選んでもう一度検出

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[ブラウザ実験](../docs/zoom.ja.md)では、上記の020・021の可逆圧縮画像12枚を再利用しています。[一覧の画像](zoom-preview.jpg)と[画面例](../docs/images/zoom/scene.ja.jpg)は、一部を切り出して拡大・縮小し、予測した輪郭と枠、選択範囲、スコアを重ねたものです。[サンプルの記録](../outputs/zoom-examples.json)には0.5秒前の画像を6 × 6ピクセルごとにまとめた輝度とモデルの出力が含まれます。動画の追加配布はありません。

プロジェクトのコードは Apache-2.0 です。別途取得する RF-DETR Seg Nano とその ONNX 変換版には Apache-2.0、YOLO26s には AGPL-3.0 が明記されています。外部検出器の重みは同梱していません。

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5)

## 合成倉庫の区画選択実験

NVIDIA · [評価用4組と正解枠](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train) · Warehouse_000–007 · MTMC_Tracking_2026 · CC BY 4.0 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

学習用の合成場面4組について全カメラから15時点を抽出しました。識別子や他のクラスを除き、画面内で見える人物の枠の端点を変換しました。動きの集計と検出結果を使って配置図を描き直し、画面を撮影しました。元の映像、実行ごとの内部時間ログ、検出器の重みは配布しません。JSONと配置図の元となる正解枠にはCC BY 4.0の帰属表示を維持します。プロジェクトのコードはApache-2.0で、検出器には上記の利用条件がそれぞれ適用されます。

[枠の記録](../outputs/zoom-proposals.json) · [入力一覧](../research/zoom-inputs.json) · [配置図](../docs/images/zoom/recount.ja.jpg)

## HARE · 研究用の集計結果のみ

R. Rabbi, F. M. Siraj, U. M. Chaman, A. Noor, Z. Ahmed & A. N. Zereen (2026). [HARE](https://doi.org/10.5281/zenodo.24432867) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [抽出と除外の基準](../research/hare-plan.json)

研究目的で使用し、出典を示し、参加者の身元を調べないという提供者の要請に従っています。元の分割表に載っている映像87本について、観測間隔や情報の隠し方を変え、二つのモデルで姿勢を推定し、三つの方式で判定しました。HAREの動画、静止画、骨格座標、参加者の識別子や個別の判定結果は配布しません。掲載画像は独自に制作した集計グラフの画面です。 [手法と集計表](../docs/fall-transfer.ja.md)

## 拡大する場所は学習できる？

表と配置図は000〜007の注釈と座標を再利用しました。ブラウザの実行画面は上記の別の020・021の画像です。どちらの検出器も変更せず、合成映像の動きの要約、枠数と区画別の目標値で区画選択モデルを学習しました。独自に学習した評価用とデモ用の係数にはApache-2.0を適用します。

[実験と編集内容](../docs/selector.ja.md) · [組ごとの学習](../outputs/zoom-selector.json) · [デモ用の学習](../outputs/zoom-weights.json) · [配置図](../docs/images/selector/compare.ja.jpg) · [ブラウザでの実行](../docs/images/selector/run.ja.jpg)

## 現場映像の分析

音声を除き、1280 × 720、15 fps の H.264 に変換しました。表紙は6秒時点です。G423 は下に黒帯を8行加えてから縮小しました。図には検出結果を重ねています。いずれも既に使用した素材です。

MEVA KF1 1.0 · Kitware Inc. / IARPA · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt)

- [G424](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-06.17-00-06.school.G424.r13.avi) · [93–103 s](watch/G424.mp4)
- [G423](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-09/10/2018-03-09.10-10-00.10-15-00.school.G423.r13.avi) · [160–170 s](watch/G423.mp4)
- [G340](https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-07/17/2018-03-07.16-55-00.17-00-00.bus.G340.r13.avi) · [270–280 s](watch/G340.mp4)

[Hämeensilta Bridge Construction Site](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [32–42 s](watch/bridge.mp4)

[SHA-256](../outputs/watch.json)

## ロボットの作業と再試行

[**出典・分析方法・検証結果**](../research/handling/README.md) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache 2.0](../LICENSE)

* **[REBOOT](https://nanayawoa.github.io/REBOOT/)** · Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou, Joseph Thekinen (2026) · [16mm-bar](https://huggingface.co/datasets/REBOOT26/16mm-bar_recovery_install) · [16mm-cylinder](https://huggingface.co/datasets/REBOOT26/16mm-cylinder_recovery_install). 手首と上方のカメラ映像を無音で抜粋して再圧縮し、深度の標本、関節記録、推定スコア、場面の解説を加えました。プロジェクトサイトではCC BY 4.0、データ配布ページではApache 2.0と案内されているため、両方を記載しています。 プロジェクトとガイドの手首画像は棒の試行5のフレーム266、278、510を使用しています。黄色い枠はAIの分析範囲です。
* **[A robot dataset of successful and failed placement executions](https://doi.org/10.5281/zenodo.4578539)** · Santosh Thoduka, Juergen Gall, Paul G. Plöger (2021) · CC BY 4.0 · [HSR](https://sthoduka.github.io/motion_anomaly_detection/) · [Camera](https://github.com/sthoduka/motion_anomaly_detection/blob/204d91e1ea0f7012e27400fb0842e44debc035f2/apps/robot_render/rgb_camera_calibration.txt). 本を棚に置く実験の一部をWebPに変換し、深度の標本、センサー記録、モデルの警報を表示しました。カメラの内部パラメータは研究チームの公開資料を使いました。
* **Amazon.com, Inc. – [ARMBench](https://www.armbench.com/)** · CC BY 4.0 · [Defect video](https://huggingface.co/datasets/amazon/armbench-defect-video) · [Stow success](https://huggingface.co/datasets/amazon/armbench-stow-success-prediction) · [Blade insertion](https://huggingface.co/datasets/amazon/armbench-blade-insertion-affordance). 梱包の映像は抜粋と拡大を行い、移動方向と元の注釈時点を表示しました。棚入れでは写真と過去の記録から算出した点検順位、工具挿入では歪み補正した写真と深度、丸めたアームと押し板の位置を表示します。3種の記録は別々の作業です。 [Chaitanya Mitash et al. (2023)](https://arxiv.org/abs/2303.16382) · [Nicolas Hudson et al. (2025)](https://arxiv.org/abs/2505.04572).

## USB-A · エピソード0

Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou, Joseph Thekinen · [REBOOT](https://nanayawoa.github.io/REBOOT/) (2026) · [USB-A_recovery_install](https://huggingface.co/datasets/REBOOT26/USB-A_recovery_install/tree/cfa3498a3982eb24554e88e77140247871eee3eb)

エピソード0の2区間を使用。手首映像と作業台を切り出した画像を再圧縮し、抽出した深度と関節の記録を同期しました。中点の線と画像内のずれは追加分析です。

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache 2.0](../LICENSE) · [connector.py](../research/handling/connector.py) · [usb-pair.bin](industry/usb-pair.bin) · [usb-pair.jpg](industry/usb-pair.jpg) · [USB](../docs/images/usb.ja.jpg)

## AddArt Billboards · Rennes

広告の映像に追跡結果と仮想の柱を重ねた画面 · [AddArt Billboards](https://huggingface.co/datasets/vogloblinsky/addart-billboards/tree/5ed4324ced2fe163fcf9a11c7b9ffba2e5b982e7) · © Vincent Ogloblinsky · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[IMG_2426 · IMG_2428 · IMG_9928](../research/signs/README.md) · [WebP](../research/signs/frames/) · [JPEG](previews/signs-preview.jpg)

## カメラの視野比較

[NavWareSet](previews/field-corner.jpg) · [2台の映像](previews/field-corner.mp4) · [シカゴ](previews/field-chicago.jpg) · [渋谷](previews/field-tokyo.jpg) · [タリン工科大学](previews/field-campus.jpg) · [ローザンヌ](previews/field-market.jpg) · [フリック](previews/field-frick.jpg) · [駐車場](previews/field-parking.jpg) · [松島](previews/field-songdo.jpg) · [屋内ドローン](previews/field-flight.jpg)

Fonod et al., [Songdo Traffic v3](https://doi.org/10.5281/zenodo.24528900) · Rosner et al., [Multimodal dataset for indoor 3D drone tracking](https://doi.org/10.1038/s41597-025-04521-y), *Scientific Data* **12**, 257 (2025) · [DPJAIT](https://doi.org/10.5281/zenodo.14748573) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [3D + RGB](../field-view/SOURCES.md#songdo-junction)

縮小した撮影映像と同時刻の3Dモデルを並べました。NavWareSetとタリン工科大学の資料はCC BY 4.0、シカゴと渋谷の映像はCC BY-SA 4.0に従います。[出典、編集内容、地図の帰属表示](../field-view/SOURCES.md)をご覧ください。

[バス停](previews/field-depot.jpg) · [MEVA, Kitware, Inc. & IARPA](../field-view/SOURCES.md#mutc-bus-shelter) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[屋上カメラ](previews/field-sion.jpg) · [Gilbert Maître, PTZcalDB](https://doi.org/10.23728/b2share.1474166f2e024413a181089253d58a83) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [©swisstopo](../field-view/SOURCES.md#sion-rooftop)

[ロビー横断](previews/field-atrium.jpg) · [TBDLab Admin, CMU · Set 2](https://doi.org/10.1184/R1/25745987.v3) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [3D](../field-view/SOURCES.md#atrium-crossing)

[横断歩道の配送ロボット](previews/field-tallinn.jpg) · [Sillerkiil · Tallinn 2022 · adapted](../field-view/SOURCES.md#tallinn-crossing) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [Republic of Estonia Land and Spatial Development Board · Orthophotos & elevation data 2022](https://geoportaal.maaruum.ee/opendata-licence).

[物流倉庫の死角](previews/field-warehouse.jpg) · [Awasthi et al. · THUIL · MD21 · adapted](../field-view/SOURCES.md#an-indoor-drone-and-a-worker) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[3つのレンズで見た駐車場](previews/field-lenses.jpg) · [Vasileiadis, Savva & Kyrkou · KIOS · Waypoint 2 · adapted](../field-view/SOURCES.md#three-lenses-on-a-drone) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[JB3D · Dortmund](previews/field-plaza.jpg) · [Hermann et al. · 2026 · adapted](../field-view/SOURCES.md#dortmund-entrance-plaza) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[車載カメラとLiDARによる再構成、画風の変換](previews/field-drive.jpg) · [同じ道を2つの画風で比較](previews/field-styles-drive.jpg) · [Rupert Polley et al. · FZI Forschungszentrum Informatik · FZI-AURA 1.0.3](../field-view/SOURCES.md#a-car-with-eight-cameras) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
