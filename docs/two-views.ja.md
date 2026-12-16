# 画像の分割は2台のカメラで同じように効くか

[English](two-views.md)　·　[한국어](two-views.ko.md)　·　**日本語**

同じ大学構内で演じてもらった場面を2台のカメラが撮影しました。小さな人物枠の多い15時点を選びました。該当する枠はカメラ17で37個、カメラ24で45個です。同じ人が繰り返し写ることも、両方に写ることもあります。82個は観測した枠の数です。カメラ間で人物を照合していません。

[比較画面を開く](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=full-squares&t=180) · [どちらも推論2回 · 左右に2分割 → 中央を重ねる](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180) · [事前に公開した選定条件](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/two-view-plan.json) · [作業現場の9シーン](site-trial.ja.md)

![2台分の ToCaDa プレビュー、共通の時間軸、分割方法ごとの事前集計](images/field-pair/campus.ja.jpg)

まず **画面全体 / 中央を重ねる** を選び、次に **両方とも推論2回** を試してください。最初はBだけが1回多く推論します。次の比較ではどちらも2回です。時間軸から時刻を選ぶと、両方で一致した枠と片方だけで一致した枠が分かります。差が0でも一致した枠が入れ替わっていることがあります。**次に差がある時点** では、いずれかのカメラで片方の方法だけが検出できた枠がある次の秒に移動します。再生は1秒刻みです。分割線を表示すると境界が分かります。

## 画面全体 → 中央を重ねる

各見出しの最初の条件がA、次の条件がBです。最後の列には、Bの一致数がAより多い、同じ、少ない時点の数を示します。近接する15時点には相関があります。2台の結果を分けて示します。

| カメラ · モデル | A / 注釈 | B / 注釈 | 両方 | Aのみ | Bのみ | 両方で不一致 | 増 / 同数 / 減 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=vehicle&cut=0.35&subset=small&pair=full-squares&t=180) | 0/37 | 5/37 | 0 | 0 | 5 | 32 | 5 / 10 / 0 |
| [17 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=full-squares&t=180) | 4/37 | 8/37 | 3 | 1 | 5 | 28 | 5 / 9 / 1 |
| [17 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=rtv4&cut=0.35&subset=small&pair=full-squares&t=180) | 17/37 | 19/37 | 14 | 3 | 5 | 15 | 4 / 9 / 2 |
| [24 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=vehicle&cut=0.35&subset=small&pair=full-squares&t=180) | 5/45 | 19/45 | 5 | 0 | 14 | 26 | 9 / 6 / 0 |
| [24 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=full-squares&t=180) | 17/45 | 30/45 | 17 | 0 | 13 | 15 | 9 / 6 / 0 |
| [24 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=rtv4&cut=0.35&subset=small&pair=full-squares&t=180) | 27/45 | 37/45 | 27 | 0 | 10 | 8 | 9 / 6 / 0 |

F2C17　YOLO11n **+5** · YOLO26s **+4** · RT-DETRv4-S **+2**

F2C24　YOLO11n **+14** · YOLO26s **+13** · RT-DETRv4-S **+10**

## どちらも推論2回 · 左右に2分割 → 中央を重ねる

以下の差は小さな枠の一致数の変化です。推論回数を揃えても、切り出す幅、中央に入る範囲、モデルへ入力する際の拡大縮小率は同時に変わります。

| カメラ · モデル | A / 注釈 | B / 注釈 | 両方 | Aのみ | Bのみ | 両方で不一致 | 増 / 同数 / 減 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=vehicle&cut=0.35&subset=small&pair=halves-squares&t=180) | 6/37 | 5/37 | 4 | 2 | 1 | 30 | 1 / 12 / 2 |
| [17 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180) | 7/37 | 8/37 | 6 | 1 | 2 | 28 | 2 / 12 / 1 |
| [17 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=rtv4&cut=0.35&subset=small&pair=halves-squares&t=180) | 17/37 | 19/37 | 17 | 0 | 2 | 18 | 2 / 13 / 0 |
| [24 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=vehicle&cut=0.35&subset=small&pair=halves-squares&t=180) | 18/45 | 19/45 | 17 | 1 | 2 | 25 | 2 / 12 / 1 |
| [24 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180) | 31/45 | 30/45 | 30 | 1 | 0 | 14 | 0 / 14 / 1 |
| [24 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=rtv4&cut=0.35&subset=small&pair=halves-squares&t=180) | 37/45 | 37/45 | 34 | 3 | 3 | 5 | 3 / 9 / 3 |

F2C17　YOLO11n **−1** · YOLO26s **+1** · RT-DETRv4-S **+2**

F2C24　YOLO11n **+1** · YOLO26s **−1** · RT-DETRv4-S **0**

![片方の方法だけで一致した枠数とカメラ別の未確認の検出数](images/field-pair/campus-results.ja.jpg)

## どの検出を確認する必要があるか

大きさを問わない場合、カメラ17では37個、カメラ24では46個が対象です。カメラ24の1個だけが高さの上限を超えます。未確認の検出は、サイズの指定にかかわらず **すべての対象枠** との照合結果から数えています。未確認でも誤検出とは限りません。

| カメラ · モデル | 全体 | 左右 | 重なり | 9分割 |
| --- | ---: | ---: | ---: | ---: |
| 17 · YOLO11n | 0 | 0 | 1 | 9 |
| 17 · YOLO26s | 0 | 3 | 5 | 13 |
| 17 · RT-DETRv4-S | 15 | 19 | 15 | 23 |
| 24 · YOLO11n | 7 | 49 | 48 | 96 |
| 24 · YOLO26s | 51 | 84 | 82 | 90 |
| 24 · RT-DETRv4-S | 82 | 105 | 105 | 101 |

## ブラウザーでモデルを実行する

YOLO モデルを選び、実行ボタンを押してください。ブラウザーが WebAssembly の実行ファイルとモデルを検証してから、選んだ方法で **960 × 540 の JPEG プレビュー** 2枚を処理します。登録やカメラへのアクセス、インストールは不要です。初回のファイル取得にはインターネット接続が必要です。どちらかの画面の境界をドラッグするか、スライダーで矢印キーを押すと、両方の境界が一緒に動きます。境界付近の枠は A、B、左右に並べた表示で確認できます。

![縮小した2つのプレビューで実際に WASM 推論を行い、共通の境界線で検出を見比べる画面](images/field-pair/campus-actual.ja.jpg)

ブラウザーでの実行結果には、大きさを問わず検出した人物枠の数を表示します。注釈との照合は行いません。時間軸と集計表には引き続き **1920 × 1080 の原画像** での事前評価を表示します。JPEG 圧縮、縮小、ブラウザーのデコードの違いで検出結果は変わり得ます。時刻や推論条件を変えると実行結果が消えます。共有リンクでは設定と時刻だけを復元し、推論は開始しません。RT-DETRv4-S を実行するには手元に研究用サーバーが必要です。

## 画像を見る前に決めた手順

注釈とアーカイブの一覧は選定前に確認しました。映像を取得する前に選定条件と選定結果を公開しました。小さく写った人が多い場面を意図的に選んでいます。探索的な実験であり、独立した場所や評価用に確保した事象での性能は分かりません。

[事前に公開した選定条件 · 44de55f](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/two-view-selection.json) · [two-view-plan.json](../research/two-view-plan.json) · [two-view-selection.json](../research/two-view-selection.json) · [two-view-inputs.json](../research/two-view-inputs.json)

1. ToCaDa のシナリオ2で、余白や解像度の低下が報告されたカメラは映像全体を除外しました。残りのうち、960 × 540 の注釈座標で高さが60以下の person または human の枠が多い上位2台が17と24でした。
2. 開始時刻を1秒ずつ変え、両方の映像で共通の15時点を含む316区間を調べました。各秒で小さな枠の数が少ない側を採り、4個を上限に足しました。合計が最大の区間を選び、同点なら両方に2個以上ある秒が多い区間、さらに同点なら開始が早い区間を採用しました。選んだ **03:00〜03:14** には、両方に2個以上ある時点が14回ありました。
3. 整数秒に直接付けられ、完全に見えると記録され、面積が正の枠を使います。注釈座標を2倍して原画像に対応付けました。時刻の間を補間したり、空欄の分類を補ったり、人物を照合したり、検出結果を使って時刻を合わせたりしていません。
4. 映像ごとに最初に表示されるフレームを基準とし、指定時刻に最も近いフレームを選びました。同じ差なら早い方を採用し、絶対誤差が50 msを超える場合は中止します。下の値は各映像内でのフレーム選択の誤差です。2台のカメラが同時に露光したかどうかは分かりません。

| カメラ | 時間単位 | 最小 µs | 最大 µs | 絶対値の最大 µs |
| --- | ---: | ---: | ---: | ---: |
| F2C17 | 1/30000 | 0 | 0 | 0 |
| F2C24 | 1/30000 | 0 | 0 | 0 |

画像1枚あたりの推論は、全体で1回、左右分割で2回、中央を重ねる場合も2回、格子状の分割で9回です。重ねる場合は左右からそれぞれ幅の9/16を取り、中央の1/8を共有します。画像の端で検出枠を切り詰め、中心がその側にある枠だけを残します。中央線上は右側とします。9分割は重なりません。各画像を640 × 640で入力します。

スコアの下限を0.15、**0.35**、0.51、0.65とし、高い順に検出枠と注釈を一対一で対応付けました。重なりの割合（IoU）は0.50以上が条件です。すべての人物枠を対象に対応付けた後で小さな枠を抽出します。主な比較は下限0.35で小さな枠を対象とします。対応しない検出には注釈のない人も含まれ得るため未確認としています。適合率、事象の再現率、1時間あたりの誤報数は分かりません。

## 画像1枚あたりの処理時間

CPUは1スレッドで、各モデルで2回の予備実行を行い、分割方法の順序を変えながら各画像を3回ずつ処理しました。繰り返しごとに同じ検出結果が返ることを確認しました。入力の準備、推論、出力の解釈、座標の復元にかかった時間を測りました。読み込み、映像のデコード、注釈との照合にかかった時間は含みません。処理時間は端末によって変わります。

各セルは同じモデル・分割方法・カメラで15枚を3回ずつ処理した計45回の中央値です。予備実行6回を除き、モデルの呼び出し3,780回を計測しました。

| モデル · ms | 全体 ×1 | 左右 ×2 | 重なり ×2 | 9分割 ×9 |
| --- | ---: | ---: | ---: | ---: |
| 17 · YOLO11n | 23.0 | 46.9 | 47.1 | 204.8 |
| 17 · YOLO26s | 45.0 | 89.8 | 90.6 | 402.9 |
| 17 · RT-DETRv4-S | 79.6 | 159.3 | 159.7 | 714.0 |
| 24 · YOLO11n | 23.4 | 46.8 | 47.1 | 204.4 |
| 24 · YOLO26s | 45.3 | 90.6 | 90.8 | 401.3 |
| 24 · RT-DETRv4-S | 80.2 | 159.8 | 159.3 | 715.1 |

Darwin arm64 · Python 3.12.11 · OpenCV 4.12.0 · NumPy 2.2.6 · ONNX Runtime 1.32.0 · FFmpeg 8.1.1

## 画像やモデルを使わずに再集計する

リポジトリのルートから Python 3.10 以降で実行します。公開した件数から再集計し、入力一覧のハッシュと保存済みの結果を確認します。この手順では推論を行いません。

数値記録では4ビットの組み合わせごとに枠数だけを保存します。下位から全体、左右、重なり、9分割の一致を表し、個別の位置は残しません。3モデル、2台、4段階のスコア、2種類のサイズ、6通りの分割の組み合わせで288条件です。画面からは各条件を15時点に展開した4,320行のCSVを保存できます。CSVのCPU処理時間は、各フレームを3回処理したときの中央値をマイクロ秒で示します。上の処理時間の表ではカメラごとに45回分の中央値を用いています。

[two-view-runs.json](../research/two-view-runs.json) · [verify_campus.py](../research/verify_campus.py) · [two-view-study.json](../outputs/two-view-study.json)

~~~sh
python3 research/verify_campus.py
python3 -m unittest -q test_campus
~~~

## 手元で推論を再実行する

利用条件を確認し、[モデルの変換手順](detector-trial.ja.md)に従って RT-DETRv4-S を書き出します。Python 3.12 環境に [CPU 用パッケージ](../research/aerial-requirements.txt) をインストールします。study プロファイルでブラウザー用の実行ファイルとモデルを取得し、変換済みグラフを確認します。入力は `work/` 以下の非公開フォルダーに置き、外部に公開しないでください。処理時間を再計測する際は新しいフォルダー名を使います。

FFmpeg と FFprobe が PATH にあり、配布元が HTTP の範囲指定に対応している必要があります。圧縮された2ファイルで約960 MBです。注釈とヘッダーも取得します。2 GB以上の空きを確保してください。CRC32、SHA-256、フレームの時刻、デコードした BGR24 画像30枚のハッシュを確認します。差がある場合は、先にデコーダーのバージョンと映像を確かめてください。最後の2コマンドは任意です。Node.js を使って作業フォルダー内にプレビューを生成し、配布画像とウェブページのハッシュを照合します。

~~~sh
python offline.py prepare --profile study
python research/campus_source.py --prepare campus-run
python research/campus_source.py --check campus-run
python research/campus_frames.py --decode campus-run
python research/campus_trial.py --run campus-run
python research/verify_campus.py --run campus-run
node research/campus-previews.cjs --make campus-run
node research/campus-previews.cjs --check
~~~

[campus_source.py](../research/campus_source.py) · [campus_frames.py](../research/campus_frames.py) · [campus_trial.py](../research/campus_trial.py) · [campus-previews.cjs](../research/campus-previews.cjs)

## 短い観測の空白を調べる2つの追試

追試を2つ計画しました。1つ目では独自の対応付け規則を5通り比較します。2つ目は独自の復帰処理と [Roboflow Trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) に含まれる5つの実装を比べます。合成データでの試験では、最初の観測時に番号を出力しない実装がありました。初回に番号が得られた件数を別に数え、最初の観測をもう1回入力する模擬条件も調べます。どちらも検出結果だけを使い、1秒ごとにリセットします。上の表は各時点での検出結果を示しています。

[one-second-plan.json](../research/one-second-plan.json) · [association-plan.json](../research/association-plan.json)

## データ・コード・重みの利用条件

Thierry Malon, Geoffrey Roman-Jimenez, Patrice Guyot, Sylvie Chambon, Vincent Charvillat, Alain Crouzil, André Péninon, Julien Pinquier, Florence Sèdes, Christine Sénac (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

配布元は顔とナンバープレートにぼかし処理を施したと記載しています。[撮影と同意に関する著者の説明](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/)も参照できます。CC BY 4.0 で公開する抜粋にはシナリオ2の F2C17 と F2C24 から1秒ごとに各15枚を使いました。音声を除き、960 × 540 に縮小し、それぞれ3列5行にまとめて JPEG に再圧縮しました。画面キャプチャにはこの画像と独自の図が含まれます。元の映像、個別の座標、利用者の端末内のファイル名、モデルの重みは配布しません。

[F2C17](../media/campus-17.jpg) · [F2C24](../media/campus-24.jpg) · [ToCaDa / 資料の検証](../research/scene-audit.ja.md)

プロジェクトのコードは [Apache-2.0](../LICENSE) です。リンク先の YOLO モデルには AGPL-3.0 と記載されています。RT-DETRv4 のコードは Apache-2.0 です。チェックポイントと変換後のファイルの条件は別途ご確認ください。リポジトリとデモ用の圧縮ファイルには重みを含めていません。

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292)

<!-- scale-bands -->
## どの大きさで差がついたか

最初の推論の前に30枚の写真に注釈を重ねて確認しました。カメラ17では`fully_visible=1`と記録されていても、駐車中の車の陰から体の一部しか見えない人がいました。カメラ24には画面には映っていても対象となる注釈がない人がいます。事前に選んだ注釈はすべて残し、時刻や位置の補正は行いませんでした。

[事前に公開した追加実験の条件 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/scale-strata-plan.json) · [scale_strata.py](../research/scale_strata.py) · [scale-strata.json](../outputs/scale-strata.json)

映像の確認後、モデルの実行前に高さを3段階に分けることを決めました。hは960 × 540の注釈座標における元の枠の高さで、距離や遮蔽の程度は判断できません。スコア下限は0.35です。各セルは画面全体 → 左右に2分割 → 中央を重ねる方法の順で一致数を示します。カメラ17で40を超え60以下の枠は1つだけです。

**境界にある注釈が1件あります。** 事前計画では座標を倍精度浮動小数点数で読み、カメラ24の枠を20・18・7件と集計しました。追加の推論を始める直前の検査で差が見つかり、処理を止めました。元の小数のまま差を取ると高さが20.000000000000001となり、倍精度に変換してから差を取ると20となる枠が1つあります。下の表は元の小数を使った19・19・7件です。デモでは2通りの計算を切り替えられます。高さ別のグラフから、各18行を収めた計36行のCSVを保存できます。どちらも全288セルを独立に検算しました。カメラ24の合計45件、カメラ17の全数値と主要な比較結果は同じです。

| カメラ | 高さ | 注釈数 | YOLO11n | YOLO26s | RT-DETRv4-S |
| --- | ---: | ---: | ---: | ---: | ---: |
| F2C17 | 0 < h ≤ 20 | 26 | 0 → 2 → 1 | 0 → 2 → 3 | 12 → 11 → 12 |
| F2C17 | 20 < h ≤ 40 | 10 | 0 → 3 → 3 | 3 → 4 → 5 | 4 → 5 → 6 |
| F2C17 | 40 < h ≤ 60 | 1 | 0 → 1 → 1 | 1 → 1 → 0 | 1 → 1 → 1 |
| F2C24 | 0 < h ≤ 20 | 19 | 0 → 1 → 0 | 0 → 5 → 4 | 3 → 12 → 12 |
| F2C24 | 20 < h ≤ 40 | 19 | 0 → 11 → 13 | 10 → 19 → 19 | 18 → 19 → 19 |
| F2C24 | 40 < h ≤ 60 | 7 | 5 → 6 → 6 | 7 → 7 → 7 | 6 → 6 → 6 |

[![2台の映像で注釈の高さを3段階に分けた実際の比較画面](images/field-pair/campus-height.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ja&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)

追加実験では検証済みのフレームに対してさらに1,260回推論しました。大きな枠も含めて対応付けてから、小さな枠だけを分けました。3段階を合計するとスコア0.35の小さな枠の集計96セルをすべて復元できます。前処理と集計を別に実装し、3段階の全288セルでも一致を確認しました。CSVには3 × 3分割の結果と片方の方法だけで一致した件数も含みます。

最後のコマンドは先の実験を終えてから同じ作業フォルダーで実行します。

~~~sh
python3 research/scale_strata.py
python3 research/scale_strata.py --csv
python3 -m unittest -q test_scale_strata
python research/scale_strata.py --run campus-run
~~~
<!-- /scale-bands -->

<!-- one-second -->
## 1秒間の追跡実験

**事前に測定した結果です。** 演出した場面の映像から、追跡器に渡す途中の観測だけを意図的に除きました。撮影は続いています。実際の遮蔽に対する性能を測るには別の映像が必要です。

[1秒間の追跡を比較](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ja&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [実験方法と集計を見る](one-second.ja.md)
<!-- /one-second -->
