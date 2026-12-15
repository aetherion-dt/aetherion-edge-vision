# Aetherion Edge Vision · 実験ノート

[English](notebook.md) · [한국어](notebook.ko.md) · [日本語](notebook.ja.md)
[← Edge Visionの使い方に戻る](../README.ja.md)

> これまでの実験経過を記録した文書です。各節の標本数や画面、コマンドは実験当時のものです。現在の実行方法や評価の範囲は、最初に使い方をご覧ください。コマンドはリポジトリのルートで実行します。

**Aetherion Co., Ltd. · 에테리온**

ブラウザでモデルを比較し、4つの映像からイベントを確認できるオープンソースの研究ツールです。インストールせずに40本のサンプルを試せます。ホームの6本は2モデルの同時実行に対応しています。研究や実習にご利用ください。

[**デモを開く**](https://aetherion-dt.github.io/aetherion-edge-vision/) · [映像一覧](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html) · [監視画面](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=tipper) · [研究結果](https://aetherion-dt.github.io/aetherion-edge-vision/#trials) · [端末の測定](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html) · [セットアップ](hardware.ja.md) · [ライセンス](../media/SOURCES.ja.md)

## [手元の動画やカメラでモデルを比較](https://aetherion-dt.github.io/aetherion-edge-vision/)

モデルの組み合わせと検出対象（人物または車両）を選び、動画を開くかカメラを起動します。縦横比を保った同じ画像を両モデルに渡します。タブを隠すか比較を終了するとカメラを解放します。録音・録画や動画の送信はありません。初回はHugging FaceとjsDelivrに接続します。大きいモデルの組み合わせでは重み約48 MBを取得します。実行前のサンプルには従来の組み合わせの事前解析結果を表示します。

![手元の動画やカメラでモデルを比較](images/focus.png)

© Frank Vincentz · [Mdina · CC BY-SA 3.0](../media/SOURCES.ja.md#industrial) · [Playwright](../research/check-local.cjs)

## [4チャンネルの監視と確認結果の保存](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=tipper)

AIを起動し、**チャンネルの状態**を開きます。直近60件について映像上の解析頻度と画像取得から結果受信までの遅延の95パーセンタイルを表示します。解析間隔が1秒を超えた回数も示します。ループや入力変更時にリセットします。

![4チャンネルの監視と確認結果の保存](images/health.png)

Ds02006 · Rameshng · Alexis Jazz · Antti Makkonen · Sounds of Changes · [CC BY-SA 3.0 / Credits](../media/SOURCES.ja.md) · [Playwright](../research/check-health.cjs)

メタデータのみの設定にすると保存済みのイベント画像も破棄します。確認済み・誤報・判断保留を選んで結果を絞り込み、停止前にCSVまたはJSONで保存します。画像、ファイル名、カメラID、実時刻は含みません。JSONにはチャンネル指標も含まれます。保持するのは最大40件で、停止時に消去します。

## [3つのオフライン評価を比較](https://aetherion-dt.github.io/aetherion-edge-vision/#trials)

![3つのオフライン評価を比較](images/studies.png)

COCO 2017検証用画像から既存の2標本を除き、小さな人物を含む240枚と人物のいない60枚を選びました。スコア0.35以上、IoU 0.50以上で評価し、面積1,024ピクセル未満の人物枠を小型としました。191枚で追加の拡大処理が動作しました。時間はローカルCPUの中央値です。画像単位で対応を保った2,000回の再標本化によると、YOLO26nに対する拡大方式の小型人物再現率の改善幅は95%区間で21.60～29.35ポイントでした。この標本に限った結果です。

| モデル | 小型再現率 | 誤検出 | CPU |
|---|---|---|---|
| YOLO26n | 25.0% | 73 | 15.0 ms |
| YOLO26s | 42.0% | 114 | 33.1 ms |
| YOLO26s + ROI | 50.5% | 151 | 62.5 ms |

GMDCSA-24の160本のうち被験者1～3の48本で、11種類の動きの特徴を使う正則化線形分類器を学習しました。被験者4の37本では転倒11件を検出し、誤検出5件、見逃し6件でした。外部評価のCAUCAFall v5全100本では転倒50件中44件を検出し、誤検出は8件でした。先行実験の結果を確認して設計した探索的モデルで、映像全体を使います。新しい現場での検証とリアルタイム通知の遅延評価は今後の課題です。

v4由来の別データにはラベル付きの姿勢データが19,939行あります。水平姿勢を3回連続で確認すると、最初の通知の再現率は30%から40%に上がり、遅れの中央値は元のフレーム番号で4から5に増えました。転倒前の通知は誤報かつ見逃しとし、欠損は補間していません。v4とv5は重複する可能性があります。

[ONNX](../research/scale_trial.py) · [GMDCSA-24](../research/full_cohort.py) · [CAUCAFall v5](../research/cauca5.json) · [CAUCAFall v4](../research/frame_trial.py) · [CC BY 4.0 / AGPL-3.0](../media/SOURCES.ja.md#trials)

```sh
python3 research/scale_trial.py
python3 research/full_cohort.py
python3 research/external_all.py --mirror
node research/temporal-trial.cjs
python3 research/trajectory.py
python3 research/frame_trial.py
```

## [端末での速度測定とオフライン実行](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html)

機器のページで**測定開始**を押します。オンライン測定にはインストールもカメラも不要です。公開画像3枚を決まった順で使い、モデルごとに1回の準備運転後、12回測定します。個別の測定値はJSONで保存できます。P50とP95はワーカーへの転送を含むブラウザ上の単一ストリームの結果です。

![端末での速度測定とオフライン実行](images/device-bench.png)

オフラインで使うにはPython 3.9以降を用意し、リポジトリのフォルダーで最初のコマンドをオンラインで実行します。残りの2つはオフラインで動作します。[ローカルデモ](http://127.0.0.1:8787/)を開き、終了時はターミナルでCtrl+Cを押してください。

```sh
python3 offline.py prepare
python3 offline.py check
python3 offline.py serve
```

標準構成はホームの比較、速度測定、車両監視用に93 MBを取得します。全13モデルと実行環境を用意する場合は、3つのコマンドすべてに `--profile all` を追加してください（合計419 MB）。ファイルは `work/offline` に保存され、起動前にSHA-256を確認します。配布ZIPにキャッシュは含みません。サーバーにはこの端末からのみ接続できます。外部の資料や出典を開くにはインターネット接続が必要です。

[ONNX Runtime Web 1.22.0](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) · [SHA-256](../research/ort-web.json) · [Playwright](../research/check-offline.cjs) · [Hardware](hardware.ja.md) · [Licenses](../media/SOURCES.ja.md)

## [ブラウザで2つのモデルを同時に実行](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper)

6本の映像から1本を選び、**両モデルを実行**を押します。初回は約21 MBの重みとONNX Runtimeを取得します。2つのWASMワーカーで同じ画像を処理し、両方の結果がそろった時点で表示を更新します。一時停止して再生位置を変えると、その画像を再解析します。棒は前処理を含む処理時間です。端末の速度によってはフレームを飛ばします。終了すると毎秒5枚の事前解析に戻ります。

![ブラウザで2つのモデルを同時に実行](images/dual.png)

Ds02006 · [Public domain](../media/SOURCES.ja.md) · [Playwright](../research/check-dual.cjs)

### [遠方の火災](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=fires) · [4 CH](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor)

各映像から1秒おきに8枚を抽出し、見える炎全体を1つの枠で囲みました。検出枠の中心がその範囲に入った枚数と、枠の位置と大きさが一致した枚数（IoU ≥ 0.50）を分けて示します。窓ごとに検出された小さな枠は全体の枠と重なりにくくなります。全フレームに炎があるため、通常時の誤報率は評価できません。

| 遠方の火災 | スコア ≥ | 中心が範囲内 | IoU ≥ 0.50 |
|---|---|---|---|
| [Windsor](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=windsor) | 0.10 / 0.25 | 8 / 8 | 5 / 3 |
| [Grozny](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=grozny) | 0.10 / 0.25 | 8 / 8 | 0 / 0 |

[python3 research/fire_distance.py](../research/fire_distance.py) · [CC BY 3.0](../media/SOURCES.ja.md#fire-distance)

## [同じフレームで2つのモデルを見比べる](https://aetherion-dt.github.io/aetherion-edge-vision/)

境界線と再生位置を動かし、6つの映像を見比べてください。毎秒5枚、計260枚の同じフレームを両モデルで事前解析しました。数字は画面全体の検出数、棒はウォームアップ後のCPU処理時間の中央値です。**ブラウザでAIを試す**から、映像ごとに設定されたモデルを端末上で実行できます。

![同じフレームで2つのモデルを見比べる](images/home-v2.png)

© Frank Vincentz · [Mdina · CC BY-SA 3.0](../media/SOURCES.ja.md#industrial) · [映像40本](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html) · [道路の映像4本](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=roads)

### [同じダンプトラックを10フレームで確認](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper)

塗りつぶしたマスは、トラックの検出枠が手作業で付けた正解枠と一致した箇所です（スコア ≥ 0.25、IoU ≥ 0.50）。同一車両の繰り返し観測で、ほかの場所での誤検出は集計していません。全体の精度を示す結果ではありません。

| 時刻 (s) | 0 | 0.8 | 1.6 | 2.4 | 3.2 | 4 | 4.8 | 5.6 | 6.4 | 7.2 | Σ |
|---|---|---|---|---|---|---|---|---|---|---|---|
| YOLO11n | ■ | ■ | ■ | ■ | ■ | ■ | ■ | ■ | ■ | ■ | 10/10 |
| YOLO26n | ■ | ■ | ■ | □ | ■ | ■ | ■ | □ | ■ | □ | 7/10 |

[python3 test_home.py](../test_home.py) · [ONNX](../research/home_compare.py) · [JSON](../outputs/home-compare.json)

## [作業現場の映像とリアルタイムのTCN・SigLIP比較](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=warehouse&compare=live)

**AI 開始**を押すと実際の作業現場の映像3本と室内で転倒を実演した映像1本が再生されます。手元の動画やウェブカメラを使う場合は、該当する画面で **YOLO26n · Pose** を選んでください。画像モデルは初回に約99MBをダウンロードします。併用判定は姿勢解析の画面だけで行います。

![作業現場の映像とリアルタイムのTCN・SigLIP比較](images/visual.png)

© Huangdan2060 · Frank Vincentz · Acabashi · Alam et al. · [CC BY-SA 4.0 / Credits](../media/SOURCES.ja.md#industrial) · [3 / 40](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=industrial)

追跡中の人物を1人ずつ切り出し、5種類の説明文と照合します。同じフレームのTCN 48スコアが0.50以上で、かつSigLIPがほかの4つの動作より床に横たわる姿を高く評価した場合に両方が反応したと表示します。後続フレームは参照しません。処理中は新しい入力を飛ばし、解析時点より1.5秒を超えて遅れた結果は破棄します。スコアは確認用です。人物画像はブラウザーの外に送信しません。

**毎秒5枚の事前評価** · 前方への転倒は動画の3.2秒、座位からの転倒は2.8秒で両方が反応しました。後方への転倒と半分の大きさに縮小した合成映像の転倒は見逃しました。拾い上げと着席では両方が反応することはありませんでした。時間は映像内の位置で、検出の遅延ではありません。ブラウザーでは処理速度やリサイズ方法によって結果が異なります。

### [マルタの工事現場で拡大範囲を比較](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=ppe&clip=mdina)

| 選択した観測点 | 全体 | 全体＋2領域 | 全体＋6領域 |
|---|---:|---:|---:|
| マルタ・着用 | 0/3 | 2/3 | 3/3 |
| 屋上・未着用 | 6/6 | 6/6 | 6/6 |

拡大比較をオンにして2領域または6領域を選びます。1フレームにつき3回または7回推論します。モデルの実行前に各映像の1秒、4秒、7秒で頭部の中心を選んで記録しました。スコア0.35以上で該当する分類の枠がその点を含めば検出とします。ほかの検出は採点していません。同じ人物を複数回観測しており、適合率や規則違反を示すものではありません。煙のしきい値を0.10にすると倉庫火災の3枚すべてに反応し、対照画像6枚には反応しませんでした。陽性の3枚は同じ火災です。

[Media](../media/industrial.json) · [Labels](../research/industrial-truth.json) · [PPE / Smoke](../research/industrial-scores.json) · [TCN + SigLIP](../research/causal-results.json)

<details><summary>Python 3.12 · Node.js · Chrome · playwright-core</summary>

```sh
python research/industrial_eval.py
python research/scene_inputs.py
node research/causal.cjs
python research/causal.py
# quickstart.py + Chrome
node research/check-visual.cjs
```

</details>

## [ブラウザで解析できる新着映像7本](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=new)

映像を開いて **サンプルで実行** を選んでください。火災の2本は、同じ現場を離れた場所から撮影した映像の別の場面です。工事現場の2本では作業員がヘルメットを着用しています。見逃しや未着用と誤判定する場面を確認できます。転倒の実演は、歩行中に前方へ転ぶ場面、後方へ転ぶ場面、ベッドに座った状態から転ぶ場面の3本です。いずれもデモ用で、フレームごとの正解ラベルはありません。

[4画面で監視する](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=roof) · [建物の間の炎](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=roof) · [屋根と外壁](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=facade) · [クレーン上の作業員](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=ppe&clip=crane) · [作業床](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=ppe&clip=platform) · [歩行中に前方へ転倒](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fall&clip=forward) · [後方へ転倒](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fall&clip=backward) · [座った状態から転倒](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fall&clip=seated)

![ブラウザで解析できる新着映像7本](images/scenes.ja.png)

**遠くの対象を拡大して比較** · ブラウザー版で火災またはヘルメットを選び、拡大比較をオンにします。各映像から毎秒5枚、計45枚を抽出しました。全体画像に左右の拡大画像を加えると、クレーンの映像でヘルメット着用の候補が検出されたフレームは37枚から44枚に、屋根の映像で炎の候補が検出されたフレームは39枚から40枚に増えました。作業床のヘルメットと外壁の炎はどちらも45枚のままです。クレーンの映像では未着用の候補も24枚から29枚に増えました。正解データとの照合前のため、誤検出が含まれる可能性があります。

`python research/strip_eval.py work/ab` · ONNX Runtime CPU · `ppe.onnx` / `fire.onnx` ([SHA-256](../browser-models.json)) · ≥ 0.35 · 960×540 + 2 × 540×540

© Local Black Biz · Acabashi · Alam et al. · [CC BY-SA 4.0 / Credits](../media/SOURCES.ja.md#scenes) · [SHA-256](../media/scenes.json)

## [4種類のリスクを一覧で確認](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=mixed)

**AI 開始**を押すと、炎、煙、ヘルメット未着用、転倒の実演を別々の映像で解析します。上部の件数を選ぶと種類別に絞り込めます。1画面につき1モデルを実行します。WebGPUを使う場合は開始前に選択してください。初期設定はWASMです。TCNの比較をオンにすると、16本と48本で学習したモデルのスコアが順に表示されます。どちらも通知には使いません。

![4種類のリスクを一覧で確認](images/mixed.png)

© Local Black Biz · Acabashi · Alam et al. · [CC BY-SA 4.0 / Credits](../media/SOURCES.ja.md#mixed)

**事前評価** · GMDCSA-24の被験者4の動画24本で3方式を比較しました。拡張モデルは被験者1〜3で学習しました。評価対象の人物と部屋は学習データと重複しませんが、以前の実験でも確認した動画です。動画ごとに有効なロジットの上位3個を平均しました。併用方式では、姿勢のロジットが0以上の時点から前後0.4秒以内に、SigLIPが他の動作より床に横たわる姿を高く評価することも条件とします。後続フレームも参照するため事前評価に限ります。

| 方式 | 転倒検出 | 日常動作の誤検出 | 適合率 |
|---|---:|---:|---:|
| TCN 16 | 5/12 | 5/12 | 50.0% |
| TCN 48 | 6/12 | 5/12 | 54.5% |
| TCN 48 + SigLIP | 6/12 | 4/12 | 60.0% |

[TCN 16 / 48](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=paired&compare=tcn) · [JSON](../expanded-report.json) · [SigLIP](../research/visual24.json)

**追跡の再開** · オプションを有効にすると、最長0.95秒まで画面内の追跡番号を引き継ぎます。0.55秒を超えると姿勢の履歴は破棄します。毎秒5枚のうち連続3枚の検出を除くと、工事現場の34区間で51回、廊下の34区間で56回再接続しました。駐車場には条件を満たす区間がありませんでした。区間は重複し、複数人を含みます。再接続の回数だけでは同じ人物に正しく対応付けたかは分かりません。

**外部評価** · 合成画像80枚でYOLO26n Poseが横たわる人80人中79人、立っている人6人中2人の位置を検出しました。スコア0.25以上、IoU 0.5以上で位置のみを評価しています。転倒の発生を検出した成績ではありません。

**煙** · 試験用しきい値0.10では同じ火災の6枚中4枚に反応しましたが、照明のにじみが強い夜間駐車場の3枚にもすべて反応しました。他の工事現場とゲートの対照画像18枚では反応しませんでした。0.35では火災の6枚をすべて見逃しました。候補は必ず人が確認してください。火災警報器としては使用できません。

[YOLOv8n](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke) · [Simuletic](https://huggingface.co/datasets/Simuletic/fall-detection-dataset) · [IoU](../research/synthetic80.json) · [ID](../research/recovery.json) · [CPU](../research/smoke-probe.json)

<details>
<summary>エッジ端末のセットアップと実験の再現</summary>

CPUで試すにはPython 3.12とcurlが使える小型PCを用意し、リポジトリのルートで実行します。モデルのハッシュを照合し、27枚を処理して実行環境と遅延を表示します。Apple M4 ProのCPUを2スレッドで使用した場合、中央値は5.98ms、95パーセンタイルは7.15msでした。煙検出の前処理と推論を含み、映像のデコードは除きます。

```sh
python3.12 -m venv work/edge
work/edge/bin/python -m pip install numpy opencv-python-headless onnxruntime
work/edge/bin/python research/edge_probe.py
```

Jetson Orin Nano開発者キットではNVIDIAの手順でファームウェアの互換性を確認し、TensorRTを含むJetPackを導入します。下の最初のコマンドでボードを確認し、2番目でtrtexecの生成入力を使ったTensorRT FP16ベンチマークを20秒間実行します。最後のコマンドは任意です。JetPackに対応し、TensorRT実行プロバイダーを含むONNX Runtimeを別環境に導入した場合に使用します。TensorRTで演算が実行されなければ測定は失敗となります。Jetson実機での測定は未実施です。

[NVIDIA JetPack 6.2.1](https://developer.nvidia.com/embedded/jetpack-sdk-621) · [ONNX Runtime TensorRT](https://onnxruntime.ai/docs/execution-providers/TensorRT-ExecutionProvider.html)

```sh
python3 research/jetson.py
python3 research/jetson.py --run
python3 research/edge_probe.py --provider Tensorrt
```

Python 3.12 · [lab-requirements.txt](../research/lab-requirements.txt) · Node.js · curl · [gap.onnx](../research/locked.py) · [SigLIP](../research/search.py)

```sh
python research/cohort.py --extend
python research/drop_eval.py --extract
python research/align_visual.py
python research/expanded.py
node research/test-expanded.cjs --compare
node research/recovery.cjs
python research/pose_external.py
```

</details>

## [姿勢スコアとGPU推論をリアルタイムで比較](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=paired&compare=tcn)

開始前に **WebGPU を優先して使用** と **転倒サンプルを等速再生** を選択します。各画面に実行方式が表示されます。WebGPU が利用できない場合は WASM で再試行します。時間間隔を考慮する畳み込みネットワーク（TCN）が、人物ごとに毎秒最大5回姿勢を解析します。関節が隠れた場合や追跡対象が変わった場合、解析間隔が0.55秒を超えた場合は表示を中断することがあります。スコアは事故の発生確率ではなく、通知には使いません。

**事前評価** · 被験者1の16本で学習したモデルを固定し、以前の実験でも使った GMDCSA-24 の被験者2〜4の72本で、同じ姿勢データを毎秒5枚ずつ比較しました。1人用のルールは転倒36件中11件を検出し、日常動作36件中2件を誤検出しました。逐次処理のTCNは転倒26件を検出しましたが、日常動作も23件誤検出しました。姿勢を3回連続で取得した後、スコアが一度でも0.5以上になった動画を1件と数えました。事前評価では各フレームで信頼度が最も高い1人を選び、欠測した時点も記録します。監視画面では人物ごとに追跡します。CAUCAFall v5 は配布元が HTTP 403 を返したため未評価です。

**処理時間** · Apple M4 Pro、Chrome 158、YOLO26n Pose を使用しました。各方式で3回の予備実行後、同じ20枚を比較しました。ワーカーの処理時間の中央値と95パーセンタイルは、単一スレッドの WASM で174msと176ms、WebGPU で16msと18msでした。一部の演算はCPUで実行される場合があります。動画のデコード、モデル読み込み、追跡、描画は含みません。しきい値0.25で20枚すべての検出数が一致しました。精度やシステム全体の処理速度を示す値ではありません。

![姿勢スコアとGPU推論をリアルタイムで比較](images/gap-desk.png)

© Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [TCN](../research/gap_results.json) · [WebGPU / WASM](../research/runtime-results.json) · [CAUCAFall v5](../research/external-four.json)

同梱の [gap-head.json](../gap-head.json) は被験者1の関節座標から学習した独自の時系列モデルの係数です。原映像の著作者は Alam ほかです。外部検出器の外部モデルの重みは別途取得します。 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

<details>
<summary>Chrome · playwright-core · Node.js · Python 3.12 · work/six/gap.onnx</summary>

```sh
# quickstart.py + Chrome
node research/bench-runtime.cjs
node research/test-gap.cjs
# research/locked.py → work/six/gap.onnx
python research/cohort.py --extend
python research/drop_eval.py --extract
python research/export_gap.py
python research/gap_check.py
node research/gap_eval.cjs
# CAUCAFall v5 · optional
python research/external_four.py /path/to/verified-avi-directory
```

</details>

## [4画面で転倒候補を確認](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=paired)

**AI 開始**を押します。転倒のサンプル4本は姿勢の変化を追いやすくするため0.25倍速で再生します。手元の動画とカメラは通常速度です。解析間隔が0.55秒を超えると姿勢の履歴をリセットします。破線は急な姿勢変化の後に追跡が途切れた直前の位置です。転倒候補とは別に確認してください。合成映像では同じ人物の異なる動作を左右に並べています。

![4画面で転倒候補を確認](images/pose-desk.png)

© Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [ONNX](../browser-models.json)

**フレーム単位の適合率 / 再現率（%）** · 9本から27枚を抽出し、目視で1回確認しました。頭部の状態が不明瞭な6枚は未着用の評価から除外しました。何もかぶっていないことだけで規則違反とは判断できません。画面内に対象があるかを採点するため、位置が違っても正解になる場合があります。同じ場面を含む小規模な開発用データで、炎の2本は同じ火災です。

| 方式 | 推論回数 | 炎 | ヘルメット着用 | 帽子類なし |
|---|---:|---:|---:|---:|
| 全体 | 162 | 66.7 / 100.0 | 100.0 / 100.0 | 100.0 / 100.0 |
| 全体＋左右拡大 | 486 | 42.9 / 100.0 | 81.8 / 100.0 | 100.0 / 100.0 |
| 全体＋選択拡大 | 267 | 50.0 / 100.0 | 90.0 / 100.0 | 100.0 / 100.0 |
| 全体＋位置照合 | 162 | 83.3 / 83.3 | 100.0 / 77.8 | 100.0 / 83.3 |
| 選択拡大＋位置照合 | 267 | 50.0 / 83.3 | 100.0 / 77.8 | 100.0 / 83.3 |

オフライン評価の検出しきい値は0.35です。採点する画像の直前2枚も0.2秒間隔で解析します。選択拡大では信頼度が低く幅の狭い候補を拡大し、候補がなければ定期的に左右を交互に調べます。位置照合では直前2回のうち2秒以内の同じ種類の枠との重なり（IoU ≥ 0.15）を確認します。全体画像に位置照合を加えると炎の誤検出は3件から1件に減りましたが、1枚を見逃しました。推論回数は処理時間を表すものではありません。

**転倒の確認・毎秒5枚** · 各動画の最初の候補が転倒のおおよその時間帯に入るかを採点しました。前方と後方への転倒は動画の3.6秒と4.6秒で検出しました。座位からの転倒と縦横を半分に縮小した合成映像の転倒は見逃しました。拾い上げと着席では候補は出ませんでした。適合率は2/2、再現率は2/4です。合成映像の2.6秒時点では追跡中断の確認通知が別に出ました。縮小実験から実際の群衆を遠方で撮影した場合の性能は判断できません。201枚中39枚では少なくとも1人の姿勢が不確か、または追跡対象がゼロでした。ブラウザーの処理速度により結果は変わります。

[scene_truth.json](../research/scene_truth.json) · [scene_results.json](../research/scene_results.json)

```sh
python research/scene_inputs.py
node research/scene_eval.cjs
node research/check-scene.cjs
```

## [リアルタイム統合監視](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html)

**AI 開始**で公開映像4本を解析します。各画面の入力メニューからローカル動画またはカメラを選択してください。使用権限のあるカメラにのみアクセスを許可し、許可後は異なる機器名を選択します。HTTPSまたはlocalhostでブラウザが認識する機器を利用します。ネットワーク配信にはローカルのエッジサービスを使用してください。

![リアルタイム統合監視](images/dispatch.png)

© Acabashi · Government of Odisha · Sounds of Changes · [CC BY-SA 4.0 / Credits](../media/SOURCES.ja.md#dispatch)

1つのワーカーが各チャンネルを順次解析します。人物・車両・ヘルメット未着用・炎から選びます。原映像では連続再生、解析画面では解析時のフレームに枠を描画し、処理時間と直近の解析頻度を表示します。モデルは別途取得します。低速時は短い事象を見逃す可能性があります。

標準モードでは2回連続で条件を満たすと候補を作成し、2回連続で下回ると再検出します。ループごとにリセットします。炎と未着用の基準は1件です。イベントを選択して画像を確認し、確認済みにできます。タブのメモリに最大40枚を保持します。終了して消去を押すとカメラを停止し、一覧を消去します。映像送信や永続識別は行いません。撮影と解析が許可された環境で研究用に限り使用してください。

建設映像は同じ現場の別シーンです。駐車場は夜間の二輪車駐車場と車両ゲートの対照映像です。表は5 Hzの45フレーム中、スコア0.35以上で2件以上検出したフレーム数です。実人数と実距離は未測定です。従来の検索実験は16本を維持します。

| 9 s × 5 Hz | YOLO11n · Person | RF-DETR Nano + ROI · Person | YOLO11n · Vehicle |
|---|---:|---:|---:|
| [Deck](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=deck) | 0 | 45 | 0 |
| [Rig](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=rig) | 44 | 45 | 0 |
| [Puri](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=puri) | 0 | 12 | 0 |
| [Gate](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=gate) | 0 | 2 | 43 |

[SHA-256](../media/dispatch.json) · [JSON](../outputs/dispatch.json) · [Python](../research/dispatch.py) · `python3 research/dispatch.py`

## [21–30 · 動作と検出の実験](https://aetherion-dt.github.io/aetherion-edge-vision/experiments.html)

[RF-DETR Nano · ONNX Runtime Web](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=rf&clip=works) · [A/B · 5 Hz](https://aetherion-dt.github.io/aetherion-edge-vision/range.html) · [JSON](../outputs/extension.json) · [CC BY 4.0](../media/SOURCES.ja.md)

公開デモで English、한국어、日本語を選べます。設定はブラウザに保存します。メタデータ検索から原本160本に移動できます。内蔵サンプル40本のうち1本は合成です。

![動作と検出の実験](images/experiments.png)

COCO 100枚で拡大を追加すると、小人物276件中の正検出は82件から132件、誤検出は70件から96件に増えました。同じ評価対象者3人の追加映像で時系列モデルは転倒12本中7本を検出し、日常動作12本中9本を誤検出しました。映像単位の結果です。現場での遅延や別施設での性能は未検証です。追跡指標は合成入力のみで測定しました。

### [転倒判定の根拠 · TCN × SigLIP](https://aetherion-dt.github.io/aetherion-edge-vision/fusion.html)

選択した原本1本をGitHubから取得し、SHA-256を照合して5 Hzのグラフと同期再生します。原本は追加配布しません。TCNは有効なロジット上位3件の平均を使用します。SigLIPは床に横たわる姿勢と、直立・歩行、着座、ベッドで横になる姿勢、身をかがめて拾う姿勢を比較します。映像内の最大スコア差がしきい値を超えた場合だけTCNの候補を残します。同じ24本でしきい値0では判定が変わらず、1では誤検出が減り見逃しが倍増しました。発生時刻の正解ラベルを含まない映像単位の探索実験です。

![転倒判定の根拠](images/fusion.png)

| SigLIP Δ | TP | FP | FN | TN |
|---|---:|---:|---:|---:|
| TCN | 9 | 6 | 3 | 6 |
| > 0 | 9 | 6 | 3 | 6 |
| > 0.5 | 7 | 4 | 5 | 8 |
| > 1 | 6 | 2 | 6 | 10 |

[JSON](../outputs/fusion.json) · [Python](../research/fusion.py) · [GMDCSA-24 v2.0 · CC BY 4.0](https://zenodo.org/records/12921216) · [SigLIP · Apache-2.0](https://huggingface.co/google/siglip-base-patch16-224/tree/7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed)

```sh
# work/six/tcn.onnx + outputs/locked.json
python3 research/drop_eval.py --extract
python3 research/search.py --install
python3 research/fusion.py
```

### [転倒の見逃しと誤検出](https://aetherion-dt.github.io/aetherion-edge-vision/experiments.html#paired-eval)

GMDCSA-24の対象者2〜4、各動作09〜12番を使用しました。遮蔽なしの5 Hzで転倒と日常動作各12本を評価し、既存TCNは見逃し3件と誤検出6件、胴体長を基準にした下降ルールは見逃し9件と誤検出1件でした。ライブの既定設定は維持しました。下部20%の遮蔽は推論後に関節点を除去した条件です。対象者と部屋は以前の評価と同じです。

![転倒の見逃しと誤検出](images/paired-check.png)

[JSON](../outputs/drop-eval.json) · [Python](../research/drop_eval.py) · `python3 research/drop_eval.py --extract`

| COCO · score ≥ 0.35 · IoU ≥ 0.5 | TP | FP | FN | Recall · < 1024 px² |
|---|---:|---:|---:|---:|
| YOLO26n | 246 | 27 | 259 | 26.4% |
| D-FINE Nano | 350 | 272 | 155 | 48.6% |
| RF-DETR Nano · 384 | 275 | 70 | 230 | 29.7% |
| RF-DETR Nano + ROI | 333 | 96 | 172 | 47.8% |

Python 3でローカルサーバーを点検してデモを開きます。ブラウザ推論時に重みを取得します。

```sh
python3 research/preflight.py
python3 quickstart.py
```

[COCO](../research/range_eval.py) · [PPE CNN](../research/safety_train.py) · [TrackEval 1.3.0](../research/world.py) · [GMDCSA-24](../research/catalogue.py)

```sh
node research/world.cjs
python3 research/world.py
python3 research/catalogue.py
python3 research/safety_train.py
python3 research/range_eval.py
# GMDCSA-24 · locked.json + work/six/*.onnx
python3 research/cohort.py --extend
python3 research/locked.py --extend
```

## [13〜20 · 映像研究ワークスペース](https://aetherion-dt.github.io/aetherion-edge-vision/)

[遠距離比較](https://aetherion-dt.github.io/aetherion-edge-vision/range.html) · [D-FINE Nano](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=dfine&clip=works) · [映像ライブラリ](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html) · [端末確認](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html)

![13〜20 · 映像研究ワークスペース](images/overview.png)

© [Acabashi](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SOURCES](../media/SOURCES.ja.md)

Python 3 で公開映像のデモを開きます。ブラウザ推論時に重みを別途取得します。カメラやネットワーク映像は自動で起動しません。

```sh
python3 quickstart.py
```

| COCO · 100 | 小さい人物の再現率 | 適合率 | F1 | CPU p50 |
|---|---:|---:|---:|---:|
| YOLO11n | 27.5% | 88.9% | 64.4% | 14.0 ms |
| YOLO26n | 26.4% | 90.1% | 63.2% | 15.0 ms |
| D-FINE Nano | 48.6% | 56.3% | 62.1% | 23.5 ms |
| YOLO26n + ROI | 34.8% | 88.3% | 67.8% | 29.9 ms |

**13〜14**　以前の COCO val2017 評価200枚を除外し、ID 降順で選択しました。集団注釈を除き2人以上かつ1,024px²未満の人物枠がある80枚と人物のいない20枚です。小さい枠は実距離の代理指標です。505枠のうち小さい枠は276個。スコア0.35以上、IoU 0.50以上で一対一対応。D-FINE は640正方形への変換と最大クラス、YOLO はレターボックスと NMS を使い、スコア分布と後処理が異なります。75枚では小さい候補が集中する幅・高さ半分の領域を再解析しました。この標本では F1 が向上し、処理時間は約2倍でした。

![遠距離比較](images/range.png)

Slleong · [CC0](../media/SOURCES.ja.md)

**15〜16**　手動の5経路で終点直前の2観測を除くと番号維持は16/18組、任意の速度予測では18/18組でした。HOTA・IDF1 は未評価です。時間フィルターで未着用の一致は5/11から4/11に減少。5 Hz で群衆の炎候補は57時点から23時点に減りましたが、小さい炎の映像でも36時点から6時点に減りました。実際の事案件数ではありません。ライブの既定値は維持し、転倒には従来の検証結果を使います。

**17〜20**　ライブラリは1秒ごとに SigLIP で事前計算した8問の上位場面を表示します。任意の英語検索はローカル実行です。空間表示は映像座標の傾斜表示で、実距離の校正はありません。別の CPU 交互試験で D-FINE INT8 は FP32 より小さくても低速でした。4.81 対 15.43 MB、中央値31.2 対 23.0 ms。試験ブラウザは ConvInteger 非対応のためウェブは FP32 のみです。別現場・長時間運転・別端末の検証が残る研究プレビューです。

<details>
<summary>再現方法 · Python 3.12 / uv / Node.js / curl</summary>

```sh
uv venv work/arena --python 3.12
uv pip install --python work/arena/bin/python -r research/lab-requirements.txt
work/arena/bin/python research/distant.py
work/arena/bin/python research/range_eval.py
work/arena/bin/python research/edge_precision.py
work/arena/bin/python research/signal_eval.py
node research/monitor.cjs
work/arena/bin/python research/search.py --install
work/arena/bin/python research/moments.py
work/arena/bin/python research/moments.py --query "people walking at a train station"
python3 -m unittest test_range
python3 research/package_demo.py --check
python3 research/package_demo.py
```

[COCO](../outputs/range.json) · [FP32 / INT8](../outputs/precision.json) · [SigLIP](../outputs/moments.json) · [JSON](../outputs/monitor.json)

</details>

## [第6〜12段階 · 検証ラボ](https://aetherion-dt.github.io/aetherion-edge-vision/lab.html)

[映像検索](https://aetherion-dt.github.io/aetherion-edge-vision/lab.html#search) · [復旧試験](https://aetherion-dt.github.io/aetherion-edge-vision/lab.html#checks) · [ONNX](../outputs/locked.json) · [SigLIP](../outputs/retrieval.json) · [SmolVLM](../outputs/captions.json)

評価映像24本で時間間隔 TCN は転倒12件中9件を検出し、日常動作12件中6件を誤検出しました。姿勢ルールは6件を検出し、誤検出はありませんでした。ライブの既定モデルは維持しました。参加者・サンプリング頻度・関節の遮蔽を切り替えて4方式を比較できます。

![第6〜12段階 · 検証ラボ](images/validation.png)

<details>
<summary>測定方法と再現</summary>

**06 · 運用**　未確認通知を最大100件までチャンネル名・種類・期間で絞り込みます。タブ内で音の予約失敗時に更新時の再試行を行い、同一 ID の重複を抑制します。管理者は権限範囲内の最新50件の操作を保存できます。入力ごとに正規化した矩形を一つ指定できます。ループバック専用です。

**07–08 · 評価**　GMDCSA-24 v2.0 の参加者1・部屋1の各クラス先頭8本を学習に利用。モデル固定後、参加者2〜4・部屋2〜3から各人・各クラスの先頭4本を評価しました。フォルダの二値ラベルを使い、参加者・部屋・ファイルハッシュの重複を確認しました。同じデータセット内の評価です。別データセット、開始時刻からの遅延、4動作分類は未評価です。今後はこの評価群を開発の参考に限定します。

YOLO26n Pose を5 Hzで実行し、0.25以上の最高スコアの人物から顔の座標を除外しました。ルールは姿勢と腰の下降を判定します。フレーム MLP、因果 TCN、前回の有効観測との間隔を使う TCN は動画単位で学習し、上位3ロジットの平均が0以上なら陽性です。有効標本が3未満なら保留し、再現率の分母には保留の陽性も含めます。下部20%は関節座標の除去で、2.5 Hz は1標本おきです。群衆追跡の評価には使えません。

**09–10 · 検索と根拠**　プレビュー16枚と手動で用意した英語8問の SigLIP 平均 Recall@5 は1.00です。小規模な例です。入力欄はタイトル検索、類似画像は同じ埋め込みを使用します。静止画ごとのローカル SmolVLM の説明16件中10件で根拠不足の表現を確認し、保留しました。単独レビューです。前処理込みの生成時間中央値は2,631ms、観測したプロセス RSS 最大値は2,664MiB。任意表示で通知には影響しません。文章が変われば再確認してください。

**11–12 · ローカル試験**　3モデルの CPU ONNX 出力を2種類の入力長で照合しました。同じ Mac の一時環境2か所でフレームモデルから時間間隔モデルへ切り替え、復旧後に破損ファイルを拒否しました。運用モデルは変更していません。4入力60秒のループバックは姿勢のみ。別の2入力試験では10回すべて3.113秒以内に再接続しました。集計ツールは待機を含む初回確認までの時間を計算します。別端末、24時間負荷、現場7日間、実作業時間、独立評価は未実施です。

ローカルの train.json のラベル確認後に表示されたハッシュで承認します。公開結果に承認時のハッシュがあります。重みと標本は work/ に置きます。最後のコマンドは既存のエッジ環境で一つずつ実行します。

```sh
uv venv work/six/env --python 3.12
uv pip install --python work/six/env/bin/python -r research/lab-requirements.txt
work/six/env/bin/python research/cohort.py
work/six/env/bin/python research/locked.py
cat work/six/train.json
read -r APPROVED_SHA256
work/six/env/bin/python research/locked.py --approve "$APPROVED_SHA256"
work/six/env/bin/python research/shadow.py test
work/six/env/bin/python research/search.py --install
work/six/env/bin/python research/caption.py --install
work/six/env/bin/python research/audit_captions.py
```

```sh
python research/wall_check.py --seconds 60
python research/reconnect_check.py
python edge.py --region 1:0.3,0.25,0.7,0.85 media/fall.mp4
python research/pilot_report.py work/events.sqlite3 --days 7
```

[Alam et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC11416611/) · [CC BY 4.0](https://zenodo.org/records/12921216) · [ONNX / SigLIP / SmolVLM](../media/SOURCES.ja.md)

</details>

## [第5段階 · 複数人の追跡](https://aetherion-dt.github.io/aetherion-edge-vision/field.html)

[駅の通路](https://aetherion-dt.github.io/aetherion-edge-vision/field.html?clip=hall) · [駐車場の対照映像](https://aetherion-dt.github.io/aetherion-edge-vision/field.html?clip=parking) · [合成転倒](https://aetherion-dt.github.io/aetherion-edge-vision/field.html?clip=paired) · [ブラウザで実行](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi)

共通メニューからホームや前の画面に戻り、テーマを切り替えられます。同期再生は事前推論です。ライブではサンプル・カメラ・端末の動画で YOLO26n Pose と追跡を実行します。一時番号は遮蔽後に変わる場合があり、保存しません。複数モデルによるヘルメット比較は事前再生専用です。

![第5段階 · 複数人の追跡](images/field-tracks.png)

© Acabashi · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SOURCES](../media/SOURCES.ja.md)

A は YOLO11n Pose に表示用の IoU 対応付けと単独時の転倒判定を適用します。B は YOLO26n Pose に2段階の IoU 対応付け、個別の姿勢履歴、体格に対する落下量と枠の縦横比を使います。手で選んだ5経路の1秒間隔18組で同じ番号を維持したのは A 14組、B 18組でした。映像全体の追跡精度は評価していません。

演出した転倒は両方で2.8秒に初検出。同じ参加者の転倒と物拾いを並べた合成では B のみ検出し、着席時は A のみ誤検出しました。B は YOLO11n PPE の全画面・重複切り出しと YOLO26s PPE の全画面を併用し、上体の位置を確認します。短辺20px未満の未着用候補を保留するため見逃しも起こります。未着用基準点は4/11から5/11、着用は両方16/16でした。調整用の映像であり、独立した安全性検証が必要です。

<details>
<summary>再現方法 · Node.js + uv + curl</summary>

```sh
uv run --python 3.12 --with opencv-python --with onnxruntime==1.32.0 python research/field.py
node research/check-field.cjs
```

[ONNX SHA-256](../browser-models.json) · [JSON](../outputs/field.json) · [IoU](../track.js)

</details>

## [第4段階 · モデル比較](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html)

[遠距離の歩行者](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=crossing) · [3×3](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=crowd&tile=1) · [車両](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=berlin) · [ヘルメット基準点](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=site)

遠距離の歩行者を選び、スコアの閾値や B の9分割を試せます。緑のボタンで両モデルをダウンロードし、ウォームアップ後に同じフレームを端末上で順に1回ずつ処理します。下段は常に CPU での事前評価です。候補数は実人数とは異なります。

![第4段階 · モデル比較](images/duel.png)

Basile Morin · [CC BY-SA 4.0](../media/SOURCES.ja.md) · Shibuya

| 対象 | A · YOLO11n | B · YOLO26n / PPE 26s |
|---|---:|---:|
| 人物 F1 (191) | 70.06% | 68.36% |
| 車両 F1 (200) | 58.48% | 61.02% |
| ヘルメット基準点 | 20/27 | 16/27 |

COCO val2017 を画像 ID 順に並べ、乗用車・二輪車・バス・トラックを含む150枚と含まない50枚を選択。対象の集団ラベルを除外し、人物評価ではさらに集団9枚を除外しました。スコア ≥ 0.35、同じクラスの IoU ≥ 0.50 で一対一対応、640 px FP32、NMS 0.50 のマイクロ F1 です。車両差 +2.53 ポイントの95%区間は −0.25〜+5.41 ポイントです。画像単位の対応付き層別ブートストラップ2,000回では優位性を断定できません。B の9分割で人物の誤検出は25件から425件に増えました。

手動の頭部基準点を含む最高スコアの枠で評価しました。着用は両方16/16、未着用は4/11から0/11に減少。2本の動画の反復観測で、モデル規模と学習データも異なります。

<details>
<summary>ローカル再現 · curl + uv</summary>

```sh
for step in compare_data model_duel tile_check paired_summary people test_duel; do
  uv run --python 3.12 --with opencv-python --with onnxruntime==1.32.0 python "research/$step.py" || break
done
```

[JSON](../outputs/model-duel.json) · [人物](../outputs/person-pairs.json) · [車両](../outputs/vehicle-pairs.json) · [SHA-256](../browser-models.json)

</details>

## [運用センター](https://aetherion-dt.github.io/aetherion-edge-vision/operations.html)

公開版では模擬通知で 3 つの役割を体験できます。変更はメモリ内のみです。実際のチャンネル権限と通知履歴はローカルサーバーで利用します。

![運用センター](images/operations.png)

<details>
<summary>Local · 127.0.0.1 · SQLite</summary>

アカウント作成前はローカル接続者に全権限があります。管理者から作成してください。各コマンドでランダムなパスワードを一度表示し、再実行で更新します。ブラウザーのログイン画面を使います。信頼できる端末のループバック HTTP Basic 認証専用です。サーバーと work を公開しないでください。入力順を変更した場合は権限を確認してください。

```sh
python operations.py lead admin 1234
python operations.py desk reviewer 12
python operations.py lobby viewer 1
```

閲覧者は許可されたチャンネルと通知を確認できます。確認担当者は受信確認、録画閲覧、判定保存も可能です。管理者は名前変更、15 分・60 分の消音と直近 50 件の監査履歴も利用できます。停止は `python operations.py desk revoke` です。転倒、炎、ヘルメット未着用の未確認候補を最新 100 件まで表示します。音は画面を開いて有効にした場合だけ鳴り、外部送信はありません。

[Local](http://127.0.0.1:8765/operations.html)

</details>

## 公開動画 10 本

[site](https://aetherion-dt.github.io/aetherion-edge-vision/#site) · [helmet](https://aetherion-dt.github.io/aetherion-edge-vision/#helmet) · [burn](https://aetherion-dt.github.io/aetherion-edge-vision/#burn) · [night](https://aetherion-dt.github.io/aetherion-edge-vision/#night) · [junction](https://aetherion-dt.github.io/aetherion-edge-vision/#junction) · [pickup](https://aetherion-dt.github.io/aetherion-edge-vision/#pickup) · [sit](https://aetherion-dt.github.io/aetherion-edge-vision/#sit) · [fall](https://aetherion-dt.github.io/aetherion-edge-vision/#fall) · [berlin](https://aetherion-dt.github.io/aetherion-edge-vision/#berlin) · [fire](https://aetherion-dt.github.io/aetherion-edge-vision/#fire)

建設現場と教育映像でヘルメットの判定を比較します。消防車や背景の人物の誤検出、遠距離車両の見逃しも確認できます。従来の ppe.mp4 は着座の対照例です。数値は候補フレーム数で、精度は別途評価が必要です。

![PPE · ONNX Runtime Web](images/field.png)

## [4 チャンネル監視](https://aetherion-dt.github.io/aetherion-edge-vision/wall.html)

異なる公開動画 4 本を開始時刻で揃え、事前計算した結果を再生します。候補をクリックして全動画を移動し、拡大と表示切替を試せます。

![4 チャンネル監視](images/wall.png)

[Local · 127.0.0.1](http://127.0.0.1:8765/wall.html) · [SQLite](http://127.0.0.1:8765/journal.html) · [Test](../outputs/wall-60s.json)

リポジトリ内で uv を使い下記を実行します。ファイルの代わりにカメラ番号や非公開 URL 入力用の @ を指定できます。短い動画の終了前にローカル画面を開きます。プレビューと記録は個別に既定で無効です。許可された映像のみで有効にしてください。プレビューと表示に時間差が生じる場合があります。

```sh
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py --preview --record-events fall --retain-hours 24 media/berlin.mp4 media/burn.mp4 media/helmet.mp4 media/fall.mp4
```

例では転倒候補のみを記録します。zone、horizontal、fire、NO-Hardhat、car、truck、bus、motorcycle も指定できます。物体検出は --models が必要です。記録画面で対象を選び画像列を開きます。開始前最大 2 秒と開始後最大 3 秒を無音 JPEG で最大 32 枚保存します。切断、終了、頻繁な検出で短くなる場合があります。work/evidence に暗号化せず保存し、既定 24 時間（1～168 時間）で閲覧を停止します。実行中は 30 秒ごとに削除し、停止中に期限切れになったファイルは再起動後に削除します。記録を無効にしても既存の記録は期限まで閲覧できます。メモは別途保持します。work フォルダーを共有しないでください。

<details>
<summary>720p · 4 × 10 FPS · RTMPose-s · 60 s</summary>

macOS arm64 で公開動画を 720p に拡大し、ローカル MJPEG 4 系統を各 10 FPS で 60 秒間処理しました。姿勢推定のみでプレビューと記録は無効です。処理 p95 は受信から状態更新までを 0.5 秒ごとに標本化し、伝送と画面表示は除外します。別の 2 系統試験で 1 系統を 10 回切断し、全て 3.043～3.158 秒で復旧しました。各復旧時に他方も動作しました。実機と 24 時間試験は未検証です。試験前にサーバーを停止します。

| CH | FPS | p95 (ms) | Dropped |
|---|---:|---:|---:|
| 01 | 9.8 | 138 | 12 |
| 02 | 9.6 | 154 | 24 |
| 03 | 9.8 | 124 | 11 |
| 04 | 9.8 | 113 | 11 |

```sh
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 research/wall_check.py --seconds 60
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 research/reconnect_check.py
```

</details>

[イベント検証](https://aetherion-dt.github.io/aetherion-edge-vision/review.html) · [FPS 実験](../research/review.ja.md)

11 条件を検索し、候補に移動して確認記録を出力します。緑は候補、橙は関節の信頼度不足です。キーワード検索と定型レポートを使用し、VLM は実行しません。

![イベント検証](images/review.png)

![ONNX Runtime Web](images/browser.png)

**インストール不要で試す**　HTTPS で Browser AI を開き、車両、ヘルメット未着用、炎、転倒から一つ選びます。「공개 영상으로 실행」で公開動画、「내 동영상 열기」で端末の動画、「웹캠 연결」でカメラを選択します。カメラは許可した場合のみ使います。「종료 및 화면 지우기」で撮影を停止して画面を消去します。モデル変更時も停止します。

jsDelivr から ONNX Runtime Web を読み込み、Hugging Face の重みを [SHA-256](../browser-models.json) で照合します。映像はタブ内で処理します。表示 FPS は推論と描画時間から求めた処理能力の目安です。遅い端末では一部のフレームを飛ばします。Chrome で公開動画、ローカル MP4、仮想カメラを確認しました。実機カメラは未検証です。

枠の数値はモデルのスコアです。転倒は YOLO11n Pose と過去 1.5 秒の肩と腰の位置変化から推定します。関節が隠れたり複数人が映ったりすると判定を保留します。着座や遮蔽、撮影角度で誤判定が起こります。転倒には録画を使い、緊急警報には使用しないでください。

**結果の確認**　Replay は事前計算した検出結果や RTMPose 関節を再生します。下表は検出されたサンプル数です。合成倉庫ではイベントを確認してラベルを出力できます。Pose Replay では同じ関節列で瞬間判定と時系列判定を比較します。FPS と遮蔽を変更するか、固定 FPS の動画と対応する JSON を順に読み込みます。JSON だけでも骨格を確認できます。

**ローカルでの再現**　下の共通コマンドは USB カメラ 0、複数モデル、姿勢抽出、学習の順です。端末サーバーの `/api/state` は直近 200 件を返します。学習前に被験者別に分割します。[予備実験](../outputs/GMDCSA24-PILOT.ja.md) は 1 人の 3 動画に限られます。[評価手順](../research/validation-protocol.ja.md) も参照してください。

[PPE](https://aetherion-dt.github.io/aetherion-edge-vision/#site) · [Fire](https://aetherion-dt.github.io/aetherion-edge-vision/#fire) · [Traffic](https://aetherion-dt.github.io/aetherion-edge-vision/#berlin) · [Pose](https://aetherion-dt.github.io/aetherion-edge-vision/#fall) · [Simulation](https://aetherion-dt.github.io/aetherion-edge-vision/simulation.html) · [Pose Replay](https://aetherion-dt.github.io/aetherion-edge-vision/pose.html)

20 Hz の陽性サンプル数

| Clip | Model | + / N |
|---|---|---|
| site · NO-Hardhat | YOLO11n | 36 / 105 |
| helmet · Hardhat | YOLO11n | 159 / 159 |
| burn | Fire ONNX | 132 / 160 |
| night | COCO | 160 / 160 |
| junction | COCO | 1 / 160 |
| pickup | RTMPose-s | 0 / 143 |
| sit | RTMPose-s | 0 / 126 |
| Fire | ONNX | 140 / 160 |
| Berlin | COCO | 152 / 160 |
| Fall | RTMPose-s | 12 / 117 |

![Berlin](images/road.png)

![Fire](images/flame.png)

![Simulation](images/console.jpg)

![Pose Replay](images/web-demo.jpg)

## v0.3

**予備実験**　23 FPS で日常動作 2 件の転倒表示は瞬間判定で計 16 件、時系列判定で 0 件でした。転倒動画では 135 件中 79 件と 11 件で、下部 20% を遮蔽して姿勢を再抽出すると 8 件と 0 件になりました。時系列の初回表示は瞬間判定より約 0.39 秒遅れました。正解の開始時刻は不明です。CAUCAFall v5 は HTTP 403 で取得できませんでした。

![23 FPS](images/pilot-results.svg)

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

![SQLite](images/journal.png)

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
python3 quickstart.py --port 4173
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

**ライセンス**　コードは Apache-2.0、CAUCAFall v5 と GMDCSA-24 v2.0 は CC BY 4.0 です。[映像とモデル別の条件](../media/SOURCES.ja.md) を確認してください。外部モデルの重みは別途取得します。

## 資料

- [機器の選択とセットアップ](hardware.ja.md)
- [映像とモデルの出典](../media/SOURCES.ja.md)
- [予備実験](../outputs/GMDCSA24-PILOT.ja.md)
- [データ一覧](../research/data-manifest.ja.md)
- [姿勢推定の実験記録](../research/experiment-v02.ja.md)
- [監視と確認の流れ](../research/product-flow-notes.ja.md)
- [評価手順](../research/validation-protocol.ja.md)
