# 誤検出数に上限を設けても再現率は上がるか

[English](detector-trial.md) · [한국어](detector-trial.ko.md) · [日本語](detector-trial.ja.md)

YOLO26sとECCV 2026採択のRT-DETRv4-Sを比較しました。評価用の画像でRT-DETRv4-Sのしきい値を0.35から0.51に上げると、誤検出が322件減りました。その一方で、小さく写った人物を正しく検出できた数も147件減りました。しきい値の調整と評価には別々の画像を使います。

## 評価用の300枚で確かめた結果

| モデル | しきい値 | 小さく写った人物の検出数 | 全人物の誤検出 | 全体の適合率 | 全体の再現率 |
|---|---:|---:|---:|---:|---:|
| YOLO26s | 0.35 | 284 / 697 (40.7%) | 101 | 89.1% | 61.3% |
| RT-DETRv4-S | 0.35 | 406 / 697 (58.2%) | 434 | 69.6% | 73.4% |
| RT-DETRv4-S | 0.51 | 259 / 697 (37.2%) | 112 | 87.7% | 58.9% |

正解の枠の面積が1,024px²未満の人物を対象としました。全1,353件のうち697件が該当します。誤検出は人物の大きさを問わず数えます。スコアが高い順に、未使用の正解枠のうち最も重なる一つと照合し、IoUが0.50以上で正解とします。群衆のアノテーションがある画像は除きました。

YOLO26sのしきい値を0.35に固定すると、[調整用の画像](../outputs/detector-trial.json)で誤検出は113件でした。RT-DETRv4-Sでは0.25から0.85まで0.01刻みで調べ、113件以下になる最小値を選びました。0.50で117件、0.51で107件でした。そこで0.51に固定して[別の画像](../outputs/detector-holdout.json)で評価しました。新しい画像でも誤検出数が一致するとは限りません。

評価用の画像では、調整後のRT-DETRv4-Sの再現率は小さく写った人物で基準モデルを3.59ポイント下回りました。差の95%区間は−6.58～−0.61ポイントです。誤検出は11件多く、差の区間は−9～+31件でした。画像ごとに両モデルの結果を組にして5,000回復元抽出しました（シード2601）。調整用の結果を見てから設計した探索的な比較です。

どちらもCOCO val2017から、小さく写った人物を含む240枚と、人物が写っていない60枚を選びました。過去の実験に使ったIDを除外し、ev-holdout-1/に10進数の画像IDを続けた文字列のSHA-256順に抽出しました。調整用の画像とファイルのハッシュが重ならないことも確認しました。同一データセット内の結果です。物理的な距離、動画での時間当たりの警報数、COCOの公式APは評価していません。

## 画質が落ちると、どちらが多く見逃すか

評価に使った300枚で、入力条件だけを変えて調べました。人物の大きさの区分、IoUの基準、スコアのしきい値は元のままです。表の各欄は **小さく写った人物697件のうち正しく検出した件数 / 全サイズの人物の誤検出数** を示します。誤検出が減っても、それ以上に見逃しが増える場合があります。

| 入力条件 | YOLO26s · 0.35 | RT-DETRv4-S · 0.35 | RT-DETRv4-S · 0.51 |
|---|---:|---:|---:|
| 元の画像 | 284 / 101 | 406 / 434 | 259 / 112 |
| 縦横を半分に縮小 | 196 / 76 | 306 / 310 | 178 / 85 |
| JPEG品質30 | 145 / 68 | 290 / 308 | 170 / 80 |
| 縮小後にJPEG品質30で圧縮 | 44 / 52 | 125 / 231 | 59 / 50 |
| リサイズ方法を入れ替え | 265 / 97 | 368 / 406 | 241 / 98 |

縮小時は縦横の画素数を半分にし、端数を切り捨てて面積補間を使いました。元の寸法に戻すときはバイリニア補間を使っています。JPEGの条件では、読み込んだ画像をもう一度圧縮して復号しました。両方の処理を行う場合は、縮小した画像を圧縮してから拡大しました。最後の行では、YOLO26sの入力を正方形に引き伸ばし、RT-DETRv4-Sの入力には縦横比を保って余白を加えました。両モデルとも正しく検出した件数が減りました。

**再圧縮した画像では結果が逆転しました。** しきい値をそれぞれ0.35と0.51に固定した場合、RT-DETRv4-Sが正しく検出した小さな人物は、元の画像では25件少なく、JPEG品質30では25件多くなりました。ただし、JPEG品質30では誤検出も12件多くなりました。両モデルの再現率の差は7.17ポイント変化しました。ブートストラップによる95%区間は+2.96〜+11.58ポイントです。この差は結果を見てから追加で計算しました。画像単位で復元抽出し、元の画像と加工画像、両モデルの結果を常に同じ組として扱いました。

元の画像での結果を見た後、再評価の条件を記録してから実験しました。同じ画像を加工しているため、独立した標本数は増えません。乱数シード261214で5,000回再抽出し、多重比較の補正はしていません。実際の撮影距離や動画コーデック、フレームレートの低下、イベント検知への影響は別途検証が必要です。

[実験計画](../research/stress-plan.json) · [測定値と区間](../outputs/detector-stress.json) · [再現用スクリプト](../research/detector_stress.py)

## 処理時間と再現手順

同じ画像をRGB、640×640、FP32にそろえ、ONNX RuntimeのCPU演算に4スレッドを使いました。YOLO26sは縦横比を保って余白を付け、モデル内で重複する枠を抑制します。RT-DETRv4-Sは正方形にリサイズして上位300件の候補を使います。スコアの尺度はモデルごとに異なります。低いスコアは出力前に除外されることがあります。照合には丸める前の値を使いました。

調整用の画像5枚で準備運転した後、300枚について順番を入れ替えながら各3回測りました。画像ごとの中央値を集計した中央値と95パーセンタイルは、順に36.26 / 44.82ms、54.78 / 70.14msです。前処理と出力変換を含み、ファイルの読み込みとJPEGの復号は含みません。ブラウザでの実行時間は別に測定します。[以前の実験](../outputs/scale-trial.json)では誤検出は114件でした。画像260106である候補のスコアが、OpenCV 4.12の環境では0.3492、5.1の環境では0.3582になることを確認しました。

リポジトリ直下で新しい環境を作成します。変換にはmacOS arm64とPython 3.12を使いました。指定のコミットに固定した上流コードは変更しないでください。ハッシュの確認後、再計算結果をwork/evidence/rtv4に保存します。研究用サーバーには全モデルのオフラインキャッシュも必要です。両モデルを実行するまでは、元の組み合わせの事前解析結果を表示します。

~~~sh
python3.12 -m venv work/evidence/.venv
. work/evidence/.venv/bin/activate
python -m pip install -r research/detector-requirements.txt
mkdir -p work/evidence/rtv4
git clone https://github.com/AIMIA-PKU/RT-DETRv4.git work/evidence/rtv4/upstream
git -C work/evidence/rtv4/upstream checkout --detach 55fefaaed7efe2a5f72d0a18fd4e05965e35c292
curl -fL 'https://drive.usercontent.google.com/download?id=1jDAVxblqRPEWed7Hxm6GwcEl7zn72U6z&export=download&confirm=t' -o work/evidence/rtv4/rtv4_s.pth
python research/export_rtv4.py
python research/detector_trial.py
python research/detector_holdout.py --development work/evidence/rtv4/recomputed.json
python research/detector_stress.py
python -m unittest test_detector_evidence
~~~

~~~sh
python offline.py prepare --profile study
python offline.py serve --profile study --port 8787
~~~

[YOLO26s × RT-DETRv4-S · localhost](http://127.0.0.1:8787/?clip=mdina&plan=transformer)

[export](../research/export_rtv4.py) · [trial](../research/detector_trial.py) · [holdout](../research/detector_holdout.py) · [Chrome](../research/check-transformer.cjs)

## ブラウザーで元画像を直接渡すとどう変わる？

従来の比較画面では、映像を960×540に収めてから各モデルに渡します。**元映像** を選ぶと、この処理の前に同じフレームを両ワーカーに渡します。YOLO26sは縦横比を保って余白を加え、RT-DETRv4-Sは640×640に引き伸ばします。検出した枠の座標は共通の表示領域に戻します。Chromeで各JPEGを一度だけ読み込み、画像ごとに処理順を入れ替えて両方の方法を試しました。正解枠としきい値は共通です。ONNX Runtime Web 1.22.0でワーカーを2つ使い、WASMはそれぞれ1スレッドで実行しました。

| モデルとしきい値 | 小さな人物の正解数 / 697、16:9 → 元画像 | 再現率の差、ポイント [95%区間] | 人物の誤検出 | 集計値が変わった画像 / 300 |
|---|---:|---:|---:|---:|
| YOLO26s · 0.35 | 190 → 283 | +13.34 [10.51, 16.19] | 96 → 105 | 137 |
| RT-DETRv4-S · 0.35 | 328 → 410 | +11.76 [8.77, 14.93] | 355 → 427 | 163 |
| RT-DETRv4-S · 0.51 | 187 → 256 | +9.90 [6.91, 12.97] | 89 → 111 | 115 |

1回につき1,200回推論し、再実行でも画像ごとの集計値がすべて一致しました。正解数、誤検出数、小さな人物の正解数のいずれかが変わった画像を1枚として数えました。区間は300枚の対応を保って5,000回再抽出して求めました。YOLO26sの誤検出数の差の95%区間は−11〜+29.02件で、0を含みます。評価済みの画像を再利用した探索的な実験です。ライブ映像では異なる傾向が出る可能性があります。元画像を直接渡した場合でも、ブラウザーとオフラインのCPU処理で集計値が異なる画像が表の順に8枚、40枚、19枚ありました。画像の復号、サイズ変換、推論環境に違いがあります。

評価実験で写真を準備し、研究用のローカルサーバーを起動したまま別のターミナルで実行します。Node、Chrome、playwright-coreが必要です。テストスクリプトはローカルサーバーから必要なファイルだけを読み込み、画像をメモリ上でワーカーに渡します。画像キャッシュはウェブ配信の対象外です。再度実行するときは新しいファイル名を指定してください。

~~~sh
node research/browser-inputs.cjs http://127.0.0.1:8787/ work/evidence/inputs-1.json
node research/browser-inputs.cjs http://127.0.0.1:8787/ work/evidence/inputs-2.json
python research/browser_inputs.py work/evidence/inputs-1.json work/evidence/inputs-2.json
~~~

縦長映像とカメラのテストにはFFmpegで作った合成パターンとChromeの仮想カメラを使います。個人の映像は不要です。

~~~sh
node research/check-transformer.cjs http://127.0.0.1:8787/
node research/check-source-local.cjs http://127.0.0.1:8787/
~~~

[Chrome · 16:9](http://127.0.0.1:8787/?clip=mdina&plan=transformer&lang=ja) · [Chrome · SOURCE](http://127.0.0.1:8787/?clip=mdina&plan=source&lang=ja) · [JSON](../outputs/browser-inputs.json) · [WASM](../research/browser-inputs.cjs) · [Python](../research/browser_inputs.py)

## データと利用条件

公開するのは測定値とスクリプトです。チェックポイント、変換済みONNX、COCOの画像と正解データは配布していません。コードと重みの利用条件は個別に確認してください。実際の安全判断には使用できません。

[RT-DETRv4 · paper](https://arxiv.org/abs/2510.25257) · [AIMIA-PKU · checkpoint and source](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [Apache-2.0 · upstream code](https://github.com/AIMIA-PKU/RT-DETRv4/blob/55fefaaed7efe2a5f72d0a18fd4e05965e35c292/LICENSE) · [YOLO26s ONNX · AGPL-3.0](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [COCO](https://cocodataset.org/#termsofuse)
