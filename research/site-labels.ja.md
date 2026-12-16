# 人物を囲む小さな枠が2つ以上ある画像は何枚か

[English](site-labels.md) · [한국어](site-labels.ko.md) · [日本語](site-labels.ja.md)

ファイル名をもとに、画像と注釈を12,135組照合しました。すべての枠が画像内に収まり、高さが画像の9分の1以下の枠で囲まれた人物が2人以上いることを条件にすると、候補は **9シーンの178枚** です。そのうち100枚が同じシーンに集中しています。座標のごく小さなずれを許すと、同じ9シーンから201枚が残ります。画像を取得せずに、注釈だけで再集計できます。

[はみ出しなし](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=strict#source-audit) · [許容差あり](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=tolerant#source-audit) · [JSON](../outputs/site-labels.json) · [シーン表の集計](scene-audit.ja.md)

| 条件と環境 | 組数 | 保留 | 空 | 採用 | 枠2個以上 | 小さな枠2個以上 | シーン数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [全体 · はみ出しなし](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=strict#source-audit) | 12135 | 1251 | 35 | 10849 | 4288 | 178 | 9 |
| [建設現場 · はみ出しなし](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=site&campus=all&limited=0&edge=strict#source-audit) | 5835 | 827 | 7 | 5001 | 1971 | 173 | 8 |
| [作業場 · はみ出しなし](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=workshop&campus=all&limited=0&edge=strict#source-audit) | 6300 | 424 | 28 | 5848 | 2317 | 5 | 1 |
| [全体 · 許容差あり](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=tolerant#source-audit) | 12135 | 108 | 35 | 11992 | 4780 | 201 | 9 |
| [建設現場 · 許容差あり](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=site&campus=all&limited=0&edge=tolerant#source-audit) | 5835 | 1 | 7 | 5827 | 2295 | 196 | 8 |
| [作業場 · 許容差あり](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=workshop&campus=all&limited=0&edge=tolerant#source-audit) | 6300 | 107 | 28 | 6165 | 2485 | 5 | 1 |

最後の列以外はファイル単位です。最後の列は、小さな枠が2個以上ある候補について、シーン表の映像名を重複なく数えたものです。名前が違っても、撮影場所やカメラ、出演者が同じ可能性があります。独立評価に新たに採用した資料はありません。

## 枠の大きさとシーン表の記載

| 条件と環境 | 人物枠 | 小さな枠 | 候補画像・ヘルメットあり | 候補画像・ヘルメットなし |
| --- | ---: | ---: | ---: | ---: |
| [全体 · はみ出しなし](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=strict#source-audit) | 15766 | 999 | 6 | 172 |
| [建設現場 · はみ出しなし](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=site&campus=all&limited=0&edge=strict#source-audit) | 7590 | 772 | 6 | 167 |
| [作業場 · はみ出しなし](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=workshop&campus=all&limited=0&edge=strict#source-audit) | 8176 | 227 | 0 | 5 |
| [全体 · 許容差あり](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=tolerant#source-audit) | 17465 | 1091 | 8 | 193 |
| [建設現場 · 許容差あり](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=site&campus=all&limited=0&edge=tolerant#source-audit) | 8804 | 856 | 8 | 188 |
| [作業場 · 許容差あり](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=workshop&campus=all&limited=0&edge=tolerant#source-audit) | 8661 | 235 | 0 | 5 |

人物枠と小さな枠は、検査を通過した空でない全ファイルが対象です。最後の2列だけを、小さな枠が2個以上ある画像に絞りました。ヘルメット欄はシーン表の値です。特定の時点や個人の着用状況は分からないため、違反件数や検出の適合率は算出できません。

## 集計方法

- 拡張子を除いた名前で各 JPEG と注釈ファイルを対応付けました。シーン表の A 列から空白を除き、画像数が正の映像名110件を照合しました。すべての映像でファイル数が Q 列の値と一致しました。
- 各行をクラス番号、正規化した中心の x・y、幅、高さとして読みました。`classes.txt` にあるのは `person` の1行だけです。番号を0から数えると、**クラス1の107行**に対応する項目はありません。意味は推定せず、保留しました。
- 残る枠のうち16,293個は画像内に収まり、1,174個は縦または横の長さの0.000001以下だけ画像からはみ出しました。さらに大きくはみ出した枠は2個です。分類不明の行や許容範囲を超える枠が1つでもあれば、**その注釈ファイル全体**を保留しました。空ファイル35件も集計対象から外しました。
- 記録された高さが画像の高さの9分の1以下の枠を小さいと定義しました。高さ540ピクセルなら60ピクセル以下です。実際の距離とヘルメットの判読可否は別途確認が必要です。境界の2条件はどちらも注釈の確認後に決めた探索用の集計基準です。

## 追試用の画像選定

別の画像実験では、厳しい条件を満たす9シーンから各1枚を選びます。映像ごとにファイル名の末尾の数値で昇順に並べ、中央値の項目を使います。偶数の場合は中央の2件のうち前の項目です。枠30個のうち小さな枠は21個です。画像や検出結果を見る前に手順を固定しました。小さな枠が多い画像を意図的に選んだため、元資料全体の分布は代表しません。

| シーン | 候補数 | 選択した番号 | 小さな枠 | 全枠 |
| --- | ---: | ---: | ---: | ---: |
| Video25 | 7 | 312 | 2 | 3 |
| Video26 | 2 | 287 | 2 | 2 |
| Video27 | 57 | 285 | 3 | 4 |
| Video29 | 1 | 345 | 2 | 3 |
| Video35 | 100 | 511 | 3 | 5 |
| Video36 | 1 | 242 | 2 | 3 |
| Video38 | 1 | 592 | 3 | 4 |
| Video47 | 4 | 538 | 2 | 3 |
| Video86 | 5 | 2955 | 2 | 3 |

[固定した手順](site-trial-plan.json) · [選定一覧](site-trial-selection.json)

SHA-256　`71a4af689319c036d5cf12c377da0b3e01f7e6b0cf76d543dcb78657013ea49e`

## 注釈の再集計

最後のコマンドは curl で配布情報とシーン表を取得します。アーカイブでは `classes.txt` から末尾まで、注釈と一覧に相当する4,434,421バイトだけを読みます。SHA-256 と各注釈の CRC を確認します。6,960,752,905バイトの全体について MD5 は検証していません。

~~~sh
python3 research/site_labels.py
python3 -m unittest -q test_site_labels
python3 research/site_labels.py --remote
~~~

## 出典と変更点

Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

ファイル名とシーン表を照合し、クラス番号を解釈して枠を絞り込み、集計しました。加工した表と画像の選定一覧には原資料と同じライセンスを適用します。集計コードは [Apache-2.0](../LICENSE) です。

## 小さな枠はどれも遠くの人物を示すのか

[選定手順を公開](https://github.com/aetherion-dt/aetherion-edge-vision/commit/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f)した後、対象の9枚に元の注釈を重ね、ローカルで確認しました。5つのモデルで推論を行う前に、解釈に注意が必要な3シーンを記録しました。

- `Video26`　斜めのしま模様が入った工事標識に枠が重なり、その位置に人物が写っているかどうか判断できません。
- `Video29`　手前の人物の背後で、小さな枠が2つ重なっています。それぞれが別の人物を指すのかは判然としません。
- `Video36`　小さな枠の1つが、カメラの近くにいる人の頭部と上半身の一部を囲んでいます。

主分析には **9枚すべてと小さな枠21個** を残します。感度分析では、この3シーンを画像ごと除き、**残り6枚の小さな枠15個** について人物の一致数とヘルメット関連の検出状況を再集計します。主にスコアの下限を0.35とし、画像全体を入力したときと中央が重なる2領域に分けたときの差を調べます。9枚から6枚を選ぶ全84通りについても、人物の一致数の増減幅と、増加・同数・減少の各組み合わせ数を示します。

目視確認は1回です。元の注釈はそのまま使います。ほかのシーンにも曖昧な箇所が残る可能性があります。84通りの組み合わせには同じ画像が繰り返し登場し、注釈数も変わります。ここで示す幅は画像の選び方による変動です。独立した評価と個人ごとの着用確認は別途必要です。

[site-sensitivity-plan.json](site-sensitivity-plan.json) · SHA-256　`5d408765b91f122520bc486383ae53edb29a5470690cfbfa6737f9d2c67a2a32`

<!-- field-pair -->
## 2台のカメラと作業現場の9シーン

資料の一覧と注釈を調べた後、先に選んだ作業現場の画像9枚と構内のカメラ2台を個別に評価しました。選定済みの一覧は変更していません。探索用の資料は独立した現場評価や事象がない時間の集計に含めていません。

[画像の分割は2台のカメラで同じように効くか](../docs/two-views.ja.md) · [作業現場の9シーンで見る人物検出とヘルメットの検出](../docs/site-trial.ja.md) · [出典と変更点](../media/SOURCES.ja.md#field-pair-credits)
<!-- /field-pair -->
