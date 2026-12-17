[English](tiles.md)　·　[한국어](tiles.ko.md)　·　**日本語**

# 画面を分割すると、同じ人に複数の枠。どれを残す？

[事前に定めた比較条件](../research/tiles-plan.json) · [駐車場の二つの時計](offsets.ja.md) · [これまでの追跡実験](bands.ja.md)

分割した画像の境目に人が立っていると、一人に複数の枠が付くことがあります。得点の高い枠から順に残して重複を除く NMS と、複数の画像から得た情報をまとめる SCAHI を比べます。**両者に同じ候補を渡し、残せる枠は各フレーム最大12個とします。** 新たに対応が付いた枠と、逆に見失った枠を別々に数えます。

## 比較の手順

1. 駐車場を二方向から撮った映像と通路の映像を、それぞれ5分間使います。1秒ごとに画面全体と、約20%ずつ重なるように四隅から切り出した4枚を解析します。モデルに入力する画像は毎回640 × 640ピクセルです。
2. YOLO26s が出力数を絞る直前の値をメモリー上で読みます。全体と4枚から集めた人物候補に、NMS と SCAHI F2 をそれぞれ適用します。F2 は分割した画像の内側の境界に近い情報の重みを下げます。注釈枠との重なりの比率（IoU）が0.50以上で、一対一に対応した数を調べます。
3. 画面全体だけ、分割画像だけ、枠の大きさも考慮する F3、別の検出器 YOLO11n も試します。上限を4個と24個に変え、人物の大きさや境界との位置関係で集計します。追跡では同じ NMS の結果を OC-SORT と ARC-SORT に渡し、1秒後も対応を保てるかを調べます。毎秒3回と1回の処理、意図的に入力を抜いた条件を分けます。

## この資料で分かる範囲

映像と注釈の分布を確認してから選んだ開発用の資料です。駐車場の2台は同じ時間帯に撮影しており、通路を含めてすべて同じ訓練施設です。通路は縦1,072ピクセルで、現場評価用の条件に届きません。カメラをまたいで人物を照合することはありません。

900時点の人物記録3,866件から、同一フレーム内で座標の等しい枠をまとめると3,629件になります。同じ人が何度も含まれます。注釈は特定の動作が中心で、周囲にいる人には枠が付かない場合があります。**対応のない候補をすべて誤検出と数えたり、現場での精度を推定したりすることはできません。** 研究用のため、安全に関する判断には使わないでください。

## 出典と利用条件

プレプリントの公開コードのうち、下記の CPU 用ファイルだけを使います。リポジトリ全体に同じライセンスが適用されるわけではありません。人物だけを対象にした応用例であり、論文のベンチマークの再現や最高性能を実証する試験には当たりません。[本プロジェクトのコード](../LICENSE)とモデルの重みの利用条件も異なります。

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · Kitware Inc. / Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [KPF](https://gitlab.kitware.com/meva/meva-data-repo/-/tree/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware)

[YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

S. Becker, J. Bayer, D. Münch, W. Hübner. [When Does Sliced Inference Pay Off? Resolution, Tiling and Dense Fusion for Small Object Detection](https://arxiv.org/abs/2611.12657) (2026). [scalespace.py](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/scahi/fusion/scalespace.py) · © 2026 Fraunhofer IOSB · [NOTICE](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/NOTICE) · [Apache-2.0](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/LICENSES/Apache-2.0.txt)

SHA-256 · [tiles-plan.json](../research/tiles-plan.json) · `35b134fd3d92298324353d4e892aeadc57e352676e9e3794bf27955448f6b10c`
