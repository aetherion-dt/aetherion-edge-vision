# 転倒の警報が出る時刻と続く時間を分けて考える

[English](fall-review.md) · [한국어](fall-review.ko.md) · [日本語](fall-review.ja.md)

[3.80秒から比較](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76) · [元映像126本の分析](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&method=trend&iou=0.3&tail=plus800#analysis) · [入力の再現性](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja#repro) · [ライブ監視](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=ja)

**両方式で同じ34件の転倒を検知しました。一方、日常動作中の警報には差がありました。** 日常動作65本のうち、単一フレームで警報が出たのは18本、時系列では28本でした。警報を長く出し続けると、開始時刻が同じでも注釈と重なる時間が増える場合があります。そこで警報の回数と継続時間を両方調べました。

## まず1本の映像で試す

[![76フレーム目の同じ姿勢に対し、単一フレームでは日常動作、時系列では転倒の疑いと表示された日本語のデモ画面](images/fall-review/player.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76)

1. 「最初の警報」の時刻を交互に押して、3.80秒と4.20秒の場面を見比べます。[後方への転倒](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76)の例では、時系列の方が0.40秒早く警報を出しました。この数値はこの映像での差です。
2. **2.5 Hz · A** は0秒から、**B** は0.20秒から、いずれも0.40秒おきに姿勢を観測します。映像は毎秒20フレームのままです。姿勢の観測時刻には直近の時刻を表示します。最初の観測までは次の姿勢を先取りしません。
3. **画面下部35%の関節を隠す** を選びます。抽出済みの関節を取り除く実験です。実際の遮蔽物が検出器に及ぼす影響は測っていません。灰色の斜線は入力不足、紫色の斜線は上位のスコアの差が小さいために判定を保留した区間です。
4. 色の帯は観測ごとの判定です。その下の細い線は、間隔が0.30秒以内の警報をつないだ区間です。青色はデータ提供者が示した転倒区間です。[座位からの転倒](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=seated)は開始・終了時刻がそろわないため採点から除いています。日常動作の例に転倒の注釈はありません。

**再生とライブ推論の違い。** 公開例6本では、音声を除いた配布映像を事前に解析した結果を再生します。[骨格のみのリンク](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76&mode=pose)を直接開くと、顔の関節を含まない骨格図、時刻、判定を読み込みます。MP4の取得はありません。映像を見た後で表示を切り替えた場合、以前読み込んだ映像がブラウザのキャッシュに残ることがあります。[スマートフォンでの表示](images/fall-review/mobile.ja.jpg) · [出典と加工内容](../media/SOURCES.ja.md#fall-review-examples)

[ライブ監視](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=ja)で **AI 開始** を押すと、ブラウザ内で実際に推論します。前方、後方、座位からの転倒の公開映像で「転倒の疑い」が出たら、イベントを選んで **この時刻で比較** を押します。警報の前後を最大5秒ずつ確認でき、映像の端で再生が止まります。紫色の印が監視側の警報時刻です。**監視の警報** を押すとそのフレームに戻ります。2枚のカードには研究用に別途計算した判定を表示します。監視はその間も続きます。ブラウザの戻る操作か **監視に戻る** を使えば絞り込み条件が維持されます。個人のファイル、ウェブカメラ、合成映像のイベントにはこの比較を表示しません。

## 元映像126本で分かったこと

学習には [CAUCAFall v5](https://data.mendeley.com/datasets/7w7fccy7ky/5) の100本を使いました。評価には [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) の参加者2〜4の映像と [v2.1の区間注釈](https://zenodo.org/records/13354453) を使用し、区間が特定できない転倒2本を除外しました。以前に検証した元映像の姿勢データを使った**事後分析**です。再生例6本は評価数に加えていません。参加者は3人に限られ、新しい現場での性能を推定するには不十分です。

| 基本条件での比較 | 単一フレーム | 時系列 |
|---|---:|---:|
| 転倒61件と一致した警報 | 34 | 34 |
| 全映像で一致しなかった警報 | 85 | 105 |
| イベントの適合率 / 再現率 | 28.6% / 55.7% | 24.5% / 55.7% |
| 一致した警報の遅延の中央値 | 0.65秒 | 0.60秒 |
| 判定を保留した観測点 | 1,124 / 5,411 | 1,470 / 5,411 |
| 警報が出た日常映像 | 18 / 65 | 28 / 65 |
| 日常映像での警報数 / 合計時間 | 33件 / 71.8秒 | 55件 / 95.8秒 |

基本条件は5 Hz、追加のマスクなし、時間の重なり（tIoU）0.3以上です。tIoUは共通区間の長さを和集合の長さで割った値です。転倒ごとに条件を満たす警報のうち最も重なる1件を数え、余分な断片や重複は誤警報に含めます。両方式で同じ時刻の同じ姿勢を使い、時系列では直前の最大1.5秒間の変化も使います。日常映像のうち、両方で警報が出たのは16本、単一フレームのみは2本、時系列のみは12本、どちらでも出なかったのは35本でした。

**最初に出た警報が注釈と一致するとは限りません。** 注釈の開始前に最初の警報が出たのは単一フレームで9本、時系列で11本でした。開始から1秒未満かつ注釈の終了前に最初の警報が出たのはそれぞれ29本と30本です。共通して一致した34件では単一フレームが先だったのが10件、時系列が先だったのが5件、同時だったのが19件です。転倒ごとに求めた開始時刻差の中央値は0秒でした。元映像の時刻は0.20秒刻みの推定値です。[ブラウザの処理時間](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja)は別に測定しています。

**両方式で見逃した27件。** 時系列では17件ですべての警報が注釈の長さの30%未満でした。時刻が正確でも一致の条件を満たせません。7件では一度も警報が出ず、残る3件はその他の不一致でした。単一フレームの内訳は同じ順に17件、6件、4件です。

| 観測条件 | 単一で一致 | 時系列で一致 | 両方で一致 | 時系列の保留率 |
|---|---:|---:|---:|---:|
| 5 Hz | 34 | 34 | 34 | 27.2% |
| 2.5 Hz A | 31 | 32 | 30 | 27.1% |
| 2.5 Hz B | 32 | 32 | 32 | 26.9% |
| 下部マスク、5 Hz | 4 | 4 | 3 | 33.7% |
| 下部マスク、2.5 Hz A | 4 | 4 | 2 | 33.5% |
| 下部マスク、2.5 Hz B | 3 | 4 | 3 | 33.9% |

## 警報の終了時刻だけを変える

[![警報を0.8秒延長すると、一致した転倒が34件から45件、日常動作中の警報時間が95.8秒から129.0秒になった比較画面](images/fall-review/analysis.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&method=trend&iou=0.3&tail=plus800#analysis)

基本条件での集計と見逃しの内訳は確認済みでした。延長の比較を実行する前に[終了条件5通り](../research/paired-alert-plan.json)を決めました。最初の統合後に、延長なし、0.20秒、0.40秒、0.80秒の延長、最大0.40秒で最初の判定保留時に打ち切る場合を比べます。映像の末尾で切り、接する区間と重なる区間をまとめます。間隔が0.30秒以内の警報をつなぐ処理は最初の1回だけです。

時系列で0.80秒延長すると、一致した転倒が**34件から45件**に増えました。日常映像で警報が出たのは同じ28本でした。断片がつながって警報は55件から40件に減りましたが、合計時間は95.8秒から129.0秒に延びました。全映像で判定保留中に警報が続いた時間も54.0秒増えました。最初の警報時刻は変わっていません。既定の終了条件を維持しました。

## 同じファイルで判定が変わった理由

再生用の6本から201フレームを抽出し、同じ端末の2つのPython環境で比較しました。5 Hzと観測回数を半分にする2通り、マスクの有無、2種類の判定方式を組み合わせると、判定の比較は1,608組、警報の時間軸は72組になります。表は**環境間で差が出た回数**です。

| 前処理 | デコード後のフレーム | 縮小後のフレーム | 判定 | 警報の時間軸 |
|---|---:|---:|---:|---:|
| 各環境の既定値 | 201 | 201 | 27 | 4 |
| デコードを統一 | 0 | 201 | 4 | 1 |
| デコードと縮小を統一 | 0 | 0 | 0 | 0 |

毎秒20フレームの表示時刻を確認しました。フルレンジの指定はありましたが色変換行列の指定はなかったため、FFmpeg 8.1.1でBT.601を使用し、OpenCVの `INTER_LINEAR_EXACT` で640×360に縮小しました。この事後検証は1台での比較です。判定の正しさや他の端末・ブラウザでの再現性を保証するものではありません。

## 検算と再現

**公開ファイルの検算。** リポジトリのルートでPython 3.12とNumPyを使用します。10件のテストで区間、ハッシュ値、集計の整合性を確認できます。姿勢キャッシュ、重み、映像のデコードは不要です。依存パッケージの導入後はオフラインで実行できます。サーバーを起動し、[ローカル画面](http://127.0.0.1:8787/fall-review.html?lang=ja)を開きます。

~~~sh
python3.12 -m venv work/verify-alerts
. work/verify-alerts/bin/activate
python -m pip install numpy==2.2.6
python -m unittest test_alert_review
python quickstart.py --no-open --port 8787
~~~

**元データから再計算する場合。** 別のターミナルで[先行研究の再現手順](pose-actions.ja.md)に従い、`work/pose-env` を作成して有効にします。学習と評価の姿勢キャッシュ、検証済みの注釈、所定の `work/ab/multi.onnx`、FFmpeg、ffprobe が必要です。出力先は毎回新しくします。元の姿勢キャッシュのハッシュ値が異なると処理は止まります。その場合は先行研究の `--reproduction` で先に入力の差を記録してください。再生用JSONにはソフトウェアのバージョンも含まれます。

~~~sh
python research/paired_alerts.py work/paired-check.json
cmp work/paired-check.json outputs/paired-alerts.json
python3.12 -m venv work/render-env
work/render-env/bin/python -m pip install numpy==2.5.5 opencv-python==5.1.0.95 onnxruntime==1.32.0
work/render-env/bin/python research/alert_playback.py work/replay-check --fetch
cmp work/replay-check/alert-playback.json outputs/alert-playback.json
work/render-env/bin/python research/playback_inputs.py work/pose-env/bin/python work/input-check.json
cmp work/input-check.json outputs/playback-inputs.json
~~~

**ブラウザでの動作確認。** ChromeとNode.jsの `playwright-core` を使います。最初の2つのコマンドではポート8787のサーバーを使います。最後のテストは別のターミナルで `python offline.py prepare --profile all` を実行後、`python offline.py serve --profile all --port 8788` を起動してから行います。[オフライン用サーバー](../offline.py)から検証済みの重みを読み込み、公開映像4本で実際に推論して監視への復帰を試します。Chromeでは模擬カメラを使用します。

~~~sh
node research/check-fall-review.cjs http://127.0.0.1:8787/
node research/capture-fall-review.cjs http://127.0.0.1:8787/ work/replay-screens
node research/check-fall-monitor.cjs http://127.0.0.1:8788/
~~~

[再生用の判定](../outputs/alert-playback.json)では、Fは転倒、Dは日常動作、Xは入力不足、Uはスコア差の不足です。[比較結果](../outputs/paired-alerts.json)には入力6条件 × しきい値3通り × 判定2方式 × 終了条件5通りを収録しました。[入力の検証](../outputs/playback-inputs.json) · [基本の警報と保留](../outputs/alert-study.json) · [検証手順](../research/validation-protocol.ja.md) · [データ一覧](../research/data-manifest.ja.md)

**出典と利用条件。** [プロジェクトのコード](../LICENSE)はApache-2.0です。Eraso ほかのCAUCAFallとAlam ほかのGMDCSA-24には [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) が適用されます。[映像と画面の出典表示](../media/SOURCES.ja.md#fall-review-examples)を残してください。[YOLO26n Pose ONNX](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) の重みは別途AGPL-3.0で提供され、リポジトリには含まれていません。本デモは研究・教育用です。
