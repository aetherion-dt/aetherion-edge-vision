# 予備実験

[English](GMDCSA24-PILOT.md) · [한국어](GMDCSA24-PILOT.ko.md) · [日本語](GMDCSA24-PILOT.ja.md)

下表は演技による転倒、着座、物を拾って着座の順に瞬間／時系列の転倒判定数（総数）を示します。行は元の 23・5 FPS、下部 20% の関節除去 23 FPS、下部 20% の RGB 遮蔽後に再推論した 23・5 FPS です。GMDCSA-24 の 1 人のみで、膝をつく動作は含みません。外部評価からこの人を除外します。CAUCAFall は HTTP 403 で取得できませんでした。

平均 FPS で近似した初回表示は約 2.30 秒と 2.70 秒です。時系列では日常動作 2 件と RGB 遮蔽後の転倒で表示が消えました。転倒の保留は 135 件中 62 から 80 に増えました。拾う動画では関節除去で全 165 件が保留、RGB 遮蔽で瞬間判定が 14 件残りました。イベント適合率、再現率、開始からの遅延は未測定です。下のハッシュを確認し、`research/extract_pose.py INPUT OUTPUT` を `--mask-bottom .2` の有無で実行後、`node research/pilot.cjs POSE_JSON...` で集計します。

| 入力 | 転倒 | 着座 | 拾って 着座 |
| --- | ---: | ---: | ---: |
| 23 FPS, 元の姿勢 | 79 / 11 (135) | 2 / 0 (146) | 14 / 0 (165) |
| 5 FPS, 元の姿勢 | 17 / 3 (30) | 1 / 0 (32) | 3 / 0 (36) |
| 23 FPS, 関節除去 20% | 3 / 0 (135) | 0 / 0 (146) | 0 / 0 (165) |
| 23 FPS, RGB 遮蔽 20% | 8 / 0 (135) | 0 / 0 (146) | 14 / 0 (165) |
| 5 FPS, RGB 遮蔽 20% | 0 / 0 (30) | 0 / 0 (32) | 3 / 0 (36) |

| v2.0 path | SHA-256 |
| --- | --- |
| Subject 1/Fall/05.mp4 | `1aad4e2ee93b5498283fdc4a0478a5913dffc2ac8e2538574cd821ffb1b485f1` |
| Subject 1/ADL/13.mp4 | `406dd142be0bf973302caabf38f1109d939b5f0154ef88158b3adc5a50859d51` |
| Subject 1/ADL/15.mp4 | `2cf0d421cfd8e34280bf02afc67a4f1d1abee3cd87a23f11e69ef393fedc6fdb` |

- <https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/tree/d3edb5d8d5c1d047270c11139396796469d08fbc>
- <https://zenodo.org/records/12921216>
- <https://data.mendeley.com/datasets/7w7fccy7ky/5>
