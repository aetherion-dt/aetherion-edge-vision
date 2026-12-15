# 駐車場の写真を2分割すると、より多くの人を検出できるか

[English](parking-aerial.md) · [한국어](parking-aerial.ko.md) · [日本語](parking-aerial.ja.md)

同じ駐車場で撮影した11本の映像から、**冒頭の1枚をそれぞれ抽出し、計11枚**を3モデルで処理しました。正解枠は人177件、車679件です。同じ人や車が複数の画像に写る場合があります。ウェブ画面は事前計算した結果を表示し、写真の読み込みやブラウザでの推論は行いません。

[![全体、左右2分割、中央に重なりのある2枚、9分割の再現率、適合率、誤検出、画像あたりの処理時間を比べる実際の画面](images/parking-aerial/compare.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1)

[96通りを比べる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1) · [入力一覧](../outputs/aerial-inputs.json) · [計画](../research/aerial-plan.json) · [JSON](../outputs/aerial-study.json)

## 主解析

主解析では、しきい値0.35で人物を検出するときに、画像全体と中央を重ねた正方形2枚を比較するとあらかじめ決めました。再現率と一緒に誤検出と処理時間も確認してください。しきい値の数値が同じでも、各モデルの誤検出数は異なります。時間はすべての領域の処理を含む画像1枚分です。

| モデル | 正検出 / 177 | 再現率 | 誤検出 | 新規 / 喪失 | 増 / 同 / 減 | 1枚あたりのms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 1 → 24 | 0.6% → 13.6% | 2 → 8 | 23 / 0 | 5 / 6 / 0 | 23.0 → 46.5 |
| [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=person&cut=0.35&view=squares&still=1) | 18 → 51 | 10.2% → 28.8% | 9 → 24 | 34 / 1 | 8 / 3 / 0 | 44.0 → 88.9 |
| [RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 51 → 81 | 28.8% → 45.8% | 44 → 51 | 33 / 3 | 11 / 0 / 0 | 78.3 → 157.2 |

矢印の左側が全体、右側が中央を重ねた2枚です。新規と喪失は片方だけで検出した正解枠の数です。増・同・減は正検出数が増えた、同じ、減った画像の枚数です。画像の見た目や出力で選別せず、11枚すべてを含めています。

## どちらも推論2回なら、何が変わるか

中央を重ねた正方形2枚の結果から左右2分割の結果を引きます。推論回数はどちらも2回ですが、余白と縦横比も変わるため、重なりだけの効果は分かりません。中央線をまたぐ人物の枠は3件だけです。線に接するだけの枠はこの集計に含めません。

| モデル | 人の正検出差 | 人の誤検出差 | 車の正検出差 | 車の誤検出差 |
| --- | ---: | ---: | ---: | ---: |
| YOLO11n | -1 | -1 | +3 | -20 |
| YOLO26s | -1 | +5 | +11 | -28 |
| RT-DETRv4-S | 0 | +3 | 0 | -26 |

しきい値を0.35にそろえ、どちらも画像1枚につき2回推論しました。中央を重ねると、左右に二等分した場合に比べ、人物の正検出数はモデルによって同じか1件少なくなりました。車の正検出数は同じか増加し、誤検出は11枚の合計で20〜28件減りました。切り出す領域の形も変わっています。

## しきい値0.35での4方式

比率は全画像の枠を合計して計算します。予測が1件もなく適合率を定義できない場合など、分母が0の値はダッシュで示します。ウェブとCSVには0.15、0.51、0.65も収録しました。0.51は以前のCOCO人物検出試験の設定で、今回のデータでは調整していません。モデルの優劣、別の現場での信頼性、事象検出や追跡性能はこの結果から判断できません。

### [人 · 177](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1)

| モデル | 分割 | 正検出 | 誤検出 | 見逃し | 適合率 | 再現率 | 中央線 | 1枚あたりのms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | [画像全体](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=full&still=1) | 1 | 2 | 176 | 33.3% | 0.6% | 0/3 | 23.0 |
| YOLO11n | [左右2分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=halves&still=1) | 25 | 9 | 152 | 73.5% | 14.1% | 0/3 | 46.1 |
| YOLO11n | [中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 24 | 8 | 153 | 75.0% | 13.6% | 0/3 | 46.5 |
| YOLO11n | [9分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=grid&still=1) | 57 | 12 | 120 | 82.6% | 32.2% | 1/3 | 201.4 |
| YOLO26s | [画像全体](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=person&cut=0.35&view=full&still=1) | 18 | 9 | 159 | 66.7% | 10.2% | 0/3 | 44.0 |
| YOLO26s | [左右2分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=person&cut=0.35&view=halves&still=1) | 52 | 19 | 125 | 73.2% | 29.4% | 0/3 | 88.8 |
| YOLO26s | [中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=person&cut=0.35&view=squares&still=1) | 51 | 24 | 126 | 68.0% | 28.8% | 0/3 | 88.9 |
| YOLO26s | [9分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=person&cut=0.35&view=grid&still=1) | 81 | 25 | 96 | 76.4% | 45.8% | 2/3 | 392.2 |
| RT-DETRv4-S | [画像全体](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=person&cut=0.35&view=full&still=1) | 51 | 44 | 126 | 53.7% | 28.8% | 1/3 | 78.3 |
| RT-DETRv4-S | [左右2分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=person&cut=0.35&view=halves&still=1) | 81 | 48 | 96 | 62.8% | 45.8% | 1/3 | 156.8 |
| RT-DETRv4-S | [中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 81 | 51 | 96 | 61.4% | 45.8% | 2/3 | 157.2 |
| RT-DETRv4-S | [9分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=person&cut=0.35&view=grid&still=1) | 112 | 55 | 65 | 67.1% | 63.3% | 3/3 | 703.8 |

### [車 · 679](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=car&cut=0.35&view=squares&still=1)

| モデル | 分割 | 正検出 | 誤検出 | 見逃し | 適合率 | 再現率 | 中央線 | 1枚あたりのms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | [画像全体](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=car&cut=0.35&view=full&still=1) | 179 | 11 | 500 | 94.2% | 26.4% | 16/52 | 23.0 |
| YOLO11n | [左右2分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=car&cut=0.35&view=halves&still=1) | 325 | 44 | 354 | 88.1% | 47.9% | 15/52 | 46.1 |
| YOLO11n | [中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=car&cut=0.35&view=squares&still=1) | 328 | 24 | 351 | 93.2% | 48.3% | 27/52 | 46.5 |
| YOLO11n | [9分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=car&cut=0.35&view=grid&still=1) | 363 | 52 | 316 | 87.5% | 53.5% | 30/52 | 201.4 |
| YOLO26s | [画像全体](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=car&cut=0.35&view=full&still=1) | 302 | 18 | 377 | 94.4% | 44.5% | 24/52 | 44.0 |
| YOLO26s | [左右2分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=car&cut=0.35&view=halves&still=1) | 431 | 51 | 248 | 89.4% | 63.5% | 21/52 | 88.8 |
| YOLO26s | [中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=car&cut=0.35&view=squares&still=1) | 442 | 23 | 237 | 95.1% | 65.1% | 35/52 | 88.9 |
| YOLO26s | [9分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=scale&target=car&cut=0.35&view=grid&still=1) | 489 | 84 | 190 | 85.3% | 72.0% | 41/52 | 392.2 |
| RT-DETRv4-S | [画像全体](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=car&cut=0.35&view=full&still=1) | 371 | 4 | 308 | 98.9% | 54.6% | 30/52 | 78.3 |
| RT-DETRv4-S | [左右2分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=car&cut=0.35&view=halves&still=1) | 469 | 48 | 210 | 90.7% | 69.1% | 23/52 | 156.8 |
| RT-DETRv4-S | [中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=car&cut=0.35&view=squares&still=1) | 469 | 22 | 210 | 95.5% | 69.1% | 34/52 | 157.2 |
| RT-DETRv4-S | [9分割](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=rtv4&target=car&cut=0.35&view=grid&still=1) | 530 | 161 | 149 | 76.7% | 78.1% | 47/52 | 703.8 |

<details>
<summary>デスクトップ画面全体のキャプチャ</summary>

[![11枚の変化と3モデルの主解析を表示した実画面](images/parking-aerial/page.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ja&model=vehicle&target=person&cut=0.35&view=squares&still=1)

</details>

## データの選び方と限界

Alexandros Vasileiadis, Antonis Savva, Christos Kyrkou (2026). [Aerial Dataset for Car and Person Detection v1](https://zenodo.org/records/21216709) · [10.5281/zenodo.21216709](https://doi.org/10.5281/zenodo.21216709) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

すべて同じ駐車場で撮影されています。撮影分01〜05は高度60m、06〜10は40m、11は60mから同じ方向に歩く集団を撮影したものです。高度はドローンの飛行高度であり、地上のカメラから被写体までの距離には換算できません。人や環境の重複があり得るため、この場所はすべて開発用に限定しました。

選定方法を決める前に、配布情報、アーカイブの目録と、中間フレームを含む一部のアノテーション件数を確認しました。画像の取得前に手元で計画を確定し、各内部アーカイブで格納順が最初のJPEGを選びました。11枚ともフレーム番号000000でした。固定規則による非無作為の標本で、第三者によるアノテーションの再確認は行っていません。

2つのアノテーションアーカイブには、それぞれ13,755件のフレームキーがあります。**選んだ11枚**について撮影分、フレーム番号、1920 × 1080のサイズを確認し、PASCALとYOLOを照合しました。XMLにはPNGとありますが、配布画像はJPEGです。クラスごとの件数は一致し、座標の差は最大0.00144ピクセルでした。遮蔽があっても有効な枠は含め、PASCALの連続座標で評価しました。追跡用の属性は使用していません。

画像アーカイブ3件は必要なバイト範囲だけを読みました。各JPEGのサイズとCRCを確認し、SHA-256を入力一覧に記録しました。ラベルアーカイブ2件は全体を照合しましたが、部分取得した画像アーカイブ全体のハッシュは検証できません。ウェブと公開ZIPには集計値、コード、入力ハッシュを収録し、写真、個々の枠、識別子は含めません。

## 対応付けと計測

- 全体、左右2分割、中央を重ねる方法、9分割の順に、1枚あたりの推論回数は1・2・2・9回です。左右の境界はx = 960です。正方形はx = 0と840から始まり、240ピクセル重なります。検出枠の中心がある側を採用し、境界上なら右側に割り当てます。640 × 360の9領域に重なりはありません。追加学習や全体結果との統合は行っていません。
- 全モデルで640 × 640のRGBを[0, 1]に正規化します。YOLOは余白を補い、RT-DETRv4-Sは正方形に変形します。YOLO11nは各アンカーで最上位のクラスを選び、各領域内でクラスごとにIoU 0.50のNMSを行います。ほかの2モデルは出力された枠を使います。領域の端で枠を切って元の座標に戻します。領域間のNMSは行いません。
- 信頼度の高い予測から順に、同じクラスの未対応の正解枠のうちIoUが最大で0.50以上の枠に対応付けます。同点なら出力順、次にXMLの記載順を使います。重複を含め、余分な枠はすべて誤検出に数えます。誤りは提供された正解枠を基準にしたものです。
- macOS arm64の1台でCPUExecutionProviderを使い、推論とOpenCVをそれぞれ1スレッドに設定しました。各モデルを空画像で2回動かしてから、分割方式の順序をずらして3回計測しました。繰り返し間で予測が完全に一致することを確認しました。リサイズ、推論、枠の処理を含み、ファイルの読み込み、デコード、正解との照合は除きます。画像ごとの中央値11個の中央値を報告します。
- 手元の別実装で画像別の1,056行を再実行し、集計96件も照合しました。公開の検証ツールで集計と出典を確認できます。推論をやり直すには、下記の手順で重みと画像を別途用意します。処理時間は変動します。

最初の準備検査では、macOSのGCDビルドがスレッド数1を指定してもCPU数を返したため、モデルの読み込み前に停止しました。`cv2.setNumThreads(0)`で並列処理を無効にし、スレッド数1を確認してから計測しました。計画と入力ハッシュは変えていません。 [OpenCV 4.12.0](https://github.com/opencv/opencv/blob/4.12.0/modules/core/src/parallel.cpp#L595-L625)

[`aerial_metrics.py`](../research/aerial_metrics.py) · [`aerial_trial.py`](../research/aerial_trial.py) · [`aerial-runs.json`](../research/aerial-runs.json)

## 画像を取得せずに検証

リポジトリのルートでPython 3.10以降を使います。モデル、ダウンロード、追加パッケージは不要です。

~~~sh
python3 research/verify_aerial.py
python3 -m unittest -q test_aerial
~~~

## 元データで再実行

データと重みの利用条件を確認してください。新しいチェックアウトでは、[RT-DETRv4-Sの変換手順](detector-trial.ja.md)を`python research/export_rtv4.py`まで実行します。コードの版、元のチェックポイント、変換したONNXのハッシュを固定しています。別のファイルに置き換えると検査を通りません。検証環境はPython 3.12、NumPy 2.2.6、OpenCV 4.12、ONNX Runtime 1.32.0です。確認済みのグラフがある場合は、新しい環境に[推論の依存パッケージ](../research/aerial-requirements.txt)を入れるだけで実行できます。

`pair`プロファイルはYOLOモデルとブラウザランタイムを取得します。この試行ではそのうち`vehicle.onnx`と`scale.onnx`を使います。資料の準備では、配布記録、ラベルアーカイブ2件（約63 MB）、アーカイブの目録、撮影分11件の各先頭最大2 MiBを要求します。配布元がHTTPの範囲指定に対応している必要があります。ラベルと写真11枚は`work/`内の非公開フォルダーに保存し、配信や公開はしないでください。再計測時は新しいフォルダー名を使います。準備済みのデータは`--check`でオフライン検証できます。

~~~sh
python offline.py prepare --profile pair
python research/aerial_inputs.py --prepare parking-run
python research/aerial_inputs.py --check parking-run
python research/aerial_trial.py --run parking-run
python research/verify_aerial.py --run parking-run
~~~

## ライセンスと関連研究

プロジェクトのコードはApache-2.0、元の画像とアノテーションは上記のCC BY 4.0です。YOLOの重みの配布元はAGPL-3.0と記載しています。RT-DETRv4のソースコードはApache-2.0です。チェックポイントや変換済みファイルの再配布権は前提とせず、重みは同梱していません。下記の分割推論の論文は背景資料で、今回の固定分割は独自に実装しました。

[Apache-2.0](../LICENSE) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [RT-DETRv4 · arXiv](https://arxiv.org/abs/2510.25257) · [SAHI · arXiv](https://arxiv.org/abs/2202.06934)
