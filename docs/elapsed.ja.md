[English](elapsed.md)　·　[한국어](elapsed.ko.md)　·　**日本語**

# フレームの間隔が変わっても同じ人を追えるか

[2本の時間軸を比べる · 24 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&study=elapsed&cam=24&pace=early&mask=1&step=3)　·　[17 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&study=elapsed&cam=17&pace=early&mask=1&step=3)　·　[実行前に公開した計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/bec963960b6617ed5d156b30465d2abbd18032a0/research/elapsed-plan.json)　·　[JSON](../outputs/elapsed.json)

**観測回数は平均で毎秒3回です。** カメラ24では、短い間隔で2回観測した後、次の画像まで約0.67秒空きました。検出枠はそのままに、追跡器に渡す時間を一定値から映像に記録された間隔に変えると、12組で正誤が入れ替わりました。新たに3組を正しく追えた一方、9組を取りこぼし、**279組中の正解数は55組から49組**に減りました。

どちらかの線の3番目の点を選び、拡大して1コマ進めてください。線で結んだ点は同じ画像です。一方は毎回333ミリ秒、もう一方は167、167、667ミリ秒と進みます。表示はミリ秒単位に丸めています。映像は採点前にアノテーション数を基に選んだ一例です。数値はそのカメラの対象区間すべてを集計したもので、CPUで計算した結果を再生しています。

<picture>
  <source media="(max-width: 640px)" srcset="images/elapsed/phone.ja.jpg">
  <img src="images/elapsed/clock.ja.jpg" alt="駐車場の映像と2本の時間軸、正解数を並べたChrome画面。モバイルでは途中の画像に帯を重ねています。" width="100%">
</picture>

## 同じ入力で変えたもの

以前調べたToCaDa 2.0.0の駐車場での演出場面を再利用しました。同じ人に1秒間隔で付いた2つの注釈を1組とします。条件は1920 × 1080の画像で両時点とも人物の高さが120画素以下であることです。カメラ17は263区間、24は192区間です。同じ人が繰り返し現れ、時間や画角にも重なりがあります。711組はすべて同じ撮影に由来します。カメラをまたぐ人物の照合は行いません。

2秒の区間ごとに追跡器を初期化しました。主比較はYOLO26sで、直前の1秒と評価区間の両端は元の画像のままです。途中の2枚だけは検出前に灰色の帯を6本重ね、画像の20%を人工的に遮りました。Ultralytics Tracker（UT）8.4.244に同じ検出枠を2回入力し、更新ごとに渡す経過時間だけを変えます。外見の特徴やカメラの動きの補正は使っていません。対象はこの入力条件での追跡処理に限られます。

| カメラ | 全ペア | 等間隔 | 記録時刻 | 新たに正解 | 新たに不正解 | 差 | 差（ポイント） | 1区間ずつ除外 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | 432 | 46 | 35 | 2 | 13 | −11 | −2.5 | −11 … −7 |
| 24 | 279 | 55 | 49 | 3 | 9 | −6 | −2.2 | −6 … −3 |

最後の列は、評価開始時刻で30秒ごとに区切り、データのある区間を1つずつ除いたときの差の範囲です。個々の区間の影響を見るためのものです。人工の帯を外すと、両カメラとも新たに2組を正しく追え、2組を取りこぼしました。合計が同じでも、正解した組は変わります。

## 長い間隔の位置と集計対象を変える

カメラ24で長い間隔を最初に置くと **57組と60組**、中央に置くと **57組と58組** になり、差の向きが変わりました。間隔の配置を変えると使う画像も変わります。渡す時間だけの影響は同じ行の2列で比べてください。毎秒1、2、3、6回の等間隔では、すべての対応付けが一致しました。

カメラ24の表でARC-SORTを選びます。279組のうち154組では、少なくとも片端で条件を満たす検出がありません。残り125組のうちUTは59組で開始を見送り、ARC-SORTは全組で開始しました。全体でARC-SORTと記録時刻を使ったUTが正しく追えたのは **88組と49組**。双方が開始した66組に限ると **47組と49組** です。開始の有無で絞れば、問う内容も変わります。どちらの比較からも一般的な優劣は決められません。

[![手法別の6種類の結果とARC-SORT、UTを比較する際の2つの分母](images/elapsed/methods.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ja&study=elapsed&cam=24&pace=early&mask=1&step=3&rule=arc)

両端で検出スコア0.35以上、注釈との重なり（IoU）0.50以上を求めます。追跡器には0.15から渡し、UTの新規追跡のしきい値は0.55です。検出漏れと開始保留を除くと、途中で切れた、別の人の注釈に続いた、注釈に対応しない枠に続いた、正しく追えた、の4通りです。対応する注釈のない枠は未確認とします。別の人の注釈への接続が0件でも、人物の取り違えを否定できません。

同じ時刻設定でYOLO11nを使うと、両方のUTで追跡を開始できたのは17で4組、24で12組にすぎません。探索的な結果です。対象は短時間の接続で、事象の注釈、別の現場での検証、安全試験は含みません。実際の安全判断には使わないでください。

[区間の選定、検出器の設定、従来手法](bands.ja.md)　·　[6 × 6](../research/elapsed-runs.json)　·　[verify_elapsed.py](../research/verify_elapsed.py)

## 集計の再現

CPUで全実験を2回実行しました。各回とも検出器と区間ごとに13条件、計11,830系列を処理しました。検出器とカメラを組み合わせた4件の記録は2回ともバイト単位で一致し、復号した画素と検出結果のSHA-256も前回と一致しました。次の集計チェックはリポジトリのルートからPython 3.9以上で実行できます。映像、重み、追跡器のインストールは不要です。

```sh
python3 research/verify_elapsed.py
python3 -m unittest test_elapsed
```

<details>
<summary><strong>ローカルで推論から再実行する</strong></summary>

固定バージョンで検証した環境はmacOS arm64、Python 3.12.11、Node.js 25.4.0、FFmpeg 8.1.1です。ダウンロードの前に下記の利用条件をご確認ください。準備時にモデル一式、元映像2本と注釈を取得します。検証済みのファイルがあれば2つの準備コマンドは省略できます。work/は非公開にし、毎回新しい実行名を使ってください。

```sh
set -e
umask 077
python3.12 -m venv work/clock-parent
python3.12 -m venv work/clock-peer
. work/clock-parent/bin/activate
peer="$PWD/work/clock-peer/bin/python"
python -m pip install --only-binary=:all: --require-hashes -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt
"$peer" -m pip install --only-binary=:all: --require-hashes -r research/elapsed-macos-arm64.txt
python offline.py prepare --profile pair
python research/campus_source.py --prepare campus-v2
python research/campus_source.py --check campus-v2
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
export TRACKERS_DISABLE_TELEMETRY=1 SUPERVISION_NO_ANALYTICS=1
python research/elapsed_trial.py --peer "$peer" --smoke
for pass in clock-a clock-b; do
  for cam in 17 24; do
    for model in scale vehicle; do
      python research/elapsed_trial.py --peer "$peer" --source campus-v2 --camera "$cam" --model "$model" --run "$pass-$cam-$model"
    done
  done
done
python research/verify_elapsed.py --collect clock-a clock-b clock-audit
cmp work/clock-audit/elapsed-runs.json research/elapsed-runs.json
cmp work/clock-audit/elapsed.json outputs/elapsed.json
```

[Chrome · Playwright Core · QA](../research/check-elapsed.cjs)　·　[Chrome · JPEG](../research/capture-elapsed.cjs)

</details>

## コード、映像、重みの利用条件

UTは任意で導入する外部パッケージを変更せず、ローカルの別プロセスで実行します。渡すのは時刻と匿名の検出枠だけで、戻り値は行の対応関係です。ブラウザではこのパッケージを読み込みません。実行結果から公開するのは集計値とハッシュのみです。再利用時には外部資料やツールの条件を個別にご確認ください。

- 本プロジェクト独自のスクリプト · [Apache-2.0](../LICENSE) · [elapsed_trial.py](../research/elapsed_trial.py) · [elapsed_peer.py](../research/elapsed_peer.py)
- [Malon et al. · Toulouse Campus Surveillance Dataset 2.0.0](https://zenodo.org/records/3697806) · [CC BY 4.0](../media/SOURCES.ja.md#bands-credits) · [SHA-256](../media/bands-assets.json) · 画面内の駐車場映像は切り抜きまたは縮小し、一部に人工の帯と時間表示を加えています。
- AGPL-3.0 · [Ultralytics Tracker 8.4.244](https://pypi.org/project/ultralytics/8.4.244/) · [v8.4.244](https://github.com/ultralytics/ultralytics/tree/v8.4.244) · [arXiv 2612.14102v1](https://arxiv.org/abs/2612.14102v1) · [SHA-256](../research/elapsed-macos-arm64.txt)
- AGPL-3.0 · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [SHA-256](../browser-models.json)
- [trackers 2.7.1](https://pypi.org/project/trackers/2.7.1/) · [ARC-SORT 0.1.1](https://pypi.org/project/arcsort/0.1.1/) · [SHA-256](../research/bands-macos-arm64.txt)
