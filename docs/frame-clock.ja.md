# ブラウザのAIが読み取ったのは何秒のフレーム？

[English](frame-clock.md) · [한국어](frame-clock.ko.md) · [日本語](frame-clock.ja.md)

[フレーム時刻を比べる](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#frame-time) · [表示する段を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#viewport-test) · [手元のブラウザで計測する](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ja)

**1台のMacで記録した1,406回の更新のうち1,057回（75.2%）で、推論に使ったフレームの時刻と再生位置に25ミリ秒以上の差がありました。** カメラと手元のファイルは計測対象外です。以前に公開した[70回の計測](channel-cadence.ja.md)とは別の実験です。

## 手元の端末で試す

1. [処理間隔の実験](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ja)で **AI 開始** を押します。初回はモデルをダウンロードします。
2. フレーム時刻の欄でCH 04を選びます。推論に使ったフレームの時刻と取得時の再生位置を比べてください。もう一方の欄は、取得後にAIの処理が完了し、ページに結果が書き込まれるまでの経過時間です。
3. 4つの映像がすべて見える位置までスクロールし、チャンネルを切り替えます。欄を閉じると計測値は消去されます。フレーム時刻を取得できない場合は「—」と表示します。モデルの時間基準は従来どおり再生位置です。

[![実際のChromeでチャンネル4のフレーム時刻と入力後の経過時間を並べた画面](images/frame-clock/live.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ja)

推論用のキャンバスにコピーする`VideoFrame`から、時刻を示す`timestamp`を読み取ります。コピー直後にフレームを解放します。再生位置には取得直前の`video.currentTime`を使います。この2つの値は映像内の位置を表します。時刻差に処理時間やディスプレイの表示遅延を加算することはできません。

[W3C WebCodecs](https://www.w3.org/TR/webcodecs/#videoframe-interface) · [MDN VideoFrame.timestamp](https://developer.mozilla.org/en-US/docs/Web/API/VideoFrame/timestamp) · [MDN VideoFrame.close()](https://developer.mozilla.org/en-US/docs/Web/API/VideoFrame/close)

## 同じ映像を使った4回の計測

Chrome 159.0.8154.59とONNX Runtime WebのWASMを使い、公開映像4本を等速で繰り返し再生しました。表示領域は1440×1024です。チャンネルは火災、車両、ヘルメット、姿勢の順に固定しました。毎回ブラウザを新しく起動し、各チャンネルが最低3回更新された後の60秒間を計測しました。

[![処理順を切り替えた4回の計測で、チャンネルごとの更新回数と時刻差の中央値を比較した図](images/frame-clock/channels.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#frame-time)

| 回 | 処理順 | 火災 | 車両 | ヘルメット | 姿勢 | 新しい姿勢スコア | 絶対差の中央値 | 95パーセンタイル |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 順送り | 90 | 88 | 88 | 88 | 0 | 73ms | 180.3ms |
| 2 | 間隔を自動調整 | 58 | 59 | 59 | 175 | 157 | 92ms | 185.9ms |
| 3 | 間隔を自動調整 | 58 | 59 | 59 | 173 | 155 | 95.8ms | 198ms |
| 4 | 順送り | 89 | 88 | 87 | 88 | 0 | 60.2ms | 181.9ms |

間隔の自動調整では新しい姿勢スコアが増え、車両の更新回数は88回から59回に減りました。更新回数はフレームを解析する機会を表します。実際に車両や転倒を何件見逃したかは判断できません。

- 映像内の2つの時刻の絶対差は、中央値が91.1ms、95パーセンタイルが182.5msでした。20fpsでは1フレームが50msです。集計の区切りには25msを使いました。
- 取得からワーカーの処理完了までの中央値は173.6ms、完了からページの更新までは0.3ms、全体では174.0msでした。各段階の中央値の合計は、全体の中央値と一致するとは限りません。ディスプレイに実際に表示された時点は計測していません。
- 繰り返し再生の境界が116回あり、遅れて届いた応答を27件破棄しました。境界を越えた後に前の区間の結果が表示された例は0件でした。
- **事後の確認**として、同じ区間で連続する姿勢入力484組について、間隔が550msを超えるかを調べました。再生位置だけで超えたのは4組、フレーム時刻だけで超えたのは3組です。時系列モデルを再実行していないため、警報が7件変化したとは言えません。

[事前計画](../research/frame-clock-plan.json) · [更新記録](../research/frame-clock-runs.json) · [集計結果](../outputs/frame-clock.json) · [実行コード](../research/measure-frame-clock.cjs)

## スクロール位置を変えた追加実験

最初の実験では下段のチャンネルで時刻差が大きくなりました。追加実験では動画、チャンネル、モデルを固定し、順送りで処理しました。上段のみ、両方の段、下段のみを表示する3条件を、可能な6通りの順序で試しました。スクロール後に4秒間待ち、各条件を30秒ずつ計測しました。更新のたびに4つの映像領域が画面の内外のどちらにあるかを確認しました。

どの条件でも計測パネルの高さを160ピクセル以上に保ち、スムーズスクロールとスクロール位置の自動補正をオフにしました。スクロール中も動画の再生を続けました。

[![記録した値を使って表示領域の内外を比較する図。動画のフレームは含みません。](images/frame-clock/viewport.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#viewport-test)

| チャンネル | 片方の段を表示したときの画面内 | 4つとも表示 | 画面外 | 対応差の中央値 |
|---|---:|---:|---:|---:|
| 火災 | 24.25ms | 18.6ms | 163.75ms | +141.5ms |
| 車両 | 23.75ms | 22.05ms | 165.7ms | +140.05ms |
| ヘルメット | 22.85ms | 21.05ms | 161.85ms | +140.1ms |
| 姿勢 | 19.9ms | 22.65ms | 160.7ms | +139.8ms |

**計3,172回の更新を確認し、比較した24組のうち24組で画面外のほうが時刻差の中央値が大きくなりました。** 最初の3つの数値列では、まず各区間の絶対差の中央値を求め、次に6回分の中央値を取りました。最後の列では各回で画面外の中央値から画面内の中央値を引き、その差の中央値を示しています。4つとも表示した条件は別に比較しました。

1台の端末と1種類のブラウザで繰り返し観測した結果です。画面の内側に映像領域があっても、ほかの要素が映像を覆うことがあります。ブラウザ内部の原因、他の端末の性能や検出精度は判断できません。比較する際は、表示領域の大きさとスクロール位置も記録してください。

[追加実験の計画](../research/viewport-plan.json) · [18区間の記録](../research/viewport-runs.json) · [対応のある比較結果](../outputs/viewport-study.json) · [実行コード](../research/measure-viewport.cjs)

## 集計を再現する

Python 3.10以上で以下を実行すると、公開した数値とグラフのデータをもう一度検算できます。モデルやインターネット接続は不要です。計測時のコミットを含むGitのクローンでは、検証コマンドに`--git-sources`を付けて当時のコードも照合できます。

~~~sh
python3 research/verify_frame_clock.py
python3 research/verify_viewport.py
python3 -m unittest -q test_frame_clock test_viewport
~~~

新たに計測する場合は[全モデルの準備手順](hardware.ja.md)を参照してください。Chrome、Node.js、`playwright-core`が必要です。最初のコマンド群でサーバーを起動し、別の端末ウィンドウで次のコマンド群を実行します。計測中はタブを前面に保ち、ウィンドウの位置やサイズを変えないでください。結果は`work/`の下に保存されます。新しい計測には未使用の名前を指定します。コード、[動画](../media/SOURCES.ja.md)、[モデルの重み](../browser-models.json)の利用条件をそれぞれ確認してください。

現在のモニターでは、入力の中断後に届いた結果の扱いを見直しました。元の計測を再現するには、以下の2つのコマンド群を別々のターミナルで、どちらもプロジェクトのルートから実行します。[再現ツール](../research/clock_replay.py)が46ファイルのハッシュを照合し、[計測当時のコード](../research/clock-v1/dispatch.js.txt)を別のフォルダーに復元します。ここでは同梱の公開動画4本だけを使い、個人の動画やカメラには現在のデモをご利用ください。すでに復元済みの場合、最初の1行は省略できます。

~~~sh
python3 research/clock_replay.py
cd work/clock-v1
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

~~~sh
cd work/clock-v1
node research/measure-frame-clock.cjs http://127.0.0.1:8787/ local-clocks
python3 research/verify_frame_clock.py --run local-clocks
node research/measure-viewport.cjs http://127.0.0.1:8787/ local-view
python3 research/verify_viewport.py --run local-view
~~~

[中断と入力切り替えの試験](../research/check-frame-clock.cjs)では、意図的に応答を遅らせた模擬モデルと、ファイル選択画面から開いた公開映像、Chromeの仮想カメラを使います。この結果は上の計測とは別です。実際のカメラの取り外しや長時間のスリープからの復帰は、実機での確認が必要です。
