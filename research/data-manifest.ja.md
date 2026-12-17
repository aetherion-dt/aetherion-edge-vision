# 公開映像の出典と評価履歴

[English](data-manifest.md) · [한국어](data-manifest.ko.md) · [日本語](data-manifest.ja.md)

[集計方法を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja#field-check) · [登録・分割・独立した判定の手順](field-intake.ja.md)


**2026年12月17日 · 開発用の追加資料。** [ヘルメットの拡大比較](../docs/focus.ja.md)に橋の工事映像12秒と写真2枚を追加しました。従来のカタログと合わせて、映像は41本、元の記録は37本、関連グループは31組です。写真2枚と選定時に確認した別の原本4件も独立評価から外しました。新規に評価に登録した映像はありません。

[SHA-256](../media/focus-sources.json) · [3点の出典と利用条件](../media/SOURCES.ja.md#focus) · [JSON](../outputs/field-candidates.json)

以下は従来のカタログを集計した時点の記録です。

**2026年12月16日 · 開発用の写真。** Alexandros Vasileiadis、Antonis Savva、Christos Kyrkouによる[Aerial Dataset for Car and Person Detection v1](https://zenodo.org/records/21216709)から、11の撮影分の最初のJPEGを1枚ずつ選びました。原資料のライセンスは[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)です。[駐車場の写真11枚を使った試行](../docs/parking-aerial.ja.md)では、フレーム番号、ハッシュ値、件数、比較結果を公開します。40本の映像ライブラリに動画の追加はありません。アノテーションのアーカイブと写真11枚は手元の端末だけに保存します。[SHA-256](../outputs/aerial-inputs.json) · [DOI](https://doi.org/10.5281/zenodo.21216709)

2026年12月15日確認 · [クリップごとの記録](../media/provenance.json) · [著作者と利用条件](../media/SOURCES.ja.md) · [評価手順](validation-protocol.ja.md)

**公開中の40本はすべて内容を確認済みです。** デモや再現実験に使い、未知の現場での性能を測る新たな評価からは除外します。[ライブラリ](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja)では各クリップの出典と関連映像をたどれます。

| 項目 | 確認した範囲 |
|---|---|
| 再生用ファイル | 合計312.55秒。960×540、20 fps、音声なしのH.264です。MP4とプレビュー各40点のSHA-256を記録しました。 |
| 元ファイル36本 | Wikimedia Commonsが29本、GMDCSA-24が6本、ZenodoのUHDデータセットが1本です。同じ映像から複数の区間を切り出した例や、2本を並べて合成した例があります。 |
| 関連する映像をまとめた30グループ | 同じ元ファイル、撮影場所、データセット上の参加者、合成元のいずれかでつながる映像をまとめました。元ファイル10本は場所を特定していません。グループ数から独立した現場数は判断できません。 |
| 原本との照合 | 35本は全体を照合しました。`works` は[原本](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm)の全298,529,662バイトのうち先頭30,000,001バイトを、配信元の同じ範囲と比較しました。`verifiedSHA256` の対象は `verifiedBytes` に示した範囲です。 |

追加した4本の利用条件は[遠景映像の出典](../media/SOURCES.ja.md#distance)にまとめました。空港の移動撮影と駐車場の空撮は、固定カメラと視点が異なります。検出が難しくなる条件を調べるための映像です。SigLIPによる場面検索は、当初選んだ16本が対象です。

例えば `deck` と `platform` は同じ映像の別の区間です。同じ工事現場の `works`、`rig`、`crane` もこのグループに含めました。`roof` と `facade`、`crowd` と `crossing` も、それぞれ元ファイルが共通です。`paired` は同じ参加者が転倒と物を拾う動作を実演した映像を左右に並べた**合成映像**です。

[![工事現場の映像5本のうち、同じ元ファイルからの抜粋2本と同じ現場の別の映像3本を示す画面](../docs/images/cadence/origins.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=ja)

ブラウザーの実際の画面です。サムネイルにはAcabashiが撮影した4本の映像からフレームを抜き出し、縮小して使用しています。画面のライセンスは [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)です。 [デモで開く](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=ja) · Acabashi [13](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_13.webm) · [19](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [21](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_21.webm) · [92](https://commons.wikimedia.org/wiki/File:Building_construction_crane_Moira_Close_Broadwater_Farm_Haringey_2025_92.webm)

## データセットの版と公開範囲

- [CAUCAFall v5](https://data.mendeley.com/datasets/7w7fccy7ky/5) · 2025年3月18日 · [DOI](https://doi.org/10.17632/7w7fccy7ky.5) · Eraso ほか · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。参加者10人が5種類の転倒と5種類の日常動作を実演しました。提供元による撮影条件は1080×960、23 fpsです。[AVI 100本の一覧](cauca5.json)にあるファイル名、参加者、動作、配布URL、ハッシュをMendeleyの第5版と照合しました。[過去の外部評価](../outputs/temporal-trial.json)で使用しましたが、映像は同梱していません。
- [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · 2024年7月26日 · [DOI](https://doi.org/10.5281/zenodo.12921216) · Alam ほか。データの配布元には [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)、リポジトリの [LICENSE](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/LICENSE) にはMITと記載されています。映像にはデータ配布元の条件を適用します。[対象バージョン](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/tree/d3edb5d8d5c1d047270c11139396796469d08fbc)のCSV 8件と[ファイル一覧](../outputs/catalogue.json)を照合した結果、日常動作81本、転倒79本でした。[論文の表22](https://pmc.ncbi.nlm.nih.gov/articles/PMC11416611/)によると、参加者2と3は同じ部屋で撮影しています。原本の仕様にはばらつきがあり、`backward` は640×480、平均約14.95 fpsです。
- [GMDCSA-24 v2.1](https://zenodo.org/records/13354453) · 2024年8月21日 · Alam ほか · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。[両版](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/compare/d3edb5d8d5c1d047270c11139396796469d08fbc...5abac7693229900cf80f722e878fbb119211fc1c)で動画160本のパスと Git のファイルハッシュがすべて一致しました。変更は README と8件の CSV で、`Classes` 列に動作ごとの時間帯が加わりました。クリップの分類には引き続き v2.0 のラベルを使い、[イベント評価](alert-plan.json)に限って v2.1 の時刻を使います。両版を独立した評価データとして数えることはできません。
- GMDCSA-24から切り出した `fall`、`pickup`、`ppe`（座る動作の対照例）、`forward`、`backward`、`seated` の6本に合成映像1本を加えた計7本を公開しています。データセット全体や外部検出器の重みは同梱していません。
- [検証画面の6本](alert-playback-plan.json)はいずれも公開済みの40本に含まれます。`pickup` では、床に手を伸ばした後、椅子に座ります。v2.1 の注釈は歩行と着座のため、転倒を含まない対照例としてのみ扱います。`seated` の転倒には明確な開始・終了時刻がないため、区間の採点から除きます。[骨格図と各時点の判定](../outputs/alert-playback.json)は配布映像を再解析して作成しました。別途行った126本の解析には、元の映像から取得済みの姿勢を使用しています。

## 学習履歴を確認する理由

| 姿勢の時系列モデル | 学習用 | 当時の評価用 |
|---|---|---|
| [TCN 16](../outputs/locked.json) | 参加者1の16本 | 参加者2〜4の24本 |
| [TCN 48](../expanded-report.json) | 参加者1〜3の48本 | 参加者4の24本 |

それぞれの実験内では、学習用と評価用で参加者、撮影した部屋、元ファイルの重複はありません。一方、最初の評価に使った16本を次のモデルの学習に使いました。両方の評価に含まれる映像も8本あるため、評価件数を単純に足すと二重に数えることになります。

`fall` の原本は両モデルの学習と `paired` の合成に使いました。処理時間の測定に使う `forward` と `backward` には、TCN 48の学習映像と同じ参加者が別の場面で登場します。この実験で測るのはスコアの更新頻度です。参加者の区別には公開データのラベルを使い、顔や体の特徴による照合は行いません。

## 再利用と検証

[プロジェクトのコード](../LICENSE)はApache-2.0です。同梱した [TCN 16](../gap-head.json) と [TCN 48](../expanded-head.json) の係数にはCC BY 4.0と明記しています。[外部モデル](../browser-models.json)は個別の条件を確認してください。映像を再利用する際は原著作者と、切り出し、消音、サイズ変更、合成、表示の重ね合わせなどの変更点を明示してください。[継承](https://creativecommons.org/licenses/by-sa/4.0/)の条件がある場合は該当する版に従ってください。パブリックドメインの表記は配布元の説明に基づきます。本人の同意、プライバシー、利用地域での扱いは別途確認が必要です。

~~~sh
python3 research/media_audit.py
python3 -m unittest test_media_audit
python3 research/media_audit.py --remote --cauca
~~~

最初の2つのコマンドはオフラインで実行できます。最後のコマンドはcurlで公開メタデータとCSVのみを取得して照合します。手元にある原本は `<origin-key>.src` という名前で保存し、`--originals` にフォルダーを指定すると検証できます。個人の映像やカメラの識別子を公開用の一覧に含めないでください。

<!-- scene-audit -->
[どの場面から確認するか](scene-audit.ja.md) · [画面で絞り込む](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0#source-audit)
<!-- /scene-audit -->

<!-- construction-labels -->
[人物を囲む小さな枠が2つ以上ある画像は何枚か](site-labels.ja.md) · [境界条件を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=strict#source-audit)
<!-- /construction-labels -->

<!-- field-pair -->
## 2台のカメラと作業現場の9シーン

資料の一覧と注釈を調べた後、先に選んだ作業現場の画像9枚と構内のカメラ2台を個別に評価しました。選定済みの一覧は変更していません。探索用の資料は独立した現場評価や事象がない時間の集計に含めていません。

[画像の分割は2台のカメラで同じように効くか](../docs/two-views.ja.md) · [作業現場の9シーンで見る人物検出とヘルメットの検出](../docs/site-trial.ja.md) · [出典と変更点](../media/SOURCES.ja.md#field-pair-credits)
<!-- /field-pair -->

<!-- one-second -->
## 1秒間の追跡実験

シナリオ2から縮小・圧縮した既存の写真だけを再利用します。音声や追加の画像は含みません。今回公開する結果は集計が中心です。コードと重みの利用条件はそれぞれ別に確認してください。

[実験方法と集計を見る](../docs/one-second.ja.md) · [出典と重み](../media/SOURCES.ja.md#field-pair-credits)
<!-- /one-second -->

<!-- tracker-start -->
## 6方式の比較結果

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

シナリオ2の2台のカメラは同じ演出場面を撮影しています。ToCaDa 2.0.0から作成した集計はCC BY 4.0で公開します。プロジェクトのコードと別途導入するRoboflow Trackers 2.7.1はそれぞれApache-2.0です。検出器の重みには配布元ごとの条件が適用され、公開アーカイブに重みは含まれません。

2つのJSONファイルには同じ件数を異なる順序で収録しています。カメラ2台 × 検出モデル3種 × 分割3種 × 観測間隔5通り × 追跡器6種 × 開始条件2通りです。各カメラの14区間を掛けると15,120行です。検算にはモデル配布サーバーへのアクセスは不要です。

[実験方法と対照条件](../docs/tracker-start.ja.md) · [追跡実験前に公開した計画 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)
<!-- /tracker-start -->

<!-- prior-history -->
## 直前の観測を比較した共通13区間

[結果と再現手順](../docs/prior-history.ja.md) · [測定前に公開した実験計画 · 7727a3f](https://github.com/aetherion-dt/aetherion-edge-vision/blob/7727a3ff153003a6a460c999864778125b45c065/research/prefix-plan.json)

ToCaDa 2.0.0のシナリオ2で、F2C17とF2C24の181～193秒に始まる1秒間の区間を使いました。180秒からの区間には直前の1秒分がないため、全条件で除外しました。注釈の組はそれぞれ29組と27組です。開始条件5通りの集計35,100行を追加しました。元の映像、座標、個人の経路、重みを新たに配布していません。

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache-2.0](../LICENSE) · [trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) · [SOURCES](../media/SOURCES.ja.md#field-pair-credits)
<!-- /prior-history -->
