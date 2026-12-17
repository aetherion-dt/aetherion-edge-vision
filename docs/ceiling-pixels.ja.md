[English](ceiling-pixels.md)　·　[한국어](ceiling-pixels.ko.md)　·　**日本語**

# 同じ動画の4秒地点で、なぜ判定が変わったのか

[**手元のブラウザーで試す**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ja&view=local&sample=bridge&at=4&model=ppe) · [倉庫での評価と対応付けのルール](ceiling.ja.md) · [測定結果](../outputs/ceiling-agreement.json) · [比較手順](../research/ceiling-decode-plan.json)

1. **読み込んで実行**を選びます。ブラウザーが動画の1フレームを読み、人物を検出して姿勢を推定し、保護具を探します。初回はモデルのダウンロードに時間がかかります。
2. 1番の枠で**基準の画素で再実行**を選びます。今度はCPUでの事前計算に使った画像を可逆圧縮のPNGから読み込みます。[ファイルと復元後のRGBAの値](../outputs/ceiling-reference.json)を検証してから、同じモデルを実行します。この操作を試せるのは公開動画の橋の工事現場、4秒地点だけです。
3. 表で2回の実行結果と事前計算を見比べます。3枚の画像は同じ場所を切り出しています。右端の図だけ、色成分ごとの差の絶対値を12倍にして見やすくしました。強調した画像はモデルに渡しません。

![橋の工事現場の4秒地点。上部を使うルールでは動画から読み取った画像と基準画像で判定が異なる](images/ceiling/pixels.ja.jpg)

橋の映像と切り出し画像の出典は Mikael Maffei / Sounds of Changes です。[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [原典と編集内容](../media/SOURCES.ja.md#focus) · [画像を切り出すコード](../research/ceiling_reference.py)

## 調査のきっかけ

公開した抜粋動画は毎秒20フレームで、先頭を0番とすると4秒地点は80番です。YOLO11n PPEで人物枠の上部40%を使うと、CPUでの事前計算と基準画像での再実行ではヘルメット着用の候補が出ました。一方、ブラウザーが動画から読み取った画像では根拠が足りず、判定を保留しました。胴体の向きを使う方法では、3回とも保留でした。**保留を未着用とみなすことはできません。**

この違いに気付いた後、すでに確認していた公開例すべてを使って調べました。内訳は動画の12時点と写真2枚です。倉庫での評価とは別の探索的な実験で、正解ラベルはありません。確かめられるのは結果が一致するかどうかです。実際の安全判断には使わないでください。

## 入力をそろえると何が分かるか

- **前処理**　OpenCVで読み取った画素と切り出す範囲を固定すると、PythonとJavaScriptで作ったFP32入力のハッシュは88個すべて一致しました。人物検出用の分割画像28枚、姿勢推定用の全体画像14枚、人物ごとの拡大画像46枚です。
- **CPUとブラウザーの比較**　同じRGBAのバイト列をブラウザーのワーカーに直接渡すと、3つの実行環境で両モデルとも人物枠46件すべてがCPU側の枠と対応しました。切り出し範囲と両ルールの判定も一致しました。浮動小数点の値まですべて一致したとは限りません。
- **同じブラウザーで入力を変更**　次に、ブラウザーが自分で読み取った画像を同じワーカーに渡しました。以下は画素を固定した場合との差です。人物検出からやり直すため、拡大する範囲も変わることがあります。

| 実行環境 | 画素が一致した画像 / 14 | RGBの平均絶対差 / 255 | 最大値 / 255 | 対応した組 / 各46枠 | 対応しない枠（片側あたり） | 切り出しが変わった組 | YOLO11n 判定の変化 A / B | YOLO26s 判定の変化 A / B |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Chrome · WASM | 2 | 1.607 | 24 | 45 | 1 | 15 | 1 / 0 | 2 / 2 |
| Chrome · WebGPU + WASM | 2 | 1.607 | 24 | 45 | 1 | 15 | 1 / 0 | 2 / 2 |
| Playwright WebKit · WASM | 0 | 7.540 | 44 | 44 | 2 | 18 | 3 / 2 | 3 / 3 |

Aは上部40%、Bは胴体の向きを使うルールです。基準側の枠をスコアの高い順に取り、まだ対応付けていない枠のうちIoUが0.50以上で最も大きいものを選びました。同点なら配列の順に従います。着用候補、未着用候補、根拠不足、信号の競合という4つの状態の変化を、対応した組だけで数えています。相手のない枠は別に示しました。枠数から実人数は分かりません。

RGBの平均はアルファを除き、全画像の全画素にわたって色成分ごとの差の絶対値を平均したものです。橋の4秒地点だけを見るとChromeは平均1.85、最大18で、WebKitは平均8.49、最大34でした。原因を特定のコーデックや機器に絞ることはできません。

Apple M4 Pro搭載のMac 1台で、Chrome 159.0.8154.60とPlaywright WebKit 26.4を使いました。WebKitではいったん先に進めて先頭に戻し、実際に表示されたフレームの時刻が0であることを確認しました。事前の動作確認後、14枚 × 2モデル × 2種類の入力 × 3環境を2回ずつ実行しました。同じ環境では2回とも復元した画素と判定が一致しました。WebGPUを指定した条件では、3モデルともセッションの再起動はありませんでした。各演算をどの機器が担ったかは調べていません。別の端末のSafariでも未検証です。

## 手元で確かめる

リポジトリ直下でPython 3.12とNode.jsを使い、公開した数値とルールを確認します。ここまではモデルの重みも倉庫の画像も不要です。

```sh
python3 -S research/verify_ceiling.py
python3 -S research/ceiling_report.py
python3 -S -m unittest test_ceiling test_ceiling_release
node research/check-ceiling.cjs
node research/ceiling-agreement.cjs --check
```

[モデルごとの利用条件](ceiling.ja.md)と[ファイル一覧](../outputs/ceiling-assets.json)を確認して、実行環境と重みを一度ダウンロードします。サーバーを起動したまま `http://127.0.0.1:8848/ceiling.html?lang=ja` を開きます。手元のファイルやカメラ映像はブラウザー内で処理します。公開デモは初回実行時に外部から実行ファイルとモデルを取得します。

```sh
python3 offline.py prepare --profile ceiling
python3 offline.py check --profile ceiling
python3 offline.py serve --profile ceiling --port 8848
```

別のターミナルでインストール済みのChromeを使います。最後のコマンドにはWebGPU対応環境が必要です。カメラのテストでは模擬映像を使い、再生開始の遅れ、権限の拒否、切断などを確認します。

```sh
npm install --prefix work/ce-browser playwright-core@1.66.0
export NODE_PATH="$PWD/work/ce-browser/node_modules"
base=http://127.0.0.1:8848/
node research/check-ceiling.cjs "$base"
node research/check-ceiling-live.cjs "$base"
TEST_PROVIDER=gpu node research/check-ceiling-live.cjs "$base"
```

WebKitでもテストする場合は同じターミナルで続けます。

```sh
npm install --prefix work/ce-webkit playwright-core@1.59.1
node work/ce-webkit/node_modules/playwright-core/cli.js install webkit
export NODE_PATH="$PWD/work/ce-webkit/node_modules"
ENGINE=webkit node research/check-ceiling.cjs "$base"
ENGINE=webkit node research/check-ceiling-live.cjs "$base"
```

すべての比較を再現するには、[倉庫の実験](ceiling.ja.md)で用意したPython環境とモデル6個を使います。読み込む画像は公開例だけです。`work/ceiling/decode` に前の結果が残っていない状態から始め、手元の出力は公開しないでください。最後のコマンドは公開結果と完全に一致するかを検査します。端末やバージョンが異なると結果が変わる場合があります。公開済みの測定ファイルは上書きしません。

```sh
export PYTHON="$PWD/work/ceiling/env/bin/python"
"$PYTHON" research/ceiling_examples.py
"$PYTHON" research/ceiling_reference.py
"$PYTHON" research/ceiling_pixels.py
for run in first second
do
  export NODE_PATH="$PWD/work/ce-browser/node_modules"
  node research/compare-ceiling.cjs chrome "$run" 8848
  node research/compare-ceiling.cjs gpu "$run" 8848
  export NODE_PATH="$PWD/work/ce-webkit/node_modules"
  node research/compare-ceiling.cjs webkit "$run" 8848
done
node research/ceiling-agreement.cjs --recount
```
