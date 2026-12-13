# Hardware and setup

[English](hardware.md) · [한국어](hardware.ko.md) · [日本語](hardware.ja.md)

Start with [Browser AI](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html) on a laptop. For 720p/30 input, check the C270 USB-A connector. Verify Tapo model and firmware support for RTSP before buying. Budget for storage, a 27 W supply and cooling for Pi 5. Jetson requires JetPack and storage. The current Python path uses CPU. Only Apple Silicon macOS with Python 3.12 and local MP4 was tested.

Run the shared setup commands below. Allow camera access, open http://127.0.0.1:8765/ and stop with Ctrl+C. Replace 0 with a file or private RTSP stream. Keep credentials out of logs. For a headless board use `ssh -L 8765:127.0.0.1:8765 USER@BOARD`. Check wheel support and permissions if setup fails. Walk into the central rectangle and check the hip crossing event. Compare one and two channels via `/api/state`. Use recordings for falls. Synthetic review JSON needs separate event intervals and subject splits for training.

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
