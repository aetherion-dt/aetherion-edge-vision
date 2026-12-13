# 機器の選択とセットアップ

[English](hardware.md) · [한국어](hardware.ko.md) · [日本語](hardware.ja.md)

まずノート PC の内蔵カメラで試します。C270 は 720p/30 入力で USB-A が必要です。Tapo は機種とファームウェアの RTSP 対応を確認します。Pi 5 はストレージ、27 W 電源、冷却、Jetson は JetPack とストレージを用意します。Python 版は CPU 処理です。実測環境は Apple Silicon macOS、Python 3.12、ローカル MP4 です。

下の共通コマンドを実行し、カメラを許可して http://127.0.0.1:8765/ を開きます。終了は Ctrl+C です。0 を動画や非公開 RTSP に変更できます。認証情報はログから削除します。画面のないボードでは `ssh -L 8765:127.0.0.1:8765 USER@BOARD` を使います。失敗時は wheel 対応と権限を確認します。中央の枠に歩いて入り、腰の通過イベントを確認します。`/api/state` で 1 系統と 2 系統を比較します。転倒は録画を使います。合成レビュー JSON を学習に使うには区間注釈と被験者分割が別途必要です。

[Git](https://git-scm.com/downloads) · [uv](https://docs.astral.sh/uv/getting-started/installation/)

```sh
git clone https://github.com/aetherion-dt/aetherion-edge-vision.git
cd aetherion-edge-vision
uv venv --python 3.12
uv pip install rtmlib==0.0.16 onnxruntime==1.32.0
uv run --no-project --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py 0
```

- <https://aetherion-dt.github.io/aetherion-edge-vision/>
- <https://www.logitech.com/en-us/shop/p/c270-hd-webcam>
- <https://www.tp-link.com/kr/support/faq/4465/>
- <https://www.raspberrypi.com/products/raspberry-pi-5/>
- <https://developer.nvidia.com/blog/nvidia-jetson-orin-nano-developer-kit-gets-a-super-boost/>
- <https://git-scm.com/downloads>
- <https://docs.astral.sh/uv/getting-started/installation/>
- <https://github.com/aetherion-dt/aetherion-edge-vision.git>
