# 新しい現場映像を独立評価に使う前に

[English](field-intake.md) · [한국어](field-intake.ko.md) · [日本語](field-intake.ja.md)

<!-- clocks -->
**独立評価に登録した現場映像は0本、事象が起きていないと確認した時間は0時間です。** 最初の候補調査では、ファイル全体のSHA-256は348件でした。現在は、ファイル全体の異なるSHA-256 **2,012件**、従来のSHA-1が36件、ファイル先頭部分のハッシュが3件あります。原本のほか静止画や抜粋も含むため、独立した映像の本数とは異なります。

[追加の照合一覧](field-exposure.json) · [検査コード](field_exposure.py) · [工事現場の時計を確認](../docs/clocks.ja.md)。重複を除いてファイル全体のハッシュを1,664件追加しました。FIRESENSEの映像49本、MEVAとキャンパスの元映像、IITUの11本、静止画の実験と公開画像などを含みます。過去に確認した2件はファイル全体を取得したか確定できないため、先頭部分のハッシュに限りました。[姿勢の検証](torso-plan.json)に使用した[COCOの写真296枚](torso-exclusions.json)も除外しました。写真は配布せず、ハッシュのみを掲載しています。

[S09の抜粋映像とプレビュー](../outputs/site-excerpt.json)でファイルのハッシュが2つ増えました。すでに確認したカメラのため、両ファイルと元映像を独立評価から除外します。

`history` コマンドと非公開の登録手順は拡張後の一覧で照合します。過去の候補調査は当時の数値を維持しています。以前の登録記録は固定時のコードで確認し、記録を上書きしないでください。元のアーカイブ4点と900枚の画像が手元にある場合は `python3.12 -S research/field_exposure.py --archives --coco` で照合できます。ネット接続は不要です。再エンコード、抜粋、撮影場所や登場人物の重複は別途確認が必要です。
<!-- /clocks -->

[**オフライン用フォームの準備**](../docs/annotation.ja.md) · [公開映像8本で練習](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ja) · [記録の基準](annotation-policy.json)。練習ファイルは現場の評価には使えません。オフライン版は配布されたファイルだけを端末で開き、予測を表示しません。

[![Chromeで開いた日本語のデータ一覧。異なるハッシュ値は各フォルダに544件と123件あり、共通の9件を引くと658件になります。](../docs/images/field-intake/candidates.ja.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja#field-check)

[集計方法を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja#field-check) · [集計結果](../outputs/field-candidates.json) · [既存資料の利用履歴](data-manifest.ja.md) · [収集計画](field-intake-plan.json)

## 実験室の記録は現場評価と分けて扱います

[MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1)の[カメラ映像28ファイル](indoor-sources.json)を独立評価の対象から外しました。配布データには長時間の映像、実験表、6チャンネルの物理センサー記録があり、センサーの収録単位でまとめると**33回分**になります。1回の実験が2つの映像ファイルにまたがることも、燃焼実験中に炎や煙が映らない時間帯もあります。ファイル数や候補が出たフレーム数から、実際の発生件数は求められません。

[検証計画](indoor-plan.json) · [時間区分の一覧](indoor-grid.json) · [時刻の照合コード](indoor_clock.py)

5秒ごとに区切った4,584区間のうち、19区間はセンサーの記録が不足していました。欠測はそのまま残し、両方がそろう4,565区間で比較します。評価用には毎回1日分を丸ごと取り分けます。燃焼実験と対照実験の両方があるのは2日だけです。この計画はモデルの実行前に定めました。実験室の記録は現場での検証実績には含めません。 [抜粋映像6本とプレビュー画像6枚](../outputs/indoor-media.json)も除外しました。[検証結果と限界](../docs/indoor.ja.md)をご覧ください。

## 同じファイルが両方のフォルダにある場合の数え方

生産現場のデータ第1版にあるMP4の項目を、配布元が示すSHA-256の値でまとめました。

| 集計単位 | 学習フォルダ | テストフォルダ | 重複分として引く数 | 合計 |
|---|---:|---:|---:|---:|
| ファイル項目 | 566 | 125 | 0 | 691 |
| 異なるSHA-256の値 | 544 | 123 | 9 | 658 |

32件のハッシュ値が複数の行動分類に現れました。同じ場面に複数の行動が含まれることもあります。同じファイルを開発用と評価用の両方に入れないよう、まず共通する9件を確認します。ハッシュ値が異なっても、同じ映像の再エンコード版や、同じ場所・参加者を撮影した映像の可能性があります。

掘削工事データの第2版にはRARが21件、TXTが1件あります。映像用の圧縮ファイル4件に含まれるMP4を42件調べ、技術面の条件を満たした38件から確認用に3件だけ残しました。撮影距離、人数や、同じ撮影に由来する映像の重複は未確認です。 [パケットの検査と除外基準](../docs/field-streams.ja.md) · [合成例で表示順を確認 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&archive=0&frame=4#field-streams)

[時刻の検証・原本9本、映像は非公開](../docs/source-clock.ja.md) · [**時刻を比較 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=walkway&using=avg#source-clock)　·　[間隔が延びた瞬間](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=factory4&using=avg&packet=21#source-clock)　·　[除外したタイムラプス](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&clock=park&using=avg#source-clock)

### 出典と利用条件

- Oğuzhan Önal, Emre Dandıl (2024). [Video Dataset for Safe and Unsafe Behaviours, v1](https://data.mendeley.com/datasets/xjmtb22pff/1). Mendeley Data. [10.17632/xjmtb22pff.1](https://doi.org/10.17632/xjmtb22pff.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Cheng Zhao, Weiwei Ye, Jinquan Xing, Xingyu Zhang, Jialun Niu, Huiguan Chen (2025). [A Comprehensive Image and Video Dataset for Computer Vision-Based Safety Monitoring in Foundation Pit Construction, v2](https://data.mendeley.com/datasets/xjm2czccx9/2). Mendeley Data. [10.17632/xjm2czccx9.2](https://doi.org/10.17632/xjm2czccx9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

各配布ページに記載されたライセンスです。今回追加したのは一覧から算出した集計値と検証コードです。人が写る映像については、研究利用の可否、公開条件、撤回の手続きを資料ごとに確認してください。[プロジェクトのコード](../LICENSE)と[既存のデモ映像・モデル](../media/SOURCES.ja.md)にもそれぞれ利用条件があります。

### 駐車場と廊下のデータの扱い

[駐車場の写真11枚を使った試行](../docs/parking-aerial.ja.md)では、同じ場所で撮った各撮影分の冒頭から1枚ずつ選び、開発にだけ使いました。写真も元の撮影分も独立評価用の動画本数には含めません。この場所で撮った映像はすべて評価用の分割から外します。

[CITIC-MTMC v2025-11-03_lfs](https://zenodo.org/records/17512043)については、配布記録と[作成者の説明](https://github.com/GTEC-UDC/citic-mtmc-dataset/blob/v2025-11-03_lfs/Readme.md)だけを確認しました。廊下のカメラPFとPCの仕様は1920 × 1080、最大12.5 fpsです。配布映像は固定25 fpsに変換されているため、毎秒25回の独立した観測とは扱えません。データは[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)、付属コードはMITライセンスです。企業の公開デモからは除外し、映像のダウンロードも推論も行っていません。

## 集計を再現する

リポジトリのルートでPython 3.10以上を使います。次のコマンドは公開ファイルと標準ライブラリだけでオフラインで実行できます。

~~~sh
python3 research/field_intake.py history
python3 research/field_candidates.py
python3 -m unittest -q test_field_candidates test_field_intake
~~~

配布元と再照合する場合は、次のコマンドを使います。[照合ツール](field_candidates.py)が`curl`で指定した版のフォルダ一覧とファイル一覧を取得します。動画のダウンロード先にはアクセスしません。保存済みの集計と違いがあれば上書きせずに停止します。ブラウザも集計ファイルのハッシュ値を確認してから数値を表示します。

~~~sh
python3 research/field_candidates.py --remote
~~~

## 手元の端末で現場資料を登録する

産業現場・駐車場・廊下の**それぞれで、元映像のグループを8組以上、撮影場所を3か所以上**集める計画です。各区分のうち最低1か所を評価専用とします。さらに、開発チームが未確認で、対象の事象が発生していないと判定者が確認した映像を計6時間集めます。収集目標を満たしても、性能や公開の可否は別途検証が必要です。

1. 新しい研究用コードを決めます。以下のコマンドは空の登録簿を作り、不足項目を表示します。既存のフォルダは上書きしません。

~~~sh
python3 research/field_intake.py init pilot-a
python3 research/field_intake.py preview pilot-a
~~~

2. 資料の管理者が利用許諾と撤回の手続きを確認します。`work/field/pilot-a/`内の`media/`に元映像を、`rights/`に根拠書類を置きます。各ファイル名はその内容から求めた小文字のSHA-256の64文字のみとします。拡張子やシンボリックリンクは使いません。実際の動画の確認には`ffprobe`が必要です。短辺1080画素以上、長辺1920画素以上で、映像ストリームの長さを確認できる動画が対象です。 既に使用した駐車場の原本2本と一覧画像4枚も除外します。長さの記載がないWebM・Matroskaは、[パケット検査](packet_clock.py)に合格した場合に限り、最初と最後の映像時刻の差を上限にします。コンテナが先に終わる場合はそこで区切ります。音声だけの部分や最終フレームの推定時間は加えません。タイムラプスは再生間隔が一定でも、実際の経過時間は分かりません。
3. 区間ごとに`row-template.json`の内容を`register.json`の`records`配列に追加します。コードは研究内だけで使うランダムな小文字の16進数16桁です。氏名、顔の特徴、個人識別子、元のファイルパスは記入しません。

| 項目 | 記録する内容 |
|---|---|
| `sha256`, `receipt` | 元映像と根拠書類のファイル名 |
| `scene`, `split` | `industrial`、`parking`、`corridor`のいずれかと、`development`または`reserved` |
| `purpose`, `exposure` | `sample`または`quiet`と、`seen`または`unseen`。開発者が見た映像は開発用に限ります。`quiet`には未確認で評価専用の別の撮影セッションを使います。 |
| `site`, `session`, `family`, `pools` | 場所、時刻を同期した撮影セッション、元映像と派生版のグループ、参加者が重なる可能性のある集団のコード一覧です。該当する集団をすべて記録し、各集団を片方の区分にまとめます。 |
| `inMS`, `outMS`, `sessionMS` | ファイル内の開始時刻を含み終了時刻を含まない区間です。`sessionMS`はその開始点に対応するセッション共通の時刻です。すべて0以上の整数で、単位はミリ秒です。 |
| `farView`, `multiplePeople`, `borderline` | 遠景か、複数の人物が見えるか、判断に迷うかを真偽値で記録します。遠景であることが必須です。`sample`には複数の人物が写っている必要があります。 |
| `checks` | 出典、研究利用、撤回、重複、集団の区分、時刻の整合を確認した項目に限り、対応する6項目を`true`にします。 |

4. [登録簿の検査](field_intake.py)を行います。空の登録簿は確定できません。一部しか集まっていなくても`freeze`は実行できるので、`belowTarget`も確認してください。

~~~sh
python3 research/field_intake.py preview pilot-a
python3 research/field_intake.py freeze pilot-a
python3 research/field_intake.py verify pilot-a
~~~

`freeze.json`には登録内容のハッシュ値、計画、検査コードの情報と判定の割り当てが残ります。`verify`で再計算します。既知のファイル全体と先頭部分のハッシュ値、申告した集団の分離、ファイル内の時間範囲と重複を確認します。例えば、同じ撮影セッションで2台のカメラが0～10秒と6～14秒を記録していれば、計上する時間は14秒です。`proposedQuietMS`は判定前の合計です。

## モデルの予測を見ずに独立して判定する

全区間を1人が判定します。場面・用途区分・目的の組み合わせごとに20%を端数切り上げで抽出し、判断に迷った区間も加えて別の1人が独立して判定します。モデルの予測と相手の判定結果を見せず、それぞれが判定を終えた後に管理者が`reviews.json`にまとめます。

- `primary`と、必要な場合は`second`に、一時的な判定者コード`reviewer`、予測を見なかったことの確認`blinded`、対象事象なし`eventFree`、判断の難しさ`borderline`を記入します。`labels`は判定者情報を除いた共通形式の注釈ファイルのSHA-256です。最初の判定で新たに迷いが生じた場合も2人目の判定が必要です。
- 注釈のハッシュ値または事象の有無が異なる場合は、元の判定を両方残します。`resolution`に最終的な`labels`と`eventFree`、調整理由を記した文書のSHA-256である`reason`を保存します。事象なしと想定した区間に対象事象があれば登録を見直します。
- 判定がすべて終わってから次のコマンドを実行します。

~~~sh
python3 research/field_intake.py finalize pilot-a
python3 research/field_intake.py audit pilot-a
~~~

`finalize`は`final.json`を一度だけ作成します。`audit`は登録内容と判定記録の変更を検査します。`exactLabelAgreement`は調整前に2人の注釈ハッシュ値と事象の有無がともに一致した**件数**です。`reviewedQuietMS`は確認を終えた時間を示します。

この検査だけでは同意の有無、判定者の独立性、よく似た映像の重複や注釈の正確さを保証できません。評価前にモデル、重み、コード、しきい値、採点規則を別途固定してください。`work/`と判定資料は非公開で保管します。ローカルのデモには`quickstart.py`を使い、リポジトリ全体をファイルサーバーで公開しないでください。

<!-- scene-audit -->
[どの場面から確認するか](scene-audit.ja.md) · [画面で絞り込む](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0#source-audit)
<!-- /scene-audit -->

<!-- construction-labels -->
[人物を囲む小さな枠が2つ以上ある画像は何枚か](site-labels.ja.md) · [境界条件を切り替える](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ja&place=both&campus=all&limited=0&edge=strict#source-audit)
<!-- /construction-labels -->
