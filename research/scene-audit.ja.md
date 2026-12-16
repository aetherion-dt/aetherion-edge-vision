# どの場面から確認するか

[English](scene-audit.md) · [한국어](scene-audit.ko.md) · [日本語](scene-audit.ja.md)

作業現場のシーン表には、画像数が記載され、2人以上とされた行が **68件** ありました。大学構内の資料では、配布元が記載した例外を除いたカメラ別ファイル **35本のうち19本** で、人の項目2件以上と車の項目の時間帯が重なりました。原映像を確認する順番を決めるための集計です。独立評価に新たに登録した映像は **0本** です。

[![作業現場のシーン表と大学構内の2つのシナリオから候補を絞る実際の画面](../docs/images/field-intake/source.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0#source-audit)

[画面で絞り込む](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0#source-audit) · [JSON](../outputs/scene-index.json) · [登録手順](field-intake.ja.md)

## シーン表から個人のヘルメット着用状況まで分かるか

| 環境 | 全行 | 画像数の記載 | 2人以上 | ヘルメットあり | なし | 映像の乱れ | 画像数¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [両方](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0#source-audit) | 136 | 110 | 68 | 31 | 37 | 12 | 12135 |
| [建設現場](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=site&campus=all&limited=0#source-audit) | 62 | 62 | 42 | 28 | 14 | 0 | 5835 |
| [作業場](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=workshop&campus=all&limited=0#source-audit) | 74 | 48 | 26 | 3 | 23 | 12 | 6300 |

¹ 画像数の合計は、1人だけの場面を含め、正の画像数が記載された全行を対象にしています。最初のシートの6〜141行のうち、Q列がダッシュの行は画像数の集計から外しました。次にF列が2以上の行に限って、ヘルメット欄（N列）と映像の乱れ（P列）を数えました。P列が `no` 以外の行は作業場で12件ありました。ヘルメット欄は場面全体の記述です。各人の着用状況、未着用者の人数、映像の長さ、現場数は判断できません。

## 2つのシナリオを収録したカメラ別ファイル49本

| 対象 | ファイル | 物体の行数 | 分類空欄 | 人の項目 | 車の項目 | 2件重複¹ | 車も重複¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [シナリオ1 · 全件](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=first&limited=1#source-audit) | 25 | 412 | 338 | 31 | 26 | 3 | 3 |
| [シナリオ2 · 全件](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=second&limited=1#source-audit) | 24 | 633 | 2 | 256 | 288 | 22 | 22 |
| [合計 · 全件](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=1#source-audit) | 49 | 1045 | 340 | 287 | 314 | 25 | 25 |
| [シナリオ1 · 例外を除く](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=first&limited=0#source-audit) | 17 | 268 | 195 | 31 | 26 | 3 | 3 |
| [シナリオ2 · 例外を除く](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=second&limited=0#source-audit) | 18 | 472 | 1 | 181 | 226 | 16 | 16 |
| [合計 · 例外を除く](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0#source-audit) | 35 | 740 | 196 | 212 | 252 | 19 | 19 |

¹ 最後の2列は **カメラ別ファイル数** です。各ファイルの `visualObj` と `visible_times` を使い、前後の空白と大文字・小文字の違いを除いて、`person` と `human` を人、`car` だけを車として数えました。同じ項目内で重なる区間はまとめました。人の項目が2件以上重なるファイルと、同時に車の項目も重なるファイルを、それぞれ1回ずつ数えています。端点が接するだけの区間は除きました。この表から、実際の人数や重なった時間の長さまでは分かりません。

分類の空欄はシナリオ1で **412件中338件**、シナリオ2で **633件中2件** です。服装、外見、名前、別のカメラ、モデルの出力で補いませんでした。集計の差には、アノテーションの付け方の違いも影響し得ます。

2つのシナリオは同じ大学構内で撮影されました。駐車場、通路、建物などを含み、同じ行動が複数の映像に写ることもあります。カメラ間で人物を対応付けず、シナリオごとに集計しました。配布元が低解像度での撮影や黒いフレームによる補完を明記した場合は、該当ファイル全体を外しました。重複を除くとそれぞれ8本、6本です。シナリオ2のカメラ1は当初から配布されていません。[除外一覧](scene-plan.json)

## 作業員の追跡と廊下の資料

作業員の追跡資料にはMP4が16件あり、配布元のMD5値は14種類でした。2つの値がそれぞれ2回現れます。独立した撮影が14件あるかは不明です。廊下の資料は一覧のみ確認しました。配布情報にはCC BY 4.0とあり、著者は研究目的とも明記しています。映像を再配布できるかどうかは保留しています。

## 2台のカメラを使う追試の選定記録

画像を分割すると、小さく写った人の枠と一致する検出数は、どちらのカメラでも同じ方向に変わるでしょうか。駐車場での結果、例外のあるカメラの一覧、アノテーションの分布を確認したうえで、選定規則を手元で固定しました。候補となる開始時刻316通りを比べ、選んだ2本の映像を読む前に選定結果を記録しました。小さく写った人が多い区間を意図的に選んだ開発用の試験です。1か所で演じてもらった場面を使います。

シナリオ2の **F2C17** と **F2C24** で、180秒から195秒の直前までを1秒間隔で比べます。960 × 540のアノテーション座標で、全身が見え、高さが60以下と記録された人の枠はそれぞれ37個と45個です。15時点のうち14時点で、両方の映像に該当する枠が2個以上ありました。時刻やカメラが変わるたびに同じ人も再度数えるため、82という数は枠の総数です。

推論の前に両方の映像の寸法、時刻、枠の位置を確認します。片方しか確認できない場合は比較を保留し、理由を記録します。アノテーションにない人もいる可能性があるため、対応する枠が見つからない検出は未確認とします。

[選定規則](two-view-plan.json) · [時刻別の枠数](two-view-selection.json)

SHA-256　`55584a08df9d8312a33f2654c18244158de4718ad414bc980aac72b0cc4693dc`

## 集計の再現

最初の2つのコマンドではPython 3.10以上を使い、保存済みの集計とテスト用の合成例を確認します。最後のコマンドはcurlでZenodoの配布情報4件と付属ファイル3件を取得します。付属ファイルは一覧を除いて計402,089バイトです。ハッシュを照合し、メモリ上で表を再計算します。映像、音声、写真は取得しません。資料の構造を確認したうえで集計方法を選んでおり、事前登録した評価ではありません。

~~~sh
python3 research/scene_scan.py
python3 -m unittest -q test_scene_scan
python3 research/scene_scan.py --remote
~~~

## 出典と変更点

1. Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · CC BY-SA 4.0.
2. Thierry Malon et al. (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [ACM SIGMM](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/) · CC BY 4.0.
3. Eirini Konstantinou, Joan Lasenby, Ioannis Brilakis (2018). [Adaptive Computer Vision-Based 2D Tracking of Workers in Complex Environments, v1](https://zenodo.org/records/1218695) · [10.5281/zenodo.1218695](https://doi.org/10.5281/zenodo.1218695) · CC BY 4.0.
4. Sepehr Honarparvar (2025). [GICEDCAM sample datasets, 1.0](https://zenodo.org/records/15817431) · [10.5281/zenodo.15817431](https://doi.org/10.5281/zenodo.15817431) · [GICEDCam, Sensors](https://doi.org/10.3390/s25175331) · CC BY 4.0.

1件目のシーン表を撮影環境ごとにまとめて集計しました。この加工表には [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) を適用します。大学構内の集計には、2件目の [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) のアノテーションを使いました。コードは [Apache-2.0](../LICENSE) です。元のシーン表、アノテーションのアーカイブ、映像、音声、個人識別情報、個別の枠、モデルの重みは、この集計には含めていません。

<!-- construction-labels -->
[人物を囲む小さな枠が2つ以上ある画像は何枚か](site-labels.ja.md) · [境界条件を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=strict#source-audit)
<!-- /construction-labels -->

## 1秒間の追跡の連続性を調べる実験

1秒間隔の2時点で、同じ人物に対する注釈が続く組を数えました。どちらの時点でも人物を囲む枠の高さが画面の9分の1以下で、遮蔽がないと記録された組に限りました。**カメラ17に32組、カメラ24に29組** あります。1人が複数の組に含まれ得ます。組数は先に確認し、映像の取得と推論の前に手順を固定しました。

毎秒5枚の観測から途中の0〜4枚を除きます。5種類の対応付けを同じ検出に適用し、毎秒リセットします。主な問いは、0.8秒の空白を挟んで復帰処理を行うとき、別の注釈枠につながる例を増やさずに元の対応を多く保てるかです。順方向と逆方向で対応が一致した場合だけ残す条件も調べます。人工的な観測の欠落から実際の遮蔽に対する性能は判断できません。個人の識別子、座標、追加の画像、カメラ間の対応は公開しません。

[one-second-plan.json](one-second-plan.json) · SHA-256　`3b61803c0a0678132c3d6daeb9d0bb34231805bb5ab6e89003a629f87e7f9e8a`

<!-- field-pair -->
## 2台のカメラと作業現場の9シーン

資料の一覧と注釈を調べた後、先に選んだ作業現場の画像9枚と構内のカメラ2台を個別に評価しました。選定済みの一覧は変更していません。探索用の資料は独立した現場評価や事象がない時間の集計に含めていません。

[画像の分割は2台のカメラで同じように効くか](../docs/two-views.ja.md) · [作業現場の9シーンで見る人物検出とヘルメットの検出](../docs/site-trial.ja.md) · [出典と変更点](../media/SOURCES.ja.md#field-pair-credits)
<!-- /field-pair -->
