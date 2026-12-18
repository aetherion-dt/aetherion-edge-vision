# 同じJPEGを2通りの設定で読み取る

[English](pixels.md) · [한국어](pixels.ko.md) · **日本語**

> **研究用の公開版です。安全の判断や緊急通報には使わないでください。**

**[色の違いを見る](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ja) · [296枚の集計](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ja#pxStudy) · [ブラウザの標準設定を比較](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ja&path=cd-wd&inspectModel=rf#pxStudy)**

同じJPEGでも、ブラウザの読み取り設定を変えると姿勢推定の結果が変わることがあります。この駅の写真をChromeで読み取ったとき、赤・緑・青の各成分の差は最大でも**1段階**でした。それでも、条件を満たした姿勢の候補は**9件と11件**に分かれました。1人に複数の枠が付くこともあるため、実際の乗客数はこの値からはわかりません。

[![左は駅のホーム、右は推論前にRGB値の差が出た画素をミント色で示した図。](images/pixels/map.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ja)

## 駅の写真で試す

1. 境界線をドラッグするか、矢印キーで動かします。右側の図は、**入力画像の色に差が出た場所**を示します。RGBの3成分のうち最大の差が1ならミント色、2以上ならオレンジ色、すべて同じなら濃紺です。この時点ではまだAIを実行していません。
2. **RF-DETR Keypoint Preview**を選び、**AとBを解析**を押します。初回は重みだけで約163 MBをダウンロードします。小さなモデルも選べます。同じワーカーで2つの入力を順に処理します。**表示を2.5倍に**を選んでも、モデルに渡す画像は変わりません。
3. 対応する枠がない候補があれば、画像下の**次へ**で確認できます。枠の重なり（IoU）が0.50以上の組を、重なりの大きい順に1対1で対応付けます。対になる枠が見つからなかった位置を左右の拡大図に金色で示します。わずかな位置のずれで対応が外れることもあります。

<picture>
  <source media="(max-width: 640px)" srcset="images/pixels/phone.ja.jpg">
  <img src="images/pixels/live.ja.jpg" alt="Chromeで駅の写真を2回解析し、片方だけに出た枠の位置を金色で示した画面。" width="100%">
</picture>

<sub>Chrome 159 · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [映像からの切り出し・拡大・重ね表示](../media/SOURCES.md)</sub>

1台のMacでChrome 159.0.8154.112を使うと、518,400画素のうち131,104画素に差がありました。WebGPUとWASMの併用でもWASM単独でも、候補は9件から11件に変わりました。WebKit 26.4とWASMの組み合わせでは全画素が一致し、候補はどちらも9件でした。図が濃紺一色でも正常です。[`willReadFrequently`](https://html.spec.whatwg.org/dev/canvas.html)は、画素を頻繁に読み取る予定だとブラウザに伝える設定です。どう扱うかはブラウザによって異なります。今回は設定ごとに新しいキャンバスを作り、原寸で1回ずつ読み取りました。デコーダー、カラープロファイル、演算装置のどこで差が生じたかまでは特定できません。

## 296枚のうち、何枚で件数が変わったか

下のグラフは**事前に集計した結果**です。駅の写真は含みません。[上半身の関節位置を検証した実験](pose-check.ja.md)と同じCOCO val2017の296枚を使いました。246枚に計469件の上半身の正解データがあり、50枚には人物の注釈がありません。画像を上下左右にずらさず、各ブラウザで原寸のまま読み取ったRGB値を同じ端末の同じCPU推論環境に渡しました。これでブラウザ内の推論エンジンによる違いを切り離せます。

**主な比較は、Chromeの標準設定から「頻繁に読み取る」に切り替えた場合です。** 189枚、合計8,434,688画素でRGB値が変わりました。減少・同数・増加の列は写真の枚数、右の2列は全写真の候補数と正解に一致した上半身の件数です。

| モデル | 減少 | 同数 | 増加 | 条件を満たした候補 | 正解に一致した上半身 |
|---|---:|---:|---:|---:|---:|
| YOLO11n Pose | 0 | 296 | 0 | 515 → 515 | 402 → 403 |
| YOLO26n Pose | 0 | 296 | 0 | 500 → 500 | 402 → 402 |
| RF-DETR Keypoint Preview | 3 | 289 | 4 | 853 → 849 | 426 → 428 |

[![RF-DETRの候補数が減った写真は3枚、同数は289枚、増えた写真は4枚。](images/pixels/study.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ja#pxStudy)

- **件数だけではわからない変化があります。** [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ja&inspectModel=fall#pxStudy)はすべての写真で候補数が同じでしたが、正解に一致した上半身は1件増えました。RF-DETRで件数が変わったのは7枚です。増えた写真が4枚、減った写真が3枚で、合計すると候補は4件減りました。
- **他の組み合わせも調べました。** WebKitで読み取り設定を変えると、55枚でRGB値が、10枚でRF-DETRの候補数が変わりました。[2つのブラウザの標準設定同士](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ja&path=cd-wd&inspectModel=rf#pxStudy)では、それぞれ296枚と47枚でした。主な比較でRF-DETRの候補数が変わった7枚は、すべてICCプロファイルを持つ144枚に含まれます。この偏りだけで原因は判断できません。
- **可逆圧縮でも確かめました。** OpenCVで取得したRGB値を、元のメタデータを引き継がずにPNGに保存しました。両ブラウザの両設定で、296枚の全画素が元のRGB値と一致しました。PNGでは推論を行っていません。

人物のスコアが0.25以上で、左右の肩と股関節の4点がいずれも0.30以上なら候補に数えます。表の候補数は、注釈に基づく除外処理の前の値です。正解の枠とIoU 0.50以上で1対1に対応し、4点の誤差距離の二乗平均平方根が正解枠の長辺の10%以内であれば正解に一致したと数えました。過去に検証した標本に独自の基準を適用した結果です。モデルの優劣や現場での精度、緊急時の対応時間は評価できません。

## 再現手順

[実験前に確定した計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/7c54b210cffff2bd13aab1c8a551427a6094f6f5/research/decoder-plan.json) · [2回の実行記録](../research/decoder-runs.json) · [写真別の集計](../research/decoder-records.json) · [グラフのデータ](../outputs/decoder-check.json) · [画面のキャプチャ用コード](../research/capture-pixels.cjs)

最初のコマンドでは、写真や重みを取得せずに集計をやり直せます。2回の記録はバイト単位で一致したため、公開したのは1組です。再現性を自分で確かめる場合は、次の手順で別々に2回実行してください。

~~~sh
python research/decoder_score.py
python -m unittest test_decoder
~~~

[環境・データ・重みの準備](pose-check.ja.md)に沿ってRFの変換と一致の確認まで済ませ、同じシェルで`LAB`と`RF`を保持します。Pillow 13.0.0を追加し、Node 25.4.0から`playwright-core` 1.66.0を読み込めるようにします。別にインストールしたPlaywright Core 1.59.1のモジュールの絶対パスを`PW_WEBKIT`に指定し、対応するWebKitを用意します。システムのChromeを使用し、データはローカルのプロセス間で受け渡しました。ブラウザのページから外部へのリクエストはありませんでした。同じ写真でRGBのバイト列が完全に一致した場合だけ計算結果を再利用し、各回2,667回推論しました。OpenCVの基準値は、前の実験の写真別集計と一致しました。

~~~sh
for pass in a b
do
  python research/decoder_collect.py "$LAB/read-$pass.json" --cache "$LAB" --rf "$RF"
done
python research/decoder_score.py --input "$LAB/read-a.json" "$LAB/read-b.json"
~~~

[ローカルサーバー](pose-check.ja.md)を起動し、別のターミナルで画面を確認します。WebKitのテストでは、対応するバージョンの`playwright-core`をNodeから読み込めるようにしてください。画面のキャプチャにはChromeを使います。

~~~sh
node research/check-pixels.cjs http://127.0.0.1:8787/
PIXEL_RUN=1 GPU=1 node research/check-pixels.cjs http://127.0.0.1:8787/
ENGINE=webkit PIXEL_RUN=1 node research/check-pixels.cjs http://127.0.0.1:8787/
node research/capture-pixels.cjs http://127.0.0.1:8787/
~~~

## 出典とライセンス

[プロジェクトのコード](../LICENSE)はApache-2.0です。[重みと推論エンジン](pose-check.ja.md)にはそれぞれ別の条件が適用されます。駅の写真はCC0です。[COCO Consortium](https://cocodataset.org/dataset/termsofuse.htm)のval2017 v1.0の人物キーポイント注釈（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）から一部を選んで集計しました。評価用の写真には別途[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)が適用されます。評価用の写真と重みは同梱していません。
