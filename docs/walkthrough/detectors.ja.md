# 入力条件を変えて検出器を比べる

[English](detectors.md) · [한국어](detectors.ko.md) · **日本語**

[← プロジェクト概要](../../README.ja.md)　·　[デモを探す ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)　·　デモガイド 6 / 7

研究用に公開した例です。実際の安全判断には使用しないでください。コマンドはリポジトリのルートで実行します。

## 拡大する場所は学習できる？

[**2つの方法を比較**](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja) · [新たに一致した例](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja&filter=gain#slStudy) · [RF-DETRの見逃し](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja&detector=rf&filter=loss#slStudy) · [別の検出器](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ja&detector=rf) · [画像で試す](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&policy=learned&model=1&refs=1)

RF-DETR Seg Nanoで新たな見逃しと一致を1例ずつ選び、配置図で区画とA・Bを切り替えてください。次に別の画像でAIを実行します。比較画面では保存済みの予測を再集計します。実行例では操作したときだけ端末で検出器を動かします。

[検証方法](../selector.ja.md)

## 別の4組で試す追加の拡大

[**比較を開く**](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1#zStudy) · [区画の選択分布](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1&detail=maps#zStudy) · [CPUの処理時間](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1&detail=times#zStudy) · [ブラウザで再集計](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ja&study=1&detail=verify#zStudy)

1組選んで高さの区分を変え、区画を自動で選んだ結果と15区画の平均を比べてください。もう一方のモデルで、不一致の予測が同じ方向に変化するかを調べます。再集計すると時刻ごとの枠の対応を確認できます。

[実験ガイド](../zoom.ja.md)

## 新しいモデルは小さく写った人物をより多く検出できるか

[ECCV 2026のRT-DETRv4-S](https://arxiv.org/abs/2510.25257)とYOLO26sを、同じCOCO val2017の画像で実行しました。300枚でしきい値を決め、画像IDもファイルのハッシュも重複しない別の300枚で評価しました。正解枠の面積が1,024平方ピクセル未満の人物を「小さく写った人物」としています。

![評価用300枚での再現率は40.7%、58.2%、37.2%。全サイズの誤検出は101件、434件、112件。下段に別のCPU実験の処理時間を示す。](../images/guide/costs.ja.svg)

**しきい値の決め方で結果が変わりました。** 両モデルを0.35にそろえると、RT-DETRv4-Sは小さく写った人物を122件多く検出し、誤検出も333件増えました。調整用の画像で誤検出の上限に収まるようにしきい値を0.51に固定すると、評価用の画像で正しく検出した件数は25件少なく、誤検出は11件多くなりました。

![JPEG品質30で再圧縮すると正しく検出した件数は284から145、259から170に減少。誤検出は101から68、112から80に減少。](../images/guide/compression.ja.svg)

再圧縮した画像では、見逃しが少ないモデルが入れ替わりました。同じ画像を加工して行った探索的な実験です。実際の撮影距離や転倒・火災の検知性能、ほかのデータセットでの優劣は別途検証が必要です。

[実験方法・信頼区間・再現手順](../detector-trial.ja.md) · [再現率の比較画面](../images/guide/recall.ja.jpg) · [画質の比較画面](../images/guide/quality.ja.jpg) · [評価結果のJSON](../../outputs/detector-holdout.json) · [入力条件別のJSON](../../outputs/detector-stress.json)

## 表示用にサイズを変えると、小さな人物を見逃す？

比較画面では映像を960×540に収めています。この処理を省いて元画像を直接渡した場合と、同じ300枚の写真を使ってChromeで比べました。**YOLO26sが正しく検出した小さな人物は93件増え**、誤検出も9件増えました。しきい値を0.51にしたRT-DETRv4-Sでは、正解が69件、誤検出が22件増えました。

![Chromeで測定したYOLO26sの結果。小さな人物の正解数は190件から283件、誤検出は96件から105件に増えました。左の図は縦長の写真が入力画像に占める領域の例です。](../images/guide/input.ja.jpg)

[ブラウザーでの測定結果を比べる](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ja#input-path) · [画像ごとの集計](../../outputs/browser-inputs.json) · [実験計画](../../research/browser-input-plan.json)

**16:9のカメラでも同じ効果がある？** YOLO26sで正しく検出できた人物は93件増えましたが、そのうち91件は横幅が高さの1.6倍未満の写真での増加分です。16:9との相対差が1%以内の写真はわずか8枚でした。この8枚でYOLO26sが検出できた小さな人物はどちらの入力方法でも15件中5件です。ワイド映像でどれだけ改善するかを判断するには、サンプルが足りません。 [縦横比別に比較](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ja#frame-shape) · [集計](../../outputs/browser-aspects.json)

ローカルの研究用プロファイルで **元映像** または **16:9** を選び、両モデルを実行します。人物が映る場面で一時停止し、Bのしきい値を0.35と0.51で切り替えてください。同じフレームで再推論せずに表示する枠が変わります。枠の数だけでは正誤は判断できません。

**長時間の動作確認**　1本の公開映像の40か所を、元映像モードで7時間30分にわたり計900回確認しました。シークから両方の結果が表示されるまでの時間の中央値は685msでした。[セッション別の結果](../../outputs/browser-endurance.json) · [測定方法と限界](../detector-trial.ja.md)

## 映像を縮小すると検出結果は変わる？

[![ロンドンの工事現場の2秒時点。YOLO26sが元動画で検出した人物の枠3個と、公開版で検出した1個を同じ公開フレームに重ねた画面です。](../images/cadence/video.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=ja)

**ロンドンの工事現場の2秒時点**では、圧縮する前の[960 × 540のキャンバスを経由した段階](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-viewport&lang=ja)で、YOLO26sの人物の枠はすでに3個から1個に減っていました。[駐車場の4秒時点](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=80&net=scale35&pair=direct-viewport&lang=ja)では車両の枠は両側とも27個ですが、対応するのは26組です。画面を重ねたり、枠を選んで両方を同時に拡大したりできます。

動画6本でそれぞれ2つの時点を固定しました。元動画を直接入力した場合と公開版で枠の数が変わったのは、YOLO26s（0.35）では **12枚中9枚**、RT-DETRv4-S（0.51）では **12枚中8枚** です。どちらの検出が正しいかを判定する正解枠はありません。最初は保存済みの結果を表示します。**このフレームで実行** を押すと、お使いの端末でYOLO26sを実行し、公開版の保存結果と比較できます。RT-DETRv4-Sはローカルの研究モードで実行できます。

[全216件の比較結果](../../outputs/video-agreement.json) · [計測方法と出典](../input-resolution.ja.md#video) · [映像の来歴を見る](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=works&lang=ja)。画面の画像はAcabashi氏の原作を加工したもので、[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) が適用されます。

## ほかの実験

[**ウェブデモを開く ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=ja)　/　[サンプル一覧](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja)　/　[4チャンネル監視](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=ja)　/　[機材とセットアップ](../hardware.ja.md)　/　[実験ノート](../notebook.ja.md)　/　[4通りの処理順を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#reserve)

**フレームの欠落**　[同じ転倒を4.00秒で比較](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja&clip=forward&tick=20)　·　[126本、8通りの開始位置](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ja#study)　·　[計算の検証](../dropouts.ja.md)

**転倒アラートの比較**　[後方への転倒を3.80秒から見る](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76)　·　[映像を読み込まずに骨格だけを見る](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76&mode=pose)　·　[警報の長さを変える](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&method=trend&iou=0.3&tail=plus800#analysis)

[**3つの実験を見る**](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ja#researchNow)　[直前の動きで転倒を見分けやすくなるか](https://aetherion-dt.github.io/aetherion-edge-vision/fall-study.ja.html) · [2ページのPDF](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Fall-Study-JA.pdf) · [転倒アラートを比較](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=ja) · [4映像の計測結果](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja) · [計測データ v1](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1)

**研究概要**　[JPEG再圧縮で人物の検出数はどう変わる？](https://aetherion-dt.github.io/aetherion-edge-vision/findings.ja.html)　·　[PDFをダウンロード](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Edge-Vision-Study-JA.pdf)　·　[実験方法とデータ](../detector-trial.ja.md)

---

[← 4つの映像の更新間隔を測る](channels.ja.md)　·　[ローカル実行、検証、配布ファイルの作成 →](local.ja.md)
