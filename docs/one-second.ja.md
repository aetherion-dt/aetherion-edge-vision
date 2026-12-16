[English](one-second.md) · [한국어](one-second.ko.md) · **日本語**

# 0.8秒間の空白を挟んで同じ人を追えるか

[1秒間の追跡を比較](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [2台の映像を見比べる](two-views.ja.md) · [事前に公開した計画 · 44de55f](https://github.com/aetherion-dt/aetherion-edge-vision/blob/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/one-second-plan.json)

**事前に測定した結果です。** 演出した場面の映像から、追跡器に渡す途中の観測だけを意図的に除きました。撮影は続いています。実際の遮蔽に対する性能を測るには別の映像が必要です。

カメラ17の32組とカメラ24の29組には同じ人が繰り返し含まれます。追跡器は1秒ごとに初期化します。主な比較条件はあらかじめ決めたYOLO26s、中央が重なる2領域、両端のスコア下限0.35、観測間隔0.8秒です。最初の数値列は両端で検出できた組を、続く3列は注釈どおりにつながった組を数えています。4列とも分母には検出を逃した組を含めています。

| カメラ | 両端で検出 | 速度予測 | 復帰処理 | 双方向で照合 |
| --- | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5/32 | 0/32 | 2/32 | 1/32 |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18/29 | 0/29 | 8/29 | 5/29 |

**まず斜線のマスをご覧ください。** 速度予測では最後に観測してから610 msを過ぎると追跡を終了します。800 msの空白があれば、この列の一致数は必ず0件になります。復帰処理では上限を950 msに延ばすと同時に、対応付けの条件も変えています。保持時間を延ばした効果だけを切り分けることはできません。

- F2C17 · 速度予測に復帰処理を加えると、注釈どおりの対応の増減は **+2**、別の注釈枠につながった件数の増減は **0** でした。逆順でも確認すると、正しい対応が1組残り、提案した対応のうち1組を保留しました。
- F2C24 · 速度予測に復帰処理を加えると、注釈どおりの対応の増減は **+8**、別の注釈枠につながった件数の増減は **0** でした。逆順でも確認すると、正しい対応が5組残り、提案した対応のうち3組を保留しました。

[![カメラ17で0.8秒の空白を設けた実験画面。除いた3時点と5通りの結果を表示](images/continuity/compare.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180)

## ブラウザーで確かめる

最後の観測間隔を800 msにすると、0.0秒、0.2秒、1.0秒の検出枠を使い、0.4秒、0.6秒、0.8秒を飛ばします。毎秒5回の観測中に長い空白が1回生じます。200 msでは6時点すべてを使い、1,000 msでは最も長い保持時間の950 msも超えます。

450条件のうち180条件で、最後の観測間隔が保持上限を超えています。デモの表は行ごとに対応付けの方法が異なります。斜線のないマスが0件の場合は、両端で検出できた組の数を先に確認してください。

表のマスを選ぶと結果が切り替わります。矢印キーで間隔や方法を変更できます。下の14個の開始時刻から1つを選ぶと、区間の両端の写真が並びます。HomeとEndで最初と最後の区間に移動できます。選択状態をリンクで共有したり、全6,300行をCSVで保存したりできます。

[F2C17 · 200 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=0&policy=recovery&t=180) · [F2C17 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [F2C24 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [F2C24 · 1,000 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=4&policy=recovery&t=180)

## 何を「対応の維持」と数えたか

- 各1秒間の両端で、同じ注釈項目にfully_visible=1と記録された人物の枠があることを条件にしました。この印があっても、体の一部が駐車中の車に隠れている場合があります。両端とも960 × 540の注釈座標で高さ60ピクセル以下の枠を対象とし、途中の枠は補間していません。元の注釈にも誤りがあり得ます。
- 最初に両端で対象となる人物の枠**すべて**と検出を対応付け、その後で小さな枠の組だけを集計しました。スコア0.35以上の検出を高い順に取り、残っている注釈のうちIoUが最大の枠と対応させます。IoUの下限は0.50です。両端での一致数を2台のカメラを使った実験と照合しました。
- 少なくとも一方で検出を逃した組を未検出としました。両端で検出できた組は、期待した枠と対応、別の注釈枠と対応、対応未確認のいずれかに分類します。未確認には、途中で追跡が切れた場合と、注釈に対応しない枠につながった場合が含まれます。双方向の照合で保留した件数は未確認の内数です。分母が0の場合はダッシュで示します。
- 区間やカメラをまたいで人物を照合することはありません。画面には集計と時刻の情報だけを使います。記録に個人識別子、外見の特徴、姿勢、検出枠の座標は含まれません。

| カメラ・方法 | 両端で検出 | 維持 / 全体 | 維持 / 両端検出 | 別の枠 | 未確認 | 未検出 | 保留 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · 1段階](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=single&t=180) | 5 | 0/32 · 0.0% | 0/5 · 0.0% | 0 | 5 | 27 | 0 |
| [17 · 2段階](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=bands&t=180) | 5 | 0/32 · 0.0% | 0/5 · 0.0% | 0 | 5 | 27 | 0 |
| [17 · 速度予測](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=motion&t=180) | 5 | 0/32 · 0.0% | 0/5 · 0.0% | 0 | 5 | 27 | 0 |
| [17 · 復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5 | 2/32 · 6.3% | 2/5 · 40.0% | 0 | 3 | 27 | 0 |
| [17 · 双方向で照合](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=mutual&t=180) | 5 | 1/32 · 3.1% | 1/5 · 20.0% | 0 | 4 | 27 | 1 |
| [24 · 1段階](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=single&t=180) | 18 | 0/29 · 0.0% | 0/18 · 0.0% | 0 | 18 | 11 | 0 |
| [24 · 2段階](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=bands&t=180) | 18 | 0/29 · 0.0% | 0/18 · 0.0% | 0 | 18 | 11 | 0 |
| [24 · 速度予測](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=motion&t=180) | 18 | 0/29 · 0.0% | 0/18 · 0.0% | 0 | 18 | 11 | 0 |
| [24 · 復帰処理](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18 | 8/29 · 27.6% | 8/18 · 44.4% | 0 | 10 | 11 | 0 |
| [24 · 双方向で照合](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=mutual&t=180) | 18 | 5/29 · 17.2% | 5/18 · 27.8% | 0 | 13 | 11 | 3 |

- **1段階**　スコア0.35以上で開始し、IoUが0.30を超える場合に対応付けます。250 msを超えると追跡を終了します。
- **2段階**　スコア0.25以上で開始します。0.15以上0.25未満の検出は既存の追跡を延長する場合にのみ使います。保持時間は610 msです。
- **速度予測**　間隔が250 msを超えたら直前の中心点の速度から予測した枠も使います。予測した枠の重なりには0.9を掛けます。
- **復帰処理**　最大950 msまで保持します。610 msを超えたらスコア0.35以上、類似度0.42以上で、重なりが0.15を超える競合枠がないことを条件にします。
- **双方向で照合**　復帰処理を逆順でも行い、開始時の枠に戻らない対応を保留します。区間の両端を使う事後検証です。

## 観測間隔が長くなるとどう変わるか

YOLO26sで中央が重なる2領域を使い、注釈どおりにつながった組を数えました。カメラ17は32組、カメラ24は29組が分母です。数値を選ぶと区間ごとの結果やほかの判定も確認できます。

| カメラ・方法 | 200 ms | 400 ms | 600 ms | 800 ms | 1000 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 17 · 1段階 | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=0&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=1&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=2&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=4&policy=single&t=180) |
| 17 · 2段階 | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=0&policy=bands&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=1&policy=bands&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=2&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=4&policy=bands&t=180) |
| 17 · 速度予測 | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=0&policy=motion&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=1&policy=motion&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=2&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=4&policy=motion&t=180) |
| 17 · 復帰処理 | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=0&policy=recovery&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=1&policy=recovery&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=2&policy=recovery&t=180) | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=4&policy=recovery&t=180) |
| 17 · 双方向で照合 | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=0&policy=mutual&t=180) | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=1&policy=mutual&t=180) | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=2&policy=mutual&t=180) | [1](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=mutual&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=4&policy=mutual&t=180) |
| 24 · 1段階 | [7](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=0&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=1&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=2&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=4&policy=single&t=180) |
| 24 · 2段階 | [8](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=0&policy=bands&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=1&policy=bands&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=2&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=4&policy=bands&t=180) |
| 24 · 速度予測 | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=0&policy=motion&t=180) | [12](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=1&policy=motion&t=180) | [11](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=2&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=4&policy=motion&t=180) |
| 24 · 復帰処理 | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=0&policy=recovery&t=180) | [12](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=1&policy=recovery&t=180) | [12](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=2&policy=recovery&t=180) | [8](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=4&policy=recovery&t=180) |
| 24 · 双方向で照合 | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=0&policy=mutual&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=1&policy=mutual&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=2&policy=mutual&t=180) | [5](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=mutual&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=4&policy=mutual&t=180) |

カメラ24で中央を重ね、800 msの空白を設けました。RT-DETRv4-Sでは29組のうち20組を両端で検出し、復帰処理で2組を正しく対応付けました。YOLO26sでは両端で検出した18組のうち8組を正しく対応付けました。両端で検出した組の内訳が異なる可能性があるため、件数だけでは原因を説明できません。

[F2C24 · RT-DETRv4-S · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=rtv4&layout=squares&omit=3&policy=recovery&t=180) · [F2C24 · YOLO26s · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180)

同じカメラ24でYOLO26sの復帰処理を使い、間隔を200 msから1,000 msまで延ばすと、一致数は順に9、12、12、8、0件となりました。9件から12件への増加は、わずか2区間の差によるものです。途中の観測によって対応付ける枠が変わることがあります。この結果からカメラのフレームレートを下げることは勧められません。

[03:00 · 200 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=0&policy=recovery&t=180) · [03:00 · 400 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=1&policy=recovery&t=180) · [03:08 · 200 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=0&policy=recovery&t=188) · [03:08 · 400 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=1&policy=recovery&t=188)

2台のカメラに映るのは同じ演出場面です。検出枠や人物、隣接区間の端点は繰り返し使われます。6,300行は1秒間の28区間を複数条件で繰り返した記録です。ここから順位、独立した6,300件の事象、HOTA、IDF1、長時間の追跡性能、警報の信頼性は示せません。実際の遮蔽では、体の一部だけが隠れたり、検出スコアが変わったり、2枠が1つになったりすることもあります。

## 再現と検算

2台それぞれで03:00.0から03:14.0まで毎秒5回、71時点を選びました。目標時刻と表示時刻の差は最大0 μsでした。整数秒の30枚は2台のカメラを使った実験とバイト単位で一致することが条件です。各時点でモデルごとに画面全体1回、左右の分割2回、中央を重ねた分割2回、計142 × 3 × (1 + 2 + 2) = 2,130回の推論を行いました。同じ検出枠を5通りの方法と5段階の間隔に使いました。

Darwin arm64 · Python 3.12.11 · OpenCV 4.12.0 · NumPy 2.2.6 · ONNX Runtime 1.32.0 · Node.js v25.4.0 · FFmpeg 8.1.1

保存した件数はPythonの標準ライブラリで検算できます。追加の規則テストはNode.jsで実行します。この確認で映像を取得することはありません。公開前に対応付けの規則を別に実装し、全6,300行と照合しました。

```sh
python3 research/verify_seconds.py
python3 -m unittest -q test_seconds
node research/check-second-links.cjs
```

再度推論するには、まず2台の映像を使う実験の環境を用意し、ローカルでの検算まで進めてください。以下ではそのときの作業フォルダーとモデルファイルを使います。前回の記録は上書きしません。原本は手元だけに置きます。準備には1 GBを超える空き容量が必要になる場合があります。デコーダーの違いで画素値が変わると一致検査で停止します。

[2台の映像を見比べる](two-views.ja.md)

```sh
python research/second_trial.py --run campus-run
python research/verify_seconds.py --run campus-run
```

[one-second-plan.json](../research/one-second-plan.json) · [one-second-runs.json](../research/one-second-runs.json) · [one-second.json](../outputs/one-second.json) · [second_trial.py](../research/second_trial.py) · [second-links.cjs](../research/second-links.cjs) · [verify_seconds.py](../research/verify_seconds.py) · [track.js](../track.js)

## 出典と重み

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

シナリオ2から縮小・圧縮した既存の写真だけを再利用します。音声や追加の画像は含みません。今回公開する結果は集計が中心です。コードと重みの利用条件はそれぞれ別に確認してください。

[出典と重み](../media/SOURCES.ja.md#field-pair-credits) · [2台の映像を見比べる](two-views.ja.md) · [LICENSE](../LICENSE)

<!-- tracker-start -->
## 6方式の比較結果

**開始方法を変えて事前に測定した実験です。** 追跡器によっては、新しく検出した枠を次の観測で確認してから番号を付けます。1秒ごとに初期化したときに、最初の時点で番号が付くか、その番号が期待した枠まで続くかを分けて調べました。

[6通りの追跡を比較](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [実験方法と対照条件](tracker-start.ja.md) · [追跡実験前に公開した計画 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)
<!-- /tracker-start -->
