# Aetherion Edge Vision

[English](README.md)　·　[한국어](README.ko.md)　·　**日本語**

**同じトラックを検出したのに、なぜ片方だけが正解になるのでしょうか。** 1コマずつ検出枠を見比べたり、手元の動画でモデルを動かしたり、4つの映像から気になる場面を探したりできます。エテリオンが研究・教育向けに公開している画像認識の実験環境です。

[**ウェブデモを開く ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=ja)　/　[サンプル映像40本](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja)　/　[4チャンネル監視](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=ja)　/　[機材とセットアップ](docs/hardware.ja.md)　/　[実験ノート](docs/notebook.ja.md)

**研究概要**　[JPEG再圧縮で人物の検出数はどう変わる？](https://aetherion-dt.github.io/aetherion-edge-vision/findings.ja.html)　·　[PDFをダウンロード](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Edge-Vision-Study-JA.pdf)　·　[実験方法とデータ](docs/detector-trial.ja.md)

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/guide/mobile.ja.jpg">
  <img src="docs/images/guide/frame.ja.jpg" alt="フレーム番号112のダンプトラック。白い正解枠に対する2つの検出枠のIoUは0.8844と0.4998。">
</picture>

*映像の5.60秒地点です。オレンジ色の枠にはトラックの後ろの機械も入っているため、人が付けた正解枠との重なりの割合が小さくなります。* [Ds02006 · パブリックドメイン · 抜粋、検出枠を追加](media/SOURCES.ja.md#guide-visuals)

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

## 遠くの被写体が見えにくくなるのはどんなとき？

[倉庫、鉄道の作業現場、空港の通路、駐車場を並べて表示](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=distance&lang=ja)し、**AI 開始**を押します。柱の陰から再び現れる作業員に注目してください。駐車場では日陰と日なたで車の見え方を比べてみましょう。空港では移動しながら、駐車場ではドローンを上空の一点にとどめて撮影しています。各映像は8秒ごとに繰り返します。 [1本ずつ見る](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ja)

[![荷物で一部が隠れた作業員、鉄道の作業現場、空港の動く歩道、上空から見た駐車場を並べたライブラリ画面](docs/images/cadence/distance.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ja)

*4本の映像から切り出したフレームを縮小して表示した実際のライブラリ画面。* [domdomegg · ŠJů, Wikimedia Commons · Frank Vincentz · Lukas Sevcik · CC BY-SA 4.0](media/SOURCES.ja.md#distance)

## 映像は流れているのに、姿勢のスコアが消えるのはなぜ？

[処理間隔の実験](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=ja)で **AI 開始** を押します。チャンネル4を見ながら、**処理順** を **順送り** から **姿勢優先** または **間隔を自動調整** に切り替えてください。解析画面は更新後3.5秒まで最新と表示されますが、映像上で姿勢データの間隔が0.55秒を超えると、時系列データを蓄え直します。直近60回の記録では、TCN 16が新たに計算したスコアと前回の値の再表示を区別しています。処理順を変えると集計がリセットされます。

映像は等速で再生し、ブラウザーで推論します。更新頻度が上がると動きを捉える機会が増えます。動作を正しく判定できたかどうかは別途検証します。[計測計画](research/cadence-plan.json)

**どこで撮影した映像でしょうか。** [工事現場の映像の出典](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=ja)を開くと、同じ映像から切り出した2本と、同じ現場で撮影した別の3本が確認できます。データを分割する際は、この5本をまとめて扱います。[公開クリップ40本の利用履歴](research/data-manifest.ja.md)には、元ファイル36本と関連する映像をまとめた30グループを記録しました。いずれも確認済みのため、初めて見る現場での評価からは除外します。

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

## ローカルで実行する

リポジトリを取得し、ルートで以下のコマンドを実行します。Python 3.9以上が必要です。公開デモのバージョンが異なる場合も、下のローカルリンクで手元のコードの動作を確認できます。

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[フレーム番号112](http://127.0.0.1:8787/evidence.html?frame=112&lang=ja) · [再現率と誤検出](http://127.0.0.1:8787/evidence.html?lang=ja#holdout) · [JPEG再圧縮](http://127.0.0.1:8787/evidence.html?lang=ja&condition=jpeg#quality)

- **オフラインで使う**　[機材とセットアップ](docs/hardware.ja.md)を参考に、利用するプロファイルのファイルをあらかじめダウンロードし、キャッシュを検証します。
- **RT-DETRv4-Sを動かす**　通常版では研究の集計結果を表示します。実際に推論するには[実験手順](docs/detector-trial.ja.md)に従い、公式チェックポイントを変換して `study` プロファイルを起動してください。外部モデルの重みはリポジトリに含まれません。
- **検証する**　`python3 -m unittest test_home test_detector_evidence test_offline` と `python3 research/render_guide.py --check` で正解枠、集計値、配信対象とグラフを確認できます。[ブラウザーテスト](research/check-evidence.cjs) · [撮影用スクリプト](research/capture-guide.cjs)

## プライバシーと利用条件

比較画面では画像を端末内で処理し、サーバーへの映像送信や録画は行いません。音声も取得しません。タブが非表示になるとカメラを停止します。監視画面ではイベント画像をメモリ上に最大40枚保持します。メタデータだけを残す設定に切り替えると、保存済みの画像も消去します。利用許可のある映像を使ってください。合成映像は明示し、独立した現場の観測には数えません。

- [コードと独自のグラフ · Apache-2.0](LICENSE) · [映像の出典・利用条件・変更点](media/SOURCES.ja.md) · [ブラウザーモデルの出典とハッシュ](browser-models.json)。外部の映像とモデルの重みにはそれぞれの利用条件が適用されます。
- [データ一覧](research/data-manifest.ja.md) · [被験者ごとの分割とイベント評価](research/validation-protocol.ja.md) · [転倒の予備実験](outputs/GMDCSA24-PILOT.ja.md) · [実験ノート全文](docs/notebook.ja.md)

**Aetherion Co., Ltd.**　[公式サイト](https://atrn.ai/) · [YouTube](https://www.youtube.com/@aetherion-dt)
