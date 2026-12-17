# 試したい実験を見つける

[English](explore.md) · [한국어](explore.ko.md) · **日本語**

[デモを探す](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)を開くと、最初に6つの場面が並びます。**拡大表示**をオフにすると周囲の様子も見えます。プレビューの拡大率はモデルへの入力に影響しません。

[![工事現場、駐車場の火災、演技による転倒の三つの時点など、6つのプレビュー](images/explore/gallery.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)

<sub>Arman Keresh · IITU v1 · CC BY 4.0 / Marius Nilsen · CC BY 3.0 / Alam et al. · GMDCSA-24 v2.0 · CC BY 4.0 / Mikael Maffei, Sounds of Changes · CC BY 3.0 / Ds02006 · Public domain · [映像の出典、編集内容とライセンス](../media/SOURCES.ja.md)</sub>

## 同じ人物を2画面で比較する

[姿勢推定モデルを二つ実行](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=ja)　**2画面** を選ぶと、同じ時刻の推定結果を並べて確認できます。**骨格のみ** で元の映像を隠せます。手元の映像の接続を切るときは四角い終了ボタンを押します。

[画像をずらしても同じ姿勢になるか](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=ja)　遠くから撮影した工事現場の計算済みの結果を見て、数が変わるコマを選びます。その場で両モデルを実行できます。

[使い方・集計・限界](camera-lab.ja.md)

## カードの表示と操作

| 表示 | 最初の操作 |
| --- | --- |
| **ブラウザで推論** | [遠くの作業員を探す](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ja&view=local&still=s09-3)でモデルを選び、解析を始めます。写真全体と、少しずつ重なる4枚の部分画像に同じモデルを使います。得られた候補を統合する2通りの方法を比べます。この写真には採点用の正解枠がありません。 |
| **結果を再生** | [演技による転倒の再生](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ja&clip=backward&frame=76&mode=pose)では、元映像を読み込まず、骨格図と保存済みの結果を使います。この例で各ルールが最初に反応した3.80秒と4.20秒を行き来してみましょう。 |
| **研究結果** | [JPEG圧縮の実験](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ja&condition=jpeg#quality)で、しきい値の設定に使わなかった写真での変化を調べます。グラフの表示に推論は不要です。 |
| **ツール・手順** | [区間の記録](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=paver&tick=8#anWorkspace)では、まず自分で開始と終了を決めてからモデルの結果を見ます。判断に迷った区間は分けて記録します。 |

## 公開映像から手元のカメラへ

1. [ウェブカメラとブラウザ推論](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja&input=camera&mode=run)を選ぶと、カメラ入力に対応するデモだけが残ります。録画を使うときは[手元のファイル](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja&input=file&mode=run)を選んでください。絞り込むだけでカメラや推論が起動することはありません。
2. デモを開いて入力を選び、推論を開始します。撮影と解析が許可された場所でのみカメラの使用を許可してください。初回は実行環境と重みの取得が必要な場合があります。通信できない場所で使う場合は[機器とオフライン導入](hardware.ja.md)を先にご覧ください。
3. 4画面のデモでは、[選んだ事例の再生](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=ja&clip=inspect)と[リアルタイム監視](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=ja&clip=inspect&view=monitor)を選べます。事例の撮影時刻はそれぞれ異なります。監視画面は映像が流れていても、推論を開始するまで解析しません。メタデータのみの保存に切り替えると、メモリ内のイベント画像も消去されます。

[![ダークテーマでカメラ対応のデモを絞り込んだ画面。カメラの使用許可はまだ求めていません。](images/explore/camera.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja&input=camera&mode=run)

## 見ていた場所に戻る

「戻る」で直前の検索結果に戻れます。リンクにはテーマ、入力、実行方法が含まれます。入力した検索語はURLに含めず、タブの履歴から復元できる場合があります。表示言語にかかわらず、**ヘルメット**、**smoke**、**WebGPU** で検索できます。

**/** で検索欄に、**Enter** で先頭の結果に移動します。**Esc** で検索語を消すか、メニューを閉じます。[スマートフォン表示](images/explore/phone.ja.jpg)。

## 検証を再現する

リポジトリのルートでローカルサーバーを起動し、別のターミナルから下の検査を実行します。Node.js、Playwright Core、Chromeが必要です。最後のコマンドではPlaywrightに対応するWebKitを使います。

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

~~~sh
EXPLORE_ROUTES=1 node research/check-explore.cjs
ENGINE=webkit EXPLORE_ROUTES=1 node research/check-explore.cjs
~~~

[ブラウザ検査](../research/check-explore.cjs) · [画面キャプチャ](../research/capture-explore.cjs) · [デモ一覧](../explore-tasks.js)。検査の対象は画面と操作です。検出精度には別途評価が必要です。研究用のため、実際の安全判断には使用しないでください。
