# 4チャンネルを30分間、安定して処理できるか

[English](worker-endurance.md) · [한국어](worker-endurance.ko.md) · [日本語](worker-endurance.ja.md)

<!-- half-hour-workers -->
## 試験ごとの結果

16項目をすべて満たしたのは、ワーカー1つで **60分中0分**、2つで **60分中60分** でした。30分を通して合格したのはそれぞれ **2回中0回**、**2回中2回** です。2回とも合格した場合に限り、継続の基準を満たします。同じMac 1台で公開映像4本を繰り返し再生した結果です。

[![30分間の試験4回と、同じ分におけるワーカー数別の条件判定を示す実際の画面](images/browser-workers/long.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=shown#worker-minutes)

[全120分を比較](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) · [最後の1分間の処理時間](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=4&longMinute=30&longMeasure=delay#worker-minutes)

スコアを表示できる姿勢更新のうち実際に表示された割合は、ワーカー1つで 0/5,251 (0.0%)、2つで 17,582/19,798 (88.8%) でした。処理の速さによって対象となる更新回数が変わります。全体の表示率が高くても、基準を満たさなかった分の判定は変えません。検出精度は別の試験で評価する必要があります。

| 試験 | ワーカー数 | 全項目合格 | 最長連続合格（分） | 最低表示率 | 表示率の中央値 | 画面更新 | 入力から更新のP95（ms） |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=1&longMinute=1&longMeasure=shown#worker-minutes) | 1 | 0/30 | 0 | 0.0% | 0.0% | 10,577 | 182.8 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) | 2 | 30/30 | 30 | 87.7% | 89.1% | 20,559 | 187.2 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=3&longMinute=1&longMeasure=shown#worker-minutes) | 2 | 30/30 | 30 | 87.8% | 89.1% | 20,586 | 186.4 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=4&longMinute=1&longMeasure=shown#worker-minutes) | 1 | 0/30 | 0 | 0.0% | 0.0% | 10,533 | 183.5 |

試験番号を選ぶと、最初に基準を下回った分が開きます。全項目を満たした場合は1分目です。最低表示率と中央値には各分の表示率30個を使いました。入力から更新までの時間は、ブラウザーが表示要素を書き換えるまでを測りました。

### どの条件を満たさなかったか

各条件を満たさなかった分の数です。ワーカー数の次の4列は処理間隔とスコアに関する条件です。観測機会は12項目のうち1項目以上を満たさなかった分を1回だけ数えます。同じ分が複数の列に含まれることがあります。

| 試験 | ワーカー数 | 姿勢の間隔 | 表示率 | 新規スコア | 他画面の間隔 | 観測条件1つ以上 | 比較不可 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=1&longMinute=1&longMeasure=fresh#worker-minutes) | 1 | 30 | 30 | 30 | 0 | 0 | 0 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=fresh#worker-minutes) | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=3&longMinute=1&longMeasure=fresh#worker-minutes) | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=4&longMinute=1&longMeasure=fresh#worker-minutes) | 1 | 30 | 30 | 30 | 0 | 0 | 0 |

### 最初と最後の5分間

各分を均等に扱いました。表示率は各分の割合の平均、更新回数は4画面の合計を1分あたりに直した値です。差は四捨五入する前の最後の5分と最初の5分の差です。機器の温度と消費電力は測っていません。

| 試験 | ワーカー数 | 表示率・最初 | 表示率・最後 | 差（ポイント） | 更新・最初 | 更新・最後 | 差 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=1&longMinute=1&longMeasure=update#worker-minutes) | 1 | 0.0% | 0.0% | 0.00 | 353.0 | 353.0 | 0.00 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=update#worker-minutes) | 2 | 88.7% | 88.8% | +0.11 | 682.4 | 685.6 | +3.20 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=3&longMinute=1&longMeasure=update#worker-minutes) | 2 | 88.8% | 88.9% | +0.09 | 685.2 | 687.4 | +2.20 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=4&longMinute=1&longMeasure=update#worker-minutes) | 1 | 0.0% | 0.0% | 0.00 | 350.2 | 352.8 | +2.60 |

### ブラウザーで測った更新間隔

以下はブラウザーが表示を書き換えた時刻から求めた値です。30分間で分や映像の繰り返しをまたぐ間隔も含みます。開始から最初の更新までと、最後の更新から終了までは別に示しました。破棄した応答は画面に反映されません。これらの数値は16項目の判定には使っていません。

| 試験 | 画面 | 開始から（ms） | 終了まで（ms） | 間隔P95（ms） | 最長間隔（ms） | ループ境界 | 破棄 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | 火災 | 193.1 | 385.4 | 673.6 | 1345.3 | 200 | 53 |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | 車両 | 348.7 | 230.9 | 673.6 | 1350.7 | 225 | 60 |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | ヘルメット | 500.2 | 78.4 | 673.7 | 1343.1 | 200 | 47 |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | 姿勢 | 673.0 | 568.0 | 674.9 | 1344.9 | 276 | 78 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | 火災 | 43.9 | 204.4 | 518.4 | 1051.0 | 200 | 80 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | 車両 | 197.8 | 45.9 | 518.5 | 1039.8 | 225 | 65 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | ヘルメット | 346.9 | 391.1 | 520.2 | 1033.0 | 200 | 70 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | 姿勢 | 45.3 | 103.3 | 189.2 | 391.3 | 277 | 189 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | 火災 | 159.6 | 5.9 | 516.7 | 1061.9 | 200 | 74 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | 車両 | 317.5 | 340.0 | 515.3 | 1042.4 | 225 | 67 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | ヘルメット | 469.8 | 187.3 | 516.8 | 1028.7 | 200 | 64 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | 姿勢 | 152.5 | 91.0 | 188.5 | 380.0 | 277 | 193 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | 火災 | 167.6 | 595.6 | 678.3 | 1371.6 | 200 | 63 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | 車両 | 324.8 | 439.1 | 678.5 | 1350.4 | 225 | 62 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | ヘルメット | 478.7 | 287.2 | 678.1 | 1353.5 | 200 | 59 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | 姿勢 | 658.1 | 112.3 | 678.5 | 1375.0 | 276 | 70 |

### 公開記録で検算する

macOS · Apple silicon · Chrome 159.0.8154.59 · WASM

4回とも中断や再試行はありませんでした。画面更新は62,255回、ループ境界は3,606回、破棄した応答は1,294件でした。タブは常に表示され、古い結果や別の入力の結果を誤って表示した例はありませんでした。全120分を比較でき、別の手順で再計算した1,920項目の判定もすべて一致しました。測定中は別のブラウザー試験やモデル推論を実行していません。通常のシステム負荷は管理していません。

[測定時のコミット](https://github.com/aetherion-dt/aetherion-edge-vision/tree/f5524b428e872ccb7eadb8e6e91d9f6ca9bbcb99) · [時刻の記録](../research/worker-endurance-runs.json) · [集計結果](../outputs/worker-endurance.json) · [検算コード](../research/verify_endurance.py)

計測後にデモのメニューを変更しました。検証時にはこの計測に限って[当時のメニューのコード](../research/worker-v1/navigation.js.txt)を読み、記録したSHA-256と照合します。計測時刻と集計値は変わっていません。

Python 3.10以降で、保存したブラウザー時刻から結果を再計算できます。映像やモデルは読み込みません。Gitの全履歴を取得した場合は `--git-sources` を付けると測定時のコミットのファイルも検証できます。時刻の記録には映像フレームは含まれません。

~~~sh
python3 research/verify_endurance.py
python3 -m unittest -q test_worker_endurance
~~~

- 時刻の記録 SHA-256　`f29a60ca813e285b6461106fd3c94d2b823885f2ee90cc82aa223751a086fbca`
- 集計結果 SHA-256　`cc504734bfda088fd246b62ab48983b75002763f15f2f386b1500802a9e0e227`

## 測定前に決めた試験方法
<!-- /half-hour-workers -->

[1分間の試験を56回行った実験](browser-workers.ja.md)では、姿勢推定を専用のワーカーに割り当てると、公開映像4本を同時に再生しても基準を満たしました。その状態が30分間続くかを調べます。試験の順序と判定基準は実施前に決め、前回の結果とは分けて集計します。

## 試験の順序

試験ごとにChromeを新しく起動し、火災・車両・ヘルメット・姿勢の4画面をすべて表示して等速で再生します。タブは前面に置きます。各画面が3回以上更新されたら、さらに4秒待ちます。ワーカーが1つのときは4チャンネルを順番に処理します。2つのときは2番目のワーカーを姿勢推定専用にします。各ワーカーで使うWebAssemblyのスレッドは1本です。

| 組 | 前半の30分 | 後半の30分 |
| --- | --- | --- |
| 1 | 試験1 · ワーカー1つ | 試験2 · ワーカー2つ |
| 2 | 試験3 · ワーカー2つ | 試験4 · ワーカー1つ |

## どこまで続けば合格か

同じ構成で2回試し、両方とも **30分間、毎分16項目すべて** を満たすことを条件とします。1分でも基準を下回れば合格にはしません。結果が画面に反映された時刻で1分ずつに区切ります。入力を読み取ったのが直前でも、ちょうど60秒で表示された結果は2分目に数えます。分の境目で再生やモデルの状態をリセットしません。同じ組の1分目同士、2分目同士という順に比較します。120区間は4回の試験から得た繰り返し測定です。

- **処理間隔とスコア表示の4項目**　同じ再生区間で観測した再生位置の間隔について、95パーセンタイルが姿勢では500ms以下、ほかの3チャンネルではそれぞれ1,500ms以下であること。姿勢のスコアを表示できる更新のうち85%以上で実際に表示され、かつ新たなスコアが毎分90件以上あること。
- **観測機会の12項目**　姿勢を除く3チャンネルで、1秒間に異なる時刻を1回以上、または2回以上観測できる開始時点の割合を求めます。再生位置と入力フレームの時刻で別々に計算します。ループ、時刻の逆行、分の境目をまたぐ区間は使いません。ワーカー1つの基準値と比較する値がいずれも正で、低下幅が5ポイント以内なら合格です。判定には丸める前の分数を使います。
- **欠測の扱い**　チャンネルや1分間の記録が片方でも欠けた場合、その1分は両方とも不合格とします。分母がゼロなら該当項目は不合格です。無効な試行や中断は別に記録し、有効な試行は結果にかかわらずすべて残します。
- **補足の記録**　各分の最小値と中央値、最初と最後の5分間を比較します。分の境目も含めた画面ごとの最長更新間隔、入力から表示までの時間を求めます。ループの回数と破棄した応答の数は分ごとに記録します。

イベント検出の正確さや発熱、消費電力は測りません。ほかの処理による負荷は制御できず、別の機器でも同じ結果が得られるかは個別に検証する必要があります。初期設定はワーカー1つのままです。

## 手元で実行する

Python 3.10以上、Node.js、npm、Chrome、curlが必要です。変更を加えていないプロジェクトの最上位フォルダーから始めてください。最初のターミナルでは各配布元の条件に従ってファイルを取得し、ローカルサーバーを起動します。以前の1分間の試験用に復元したフォルダーには今回のツールがありません。

~~~sh
python3 -m unittest -q test_worker_endurance test_workers
npm install --prefix work/endurance-tools --ignore-scripts playwright-core@1.66.0
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

2つ目のターミナルもプロジェクトの最上位で開き、新しい試験名を使います。準備を含めて2時間強かかります。計測中は別の推論やブラウザーのテストを控えてください。検算にはPythonの標準ライブラリだけを使います。カメラや手元の動画へのアクセスは求めません。

~~~sh
export NODE_PATH="$PWD/work/endurance-tools/node_modules"
node research/measure-workers.cjs http://127.0.0.1:8787/ local-30m --endurance
python3 research/verify_endurance.py --run local-30m
~~~

[試験計画のJSON](../research/worker-endurance-plan.json) · [判定基準](../research/worker-plan.json) · [モデルと映像の利用条件](../media/SOURCES.ja.md)
