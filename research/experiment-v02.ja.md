# 姿勢推定の実験記録

[English](experiment-v02.md) · [한국어](experiment-v02.ko.md) · [日本語](experiment-v02.ja.md)

着座、膝つき、拾う動作の転倒誤報が過去情報で減るかを保留閾値別に調べます。rtmlib 0.0.16 と ONNX Runtime 1.32.0 で RTMPose-s と YOLOX-tiny は同じ静止画 6 枚すべてから COCO-17 を 1 人分抽出しました。動作確認のみです。PyTorch 2.15.0 の MLP と左パディングの拡張 TCN は前処理を共有し、5 FPS では最後の観測を 10 Hz 入力で保持します。未来を変更しても過去の出力は変わりませんでした。

CAUCAFall で閾値を固定し、関節欠損と RGB 遮蔽を分けて共通クラスを比較します。現在は同一クラスの tIoU 0.3 以上を降順で対応させ、保留で区切ります。最大マッチングと被験者単位のブートストラップは今後の課題です。重みは別途取得し下記ハッシュを照合します。

| ONNX | SHA-256 |
| --- | --- |
| RTMPose-s | `9aeb635b83f86aea45cf45d85798f7eba1a162de8e0d721c44e54fe5eebaf47d` |
| YOLOX-tiny HumanArt | `ceb11c07298f95c50d7c5abeb906d03340c85f23aa79e3e66966e7fb6c307250` |


- <https://github.com/Tau-J/rtmlib>
- <https://arxiv.org/abs/2611.19156>
- <https://dsch.ai/omnifall/>
- <https://arxiv.org/abs/2609.08038>
