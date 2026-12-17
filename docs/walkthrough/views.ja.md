# 遠くのカメラで見えるもの

[English](views.md) · [한국어](views.ko.md) · **日本語**

[← プロジェクト概要](../../README.ja.md)　·　[デモを探す ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)　·　デモガイド 1 / 7

研究用に公開した例です。実際の安全判断には使用しないでください。コマンドはリポジトリのルートで実行します。

<!-- clocks -->
## 同じコマをもう一度見るには？

[**三つの時刻を比較**](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ja&view=read&sample=S04&step=4) · [欠落区間を確認](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ja&view=trace&sample=S04&packet=1081) · [工事現場で人物検出](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local&still=s09-3) · [計算方法](../clocks.ja.md)

同じコマが平均FPSでは **33.598秒**、ファイルの再生時刻では **43.315秒**に当たります。映像内の時計は **170秒**進んでいます。もう一度再生する際はファイルの表示時刻を使います。現場で実際に過ぎた時間は確認できません。

[![Chromeで人物検出を実行し、工事現場の検出枠を2通りの方法でまとめた結果](../images/clocks/inference.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local&still=s09-3)

[Arman Keresh · IITU v1 · CC BY 4.0 · 切り抜きと検出枠の表示](../../media/SOURCES.ja.md#clock-credits) · [時刻を比較した画面](../images/clocks/read.ja.jpg) · [スマートフォン表示](../images/clocks/phone.ja.jpg)
<!-- /clocks -->

## カラーコーンのそばの作業員。どの枠が合っていますか？

[**カラーコーンのそばを見る**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G424&box=4) · [手元の動画・カメラ](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local) · [900枚で比較](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=study) · [毎秒1枚で追跡](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=motion&rate=sparse) · [なぜ128.86？](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=score&condition=aligned)

腰をかがめた作業員の注釈は高さ **52ピクセル**。白い破線と見比べてください。この場面で重なりの基準を満たすのは右の緑の枠だけです。[車の向こう](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G340&box=5)では逆の結果になります。検出を実行すると、計算済みの表示が手元のブラウザーでの結果に切り替わります。

[![同じ作業員を拡大した画面。白い破線の注釈4に対応したのは右の F2 です。](../images/tiles/frame.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G424&box=4)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 静止画を抜粋し拡大、枠を追加](../../media/SOURCES.ja.md#tiles-credits) · [スマートフォン表示](../images/tiles/phone.ja.jpg) · [手順と注意点](../tiles.ja.md) · [カメラ8台で比較](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=audit) · [得点を補正すると、見つかる人は増えるか](../support.ja.md)

**900枚全体では** YOLO26s、1画面最大12枠、IoU 0.50以上の条件で、F2 は NMS が取りこぼした注釈を171件拾い、NMS が捉えた141件を逃しました。上限を24枠にすると差は +30件から −44件に逆転します。1施設での演出映像で、すべての人に注釈があるわけではありません。

## 2台のカメラ、同じ瞬間？

[白いSUVが曲がる場面](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=pair&at=36.0&clock=filename) · [80組の動作記録](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=study) · [手元の動画2本](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=local) · [比較の手順と根拠](../offsets.ja.md)

Aを36秒で止め、**資料の補正式** と **ファイル名の時刻** を切り替えると、Bは42秒と30秒の間を行き来します。12秒は二つの計算結果の差です。実際の撮影時刻は確認できていません。**車両AIを試す** で両方のモデルを実行すると、映像の上にあるボタンで枠を切り替えられます。

[![Chrome で YOLO26s を実行し、二方向から撮った駐車場の車両に枠を付けた画面](../images/offsets/direct.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=pair&at=36.0&clock=filename)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 元映像の一部を切り出し、検出枠を追加](../../media/SOURCES.ja.md#offsets-credits) · [スマートフォン表示](../images/offsets/phone.ja.jpg) · [遠くの人物を検出する実験](../tiles.ja.md)

## 同じ動画の4秒地点で、なぜ判定が変わるのでしょうか

[**ブラウザーでモデルを実行**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=local&sample=bridge&at=4&model=ppe) · [1番の枠を確認](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=scene&sample=bridge&at=4&slot=1) · [イラストで角度を変える](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=lab&angle=90&zoom=0) · [倉庫での評価](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=study)

橋の工事現場で**読み込んで実行**を選び、続いて**基準の画素で再実行**を押してください。同じ人についても、動画から読み取った画像と可逆圧縮で保存した基準画像でヘルメットの判定が変わる場合があります。保留を未着用とみなすことはできません。

[![ブラウザーでの2回の実行とCPUの事前計算を見比べ、RGBの違いを強調した画面](../images/ceiling/pixels.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=local&sample=bridge&at=4&model=ppe)

[橋の映像と編集内容](../../media/SOURCES.ja.md#focus) · Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [ブラウザーごとの再現結果](../ceiling-pixels.ja.md)

別の実験では[倉庫の映像から切り出した72枚](../ceiling.ja.md)で人物ごとに範囲を絞り、YOLO26s PPEを実行しました。人物枠の上部40%を使っても、胴体の向きを使っても、未着用の正解59件のうち検出できたのは同じ10件でした。43件では、人物と対応付ける前に、正解と十分に重なる未着用候補がありませんでした。1本の映像を対象とした研究です。実際の安全判断には使わないでください。

## 駐車場の 3.00 秒で、片方だけが煙に反応したのはなぜ？

[**同じ画像で比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=scene&clip=windsor&tick=15)　·　[49 件を再集計](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=study&task=flame)　·　[二つのモデルを実行](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=local)　·　[検証方法と結果](../plume.ja.md)

同じ時点で、一方のモデルは煙を囲み、もう一方のスコアはしきい値に届きませんでした。枠を消したり、画像を押して拡大したりしてみてください。映像例 8 件のスコアは計算済みです。**ブラウザーで実行** では、実行を選んだときだけモデルを読み込みます。

<picture>
  <source media="(max-width: 600px)" srcset="../images/plume/phone.ja.jpg">
  <img src="../images/plume/scene.ja.jpg" alt="公開された駐車場映像の 3.00 秒を計算した画面。右側だけに煙の信号が出ています。">
</picture>

<sub>Chrome で撮影 · 映像の抜粋、サムネイル、枠の追加 · [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm), Huangdan2060, Media News, Local Black Biz, Vandross01 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · LarsMueller, Mostafameraji · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [映像の出典とクレジット](../../media/SOURCES.ja.md)</sub>

別のデータセット FIRESENSE では、炎のある 11 件に両モデルが反応しました。炎のない 16 件では従来の 640 ピクセルのモデルが 15 件、YOLO26s 928 が 2 件に反応しました。煙のない 9 件では従来の 320 ピクセルのモデルが 3 件、YOLO26s 928 が 0 件でした。毎秒 5 回の観測で 2 回の反応を条件に、映像単位で集計しました。この正解ラベルから時刻や枠の精度は判断できません。研究用です。安全の判断には使わないでください。

## 途中で映像の一部が隠れても、1秒後に同じ人を追えますか？

[**境界線を動かして比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=24&rate=3&mask=1)　·　[両方が追跡を始めた場合](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=24&rate=3&mask=1#paired)　·　[実験方法とデータ](../bands.ja.md)

駐車場の映像で境界線を動かしてみてください。同じ検出結果を使い、5通りの追跡方法を比較できます。2秒の再生例では、映像の一部を人工的に隠しました。数値は、そのカメラの評価区間全体を事前に集計したものです。

<picture>
  <source media="(max-width: 600px)" srcset="../images/bands/mobile.ja.jpg">
  <img src="../images/bands/compare.ja.jpg" alt="駐車場の元映像と遮蔽、追跡結果を比較したChromeの画面" width="100%">
</picture>

YOLO26sで毎秒3枚を処理し、中間の映像を一部隠したときに正しく追えた件数です。1人を1秒間隔で記録した2つの正解枠を1組とします。右の列は集計後に、両手法とも最初から追えた組だけを選び直した結果です。

| カメラ | 全体 · OC-SORT → ARC-SORT¹ | 両方が開始 · 同じ順序 |
| --- | ---: | ---: |
| [17](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=17&rate=3&mask=1) | 63/432 → 96/432 | 63/92 → 77/92 |
| [24](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=24&rate=3&mask=1) | 84/279 → 104/279 | 84/97 → 86/97 |

カメラ24では差が**20件から2件**に縮まりました。追跡を開始する条件も結果に影響します。2台で同じ演出場面を撮影したため、現場で自然に生じる遮蔽や別の場所での性能は分かりません。

¹ 動きの情報のみを使用。映像の出典 — [ToCaDa 2.0.0 · CC BY 4.0](../../media/SOURCES.ja.md#bands-credits).

## 炎を捉えた枠が、なぜ検出として数えられないのか

[**4つの映像を開く ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja)　·　[駐車場の場面へ](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&moment=windsor)　·　[ブラウザで監視を試す](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&view=monitor)　·　[見方と再現手順](../incident.ja.md)

**CH 02** で **4.00秒** と **7.00秒** を見比べてください。7秒の時点で炎と最もよく重なった枠のスコアは **0.247**。基準の **0.25** にわずかに届きません。1コマ進めると枠が消え、どの瞬間の数値なのかが分かります。

[![橋の改修、駐車場の車両火災、ダンプトラック、転倒の実演をそれぞれの注目時点にそろえた画面](../images/incident/channels.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja)

<sub>Chrome · 計算済みの例 · Mikael Maffei / Sounds of Changes · Marius Nilsen · Ds02006 · Alam et al. · [各映像の出典・利用条件・編集内容](../../media/SOURCES.ja.md#incident)</sub>

別々に撮影された4本を、それぞれの注目時点にそろえています。**リアルタイム監視へ** を開いてAIを起動すると、同じ映像を監視用のモデルと設定で解析できます。**研究用です。実際の安全判断には使わないでください。**

## 人は見えても、ヘルメットまで見えるでしょうか

[**橋の工事現場を9秒から見る ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=bridge&at=9&slot=1)　·　[グラフを切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja#results)　·　[検証方法・限界・再現手順](../focus.ja.md)

9秒の時点で「人物 01」に注目してください。全体画像では判定が保留されますが、同じコマから人物の周りを切り出すとヘルメットの候補が現れます。数秒戻って違いを確かめ、**この端末で実行**を選ぶと手元の端末でも試せます。

[![橋の工事映像の9秒地点。左は判定保留、右は同じ人物を拡大してヘルメットを検出](../images/focus/bridge.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=bridge&at=9&slot=1)

<sub>Chromeで撮影した計算済みの例。切り出しと検出枠を追加 · [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [3点の出典と利用条件](../../media/SOURCES.ja.md#focus)</sub>

別の検証用画像200枚では、YOLO26s PPEが正しく捉えた未着用のラベルは179件中 **30件から56件** に増えました。新たに33件を捉えた一方で、元の画像で捉えた7件を見失い、拡大後も計123件を見逃しました。現場写真9枚では、小さく写った人物のうち検出できた **14人全員** で拡大後も判定を保留しました。この写真には個人別の着用ラベルがありません。**研究用です。実際の安全判断には使わないでください。**

[**カメラの復帰試験 ↗**](../focus.ja.md#camera-recovery)　Mac 1台で模擬カメラを中断し、**36回とも再接続**できました。消去した判定が再び表示された回数は **0回** です。ただし、新しいフレームだけが届かなくなった場合、消去まで **3,447～3,593ミリ秒** かかりました。実機の抜き差しやOSのスリープは試験していません。

---

[← プロジェクト概要](../../README.ja.md)　·　[モデルを実行して検出結果を確認する →](browser.ja.md)
