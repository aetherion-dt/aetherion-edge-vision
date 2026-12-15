# 映像が途切れたとき、直前の判定はどうなる？

[English](camera-check.md) · [한국어](camera-check.ko.md) · [日本語](camera-check.ja.md)

[**カメラなしで試す**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ja) · [手元の動画やカメラを使う](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=ja) · [フレーム時刻を比較する](frame-clock.ja.md)

**映像にはテストパターンを使い、AIの推論はブラウザーで実行します。** 目盛りとカラーバーは端末上で描画します。動作確認の画面を開いても、カメラの一覧は取得せず、アクセス許可も求めません。

[![入力再開後に最初の推論結果を受け取った画面。下の2段で入力と結果の更新が止まった区間を確認できます。](images/camera-check/live.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ja)

## 操作手順

1. **AIを開始**を押します。初回は実行ファイルとモデルのダウンロードにインターネット接続が必要です。AIの更新回数が数回増えるまで待ちます。
2. **入力を一時停止**を押します。映像とAIの両方で更新が止まることを確認してください。すでに処理中だった結果が届くと、破棄した応答の件数が増えることがあります。
3. **入力を再開**を押します。ボタンを押してから、再開後の最初の結果がページに反映されるまでの時間が表示されます。
4. **接続を切る**を押してから**再接続**を選びます。今度は元の映像トラックを終了し、新しいトラックを作成します。**終了して消去**を押すと入力と推論が止まり、記録が消えます。

[![ライトテーマで入力を一時停止した画面。直前の判定が消え、再開ボタンが表示されます。](images/camera-check/pause.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ja)

## 表示の見方

| 項目 | 意味 |
|---|---|
| 生成フレーム数 | 960 × 540のテストパターンを描画した回数です。目標は毎秒12回です。映像に表示される番号が数フレーム遅れることがあります。 |
| AIの更新回数 | 現在の入力に対して推論結果を反映した回数です。何も検出しなかった場合も含みます。 |
| 停止中の更新 | 一時停止中または切断中に新しい結果として受け入れた回数です。想定値は0です。 |
| 破棄した遅延応答 | 入力の変更や一時停止、結果の有効期限を過ぎたため表示しなかった応答です。 |
| 直近12秒 | 0.25秒ずつ、48マスに区切っています。新しい入力や結果が1回以上届いたマスに色が付きます。 |
| 再開から最初の結果まで | 再開・再接続後の処理待ちと推論の時間を含みます。センサーから画面までの時間や、事象発生から通知までの時間は別途測る必要があります。 |

各言語の画面は、同じ動作確認の途中で表示言語を切り替えて撮影しました。数値は端末、負荷、映像の状態によって変わります。合成映像での結果は、イベント一覧や現場映像の評価には含めません。

## 手元の映像で試すには

[モニター](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=ja)でチャンネルごとに入力とモデルを選びます。イベント画像を残したくない場合は**メタデータのみ保持・画像を破棄**を有効にします。必要に応じてカメラの使用を許可し、**AI 開始**を押します。使用許可のある映像を使い、必要な確認結果は**終了して消去**を押す前に書き出してください。

- カメラの使用が許可されていない場合はサイトの権限を確認し、カメラを選び直します。接続が切れた場合は機器をつなぎ直してから選択します。
- 対応ブラウザーでは映像トラックから最新のフレームを直接取得し、読み取り後や次のフレームへの切り替え時に解放します。プレビュー経由で更新が止まったときは、その映像が画面内に入るようにスクロールしてください。
- 入力を取得してから3.5秒を超えて届いた応答は破棄します。別ページに移動した場合やブラウザーから休止の通知を受けた場合は、入力と確認履歴を消去します。戻った後にカメラやファイルを選び直してください。
- 実機でのケーブルの抜き差し、OSのスリープや長時間の中断後の復帰は未検証です。合成映像だけでは現場での信頼性や検出精度は評価できません。

## ローカルで検証する

[機器とセットアップの手引き](hardware.ja.md)に沿ってPython、Node.js、Chrome、`playwright-core`を用意します。最初のターミナルで全モデルを準備してサーバーを起動します。次のコマンド群は別のターミナルで、プロジェクトのルートから実行します。

~~~sh
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

~~~sh
node research/check-signal.cjs http://127.0.0.1:8787/
node research/check-interruptions.cjs http://127.0.0.1:8787/
node research/check-camera-live.cjs http://127.0.0.1:8787/
~~~

- [合成入力のテスト](../research/check-signal.cjs)では実際のWASM推論、一時停止、再接続、キーボード操作、3言語の表示とカメラへのアクセスの有無を確認します。
- [障害の再現テスト](../research/check-interruptions.cjs)では仮想カメラと意図的に遅らせた模擬応答を使います。許可待ちでのキャンセル、入力の一時停止、遅れて届いた最初の応答、ファイルの解放を確認します。
- [ブラウザーの復帰テスト](../research/check-camera-live.cjs)では公開動画3本とChromeの仮想カメラ1台に対し、実際にモデルを動かします。画面外の入力を一時停止して再開します。別ページに移動してから「戻る」を押し、元のページがキャッシュから復元されたことと、映像フレームや機器の解放を確認します。メインスレッドで映像トラックを読み取れるChromeが必要です。

## 出典と利用条件

- [プロジェクトのコードと合成パターン](../LICENSE)はApache-2.0です。画面には生成した図形を使用しました。[既存の公開動画](../media/SOURCES.ja.md)にはそれぞれの利用条件が適用されます。
- [YOLO11nのモデルカードと重み](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f)はAGPL-3.0です。人物クラスには[ファイルとハッシュの一覧](../browser-models.json)の`vehicle`と同じモデルを使います。[ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/blob/v1.22.0/LICENSE)はMITです。
- ウェブ版では実行ファイルをjsDelivrから、重みをHugging Faceから取得します。ZIPに重みは含まれません。オフラインで使う場合は事前にキャッシュを準備してください。

[Canvas captureStream()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream) · [MediaStreamTrackProcessor](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrackProcessor) · [MediaStreamTrack mute](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/mute_event) · [MediaStreamTrack ended](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/ended_event) · [Page Lifecycle API](https://developer.chrome.com/docs/web-platform/page-lifecycle-api)
