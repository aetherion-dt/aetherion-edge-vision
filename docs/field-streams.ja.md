[English](field-streams.md)　·　[한국어](field-streams.ko.md)　·　**日本語**

# 時刻が逆戻りする映像は壊れている？

[**フレームを追ってみる ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&archive=0&frame=4#field-streams) · [04 の 2 件をどちらも除外した理由](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&archive=4&frame=4#field-streams) · [集計データ](../outputs/field-streams.json) · [元データと基準値](../research/pit-sources.json)

**掘削工事の映像 42 件のうち、38 件が技術面の条件を満たしました。** このうち 3 件を非公開で確認用に残しました。独立評価に登録した映像は 0 件、異常なしと確認できた時間も 0 時間です。場面の確認や人数の集計、モデルによる推論は行っていません。

[![集計と合成例。2 番目に読み出したフレームを 5 番目に表示します。](images/streams/order.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&archive=0&frame=4#field-streams)

5 フレームの合成例で **160 ms** を選んでください。ファイルからは 2 番目に読み出しても、画面に出るのは 5 番目です。前の場面を復元するため、後で表示する画像を先に読むことがあるためです。[FFmpeg が扱う復号時刻と表示時刻の違い](https://ffmpeg.org/doxygen/8.0/structAVPacket.html)もご覧ください。

## 時刻とパケットの中身を別々に検査

| 圧縮ファイル | 件数 | パケット | 読み出し順で通過 | 表示順で通過 | 破損 | 解像度不足 | 条件を満たす件数 | 確認待ち |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 01 | 12 | 8,051 | 0 | 12 | 0 | 1 | 11 | 1 |
| 02 | 22 | 19,366 | 0 | 22 | 0 | 1 | 21 | 1 |
| 03 | 6 | 9,710 | 0 | 6 | 0 | 0 | 6 | 1 |
| 04 | 2 | 10,074 | 1 | 1 | 2 | 0 | 0 | 0 |
| **Σ** | **42** | **47,201** | **1** | **41** | **2** | **2** | **38** | **3** |

1. 圧縮ファイル 4 件のサイズと SHA-256、展開した各ファイルの CRC-32 が一致しました。MP4 全体のバイト列と、映像パケットごとの長さと中身のハッシュを順に並べたものを別々に比べると、どちらも 42 通りでした。同じ撮影素材が編集や再エンコードを経て含まれている可能性は残ります。
2. 40 件で、読み出し順に見ると表示時刻が逆戻りしていました。表示順で検査すると、この 40 件はすべて通過しました。復号時刻が増加し、表示時刻に重複がなく、開始位置がストリームの起点と一致することが条件です。移動を 8 か所以内に制限したところ、最大で 3 か所でした。間隔は中央値の 2 倍以下かつ 250 ms 以下としました。
3. 2 件で H.264 のエラーが出たため、元のファイル内の位置、パケットのハッシュ、各データ単位の長さを照合する検査を追加しました。04 の 1 件目で 1 パケット、2 件目で 2 パケットが長さの検査に失敗しました。片方は時刻に異常がありませんでしたが、両方とも修復せずに除外しました。
4. 長辺 1,920 px、短辺 1,080 px の条件を満たさなかった 2 件も除外しました。記録された再生時間と表示時刻の幅がいずれも 5 秒以上のものから、固定したシードとファイルのハッシュで圧縮ファイルごとに最大 1 件を選びました。残した 3 件の有効区間は計 68.065 秒で、復号した 3,243 フレームすべての表示時刻が一致しました。異常なしと確認した時間には加えていません。

<img src="images/streams/phone.ja.jpg" alt="スマートフォンで 04 を選択した画面。2 件のファイルに合計 3 個の異常なパケットがあります。" width="295">

## 検査を再現する

[集計の検証](../research/pit_inventory.py)だけなら、インターネット接続も元の映像も不要です。

~~~sh
python3 research/pit_inventory.py
python3 -m unittest test_pit_inventory
~~~

利用が認められている場合のみ、一覧にある RAR ファイル 4 件を別途取得し、`work/field/pit-screen/archives/` 以下に置いてください。検証には FFmpeg 8.1.1 の ffprobe と bsdtar 3.5.3 を使いました。最初のコマンドは一時ファイルを一つずつ処理します。次のコマンドは `queue/` がない場合だけ使えます。選んだ映像と非公開の一覧を保存し、各映像を復号してフレームを書き出さずに時刻を検証します。作業フォルダーは非公開で管理してください。

~~~sh
python3 research/pit_inventory.py --inspect pit-screen
python3 research/pit_inventory.py --inspect pit-screen --keep --decode
~~~

[ブラウザーでの検査](../research/check-streams.cjs)では `python3 quickstart.py --no-open --port 8787` でデモを開き、別の端末で実行します。Node.js、playwright-core、Chrome と、playwright-core に対応する WebKit が必要です。キーボード操作と集計データが書き換えられた場合の挙動も調べます。

~~~sh
node research/check-streams.cjs http://127.0.0.1:8787/
ENGINE=webkit node research/check-streams.cjs http://127.0.0.1:8787/
~~~

## 出典と制約

Cheng Zhao, Weiwei Ye, Jinquan Xing, Xingyu Zhang, Jialun Niu, Huiguan Chen (2025). [A Comprehensive Image and Video Dataset for Computer Vision-Based Safety Monitoring in Foundation Pit Construction, v2](https://data.mendeley.com/datasets/xjm2czccx9/2). Mendeley Data · [10.17632/xjm2czccx9.2](https://doi.org/10.17632/xjm2czccx9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

公開したのはファイルの特性を集計した数値、コードと合成図です。この調査の映像は含めていません。撮影場所、被写体までの距離、参加者の重複は未確認です。[現場評価への登録条件](../research/field-intake.ja.md) · [別の原本 9 件の時刻を調べた結果](source-clock.ja.md) · [予測を伏せた確認手順](annotation.ja.md)。
