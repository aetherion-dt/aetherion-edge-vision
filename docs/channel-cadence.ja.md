# 1つのブラウザーで4映像を処理すると

[English](channel-cadence.md) · [한국어](channel-cadence.ko.md) · [日本語](channel-cadence.ja.md)

[計測結果を見る](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=four&provider=WASM&repeat=1&lang=ja) · [自分の端末で実行](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&lang=ja) · [転倒検出の評価はこちら](pose-actions.ja.md#intervals)

追加実験では[推論に使ったフレームの時刻](frame-clock.ja.md)を4回計測し、さらに6回の計測で[表示位置による違い](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#viewport-test)を調べました。このページで扱う70回の集計には含めていません。

[続編で4通りの処理順を比較](reserved-turns.ja.md) · [処理枠を予約](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja&order=reserve&group=1&basis=frame#reserve)

**画面には直近の解析結果が残っていても、動きの履歴が途切れることがあります。** 画面では3.5秒以内の結果を新しいものとして扱います。一方、映像内で姿勢の入力間隔が550ミリ秒を超えると、その軌跡の履歴を消去します。4映像をWASMで順番に処理した短時間の計測では、2回とも姿勢の画面は更新されてもTCNのスコアが表示されませんでした。間隔を自動調整すると、有効な更新の87.1%と89.6%でスコアが表示されましたが、他の映像を観測する頻度は下がりました。初期設定は順送りのままです。

[![同じ4映像で3つの処理順を比較した75秒の集計と冒頭8秒のタイムライン](images/cadence/timing.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=four&provider=WASM&repeat=1&lang=ja)

## 4映像を等速で再生した結果

順に火災（`roof`）、車両（`tipper`）、工事現場（`crane`）、転倒の再現（`forward`）です。表の各欄には同じ実行環境で75秒ずつ測った1回目と2回目の値を並べました。最後の列は姿勢以外の3映像のうち最も大きなP95です。別の試行の標本は合算していません。

| 実行環境と処理順 | 姿勢 P95, ms | 表示率 | 新規 / 秒 | 他映像の最大 P95, ms |
|---|---:|---:|---:|---:|
| WASM · 順送り | 861.3 / 821.8 | 0.0% / 0.0% | 0.00 / 0.00 | 878.1 / 827.7 |
| WASM · 姿勢優先 | 468.1 / 365.4 | 85.8% / 89.4% | 1.93 / 2.48 | 1349.6 / 1040.0 |
| WASM · 自動調整 | 404.4 / 365.6 | 87.1% / 89.6% | 2.35 / 2.52 | 1198.8 / 1039.4 |
| WebGPU · 順送り | 63.1 / 64.0 | 93.0% / 93.2% | 3.99 / 4.01 | 98.9 / 100.3 |
| WebGPU · 姿勢優先 | 80.1 / 72.2 | 93.2% / 92.7% | 4.00 / 4.01 | 117.0 / 104.8 |
| WebGPU · 自動調整 | 73.1 / 63.4 | 92.8% / 92.9% | 3.83 / 3.99 | 75.6 / 71.7 |

**他の映像への影響も確認してください。** 車両映像の任意の1秒間に2回以上観測できる開始時刻の割合を求めました。WASMの順送りで37.5%と43.4%、姿勢優先と間隔の自動調整ではどちらも2回とも0%でした。WebGPUでは6回とも100%でした。ここで示すのは観測の機会です。車両イベントの正解区間は付けていません。

初期の結果を確認してから[観測機会の計算](../research/opportunity-plan.json)を追加しました。1回の再生で最初と最後の標本の間に区間全体が収まる開始時刻を一様に選びます。長さを `L`、必要な観測数を `k` とすると、`[tᵢ₊ₖ₋₁ − L, tᵢ]` を可能な範囲で切り取り、和集合の長さを求めます。分母は各再生で開始できる時間幅の総和です。該当範囲がなければ未算出とします。[長さと観測数を変更できます。](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#window)

## 実行環境ごとに30分の連続計測を2回

[計測計画](../research/cadence-plan.json)に従い、長時間の計測には間隔の自動調整だけを使いました。姿勢の入力間隔P95が500ミリ秒以下、有効な更新でのスコア表示率が85%以上、新しいスコアが毎秒1.5回以上、他の各映像の間隔P95が1,500ミリ秒以下の4条件を両試行で満たすことを求めました。この負荷での目安で、安全性を認証するものではありません。

| 試行 | 姿勢 P95, ms | 表示 / 有効 | 表示率 | 新規 / 秒 | 他映像の最大 P95, ms | 基準 |
|---|---:|---:|---:|---:|---:|---|
| 1 · WASM | 475.0 | 3,707 / 4,575 | 81.0% | 2.06 | 1265.8 | 未達 |
| 2 · WebGPU | 65.3 | 30,080 / 32,353 | 93.0% | 4.00 | 71.3 | 達成 |
| 3 · WebGPU | 68.4 | 29,176 / 31,425 | 92.8% | 3.99 | 71.6 | 達成 |
| 4 · WASM | 370.2 | 4,544 / 5,096 | 89.2% | 2.52 | 1107.1 | 達成 |

**この端末で2回とも4項目を満たしたのはWebGPUでした。** WASMの初回は表示率が基準に届きませんでした。1分ごとに見ると、30区間のうち14区間で表示率が85%を下回りました。[開始10〜11分](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&repeat=1&metric=coverage&minute=11&lang=ja#long)では121回中50回（41.3%）にとどまりました。WASMの2回目は毎分87.7〜89.7%でした。基準の判定には30分全体の値を使い、グラフでは変動した時間帯を確認できます。

WebGPUの初回にスコアが表示された30,080回のうち、新たに計算したのは7,201回でした。前の値が再び表示されることもあるため、表示率と1秒あたりの新規計算回数を分けています。本実験62回では、画面が更新された365,517回すべてで表示と内部の記録が一致しました。ここで確かめたのは表示の処理です。実際の転倒を捉えたかどうかは別に評価します。

[![30分間の推移と基準ごとの達成状況を示す実際の画面](images/cadence/sustained.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&repeat=1&metric=coverage&minute=11&lang=ja#long)

## 姿勢を解析する2つの映像を入れ替えると

姿勢を2映像で解析する構成では火災と車両を残し、工事現場を `backward` に替えました。初期のWebGPU計測で2つの映像の表示率に差があったため、短時間計測48回のうち36回を確認した時点で[追加の計画](../research/crossover-plan.json)を立てました。間隔の自動調整を維持し、CH3とCH4で `forward` と `backward` を入れ替えています。同じ参加者の別の動作で、元映像の撮影間隔と繰り返しの長さも異なります。入れ替え後も差が残ったとしても、原因を1つには絞れません。

| 試行 | 前方・CH | 後方・CH | 前方 − 後方、ポイント | 新規 / 秒、前方・後方 |
|---|---:|---:|---:|---:|
| 1 · WASM | 55.4% · CH4 | 38.6% · CH3 | +16.8 | 0.96 · 0.43 |
| 2 · WASM | 0.0% · CH3 | 1.3% · CH4 | -1.3 | 0.00 · 0.01 |
| 3 · WebGPU | 93.3% · CH3 | 78.5% · CH4 | +14.8 | 4.03 · 2.28 |
| 4 · WebGPU | 92.4% · CH4 | 79.5% · CH3 | +12.9 | 3.76 · 2.19 |
| 5 · WebGPU | 92.8% · CH4 | 77.7% · CH3 | +15.1 | 3.87 · 2.23 |
| 6 · WebGPU | 92.8% · CH3 | 78.8% · CH4 | +13.9 | 3.81 · 2.20 |
| 7 · WASM | 0.0% · CH3 | 0.0% · CH4 | 0.0 | 0.00 · 0.00 |
| 8 · WASM | 57.8% · CH4 | 58.9% · CH3 | -1.1 | 1.04 · 0.71 |

**WebGPUでは映像を入れ替えても差の向きは同じでした。** 4回とも前方への転倒のほうがスコア表示率は12.9〜15.1ポイント高く、どちらの映像でも入力間隔が550ミリ秒を超えることはありませんでした。姿勢の蓄積中でスコアを出せなかった更新は、1回の計測につき後方への転倒で151〜162回、前方への転倒で74〜88回ありました。両映像とも、最初から最後まで再生した各ループで新しいスコアが出ました。

**WASMでは試行ごとのばらつきが大きくなりました。** 配置を入れ替えた[試行2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=dual&provider=WASM&lang=ja#swap-2)と[試行7](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=dual&provider=WASM&lang=ja#swap-7)では、2本を合わせて新しいスコアが出たのは1回だけで、しかも完全なループの外でした。4回とも両映像で入力間隔のP95が550ミリ秒を超え、表示率の差は逆転したりゼロになったりしました。追加実験の更新19,676回は本実験とは別に集計しています。処理順、機器の負荷、映像自体の影響は切り分けられません。

[![実行環境と映像の配置を変えた追加8試行をまとめた画面](images/cadence/swap.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WebGPU&lang=ja#swap)

行を開くと姿勢を解析した各映像の内訳が表示されます。完全に再生した回ごとに、最初の画面更新から新しいスコアが出るまでを映像の時刻で測りました。冒頭と末尾の不完全な回を除き、新しいスコアが出た回だけで中央値を計算します。一度も出なかった回数も別に示します。

行を開いて **ライブ監視で試す** を選ぶと、同じ順序で公開映像4本を読み込みます。**AI 開始** で端末上の推論が始まります。**計測結果を見る** で元の行に戻ります。現行のアプリとお使いの端末で実行するので、時間は記録値と異なる場合があります。

## 集計方法

- **処理順** · [順送り](../cadence.js)は準備の整った映像を順に処理します。姿勢優先では姿勢とそれ以外のグループを交互に選び、各グループ内で順番に回します。自動調整は処理時間の移動平均を使い、等速なら姿勢は465ミリ秒、それ以外は1,300ミリ秒以内に次の処理を始めることを目指します。時間の保証はありません。入力が1つなら3方式とも同じ処理です。
- **有効な姿勢の更新** · 追跡中の人物が1人でも保留状態以外なら数えます。表示には新しいスコアと前の値の再表示の両方を含めます。両方があれば新しいものとして1回だけ数えます。新規の回数は繰り返しの境界も含めた総秒数で割ります。人物なし、スコアなし、間隔超過、保留も別々に集計します。モニターは直近60回、実験は試行全体が対象です。
- **入力間隔** · 連続した再生区間内で、フレーム取得時の映像時刻の差が正のものを使います。昇順に並べ、件数の95%を切り上げた順位の値を採用します。再生の境界は除きます。1分ごとのグラフは同じ分に属する組だけを使いますが、試行全体のP95には分をまたぐ有効な組も含めます。表示の計測はDOMとキャンバスに反映する時点までです。物理的な画面表示の遅れは含みません。
- **条件** · 回帰テストは各75秒で `ABCCBALRRL` の順に4映像、単独、姿勢だけ0.25倍速、姿勢優先、順送りを確認しました。本比較は4構成と3方式を4ブロックで合計48回実行しました。WASM、WebGPU、WebGPU、WASMの順で、2番目と4番目のブロックでは試行の順番を逆にしています。長時間の計測も同じ実行環境の順です。毎回Chromeを新たに起動し、全映像が応答してCH4が3回以上更新した後に計測を始めます。

**端末と限界** · Apple M4 Pro、64GB、macOS 27.2.1、Chrome 159.0.8154.59、ONNX Runtime Web 1.22.0、WASMは1スレッド、表示領域は1440 × 1024です。開発用の1台で、一部の計測中にもコードの編集、ローカルでの確認、画面の取得を行いました。処理順、モデルの準備状態、映像のデコード、端末の負荷は試行ごとに変動します。実行環境の表示はセッションで選択された方式で、演算ごとの実行先までは確認していません。再生を繰り返しても独立した人数、場所、観測時間は増えません。実機カメラの入力は測定していません。

## 公開された計測記録を検証する

下のZIPには70回分の計測記録と解析コードを収録しました。展開したフォルダーで次のコマンドを実行すると、2つの報告書とCSVの表を再集計できます。必要なのはPython 3.10以降のみで、映像やモデルは読み込みません。

[**データと検証ツールを入手 · ZIP**](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [70回の計測記録から結果を確かめる](../data/browser-timing-v1/README.ja.md) · [チャンネル別 · CSV](../data/browser-timing-v1/all-channels.csv) · [1分ごと · CSV](../data/browser-timing-v1/minute-totals.csv)

~~~sh
python3 -B research/verify_browser_timing.py
~~~

## 同じ条件で再計測する

全履歴を取得したGitリポジトリでPython 3.12、Node、Chrome、npm、curlを使います。初期準備でダウンロードが必要です。先に[映像とモデルの利用条件](../media/SOURCES.ja.md)を確認してください。計測後の画面変更を含めないよう[本計測の版](https://github.com/aetherion-dt/aetherion-edge-vision/tree/5f9615f4e0dd97e635c13fe7e95b68976cddc0cb)と[入れ替え実験の版](https://github.com/aetherion-dt/aetherion-edge-vision/tree/21d11f33bdd869bce4465a59370b73632f38bd14)を固定しました。例ではGitの対象外の `work` に空のディレクトリを2つ作ります。実測時間は試行のたびに変わります。

~~~sh
set -e
mkdir -p work
mkdir work/repeat-main work/repeat-swap
git archive 5f9615f4e0dd97e635c13fe7e95b68976cddc0cb | tar -xf - -C work/repeat-main
git archive 21d11f33bdd869bce4465a59370b73632f38bd14 | tar -xf - -C work/repeat-swap
npm install --prefix work/repeat-tools --ignore-scripts playwright-core@1.66.0
(cd work/repeat-main && python3 offline.py prepare --profile all)
mkdir -p work/repeat-swap/work
cp -R work/repeat-main/work/offline work/repeat-swap/work/
(cd work/repeat-swap && python3 offline.py check --profile all)
cd work/repeat-main
python3 offline.py serve --profile all --port 8787
~~~

別のターミナルを現在のリポジトリ直下で開きます。回帰テスト10回、短時間比較48回、30分計測4回の合計は計測時間だけで3時間12分30秒です。これにモデルの準備時間が加わります。毎回Chromeが起動します。スリープを避け、端末の使用状況を記録し、計測ページを表示したままにしてください。

~~~sh
set -e
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
(
  cd work/repeat-main
  export CADENCE_REVISION=5f9615f4e0dd97e635c13fe7e95b68976cddc0cb
  for suite in regression matrix soak
  do
    node research/check-cadence.cjs http://127.0.0.1:8787/ "$suite" "work/recorded/$suite"
  done
)
python3 research/summarize_cadence.py work/repeat-main/work/recorded work/repeat-main.json --measured work/repeat-main
~~~

最初のサーバーをCtrl+Cで止め、リポジトリ直下で `cd work/repeat-swap && python3 offline.py serve --profile all --port 8787` を実行します。独立した入れ替え実験8回に10分以上かかります。2つ目のターミナルで次を実行します。

~~~sh
set -e
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
(
  cd work/repeat-swap
  export CADENCE_REVISION=21d11f33bdd869bce4465a59370b73632f38bd14
  node research/check-cadence.cjs http://127.0.0.1:8787/ crossover work/recorded/crossover
)
python3 research/summarize_cadence.py work/repeat-swap/work/recorded work/repeat-swap.json --suite crossover --measured work/repeat-swap
python3 -m unittest test_cadence
node research/check-cadence-unit.cjs
~~~

[本計測](../outputs/cadence.json) · [入れ替え](../outputs/crossover.json) · [検証・集計コード](../research/summarize_cadence.py) · [ブラウザーの確認](../research/check-timing.cjs)。報告書には集計値、SHA-256、短時間の比較実験の冒頭8秒間のプレビューが含まれています。別途公開した全記録には更新時刻とチャンネルの状態が入っています。映像フレーム、関節座標、追跡番号は含まれません。

図は実際のブラウザー画面です。最初の図の縮小映像はLocal Black Biz（`roof`、CC BY 3.0）、Ds02006（`tipper`、パブリックドメイン）、Acabashi（`crane`、CC BY-SA 4.0）、Alamほか（`forward`、CC BY 4.0）のものです。[出典と加工内容](../media/SOURCES.ja.md)、[映像一覧](../media/provenance.json)をご覧ください。最初の合成画面は[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)です。[プロジェクトのコード](../LICENSE)はApache-2.0で、モデルの重みには別の条件が適用されます。
