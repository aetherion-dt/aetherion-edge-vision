# 1フレーム抜けると何が変わる？

[English](watch.md) · [한국어](watch.ko.md) · [日本語](watch.ja.md)

[Field desk ↗](https://vision.atrn.ai/watch.html?lang=ja)　研究用です。安全上の判断に使わないでください。

毎秒1回ずつ追跡データを抜き、エリアを動かして1秒の滞在を探せます。SigLIP 2 で4本の映像を検索したり、3種類の動作で姿勢データを隠したりできます。

![演じた姿勢と検索スコア順に並べた4本の映像](images/watch-study.ja.jpg)

**追跡。** 3回目から5回に1回、観測を除外しました。枠の中心が等速で移動すると仮定し、連続2回までの欠測を補います。廊下 G423 では欠測の前後で検出でき、対応が明確な21組がすべてつながりました。隣接フレームだけを結ぶ方法は仕組み上、欠測をまたげません。片側で見逃した人物は対象外で、同じ人が何度も含まれます。番号は映像内のみで使います。枠の底辺中央が縦帯に6回連続で入ると1秒の滞在とします。

**姿勢。** GMDCSA-24 の1人が演じた3動作を使いました。瞬間判定では体幹が60度以上傾くと候補になります。時系列ではさらに0.35秒以上の傾き、0.40秒分の有効な履歴、1.5秒以内に画面高の10%以上の腰の下降を求めます。肩か腰のスコアが0.4未満なら保留します。5 Hz で1.8秒以上2.8秒未満の姿勢を除くと、転倒候補が出なくなりました。実際の遮蔽物の影響は測っていません。

**検索。** 毎秒1枚、計40枚を文と照合し、映像ごとに最高点の場面を選びます。映像を見てから各言語4文を用意しました。ウェブでは保存したスコアを使います。任意の文は最後のコマンドで端末上で検索できます。

## YOLO26s × RT-DETRv4-S

同じ映像を0.2秒ごとに復号し、両モデルに入力します。YOLO26s は余白を加え、しきい値を0.35に設定しました。RT-DETRv4-S は正方形に伸縮し、しきい値は0.51です。どちらも640 × 640で、スコア順に IoU 0.50 以上のラベルと一対一で照合します。ラベルは一部の人物に限られ、同じ人物が繰り返し現れます。橋の映像には正解ラベルがありません。

**訂正。** 初版には同じフレーム内で座標が完全に一致する重複が57件ありました。重複を除くと G340 での A の一致数は104件から59件になりました。追跡評価では人物の対応が曖昧なラベルも除外しました。既に調べた映像の抜粋から一般的な優劣は判断できません。

| MEVA | YOLO26s | RT-DETRv4-S |
|---|---:|---:|
| G424 | 5 / 400 | 26 / 400 |
| G423 | 113 / 210 | 110 / 210 |
| G340 | 59 / 394 | 73 / 394 |

[JSON](../outputs/watch.json) · [SigLIP 2](../outputs/watch-search.json) · [Node.js](../outputs/watch-review.json) · [ONNX](detector-trial.ja.md)

```sh
node research/watch-review.cjs
python research/watch_search.py work/siglip2 "two people in the hallway"
```

[SigLIP 2 · Apache-2.0](https://huggingface.co/google/siglip2-base-patch16-224/tree/75de2d55ec2d0b4efc50b3e9ad70dba96a7b2fa2) → `work/siglip2/` · [Python 3.12](../research/detector-requirements.txt) · [Transformers 4.57.6](../research/watch_search.py)

[MEVA · Kitware Inc. / IARPA · CC BY 4.0 · Mikael Maffei / Sounds of Changes · CC BY 3.0 · GMDCSA-24 v2.0 · Alam et al. · CC BY 4.0](../media/SOURCES.ja.md)
