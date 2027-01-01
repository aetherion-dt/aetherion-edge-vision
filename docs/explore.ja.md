# 試したい実験を見つける

[English](explore.md) · [한국어](explore.ko.md) · **日本語**

[デモを探す](https://vision.atrn.ai/explore.html?lang=ja)では、14の質問から一つ選ぶと、関連するデモが表示されます。スマートフォンでは質問をタップすると一覧に切り替わり、大きな画面では質問の横に一覧が並びます。検索欄に自分の言葉で入力しても探せます。プレビューを拡大してもモデルに入力する映像は変わりません。

[![左に14の質問、右にまな板を下ろす両手、ケーブルをつかむロボット、廊下と駐車場の映像が並びます。](images/explore/gallery.ja.jpg)](https://vision.atrn.ai/explore.html?lang=ja)

<sub>Humanola · CC BY 4.0 / Paddy Data · CC BY 4.0 / MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 / Slleong · CC0 / Marius Nilsen · CC BY 3.0 / Alam et al. · GMDCSA-24 v2.0 · CC BY 4.0 / Mikael Maffei, Sounds of Changes · CC BY 3.0 / Ds02006 · Public domain · [映像の出典、編集内容とライセンス](../media/SOURCES.ja.md)</sub>

まず[まな板を下ろす場面](https://vision.atrn.ai/motion-stage/transfer.html?lang=ja&task=return)を開きます。まな板が作業台の高さに戻ったところで一時停止し、左右の手とまな板との距離を確認してください。映像の最後まで、両手が離れたかどうかは確かめられません。続いて、**食材を移す**を選び、、手を離した後もにんじんが容器の中に残るかを見てみましょう。別のデモに移るには、パソコンでは左側のメニュー、スマートフォンでは左上のメニューを使います。

## 同じ人物を2画面で比較する

[姿勢推定モデルを二つ実行](https://vision.atrn.ai/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=ja)　**2画面** を選ぶと、同じ時刻の推定結果を並べて確認できます。**骨格のみ** で元の映像を隠せます。手元の映像の接続を切るときは四角い終了ボタンを押します。

[画像をずらしても同じ姿勢になるか](https://vision.atrn.ai/browser.html?study=crop&frame=101&metric=repeat&lang=ja)　遠くから撮影した工事現場の計算済みの結果を見て、数が変わるコマを選びます。その場で両モデルを実行できます。

[使い方・集計・限界](camera-lab.ja.md)

## カードの表示と操作

| 表示 | 最初の操作 |
| --- | --- |
| **AIを実行** | [遠くの作業員を探す](https://vision.atrn.ai/tiles.html?lang=ja&view=local&still=s09-3)でモデルを選び、解析を始めます。写真全体と、少しずつ重なる4枚の部分画像に同じモデルを使います。得られた候補を統合する2通りの方法を比べます。この写真には採点用の正解枠がありません。 |
| **保存済みの結果** | [演技による転倒の再生](https://vision.atrn.ai/fall-review.html?lang=ja&clip=backward&frame=76&mode=pose)では、元映像を読み込まず、骨格図と保存済みの結果を使います。この例で各ルールが最初に反応した3.80秒と4.20秒を行き来してみましょう。 |
| **研究結果** | [JPEG圧縮の実験](https://vision.atrn.ai/evidence.html?lang=ja&condition=jpeg#quality)で、しきい値の設定に使わなかった写真での変化を調べます。グラフの表示に推論は不要です。 |
| **ツール・手順** | [区間の記録](https://vision.atrn.ai/annotation.html?lang=ja&clip=paver&tick=8#anWorkspace)では、まず自分で開始と終了を決めてからモデルの結果を見ます。判断に迷った区間は分けて記録します。 |

## 公開映像から手元のカメラへ

1. [ウェブカメラとAIを実行](https://vision.atrn.ai/explore.html?lang=ja&input=camera&mode=run)を選ぶと、カメラ入力に対応するデモだけが残ります。録画を使うときは[手元のファイル](https://vision.atrn.ai/explore.html?lang=ja&input=file&mode=run)を選んでください。絞り込むだけでカメラや推論が起動することはありません。
2. デモを開いて入力を選び、推論を開始します。撮影と解析が許可された場所でのみカメラの使用を許可してください。初回は実行環境と重みの取得が必要な場合があります。通信できない場所で使う場合は[機器とオフライン導入](hardware.ja.md)を先にご覧ください。
3. 4画面のデモでは、[選んだ事例の再生](https://vision.atrn.ai/dispatch.html?lang=ja&clip=inspect)と[リアルタイム監視](https://vision.atrn.ai/dispatch.html?lang=ja&clip=inspect&view=monitor)を選べます。事例の撮影時刻はそれぞれ異なります。監視画面は映像が流れていても、推論を開始するまで解析しません。メタデータのみの保存に切り替えると、メモリ内のイベント画像も消去されます。

[![ダークテーマでカメラ対応のデモを絞り込んだ画面。カメラの使用許可はまだ求めていません。](images/explore/camera.ja.jpg)](https://vision.atrn.ai/explore.html?lang=ja&input=camera&mode=run)

## 見ていた場所に戻る

デモの上部にある **デモを探す** か「戻る」で、見ていた質問、カード、スクロール位置に戻ります。リンクには質問、入力、実行方法が含まれます。入力した検索語はURLに含めず、タブの履歴から復元できる場合があります。

表示言語にかかわらず、文章のままで検索できます。**遠くの人**、**is it smoke or steam**、**안전모 안 쓴 사람 찾기** を試してください。いちばん近いデモが先頭に出ます。すべての語に合うデモがないときは、その旨を表示します。

**/** で検索欄に、**Enter** で先頭の結果に移動します。**Esc** で検索語を消すか、メニューを閉じます。[スマートフォン表示](images/explore/phone.ja.jpg)。

## 検証を再現する

リポジトリのルートでローカルサーバーを起動し、別のターミナルから下の検査を実行します。Node.js、Playwright Core、Chromeが必要です。最後のコマンドではPlaywrightに対応するWebKitを使います。

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

~~~sh
node --test explore-search.test.mjs
node research/check-header.cjs
EXPLORE_ROUTES=1 node research/check-explore.cjs
ENGINE=webkit EXPLORE_ROUTES=1 node research/check-explore.cjs
~~~

[ブラウザ検査](../research/check-explore.cjs) · [画面キャプチャ](../research/capture-explore.cjs) · [質問とデモの一覧](../explore-tasks.js) · [検索](../explore-search.js)。検査の対象は画面と操作です。検出精度には別途評価が必要です。研究用のため、実際の安全判断には使用しないでください。
