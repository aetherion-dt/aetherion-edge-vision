**English**　·　[한국어](ceiling-pixels.ko.md)　·　[日本語](ceiling-pixels.ja.md)

# Why did two runs at the same second give different decisions?

[**Try the bridge at 4 seconds**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=en&view=local&sample=bridge&at=4&model=ppe) · [Warehouse study and assignment rules](ceiling.md) · [Measured results](../outputs/ceiling-agreement.json) · [Comparison protocol](../research/ceiling-decode-plan.json)

1. Select **Load and run**. The browser reads a video frame, finds people, estimates their poses and looks for protective equipment. The first run includes model downloads.
2. For box 1, choose **Run with reference pixels**. This time, the browser reads a lossless PNG of the frame used in the CPU run. The page verifies the [file and decoded RGBA bytes](../outputs/ceiling-reference.json) before running the same models. This control is available only at 4 s in the public bridge excerpt.
3. Compare the two browser runs with the saved CPU decision. The three images show the same region. The rightmost panel multiplies absolute differences in each color channel by 12 for visibility. The models never see that enhanced image.

![The same worker at four seconds. The upper band gives different results for the video and the lossless input](images/ceiling/pixels.jpg)

Bridge video and derived images by Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [Source and edits](../media/SOURCES.md#focus) · [Frame extraction](../research/ceiling_reference.py)

## The observation that prompted the test

Second 4 is frame 80 of the 20 fps public excerpt, counting from zero. With YOLO11n PPE and the upper 40% rule, both the CPU run and the browser using the reference image produced a hard-hat candidate. The browser reading the video found insufficient evidence. The torso rule withheld a decision in all three runs. **Insufficient evidence does not mean the person has no hard hat.**

We saw this discrepancy before designing the comparison. We then included every public example we had inspected for this feature, with 12 video timestamps and two photographs. These examples have no verified labels and are separate from the warehouse test. We can measure agreement only. Never use these results for safety decisions.

## What happens if we hold the pixels fixed?

- **Preprocessing.** Given identical OpenCV pixels and fixed regions, the Python and JavaScript FP32 input hashes matched for all 88 tensors. We checked 28 person detection tiles, 14 full frames for pose estimation and 46 person crops.
- **CPU versus browser.** We passed those same RGBA bytes directly to the browser worker. All 46 person boxes paired with the CPU results for each model in all three configurations. The crop windows and decisions for both rules agreed. Individual floating-point values may still differ.
- **Two inputs in the same browser.** We ran the same worker again using the browser’s own decoded images. The table compares that run with the fixed-pixel run. Repeating detection can shift the crop as well as the prediction.

| Browser | Identical images / 14 | Mean absolute RGB difference / 255 | Max / 255 | Paired boxes / 46 per side | Unpaired per side | Changed crops | YOLO11n changes A / B | YOLO26s changes A / B |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Chrome · WASM | 2 | 1.607 | 24 | 45 | 1 | 15 | 1 / 0 | 2 / 2 |
| Chrome · WebGPU + WASM | 2 | 1.607 | 24 | 45 | 1 | 15 | 1 / 0 | 2 / 2 |
| Playwright WebKit · WASM | 0 | 7.540 | 44 | 44 | 2 | 18 | 3 / 2 | 3 / 3 |

A is the upper band and B uses torso direction. We took reference boxes in descending score order and matched each with the unused box with the highest IoU of at least 0.50, breaking ties by index. We counted changes between four states on matched pairs only. The states are helmet candidate, uncovered-head candidate, missing evidence and conflicting evidence. Unmatched boxes are reported separately. Box counts do not identify unique people.

The RGB mean includes all pixels and color channels across the full images, excluding alpha. At 4 s alone, the mean and maximum were 1.85 and 18 in Chrome, 8.49 and 34 in WebKit. These observations cannot isolate a specific codec or piece of hardware as the cause.

We used Chrome 159.0.8154.60 and Playwright WebKit 26.4 on one Apple M4 Pro. To verify the first video frame in WebKit, we sought ahead and then back and checked that the presented timestamp was zero. After setup checks, we ran 14 images × 2 models × 2 pixel paths × 3 configurations twice. Decoded frames and decisions repeated within each configuration. All three model sessions requested WebGPU in the GPU condition without a restart. We did not measure which device ran each operator or test Safari on another device.

## Reproduce the comparison

From the repository root, verify the public counts and rules with Python 3.12 and Node.js. This step needs neither model weights nor warehouse images.

```sh
python3 -S research/verify_ceiling.py
python3 -S research/ceiling_report.py
python3 -S -m unittest test_ceiling test_ceiling_release
node research/check-ceiling.cjs
node research/ceiling-agreement.cjs --check
```

Read the [model terms](ceiling.md) and [pinned file list](../outputs/ceiling-assets.json). Download the runtime and weights once with the commands below. Keep the server running and open `http://127.0.0.1:8848/ceiling.html?lang=en`. Local files and camera frames stay in the browser. The hosted demo fetches the runtime and models from external hosts on first use.

```sh
python3 offline.py prepare --profile ceiling
python3 offline.py check --profile ceiling
python3 offline.py serve --profile ceiling --port 8848
```

In a second terminal, use an installed copy of Chrome. The last command needs WebGPU support. The stream tests simulate delayed playback, denied permissions and disconnection without using a physical camera.

```sh
npm install --prefix work/ce-browser playwright-core@1.66.0
export NODE_PATH="$PWD/work/ce-browser/node_modules"
base=http://127.0.0.1:8848/
node research/check-ceiling.cjs "$base"
node research/check-ceiling-live.cjs "$base"
TEST_PROVIDER=gpu node research/check-ceiling-live.cjs "$base"
```

For optional WebKit checks, continue in the second terminal.

```sh
npm install --prefix work/ce-webkit playwright-core@1.59.1
node work/ce-webkit/node_modules/playwright-core/cli.js install webkit
export NODE_PATH="$PWD/work/ce-webkit/node_modules"
ENGINE=webkit node research/check-ceiling.cjs "$base"
ENGINE=webkit node research/check-ceiling-live.cjs "$base"
```

The full audit uses the Python environment and six model files in the [warehouse setup](ceiling.md). It reads only the public examples. Start with no previous results in `work/ceiling/decode` and keep local outputs private. The last command checks for exact agreement with the release. Different versions or devices may produce different outputs. The commands leave the published measurements intact.

```sh
export PYTHON="$PWD/work/ceiling/env/bin/python"
"$PYTHON" research/ceiling_examples.py
"$PYTHON" research/ceiling_reference.py
"$PYTHON" research/ceiling_pixels.py
for run in first second
do
  export NODE_PATH="$PWD/work/ce-browser/node_modules"
  node research/compare-ceiling.cjs chrome "$run" 8848
  node research/compare-ceiling.cjs gpu "$run" 8848
  export NODE_PATH="$PWD/work/ce-webkit/node_modules"
  node research/compare-ceiling.cjs webkit "$run" 8848
done
node research/ceiling-agreement.cjs --recount
```
