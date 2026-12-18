[English](indoor-windows.md) · [한국어](indoor-windows.ko.md) · [**日本語**](indoor-windows.ja.md)

# 観測時間を最初の175秒にそろえると、何が変わるか

[観測時間を変えてみる](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&window=first35#inWindow) · [30組すべてが同点になる例](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&rank=C&precision=cut#iwChart) · [計算結果](../outputs/indoor-windows.json)

> 研究・教育向けの公開版です。実際の安全判断や火災警報には使わないでください。

8月10日の燃焼実験6回と対照実験5回を1件ずつ組み合わせると、30組のペアができます。**録画の長さしか使わなくても、30組のうち28組で燃焼実験のスコアが上回りました。** 実験の日程が結果に影響した可能性があります。そこで、一番短い記録に合わせて、どの実験も冒頭の175秒だけで比較し直しました。

[![冒頭175秒を選択した画面。左にR22の映像スコアとセンサーの欠測区間、右に4通りの入力で比較した結果を表示](images/indoor-windows/duration.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja#inWindow)

**センサーを加えたときの差は広がりましたが、順位スコアは両方とも下がりました。** 映像だけでは93.3%から68.3%に、映像とセンサーを合わせると100.0%から88.3%に下がりました。差が6.7ポイントから20.0ポイントに広がったのは、映像だけの場合に、より大きく低下したためです。

## 同じ日に行った実験の比べ方

同じ日の燃焼実験と対照実験を1件ずつ比べ、燃焼実験のスコアが高ければ1点、同点なら0.5点、対照実験が高ければ0点とします。日ごとの得点率を出し、2日分を同じ重みで平均します。表の数は **燃焼実験が上回った組 / 同点の組 / 対照実験が上回った組** の順です。

| 入力と観測時間 | 8月4日 | 8月10日 | 日ごとの平均 |
| --- | ---: | ---: | ---: |
| 映像 · 全編 | 4 / 0 / 0 | 26 / 0 / 4 | 93.3% |
| センサー · 全編 | 4 / 0 / 0 | 30 / 0 / 0 | 100.0% |
| 映像＋センサー · 全編 | 4 / 0 / 0 | 30 / 0 / 0 | 100.0% |
| 長さのみ · 全編 | 4 / 0 / 0 | 28 / 0 / 2 | 96.7% |
| 映像 · 冒頭175秒 | 4 / 0 / 0 | 10 / 2 / 18 | 68.3% |
| センサー · 冒頭175秒 | 4 / 0 / 0 | 22 / 0 / 8 | 86.7% |
| 映像＋センサー · 冒頭175秒 | 4 / 0 / 0 | 23 / 0 / 7 | 88.3% |
| 長さのみ · 冒頭175秒 | 0 / 4 / 0 | 0 / 30 / 0 | 50.0% |

- 8月4日は燃焼実験1回と対照実験4回だけです。この4組と、8月10日の30組に同じ重みを付けています。同じ記録を複数のペアで使っているので、34件の独立した事例としては扱えません。
- **順位が上でも、表示の基準を満たすとは限りません。** 映像とセンサーを合わせて冒頭175秒を調べると、スコアが0以上になったのは、5日間の燃焼実験24回中19回、対照実験9回中0回です。木材を燃やした4回と、カメラの視野を遮ったヘプタンの実験1回が基準に届きませんでした。記録からは、この区間に炎が映っていたかどうかまでは分かりません。
- 観測時間をそろえると、長さだけで比べた場合はすべて同点になります。ここでの50%は、どのペアでも違いを見分けられないことを意味します。

## 区別できなくなっても平均が上がる例

[0.25未満の映像スコアを0にしてみてください。](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&rank=C&precision=cut#iwChart) 冒頭175秒に絞ると、8月10日の11件すべてで、炎と煙のスコアの95パーセンタイルがともに0になります。一時的に高いスコアが出ても、この集計値には残らないことがあります。

<img src="images/indoor-windows/phone.ja.jpg" width="316" alt="8月10日の30組がすべて同点になっても、2日間の映像の順位スコアは75.0%に上がる例">

- 元の集計では、燃焼実験が上回った10組と同点の2組で、30点中11点でした。
- 変更後は30組すべてが同点で15点です。8月4日は4点満点のままなので、2日間の平均は68.3%から75.0%に上がります。
- 変更したのは保存済みの映像スコアだけです。モデルの重みの数値精度や警報のしきい値を評価する実験ではありません。[元のスコアに戻して](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&rank=C#iwChart)、3つの欄の数を見比べてください。

## ラベルを入れ替える理由

[ブラウザで再計算](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&shuffle=1#iwControls)を押すと、日ごとの燃焼実験と対照実験の件数を変えずに、ラベルの付け方をすべて試せます。8月4日は5通り、8月10日は462通りです。元の組み合わせを含めて計2,310通りになります。評価日のラベルは学習には使いません。

![冒頭175秒でセンサーを加えたときの差の分布。2,310通りのうち275通りで元の差と同じかそれ以上](images/indoor-windows/shuffle.ja.jpg)

センサーを加えたときの差が元の値以上になったのは、全編で550通り、冒頭175秒で275通りでした。全編を長さだけで比べた場合にも、元の値以上になったのはわずか8通りです。撮影日程が実験の種類と結び付いていると、こうした結果が生じます。ラベルが無作為に割り当てられたとは限らないため、この集計から統計的な有意性や火災の確率は判断できません。

## 検証の条件

[全編での結果](indoor.ja.md)を確認した後、[追加検証の計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f0444e402d5085d548532d6509e41090c5e63622/research/indoor-window-plan.json)を公開してから計算しました。同じ実験室の資料を使った探索的な分析です。新しい現場や個々の事象を評価するには別の資料が必要です。

- 33回の実験について、全編と、冒頭・中央・末尾の60秒、120秒、175秒を調べました。10通りの区間それぞれで、映像スコアをそのまま使う、小数第2位に丸める、0.25未満を0に置き換える、という3通りを試し、計30条件を比較しました。
- 映像には、YOLO26s 928で5秒に1枚ずつ求めた炎と煙のスコアを別々に使いました。センサーには6チャンネルごとに95パーセンタイルと5パーセンタイルの差を使いました。区間の起点と終点は映像とセンサーが両方そろう範囲で決めます。R22の末尾95秒はセンサーの欠測を補わず、全編の長さには含めています。
- 評価する日を丸ごと外し、残りの日で2群の重みが等しくなるようにリッジ回帰を学習し直しました。標準化にも学習データだけを使いました。ブラウザは30条件と4通りの入力、33回の実験から得た符号付きスコア3,960件を照合します。ラベルの分布は、初めに保存済みの集計を示します。再計算すると、同点も含めてすべての値の度数を5つの分布で照合します。
- [空室での対照実験を除く](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ja&empty=0#iwChart)と、順位の集計だけが変わります。冒頭175秒では映像のみが65.6%、センサーのみと映像・センサーの併用はともに89.6%です。この1件を含めるかどうかで、併用とセンサーのみの差が変わります。

## 再現手順

Python 3.12、NumPy 2.2.6、Node 25、Chromeで確認しました。

```sh
python3.12 -m venv work/indoor-windows
py=work/indoor-windows/bin/python
"$py" -m pip install numpy==2.2.6
"$py" -W error research/indoor_windows.py
node research/check-indoor-windows.cjs
"$py" -m unittest test_indoor_windows
python3 quickstart.py --no-open --port 8787
```

```sh
npm install --prefix work/window-browser --no-save --ignore-scripts playwright-core@1.66.0
export NODE_PATH="$PWD/work/window-browser/node_modules"
node research/check-window-demo.cjs http://127.0.0.1:8787/
node research/capture-indoor-windows.cjs http://127.0.0.1:8787/
```

最初の2つの検査には映像もモデルの重みも要りません。ブラウザ検査のコマンドは、ローカルサーバーを起動してから別のターミナルで実行します。ここでの統計計算は、[静止させた映像でのモデル実行](indoor.ja.md)とは別です。

## 出典と利用条件

Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang, Gang Wang. [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1), figshare, 2026-03-28 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

映像から求めたスコアとセンサーの記録を時間区間ごとに集計し直しました。図はその結果をChromeで表示した画面です。コードには[Apache-2.0](../LICENSE)を適用しています。元のデータとその集計値には出典を明記してください。[モデルの重みの利用条件](../research/plume-plan.json)は別に定められています。
