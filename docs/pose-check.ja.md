# 何度ずらしても同じ位置に出る関節は、正しいのか

[English](pose-check.md) · [한국어](pose-check.ko.md) · **日本語**

[境界線を動かす](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&detail=1&lang=ja)　·　[3種類を並べる](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&layout=trio&detail=1&lang=ja)　·　[検証グラフ](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=labels&lang=ja)　·　[動画で試す](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&clip=hall&lang=ja)

> **研究用の公開版です。安全の判断や緊急通報には使わないでください。**

[同じ写真でブラウザの読み取り設定を変えてみる](pixels.ja.md)

**電車のドアのそばにいる奥の乗客に注目してください。** 肩の上で境界線を動かし、左右のモデルを切り替えます。**並べて比較** で3種類を同時に確認できます。**表示を2.5倍に** は画面だけを拡大します。モデルに渡す範囲も変えるには実行設定で **中央を拡大** を選びます。

<picture>
  <source media="(max-width: 640px)" srcset="images/pose-check/phone.ja.jpg">
  <img src="images/pose-check/live.ja.jpg" alt="Chromeで駅の奥を拡大。大画面はその場で実行した結果、スマートフォン表示は保存した骨格です。" width="100%">
</picture>

<sub>Chrome · 大画面はWebGPU + WASMで実行 · スマートフォン表示はWASMの保存結果 · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [映像からの切り出し、拡大、結果の重ね合わせ](../media/SOURCES.ja.md)</sub>

## 手元の端末で試す

1. **計算済み** はChromeのWASMで保存した例です。[建築現場](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&photo=site&lang=ja)、[遠くの工事現場](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&photo=slab&lang=ja)、[転倒の再現](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&photo=forward&lang=ja)でも試せます。何も表示されなくても、人がいないとは限りません。
2. 実行設定でモデルを選び、**選んだモデルを実行** を押します。RFの重みだけで約163 MBあります。メモリに余裕がない場合はYOLOを1つ選び、WASMで試してください。上の画面では4画素ずらす検証を有効にし、同じ写真を各モデルで5回、計15回解析しました。
3. **手元の動画** と **カメラ** では、利用権限のある映像だけを使ってください。最初は骨格のみを表示します。顔の特徴点は表示せず、人物ごとのIDも保持しません。映像はタブ内で処理し、モデルと実行環境はHugging FaceとjsDelivrから取得する場合があります。停止すると入力を切り、結果を消去します。タブを隠すと個人の映像入力も終了します。

![WASMの保存例。同じ駅の静止画を3種類のモデルで比較。](images/pose-check/three.ja.jpg)

保存例の **3/4、2/2、7/9** は、検証対象となった姿勢のうち3方向以上で再現できた件数です。奥の乗客を全員見落としても2/2になることがあります。この写真に正解データはありません。同じ場面でも入力サイズとスコアの意味はモデルによって異なります。動画では処理が追いつかないとコマが飛びます。同じJPEGでもブラウザによって画素値が変わる場合があります。

## 繰り返し検出できた姿勢は正解と一致するか

モデルを動かす前に判定基準を公開しました。**COCO val2017** から、肩と腰の4点に正解座標のある写真246枚と人物の注釈がない写真50枚を選びました。対象が複数写っている写真は95枚です。対象469人のうち、少なくとも1点が隠れているのは153人、正解枠の高さが120画素未満なのは95人です。両方に該当する人もいます。画素数だけでは撮影距離は分かりません。

- **対象** は人物スコアが0.25以上、左右の肩と腰の4点がそれぞれ0.30以上の姿勢です。IoUが0.50以上の枠を1対1で対応付けます。残りのうち、この基準で注釈が不完全な人物だけに重なる予測は集計から外します。
- **再現** は画像を上下左右に4画素ずつずらし、座標を戻すと3方向以上で位置が一致した場合です。4点の距離の二乗平均平方根が元の予測枠の長辺の10%以内であることを求めます。
- **正解** は正解座標と比べ、正解枠の長辺の10%を許容範囲とします。候補を絞っても、最初の対応付けは変えません。比較のため、モデルごとに写真全体から同じ件数を人物スコア順に選びました。

| 元の解像度 | 採用件数 | ずらして選んだ正解数 | スコア順の正解数 | 差 | 95%ブートストラップ区間 |
|---|---:|---:|---:|---:|---:|
| YOLO11n Pose | 447 | 394 | 393 | +1 | [−3, +7] |
| YOLO26n Pose | 442 | 399 | 400 | −1 | [−6, +3] |
| RF-DETR Keypoint Preview | 586 | 411 | 410 | +1 | [−6, +8] |

![RF-DETRで位置をずらす方法とスコア順を比較。差の区間はゼロを含みます。](images/pose-check/audit.ja.jpg)

**どのモデルでも改善したとは言い切れません。** 写真単位で5,000回の復元抽出を行い、その都度採用件数を求め直しました。標準設定では推論を1回にしています。RFで4方向とも一致した510件のうち、正解の条件を満たしたのは389件でした。21件は関節の誤差が大きく、100件には対応する正解枠がありませんでした。注釈漏れや重複検出もあり、これだけでは誤検出と断定できません。

RFの正解 **411件** は、正解データ **469件** のうち拾えた件数であり、採用した予測 **586件** のうち正しかった件数でもあります。分母によって意味が変わります。グラフでは許容誤差を5%に絞った場合や縦横を半分にして戻した場合も確認できます。過去の検証で使った900枚は除きましたが、学習済みの写真が含まれる可能性があります。独自の指標であり、COCOの公式APや実環境の性能、転倒の再現率、モデルの順位は示しません。

## 集計の確認とオフライン実行

[事前計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/04c083b8d4cc64371e1f0cbb5704acc58b1b9eed/research/torso-plan.json) · [実行記録](../research/torso-runs.json) · [順位と件数](../research/torso-records.json) · [集計](../outputs/torso-check.json) · [画面の撮影](../research/capture-torso.cjs)

写真や重みを取得せずに、公開した順位と件数から集計を確認できます。Python 3.12.11、NumPy 2.2.6、Node.js 25を使用しました。CPUで各8,880回の推論を2度実施し、順位の記録と出力のハッシュが一致しました。

~~~sh
python research/torso_score.py
python -m unittest test_torso
node research/check-torso-core.cjs
~~~

下記のライセンスを確認し、ネット接続中に **prepare** を一度実行します。後の2つのコマンドはオフラインでも使えます。[127.0.0.1:8787](http://127.0.0.1:8787/browser.html?study=torso&lang=ja)を開いてください。サーバーはこの端末からのみ接続でき、評価用写真のキャッシュは公開しません。

~~~sh
python research/torso_offline.py prepare
python research/torso_offline.py check
python research/torso_offline.py serve --port 8787
~~~

システムのChromeではPlaywright Core 1.66.0、WebKit 26.4ではPlaywright 1.59.1のドライバーを使いました。各ブラウザに対応する環境を用意し、別のターミナルから実行します。仮想カメラを使い、ファイルやカメラの解放、再生位置の移動、各モデルへの共通入力を確認します。

~~~sh
node research/check-torso.cjs http://127.0.0.1:8787/
node research/check-torso-live.cjs http://127.0.0.1:8787/
GPU=1 node research/check-torso-live.cjs http://127.0.0.1:8787/
ENGINE=webkit node research/check-torso-live.cjs http://127.0.0.1:8787/
~~~

実験全体をやり直すには、取得した重みとmacOS arm64の環境で`opencv-python-headless==4.12.0.88`、ONNX Runtime 1.32.0、NumPy 2.2.6を使います。下の手順でRFの変換専用環境を作り、正解データと選定した写真を取得し、独立した2回の結果を照合します。一時ディレクトリは非公開で管理してください。機器やライブラリによってハッシュが変わることがあります。一致しなければ検証は停止します。

~~~sh
set -eu
umask 077
LAB=$(mktemp -d)
python research/torso_data.py --cache "$LAB" --fetch
python -m venv "$LAB/tools"
EX="$LAB/tools/bin/python"
"$EX" -m pip install -r research/torso-export.txt
CK="$LAB/rf-detr-keypoint-preview-xlarge.pth"
curl --fail --location --proto '=https' --proto-redir '=https' \
  https://repo.roboflow.com/rfdetr/rf-detr-keypoint-preview-xlarge.pth -o "$CK"
"$EX" -I -B research/torso_export.py "$CK" "$LAB/graph"
RF="$LAB/graph/rfdetr-keypoint-preview.onnx"
"$EX" -I -B research/torso_layout.py "$RF" work/offline/torso.safetensors
node research/check-torso-core.cjs work/offline/torso.safetensors
python research/torso_parity.py "$CK" --onnx "$RF" --export-python "$EX"
for pass in a b
do
  python research/torso_collect.py "$LAB/$pass.json" --cache "$LAB" --rf "$RF"
done
python research/torso_score.py --input "$LAB/a.json" --repeat "$LAB/b.json"
~~~

## コード、重み、写真の利用条件

- 独自コードは [Apache-2.0](../LICENSE)、[ONNX Runtime Web 1.31.1](https://github.com/microsoft/onnxruntime/blob/main/LICENSE) はMITです。[YOLO 2種類](camera-lab.ja.md) の重みには別途AGPL-3.0が適用されます。
- Roboflow, Inc.の [RF-DETR Keypoint Preview](https://rfdetr.roboflow.com/latest/learn/run/keypoints/) は [Apache-2.0](https://github.com/roboflow/rf-detr) です。1.13.2でONNXに変換し、初期値テンソル538個の中身を除いた [復元用の表](../outputs/torso-layout.json) を公開しました。ブラウザは [mnmlyによるFP32変換版](https://huggingface.co/mnmly/rfdetr-keypoint-preview-mlx-fp32/tree/ce617da80eed70b765b07b0a9988ecdaeaa6b9cd) を別途取得し、ファイルと復元したグラフのSHA-256を照合します。重み自体は同梱していません。この結果は当該プレビュー版に限ります。
- 人物のキーポイント注釈には [COCO Consortium](https://cocodataset.org/dataset/termsofuse.htm) のval2017 v1.0、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) を使用し、一部を抽出して分類と集計を行いました。写真の権利は別です。ライセンスID 4（[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)）の写真だけをローカルで処理し、評価写真は再配布していません。
