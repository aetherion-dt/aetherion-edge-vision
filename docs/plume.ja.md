[English](plume.md)　·　[한국어](plume.ko.md)　·　**日本語**

# もう一度確認すると炎や煙の信号はどう変わるか

[事前に決めた比較方法と入力資料](../research/plume-plan.json) · [重みの読み取り](../research/plume_parameters.py) · [必要に応じて使う変換ツール](../research/plume_export.py) · [公開映像で練習](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=warehouse&reveal=1)

**[実験室の映像6本とセンサー記録を見る](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja)** · [収録日を分けて評価した別の実験](indoor.ja.md)。以下のFIRESENSEの49本とは別に集計しました。

## 49 件の映像で何が変わったか

[**炎の検出結果を並べて見る ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=study&task=flame) · [煙](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=study&task=smoke) · [入力サイズだけを変える](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=study&task=flame&a=viewer640&b=viewer) · [判定条件だけを変える](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=study&task=flame&a=viewer&b=viewer&rule=pair)

最も大きな差が出たのは、**検出対象が映っていない映像**でした。炎のない 16 件のうち、両モデルが反応したのは同じ 2 件です。従来の 640 ピクセルのモデルだけが反応したのは 13 件で、残りの 1 件ではどちらも反応しませんでした。煙のない 9 件では、従来の 320 ピクセルのモデルだけが 3 件に反応し、残る 6 件ではどちらも信号を出しませんでした。

![炎の映像 27 件について、両方のモデルが反応した件数と片方だけが反応した件数を示す実際の画面](images/plume/study.ja.jpg)

表は **信号が出た件数 / 条件に該当する映像の総数** です。対象が映っている列では分子が大きいほど、映っていない列では小さいほど良い結果です。毎秒 5 回、それぞれの時点で両モデルに同じフレームを入力しました。連続する 3 時点のうち、異なる 2 フレームでスコアが 0.25 以上になったら信号とする条件を事前に定めました。この条件で映像全体の判定を保留した例はありません。

| モデルと入力サイズ | 炎あり | 炎なし | 煙あり | 煙なし |
|---|---:|---:|---:|---:|
| Flame 640 | 11/11 | 15/16 | — | — |
| Flame + smoke 320 | 11/11 | 10/16 | 13/13 | 3/9 |
| D-Fire YOLOv8n 640 | 11/11 | 7/16 | 13/13 | 3/9 |
| Lookout YOLO11n 1280 | — | — | 13/13 | 2/9 |
| Fire Viewer YOLO26s 640 | 11/11 | 3/16 | 13/13 | 0/9 |
| Fire Viewer YOLO26s 928 | 11/11 | 2/16 | 13/13 | 0/9 |

**入力サイズの違いでどこまで説明できるか。** YOLO26s の重みを固定して、入力を 640 ピクセルから 928 ピクセルに変えると、炎のない映像での反応は 16 件中 3 件から 2 件になりました。煙のない映像ではどちらも 9 件中 0 件です。928 ピクセルのまま 1 回の反応で判定すると、炎のない 4 件で信号が出ました。2 回の反応を条件にすると 2 件に減りました。炎のある 11 件には、どちらの条件でも反応しました。2 回の枠の位置が異なっても信号として数えます。同じ物体を追跡したとは限りません。

**毎秒 1 回に減らすとどうなるか。** [最初の観測時刻を 0.2 秒刻みでずらせます。](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=study&task=smoke&hz=1&phase=2) 5 通りの開始位置を試すと、従来の煙モデルが反応したのは、煙のある 13 件中 12〜13 件、煙のない 9 件中 0〜1 件でした。炎のない 16 件では、従来の炎モデルが 12〜15 件、YOLO26s 928 が 1〜2 件に反応しました。2 回の反応に許容される間隔は 5 Hz で最長 0.4 秒、1 Hz で最長 2 秒です。観測頻度と確認に使える時間が同時に変わります。5 通りとも同じ映像を使っています。

**結果を読む際の注意点**　正解ラベルは映像 1 件につき一つです。炎のある映像で別の物体や別の時刻に反応しても、検出できたと数えることがあります。訓練データとの重複や撮影場面どうしの関連もすべては確認できません。この少数の事例から、新しい現場での優劣、検出の遅れ、1 時間あたりの誤報数は判断できません。安全の判断や緊急通報には使わないでください。

## 画面で確かめる三つの方法

1. [**8 件の映像例**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=scene&clip=windsor&tick=15)から駐車場の 3.00 秒を開き、煙に対する反応を比べます。**次の違い**を押すと判定が分かれた時点に移ります。片方の画像を押すと両方が拡大されます。スマートフォンでは **縦に並べる** をお試しください。棒は計算済みのスコア、点は選んだ条件で信号が出た時点です。最高スコアがしきい値以上のときに、その枠を表示します。拡大しても再推論はしません。
2. [**49 件の検証**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=study&task=smoke&filter=gaps&row=S%2B02)では、ブラウザーが匿名化したスコアを読み込み、件数を再集計します。行を選ぶとスコアの推移を確認できます。新しいフレームがない時点も 1 枠を占めます。同じ画像を 2 回目の根拠にすることはできません。この画面では FIRESENSE の原映像を読み込みません。
3. [**ブラウザーで実行**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=local&task=smoke)で公開映像、手元の動画、カメラから入力を選び、**両方を実行** を押します。二つのモデルが同じ画像を 1 枚ずつ解析します。公開映像を一時停止すると、その時刻に CPU で計算したスコアと、このブラウザーで得たスコアを並べて確認できます。動画の復号や数値演算の違いで、値に差が出ることがあります。

<picture>
  <source media="(max-width: 600px)" srcset="images/plume/phone.ja.jpg">
  <img src="images/plume/scene.ja.jpg" alt="公開された駐車場映像の 3.00 秒を計算した画面。右側だけに煙の信号が出ています。">
</picture>

8 件の映像例は 7 本の原映像から抜粋しました。住宅の屋根と正面は同じ映像です。練習用の映像に正解ラベルはなく、上の 49 件の集計にも含みません。高速道路のように予想外の信号を確認できる場面もあります。

![Chrome で同じ公開映像を二つの ONNX モデルに入力し、CPU での計算済みスコアと比較した画面](images/plume/live.ja.jpg)

<sub>Chrome で撮影 · 映像の抜粋、サムネイル、枠の追加 · [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm), Huangdan2060, Media News, Local Black Biz, Vandross01 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · LarsMueller, Mostafameraji · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [映像の出典とクレジット](../media/SOURCES.ja.md)</sub>

ブラウザーでの実行を開くと、その場で取得できる二つのモデルが選択されています。映像例の **この映像で推論を実行** を押すと、選択したモデルを引き継ぎます。YOLO26s には下記の手順で作成した `work/plume/viewer640.onnx` または `work/plume/viewer.onnx` を手元で指定してください。ハッシュが一致しなければ実行を止めます。変換のいらない四つの公開 ONNX ファイルから選ぶこともできます。実行用ファイルとモデルは記載の配布元から取得します。入力動画、カメラの画像、ローカルのファイル名、選択したモデルファイルはアップロードしません。**停止して消去** を押すか、画面を切り替えるか、タブを非表示にするとカメラの接続を切ります。永続的な識別子は付与しません。

[ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) は MIT ライセンスです。[検証用の一覧](../outputs/plume-assets.json)に実行用ファイルとモデルのハッシュがあります。WebGPU を選んでも WASM に切り替わる場合があります。表示された実行方式だけでは GPU が担当した演算は特定できません。各画像の下のミリ秒値は、モデル 1 回の実行と出力の処理に要した時間です。初期化と動画の復号は含みません。二つのモデルは順番に実行します。

## 集計と実行を検証する

ファイルに記載されたフレーム数は合計 40,184 で、実際に復号できたのは 39,614 フレームでした。件数が異なった映像は 5 件です。[S−09](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=study&task=smoke&row=S-09) は記載が 748 に対し、復号できたのは 182 フレームでした。予定していた 8,783 時点のうち、S+02 の 34 時点には新しいフレームがありませんでした。CPU で 2 回、各 43,745 回の推論を行い、[スコアファイル](../outputs/plume.json)はバイト単位で一致しました。このファイルに 49 件の画像や位置を示す枠は含まれません。

[独立した再集計](../research/verify_plume.py) · [練習用スコア](../outputs/plume-scenes.json) · [回帰テスト](../test_plume_release.py) · [ブラウザーの検証](../research/check-plume.cjs) · [フレームの照合](../research/check-plume-sync.cjs) · [実行時の検証](../research/check-plume-live.cjs)

```sh
python3 -S research/verify_plume.py
python3 -S research/verify_plume.py --table
python3 -S research/plume_scenes.py
python3 -S -m unittest test_plume_release
```

```sh
python3 offline.py prepare --profile plume
python3 offline.py check --profile plume
python3 offline.py serve --profile plume --port 8846
```

スコアの再集計には Python 標準ライブラリだけを使います。条件 360 通りと順序を区別した比較 3,600 通りを検証します。オフラインで使う場合はサーバーの準備コマンドでモデル 4 ファイルと実行用 6 ファイルを一度ダウンロードします。サーバーを起動したまま `http://127.0.0.1:8846/plume.html?lang=ja` を開きます。準備後、デモは手元の端末で動きます。外部の参考リンクを開くには接続が必要です。

ブラウザーの検証は任意です。Node.js、Playwright Core、インストール済みの Chrome または Playwright WebKit を使います。フレームの照合には FFmpeg も必要です。別のターミナルでプロジェクトのルートに移動して実行します。対応する WebKit があれば `ENGINE=webkit` を指定して繰り返します。手元の変換済みモデルが二つとも用意できた場合に限り、実行時の検証に `TEST_CONVERTED=yes` を指定します。

```sh
node research/check-plume.cjs http://127.0.0.1:8846/
node research/check-plume-sync.cjs http://127.0.0.1:8846/
node research/check-plume-live.cjs http://127.0.0.1:8846/
```

[0.00秒から開く](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=scene&clip=windsor&tick=0)と、WebKitでは先頭フレームの表示通知が一度しか届かず、同じフレーム内に移動したときにタイムアウトすることがありました。再生画面でもブラウザーでの推論でも、いったん別の時刻へ進めてから先頭に戻し、表示時刻を確認します。途中の画像は画面に出さず、モデルにも渡しません。公開動画8本すべてで確認しました。時刻が同じでも[色の値がわずかに異なることがあります](ceiling-pixels.ja.md)。

Mac 1 台で Chrome と WebKit を確認し、画面上のスコアはそれぞれ 3,300 個すべてが一致しました。各ブラウザーで 330 時点の表示時刻と画像を検証しました。画像を 96 × 54 ピクセルに縮小し、RGB 各チャンネルの輪郭を正規化して FFmpeg で復号したフレームと比べました。前後それぞれ最大 4 フレームを含めた比較で、毎回、指定した時点の画像が最も近くなりました。デコーダー間ですべての画素が一致するという意味ではありません。実際のモデルと模擬カメラを使い、権限の拒否、映像の停止、接続の遅れなど 13 条件も検証しました。現場でのカメラの信頼性はこの検証では評価できません。

以下の手順は最初の推論より前に公開しました。空の作業ディレクトリから CPU での比較を終えた後、次のコマンドで 2 回の実行と練習用スコアを確認できます。

```sh
"$run" -S research/verify_plume.py --run first --other second
cmp work/plume/first/scores.json outputs/plume.json
"$run" research/plume_scenes.py --compute one
"$run" research/plume_scenes.py --compute two
cmp work/plume/scenes-one.json work/plume/scenes-two.json
cmp work/plume/scenes-one.json outputs/plume-scenes.json
```

## 2026年12月17日に確定した検証方法

計画を確定した時点で、49本のファイルのハッシュと、デコードした39,614コマの表示時刻を照合しました。変換の確認にはプログラムで生成したテストパターンを使いました。この時点でFIRESENSEの映像に対するモデルのスコアは見ていません。以下は結果を見る前に定めた分析手順です。

**映像1本を1件と数えます。** 配布元が示した正解は炎あり11本、炎なし16本、煙あり13本、煙なし9本です。二つの課題は別に扱います。炎なしという情報だけで煙の有無は判断できません。2017年7月31日公開のZenodoレコード836749を使います。メタデータに個別のバージョン番号はありません。

- 毎秒5回観測します。連続する3回の観測機会のうち、異なる二つの時点でスコアが0.25以上なら信号ありとします。同じ予測に対し、1回でも基準に達すれば信号ありとする規則と比べます。
- 炎は従来の「炎 640」、煙は「炎・煙 320」を基準に、Fire Viewer YOLO26sの公開設定である928ピクセル入力と比較します。入力サイズの影響を切り分けるため、同じYOLO26sの重みで640ピクセル入力も試します。D-Fire YOLOv8nは両方の課題、煙専用のYOLO11nは煙の課題だけに加えます。
- 対象が映った映像で信号が出た本数、映っていない映像で誤って信号が出た本数、モデル間の相違、判定保留を報告します。すべてのしきい値と、1 Hzでの五つの開始位置を示します。結果を見て初期設定を選ぶことはしません。
- 配布元の正解情報に開始時刻や位置の枠はありません。検出の遅れ、位置の精度、現場での時間当たりの誤報数は測れません。学習データ、撮影場所、映像間の重複は把握できない場合があります。研究用です。実際の安全判断や緊急通報には使わないでください。

## 出典と利用条件

FIRESENSE の原映像、学習済みの重み、変換済みモデルは配布しません。練習用映像の出典と条件は上記のとおりです。従来の2モデルのカードにはMIT、追加の3モデルのカードにはAGPL-3.0と記載されています。任意のローカル変換にはUltralytics 8.4.226を使います。利用前にフレームワーク、モデル、基盤モデルと学習資料の条件をそれぞれ確認してください。[プロジェクトのライセンス](../LICENSE)はこれら第三者の資料に対する権利を付与しません。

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
