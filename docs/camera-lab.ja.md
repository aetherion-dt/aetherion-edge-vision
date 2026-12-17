# ブラウザで人物を追跡し、姿勢推定の安定性を確かめる

[English](camera-lab.md) · [한국어](camera-lab.ko.md) · **日本語**

[姿勢推定を比較](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=ja)　·　[計算済みの250コマを見る](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=ja)　·　[同じ範囲で実行](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=slab&pair=1&zoom=3&at=4.071&inspect=1&panes=both&lang=ja)

> **研究用の公開版です。実際の安全判断や緊急通報には使用しないでください。**

**[何度ずらしても同じ位置に出る関節は、正しいのか](pose-check.ja.md)** · [3種類を比較](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&layout=trio&detail=1&lang=ja) · [検証グラフ](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=labels&lang=ja)

**まずは駅の通路で試します。** 上の比較画面で2.80秒の場面を実行し、一人の上で境界線を動かします。**2画面** にすると、その人に対する二つの推定を同時に見られます。画面の幅が狭いときは上下に並びます。追跡番号はAとBで別々に振り、実行の終了時に破棄します。

<picture>
  <source media="(max-width: 640px)" srcset="images/camera-lab/phone.ja.jpg">
  <img src="images/camera-lab/pair.ja.jpg" width="76%" alt="駅の通路の2.80秒をChromeで解析。スマートフォンでは骨格だけを表示。">
</picture>

<sub>Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · 9～17秒を無音で抜粋し、解析結果を重ねました。</sub>

## 別の映像で試す

**手元の動画やカメラ** を使うときは、先に解析対象を選んでから入力を接続します。処理の許可を得た映像だけを使ってください。カメラには映像だけを要求し、元のフレームをサーバーへ送信しません。公開サイトはモデルと実行環境の取得先に接続する場合があります。オフラインで試すには、下記の手順でキャッシュを準備します。

**骨格のみ** では、映像と位置確認用の小画面の両方から元画像を隠します。推論には端末内の画素を使います。一時停止中も接続は続きます。四角い終了ボタンで接続を切り、画像・追跡番号・観測履歴を消去します。タブを隠した場合も、手元の動画やカメラの処理は終了します。共有できるのは公開サンプルの設定だけです。

**別の解析も試せます。** [ヘルメット](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=newppe&clip=bridge&pair=1&lang=ja)、[車両](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=newcar&clip=tipper&pair=1&lang=ja)、[炎](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=windsor&lang=ja)から選びます。ヘルメット・炎・煙を単一モデルで調べるときは、小さな領域にも同じモデルを適用できます。未着用の信号がなくても着用を確認したことにはなりません。炎や煙の候補も元の映像を見て確認してください。

## 推論結果の読み方

ブラウザが取り込んだ1コマをワーカーが両モデルに順番に渡します。**水平姿勢** はその瞬間だけを見ます。**転倒候補** では、同じ追跡区間で直前に体を起こしていたか、腰が下がったか、水平姿勢が続いたかも確認します。両モデルで追跡と転倒の規則は共通ですが、関節の座標は別々に推定します。規則だけを変える場合は[同じ関節座標の系列](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?clip=forward&tick=20&lang=ja)を使ってください。

肩や腰のスコアが低ければ判定を保留します。見逃した人には枠自体が表示されないこともあります。再生に合わせるとコマを飛ばす場合があります。ファイルを0.2秒刻みで調べる設定は、結果を待ってから次の時刻に進みます。実時間で毎秒5回の更新を保証するものではありません。手動で時刻を変えると追跡をリセットします。[時間間隔の実験](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?study=elapsed&cam=24&pace=early&mask=1&step=3&lang=ja)で不規則な観測を比較できます。

## 中央を拡大すると何が変わるか

全景の960 × 540画素と、中央を切り出した320 × 180画素を、それぞれ640 × 640の入力に収めます。元の画像の細部は増えません。中央を切り出すと入力の中で作業員が大きくなり、周囲の情報が減ります。ミント色の枠は、両方で評価する同じ288 × 144画素の領域です。

[![計算済みの実験で全景と拡大、共通の評価範囲、モデル別の時間軸を表示。](images/camera-lab/study.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=ja)

**61番と149番のコマでは結果が入れ替わります。** 中央を拡大した2.447秒では、YOLO11nは4方向で一致し、YOLO26nには条件を満たす枠がありません。5.976秒ではYOLO26nが3方向で一致し、YOLO11nには該当する枠がありません。合計だけではこの違いを見落とします。

[#61 · 2.447 s](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=61&metric=repeat&lang=ja)　·　[#101 · 4.051 s](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=ja)　·　[#149 · 5.976 s](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=149&metric=repeat&lang=ja)

保存した実験は全コマで両モデルを比べます。その下の実行ボタンを押すとブラウザで改めて計算します。再生位置にはコマの表示区間の中央を指定します。101番は **4.051秒** に始まるため、指定時刻は **4.071秒** となり、画面には4.07秒と表示されます。デコーダー、色変換、推論の実行環境によってスコアが変わることがあります。

[![同じ中央の3倍表示でChromeが推論した画面。このコマではYOLO11nが4/4、YOLO26nが3/4。](images/camera-lab/shift.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=slab&pair=1&zoom=3&at=4.071&inspect=1&panes=both&lang=ja)

<sub>工事現場の2枚の画面には[Arman Keresh、IITU v1](https://data.mendeley.com/datasets/ww7rt2rnk6/1)のS09を使用しました。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。374～623番を切り出して無音で再エンコードし、説明や解析結果を加えています。4方向への移動は人工的に加えたものです。</sub>

## 全250コマのうち各条件を満たしたコマ数

| モデル | 入力 | 検出枠 | 関節4点 | 3方向以上 | 全4方向 |
| --- | --- | ---: | ---: | ---: | ---: |
| YOLO11n | 全景 | 0 | 0 | 0 | 0 |
| YOLO11n | 中央3倍 | 103 | 103 | 39 | 23 |
| YOLO26n | 全景 | 0 | 0 | 0 | 0 |
| YOLO26n | 中央3倍 | 15 | 15 | 8 | 0 |

50コマずつに区切ると、中央を拡大して3方向以上で一致したコマ数は、YOLO11nで **1、6、17、15、0**、YOLO26nで **0、0、8、0、0** です。全景では両モデルとも0コマだったため、拡大で新たに条件を満たした数がそのまま合計になり、失ったコマはありません。どちらも大半のコマで基準に届きませんでした。

共通の範囲内に中心がある枠で、スコアが0.25以上、左右の肩と股関節の4点がすべて0.30以上のものを使います。元の画像を右・左・下・上に別々に4画素ずらします。移動量を戻してから、枠の重なりを示すIoUが高い順に1対1で対応させます。IoUが0.50以上で、関節4点の位置誤差の二乗平均平方根が元の枠の長辺の10%以内なら一致です。同じ一つの基準姿勢が3方向以上で一致したコマを数えます。

**限界があります。** 以前に見た映像から場面と範囲を目視で選びました。正解となる関節座標やイベントの注釈はありません。誤った姿勢が繰り返されることもあり、隣り合うコマには同じ人や背景が映ります。精度、人物の見逃し数、転倒の再現率や安全性は評価できません。この実験ではコマごとの集計を公開し、関節座標と追跡番号は公開していません。

## 結果の検算と再現

この領域に両モデルを適用する前に[計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ad8977a6bc2def35f287f155ed0671d626fa7830/research/crop-stability-plan.json)を公開しました。2回ともmacOS arm64上のChrome 159.0.8154.60でONNX Runtime Web 1.22.0のWASMを1スレッドで使用しました。FFmpeg 8.1.1で読み出したRGBA画素は同一です。250コマ、2種類の入力範囲、2モデル、5か所の組み合わせで **1回の実験につき5,000回** 推論しました。入出力のハッシュを含む集計ファイルは2回とも一致しました。

[元の集計値](../research/crop-stability-runs.json)は、コマ、入力範囲、モデルの順です。位置別の枠数5個、胴体数5個、方向別の一致組数4個、基準姿勢ごとの一致方向数の分布（0～4）が入ります。[表示用ファイル](../outputs/crop-stability.json)の `levels` は1桁が1コマです。0は該当する枠なし、1は関節の条件を満たさず、2～6は一つの姿勢が一致した最大方向数に2を加えた値です。主な評価条件は5以上です。各方向で別の人物が一致する場合があるため、方向別の合計からは判定できません。

リポジトリのルートで次のコマンドを実行し、集計と[各コマの時刻](../outputs/site-excerpt.json)を確認します。Python 3.10以降と同梱ファイルだけを使用し、重みは不要です。

~~~sh
python3 research/site_excerpt.py
python3 research/verify_crop_stability.py
python3 -m unittest test_site_excerpt test_crop_stability
~~~

再度推論する場合は下記の利用条件を確認します。`all` プロファイルでデモのモデルと実行環境をローカルに取得し、サーバーを起動したままにします。

~~~sh
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

別のターミナルでFFmpeg **8.1.1**、Chrome、Node.js、`playwright-core` を使います。計測時はNode.js 25.4.0とplaywright-core 1.66.0でした。実行ごとに未使用のフォルダー名を指定してください。ビルドが変わるとハッシュも変わる場合があるので、バージョンと集計値の両方を確認します。

~~~sh
node research/check-camera-review.cjs
node research/check-camera-geometry.cjs
node research/crop-stability.cjs http://127.0.0.1:8787/ crop-first
node research/crop-stability.cjs http://127.0.0.1:8787/ crop-second
python3 research/verify_crop_stability.py --collect crop-first crop-second crop-check
cmp work/crop-check/crop-stability.json outputs/crop-stability.json
~~~

[ブラウザのテスト](../research/check-crop-study.cjs)のシーク検査では、動いた画素の明るさを前後のコマと比べます。Playwrightに対応したWebKitを導入し、`ENGINE=webkit` を指定するとWebKitでも確認できます。[個人の入力のテスト](../research/check-camera-lab.cjs)には実際のカメラを開かず合成映像を使います。[画面の取得](../research/capture-camera-lab.cjs)には公開済みの映像のみを使います。

~~~sh
node research/check-camera-lab.cjs http://127.0.0.1:8787/
CAMERA_RUNS=1 node research/check-camera-routes.cjs http://127.0.0.1:8787/
CHECK_SEEKS=1 CAMERA_RUNS=1 node research/check-crop-study.cjs http://127.0.0.1:8787/
~~~

## 出典・重み・関連研究

独自コードは[Apache-2.0](../LICENSE)です。[映像の利用条件](../media/SOURCES.ja.md)は別です。[版を固定したモデル](../browser-models.json)は個別に取得します。[YOLO11n Pose](https://huggingface.co/mobilint/YOLO11n-pose/tree/b7515e6c4ff0d30d5b3893dd668df2b2570fb581) と [YOLO26n Pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) のモデルカードにはいずれもAGPL-3.0と記載されています。他の重みはそれぞれ条件が異なります。利用や再配布の前に配布元を確認してください。

[ManfrediとWang](https://arxiv.org/abs/2008.05787)は小さな平行移動と検出の関係を、[Klushynら](https://arxiv.org/abs/2607.26921v3)は推論後の関節位置の不確かさを研究しています。ここで測ったのは一定の規則による再現性です。予測が正しい確率を校正した値は示していません。
