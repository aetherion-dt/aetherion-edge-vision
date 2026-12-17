[English](plume.md)　·　[한국어](plume.ko.md)　·　**日本語**

# もう一度確認すると炎や煙の信号はどう変わるか

[事前に決めた比較方法と入力資料](../research/plume-plan.json) · [重みの読み取り](../research/plume_parameters.py) · [必要に応じて使う変換ツール](../research/plume_export.py) · [公開映像で練習](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=warehouse&reveal=1)

## 2026年12月17日に確定した検証方法

計画を確定した時点で、49本のファイルのハッシュと、デコードした39,614コマの表示時刻を照合しました。変換の確認にはプログラムで生成したテストパターンを使いました。この時点でFIRESENSEの映像に対するモデルのスコアは見ていません。以下は結果を見る前に定めた分析手順です。

**映像1本を1件と数えます。** 配布元が示した正解は炎あり11本、炎なし16本、煙あり13本、煙なし9本です。二つの課題は別に扱います。炎なしという情報だけで煙の有無は判断できません。2017年7月31日公開のZenodoレコード836749を使います。メタデータに個別のバージョン番号はありません。

- 毎秒5回観測します。連続する3回の観測機会のうち、異なる二つの時点でスコアが0.25以上なら信号ありとします。同じ予測に対し、1回でも基準に達すれば信号ありとする規則と比べます。
- 炎は従来の「炎 640」、煙は「炎・煙 320」を基準に、Fire Viewer YOLO26sの公開設定である928ピクセル入力と比較します。入力サイズの影響を切り分けるため、同じYOLO26sの重みで640ピクセル入力も試します。D-Fire YOLOv8nは両方の課題、煙専用のYOLO11nは煙の課題だけに加えます。
- 対象が映った映像で信号が出た本数、映っていない映像で誤って信号が出た本数、モデル間の相違、判定保留を報告します。すべてのしきい値と、1 Hzでの五つの開始位置を示します。結果を見て初期設定を選ぶことはしません。
- 配布元の正解情報に開始時刻や位置の枠はありません。検出の遅れ、位置の精度、現場での時間当たりの誤報数は測れません。学習データ、撮影場所、映像間の重複は把握できない場合があります。研究用です。実際の安全判断や緊急通報には使わないでください。

## 出典と利用条件

本研究では元映像、学習済みの重み、変換済みモデルを配布しません。従来の2モデルのカードにはMIT、追加の3モデルのカードにはAGPL-3.0と記載されています。任意のローカル変換にはUltralytics 8.4.226を使います。利用前にフレームワーク、モデル、基盤モデルと学習資料の条件をそれぞれ確認してください。[プロジェクトのライセンス](../LICENSE)はこれら第三者の資料に対する権利を付与しません。

[FIRESENSE · Nikos Grammalidis, Kosmas Dimitropoulos, Enis Cetin](https://doi.org/10.5281/zenodo.836749) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Flame 640](https://huggingface.co/sumit96verma/fire_detection) · [Fire + smoke 320](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke) · [D-Fire YOLOv8n](https://huggingface.co/tanzfisch/fire-smoke-yolov8n-onnx) · [Lookout YOLO11n](https://huggingface.co/TianchenGuan/FireSmockDetect-models) · [Fire Viewer YOLO26s](https://huggingface.co/fireviewer/yolo26s-flame-smoke-V3-928px-v3-e30/tree/7aa537cdd47be36d628f8a9b5636caa4d98f0799) · [Ultralytics](https://www.ultralytics.com/license) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

## 手元の CPU で比較を再現する

[入力ファイルの確認と取得](../research/plume_fetch.py) · [時点ごとの記録](../research/plume_collect.py) · [映像ごとの集計](../research/plume_score.py) · [合成データによるテスト](../test_plume_protocol.py) · [推論前に公開した計画](https://github.com/aetherion-dt/aetherion-edge-vision/tree/a788dd74fbe2466d186466d5d8d691aa5be1f683)

プロジェクトのルートで作業します。ローカルディスクに新しい作業用フォルダーを用意し、Python 3.12.11 と FFmpeg、ffprobe の 8.1.1 を使います。以下は Apple シリコンで確認したパッケージのバージョンと POSIX シェルを前提としています。配布条件を読んだうえで、必要なものだけを `--fetch` で取得してください。同じファイルが手元にあれば該当行は不要です。引数を付けずに実行すると、ネットワークに接続せずにファイルを検証します。最初の単体テストは、NumPy または OpenCV がない場合はテンソルの検査を省きます。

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

任意の変換処理では、ハッシュを固定した一つのチェックポイントから指数移動平均の重みを取り出します。インストールしたモデルの構造と 708 項目を照合し、プログラムで生成した 2 種類の画像を使って、層を融合する前の PyTorch の出力と比較します。入力サイズごとに 2 回変換したところ、各サイズでハッシュが一致しました。4 通りの比較で絶対誤差の最大値は座標で 0.0053 ピクセル未満、スコアで 0.00000014 未満でした。これは変換に伴う誤差の確認です。グラフのハッシュが違うと処理は止まります。検査を通すために基準値を変更しないでください。

結果は `work/plume/` の下に実行名ごとに保存します。自分で開始した処理が中断し、保存済みの行が完全だと確認できた場合に限り `--resume` を使います。再現性は別の空フォルダーから試してください。同じ時点には全モデルに同じ画像を渡します。`-1` は新しいフレームがなかったことを示し、連続する 3 枠のうち 1 枠を使います。比較できる 2 時点が一度もなければ、観測スコアがすべて 0 でも判定を保留します。スコアは 10,000 倍して端数を切り捨てた値です。モデル間で共通の確率尺度としては扱えません。
