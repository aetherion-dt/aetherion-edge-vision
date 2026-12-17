[English](annotation.md)　·　[한국어](annotation.ko.md)　·　**日本語**

# 事象の始まりをどこに置きますか

[**予測を見ずに記録する ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=site)　·　[駐車場の火災を2.80秒から見る](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=windsor&tick=56&reveal=1#anWorkspace)　·　[ヘルメットの検出を比べる](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=paver&tick=8&reveal=1#anLesson)　·　[現場映像の登録](../research/field-intake.ja.md)

道路の舗装作業を映した映像を0.40秒で止め、画面の右にいる作業員に注目してください。一方のモデルはヘルメットの位置に **17 × 17ピクセル** の枠を付けました。もう一方には信号がありません。拡大する前の映像から着用の有無を判別できるでしょうか。

[![駐車場の火災をChromeで表示した画面。同じ範囲を拡大し、炎を囲む二つの枠を見比べられます。Marius Nilsen、CC BY 3.0。](images/annotation/scene.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=windsor&tick=56&reveal=1#anWorkspace)

## ブラウザで試す

1. 場面を選んで一時停止します。時間軸にフォーカスを移し、矢印キーで1コマずつ進めて開始点と終了点を指定します。終了点として選んだコマも区間に含みます。最初のコマですでに始まっていた場合や、最後のコマでも続いていた場合は該当する欄にチェックを入れます。
2. 画面内に同じ種類の対象が一つでも見える間は、一つの区間として記録します。異なる種類の区間は重なっても構いません。頭部が見えにくい場合や煙かどうか判断できない場合は、判別が難しいと記録します。完全に隠れたものを確認済みにはできません。
3. 必要に応じて **高さを測る** を選んで上端から下端までドラッグするか、そのコマで高さを整数で入力します。拡大しても元映像のピクセル数で測ります。測定結果として残すのは高さと時刻だけで、位置の座標は保存しません。
4. **区間を追加** し、一覧の下にあるボタンでAIの信号と比較します。記録するものがなければ該当なしと明記します。AIの信号を先に見る場合はモデルの出力だけを確認できます。練習の記録は現場評価には使えません。

[![舗装作業の映像でヘルメットを検出した回数。40回の観測でそれぞれ8回と0回でした。](images/annotation/compare.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=paver&tick=8&reveal=1#anLesson)

## 数値の読み方

各欄には **開発ですでに使った** 映像ごとに、信号が出た回数と観測の総数を示しています。スコアが0.25以上の候補から、種類ごとに最もスコアの高い枠を一つ残します。スコアは正解の確率を表すようには調整されていません。二つの枠がそれぞれ別の対象を囲む場合もあります。同じ画面にヘルメットを着用した人と頭部が露出した人がいる場合もあり、ヘルメットの信号が出ないだけでは未着用とは判断できません。

| 場面 | 対象と比較の順序 | 信号が出た回数 | 元映像の提供者とライセンス |
|---|---|---|---|
| [駐車場の火災](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=windsor&reveal=1) | 炎 · 炎 640 / 炎・煙 320 | 37/40 · 38/40 | [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · CC BY 3.0 |
| [駐車場](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=parking&reveal=1) | 車両 · YOLO11n / YOLO26n | 30/30 · 30/30 | [Supercircuits](https://commons.wikimedia.org/wiki/File:BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm) · Public domain |
| [道路の舗装](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=paver&reveal=1) | ヘルメット着用 · YOLO11n PPE / YOLO26s PPE | 8/40 · 0/40 | [Alexis Jazz](https://commons.wikimedia.org/wiki/File:Las_Vegas,_Nevada_-_Paving_the_road_with_asphalt,_Weiler_E2850B.webm) · CC BY 4.0 |
| [線路工事](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=railcrew&reveal=1) | ヘルメット着用 · 同じ順序 | 2/40 · 0/40 | [ŠJů, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Bubene%C4%8D,_zast%C3%A1vka_Praha-Podbaba,_kolejov%C3%BD_je%C5%99%C3%A1b_EDK_750.webm) · CC BY 4.0 |
| [倉庫の煙](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=warehouse&reveal=1) | 煙 · 炎・煙 320のみ対応 | 40/40 | [Huangdan2060](https://commons.wikimedia.org/wiki/File:Smoke_from_a_warehouse_fire_in_Changsha,_Hunan,_China_2021060501.webm) · CC BY 3.0 |
| [転倒の演技](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=forward&reveal=1) | 一時点の姿勢 / 姿勢の時系列 | 17/33 · 17/33 | [Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo, Ibrahim A. Hameed](https://zenodo.org/records/12921216) · CC BY 4.0 |
| [作業員](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=site&reveal=1) | 頭部の露出 · YOLO11n PPE / YOLO26s PPE | 11/27 · 1/27 | [Akum20](https://commons.wikimedia.org/wiki/File:Men_at_work_in_building_site.webm) · CC0 |
| [道路の車両](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=berlin&reveal=1) | 車両 · YOLO11n / YOLO26n | 40/40 · 40/40 | [LarsMueller](https://commons.wikimedia.org/wiki/File:Berlin_Bundesautobahn_100_2026-03-25_mov03.webm) · CC0 |

転倒は演技です。同じ姿勢データに二つの規則を適用した[過去の判定記録](../outputs/alert-playback.json)から、遮蔽やコマ落ちを加えていない5 Hzの条件を使います。灰色の斜線はモデルが判定を保留した時点、または人が判別できなかった区間です。身体の下降が終わっても姿勢の信号が続く場合があります。接触した時点と床に倒れていた時間は、確認できる場合に別途記録します。

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja&clip=paver&tick=8&reveal=1#anWorkspace"><img src="images/annotation/phone.ja.jpg" width="316" alt="スマートフォン幅のChromeで道路の舗装作業を0.40秒で止めて4倍表示した画面。Alexis Jazz、CC BY 4.0。"></a>

公開ページは、選択した映像、公開サムネイル、[計算済みの信号](../outputs/practice-signals.json)を読み込み、端末上で区間を対応付けます。**このページでリアルタイム推論は行いません。** モデルを実行するには[ブラウザで推論するページ](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ja&sample=bridge&at=9&slot=1)を開いてください。練習ページに非公開の映像を読み込む機能はありません。

### 比較表の見方

抜粋映像は毎秒20コマです。4コマごとに観測し、各標本を200 ms分、末尾では映像が終わるまで表示します。標本時刻のボタンで該当のコマに戻れます。標本の間に点線で示すのは最大150 ms前の位置です。二つの拡大図は同じ領域を切り出したもので、表示倍率を変えても再推論は行いません。

- 棒は観測値をそのまま示します。比較の際は300 ms以内の空白を挟む信号を一つにまとめます。二つの区間の和集合に対する共通部分の割合が0.30以上の組を、一対一で対応付けます。まず組の数が最多になるようにし、次に重なりの割合の合計が最大となる組み合わせを選びます。
- 各組について、信号の開始時刻から自分で記録した開始時刻を引き、その中央値を示します。負の値は信号が先に始まったことを表します。計算や伝送の所要時間は含めません。組がなければ時刻の差も表示しません。
- 選択した種類に判別の難しい区間や映像の外まで続く区間がある場合、または再確認が必要と記録した場合は数値の表示を保留します。その種類の記録がなければ、該当なしと明記した場合に限り比較します。**自分で入力した練習記録との比較です。実際の安全判断、緊急通報、個人の勤務評価には使用しないでください。**

## 非公開映像を独立に確認する手順

[照合して確定した登録簿](../research/field-intake.ja.md)を使います。外部と同期しない専用の作業場所でコミットを固定し、セキュリティ更新を適用したPythonとFFmpegを使ってください。フォームが表示するのは指定区間だけですが、別のプレーヤーでファイルを開くことまでは制限できません。**映像全体の閲覧権限を持つ人**だけが作業してください。非公開資料を公開デモ、Issue、公開リポジトリに送らないでください。

以下の `example` は研究用コード、`1` は登録簿の1行目を指します。独立した二人の担当者に、この研究でのみ使う別々のランダムな16桁の小文字の16進コードを割り当て、`REVIEWER_A` と `REVIEWER_B` に設定します。対応表は管理者だけが保管し、同じ台帳を複数人で同時に変更しないでください。

```sh
python3 research/blind_review.py status example
python3 research/blind_review.py assign example 1 primary "$REVIEWER_A"
python3 research/blind_review.py assign example 1 second "$REVIEWER_B"
python3 research/blind_review.py status example
```

- 各担当者には `work/field/example/blind/forms/` にある本人用のHTMLと照合済みの元映像だけを、承認された非公開の経路で渡します。HTMLファイルをディスクから直接開いてください。サーバーは不要で、モデルや他の担当者の回答は含まれていません。元映像は8 MiBずつ照合し、無音で再生します。Web Cryptoとビデオフレームのコールバックに対応したブラウザが必要です。コーデックや表示時刻、画面の向きを確認できない場合は、原本を保管して個別に点検します。
- [記録の基準](../research/annotation-policy.json)に従い、元映像の表示時刻をミリ秒で使います。区間は開始時刻を含み、終了時刻を含みません。高さは区間内の一つのコマで測ります。保護具は頭部、動作は身体の見えている部分、それ以外は対象の見える範囲を測り、不確かな場合は空欄にします。
- 全区間を独立して確認した旨を記入し、JSONを発行時の名前のまま `blind/returns/` に保管します。回答には映像も自由記述も含まれません。許諾の有無、予測を伏せたかどうか、担当者の独立性は管理者が別途確認します。
- `status` で残りの作業を確認します。曖昧な事例はすべて、また各層で事前に選んだ標本も二人目の独立した確認が必要です。二つの記録が異なる場合は第三者のコードに `resolution` を割り当て、理由を `blind/notes/<ticket>.txt` に非公開で記録します。元のフォームと二つの回答を保管してください。集計記録には理由のハッシュだけが入ります。

```sh
python3 research/blind_review.py assemble example
python3 research/blind_review.py assemble example --install
python3 research/field_intake.py finalize example
python3 research/blind_review.py audit example
```

最初のコマンドはファイルを変更せずに点検します。取り込み時には空の原本をバックアップし、未編集のフォームだけに書き込みます。最後の監査で台帳から記録を再構成します。フォームの改変、回答の取り違え、同じ担当者による複数の役割の兼任、練習ファイルの混入、未解決の相違があれば完了できません。最終判断が曖昧なままの時間を事象のない時間には含めません。

## 再現と動作確認

Python 3.12とlibx264対応のFFmpegを使います。ブラウザ試験にはNode、`playwright-core`、互換性のあるシステムのChromeとWebKitが必要です。二つ目のコマンド群は別のターミナルで実行します。キャプチャ先の名前を指定すると `work/` の下に新しいフォルダーが作られます。回答を入力していない公開場面だけを撮影します。

```sh
python3 -m unittest test_annotation
node research/check-intervals.cjs
python3 quickstart.py --no-open --port 8787
```

```sh
node research/check-annotation.cjs http://127.0.0.1:8787/ annotation-shots
ENGINE=webkit node research/check-annotation.cjs http://127.0.0.1:8787/
```

CPUで再計算する場合は、まず6種類の重みの利用条件を確認してください。使用した環境はNumPy 2.2.6、OpenCV 4.12.0、ONNX Runtime 1.32.0です。最初のコマンドでバージョンを固定したファイルを取得します。生成処理はオフラインで動作し、既存の姿勢の判定記録を再利用します。出力には新しいファイル名を指定してください。実行環境やデコーダーによって数値が変わることがあります。

```sh
python3 - <<'PY'
from research.compare_data import download, CACHE
import json
from pathlib import Path
pins = json.loads(Path("browser-models.json").read_bytes())
for key in ["fire", "smoke", "vehicle", "newcar", "ppe", "newppe"]:
    url, digest = pins[key]
    download("https://huggingface.co/"+url, CACHE/(key+".onnx"), digest)
PY
python3 research/practice_signals.py work/practice-local.json
cmp work/practice-local.json outputs/practice-signals.json
```

Mac 1台のChrome 159とWebKit 26.4で、コマ間隔の変わる合成試験映像を使いました。最初と最後のコマの途中で区間が切れる条件を含め、各ブラウザで56回フレーム番号を照合しました。別の試験では、区間の組み合わせ7,921通りについて、すべての対応付けを試した結果と一致しました。ソフトウェアと時刻の扱いを確かめた試験です。新たな現場での独立評価は含みません。

## 出典と公開範囲

[抜粋映像の一覧](../media/provenance.json)に、切り出し、サイズ変更、消音、再エンコードを記録しています。掲載画像は拡大表示、枠、時間軸を含む実際のChromeの画面です。駐車場の火災はMarius Nilsenによる[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)、舗装作業はAlexis Jazzによる[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)の映像です。再利用時には提供者の表記と変更内容を残してください。[CC0](https://creativecommons.org/publicdomain/zero/1.0/)とパブリックドメインは表で区別しています。

[プロジェクトのコード · Apache-2.0](../LICENSE) · [映像とモデルの利用条件](../media/SOURCES.ja.md) · [重みのバージョンとハッシュ](../browser-models.json) · [信号の生成](../research/practice_signals.py) · [オフラインのフォーム](../research/blind_review.py)

保護具と車両のモデルカードにはAGPL-3.0、炎と煙のモデルカードにはMITと記載されています。学習資料の来歴と基盤モデルの利用条件は個別に確認してください。今回の公開物に検出器の重みは含まれません。
