[English](fall-transfer.md) · [한국어](fall-transfer.ko.md) · [**日本語**](fall-transfer.ja.md)

# 動きも見ると誤検出が減った。転倒の見逃しは？

[判定の変化を見る](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja) · [転倒だけを見る](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&activity=Fall) · [事前の計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f85bf6bf8e7579071ff2afc9f9a30f36cbad9f10/research/hare-plan.json) · [集計表](../outputs/hare-results.json)

> 研究用です。実際の安全判断には使用しないでください。ブラウザには計算済みの集計結果だけを読み込み、映像は表示しません。

**日常動作69本の誤検出は40本から11本に減りました。一方、演技による転倒18本のうち検出できた映像も13本から5本に減りました。** 動きを考慮した方式では、転倒10本を見逃し、3本で判定を保留しました。全87本での保留は1本から6本に増えています。今回の小規模な外部評価では、誤検出と見逃しの両方を見る必要があります。

<picture>
  <source media="(max-width: 640px)" srcset="images/fall-transfer/phone.ja.jpg">
  <img src="images/fall-transfer/paths.ja.jpg" alt="日常動作69本について、姿勢のみと動きも考慮した判定を線と3行3列の表で結んだ画面" width="100%">
</picture>

事前に定めた条件はYOLO11n-pose、遮蔽なし、毎秒5回の姿勢推定です。6人が演じた転倒18本と日常動作69本を集計しました。最初の2行が主な比較で、最後は映像全体を使った参考値です。

| 判定方法 | 転倒の検出 / 18 | 日常動作の誤検出 / 69 | 保留した転倒 + 日常動作 | 適合率 | 再現率 | 保留率 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 姿勢のみ | 13 | 40 | 0 + 1 | 24.5% | 72.2% | 1.1% |
| 直前の動きも考慮 | 5 | 11 | 3 + 3 | 31.3% | 27.8% | 6.9% |
| 映像全体の軌跡 | 7 | 13 | 0 + 3 | 35.0% | 38.9% | 3.4% |

## 日常動作の判定はどう変わったか

数字は映像の本数です。各行を横に読むと、姿勢のみで同じ判定だった映像が、動きも考慮するとどう分かれたかが分かります。次の表は各方式が候補とした本数です。

| 姿勢 ↓ / 動き → | 候補 | 候補なし | 判定保留 |
| --- | ---: | ---: | ---: |
| 候補 | 6 | 33 | 1 |
| 候補なし | 5 | 22 | 1 |
| 判定保留 | 0 | 0 | 1 |

姿勢だけで転倒と誤検出した日常動作40本のうち、動きも見ると33本が候補から外れ、6本は候補のまま、1本は保留になりました。別の日常動作5本が新たに候補になっています。姿勢だけで検出した転倒13本のうち、両方式で検出できたのは3本でした。動きを考慮すると8本を見逃し、2本を保留した一方、姿勢のみでは見逃した転倒を2本検出しました。

| 動作 | 映像数 | 姿勢のみ | 直前の動きも考慮 | 映像全体の軌跡 |
| --- | ---: | ---: | ---: | ---: |
| [体を低くする](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&activity=NGD) | 18 | 13 | 0 | 5 |
| [起き上がる](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&activity=NGU) | 18 | 16 | 2 | 2 |
| [座る](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&activity=SIT) | 15 | 2 | 3 | 0 |
| [歩く](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&activity=WALK) | 18 | 9 | 6 | 6 |

## 参加者を変えると差はどれだけ動くか

矢印は姿勢のみから動きも考慮した場合への本数の変化です。最初の2群の参加者は重複せず、3行目は両群から5人を抽出した結果です。1人ずつ外した場合の範囲は参加者への依存度を表し、信頼区間ではありません。

| 対象 | 転倒の検出 | 日常動作の誤検出 | 判定保留 |
| --- | ---: | ---: | ---: |
| [明室](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&cohort=DAY) | 6 → 2 / 9 | 22 → 5 / 36 | 1 → 3 / 45 |
| [暗室](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&cohort=NIGHT) | 7 → 3 / 9 | 18 → 6 / 33 | 0 → 3 / 42 |
| [全5動作](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&cohort=complete) | 10 → 5 / 15 | 32 → 9 / 60 | 1 → 6 / 75 |

| 直前の動きを加えたときの差（ポイント） | 6人全員 | 1人除外時の最小値 | 1人除外時の最大値 |
| --- | ---: | ---: | ---: |
| 転倒の検出率 | -44.44 | -60.00 | -33.33 |
| 日常動作の誤検出率 | -42.03 | -47.37 | -35.09 |
| 保留率 | +5.75 | +4.17 | +6.94 |

## 姿勢推定モデル、観測頻度、隠し方を変えると

11nはYOLO11n-pose、26nはYOLO26n-poseです。利用可能な姿勢は抽出したフレーム数で数えます。右側3列は映像の本数で、左が姿勢のみ、右が直前の動きも考慮した判定です。

| 入力 | Hz | 利用可能な姿勢 | 転倒の検出 / 18 | 日常動作の誤検出 / 69 | 判定保留 / 87 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [11n · 遮蔽なし](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=fall&input=intact&step=1#hRecord) | 5 | 2525 / 3290 | 13 → 5 | 40 → 11 | 1 → 6 |
| [11n · 映像](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=fall&input=blackout&step=1#hRecord) | 5 | 2129 / 3290 | 11 → 6 | 35 → 23 | 2 → 7 |
| [11n · 関節](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=fall&input=censor&step=1#hRecord) | 5 | 2253 / 3290 | 13 → 6 | 37 → 26 | 4 → 11 |
| [11n · 遮蔽なし](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=fall&input=intact&step=2#hRecord) | 2.5 | 1268 / 1662 | 12 → 5 | 37 → 11 | 1 → 9 |
| [11n · 映像](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=fall&input=blackout&step=2#hRecord) | 2.5 | 1071 / 1662 | 10 → 5 | 31 → 13 | 2 → 13 |
| [11n · 関節](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=fall&input=censor&step=2#hRecord) | 2.5 | 1131 / 1662 | 11 → 5 | 34 → 17 | 4 → 14 |
| [26n · 遮蔽なし](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=multi&input=intact&step=1#hRecord) | 5 | 2660 / 3290 | 14 → 5 | 45 → 15 | 2 → 5 |
| [26n · 映像](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=multi&input=blackout&step=1#hRecord) | 5 | 2237 / 3290 | 10 → 5 | 38 → 23 | 2 → 8 |
| [26n · 関節](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=multi&input=censor&step=1#hRecord) | 5 | 2391 / 3290 | 14 → 5 | 42 → 20 | 5 → 8 |
| [26n · 遮蔽なし](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=multi&input=intact&step=2#hRecord) | 2.5 | 1336 / 1662 | 11 → 2 | 41 → 11 | 3 → 8 |
| [26n · 映像](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=multi&input=blackout&step=2#hRecord) | 2.5 | 1127 / 1662 | 10 → 5 | 35 → 17 | 3 → 15 |
| [26n · 関節](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&model=multi&input=censor&step=2#hRecord) | 2.5 | 1198 / 1662 | 11 → 4 | 37 → 16 | 6 → 13 |

**判定に使える姿勢が増えても、検出できた転倒の本数は同じでした。** 遮蔽なしの5 Hzでは、利用できた姿勢がYOLO11n-poseの2,525回からYOLO26n-poseの2,660回に増えましたが、動きも考慮した方式で検出できた転倒はどちらも5本でした。YOLO11n-poseに入力する前に画面下部を隠すと、人物を検出できなかった回数は430回から752回に増えます。姿勢推定後に関節だけを除外しても430回のままです。

## この比較から分かること

室内の隅に固定したカメラで、1人が一つの動作をする様子を撮影した映像です。転倒は監督者の立ち会いのもと、マットの上で演じてもらっています。カメラの識別番号や転倒の開始時刻は公開されていません。集計の単位は**動作名が付いた映像1本**です。どこかで一度でも転倒の候補になれば検出と数えるため、転ぶ前に反応していた可能性もあります。検出までの時間、1時間当たりの誤報数、混雑した場所での性能は判断できません。

[HARE](https://doi.org/10.5281/zenodo.24432867)のテスト用映像から、二つの撮影条件で参加者が重ならないように選びました。暗い室内のテスト用データには、明るい室内の学習用と検証用にそれぞれ1人ずつ、同じ参加者が含まれていました。この2人と参加者が不明の映像を除くと、明るい室内で782本、暗い室内で646本が残ります。両者は参加者と録画モードも異なるため、結果の差が照明だけによるものかは分かりません。

| 抽出の内訳 | 明るい室内・カラー | 暗い室内・白黒 |
|---|---:|---:|
| 元の分割表でテスト用に指定された映像 | 864 | 1,439 |
| 参加者が不明 | 82 | 26 |
| もう一方の撮影にも参加した人の映像 | 0 | 767 |
| 参加者が判明し、両条件で重複しない映像 | 782 | 646 |
| 今回の対象者数 | 3 | 3 |
| 演技による転倒 / 日常動作 | 9 / 36 | 9 / 33 |

[抽出コード](../research/hare_sample.py)はファイルのパス全体を使います。暗い室内の映像では、別のフォルダに同名のファイルがある組が133組ありました。圧縮ファイルにはあるものの、分割表に載っていない1本は対象外です。内容が重複するファイルや過去の実験と同じファイルはハッシュで除きました。別の角度から同じ場面を撮ったかどうかまでは、ハッシュでは判断できません。

参加者ごとに、各動作の映像が3本以上あることを条件としました。座る動作だけがない場合も含めました。参加者と動作の組ごとに、あらかじめ決めた文字列とパスから求めたSHA-256の値で並べ、先頭から3本ずつ選んでいます。座る映像がない1人を除き、全5動作がそろう5人だけの集計も75本の表示で確認できます。動作別の本数をそろえているため、適合率もこの標本構成に左右されます。

## 三つの判定方法

- **姿勢のみ**では、上体の傾きと横方向のずれが一度でも基準を超えれば候補とします。判定に使える姿勢が最低1回必要です。
- **直前の動きも考慮**する方式には、現在と過去の姿勢だけを入力する時間畳み込みネットワーク（TCN）を使いました。姿勢を連続3回観測できた時点から、出力値が0以上であれば候補とします。
- **映像全体の軌跡**を使う方式は、上体の傾きや上下方向の移動などを線形モデルに入力します。独自の大きさの基準を満たす姿勢が3回以上必要です。映像を最後まで見るので、リアルタイムの検出時刻は出せません。

学習が必要な二つの方式には、GMDCSA-24 v2.0の最初の3人の映像48本を使いました。HAREでの再学習やしきい値の調整は行っていません。姿勢推定モデルごとに比較を分け、各比較では三つの方式に同じ関節座標を入力します。[過去の集計を再計算するコード](../research/hare_regression.py)で、GMDCSA-24の37本とCAUCAFall v5の100本から既報の表48件をすべて再現しました。

丸めたスコアが0.25以上の人物枠が一つだけ残ることが条件です。枠がゼロまたは複数なら観測欠落として扱います。最初の二つの方式は、左右の肩と腰の4点すべてに0.30以上の信頼度が必要です。顔の座標は破棄し、映像をまたぐ追跡や顔照合は行いません。

### どの段階で情報を隠すか

[映像の下部を隠す](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&input=blackout#hLayers)場合は、縦横比を保って余白を加えた960 × 540の画面の下35%を黒く塗り、改めて姿勢を推定します。[下部の関節を除外](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ja&input=censor#hLayers)する場合は、元の映像から姿勢を推定した後、同じ範囲の関節座標だけを消します。前者では人物自体を検出できなくなる場合があります。後者では元の人物検出の結果が保たれます。2.5 Hzでは5 Hzの観測値を1回おきに使います。人が手前を横切る状況や実際の通信障害を測定したものではありません。

![三つの判定方法と、情報の隠し方別に使える姿勢の数。Chromeのダークモードで撮影。](images/fall-transfer/coverage.ja.jpg)

判定の組み合わせを示す表では、選んだ動作の映像をすべて分母に含めます。強調表示した説明の分母は、選択した**行**の本数です。方式ごとの転倒の検出率は転倒映像のうち候補になった割合、日常動作の誤検出率は日常動作の映像のうち候補になった割合です。どちらも保留を分母に含めます。適合率は候補のうち転倒だった割合で、候補がなければ算出できません。保留率の分母は対象の全映像です。

## 再現方法

リポジトリ直下で次のコマンドを実行すると、ネットワークやモデル、映像を使わずに公開表の合計とチェックサムを確認できます。この確認だけでは推論を再現したことにはなりません。

```sh
python3 research/hare_report.py
python3 research/hare_verify.py
python3 -m unittest test_hare
```

推論をやり直す場合は、[提供者の利用上のお願い](https://zenodo.org/records/24432867/files/README.md?download=1)と[モデルの利用条件](https://www.ultralytics.com/license)を先に確認し、リポジトリの外に非公開の作業フォルダを用意してください。次の例はPOSIXシェル、Python 3.12、Node.js、FFprobeを使います。[2回の計測記録](../outputs/hare-repeats.json)の環境はPython 3.12.11, NumPy 2.2.6, OpenCV 4.12.0, ONNX Runtime 1.32.0 (CPU), FFprobe 8.1.1, Node.js v25.4.0です。前処理とスレッド設定は[計測コード](../research/hare_measure.py)で確認できます。

```sh
set -eu
umask 077
d=$(mktemp -d)
python3.12 -m venv "$d/env"
. "$d/env/bin/activate"
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
python research/hare_fetch.py --metadata "$d/tables" --fetch-tables
python research/hare_fetch.py --metadata "$d/tables" --pose-weights "$d/models" --clips "$d/clips"
for run in a b; do
  python research/hare_measure.py --metadata "$d/tables" --clips "$d/clips" \
    --models "$d/models" --output "$d/$run.json"
done
python research/hare_verify.py --runs "$d/a.json" "$d/b.json"
python research/hare_report.py "$d/a.json"
```

最初のダウンロードでは説明書と表だけを取得します。次に二つのモデルと選んだ映像に必要な範囲だけを取得します。部分取得ができない場合は、配布元の圧縮ファイルを検証して `$d/clips/HARE/` 以下に展開し、[抽出の検証](../research/hare_sample.py)に `--metadata` と `--clips` を指定してください。既存のファイルとハッシュが異なる場合は停止します。実行環境によってハッシュが変わった場合は件数も照合してください。検証後、不要な元データは削除してください。

## 出典と利用条件

R. Rabbi, F. M. Siraj, U. M. Chaman, A. Noor, Z. Ahmed & A. N. Zereen (2026). [HARE. An Indoor CCTV Video Dataset for Fall Detection under Bright and Dark Lighting Sessions](https://doi.org/10.5281/zenodo.24432867).

配布元の記録は2026年12月8日更新のリビジョン7です。映像のライセンスは[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)です。研究目的に限って使用し、出典を明記し、参加者の身元を調べないという提供者の要請に従っています。映像の一部を選び、入力条件を変えて姿勢を推定し、集計した結果だけを公開しました。HAREの映像、静止画、関節座標、映像別の結果や参加者の識別子は配布しません。

独自に作成したコードは[Apache-2.0](../LICENSE)です。二つのONNXモデルには別途AGPL-3.0の条件が適用され、重みは同梱していません。[YOLO11n-pose](https://huggingface.co/mobilint/YOLO11n-pose/tree/b7515e6c4ff0d30d5b3893dd668df2b2570fb581) · [YOLO26n-pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1)。[時系列モデルの重み](../expanded-head.json)には出典として[Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216)とCC BY 4.0の表記があります。
