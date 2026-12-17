[English](offsets.md)　·　[한국어](offsets.ko.md)　·　**日本語**

# 駐車場の映像を照合すると、なぜ計算方法によって12秒ずれるのか

[比較計画](../research/offsets-plan.json) · [配布元の時刻表](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/meva-clip-camera-and-time-table.txt) · [補正式の説明](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/clip-table-readme.md) · [動作ラベルの対象一覧](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware/list-of-annotated-meva-clips.txt)

[二つの映像を開く](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=pair&at=36.0&clock=filename) · [時刻の比較結果](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=study) · [手元の動画2本](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=local)

[![Aを36秒に固定しBを30秒に合わせた映像と画素の変化を示すグラフ](images/offsets/turn.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=pair&at=36.0&clock=filename)

## 操作の手順

- Aで白い車が曲がる場面を再生します。基準を切り替えると、AはそのままでBの再生位置だけが変わります。時刻はそれぞれの **元ファイルの先頭からの経過時間** です。映像を選んで拡大し、矢印キーで表示範囲を移動できます。車の自動追跡や、同じ車かどうかの判定は行いません。
- 下のグラフは0.1秒間で輝度が20以上変わった画素の割合です。動画から **事前に計算** しました。グラフの山が重なっても同じ出来事とは限りません。[スマートフォンでの表示](images/offsets/phone.ja.jpg)
- **車両AIを試す** で YOLO11n、YOLO26s または両方を選び、**2画面を解析** を押します。再生が止まり、表示中の2枚を使ってブラウザー内で推論します。再生を再開したり時刻を変えたりすると、前の枠は消えます。拡大は表示だけに反映されます。初回は実行環境と選んだモデルの重みを取得します。画像やファイル名は送信しません。
- **手元の動画** で動画を2本選び、Bの時刻を前後60秒の範囲で動かしてみてください。再生できるのは両方の映像が重なる区間です。端末内の動画を移動したときの時刻は目安です。ファイルの保存やリンクによる共有は行いません。

[![Chrome で両方のモデルを実行し、YOLO26s の枠を選択した画面](images/offsets/direct.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=pair&at=36.0&clock=filename)

乗用車・バス・トラックの候補のうち得点0.35以上のものを対象に、同じ分類でIoUが0.50を超える重複を除きます。YOLO26s はモデル内部でも候補を絞ります。同じ映像の同じ時点でも、デコードの方式で枠が変わる場合があります。枠の数から精度やモデルの優劣は判断できません。研究用です。安全に関する判断には使わないでください。

[![三つの基準で開始時刻が合った件数と、組ごとの増減](images/offsets/study.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ja&view=study)

## 同じ瞬間を探す3つの方法

[MEVA](https://mevadata.org/)に収録された2018年3月7日の駐車場の例です。ファイル名によると、A（G340）の開始は16時55分00秒、B（G424）はその6秒後です。Aの40秒地点に当たる映像を、Bのどこで探せばよいでしょうか。

| 基準 | Bの再生位置 | 計算方法 |
|---|---:|---|
| ファイル名の開始時刻 | 34秒 | Bが6秒後に始まったと仮定 |
| 経過時間 | 40秒 | 両方の先頭をそろえる |
| 文書にある補正式 | 46秒 | 毎秒30フレームとして、表の180フレームをAに加える |

最初と最後の答えは12秒離れています。ファイル名と補正式では補正する向きが逆です。この計算だけでは、実際の撮影時刻もカメラに問題があったかどうかも分かりません。

時刻表は全4,220行です。2,275行は自分自身を参照し、721行には基準映像がありません。別の映像を参照する1,224行のうち、開始時刻が同じものは484行、異なるものは740行です。毎秒30フレームで換算すると、この740行すべてでファイル名から求めた補正量と文書の式による補正量の符号が逆になります。このうち1行では、参照先の名前はありますが、対応する行が見つかりませんでした。

## 動作の記録と照らし合わせる

時刻表と駐車場の一部を見てから比較方法を決めました。G340とG424の16組は探索用に分けておきます。主な比較対象は、ほかの組のうち補正量が0でない**80組**です。補正量が0の59組では、3通りの計算で同じ数になるはずです。

- Aの15秒以上285秒未満に始まった動作を対象にします。基準ごとにBで予想した時刻の前後1秒以内で、同じ種類の動作の開始を1回ずつ対応付けます。
- 許容幅を0.5秒と2秒に変えた場合と、Bの記録を75秒、150秒、225秒ずつずらして末尾から先頭に折り返した場合も計算します。日付別、カメラの組み合わせ別に集計し、どの基準でも一致がなかった組も残します。
- 80組の映像が属する時間帯は40枠です。同じ動作ラベルが近い時刻に現れても、同じ出来事や人物だとは限りません。映像の時刻は書き換えず、現場での性能評価にも使いません。

計画ファイルのSHA-256は `c54752da872ee683d881962cbe3212253c812ce4d6d0378071348f1039c0bd5d` です。この検証に使うのは動作ラベルだけです。個人の特定やカメラをまたいだ人物の照合は行いません。

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · Kitware Inc.、Intelligence Advanced Research Projects Activity（IARPA）· [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt)。配布元のデータから時刻と件数を計算しました。[コードの利用条件](../LICENSE)は別です。

## 主な比較対象80組の結果

ファイル名の開始時刻を使うと、同じ種類の動作の開始時刻が前後1秒以内に収まったのは **373件** でした。両方の動画を同時に再生すると156件、文書の補正式では77件です。ファイル名と補正式の差は296件ですが、組ごとに結果は異なります。

| 条件 | ファイル名 | 経過時間 | 補正式 | どの方法でも一致がなかった組 |
|---|---:|---:|---:|---:|
| ±0.5秒 | 245 | 60 | 32 | 38/80 |
| **±1秒** | **373** | **156** | **77** | **34/80** |
| ±2秒 | 467 | 271 | 184 | 34/80 |
| Bの時刻に75秒を足し、末尾を超えた分は先頭に戻す場合、±1秒 | 31 | 34 | 36 | 63/80 |
| 探索に使った駐車場、±1秒 | 37 | 16 | 17 | 10/16 |
| 開始時刻が同じ対照群、±1秒 | 1,626 | 1,626 | 1,626 | 14/59 |

- 補正式と比べ、ファイル名を使うと43組で一致が増え、2組で減り、35組は同数でした。9組は少なくとも片方に対象となる記録がありませんでした。開始記録はA側1,919件、B側1,848件です。同じ映像が複数の組に登場するため、固有の出来事の数とは限りません。
- 時間帯ごとにまとめると31区間で増え、9区間は同じでした。日別では6日とも増え、1日ずつ除いても差は154〜293件でした。一つの施設で演じた動作です。偶然の一致やカメラの画角の違いも結果に影響します。
- 299ファイルに含まれる記録のうち種類と開始フレームが重複した212件をまとめ、11,181件を残しました。空の入力19件も含めています。時刻順に対応を付ける方法と、動的計画法で別に求めた結果が一致しました。

## 再計算の手順

[集計結果](../outputs/offsets.json) · [比較用コード](../research/offsets_eval.py) · [映像の切り出しと画素の変化](../research/offsets_media.py) · [出典と編集内容](../media/SOURCES.ja.md#offsets-credits) · [次の実験](tiles.ja.md)

以下は公開ファイルだけで確認できます。動画の検査には FFmpeg と ffprobe が必要です。モデルは使いません。

```sh
python -S research/offsets_eval.py
python -S research/offsets_media.py
python -m unittest test_offsets test_offsets_release
```

原資料から再計算する場合は Python 3.12 と PyYAML 6.0.4 を使います。最初の三つは時刻表と動作の注釈を読みます。最後の二つで初めて元の動画2本を取得し、同じ手順で編集します。検証に使った FFmpeg は8.1.1です。ビルドが違うと出力のバイト列が変わる場合があります。原資料と中間ファイルは `work/offsets` に保管し、共有しないでください。

```sh
python research/offsets_inputs.py --fetch table
python research/offsets_inputs.py --fetch actions
python -S research/offsets_eval.py --recount
python -S research/offsets_media.py --fetch
python -S research/offsets_media.py --rebuild
```

## ブラウザーでの検証

Chrome 159 と WebKit 26.4 でそれぞれ520組を確認しました。三つの基準で各160時点、さらに±8秒で端の20時点ずつです。どちらのブラウザーでも1,040枚すべてで表示時刻は指定値の2ミリ秒以内でした。縮小した画像のRGBの輪郭は、FFmpegで読み出した前後のフレームよりも、指定したフレームに近い結果でした。公開した編集映像の再生を確認する検査であり、撮影時の時計の精度は分かりません。

最初の二つのコマンドは Python 3.9 以降でオフライン用の環境を準備します。以降の検証には Node.js、Playwright Core、Chrome、WebKit と FFmpeg を使います。キャプチャーの保存先 `work/offsets-captures` は新規に作成します。

```sh
python offline.py prepare --profile offsets
python offline.py serve --profile offsets --port 8787
```

[http://127.0.0.1:8787/offsets.html?lang=ja](http://127.0.0.1:8787/offsets.html?lang=ja)

```sh
node research/check-offsets.cjs
INFER=1 node research/check-offsets.cjs http://127.0.0.1:8787/
node research/check-offsets-sync.cjs http://127.0.0.1:8787/
ENGINE=webkit node research/check-offsets-sync.cjs http://127.0.0.1:8787/
node research/capture-offsets.cjs http://127.0.0.1:8787/
```
