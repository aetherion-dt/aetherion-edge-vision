[English](prior-history.md) · [한국어](prior-history.ko.md) · **日本語**

# 直前の1枚を使うと、最初の画像を繰り返す場合より追跡しやすくなるか

[F2C24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) · [F2C17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) · [直前の1枚 → 直前の5枚](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3) · [測定前に公開した実験計画 · 7727a3f](https://github.com/aetherion-dt/aetherion-edge-vision/blob/7727a3ff153003a6a460c999864778125b45c065/research/prefix-plan.json)

**2台のカメラで結果が分かれました。** 測定前に、Aでは最初の検出結果のコピーを、Bでは実際に0.2秒前に撮影された画像の検出結果を1回ずつ渡しました。その後の1秒間に渡す検出結果は同じです。画面には事前に計算した結果を表示しています。

[![カメラ24のByteTrackの入力時刻と、全27組のうち11組と12組が正しく対応した2条件](images/prior-history/compare.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)

画面の中央が重なるように分割し、YOLO26sで人物を検出しました。途中の検出結果を取り除き、最後の観測間隔を800ミリ秒にしています。下の表はByteTrackの結果です。右端には直前の5枚を使った追加実験の結果も載せました。

| カメラ | 全組 | 両端で検出 | 開始時の番号 · A → B | 正しい対応 · A → B | 正しい対応 · 直前の5枚 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 29 | 5 | 5 → 2 | 2 → 1 | [0](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 27 | 17 | 17 → 13 | 11 → 12 | [16](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) |

カメラ24では開始時に番号が付いた組が17組から13組に減った一方、正しく対応した組は11組から12組に増えました。カメラ17では開始時に番号が付いた組が5組から2組に、正しく対応した組も2組から1組に減りました。**早い時点で番号が付いたかどうかだけでは、1秒後の対応の正しさは分かりません。**

## ある1秒を除くと、差は残るか

[カメラ24の03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)では、2組のうちAは1組、Bは2組とも正しく対応しました。[カメラ17の03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0)ではAが1組を正しく対応付け、Bはその組を取りこぼしました。それぞれのカメラでこの1区間を除くと、残る12区間の合計はAとBで同じです。同じ人が複数の区間に登場することがあるため、各区間を独立した事例として数えることはできません。

[![カメラ24の全13区間、03:08の内訳と追跡器6種の比較](images/prior-history/intervals.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)

- **差が出た区間へ** を押すと、正しく対応した組数が変わった区間に移動します。時刻を選ぶか、左右の矢印キーで1秒ずつ移動できます。上部の合計は常に13区間分です。
- **両端の画像を見る** を押すと、1秒間の追跡実験の画面で同じ時刻の画像を確認できます。移動先の数値は独自の復帰処理によるものです。比較に戻るにはブラウザーの「戻る」を使います。
- **すべての結果の内訳** を開くと、各組がどこで追跡から外れたかを確認できます。いずれかの時点で検出漏れ、開始時に番号なし、正しく対応、別の注釈枠に接続、注釈と一致しない枠に接続、接続先なしのいずれかに、1列につき1回だけ数えます。

## 何を1組と数えたか

[前の実験](tracker-start.ja.md)では、各カメラで03:00からの14区間を使いました。今回はどの条件でも開始前の1秒分を確保するため、先頭の1区間を除外しました。開始時刻は03:01から03:13まで、最後の終了時刻は03:14です。そのため前の実験とは分母が異なります。

[1秒間の追跡実験](one-second.ja.md)と同じ基準で、元の960 × 540の注釈から、区間の両端で全体が見えており、どちらの枠も高さが60以下の人物を選びました。元の注釈で同じ人物に割り当てられた2つの枠を、この1秒間に限って1組とみなします。途中の注釈は補間していません。元の対応付けにも誤りが含まれる可能性があります。

各追跡器には、スコア0.15以上の人物候補を同じ順序で渡します。採点時には各端点でスコア0.35以上の検出枠をスコア順に調べ、注釈枠との重なりを表すIoUが0.50以上のものを一対一で対応付けます。追跡器には注釈を渡しません。両端で検出できた組について、最初の枠に付いた番号が1秒後に正しい枠につながったかを判定します。別の注釈枠につながった場合は分けて数えます。

## 事前に定めた比較の結果

どの追跡器でも数値はA → Bの順です。主な指標の分母は注釈のある全組です。両端で検出できた組に限った結果も併記しました。該当する組がないときは、条件付きの割合を表示しません。追跡器名を選ぶと、その条件で比較できます。

| カメラ · 追跡器 | 開始時の番号 | 正しい対応 | 別の枠 | 正しい対応 / 全組 | 正しい対応 / 両端で検出 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [17 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 5 → 5 | 2 → 2 | 0 → 0 | 2/29 → 2/29 | 2/5 → 2/5 |
| [17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | 5 → 2 | 1 → 0 | 0 → 0 | 1/29 → 0/29 | 1/5 → 0/5 |
| [17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 5 → 2 | 2 → 1 | 0 → 0 | 2/29 → 1/29 | 2/5 → 1/5 |
| [17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=188&pair=0) | 5 → 2 | 2 → 0 | 0 → 0 | 2/29 → 0/29 | 2/5 → 0/5 |
| [17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=188&pair=0) | 5 → 2 | 2 → 0 | 0 → 0 | 2/29 → 0/29 | 2/5 → 0/5 |
| [17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=192&pair=0) | 5 → 2 | 2 → 1 | 0 → 0 | 2/29 → 1/29 | 2/5 → 1/5 |
| [24 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 17 → 17 | 7 → 7 | 0 → 0 | 7/27 → 7/27 | 7/17 → 7/17 |
| [24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | 17 → 12 | 8 → 10 | 0 → 0 | 8/27 → 10/27 | 8/17 → 10/17 |
| [24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 17 → 13 | 11 → 12 | 0 → 0 | 11/27 → 12/27 | 11/17 → 12/17 |
| [24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=183&pair=0) | 17 → 12 | 9 → 11 | 0 → 0 | 9/27 → 11/27 | 9/17 → 11/17 |
| [24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=192&pair=0) | 17 → 12 | 6 → 7 | 0 → 0 | 6/27 → 7/27 | 6/17 → 7/17 |
| [24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=188&pair=0) | 17 → 15 | 8 → 9 | 0 → 0 | 8/27 → 9/27 | 8/17 → 9/17 |

## 特定の区間が結果にどれだけ影響したか

差はBからAを引いた値です。増加・同数・減少の列は、正しく対応した組数を比べた区間数を示します。最後の列では、除外する1区間を順に変えながら残る12区間の差を合計し、13通りの最小値と最大値を示しました。特定の区間が結果に与える影響を見るための集計です。信頼区間の推定や有意差の検定はしていません。合計が同じでも個々の対応は変わり得ます。

| カメラ · 追跡器 | Δ 開始時の番号 | Δ 正しい対応 | Δ 別の枠 | 増加 | 同数 | 減少 | 1区間ずつ除外 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 0 | 0 | 0 | 0 | 13 | 0 | 0 … 0 |
| [17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | −3 | −1 | 0 | 0 | 12 | 1 | −1 … 0 |
| [17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | −3 | −1 | 0 | 0 | 12 | 1 | −1 … 0 |
| [17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=188&pair=0) | −3 | −2 | 0 | 0 | 11 | 2 | −2 … −1 |
| [17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=188&pair=0) | −3 | −2 | 0 | 0 | 11 | 2 | −2 … −1 |
| [17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=192&pair=0) | −3 | −1 | 0 | 0 | 12 | 1 | −1 … 0 |
| [24 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 0 | 0 | 0 | 0 | 13 | 0 | 0 … 0 |
| [24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | −5 | +2 | 0 | 2 | 11 | 0 | +1 … +2 |
| [24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | −4 | +1 | 0 | 1 | 12 | 0 | 0 … +1 |
| [24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=183&pair=0) | −5 | +2 | 0 | 2 | 11 | 0 | +1 … +2 |
| [24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=192&pair=0) | −5 | +1 | 0 | 1 | 12 | 0 | 0 … +1 |
| [24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=188&pair=0) | −2 | +1 | 0 | 1 | 12 | 0 | 0 … +1 |

<details>
<summary>2台のカメラでByteTrackの全26区間を確認する</summary>

時刻を選ぶと該当する区間が開きます。コピー、直前の1枚、直前の5枚の列は、それぞれ正しく対応した組数です。

| カメラ · 開始時刻 | 全組 | 両端で検出 | コピー | 直前の1枚 | 直前の5枚 | Δ B − A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · 03:01](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=181&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:02](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=182&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:03](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=183&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:04](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:05](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=185&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:06](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=186&pair=0) | 1 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:07](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=187&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 2 | 1 | 1 | 1 | 0 | 0 |
| [17 · 03:09](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=189&pair=0) | 2 | 1 | 0 | 0 | 0 | 0 |
| [17 · 03:10](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=190&pair=0) | 2 | 1 | 0 | 0 | 0 | 0 |
| [17 · 03:11](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=191&pair=0) | 2 | 1 | 0 | 0 | 0 | 0 |
| [17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 2 | 1 | 1 | 0 | 0 | −1 |
| [17 · 03:13](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=193&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [24 · 03:01](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=181&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [24 · 03:02](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=182&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [24 · 03:03](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=183&pair=0) | 2 | 1 | 1 | 1 | 1 | 0 |
| [24 · 03:04](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=0) | 2 | 1 | 0 | 0 | 1 | 0 |
| [24 · 03:05](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=185&pair=0) | 3 | 2 | 1 | 1 | 1 | 0 |
| [24 · 03:06](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=186&pair=0) | 2 | 2 | 1 | 1 | 2 | 0 |
| [24 · 03:07](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=187&pair=0) | 3 | 2 | 1 | 1 | 2 | 0 |
| [24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 2 | 2 | 1 | 2 | 2 | +1 |
| [24 · 03:09](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=189&pair=0) | 3 | 3 | 2 | 2 | 3 | 0 |
| [24 · 03:10](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=190&pair=0) | 1 | 1 | 1 | 1 | 1 | 0 |
| [24 · 03:11](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=191&pair=0) | 1 | 1 | 1 | 1 | 1 | 0 |
| [24 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 2 | 2 | 2 | 2 | 2 | 0 |
| [24 · 03:13](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=193&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |

</details>

## 直前の1秒分をすべて使うとどうなるか

各欄は注釈のある全組のうち、1秒後まで正しく対応した組数です。右端の列は直前の5枚を使った結果から1枚を使った結果を引いた値です。

| カメラ · 追跡器 | なし | コピー | 空の入力 | 直前の1枚 | 直前の5枚 | Δ 5 − 1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=recovery&t=192&pair=3) | 2 | 2 | 2 | 2 | 2 | 0 |
| [17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=192&pair=3) | 0 | 1 | 0 | 0 | 0 | 0 |
| [17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) | 0 | 2 | 0 | 1 | 0 | −1 |
| [17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=192&pair=3) | 0 | 2 | 0 | 0 | 1 | +1 |
| [17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=192&pair=3) | 2 | 2 | 0 | 0 | 0 | 0 |
| [17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=192&pair=3) | 2 | 2 | 0 | 1 | 0 | −1 |
| [24 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=recovery&t=188&pair=3) | 7 | 7 | 7 | 7 | 7 | 0 |
| [24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=3) | 0 | 8 | 0 | 10 | 9 | −1 |
| [24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) | 0 | 11 | 0 | 12 | 16 | +4 |
| [24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=188&pair=3) | 0 | 9 | 0 | 11 | 10 | −1 |
| [24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=188&pair=3) | 6 | 6 | 0 | 7 | 6 | −1 |
| [24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=188&pair=3) | 7 | 8 | 0 | 9 | 14 | +5 |

[カメラ24の追加比較](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3)ではByteTrackで正しく対応した組が12組から16組に増えました。4区間で1組ずつ増え、残り9区間では同数でした。カメラ17では1組から0組に減りました。更新回数も4回増えているため、動きの情報だけで差が生じたとは判断できません。別の撮影記録で確かめる必要があります。

### 測定前の5条件

- `direct` では事前の入力なしで測定を始めます。
- `repeat` では時刻0の検出結果をコピーし、−0.2秒の時点にも渡します。新たな動きの情報を含まない対照条件です。
- `empty` では−0.2秒に空のリストを渡し、時刻だけを進めたときの影響を調べます。
- `previous` では−0.2秒の実際の検出結果を渡します。
- `second` では−1.0秒から−0.2秒まで、0.2秒ごとに実際の検出結果を5回渡します。

区間、追跡方法、開始条件、欠落回数の組み合わせごとに追跡器を初期化します。測定するのは0秒から1秒まで0.2秒間隔の6時点です。終了直前の観測を0～4回分取り除き、最後の観測間隔を200～1,000ミリ秒にしました。800ミリ秒の条件で残るのは0秒、0.2秒、1秒です。外部の追跡器5種には欠落時に空のリストを渡します。独自の復帰処理では経過時間を使い、保持時間の上限は950ミリ秒です。姿勢スコア、外見の特徴、カメラをまたぐ識別子は使っていません。

## 再現と検算

[`prefix-plan.json`](../research/prefix-plan.json) · [`prefix_trial.py`](../research/prefix_trial.py) · [`prefix-native.cjs`](../research/prefix-native.cjs) · [`verify_prefix.py`](../research/verify_prefix.py) · [`check-prefix.cjs`](../research/check-prefix.cjs) · [`prefix-runs.json`](../research/prefix-runs.json) · [`prefix-study.json`](../outputs/prefix-study.json)

カメラ2台 × 検出器3種 × 分割方法3通り × 追跡方法6通り × 観測間隔5通り × 開始条件5通りで2,700条件です。各条件に13区間あり、合計35,100行になります。デモでは5通りの比較を選べます。全区間をCSVで保存することもできます。動画やモデルの重みを取得せずに、Python 3.12で公開集計を検証し、CSVを再作成できます。Node.jsや追跡パッケージがない場合は、それらを必要とするテストを省略します。

~~~sh
python3 research/verify_prefix.py
python3 -m unittest -q test_prefix
python3 research/verify_prefix.py --csv > prior-history.csv
~~~

実際に検出と追跡をやり直すには、Appleシリコン搭載のMacで[追跡器6種の実行手順](tracker-start.ja.md)に従い、新しい `campus-run` とバージョンを固定した環境を用意します。プロジェクトの最上位ディレクトリで次のコマンドを1回実行します。既存の結果は上書きされません。

~~~sh
source work/association-env/bin/activate
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python -W error::RuntimeWarning -m unittest -q test_prefix
python -W error::RuntimeWarning research/prefix_trial.py --run campus-run
python research/verify_prefix.py --run campus-run
~~~

実測の前に合成入力6,300件で動作を確認しました。再実行のたびにデコードした142枚の時刻と画素のハッシュを照合し、検出器を2,130回呼び出しました。前の実験と重なる14,040行の結果は一致しました。同じMacでパッケージを入れ直し、同じ検出処理と追跡ライブラリを使って再実行しました。入力変換と集計を別に実装し、35,100行と2,700件の比較結果が一致することを確認しました。同じ記録を使った再現性の確認であり、外部機関による評価は今後の課題です。以下は公開ファイルと改行コードがLFのCSVのSHA-256です。

~~~text
prefix-plan.json  6048a2d63cdcb0fd4a21c6db2ca5436e15882109282c24d52c1182e98c0dfbab
prefix-runs.json  1271eb18a98e2cb32fc0b4b59280f65dbad9be9e002c3bef53501f7a910b0535
prefix-study.json 74f5064ad6b7415b786ebba730b53ae8c1d36da3824d6f1035c938ba26e08264
prior-history.csv d0ecaac3d606d4152a166f96450351d3a6919e5ba9c2fd56b26e4451edbecedc
~~~

## 結果の扱いと再利用条件

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache-2.0](../LICENSE) · [trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) · [SOURCES](../media/SOURCES.ja.md#field-pair-credits)

2台のカメラは同じ演出場面を撮影しています。実験計画を公開した時点で映像と過去の結果は確認済みでした。初期画面のカメラ24の03:08は、差の出た例として結果を確認した後に選びました。異なる区間やカメラの注釈を結び付けていません。実際の遮蔽や長時間の追跡、転倒やヘルメットの検出には別途評価が必要です。

今回追加したToCaDa 2.0.0の派生集計はCC BY 4.0で提供します。プロジェクトのコードと別途インストールする追跡パッケージにはそれぞれApache-2.0が適用されます。検出器の重みには各配布元の利用条件が適用されます。この比較では元の映像、追加の写真、検出座標、個人ごとの経路、永続的な識別子、モデルの重みは配布していません。
