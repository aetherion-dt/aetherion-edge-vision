# Aetherion Edge Vision

[English](README.md) · [한국어](README.ko.md) · [日本語](README.ja.md)

**Aetherion Co., Ltd. · 에테리온**

[Browser AI](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html) · [Replay](https://aetherion-dt.github.io/aetherion-edge-vision/) · [機器](docs/hardware.ja.md) · [ライセンス](media/SOURCES.ja.md)

[イベント検証](https://aetherion-dt.github.io/aetherion-edge-vision/review.html) · [FPS 実験](research/review.ja.md)

6 条件を検索し、候補に移動して確認記録を出力します。緑は候補、橙は関節の信頼度不足です。キーワード検索と定型レポートを使用し、VLM は実行しません。

![イベント検証](docs/images/review.png)

![ONNX Runtime Web](docs/images/browser.png)

**インストール不要で試す**　HTTPS で Browser AI を開き、車両、ヘルメット未着用、炎、転倒から一つ選びます。「공개 영상으로 실행」で公開動画、「내 동영상 열기」で端末の動画、「웹캠 연결」でカメラを選択します。カメラは許可した場合のみ使います。「종료 및 화면 지우기」で撮影を停止して画面を消去します。モデル変更時も停止します。

jsDelivr から ONNX Runtime Web を読み込み、Hugging Face の重みを [SHA-256](browser-models.json) で照合します。映像はタブ内で処理します。表示 FPS は推論と描画時間から求めた処理能力の目安です。遅い端末では一部のフレームを飛ばします。Chrome で公開動画、ローカル MP4、仮想カメラを確認しました。実機カメラは未検証です。

枠の数値はモデルのスコアです。転倒は YOLO11n Pose と過去 1.5 秒の肩と腰の位置変化から推定します。関節が隠れたり複数人が映ったりすると判定を保留します。着座や遮蔽、撮影角度で誤判定が起こります。転倒には録画を使い、緊急警報には使用しないでください。

**結果の確認**　Replay は事前計算した検出結果や RTMPose 関節を再生します。下表は検出されたサンプル数です。合成倉庫ではイベントを確認してラベルを出力できます。Pose Replay では同じ関節列で瞬間判定と時系列判定を比較します。FPS と遮蔽を変更するか、固定 FPS の動画と対応する JSON を順に読み込みます。JSON だけでも骨格を確認できます。

**ローカルでの再現**　下の共通コマンドは USB カメラ 0、複数モデル、姿勢抽出、学習の順です。端末サーバーの `/api/state` は直近 200 件を返します。学習前に被験者別に分割します。[予備実験](outputs/GMDCSA24-PILOT.ja.md) は 1 人の 3 動画に限られます。[評価手順](research/validation-protocol.ja.md) も参照してください。

[PPE](https://aetherion-dt.github.io/aetherion-edge-vision/#ppe) · [Fire](https://aetherion-dt.github.io/aetherion-edge-vision/#fire) · [Traffic](https://aetherion-dt.github.io/aetherion-edge-vision/#berlin) · [Pose](https://aetherion-dt.github.io/aetherion-edge-vision/#fall) · [Simulation](https://aetherion-dt.github.io/aetherion-edge-vision/simulation.html) · [Pose Replay](https://aetherion-dt.github.io/aetherion-edge-vision/pose.html)

20 Hz の陽性サンプル数

| Clip | Model | + / N |
|---|---|---|
| PPE | YOLO11n | 122 / 126 |
| Fire | ONNX | 140 / 160 |
| Berlin | COCO | 152 / 160 |
| Fall | RTMPose-s | 12 / 117 |

![Berlin](docs/images/road.png)

![Fire](docs/images/flame.png)

![Simulation](docs/images/console.jpg)

![Pose Replay](docs/images/web-demo.jpg)

## v0.3

**予備実験**　23 FPS で日常動作 2 件の転倒表示は瞬間判定で計 16 件、時系列判定で 0 件でした。転倒動画では 135 件中 79 件と 11 件で、下部 20% を遮蔽して姿勢を再抽出すると 8 件と 0 件になりました。時系列の初回表示は瞬間判定より約 0.39 秒遅れました。正解の開始時刻は不明です。CAUCAFall v5 は HTTP 403 で取得できませんでした。

![23 FPS](docs/images/pilot-results.svg)

```mermaid
flowchart LR
  Video --> RTMPose --> COCO17 --> FPS
  FPS --> Frame --> Replay
  FPS --> Temporal --> Replay
  COCO17 --> MLP
  COCO17 --> PoseTCN
```

## ローカルイベント記録

下記 Python サーバーを実行し、[イベント記録](http://127.0.0.1:8765/journal.html) を開きます。チャンネル、判定時刻、種類、確認状態、メモを検索し、判定と更新履歴を保存できます。JSON はメモを含む現在のページ最大 50 件です。GitHub Pages では公開例のみ確認できます。

![SQLite](docs/images/journal.png)

`work/events.sqlite3` · `GET /api/events` · `POST /api/review`

ローカル DB は削除するまでイベント情報と全メモ履歴を保存します。フレーム、関節、ストリーム URL は保存しません。機密情報は入力しないでください。削除する場合はサーバー停止後に DB と関連 WAL/SHM を削除します。同じファイルハッシュ、チャンネル、種類、開始フレーム、モデル、規則の再処理は重複を除きます。ライブセッションは別々です。

## Git と uv でのローカル実行

### USB

```sh
git clone https://github.com/aetherion-dt/aetherion-edge-vision.git
cd aetherion-edge-vision
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py 0
```

### 複数モデル

```sh
uv run --python 3.12 research/models.py
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py --models work/models media/fire.mp4
```

### ウェブ

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

### 姿勢抽出

```sh
uv venv --python 3.12 work/pose-env
uv pip install --python work/pose-env/bin/python rtmlib==0.0.16 onnxruntime==1.32.0
work/pose-env/bin/python research/extract_pose.py /path/to/clip.mp4 work/clip-pose.json
```

### 学習

**学習**　データセット名を含む被験者 ID を JSON 配列に記録します。全区間を注釈し、秒単位で `fall`、`sit`、`kneel`、`pick` を指定します。区間外は `other` になります。学習・テスト・外部評価の被験者重複を検査し、クラス別のイベント適合率、再現率、遅延、保留率を JSONL に出力します。書き出した 2 個の .pt2 を PyTorch と照合します。10 Hz の [1, 51, 時間] 入力には research/compare.py の inputs を使います。実運用デモは関節の幾何規則を使用します。

```sh
uv pip install --python work/pose-env/bin/python torch==2.15.0
work/pose-env/bin/python research/compare.py work/manifest.json --epochs 15 --export-dir work/run-01
```

### 入力例

```json
{"subject":"caucafall:s01","split":"train","pose":"clip-pose.json","events":[[1.3,2.8,"fall"]]}
```

**ライセンス**　コードは Apache-2.0、CAUCAFall v5 と GMDCSA-24 v2.0 は CC BY 4.0 です。[映像とモデル別の条件](media/SOURCES.ja.md) を確認してください。重みは別途取得します。

## 資料

- [機器の選択とセットアップ](docs/hardware.ja.md)
- [映像とモデルの出典](media/SOURCES.ja.md)
- [予備実験](outputs/GMDCSA24-PILOT.ja.md)
- [データ一覧](research/data-manifest.ja.md)
- [姿勢推定の実験記録](research/experiment-v02.ja.md)
- [監視と確認の流れ](research/product-flow-notes.ja.md)
- [評価手順](research/validation-protocol.ja.md)
