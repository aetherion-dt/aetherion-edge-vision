[English](zoom.md) · [한국어](zoom.ko.md) · [**日本語**](zoom.ja.md)

# 画面全体で見逃した人を探すなら、どこを拡大しますか？

[サンプルを開く](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja) · [手元のファイル](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&view=local&input=file) · [カメラを接続](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&view=local&input=camera) · [デモ一覧](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)

> 研究・教育用のデモです。実際の安全判断には使用しないでください。倉庫の映像は合成です。

パレットの奥を拡大してみてください。カメラ03の2.50秒の場面には、人物の正解枠が19件あります。RF-DETR Seg Nano の検出と一致したのは、最初は3件。区画04をもう一度解析すると、さらに4件が見つかります。**それでも12件は見逃したままです。** ミント色の輪郭は、モデルが人物と推定した範囲です。正解枠を表示すると、どこを見逃したかが分かります。

[![左は全体、右は区画04の拡大。新たに正解枠と一致した4件を表示](images/zoom/scene.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja)

結果を見たうえで選んだ一例です。時刻を変えたり、描画Bに切り替えたりして、同じ方法がうまくいかない場合も確かめてみてください。表はこの場面の描画Aだけを集計したものです。画面全体の解析も含めると、1区画を追加したときは推論2回、全15区画なら16回です。回数が同じでも所要時間は変わります。

| モデル | 全体で一致 | 区画04を追加後 | 追加後に正解枠と対応しなかった候補 |
|:--|--:|--:|--:|
| RF-DETR Seg Nano · 0.50 | 3 | 7 | 0 |
| YOLO26s · 0.35 | 3 | 6 | 0 |

表で数えるのは正解枠と一致した位置です。同じ人が別のフレームに映れば、そこで改めて数えます。2つの枠の重なりを両方の枠が占める面積で割った値（IoU）が0.50以上のとき、1対1で対応付けます。2つのモデルではスコアのしきい値、入力寸法、候補の絞り方が異なります。

[正解枠19件を表示](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&refs=1) · [YOLO26s に切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&model=0) · [計算に使ったデータ](../outputs/zoom-examples.json)

## いちばん動いた場所を拡大すればよいのでしょうか？

カメラ16の描画A、7.50秒の場面で、**動きが最大**と**枠の外の動き**を切り替えてください。前者が選ぶのは区画07です。すでに検出した人物の枠とその周囲を除くと、区画06が選ばれます。RF-DETR Seg Nano の一致数は3件から5件に増えます。一方、どちらも正解枠と対応しない候補が1件残ります。人が動かなくても、パレットの移動や照明の変化で拡大位置が変わることがあります。

[![カメラ16で、検出済みの人物の周囲を除いた動きの分布と、選んだ区画を表示](images/zoom/motion.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&cam=16&frame=225&motion=1&policy=residual)

[動きが最大](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&cam=16&frame=225&motion=1&policy=motion) · [枠の外の動き](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&cam=16&frame=225&motion=1&policy=residual) · [全15か所を調べる](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&policy=all) · [2種類の描画を比較](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ja&cam=16&frame=225)

逆の例がカメラ03です。どちらの自動選択でも区画05を選び、RF-DETR Seg Nano の一致数は4件にとどまります。結果を知ったうえで選んだ区画04では7件、全15区画を調べると8件です。

1. **明るさの変化を測る。** 6 × 6ピクセルごとに、0.50秒前と現在の輝度を比較します。差の絶対値から14を引き、0〜63に収めます。480 × 480ピクセルの各区画で、外周24ピクセルを除いて合計します。区画は横360ピクセル、縦300ピクセルずつずらすため、一部が重なります。
2. **1区画を選ぶ。** 枠の外だけを調べる場合は、全体で検出した各枠を上下左右に6ピクセル広げ、その中に中心があるブロックを除きます。合計が最大の区画を採用します。同点なら画面中央に近い順、さらに同じなら左上から横方向に選びます。動きがないときは区画08です。番号は画面では01から、コードでは0から始まります。
3. **候補をまとめる。** 全体でしきい値を満たした枠を先に残します。切り出しによってできた境界から2ピクセル以内の枠は除外します。残った候補をスコアの高い順に調べ、採用済みの枠との IoU が0.50を超えれば重複とみなします。

## ブラウザでモデルを実行する

サンプルを開くと、まず**計算済み**の結果が表示されます。**AIを実行**を押すと、ONNX Runtime Web と選んだモデルを取得してファイルを検証し、Web Worker で推論します。使用した実行環境も表示します。WebGPU と WASM を併用する場合があります。WASM だけで動作すると、時間がかかることがあります。場面、モデル、区画を切り替えると直前の推論結果は消えます。**保存結果に戻る**で再び計算済みの結果を表示できます。

[![Chrome で WASM を使って実行した結果とフレームの処理時間](images/zoom/live.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja)

- **手元のファイル。** ブラウザで再生できる動画か、JPEG・PNG・WebP 画像を選びます。連続して解析するには、先に再生してから AI を実行します。一時停止中は1回だけ推論します。動きの計算には過去のフレームが必要です。再生位置を変えると履歴は消えます。正解枠のない映像では候補数を表示します。
- **カメラ。** リンクを開いただけでは許可を求めません。「カメラを接続」を押すと映像だけの許可を求めます。タブを離れたときや、切断・信号停止時にはカメラを停止し、結果を消去します。今回の検証では模擬映像を使いました。実機のカメラ接続は検証の対象外です。
- **時刻。** 枠はその推論に使った画像に重ねます。経過時間はタブが画像を読み込んだ時点から測るため、機器側での待ち時間は含みません。動きの計算に使った実際のフレーム間隔も表示します。処理速度によっては0.50秒からずれます。映像は縦横比を保って1920 × 1080に収め、余白を加えます。
- **プライバシー。** ファイル名と内容、カメラ映像はタブ内だけで処理します。個人を継続的に識別する ID や顔照合は使いません。マスクの描画に匿名化の効果はありません。公開版はサイトに接続し、必要に応じて実行ファイルと重みを取得します。利用許可のある映像だけをお使いください。ネットワークを分離する場合は、後述のオフライン実行を選べます。

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja"><img src="images/zoom/phone.ja.jpg" width="340" alt="スマートフォンでは、一致数、全体像、拡大図の順に縦に並びます"></a>

## ブラウザ向けに変換すると、何が変わるのでしょうか？

2つの検証には、どちらも以前に確認した検証用画像12枚を使いました。1つの合成倉庫を3台のカメラで捉え、2つの時刻の映像をそれぞれ2通りに描画したものです。切り出した区画には重なりがあり、同じ入力を繰り返し使います。この検証だけではマスクの正確さや新しいカメラでの性能は分かりません。

**公式の重みと ONNX。** 入力ごとに、中心座標と幅・高さを正規化した枠の差の絶対値の総和が最小になるよう、100件の候補を対応付けました。その後、候補とクラスの組み合わせの上位100件から人物を選び、両方にスコア0.50のしきい値を適用しました。画面全体12枚と切り出し180枚で、統合前の候補は双方とも179件。179組すべてが対応し、78 × 78の二値マスクにビットの差はありませんでした。採用した枠の端の座標の差は最大でも0.021ピクセル未満でした。除外した候補も含めると最大272.91ピクセルです。低スコアの候補を対応付けても、同じ物体を指すとは限りません。

**縮小方法の影響。** 画面全体12枚を OpenCV で縮小した場合、しきい値を満たした候補は35件、PIL では33件でした。どちらもバイリニア補間です。同じ方法で縮小した画像に対しては、変換前後の候補数が一致しました。変換の検証には、モデルに渡す画素値までそろえる必要があります。

**CPU とブラウザ。** 1台の端末で、Chrome 159 の WASM、同じ Chrome の WebGPU と WASM の併用、WebKit 26.4 の WASM を検証しました。各環境で2モデルに12枚 × 16通りの入力を与え、384回推論しました。3環境とも、枠の数、正解枠と一致した位置の集合、枠の外の動きから選んだ区画が CPU での結果と一致しました。各環境で対応付けた RF-DETR のマスク179組にも、ビットの差はありませんでした。浮動小数点の出力すべてが同一とは限らず、端末やドライバの違いで結果が変わることもあります。

[変換の比較記録](../outputs/zoom-conversion.json) · [ブラウザの記録](../outputs/zoom-devices.json) · [変換の検証コード](../research/zoom_export_check.py) · [ブラウザの検証コード](../research/check-zoom-worker.cjs)

## 区画を自動で選ぶ方法は別の映像で検証します

学習用として公開されている別の合成映像4組をこの実験の評価用に取り分け、新しい映像を見る前に比較方法と抽出時刻を決めました。検出した枠の外の動きを追って1か所だけ拡大すれば、無作為に1か所を選ぶよりも、両方の描画で見つかる高さ1〜47ピクセルの正解枠は増えるでしょうか。無作為に選ぶ場合の値は、両方の描画で同じ位置を使う15通りの平均です。自動選択には正解枠を使いません。比較用に正解を見て選ぶ方法も調べますが、実際の検出には使えません。

計画には76の視点、各視点で15時点、各時点で2種類の描画、CPU での独立した再実行が含まれます。このページの020・021とは別の映像です。実際の現場や、転倒・ヘルメット・火災の検出、追跡の性能は対象外です。このギャラリーには新しい評価用の画像を掲載していません。

[事前に公開した計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/20f345ea474883307eafb94b1c9dc2b92aaf33e5/research/zoom-plan.json) · [入力一覧](../research/zoom-inputs.json) · [区画の選択と対応付け](../research/zoom_rules.py) · [再集計コード](../research/zoom_score.py)

## 検証を再現する

Web デモはインストール不要です。オフラインで使う場合は、リポジトリのルートで Python 3.12 を使って次のコマンドを実行します。最初のコマンドで実行ファイルとモデルを合計約205 MB取得します。サーバーにはこの端末からのみ接続できます。

```sh
python3 offline.py prepare --profile zoom
python3 offline.py check --profile zoom
python3 offline.py serve --profile zoom --port 8787
```

[localhost · 8787](http://127.0.0.1:8787/zoom.html?lang=ja)

モデル変換の検証は任意です。従来の検出器の実験とは Transformers のバージョンが異なるため、専用の環境を作ります。出力先には毎回新しいパスを指定してください。依存パッケージのインストール後、最後のコマンドだけが指定したモデルファイルを取得します。

```sh
python3 -m venv work/zoom/convert-env
work/zoom/convert-env/bin/python -m pip install -r research/zoom-check-requirements.txt
work/zoom/convert-env/bin/python research/zoom_export_check.py work/zoom/conversion.json --download
```

ブラウザでの比較は、別のターミナルで Node.js、playwright-core 1.66.0、Chrome、対応する Playwright WebKit を用意して行います。先に上記のオフラインサーバーを起動してください。比較には合成映像を使い、追加の操作テストでは実物のカメラの代わりにページ内で生成した映像を使います。

```sh
mkdir -p work/zoom
node research/check-zoom-worker.cjs > work/zoom/chrome.json
ZOOM_GPU=1 node research/check-zoom-worker.cjs > work/zoom/gpu.json
ENGINE=webkit node research/check-zoom-worker.cjs > work/zoom/webkit.json
python3 research/zoom_devices.py work/zoom/chrome.json work/zoom/gpu.json work/zoom/webkit.json work/zoom/devices.json
ZOOM_AI=1 node research/check-zoom.cjs
ENGINE=webkit ZOOM_AI=1 node research/check-zoom.cjs
```

例を再生成するには、020・021の検証用データ約4.64 GB、ffprobe、測定用の依存パッケージが必要です。評価用4組は別のデータ約20.60 GBで、デモの実行には不要です。元の動画やモデルは公開サイトに置かないでください。

```sh
python3 -m pip install -r research/zoom-measure-requirements.txt
python3 research/warehouse_source.py work/warehouse/data --download
python3 research/zoom_examples.py work/warehouse/data work/zoom-examples.json
```

## 出典と利用条件

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · Warehouse_020 / 021 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

プロジェクトのコードは Apache-2.0 です。合成映像から抽出した場面を切り出し、拡大・縮小してブロックごとの輝度を計算し、モデルの出力を重ねました。映像と正解枠は CC BY 4.0 です。重みは別途取得します。RF-DETR Seg Nano とその ONNX 変換版は Apache-2.0、YOLO26s は AGPL-3.0 です。重みは同梱していません。

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [出典と編集内容](../media/SOURCES.ja.md) · [技術ノート](warehouse.ja.md) · [リポジトリ](../README.ja.md)
