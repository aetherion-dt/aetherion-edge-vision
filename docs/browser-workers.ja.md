# 姿勢推定を専用ワーカーに分けると何が変わる？

[English](browser-workers.md) · [한국어](browser-workers.ko.md) · [日本語](browser-workers.ja.md)

4チャンネルの同時再生で、姿勢スコアが表示されたのは対象となる更新のうち、ワーカー1つで**0/348 (0.0%)**、2つで**1155/1315 (87.8%)**でした。事前に決めた条件をすべて満たした回数は**0/4 → 4/4**でした。1台のMacでスコアの表示頻度を測った短時間の試験です。判定の正しさは調べていません。

[![7通りのチャンネル構成ごとに、ワーカー数と姿勢スコアの表示率、火災・車両・ヘルメットの観測機会を比較する実画面](images/browser-workers/pairs.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=1&basis=frame#workers)

[全28組を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=1&basis=frame#workers) · [手元で実行](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ja) · [計測結果](../outputs/worker-study.json) · [時刻の記録](../research/worker-runs.json)

**ほかの映像はどうなったか。** 1秒間に異なるフレームを2回以上観測できる区間の割合は、ワーカー1つで47.0%–47.7%、2つで95.0%–100.0%でした。火災・車両・ヘルメットの3映像を各4組で測った範囲です。観測が2回あっても、見逃しは起こり得ます。

各セルは全条件を満たした回数です。クリックすると同じ構成の結果を開きます。同じチャンネル数のすべての構成が4組とも条件を満たした場合に限って数えると、ワーカー1つでは**2チャンネル**、2つでは**2, 3, 4チャンネル**が該当します。

| 使用チャンネル | ワーカー1つ | ワーカー2つ |
| --- | ---: | ---: |
| 火災 · 車両 · ヘルメット · 姿勢 | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=1&basis=frame#workers) |
| 火災 · 車両 · 姿勢 | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=124&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=124&workers=2&block=1&basis=frame#workers) |
| 火災 · ヘルメット · 姿勢 | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=134&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=134&workers=2&block=1&basis=frame#workers) |
| 車両 · ヘルメット · 姿勢 | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=234&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=234&workers=2&block=1&basis=frame#workers) |
| 火災 · 姿勢 | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=14&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=14&workers=2&block=1&basis=frame#workers) |
| 車両 · 姿勢 | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=24&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=24&workers=2&block=1&basis=frame#workers) |
| ヘルメット · 姿勢 | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=34&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=34&workers=2&block=1&basis=frame#workers) |

## 観測機会の数え方

**ワーカー1つ**では、動作中の全チャンネルを順に処理します。**2つ**では、1つを姿勢推定専用とし、もう1つが残りの映像を順に処理します。それぞれWASMスレッド1本で1フレームずつ処理し、処理が終わると次のフレームを選びます。同じ20 fpsの動画を等速で繰り返しても、処理速度によって入力フレームは変わります。既定値はワーカー1つです。

7通りの構成で、2方式を続けて試すペアを4回ずつ実施しました。後半28回は前半28回を逆順にし、各構成でどちらも2回ずつ先に実行しました。毎回1440 × 1024のChromeウィンドウを1つだけ新しく開き、前面に置きます。各チャンネルで3回以上更新してから4秒待ち、続く60秒の画面更新を集計しました。全56回で入力、表示状態、ワーカーの割り当て、終了処理の検査に合格し、再試行はありません。設定や障害注入の試験は別に行いました。

[Chrome 159.0.8154.59 · macOS arm64 · WASM](../research/worker-plan.json) · [`1af1dd3`](https://github.com/aetherion-dt/aetherion-edge-vision/tree/1af1dd328000f43d8415f5cb1b0bb9817081a033) · [`VideoFrame`](frame-clock.ja.md)

1. 連続区間で再生位置を基準に測った入力間隔の95パーセンタイルが、姿勢では500 ms以下、ほかの各チャンネルでは1,500 ms以下であること。昇順に並べ、累積95%に初めて達する値を使います。
2. 少なくとも1人が判定保留ではない更新を分母にします。新規または再利用のスコアが表示された割合が85%以上で、新規スコアだけでも毎秒1.5回以上必要です。冒頭の割合は更新数を合算した値です。条件は試行ごとに適用します。
3. ほかの各チャンネルでは、最初と最後の観測時刻の間に収まる1秒区間を対象にします。動画の繰り返しや時刻の逆行で区切ります。開始できる時間全体のうち、1回以上観測できる割合と、異なる時刻に2回以上観測できる割合を求めます。再生位置と入力フレーム時刻の両方で判定します。両方式とも割合は0%を超え、同じペアのワーカー1つの結果からの低下は5ポイント以内とします。分母がなければ未達です。
4. チャンネル数に応じて試行ごとに8、12、16項目、計608項目を丸める前の値で判定します。下表の火災・車両・ヘルメット列はフレーム時刻で2回以上観測できる割合です。詳細画面では再生位置での値、分母となる時間、1回以上の割合も確認できます。CSVには全56回を収録しました。

## 4チャンネルの全8回

| 組 | 試行 | ワーカー数 | 表示 | 新規/秒 | 姿勢の間隔 P95, ms | 火災 | 車両 | ヘルメット | 条件達成 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=1&block=1&basis=frame#workers) | 1 | 0/88 | 0.00 | 671.8 | 47.7% | 47.5% | 47.5% | 13/16 |
| 1 | [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=1&basis=frame#workers) | 2 | 300/340 | 2.58 | 175.9 | 100.0% | 100.0% | 100.0% | 16/16 |
| 2 | [23](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=2&basis=frame#workers) | 2 | 280/320 | 2.47 | 196.2 | 95.0% | 95.5% | 95.3% | 16/16 |
| 2 | [24](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=1&block=2&basis=frame#workers) | 1 | 0/86 | 0.00 | 673.3 | 47.2% | 47.6% | 47.0% | 13/16 |
| 3 | [33](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=1&block=3&basis=frame#workers) | 1 | 0/88 | 0.00 | 672.9 | 47.5% | 47.0% | 47.5% | 13/16 |
| 3 | [34](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=3&basis=frame#workers) | 2 | 294/334 | 2.50 | 181.8 | 100.0% | 99.9% | 99.9% | 16/16 |
| 4 | [55](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=4&basis=frame#workers) | 2 | 281/321 | 2.42 | 189.1 | 96.9% | 97.0% | 97.2% | 16/16 |
| 4 | [56](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=1&block=4&basis=frame#workers) | 1 | 0/86 | 0.00 | 675.6 | 47.2% | 47.3% | 47.1% | 13/16 |

全56回で表示更新は**28,990件**、動画の繰り返し境界は1,253件、破棄した応答は552件でした。古い区間の結果が遅れて表示された例は0件です。4チャンネルでの入力から画面要素更新までの遅延の95パーセンタイルは、ワーカー1つで182.5–183.4 ms、2つで181.2–195.1 msでした。2つのワーカーで結果が表示された処理のうち、2件が同時に進行していた時間は60秒中56.79–57.41秒です。転送や待機も含みます。CPU使用率、消費電力、ディスプレイの表示遅延は測っていません。

先の順番予約の試験では姿勢スコアの表示率が上がりましたが、その方式では火災とヘルメットを1秒間に2回観測できる区間はありませんでした。今回は専用ワーカーを加えた分、同時に使う計算資源が変わります。両試験の結果は合算しません。既定値の変更には、別の機器で長時間動作させてメモリ、電力、発熱、フレームの欠落を確認し、実際の事象のラベルと照合する必要があります。 [順番予約の試験](reserved-turns.ja.md)

## Chromeで試す

実行リンクからAIを開始すると、同梱の公開動画4本を使ってブラウザ内でONNXモデルが動きます。この試験はカメラやローカルファイルへのアクセスを要求しません。下の画像は別途実行して撮影したものです。上の比較表には保存した結果を使います。実行中は最初の1分間を累積し、その後は直近60秒間を表示します。

[![Chromeでワーカーを2つ使い、WASM推論を実行した画面](images/browser-workers/live.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ja)

## モデルなしで再計算

Python 3.10以降の標準ライブラリだけで55件の入力ハッシュを確認し、結果を再計算してページの埋め込みデータと照合します。Gitの履歴が手元にあれば、`--git-sources`で計測時のコミットも確認できます。

~~~sh
python3 research/verify_workers.py
python3 -m unittest -q test_workers
~~~

## 計測を再現する

新しく計測する場合は、試験時の画面を別のフォルダーに復元してテスト用ツールを用意します。Python、Chrome、Node.js、npm、curlが必要です。オフライン環境の準備時にランタイムとモデルを各配布元の条件に従って取得します。既存のフォルダーは上書きしません。

~~~sh
python3 research/clock_replay.py --workers worker-replay
cd work/worker-replay
npm install --prefix work/repeat-tools --ignore-scripts playwright-core@1.66.0
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

別のターミナルをリポジトリのルートで開いて実行します。ブラウザを前面に置き、ほかの処理による負荷は避けます。最初の2つの動作確認は集計に含めません。1分間の試行56回と起動・準備で1時間以上かかります。機器によって結果は変わります。

~~~sh
cd work/worker-replay
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
node research/check-worker-results.cjs http://127.0.0.1:8787/
node research/check-workers.cjs http://127.0.0.1:8787/
node research/measure-workers.cjs http://127.0.0.1:8787/ local-workers
python3 research/verify_workers.py --run local-workers
~~~

記録にはチャンネル番号、更新の種類、試行開始からの相対時刻が含まれます。画像、個人の識別子、機器名は保存しません。映像、コード、ランタイム、モデルにはそれぞれの利用条件があります。 [Apache-2.0](../LICENSE) · [映像とモデルの利用条件](../media/SOURCES.ja.md) · [機器の選び方](hardware.ja.md)

[4チャンネルを30分間、安定して処理できるか](worker-endurance.ja.md)
