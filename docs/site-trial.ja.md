# 作業現場の9シーンで見る人物検出とヘルメットの検出

[English](site-trial.md)　·　[한국어](site-trial.ko.md)　·　**日本語**


[人は見えても、ヘルメットまで見えるでしょうか](focus.ja.md) · [橋の工事現場を9秒から見る](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=bridge&at=9&slot=1)

作業現場で人が小さく写ると、どこまで分かるでしょうか。建設現場の8シーンと作業場の1シーンから画像を1枚ずつ選びました。人物の注釈は計30個です。ヘルメット欄はシーン全体を説明するもので、**個人の着用状況は確認できません。**

[比較画面を開く](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0) · [どちらも推論2回 · 左右に2分割 → 中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0&baseline=halves) · [事前に公開した選定条件](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/site-trial-plan.json) · [2台のカメラで比較](two-views.ja.md)

![事前に集計した9シーンの人物枠の一致数とヘルメットの検出状況4種類](images/field-pair/worksite.ja.jpg)

この画面は **事前に集計した件数** を表示します。原画像、個別の座標、元の注釈、モデルの重みを含みません。中央を重ねる方法とシーンを選び、比較対象を **左右に2分割** に変えると、どちらも推論2回の結果を比較できます。サイズを全体にすると30個の枠をすべて確認できます。高さが画像の9分の1以下の小さな枠は21個です。

## 下限0.35で小さな人物枠はいくつ一致したか

| 人物検出モデル | 全体 | 左右 | 重なり | 9分割 | 全体からの増 / 減 | 左右からの増 / 減 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | 6/21 | 12/21 | 12/21 | 13/21 | 6 / 0 | 1 / 1 |
| YOLO26s | 8/21 | 14/21 | 14/21 | 15/21 | 6 / 0 | 1 / 1 |
| RT-DETRv4-S | 13/21 | 14/21 | 14/21 | 16/21 | 2 / 1 | 1 / 1 |

最後の2列では同じ注釈に対する結果を比較します。増は中央を重ねた場合だけで一致した枠、減は比較対象だけで一致した枠です。ヘルメットの検出とは別に人物検出だけを比較しています。

![同じ注釈を使い、画像あたり1回、2回、9回の推論結果を比較した表](images/field-pair/worksite-grid.ja.jpg)

### 1シーンで全体の傾向が変わるか

実験計画を決めた後に、シーンの選び方による影響を確認する集計を追加しました。画面全体から中央を重ねる方法に変えたとき、一致数が増えた、変わらない、減ったシーンの数を求めました。次に1シーンずつ除き、残り8シーンの合計の差を計算しました。この範囲から信頼区間や未知の現場での性能は推定できません。

| モデル | 増 | 同数 | 減 | 9シーンの差 | 8シーンの差の範囲 |
| --- | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | 6 | 3 | 0 | +6 | +5 … +6 |
| YOLO26s | 5 | 4 | 0 | +6 | +4 … +6 |
| RT-DETRv4-S | 2 | 6 | 1 | +1 | 0 … +2 |

## ヘルメットのモデルは何を検出したか

各行は下限0.35で **同じ小さな人物枠21個** を4種類に分けた結果です。ヘルメットの2モデルを同じ入力で別々に実行しました。人物検出モデルが見逃した場合でも、手作業で付けた人物枠の上部に対応付けています。未着用の検出が増えた場合、より見えやすくなった可能性も、誤検出が増えた可能性もあります。検出がないことは未着用を意味しません。両方を検出した場合は人による確認が必要です。この資料と手順から違反の有無や誤報率は判断できません。

| モデル | 分割 | 着用の検出のみ | 未着用の検出のみ | 両方 | どちらもなし |
| --- | ---: | ---: | ---: | ---: | ---: |
| YOLO11n PPE | [画面全体](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=full&cut=0.35&scope=small&scene=0) | 0 | 0 | 0 | 21 |
| YOLO11n PPE | [左右に2分割](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=halves&cut=0.35&scope=small&scene=0) | 3 | 0 | 0 | 18 |
| YOLO11n PPE | [中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0) | 3 | 0 | 0 | 18 |
| YOLO11n PPE | [9分割](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=grid&cut=0.35&scope=small&scene=0) | 2 | 0 | 0 | 19 |
| YOLO26s PPE | [画面全体](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=full&cut=0.35&scope=small&scene=0) | 0 | 0 | 0 | 21 |
| YOLO26s PPE | [左右に2分割](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=halves&cut=0.35&scope=small&scene=0) | 1 | 0 | 0 | 20 |
| YOLO26s PPE | [中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0) | 1 | 0 | 0 | 20 |
| YOLO26s PPE | [9分割](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=grid&cut=0.35&scope=small&scene=0) | 1 | 0 | 0 | 20 |

### 注釈の解釈が難しい3シーンを除くとどう変わるか

標本を決めた後、注釈を1回目視しました。Video26には工事標識と重なる枠があり、Video29では手前の人物の後ろで2つの枠が重なっています。Video36では手前にいる人の頭部と上半身の一部だけが小さな枠で囲まれています。元の注釈を変更せず、推論前に追加の比較方法を公開しました。ほかの6枚にも曖昧な箇所が残る可能性があります。

[推論前の確認記録](https://github.com/aetherion-dt/aetherion-edge-vision/blob/bdcfb04616addfa72eea9be2bb914bcd7f1ac50e/research/site-labels.ja.md) · [84通りを比較する](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0#ws-recheck) · [site-sensitivity-plan.json](../research/site-sensitivity-plan.json) · [site_sensitivity.py](../research/site_sensitivity.py)

**ヘルメットの検出は、推論前に印を付けたシーンに集中しました。** スコアの下限を0.35とし、中央を重ねて2分割した場合、小さな枠21個のうち着用の検出だけがあったのはYOLO11n PPEで3個、YOLO26s PPEで1個でした。印を付けた3シーンを除くと、残る15個の枠では画面全体でも中央を重ねた2分割でも、両モデルとも着用・未着用のどちらも検出されませんでした。検出がない場合、着用の有無は判断できません。

[![6枚を選ぶ全84通りでの一致数の変化と、目視確認後に残した6枚のヘルメット検出状況](images/field-pair/worksite-review.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=0#ws-recheck)

最初の2列の件数は、残した6枚の小さな枠15個を対象にしています。後ろの4列では、9枚から6枚を選ぶ全84通りについて、同じ6枚で画面全体と中央が重なる2分割を比較しました。一致数が増加・維持・減少した組み合わせの数と、変化の最小値・最大値を示します。組み合わせによって注釈数は異なり、同じ画像が繰り返し現れます。画像の選び方による変動を見るための集計です。

| モデル | 画面全体 | 中央を重ねる | 増加 | 同数 | 減少 | 組み合わせ別の変化幅 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | 5/15 | 10/15 | 84 | 0 | 0 | +3 … +6 |
| YOLO26s | 8/15 | 12/15 | 84 | 0 | 0 | +2 … +6 |
| RT-DETRv4-S | 10/15 | 12/15 | 47 | 31 | 6 | −1 … +2 |

2つ目のCSVは、160条件と2種類の比較対象を組み合わせた320行です。該当しない欄は空欄です。

~~~sh
python3 research/site_sensitivity.py
python3 research/site_sensitivity.py --csv
python3 -m unittest -q test_site_sensitivity
~~~

実際に推論するには、下のリンクから工事現場の映像を開き、ブラウザーの AI を開始して2つのモデルを順に試してください。手元の動画を選ぶか、カメラの使用を許可することもできます。研究に使用した画像とは **別の映像** なので、上の集計の検証には使えません。

[YOLO11n PPE](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=ja&model=ppe&clip=works) · [YOLO26s PPE](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=ja&model=newppe&clip=works)

## 画像を見る前に決めた手順

[注釈の検証](../research/site-labels.ja.md)では画像と注釈12,135組を調べました。ファイル内のすべての枠がクラス0で、面積が正、画像からのはみ出しがないことを条件としました。小さな人物枠が2個以上ある候補178枚のうち100枚は同じシーンです。シーンごとにファイル名末尾の数値で並べて中央の1枚を選び、偶数なら中央の2枚のうち前の画像を採りました。画像や検出結果を見てから入れ替えず、9枚すべてを使用しました。シーン名が違っても同じ現場の場合があります。

[事前に公開した選定条件 · 44de55f](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/site-trial-selection.json) · [site-trial-plan.json](../research/site-trial-plan.json) · [site-trial-selection.json](../research/site-trial-selection.json) · [site-trial-inputs.json](../research/site-trial-inputs.json)

| シーン | 元の番号 | 元の寸法 | 候補 | 枠 | 小さな枠 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Video25](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=1) | 312 | 1920 × 1080 | 7 | 3 | 2 |
| [Video26](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=2) | 287 | 1920 × 1080 | 2 | 2 | 2 |
| [Video27](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=3) | 285 | 1920 × 1080 | 57 | 4 | 3 |
| [Video29](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=4) | 345 | 1920 × 1080 | 1 | 3 | 2 |
| [Video35](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=5) | 511 | 1920 × 1080 | 100 | 5 | 3 |
| [Video36](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=6) | 242 | 1920 × 1080 | 1 | 3 | 2 |
| [Video38](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=7) | 592 | 1920 × 1080 | 1 | 4 | 3 |
| [Video47](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=8) | 538 | 1920 × 1080 | 4 | 3 | 2 |
| [Video86](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ja&view=squares&cut=0.35&scope=small&scene=9) | 2955 | 1920 × 1080 | 5 | 3 | 2 |

画像1枚あたりの推論は、全体で1回、左右分割で2回、中央を重ねる場合も2回、格子状の分割で9回です。重ねる場合は左右からそれぞれ幅の9/16を取り、中央の1/8を共有します。画像の端で検出枠を切り詰め、中心がその側にある枠だけを残します。中央線上は右側とします。9分割は重なりません。各画像を640 × 640で入力します。

スコアの下限を0.15、**0.35**、0.51、0.65とし、高い順に検出枠と注釈を一対一で対応付けました。重なりの割合（IoU）は0.50以上が条件です。すべての人物枠を対象に対応付けた後で小さな枠を抽出します。主な比較は下限0.35で小さな枠を対象とします。対応しない検出には注釈のない人も含まれ得るため未確認としています。適合率、事象の再現率、1時間あたりの誤報数は分かりません。

各アンカーで最もスコアが高いクラスを採ります。YOLO11n PPE ではクラス0と2を使い、クラスごとに重複を取り除く IoU のしきい値を0.50としました。YOLO26s PPE はクラス0と1、IoU は0.70です。種類ごとにスコアが高い順に、検出の中心が人物枠の上部40%にあれば一度だけ対応付けます。左端と上端を含み、右端と下端は除きます。複数の枠が重なる場合は、それぞれの枠の左から50%、上から18%の位置までの距離を幅と高さで正規化し、最も近い枠を採ります。同点なら注釈順です。前かがみの姿勢や人の重なりにより、別の人物に誤って対応付けることがあります。

## 画像1枚あたりの処理時間

CPUは1スレッドで、各モデルで2回の予備実行を行い、分割方法の順序を変えながら各画像を3回ずつ処理しました。繰り返しごとに同じ検出結果が返ることを確認しました。入力の準備、推論、出力の解釈、座標の復元にかかった時間を測りました。読み込み、映像のデコード、注釈との照合にかかった時間は含みません。処理時間は端末によって変わります。

各セルは9枚の画像を3回ずつ処理した計27回の中央値です。予備実行10回を除き、モデルの呼び出し1,890回を計測しました。

| モデル · ms | 全体 ×1 | 左右 ×2 | 重なり ×2 | 9分割 ×9 |
| --- | ---: | ---: | ---: | ---: |
| YOLO11n | 23.2 | 46.5 | 47.1 | 204.4 |
| YOLO26s | 45.4 | 90.5 | 90.9 | 404.8 |
| RT-DETRv4-S | 79.7 | 160.3 | 159.5 | 719.2 |
| YOLO11n PPE | 22.2 | 44.4 | 44.9 | 193.8 |
| YOLO26s PPE | 44.8 | 90.2 | 89.7 | 395.4 |

Darwin arm64 · Python 3.12.11 · OpenCV 4.12.0 · NumPy 2.2.6 · ONNX Runtime 1.32.0

## 画像やモデルを使わずに再集計する

リポジトリのルートから Python 3.10 以降で実行します。公開した件数から再集計し、入力一覧のハッシュと保存済みの結果を確認します。この手順では推論を行いません。

画面から160条件をシーン別に展開した1,440行の CSV を保存できます。モデルの役割に応じて該当する列だけに値を記録します。空欄は集計対象外です。

[site-trial-runs.json](../research/site-trial-runs.json) · [verify_site_trial.py](../research/verify_site_trial.py) · [site-trial.json](../outputs/site-trial.json)

~~~sh
python3 research/verify_site_trial.py
python3 -m unittest -q test_site_trial
~~~

## 手元で推論を再実行する

利用条件を確認し、[モデルの変換手順](detector-trial.ja.md)に従って RT-DETRv4-S を書き出します。Python 3.12 環境に [CPU 用パッケージ](../research/aerial-requirements.txt) をインストールします。study プロファイルでブラウザー用の実行ファイルとモデルを取得し、変換済みグラフを確認します。入力は `work/` 以下の非公開フォルダーに置き、外部に公開しないでください。処理時間を再計測する際は新しいフォルダー名を使います。

選定の確認ではシーン表、アーカイブの一覧、注釈の範囲だけを取得します。入力準備では JPEG 9枚、約6 MB 分の写真も取得します。サーバーが HTTP の範囲指定に対応している必要があります。

~~~sh
python offline.py prepare --profile study
python research/site_inputs.py --selection
python research/site_inputs.py --prepare site-run
python research/site_inputs.py --check site-run
python research/site_trial.py --run site-run
python research/verify_site_trial.py --run site-run
~~~

[site_labels.py](../research/site_labels.py) · [site_inputs.py](../research/site_inputs.py) · [site_trial.py](../research/site_trial.py)

## データ・コード・重みの利用条件

Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

シーン一覧、集計、結果表、グラフ、該当する画面キャプチャはシーン表と人物注釈を加工したもので、CC BY-SA 4.0 で共有します。元の画像、シーン表のファイル、個別の座標、モデルの重みは公開用のファイルに含みません。シーン表は個人別の正解として使いません。

プロジェクトのコードは [Apache-2.0](../LICENSE) です。リンク先の YOLO モデルには AGPL-3.0 と記載されています。RT-DETRv4 のコードは Apache-2.0 です。チェックポイントと変換後のファイルの条件は別途ご確認ください。リポジトリとデモ用の圧縮ファイルには重みを含めていません。

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/blob/ca72a12b15efcbcac31b5f4664f7bd9771914459/README.md) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/blob/c96a0853f101d74fee5f253b62922b0f38cf86d0/README.md)
