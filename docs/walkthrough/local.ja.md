# ローカル実行、検証、配布ファイルの作成

[English](local.md) · [한국어](local.ko.md) · **日本語**

[← プロジェクト概要](../../README.ja.md)　·　[デモを探す ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)　·　デモガイド 7 / 7

研究用に公開した例です。実際の安全判断には使用しないでください。コマンドはリポジトリのルートで実行します。

## ローカルで実行する

リポジトリを取得し、ルートで以下のコマンドを実行します。Python 3.9以上が必要です。公開デモのバージョンが異なる場合も、下のローカルリンクで手元のコードの動作を確認できます。

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[フレーム番号112](http://127.0.0.1:8787/evidence.html?frame=112&lang=ja) · [再現率と誤検出](http://127.0.0.1:8787/evidence.html?lang=ja#holdout) · [JPEG再圧縮](http://127.0.0.1:8787/evidence.html?lang=ja&condition=jpeg#quality)

- **オフラインで使う**　[機材とセットアップ](../hardware.ja.md)を参考に、利用するプロファイルのファイルをあらかじめダウンロードし、キャッシュを検証します。
- **RT-DETRv4-Sを動かす**　通常版では研究の集計結果を表示します。実際に推論するには[実験手順](../detector-trial.ja.md)に従い、公式チェックポイントを変換して `study` プロファイルを起動してください。外部モデルの重みはリポジトリに含まれません。
- **検証する**　`python3 -m unittest test_home test_detector_evidence test_offline` と `python3 research/render_guide.py --check` で正解枠、集計値、配信対象とグラフを確認できます。[ブラウザーテスト](../../research/check-evidence.cjs) · [撮影用スクリプト](../../research/capture-guide.cjs)
- **検証用ZIPを作る**　Python 3.10以上で `python3 research/package_demo.py --check` を実行し、ファイルと文書内のリンクを確認します。`--check` を外すと、デモと[公開済みの測定記録](../../data/browser-timing-v1/README.ja.md)を含むZIPが `work/release/` に作成されます。展開後に `python3 research/verify_browser_timing.py` を実行すると、集計を再現できます。非公開の資料やモデルの重みは含みません。

[動作と転倒区間の分析](../pose-actions.ja.md)にはPython 3.12、NumPy、Nodeを使います。`python -m unittest test_action_study test_alert_study test_cadence` でオフライン検査を実行し、`python3 research/render_fall_brief.py` で概要ページを再生成できます。[PDFと共有用プレビュー](../../research/print-fall-brief.cjs)、[ブラウザー画面の取得](../../research/capture-studies.cjs)にはChromeと `playwright-core` が必要です。

## プライバシーと利用条件

比較画面では画像を端末内で処理し、サーバーへの映像送信や録画は行いません。音声も取得しません。タブが非表示になるとカメラを停止します。監視画面ではイベント画像をメモリ上に最大40枚保持します。メタデータだけを残す設定に切り替えると、保存済みの画像も消去します。利用許可のある映像を使ってください。合成映像は明示し、独立した現場の観測には数えません。

- [コードと独自のグラフ · Apache-2.0](../../LICENSE) · [映像の出典・利用条件・変更点](../../media/SOURCES.ja.md) · [ブラウザーモデルの出典とハッシュ](../../browser-models.json)。外部の映像とモデルの重みにはそれぞれの利用条件が適用されます。
- [データ一覧](../../research/data-manifest.ja.md) · [被験者ごとの分割とイベント評価](../../research/validation-protocol.ja.md) · [転倒の予備実験](../../outputs/GMDCSA24-PILOT.ja.md) · [実験ノート全文](../notebook.ja.md)

---

[← 入力条件を変えて検出器を比べる](detectors.ja.md)　·　[デモを探す ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ja)
