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
