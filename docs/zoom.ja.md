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

## 別の4組で試す追加の拡大

[**比較を開く**](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1#zStudy) · [区画の選択分布](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1&detail=maps#zStudy) · [CPUの処理時間](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1&detail=times#zStudy) · [ブラウザで再集計](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1&detail=verify#zStudy)

**76の視点で1区画ずつ拡大。** 上の例とは別の合成映像4組を調べました。YOLO26sで検出済みの枠の外にある動きを追うと、小さな正解枠2,872個のうち両方の画像で検出できたのは **0個** でした。区画を無作為に選ぶと平均 **1.73個** です。動きを追った場合は両方で検出した割合が **0.06ポイント** 低く、正解枠と一致しない予測は全サイズで画像100枚当たり **2.09個** 多くなりました。

[![両方で一致した枠の数と、区画を変えて新たに検出または見逃した数](images/zoom/study.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1#zStudy)

**0件なら、人物をまったく検出できなかったのでしょうか。** 枠の外の動きで区画を選ぶと、YOLO26sは小さな枠をAだけで67個、Bだけで4個検出しました。両方に共通する枠はありませんでした。15区画すべてを拡大しても、Aで277個、Bで25個、そのうち共通するのは22個でした。同じ動きのルールでRF-DETR Seg Nanoが両方で検出したのは5個です。正解枠の座標が同じでも人物の見え方は異なります。この比較だけでは見逃しの原因は特定できません。

元データの学習用映像から合成場面を4組取り分け、映像を見る前に抽出方法と判定基準を決めました。76のカメラ視点ごとに10秒から290秒まで20秒おきに15回、2種類の描画AとBを比較しました。同じ正解枠が両方で検出されたときだけ1件と数えます。1,140組に正解枠は計7,260個あり、98組には1つもありません。同じ人物が再び現れた場合もその都度数えています。

主な比較はYOLO26s、スコア0.35、IoU 0.50です。1920 × 1080の画面で高さ1〜47ピクセルの正解枠を対象に、検出済みの人物の枠を除いた動きで選ぶ方法と、15区画から等確率で選ぶ方法を比べます。無作為選択ではAとBで同じ場所を選ぶ15通りをすべて平均するため、一致、新たな検出、見逃しの件数にも小数が出ます。動きを使う場合は描画ごとに選びます。もう一方のモデルは入力サイズが異なり、スコアの基準は0.50です。

| モデル | 無作為 | 枠の外 | 新たな一致 | 見逃し増 | 正解100個当たりの差 | 画像100枚当たりの不一致の差 |
| :-- | --: | --: | --: | --: | --: | --: |
| YOLO26s | 1.73 | 0 | 0 | 1.73 | −0.06 | +2.09 |
| RF-DETR Seg Nano | 2.47 | 5 | 4.6 | 2.07 | +0.09 | +1.99 |

差を求める際の分母が異なります。一致しない予測は全サイズを合わせ、全2,280枚を基準に集計します。重複した枠や位置のずれも含まれます。この実験だけでは現場での性能、出来事や転倒の検出、保護具の判別、追跡性能はわかりません。4組の間には見た目の共通点があり得るため、統計的な有意性は主張しません。

[事前に公開した計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/20f345ea474883307eafb94b1c9dc2b92aaf33e5/research/zoom-plan.json) · [入力一覧](../research/zoom-inputs.json) · [区画の選択と対応付け](../research/zoom_rules.py) · [再集計コード](../research/zoom_score.py)

### 1組ずつ除くとどうなる？

YOLO26sで、枠外の動きで選んだ結果から無作為選択の平均を引きました。最初の2つの差はその組だけ、最後の2つはその組を除いた残り3組の集計です。一致の差は小さな正解枠100個当たり、不一致の差は画像100枚当たりです。

| 組 | 正解 | 無作為 | 枠の外 | 一致の差 | 不一致の差 | 除外後の一致の差 | 除外後の不一致の差 |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| 000 / 001 | 919 | 0.6 | 0 | −0.07 | +0.65 | −0.06 | +2.57 |
| 002 / 003 | 972 | 0.47 | 0 | −0.05 | +1.13 | −0.07 | +2.43 |
| 004 / 005 | 657 | 0.67 | 0 | −0.10 | +2.07 | −0.05 | +2.09 |
| 006 / 007 | 324 | 0 | 0 | 0.00 | +4.68 | −0.07 | +1.28 |

### 同じ入力で比べた8つの方法

YはYOLO26s、RはRF-DETR Seg Nanoです。小さい正解枠のうちABは両方、AとBはそれぞれ片方だけで一致した数、Øは両方で見逃した数です。UはAとBを合わせ、全サイズで対応が取れなかった予測数です。正解を見て共通の1区画を選ぶ条件は事後の比較用です。全15区画を調べる場合は全体を含めて16回実行し、統合時は全体の検出を優先します。

| 区画 | Y · AB | Y · A | Y · B | Y · Ø | Y · U | R · AB | R · A | R · B | R · Ø | R · U |
| :-- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| 全体のみ | 0 | 10 | 1 | 2,861 | 248 | 0 | 3 | 0 | 2,869 | 202 |
| 中央 | 1 | 23 | 2 | 2,846 | 275 | 1 | 16 | 1 | 2,854 | 231 |
| 無作為の平均 | 1.73 | 32.33 | 1.27 | 2,836.67 | 271.4 | 2.47 | 26.67 | 0.6 | 2,842.27 | 231.67 |
| 動きが最大 | 0 | 55 | 3 | 2,814 | 310 | 4 | 46 | 1 | 2,821 | 274 |
| 枠の外の動き | 0 | 67 | 4 | 2,801 | 319 | 5 | 59 | 0 | 2,808 | 277 |
| AとBの選択を交換 | 0 | 55 | 5 | 2,812 | 302 | 5 | 51 | 2 | 2,814 | 251 |
| 正解を見て選択 | 22 | 76 | 2 | 2,772 | 271 | 29 | 77 | 0 | 2,766 | 237 |
| 全15区画 | 22 | 255 | 3 | 2,592 | 513 | 31 | 271 | 5 | 2,565 | 577 |

検出済みの人物の周囲を除いたことで選択が変わったのは、2,280枚中YOLO26sで466枚、RF-DETRで456枚でした。この方法でAとBが同じ区画を選んだのは、1,140組中それぞれ499組、489組でした。

[![マスクの有無による15区画の選択回数](images/zoom/tiles.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1&detail=maps#zStudy)

### 判定基準を変えると？

区画の選択は固定して1条件ずつ変えます。枠の外の動きで選んだ結果から、無作為選択の平均またはマスク前の動きが最大の区画の結果を引きました。各欄は小さな正解枠100個当たりの両側一致数の変化です。端を除く条件は元の対応を保ち、画面の縁に触れず高さ12ピクセル以上、幅3ピクセル以上の枠だけを数えます。

| 条件 | 正解 | Y − 無作為 | Y − 動き最大 | R − 無作為 | R − 動き最大 |
| :-- | --: | --: | --: | --: | --: |
| 基本 | 2,872 | −0.06 | 0.00 | +0.09 | +0.03 |
| IoU 0.30 | 2,872 | −0.03 | 0.00 | +0.08 | +0.03 |
| IoU 0.70 | 2,872 | −0.04 | 0.00 | +0.02 | 0.00 |
| スコア0.35 | 2,872 | −0.06 | 0.00 | +0.06 | +0.03 |
| スコア0.50 | 2,872 | −0.02 | 0.00 | +0.09 | +0.03 |
| 端を除く | 1,909 | −0.09 | 0.00 | +0.13 | +0.05 |

<details>

<summary>全サイズでの描画別の結果</summary>

Nは一致した正解枠、Pは適合率、Rは再現率です。U0は各描画について正解枠のない98枚に出た予測の数です。モデル名の略記は上表と同じです。JSONで全8方式を確認できます。

|  | 方式 | A · N | A · P % | A · R % | A · U0 | B · N | B · P % | B · R % | B · U0 |
| :-- | :-- | --: | --: | --: | --: | --: | --: | --: | --: |
| Y | 全体のみ | 2,134 | 95.52 | 29.39 | 3 | 1,685 | 91.93 | 23.21 | 43 |
| Y | 無作為の平均 | 2,254.6 | 95.11 | 31.06 | 3.4 | 1,731.47 | 91.75 | 23.85 | 43.73 |
| Y | 動きが最大 | 2,380 | 94.44 | 32.78 | 5 | 1,778 | 91.27 | 24.49 | 48 |
| Y | 枠の外の動き | 2,433 | 94.23 | 33.51 | 5 | 1,787 | 91.31 | 24.61 | 48 |
| Y | 全15区画 | 3,395 | 92.63 | 46.76 | 8 | 2,193 | 90.02 | 30.21 | 52 |
| R | 全体のみ | 1,853 | 96.11 | 25.52 | 2 | 1,486 | 92.13 | 20.47 | 37 |
| R | 無作為の平均 | 2,016.07 | 95.50 | 27.77 | 2.2 | 1,566.13 | 91.97 | 21.57 | 38.2 |
| R | 動きが最大 | 2,191 | 94.64 | 30.18 | 5 | 1,643 | 91.63 | 22.63 | 44 |
| R | 枠の外の動き | 2,266 | 94.85 | 31.21 | 5 | 1,654 | 91.48 | 22.78 | 44 |
| R | 全15区画 | 3,555 | 91.46 | 48.97 | 5 | 2,366 | 90.62 | 32.59 | 51 |

</details>

### 1区画追加でかかる時間

2回とも元の映像からデコードし直し、ウォームアップを除いて各回72,960回のCPU推論を行いました。保存精度で記録に差が出たのは **2,280枚中0枚** です。集計は1回目を使いました。表はミリ秒単位の中央値 / 95パーセンタイルです。実行時間は入力変換、推論、枠の抽出を含みます。動きの計算と区画選択全体の時間は別に示しました。パーセンタイル同士は足し合わせられません。デコード、入出力、統合、描画は除外しています。同じ端末で他の処理も動いており、実際のカメラのフレームレートは予測できません。

| 実行 | 全体 | 全体＋1 | 全体＋15 | 動き | 動きを含む選択 |
| :-- | --: | --: | --: | --: | --: |
| YOLO26s · 1 | 33.22 / 46.44 | 69.11 / 93.33 | 571.15 / 736.63 | 3.55 / 5.11 | 3.64 / 5.19 |
| RF-DETR Seg Nano · 1 | 80.08 / 111.38 | 162.20 / 218.05 | 1,309.44 / 1,748.37 | 3.55 / 5.11 | 3.63 / 5.22 |
| YOLO26s · 2 | 32.01 / 40.07 | 66.93 / 79.24 | 554.10 / 623.00 | 3.46 / 3.99 | 3.54 / 4.10 |
| RF-DETR Seg Nano · 2 | 74.29 / 93.80 | 152.15 / 183.39 | 1,235.09 / 1,438.42 | 3.46 / 3.99 | 3.53 / 4.07 |

**集計後の追加確認。** 両方の元の注釈を別々に読み取り、正解枠14,520個を照合しました。各時刻とその0.5秒前をOpenCVで再度シークしたところ、全4,560枚のハッシュが順に読み込んだときと一致しました。同じ表示時刻をPyAVでデコードした際の色チャンネルごとの差は0〜255の範囲で最大3でした。元ファイルとの時刻・座標の対応を確認したもので、すべての枠で人物を見分けられるかは分かりません。元の映像とPyAV 19.1.0を用意し、`python3 research/zoom_alignment.py work/zoom/data`で検証できます。

### 映像や重みを使わずに再集計

ブラウザでファイルのハッシュを確認し、モデル2種 × 選択方法8種 × 判定条件5種を再集計します。配置図の印を選ぶとAとBでの一致を確認できます。コピーしたリンクに含まれる枠番号は、その時点の中だけで有効です。集計専用リンクでは元画像を読み込みません。リポジトリのルートでPythonによる検算もできます。

[![全条件の再集計と1時点の正解枠の配置図](images/zoom/recount.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1&detail=verify#zStudy)

[集計表](../outputs/zoom-results.json) · [正解枠と予測枠](../outputs/zoom-proposals.json) · [JavaScriptによる検算](../zoom-counts.js) · [キャプチャ手順](../research/capture-zoom-study.cjs)

~~~sh
python3 research/zoom_score.py --check outputs
~~~

<details>

<summary>スマートフォン画面</summary>

[![スマートフォンでの比較](images/zoom/narrow.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1#zStudy)

</details>

測定中、予測結果を見る前に別の学習実験の計画を固定しました。ここでの主な比較基準は変えていません。 [追加実験の計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/679348b5d0a693cf092f12722fead82b04c90771/research/zoom-selector-plan.json)

**拡大する位置を学習させたら？** 合成映像で1区画だけ追加しました。YOLO26sが両方の画像で検出した小さな正解枠は、動きで選ぶと **0個**、別の場面で学習したモデルに選ばせると **2,872個中11個（0.38%）** でした。RF-DETR Seg Nanoは新たに4個を検出し、4個を見逃したため、合計は **5個** のままでした。 [結果と係数](selector.ja.md) · [RF-DETRの見逃し](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja&detector=rf&filter=loss#slStudy) · [学習モデルで拡大](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&policy=learned&model=1&refs=1)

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

4組のCPU測定を繰り返すには、上のzoomプロファイルと測定用パッケージを準備し、ffprobeを用意します。次のコマンドは合成映像など約20.60GBを取得し、全体の測定を2回行います。新しい出力先を指定してください。時間と時間ログのハッシュは端末によって変わります。

~~~sh
python3 research/zoom_source.py work/zoom/data --download
python3 research/zoom_measure.py work/zoom/data work/zoom/run-a
python3 research/zoom_measure.py work/zoom/data work/zoom/run-b
python3 research/zoom_score.py --runs work/zoom/run-a work/zoom/run-b --data work/zoom/data --out work/zoom/recount
python3 research/zoom_score.py --check work/zoom/recount
~~~

## 出典と利用条件

[評価用4組と正解枠](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train) · Warehouse_000–007 · MTMC_Tracking_2026 · CC BY 4.0

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · Warehouse_020 / 021 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

プロジェクトのコードは Apache-2.0 です。合成映像から抽出した場面を切り出し、拡大・縮小してブロックごとの輝度を計算し、モデルの出力を重ねました。映像と正解枠は CC BY 4.0 です。重みは別途取得します。RF-DETR Seg Nano とその ONNX 変換版は Apache-2.0、YOLO26s は AGPL-3.0 です。検出器の重みは別途取得します。独自に学習した[区画選択の係数](../outputs/zoom-weights.json)はApache-2.0で同梱します。

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [出典と編集内容](../media/SOURCES.ja.md) · [技術ノート](warehouse.ja.md) · [リポジトリ](../README.ja.md)

区画選択と解像度に関する研究 · [ROI-Gated SAHI](https://arxiv.org/abs/2608.23923) · [When Does Sliced Inference Pay Off?](https://arxiv.org/abs/2611.12657)
