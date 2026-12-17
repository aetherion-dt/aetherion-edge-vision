# 人は見えても、ヘルメットまで見えるでしょうか

[English](focus.md)　·　[한국어](focus.ko.md)　·　**日本語**

[**橋の工事現場を9秒から見る ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=bridge&at=9&slot=1) · [グラフを切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja#results) · [実行前に公開した計画](https://github.com/aetherion-dt/aetherion-edge-vision/blob/d7e9597b66ab66c8d2891d070f20770a97402d06/research/focus-plan.json) · [集計データ](../outputs/focus-study.json)

別の検証用画像200枚では、YOLO26s PPEが正しく捉えた未着用のラベルは179件中 **30件から56件** に増えました。新たに33件を捉えた一方で、元の画像で捉えた7件を見失い、拡大後も計123件を見逃しました。現場写真9枚では、小さく写った人物のうち検出できた **14人全員** で拡大後も判定を保留しました。この写真には個人別の着用ラベルがありません。**研究用です。実際の安全判断には使わないでください。**

以前に調べた資料を再利用した探索的な実験です。今回の比較を始める前に、4通りの入力範囲、候補を人物に対応付ける規則、人数の上限、主な評価項目を公開しました。この結果で従来のデモの初期設定は変更していません。

## 同じ場面を手元の端末で試す

橋の工事映像の6秒地点では、検出された4枠すべてで両方の判定が保留です。9秒に進むと、拡大した2枠にヘルメットの候補が現れます。番号は毎回スコア順に振り直すため、前後のコマで同じ人を示すとは限りません。計算済みの例は1秒ごとに1枚です。道路舗装と移動中の作業員は静止画です。

[6 s](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=bridge&at=6&slot=1) → [9 s](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=bridge&at=9&slot=1) · [04](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=road&slot=4)

**道路の舗装 → 人物 04 → この端末で実行**を選びます。ブラウザはモデルのファイルを検証し、同じ画像を2通りに処理します。入力画像で人物が縦に何ピクセルを占めるか、判定と処理時間がどう変わるかを比べてください。拡大すると元の画像にある小さな手がかりを拾えますが、隠れた頭部を復元することはできません。下の暗い画面はChromeでWebGPUとWASMを使った実行結果、スマートフォンの画面は計算済みの結果です。

[![ChromeでYOLO26s PPEを実行。左端の人物を拡大した場合にのみ、ヘルメットの候補が現れます。](images/focus/live.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=road&slot=4)

<sub>Chrome · WebGPU + WASM · [ITB495](https://commons.wikimedia.org/wiki/File:I-69_Construction_Indiana_-_53263467569.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · [3点の出典と利用条件](../media/SOURCES.ja.md#focus)</sub>

<details>
<summary>スマートフォンでの表示</summary>

<img src="images/focus/phone.ja.jpg" width="350" alt="ChromeでYOLO26s PPEを実行。左端の人物を拡大した場合にのみ、ヘルメットの候補が現れます。">

Chromeで撮影した計算済みの例。切り出しと検出枠を追加 · [ITB495](https://commons.wikimedia.org/wiki/File:I-69_Construction_Indiana_-_53263467569.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

</details>

ファイルとカメラ映像はメモリ内で処理し、送信しません。音声の収集、顔の照合、個人を特定する固定IDの付与も行いません。リンクで共有できるのは公開サンプルだけです。オンライン版は実行時に必要なファイルと重みを取得します。WebGPUで処理できない場合はWASMで再試行できます。RFの頭部分類にはWASMを使います。デコード、丸め、実行環境でスコアや枠の順序が変わる場合があります。再生中は一部のフレームが飛び、ページを離れるとカメラを止めます。

## どのラベルを新たに捉えたか

[![検証用画像200枚の集計。全体で30件、人物の拡大で56件が一致。](images/focus/study.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja#results)

| 入力範囲 | 保護具の検出回数 | 一致 / 179 | 未対応 | 見逃し | 保留 / 491 | 中央値・95%点 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| 画像全体 | 200 | 30 | 8 | 149 | 299 | 43.8 · 45.6 |
| 重なりのある左右2領域 | 400 | 38 | 7 | 141 | 262 | 87.5 · 90.8 |
| 広めに切り出し | 491 | 47 | 9 | 132 | 225 | 89.0 · 176.1 |
| 人物を拡大 | 491 | 56 | 7 | 123 | 219 | 88.9 · 176.0 |

**検証用画像200枚で、YOLO26s PPEによる未着用の検出を調べました。** 適合率は78.9%から88.9%、再現率は16.8%から31.3%に変わりました。一致数は26枚で増え、6枚で減り、168枚は変わりませんでした。同じ実行回数で広めの切り出しと比べると、狭い範囲では15件を新たに捉え、6件を見失いました。別に集計した着用ラベル294件では、一致数が142件から193件に増え、正解と対応しなかった検出も12件から16件に増えました。

検出回数は200枚の合計です。保留は採用した人物枠で数え、見逃しは人物の検出に失敗した場合も含めて正解ラベルで数えます。人物枠は491件を残し、上限を超えた58件を除きました。枠の数から実人数は分かりません。所要時間には前処理、推論、座標の復元、人物との対応付けを含みます。共通の人物検出には別途、1枚当たり中央値で89.4 msかかりました。CPUの1スレッドで2回の予備実行後、処理順を入れ替えて測りました。デコード、採点、初期化、ダウンロードは除いています。中央値同士を足しても全体の遅延にはなりません。

**見逃した123件はどこにあったか。** 事後の点検では、正解の中心が人物枠の上部40%に入らなかったものが45件、複数の枠に入ったものが18件ありました。残る60件の内訳は候補なし40件、候補の矛盾2件、逆のクラス13件、同じクラスでも対応しなかった枠5件です。位置と状態を分類しただけで、原因は特定できません。高さ16ピクセル未満の正解18件のうち、拡大しても検出できたのは1件でした。200枚を画像単位でペアを保って4,000回復元抽出したところ、純増数の中央95%は+12～+42件でした（シード1729）。場所や人物ごとの相関は不明です。

## 同じ人物で切り出し方を4通り比較

```mermaid
flowchart TD
    A["同一のコマ"] --> B["左右2領域で人物検出"] --> C["上位4枠までを採用"]
    C --> D["画像全体"]
    C --> E["重なりのある左右2領域"]
    C --> F["広めに切り出し"]
    C --> G["人物を拡大"]
    D --> H["候補を一つに絞るか保留"]
    E --> H
    F --> H
    G --> H
    H --> I["同じ正解と照合"]
    style G fill:#d7f5ea,color:#103b36,stroke:#008576
```

1. 幅の9/16ずつを占める左右の領域でYOLO26sを実行します。中心がそれぞれの担当する半分にあり、スコアが0.35以上の上位4枠を残します。全体画像と左右2分割を比較の基準にし、広い切り出しと狭い切り出しには同じ人物枠を使います。正解から切り出し位置を決めることはありません。

2. 正方形の中心は人物枠の左右中央、上端から高さの34%の位置です。一辺は96ピクセル、高さの1.25倍、幅の1.5倍のうち最大の値を切り上げます。広い範囲ではその2倍です。どちらも画像の短辺を上限とし、余白を加えずに内側へずらします。

3. 候補の中心は1人分の枠の上部40%だけに入る必要があります。人物を切り出した場合は、その対象とも一致する必要があります。各クラスで最高スコアを残し、両方ある場合も両方ない場合も保留します。人物自体の見逃しは別に数えます。ヘルメットを検出できなかっただけで未着用とは判定しません。

4. クラスごとにスコアの高い順にIoU 0.50以上の正解と対応付けます。各正解は1回だけ使います。YOLOの保護具検出は0.35以上を採用します。追加実験ではRF-DETR Smallが検出した頭部（0.30以上）からIoUが0.50を超える重複を除きます。原画像から頭部の1.30倍の範囲を切り出し、DINOv2 SmallとRBFカーネルのSVMで分類します（閾値0.50）。頭部とヘルメットの正解枠は範囲が異なるため、同じモデル内で比べてください。グラフではYOLO11n PPEとRFの方式も選べます。

## 小さく写った人物では何が難しいか

現場写真9枚で人物の正解30件中22件に一致しました。身長が画面の高さの1/9以下に写った21件では14件に一致し、7件を見逃しました。YOLO26s PPEは全体でも拡大後も14件すべてで保留しました。RFでは全体で2件、拡大後に8件の候補が出ました（着用3件、未着用の可能性5件、残る6件は保留）。個人ごとの着用ラベルがないため、正否は評価できません。

以前に選んだ6枚には小さく写った人物が15人います。分析後、AIを用いて画面を一度確認したところ、10人の頭部はおよそ8～16ピクセルの大きさでした。残りは遮蔽1件、反射光2件、コントラスト不足2件です。見え方の概算で、独立した人手による確認はまだです。人物は15人中12人を検出し、YOLO26s PPEは12人全員で保留、RFでは7件の候補が出ました。この6枚は先の9枚に含まれます。

別の縮小実験では同じ200枚の長辺を480ピクセルにして、1920 × 1080の灰色の背景に置きました。未着用の一致数は11件から47件に、対応の付かない検出は3件から13件に増えました。大きさだけを変えた合成条件です。未知の現場の距離やレンズのぼけ、動き、遮蔽を再現するものではありません。

<a id="camera-recovery"></a>

## 映像が途切れた後、直前の判定はいつまで残る？

Mac 1台で模擬カメラを中断し、**36回とも再接続**できました。消去した判定が再び表示された回数は **0回** です。ただし、新しいフレームだけが届かなくなった場合、消去まで **3,447～3,593ミリ秒** かかりました。実機の抜き差しやOSのスリープは試験していません。

![カメラの復帰試験](images/focus/recovery.ja.svg)

| 中断条件 | 回数 | 消去まで（ms） | 試験上限（ms） |
| --- | ---: | ---: | ---: |
| トラック停止 | 12 | 21–23 | 1000 |
| タブの非表示 | 6 | 1–2 | 1000 |
| トラック無効化 | 6 | 21–65 | 1000 |
| ページ凍結 | 6 | 1 | 1000 |
| フレーム途絶 | 6 | 3447–3593 | 4500 |

トラックを停止・無効化した場合と、タブ非表示・ページ凍結のイベントを送った場合は65ミリ秒以内に消去しました。トラックが動いたまま映像が止まると、再生時刻だけは進むことがあります。この画面は次のフレームを約3.5秒待ちます。**その間は直前の判定が表示されたままになることがあります。** 警報や安全判断には使えません。

道路工事の写真1枚を繰り返し、900 × 540の模擬映像トラックに送りました。指定したフレームレートは10 FPSです。人物と保護具のYOLO26sモデルをブラウザで実行しました。Apple M4 Pro搭載のMac 1台（macOS 27.2.1）でChrome 159.0.8154.60のWebGPUとWASM、Playwright WebKit 26.4のWASMを同時に動かし、初回の結果から各30分を2回ずつ測りました。速度の優劣、現場での連続稼働時間、他の機器での性能は判断できません。

消去後に1.7秒待ち、試験スクリプトでカメラの接続と解析の開始を再度操作しました。接続要求から最初の新しい判定まで887～4,783ミリ秒でした。消去と待機に要した時間は含みません。カメラが自動で再開したわけではありません。画面表示、処理時間の表示、トラックの状態を検証したもので、システムメモリからの完全な消去を証明するものではありません。

[事前計画](../research/focus-camera-plan.json) · [実行記録](../research/focus-camera-runs.json) · [結果](../outputs/focus-camera.json) · [検証コード](../research/verify_focus_camera.py)

## 手元で再現する

ウェブデモはインストール不要です。**ローカル**で再現する場合はリポジトリのルートから始めます。取得する前に下記のモデルと資料の利用条件をご確認ください。コマンド例はPOSIXシェル用です。サーバーはこの端末からのみ接続できます。

映像が届かなくても再生時刻は進む場合があります。この画面ではフレームの到着通知またはデコード済みフレーム数を確認します。3.5秒間新しいフレームが届かなければ、次の確認時（標準間隔125 ms）に入力を停止して画面を消去します。トラックの終了、タブの非表示、ブラウザのフリーズ通知でも消去します。再開には手動での接続が必要です。テストでは接続を維持したまま映像の供給だけを止め、結果が消えたままか確認します。

```sh
python3 offline.py prepare --profile focus
python3 offline.py check --profile focus
python3 offline.py serve --profile focus --port 8787
```

`http://127.0.0.1:8787/focus.html?lang=ja&sample=bridge&at=9&slot=1`

サーバーを起動したまま、別の端末ウィンドウでChromeのテストも実行できます。Node、Playwright Core、インストール済みのGoogle Chromeが必要です。出典を記したローカルの例と模擬カメラだけを使います。ページから外部へのリクエストを遮断し、再生、推論、壊れたファイル、取消、カメラ停止、タブ非表示を確認します。実機のUSB切断やスリープからの復帰は別に検証する必要があります。

```sh
npm install --prefix work/focus-tests --ignore-scripts --no-save playwright-core@1.66.0
NODE_PATH="$PWD/work/focus-tests/node_modules" node research/focus_browser.cjs
```

[カメラの試験計画](../research/focus-camera-plan.json)では30分間に入力を6回中断し、ブラウザと実行方式ごとに2回ずつ試します。[計測スクリプト](../research/measure-focus-camera.cjs)は出典を記した道路舗装の写真を模擬カメラで送ります。上のサーバーを起動した状態で `NODE_PATH="$PWD/work/focus-tests/node_modules" node research/measure-focus-camera.cjs chrome-gpu pulse-check --short` を実行すると短時間で動作確認できます。30分間の試験では `--short` を外し、新しいフォルダー名を指定します。`chrome-cpu` と `webkit-cpu` も選べます。WebKitにはPlaywrightのバージョンに合ったブラウザが必要です。過去の判定が再表示されないか、手動で復帰できるかを確認する試験です。

カメラやインターネット接続がなくても、公開記録を検証できます。次の3つのコマンドにはPython 3.10以降だけが必要です。Git履歴がある場合は最初のコマンドに `--git` を付けて計測時のコードと照合できます。

```sh
python3 research/verify_focus_camera.py
python3 research/focus_camera_chart.py
python3 -m unittest test_focus_camera
```

再計測では[計測時の版](https://github.com/aetherion-dt/aetherion-edge-vision/tree/70db019d7c5cb07c6c2ebe4aca862307670a2cd9)を別に用意してください。ChromeにはPlaywright Core 1.66.0、WebKitには1.59.1と対応するブラウザビルドを使用しました。3条件を同時に開始し、すべて終了したらもう一度実行します。フォルダー名は `repeat-<mode>-1` と `repeat-<mode>-2` です。6つを現行版の `work/` に置き、`python3 research/verify_focus_camera.py --collect repeat` で集計します。短時間試験、実行方式が切り替わった記録、失敗した記録は分けて保管してください。

**CPU実験**では先ほどのモデルキャッシュを使います。下記の版を `work/v1/ppe.zip` として保存してください。同じURLでファイルが置き換わることがあるため、ハッシュが違えば処理を中止します。現場資料の準備コマンドは指定の写真9枚と必要な正解を取得します。実験ごとに新しいフォルダー名を使い、画像、個別スコア、確認票、実行記録はGitに追加せず端末内に保管してください。

[Construction-PPE · November 2026](https://github.com/ultralytics/assets/releases/download/v0.0.0/construction-ppe.zip) · SHA-256 `e5817aa9c73f33e525d76ca6bc6af4e4eac9dcea9bcfef1cfd1a71c09fbc1232`

```sh
python3.12 -m venv work/focus-env
. work/focus-env/bin/activate
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 Pillow==13.0.0 onnxruntime==1.32.0
python -m unittest test_focus
python research/site_inputs.py --prepare construction-v2
python research/site_inputs.py --check construction-v2
python research/focus_examples.py --rf work/offline
python research/focus_trial.py --rf work/offline --out my-focus
python research/focus_report.py my-focus --verify
python research/focus_report.py my-focus > work/my-focus-summary.json
```

記録した環境で同じ端末のCPUを使って2回実行し、各回409入力、モデルと範囲の組み合わせ4,908件で時間を除く結果が一致しました。入力は原画像200枚、縮小版200枚、現場写真9枚です。6枚の分析では9枚の一部を再利用しています。`--verify` は機器情報と時間を除いて集計を比較します。公開例の検証は計算結果を厳密に比べるため、環境によってはわずかな数値差で一致しないことがあります。

見え方の点検は任意です。`python research/focus_review.py focus-sheet` を実行し、`work/focus-sheet/private-review.html` を端末上で開きます。表示された分類を各画像に一つずつ順番に `visibility.json` に記入し、`python research/focus_review.py focus-sheet --study my-focus` で集計します。分類が示すのは見え方のみです。

## 出典と利用条件

- [Aetherion Edge Vision](../LICENSE) — Apache-2.0
- [3点の出典と利用条件](../media/SOURCES.ja.md#focus) · [SHA-256](../media/focus-sources.json)
- Ultralytics team, [Construction-PPE Dataset](https://github.com/ultralytics/assets/releases/download/v0.0.0/construction-ppe.zip), November 2026 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 収集した写真と生成画像を含む資料の検証用分割だけを使いました。原本のアーカイブは配布しません。
- Construction-PPEの集計と画面キャプチャに加えた部分 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites v2](https://zenodo.org/records/14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). 現場資料から作成した集計と図にも同じ条件を適用します。この資料の写真や個別の座標は公開していません。
- [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) — AGPL-3.0
- [RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) — Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
- [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/blob/v1.22.0/LICENSE) — MIT

モデルは別途取得します。頭部検出・分類モデルの出典一覧には継承条件付きの学習画像も含まれます。学習画像と重みは同梱していません。

[JSON](../outputs/focus-study.json) · [JSON · 事後点検](../outputs/focus-review.json) · [JSON · 公開例](../outputs/focus-examples.json) · [ONNX · SHA-256](../outputs/focus-assets.json) · [現場写真の検証](site-trial.ja.md) · [独立評価](../research/field-intake.ja.md)
