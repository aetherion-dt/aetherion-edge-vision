# ブラウザーの画面更新を記録した計測データ · v1

[English](README.md) · [한국어](README.ko.md) · **日本語**

[検証用ZIPをダウンロード](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [ハッシュ値](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1) · [計測結果を見る](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ja#method) · [実験手順](https://github.com/aetherion-dt/aetherion-edge-vision/blob/browser-timing-v1/docs/channel-cadence.ja.md)

**ある1分間に、動作スコアの表示率が41.3%まで下がったのはなぜでしょうか。** [1分ごとの集計表](minute-totals.csv)で、試行1、チャンネル4、11分目の行を見てください。WASMの初回計測で、開始10分後から11分後までに有効な姿勢が得られたのは121回。そのうちスコアが表示されたのは50回で、すべて新たに計算した値でした。映像上で姿勢を読み取る間隔の95パーセンタイルは880.6ミリ秒でした。間隔が550ミリ秒を超えると、それまでの姿勢の履歴がリセットされます。[デモでこの1分間を確認する](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&repeat=1&metric=coverage&minute=11&lang=ja#long)

1台のMacでブラウザーのタブを1つ前面に表示し、同じ映像を繰り返し再生しました。全385,193行は、ブラウザーが解析結果を画面に反映した回数に対応します。この数値から転倒検出の精度や人数、発生件数、他の機器での処理能力を判断することはできません。姿勢を解析する2つの映像の割り当てを入れ替えた8回は、追加実験として別に集計しました。

| フォルダー | 条件 | 試行回数 | 画面の更新回数 |
|---|---|---:|---:|
| `regression/` | 処理順の回帰テスト、各75秒 | 10 | 4,142 |
| `matrix/` | チャンネル構成、処理順、推論環境の比較、各75秒 | 48 | 93,188 |
| `soak/` | 間隔を自動調整しながら各30分間連続で計測 | 4 | 268,187 |
| `crossover/` | 姿勢解析用の映像を入れ替えて各75秒計測 | 8 | 19,676 |

## オフラインで2つの報告書の数値を検証する

リポジトリのルートか、ZIPを展開したフォルダーで次のコマンドを実行します。Python 3.10以降の標準ライブラリだけで再集計できます。ブラウザー、モデル、カメラ、ネットワーク接続は不要です。

~~~sh
python3 -B research/verify_browser_timing.py
~~~

[検証ツール](../../research/verify_browser_timing.py)は、各圧縮ファイルのSHA-256を、先に公開した[本実験62回の報告書](../../outputs/cadence.json)および[追加実験8回の報告書](../../outputs/crossover.json)と照合します。試行順と解析コードを確認し、[実験で使った集計関数](../../research/summarize_cadence.py)で各試行の指標を再計算します。2つの報告書と下記の3つの表がバイト単位で一致すれば検証は成功です。末尾に `--export reproduced` を付けると、新しいフォルダーに結果を保存できます。不一致があると終了コードは0以外になります。

全履歴を含むGitクローンで `--git-sources` を付けると、計測時の2つのコミットに含まれるファイルをそれぞれ35件、36件照合します。ZIPには元の映像を収録せず、ハッシュ値を記載しています。お使いの機器で新たに推論を実行する場合は、上の実験手順をご覧ください。計測値は実行環境によって変わります。

## ファイルと列の読み方

- [ファイル一覧](trace-index.csv)には、このフォルダーを基準とする70件の相対パス、計測条件、バイト数、SHA-256が載っています。`suite` と `trial` の組み合わせで試行を特定します。各フォルダーの `manifest.json` には計測時のコミット、ソースのハッシュ値、実行順が記録されています。`NN.json.gz` を展開すると、JSONオブジェクトが1つ得られます。`fields` の列名と `rows` の各行の値を順番に対応させてください。
- [チャンネル別の表](all-channels.csv)は214行です。`pass` は30分間の試行全体に対する判定で、4チャンネルに同じ値が入ります。空欄は対象外です。`loops` は映像が先頭に戻った回数、`discarded` はその境目で破棄した結果の数です。
- [1分ごとの表](minute-totals.csv)は4試行 × 4チャンネル × 30分の計480行です。最初の1分間を1とします。`p95_ms` の計算には、同じ1分間にあり、かつ再生の境目をまたがない連続した標本のペアだけを使います。試行全体の計算には分の境目をまたぐペアも含むため、各分の値を平均しても全体の値は求められません。

| 記録の列 | 意味 |
|---|---|
| `channel`, `media`, `loop` | チャンネル番号（1～4）、映像内の時刻（秒）、次の繰り返し再生が始まったかどうかを表します。 |
| `captured`, `completed`, `received`, `shown`, `compute` | 計測開始からフレーム取得、処理完了、結果受信、DOM・キャンバス更新までの各時刻です。`compute` は計算に要した時間です。単位はいずれもミリ秒です。計測開始直前の取得時刻は負になることがあります。ディスプレイの実際の描画時刻は測っていません。 |
| `provider`, `policy`, `pressure`, `limited` | 推論環境、処理順のルール、処理に時間の余裕がなくなったか、追加処理を制限したかを表します。 |
| `kind`, `eligible`, `held`, `sparse` | チャンネルの状態、有効な姿勢の有無、判定を保留した人や見失った人の有無、550ミリ秒を超える入力の途切れを示します。複数人が映っている場合、複数のフラグが同時に立つことがあります。 |
| `fresh`, `reused`, `domScore`, `domLabel` | 新しいスコアの有無、前回値の再利用、画面への表示、状態ラベルと記録の一致を表します。人数にかかわらず更新1回を1件と数えます。`visible / eligible` には再利用した値も含まれます。 |

## 検証履歴と利用条件

[ソフトウェアの検査48項目](quality-checks.csv)は、2026年12月15日15時23分から15時27分（日本時間）に[当時のコミット](https://github.com/aetherion-dt/aetherion-edge-vision/commit/d7dce01a31fbc17872ae56f83bc3cd102db5e613)で実施し、すべて合格しました。`seconds` は秒単位で測った所要時間です。検証ツールは保存済みの検査表のハッシュ値を照合します。検査自体は再実行しません。この48項目と短時間の比較実験48回は別々に数えています。

記録にはChromeのバージョン、取得可能な範囲でのグラフィックス機器の概要、発熱状態、映像の略称が含まれます。映像・音声、関節座標、個人の追跡番号、氏名、アクセストークンは含まれません。本プロジェクトのコードと独自の計測データには[リポジトリのライセンス](../../LICENSE)が適用されます。第三者の映像とモデルの重みには[個別の利用条件](https://github.com/aetherion-dt/aetherion-edge-vision/blob/browser-timing-v1/media/SOURCES.ja.md)があり、データZIPには収録していません。

引用の際は Aetherion Co., Ltd., *Aetherion Edge Vision, Browser timing data v1*, [browser-timing-v1](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1) とともに、実験の種類と試行番号を明記してください。
