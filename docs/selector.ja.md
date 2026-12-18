[English](selector.md) · [한국어](selector.ko.md) · [**日本語**](selector.ja.md)

# 拡大する場所は学習できる？

[**2つの方法を比較**](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja) · [新たに一致した例](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja&filter=gain#slStudy) · [RF-DETRの見逃し](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja&detector=rf&filter=loss#slStudy) · [別の検出器](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja&detector=rf) · [画像で試す](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&policy=learned&model=1&refs=1)

> 研究・教育用です。評価に使った画像はすべて合成です。実際の安全判断には使わないでください。

**1か所だけ拡大するなら、どこを選びますか？** 合成映像の小さな正解枠2,872個のうち、YOLO26sが両方の画像で検出したのは、動きで選ぶと **0個**、別の場面で学習したモデルに選ばせると **11個（0.38%）** でした。残る **2,861個** は少なくとも片方で見逃しました。全サイズで正解枠に対応しない予測は画像100枚当たり **0.75個** 減りました。RF-DETR Seg Nanoではどちらも **5個** ですが、新たに4個を検出する一方で4個を見逃しました。

[![新たな一致と見逃し、同時刻の枠の配置図](images/selector/compare.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja)

**枠の高さによって結果が変わりました。** YOLO26sが両方で検出した数は1〜47ピクセルで11個、48〜95ピクセルで30個増え、96ピクセル以上で27個減りました。**全7,260個での純増は14個** です。RF-DETR Seg Nanoでは同じ順に変化なし、67個増、36個減でした。事前に主な評価対象としたのは小さな枠です。ほかの大きさで見逃しが増えていないかも調べました。

まずYOLO26sの新たな一致、またはRF-DETRの新たな見逃しを開き、カメラと時刻を選んで配置図の小さな正解枠を押してください。図は記録した座標から描いています。AとBを切り替え、拡大位置を変えると、他の枠への影響も分かります。ここでは保存済みのCPU予測を使って区画の選択と集計をブラウザでやり直します。映像や検出器の重みはダウンロードしません。選んだ時刻へのリンクをコピーしたり、表をCSVで保存したりできます。

<details>

<summary>スマートフォン表示</summary>

[![スマートフォンで15区画から選択](images/selector/mobile.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja#slStudy)

</details>

合成した倉庫の各場面をAとBの2通りに描きました。両方で同じ正解枠に人物検出が対応した場合に数えます。別の時刻に再び現れれば、もう一度数えます。元の画像で見えている範囲の高さが1〜47ピクセルの人物を主な比較対象にしました。正解枠と予測枠が重なる面積を両者の和集合の面積で割った値（IoU）が0.50以上なら対応を認めます。各枠は1画像につき一度だけ使います。

| 検出器 | 動き | 学習 | 新たに一致 | 新たに見逃し | 差し引き | 正解枠100個当たりの差 | 画像100枚当たりの不一致数の差 |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 0 | 11 | 11 | 0 | +11 | +0.38 | −0.75 |
| RF-DETR Seg Nano | 5 | 5 | 4 | 4 | 0 | 0.00 | −0.83 |

主な比較はYOLO26sのスコアしきい値を0.35に固定しました。入力サイズも異なるRF-DETR Seg Nanoでは0.50で別に確認しました。行ごとに、選び方を変えるとどの正解枠で一致や見逃しが増えたかを見てください。右端が正なら、全サイズで正解と対応しない予測が増えています。枠の重複やアノテーションの限界もこの数に影響します。

## 残り3組だけで学習

元データの学習用区分からカメラ76視点を使い、各視点で15時点と2通りの描画を選びました。毎回1組の全カメラと過去フレームを評価用に取り分け、残り3組だけで学習しました。各画像が評価に入るのは一度だけです。合計1,140組のうち98組には人物が映っていません。4組ともよく似た合成環境です。配置の異なる倉庫で同じ結果になるかは分かりません。実際のカメラでの性能は未検証です。

| 検出器 | 評価の組 | 小さな正解枠 | 動き | 学習 | 新たに一致 | 新たに見逃し | 差し引き | 正解枠100個当たりの差 | 画像100枚当たりの不一致数の差 |
| :-- | :-- | --: | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 000 / 001 | 919 | 0 | 6 | 6 | 0 | +6 | +0.65 | −0.53 |
| YOLO26s | 002 / 003 | 972 | 0 | 2 | 2 | 0 | +2 | +0.21 | +0.67 |
| YOLO26s | 004 / 005 | 657 | 0 | 3 | 3 | 0 | +3 | +0.46 | −1.23 |
| YOLO26s | 006 / 007 | 324 | 0 | 0 | 0 | 0 | 0 | 0.00 | −2.04 |
| RF-DETR Seg Nano | 000 / 001 | 919 | 4 | 5 | 4 | 3 | +1 | +0.11 | +1.23 |
| RF-DETR Seg Nano | 002 / 003 | 972 | 0 | 0 | 0 | 0 | 0 | 0.00 | −0.17 |
| RF-DETR Seg Nano | 004 / 005 | 657 | 0 | 0 | 0 | 0 | 0 | 0.00 | −1.40 |
| RF-DETR Seg Nano | 006 / 007 | 324 | 1 | 0 | 0 | 1 | −1 | −0.31 | −3.15 |

## 位置だけでも同じ結果になるか？

YOLO26sでは位置だけを学習すると小さな正解枠 **2個** 、動きと枠数だけで学習すると **8個** が両方で一致しました。すべての手掛かりを使うモデルは **2,280枚中2,066枚** で動きの規則と違う区画を選びました。AとBで同じ場所を選んだのは **1,140組中769組** です。画角が似ていると、固定の区画を選ぶだけでも有利になる場合があります。動きの効果を考える際は各組の結果も確認してください。

| 検出器 | 選択 | 1–47 px | 48–95 px | 96+ px | 不一致の予測 | 空の画像で | A/B同一区画 | 選択の変更 |
| :-- | :-- | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 全体のみ | 0 | 140 | 1,457 | 248 | 46 | — | — |
| YOLO26s | 無作為の平均 | 1.73 | 165.93 | 1,482.2 | 271.4 | 47.13 | — | — |
| YOLO26s | 動きで選択 | 0 | 185 | 1,521 | 319 | 53 | 499 | — |
| YOLO26s | 位置のみ | 2 | 182 | 1,492 | 292 | 47 | 1,140 | 2,102 |
| YOLO26s | 動きと枠のみ | 8 | 212 | 1,501 | 311 | 49 | 405 | 1,898 |
| YOLO26s | 学習の正解を移動 | 0 | 140 | 1,459 | 252 | 46 | 1,031 | 2,204 |
| YOLO26s | 学習モデル | 11 | 215 | 1,494 | 302 | 47 | 769 | 2,066 |
| RF-DETR Seg Nano | 全体のみ | 0 | 84 | 1,282 | 202 | 39 | — | — |
| RF-DETR Seg Nano | 無作為の平均 | 2.47 | 122.13 | 1,329.53 | 231.67 | 40.4 | — | — |
| RF-DETR Seg Nano | 動きで選択 | 5 | 130 | 1,393 | 277 | 49 | 489 | — |
| RF-DETR Seg Nano | 位置のみ | 2 | 148 | 1,355 | 251 | 39 | 1,140 | 2,105 |
| RF-DETR Seg Nano | 動きと枠のみ | 8 | 174 | 1,364 | 264 | 45 | 378 | 1,569 |
| RF-DETR Seg Nano | 学習の正解を移動 | 0 | 85 | 1,287 | 208 | 39 | 952 | 2,174 |
| RF-DETR Seg Nano | 学習モデル | 5 | 197 | 1,357 | 258 | 39 | 850 | 2,039 |

先頭の3列は高さ別の両画像での一致数です。正解枠数は順に2,872個、1,998個、2,390個です。不一致の予測は2,280枚全体の数で、次の列はそのうち無人の196枚に限った数です。最後の2列は両方で同じ位置を選んだ回数と、動きの規則から選択を変えた回数です。無作為の平均は、両方で同じ場所を選ぶ15通りをすべて集計しました。学習の正解をずらす条件では、15区画の正解を7つずつ循環移動して学習させました。

[![区画の選択分布、見逃しの内訳と対照条件](images/selector/folds.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja)

## 拡大位置を変えたら見つかったか？

学習モデルで区画を選んだYOLO26sが、少なくとも片方で見逃した小さな正解枠は **2,861個** です。そのうち **11個** は、両方で同じ区画を選んで検出できる位置が少なくとも1つありました。**2,592個** はどの区画でも両方で見逃しました。正解枠ごとに別々に調べています。2人を見つけるのに別々の区画が必要な場合もあるため、一度の拡大で検出できる数として足し合わせることはできません。

| 検出器 | 見逃し | 共通の1区画 | 別々の区画 | Aのみ | Bのみ | 両方不可 |
| :-- | --: | --: | --: | --: | --: | --: |
| YOLO26s | 2,861 | 11 | 0 | 255 | 3 | 2,592 |
| RF-DETR Seg Nano | 2,867 | 25 | 1 | 271 | 5 | 2,565 |

## 区画を決める時に使える情報

どちらも全体を調べてから、互いに重なる縦3行・横5列のうち1区画を480 × 480ピクセルで切り出します。動きの規則は全体で検出した人物の枠と周囲6ピクセルを除き、0.5秒前との輝度差が最大の場所を選びます。学習モデルは拡大前にAとBを1枚ずつ別々に処理します。正解、もう一方の画像、後続フレーム、拡大後の予測は選択に使いません。

各区画を67個の整数で表します。位置を表す15個と、映像から得た13個を使います。13個の内訳は全体・残った部分・除外した部分の動きを各3値にまとめた9個と、検出枠の中心を高さ別に数えた4個です。この13個と3つの行との交互作用39項も加えます。スコアは順位だけに使います。同点なら画面中央に近い区画、さらに同点なら番号の小さい区画を選びます。

学習時だけ、同じ区画を両方の画像で試します。全体のみの場合と比べて両方で新たに一致した小さな枠の数を、両入力の目標値にします。画像ごとに15区画の平均を引き、15倍して整数にします。学習行数をNとして、λ = 14,400 × Nのリッジ回帰を使います。正規方程式を有理数のまま解き、係数を10⁹倍して最も近い整数に丸めます。中間なら偶数を採用します。15個の整数の内積値で順位を決めます。選択肢を比較するためにオフラインでは全区画を計算しました。2回は選択した方式の検出器の呼び出し回数です。処理時間は別に測る必要があります。

## 別の画像でモデルを試す

[RF-DETR Seg Nano · WASM / WebGPU](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&policy=learned&model=1&refs=1) · [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&policy=learned&model=0&refs=1) · [手元の動画](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&view=local&input=file&start=learned&model=0) · [カメラ](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&view=local&input=camera&start=learned&model=0) · [元の比較](zoom.ja.md)

評価後に4組すべてで検出器ごとに区画選択モデルを学習し直しました。この係数は別の拡大デモだけで使います。最初は020・021のサンプルで保存済みの検出結果を表示します。**AIを実行**を押すと、この端末で検出器が動きます。下の画像はブラウザで実際にWASMを使って実行した画面です。サンプルの結果は上の表に含めていません。

[![別の合成画像でRF-DETR Seg Nanoと区画選択をブラウザ内のWASMで実行した結果](images/selector/run.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&policy=learned&model=1&refs=1)

手元で試す場合は、利用許可のある動画を選ぶか、カメラの接続を自分で許可します。過去の画像と比較できるように動画を再生してください。この方法には動きの値と全体の検出結果が必要です。映像はブラウザ内で処理します。実行ファイルや重みを取得するために通信する場合があります。**入力を閉じる** を押すとカメラを切断できます。

### ブラウザでも同じ区画を選んだか？

同じ端末で下記の環境ごとに、画像12枚に対して両検出器を実行しました。全体と選んだ1区画を合わせて144件の出力を確認しました。右端の4列は保存済みCPU結果と異なる画像の枚数です。15個の順位スコアのうち少なくとも1つ、選んだ区画、一致した正解枠の組み合わせ、不一致の予測数の各項目を調べました。0ならその項目は一致しています。枠の細かな座標は異なる場合があります。WebGPUはWASMと併用されることがあります。

| ブラウザ | 検出器 | 実行環境（枚） | 順位スコア | 選択区画 | 一致した正解枠 | 不一致数 |
| :-- | :-- | :-- | --: | --: | --: | --: |
| Chrome 159.0.8154.112 | YOLO26s | WASM (12) | 0 | 0 | 0 | 0 |
| Chrome 159.0.8154.112 | RF-DETR Seg Nano | WASM (12) | 0 | 0 | 0 | 0 |
| Chrome 159.0.8154.112 · GPUを指定 | YOLO26s | WebGPU + WASM (12) | 0 | 0 | 0 | 0 |
| Chrome 159.0.8154.112 · GPUを指定 | RF-DETR Seg Nano | WebGPU + WASM (12) | 0 | 0 | 0 | 0 |
| WebKit 26.4 | YOLO26s | WASM (12) | 0 | 0 | 0 | 0 |
| WebKit 26.4 | RF-DETR Seg Nano | WASM (12) | 0 | 0 | 0 | 0 |

[実行結果と順位スコア](../outputs/zoom-choice-devices.json) · [区画ごとの検算](../research/zoom_choice_devices.py)

## 再現と検算

入力数の確認後、データ収集中に追加実験の計画を固定しました。検出結果を見る前の時点です。先行する2回の測定のうち1回目を使います。ブラウザはファイルのハッシュを確認し、検出器2種と両方の画像で学習した4方式の選択を独立に計算し直します。整数スコア273,600個を順にSHA-256のハッシュで照合します。評価用の組を学習から除いた係数だけを使います。

[固定した計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/679348b5d0a693cf092f12722fead82b04c90771/research/zoom-selector-plan.json) · [検出枠と動き](../outputs/zoom-proposals.json) · [組ごとの係数と結果](../outputs/zoom-selector.json) · [デモ用係数](../outputs/zoom-weights.json)

[学習コード](../research/zoom_selector.py) · [ブラウザの順位計算](../zoom-route.js) · [独立した再計算](../selector-counts.js) · [テスト](../test_zoom_selector.py) · [画面の記録](../research/capture-selector.cjs)

`outcomes`は各値を15で割ります。3つの高さ区分ごとに両方で一致、Aのみ、Bのみ、両方で不一致、新たに一致、新たに見逃しの順です。新たな一致と見逃しは各行と`residual`との比較です。末尾の4値はA・Bの不一致の予測数と、そのうち無人画像での数です。他の集計配列はそのまま読みます。区画は左上から右下への行順です。

リポジトリの最上位でPython 3.12を使ってください。最初のコマンドには検出器も追加パッケージも不要です。学習し直す場合は新しい環境にNumPyを入れます。最後のコマンドは新規フォルダーにだけ2ファイルを書き込み、既存の結果を上書きしません。

~~~sh
python3 research/zoom_selector.py --check
python3 -m venv work/selector/fit
work/selector/fit/bin/python -m pip install numpy==2.2.6
work/selector/fit/bin/python research/zoom_selector.py --refit
work/selector/fit/bin/python research/zoom_selector.py --out work/selector/rebuilt
~~~

拡大実験のガイドに沿ってオフラインサーバーを起動し、Node.jsと対応ブラウザを準備してください。別のターミナルで検査します。撮影スクリプトは合成画像でブラウザ推論も実行します。

~~~sh
node research/check-selector.cjs
ENGINE=webkit node research/check-selector.cjs
ZOOM_AI=1 node research/check-zoom.cjs
ENGINE=webkit ZOOM_AI=1 node research/check-zoom.cjs
node research/capture-selector.cjs http://127.0.0.1:8787/
~~~

~~~sh
mkdir -p work/selector
ZOOM_ROUTE=1 node research/check-zoom-worker.cjs > work/selector/chrome.json
ZOOM_ROUTE=1 ZOOM_GPU=1 node research/check-zoom-worker.cjs > work/selector/gpu.json
ZOOM_ROUTE=1 ENGINE=webkit node research/check-zoom-worker.cjs > work/selector/webkit.json
python3 research/zoom_choice_devices.py --records work/selector/chrome.json work/selector/gpu.json work/selector/webkit.json --out work/selector/local-check.json
python3 research/zoom_choice_devices.py --check
~~~

## コード・係数・出典

プロジェクトのコードと独自に学習した線形選択モデルの係数はApache-2.0で公開します。評価用とデモ用の係数は別々に掲載しています。外部の検出器の重みは同梱していません。RF-DETR Seg NanoとそのONNX変換版にはApache-2.0、YOLO26sにはAGPL-3.0が明記されています。合成映像と正解枠にはCC BY 4.0のクレジットを付けています。動きの要約と枠の座標変換を行い、識別子を除き、配置図を描き直しました。実行例は別の合成場面を切り出し予測した輪郭を重ねたものです。

[NVIDIA Physical AI Smart Spaces · 000–007](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train) · [020/021](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [出典と加工内容](../media/SOURCES.ja.md) · [Apache-2.0](../LICENSE)

検出器を追加で実行する場所を扱った関連研究です。ここでは独自の線形モデルを設計しました。以下の論文のシステムを再現したり、論文の数値と比較したりはしていません。

[DenseScout](https://arxiv.org/abs/2604.25300) · [ROI-Gated SAHI](https://arxiv.org/abs/2608.23923) · [When Does Sliced Inference Pay Off?](https://arxiv.org/abs/2611.12657)

[デモ一覧](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja) · [リポジトリ](../README.ja.md)
