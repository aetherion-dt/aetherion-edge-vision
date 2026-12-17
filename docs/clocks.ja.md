[English](clocks.md)　·　[한국어](clocks.ko.md)　·　**日本語**

# 同じコマなのに、時刻が三つあるのはなぜ？

[**最後のコマを開く**](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ja&view=read&sample=S04&step=4) · [次のパケットを調べる](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ja&view=trace&sample=S04&packet=1081) · [別の映像で人物検出を試す](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local&still=s09-3) · [スマートフォン表示](images/clocks/phone.ja.jpg)

工事現場の映像 S04 で、**821コマ目**が画面に出るのは再生開始から **43.315秒後**です。平均フレームレートで換算すると **33.598秒後**。一方、映像に写る時計は **170秒**進んでいます。もう一度そのコマを見るには、ファイルの表示時刻（PTS）を使います。担当者に通知が届くまでの時間を測るには、信頼できる撮影時刻と受信時刻の記録が別途必要です。

[![下部に乱れのある工事現場の映像。平均FPS、再生時刻、映像内の時計を比較した画面](images/clocks/read.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ja&view=read&sample=S04&step=4)

## 三つの値を読み比べる

| 基準 | S04での計算 | 値の意味 |
| --- | --- | --- |
| 平均フレームレート | 820 × 45.480秒 / 1,110パケット = 33.598秒 | 読み出したコマの番号を0から数え、一定の間隔で表示すると仮定した値です。 |
| ファイルの再生時刻 | 1,080番目のパケット → 821コマ目 → PTS 43,315 ms | このコマを表示する位置です。平均FPSでの計算より9.717秒遅れます。 |
| 映像内の時計 | 18:07:02 → 18:09:52 | 秒単位で読んだ表示の差です。現場で実際に経過した時間は分かりません。 |

**時計を拡大**して数字を確かめてください。[S09の同じコマ番号](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ja&view=read&sample=S09&step=4)では、ファイルから求めた二つの値の差は1 ms未満です。時計の表示は33秒進んでいます。どちらの映像も時計の同期は確認できていません。カメラの故障、早送り、伝送中の損失、AI処理の遅れのどれが原因かは判断できません。

## 1パケット先に進むと？

[![S04の1,081番目のパケット。映像トラックの最後までコマがないことを示すしま模様と11本の比較](images/clocks/gap.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ja&view=trace&sample=S04&packet=1081)

43.355秒には圧縮された映像データの単位であるパケットがありますが、同じ時刻の画像は読み出せませんでした。ここでデモは判定を保留します。**次の欠落区間**を選ぶか、矢印キーで1パケットずつ移動します。**時刻差が最大の位置**を選ぶと、平均FPSでの換算値と再生時刻の差が最も大きいコマに移ります。別の行を選ぶと、その映像の最初の欠落区間を確認できます。各行の幅は映像1本分です。

| ファイル | パケット | コマ | 欠落 | 欠落区間 | 差が250 ms超 | 最大差（ms） |
|:--|--:|--:|--:|--:|--:|--:|
| S01 | 50 | 50 | 0 | 0 | 0 | 0.800 |
| S02 | 2638 | 2638 | 0 | 0 | 0 | 0.635 |
| S03 | 338 | 186 | 152 | 4 | 148 | 4160.077 |
| S04 | 1110 | 821 | 289 | 11 | 626 | 9717.162 |
| S05 | 179 | 179 | 0 | 0 | 0 | 0.894 |
| S06 | 997 | 997 | 0 | 0 | 0 | 0.946 |
| S07 | 607 | 607 | 0 | 0 | 0 | 40.909 |
| S08 | 610 | 610 | 0 | 0 | 0 | 39.348 |
| S09 | 1813 | 1813 | 0 | 0 | 0 | 0.712 |
| S10 | 1644 | 1644 | 0 | 0 | 0 | 1.895 |
| S11 | 1556 | 1510 | 46 | 1 | 107 | 1849.308 |

11本で **11,542パケット**に対し、読み出せたのは **11,055コマ**です。画像が得られなかった **487パケット**は3本に集中しました。平均FPSでの換算値と再生時刻の差が250 msを超えたのは **881コマ**です。250 msは今回、ずれの大きさを把握するために選んだ目安です。同じ現場の資料を使った探索的な調査で、事象の注釈や、事象がないことを確認した時間はありません。

今回のファイルでは、パケットのPTSは0から始まり、ミリ秒単位で重複なく増加します。読み出したコマのPTSはすべてこの一覧にありました。連続した欠落区間には最初の欠落時刻を含め、次にコマが得られた時刻は含めません。最後までコマがない場合は映像トラックの終端で区切ります。パケットの間隔が長いだけでは欠落に数えません。直前の判定を空白の区間に引き継ぐこともしません。デコーダーによって復元できる画像や乱れの見え方が変わる可能性があります。

## この距離で作業員を検出できるか

[![ChromeでYOLO26sを実行し、工事現場の作業員に付いた検出枠を二つの方法でまとめた例](images/clocks/inference.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local&still=s09-3)

[S09の32.886秒](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local&still=s09-3)を開き、**この画像を解析**を押します。モデルはYOLO26sとYOLO11nから選びます。画像全体と重なりのある4分割画像を処理し、同じモデルの同じ出力で検出枠のまとめ方を比較します。別のモデルを選んだら、もう一度解析してください。0.005という低い得点の候補も含むので、背景に枠が付くこともあります。

選んだ枠を基準にして、もう一方の候補との重なりをIoUで示します。正解の注釈がないため、この例から精度や人数、ヘルメット着用の有無は判断できません。S04の最後のコマは下部に大きな乱れがあり、目視確認の上でAIのデモから外しました。他のコマにも乱れが残っている可能性があります。

時刻の画面には事前集計を表示します。モデルを読み込むのは、別の人物検出画面で実行ボタンを押した時点です。URLで指定できる画像は、確認済みの公開画像7枚に限ります。端末のファイルやカメラに切り替えると公開画像の指定が消え、利用者の映像はそのタブ内で処理されます。[推論方法と重みの利用条件](tiles.ja.md) · [既存資料との照合](../research/field-intake.ja.md)

## 選定方法と利用条件

Arman Keresh · [IITU Multi-Temporal Building Floor-Count Dataset, v1](https://data.mendeley.com/datasets/ww7rt2rnk6/1) · 2026-06-01 · [DOI 10.17632/ww7rt2rnk6.1](https://doi.org/10.17632/ww7rt2rnk6.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

ZIPのファイル一覧を調べ、必要な範囲だけを取得しました。`__MACOSX` 以外のMP4・MOV計108本をファイル名の先頭6桁でまとめ、各組で圧縮前のサイズが最小のものを選びました。同じサイズならZIP内で先に現れるものを使います。小さなファイルに偏った選び方です。11組を実際の撮影月とは見なしません。すべて同じ工事現場を同一方向から撮った映像で、もともとは建物の階数推定の研究用に公開されています。

11本の長さとCRC-32を一覧と照合し、各ファイルのSHA-256を計算しました。合計91,275,302バイトです。[入力一覧](../research/site-clock-inputs.json)にあるZIP全体のハッシュは配布元の公表値です。ZIP全体は取得していません。公開する[静止画8枚](../outputs/site-stills.json)は2本の映像の一部を切り抜いて縮小し、時計の表示を秒単位で読み取ったものです。[時刻データ](../outputs/site-clock.json)には画像を含みません。[出典と変更内容](../media/SOURCES.ja.md#clock-credits) · [コードのライセンス](../LICENSE)

## 再現手順

リポジトリのルートで、Python 3.12と新しいバージョンのNode.jsを使います。最初の検査は元映像、モデル、ネット接続なしで実行できます。Pythonは集計値と時刻の差を再計算し、JavaScriptはすべてのパケットと該当位置を開くリンクを別に検証します。

~~~sh
python3.12 -S research/site_clock.py
python3.12 -S research/site_frames.py
python3.12 -S research/field_intake.py history
python3.12 -S -m unittest test_site_clock test_field_intake
node research/check-clocks.cjs
~~~

元映像との照合にはFFmpegとffprobe 8.1.1を使いました。利用条件を確認し、配布元のZIPへのローカルパスを `IITU_ZIP` に設定します。この手順では展開前にZIP全体をハッシュで照合します。今回の検査では `--members` で同じ11本だけを置いたフォルダーを指定しました。その場合は入力一覧の順に `sample-001.mp4` から `sample-011.mp4` とします。元の拡張子がMOVでもファイルの中身は変えません。

~~~sh
python3.12 -S research/site_clock.py --archive "$IITU_ZIP" --threads 1
python3.12 -S research/site_clock.py --archive "$IITU_ZIP" --threads 2
python3.12 -S research/site_frames.py --archive "$IITU_ZIP"
~~~

[オフラインでの実行手順](offsets.ja.md)に従い、offsetsプロファイルでポート8787を開きます。Playwright Core、Chrome、WebKitで推論を確認し、画面を保存します。キャプチャー用コマンドは `work/clocks-captures` を新規作成します。WebGPUの対応状況や画像の復号結果は端末によって変わります。

~~~sh
CLOCKS_LIVE=1 node research/check-clocks.cjs http://127.0.0.1:8787/
ENGINE=webkit CLOCKS_LIVE=1 node research/check-clocks.cjs http://127.0.0.1:8787/
node research/capture-clocks.cjs http://127.0.0.1:8787/
~~~

[時刻の計算](../research/site_clock.py) · [画像の抽出](../research/site_frames.py) · [ブラウザーの検証](../research/check-clocks.cjs) · [画面の保存](../research/capture-clocks.cjs)

**研究・教育用です。実際の安全判断には使わないでください。**
