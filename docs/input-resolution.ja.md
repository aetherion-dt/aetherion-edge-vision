# ヘルメットが8ピクセルに縮むとき

[English](input-resolution.md) · [한국어](input-resolution.ko.md) · [日本語](input-resolution.ja.md)

[被写体の大きさを調べる](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=scale&width=640&lang=ja) · [検出枠を比較する](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&lang=ja) · [プロジェクト紹介](../README.ja.md)

人の姿ははっきり見えても、頭部の細部までは分からないことがあります。映像を縮小すると、ヘルメットの高さは何ピクセル残るでしょうか。また、同じ場面でも入力方法によって検出位置は変わるでしょうか。二つの問いを**別々のデータ**で調べました。いずれもヘルメットの着用状況を判定する実験ではありません。

<a id="scale"></a>

## 縮小した画像には何ピクセル残るか

ヘルメットの注釈で高さの中央値は23でした。座標系を1920 × 1080と仮定し、画像の幅を640ピクセルに縮めると、中央値は **7.67ピクセル** になります。人物の中央値119は同じ計算で **39.67ピクセル** です。人物とヘルメットは紐付けず、別々に集計しました。

![Chromeでヘルメットの高さの中央値、画像幅8通り、端点の数え方による差を比較した画面](images/cadence/scale.ja.jpg)

ここでは高さ8ピクセル未満のヘルメットと、24ピクセル未満の人物の注釈を数えました。分布を把握するために選んだ値です。このデータで検出モデルは動かしていません。画面で高さの基準を変えたり、ファイルごとの結果を確認したりできます。

| 画像の有効幅 | ヘルメットが8 px未満・全2,245,512行 | 人物が24 px未満・全2,004,306行 |
|---:|---:|---:|
| 320 | 2,209,373 (98.39%) | 1,330,770 (66.40%) |
| 512 | 1,645,564 (73.28%) | 455,574 (22.73%) |
| 640 | 1,143,908 (50.94%) | 205,396 (10.25%) |
| 960 | 270,969 (12.07%) | 23,910 (1.19%) |
| 1280 | 32,421 (1.44%) | 4,041 (0.20%) |

**何を変えると割合が動くか。** `(下端 − 上端) × 画像幅 / 1920` を丸める前に比較します。ちょうど8ピクセルなら「8ピクセル未満」には入りません。同じ行を使い、下端の1画素も数えると50.94%から46.22%（1,037,959行）に変わります。元の計算で9ファイルの割合を単純平均すると52.61%です。ファイルごとの値は37.67～71.01%でした。ファイル数を独立した現場数とみなすことはできません。

幅は縦横比を保った有効画像の幅です。余白を増やしても細部の情報は増えません。途中で960ピクセルにしても、最後に640ピクセルに縮小するなら入力幅は640ピクセルです。大きな入力や部分拡大を試す際は、範囲外の見逃しと処理の遅れも測る必要があります。

### 公開情報とファイル内の件数の違い

[Chengfeng Wu、Khalid MosalamによるSARD v1](https://zenodo.org/records/23457780) は2026年10月18日公開です。Zenodoレコード23457780、メタデータ改訂番号6、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) です。注釈行を選別して数え、高さを換算しました。グラフと画面には集計結果のみを示し、SARDの映像、個別の座標、識別子、特徴ベクトルは配布しません。

| 出典 | 集計単位 | 件数 |
|---|---|---|
| 配布元の補足データの説明 | 注釈付きフレームと人物枠 | 67,098フレーム、人物枠1,018,232件 |
| 注釈テキスト9ファイル | 種類と座標を含む行 | 計6,705,147行、うち人物2,004,313行 |
| テキストの索引 | ファイル名と先頭の整数の組み合わせ | 1,452,025通り、うち人物の行が2件以上あるものは521,518通り |
| 特徴量ファイル | 数値1つで記録されたメタデータ | 指定されたフレームの合計は75,965。処理完了の7ファイルで復号数は計60,740。2ファイルには復号数の記載なし |

公開情報だけでは件数の差を説明できません。テキストの索引を映像のフレームや特徴量ファイルと対応付けず、観測した座標の範囲を基に末尾の4値を左、上、右、下の順と解釈しました。面積が正で座標が範囲内という条件を満たさないヘルメット10行、人物7行を除きました。同じ索引と種類で座標が完全に重なったヘルメット2行と人物1行も集計に含めました。この重複だけでは差は説明できません。最初に不一致を見つけた後で設計した探索的な確認です。

[前提とアーカイブのハッシュ](../research/site-scale-plan.json) · [集計JSON](../outputs/site-scale.json) · [集計コード](../research/site_scale.py)

<a id="video"></a>

## 同じモデルと場面でも枠は変わるか

二つ目の実験では、別途利用条件を確認した動画6本を使いました。抜粋の2秒と4秒の時点で、モデルとスコアのしきい値を固定し、入力処理を変えます。建設現場2か所、駅の通路、倉庫周辺では**人物**を、駐車場2か所では**車両**を対象にしました。車両には乗用車、バス、トラック、二輪車を含めます。煙が見える2本についても火災検知の評価はしていません。12件の観測は以前確認した6本の元動画から選び、今回の比較用の正解ラベルはありません。

[![ロンドンの工事現場の2秒時点。元動画と公開版から得た検出枠を比較しています。背景はどちらも公開版の同じフレームです。](images/cadence/video.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=ja)

*Chromeで撮影した画面です。[Acabashi氏の原作](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm)を縮小して検出枠を重ねました。この画像は [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) で利用できます。*

**圧縮する前にも枠の数は変わります。** ロンドンの工事現場の2秒時点で、[YOLO26s、しきい値0.35](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-viewport&lang=ja)は、960 × 540のキャンバスを経由すると人物の枠が3個から1個に減りました。以降の各段階でも1個でした。同じフレームで[RT-DETRv4-S、しきい値0.51](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=rtv451&pair=fit-replica&lang=ja)では、縮小後も2個あり、H.264で圧縮して復号した段階で1個に減りました。いずれも1フレームでの予測です。実際の人数を示す正解ラベルはありません。

**枠の数が同じでも、対象が一致するとは限りません。** [駐車場の4秒時点](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=80&net=scale35&pair=direct-viewport&lang=ja)では、YOLO26sの車両の枠は両側とも27個ですが、種類と重なりの条件を満たしたのは26組です。元動画を直接入力した場合と公開版で検出数が変わったのは、12フレーム中YOLO26s（0.35）で9枚、RT-DETRv4-S（0.51）で8枚でした。倉庫の2時点では、どちらの入力でも両モデルとも試した全てのしきい値で人物の枠が出ませんでした。一致したことだけで検出の正しさは判断できません。

**入力の検証** · Chrome 159.0.8154.59、ONNX Runtime Web 1.22.0、WASM、FFmpeg 8.1.1を使用しました。入力を記録したワーカーでの推論144回（12フレーム × 6経路 × 2モデル）は、すべて変更を加えていないワーカーの結果と一致しました。RT-DETRv4-Sの2つ目のしきい値は同じ予測に適用しています。6本とも再エンコード後に復号したYUV値は、全フレームで公開版と一致しました。指定時点でのみ輝度差が最小だったのは12枚中11枚です。[駐車場の2秒時点](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=40&net=rtv435&pair=direct-shipped&lang=ja)では次のフレーム（+50ミリ秒）の値が0.954201で、指定時点の0.955608よりわずかに小さくなりました。当初の時点を維持し、注意を表示しています。

### 入力段階ごとの比較結果

数値の最初の4列は**フレーム数**で、横に足すと12になります。次の列は12フレームの合計で、対応した枠の組数と片側だけに残った枠の数を示します。最後の列は640 × 640のRGB入力全体で求めた各チャンネルの値（0〜255）の平均絶対差です。モデルごとに入力を変えて比較しました。

#### [YOLO26s · 0.35](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=ja)

| A → B | 全て対応 | 両側ともなし | 同数で対応漏れ | 個数に差 | 組数 / Aのみ / Bのみ | RGB平均絶対差 |
|---|---:|---:|---:|---:|---:|---:|
| direct → viewport | 2 | 2 | 2 | 6 | 107 / 10 / 2 | 12.279 |
| viewport → fit | 5 | 2 | 1 | 4 | 106 / 3 / 3 | 1.547 |
| fit → replica | 9 | 2 | 0 | 1 | 108 / 1 / 0 | 0.775 |
| replica → shipped | 10 | 2 | 0 | 0 | 108 / 0 / 0 | 0.000 |
| direct → shipped | 1 | 2 | 0 | 9 | 106 / 11 / 2 | 13.666 |
| direct → crop | 1 | 4 | 2 | 5 | 39 / 5 / 30 | — |

#### [RT-DETRv4-S · 0.51](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=rtv451&pair=direct-shipped&lang=ja)

| A → B | 全て対応 | 両側ともなし | 同数で対応漏れ | 個数に差 | 組数 / Aのみ / Bのみ | RGB平均絶対差 |
|---|---:|---:|---:|---:|---:|---:|
| direct → viewport | 4 | 2 | 1 | 5 | 88 / 3 / 11 | 17.862 |
| viewport → fit | 7 | 2 | 0 | 3 | 98 / 1 / 3 | 2.771 |
| fit → replica | 5 | 2 | 1 | 4 | 96 / 5 / 1 | 1.398 |
| replica → shipped | 10 | 2 | 0 | 0 | 97 / 0 / 0 | 0.000 |
| direct → shipped | 2 | 2 | 0 | 8 | 85 / 6 / 12 | 20.439 |
| direct → crop | 1 | 4 | 0 | 7 | 37 / 2 / 30 | — |

#### [RT-DETRv4-S · 0.35](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=rtv435&pair=direct-shipped&lang=ja)

| A → B | 全て対応 | 両側ともなし | 同数で対応漏れ | 個数に差 | 組数 / Aのみ / Bのみ | RGB平均絶対差 |
|---|---:|---:|---:|---:|---:|---:|
| direct → viewport | 2 | 2 | 0 | 8 | 144 / 7 / 10 | 17.862 |
| viewport → fit | 5 | 2 | 1 | 4 | 149 / 5 / 2 | 2.771 |
| fit → replica | 3 | 2 | 1 | 6 | 144 / 7 / 2 | 1.398 |
| replica → shipped | 10 | 2 | 0 | 0 | 146 / 0 / 0 | 0.000 |
| direct → shipped | 2 | 2 | 1 | 7 | 141 / 10 / 5 | 20.439 |
| direct → crop | 1 | 4 | 1 | 6 | 56 / 9 / 20 | — |

### 比較画面の読み方

初期表示はChromeで**事前計算した結果**です。両画面とも背景には公開MP4の同じフレームを使い、選んだ入力方法で得た座標、種類、スコアを重ねます。実線のペアは同じP番号で、対応相手がいない枠はAまたはBで始まる破線で示します。番号を選ぶと両画面の同じ位置を拡大します。表示の拡大ではモデル入力は変わりません。

**このフレームで実行**を押すと、必要に応じてYOLO26sとONNX Runtime Webを読み込みます。Aは公開版をFFmpegで復号して事前に計算した結果、Bはブラウザで復号したフレームに同じモデルをWebAssemblyで実行した結果です。WebCodecsで表示時刻を確認できない場合は、シーク位置のみ確認できたことを画面に示します。色処理や実行環境で結果が変わる可能性があります。フレームは送信せず、実行のたびにワーカーを終了します。ローカル研究用環境では自分で変換したRT-DETRv4-Sも動かせます。12フレームの表、CSV、共有リンクは常に保存済みの結果を使います。

### 入力経路ごとの違い

| A → B | 変更内容 |
|---|---|
| direct → viewport | モデル入力に合わせて縮小する前に、960 × 540のChromeのRGBキャンバスを経由します。 |
| viewport → fit | キャンバスの代わりにFFmpegでYUV420画像をバイキュービック補間します。補間方法、色変換、余白、丸め方が変わり得ます。 |
| fit → replica | 縮小した抜粋区間全体をH.264で圧縮し、復号します。この条件で1回の圧縮・復号による差を調べます。 |
| replica → shipped | 再エンコード版と公開MP4を比較します。復号後の全フレームでYUVが一致した場合だけ同一に再現できたとみなします。 |
| direct → shipped | 最初と最後を比較します。複数の処理の違いが含まれます。 |
| direct → crop | 幅と高さの中央半分だけを入力します。両側とも中心が範囲内の枠を残し、境界で切り取ります。外側75%は除き、画素差は計算しません。 |

20 fpsでフレームを選び、色変換にBT.709の指定があればそれを使い、指定がなければBT.601と仮定します。公開版の−100、−50、0、+50、+100ミリ秒の位置で、指定フレームとの輝度差の絶対値を平均します。同率や、隣のフレームのほうが近い場合には注意を表示します。一致率を上げるために時刻をずらすことはしません。

正規化直前の640 × 640のRGB値を比較します。YOLO26sは比率を保って余白を加え、RT-DETRv4-Sは画像を正方形に引き伸ばします。1色でも値が違えば変化した画素と数えます。絶対差の平均は、各色の差の絶対値の合計を画素数の3倍で割った値です。余白を除く場合は960 × 540の枠内の有効画像をモデル入力の座標に投影します。縦長動画の有効部分は304 × 540です。[保存した観測値](../outputs/video-inputs.json) に入力別の画素ハッシュとワーカーの照合結果を記録しています。

余白を除いた元画像の座標に枠を戻します。同じ種類の枠について、共通部分の面積を和集合の面積で割った値（IoU）が大きい順に **IoU 0.50以上** のペアを選びます。同率ならA、次にBの枠番号順とし、同じ枠は再利用しません。すべて対応、両方とも0件、同数でも対応しない枠あり、件数が異なる、の4通りに分けます。両方が0件でも、対象がいなかったとは判断できません。

### 元動画を入手せずに集計を再現する

リポジトリのルートでPython 3.12を使います。以下では公開した数値と手元の出典台帳を読み込み、コードと映像のハッシュを検証して、全216通りのフレーム比較を再計算します。ウェブデモの閲覧とこの再集計にはSARDのアーカイブは不要です。

~~~sh
mkdir -p work/input-lab
python3 research/video_input_report.py outputs/video-inputs.json work/input-lab/verified.json
cmp outputs/video-agreement.json work/input-lab/verified.json
python3 -m unittest test_prepare_inputs test_video_input_report
~~~

**被写体の大きさ**を集計し直すにはNumPyとcurlを使います。最初のコマンドは通信せず一覧を表示します。任意の `--fetch` で配布元のメタデータを確認し、ZIPファイル2個（146,884,104バイト）だけを取得します。SHA-256を検証後、Gitの対象外の `work/` に保存します。ディスク上に展開しません。

~~~sh
python3 research/prepare_inputs.py scale
python3 research/prepare_inputs.py scale --fetch
python3 research/prepare_inputs.py scale --check
python3 research/site_scale.py work/input-lab/scale/frame_by_frame_annotations.zip work/input-lab/scale/supplementset.zip work/input-lab/site-scale.json
cmp outputs/site-scale.json work/input-lab/site-scale.json
python3 -m unittest test_site_scale
~~~

### Chromeのワーカーで再推論する

検出をやり直す場合、[ローカル研究用環境](detector-trial.ja.md) のRT-DETRv4変換まで進め、`study` プロファイルを準備してサーバーを起動します。COCOの実験は省けます。libx264対応のFFmpegとffprobe、NumPyとPillowを入れたPython、Node.js、Chrome、`playwright-core` が必要です。任意で取得する映像は計645,620,210バイトです。ロンドンの動画は**先頭30,000,001バイト**だけを検証対象にしました。準備ツールはこの範囲だけを要求し、ファイル全体が返ると停止します。公開版は冒頭8秒の抜粋です。元動画はアップロードしません。

~~~sh
python offline.py prepare --profile study
python offline.py serve --profile study --port 8787
~~~

同じ環境を開いた別のターミナルで、実行ごとに新しい出力名を指定します。計測中は指定したポートへのループバック通信だけを許可します。Pythonで復号したフレームをメモリ上で渡し、一方のワーカーでモデル入力のバイトを記録し、もう一方で未変更のアプリコードを動かして枠が一致することを確認します。FFmpegのビルドによって再エンコード結果が変わる場合があるため、残った差も記録します。

~~~sh
python research/prepare_inputs.py video
python research/prepare_inputs.py video --fetch
python research/prepare_inputs.py video --check
PYTHON="$(command -v python)" node research/video-inputs.cjs http://127.0.0.1:8787/ work/input-lab/video work/input-lab/run-01.json
python research/video_input_report.py work/input-lab/run-01.json work/input-lab/comparison-01.json
node research/check-video-inputs.cjs http://127.0.0.1:8787/ --offline-inference
node research/check-site-scale.cjs http://127.0.0.1:8787/
~~~

### 出典と利用条件

自作コードには[プロジェクトのライセンス](../LICENSE) が適用されます。抜粋時刻、著者、加工内容、再利用条件は[映像の出典](../media/SOURCES.ja.md) と[台帳](../media/provenance.json) に記載しています。映像とモデル重みの利用条件はそれぞれ異なります。[YOLO26s変換版](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) の表記はAGPL-3.0です。RT-DETRv4の重みを入手する前に[配布元と変換手順](detector-trial.ja.md) を確認してください。このリポジトリにはどちらの重みも含めていません。

| 抜粋 | 制作者 | 元動画の利用条件 |
|---|---|---|
| [works](../media/works.mp4) | Acabashi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [mdina](../media/mdina.mp4) | Frank Vincentz | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [hall](../media/hall.mp4) | Slleong | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [warehouse](../media/warehouse.mp4) | Huangdan2060 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [parking](../media/parking.mp4) | Supercircuits | [Public domain](../media/SOURCES.ja.md) |
| [windsor](../media/windsor.mp4) | Marius Nilsen | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

[実験計画](../research/video-input-plan.json) · [フレーム抽出](../research/video_input_frames.py) · [Chrome計測](../research/video-inputs.cjs) · [枠の対応付け](../research/video_input_report.py) · [結果](../outputs/video-agreement.json) · [チャンネルの更新間隔](channel-cadence.ja.md)
