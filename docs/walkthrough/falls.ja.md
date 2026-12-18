# 転倒の検出時刻と区間

[English](falls.md) · [한국어](falls.ko.md) · **日本語**

[← プロジェクト概要](../../README.ja.md)　·　[デモを探す ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)　·　デモガイド 3 / 7

研究用に公開した例です。実際の安全判断には使用しないでください。コマンドはリポジトリのルートで実行します。

## 別の室内映像でも転倒の判定は同じか

[87本の判定の変化をたどる](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja)　·　[手法と集計表](../fall-transfer.ja.md)

同じ姿勢データを二つの方式に入力し、日常動作と演技による転倒の判定が二通りの隠し方でどう変わるかを比較できます。HAREには転倒の開始時刻がないため、下の時刻の比較とは分け、映像単位で評価しました。

## 両方で転倒の信号が出たのに、なぜ一致したのは片方だけか

[再生して比較する](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja&tick=20)　·　[2コマずつ抜く](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja&run=2#study)　·　[4つの動作](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja#actions)　·　[実験ノート](../dropouts.ja.md)

<picture>
  <source media="(max-width: 600px)" srcset="../images/dropouts/phone.ja.jpg">
  <img src="../images/dropouts/replay.ja.jpg" alt="入力はどちらも21コマで、区間の重なりが70.0%と22.9%になった実際の比較画面" width="100%">
</picture>

**4.00秒**の時点で、どちらにも転倒の信号が出ています。使った姿勢はどちらも33コマ中21コマです。1コマおきに抜くと信号がつながり、正解区間と **70.0%** 重なります。4コマずつ抜くと二つに分かれ、届いた時刻から作れる区間の重なりは最大でも **22.9%** です。基準の30%には届きません。

3人による転倒61本を遮蔽なしの時系列判定で比べると、8通りの開始位置で一致した転倒は平均 **32件から5.5件** に減りました。4コマずつ抜いた場合、入力時刻と結合ルールだけで平均47.375件が基準に届きませんでした。欠落を模擬し、あらかじめ計算した結果です。 [Alamほかの映像から抽出した骨格 · GMDCSA-24 · CC BY 4.0](../../media/SOURCES.ja.md#fall-review-examples)

## 最初に警報が出た時刻を比べる

<picture>
  <source media="(max-width: 600px)" srcset="../images/fall-review/mobile.ja.jpg">
  <img src="../images/fall-review/player.ja.jpg" alt="76フレーム目の同じ姿勢に対し、単一フレームでは日常動作、時系列では転倒の疑いと表示された日本語のデモ画面">
</picture>

[後方に倒れる場面](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76)では、最初に警報が出たのは**時系列で3.80秒、単一フレームで4.20秒**です。2つの時刻を交互に押すと、判定が分かれた瞬間を確認できます。画面下部35%の関節を隠したり、観測回数を半分にしたりすると、どこで判定が変わり、どこで保留になったかが分かります。再生例6本には配布映像から事前に計算した結果を使っています。[骨格のみの表示](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76&mode=pose)では映像を読み込みません。

[4チャンネルのライブ監視](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=ja)で「AI 開始」を押すと、ブラウザ上でモデルが動きます。対応する公開映像3本で「転倒の疑い」を選び、**この時刻で比較**を押すと、警報の前後を最大5秒ずつ確認できます。監視に戻ってもチャンネルと絞り込み条件は変わりません。ライブ監視と研究用の2方式では判定規則が異なります。

[元映像126本を使った別の分析](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&method=trend&iou=0.3&tail=plus800#analysis)では、時系列方式で警報の終了を0.8秒遅らせました。注釈と一致した転倒は**34件から45件**に増え、日常動作中に警報が出ていた時間も**95.8秒から129.0秒**に延びました。最初の警報が早まった例はありません。[手法と限界](../fall-review.ja.md) · [結果のグラフ](../images/fall-review/analysis.ja.jpg) · [スマートフォンでの表示](../images/fall-review/mobile.ja.jpg)

*実際の画面をキャプチャしました。Alam ほかによる GMDCSA-24（CC BY 4.0）を使用しています。映像の抜粋、縮小、骨格の重ね合わせについては[出典と加工内容](../../media/SOURCES.ja.md#fall-review-examples)をご覧ください。*

## 転倒の時間帯にアラートが出たか

[![再現した転倒61件を4手法で評価した画面。動きを見る手法は34件が一致し、20件は重なり不足、7件はアラートなし。](../images/cadence/alerts.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=trend&iou=0.3&lang=ja)

**条件を1つだけ変えてみましょう。** TCN 16を選んだ[区間の比較画面](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=tcn16&iou=0.3&lang=ja)で、時間帯の重なりの下限を**0.3から0.1に**下げます。アラートは同じでも検出数は0件から10件に変わります。転倒動画のアラート55件のうち48件は、時刻が合っても元の基準に届かない短さでした。

| 比較した項目 | その時点の姿勢 | 動きの傾向 |
|---|---:|---:|
| [4動作の分類](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=actions&lang=ja) · CAUCAFall v5の平均再現率 | 77% | 73% |
| 同じ動画で画面下部35%の関節を隠した場合 | 32.5% | 40% |
| [転倒区間](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=ja) · 時間IoU 0.3以上での検出数 | 34 / 61 | 34 / 61 |
| 重複を含む、一致しなかったアラート数 | 85 | 105 |
| 一致したアラートの遅れの推定中央値 | 0.65秒 | 0.60秒 |

最初の実験では10人のうち毎回2人を学習から外して評価しました。転倒、座る、ひざまずく、物を拾う動作を同じ重みで平均し、保留も分母に含めます。次の実験では、過去に見たGMDCSA-24の動画126本とv2.1の時刻情報を使いました。200ミリ秒刻みの標本から推定した遅れなので、50ミリ秒の差から推論速度は比較できません。[設計と限界](../pose-actions.ja.md) · [動画の集計](../../outputs/action-study.json) · [区間の集計](../../outputs/alert-study.json)

---

[← モデルを実行して検出結果を確認する](browser.ja.md)　·　[映像の途切れや視点の違いと人物追跡 →](tracking.ja.md)
