[English](ceiling.md)　·　[한국어](ceiling.ko.md)　·　**日本語**

# 人物の枠の上部を見れば、ヘルメットは見つかるか

[検証計画](../research/ceiling-plan.json) · [推論前に公開したコミット](https://github.com/aetherion-dt/aetherion-edge-vision/tree/e23f49bcb79cff411ef8973671f7435762ed584c) · [切り出し方の比較](focus.ja.md) · [配布元の記録](https://data.mendeley.com/datasets/3gsccdgbjw/1)

[**橋の工事の4秒地点を開く**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=scene&sample=bridge&at=4) · [倉庫での評価結果](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=study) · [この端末で実行](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=local&sample=bridge&at=4) · [画素値をそろえる実験](ceiling-pixels.ja.md)

**今回の主比較では、候補を人物に結び付ける領域を変えても、未着用の検出は増えませんでした。** 人物ごとに切り出した画像をYOLO26s PPEに入力したところ、上部40%を使う方法でも胴体の向きを使う方法でも、未着用の正解59件のうち同じ10件が一致しました。どこで見逃したのか、正解ごとに追ってみました。研究用です。実際の安全判断には使用しないでください。

## 59件のうち43件は、人物に結び付ける前に候補から外れた

| 各段階で条件を満たす未着用の正解数 | 上部40% | 胴体の向き |
|---|---:|---:|
| 同じ分類の候補が近くにある・IoU ≥ 0.10 | 23 | 23 |
| 候補の枠が十分に重なる・IoU ≥ 0.50 | 16 | 16 |
| 1人だけの領域に入り、切り出した人物とも一致 | 11 | 11 |
| その人物の未着用候補の中で最高点 | 11 | 11 |
| 着用の信号と競合しない | 10 | 10 |
| 最終的に1対1で一致 | 10 | 10 |

表の単位は**正解ラベルの件数**です。途中では1つの候補が複数の正解に重なる場合があります。43件については、分類が同じでIoUが0.50以上の候補が初めからありませんでした。検出そのものの見逃し、枠のずれ、分類の誤りが考えられます。対応付けの領域を変えるだけでは、この43件は拾えません。

未着用とした17件中10件が正解で、適合率は58.8%でした。正解59件中10件を捉えたので再現率は16.9%です。一方、判定を保留したのは人物枠136件のうち50件で、内訳は信号なし49件、信号の競合1件でした。胴体の向きが使えたのは122件です。対応する姿勢がなかった11件と関節の位置が不確かだった3件では上部40%を使いました。

[![倉庫での対応付け、段階別の件数、連続12フレームごとの集計](images/ceiling/study.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=study&target=noHelmet&pair=orientation)

## 切り出す範囲と胴体の向きは、それぞれ何を変えたか

| 元画像640 × 640で変えた条件 | 未着用の一致 / 59 | 未着用の余分な予測 | 着用の一致 / 66 | 着用の余分な予測 | 保留 / 136 |
|---|---:|---:|---:|---:|---:|
| YOLO26s PPE・上部 → 胴体の向き | 10 → 10 | 7 → 7 | 43 → 43 | 26 → 26 | 50 → 50 |
| YOLO26s PPE・全体 → 人物ごとに拡大 | 2 → 10 | 1 → 7 | 51 → 43 | 17 → 26 | 65 → 50 |
| YOLO11n PPE・上部 → 胴体の向き | 0 → 0 | 44 → 46 | 16 → 16 | 49 → 49 | 27 → 25 |
| RF-DETR + DINOv2・上部 → 胴体の向き | 39 → 41 | 15 → 15 | 58 → 58 | 3 → 3 | 21 → 19 |
| RF-DETR + DINOv2・真上 → 胴体の向き | 41 → 41 | 15 → 15 | 56 → 58 | 3 → 3 | 21 → 19 |

- 上部40%のルールを固定し、[切り出す範囲を変えました](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=study&pair=crop)。YOLO26s PPEは未着用を新たに8件捉えた一方、着用を新たに8件見逃しました。どちらの分類でも正解と対応しない予測が増え、装備検出の実行回数は72回から136回に増えました。
- [頭部を検出してから着用を分類する方法](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=study&model=rf&pair=orientation)では、胴体の向きを使うと未着用を2件多く捉えました。ただし、同じ大きさの円を[肩の真上に置いても](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=study&model=rf&pair=direction)、同じ2件を捉えました。胴体の傾きを反映した効果とまでは言えません。
- [画面全体を90度回転させた実験](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=study&model=rf&condition=roll&target=helmet)では、同じ組み合わせで着用の一致が13件から25件に増え、未着用は2件から1件に減りました。胴体を使えたのは人物枠133件のうち60件です。実際の転倒や別の現場での性能を示すものではありません。

この結果は1本の映像と設定したしきい値に依存します。モデルによって学習データや検出対象の枠の定義も異なります。全身の正解枠がないため、正しい人物に対応付けたかどうかを直接採点することはできません。初期設定は据え置きました。

## 画面で試せること

1. [橋の工事の4秒地点](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=scene&sample=bridge&at=4)で枠1を選びます。YOLO11nの事前計算では、候補の中心は上部40%に入りますが、胴体から求めた円からは約14画素外れます。「結果が変わる次の例」を押すと人物枠が重なる例も確認できます。
2. [模式図](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=lab&angle=90&zoom=0)を90度傾け、肩の1点を不確かにしてみてください。右側でも上部40%を使うようになります。図は説明用の合成例で、AIは実行していません。
3. [ブラウザーで推論を実行](ceiling-pixels.ja.md)し、動画と同じ時刻の基準画像で比べます。手元のファイルやカメラの画像はブラウザー内で処理します。

<picture>
  <source media="(max-width: 600px)" srcset="images/ceiling/phone.ja.jpg">
  <img src="images/ceiling/scene.ja.jpg" alt="橋の作業員で、枠の上部は着用候補、胴体の向きでは判定保留となる例">
</picture>

[公開した3点の出典と変更内容](../media/SOURCES.ja.md#focus)・橋の映像はMikael Maffei / Sounds of Changesによるものです。[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。この3点は正解ラベルのない開発用の例で、倉庫の集計から除外しています。

![傾きと信号を変えて対応付けを確認する模式図](images/ceiling/lab.ja.jpg)

[集計データ](../outputs/ceiling.json)・[ブラウザーの検査](../research/check-ceiling.cjs)・[公開前のテスト](../test_ceiling_release.py)。元画像、縮小、回転の各条件で48通りを計算しました。CPUで2回実行し、手元の結果ファイルと実行情報がバイト単位で一致しました。

## 何を 1 件と数えるか

テスト用の 72 枚は、倉庫の天井カメラが撮影した **1 本の映像** から連続して切り出した 640 × 640 ピクセルの画像です。着用を示す枠が 66 個、未着用を示す枠が 59 個あります。同じ人が何度も映り得ます。正解データに人物の識別情報や全身の枠はなく、作業者の実人数や規則違反の有無は判断できません。モデルの訓練データとの重複も不明です。[遠距離映像の収集](../research/field-intake.ja.md)の実績には含めません。安全の判断には使わないでください。

配布ファイルに含まれる二つの資料のうち、使用するのはサラマンカ大学 Esalab の倉庫映像のみです。実験の設計時にはファイルの一覧と正解ラベルの件数を確認しました。画像を復号したりモデルの出力を確認したりする前に、[手順](../research/ceiling-plan.json)を公開しました。

| 倉庫映像のフレーム番号 | 用途 |
|---|---|
| 1〜570 | 訓練用、メタデータのみ確認 |
| 571〜580 | 境界で除外 |
| 581〜733 | 検証用、メタデータのみ確認 |
| 734〜743 | 境界で除外 |
| 744〜815 | 公式テスト用の 72 枚すべて |

`roboflow_split` は過去の書き出し時の区分です。現在のテスト用 72 枚に対し、訓練 52 枚、検証 11 枚、テスト 9 枚と記録されています。`split_manifest.json` の時系列の割り当てと COCO のテスト用フォルダーの **両方が一致** することを確認します。別の出典のテスト写真 706 枚は除外します。配布元の COCO 分類では 0 が未着用の `head`、1 が着用の `helmet` です。解析時には名前で区別します。

## 比較の手順

1. 一部が重なる二つの領域に分け、YOLO26s で人物を検出します。スコアが 0.35 以上の枠を最大四つ残します。人物を検出できなければ着用の有無は推定しません。画面全体、二分割、広めの切り出し、狭めの切り出しを比較します。モデルと切り出し方が同じなら、候補を固定して人物との対応付けだけを変えます。
2. **上部**は人物枠の上から 40%、**枠全体**は人物枠の全域、**鉛直**は肩の上に置く円、**体軸**は腰から肩へ向かう方向に同じ距離だけ移した円です。後の二つは YOLO26n-pose が検出した両肩と左右の股関節の 4 点から求めます。姿勢が検出できない場合、点の信頼度が低い場合、胴が極端に短く映る場合は上部の条件に戻します。[式と判定条件](../research/ceiling-plan.json)は事前に固定しました。顔の特徴点やフレームをまたぐ個人の識別は使いません。
3. 候補の中心が 1 人分の領域だけに入り、特定の人物を切り出した場合はその人物とも一致することを条件とします。着用と未着用でそれぞれ最高スコアの候補を残します。両者が競合する場合や根拠がない場合は保留します。残った枠をクラスごとにスコア順で正解と一対一に対応付けます。重なり率（IoU）は 0.50 以上とします。
4. 主な比較は、狭めに切り出した同じ YOLO26s PPE の候補に対して、**上部 → 体軸** に変更した結果です。上部の条件を固定して **画面全体 → 狭めの切り出し** に変えた効果も別に集計します。新たに拾えた枠、取りこぼした枠、正解に対応しない予測、判定を保留した人物枠を区別します。YOLO11n PPE と RF-DETR Small に DINOv2 ベースの分類器を組み合わせた手法も調べます。縦横を半分にした画像、時計回りに 90 度回転した画像は人工的な試験条件です。12 枚ずつに分けた六つの区間もすべて同じ映像です。

補足の分析では各正解枠について、同じクラスに近い候補があるか（IoU 0.10 以上）、0.50 に達したか、人物と結び付いたか、最高スコアとして残ったか、競合がないか、最後に一対一の対応が付いたかを順に調べます。最後の段階までは一つの候補が複数の正解に重なり得ます。0.10 だけで検出成功にはしません。見逃した正解枠と判定を保留した人物枠では分母が異なります。

[姿勢情報を使うヘルメット検出](https://doi.org/10.1038/s41598-026-66580-4)と[産業用 CCTV の撮影環境の違いと時系列分割](https://doi.org/10.3390/app162110544)を踏まえて問いを立てました。領域の決め方は本実験で独自に設計しました。論文の画像は使わず、論文の学習結果や評価値の再現も行っていません。

## 手元で再現する

[入力の確認](../research/ceiling_input.py) · [領域の計算](../research/ceiling_rules.py) · [CPU 推論](../research/ceiling_run.py) · [集計](../research/ceiling_report.py) · [合成データによるテスト](../test_ceiling.py)

下記の利用条件を確認してください。プロジェクトのルートで Python 3.12.11 と POSIX シェルを使用します。同一ファイルが手元にあれば `--fetch` の 2 行は不要です。最初のコマンドはハッシュ検証のため配布元の ZIP 全体を取得します。画像を復号するのは上記のテスト用資料だけです。次のコマンドは ONNX ファイルを六つ取得します。推論はオフラインで行います。実行ごとに新しいディレクトリを使い、`work/` の中身は公開しないでください。

```sh
python3.12 -S -m unittest test_ceiling
python3.12 -m venv work/ceiling/env
py=work/ceiling/env/bin/python
"$py" -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 \
  onnxruntime==1.32.0 pillow==13.0.0
"$py" -S research/ceiling_input.py --fetch dataset
"$py" -S research/ceiling_input.py --fetch graphs
"$py" -S research/ceiling_input.py
"$py" research/ceiling_run.py --run first
"$py" research/ceiling_run.py --run second
cmp work/ceiling/first/local.jsonl work/ceiling/second/local.jsonl
cmp work/ceiling/first/meta.json work/ceiling/second/meta.json
"$py" -S research/ceiling_report.py --recount
```

## 出典と利用条件

[プロジェクトのコード](../LICENSE)とモデルの重みには別々の利用条件があります。フレームワーク、訓練データ、基盤となる重みの条件も確認してください。倉庫の資料、モデルファイル、画像内の位置座標、個別の判定結果は端末内に置きます。

[Arturo Álvarez Sánchez, Sergio García González, David Cruz García & Gabriel Villarrubia González (2026). *Helmet Detection Dataset for Industrial Warehouses: Hard Hat Workers Extended with Proprietary Warehouse Video Frames*, v1, Mendeley Data](https://doi.org/10.17632/3gsccdgbjw.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO26n-pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

[RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) · Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
