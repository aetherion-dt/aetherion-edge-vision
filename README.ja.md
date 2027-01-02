# Aetherion Edge Vision

[English](README.md)　·　[한국어](README.ko.md)　·　**日本語**

**20秒の動画で見る：** [AIは両手を見つけた。では左手はどこ？](https://www.youtube.com/shorts/HOsMqemLnFU)　·　[English](https://www.youtube.com/shorts/Qqx1u2SXpvo)　·　[한국어](https://www.youtube.com/shorts/wUpR6jIPyIU)

[**右前から消えた自転車はどこへ？**](https://vision.atrn.ai/street/?lang=ja) 2.2秒後の場面を回して後方映像と見比べ、LiDARを併用すると推定位置がどう変わるか確かめられます。

## 棒を落とした？ それとも最初からつかめなかった？

[**初回の映像を見る**](https://vision.atrn.ai/handling.html?lang=ja#miss)。棒は指の右側にあるのに、AIのスコアは92点です。**0.4秒後**には指先だけが触れ合い、3点に下がります。**再試行**を選ぶと、今度は指の間に棒が見えます。

[![手首カメラの画像と同じ時点の深度、認識スコアと指の動きの推移](docs/images/handling.ja.jpg)](https://vision.atrn.ai/handling.html?lang=ja#miss)

実験室と物流センターで記録した**26の事例**を、5種類の作業に分けて紹介します。

| 作業 | 注目するポイント |
| --- | --- |
| [部品の組み立て](https://vision.atrn.ai/handling.html?lang=ja#roll) | 手を開いた瞬間から円柱が転がった先まで、2台のカメラの映像と深度を見比べます。 |
| [梱包の検査](https://vision.atrn.ai/handling.html?lang=ja#carton) | 箱から離れる破片と、奥を通るコンテナの動きを2Dの矢印で見分けます。 |
| [本棚への収納](https://vision.atrn.ai/handling.html?lang=ja#fall) | 本が落ちても警報が出ません。感度を変えて、[隣の本が動く例](https://vision.atrn.ai/handling.html?lang=ja#neighbour)と比べます。 |
| [棚入れ](https://vision.atrn.ai/handling.html?lang=ja#tin) | 72,652件のうち点検する割合を選びます。上位10%では失敗を3,342件発見し、6,877件を見逃します。 |
| [ロボットの軌跡](https://vision.atrn.ai/handling.html?lang=ja#pouch) | 写真3枚で黄色の袋が動いた方向を確認し、アームと押し板の軌跡を3Dで回して再生します。 |

手首画像のスコアは指の間に部品が見えるかを推定した値です。持ち上げられたかは別に確認します。警報と順位は事前に計算し、原因の候補と点検方法は映像を確認して記載しました。物流センターの軌跡と写真3枚は同じ作業の記録ですが、各写真と座標を時刻で対応づけることはできません。

<sub>画面例はREBOOTの手首画像に分析枠を追加。Nana Yaw Owusu Ofori-Ampofo、Samira Ebrahimi Kahou、Joseph Thekinen。 [出典と利用条件](media/SOURCES.ja.md) · [分析手順と再現方法](research/handling/README.md)</sub>

## 曲がり角の歩行者を先に捉えたのは、どちらのカメラ？

[![曲がり角に近づくロボットと同じ瞬間の二つの映像](media/previews/field-corner.jpg)](field-view/README.md)

ロボットの正面には壁しか映っていません。もう一台には、角に近づく人の姿が映っています。ロボットの映像に人の一部が見えた瞬間に止めてみましょう。もう一台の向きを変えると、廊下のどこが死角になるでしょうか。シカゴのドローン映像では、高架の下に消えた車と、再び現れた車が同一かどうか判断できない区間を区別しています。

**ロビー横断**では、固定カメラと仮想ロボットの両方から歩行者を観察します。**出発を比較**を押すと、記録された歩行経路はそのままでロボットの出発だけを遅らせることができます。

[渋谷の映像](https://vision.atrn.ai/field-view/?site=tokyo&lang=ja&at=0.7&focus=P01#crowd)で「3人を継続追跡」を選びます。P01を選んで画面全体を対象にすると、同じ人の姿勢を2回続けて確認できた組数は37から45に増えます。どちらも解析対象は延べ144件です。関節の位置精度は評価していません。

**渋谷交差点**で「群衆の3D姿勢」を開き、歩行者を選びます。映像の中で腕を組む人を横から見るとどうなるでしょうか。3.1秒で2人が重なると、関節の位置を十分に確かめられないため位置だけを表示します。[姿勢の判定条件と処理時間](field-view/SOURCES.md#shibuya-pose-comparison)

**松島交差点**で「歩道を拡大」を選んで5.7秒に進めます。上空からは木に隠れる仮想の配送ロボットが、地上カメラからは見えます。速度グラフを選ぶと、同時刻の車両の位置を確認できます。[出典と計算の前提](field-view/SOURCES.md#songdo-junction)

**バス停**では9.9秒でカメラBを乗り場の中に切り替え、屋根の下の人を確認します。**シオンの屋上**ではカメラを6 m高くしたときの見通しと、元の高さで撮影した写真を比べられます。[バス停の映像](field-view/SOURCES.md#mutc-bus-shelter) · [屋上の写真と測量資料](field-view/SOURCES.md#sion-rooftop)

「屋内ドローン」の51.96秒で、2台のカメラが捉えたのは別々の機体です。「全4台」に切り替え、推定した位置を[モーションキャプチャの記録](field-view/SOURCES.md#four-camera-drone-recording)と比べてみましょう。

「ドローンとフォークリフト」で屋根が木に隠れる瞬間を探します。「固定物」に替えると、置いたままのごみ箱が[画面では329ピクセル動いた理由](field-view/SOURCES.md#dortmund-entrance-plaza)が分かります。

「配送ロボット」で[タリンの横断歩道](field-view/SOURCES.md#tallinn-crossing)を開き、「遮蔽を拡大」を押すと、信号柱と歩行者で視界が遮られた2つの場面をコマ送りで比較できます。Aは実写、Bは仮想カメラです。

[車両周辺の3D表示](field-view/README.md#around-the-car) · 車が自転車を追い越すとき、右前方から消えた自転車はどこに映るでしょうか。[FZI-AURAの走行記録](field-view/SOURCES.md#a-car-with-eight-cameras)に含まれるカメラ8台と屋根のLiDAR 2台のデータで街路を再構成しました。実写と3Dを重ね合わせ、AIが自転車を見逃す場面も確認できます。

[走行シーンの画風比較](field-view/README.md#street-in-motion)で境界線を動かし、同じ自転車の見え方を比べます。再生を止めてもカメラは車の周囲を回ります。2.2秒で**右後方**を選ぶと、実写と3Dモデルを同じ角度で比較できます。

[![同じ道を2つの画風で比較](media/previews/field-styles-drive.jpg)](field-view/README.md#street-in-motion)

[物流倉庫の死角](field-view/SOURCES.md#an-indoor-drone-and-a-worker) · 2台のカメラで撮った写真と3Dを重ねて比較できます。ドローンの実際の飛行経路をたどり、荷箱で作業者が見えなくなる瞬間を確認します。

[3つのレンズで見た駐車場](field-view/SOURCES.md#three-lenses-on-a-drone) · **広角・ズーム・熱画像**で車を選び、ほかのレンズに同じ車が映っているか確かめます。歩行者が先に消える画面も比較できます。

[カメラの視野を比較する手順](field-view/README.md) · [測定方法と限界、資料の出典](field-view/SOURCES.md)

## 手を離したのはいつ？

[トップページ](https://vision.atrn.ai/?lang=ja)で5つのテーマから選ぶか、[まな板を下ろす場面](https://vision.atrn.ai/motion-stage/transfer.html?lang=ja&task=return)を直接開けます。3つの動作画面は左のメニューで移動できます。画面が狭い場合は左上の **☰** を押します。

[**両手で物を運ぶ**](https://vision.atrn.ai/motion-stage/transfer.html?lang=ja)で、にんじんが容器に着いた瞬間と、手が離れた瞬間を見比べてください。次に、まな板を下ろす場面を開きます。まな板は作業台に戻りますが、映像の最後まで両手が離れたかどうかは確認できません。

**静止確認**で、手を引いた後も物体が同じ場所にあるかを確かめます。**手元の記録**では、同期したMP4と[3D計測値](docs/motion-stage.md#local-3d-recordings)をブラウザ内で解析できます。

[![にんじんを運ぶ両手、ステレオ映像から推定した軌跡と同時刻の高さのグラフ](docs/images/hand-transfer.ja.jpg)](https://vision.atrn.ai/motion-stage/transfer.html?lang=ja)

- [**二人が重なる場面**](https://vision.atrn.ai/motion-stage/?clip=exchange&lang=ja)で、重なる前と再び見えたときの追跡番号を比べます。姿が見えない間の座標は空欄です。 **追跡対象**を選ぶと、その人の手首の軌跡を確認できます。動画ファイルの領域再検出では、別々の人物として検出できた場合に最大3人の姿勢を推定します。
- [**隠れた手**](https://vision.atrn.ai/motion-stage/hands.html?case=2&lang=ja)では、最初は両手が同じ場所にあると推定されました。後の映像で左手がはっきり見える瞬間からさかのぼって解析した結果と比較できます。

物の軌跡は、ステレオ映像から推定した表面と、記録された手の関節位置を使って求めます。接触力は測定していません。お手元の映像やカメラの入力はブラウザー内で処理します。初回は Google からモデルをダウンロードします。

<sub>画面例 · Humanola, Egocentric Sample · エピソード4の抜粋に3Dの軌跡を表示 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [出典、解析方法と再現手順](docs/motion-stage.md)</sub>

## USBプラグをつかみ損ねたとき、指先はどこにあった？

[2回の動きを比べる](https://vision.atrn.ai/retry.html?lang=ja) · [基準時点と測定方法](research/handling/README.md)

![2回分の手首カメラ映像と同じ時点の深度データ](docs/images/usb.ja.jpg)

指を閉じる信号を基準に、指先の中点とプラグの中心を見比べます。1回目は**左に159.5 px**、2回目は**右に10.5 px**ずれています。奥行き表示でも同じ瞬間を確認できます。遠隔操作で再現した実験で、画像上のずれを実際の移動距離には換算できません。

## 動いたのはカメラ、それともポスター？

[広告の外枠を追跡](https://vision.atrn.ai/signs.html?lang=ja&view=track) · [ポスターの切り替わり](https://vision.atrn.ai/signs.html?lang=ja&view=switch&n=180) · [3Dで柱を動かす](https://vision.atrn.ai/signs.html?lang=ja&view=block) · [測定方法と限界](research/signs/README.md)

[![カメラと広告の間に仮想の柱を置いた場合の見え方を元の画像と3Dで比較](docs/images/signs.ja.jpg)](https://vision.atrn.ai/signs.html?lang=ja&view=block)

切り替わりの比較で **0180番** の画像を見てください。内枠の追跡では正解領域との重なりが **58.0%** ですが、外枠で補正すると **94.5%** になります。3Dでは仮想の柱を動かし、どこが隠れるかを確かめられます。画像に写る面積から、広告を見た人数や注目度を測ることはできません。

<sub>広告の映像に追跡結果と仮想の柱を重ねた画面 · [AddArt Billboards](https://huggingface.co/datasets/vogloblinsky/addart-billboards/tree/5ed4324ced2fe163fcf9a11c7b9ffba2e5b982e7) · © Vincent Ogloblinsky · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)</sub>

## 同じ映像で2つのモデルはどこを見た？

**[4つの現場を比較する ↗](https://vision.atrn.ai/watch.html?lang=ja)**　駐車場の映像の6秒時点で、YOLO26s は人物の候補を2件、RT-DETRv4-S は4件検出しました。「次の違い」を押すと、片方のモデルだけが検出した人物を拡大して表示します。どれも予測値です。7.4秒では YOLO26s が消火栓を人物として検出します。過去に調べた4本の映像から、新たに10秒ずつ切り出しました。

駐車場の映像で**最大の差**を押すと、2.2秒の場面に移ります。対応する枠がないのはAが1件、Bが3件の計4件です。**次の違い**で3.4秒に進むと、検出数は同じでも、片方だけに映る検出枠がそれぞれ1件あります。**前の違い**で戻れます。差が最大の場面が複数ある場合は、**最大の差**を押すたびに順に切り替わります。

2.2秒で「領域比較 4 ↗」を押すと、同じ範囲が左右に拡大表示されます。「Aのみ #1」を選んだまま2.0秒、2.2秒、2.4秒と切り替えると、検出数（A/B）は0/0 → 1/0 → 1/1と変わります。固定範囲に中心がある枠を数えており、同一人物かどうかは判定しません。閉じると2.2秒に戻ります。

ローカルサーバーで指定時刻に移動できない場合は、選択中の映像だけをメモリに再読み込みします（最大8 MiB）。カメラを切り替えると再試行を中止し、一時URLを解放します。映像を読み込めないと表示された場合は、ページを再読み込みしてください。

[![駐車場の映像の6秒時点で、両モデルが同じ2人を検出し、RT-DETRv4-S だけがさらに2人を検出しました。その2人を拡大して示しています。](docs/images/watch.ja.jpg)](https://vision.atrn.ai/watch.html?lang=ja)

<sub>MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · [Mikael Maffei / Sounds of Changes · CC BY 3.0](media/SOURCES.ja.md) · [JSON](outputs/watch.json)</sub>

**[1フレーム抜けると何が変わる？](docs/watch.ja.md)** 毎秒1回ずつ追跡データを抜き、エリアを動かして1秒の滞在を探せます。SigLIP 2 で4本の映像を検索したり、3種類の動作で姿勢データを隠したりできます。

[手元の端末と比較する ↗](https://vision.atrn.ai/watch.html?lang=ja#results)　[WASM の測定結果を JSON に保存し、Apple M4 Pro の測定値と端末内で比較できます。](docs/hardware.ja.md)

**この駐車場で1か所だけ拡大するなら、どこを選びますか？** Aetherion Edge Vision は、ブラウザやエッジ機器で映像AIを試せるオープンソースの研究プロジェクトです。15区画から一つ選んで見逃した場所を確かめ、同じ区画で二つの検出器を動かしてみましょう。

[**区画を選ぶ ↗**](https://vision.atrn.ai/transfer.html?lang=ja&camera=G340&choice=tap&region=01)　·　[2モデルを比較](https://vision.atrn.ai/transfer.html?lang=ja&camera=G423&choice=tap&region=08&pair=1#tfPair)　·　[897枚の結果を見る](https://vision.atrn.ai/transfer.html?lang=ja&study=1#tfStudy)　·　[デモ一覧](https://vision.atrn.ai/explore.html?lang=ja)

<a href="https://vision.atrn.ai/transfer.html?lang=ja&amp;camera=G340&amp;choice=tap&amp;region=01">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/transfer/phone.ja.jpg">
    <img src="docs/images/transfer/camera.ja.jpg" alt="G340の10秒の画像。YOLO26sが全体で見逃した正解枠8個のうち、区画01を拡大して5個が一致しました。右側は拡大した画像です。" width="100%">
  </picture>
</a>

**区画01を選んでみてください。** この画像でYOLO26sは全体では正解枠8個をすべて見逃しますが、もう一度拡大して調べると**8個中5個**が一致します。合成した倉庫で拡大位置を学んだモデルが選んだのは区画04で、一致は0個でした。初めは保存したCPUの結果が表示されます。**AIを実行**でブラウザ上で再計算できます。

**ほかの画像ではどうでしょうか。** カメラ3台で撮影した897枚では、小さな正解枠1,074個のうち動きで選ぶと **151個**、学習モデルでは **80個**が一致しました。同じ検出器で学習モデルに切り替えると、17個を新たに捉え、88個を見逃しました。演出した場面で同じ人を繰り返し数えることがあり、正解枠のない人もいます。 [方法と限界](docs/transfer.ja.md) · [集計表](outputs/zoom-transfer.json)

<sub>研究用です。実際の安全判断には使わないでください。 · MEVA KF1 1.0 · Kitware Inc. / IARPA · CC BY 4.0 · [出典と加工内容](media/SOURCES.ja.md)</sub>

<details>
<summary>二つの方法が選んだ区画を比べる</summary>

[![小さな正解枠1,074個のうち動きで選ぶと151個、学習モデルでは80個が一致しました。格子は897枚で各区画を選んだ回数です。](docs/images/transfer/card.ja.jpg)](https://vision.atrn.ai/transfer.html?lang=ja&study=1#tfStudy)

</details>

## つかんだケーブルは腕と一緒に上がった？

[![両方のグリッパーの間でケーブルが落ちた瞬間を実映像と3Dで同期再生](docs/images/industry.ja.jpg)](https://vision.atrn.ai/industry.html?lang=ja&trial=drop&frame=982#stop)

* [ピッキング](https://vision.atrn.ai/industry.html?lang=ja#pick) — 2回ともグリッパーは4 mmまで閉じました。開き直した瞬間と持ち上げた瞬間を見比べると、成功は1回です。
* [仕分けロボット](https://vision.atrn.ai/industry.html?lang=ja#stop) — 6.00秒で右の開きが20 mmのままケーブルが落下します。右手首と正面の映像を照合し、箱に投入できた例と比べてください。
* [箱の前後を比較](https://vision.atrn.ai/industry.html?lang=ja&receiver=0#stop) — ケーブルが1本増えたのに、黒い面積は3.1ポイント減りました。**3 重なり**で色と奥行きが同時に変わった場所を探し、**映像＋3D**でグリッパーが開く瞬間を確認できます。**4 遮り**では腕で箱が隠れるため集計を保留します。
* [通路幅](https://vision.atrn.ai/industry.html?lang=ja#aisle) — 最初のLiDAR計測では中央を通れる幅は115 cmです。ロボットの幅を変え、横にずらした経路が4区間を通れるか確認します。

同じ作業を把持から受け渡しまで追えます。映像の一点を押すと奥行きをmmで表示します。3Dでは実測面と点群も選べます。4台のカメラ、両腕の関節、右手首センサーを同期しました。外装とケーブル形状は推定です。

**解説付き再生**では、手掛かりが見えるカメラに切り替わります。**映像を並べて比較**では、動作のタイミングをそろえ、その瞬間を3Dで確認できます。[25試行の記録](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample)では手首映像の把持候補と成功記録がともに24件でした。試行ごとに見ると、3件の過大計上と3件の見逃しがありました。

学習から除いた4試行の注釈付き4,024時点で作業段階のバランス精度は93.6%でした。落下は1件のため、異常検知の精度は評価できません。実機に指令は送りません。

[倉庫での把持](https://vision.atrn.ai/industry.html?lang=ja&view=record#pick) · [仕分け中の停止](https://vision.atrn.ai/industry.html?lang=ja&view=record#stop) · [条件実験](https://vision.atrn.ai/industry.html?lang=ja&view=sim#pick) · [出典と再現方法](media/industry/README.md)

<sub>[Paddy Data](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · 映像を抜粋・縮小 · [three.js r180 · MIT](three-LICENSE.txt)</sub>

## 一人の歩行者に五つの追跡番号

選んだ4秒間の映像では、同じ歩行者の追跡番号が1秒ごとに変わりました。同じ検出枠から次の位置を予測すると、5回とも同じ番号になりました。オフラインでの実験結果です。ライブデモでは引き続き従来の方式を使っています。

| 追加の6区間 | 直前の枠を使用 | 移動を予測 | 比較できた組数 / 対象の組数 |
|---|---:|---:|---:|
| RT-DETRv4-S | 27/39 | **32/39** | 39/110 |
| YOLO26s | 17/19 | **18/19** | 19/110 |

同じ歩行者に1秒後も同じ番号が付いた回数を示します。両時点で照合できたのは対象の一部です。RT-DETRv4-Sでは、3/5から2/5に下がった区間もありました。同じ演出映像に同じ歩行者が繰り返し登場するため、途中で追跡が途切れなかったか、別の人でも効果があるかは判断できません。

[比較実験](research/overlap_trial.py)は `python -m research.overlap_trial --motion` で実行できます。 [追跡コード](research/motion_link.cjs) · [区間別の集計](research/motion-counts.json)

[5時点の番号の変化を再生](https://vision.atrn.ai/motion.html?lang=ja)

0.2秒の比較で184.4秒と184.6秒を見比べてください。直前の枠と新たな検出枠は重なりません。予測位置では重なりの度合いが0.85、重み付きスコアが0.68となり、基準の0.16を超えます。スライダーで前後の区間を確認できます。図には枠の相対位置と映像内だけで使う一時番号を表示します。

[![185秒で直前の枠に基づく番号は27に変わり、移動予測では14を維持。](docs/images/motion.ja.jpg)](https://vision.atrn.ai/motion.html?lang=ja)

<sub>Malon et al. · [ToCaDa 2.0.0](https://doi.org/10.5281/zenodo.3697806) · CC BY 4.0 · Scenario 2 · F2C24 · 183–187 s · YOLO26s</sub>

## [1分の欠測で増加が減少に見える？](https://vision.atrn.ai/crossings.html?lang=ja)

メルボルン現地時間17時14分までの10分間を前後半に分けると、通過回数は**157回から170回**に増えました。最後の1分間の55回を隠し、欠測をゼロで埋めると、**13回の増加が42回の減少**に変わります。元の値に戻すか、次の逆転例に移動できます。

屋外センサーの1時間分の記録で、10分間の区間を1分ずつずらして調べました。重なり合う51区間のうち25区間で増加が減少に転じました。映像推論とは別の集計実験です。同じ人の再通過を含むため、在室人数や検出精度の評価には使えません。

**棒を選ぶと欠測の位置が変わります。** 最初の画面の実測値は13回の増加です。最初の1分をゼロで埋めると54回の増加、最後の1分なら42回の減少になります。各区間で10か所を1か所ずつ隠したところ、**510通りのうち210通り**で増減が逆転しました。差がゼロの場合は逆転に含めていません。欠測位置の影響を調べたもので、実際の障害発生率を示すものではありません。

**分ごとの内訳**で、どの時刻が増減に影響したかを確認できます。17時9分の通過は25回、17時14分は55回で、差は＋30回です。55回をゼロに置き換えると差は−25回になります。ほかの4組の値は変わらず、全体の誤差は−55回です。街の人通りが変化した理由まではわかりません。

**欠測した1分を復元しなくても増減がわかるでしょうか。** 残る9分の記録だけから判定の境界を求めます。17時14分の通過回数が0〜41回なら減少、42回なら同数、43回以上なら増加です。510通りのうち41通りは、欠測値がゼロ以上であれば方向が変わりませんでした。残る469通りでは判定を確定するために元の記録を確認する必要があります。表示した範囲は欠測値の推定ではありません。

**欠測値の範囲を試す**では、確認できた値だけを入力します。17時14分の通過が少なくとも43回なら、5分間の合計は1回以上増えます。最大41回なら減少します。下限が42回の場合は同数の可能性が残るため、追加の確認が必要です。下限が空欄なら0から、上限が空欄なら上限なしで計算します。43〜55回と入力すると、増加幅は1〜13回に絞られます。時刻を変えると入力値は消えます。元の記録は変更されません。

**確認基準**には、前後5分間の合計の差を絶対値で指定します。欠測分を43〜55回とすると増加幅は1〜13回です。基準が1回なら全ケースが対象、10回なら一部のみが対象となるため元の記録を確認します。14回なら全ケースが基準未満です。基準と同じ値も含め、減少にも適用します。初期値の10回は研究用の例で、安全判断には使えません。

**見逃し**と**追加確認**を押すと、実測とゼロ補完で判定が異なる次の例に移動します。確認基準が10回の場合、欠測を模擬した510通りのうち66通りが確認対象から外れ、138通りが新たに対象となり、306通りは判定が変わりませんでした。例えば31回の増加が4回の減少に変わると、基準を下回ります。重なる区間での判定を比較したもので、実際の事象の件数ではありません。全体の比較に使うのは確認基準だけで、入力した上下限は適用しません。

**欠測した1分を追う**では、初期画面の17時14分を隠したまま確認基準を30回に設定します。終了時刻が17時15分なら＋31回が−24回になり、確認対象から外れます。17時16分には＋12回が−43回になり、新たに確認対象になります。17時24分には欠測が区間から外れ、どちらも＋39回になります。

**優先確認**を押すと、同じ欠測で見逃した区間のうち実測の変化幅が最大の区間に移ります。基準が30回なら17時15分（＋31 → −24）より17時18分（＋42 → −13）を優先します。見逃しがなければ追加確認のうちゼロ補完後の変化幅が最大の区間を選びます。同じ幅なら早い方を優先します。

**復旧待ちとゼロ補完の比較**では、17時14分の記録が5分遅れて届くと仮定します。確認基準が30回なら、ゼロ補完で見逃しが2件、追加確認が3件生じます。実測値を待つと、5区間の判定がそれぞれ5、4、3、2、1分、平均3分遅れます。17時19分の判定からは実測値を使えます。

**ゼロ補完後の復旧**では、実測値の到着で確認の要否が変わる区間だけを表示します。「優先確認」と同じ順序で、見逃しを先に、追加確認を後に点検します。上の5分遅延の例では、復旧1分前の17時18分（−13 → ＋42）が最初の訂正対象です。重複する区間を使った模擬実験です。

**欠測開始時刻の比較**では、毎回1分だけを隠します。遅延5分、基準30回で、全5区間が揃うのは60時点中47時点です。17時18分のゼロ補完では見逃し3件、追加確認2件、17時14分では見逃し2件、追加確認3件です。見逃し、追加確認の多い順に並べ、同数なら早い時刻を優先します。時刻を選ぶと訂正対象を確認できます。実際の障害確率を示すものではありません。

**削減数**では、同じ開始時刻で遅延を10分から5分、または5分から1分に短縮した場合を比較します。確認基準30回で5分遅延の影響が最も大きいのは17時18分です。一方、1分に短縮すると、見逃しは17時20分で3件から0件に減り、17時18分（3件から1件）よりも削減幅が大きくなります。復旧時間の短縮は仮定です。

**区間別判定**では、各終了時刻の確認の要否を実測と照合します。上の17時18分の欠測例では、復旧を1分に短縮しても17時18分は実測の＋42回が−3回となり、見逃しが残ります。17時21分と22分の見逃しは解消します。判定が一致しても増減値が異なる場合があります。

**連続欠測の比較**では、1〜5分の連続欠測をゼロで埋めたときの判定を比較できます。基準を10回とした場合、2分の欠測が片方の5分間に収まると408通り中5通り（1.2%）、境界をまたぐと51通り中9通り（17.6%）が確認対象から外れました。分母は元々対象外だった場合も含む各行の試行数です。1時間分の記録で区間をずらしながら行った模擬試験の結果です。

[![境界をまたぐ2分の欠測51通りで見逃し9件、追加確認7件](docs/images/crossings.ja.jpg)](https://vision.atrn.ai/crossings.html?lang=ja)

<sub>[City of Melbourne · Pedestrian Counting System – Past Hour (counts per minute)](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-past-hour-counts-per-minute/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · 2026-12-21 · 地点3・毎分の双方向の合計を時刻順に整理・欠測を模擬 · [JSON](outputs/crossings.json) · [`node --test crossings.test.mjs`](crossings.test.mjs)</sub>

## 合成した倉庫でも試す

**パレットの向こうにいる4人が見えますか？** 合成した倉庫の映像から1区画を選び、画面全体と拡大した部分に同じ人物検出モデルをかけてみてください。

[**この場面で試す ↗**](https://vision.atrn.ai/zoom.html?lang=ja)　·　[手元のファイルを使う](https://vision.atrn.ai/zoom.html?lang=ja&view=local&input=file)　·　[デモ一覧](https://vision.atrn.ai/explore.html?lang=ja)

<a href="https://vision.atrn.ai/zoom.html?lang=ja">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/zoom/phone.ja.jpg">
    <img src="docs/images/zoom/scene.ja.jpg" alt="合成した倉庫で RF-DETR Seg Nano の検出が正解枠と一致したのは全体で3件。区画04を拡大すると7件に増え、新たに見つかった4人に輪郭が付きます。" width="100%">
  </picture>
</a>

カメラ03の2.50秒地点で、正解枠19件のうち**全体で一致したのは3件、区画04を拡大すると7件**でした。結果を見て選んだ一例です。別の区画を選んだり、見逃した位置を表示したりできます。**AIを実行**を押すと、保存済みの結果に代わって、このブラウザでの推論結果が表示されます。

<sub>RF-DETR Seg Nano · NVIDIA Physical AI Smart Spaces · 020/021 · CC BY 4.0 · [手順・出典・モデルの検証](docs/zoom.ja.md) · [動きから区画を選ぶ](https://vision.atrn.ai/zoom.html?lang=ja&cam=16&frame=225&policy=residual&motion=1)</sub>

**76の視点で1区画ずつ拡大。** 上の例とは別の合成映像4組を調べました。YOLO26sで検出済みの枠の外にある動きを追うと、小さな正解枠2,872個のうち両方の画像で検出できたのは **0個** でした。区画を無作為に選ぶと平均 **1.73個** です。動きを追った場合は両方で検出した割合が **0.06ポイント** 低く、正解枠と一致しない予測は全サイズで画像100枚当たり **2.09個** 多くなりました。 [**8方式を比較**](https://vision.atrn.ai/zoom.html?lang=ja&study=1#zStudy) · [80条件を再集計](https://vision.atrn.ai/zoom.html?lang=ja&study=1&detail=verify#zStudy) · [集計データ](outputs/zoom-results.json)

<details>
<summary>組ごとの結果と処理時間を確認</summary>

[![両方で一致した枠の数と、区画を変えて新たに検出または見逃した数](docs/images/zoom/study.ja.jpg)](https://vision.atrn.ai/zoom.html?lang=ja&study=1#zStudy)

[CPUでの2回の測定と方法](docs/zoom.ja.md)

</details>

**拡大する位置を学習させたら？** 合成映像で1区画だけ追加しました。YOLO26sが両方の画像で検出した小さな正解枠は、動きで選ぶと **0個**、別の場面で学習したモデルに選ばせると **2,872個中11個（0.38%）** でした。RF-DETR Seg Nanoは新たに4個を検出し、4個を見逃したため、合計は **5個** のままでした。 YOLO26sの一致数は48〜95ピクセルで30個増え、96ピクセル以上で27個減りました。

[**学習モデルで区画を選択**](https://vision.atrn.ai/selector.html?lang=ja) · [RF-DETRの見逃し](https://vision.atrn.ai/selector.html?lang=ja&detector=rf&filter=loss#slStudy) · [端末で実行](https://vision.atrn.ai/zoom.html?lang=ja&policy=learned&model=1&refs=1) · [方法と係数](docs/selector.ja.md)

<details>

<summary>選んだ位置と見逃した枠を見る</summary>

<a href="https://vision.atrn.ai/selector.html?lang=ja">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/selector/mobile.ja.jpg">
    <img src="docs/images/selector/compare.ja.jpg" alt="合成倉庫で学習モデルと動きの規則が一致または見逃した小さな正解枠" width="100%">
  </picture>
</a>

YOLO26sでは位置だけを学習すると小さな正解枠 **2個** 、動きと枠数だけで学習すると **8個** が両方で一致しました。すべての手掛かりを使うモデルは **2,280枚中2,066枚** で動きの規則と違う区画を選びました。AとBで同じ場所を選んだのは **1,140組中769組** です。画角が似ていると、固定の区画を選ぶだけでも有利になる場合があります。動きの効果を考える際は各組の結果も確認してください。

[データと係数](outputs/zoom-selector.json)

</details>

> **研究・教育用の公開版です。実際の安全判断や緊急通報には使用しないでください。**

<details>
<summary>実際の工事現場の写真でも試す</summary>

**赤い服の作業員を見つけられますか。** 工事現場の写真で人物を検出し、同じ作業員を拡大して、検出枠のまとめ方による違いを確かめます。Aetherion Edge Vision はブラウザとエッジ端末で映像AIを試せるオープンソースの研究プロジェクトです。

[**この場面で試す ↗**](https://vision.atrn.ai/tiles.html?view=local&still=s09-3&lang=ja)　·　[デモを探す](https://vision.atrn.ai/explore.html?lang=ja)

<a href="https://vision.atrn.ai/tiles.html?view=local&amp;still=s09-3&amp;lang=ja">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/clocks/worker-phone.ja.jpg">
    <img src="docs/images/clocks/inference.ja.jpg" alt="ChromeでYOLO26sを実行した画面。現場全体と、同じ作業員を拡大したNMSとSCAHI F2の出力。" width="100%">
  </picture>
</a>

**この画像を解析** を選びます。1つのモデルで写真全体と一部が重なる4枚の部分画像を解析します。枠を選ぶと、もう一方で最も重なる候補が分かります。この写真には正解枠がないため、**枠の数から実際の人数は判断できません。**

<sub>Chrome · YOLO26s · WebGPU + WASM · Arman Keresh · IITU v1 · CC BY 4.0 · [抜粋・拡大・検出枠を追加](docs/clocks.ja.md) · [時刻の比較](https://vision.atrn.ai/clocks.html?view=read&sample=S09&step=4&lang=ja)</sub>

</details>

**4画素ずらしても同じ姿勢が得られるか。** 工事現場を遠くから撮影した250コマで、一つの姿勢が3方向以上で一致したコマを数えました。全景の対象範囲では両モデルとも0コマ。中央を3倍に拡大すると **YOLO11nで39コマ、YOLO26nで8コマ** でした。一致していても推定が誤っている可能性はあります。[保存結果を見る](https://vision.atrn.ai/browser.html?study=crop&frame=101&metric=repeat&lang=ja) · [拡大して実行](https://vision.atrn.ai/browser.html?model=multi&clip=slab&pair=1&panes=both&zoom=3&at=4.071&inspect=1&lang=ja) · [手順と集計](docs/camera-lab.ja.md)

## どちらも3件。場所も同じ？

合成倉庫の同じ時点を二通りに描画しました。YOLO11nは両方で3件ずつ検出しましたが、**同じ正解枠に対応したのは2件**です。棚の横の作業員を拡大し、しきい値を0.35から0.15に下げて違いを確かめてください。

<a href="https://vision.atrn.ai/warehouse.html?lang=ja&amp;cam=16&amp;frame=225&amp;model=vehicle&amp;box=2">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/warehouse/phone.ja.jpg">
    <img src="docs/images/warehouse/pair.ja.jpg" alt="合成倉庫のカメラ16。同じ場所のスコアは一方で0.206、もう一方で0.500です。" width="100%">
  </picture>
</a>

[**ブラウザで比較 ↗**](https://vision.atrn.ai/warehouse.html?lang=ja&cam=16&frame=225&model=vehicle&box=2)　·　[全16視点の結果](https://vision.atrn.ai/warehouse.html?lang=ja&chart=scale#whStudy)　·　[手順と限界](docs/warehouse.ja.md)

合成倉庫は1か所です。正解枠7,754個には同じ作業員が繰り返し登場します。計算済みの結果を見たり、YOLOの3モデルを端末で実行したりできます。RT-DETRv4-Sの実行には別途変換したモデルが必要です。

<sub>Chrome · NVIDIA Physical AI Smart Spaces · MTMC_Tracking_2026 · CC BY 4.0 · [020 / 021](media/SOURCES.ja.md)</sub>

## 公開映像や手元の動画で試す

公開デモはインストール不要です。[手元のファイル](https://vision.atrn.ai/explore.html?lang=ja&input=file&mode=run)や[ウェブカメラ](https://vision.atrn.ai/explore.html?lang=ja&input=camera&mode=run)で使えるデモを探し、入力を選んで実行します。初回はモデルの重みと実行環境の取得が必要な場合があります。画面表示と検索は日本語・英語・韓国語に対応しています。

**[何度ずらしても同じ位置に出る関節は、正しいのか](https://vision.atrn.ai/browser.html?study=torso&detail=1&lang=ja)** · 3種類の姿勢推定モデル<br>
境界線を奥の乗客に重ね、RF-DETR Keypoint Previewと2種類のYOLOを見比べます。写真296枚で採用件数をそろえると、5回推論する方法がスコア順の選び方を上回るという明確な結果は得られませんでした。 [検証グラフ](https://vision.atrn.ai/browser.html?study=torso&panel=labels&lang=ja) · [操作方法と判定基準](docs/pose-check.ja.md) · [集計結果](outputs/torso-check.json)

**[同じ駅の写真で、姿勢の候補が9件から11件に変わるのはなぜ？](https://vision.atrn.ai/browser.html?study=torso&panel=pixels&lang=ja)** · ブラウザ推論<br>
境界線を動かすと、目ではわかりにくい色の違いが浮かび上がります。両方の画像でRF-DETRを実行し、片方だけに出た候補を見比べてください。同じ端末で、Chromeは9件と11件、WebKitはどちらも9件でした。[296枚の集計](https://vision.atrn.ai/browser.html?study=torso&panel=pixels&lang=ja#pxStudy) · [検証手順](docs/pixels.ja.md)

**[駅の同じ人物で姿勢推定を比較](https://vision.atrn.ai/browser.html?model=multi&clip=hall&at=2.8&pair=1&line=59&lang=ja)** · ブラウザ推論<br>
同じコマをYOLO11nとYOLO26nで解析し、境界線を動かすか **2画面** に切り替えます。手元の映像を隠すには **骨格のみ** を選びます。

**[ドライアイスの霧を煙と見分けられる？](https://vision.atrn.ai/plume.html?view=indoor&lang=ja&take=R15&models=1)** · ブラウザー推論とセンサー記録<br>
**AIで比較**を押し、同じフレームで1倍と2倍を切り替えてください。[センサー記録が途切れても炎が見えている場面](https://vision.atrn.ai/plume.html?view=indoor&lang=ja&take=R22&frame=275)もあります。[実験33回の結果と限界](docs/indoor.ja.md)

**[駐車場の車両火災](https://vision.atrn.ai/plume.html?view=local&task=smoke&lang=ja)** · ブラウザ推論<br>
煙を検出する2つのモデルを実行し、同じフレームのスコアを比べます。

**[遠くのヘルメット](https://vision.atrn.ai/focus.html?sample=bridge&at=9&slot=1&lang=ja)** · 結果を再生<br>
橋の作業員を1人選び、全画面と切り出しを比べます。[端末で実行](https://vision.atrn.ai/focus.html?lang=ja&sample=road&slot=4)

**[演技による転倒](https://vision.atrn.ai/fall-review.html?clip=backward&frame=76&mode=pose&lang=ja)** · 結果を再生<br>
元映像を読み込まず、骨格だけで最初の検出時刻を比べます。[観測を間引く](https://vision.atrn.ai/dropouts.html?lang=ja&clip=forward&tick=20)

**[すれ違う歩行者](https://vision.atrn.ai/field.html?clip=hall&lang=ja)** · 結果を再生<br>
通路ですれ違う人の軌跡を確認します。[遮蔽を加えて比較](https://vision.atrn.ai/bands.html?lang=ja&cam=24&rate=3&mask=1#paired) · [長い間隔を移動](https://vision.atrn.ai/bands.html?lang=ja&study=elapsed&cam=24&pace=early&mask=1&step=3) ([研究ノート](docs/elapsed.ja.md))

**[2台のカメラに映る車](https://vision.atrn.ai/offsets.html?view=pair&at=36.0&clock=filename&lang=ja)** · ブラウザ推論<br>
再生位置をそろえて、両方の画面で車両を検出します。

**[4画面の監視](https://vision.atrn.ai/dispatch.html?clip=inspect&view=monitor&lang=ja)** · ブラウザ推論<br>
推論を開始し、イベントを選んで該当フレームを確認します。[4つの事例の再生](https://vision.atrn.ai/dispatch.html?lang=ja&clip=inspect)にモデルの取得は不要です。

<a href="https://vision.atrn.ai/browser.html?study=torso&amp;detail=1&amp;lang=ja">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/pose-check/phone.ja.jpg">
    <img src="docs/images/pose-check/live.ja.jpg" alt="Chromeで駅の奥を拡大。大画面はその場で実行した結果、スマートフォン表示は保存した骨格です。" width="100%">
  </picture>
</a>

<sub>Chrome · 大画面はWebGPU + WASMで実行 · スマートフォン表示はWASMの保存結果 · Slleong · Kwasa Damansara Station 2 · CC0 · [音声なしの抜粋・推定結果を表示](media/SOURCES.ja.md) · [画面の使い方](docs/explore.ja.md)</sub>

## ブラウザで2つのモデルを比べる仕組み

[比較画面](https://vision.atrn.ai/?lang=ja&clip=mdina&frame=20)で **両モデルを実行** を選びます。2つのWeb Workerに同じフレームを渡し、両方の結果がそろってから画面を更新します。初期設定ではONNX Runtime WebとWASMを使います。実験によってはWebGPUを優先し、利用できない場合にWASMで実行できます。

<a href="https://vision.atrn.ai/?clip=mdina&amp;frame=20&amp;lang=ja">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/pipeline-narrow.ja.svg">
    <img src="docs/images/guide/pipeline.ja.svg" alt="同一フレームを別々のワーカーでYOLO11nとYOLO26nに渡し、両方の完了後に比較画面を更新します。" width="100%">
  </picture>
</a>

ファイルとカメラの映像はサーバーに送らず、タブ内で処理します。4画面の監視ではイベント画像を最大40枚までメモリに保持できます。メタデータのみの保存に切り替えると既存の画像が消去され、新しい画像も保存しません。解析の許可がある映像だけを使用してください。

## 1台のトラックを10フレームで比較

5.60秒の[フレーム112](https://vision.atrn.ai/evidence.html?lang=ja&frame=112)を開きます。両方のモデルがトラックを検出しました。YOLO26nの枠と手作業で付けた正解枠の重なり（IoU）は、小数第4位までで **0.4998** です。基準を **0.50から0.49へ** 下げると、枠は動かないまま正解になります。

<a href="https://vision.atrn.ai/evidence.html?frame=112&amp;lang=ja">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/frames-narrow.ja.svg">
    <img src="docs/images/guide/frames.ja.svg" alt="IoU 0.50以上はYOLO11nで10フレーム、YOLO26nで7フレーム。結果が違うのはフレーム48、112、144です。" width="100%">
  </picture>
</a>

IoU 0.50以上で数えると、YOLO11nは **10/10**、YOLO26nは **7/10** でした。すべて同じ車両の観測であり、別の道路での優劣までは分かりません。

[**検出枠を見る ↗**](https://vision.atrn.ai/evidence.html?frame=112&lang=ja)　·　[手作業の正解枠](outputs/truck-reference.json)　·　Ds02006 · NewAsphaltToleBi · [Public domain](media/SOURCES.ja.md)

## 結果はどの条件で変わるか

<a href="https://vision.atrn.ai/evidence.html?condition=jpeg&amp;lang=ja#quality">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/compression-narrow.ja.svg">
    <img src="docs/images/guide/compression.ja.svg" alt="JPEG品質30で再圧縮すると、小さな人物の正検出数はYOLO26sで284件から145件に、RT-DETRv4-Sで259件から170件に減り、順位が入れ替わりました。" width="100%">
  </picture>
</a>

**[小さく写る人物](docs/detector-trial.ja.md)**<br>
元画像で小さな人物と正しく照合できた件数は、YOLO26sとRT-DETRv4-Sの順に **284件、259件**。JPEG品質30で再圧縮すると **145件、170件** でした。 COCOの300枚でしきい値を0.35と0.51に決め、別の300枚で評価しました。圧縮後も同じ評価画像を使っています。

**[ヘルメット未着用](docs/focus.ja.md)**<br>
写真200枚の未着用ラベル179件のうち、YOLO26s PPEは全画面で **30件**、人物ごとの切り出しで **56件** を捉えました。 切り出しても **123件** を見逃しました。既知データを使った予備実験です。ヘルメットの枠が出ないだけで未着用とは判断できません。

**[炎の検出](docs/plume.ja.md)**<br>
FIRESENSEで炎のある **11本すべて** にFlame 640とFire Viewer YOLO26s 928が反応しました。炎のない16本では、それぞれ **15本と2本** に反応しました。 毎秒5回、最大3時点のうち2回で0.25以上になれば1本と集計しました。このラベルから検出の遅れは測れません。

**[30組すべて同点でも平均が上がる理由](docs/indoor-windows.ja.md)**<br>
各実験の冒頭175秒に絞り、0.25未満の映像スコアを0にすると、8月10日の30組がすべて同点になりました。同点を0.5点と数えるため、2日分の平均は**68.3%から75.0%**に上がりました。 [画面で試す](https://vision.atrn.ai/plume.html?view=indoor&lang=ja&rank=C&precision=cut#iwChart)

**[演技による転倒](docs/fall-review.ja.md)**<br>
同じ骨格を使った後方転倒の例では、時系列のルールが **3.80秒**、単一フレームのルールが **4.20秒** で初めて反応しました。 演技による1例の動画内時刻です。検出の遅れを測るには転倒の開始時刻を定義する必要があります。

**[誤検出は減り、転倒の見逃しは増えました](docs/fall-transfer.ja.md)**<br>
室内映像87本からYOLO11n-poseで毎秒5回抽出した同じ姿勢データを使いました。直前の動きも考慮すると、日常動作69本の誤検出は**40本から11本**に、演じた転倒18本の検出は**13本から5本**に減りました。保留は1本から6本に増えました。映像単位で比較した小規模な外部評価です。 [判定の変化をたどる](https://vision.atrn.ai/fall-transfer.html?lang=ja)

**実験結果のファイル**　[JPEG](outputs/detector-stress.json)　·　[PPE](outputs/focus-study.json)　·　[FIRESENSE](outputs/plume.json)　·　[姿勢の信号](outputs/alert-playback.json)

[研究ノート](https://vision.atrn.ai/findings.ja.html)　·　[PDF](docs/research/Edge-Vision-Study-JA.pdf)　·　[転倒の研究](https://vision.atrn.ai/fall-study.ja.html)　·　[PDF](docs/research/Fall-Study-JA.pdf)

## テーマ別の実験ガイド

| 実験ガイド | ブラウザで開く |
| --- | --- |
| [遠くのカメラで見えるもの](docs/walkthrough/views.ja.md) | [カメラの時刻を比較](https://vision.atrn.ai/offsets.html?view=pair&clock=filename&at=36.0&lang=ja) |
| [モデルを実行して検出結果を確認する](docs/walkthrough/browser.ja.md) | [区間の記録](https://vision.atrn.ai/annotation.html?clip=paver&tick=8&lang=ja#anWorkspace) |
| [転倒の検出時刻と区間](docs/walkthrough/falls.ja.md) | [フレームを間引く](https://vision.atrn.ai/dropouts.html?clip=forward&tick=20&lang=ja) |
| [映像の途切れや視点の違いと人物追跡](docs/walkthrough/tracking.ja.md) | [追跡器6種を比較](https://vision.atrn.ai/tracker.html?view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180&lang=ja) |
| [4つの映像の更新間隔を測る](docs/walkthrough/channels.ja.md) | [30分間の記録を確認](https://vision.atrn.ai/timing.html?longRun=2&longMinute=1&longMeasure=shown&lang=ja#worker-minutes) |
| [入力条件を変えて検出器を比べる](docs/walkthrough/detectors.ja.md) | [圧縮条件を切り替える](https://vision.atrn.ai/evidence.html?condition=jpeg&lang=ja#quality) |
| [ローカル実行、検証、配布ファイルの作成](docs/walkthrough/local.ja.md) | [端末で測定](https://vision.atrn.ai/devices.html?lang=ja) |

**端末の遅延測定**は公開画像3枚を繰り返し使用します。各モデル12回では順位法のP95は最大値と一致します。120回を選ぶとP95（昇順の114番目）と遅い方の6回の平均を別々に表示します。比較画面で120回の測定ファイルを開くと、12回の参考値は非表示になります。

[画面の移動とショートカット](docs/explore.ja.md)　·　[複数人を追跡](https://vision.atrn.ai/browser.html?model=multi&lang=ja)　·　[被験者の分割とイベント単位の評価](research/validation-protocol.ja.md)　·　[実験ノート](docs/notebook.ja.md)

## ローカルで動かす

[機器と導入手順](docs/hardware.ja.md)

リポジトリを取得し、ルートディレクトリでPython 3.9以降を使って実行します。

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[ローカルのデモ一覧](http://127.0.0.1:8787/explore.html?lang=ja)を開きます。オフラインで使う場合は接続を切る前に[モデルの取得と検証](docs/hardware.ja.md)を行います。公開版のJPEG実験は保存済みの結果を表示します。RT-DETRv4-Sを実行する場合は[手元で重みを変換](docs/detector-trial.ja.md)してください。

## コード・映像・重みの利用条件

- **独自のコードと図表** には [Apache-2.0](LICENSE) を適用しています。
- **映像とアノテーション** の利用条件は資料ごとに異なります。再利用の前に[出典と編集内容](media/SOURCES.ja.md)と[データ一覧](research/data-manifest.ja.md)をご確認ください。演技、合成、複数の映像を組み合わせた例にはその旨を示しています。
- **外部モデル** にはそれぞれのライセンスが適用されます。外部モデルの重みは含めていません。独自に学習した[区画選択の係数](outputs/zoom-weights.json)はApache-2.0で同梱します。[ブラウザ用モデルの出典とハッシュ](browser-models.json)、[炎・煙モデルの一覧](outputs/plume-assets.json)から、配布元の利用条件と再配布条件をご確認ください。

**Aetherion Co., Ltd.**　[公式サイト](https://atrn.ai/)　·　[YouTube](https://www.youtube.com/@aetherion-dt)
