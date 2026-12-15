# 誤検出数に上限を設けても再現率は上がるか

[English](detector-trial.md) · [한국어](detector-trial.ko.md) · [日本語](detector-trial.ja.md)

**研究概要**　[ウェブで読む](https://aetherion-dt.github.io/aetherion-edge-vision/findings.ja.html) · [PDFをダウンロード](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Edge-Vision-Study-JA.pdf) · [デモで比較](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?condition=jpeg&lang=ja#quality) · [プロジェクトのトップ](../README.ja.md)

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

[Chrome · 16:9 · localhost](http://127.0.0.1:8787/?clip=mdina&plan=transformer&lang=ja) · [Chrome · SOURCE · localhost](http://127.0.0.1:8787/?clip=mdina&plan=source&lang=ja) · [JSON](../outputs/browser-inputs.json) · [WASM](../research/browser-inputs.cjs) · [Python](../research/browser_inputs.py)

## どんな写真で検出数が増えたのか

**16:9のカメラでも同じ効果がある？** YOLO26sで正しく検出できた人物は93件増えましたが、そのうち91件は横幅が高さの1.6倍未満の写真での増加分です。16:9との相対差が1%以内の写真はわずか8枚でした。この8枚でYOLO26sが検出できた小さな人物はどちらの入力方法でも15件中5件です。ワイド映像でどれだけ改善するかを判断するには、サンプルが足りません。

同じ300枚を、元画像の横幅を高さで割った値で分類しました。モデル別に**小さく写る人物の正解数 / 人物全体の誤検出数**を、16:9に収めた場合 → 元画像から直接変換した場合の順に示します。最初の3行で全体になります。最終行は3行目の内訳です。

| 横幅 / 高さ | 写真の枚数 | 小さな人物の正解枠数 | YOLO26s 0.35 | RT-DETRv4-S 0.35 | RT-DETRv4-S 0.51 |
|---|---:|---:|---:|---:|---:|
| < 1 | 58 | 125 | 26 / 14 → 47 / 20 | 47 / 71 → 73 / 80 | 25 / 17 → 49 / 19 |
| 1 ≤ w/h < 1.6 | 226 | 538 | 155 / 70 → 225 / 73 | 267 / 255 → 324 / 313 | 154 / 59 → 199 / 74 |
| ≥ 1.6 | 16 | 34 | 9 / 12 → 11 / 12 | 14 / 29 → 13 / 34 | 8 / 13 → 8 / 18 |
| ↳ 16:9 ±1% | 8 | 15 | 5 / 10 → 5 / 10 | 7 / 23 → 7 / 28 | 5 / 12 → 5 / 15 |

YOLO26sに元画像を直接渡すと、小さく写る人物の正解数が増えた写真は76枚、減った写真は4枚、同数の写真は220枚でした。件数が同じでも、検出した人物や枠の位置が同じとは限りません。幅の狭い写真をいったん16:9に収めると、モデルに渡す正方形の中で写真が占める面積が小さくなることがあります。被写体や解像度、混雑の度合いも異なるため、縦横比だけの影響は判断できません。

![16:9に近い写真8枚について、しきい値とモデルの3通りの組み合わせで正解数と誤検出数を比較した画面](images/guide/aspect.ja.jpg)

[縦横比別に比較](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ja#frame-shape) · [集計](../outputs/browser-aspects.json) · [分析計画](../research/aspect-plan.json) · [再現コード](../research/aspect_audit.py)

~~~sh
python3 research/aspect_audit.py --metadata work/ab/val.json --check
python3 -m unittest test_aspect_audit
~~~

## 同じ場面を数時間にわたって繰り返し確認すると？

YOLO26sとRT-DETRv4-Sをそれぞれ別のChromeワーカーで動かしました。両モデルの結果を2回確認してから、[建設現場の映像](../media/SOURCES.ja.md)の8秒間で40か所を繰り返し指定し、両方の結果が画面に出るまでの時間を測りました。2つのセッションは同じMacで時間を重ねて実行しました。コードの版、入力方法、測定間隔は異なります。測定値にはシーク、前処理、推論、画面更新、テストツールの待ち時間が含まれます。各行は1つのセッションの記録です。

| 入力と版 | 間隔 | 観測 / 予定 | 中央値（ms） | 95パーセンタイル（ms） | 最大（ms） | 最初の1時間 → 最後の1時間の中央値（ms） |
|---|---:|---:|---:|---:|---:|---:|
| 16:9 · b88fc36 | 10 s | 2880 / 2880 | 678 | 938 | 2223 | 620 → 798.5 |
| Source · 4e011a9 | 30 s | 900 / 900 | 685 | 957.1 | 2736 | 629 → 813 |

どちらのセッションでも測定漏れや次の測定時刻を超える遅れはありませんでした。時点としきい値を固定すると検出枠の数は一定でした。元映像を使ったセッションでは、Bのしきい値を上げると900回中877回で枠の数が変わりました。しきい値を戻すと同じ時点で元の数に戻りました。1本の映像を繰り返し観察したもので、検出の正誤は確認できません。

### 新しいセッションでは待ち時間が短くなるか

複数のセッションで待ち時間が延びたため、[比較する2区間を記録](../research/session-age-plan.json)しました。各区間で元映像を使う同じ版のChromeセッションを新たに開きました。最初の区間では新しいセッションが後に、次の区間では先に同じフレームを解析しました。区間ごとに40か所を対応づけ、時間差は12秒以内としました。差は時点ごとに新しい測定値から既存の値を引いたものです。差の中央値と、2つの中央値を引いた値は異なることがあります。

| 新規セッションの順序 | 時間差 | 既存の中央値（ms） | 新規の中央値（ms） | 差の中央値（ms） | 最初のペアを除いた差（ms） |
|---|---:|---:|---:|---:|---:|
| 後に実行 | 10.28–10.294 s | 739.5 | 747.5 | +3.5 | +3 |
| 先に実行 | 4.106–4.13 s | 917 | 911 | −12 | −12 |

どちらのしきい値でも検出数は一致しました。1台のコンピューター上で他の処理による負荷とセッションの経過時間を切り分けられないため、遅延の原因、メモリリーク、実行時間の同等性までは判断できません。連続再生時の処理速度やイベント検出の遅延は測定していません。

簡単に確認するには、研究用サーバーを起動して最初のコマンド群を実行します。全体を検証する場合は新しいフォルダーを用意し、16:9と元映像の測定をそれぞれ別のターミナルで開始します。元映像の開始行が記録されたら、別のターミナルで比較セッションを実行します。すべて終了してから最後のコマンドを実行します。準備時間の見積もりはChromeの起動時刻にだけ使います。順序が逆になった場合や時間差が12秒を超えた場合、比較スクリプトは処理を中止します。初回の準備に約8秒かかったため、2回目の見積もりを調整しました。比較するフレームの範囲は変えていません。測定時間は機器によって異なります。

~~~sh
mkdir -p work/endurance
node research/check-endurance.cjs http://127.0.0.1:8787/ 1 10 work/endurance/short.jsonl source
python research/summarize_endurance.py work/endurance/short.jsonl
~~~

~~~sh
node research/check-endurance.cjs http://127.0.0.1:8787/ 480 10 work/endurance/viewport.jsonl transformer
node research/check-endurance.cjs http://127.0.0.1:8787/ 450 30 work/endurance/source.jsonl source
python research/run_session_controls.py http://127.0.0.1:8787/ work/endurance/source.jsonl --warmup 2.75 --second-warmup 7.50
python research/compare_sessions.py work/endurance/source.jsonl work/endurance/viewport.jsonl work/endurance/fresh-760.jsonl work/endurance/fresh-840.jsonl --output work/endurance/recomputed.json
~~~

[JSON](../outputs/browser-endurance.json) · [Chrome](../research/check-endurance.cjs) · [Python](../research/compare_sessions.py)

## 4チャンネル同時再生時の更新頻度

シーク試験の後に、Apple M4 Pro搭載のMac 1台でモニター画面の更新頻度を測りました。同じ端末で画面の検証なども行っています。Chromeの1つのタブで公開映像4本を等速で35分間ループ再生し、1つのワーカーで順に処理しました。WebGPU、追加の拡大処理、オプションの時系列・映像による再確認はオフにし、メタデータだけを保持しました。全チャンネルに直近の結果が表示されてから、画面の測定値が更新された回数を数えました。検出枠が0件の場合も数えます。

| 場面 | 更新回数 | 毎秒の更新数 | 間隔の中央値（ms） | 95パーセンタイル（ms） | 最長間隔（ms） | 1秒を超えた間隔 |
|---|---:|---:|---:|---:|---:|---:|
| 屋根火災 · fire | 2,997 | 1.427 | 670.7 | 858 | 1148.2 | 2 |
| ダンプトラック · vehicle | 2,996 | 1.427 | 670.5 | 860.5 | 1582.2 | 3 |
| クレーン作業員 · ppe | 2,995 | 1.426 | 670.5 | 861.8 | 1349.4 | 4 |
| 転倒の再現 · multi | 2,998 | 1.428 | 670.7 | 859.1 | 1015.5 | 2 |

毎秒の更新数は実際の経過時間を基準にしました。間隔は同じチャンネルで次の結果が表示されるまでの時間です。更新の合間に短い出来事を見逃す可能性があります。カメラのフレームレートや事象の検出遅延、検出精度は別の指標です。実際のカメラ、ネットワーク、他の機器では別途検証が必要です。[結果ファイル](../outputs/four-streams.json)に画像は含まれません。[映像の出典](../media/SOURCES.ja.md) · [検証コード](../research/check-four-streams.cjs)

~~~sh
node research/check-four-streams.cjs http://127.0.0.1:8787/ 2100 work/four-streams.json
~~~

## 研究概要を再生成する

公開した測定値から3言語の研究概要を再生成できます。画像やモデルの重みを取得する必要はありません。Python、Node.js、Chrome、`playwright-core` を用意し、リポジトリのルートで実行してください。2番目のコマンドで `docs/research/` のPDFとプレビュー画像が上書きされます。最後の検証では、[ローカルデモ](../README.ja.md)をポート8787で起動しておいてください。ブラウザーのJavaScriptを無効にした状態で表示を確かめます。

~~~sh
python3 research/render_findings.py
node research/print-findings.cjs
python3 research/render_findings.py --check
node research/check-findings.cjs http://127.0.0.1:8787/
~~~

## データと利用条件

公開するのは測定値とスクリプトです。チェックポイント、変換済みONNX、COCOの画像と正解データは配布していません。コードと重みの利用条件は個別に確認してください。実際の安全判断には使用できません。

[RT-DETRv4 · paper](https://arxiv.org/abs/2510.25257) · [AIMIA-PKU · checkpoint and source](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [Apache-2.0 · upstream code](https://github.com/AIMIA-PKU/RT-DETRv4/blob/55fefaaed7efe2a5f72d0a18fd4e05965e35c292/LICENSE) · [YOLO26s ONNX · AGPL-3.0](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [COCO](https://cocodataset.org/#termsofuse)

[駐車場の写真を2分割すると、より多くの人を検出できるか](parking-aerial.ja.md) · [96通りを比べる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1)
