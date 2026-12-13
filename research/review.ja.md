# イベント確認とサンプリング開始位置

[English](review.md) · [한국어](review.ko.md) · [日本語](review.ja.md)

[Demo](https://aetherion-dt.github.io/aetherion-edge-vision/review.html) · [JSON](../outputs/review-check.json) · [Media](../media/SOURCES.ja.md)

キーワードで検索し、最初の候補に移動して判定を記録し、全 11 条件を出力します。20 Hz の橙色は関節の信頼度不足です。定型記録に動画や座標は含まれません。メモは現在のタブ内でのみ保持します。

既存の GMDCSA-24 被験者 1 の着座映像から RTMPose-s の関節を抽出し、転倒映像の下部 20% を黒くして再推論しました。20 Hz で転倒は 12/117、遮蔽後は 0/117（保留 57）、着座は 0/126 でした。従来の 23 FPS 予備実験とは入力が異なります。

+f は再標本化の開始位置です。遮蔽した 10 Hz では位置 0 で 2 件、1 で 0 件でした。過去最大 1.5 秒の中で round(0.4 × Hz) 回の連続観測を要求します。間隔により実効時間が変わり、不確実なフレームを飛ばす可能性があります。低速化の優位性は示せません。

次の実験では同一区間で時間規則のみの場合とローカル視覚言語モデルを追加した場合を比較します。根拠の時刻を求め、保留を認め、人が最終確認します。未使用の被験者で時間当たりの誤報、見逃し、根拠のない説明、遅延、確認時間を測ります。現在はキーワード検索と定型記録を実装し、モデルによる再確認は計画段階です。

```sh
node research/review-check.cjs
# Optional · RTMPose-s + jq
python research/extract_pose.py media/ppe.mp4 work/sit-full.json
python research/extract_pose.py media/fall.mp4 work/masked-full.json --mask-bottom .2
for clip in sit masked; do
  jq -c '[.frames|to_entries[]|[.key/20, (.value[5:]|map(map(. *10000|round/10000)))]]' work/$clip-full.json > work/$clip.json
done
```
