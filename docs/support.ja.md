[English](support.md)　·　[한국어](support.ko.md)　·　**日本語**

# 得点を補正すると、見つかる人は増えるか

[**カメラ8台で比較**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=audit) · [なぜ0.00893が128.86に？](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=score) · [事前計画](../research/support-plan.json) · [JSON](../outputs/tiles-support.json) · [Python](../research/support_report.py)

検出後に枠の得点を計算する式だけを変えました。先に調べた MEVA の3台では、YOLO26s が注釈を **18件新たに拾い、1件を取りこぼしました**。キャンパスの5台では **新しく拾えた注釈はなく、1件を取りこぼしました**。得点に上限を設けても、対応する注釈が一貫して増えるわけではありません。デモの既定値は変えていません。

[![カメラ8台で比較](images/tiles/audit.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=audit)

## きっかけは1枚の画像

G424 の113秒の画像で、入力の最高点が0.00893の候補群が、統合後は **128.86** で首位になりました。補正後は **37件中27位** です。最大12枠、IoU 0.50以上の条件で、補正前後とも **7件のうち同じ5件** が注釈に対応しました。対応のない枠に人がいないとは判断できません。

[![なぜ0.00893が128.86に？](images/tiles/score.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=score)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 拡大・枠を追加](../media/SOURCES.ja.md#tiles-credits)

MEVA の元の実験とキャンパスの2本は以前に確認した資料です。上の得点を見た後、発生頻度や新しい順位を調べる前に[検証計画](../research/support-plan.json)を公開しました。ToCaDa のシナリオ1は、映像を見る前にファイル一覧と注釈数で3台を選びました。探索的な検証です。

## 最大12枠まで残した場合

1台につき毎秒1枚、注釈のない時点も含めました。両モデルは同じ映像を使用しています。モデル間の数値は合算しません。矢印付きのシナリオ別の行は ToCaDa の内訳です。注釈は1枚の画像上の枠1個を指し、同じ人が繰り返し現れることがあります。

| 検出器 | 資料 | 1超のコマ / 全体 | 1超の枠 / 残った枠 | C=0 | 両方 | 注釈 | F3 | 補正後 | 新規 / 逸失 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | MEVA | 109 / 900 | 137 / 7,605 | 146 | 136 | 3,629 | 1,927 | 1,944 | +18 / −1 |
| YOLO26s | ToCaDa | 197 / 1,467 | 215 / 14,174 | 232 | 213 | 1,056 | 635 | 634 | 0 / −1 |
| YOLO26s | ↳ 2 | 142 / 600 | 158 / 7,120 | 165 | 157 | 942 | 545 | 544 | 0 / −1 |
| YOLO26s | ↳ 1 | 55 / 867 | 57 / 7,054 | 67 | 56 | 114 | 90 | 90 | 0 / 0 |
| YOLO11n | MEVA | 45 / 900 | 45 / 8,900 | 45 | 45 | 3,629 | 1,550 | 1,561 | +11 / 0 |
| YOLO11n | ToCaDa | 56 / 1,467 | 57 / 15,823 | 59 | 55 | 1,056 | 585 | 584 | 0 / −1 |
| YOLO11n | ↳ 2 | 19 / 600 | 20 / 7,190 | 24 | 20 | 942 | 494 | 493 | 0 / −1 |
| YOLO11n | ↳ 1 | 37 / 867 | 37 / 8,633 | 35 | 35 | 114 | 91 | 91 | 0 / 0 |

1超は補正前の F3 得点で数えました。C=0 はスケール空間のピークで重みの合計が0だった場合、「両方」はそのうち得点が1を超えた枠の数です。大きさの重みを使わない F2 でも、YOLO26s は両データで各1回、YOLO11n は ToCaDa で1回、1を超えました。F2 の最高点は1.1262でした。重みが0の候補を除くだけでは上限を保証できません。

## 変えたのはどの計算か

全体と重なりのある分割画像4枚を別々に解析し、F3 のピーク、候補群、座標は固定します。各画像で「重み × 人物の得点」の最大値を取り、5枚分を足した値が A です。重みだけの最大値を同様に足した値が U です。候補のない画像は0とします。候補群での最高点を M とすると A ≤ M U なので、下の2つの補正式はいずれも M を超えません。ε は0.000001です。

| 方式 | 式 |
| --- | --- |
| F3 | `A / (C + ε)` |
| aligned | `A / (max(C, U) + ε)` |
| floor | `A / (max(1, C, U) + ε)` |
| omit | `F3 if C > 0` |

同点なら元の順を保ちます。下表の首位変化と構成変化は **aligned** で首位または上位12枠の顔ぶれが変わったコマ数です。後ろの4列は各方式で IoU 0.50以上となった注釈との対応数です。omit では残る枠が減ることがあります。

| 検出器 | 資料 | 首位変化 | 構成変化 | F3 | aligned | floor | omit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | MEVA | 139 | 116 | 1,927 | 1,944 | 1,949 | 1,937 |
| YOLO26s | ToCaDa | 235 | 146 | 635 | 634 | 635 | 636 |
| YOLO11n | MEVA | 52 | 110 | 1,550 | 1,561 | 1,568 | 1,553 |
| YOLO11n | ToCaDa | 86 | 42 | 585 | 584 | 584 | 585 |

## 上限によって結果が逆転

表の数値は補正後の対応数から F3 の対応数を引いた差です。各列は「枠の上限 / IoU の下限」です。4枠・0.50ではどちらの資料でも両モデルで増え、12枠ではキャンパスの両モデルが各1件減りました。24枠でのキャンパスの6条件はいずれも差がありません。主な比較には事前に決めた12枠を用います。

| 検出器 | 資料 | 4/0.30 | 4/0.50 | 4/0.70 | 12/0.30 | 12/0.50 | 12/0.70 | 24/0.30 | 24/0.50 | 24/0.70 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | MEVA | +82 | +68 | +9 | +20 | +17 | +2 | 0 | +1 | 0 |
| YOLO26s | ToCaDa | +14 | +12 | +9 | −3 | −1 | +1 | 0 | 0 | 0 |
| YOLO11n | MEVA | +36 | +25 | +2 | +15 | +11 | +2 | +2 | +1 | 0 |
| YOLO11n | ToCaDa | +4 | +2 | 0 | −1 | −1 | 0 | 0 | 0 | 0 |

<details>
<summary>カメラごとの結果・最大12枠、IoU 0.50以上</summary>

| 検出器 | カメラ | コマ | 1超のコマ | 1超の枠 | C=0 | 最高点 | 首位変化 | 構成変化 | 注釈 | F3 | 補正後 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | G340 | 300 | 32 | 39 | 42 | 5,098.33 | 36 | 16 | 879 | 370 | 372 |
| YOLO26s | G424 | 300 | 67 | 85 | 89 | 12,793.58 | 90 | 99 | 2,326 | 1,236 | 1,251 |
| YOLO26s | G423 | 300 | 10 | 13 | 15 | 161.44 | 13 | 1 | 424 | 321 | 321 |
| YOLO26s | F2C17 | 300 | 103 | 118 | 119 | 61,367.42 | 117 | 54 | 583 | 304 | 303 |
| YOLO26s | F2C24 | 300 | 39 | 40 | 46 | 17,250.08 | 53 | 62 | 359 | 241 | 241 |
| YOLO26s | F1C1 | 289 | 19 | 21 | 30 | 937.70 | 22 | 25 | 33 | 31 | 31 |
| YOLO26s | F1C2 | 289 | 17 | 17 | 16 | 1,900.41 | 20 | 5 | 46 | 44 | 44 |
| YOLO26s | F1C12 | 289 | 19 | 19 | 21 | 4,045.84 | 23 | 0 | 35 | 15 | 15 |
| YOLO11n | G340 | 300 | 0 | 0 | 0 | 0.93 | 3 | 16 | 879 | 271 | 272 |
| YOLO11n | G424 | 300 | 44 | 44 | 44 | 1,735.02 | 47 | 94 | 2,326 | 953 | 963 |
| YOLO11n | G423 | 300 | 1 | 1 | 1 | 425.08 | 2 | 0 | 424 | 326 | 326 |
| YOLO11n | F2C17 | 300 | 12 | 13 | 16 | 10,321.65 | 22 | 12 | 583 | 265 | 264 |
| YOLO11n | F2C24 | 300 | 7 | 7 | 8 | 701.43 | 13 | 25 | 359 | 229 | 229 |
| YOLO11n | F1C1 | 289 | 35 | 35 | 35 | 2,109.93 | 39 | 4 | 33 | 31 | 31 |
| YOLO11n | F1C2 | 289 | 1 | 1 | 0 | 1.13 | 9 | 1 | 46 | 43 | 43 |
| YOLO11n | F1C12 | 289 | 1 | 1 | 0 | 1.11 | 3 | 0 | 35 | 17 | 17 |

</details>

## 使用した映像

MEVA の3台は同じ時間帯の駐車場を2方向から捉えた映像と廊下です。ToCaDa はキャンパス1か所の5台で、うち2台は以前も使いました。別のシナリオでは余白や解像度の例外が記載されたカメラを除き、秒単位の時点で全身が見えるとされた人物の注釈が多い3台を選びました。独立した3地点ではなく、両シナリオで同じカメラや人物が登場する可能性があります。

モデルごとに2,367枚、1枚につき5回推論しました。2モデルで元の動画から2度ずつ読み直し、ONNX の実行は計47,340回です。カメラとモデルごとに、画像・候補・出力のハッシュを含む2回の記録がバイト単位で一致しました。補正前の順位と注釈への割り当ては、事前の許容誤差内で CPU 版と JavaScript 版が一致しました。元の映像、個人情報、移動経路、モデルの重みは結果ファイルに含めていません。

ToCaDa では ZIP の指定項目を読み、一覧、位置、サイズ、CRC32 を確認して各動画の SHA-256 を公開しました。ZIP 全体の検証はしていません。表示時刻を基に毎秒1枚を選び、全身が見えると記された人物の注釈を重ねてローカルで点検しました。元の映像にはぼかし処理が施された部分があります。フレームレートや注釈の密度にも差があり、例えば F1C12 は289枚に対して注釈が35件です。

同じ人が何枚にも写り、すべての人に注釈があるわけではありません。適合率、誤報率、実人数、別の現場での性能は分かりません。カメラ間の個人の同定も行いません。構図と注釈基準も資料ごとに異なります。実際の安全判断には使わないでください。

## 出典と利用条件

T. Malon et al. · [Toulouse Campus Surveillance Dataset 2.0.0](https://zenodo.org/records/3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Scenario 1](../research/support-plan.json) · [Scenario 2](../research/two-view-inputs.json)

S. Becker らによるスケール空間での統合処理を基にしました。分母の変更と重みが0の候補を外す処理は、このプロジェクトで試した変形です。数値は記載した実装、モデル、入力に限った結果です。

[MEVA KF1 · CC BY 4.0](../media/SOURCES.ja.md#tiles-credits) · [SCAHI](https://arxiv.org/abs/2611.12657) · [Apache-2.0 · Fraunhofer IOSB](../research/scahi-NOTICE.txt) · [JS](../tiles-bounds.js) · [YOLO26s / YOLO11n · AGPL-3.0](tiles.ja.md) · [Apache-2.0](../LICENSE)

## 動画や重みなしで集計を検証

SHA-256 · [tiles-support.json](../outputs/tiles-support.json) · `608679b8373b5352bac1f8b65246dc04ce1da04815f4c0963f53da2e9f5b9b89`

CSV は432条件です。補正方法や重なりの基準ごとに同じコマ数を記載しているため、合算しないでください。JSON には高さの2区分、30秒ごとの集計、G424 の例、2回の実行のハッシュも含めました。

```sh
python3.12 -S research/support_report.py
python3.12 -S -m unittest test_support
node research/support_bridge.cjs
node research/check-tiles.cjs
python3.12 -S research/support_report.py --csv > score-check.csv
```

## 元の映像から再現する

新しく複製した作業用フォルダーで利用条件を確認してから実行してください。使用環境は Apple Silicon 搭載の macOS、Python 3.12.11、Node 25.4.0 です。下の手順で動画と外部の重みを別々に取得します。`work/support` にできる確認用画像で、推論前に注釈の位置を点検してください。確認用画像は配布物に入れません。

```sh
python3.12 -m venv work/score-env
. work/score-env/bin/activate
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python research/tiles_inputs.py --get core
python offline.py prepare --profile offsets
python research/tiles_inputs.py
python research/campus_source.py --prepare campus-v2
python research/campus_source.py --check campus-v2
python research/support_campus.py --get
python research/support_campus.py
for cam in F1C1 F1C2 F1C12 F2C17 F2C24; do
  python -B research/support_sample.py "$cam" --preview || exit 1
done
```

入力を確認し、元のファイルから2回別々に実行します。既存の結果ファイルは上書きしません。

まず各環境で2回の実行記録とハッシュが一致することを確認します。Python または Node のバージョン表記に違いがあれば別途報告し、表記とそれを含む実行記録のハッシュだけを除いて比較します。入力、候補、出力のハッシュ、パッケージのバージョン、集計値は完全に一致する必要があります。

```sh
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
export NUMEXPR_NUM_THREADS=1 TRACKERS_DISABLE_TELEMETRY=1 SUPERVISION_NO_ANALYTICS=1
python -B research/support_cases.py --replay
for run in first second; do
  for model in scale vehicle; do
    for cam in G340 G424 G423 F2C17 F2C24 F1C1 F1C2 F1C12; do
      python -B research/support_trial.py "$run" "$cam" "$model" || exit 1
    done
  done
done
python -S research/support_report.py --compare
```
