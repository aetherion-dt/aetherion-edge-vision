[English](transfer.md) · [한국어](transfer.ko.md) · [**日本語**](transfer.ja.md)

# 1か所だけ拡大するなら、どこを選びますか？

[**駐車場の写真で試す ↗**](https://vision.atrn.ai/transfer.html?lang=ja&camera=G340&choice=tap&region=01) · [2モデルを実行](https://vision.atrn.ai/transfer.html?lang=ja&camera=G423&choice=tap&region=08&pair=1#tfPair) · [画像を読み込まずに897枚分を再集計](https://vision.atrn.ai/transfer.html?lang=ja&study=1#tfStudy)

> 研究・教育用です。実際の安全判断には使わないでください。演出した場面を実際のカメラで撮影しています。

**今回の映像では、動きを手がかりにした方が多く見つかりました。** 3台のカメラに映った小さな人物の正解枠は1,074個です。YOLO26sで検出済みの領域を除き、動きが最も大きい場所を拡大すると151個が一致しました。仮想倉庫で拡大位置を学んだモデルに選ばせると80個でした。動きで選んだときに見逃した17個を新たに見つけた一方で、それまで見つけていた88個を見逃しました。

[![駐車場のG340、10秒の画像。区画01を追加すると5つの正解枠と一致します。](images/transfer/camera.ja.jpg)](https://vision.atrn.ai/transfer.html?lang=ja&camera=G340&choice=tap&region=01)

## 同じ画像で比べる

1. 駐車場のG340で10秒の画像を開きます。画像全体だけでは正解枠8個をすべて見逃します。**動きで選択**に切り替えると区画01で5個が一致します。このうち3個は小さな正解枠6個に含まれます。どの正解枠にも対応しない予測は2個です。
2. [学習モデルに切り替えます](https://vision.atrn.ai/transfer.html?lang=ja&camera=G340&choice=full)。同じ検出器で区画04を調べると一致は0個です。格子の明るさはモデルが拡大したい順番を示します。人物の検出確率とは別の値です。
3. 写真を押して好きな区画を選び、**大きく表示**で矢印キーを使って移動します。**元画像**で枠を消して確認できます。ここでは画像全体と追加の1区画を合わせ、すべての大きさの正解枠を数えます。

<details>
<summary>スマートフォンでの表示</summary>

[![スマートフォンの拡大画面と15個の区画ボタン](images/transfer/phone.ja.jpg)](https://vision.atrn.ai/transfer.html?lang=ja&camera=G340&choice=tap&region=01)

</details>

最初はCPUで事前に計算した結果を表示します。実行ボタンを押すと選んだモデルをダウンロードし、ブラウザ内で推論します。[通路の207秒の画像](https://vision.atrn.ai/transfer.html?lang=ja&camera=G423&choice=tap&region=08&pair=1#tfPair)で2つのモデルを実行してみてください。どちらも画像全体と区画08を使い、順に処理します。共有リンクを開くと保存された結果が表示されます。手元の端末での結果を見るにはもう一度実行してください。

[![同じ通路の区画をWASMで処理した2モデルの結果](images/transfer/run.ja.jpg)](https://vision.atrn.ai/transfer.html?lang=ja&camera=G423&choice=tap&region=08&pair=1#tfPair)

この通路の写真では、正解枠6個のうちそれぞれ3個と4個が一致します。**高さ1〜47ピクセルの正解枠はありません。** ブラウザでの推論例として掲載しており、主な比較の小さな枠の一致数には影響しません。例に使った3枚は実験前から公開していた写真です。

## 小さな正解枠1,074個を追う

集計画面では保存した数値だけを読み込み、ブラウザで合計を計算し直します。元の画像で高さが**1〜47ピクセル**の正解枠を数えます。同じ人が別の画像に映れば、その都度数えます。時刻やカメラをまたいで同一人物を結び付ける処理は行いません。

[主な比較](https://vision.atrn.ai/transfer.html?lang=ja&study=1#tfStudy) · [もう一つの検出器](https://vision.atrn.ai/transfer.html?lang=ja&study=1&studyModel=rf#tfStudy) · [実行前に固定した計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/5223c228f8ad49dcd62b43330a41c3abafb6f6df/research/zoom-transfer-plan.json)

[![897枚で新たに一致した数、失った数、両方が捉えた数とカメラごとの集計](images/transfer/study.ja.jpg)](https://vision.atrn.ai/transfer.html?lang=ja&study=1#tfStudy)

| 検出器 | 動きで選択 | 学習モデル | 新規 | 見逃し | 両方で一致 | 両方で見逃し | 差 |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 151 | 80 | 17 | 88 | 63 | 906 | −71 |
| RF-DETR Seg Nano | 127 | 58 | 14 | 83 | 44 | 933 | −69 |

動きで選ぶ方法から学習モデルに替えると、小さな正解枠100個あたりの一致数はYOLO26sで **6.61個**、RF-DETR Seg Nanoで **6.42個**減りました。全サイズで正解枠に対応しない予測は、**画像100枚あたり**それぞれ **20.85個**、**30.21個**減りました。二つの指標は分母が異なります。

**対応する正解枠のない予測を別に数える理由。** このデータでは特定の活動に絞って正解を付けています。人物の正解枠がない221枚でも、動きで選ぶ方法と学習モデルで、YOLO26sは197個と143個、RF-DETR Seg Nanoは220個と190個の枠を出しました。正解が付いていない人も映り得るため、これだけで誤報が減ったとは言えません。

### どのカメラが差に影響したのか

矢印は動きで選ぶ方法から学習モデルへ替えたときの変化です。右の2列はそのカメラを除いた後の一致数の差と、残る小さな正解枠の数です。G340とG424は同じ駐車場、G423は通路を映しています。

| カメラ | 小さな正解枠 | YOLO26s | RF-DETR Seg Nano | 除外後 · YOLO | 除外後 · RF |
| :-- | --: | --: | --: | --: | --: |
| G340 | 494 | 40 → 4 | 34 → 24 | −35 / 580 | −59 / 580 |
| G424 | 551 | 101 → 69 | 88 → 30 | −39 / 523 | −11 / 523 |
| G423 | 29 | 10 → 7 | 5 → 4 | −68 / 1,045 | −68 / 1,045 |

[![G424の113秒と、二つの選び方で各区画を選んだ回数](images/transfer/detail.ja.jpg)](https://vision.atrn.ai/transfer.html?lang=ja&study=1&trace=G424&sec=113#tfLine)

G424の113秒では選んだ区画が異なりますが、どちらも小さな正解枠3個をすべて見逃しました。一致数が増えた場面と減った場面に移動して、区画の違いが結果に表れた時刻を探してみてください。小さな正解枠がない区間の割合は横線で示します。集計区間は1〜59秒、60〜119秒、120〜179秒、180〜239秒、240〜299秒です。写真はカメラごとに1時点だけ用意しました。

[![小さな正解枠1,074個のうち動きで選ぶと151個、学習モデルでは80個が一致しました。格子は897枚で各区画を選んだ回数です。](images/transfer/card.ja.jpg)](https://vision.atrn.ai/transfer.html?lang=ja&study=1#tfStudy)

二つの図は色の尺度をそろえています。各マスはその区画を選んだ回数です。人が見つからなかった場合も数えます。 [公開した集計から図を作る](../research/render-transfer-card.cjs)

学習モデルは897回のうち、YOLO26sで **847回**、RF-DETR Seg Nanoで **891回**、最上段を選びました。動きで選ぶと、それぞれ566回と574回です。両者が同じ区画を選んだのは174回と240回でした。同じカメラで1秒ずつ隣り合う894組を比べると、区画を変えた回数は206→193回、211→255回でした。最上段への偏りは次に調べる手掛かりです。画面の配置が見逃しの原因かどうかは、この集計だけでは分かりません。

## 位置を覚えるだけで十分だったか

位置だけで学習すると毎回区画04を選びました。画像の情報も加えると、YOLO26sでは68個を新たに捉え、16個を失い、28個から80個に増えました。RF-DETR Seg Nanoでは46個を新たに捉え、6個を失い、18個から58個になりました。いずれも固定位置を上回りましたが、今回の映像では動きで選ぶ方法に届きませんでした。

検出器ごとに、左列は897枚での小さな正解枠との一致数です。右列は全サイズで正解枠に対応しない予測を**画像100枚あたり**で示します。どちらもIoU 0.50以上で集計しました。検出器ごとに設定が異なるため、同じ検出器の中で各行を比べてください。

| 選び方 | YOLO · 一致 | YOLO · 対応なし / 100 | RF · 一致 | RF · 対応なし / 100 |
| :-- | --: | --: | --: | --: |
| 全体のみ | 3 | 71.91 | 2 | 35.90 |
| 中央 | 14 | 83.72 | 7 | 52.51 |
| 等確率で選んだ期待値 | 25.67 | 83.92 | 20 | 49.42 |
| 動きが最大 | 138 | 137.90 | 114 | 113.82 |
| **検出範囲外の動きが最大** | **151** | **141.47** | **127** | **118.06** |
| 位置だけを学習 | 28 | 89.86 | 18 | 56.19 |
| 画像の手掛かりだけを学習 | 73 | 118.06 | 112 | 114.83 |
| 学習用の正解をずらした対照 | 3 | 73.47 | 2 | 37.12 |
| **学習モデル** | **80** | **120.62** | **58** | **87.85** |
| 正解を見て選んだ1区画 | 276 | 138.91 | 226 | 106.91 |
| 全体と15区画すべて | 290 | 218.17 | 239 | 201.11 |

等確率の行は15通りすべての結果の平均です。最後の2行は参考値です。一方は結果と正解を見てから1区画を選び、もう一方は16回すべての処理を使います。統合時に残る枠が変わるため、全区画を使っても常に一致が増えるとは限りません。

### 枠の重なりをどこまで求めるか

| 重なりの下限 | 小さな正解枠 | YOLO26s | RF-DETR Seg Nano |
| :-- | --: | --: | --: |
| IoU 0.30 | 1,074 | 214 → 114 | 204 → 108 |
| IoU 0.50 | 1,074 | 151 → 80 | 127 → 58 |
| IoU 0.70 | 1,074 | 44 → 23 | 24 → 11 |
| IoU 0.50 · キーフレーム | 149 | 19 → 7 | 21 → 6 |

矢印は動きで選ぶ方法から学習モデルへの変化です。IoUは二つの枠が重なる面積を、どちらか一方でも覆う面積で割った値です。区画と検出スコアは変えず、正解と予測の1対1の対応だけを計算し直しました。最後の行ではその後でキーフレームの印がある正解に絞りました。

## 実験の手順

**合成画像での学習。** 検出器ごとに[既存の線形モデル](selector.ja.md)を合成倉庫の全4組で学習し直しました。実写の画像や正解、時刻、カメラ番号は学習に使っていません。前の実験は合成画像2枚の両方に一致することが条件でした。今回はカメラの画像を1枚ずつ評価するので、二つの試験の数値は合算できません。

**拡大する前に選択。** 全体画像とその検出結果、直前0.5秒間の明るさの変化を使います。拡大後の結果や将来の画像、正解は使いません。主な比較では重なり合う15区画から480 × 480ピクセルの1区画だけを選びます。比較を再現できるよう実験ではすべての区画を処理しました。人物スコアの下限はYOLO26sで0.35、補足のRF-DETR Seg Nanoで0.50です。全体画像で一致した正解はそのまま残します。

**時刻と正解の確認。** 毎秒30フレームの映像を表示順に読み、1〜299秒の各時刻 s でフレーム番号30 × sとその15フレーム前を使いました。G423は最下行を下に8行複製しました。FFmpegで別に読み取った1,794枚の画素ハッシュはすべて一致しました。3,848個から完全な重複237個をまとめ、3,611個が残りました。高さ1〜47、48〜95、96ピクセル以上の順に1,074個、2,234個、303個です。99枚にあるIoU 0.80以上の異なる枠116組は残しました。一人に複数の正解枠が重なる場合があります。

**解釈の範囲。** 3本とも別の研究で調べた映像です。2台は同じ場所を撮影しており、隣り合う画像に同じ人が写ることもあります。結果はこの3本に限られます。別の現場や警報システムの性能は判断できません。

## 数字を確かめる

[集計表](../outputs/zoom-transfer.json) · [各秒の記録](../outputs/zoom-transfer-seconds.json) · [3枚の予測](../outputs/zoom-transfer-examples.json) · [復号と正解の検証](../outputs/zoom-transfer-alignment.json) · [ブラウザでの照合](../outputs/zoom-transfer-browsers.json)

CPUで独立に2回実行しました。各回とも検出器ごとに5回の予備実行を行い、28,704回（897 × 16 × 2）推論しました。入力画素、処理時間を除く検出記録、最終集計が一致しました。表には1回目の結果を使いました。集計表の各 `values` 行は15で割ります。各秒の記録、正解数、区画を選んだ回数はそのまま読めます。

**リポジトリのルートで再集計する。** Python 3.12を用意してください。最初の二つは標準ライブラリだけで動きます。単体テストにはNode.jsも必要です。映像も検出器のファイルも要りません。

~~~sh
python3.12 -S research/zoom_transfer.py --check outputs
python3.12 -S research/zoom_transfer_browsers.py
python3.12 -m unittest test_zoom_transfer
~~~

**手元で推論する。** Python 3.12で両モデルとブラウザの実行環境を取得し、`http://127.0.0.1:8787/transfer.html?lang=ja`を開きます。ブラウザの検証が終わるまでサーバーを起動しておきます。

~~~sh
python3.12 offline.py prepare --profile zoom
python3.12 offline.py check --profile zoom
python3.12 offline.py serve --profile zoom --port 8787
~~~

<details>
<summary>元の映像からCPUで2回実行する</summary>

Apple Silicon搭載のMacで新しいPython 3.12環境を用意します。ハッシュを固定したパッケージはこの環境用です。FFmpegを導入し、[撮影データ一覧](../research/tiles-plan.json)を確認して、新しい出力先を使います。映像は3本ともダウンロードされます。計測が中断した場合に限り計測コマンドに `--resume` を追加します。元の素材と中間記録は手元だけに保存してください。

~~~sh
python3.12 -m venv work/transfer/venv
. work/transfer/venv/bin/activate
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python offline.py prepare --profile zoom
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
python research/zoom_transfer_measure.py work/transfer/a
python research/zoom_transfer_measure.py work/transfer/b
python research/zoom_transfer.py --runs work/transfer/a work/transfer/b --out work/transfer/out
python research/zoom_transfer_examples.py --first work/transfer/a --folder work/transfer/out
python research/zoom_transfer_alignment.py --run work/transfer/a \
  --save work/transfer/out/zoom-transfer-alignment.json
python research/zoom_transfer.py --check work/transfer/out
~~~

</details>

### ブラウザとCPUで同じ結果になるか

3枚の写真でChromeのWASM、ChromeのWebGPU + WASM、WebKitのWASMを使って324回推論しました。全体画像と15区画をCPUの記録と照合した288件のうち、**65件で候補一覧の数値に差**がありました。候補数、一致した正解枠、対応のない予測数、学習モデルが選んだ区画は一致しました。別に36回の推論で学習モデルの選択経路も確認しました。互換性を調べたのはこの3枚だけです。897枚全部や他の端末での一致を保証するものではありません。

<details>
<summary>ブラウザで検証して画面を保存する</summary>

別のターミナルでNode.jsとインストール済みのChromeを使います。GPUの検証にはWebGPUが必要です。新しい出力先で1回実行してください。最後の二つのコマンドで、画面と3言語の図を `work/transfer/screens` に保存します。

~~~sh
mkdir -p work/transfer/qa
npm install --prefix work/transfer/qa playwright-core@1.66.0
export NODE_PATH="$PWD/work/transfer/qa/node_modules"
TRANSFER_AI=1 node research/check-transfer.cjs
node research/check-transfer-worker.cjs > work/transfer/ch.json
ZOOM_GPU=1 node research/check-transfer-worker.cjs > work/transfer/gpu.json
npm install --prefix work/transfer/qa/wk playwright-core@1.59.1
node work/transfer/qa/wk/node_modules/playwright-core/cli.js install webkit
NODE_PATH="$PWD/work/transfer/qa/wk/node_modules" ENGINE=webkit \
  node research/check-transfer-worker.cjs > work/transfer/wk.json
python3.12 research/zoom_transfer_browsers.py work/transfer/ch.json work/transfer/gpu.json \
  work/transfer/wk.json --save work/transfer/qa/zoom-transfer-browsers.json
node research/capture-transfer.cjs
node research/render-transfer-card.cjs
~~~

</details>

## データ、コード、重み

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · drops-123-r13 · Kitware Inc. / Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [出典と加工内容](../media/SOURCES.ja.md)

公開済みの3枚を切り抜いてサイズを調整し、明るさの変化を集計して、予測と正解の枠を重ねました。映像全体について公開するのは集計とハッシュだけです。元の映像、生の注釈ファイル、人物ごとの軌跡、個人の識別情報は含みません。

本プロジェクトのコードと[区画選択モデルの係数](../outputs/zoom-weights.json)はApache-2.0です。検出器の重みは別途取得します。配布元の表記はRF-DETR Seg NanoとそのONNX変換版がApache-2.0、YOLO26sがAGPL-3.0です。

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [研究コード](../research/zoom_transfer.py) · [プロジェクト概要](../README.ja.md)
