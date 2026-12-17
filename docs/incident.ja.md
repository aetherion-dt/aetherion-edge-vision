# 4つの映像から検出の瞬間をたどる

[English](incident.md)　·　[한국어](incident.ko.md)　·　**日本語**

[**4つの映像を開く ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja)　·　[ブラウザで監視を試す](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&view=monitor)　·　[各例の数値](../outputs/review-moments.json)

4本は別々の場所と時刻に撮影されています。スライダーの中央は**各映像で選んだ瞬間**です。前後1秒を見比べたり、元映像に切り替えたりできます。チャンネルを開くと1コマ（50ミリ秒）または0.5秒ずつ移動できます。枠が出るのは計算済みの時点だけです。隣のコマで枠が消えても、事象が終わったとは限りません。

[![橋の改修、駐車場の車両火災、ダンプトラック、転倒の実演をそれぞれの注目時点にそろえた画面](images/incident/channels.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja)

<sub>Chrome · 計算済みの例 · Mikael Maffei / Sounds of Changes · Marius Nilsen · Ds02006 · Alam et al. · [各映像の出典・利用条件・編集内容](../media/SOURCES.ja.md#incident)</sub>

**チャンネル一覧に戻る**、Escキー、ブラウザの戻る操作で、時間のずれとキーボードのフォーカスを保ったまま一覧に戻れます。最初の画面ではモデルの重みをダウンロードしません。4例は判断の仕組みを説明するために選んだもので、新しい現場での精度は別途検証が必要です。

| CH | 時点（秒） | 注目点 |
| --- | --- | --- |
| [01 · ヘルメット](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&moment=bridge) | 9.00 → 6.00 | 9秒の時点で01番の人物を切り出すとヘルメットの候補が現れます。6秒ではどちらも判定保留です。番号は毎回振り直します。個人別の正解ラベルはありません。 |
| [02 · 炎](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&moment=windsor) | 4.00 → 7.00 | 4秒では炎と最も重なる枠が両方の条件を満たします。7秒では重なりが大きくなる一方、スコアは基準を下回ります。 |
| [03 · ダンプトラック](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&moment=tipper) | 5.60 | 重なりの基準を0.50から0.49に下げてみてください。YOLO26nのIoUは丸める前で0.49982473です。枠はそのままで、一致の判定が変わります。 |
| [04 · 転倒の実演](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&moment=backward) | 3.80 → 4.20 | 同じ姿勢の系列で、動きも見るルールが先に反応しました。0.40秒の差はこの1例での結果です。姿勢の解析間隔は0.20秒です。 |

## 炎を捉えた枠が、なぜ検出として数えられないのか

**CH 02** で **4.00秒** と **7.00秒** を見比べてください。7秒の時点で炎と最もよく重なった枠のスコアは **0.247**。基準の **0.25** にわずかに届きません。1コマ進めると枠が消え、どの瞬間の数値なのかが分かります。

[![7秒の時点でスコア0.247、IoUは0.814](images/incident/fire.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&moment=windsor)

2つの枠が重なる面積を、両方の枠を合わせた面積で割った値がIoUです。白い破線は240 × 135の縮小画像で手作業で囲んだ炎の範囲です。スコア0.10以上の候補から最も重なる枠を表示します。**同じ枠が両方の条件を満たす**と一致です。スコアは火災の規模や緊急事態の確率を表すものではありません。

| 時点 | スコア ≥ 0.25 | IoU ≥ 0.50 | 判定 |
| --- | --- | --- | --- |
| 4.00 s | 0.494 | 0.574 | 一致 |
| 7.00 s | 0.247 | 0.814 | 不一致 |

7秒ではほかの2枠のスコアが0.25を超えますが、IoUは0.000と0.190です。別々の枠から最高スコアと最大IoUを取って組み合わせると、誤って一致になります。このため、監視画面では同じコマの別の場所に炎の候補が表示されることがあります。

## 同じ4本を手元のブラウザで解析する

1. **リアルタイム監視へ → AI 開始** を選ぶとブラウザが4本を読み込み、監視用モデルを実行します。初期設定はYOLO11n PPE、Fire、YOLO11n Vehicle、YOLO26n Poseです。上の例とはモデルや設定が異なります。04の人物の姿勢を検出しても、それだけで転倒とは判定しません。

2. 公開映像のイベントを選び、**発生時点を開く** を押します。監視を続けながら別のプレーヤーでその瞬間を再生します。推論はやり直しません。フレームの時刻が取得できない場合や再生時刻と合わない場合は、目安であることを示して枠を非表示にします。

3. 手元のファイルやウェブカメラには再生リンクが付きません。録画もアップロードも不要です。タブのメモリに残るのは直近40件までです。メタデータのみの設定にすると、保存済みの画像と枠の座標を消去します。停止すると一覧も消えます。事象へのリンクを共有できるのは用意した4例だけです。

[![人物を切り出すと現れるヘルメットの候補](images/incident/closeup.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ja&moment=bridge)

[ヘルメットの検証](focus.ja.md) · [転倒の時点を比較](fall-review.ja.md) · [スマートフォンでの表示](images/incident/phone.ja.jpg)

## 検証手順

公開デモはインストール不要です。以下は検証を再現する手順です。重みの利用条件を確認した上で、オンラインの状態でプロジェクト直下からキャッシュを準備します。ローカルサーバーの既定ポートは8787です。

```sh
python3 offline.py prepare --profile all
python3 offline.py serve --profile all
```

プロジェクト直下でもう1つターミナルを開き、Python 3.12、Node、インストール済みのChromeを使います。入力を照合し、炎の2コマをCPUで再計算します。ブラウザの検証では同じ公開映像を2通りの方法で読み込み、外部への通信と書き込み要求を遮断します。

```sh
python3.12 -m venv work/incident-tests
. work/incident-tests/bin/activate
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
python research/review_moments.py
python -m unittest test_review_moments
npm install --prefix work/incident-tests --ignore-scripts --no-save playwright-core@1.66.0
NODE_PATH="$PWD/work/incident-tests/node_modules" node research/check-incident.cjs
NODE_PATH="$PWD/work/incident-tests/node_modules" node research/capture-incident.cjs incident-screens
```

[Apache-2.0](../LICENSE) · [各映像の出典・利用条件・編集内容](../media/SOURCES.ja.md#incident) · [別途取得するモデルの出典とハッシュ](../browser-models.json) · [フレーム検証コード](../research/review_moments.py) · [Chrome](../research/check-incident.cjs)

**研究用のデモです。実際の安全判断には使わないでください。** コードのライセンスは映像や外部の重みには適用されません。
