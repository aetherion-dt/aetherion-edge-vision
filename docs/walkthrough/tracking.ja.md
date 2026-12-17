# 映像の途切れや視点の違いと人物追跡

[English](tracking.md) · [한국어](tracking.ko.md) · **日本語**

[← プロジェクト概要](../../README.ja.md)　·　[デモを探す ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)　·　デモガイド 4 / 7

研究用に公開した例です。実際の安全判断には使用しないでください。コマンドはリポジトリのルートで実行します。

## 同じ検出枠で時間の渡し方を変える

長い間隔を最後に置き、次に最初に移してみてください。カメラ24で等間隔から記録時刻に切り替えると、正解数は前者で **55組から49組**、後者で **57組から60組** になります。間隔を移すと画像も変わるため、条件ごとに比べます。表でARC-SORTを選ぶと、ARC-SORTと記録時刻を使ったUTの正解数は全279組で88組と49組、双方が開始した66組では47組と49組です。

[2本の時間軸を比べる ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&study=elapsed&cam=24&pace=early&mask=1&step=3&rule=arc)　·　[実験条件と再現手順](../elapsed.ja.md)

## 遠くの被写体が見えにくくなるのはどんなとき？

[倉庫、鉄道の作業現場、空港の通路、駐車場を並べて表示](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=distance&lang=ja)し、**AI 開始**を押します。柱の陰から再び現れる作業員に注目してください。駐車場では日陰と日なたで車の見え方を比べてみましょう。空港では移動しながら、駐車場ではドローンを上空の一点にとどめて撮影しています。各映像は8秒ごとに繰り返します。 [1本ずつ見る](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ja)

[![荷物で一部が隠れた作業員、鉄道の作業現場、空港の動く歩道、上空から見た駐車場を並べたライブラリ画面](../images/cadence/distance.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ja)

*4本の映像から切り出したフレームを縮小して表示した実際のライブラリ画面。* [domdomegg · ŠJů, Wikimedia Commons · Frank Vincentz · Lukas Sevcik · CC BY-SA 4.0](../../media/SOURCES.ja.md#distance)

**縮小したヘルメットは何ピクセルに見える？** SARD v1の注釈を幅640ピクセルに換算すると、高さの中央値は**7.67ピクセル**です。ヘルメットの注釈2,245,512件のうち高さ8ピクセル未満は50.94%で、下端の画素を含めると46.22%になります。同じ対象が複数フレームで数えられています。[幅と数え方を変更](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=scale&width=640&limit=8&lang=ja) · [計算の前提とデータ](../input-resolution.ja.md)

<details>
<summary><strong>次の独立評価に使える映像は？</strong></summary>

[生産現場のデータ](https://data.mendeley.com/datasets/xjmtb22pff/1)にあるMP4の691項目を、配布元のSHA-256でまとめると658件です。うち9件は学習用とテスト用の両方のフォルダにあります。場面や参加者の重複についても確認が必要です。**今回、独立評価用に新しく登録した映像は0本です。**

[![異なるハッシュ値658件と両フォルダに共通する9件を示すデータ一覧画面](../images/field-intake/candidates.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja#field-check)

[集計方法を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja#field-check) · [登録・分割・独立した判定の手順](../../research/field-intake.ja.md)

**20秒の映像が0.02秒と計算されたのはなぜ？** 平均フレームレートから求めた時間と映像の表示時刻を比較できます。除外したタイムラプスを含め、原本9本の時刻情報を検証しました。画像の公開や推論は行っていません。

[![原本9本の時刻を比較](../images/source-clock/airport.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=walkway&using=avg#source-clock)

[**時刻を比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=walkway&using=avg#source-clock)　·　[間隔が延びた瞬間](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=factory4&using=avg&packet=21#source-clock)　·　[除外したタイムラプス](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=park&using=avg#source-clock)　·　[検証方法と出典](../source-clock.ja.md)

**時刻が逆戻りすると映像は壊れている？** 掘削工事の映像42件のうち、読み出し順と表示順が異なる40件は、すべて表示時刻の検査を通過しました。パケットが破損していたのは残る2件です。うち1件は時刻に異常がありませんでした。

[![パケットの検査と除外基準](../images/streams/order.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&archive=0&frame=4#field-streams)

[合成例で表示順を確認 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&archive=0&frame=4#field-streams) · [パケットの検査と除外基準](../field-streams.ja.md)

<!-- scene-audit -->
作業現場のシーン表には、画像数が記載され、2人以上とされた行が **68件** ありました。大学構内の資料では、配布元が記載した例外を除いたカメラ別ファイル **35本のうち19本** で、人の項目2件以上と車の項目の時間帯が重なりました。原映像を確認する順番を決めるための集計です。独立評価に新たに登録した映像は **0本** です。

[画面で絞り込む](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0#source-audit) · [集計方法と出典](../../research/scene-audit.ja.md)
<!-- /scene-audit -->

<!-- construction-labels -->
画像と注釈を12,135組照合し、すべての枠が画像内に収まるものを抽出しました。そのうち、人物を囲む枠の高さが画像の9分の1以下のものが2つ以上あったのは、9シーンの178枚です。うち100枚は同じシーンです。 [境界条件を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=strict#source-audit) · [人物を囲む小さな枠が2つ以上ある画像は何枚か](../../research/site-labels.ja.md)
<!-- /construction-labels -->

</details>

<!-- field-pair -->
## 2台のカメラと作業現場の9シーン

[**2台のカメラで比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)　·　[**作業現場の9シーン ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0)　·　[どちらも推論2回 · 左右に2分割 → 中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180)

共通の時間軸で15秒間の2画面を見比べられます。分割線を表示するか、ブラウザーでモデルを実行して境界線を動かすと、2通りの検出を比較できます。プレビューは毎秒1枚です。下の事前測定には原画像を使いました。

[![縮小した2つのプレビューで実際に WASM 推論を行い、共通の境界線で検出を見比べる画面](../images/field-pair/campus-actual.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)

各セルには画面全体 → 中央を重ねる方法の順で小さな枠の一致数を示し、斜線の後に小さな注釈の枠数を示します。スコア下限は0.35で、中央を重ねる方法は画像あたりの推論が1回増えます。

| モデル | 構内 · 17 | 構内 · 24 | 作業現場 |
| --- | ---: | ---: | ---: |
| YOLO11n | 0 → 5 / 37 | 5 → 19 / 45 | 6 → 12 / 21 |
| YOLO26s | 4 → 8 / 37 | 17 → 30 / 45 | 8 → 14 / 21 |
| RT-DETRv4-S | 17 → 19 / 37 | 27 → 37 / 45 | 13 → 14 / 21 |

どちらも2回ずつ推論した場合はどうでしょうか。YOLO26sで左右の分割を中央が重なるように変えると、一致数はカメラ17で7件から8件に増え、カメラ24では31件から30件に減りました。カメラ24でのRT-DETRv4-Sは両方とも37件で、片方でしか見つからなかった枠がそれぞれ3件ありました。

2台は同じ場所で演じてもらった場面を撮影しています。同じ人が繰り返し写る場合があります。作業現場の列には各シーンから1枚ずつ使い、元の写真は公開しません。個人ごとのヘルメットの正解はなく、着用状況や実際の現場での精度は判断できません。

**ヘルメットの検出は、推論前に印を付けたシーンに集中しました。** スコアの下限を0.35とし、中央を重ねて2分割した場合、小さな枠21個のうち着用の検出だけがあったのはYOLO11n PPEで3個、YOLO26s PPEで1個でした。印を付けた3シーンを除くと、残る15個の枠では画面全体でも中央を重ねた2分割でも、両モデルとも着用・未着用のどちらも検出されませんでした。検出がない場合、着用の有無は判断できません。

[84通りを比較する](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0#ws-recheck) · [2台のカメラで比較 · 実験方法と結果](../two-views.ja.md) · [作業現場の9シーン · 実験方法と結果](../site-trial.ja.md) · [出典と変更点](../../media/SOURCES.ja.md#field-pair-credits)
<!-- /field-pair -->

<!-- prior-history -->
## 直前の1枚で追跡結果はどう変わるか

[F2C24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) · [F2C17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) · [直前の1枚 → 直前の5枚](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3) · [実験方法と全結果](../prior-history.ja.md)

**事前測定** · Aでは最初の検出結果のコピーを、Bでは0.2秒前の実際の検出結果を1回追加しました。画面の中央が重なるように分割し、YOLO26sとByteTrackを使いました。途中の検出結果を取り除き、最後の観測間隔を800ミリ秒にしました。

<picture>
  <source media="(max-width: 600px)" srcset="../images/prior-history/phone.ja.jpg">
  <img src="../images/prior-history/compare.ja.jpg" alt="カメラ24のByteTrackの入力時刻と、全27組のうち11組と12組が正しく対応した2条件">
</picture>

| カメラ | 全組 | 両端で検出 | 開始時の番号 · A → B | 正しい対応 · A → B | 正しい対応 · 直前の5枚 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 29 | 5 | 5 → 2 | 2 → 1 | [0](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 27 | 17 | 17 → 13 | 11 → 12 | [16](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) |

一方のカメラでは正しい対応が1組増え、もう一方では1組減りました。それぞれ差の出た1区間を除くと、残る12区間の合計差は0です。検出の欠落は実験用に再現しました。[追跡器6種と開始条件5通りを比較する画面](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)から全35,100行を保存できます。
<!-- /prior-history -->

<!-- tracker-start -->
## 最初の入力を繰り返すと追跡はどう変わるか

[6通りの追跡を比較](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [実験方法と対照条件](../tracker-start.ja.md) · [追跡実験前に公開した計画 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)

**開始方法を変えて事前に測定した実験です。** 追跡器によっては、新しく検出した枠を次の観測で確認してから番号を付けます。1秒ごとに初期化したときに、最初の時点で番号が付くか、その番号が期待した枠まで続くかを分けて調べました。

<picture>
  <source media="(max-width: 600px)" srcset="../images/tracker-start/phone.ja.jpg">
  <img src="../images/tracker-start/compare.ja.jpg" alt="ByteTrackに最初の入力を1回渡した場合と2回渡した場合の結果、6方式の比較画面">
</picture>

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

**カメラ24**では、どちらの条件でも29組のうち18組を両端で検出していました。ByteTrackに最初の入力を1回だけ渡すと、この18組に開始時の番号が付きませんでした。同じ入力をもう1回渡すと18組すべてに番号が付き、12組が正しくつながりました。独自方式はどちらも8組です。独自方式との一致数の差は−8件から+4件に、カメラ17では−2件から0件に変わりました。
<!-- /tracker-start -->

<!-- one-second -->
## 0.8秒間の空白を挟んで同じ人を追えるか

[1秒間の追跡を比較](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [実験方法と集計を見る](../one-second.ja.md) · [F2C24 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180)

**事前に測定した結果です。** 演出した場面の映像から、追跡器に渡す途中の観測だけを意図的に除きました。撮影は続いています。実際の遮蔽に対する性能を測るには別の映像が必要です。

<picture>
  <source media="(max-width: 600px)" srcset="../images/continuity/phone.ja.jpg">
  <img src="../images/continuity/compare.ja.jpg" alt="カメラ17で0.8秒の空白を設けた実験画面。除いた3時点と5通りの結果を表示">
</picture>

カメラ17の32組とカメラ24の29組には同じ人が繰り返し含まれます。追跡器は1秒ごとに初期化します。主な比較条件はあらかじめ決めたYOLO26s、中央が重なる2領域、両端のスコア下限0.35、観測間隔0.8秒です。最初の数値列は両端で検出できた組を、続く3列は注釈どおりにつながった組を数えています。4列とも分母には検出を逃した組を含めています。

| カメラ | 両端で検出 | 速度予測 | 復帰処理 | 双方向で照合 |
| --- | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5/32 | 0/32 | 2/32 | 1/32 |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18/29 | 0/29 | 8/29 | 5/29 |

**まず斜線のマスをご覧ください。** 速度予測では最後に観測してから610 msを過ぎると追跡を終了します。800 msの空白があれば、この列の一致数は必ず0件になります。復帰処理では上限を950 msに延ばすと同時に、対応付けの条件も変えています。保持時間を延ばした効果だけを切り分けることはできません。

- F2C17 · 速度予測に復帰処理を加えると、注釈どおりの対応の増減は **+2**、別の注釈枠につながった件数の増減は **0** でした。逆順でも確認すると、正しい対応が1組残り、提案した対応のうち1組を保留しました。
- F2C24 · 速度予測に復帰処理を加えると、注釈どおりの対応の増減は **+8**、別の注釈枠につながった件数の増減は **0** でした。逆順でも確認すると、正しい対応が5組残り、提案した対応のうち3組を保留しました。
<!-- /one-second -->

<!-- parking-aerial -->
## 駐車場の写真を2分割すると、より多くの人を検出できるか

同じ駐車場で撮影した11本の映像から、**冒頭の1枚をそれぞれ抽出し、計11枚**を3モデルで処理しました。正解枠は人177件、車679件です。同じ人や車が複数の画像に写る場合があります。ウェブ画面は事前計算した結果を表示し、写真の読み込みやブラウザでの推論は行いません。

[![全体、左右2分割、中央に重なりのある2枚、9分割の再現率、適合率、誤検出、画像あたりの処理時間を比べる実際の画面](../images/parking-aerial/compare.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1)

| モデル | 正検出 / 177 | 再現率 | 誤検出 | 新規 / 喪失 | 増 / 同 / 減 | 1枚あたりのms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 1 → 24 | 0.6% → 13.6% | 2 → 8 | 23 / 0 | 5 / 6 / 0 | 23.0 → 46.5 |
| [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=person&cut=0.35&view=squares&still=1) | 18 → 51 | 10.2% → 28.8% | 9 → 24 | 34 / 1 | 8 / 3 / 0 | 44.0 → 88.9 |
| [RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 51 → 81 | 28.8% → 45.8% | 44 → 51 | 33 / 3 | 11 / 0 / 0 | 78.3 → 157.2 |

矢印の左側が全体、右側が中央を重ねた2枚です。新規と喪失は片方だけで検出した正解枠の数です。増・同・減は正検出数が増えた、同じ、減った画像の枚数です。画像の見た目や出力で選別せず、11枚すべてを含めています。

しきい値を0.35にそろえ、どちらも画像1枚につき2回推論しました。中央を重ねると、左右に二等分した場合に比べ、人物の正検出数はモデルによって同じか1件少なくなりました。車の正検出数は同じか増加し、誤検出は11枚の合計で20〜28件減りました。切り出す領域の形も変わっています。

[96通りを比べる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1) · [手法と全結果](../parking-aerial.ja.md) · [入力一覧](../../outputs/aerial-inputs.json) · [JSON](../../outputs/aerial-study.json)
<!-- /parking-aerial -->

---

[← 転倒の検出時刻と区間](falls.ja.md)　·　[4つの映像の更新間隔を測る →](channels.ja.md)
