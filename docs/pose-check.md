# Can a pose be stable and still be wrong?

**English** · [한국어](pose-check.ko.md) · [日本語](pose-check.ja.md)

[Move the divider](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&detail=1&lang=en)　·　[See all three](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&layout=trio&detail=1&lang=en)　·　[See the counts](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=labels&lang=en)　·　[Use video](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&clip=hall&lang=en)

> **Research release. Do not use it for safety decisions or emergency alerts.**

[Try the same photo with two canvas settings](pixels.md)

**Watch the last traveler by the doors.** Move the divider slowly across one shoulder. Change the model on either side. To compare all three, choose **Side by side**. The 2.5× magnifier changes only what you see. **Center crop** in the run settings changes the pixels the models see.

<picture>
  <source media="(max-width: 640px)" srcset="images/pose-check/phone.jpg">
  <img src="images/pose-check/live.jpg" alt="Station close-up in Chrome. The wide screen shows live results on the same still. The phone layout shows saved skeletons." width="100%">
</picture>

<sub>Chrome · Desktop capture from WebGPU + WASM · Narrow view from saved WASM results · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [Frame, crop and overlays](../media/SOURCES.md)</sub>

## Run it on this device

1. **Precomputed** opens a saved Chrome WASM example. Try the [construction crew](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&photo=site&lang=en), [distant worksite](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&photo=slab&lang=en), [staged fall](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&photo=forward&lang=en). An empty frame means no pose cleared the thresholds. There may still be people in view.
2. Open the settings, choose one or more models and select **Run selected models**. The RF weights alone are about 163 MB. Try a single YOLO model and WASM on a smaller device. For the screenshot we enabled the four-pixel test and used all three models on the same still, for 15 passes.
3. Under **My video** or **Webcam**, only use footage you can process. The page starts private sources in skeleton view, omits facial points from the display and keeps no person IDs. Pixels stay in the tab. Downloads can contact Hugging Face and jsDelivr. Stop to release the source and clear results. Hiding the tab also closes private sources.

![Saved WASM example. Three models, one station still.](images/pose-check/three.jpg)

In the saved example, **3/4, 2/2 and 7/9** count poses that repeated in at least three directions out of those eligible. A 2/2 can mean the model missed everyone in the background. These are unannotated examples. Each model sees the same frame with its own input size and score definition. Slow inference skips frames in video. Browsers can also read different RGB values from the same JPEG.

## Which repeated poses agree with the labels?

We fixed the rule before running the models on this slice. **COCO val2017** provided 246 photos with 469 labeled torsos and 50 photos without person annotations. In 95 photos there were multiple targets. Of the 469 targets, 153 had at least one hidden joint and 95 had a box shorter than 120 pixels in height. The groups overlap. Pixel height alone cannot give camera distance.

- **Eligibility** requires person score ≥ 0.25 and both shoulders and hips each ≥ 0.30. Match boxes one to one at IoU ≥ 0.50. After matching, exclude predictions overlapping only an incompletely labeled person at that threshold.
- **Repeat** moves the image four pixels in each direction. Undo the offset and require three or four matches. A match needs four-joint RMS distance within 10% of the original prediction’s longer side.
- **Correct** uses the labeled joints and 10% of the longer side of the reference box. We keep the same original assignments when filtering. For comparison we keep the same number of poses by person score within each model over the whole slice.

| Original size | Kept | Correct with shifts | Correct by score | Difference | 95% bootstrap interval |
|---|---:|---:|---:|---:|---:|
| YOLO11n Pose | 447 | 394 | 393 | +1 | [−3, +7] |
| YOLO26n Pose | 442 | 399 | 400 | −1 | [−6, +3] |
| RF-DETR Keypoint Preview | 586 | 411 | 410 | +1 | [−6, +8] |

![RF-DETR. The paired interval for shifts minus score spans zero.](images/pose-check/audit.jpg)

**The gain is uncertain for all three.** We resampled photos 5,000 times, recalculating the number to keep in each draw. A single pass remains the default. Even among RF’s 510 predictions with all four votes, 389 met the reference criterion, 21 had larger joint errors and 100 lacked a matching box. Missing annotations and duplicates are possible. An unmatched prediction alone cannot establish a false alarm.

For RF the same **411** correct estimates cover **469** reference torsos and come from **586** retained predictions. Switching denominators answers a different question. In the chart, try the stricter 5% tolerance and the paired half-resolution input. The sample excludes 900 photos used in earlier project studies. Training exposure remains possible. The counts cannot establish field reliability, fall recall, or a model ranking. This is a custom metric, separate from COCO AP.

## Check the figures and run offline

[Original plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/04c083b8d4cc64371e1f0cbb5704acc58b1b9eed/research/torso-plan.json) · [Run checks](../research/torso-runs.json) · [Ranks and counts](../research/torso-records.json) · [Aggregates](../outputs/torso-check.json) · [Screen captures](../research/capture-torso.cjs)

First check the published aggregates without fetching photos or model weights. Use Python 3.12.11, NumPy 2.2.6 and Node.js 25. The two CPU runs each made 8,880 forward passes. The rank records and output digests were identical.

~~~sh
python research/torso_score.py
python -m unittest test_torso
node research/check-torso-core.cjs
~~~

After checking the licenses below, run **prepare** once while connected. The next two commands can run offline. Open [127.0.0.1:8787](http://127.0.0.1:8787/browser.html?study=torso&lang=en). The server binds to loopback and excludes the photo cache.

~~~sh
python research/torso_offline.py prepare
python research/torso_offline.py check
python research/torso_offline.py serve --port 8787
~~~

We used Playwright Core 1.66.0 with system Chrome and the Playwright 1.59.1 driver for WebKit 26.4. Run the browser checks in a second shell with the matching driver. The local test uses a simulated camera. It checks file and stream cleanup, seeking and the shared input.

~~~sh
node research/check-torso.cjs http://127.0.0.1:8787/
node research/check-torso-live.cjs http://127.0.0.1:8787/
GPU=1 node research/check-torso-live.cjs http://127.0.0.1:8787/
ENGINE=webkit node research/check-torso-live.cjs http://127.0.0.1:8787/
~~~

For the full CPU study, use the prepared weights and a separate environment with `opencv-python-headless==4.12.0.88`, ONNX Runtime 1.32.0 and NumPy 2.2.6 on macOS arm64. The commands below create another environment just for the RF export, fetch the annotation release and selected JPEGs, and compare two independent runs. Keep the temporary directory private. Different libraries or hardware can change hashes. The checks stop at the first mismatch.

~~~sh
set -eu
umask 077
LAB=$(mktemp -d)
python research/torso_data.py --cache "$LAB" --fetch
python -m venv "$LAB/tools"
EX="$LAB/tools/bin/python"
"$EX" -m pip install -r research/torso-export.txt
CK="$LAB/rf-detr-keypoint-preview-xlarge.pth"
curl --fail --location --proto '=https' --proto-redir '=https' \
  https://repo.roboflow.com/rfdetr/rf-detr-keypoint-preview-xlarge.pth -o "$CK"
"$EX" -I -B research/torso_export.py "$CK" "$LAB/graph"
RF="$LAB/graph/rfdetr-keypoint-preview.onnx"
"$EX" -I -B research/torso_layout.py "$RF" work/offline/torso.safetensors
node research/check-torso-core.cjs work/offline/torso.safetensors
python research/torso_parity.py "$CK" --onnx "$RF" --export-python "$EX"
for pass in a b
do
  python research/torso_collect.py "$LAB/$pass.json" --cache "$LAB" --rf "$RF"
done
python research/torso_score.py --input "$LAB/a.json" --repeat "$LAB/b.json"
~~~

## Code, weights and images

- Original project code is [Apache-2.0](../LICENSE). [ONNX Runtime Web 1.31.1](https://github.com/microsoft/onnxruntime/blob/main/LICENSE) is MIT. See the [two YOLO models](camera-lab.md) for the separate AGPL-3.0 weights.
- [RF-DETR Keypoint Preview](https://rfdetr.roboflow.com/latest/learn/run/keypoints/) by Roboflow, Inc. is [Apache-2.0](https://github.com/roboflow/rf-detr). We exported version 1.13.2, stripped 538 initializer payloads and published a [reconstruction table](../outputs/torso-layout.json). The browser reads [mnmly’s FP32 conversion](https://huggingface.co/mnmly/rfdetr-keypoint-preview-mlx-fp32/tree/ce617da80eed70b765b07b0a9988ecdaeaa6b9cd) separately. It checks both this file and the reconstructed graph against pinned SHA-256 hashes. No checkpoint is included. This test covers the named preview only.
- [COCO Consortium](https://cocodataset.org/dataset/termsofuse.htm) person keypoint annotations, val2017 v1.0, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We selected a subset and derived categories and counts. Image rights are separate. This study uses license ID 4 ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)) locally. No evaluation stills are redistributed.
