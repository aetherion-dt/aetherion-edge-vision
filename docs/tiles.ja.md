[English](tiles.md)　·　[한국어](tiles.ko.md)　·　**日本語**

# 画面を分割すると、同じ人に複数の枠。どれを残す？

[事前に定めた比較条件](../research/tiles-plan.json) · [駐車場の二つの時計](offsets.ja.md) · [これまでの追跡実験](bands.ja.md)

分割した画像の境目に人が立っていると、一人に複数の枠が付くことがあります。得点の高い枠から順に残して重複を除く NMS と、複数の画像から得た情報をまとめる SCAHI を比べます。**両者に同じ候補を渡し、残せる枠は各フレーム最大12個とします。** 新たに対応が付いた枠と、逆に見失った枠を別々に数えます。

<!-- clocks -->
[**工事現場の静止画で試す**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local&still=s09-3) · [三つの時刻と欠落区間を確認](clocks.ja.md)。モデルは実行ボタンを押してから読み込みます。正解枠のないこの例では、二つの候補の重なりをIoUで示します。
<!-- /clocks -->

## 枠を実際に比べる

[**カラーコーンのそばを見る**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G424&box=4) · [手元の動画・カメラ](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local) · [900枚で比較](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=study) · [毎秒1枚で追跡](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=motion&rate=sparse) · [なぜ128.86？](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=score&condition=aligned)

腰をかがめた作業員の注釈は高さ **52ピクセル**。白い破線と見比べてください。この場面で重なりの基準を満たすのは右の緑の枠だけです。[車の向こう](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G340&box=5)では逆の結果になります。検出を実行すると、計算済みの表示が手元のブラウザーでの結果に切り替わります。

[![同じ作業員を拡大した画面。白い破線の注釈4に対応したのは右の F2 です。](images/tiles/frame.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G424&box=4)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 静止画を抜粋し拡大、枠を追加](../media/SOURCES.ja.md#tiles-credits) · [スマートフォン表示](images/tiles/phone.ja.jpg) · [廊下](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G423&box=1)

画像の下で番号を選びます。白い破線は公開データの注釈、実線は対応した候補です。対応が付かない場合は最も重なる候補を示します。別の注釈に割り当てられた枠は二重に数えません。サムネイルは矢印キーでも選べます。共有リンクは同じ画像と設定を開き、CPU で計算済みの結果を表示します。

<details>
<summary>端末で検出し、全体と分割画像4枚を確かめる</summary>

**この画像を解析** を押すと、選んだ検出器で画面全体と分割した4枚を順に調べます。実行環境は WebGPU + WASM または WASM と表示されます。計測はモデルの準備が終わってから始まります。注釈と照合できるのは公開例だけです。900枚の集計と1秒間の追跡結果は CPU で計算済みです。

[![車の向こうの場面を Chrome で5回推論した結果](images/tiles/live.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G340&box=5)

利用できるファイルか、撮影に同意のある映像を使ってください。動画を一時停止し、1枚を選びます。カメラは選択後に停止します。解析ボタンを押すまで推論は始まりません。手元のファイルでは A と B の番号はその画像での順位、IoU は候補同士の重なりです。正解の注釈はありません。0.005以上を候補に含めるため背景にも枠が付くことがあります。終了時に画像を消去してください。

このページは画像、ファイル名、端末 ID を送信・保存しません。オンライン推論では jsDelivr から実行用ファイルを、Hugging Face から選択したモデルを取得します。オフライン版はその通信も端末内で完結します。モデルの重みにはコードの Apache-2.0 とは別の条件が適用されます。下記の利用条件を確認してください。研究用です。実際の安全判断には使用しないでください。

</details>

## 残す枠の上限を変えるとどうなるか

YOLO26s では、SCAHI F2 が NMS の取りこぼしを **171件拾う一方、NMS が拾えた141件を逃しました**。差し引き30件の増加です。駐車場を一方向から撮った G424 を除くと、逆に31件少なくなります。カメラを1台ずつ外して求めた差は −31件から +47件まで。1施設での予備実験のため、既定の設定は変えません。

| カメラ | 注釈 | 全体のみ | 分割のみ | NMS | F2 | F3 | F2のみ¹ | NMSのみ¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G340 | 879 | 212 | 379 | 389 | 372 | 370 | 23 | 40 |
| G424 | 2,326 | 969 | 1,247 | 1,192 | 1,253 | 1,236 | 140 | 79 |
| G423 | 424 | 296 | 333 | 335 | 321 | 321 | 8 | 22 |
| YOLO26s | 3,629 | 1,477 | 1,959 | 1,916 | 1,946 | 1,927 | 171 | 141 |
| YOLO11n | 3,629 | 1,068 | 1,598 | 1,572 | 1,580 | 1,550 | 168 | 160 |

¹ 末尾2列は F2 と NMS の間だけの差です。モデル名の行は3台の合計です。1フレーム最大12枠、IoU 0.50以上で照合しました。全体だけなら推論は1回、分割のみは4回、残りの3方式は5回です。YOLO26s で高さ64ピクセル未満の注釈3,012件に対応したのは F2 が1,566件、NMS が1,524件。キーフレームの注釈357件に絞ると、それぞれ189件と188件でした。

| モデル | 上限 | NMS 出力 | F2 出力 | NMS 対応 | F2 対応 | 差 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | 4 | 3,279 | 3,217 | 1,241 | 1,316 | +75 |
| YOLO26s | 12 | 8,534 | 7,696 | 1,916 | 1,946 | +30 |
| YOLO26s | 24 | 13,229 | 11,682 | 2,100 | 2,056 | −44 |
| YOLO11n | 4 | 3,416 | 3,334 | 1,019 | 1,071 | +52 |
| YOLO11n | 12 | 9,465 | 8,783 | 1,572 | 1,580 | +8 |
| YOLO11n | 24 | 15,624 | 13,798 | 1,816 | 1,748 | −68 |

上限が同じでも、実際に出力される枠の数には差があります。上限を24にすると、どちらの検出器でも NMS の対応数が上回ります。12のままでも IoU の基準を0.30に下げると、YOLO26s では F2 の方が24件少なくなります。注釈に抜けがあるので、出力が少ないことを根拠に誤報が減ったとは言えません。

<details>
<summary>30秒ごとに見た F2 と NMS の差</summary>

| YOLO26s | 0 s | 30 s | 60 s | 90 s | 120 s | 150 s | 180 s | 210 s | 240 s | 270 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G340 | -1 | 2 | -2 | 0 | 0 | -1 | -2 | -5 | -9 | 1 |
| G424 | 0 | 12 | 11 | 14 | 8 | 2 | 3 | 4 | 1 | 6 |
| G423 | 0 | -1 | 0 | -5 | 0 | -8 | 2 | -4 | 1 | 1 |

列名は各区間の開始時刻です。上限12枠、IoU 0.50で F2 の対応数から NMS の対応数を引いています。同じ人が複数の区間に登場します。

</details>

[![枠の上限を4、12、24に変えると F2 と NMS の差が逆転する集計画面](images/tiles/study.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=study)

## 実際の3枚で残った枠を比べる

測定を終えてから、違いが分かる場面を**カメラごとに1枚ずつ**選びました。平均的な性能を示すための標本ではありません。G424 のカラーコーン脇にある高さ52ピクセルの注釈は、NMS と F2 のうち F2 だけが捉えました。駐車場の G340 と通路の G423 で選んだ注釈は、逆に NMS だけが捉えました。番号は各画像の中だけで使います。

同じ候補を入力し、CPU 版とウェブ版の計算を比べました。モデルと時点の組み合わせは1,800通りで、5方式の出力は計120,919枠です。許容差は座標で0.000001ピクセル、得点で0.000000001としました。枠数の上限と IoU を組み合わせた9通りの条件で、注釈との対応がすべて一致しました。

次にブラウザで PNG 3枚を読み、条件ごとに2モデルを各2回実行しました。Chrome の WASM、WebGPU と WASM を併用できる Chrome、WebKit の WASM で、15通りの入力テンソルのハッシュは CPU 版と一致しました。Apple M4 Pro 1台で計180回の推論です。CPU 版の同じ順位の枠と比べると、座標の差は0.001ピクセル未満で、注釈と対応する枠もその順位も変わりませんでした。得点の差は最大約0.00674でした。WebGPU を有効にしても、一部の演算は CPU で行われることがあります。

**得点が1を超えた理由**　G424 の113秒の場面で、F3 の第1候補の得点は128.86でした。ピークの位置では大きさに応じた重みが0でも、近くの候補から0.00012886の寄与がありました。ゼロ除算を避けるために加えた0.000001がそのまま分母となり、値が大きくなりました。これは順位を決める値です。確率としては解釈できません。[得点を補正すると、見つかる人は増えるか](support.ja.md) · [カメラ8台で比較](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=audit)

[静止画の出典](../media/SOURCES.ja.md#tiles-credits) · [照合記録](../outputs/tiles-parity.json) · [得点の検証計画](../research/support-plan.json) · [JS](../tiles-fusion.js) · [NOTICE](../research/scahi-NOTICE.txt)

[![得点の式だけを変えると首位の枠が27位になる例](images/tiles/score.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=score&condition=aligned)

## 1秒後も同じ注釈につながったか

625区間にまたがる3,132組を比較しました。毎秒1回の処理で、動きだけを用いる ARC-SORT は OC-SORT よりも同じ注釈への対応を97組多く保ちました。一方で、別の注釈につながった数も6組から23組に増えました。2,285組では始点か終点の少なくとも一方で検出が基準に届きませんでした。別の注釈が同じ人を表すこともあります。未確認は、接続先の枠に対応する注釈が見つからなかった場合です。

| 入力 | 追跡器 | 同じ注釈 | 未確認 | 別の注釈 | 途切れ | 開始保留 | 検出漏れ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3 Hz | OC-SORT | 778 | 10 | 5 | 20 | 34 | 2,285 |
| 3 Hz | ARC-SORT | 809 | 13 | 4 | 21 | 0 | 2,285 |
| 1 Hz | OC-SORT | 593 | 8 | 6 | 48 | 192 | 2,285 |
| 1 Hz | ARC-SORT | 690 | 27 | 23 | 107 | 0 | 2,285 |
| 1 Hz ＋ 空更新 | OC-SORT | 596 | 6 | 7 | 46 | 192 | 2,285 |
| 1 Hz ＋ 空更新 | ARC-SORT | 702 | 26 | 26 | 93 | 0 | 2,285 |
| 3 Hz で途中欠落 | OC-SORT | 764 | 7 | 8 | 34 | 34 | 2,285 |
| 3 Hz で途中欠落 | ARC-SORT | 778 | 13 | 8 | 48 | 0 | 2,285 |

両方式には、YOLO26s が全体と4分割から得た同じ NMS の枠を、得点0.15以上、最大24件で渡しました。両端での照合には得点0.35以上かつ IoU 0.50以上を求めました。区間ごとに状態を初期化し、直前1秒の履歴を与えます。空更新は毎秒1回の画像入力に空の処理を2回挟みます。途中欠落は履歴をすべて与えてから両端の間だけ2回空にします。欠落は人為的なものです。枠が重なるだけでは、実際に人が隠れたかどうかも分かりません。

映像の読み出しから2回実行し、画素・候補・順位・集計のハッシュが一致しました。2モデルで**計54,000回の推論**です。Apple M4 Pro 1台での YOLO26s の全体処理は、各回の平均が34.1 ms と34.7 ms。分割画像1枚につき33.6 ms と34.4 ms が加わります。5枚分をまとめた NMS は平均0.20 ms と0.21 ms、F2 は入力を組み立てた後で3.10 ms と3.23 ms でした。NMS は毎秒3回、F2 は毎秒1回の計測です。実験用の検査を含む CPU での値で、ブラウザでの遅延は別途測る必要があります。

[全条件の集計](../outputs/tiles.json) · [検証コード](../research/tiles_report.py) · [実行前に公開した条件](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f8de7310b9fb7ddc35ed4b45481ab84ef108f9a1/research/tiles-plan.json)

[![毎秒1回だけ観測したときの、1秒後につながった注釈数](images/tiles/motion.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=motion&rate=sparse)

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

## 遠くの人物を検出する実験の再現方法

別の Python 3.12 環境を用意します。ハッシュを固定したパッケージは Apple Silicon 搭載の Mac 用です。先にデータと外部コードの利用条件をご確認ください。以下のコマンドで `work/tiles/raw` に原動画3本と注釈、`work/tiles/vendor` に CPU 用のコード1本と権利表示、`work/offline` に2モデルとブラウザー用の実行環境を取得します。原資料や利用条件を含む13ファイルの情報は[事前計画](../research/tiles-plan.json)に記載しています。

```sh
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python research/tiles_inputs.py --get core
python offline.py prepare --profile offsets
python research/tiles_inputs.py
python -m unittest test_tiles
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
export NUMEXPR_NUM_THREADS=1 SUPERVISION_NO_ANALYTICS=1
for pass in first second; do
  for model in scale vehicle; do
    for camera in G340 G424 G423; do
      python -B research/tiles_trial.py "$pass" "$camera" "$model" || exit 1
    done
  done
done
python research/tiles_report.py --compare
```

`scale` は YOLO26s、`vehicle` は YOLO11n を表します。2回目はカメラごとに、画素・候補・並べ替えた結果のハッシュと集計値を照合します。処理時間は別に記録します。途中で失敗した場合は原因を確認してから、未完了の処理だけをやり直してください。元映像を公開せず、個別の軌跡も出力しません。

追加のダウンロードをせずに集計を確かめるには `python -S research/tiles_report.py` と `python -S -m unittest test_tiles_report` を実行してください。上の手順では時間の測定値を除き、手元での2回の結果を公開値と照合します。

## ブラウザ推論を検証する

上記の CPU 実験環境と Node.js で順位を照合します。ブラウザでの推論は Playwright と準備した2モデルで別に検証します。別のターミナルでローカルサーバーを先に起動してください。ブラウザごとに新しいページで公開画像3枚だけを読み込みます。

Chrome と Playwright 用の WebKit をインストールした環境を使います。今回の検証には Chrome 159 と WebKit 26.4 を使いました。機器やランタイムによって値が変わることがあります。GPU セッションを開始できない場合は照合時に相違が報告されます。

```sh
python offline.py serve --profile offsets --port 8849
```

```sh
python -S research/tiles_frames.py
python -S research/tiles_parity.py
node research/check-tiles-device.cjs
python research/tiles_frames.py --replay
mkdir -p work/tiles/qa
for model in scale vehicle; do
  for camera in G340 G424 G423; do
    python research/tiles_crosscheck.py "$camera" "$model" \
      > "work/tiles/qa/port-$model-$camera.json" || exit 1
  done
done
export NODE_PATH="$PWD/work/tiles/qa/node_modules"
npm install --prefix work/tiles/qa playwright-core@1.66.0
base=http://127.0.0.1:8849/
testfile=research/check-tiles-device.cjs
node "$testfile" "$base" > work/tiles/qa/tl-browser-chrome.json
GPU=1 node "$testfile" "$base" > work/tiles/qa/tl-browser-gpu.json
npm install --prefix work/tiles/qa/wk playwright-core@1.59.1
node work/tiles/qa/wk/node_modules/playwright-core/cli.js install webkit
NODE_PATH="$PWD/work/tiles/qa/wk/node_modules" ENGINE=webkit node "$testfile" "$base" > work/tiles/qa/tl-browser-webkit.json
python research/tiles_parity.py --from-dir work/tiles/qa
```

画面テストは3言語、2種類の配色、戻る操作、狭い画面、破損データ、ローカル動画、公開写真を使った仮想カメラを確認します。実際のカメラは開きません。推論オプションを付けるとオフラインのモデルも実行します。画面の保存先は新しい `work/tiles-captures` フォルダーです。使用する前に確認してください。

```sh
python -S research/support_cases.py
node research/check-tiles.cjs
TILES_LIVE=1 node research/check-tiles.cjs "$base"
NODE_PATH="$PWD/work/tiles/qa/wk/node_modules" ENGINE=webkit TILES_LIVE=1 node research/check-tiles.cjs "$base"
node research/capture-tiles.cjs "$base"
```
