# Hardware and setup

[English](hardware.md) · [한국어](hardware.ko.md) · [日本語](hardware.ja.md)

Before buying a camera, [pause and resume a synthetic input](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=en) to try the model download and recovery on your device. [Camera setup and verification](camera-check.md)

## [Benchmark your device and run offline](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html)

Try **Run benchmark** on the device page. No camera or installation is needed for the online test. Each model processes three public images in a fixed order, one warm-up and 12 timed passes. Export the individual durations as JSON. P50 and P95 include transfer to the worker. They describe one stream in the browser.

![Benchmark your device and run offline](images/device-bench.png)

For offline use, install Python 3.9 or later and open the repository directory. Run the first command while online. The other commands work without internet. Open [the local demo](http://127.0.0.1:8787/) and press Ctrl+C in the terminal to stop it.

```sh
python3 offline.py prepare
python3 offline.py check
python3 offline.py serve
```

The default pair profile downloads 93 MB for home comparisons, this benchmark and vehicle monitoring. Add `--profile all` to all three commands for all 13 model files and the runtime (419 MB total). Files stay under `work/offline` and are checked against SHA-256 before serving. The archive excludes this cache. Keep the local server on loopback. External documentation and source links still need internet.

[ONNX Runtime Web 1.22.0](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) · [SHA-256](../research/ort-web.json) · [Playwright](../research/check-offline.cjs) · [Licenses](../media/SOURCES.md)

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
