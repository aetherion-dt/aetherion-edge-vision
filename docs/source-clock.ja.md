[English](source-clock.md)　·　[한국어](source-clock.ko.md)　·　**日本語**

# 20秒の映像が0.02秒と計算されたのはなぜ？

[**時刻を比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=walkway&using=avg#source-clock)　·　[間隔が延びた瞬間](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=factory4&using=avg&packet=21#source-clock)　·　[除外したタイムラプス](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=park&using=avg#source-clock)

空港の映像では、ffprobe 8.1.1が返す`avg_frame_rate`は`30000/1`です。599区間をこの値で割ると0.01997秒です。実際に映像パケット600個の最初と最後の表示時刻（PTS）を引くと**19.987秒**になります。この映像では`r_frame_rate = 30000/1001`に切り替えると誤差は1ms未満です。一方、駅のコンコースの映像ではどちらを使っても同じ誤差が生じます。

![Chromeで19.987秒と0.020秒を比較した画面](images/source-clock/airport.ja.jpg)

原本9本のファイル内容をハッシュで照合し、映像パケットの表示時刻を読み取りました。**候補8本、タイムラプスで除外1本、独立評価への登録0本、事象がないと確認した時間は0時間**です。今回の標本の映像を目視したり、モデルで判定したりしていません。デモは相対的な時間間隔と計算結果を表示します。原本9本は読み込みません。

## 1区間のずれを調べる

2つ目の例では、22番目のパケットの直前だけ間隔が68.984msです。残りの226区間はすべて40msです。平均フレームレートを選ぶと、最後の時刻のずれは0.127msですが、22番目のパケットでは26.315msに達します。間隔が延びた原因は分かりません。最後の時刻だけの比較では、途中の大きなずれを見落とします。

<details>
<summary>24fpsを仮定した22番目のパケットのスマートフォン画面</summary>

<img src="images/source-clock/interval.ja.jpg" width="345" alt="スマートフォンで見た68.984msの間隔">

</details>

## 原本9本の時刻情報

表のリンクは平均フレームレートで計算した最後のパケットを開きます。誤差は推定時間からPTSの差を引いた値です。正なら遅く見積もっています。工場の映像は配布元の説明にある24fpsとも比べました。「—」の資料では24fpsを公称値として扱っていません。画面上では任意の映像で24fpsを仮定できます。

| ファイル | パケット数 | 記録時間（秒） | avg_frame_rate | 誤差（ms） | 24と仮定（ms） |
| --- | ---: | ---: | ---: | ---: | ---: |
| [工場01](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=factory1&using=avg&packet=322#source-clock) | 323 | 12.968184 | 2483/100 | 0 | +448.483 |
| [工場02](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=factory2&using=avg&packet=299#source-clock) | 300 | 11.960000 | 25/1 | 0 | +498.333 |
| [工場03](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=factory3&using=avg&packet=238#source-clock) | 239 | 9.585179 | 2483/100 | 0 | +331.487 |
| [工場04](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=factory4&using=avg&packet=227#source-clock) | 228 | 9.108984 | 2918400/117107 | −0.127 | +349.349 |
| [空港](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=walkway&using=avg&packet=599#source-clock) | 600 | 19.987000 | 30000/1 | −19967.033 | — |
| [地下通路](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=tunnel&using=avg&packet=2448#source-clock) | 2449 | 97.920000 | 25/1 | 0 | — |
| [駅構内](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=concourse&using=avg&packet=604#source-clock) | 605 | 10.209000 | 21902/339 | −860.265 | — |
| [駐車場](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=parking&using=avg&packet=1909#source-clock) | 1910 | 63.633000 | 30/1 | +0.333 | — |
| [タイムラプス](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=park&using=avg&packet=920#source-clock) | 921 | 30.697000 | 2997/100 | +0.364 | — |

## どの時刻を基準にするか

0始まりの番号nについて`(PTS[n] − PTS[0]) × time_base`を求め、`n ÷ rate`と比べます。画面上のパケット番号は1から始まります。1パケットが1回の撮影と対応するとは限りません。再生時刻から、現場の実時刻やカメラ間の同期、推論遅延、ブラウザーでの描画時刻までは判断できません。タイムラプスでも再生間隔は一定になり得ます。

今回の9本では、読み出し順に映像の表示時刻が増えていました。今回の検査は、時刻の欠損・逆転・重複、大きな間隔、破損や破棄の印があれば中止します。正常な映像でも対象外になる場合があります。映像の長さがないWebM・Matroskaでは、最初と最後の映像時刻の差を上限とし、コンテナが先に終わればそこで区切ります。最後の画像の推定時間や音声だけの部分は加えません。再エンコード、同じ人物や場所の重複、撮影距離、利用許諾、事象の正解は別途確認が必要です。

FFmpeg · [AVPacket](https://ffmpeg.org/doxygen/trunk/structAVPacket.html) · [AVStream](https://ffmpeg.org/doxygen/trunk/structAVStream.html) · [ffprobe](https://ffmpeg.org/ffprobe.html)

## 選定方法と利用条件

生産現場の資料は、配布全体でSHA-256が一度しか出ない学習フォルダの項目に限りました。記録したシードで4分類ごとに並べ替え、先頭の各1本を選びました。4本とも配布元のハッシュと一致しています。1施設の少数例なので事象の頻度は推定できません。

掘削工事の映像用圧縮ファイル4件で、最初にヘッダーだけを読んでMP4の項目を12、22、6、2件確認しました。後日、別の調査で42件をすべて展開して調べました。ここで扱った原本9件とは別に集計しています。 [パケットの検査と除外基準](field-streams.ja.md) · [合成例で表示順を確認 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&archive=0&frame=4#field-streams)

検証コードはApache-2.0です。モデルの重みは使用していません。相対間隔、計算結果、抽出規則を公開しました。映像、音声、絶対時刻、工場映像ごとのファイル識別子は含めていません。原本にはそれぞれの利用条件が適用されます。

- Oğuzhan Önal, Emre Dandıl (2024). [Video Dataset for Safe and Unsafe Behaviours, v1](https://data.mendeley.com/datasets/xjmtb22pff/1). Mendeley Data. [10.17632/xjmtb22pff.1](https://doi.org/10.17632/xjmtb22pff.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Cheng Zhao, Weiwei Ye, Jinquan Xing, Xingyu Zhang, Jialun Niu, Huiguan Chen (2025). [A Comprehensive Image and Video Dataset for Computer Vision-Based Safety Monitoring in Foundation Pit Construction, v2](https://data.mendeley.com/datasets/xjm2czccx9/2). Mendeley Data. [10.17632/xjm2czccx9.2](https://doi.org/10.17632/xjm2czccx9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Life-Of-Vids · [Airport moving walkway](https://commons.wikimedia.org/wiki/File:Airport_moving_walkway.webm) · 2017-03-13 · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- Sounds of Changes / Työväenmuseo Werstas / Laura Vaara · [The Station Tunnel of the Tampere Station](https://commons.wikimedia.org/wiki/File:The_Station_Tunnel_Of_The_Tampere_Station.webm) · 2018-12-10 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Celsoazevedo · [King’s Cross Station, January 2025](https://commons.wikimedia.org/wiki/File:King%E2%80%99s_Cross_Station,_London,_UK_-_January_2025.webm) · 2026-01-28 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- HendrixHammer · [Vacuum-cleaning the roof of a shopping cart shed](https://commons.wikimedia.org/wiki/File:Vacuum-cleaning_the_roof_of_a_shopping_cart_shed.webm) · 2026-08-01 · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- YellowstoneNPS / Jacob W. Frank · [Tower Fall parking area timelapse](https://commons.wikimedia.org/wiki/File:Tower_Fall_parking_area_timelapse_%2836948468311%29.webm) · 2025-05-25 · [Public domain](https://commons.wikimedia.org/wiki/File:Tower_Fall_parking_area_timelapse_%2836948468311%29.webm)

[Apache-2.0](../LICENSE) · [JSON](../outputs/source-clock.json) · [SHA-256](../research/source-clock-sample.json) · [登録基準](../research/field-intake.ja.md)

## 検査を再現する

リポジトリのルートからPython 3.10以降で各時点の差を再計算します。通信、原本、追加パッケージは不要です。

```sh
python3 research/source_clock.py
python3 -m unittest test_packet_clock test_source_clock
```

以下は任意です。最初のコマンドで配布一覧と指定した圧縮ヘッダーを確認し、2番目で`work/field/clock-check/`にリンクとハッシュの非公開一覧を作成します。どちらも配布元に接続します。許諾の範囲でのみ取得し、一覧と原本は公開フォルダーに置かないでください。この非公開フォルダーの`media/`に、SHA-256をファイル名として拡張子なしで保存します。最後のコマンドでffprobe 8.1.1による結果を公開値と照合し、ディレクトリーごとに1回だけ書き込みます。照合結果は公開許可を意味しません。

```sh
python3 research/source_clock.py --remote
python3 research/source_clock.py --index clock-check
```

```sh
python3 research/source_clock.py --local clock-check
```

[Python](../research/source_clock.py) · [PTS](../research/packet_clock.py) · [RAR5](../research/field_archives.py) · [Playwright Core / Chrome](../research/check-source-clock.cjs)
