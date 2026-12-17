# モデルを実行して検出結果を確認する

[English](browser.md) · [한국어](browser.ko.md) · **日本語**

[← プロジェクト概要](../../README.ja.md)　·　[デモを探す ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)　·　デモガイド 2 / 7

研究用に公開した例です。実際の安全判断には使用しないでください。コマンドはリポジトリのルートで実行します。

## 同じ人物を2画面で比較する

[姿勢推定モデルを二つ実行](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=ja)　**2画面** を選ぶと、同じ時刻の推定結果を並べて確認できます。**骨格のみ** で元の映像を隠せます。手元の映像の接続を切るときは四角い終了ボタンを押します。

[画像をずらしても同じ姿勢になるか](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=ja)　遠くから撮影した工事現場の計算済みの結果を見て、数が変わるコマを選びます。その場で両モデルを実行できます。

[使い方・集計・限界](../camera-lab.ja.md)

## 同じトラックを囲む二つの枠

<picture>
  <source media="(max-width: 600px)" srcset="../images/guide/mobile.ja.jpg">
  <img src="../images/guide/frame.ja.jpg" alt="フレーム番号112のダンプトラック。白い正解枠に対する2つの検出枠のIoUは0.8844と0.4998。">
</picture>

*映像の5.60秒地点です。オレンジ色の枠にはトラックの後ろの機械も入っているため、人が付けた正解枠との重なりの割合が小さくなります。* [Ds02006 · パブリックドメイン · 抜粋、検出枠を追加](../../media/SOURCES.ja.md#guide-visuals)

## 事象の始まりをどこに置きますか

[**公開映像に区間を記録する ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=windsor)　·　[舗装作業を0.40秒から見る](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=paver&tick=8&reveal=1#anWorkspace)　·　[結果と非公開映像の確認手順](../annotation.ja.md)

画面で確認できる区間を記録してから、計算済みの二つの信号を重ねてみてください。舗装作業の映像でヘルメットの信号が出たのは **40回中8回と0回** でした。拡大画面で17 × 17ピクセルの枠を確かめてください。回数だけではどちらが正しいかは分かりません。現場映像の確認には、予測を伏せて担当者の端末で元映像を照合する別のフォームを使います。

[![駐車場の火災を2.80秒で止めて二つの予測を拡大したChrome画面。Marius Nilsen、CC BY 3.0。](../images/annotation/scene.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=windsor&tick=56&reveal=1#anWorkspace)

## 30秒で判定の違いを確かめる

1. 比較画面で **「検出枠がずれる理由を見る」** を開きます。映像内の凡例を押すと、白い正解枠と各モデルの検出枠を個別に表示できます。
2. **重なりのしきい値** を0.50から0.49に下げます。フレーム番号112のYOLO26nのIoUは0.4998です。枠の位置は同じでも判定が変わります。
3. **「初期化」** を押し、**「判定が分かれた次のコマへ」** でフレーム番号48、112、144を見比べます。**「リンクをコピー」** で公開サンプルの位置、しきい値、枠の表示状態を共有できます。

![同じトラックを0.8秒間隔で10回比較。YOLO11nは10回、YOLO26nは7回、正解枠と一致。](../images/guide/frames.ja.svg)

1台のトラックを10回観察した例です。ほかの車両の誤検出は評価に含めていません。判定には、丸める前のIoU（2つの枠の共通部分の面積を和集合の面積で割った値）を使います。[正解枠](../../outputs/truck-reference.json) · [検出結果](../../outputs/home-compare.json) · [スマートフォンの画面](../images/guide/mobile.ja.jpg)

## 手元の端末でモデルを動かす

![ブラウザーが同じフレームを2つのワーカーに渡し、両方の処理が終わってから比較画面を更新する仕組み](../images/guide/pipeline.ja.svg)

| 試したいこと | 開く画面 | 操作と見どころ |
|---|---|---|
| 検出枠のずれを見る | [モデル比較](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=ja) | 境界線を動かします。**「次の差分へ」** を押すと検出数が異なる場面に移ります。検出数が多い方に誤検出が含まれることもあります。 |
| 動画やカメラを使う | [モデル比較](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ja) | モデルの組み合わせと対象（人物・車両）を選び、**「動画を選択」** または **「カメラを起動」** を押します。 |
| 炎・ヘルメット・姿勢を調べる | [ブラウザーで推論](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=ja) | 調べたい項目を選び、サンプル映像で試します。候補が出た時点の映像を確認してください。 |
| 遮蔽やフレームレート低下の影響を見る | [姿勢の再生](https://aetherion-dt.github.io/aetherion-edge-vision/replay.html?lang=ja) | 同じ関節座標から、1コマごとの判定と時系列の判定を比較します。判定が保留された区間にも注目してください。 |
| 処理時間を測る | [端末テスト](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html?lang=ja) | カメラを使わずに処理時間を測定し、個々の測定値をJSONで保存できます。 |

**「事前解析」** では、既定の2モデルの保存済み結果を表示します。**「両モデルを実行」** を押すと、選んだ2モデルがブラウザーで同じフレームを処理します。初回はモデルと実行ファイルをダウンロードします。表示される処理時間はワーカーごとの測定値です。映像の再生速度とは異なります。[比較画面のキャプチャ](../images/guide/compare.ja.jpg)

## 4チャンネルのイベントを確認する

[遠方の火災の例](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=ja)で **「AI 開始」** を押します。**「チャンネルの状態」** で各映像の更新状況と遅延を確認してください。種類別の件数を押すと一覧を絞り込めます。イベントを開いて確認済み・誤報・判断保留のいずれかを記録し、停止前にCSVまたはJSONで保存します。

![車両火災、夜間の建物火災、倉庫の煙、建物の間に見える炎をブラウザーで解析し、右にイベントを表示する4チャンネル監視画面](../images/guide/monitor.ja.jpg)

*4本の公開映像をブラウザーで順番に解析しています。各映像の時間軸は独立しています。* [Marius Nilsen · Media News · Huangdan2060 · Local Black Biz · CC BY 3.0 · 抜粋、検出枠を追加](../../media/SOURCES.ja.md#guide-visuals)

炎・煙・ヘルメット未着用・転倒の表示は、人が映像を確認するための候補です。煙のモデルは明るさの変化にも反応します。この研究用デモを緊急時の警報や個人に対する判断の根拠にしないでください。

上の画面とは別に、1台のMacで公開映像4本を等速で35分間再生しました。表示の更新は計11,986回、各チャンネルで毎秒1.426–1.428回でした。更新間隔が1秒を超えたのは4チャンネルで計11回、最長は1.58秒でした。更新の合間に短い出来事を見逃す可能性があります。[測定値](../../outputs/four-streams.json) · [方法と限界](../detector-trial.ja.md)

## ウェブカメラなしで映像の中断と復帰を試す

[![合成したテストパターンに対してYOLO11nで推論を実行。直近12秒の映像とAIの更新を2段で比較できます。](../images/camera-check/live.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ja)

合成したテスト映像を使い、**端末上でYOLO11nを実行します。** カメラへのアクセス許可は不要です。**AIを開始 → 入力を一時停止 → 入力を再開**の順に押し、上下の段で更新が止まる様子を確認してください。再開から最初の結果までの時間には、処理待ちと推論が含まれます。 実機の信頼性や検出精度は別途検証が必要です。

[**動作を確認する**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ja) · [カメラや動画を接続する](../camera-check.ja.md)

---

[← 遠くのカメラで見えるもの](views.ja.md)　·　[転倒の検出時刻と区間 →](falls.ja.md)
