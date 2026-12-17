# Aetherion Edge Vision

[English](README.md)　·　[한국어](README.ko.md)　·　**日本語**

**同じトラックを検出したのに、なぜ片方だけが正解になるのでしょうか。** 1コマずつ検出枠を見比べたり、手元の動画でモデルを動かしたり、4つの映像から気になる場面を探したりできます。エテリオンが研究・教育向けに公開している画像認識の実験環境です。

[**ウェブデモを開く ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=ja)　/　[サンプル一覧](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja)　/　[4チャンネル監視](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=ja)　/　[機材とセットアップ](docs/hardware.ja.md)　/　[実験ノート](docs/notebook.ja.md)　/　[4通りの処理順を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#reserve)

**フレームの欠落**　[同じ転倒を4.00秒で比較](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja&clip=forward&tick=20)　·　[126本、8通りの開始位置](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja#study)　·　[計算の検証](docs/dropouts.ja.md)

**転倒アラートの比較**　[後方への転倒を3.80秒から見る](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76)　·　[映像を読み込まずに骨格だけを見る](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76&mode=pose)　·　[警報の長さを変える](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&method=trend&iou=0.3&tail=plus800#analysis)

[**3つの実験を見る**](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ja#researchNow)　[直前の動きで転倒を見分けやすくなるか](https://aetherion-dt.github.io/aetherion-edge-vision/fall-study.ja.html) · [2ページのPDF](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Fall-Study-JA.pdf) · [転倒アラートを比較](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=ja) · [4映像の計測結果](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja) · [計測データ v1](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1)

**研究概要**　[JPEG再圧縮で人物の検出数はどう変わる？](https://aetherion-dt.github.io/aetherion-edge-vision/findings.ja.html)　·　[PDFをダウンロード](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Edge-Vision-Study-JA.pdf)　·　[実験方法とデータ](docs/detector-trial.ja.md)

<!-- clocks -->
## 同じコマをもう一度見るには？

[**三つの時刻を比較**](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ja&view=read&sample=S04&step=4) · [欠落区間を確認](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ja&view=trace&sample=S04&packet=1081) · [工事現場で人物検出](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local&still=s09-3) · [計算方法](docs/clocks.ja.md)

同じコマが平均FPSでは **33.598秒**、ファイルの再生時刻では **43.315秒**に当たります。映像内の時計は **170秒**進んでいます。もう一度再生する際はファイルの表示時刻を使います。現場で実際に過ぎた時間は確認できません。

[![Chromeで人物検出を実行し、工事現場の検出枠を2通りの方法でまとめた結果](docs/images/clocks/inference.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local&still=s09-3)

[Arman Keresh · IITU v1 · CC BY 4.0 · 切り抜きと検出枠の表示](media/SOURCES.ja.md#clock-credits) · [時刻を比較した画面](docs/images/clocks/read.ja.jpg) · [スマートフォン表示](docs/images/clocks/phone.ja.jpg)
<!-- /clocks -->

## カラーコーンのそばの作業員。どの枠が合っていますか？

[**カラーコーンのそばを見る**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G424&box=4) · [手元の動画・カメラ](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local) · [900枚で比較](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=study) · [毎秒1枚で追跡](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=motion&rate=sparse) · [なぜ128.86？](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=score&condition=aligned)

腰をかがめた作業員の注釈は高さ **52ピクセル**。白い破線と見比べてください。この場面で重なりの基準を満たすのは右の緑の枠だけです。[車の向こう](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G340&box=5)では逆の結果になります。検出を実行すると、計算済みの表示が手元のブラウザーでの結果に切り替わります。

[![同じ作業員を拡大した画面。白い破線の注釈4に対応したのは右の F2 です。](docs/images/tiles/frame.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=frame&cam=G424&box=4)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 静止画を抜粋し拡大、枠を追加](media/SOURCES.ja.md#tiles-credits) · [スマートフォン表示](docs/images/tiles/phone.ja.jpg) · [手順と注意点](docs/tiles.ja.md) · [カメラ8台で比較](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=audit) · [得点を補正すると、見つかる人は増えるか](docs/support.ja.md)

**900枚全体では** YOLO26s、1画面最大12枠、IoU 0.50以上の条件で、F2 は NMS が取りこぼした注釈を171件拾い、NMS が捉えた141件を逃しました。上限を24枠にすると差は +30件から −44件に逆転します。1施設での演出映像で、すべての人に注釈があるわけではありません。

## 2台のカメラ、同じ瞬間？

[白いSUVが曲がる場面](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=pair&at=36.0&clock=filename) · [80組の動作記録](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=study) · [手元の動画2本](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=local) · [比較の手順と根拠](docs/offsets.ja.md)

Aを36秒で止め、**資料の補正式** と **ファイル名の時刻** を切り替えると、Bは42秒と30秒の間を行き来します。12秒は二つの計算結果の差です。実際の撮影時刻は確認できていません。**車両AIを試す** で両方のモデルを実行すると、映像の上にあるボタンで枠を切り替えられます。

[![Chrome で YOLO26s を実行し、二方向から撮った駐車場の車両に枠を付けた画面](docs/images/offsets/direct.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=pair&at=36.0&clock=filename)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 元映像の一部を切り出し、検出枠を追加](media/SOURCES.ja.md#offsets-credits) · [スマートフォン表示](docs/images/offsets/phone.ja.jpg) · [遠くの人物を検出する実験](docs/tiles.ja.md)

## 同じ動画の4秒地点で、なぜ判定が変わるのでしょうか

[**ブラウザーでモデルを実行**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=local&sample=bridge&at=4&model=ppe) · [1番の枠を確認](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=scene&sample=bridge&at=4&slot=1) · [イラストで角度を変える](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=lab&angle=90&zoom=0) · [倉庫での評価](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=study)

橋の工事現場で**読み込んで実行**を選び、続いて**基準の画素で再実行**を押してください。同じ人についても、動画から読み取った画像と可逆圧縮で保存した基準画像でヘルメットの判定が変わる場合があります。保留を未着用とみなすことはできません。

[![ブラウザーでの2回の実行とCPUの事前計算を見比べ、RGBの違いを強調した画面](docs/images/ceiling/pixels.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=local&sample=bridge&at=4&model=ppe)

[橋の映像と編集内容](media/SOURCES.ja.md#focus) · Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [ブラウザーごとの再現結果](docs/ceiling-pixels.ja.md)

別の実験では[倉庫の映像から切り出した72枚](docs/ceiling.ja.md)で人物ごとに範囲を絞り、YOLO26s PPEを実行しました。人物枠の上部40%を使っても、胴体の向きを使っても、未着用の正解59件のうち検出できたのは同じ10件でした。43件では、人物と対応付ける前に、正解と十分に重なる未着用候補がありませんでした。1本の映像を対象とした研究です。実際の安全判断には使わないでください。

## 駐車場の 3.00 秒で、片方だけが煙に反応したのはなぜ？

[**同じ画像で比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=scene&clip=windsor&tick=15)　·　[49 件を再集計](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=study&task=flame)　·　[二つのモデルを実行](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ja&view=local)　·　[検証方法と結果](docs/plume.ja.md)

同じ時点で、一方のモデルは煙を囲み、もう一方のスコアはしきい値に届きませんでした。枠を消したり、画像を押して拡大したりしてみてください。映像例 8 件のスコアは計算済みです。**ブラウザーで実行** では、実行を選んだときだけモデルを読み込みます。

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/plume/phone.ja.jpg">
  <img src="docs/images/plume/scene.ja.jpg" alt="公開された駐車場映像の 3.00 秒を計算した画面。右側だけに煙の信号が出ています。">
</picture>

<sub>Chrome で撮影 · 映像の抜粋、サムネイル、枠の追加 · [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm), Huangdan2060, Media News, Local Black Biz, Vandross01 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · LarsMueller, Mostafameraji · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [映像の出典とクレジット](media/SOURCES.ja.md)</sub>

別のデータセット FIRESENSE では、炎のある 11 件に両モデルが反応しました。炎のない 16 件では従来の 640 ピクセルのモデルが 15 件、YOLO26s 928 が 2 件に反応しました。煙のない 9 件では従来の 320 ピクセルのモデルが 3 件、YOLO26s 928 が 0 件でした。毎秒 5 回の観測で 2 回の反応を条件に、映像単位で集計しました。この正解ラベルから時刻や枠の精度は判断できません。研究用です。安全の判断には使わないでください。

## 途中で映像の一部が隠れても、1秒後に同じ人を追えますか？

[**境界線を動かして比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=24&rate=3&mask=1)　·　[両方が追跡を始めた場合](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=24&rate=3&mask=1#paired)　·　[実験方法とデータ](docs/bands.ja.md)

駐車場の映像で境界線を動かしてみてください。同じ検出結果を使い、5通りの追跡方法を比較できます。2秒の再生例では、映像の一部を人工的に隠しました。数値は、そのカメラの評価区間全体を事前に集計したものです。

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/bands/mobile.ja.jpg">
  <img src="docs/images/bands/compare.ja.jpg" alt="駐車場の元映像と遮蔽、追跡結果を比較したChromeの画面" width="100%">
</picture>

YOLO26sで毎秒3枚を処理し、中間の映像を一部隠したときに正しく追えた件数です。1人を1秒間隔で記録した2つの正解枠を1組とします。右の列は集計後に、両手法とも最初から追えた組だけを選び直した結果です。

| カメラ | 全体 · OC-SORT → ARC-SORT¹ | 両方が開始 · 同じ順序 |
| --- | ---: | ---: |
| [17](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=17&rate=3&mask=1) | 63/432 → 96/432 | 63/92 → 77/92 |
| [24](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=24&rate=3&mask=1) | 84/279 → 104/279 | 84/97 → 86/97 |

カメラ24では差が**20件から2件**に縮まりました。追跡を開始する条件も結果に影響します。2台で同じ演出場面を撮影したため、現場で自然に生じる遮蔽や別の場所での性能は分かりません。

¹ 動きの情報のみを使用。映像の出典 — [ToCaDa 2.0.0 · CC BY 4.0](media/SOURCES.ja.md#bands-credits).

## 炎を捉えた枠が、なぜ検出として数えられないのか

[**4つの映像を開く ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja)　·　[駐車場の場面へ](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&moment=windsor)　·　[ブラウザで監視を試す](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&view=monitor)　·　[見方と再現手順](docs/incident.ja.md)

**CH 02** で **4.00秒** と **7.00秒** を見比べてください。7秒の時点で炎と最もよく重なった枠のスコアは **0.247**。基準の **0.25** にわずかに届きません。1コマ進めると枠が消え、どの瞬間の数値なのかが分かります。

[![橋の改修、駐車場の車両火災、ダンプトラック、転倒の実演をそれぞれの注目時点にそろえた画面](docs/images/incident/channels.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja)

<sub>Chrome · 計算済みの例 · Mikael Maffei / Sounds of Changes · Marius Nilsen · Ds02006 · Alam et al. · [各映像の出典・利用条件・編集内容](media/SOURCES.ja.md#incident)</sub>

別々に撮影された4本を、それぞれの注目時点にそろえています。**リアルタイム監視へ** を開いてAIを起動すると、同じ映像を監視用のモデルと設定で解析できます。**研究用です。実際の安全判断には使わないでください。**

## 人は見えても、ヘルメットまで見えるでしょうか

[**橋の工事現場を9秒から見る ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=bridge&at=9&slot=1)　·　[グラフを切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja#results)　·　[検証方法・限界・再現手順](docs/focus.ja.md)

9秒の時点で「人物 01」に注目してください。全体画像では判定が保留されますが、同じコマから人物の周りを切り出すとヘルメットの候補が現れます。数秒戻って違いを確かめ、**この端末で実行**を選ぶと手元の端末でも試せます。

[![橋の工事映像の9秒地点。左は判定保留、右は同じ人物を拡大してヘルメットを検出](docs/images/focus/bridge.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=bridge&at=9&slot=1)

<sub>Chromeで撮影した計算済みの例。切り出しと検出枠を追加 · [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [3点の出典と利用条件](media/SOURCES.ja.md#focus)</sub>

別の検証用画像200枚では、YOLO26s PPEが正しく捉えた未着用のラベルは179件中 **30件から56件** に増えました。新たに33件を捉えた一方で、元の画像で捉えた7件を見失い、拡大後も計123件を見逃しました。現場写真9枚では、小さく写った人物のうち検出できた **14人全員** で拡大後も判定を保留しました。この写真には個人別の着用ラベルがありません。**研究用です。実際の安全判断には使わないでください。**

[**カメラの復帰試験 ↗**](docs/focus.ja.md#camera-recovery)　Mac 1台で模擬カメラを中断し、**36回とも再接続**できました。消去した判定が再び表示された回数は **0回** です。ただし、新しいフレームだけが届かなくなった場合、消去まで **3,447～3,593ミリ秒** かかりました。実機の抜き差しやOSのスリープは試験していません。

## 同じトラックを囲む二つの枠

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/guide/mobile.ja.jpg">
  <img src="docs/images/guide/frame.ja.jpg" alt="フレーム番号112のダンプトラック。白い正解枠に対する2つの検出枠のIoUは0.8844と0.4998。">
</picture>

*映像の5.60秒地点です。オレンジ色の枠にはトラックの後ろの機械も入っているため、人が付けた正解枠との重なりの割合が小さくなります。* [Ds02006 · パブリックドメイン · 抜粋、検出枠を追加](media/SOURCES.ja.md#guide-visuals)

## 事象の始まりをどこに置きますか

[**公開映像に区間を記録する ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=windsor)　·　[舗装作業を0.40秒から見る](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=paver&tick=8&reveal=1#anWorkspace)　·　[結果と非公開映像の確認手順](docs/annotation.ja.md)

画面で確認できる区間を記録してから、計算済みの二つの信号を重ねてみてください。舗装作業の映像でヘルメットの信号が出たのは **40回中8回と0回** でした。拡大画面で17 × 17ピクセルの枠を確かめてください。回数だけではどちらが正しいかは分かりません。現場映像の確認には、予測を伏せて担当者の端末で元映像を照合する別のフォームを使います。

[![駐車場の火災を2.80秒で止めて二つの予測を拡大したChrome画面。Marius Nilsen、CC BY 3.0。](docs/images/annotation/scene.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=windsor&tick=56&reveal=1#anWorkspace)

## 30秒で判定の違いを確かめる

1. 比較画面で **「検出枠がずれる理由を見る」** を開きます。映像内の凡例を押すと、白い正解枠と各モデルの検出枠を個別に表示できます。
2. **重なりのしきい値** を0.50から0.49に下げます。フレーム番号112のYOLO26nのIoUは0.4998です。枠の位置は同じでも判定が変わります。
3. **「初期化」** を押し、**「判定が分かれた次のコマへ」** でフレーム番号48、112、144を見比べます。**「リンクをコピー」** で公開サンプルの位置、しきい値、枠の表示状態を共有できます。

![同じトラックを0.8秒間隔で10回比較。YOLO11nは10回、YOLO26nは7回、正解枠と一致。](docs/images/guide/frames.ja.svg)

1台のトラックを10回観察した例です。ほかの車両の誤検出は評価に含めていません。判定には、丸める前のIoU（2つの枠の共通部分の面積を和集合の面積で割った値）を使います。[正解枠](outputs/truck-reference.json) · [検出結果](outputs/home-compare.json) · [スマートフォンの画面](docs/images/guide/mobile.ja.jpg)

## 手元の端末でモデルを動かす

![ブラウザーが同じフレームを2つのワーカーに渡し、両方の処理が終わってから比較画面を更新する仕組み](docs/images/guide/pipeline.ja.svg)

| 試したいこと | 開く画面 | 操作と見どころ |
|---|---|---|
| 検出枠のずれを見る | [モデル比較](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=ja) | 境界線を動かします。**「次の差分へ」** を押すと検出数が異なる場面に移ります。検出数が多い方に誤検出が含まれることもあります。 |
| 動画やカメラを使う | [モデル比較](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ja) | モデルの組み合わせと対象（人物・車両）を選び、**「動画を選択」** または **「カメラを起動」** を押します。 |
| 炎・ヘルメット・姿勢を調べる | [ブラウザーで推論](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=ja) | 調べたい項目を選び、サンプル映像で試します。候補が出た時点の映像を確認してください。 |
| 遮蔽やフレームレート低下の影響を見る | [姿勢の再生](https://aetherion-dt.github.io/aetherion-edge-vision/replay.html?lang=ja) | 同じ関節座標から、1コマごとの判定と時系列の判定を比較します。判定が保留された区間にも注目してください。 |
| 処理時間を測る | [端末テスト](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html?lang=ja) | カメラを使わずに処理時間を測定し、個々の測定値をJSONで保存できます。 |

**「事前解析」** では、既定の2モデルの保存済み結果を表示します。**「両モデルを実行」** を押すと、選んだ2モデルがブラウザーで同じフレームを処理します。初回はモデルと実行ファイルをダウンロードします。表示される処理時間はワーカーごとの測定値です。映像の再生速度とは異なります。[比較画面のキャプチャ](docs/images/guide/compare.ja.jpg)

## 4チャンネルのイベントを確認する

[遠方の火災の例](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=ja)で **「AI 開始」** を押します。**「チャンネルの状態」** で各映像の更新状況と遅延を確認してください。種類別の件数を押すと一覧を絞り込めます。イベントを開いて確認済み・誤報・判断保留のいずれかを記録し、停止前にCSVまたはJSONで保存します。

![車両火災、夜間の建物火災、倉庫の煙、建物の間に見える炎をブラウザーで解析し、右にイベントを表示する4チャンネル監視画面](docs/images/guide/monitor.ja.jpg)

*4本の公開映像をブラウザーで順番に解析しています。各映像の時間軸は独立しています。* [Marius Nilsen · Media News · Huangdan2060 · Local Black Biz · CC BY 3.0 · 抜粋、検出枠を追加](media/SOURCES.ja.md#guide-visuals)

炎・煙・ヘルメット未着用・転倒の表示は、人が映像を確認するための候補です。煙のモデルは明るさの変化にも反応します。この研究用デモを緊急時の警報や個人に対する判断の根拠にしないでください。

上の画面とは別に、1台のMacで公開映像4本を等速で35分間再生しました。表示の更新は計11,986回、各チャンネルで毎秒1.426–1.428回でした。更新間隔が1秒を超えたのは4チャンネルで計11回、最長は1.58秒でした。更新の合間に短い出来事を見逃す可能性があります。[測定値](outputs/four-streams.json) · [方法と限界](docs/detector-trial.ja.md)

## ウェブカメラなしで映像の中断と復帰を試す

[![合成したテストパターンに対してYOLO11nで推論を実行。直近12秒の映像とAIの更新を2段で比較できます。](docs/images/camera-check/live.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ja)

合成したテスト映像を使い、**端末上でYOLO11nを実行します。** カメラへのアクセス許可は不要です。**AIを開始 → 入力を一時停止 → 入力を再開**の順に押し、上下の段で更新が止まる様子を確認してください。再開から最初の結果までの時間には、処理待ちと推論が含まれます。 実機の信頼性や検出精度は別途検証が必要です。

[**動作を確認する**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ja) · [カメラや動画を接続する](docs/camera-check.ja.md)

## 両方で転倒の信号が出たのに、なぜ一致したのは片方だけか

[再生して比較する](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja&tick=20)　·　[2コマずつ抜く](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja&run=2#study)　·　[4つの動作](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja#actions)　·　[実験ノート](docs/dropouts.ja.md)

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/dropouts/phone.ja.jpg">
  <img src="docs/images/dropouts/replay.ja.jpg" alt="入力はどちらも21コマで、区間の重なりが70.0%と22.9%になった実際の比較画面" width="100%">
</picture>

**4.00秒**の時点で、どちらにも転倒の信号が出ています。使った姿勢はどちらも33コマ中21コマです。1コマおきに抜くと信号がつながり、正解区間と **70.0%** 重なります。4コマずつ抜くと二つに分かれ、届いた時刻から作れる区間の重なりは最大でも **22.9%** です。基準の30%には届きません。

3人による転倒61本を遮蔽なしの時系列判定で比べると、8通りの開始位置で一致した転倒は平均 **32件から5.5件** に減りました。4コマずつ抜いた場合、入力時刻と結合ルールだけで平均47.375件が基準に届きませんでした。欠落を模擬し、あらかじめ計算した結果です。 [Alamほかの映像から抽出した骨格 · GMDCSA-24 · CC BY 4.0](media/SOURCES.ja.md#fall-review-examples)

## 最初に警報が出た時刻を比べる

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/fall-review/mobile.ja.jpg">
  <img src="docs/images/fall-review/player.ja.jpg" alt="76フレーム目の同じ姿勢に対し、単一フレームでは日常動作、時系列では転倒の疑いと表示された日本語のデモ画面">
</picture>

[後方に倒れる場面](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76)では、最初に警報が出たのは**時系列で3.80秒、単一フレームで4.20秒**です。2つの時刻を交互に押すと、判定が分かれた瞬間を確認できます。画面下部35%の関節を隠したり、観測回数を半分にしたりすると、どこで判定が変わり、どこで保留になったかが分かります。再生例6本には配布映像から事前に計算した結果を使っています。[骨格のみの表示](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76&mode=pose)では映像を読み込みません。

[4チャンネルのライブ監視](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=ja)で「AI 開始」を押すと、ブラウザ上でモデルが動きます。対応する公開映像3本で「転倒の疑い」を選び、**この時刻で比較**を押すと、警報の前後を最大5秒ずつ確認できます。監視に戻ってもチャンネルと絞り込み条件は変わりません。ライブ監視と研究用の2方式では判定規則が異なります。

[元映像126本を使った別の分析](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&method=trend&iou=0.3&tail=plus800#analysis)では、時系列方式で警報の終了を0.8秒遅らせました。注釈と一致した転倒は**34件から45件**に増え、日常動作中に警報が出ていた時間も**95.8秒から129.0秒**に延びました。最初の警報が早まった例はありません。[手法と限界](docs/fall-review.ja.md) · [結果のグラフ](docs/images/fall-review/analysis.ja.jpg) · [スマートフォンでの表示](docs/images/fall-review/mobile.ja.jpg)

*実際の画面をキャプチャしました。Alam ほかによる GMDCSA-24（CC BY 4.0）を使用しています。映像の抜粋、縮小、骨格の重ね合わせについては[出典と加工内容](media/SOURCES.ja.md#fall-review-examples)をご覧ください。*

## 転倒の時間帯にアラートが出たか

[![再現した転倒61件を4手法で評価した画面。動きを見る手法は34件が一致し、20件は重なり不足、7件はアラートなし。](docs/images/cadence/alerts.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=trend&iou=0.3&lang=ja)

**条件を1つだけ変えてみましょう。** TCN 16を選んだ[区間の比較画面](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=tcn16&iou=0.3&lang=ja)で、時間帯の重なりの下限を**0.3から0.1に**下げます。アラートは同じでも検出数は0件から10件に変わります。転倒動画のアラート55件のうち48件は、時刻が合っても元の基準に届かない短さでした。

| 比較した項目 | その時点の姿勢 | 動きの傾向 |
|---|---:|---:|
| [4動作の分類](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=actions&lang=ja) · CAUCAFall v5の平均再現率 | 77% | 73% |
| 同じ動画で画面下部35%の関節を隠した場合 | 32.5% | 40% |
| [転倒区間](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=ja) · 時間IoU 0.3以上での検出数 | 34 / 61 | 34 / 61 |
| 重複を含む、一致しなかったアラート数 | 85 | 105 |
| 一致したアラートの遅れの推定中央値 | 0.65秒 | 0.60秒 |

最初の実験では10人のうち毎回2人を学習から外して評価しました。転倒、座る、ひざまずく、物を拾う動作を同じ重みで平均し、保留も分母に含めます。次の実験では、過去に見たGMDCSA-24の動画126本とv2.1の時刻情報を使いました。200ミリ秒刻みの標本から推定した遅れなので、50ミリ秒の差から推論速度は比較できません。[設計と限界](docs/pose-actions.ja.md) · [動画の集計](outputs/action-study.json) · [区間の集計](outputs/alert-study.json)

## 遠くの被写体が見えにくくなるのはどんなとき？

[倉庫、鉄道の作業現場、空港の通路、駐車場を並べて表示](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=distance&lang=ja)し、**AI 開始**を押します。柱の陰から再び現れる作業員に注目してください。駐車場では日陰と日なたで車の見え方を比べてみましょう。空港では移動しながら、駐車場ではドローンを上空の一点にとどめて撮影しています。各映像は8秒ごとに繰り返します。 [1本ずつ見る](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ja)

[![荷物で一部が隠れた作業員、鉄道の作業現場、空港の動く歩道、上空から見た駐車場を並べたライブラリ画面](docs/images/cadence/distance.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ja)

*4本の映像から切り出したフレームを縮小して表示した実際のライブラリ画面。* [domdomegg · ŠJů, Wikimedia Commons · Frank Vincentz · Lukas Sevcik · CC BY-SA 4.0](media/SOURCES.ja.md#distance)

**縮小したヘルメットは何ピクセルに見える？** SARD v1の注釈を幅640ピクセルに換算すると、高さの中央値は**7.67ピクセル**です。ヘルメットの注釈2,245,512件のうち高さ8ピクセル未満は50.94%で、下端の画素を含めると46.22%になります。同じ対象が複数フレームで数えられています。[幅と数え方を変更](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=scale&width=640&limit=8&lang=ja) · [計算の前提とデータ](docs/input-resolution.ja.md)

<details>
<summary><strong>次の独立評価に使える映像は？</strong></summary>

[生産現場のデータ](https://data.mendeley.com/datasets/xjmtb22pff/1)にあるMP4の691項目を、配布元のSHA-256でまとめると658件です。うち9件は学習用とテスト用の両方のフォルダにあります。場面や参加者の重複についても確認が必要です。**今回、独立評価用に新しく登録した映像は0本です。**

[![異なるハッシュ値658件と両フォルダに共通する9件を示すデータ一覧画面](docs/images/field-intake/candidates.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja#field-check)

[集計方法を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja#field-check) · [登録・分割・独立した判定の手順](research/field-intake.ja.md)

**20秒の映像が0.02秒と計算されたのはなぜ？** 平均フレームレートから求めた時間と映像の表示時刻を比較できます。除外したタイムラプスを含め、原本9本の時刻情報を検証しました。画像の公開や推論は行っていません。

[![原本9本の時刻を比較](docs/images/source-clock/airport.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=walkway&using=avg#source-clock)

[**時刻を比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=walkway&using=avg#source-clock)　·　[間隔が延びた瞬間](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=factory4&using=avg&packet=21#source-clock)　·　[除外したタイムラプス](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=park&using=avg#source-clock)　·　[検証方法と出典](docs/source-clock.ja.md)

**時刻が逆戻りすると映像は壊れている？** 掘削工事の映像42件のうち、読み出し順と表示順が異なる40件は、すべて表示時刻の検査を通過しました。パケットが破損していたのは残る2件です。うち1件は時刻に異常がありませんでした。

[![パケットの検査と除外基準](docs/images/streams/order.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&archive=0&frame=4#field-streams)

[合成例で表示順を確認 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&archive=0&frame=4#field-streams) · [パケットの検査と除外基準](docs/field-streams.ja.md)

<!-- scene-audit -->
作業現場のシーン表には、画像数が記載され、2人以上とされた行が **68件** ありました。大学構内の資料では、配布元が記載した例外を除いたカメラ別ファイル **35本のうち19本** で、人の項目2件以上と車の項目の時間帯が重なりました。原映像を確認する順番を決めるための集計です。独立評価に新たに登録した映像は **0本** です。

[画面で絞り込む](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0#source-audit) · [集計方法と出典](research/scene-audit.ja.md)
<!-- /scene-audit -->

<!-- construction-labels -->
画像と注釈を12,135組照合し、すべての枠が画像内に収まるものを抽出しました。そのうち、人物を囲む枠の高さが画像の9分の1以下のものが2つ以上あったのは、9シーンの178枚です。うち100枚は同じシーンです。 [境界条件を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=strict#source-audit) · [人物を囲む小さな枠が2つ以上ある画像は何枚か](research/site-labels.ja.md)
<!-- /construction-labels -->

</details>

<!-- field-pair -->
## 2台のカメラと作業現場の9シーン

[**2台のカメラで比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)　·　[**作業現場の9シーン ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0)　·　[どちらも推論2回 · 左右に2分割 → 中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180)

共通の時間軸で15秒間の2画面を見比べられます。分割線を表示するか、ブラウザーでモデルを実行して境界線を動かすと、2通りの検出を比較できます。プレビューは毎秒1枚です。下の事前測定には原画像を使いました。

[![縮小した2つのプレビューで実際に WASM 推論を行い、共通の境界線で検出を見比べる画面](docs/images/field-pair/campus-actual.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)

各セルには画面全体 → 中央を重ねる方法の順で小さな枠の一致数を示し、斜線の後に小さな注釈の枠数を示します。スコア下限は0.35で、中央を重ねる方法は画像あたりの推論が1回増えます。

| モデル | 構内 · 17 | 構内 · 24 | 作業現場 |
| --- | ---: | ---: | ---: |
| YOLO11n | 0 → 5 / 37 | 5 → 19 / 45 | 6 → 12 / 21 |
| YOLO26s | 4 → 8 / 37 | 17 → 30 / 45 | 8 → 14 / 21 |
| RT-DETRv4-S | 17 → 19 / 37 | 27 → 37 / 45 | 13 → 14 / 21 |

どちらも2回ずつ推論した場合はどうでしょうか。YOLO26sで左右の分割を中央が重なるように変えると、一致数はカメラ17で7件から8件に増え、カメラ24では31件から30件に減りました。カメラ24でのRT-DETRv4-Sは両方とも37件で、片方でしか見つからなかった枠がそれぞれ3件ありました。

2台は同じ場所で演じてもらった場面を撮影しています。同じ人が繰り返し写る場合があります。作業現場の列には各シーンから1枚ずつ使い、元の写真は公開しません。個人ごとのヘルメットの正解はなく、着用状況や実際の現場での精度は判断できません。

**ヘルメットの検出は、推論前に印を付けたシーンに集中しました。** スコアの下限を0.35とし、中央を重ねて2分割した場合、小さな枠21個のうち着用の検出だけがあったのはYOLO11n PPEで3個、YOLO26s PPEで1個でした。印を付けた3シーンを除くと、残る15個の枠では画面全体でも中央を重ねた2分割でも、両モデルとも着用・未着用のどちらも検出されませんでした。検出がない場合、着用の有無は判断できません。

[84通りを比較する](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0#ws-recheck) · [2台のカメラで比較 · 実験方法と結果](docs/two-views.ja.md) · [作業現場の9シーン · 実験方法と結果](docs/site-trial.ja.md) · [出典と変更点](media/SOURCES.ja.md#field-pair-credits)
<!-- /field-pair -->

<!-- prior-history -->
## 直前の1枚で追跡結果はどう変わるか

[F2C24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) · [F2C17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) · [直前の1枚 → 直前の5枚](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3) · [実験方法と全結果](docs/prior-history.ja.md)

**事前測定** · Aでは最初の検出結果のコピーを、Bでは0.2秒前の実際の検出結果を1回追加しました。画面の中央が重なるように分割し、YOLO26sとByteTrackを使いました。途中の検出結果を取り除き、最後の観測間隔を800ミリ秒にしました。

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/prior-history/phone.ja.jpg">
  <img src="docs/images/prior-history/compare.ja.jpg" alt="カメラ24のByteTrackの入力時刻と、全27組のうち11組と12組が正しく対応した2条件">
</picture>

| カメラ | 全組 | 両端で検出 | 開始時の番号 · A → B | 正しい対応 · A → B | 正しい対応 · 直前の5枚 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 29 | 5 | 5 → 2 | 2 → 1 | [0](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 27 | 17 | 17 → 13 | 11 → 12 | [16](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) |

一方のカメラでは正しい対応が1組増え、もう一方では1組減りました。それぞれ差の出た1区間を除くと、残る12区間の合計差は0です。検出の欠落は実験用に再現しました。[追跡器6種と開始条件5通りを比較する画面](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)から全35,100行を保存できます。
<!-- /prior-history -->

<!-- tracker-start -->
## 最初の入力を繰り返すと追跡はどう変わるか

[6通りの追跡を比較](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ja&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [実験方法と対照条件](docs/tracker-start.ja.md) · [追跡実験前に公開した計画 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)

**開始方法を変えて事前に測定した実験です。** 追跡器によっては、新しく検出した枠を次の観測で確認してから番号を付けます。1秒ごとに初期化したときに、最初の時点で番号が付くか、その番号が期待した枠まで続くかを分けて調べました。

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/tracker-start/phone.ja.jpg">
  <img src="docs/images/tracker-start/compare.ja.jpg" alt="ByteTrackに最初の入力を1回渡した場合と2回渡した場合の結果、6方式の比較画面">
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

[1秒間の追跡を比較](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [実験方法と集計を見る](docs/one-second.ja.md) · [F2C24 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180)

**事前に測定した結果です。** 演出した場面の映像から、追跡器に渡す途中の観測だけを意図的に除きました。撮影は続いています。実際の遮蔽に対する性能を測るには別の映像が必要です。

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/continuity/phone.ja.jpg">
  <img src="docs/images/continuity/compare.ja.jpg" alt="カメラ17で0.8秒の空白を設けた実験画面。除いた3時点と5通りの結果を表示">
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

[![全体、左右2分割、中央に重なりのある2枚、9分割の再現率、適合率、誤検出、画像あたりの処理時間を比べる実際の画面](docs/images/parking-aerial/compare.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1)

| モデル | 正検出 / 177 | 再現率 | 誤検出 | 新規 / 喪失 | 増 / 同 / 減 | 1枚あたりのms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 1 → 24 | 0.6% → 13.6% | 2 → 8 | 23 / 0 | 5 / 6 / 0 | 23.0 → 46.5 |
| [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=person&cut=0.35&view=squares&still=1) | 18 → 51 | 10.2% → 28.8% | 9 → 24 | 34 / 1 | 8 / 3 / 0 | 44.0 → 88.9 |
| [RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 51 → 81 | 28.8% → 45.8% | 44 → 51 | 33 / 3 | 11 / 0 / 0 | 78.3 → 157.2 |

矢印の左側が全体、右側が中央を重ねた2枚です。新規と喪失は片方だけで検出した正解枠の数です。増・同・減は正検出数が増えた、同じ、減った画像の枚数です。画像の見た目や出力で選別せず、11枚すべてを含めています。

しきい値を0.35にそろえ、どちらも画像1枚につき2回推論しました。中央を重ねると、左右に二等分した場合に比べ、人物の正検出数はモデルによって同じか1件少なくなりました。車の正検出数は同じか増加し、誤検出は11枚の合計で20〜28件減りました。切り出す領域の形も変わっています。

[96通りを比べる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1) · [手法と全結果](docs/parking-aerial.ja.md) · [入力一覧](outputs/aerial-inputs.json) · [JSON](outputs/aerial-study.json)
<!-- /parking-aerial -->

## 映像は流れているのに、姿勢のスコアが消えるのはなぜ？

[処理間隔の実験](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=ja)で **AI 開始** を押します。チャンネル4を見ながら、**処理順** を **順送り** から **姿勢優先** または **間隔を自動調整** に切り替えてください。解析画面は更新後3.5秒まで最新と表示されますが、映像上で姿勢データの間隔が0.55秒を超えると、時系列データを蓄え直します。直近60回の記録では、TCN 16が新たに計算したスコアと前回の値の再表示を区別しています。処理順を変えると集計がリセットされます。

[![同じ4映像を3通りの順序で処理した画面。下の時間軸で新しいスコアと前の値の再表示を区別できます。](docs/images/cadence/timing.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&layout=four&repeat=1&lang=ja)

**姿勢のスコアを保つと、ほかの映像にどんな影響がある？** M4 Pro 1台でWASMを使い、75秒ずつ2回計測しました。有効な姿勢更新のうち、スコアが表示された割合は順送りでは2回とも **0%**、自動調整では **87.1%、89.6%** でした。一方、車両の映像を2回以上観測できる1秒間の割合は **37.5%、43.4%からいずれも0%** に下がりました。初期設定は順送りのままです。

[30分間の連続計測](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&metric=coverage&minute=11&lang=ja#long)で4項目すべてを満たしたのは、WebGPUで2回、WASMで1回でした。ここでは連続した入力をどの程度確保できるかを測っています。転倒の検出結果は上の区間評価をご覧ください。[姿勢映像の順番を入れ替える](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WebGPU&lang=ja#swap) · [結果・方法と画像の出典](docs/channel-cadence.ja.md) · [本実験62回](outputs/cadence.json) · [追加8回](outputs/crossover.json)

### [70回の計測記録から結果を確かめる](data/browser-timing-v1/README.ja.md)

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ja#researchNow">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/study-index/mobile.ja.jpg">
    <img src="docs/images/study-index/desktop.ja.jpg" alt="デモのトップページに並ぶ3つの実験。中央のグラフでは、1分ごとの動作スコア表示率の最低値が41.3%です。">
  </picture>
</a>

中央のグラフで表示率が最も低かったのは **41.3%** です。WASMの初回計測の11分目に、有効な姿勢が得られた121回のうち50回でスコアが表示されました。1台のMacで本実験62回と追加実験8回を行い、**385,193回分の画面更新**を記録しました。Python 3.10以降で両方の報告書をオフラインで検証できます。

[**データと検証ツールを入手 · ZIP**](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [チャンネル別 · CSV](data/browser-timing-v1/all-channels.csv) · [1分ごと · CSV](data/browser-timing-v1/minute-totals.csv) · [ソフトウェア検査48項目](data/browser-timing-v1/quality-checks.csv)

~~~sh
python3 -B research/verify_browser_timing.py
~~~

**どこで撮影した映像でしょうか。** [工事現場の映像の出典](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=ja)を開くと、同じ映像から切り出した2本と、同じ現場で撮影した別の3本が確認できます。データを分割する際は、この5本をまとめて扱います。[映像一覧とヘルメットの拡大比較](research/data-manifest.ja.md)を合わせると、元の映像37本から抜き出した41本が31グループに分かれます。拡大比較の写真2枚を含め、いずれも未知の現場での評価には使いません。

## スクロールで画面の外に出た映像はどうなる？

4本の公開動画で火災・車両・ヘルメット・姿勢の各モデルを動かし、**AIが読み取ったフレームの時刻とプレーヤーの再生位置**を照らし合わせました。下の画面を開いて、上段のみ、4つすべて、下段のみと表示を切り替えると、同じチャンネルの値を比べられます。

[![上段だけを表示したときのフレーム時刻と再生位置のずれを4チャンネルで比較した計測画面](docs/images/frame-clock/viewport.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#viewport-test)

1台のMacでChromeとWASMを使い、**3,172回**の更新を記録しました。6回の計測で4チャンネルを比較したところ、**24組すべて**で画面外のほうが時刻のずれが大きくなりました。増加幅の中央値はチャンネル別に **139.8〜141.5ms** でした。検出精度や通知の遅れについては別途検証が必要です。

[表示位置ごとの結果](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#viewport-test) · [別の実験で4回計測した値](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#frame-time) · [このブラウザーで計測](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ja) · [実験方法と検証手順](docs/frame-clock.ja.md)

## 姿勢スコアを保ちながら車両の観測機会を確保できるか

Mac 1台で4通りの処理順を比較しました。**処理枠を予約した場合は、4組すべてで6項目の基準を満たしました。** 車両映像の異なるフレームを1秒間に2回以上取得できた割合は、予約時が45.1〜45.4%、順送りが46.8〜47.5%でした。予約時には毎回、判定できた姿勢の更新173回のうち155回（89.6%）でスコアが表示されました。今回の順送りでは4回とも姿勢スコアが表示されませんでした。

**火災とヘルメットの映像では観測の機会が減りました。** 同じく入力フレームの時刻で計算すると、1秒間に2回以上取得できた割合は、順送りでは火災が46.6〜47.4%、ヘルメットが46.7〜47.3%でした。処理枠を予約すると、どちらも0%になりました。60秒間の更新は火災が42〜43回、ヘルメットが45回でした。2回の観測を求めたのは車両だけで、火災とヘルメットには入力間隔の基準を設けています。

**1秒間に2回取得できた割合が0%でも、映像の解析は続いていました。** 処理枠を予約した4回について入力フレームの時刻で集計すると、1秒間に1回以上取得できた割合は火災が69.6〜69.8%、車両が100%、ヘルメットが69.7〜70.3%でした。分母となる開始可能な時間幅は映像によって異なります。 [0.25〜2秒を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame&windowMs=1000#sampling)

繰り返し再生した映像には、車両イベントの正解区間がありません。実際に見逃した件数は分からないため、初期設定は順送りのままです。

[![4通りの処理順を4組で比較した一覧と、選んだ実行の6項目の判定](docs/images/reserved-turns/matrix.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame#reserve)

[計測済みの16回を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame#reserve) · [手元のブラウザで実行](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=ja) · [実験方法と各チャンネルへの影響](docs/reserved-turns.ja.md)

<!-- worker-pairs -->
## 姿勢推定を専用ワーカーに分けると何が変わる？

4チャンネルの同時再生で、姿勢スコアが表示されたのは対象となる更新のうち、ワーカー1つで**0/348 (0.0%)**、2つで**1155/1315 (87.8%)**でした。事前に決めた条件をすべて満たした回数は**0/4 → 4/4**でした。1台のMacでスコアの表示頻度を測った短時間の試験です。判定の正しさは調べていません。

[![7通りのチャンネル構成ごとに、ワーカー数と姿勢スコアの表示率、火災・車両・ヘルメットの観測機会を比較する実画面](docs/images/browser-workers/pairs.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=1&basis=frame#workers)

[全28組を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&feeds=1234&workers=2&block=1&basis=frame#workers) · [手元で実行](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ja) · [観測機会の数え方](docs/browser-workers.ja.md) · [JSON](outputs/worker-study.json)
<!-- /worker-pairs -->

<!-- half-hour-workers -->
## 4チャンネルを30分間、安定して処理できるか

16項目をすべて満たしたのは、ワーカー1つで **60分中0分**、2つで **60分中60分** でした。30分を通して合格したのはそれぞれ **2回中0回**、**2回中2回** です。2回とも合格した場合に限り、継続の基準を満たします。同じMac 1台で公開映像4本を繰り返し再生した結果です。

[![30分間の試験4回を1分ごとに比較した画面](docs/images/browser-workers/bars.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=shown#worker-minutes)

既定値はワーカー1つのままです。この試験が示すのは、Mac 1台でのブラウザーの処理間隔とスコア表示です。検出精度と他の機器での性能は別途確認する必要があります。

[全120分を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) · [試験方法と全結果](docs/worker-endurance.ja.md) · [JSON](outputs/worker-endurance.json)
<!-- /half-hour-workers -->

## 新しいモデルは小さく写った人物をより多く検出できるか

[ECCV 2026のRT-DETRv4-S](https://arxiv.org/abs/2510.25257)とYOLO26sを、同じCOCO val2017の画像で実行しました。300枚でしきい値を決め、画像IDもファイルのハッシュも重複しない別の300枚で評価しました。正解枠の面積が1,024平方ピクセル未満の人物を「小さく写った人物」としています。

![評価用300枚での再現率は40.7%、58.2%、37.2%。全サイズの誤検出は101件、434件、112件。下段に別のCPU実験の処理時間を示す。](docs/images/guide/costs.ja.svg)

**しきい値の決め方で結果が変わりました。** 両モデルを0.35にそろえると、RT-DETRv4-Sは小さく写った人物を122件多く検出し、誤検出も333件増えました。調整用の画像で誤検出の上限に収まるようにしきい値を0.51に固定すると、評価用の画像で正しく検出した件数は25件少なく、誤検出は11件多くなりました。

![JPEG品質30で再圧縮すると正しく検出した件数は284から145、259から170に減少。誤検出は101から68、112から80に減少。](docs/images/guide/compression.ja.svg)

再圧縮した画像では、見逃しが少ないモデルが入れ替わりました。同じ画像を加工して行った探索的な実験です。実際の撮影距離や転倒・火災の検知性能、ほかのデータセットでの優劣は別途検証が必要です。

[実験方法・信頼区間・再現手順](docs/detector-trial.ja.md) · [再現率の比較画面](docs/images/guide/recall.ja.jpg) · [画質の比較画面](docs/images/guide/quality.ja.jpg) · [評価結果のJSON](outputs/detector-holdout.json) · [入力条件別のJSON](outputs/detector-stress.json)

## 表示用にサイズを変えると、小さな人物を見逃す？

比較画面では映像を960×540に収めています。この処理を省いて元画像を直接渡した場合と、同じ300枚の写真を使ってChromeで比べました。**YOLO26sが正しく検出した小さな人物は93件増え**、誤検出も9件増えました。しきい値を0.51にしたRT-DETRv4-Sでは、正解が69件、誤検出が22件増えました。

![Chromeで測定したYOLO26sの結果。小さな人物の正解数は190件から283件、誤検出は96件から105件に増えました。左の図は縦長の写真が入力画像に占める領域の例です。](docs/images/guide/input.ja.jpg)

[ブラウザーでの測定結果を比べる](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ja#input-path) · [画像ごとの集計](outputs/browser-inputs.json) · [実験計画](research/browser-input-plan.json)

**16:9のカメラでも同じ効果がある？** YOLO26sで正しく検出できた人物は93件増えましたが、そのうち91件は横幅が高さの1.6倍未満の写真での増加分です。16:9との相対差が1%以内の写真はわずか8枚でした。この8枚でYOLO26sが検出できた小さな人物はどちらの入力方法でも15件中5件です。ワイド映像でどれだけ改善するかを判断するには、サンプルが足りません。 [縦横比別に比較](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ja#frame-shape) · [集計](outputs/browser-aspects.json)

ローカルの研究用プロファイルで **元映像** または **16:9** を選び、両モデルを実行します。人物が映る場面で一時停止し、Bのしきい値を0.35と0.51で切り替えてください。同じフレームで再推論せずに表示する枠が変わります。枠の数だけでは正誤は判断できません。

**長時間の動作確認**　1本の公開映像の40か所を、元映像モードで7時間30分にわたり計900回確認しました。シークから両方の結果が表示されるまでの時間の中央値は685msでした。[セッション別の結果](outputs/browser-endurance.json) · [測定方法と限界](docs/detector-trial.ja.md)

## 映像を縮小すると検出結果は変わる？

[![ロンドンの工事現場の2秒時点。YOLO26sが元動画で検出した人物の枠3個と、公開版で検出した1個を同じ公開フレームに重ねた画面です。](docs/images/cadence/video.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=ja)

**ロンドンの工事現場の2秒時点**では、圧縮する前の[960 × 540のキャンバスを経由した段階](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-viewport&lang=ja)で、YOLO26sの人物の枠はすでに3個から1個に減っていました。[駐車場の4秒時点](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=80&net=scale35&pair=direct-viewport&lang=ja)では車両の枠は両側とも27個ですが、対応するのは26組です。画面を重ねたり、枠を選んで両方を同時に拡大したりできます。

動画6本でそれぞれ2つの時点を固定しました。元動画を直接入力した場合と公開版で枠の数が変わったのは、YOLO26s（0.35）では **12枚中9枚**、RT-DETRv4-S（0.51）では **12枚中8枚** です。どちらの検出が正しいかを判定する正解枠はありません。最初は保存済みの結果を表示します。**このフレームで実行** を押すと、お使いの端末でYOLO26sを実行し、公開版の保存結果と比較できます。RT-DETRv4-Sはローカルの研究モードで実行できます。

[全216件の比較結果](outputs/video-agreement.json) · [計測方法と出典](docs/input-resolution.ja.md#video) · [映像の来歴を見る](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=works&lang=ja)。画面の画像はAcabashi氏の原作を加工したもので、[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) が適用されます。

## ローカルで実行する

リポジトリを取得し、ルートで以下のコマンドを実行します。Python 3.9以上が必要です。公開デモのバージョンが異なる場合も、下のローカルリンクで手元のコードの動作を確認できます。

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[フレーム番号112](http://127.0.0.1:8787/evidence.html?frame=112&lang=ja) · [再現率と誤検出](http://127.0.0.1:8787/evidence.html?lang=ja#holdout) · [JPEG再圧縮](http://127.0.0.1:8787/evidence.html?lang=ja&condition=jpeg#quality)

- **オフラインで使う**　[機材とセットアップ](docs/hardware.ja.md)を参考に、利用するプロファイルのファイルをあらかじめダウンロードし、キャッシュを検証します。
- **RT-DETRv4-Sを動かす**　通常版では研究の集計結果を表示します。実際に推論するには[実験手順](docs/detector-trial.ja.md)に従い、公式チェックポイントを変換して `study` プロファイルを起動してください。外部モデルの重みはリポジトリに含まれません。
- **検証する**　`python3 -m unittest test_home test_detector_evidence test_offline` と `python3 research/render_guide.py --check` で正解枠、集計値、配信対象とグラフを確認できます。[ブラウザーテスト](research/check-evidence.cjs) · [撮影用スクリプト](research/capture-guide.cjs)
- **検証用ZIPを作る**　Python 3.10以上で `python3 research/package_demo.py --check` を実行し、ファイルと文書内のリンクを確認します。`--check` を外すと、デモと[公開済みの測定記録](data/browser-timing-v1/README.ja.md)を含むZIPが `work/release/` に作成されます。展開後に `python3 research/verify_browser_timing.py` を実行すると、集計を再現できます。非公開の資料やモデルの重みは含みません。

[動作と転倒区間の分析](docs/pose-actions.ja.md)にはPython 3.12、NumPy、Nodeを使います。`python -m unittest test_action_study test_alert_study test_cadence` でオフライン検査を実行し、`python3 research/render_fall_brief.py` で概要ページを再生成できます。[PDFと共有用プレビュー](research/print-fall-brief.cjs)、[ブラウザー画面の取得](research/capture-studies.cjs)にはChromeと `playwright-core` が必要です。

## プライバシーと利用条件

比較画面では画像を端末内で処理し、サーバーへの映像送信や録画は行いません。音声も取得しません。タブが非表示になるとカメラを停止します。監視画面ではイベント画像をメモリ上に最大40枚保持します。メタデータだけを残す設定に切り替えると、保存済みの画像も消去します。利用許可のある映像を使ってください。合成映像は明示し、独立した現場の観測には数えません。

- [コードと独自のグラフ · Apache-2.0](LICENSE) · [映像の出典・利用条件・変更点](media/SOURCES.ja.md) · [ブラウザーモデルの出典とハッシュ](browser-models.json)。外部の映像とモデルの重みにはそれぞれの利用条件が適用されます。
- [データ一覧](research/data-manifest.ja.md) · [被験者ごとの分割とイベント評価](research/validation-protocol.ja.md) · [転倒の予備実験](outputs/GMDCSA24-PILOT.ja.md) · [実験ノート全文](docs/notebook.ja.md)

**Aetherion Co., Ltd.**　[公式サイト](https://atrn.ai/) · [YouTube](https://www.youtube.com/@aetherion-dt)
