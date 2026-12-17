# 4つの映像の更新間隔を測る

[English](channels.md) · [한국어](channels.ko.md) · **日本語**

[← プロジェクト概要](../../README.ja.md)　·　[デモを探す ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)　·　デモガイド 5 / 7

研究用に公開した例です。実際の安全判断には使用しないでください。コマンドはリポジトリのルートで実行します。

## 映像は流れているのに、姿勢のスコアが消えるのはなぜ？

[処理間隔の実験](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=ja)で **AI 開始** を押します。チャンネル4を見ながら、**処理順** を **順送り** から **姿勢優先** または **間隔を自動調整** に切り替えてください。解析画面は更新後3.5秒まで最新と表示されますが、映像上で姿勢データの間隔が0.55秒を超えると、時系列データを蓄え直します。直近60回の記録では、TCN 16が新たに計算したスコアと前回の値の再表示を区別しています。処理順を変えると集計がリセットされます。

[![同じ4映像を3通りの順序で処理した画面。下の時間軸で新しいスコアと前の値の再表示を区別できます。](../images/cadence/timing.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&layout=four&repeat=1&lang=ja)

**姿勢のスコアを保つと、ほかの映像にどんな影響がある？** M4 Pro 1台でWASMを使い、75秒ずつ2回計測しました。有効な姿勢更新のうち、スコアが表示された割合は順送りでは2回とも **0%**、自動調整では **87.1%、89.6%** でした。一方、車両の映像を2回以上観測できる1秒間の割合は **37.5%、43.4%からいずれも0%** に下がりました。初期設定は順送りのままです。

[30分間の連続計測](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&metric=coverage&minute=11&lang=ja#long)で4項目すべてを満たしたのは、WebGPUで2回、WASMで1回でした。ここでは連続した入力をどの程度確保できるかを測っています。転倒の検出結果は上の区間評価をご覧ください。[姿勢映像の順番を入れ替える](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WebGPU&lang=ja#swap) · [結果・方法と画像の出典](../channel-cadence.ja.md) · [本実験62回](../../outputs/cadence.json) · [追加8回](../../outputs/crossover.json)

### [70回の計測記録から結果を確かめる](../../data/browser-timing-v1/README.ja.md)

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ja#researchNow">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/study-index/mobile.ja.jpg">
    <img src="../images/study-index/desktop.ja.jpg" alt="デモのトップページに並ぶ3つの実験。中央のグラフでは、1分ごとの動作スコア表示率の最低値が41.3%です。">
  </picture>
</a>

中央のグラフで表示率が最も低かったのは **41.3%** です。WASMの初回計測の11分目に、有効な姿勢が得られた121回のうち50回でスコアが表示されました。1台のMacで本実験62回と追加実験8回を行い、**385,193回分の画面更新**を記録しました。Python 3.10以降で両方の報告書をオフラインで検証できます。

[**データと検証ツールを入手 · ZIP**](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [チャンネル別 · CSV](../../data/browser-timing-v1/all-channels.csv) · [1分ごと · CSV](../../data/browser-timing-v1/minute-totals.csv) · [ソフトウェア検査48項目](../../data/browser-timing-v1/quality-checks.csv)

~~~sh
python3 -B research/verify_browser_timing.py
~~~

**どこで撮影した映像でしょうか。** [工事現場の映像の出典](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=ja)を開くと、同じ映像から切り出した2本と、同じ現場で撮影した別の3本が確認できます。データを分割する際は、この5本をまとめて扱います。[映像一覧とヘルメットの拡大比較](../../research/data-manifest.ja.md)を合わせると、元の映像37本から抜き出した41本が31グループに分かれます。拡大比較の写真2枚を含め、いずれも未知の現場での評価には使いません。

## スクロールで画面の外に出た映像はどうなる？

4本の公開動画で火災・車両・ヘルメット・姿勢の各モデルを動かし、**AIが読み取ったフレームの時刻とプレーヤーの再生位置**を照らし合わせました。下の画面を開いて、上段のみ、4つすべて、下段のみと表示を切り替えると、同じチャンネルの値を比べられます。

[![上段だけを表示したときのフレーム時刻と再生位置のずれを4チャンネルで比較した計測画面](../images/frame-clock/viewport.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#viewport-test)

1台のMacでChromeとWASMを使い、**3,172回**の更新を記録しました。6回の計測で4チャンネルを比較したところ、**24組すべて**で画面外のほうが時刻のずれが大きくなりました。増加幅の中央値はチャンネル別に **139.8〜141.5ms** でした。検出精度や通知の遅れについては別途検証が必要です。

[表示位置ごとの結果](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#viewport-test) · [別の実験で4回計測した値](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#frame-time) · [このブラウザーで計測](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ja) · [実験方法と検証手順](../frame-clock.ja.md)

## 姿勢スコアを保ちながら車両の観測機会を確保できるか

Mac 1台で4通りの処理順を比較しました。**処理枠を予約した場合は、4組すべてで6項目の基準を満たしました。** 車両映像の異なるフレームを1秒間に2回以上取得できた割合は、予約時が45.1〜45.4%、順送りが46.8〜47.5%でした。予約時には毎回、判定できた姿勢の更新173回のうち155回（89.6%）でスコアが表示されました。今回の順送りでは4回とも姿勢スコアが表示されませんでした。

**火災とヘルメットの映像では観測の機会が減りました。** 同じく入力フレームの時刻で計算すると、1秒間に2回以上取得できた割合は、順送りでは火災が46.6〜47.4%、ヘルメットが46.7〜47.3%でした。処理枠を予約すると、どちらも0%になりました。60秒間の更新は火災が42〜43回、ヘルメットが45回でした。2回の観測を求めたのは車両だけで、火災とヘルメットには入力間隔の基準を設けています。

**1秒間に2回取得できた割合が0%でも、映像の解析は続いていました。** 処理枠を予約した4回について入力フレームの時刻で集計すると、1秒間に1回以上取得できた割合は火災が69.6〜69.8%、車両が100%、ヘルメットが69.7〜70.3%でした。分母となる開始可能な時間幅は映像によって異なります。 [0.25〜2秒を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame&windowMs=1000#sampling)

繰り返し再生した映像には、車両イベントの正解区間がありません。実際に見逃した件数は分からないため、初期設定は順送りのままです。

[![4通りの処理順を4組で比較した一覧と、選んだ実行の6項目の判定](../images/reserved-turns/matrix.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame#reserve)

[計測済みの16回を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame#reserve) · [手元のブラウザで実行](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=ja) · [実験方法と各チャンネルへの影響](../reserved-turns.ja.md)

<!-- worker-pairs -->
## 姿勢推定を専用ワーカーに分けると何が変わる？

4チャンネルの同時再生で、姿勢スコアが表示されたのは対象となる更新のうち、ワーカー1つで**0/348 (0.0%)**、2つで**1155/1315 (87.8%)**でした。事前に決めた条件をすべて満たした回数は**0/4 → 4/4**でした。1台のMacでスコアの表示頻度を測った短時間の試験です。判定の正しさは調べていません。

[![7通りのチャンネル構成ごとに、ワーカー数と姿勢スコアの表示率、火災・車両・ヘルメットの観測機会を比較する実画面](../images/browser-workers/pairs.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=1&basis=frame#workers)

[全28組を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=1&basis=frame#workers) · [手元で実行](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ja) · [観測機会の数え方](../browser-workers.ja.md) · [JSON](../../outputs/worker-study.json)
<!-- /worker-pairs -->

<!-- half-hour-workers -->
## 4チャンネルを30分間、安定して処理できるか

16項目をすべて満たしたのは、ワーカー1つで **60分中0分**、2つで **60分中60分** でした。30分を通して合格したのはそれぞれ **2回中0回**、**2回中2回** です。2回とも合格した場合に限り、継続の基準を満たします。同じMac 1台で公開映像4本を繰り返し再生した結果です。

[![30分間の試験4回を1分ごとに比較した画面](../images/browser-workers/bars.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=shown#worker-minutes)

既定値はワーカー1つのままです。この試験が示すのは、Mac 1台でのブラウザーの処理間隔とスコア表示です。検出精度と他の機器での性能は別途確認する必要があります。

[全120分を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) · [試験方法と全結果](../worker-endurance.ja.md) · [JSON](../../outputs/worker-endurance.json)
<!-- /half-hour-workers -->

---

[← 映像の途切れや視点の違いと人物追跡](tracking.ja.md)　·　[入力条件を変えて検出器を比べる →](detectors.ja.md)
