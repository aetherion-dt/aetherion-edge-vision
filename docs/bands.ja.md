[English](bands.md)　·　[한국어](bands.ko.md)　·　**日本語**

# 1秒後に同じ人を追えた件数から、何が分かるか

[17 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=17&rate=3&mask=1)　·　[24 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=24&rate=3&mask=1)　·　[固定条件の比較](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&cam=24&rate=3&mask=1#paired)　·　[JSON](../outputs/bands-study.json)

**追跡を開始する条件が、結果を左右します。** 片方のカメラでは、ARC-SORTがOC-SORTより20組多く正しく追跡できました。両手法とも追跡を開始した場合に絞ると、差は2組です。正解279組のうち、両端で人物を検出できたのは125組でした。残る154組は、対応付けを試みる段階まで進めませんでした。

途中のフレームで境界線を動かし、車の周辺を拡大してみてください。毎秒の観測枚数、検出モデル、追跡手法2つと集計の分母を切り替えられます。映像は採点前に正解数から選んだ2秒間の例です。数値は、選んだカメラで条件を満たすすべての区間の集計です。このページではローカルCPUで計算した結果を読み込みます。再生中に推論は行いません。

<picture>
  <source media="(max-width: 600px)" srcset="images/bands/mobile.ja.jpg">
  <img src="images/bands/compare.ja.jpg" alt="駐車場の元映像と遮蔽、追跡結果を比較したChromeの画面" width="100%">
</picture>

## 測定前に決めた比較

駐車場で演出した同じ場面を2台で撮影しました。一部が重なる455区間から711組を取り出しました。各組は、時刻tとその1秒後に同一人物に付いた正解枠です。1920 × 1080の両画像で枠の高さが120画素以下のものを使いました。1人が複数の組に含まれる場合があります。カメラ間の照合はしません。以前の15秒の例と、その範囲にかかる区間は除きました。既に確認した撮影分のため、別の場所での性能は分かりません。

基準条件はYOLO26s、毎秒3枚、人工的な遮蔽です。両端と直前の1秒はそのままにし、途中の2枚だけ、画面の20%を覆う灰色の帯を6本加えました。右端の列は、データのある30秒の区間を1つずつ除外したときの件数差の範囲です。撮影範囲やフレームに重複があり、各組を独立な試行とはみなせません。

| カメラ | 正解ペア | 両端で検出 | OC-SORT | ARC-SORT | ARCのみ成功 | OCのみ成功 | 差 | 1区間除外後の差 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | 432 | 128 | 63 | 96 | 36 | 3 | +33 | +24 – +33 |
| 24 | 279 | 125 | 84 | 104 | 22 | 2 | +20 | +14 – +20 |

左から順に一つの区分に集計します。片端でも検出できなければ未検出、始点に追跡番号がなければ保留、終点で番号が消えれば途切れです。残りは、別の正解枠に対応、対応する正解枠なし、正しい対応のいずれかです。**正解枠のある**別人への対応が0でも、照合できない箇所で人が入れ替わった可能性は残ります。

| カメラ | 手法 | 未検出 | 開始を保留 | 途切れ | 別の人 | 確認不能 | 正しい対応 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | OC-SORT | 304 | 36 | 28 | 0 | 1 | 63 |
| 17 | ARC-SORT | 304 | 0 | 31 | 0 | 1 | 96 |
| 24 | OC-SORT | 154 | 28 | 9 | 0 | 4 | 84 |
| 24 | ARC-SORT | 154 | 0 | 14 | 0 | 7 | 104 |

## 差が縮まった理由

**採点後に条件を加えた分析です。** ARC-SORTだけが正しく追えた組のうち、OC-SORTが開始を保留したのはカメラ17で36組中19組、カメラ24で22組中18組でした。両方が追跡を始めた組に絞ると、それぞれ92組中63対77、97組中84対86です。各手法の出力で対象を絞り込んだため、動きの予測だけの効果は切り分けられません。

![両手法が開始した組だけの集計](images/bands/starts.ja.jpg)

## 同じ検出枠で5手法を比較

毎秒3枚、帯ありの条件で正しく追えた件数です。¹ ARC-SORTで複数の運動モデルを組み合わせるIMMと適応型EIoUを両方無効にしました。² 両方を有効にしました。どちらも動きと検出枠だけを使用し、再識別、カメラの動きの補正、外観特徴の重みは使わない実験用の設定です。同じ行では検出結果としきい値を揃えました。

| カメラ | 検出モデル | 両端で検出 | 標準ルール | ByteTrack | OC-SORT | ARC¹ | ARC² |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | YOLO26s | 128 | 72 | 87 | 63 | 85 | 96 |
| 17 | YOLO11n | 40 | 19 | 29 | 19 | 26 | 32 |
| 24 | YOLO26s | 125 | 85 | 107 | 84 | 98 | 104 |
| 24 | YOLO11n | 65 | 38 | 54 | 39 | 50 | 53 |

## 1秒間の観測枚数を変えると

YOLO26sで正しく追えた件数を**元映像 / 人工的な遮蔽**の順で示します。毎秒1枚では、途中で遮る画像がありません。最後の列では毎秒3枚の映像をそのまま使い、毎秒6回の更新のうち画像のない時点で空の検出リストを渡しました。カメラ24でARC-SORTが遮蔽下で追えた件数は104から114に変わりました。画像が同じでも、追跡器が時間を進める方法の影響を受けます。独自ルールは実際の経過時間を使い、0.95秒で対応を打ち切ります。

| カメラ | 手法 | 6 Hz | 3 Hz | 2 Hz | 1 Hz | 3 Hz + 空の入力 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | OC-SORT | 94 / 86 | 65 / 63 | 53 / 52 | 24 | 64 / 62 |
| 17 | ARC-SORT | 111 / 103 | 101 / 96 | 86 / 79 | 56 | 99 / 97 |
| 24 | OC-SORT | 111 / 101 | 88 / 84 | 63 / 58 | 17 | 89 / 85 |
| 24 | ARC-SORT | 111 / 108 | 109 / 104 | 94 / 84 | 52 | 114 / 114 |

部分集団には重複があります。始点か終点で別人の正解枠と重なるのはカメラ17で31組、カメラ24で2組だけでした。枠の重なりだけでは、実際に人が隠れたか分かりません。自然に起きる遮蔽、長時間の追跡、新しい場所での性能は別途検証が必要です。標準設定は変更していません。研究用です。実際の安全判断には使わないでください。

<details>
<summary>スマートフォンでカメラ17の両端検出を選択した画面</summary>

<img src="images/bands/mobile.ja.jpg" width="345" alt="スマートフォンでカメラ17の両端検出を選択した画面">

</details>

## 再現と検算

表示時刻を確認し、まず毎秒6枚を抽出しました。各モデルは画像ごとに正方形の4領域を処理し、帯を加えた画像でも検出をやり直しました。追跡器には信頼度0.15以上の検出枠を渡します。両端では0.35以上の枠を信頼度順に処理し、未対応の正解枠のうち重なり（IoU）が最大で0.50以上のものを割り当てます。大きな人物も含め、全身が見えると記録された全員が対象です。区間ごとに状態を初期化し、直前1秒から観測しました。同一機で2回実行し、結果は一致しました。1回あたり元画像2,963枚と加工画像2,275枚を2つの検出モデルに入力し、計41,904領域を処理しました。

[2026-12-17 · 事前計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/a0da213ae12e24c26a8a72bc4f8765b4a69ccdca/research/bands-plan.json) · [bands-plan.json](../research/bands-plan.json) · [bands-runs.json](../research/bands-runs.json) · [verify_bands.py](../research/verify_bands.py)

重みや通信なしで公開集計を検算します。

```sh
python3 research/verify_bands.py
python3 research/bands_preview.py
python3 -m unittest test_bands
```

再推論の前に下記のライセンスをご確認ください。macOS arm64、Python 3.12.11、FFmpeg 8.1.1、Node.js 25.4.0の独立した環境を使います。準備時にモデル一式、映像2本と正解データを取得します。作業フォルダーは公開せず、再実行時には別の名前を使ってください。pairには、この実験で使わないYOLO26nも入っています。

```sh
set -e
python3.12 -m venv work/bands-env
. work/bands-env/bin/activate
python -m pip install --only-binary=:all: --require-hashes -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt
python offline.py prepare --profile pair
python research/campus_source.py --prepare campus-v2
python research/campus_source.py --check campus-v2
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
python research/bands_methods.py
for pass in bands-a bands-b; do
  for cam in 17 24; do
    for model in scale vehicle; do
      python research/bands_trial.py --source campus-v2 --camera "$cam" --model "$model" --run "$pass-$cam-$model"
    done
  done
done
python research/verify_bands.py --collect bands-a bands-b bands-verify
python research/bands_preview.py --create campus-v2 bands-sheets
```

[Chrome · Playwright Core · QA](../research/check-bands.cjs) · [Chrome · JPEG](../research/capture-bands.cjs)

独自のスクリプトはApache-2.0です。映像の抜粋、外部パッケージ、モデルの重みはそれぞれの利用条件に従います。検出モデルの重みや元映像全体は含めていません。

- [Apache-2.0](../LICENSE) · [trackers 2.7.1](https://pypi.org/project/trackers/2.7.1/) · [ARC-SORT 0.1.1](https://pypi.org/project/arcsort/0.1.1/) · [ARC-SORT](https://github.com/Athlitix/arcsort/tree/3f7ca1c1d112e01788efd178a4a31a6444e78263) · [arXiv:2610.22306](https://arxiv.org/abs/2610.22306)
- [Malon et al. · Toulouse Campus Surveillance Dataset 2.0.0](https://zenodo.org/records/3697806) · [CC BY 4.0](../media/SOURCES.ja.md#bands-credits) · [JPEG · SHA-256](../media/bands-assets.json)
- AGPL-3.0 · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [SHA-256](../browser-models.json)
