[English](indoor.md) · [한국어](indoor.ko.md) · [**日本語**](indoor.ja.md)

# 炎が見えているのに、センサーの記録が途切れたら

[映像で確かめる](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&take=R22&frame=275) · [ドライアイスの霧を試す](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&take=R15&models=1) · [日別の結果を比べる](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&sensors=0&mat=R32&ctrl=R27#inCompare)

**[30組すべて同点でも平均が上がる理由](indoor-windows.ja.md)** · [画面で試す](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&rank=C&precision=cut#iwChart)

> 研究・教育用の公開版です。実際の安全判断や緊急時の警報には使用しないでください。

映像の11秒の地点では、まだ炎が見えています。ところが、右側の6本のグラフは一斉に途切れます。**「—」はセンサーの記録が不足している印です。** この5秒間も映像のスコアは残し、映像とセンサーを組み合わせた分析からは除外しました。

![ブラウザーで2つのモデルが同じ炎を囲む様子と、右側のセンサー記録が欠けた部分](images/indoor/replay.ja.jpg)

## お使いの端末で2つのモデルを動かす

1. 音声なしの短い映像6本から1本を選びます。目印のある3か所に直接移動することも、好きなフレームで止めることもできます。CPUのグラフは元の映像を5秒ごとに1枚ずつ解析した結果です。再生中は3か所のうち現在位置に最も近い値を表示します。再生するだけでAIモデルが動くことはありません。
2. **AIで比較**を押すと、ブラウザーが選んだONNXモデルと実行環境を読み込みます。各モデルには、一時停止したフレーム全体（1280 × 720）と、同じフレームから切り出した部分（640 × 360）を順に入力します。**1×と2×**を切り替えると、映像、スコア、枠が一緒に変わります。切り出す範囲は各映像について手作業で決めました。拡大すると周囲の情報が失われ、元の映像にない細部も復元できません。
3. **設定**で対象、モデルの組み合わせ、実行環境を変更できます。実線がA、破線がBです。対象クラスで最も高いスコアが0.25以上のときだけ、各モデルの枠が表示されます。別のフレームに移ると、直前の結果は消えます。[お手元の動画やウェブカメラ](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=local&task=smoke&lang=ja)でも試せます。

<img src="images/indoor/phone.ja.jpg" width="330" alt="ドライアイスの霧を2倍に拡大し、Chromeで2つのモデルを実行したスマートフォン幅の画面">

**白い霧を煙と判定することもあります。** この映像はドライアイスを使った対照実験です。上のChromeの画面では、2倍に拡大するとD-FireとLookoutの両方で煙のスコアが表示基準を超えました。映像全体に戻すとどうなるでしょうか。スコアから物質の種類や火災の発生確率は分かりません。抜粋した映像を再解析しても、元の映像から計算したCPUのグラフは変わりません。

| 場面 | 見どころ |
| --- | --- |
| [R22・ポリウレタン](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&take=R22&frame=275) | センサー記録が途切れた間も炎が見えます。 |
| [R03・綿ロープ](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&take=R03) | 小さな炎を拡大すると、周囲の何が見えなくなるでしょうか。 |
| [R15・ドライアイス](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&take=R15&models=1&zoom=2) | 煙のスコアは一度上がった後も高いままでしょうか。 |
| [R28・加湿器](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&take=R28) | 加湿器から霧が出る対照実験です。 |
| [R23・木材](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&take=R23) | 映像のかすみだけでは発火時刻は分かりません。 |
| [R33・視界の遮蔽](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&take=R33) | 映像はほとんど変わりません。赤外線の値の変化に注目してください。 |

## 2回続けて反応したときだけ数えると？

[全33回の記録](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&record=R22&slot=51#inExplore)で、モデル、しきい値、必要な観測回数を変更できます。映像だけの集計では、5秒間の各区間で炎か煙のどちらかが基準に達すると印を付けます。Lookoutの対象は煙だけです。同じ実験で何度反応しても、実験単位では1件と数えます。

![燃焼実験24回と対照実験9回の反応。R22ではセンサーが欠測しても映像のスコアは残る](images/indoor/gap.ja.jpg)

| 表示基準 0.25 | 燃焼実験24回のうち反応した回数、1回以上 → 2回連続 | 対照実験9回のうち反応した回数、1回以上 → 2回連続 |
| --- | ---: | ---: |
| Flame 640とFire + smoke 320 | 21 → 20 | 0 → 0 |
| D-Fire YOLOv8n | 23 → 22 | 2 → 0 |
| Fire Viewer YOLO26s 640 | 22 → 21 | 1 → 0 |
| Fire Viewer YOLO26s 928 | 22 → 21 | 1 → 0 |
| Lookout YOLO11n | 7 → 5 | 1 → 1 |

YOLO26sの928ピクセル入力で2回連続を条件にすると、ドライアイスの実験R15から印が消えます。同時に燃焼実験でも1件、印が消えました。**実験日誌から分かるのは、各回でどの実験をしたかまでです。どのフレームに炎や煙が映っているかは分かりません。** この表から事象単位の適合率、再現率、検出の遅れは算出できません。連続する2回の反応は、場所や対象が異なる場合もあります。

## 別の日の実験にもセンサーは役立つか

収録した5日間のうち1日分をすべて評価用に残し、ほかの4日分で学習しました。評価日を替えて5回繰り返しています。燃焼実験と対照実験の両方があるのは2日だけです。同じ日の両実験を1回ずつ組み合わせ、燃焼実験のスコアが高かった組を数えました。同点はありませんでした。

| 入力 | 8月4日・1 × 4 | 8月10日・6 × 5 | 日別AUCの平均 |
| --- | ---: | ---: | ---: |
| 映像のみ | 4 / 4 | 26 / 30 | 93.3% |
| センサー6チャンネルのみ | 4 / 4 | 30 / 30 | 100.0% |
| 映像とセンサー6チャンネル | 4 / 4 | 30 / 30 | 100.0% |
| 収録時間の長さのみ | 4 / 4 | 28 / 30 | 96.7% |

事前に決めた比較では、映像にセンサーを加えたときの差は**8月4日が0、8月10日が4/30**でした。2日を均等に扱うと**平均で6.7ポイントの上昇**です。センサーだけでも同じ組を区別できました。学習データを変えずに空室の記録だけを採点から外すと、差は8.3ポイントになります。34組に同じ記録が繰り返し登場するため、各比較は独立ではありません。

**8月10日は、収録時間の長さだけでも30組中28組で燃焼実験のスコアが高くなりました。** 実験の日程、照明、同じ部屋での撮影などが結果に影響した可能性があります。映像とセンサーを組み合わせるとすべての組で燃焼実験が上回りましたが、基準を0に固定すると燃焼実験のR23とR32は基準に届きません。別の現場でも効果があるかは、さらに検証が必要です。

[映像だけを選んだ画面](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&sensors=0&mat=R32&ctrl=R27#inCompare)で順序が逆になった4か所は、すべて視界が遮られたR32とR33にあります。**映像とセンサー**に切り替え、マスを選ぶと両方の記録を開けます。ブラウザーが公開済みの評価スコア132個を再計算し、一致を確かめてから表を表示します。個々のセンサーを選ぶ機能は追加の探索用です。

![映像だけの比較で対照実験の方が高くなった4か所と、収録時間の長さだけで試した結果](images/indoor/pairs.ja.jpg)

## 検証方法と解釈の範囲

- **資料と時間区分**　[MmodalFire 第1版](https://doi.org/10.6084/m9.figshare.28804448.v1)の長時間映像28ファイルを調べ、実験日誌とセンサー記録を照合して33回の実験にまとめました。[データ論文](https://doi.org/10.1038/s41597-026-06810-6)で編集された映像の区分とは異なります。5秒ずつに区切った4,584区間のうち、センサー記録が十分にあったのは4,565区間です。R22で連続して欠けた19区間は補間していません。
- **時計の照合**　キーフレームに写る日付と時刻を読み、区間の開始から2秒後を優先し、次に1秒後、3秒後の順で選びました。基準より1秒早いものが2,282枚、一致したものが2,295枚、1秒遅いものが7枚です。機器同士の時計が実際に同期していたかは確認できません。CPUで解析する前に時計と部屋の文字表示を隠しました。実験範囲より後にある破損部分は事前に除外しました。[前後に30秒ずらした比較](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja#inTiming)は相関を見るためのもので、警報の遅れは測れません。
- **観測値**　各区間で毎秒40行以上の記録がある場合に、センサーの6チャンネルごとに5秒間の中央値を求めました。中央の値が2つあれば小さい方を採用し、単位は機器の出力のままとしました。映像にはYOLO26sの928ピクセル入力による炎と煙の各スコアの95パーセンタイル値を、センサーには各チャンネルの95パーセンタイル値と5パーセンタイル値の差を使いました。1回分の実験に集約する際に時間順序は失われます。
- **学習と採点**　平均と標準偏差は学習データだけから求め、両クラスの重みの合計を等しくして、正則化係数0.25でリッジ回帰を行いました。収録時間は別のモデルだけで使用しました。日別AUCの計算では同点を0.5件とし、2日間を均等に扱います。別に行ったしきい値の検証では、スコアが0以上のときに印を付けました。
- **繰り返し実行**　同じ端末で元の圧縮ファイルを別々に2回展開し、それぞれCPUで27,504回推論しました。区間ごとの値と入出力全体のハッシュが一致しました。先行する試行では1,068回の推論後、フレームの選択処理で停止しました。途中結果は使わず、選択コードを修正して元の時刻をすべて再確認しました。例示する映像は採点後に選んでいます。

[推論前に公開した計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/3ecab2eb480c64bab5e94fd6a3e41fce27120ac5/research/indoor-plan.json) · [元資料の一覧](../research/indoor-sources.json) · [観測時刻](../research/indoor-grid.json) · [実行記録](../research/indoor-runs.json) · [区間別の数値](../outputs/indoor-traces.json) · [全結果](../outputs/indoor-study.json)

## 再現手順

リポジトリのルートで次のコマンドを実行すると、映像や重みをダウンロードせずに公開済みのスコアを検証できます。Python 3.12を使います。

```sh
python3.12 -m venv work/indoor/env
py=work/indoor/env/bin/python
"$py" -m pip install numpy==2.2.6
"$py" -W error research/indoor_score.py
"$py" -m unittest test_indoor_clock test_indoor_score test_indoor_release
```

すべての観測値を収集し直す場合は、展開するたびに新しいフォルダーを使ってください。基準環境はAppleシリコン、Python 3.12.11、bsdtar、libx264に対応したFFmpegとffprobe 8.1.1です。[配布元のページ](https://springernature.figshare.com/articles/dataset/MmodalFire_A_Multimodal_Dataset_Comprising_Video_and_Physical_Sensing_Data_for_Detecting_Indoor_Fires/28804448/1)から`MmodalFire.rar`を取得し、`work/indoor/`に保存します。モデルごとの条件を確認し、[モデルの準備手順](plume.ja.md)に従って`onnx`、`checkpoint`の取得と2種類の入力サイズへの変換を行います。FIRESENSEの圧縮ファイルは不要です。システムやパッケージのバージョンによって結果が変わる場合があります。スコア検証では、区間別の数値に記録された基準環境を照合します。

```sh
"$py" -m pip install opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
for pass in a b
do
  "$py" research/indoor_clock.py --cache "work/indoor/cache-$pass" \
    --extract work/indoor/MmodalFire.rar
  "$py" research/indoor_collect.py --cache "work/indoor/cache-$pass" \
    --output "work/indoor/pass-$pass.json"
done
cmp work/indoor/pass-a.json work/indoor/pass-b.json
"$py" research/indoor_score.py --input work/indoor/pass-a.json work/indoor/pass-b.json
"$py" research/indoor_media.py --cache work/indoor/cache-a
```

ウェブの確認にはローカルの`plume`プロファイル、インストール済みのChrome、`playwright-core`を使います。確認用スクリプトは再生とモデル実行を検証し、テスト用ブラウザーの中で応答データの破損も再現します。キャプチャー用スクリプトは3言語の実際の画面を保存します。

```sh
python3 offline.py prepare --profile plume
python3 offline.py serve --profile plume --port 8787
```

別のターミナルを開き、リポジトリのルートで次のコマンドを実行します。

```sh
INFER=1 node research/check-indoor.cjs http://127.0.0.1:8787/
node research/capture-indoor.cjs http://127.0.0.1:8787/
```

## 出典と利用条件

Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang, Gang Wang. [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1), Figshare, 2026-03-28. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

画面端の文字を切り落とし、縮小して毎秒25フレームで再エンコードした音声なしの抜粋映像6本と、そのプレビューを作成しました。各301フレームです。全フレームを元映像の表示時刻と照合しました。再エンコード前後の相対時刻の差は最大4ミリ秒です。グラフ、数値、画面キャプチャーも同じ資料から作成しました。[編集内容と元の時刻](../outputs/indoor-media.json) · [クレジット](../media/SOURCES.ja.md)。

[コード](../LICENSE)はApache-2.0で公開しています。モデルの重みには別の条件があります。[モデルの記録](../research/plume-plan.json)では、従来の2モデルがMIT、D-Fire、Lookout、Fire ViewerがAGPL-3.0と記載されています。再利用前に基盤モデルやツールの条件も確認してください。重みと元映像の全編は配布していません。
