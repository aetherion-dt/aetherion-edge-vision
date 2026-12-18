[English](warehouse.md) · [한국어](warehouse.ko.md) · [**日本語**](warehouse.ja.md)

# どちらも3件。同じ位置で検出したのは何件？

[境界線を動かす](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ja&cam=16&frame=225&model=vehicle&box=2) · [全16視点の比較](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ja&chart=scale#whStudy) · [小さな枠に絞る](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ja&group=low&chart=scale#whStudy) · [集計ファイル](../outputs/warehouse-study.json)

> 研究・教育用の合成映像です。実際の安全判断には使用しないでください。

カメラ16の7.50秒のフレームで、YOLO11nはどちらの映像でも人物を3件検出しました。ところが、**両方で同じ正解枠に対応したのは2件**です。ある位置で検出できなくなり、別の位置で新たに検出したため、合計には変化が表れませんでした。

[![合成倉庫の同じ場所を二つの映像で比較。選択した位置のスコアが0.206から0.500に変わります。](images/warehouse/pair.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ja&cam=16&frame=225&model=vehicle&box=2)

1. 上の画像を開くと、**Bのみ一致**した位置が拡大されます。左の候補は正解枠とよく重なりますが（IoU 0.864）、スコアは0.206です。右はIoU 0.847でスコアは0.500。初期設定ではスコアが0.35以上の候補を採用します。
2. [しきい値を0.15に下げます](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ja&cam=16&frame=225&model=vehicle&box=2&cut=15)。入力画像も検出候補も同じですが、左の候補も一致するようになります。画面上の数値は丸めて表示しています。
3. 初期設定で**次の変化を見る**を押すか、映像内の人物を選んでください。番号はそのフレームの枠を選ぶために使います。個人の識別は行いません。
4. **8秒再生**で前後の動きを確認できます。左右の映像を1本の無音動画に収めて同期を保ちます。再生中は検出枠を隠し、終わると選んだ測定時点に戻ります。推論には2.50秒と7.50秒の可逆圧縮の静止画を使います。

## ブラウザで実行する処理

最初に表示するのは計算済みの結果です。**2枚を推論**を押すと、モデルとONNX Runtime Webを読み込みます。モデル、復号したRGB画像、リサイズした入力のハッシュを照合し、端末内のワーカーで2枚を解析します。推論パネルには選択された実行方式と、初回を含む2回の処理時間が表示されます。WebGPUの利用時にも一部の演算はWASMで動くことがあります。WebGPUで実行できなかった場合は両方ともWASMで再実行します。4モデルの比較表と16視点の集計には引き続き計算済みの値を使います。

[![ChromeでWASMを使い、2枚の画像に対してYOLO11nを実行。白い破線は共通の正解枠です。](images/warehouse/local.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ja&cam=16&frame=225&model=vehicle&box=2)

公開ページではYOLOの3モデルを実行できます。RT-DETRv4-Sは計算済みの結果を閲覧でき、別途変換したモデルがあればローカル環境で実行できます。カメラ、ログイン、ファイルのアップロードは不要です。入力画素が同じでも、ブラウザの演算処理によってスコアが変わることがあります。

## 何をペアにしたのか

メタデータ、正解枠数、表示時刻、紹介する3視点の最初のサンプルを確認した後、モデルを実行する前に[実験計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/73d96a513b5acfdf4f388449f9c14e7c87165822/research/warehouse-plan.json)を公開しました。[2026年の検証用データ](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val)から、**同じ合成倉庫**を二通りに描画した映像を使いました。AはWarehouse_020、BはCosmos Transfer 2.5を適用したWarehouse_021です。正解ファイルもカメラ設定ファイルも、それぞれバイト単位で一致しています。[入力一覧](../research/warehouse-sources.json)にリビジョンと36ファイルのハッシュを記録しました。この2種類の合成映像だけを使い、実写のテスト映像は取得も評価もしていません。

16台のカメラはそれぞれ毎秒30フレームで9,000フレームを収録しています。各映像の75、225、…、8925番目（0始まり）のフレームを選びました。人物の正解枠がない47組を含めて960組、条件ごとの入力は1,920枚、正解枠は7,754個です。同じ作業員が別の時点やカメラにも写ります。1か所を5分間観察した合成データであり、実際の現場での検証時間には加算しません。

各モデルに1920 × 1080の両映像を入力します。通常はYOLOで縦横比を保ち余白を加え、RT-DETRv4-Sでは直接640 × 640にリサイズします。[以前の検出実験](detector-trial.ja.md)の設定を引き継ぎ、この倉庫でしきい値を調整していません。スコアの尺度や重複を除く処理はモデルごとに異なります。YOLO26sはモデル内部でスコア0.25以下の候補を除外するため、画面で0.15を選んでもその候補は戻りません。

## 両方で一致した位置はどのくらいあるか

検出スコアの高い順に、まだ対応が決まっていない正解枠のうち、最も重なるものを一つ選びます。IoUが0.50以上のときだけ一致とします。正解枠は必ず四つの区分のいずれかに入ります。両方で一致した割合の分母は7,754個です。AのみとBのみの合計は片方でしか一致しなかった位置の数です。差だけを見ると、逆向きの変化が相殺されてしまいます。

| モデル · しきい値 | 両方で一致 | Aのみ | Bのみ | 両方とも不一致 | 両方で一致した割合 | 差 B − A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n · 0.35 | 1,295 | 425 | 122 | 5,912 | 16.7% | −3.91 pt |
| YOLO26n · 0.35 | 1,286 | 345 | 117 | 6,006 | 16.6% | −2.94 pt |
| YOLO26s · 0.35 | 1,779 | 619 | 84 | 5,272 | 22.9% | −6.90 pt |
| RT-DETRv4-S · 0.51 | 1,415 | 757 | 79 | 5,503 | 18.2% | −8.74 pt |

次は、モデルの検出枠を分母にした集計です。映像内の形が変わったり、正解枠に体の一部しか入っていなかったりするため、対応しなかった枠にも人物が映っている可能性があります。検出枠の多くが正解と一致していても、正解枠の大半を見落とすことはあります。

| モデル · しきい値 | A · 一致 / 検出 | B · 一致 / 検出 |
| --- | ---: | ---: |
| YOLO11n · 0.35 | 1,720 / 1,745 (98.6%) | 1,417 / 1,469 (96.5%) |
| YOLO26n · 0.35 | 1,631 / 1,654 (98.6%) | 1,403 / 1,450 (96.8%) |
| YOLO26s · 0.35 | 2,398 / 2,484 (96.5%) | 1,863 / 1,960 (95.1%) |
| RT-DETRv4-S · 0.51 | 2,172 / 2,212 (98.2%) | 1,494 / 1,546 (96.6%) |

[![4モデルについて、両方で一致した割合、片方だけの一致、視点別の内訳を比較した画面](images/warehouse/grid.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ja&chart=scale#whStudy)

## 体のどこまでが見えているか

元画像で**見えている部分を囲む枠の高さ**で分けました。手前の棚で体が隠れ、細い部分しか見えない場合にも枠は小さくなります。高さだけでカメラからの距離は判断できません。幅または高さが1画素の193個も集計に含めました。最初の列の0は、**両方で一致**した枠がないことを意味します。片方だけで一致した例はあります。

| 両方で一致 | 1–47 px | 48–95 px | ≥ 96 px |
| --- | ---: | ---: | ---: |
| YOLO11n · 0.35 | 0 / 2,757 (0.0%) | 28 / 2,519 (1.1%) | 1,267 / 2,478 (51.1%) |
| YOLO26n · 0.35 | 0 / 2,757 (0.0%) | 32 / 2,519 (1.3%) | 1,254 / 2,478 (50.6%) |
| YOLO26s · 0.35 | 0 / 2,757 (0.0%) | 136 / 2,519 (5.4%) | 1,643 / 2,478 (66.3%) |
| RT-DETRv4-S · 0.51 | 0 / 2,757 (0.0%) | 72 / 2,519 (2.9%) | 1,343 / 2,478 (54.2%) |

[![カメラ03で青みがかった映像と比較。右端の作業員を拡大して検出の違いを確認できます。](images/warehouse/blue.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ja&cam=3&frame=75&model=scale&box=18)

## 条件を一つずつ変えると

- 全モデル共通のスコアしきい値、IoU、グレースケール化、リサイズ方法のいずれかを変更します。YOLO26sが両方で一致した枠は、初期設定で1,779個、グレースケールで1,786個、正方形に引き伸ばすと1,284個でした。同じモデルでも前処理によって結果が変わります。
- 座標の右端と下端を含めない場合、面積が0になる193個が外れます。YOLO26sで両方に一致したのは残り7,561個のうち1,780個でした。画面端を除く条件では、すべての枠を照合してから端に触れる345個を外します。
- カメラを1台ずつ外したとき、YOLO26sの一致率の差（B − A）は−7.85〜−6.13ポイントでした。これは視点の組み合わせによる変動です。1か所を繰り返し観測した結果から別の現場での不確かさまでは推定できません。
- Bの変換は視点ごとに行われます。質感、照明、圧縮、色範囲の指定が異なり、形がずれたり消えたりする可能性もあります。同じ正解ファイルでも、映像の内容がその枠と一致する保証はありません。照明だけの影響を切り分ける実験ではありません。

**事例を見てから追加した分析**では、検出数が同じで、かつ一致した枠数も同じで1個以上ある場合に、対応先の位置が変わった組を数えました。YOLO11nで390組中22組、YOLO26nで438組中24組、YOLO26sで385組中12組、RT-DETRv4-Sで333組中17組でした。冒頭の事例はこの現象を確認した後に選んでいます。この分析と、カメラと高さを組み合わせた集計は探索的なものです。カメラ00、03、16の2.50秒のフレームは事前に指定しました。

## 再現手順

**960組を再集計**を押すと、ブラウザが[保存済みの候補](../outputs/warehouse-records.json)を照合します。推論は行わず、独立したJavaScriptの実装でカメラ別・高さ別の内訳を含む44通りを検算します。次のコマンドはリポジトリとPython 3.12だけで実行できます。

```sh
python3 research/warehouse_score.py --check outputs
```

実験全体を再現するには[指定バージョンのパッケージ](../research/detector-requirements.txt)とffprobeを含むFFmpegをインストールし、[RT-DETRv4-Sをローカルで変換](detector-trial.ja.md)します。検証用データの取得は専用コマンドで行います。約4.64 GBです。出力先には新しいフォルダーを指定し、映像一式と重みをウェブの公開範囲に置かないでください。

```sh
python3 offline.py prepare --profile warehouse
python3 research/warehouse_source.py work/warehouse/data --download
python3 research/warehouse_measure.py work/warehouse/data work/warehouse/run1
python3 research/warehouse_measure.py work/warehouse/data work/warehouse/run2
python3 research/warehouse_media.py work/warehouse/data work/warehouse/gallery
python3 research/warehouse_score.py --source work/warehouse/data \
  --runs work/warehouse/run1 work/warehouse/run2 \
  --media work/warehouse/gallery --out work/warehouse/report
python3 offline.py serve --profile warehouse-rt --port 8787
```

[localhost · 8787](http://127.0.0.1:8787/warehouse.html?lang=ja)

モデルごとに5回の準備実行を行い、1回の実験につき計23,040回の推論を測定しました。CPUで2度実行したところ、入力画像のハッシュと、記録した精度での座標（0.001画素単位）とスコア（0.000001単位）はすべて一致しました。処理時間は変動します。集計ファイルには入力準備から出力枠の変換までの中央値と95パーセンタイルが2回分あります。ウェブの比較表には1回目の値を表示しています。実機でのカメラ処理能力を示す値ではありません。

[取得と時刻確認](../research/warehouse_source.py) · [モデル実行](../research/warehouse_measure.py) · [集計](../research/warehouse_score.py) · [映像準備](../research/warehouse_media.py) · [ブラウザ検証](../research/check-warehouse.cjs)

## 出典と利用条件

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val)、MTMC_Tracking_2026、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)を使用しました。[データセットの論文](https://arxiv.org/abs/2610.02580) · [出典、編集内容、モデル情報](../media/SOURCES.ja.md)。フレームの抽出、縮小、切り抜き、枠の重ね合わせを行いました。プロジェクトのコードはApache-2.0、YOLOの3モデルは個別のAGPL-3.0資産です。RT-DETRv4の上流コードはApache-2.0です。チェックポイントの利用条件は別途ご確認ください。このリポジトリでは重みを配布していません。
