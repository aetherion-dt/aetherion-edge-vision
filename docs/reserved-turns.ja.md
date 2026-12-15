# 姿勢スコアを保ちながら車両の観測機会を確保できるか

[English](reserved-turns.md) · [한국어](reserved-turns.ko.md) · [日本語](reserved-turns.ja.md)

[計測済みの16回を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame#reserve) · [手元のブラウザで実行](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=ja) · [フレーム時刻の計測方法](frame-clock.ja.md)

Mac 1台で4通りの処理順を比較しました。**処理枠を予約した場合は、4組すべてで6項目の基準を満たしました。** 車両映像の異なるフレームを1秒間に2回以上取得できた割合は、予約時が45.1〜45.4%、順送りが46.8〜47.5%でした。予約時には毎回、判定できた姿勢の更新173回のうち155回（89.6%）でスコアが表示されました。今回の順送りでは4回とも姿勢スコアが表示されませんでした。

繰り返し再生した映像には、車両イベントの正解区間がありません。実際に見逃した件数は分からないため、初期設定は順送りのままです。

[![4通りの処理順を4組で比較した一覧と、選んだ実行の6項目の判定](images/reserved-turns/matrix.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame#reserve)

## 比較表の見方

1. 表のマスを選びます。縦の1列が1組で、4通りの処理順を1回ずつ試しています。
2. **入力フレームの時刻**と**再生位置**を切り替えます。前者は推論に使ったフレームの映像内時刻、後者はコピー直前のプレーヤーの位置です。表の割合を切り替えても、6項目の判定には両方の時刻を使います。
3. 観測内訳を開くと、1秒間の開始時点を選べる時間幅が分かります。実行画面の **AI 開始** を押すと、初回にランタイムと重みを取得します。ライブ表示は準備中も含めて直近の最大60秒間を再生位置で集計するため、実験の数値とは異なる場合があります。

[![ブラウザで推論中の直近8回の更新順と2種類の割合](images/reserved-turns/live.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=ja)

## 実行ごとの処理間隔と観測機会

|組|実行|処理順|姿勢 P95, ms|表示率, %|新規/秒|他の最大 P95, ms|車両 再生位置, %|車両 フレーム, %|達成|
|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
|1|1|[順送り](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=round&group=1&basis=frame#reserve)|670.9|0.0|0.00|670.4|47.2|46.8|3/6|
|1|2|[姿勢優先](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=pose&group=1&basis=frame#reserve)|360.9|89.3|2.50|1032.3|2.1|2.1|4/6|
|1|3|[処理枠を予約](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame#reserve)|361.3|89.6|2.58|1364.0|45.0|45.1|6/6|
|1|4|[間隔を自動調整](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=deadline&group=1&basis=frame#reserve)|361.7|89.7|2.60|1030.2|0.0|0.0|4/6|
|2|5|[姿勢優先](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=pose&group=2&basis=frame#reserve)|362.0|89.3|2.50|1031.0|0.8|0.9|4/6|
|2|6|[間隔を自動調整](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=deadline&group=2&basis=frame#reserve)|359.6|89.5|2.57|1026.7|0.0|0.1|4/6|
|2|7|[順送り](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=round&group=2&basis=frame#reserve)|675.5|0.0|0.00|676.3|46.9|47.1|3/6|
|2|8|[処理枠を予約](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=2&basis=frame#reserve)|359.1|89.6|2.58|1363.8|45.2|45.3|6/6|
|3|9|[間隔を自動調整](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=deadline&group=3&basis=frame#reserve)|358.4|89.6|2.58|1023.5|0.0|0.0|4/6|
|3|10|[処理枠を予約](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=3&basis=frame#reserve)|359.9|89.6|2.58|1360.3|45.1|45.4|6/6|
|3|11|[姿勢優先](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=pose&group=3&basis=frame#reserve)|361.4|89.3|2.50|1033.4|0.4|0.4|4/6|
|3|12|[順送り](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=round&group=3&basis=frame#reserve)|672.1|0.0|0.00|673.9|47.1|47.5|3/6|
|4|13|[処理枠を予約](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=4&basis=frame#reserve)|359.6|89.6|2.58|1356.8|45.2|45.4|6/6|
|4|14|[順送り](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=round&group=4&basis=frame#reserve)|675.3|0.0|0.00|676.3|47.3|47.5|3/6|
|4|15|[間隔を自動調整](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=deadline&group=4&basis=frame#reserve)|359.3|89.6|2.58|1023.4|0.0|0.0|4/6|
|4|16|[姿勢優先](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=pose&group=4&basis=frame#reserve)|360.0|89.5|2.55|1024.0|0.0|0.5|4/6|

## 火災とヘルメットの映像への影響

**火災とヘルメットの映像では観測の機会が減りました。** 同じく入力フレームの時刻で計算すると、1秒間に2回以上取得できた割合は、順送りでは火災が46.6〜47.4%、ヘルメットが46.7〜47.3%でした。処理枠を予約すると、どちらも0%になりました。60秒間の更新は火災が42〜43回、ヘルメットが45回でした。2回の観測を求めたのは車両だけで、火災とヘルメットには入力間隔の基準を設けています。

## 短い区間で1回以上、2回以上観測できた割合

**結果を見た後の追加分析です。** チャンネル間の差に着目し、同じ16回の記録を再集計しました。区間の長さを変えても元の6項目の判定は変わらず、推論もやり直しません。2回以上の区間は1回以上にも含みます。1ループの最初と最後の標本の間に選択した長さの区間を取れなければ、ダッシュで示します。

**1秒間に2回取得できた割合が0%でも、映像の解析は続いていました。** 処理枠を予約した4回について入力フレームの時刻で集計すると、1秒間に1回以上取得できた割合は火災が69.6〜69.8%、車両が100%、ヘルメットが69.7〜70.3%でした。分母となる開始可能な時間幅は映像によって異なります。

[0.25〜2秒を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame&windowMs=1000#sampling) · [手元で実行](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=ja&study=slots&policy=reserve&windowMs=1000) · [全480通り](../outputs/slot-windows.json) · [集計コード](../research/slot_windows.py)

[![火災・車両・ヘルメットの各映像について1回以上と2回以上の観測機会を比べる画面](images/reserved-turns/windows.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame&windowMs=1000#sampling)

表は1組目の3回目に処理枠を予約したときの値です。各欄は1回以上、2回以上の順に示しています。ライブ表示は直近の最大60秒間の再生位置を使います。区間の長さを変更すると、モデルを再起動せずに棒グラフだけを再計算します。

|区間|火災, %|車両, %|ヘルメット, %|
|---:|---:|---:|---:|
|250 ms|15.5 / 0.0|34.5 / 0.0|15.6 / 0.0|
|500 ms|32.2 / 0.0|71.9 / 0.0|32.3 / 0.0|
|1000 ms|69.7 / 0.0|100.0 / 45.1|69.7 / 0.0|
|1500 ms|100.0 / 8.3|100.0 / 100.0|100.0 / 8.9|
|2000 ms|100.0 / 40.9|100.0 / 100.0|100.0 / 41.8|

## 手順と6つの判定基準

変えたのは処理順です。公開映像4本を等速再生し、予約方式では8回のうち姿勢に4回、車両に2回、火災とヘルメットに各1回を割り当てました。チャンネルの順番は **4 → 2 → 4 → 1 → 4 → 2 → 4 → 3** です。新しいフレームがなければ次に進むため、処理回数を保証するものではありません。同じ映像でも処理順ごとに読み取るフレームは異なります。

1. 姿勢の入力間隔の95パーセンタイルが500ms以下であること。
2. 判定できた姿勢の更新のうち、新しいスコアまたは前回のスコアが85%以上で表示されること。追跡中の人が1人でも判定可能なら対象とします。
3. 新たに計算したスコア数をループの切り替えも含む60秒で割り、毎秒1.5回以上となること。
4. 他の3チャンネルの入力間隔の95パーセンタイルがいずれも1,500ms以下であること。間隔は同じループ内の再生位置の差から最近順位法で求めます。
5. 再生位置から求めた車両の2回観測の割合が0を超え、同じ組の順送りに対する低下が5ポイント以内であること。
6. 推論に使ったフレームの映像内時刻でも同じ条件を満たすこと。両方の時刻で基準となる順送りの割合も0を超える必要があります。丸める前の値で4組それぞれを判定します。

同じループ内で、最初の観測時刻から最後の観測時刻の1秒前までを開始可能な範囲とします。異なる隣接時刻A、Bを両方含む開始時点は、Bの1秒前からAまでです。この区間を開始可能な範囲に収め、重複を除いた長さの合計を開始可能な時間幅の合計で割ります。分母がなければ未計測です。ループの切り替え時に応答を破棄すると分母も変わり得ます。

## 計測環境

Mac arm64 · Chrome 159.0.8154.59 · WASM · 1440 × 1024 · 20 fps

各方式を1番目から4番目まで1回ずつ配置し、組内で他の3方式の直後に1回ずつ来るよう順序を決めました。毎回ブラウザを新しく起動し、各チャンネルが3回以上更新された後、4本すべてを画面内に収めました。そこから4秒待ち、60秒間の表示結果を記録しました。合計で更新5,553回、ループ境界481回、応答の破棄139件、前の区間の結果を取り込んだ更新0件でした。以前の記録とは分けて分析しました。別の端末、長時間の運転、実際のカメラでの結果は分かりません。

## 結果の再計算

[事前計画](../research/slot-plan.json) · [計測記録](../research/slot-runs.json) · [集計結果](../outputs/slot-study.json) · [処理順](../slot-order.js) · [検証コード](../research/verify_slots.py)

Python 3.10以降があれば、モデルやネット接続なしで結果とウェブ表示のデータを照合できます。計測時のコミットを含むGitリポジトリでは、最初のコマンドに `--git-sources` を付けると、その時点の入力ファイルを検証できます。

~~~sh
python3 research/verify_slots.py
python3 research/slot_windows.py
python3 -m unittest -q test_slots test_slot_windows
~~~

## 手元の端末で計測する

プロジェクトのルートから始めます。Chrome、Node.js、npm、Python、curlが必要です。[機材ガイド](hardware.ja.md)と[モデル・映像の利用条件](../media/SOURCES.ja.md)を確認してください。必要なファイルは準備の段階で別途取得します。今回の計測にはNode.js 25.4.0とPlaywright Core 1.66.0を使いました。

~~~sh
npm install --prefix work/repeat-tools --ignore-scripts playwright-core@1.66.0
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

別のターミナルも同じルートで開きます。最初の3つの動作確認は16回の計測に含めません。タブを表示したままにし、測定ごとに別の作業フォルダー名を選んでください。観測時間の16分に加えて、起動と準備の時間がかかります。

~~~sh
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
node research/check-slot-order.cjs
node research/check-window-counts.cjs
node research/check-slots.cjs http://127.0.0.1:8787/
node research/measure-slots.cjs http://127.0.0.1:8787/ local-slots
python3 research/verify_slots.py --run local-slots
~~~

スクリーンショットには操作画面と計測値を掲載しています。リポジトリのコードは[Apache-2.0](../LICENSE)です。重みと元の映像にはそれぞれ別の利用条件があります。各更新の記録には時刻と状態だけを残しました。

## 計測当時の画面で再実行する

ライブの区間選択は16回の実験後に追加しました。当時の画面で試すには、プロジェクトのルートで次のコマンドを実行します。51個の入力ファイルを検証し、既存のファイルを上書きせずに work/slot-v1 を作成します。このフォルダーでオフラインの準備とサーバー起動を行います。別のターミナルではプロジェクトのルートで上記と同様に NODE_PATH を設定し、work/slot-v1 に移って最後の2つのコマンドで計測と検証を行います。新しい画面用の動作確認は現行版で実行してください。

~~~sh
python3 research/clock_replay.py --slots
~~~

[姿勢推定専用のワーカーを使う場合は？](browser-workers.ja.md) · [全28組を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=1&basis=frame#workers) · [手元で実行](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ja)
