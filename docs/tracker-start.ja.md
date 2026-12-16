[English](tracker-start.md) · [한국어](tracker-start.ko.md) · **日本語**

# 最初の入力を繰り返すと追跡はどう変わるか

[6通りの追跡を比較](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [1秒間の追跡実験](one-second.ja.md) · [追跡実験前に公開した計画 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)

**開始方法を変えて事前に測定した実験です。** 追跡器によっては、新しく検出した枠を次の観測で確認してから番号を付けます。1秒ごとに初期化したときに、最初の時点で番号が付くか、その番号が期待した枠まで続くかを分けて調べました。

**カメラ24**では、どちらの条件でも29組のうち18組を両端で検出していました。ByteTrackに最初の入力を1回だけ渡すと、この18組に開始時の番号が付きませんでした。同じ入力をもう1回渡すと18組すべてに番号が付き、12組が正しくつながりました。独自方式はどちらも8組です。独自方式との一致数の差は−8件から+4件に、カメラ17では−2件から0件に変わりました。

[![ByteTrackに最初の入力を1回渡した場合と2回渡した場合の結果、6方式の比較画面](images/tracker-start/compare.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180)

まずカメラ24で追跡器を切り替え、開始番号の付いた組と正しくつながった組を比べてください。表の下で開始時刻を選ぶと、14区間を個別に確認できます。上部の合計は常に14区間全体の値です。

## 主な条件での結果

同じ演出場面を撮った2台のカメラに、同じ人が繰り返し映ります。主な条件はYOLO26s、中央を重ねた2領域、最後の観測間隔800 msです。カメラ17の32組とカメラ24の29組のうち、期待した枠につながった数を示します。検出を逃した組や開始時に番号が付かなかった組も分母に含めました。

最初の検出を1回 → 2回渡した順です。人工的に同じ入力を繰り返すため、画像や動きの情報は増えません。一方で、初期化や追跡の継続回数、フィルターの状態は変化し得ます。開始時の0だけでは検出の失敗や長時間の追跡性能を判断できません。

| 方法 | F2C17 · n = 32 | F2C24 · n = 29 |
| --- | ---: | ---: |
| [独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) |
| [SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) |
| [ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) |
| [OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) |
| [BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) |
| [C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [8 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) |

主な条件ではSORT、ByteTrack、OC-SORTは初回の更新で評価対象に有効な開始番号を付けず、BoT-SORT、C-BIoU、独自方式は初回から番号を付けました。ただし番号を付ける時点だけではすべての差を説明できません。カメラ24のC-BIoUはどちらも開始番号が18件で、一致数は8件から9件に増えました。カメラ17のC-BIoUでは各条件で1件ずつ、注釈に対応しない検出につながりました。主な条件では別の注釈枠につながった例はありません。注釈に対応しない検出は未確認のままにしています。

## どこで対応が切れるか

1. まず1秒の両端でスコア0.35以上の検出を得た注釈の組を探します。小さな枠に絞る前に、対象となる人物枠すべてにIoU 0.50以上で1対1の対応付けを適用します。
2. 両端で検出できた組について、開始時と終了時の各検出に番号が付いたかを別々に数えます。負の仮番号は除外します。「両端に番号」には、両端の番号が異なる組も含まれます。
3. 開始時に番号のある組は、期待した枠と対応、別の注釈枠と対応、注釈に対応しない枠と接続、接続先なしのいずれかです。検出漏れと開始時に番号がない組は別に数えます。最後の列は、同じカメラ、同じ開始条件での各方式の一致数から独自の復帰処理の一致数を引いた値です。

| 方法 | 両端検出 | 開始時 | 終了時 | 両端に番号 | 一致 | 別の枠 | 対応なし | 終了 | 独自方式との差 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [F2C17 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | 5 | 5 → 5 | 5 → 5 | 5 → 5 | 2 → 2 | 0 → 0 | 0 → 0 | 3 → 3 | 0 → 0 |
| [F2C17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | 5 | 0 → 5 | 2 → 1 | 0 → 1 | 0 → 1 | 0 → 0 | 0 → 0 | 0 → 4 | −2 → −1 |
| [F2C17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | 5 | 0 → 5 | 2 → 2 | 0 → 2 | 0 → 2 | 0 → 0 | 0 → 0 | 0 → 3 | −2 → 0 |
| [F2C17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | 5 | 0 → 5 | 2 → 2 | 0 → 2 | 0 → 2 | 0 → 0 | 0 → 0 | 0 → 3 | −2 → 0 |
| [F2C17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 5 | 5 → 5 | 2 → 2 | 2 → 2 | 2 → 2 | 0 → 0 | 0 → 0 | 3 → 3 | 0 → 0 |
| [F2C17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 5 | 5 → 5 | 2 → 2 | 2 → 2 | 2 → 2 | 0 → 0 | 1 → 1 | 2 → 2 | 0 → 0 |
| [F2C24 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) | 18 | 18 → 18 | 18 → 18 | 18 → 18 | 8 → 8 | 0 → 0 | 0 → 0 | 10 → 10 | 0 → 0 |
| [F2C24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | 18 | 0 → 18 | 11 → 10 | 0 → 10 | 0 → 9 | 0 → 0 | 0 → 0 | 0 → 9 | −8 → +1 |
| [F2C24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | 18 | 0 → 18 | 13 → 13 | 0 → 13 | 0 → 12 | 0 → 0 | 0 → 0 | 0 → 6 | −8 → +4 |
| [F2C24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | 18 | 0 → 18 | 11 → 12 | 0 → 12 | 0 → 10 | 0 → 0 | 0 → 0 | 0 → 8 | −8 → +2 |
| [F2C24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 18 | 18 → 18 | 9 → 9 | 9 → 9 | 7 → 7 | 0 → 0 | 0 → 0 | 11 → 11 | −1 → −1 |
| [F2C24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 18 | 18 → 18 | 10 → 11 | 10 → 11 | 8 → 9 | 0 → 0 | 0 → 0 | 10 → 9 | 0 → +1 |

## 最初の入力を繰り返すと何が変わったか

最初の入力を2回渡した結果から、1回だけ渡した結果を引きました。最後の列が正なら、別の注釈枠への誤った対応が増えたことを示します。0は合計が同じという意味で、同じ組が対応したとは限りません。

| 方法 | Δ 開始時 | Δ 一致 | Δ 別の枠 |
| --- | ---: | ---: | ---: |
| [F2C17 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | 0 | 0 | 0 |
| [F2C17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | +5 | +1 | 0 |
| [F2C17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | +5 | +2 | 0 |
| [F2C17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | +5 | +2 | 0 |
| [F2C17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 0 | 0 | 0 |
| [F2C17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 0 | 0 | 0 |
| [F2C24 · 独自の復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) | 0 | 0 | 0 |
| [F2C24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | +18 | +9 | 0 |
| [F2C24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | +18 | +12 | 0 |
| [F2C24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | +18 | +10 | 0 |
| [F2C24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 0 | 0 | 0 |
| [F2C24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 0 | +1 | 0 |

## 最後の観測間隔による違い

正しい対応数を、最初の入力が1回 → 2回の順に示します。200 msでは6時点すべてを使います。800 msでは0秒、0.2秒、1秒のみ、1,000 msでは両端だけを使います。1,000 msで必ず追跡を終了するという検査は独自方式だけに適用しました。外部の5方式にはそれぞれの保持条件があります。数値を選ぶと5通りの間隔を比較できます。

| 方法 | 200 ms | 800 ms | 1,000 ms |
| --- | ---: | ---: | ---: |
| 17 · 独自の復帰処理 | [3 → 3](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=0&method=recovery&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [0 → 0](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=4&method=recovery&t=180) |
| 17 · SORT | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=0&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=4&method=SORTTracker&t=180) |
| 17 · ByteTrack | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=0&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=4&method=ByteTrackTracker&t=180) |
| 17 · OC-SORT | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=0&method=OCSORTTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=4&method=OCSORTTracker&t=180) |
| 17 · BoT-SORT | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=0&method=BoTSORTTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [1 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=4&method=BoTSORTTracker&t=180) |
| 17 · C-BIoU | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=0&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=17&model=scale&layout=squares&omit=4&method=CBIoUTracker&t=180) |
| 24 · 独自の復帰処理 | [9 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=0&method=recovery&t=180) | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) | [0 → 0](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=4&method=recovery&t=180) |
| 24 · SORT | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=0&method=SORTTracker&t=180) | [0 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=4&method=SORTTracker&t=180) |
| 24 · ByteTrack | [0 → 13](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=0&method=ByteTrackTracker&t=180) | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=4&method=ByteTrackTracker&t=180) |
| 24 · OC-SORT | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=0&method=OCSORTTracker&t=180) | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=4&method=OCSORTTracker&t=180) |
| 24 · BoT-SORT | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=0&method=BoTSORTTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [6 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=4&method=BoTSORTTracker&t=180) |
| 24 · C-BIoU | [11 → 13](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=0&method=CBIoUTracker&t=180) | [8 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=4&method=CBIoUTracker&t=180) |

## 結果を解釈できる範囲

- 分母は1秒間隔の小さな人物枠の組です。両端とも元の可視性フラグに従い、960 × 540の注釈座標で高さ60以下の枠を選びました。カメラ17では駐車車両で人の一部が隠れ、カメラ24には評価対象の注釈が付いていない人も映っています。枠の高さから実際の距離や遮蔽の程度を判断することはできません。
- 注釈と対応しない検出が実際の人物を捉えている場合があります。開始時に番号がないだけで人物の取り違えとは判断できません。1か所でカメラごとに14区間を使い、隣り合う区間は端点を共有しています。長時間の追跡性能、HOTA、IDF1、イベントの検出精度や運用時の信頼性はこの実験からは分かりません。
- 区間ごとに追跡履歴を空にします。入力を繰り返すと内部の履歴と更新回数が変わります。運用を想定した評価には区間直前の映像、別の場所で撮影した長時間の映像、カメラ別の調整用データと独立した評価用データが必要です。

次の実験では各カメラで同じ13区間を使い、直前の実際のフレームを1回渡す場合と最初の入力を複製する場合を比べます。どの条件でも最大1秒前までの映像を確保できるよう、先頭の区間を共通で除外します。ここで報告するのは最初の入力を1回または2回渡した結果です。 [prefix-plan.json](../research/prefix-plan.json)

## 6方式への観測の渡し方

同じ142枚を再びデコードし、時刻と画素のハッシュを1枚ずつ照合しました。再生実験ごとに3モデルと3通りの分割で検出モデルを計2,130回呼び出しました。カメラ・モデル・分割・開始時刻を固定し、スコア0.15以上の検出を同じ順序で6方式に渡しました。両端の注釈と対応付ける際は、別途0.35以上の検出に限定します。条件ごとに新しい追跡器を1秒だけ使い、カメラ間の照合、顔認識、外観特徴ベクトル、永続的な識別子は使いません。

どちらも0秒から1秒までの同じ区間を採点します。通常は最初の検出リストを1回だけ渡します。繰り返す条件では、その直前に同じリストをもう1回渡します。独自方式では複製に−0.2秒という仮の時刻を与え、外部5方式には更新を1回追加します。省いた観測の時点では外部5方式に空のリストを渡し、独自方式には次の観測までの経過時間を反映します。独自方式の保持上限は950 msです。外部5方式では各実装が終了を判断するため、同名の設定でも動作が同じとは限りません。

各クラスが受け付けるオプションだけを下記のとおり指定し、ほかはパッケージの初期値を使いました。OC-SORTとBoT-SORTではカメラの動きの補正を無効にしています。結果はこのバージョンと設定に限られます。

~~~json
{
  "frame_rate": 5,
  "lost_track_buffer": 30,
  "minimum_consecutive_frames": 1,
  "track_activation_threshold": 0.25,
  "high_conf_det_threshold": 0.25,
  "enable_cmc": false
}
~~~

[tracker_rules.py](../research/tracker_rules.py) · [tracker-native.cjs](../research/tracker-native.cjs) · [track.js](../track.js) · [association_trial.py](../research/association_trial.py) · [verify_association.py](../research/verify_association.py)

## 映像や重みを使わずに件数を検算する

1,080条件の区間別集計15,120行をすべて照合しました。最初の入力を1回だけ渡す独自方式の1,260行は、前の実験の復帰処理とすべて一致しました。新しい環境で推論をやり直し、入出力の変換と採点は別に実装して検算しました。外部5方式の追跡器はどちらも同じパッケージを使っています。合成データによる対照試験2,520件も別に確認しました。結果に検出座標、個人ごとの経路、重み、追加の画像は含みません。

公開ファイルには件数、ハッシュとブラウザー用の比較画面が含まれます。次のコマンドは公開済みの表を使います。連携テストではNode.jsと外部追跡器のパッケージを使います。導入していない項目のテストはスキップします。画面からは1秒区間・カメラ・分割・検出器・追跡器・開始条件・観測間隔ごとに1行、計15,120行を保存できます。

~~~sh
python3 research/verify_association.py
python3 -m unittest -q test_association
~~~

### 集計ファイルの構成

2つのJSONファイルには同じ件数を異なる順序で収録しています。カメラ2台 × 検出モデル3種 × 分割3種 × 観測間隔5通り × 追跡器6種 × 開始条件2通りです。各カメラの14区間を掛けると15,120行です。検算にはモデル配布サーバーへのアクセスは不要です。

[association-plan.json](../research/association-plan.json) · [association-runs.json](../research/association-runs.json) · [tracker-comparison.json](../outputs/tracker-comparison.json)

## Appleシリコン搭載Macで検出と追跡を再実行する

[2台の映像とモデルの準備](two-views.ja.md) · [1秒間の追跡実験](one-second.ja.md) · [association-macos-arm64.txt](../research/association-macos-arm64.txt)

すべてを再現する場合、2台のカメラの実験手順に沿って新しい`campus-run`フォルダーを準備し、1秒間の実験まで実行してください。3つの実験で同じローカルファイルを使います。この手順はリポジトリのルートで、別のCPython 3.12環境を作って実行します。34個の配布ファイルをmacOS arm64向けに固定しました。一部はmacOS 14以降が必要です。NumPyには実験で使ったOpenBLAS版を指定しました。予備試験では別の線形代数ライブラリで数値の警告が出たため、RuntimeWarningが出たら処理を停止します。

Darwin arm64 · Python 3.12.11 · Node.js v25.4.0 · trackers 2.7.1 · supervision 0.33.4 · NumPy 2.2.6 · SciPy 1.18.1 · OpenCV 4.12.0.88 · ONNX Runtime 1.32.0 · scipy-openblas

~~~sh
python3.12 -m venv work/association-env
source work/association-env/bin/activate
python -m pip install --only-binary=:all: --require-hashes -r research/association-macos-arm64.txt
python -m pip check
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python -W error::RuntimeWarning -m unittest -q test_association
python -W error::RuntimeWarning research/association_trial.py --run campus-run
python research/verify_association.py --run campus-run
~~~

比較画面はこれらのパッケージをインストールしなくても付属の表で動作します。再実行時には検出モデル、元のフレーム、バージョン、以前の測定を照合します。結果は上書きしないため、再実行の際は新しい作業名で準備から行ってください。

## 映像、コード、重みの出典

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

シナリオ2の2台のカメラは同じ演出場面を撮影しています。ToCaDa 2.0.0から作成した集計はCC BY 4.0で公開します。プロジェクトのコードと別途導入するRoboflow Trackers 2.7.1はそれぞれApache-2.0です。検出器の重みには配布元ごとの条件が適用され、公開アーカイブに重みは含まれません。

[trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) · [PyPI](https://pypi.org/project/trackers/2.7.1/) · [LICENSE](../LICENSE) · [映像、コード、重みの出典](../media/SOURCES.ja.md#field-pair-credits)
