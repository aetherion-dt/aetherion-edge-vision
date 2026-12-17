# Can the model see a hard hat from here?

**English**　·　[한국어](focus.ko.md)　·　[日本語](focus.ja.md)

[**Open the bridge at 9 s ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=bridge&at=9&slot=1) · [Try the chart](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en#results) · [Plan published before the run](https://github.com/aetherion-dt/aetherion-edge-vision/blob/d7e9597b66ab66c8d2891d070f20770a97402d06/research/focus-plan.json) · [View data](../outputs/focus-study.json)

In a separate pilot on 200 images, YOLO26s PPE matched **30 → 56 of 179** visible no-helmet labels. The crop gained 33 matches, lost 7 and still missed 123. On nine worksite images, the same model held its decision on **all 14** small people it located, even with a crop. No individual helmet labels exist there. **For research only. Never use these outputs for safety decisions.**

This is an exploratory comparison on data we had used before. We fixed the views, assignment rule, four-person limit and primary outcome before running the new crop comparison. No setting was promoted to a new default.

## View the same frame on your device

On the bridge at 6 s, all four proposals are on hold in both views. Advance to 9 s. Two crop signals appear. The numbers follow score order and start over on each frame. Do not use them to track a worker. Replay samples one frame per second. The road and crew images are stills.

[6 s](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=bridge&at=6&slot=1) → [9 s](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=bridge&at=9&slot=1) · [04](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=road&slot=4)

Choose **Road paving → Person 04 → Run AI here**. The browser checks the model files, then runs the detector on the same decoded pixels. Compare the input height in pixels, the signal and the elapsed time. The larger input can expose detail already in the image. It cannot reconstruct a hidden head. The dark capture below shows a real WebGPU + WASM run in Chrome. The phone layout shows the saved result.

[![Chrome running YOLO26s PPE on the road photo. The helmet on the far left appears only in the person crop.](images/focus/live.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=road&slot=4)

<sub>Chrome · WebGPU + WASM · [ITB495](https://commons.wikimedia.org/wiki/File:I-69_Construction_Indiana_-_53263467569.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · [All three source credits](../media/SOURCES.md#focus)</sub>

<details>
<summary>See the mobile layout</summary>

<img src="images/focus/phone.jpg" width="350" alt="Chrome running YOLO26s PPE on the road photo. The helmet on the far left appears only in the person crop.">

Chrome · precomputed example, with crops and overlays · [ITB495](https://commons.wikimedia.org/wiki/File:I-69_Construction_Indiana_-_53263467569.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

</details>

Files and camera frames stay in memory. No audio capture, frame upload, face matching or persistent worker IDs. You can share only public examples. The online version fetches runtime and weights on demand. If a WebGPU graph fails, the worker can rerun it with WASM. RF head classification uses WASM. Decoding, rounding, acceleration and box order can differ. Playback can skip frames. Leaving the page stops camera processing.

## What matched the labels?

[![Precomputed results for four views of 200 images. Full frame 30 matches. Person crop 56.](images/focus/study.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en#results)

| Input | PPE calls | Matches / 179 | Unmatched | Missed | Held / 491 | Median · p95 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Full frame | 200 | 30 | 8 | 149 | 299 | 43.8 · 45.6 |
| Two overlapping tiles | 400 | 38 | 7 | 141 | 262 | 87.5 · 90.8 |
| Wide crop | 491 | 47 | 9 | 132 | 225 | 89.0 · 176.1 |
| Person crop | 491 | 56 | 7 | 123 | 219 | 88.9 · 176.0 |

**YOLO26s PPE, visible no-helmet labels, 200 validation images.** Precision rose from 78.9% to 88.9% and recall from 16.8% to 31.3%. The crop found more matches on 26 images, fewer on 6 and the same number on 168. At equal call counts, the tighter crop gained 15 matches and lost 6 relative to the wider crop. On the separate hard hat class, matches rose from 142 to 193 of 294, with 12 → 16 unmatched predictions.

The table sums detector calls over all images. Holds count retained person boxes. Misses count labels, including those for which the person detector found no usable box. There were 491 retained proposals and 58 beyond the limit. A box count cannot establish the number of distinct workers. Timing includes preprocessing, inference, restoring coordinates and assigning detections. The shared person detector took another 89.4 ms per image at the median. We used one CPU thread, two warm-ups and a rotating order. Timing excludes decoding, scoring, startup and downloads. Do not add medians to estimate total latency.

**Where were the 123 misses?** In a follow-up audit, 45 reference centers fell outside every retained upper-body region and 18 were in several. For the remaining 60, we found 40 with no signal, 2 with conflicting signals, 13 with the other class and 5 with a same-class box that did not match. These are locations and states, not proven causes. Of the 18 references less than 16 px high, the crop found just one. An exploratory paired resampling of the 200 images gave a middle 95% range of +12 to +42 net matches (4,000 draws, seed 1729). Correlation by site and person is unknown.

## Same people, four ways to frame the input

```mermaid
flowchart TD
    A["One frame"] --> B["Two person detection passes"] --> C["Keep up to four proposals"]
    C --> D["Full frame"]
    C --> E["Two overlapping tiles"]
    C --> F["Wide crop"]
    C --> G["Person crop"]
    D --> H["Assign one signal or hold"]
    E --> H
    F --> H
    G --> H
    H --> I["Pair with the same labels"]
    style G fill:#d7f5ea,color:#103b36,stroke:#008576
```

1. Run YOLO26s on two windows spanning 9/16 of the width each. Keep centers on the corresponding half, scores ≥ 0.35, with a stable top four. The full frame and the two tiles are controls. Both automatic crops use the same person boxes. Labels never select a crop.

2. Center a square horizontally on the box, 34% down from its top. The side is the largest of 96 px, 1.25 times height and 1.5 times width (rounded up), capped at the short image edge. Double the side for the wider comparison, again capped. Shift inside the image without padding.

3. A signal center must fall inside exactly one retained box’s top 40%. A targeted crop must also belong to that box. Keep the highest score for each class. Hold when neither or both are present. A missing person remains a separate miss. Never infer a bare head from silence.

4. Match each class separately in descending score order at IoU ≥ 0.50. Use each reference once. YOLO PPE uses a 0.35 score cutoff. In the additional RF-DETR Small arm we localize heads (≥ 0.30), suppress duplicate boxes above 0.50 IoU and classify original 1.30× head crops with DINOv2 Small and an RBF SVM at a 0.50 cutoff. Head boxes and helmet annotations cover different areas. Compare views within each model. The chart includes YOLO11n PPE and the RF arm.

## What still fails on distant people?

On nine site images, 22 of 30 person labels matched. Among the 21 people no taller than one ninth of the frame, 14 matched and 7 were missed. YOLO26s PPE held all 14 in both full and cropped views. RF produced 2 signals in full view and 8 after cropping (3 hard hat, 5 possible bare head, 6 held). Without individual helmet labels none of these signals can be scored for correctness.

The six previously selected frames contain 15 small people. One AI-assisted visual review, after analysis, placed 10 head sizes roughly in the 8–16 px range. One view was obstructed, two had glare and two had poor contrast. These are rough visibility notes. Independent human review is pending. The model matched 12 of 15 people. YOLO26s PPE held all 12, while RF produced 7 signals. This six-image subset adds no new observations.

A separate scale test shrank the same 200 images to a 480 px long edge on a flat gray 1920 × 1080 canvas. Visible no-helmet matches moved from 11 to 47 and unmatched detections from 3 to 13. This synthetic condition isolates scale. It cannot represent distance, lens blur, motion or occlusion at a new site.

<a id="camera-recovery"></a>

## If the image stops, does the last decision stay on screen?

On one Mac, the simulated camera recovered **36 times in 36 attempts**. We saw **no old result reappear after clearing**. When only the picture stalled, clearing still took **3,447–3,593 ms**. This does not test a physical unplug or operating-system sleep.

![Camera recovery check](images/focus/recovery.svg)

| Interruption | Attempts | Clear time (ms) | Test limit (ms) |
| --- | ---: | ---: | ---: |
| Stop | 12 | 21–23 | 1000 |
| Visibility event | 6 | 1–2 | 1000 |
| Disable track | 6 | 21–65 | 1000 |
| Page freeze event | 6 | 1 | 1000 |
| Frames stalled | 6 | 3447–3593 | 4500 |

Explicit stop, track disable, a hidden-tab event and a page-freeze event cleared within 65 ms here. If the track stayed active and the source stopped drawing, the playhead could keep advancing. The viewer watches for fresh frames, allowing a gap of about 3.5 s. **A previous decision can therefore remain visible before clearing.** The display is unsafe as an alarm.

A repeating road image fed a simulated 900 × 540 video track at a requested 10 FPS. YOLO26s person and PPE inference ran in the browser. We ran Chrome 159.0.8154.60 (WebGPU and WASM) and Playwright WebKit 26.4 (WASM) side by side on the same Apple M4 Pro, macOS 27.2.1. Each mode ran for 30 minutes twice, timed from the first result. These overlapping runs cannot establish relative speed, continuous field uptime or behavior on other hardware.

We waited 1.7 s after clearing, then requested a new stream and started inference again. It took 887–4,783 ms from requesting the stream to the first new result. The wait and the time to clear are excluded. The browser never resumed capture on its own. The checks cover the visible state, model timing and track lifecycle. They cannot prove secure erasure from system memory.

[Plan](../research/focus-camera-plan.json) · [Run logs](../research/focus-camera-runs.json) · [Report](../outputs/focus-camera.json) · [Verification](../research/verify_focus_camera.py)

## Reproduce the comparison

Open the demo without installing anything. For a repeatable **local** run, start in the repository root. Check the model and media licenses below before downloading. These examples use a POSIX shell. The local server binds to loopback only.

The camera playhead may advance even when no image arrives. The page monitors video frame callbacks or decoded frame counts. After 3.5 seconds without a fresh frame it stops the track and clears the view on the next check (nominally every 125 ms). Track loss, hiding the page or a browser freeze event also clears the view. Reconnect explicitly. The test stops delivery while keeping the track live, then checks that the view stays empty.

```sh
python3 offline.py prepare --profile focus
python3 offline.py check --profile focus
python3 offline.py serve --profile focus --port 8787
```

`http://127.0.0.1:8787/focus.html?lang=en&sample=bridge&at=9&slot=1`

With the server running, an optional Chrome test can run in another terminal. It uses Node, Playwright Core and an installed Google Chrome. It uses only the credited local files and a simulated camera. It blocks non-local page requests and checks the replay, model execution, invalid file, cancellation, track stop and hidden-tab paths. A pass here cannot establish USB or sleep/wake behavior.

```sh
npm install --prefix work/focus-tests --ignore-scripts --no-save playwright-core@1.66.0
NODE_PATH="$PWD/work/focus-tests/node_modules" node research/focus_browser.cjs
```

The [camera test plan](../research/focus-camera-plan.json) defines six interruptions in 30 minutes and two trials per browser and execution mode. The [runner](../research/measure-focus-camera.cjs) sends the credited road image through a simulated video track. With the server above running, try `NODE_PATH="$PWD/work/focus-tests/node_modules" node research/measure-focus-camera.cjs chrome-gpu pulse-check --short`. Omit `--short` and choose a new folder name for a full run. Other modes are `chrome-cpu` and `webkit-cpu`. WebKit needs the browser build for the matching Playwright version. These tests target stale displays and recovery only.

Rebuild the published summary without a camera or network connection. The three commands below need only Python 3.10 or later. For an optional Git check, add `--git` to the first command with the full history available.

```sh
python3 research/verify_focus_camera.py
python3 research/focus_camera_chart.py
python3 -m unittest test_focus_camera
```

For a new run use a separate checkout of [the measured revision](https://github.com/aetherion-dt/aetherion-edge-vision/tree/70db019d7c5cb07c6c2ebe4aca862307670a2cd9). Use Playwright Core 1.66.0 for Chrome and 1.59.1 for its matching WebKit build. Start the three modes together, wait until all three finish, then repeat. Name the six folders `repeat-<mode>-1` and `repeat-<mode>-2`. The current verifier can collect these files under `work/` with `python3 research/verify_focus_camera.py --collect repeat`. A short run, a fallback to a different backend or an interrupted test cannot be mixed into this six-run summary. Preserve failed traces separately.

To reproduce the **CPU study**, keep the model cache prepared above. Save the exact archive linked below as `work/v1/ppe.zip`. A new archive at the same address is a different input. The runner rejects any other digest. The site preparation command retrieves the nine selected stills and required annotations. Use new, empty study names. Keep private traces, review sheets, images and scores out of Git.

[Construction-PPE · November 2026](https://github.com/ultralytics/assets/releases/download/v0.0.0/construction-ppe.zip) · SHA-256 `e5817aa9c73f33e525d76ca6bc6af4e4eac9dcea9bcfef1cfd1a71c09fbc1232`

```sh
python3.12 -m venv work/focus-env
. work/focus-env/bin/activate
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 Pillow==13.0.0 onnxruntime==1.32.0
python -m unittest test_focus
python research/site_inputs.py --prepare construction-v2
python research/site_inputs.py --check construction-v2
python research/focus_examples.py --rf work/offline
python research/focus_trial.py --rf work/offline --out my-focus
python research/focus_report.py my-focus --verify
python research/focus_report.py my-focus > work/my-focus-summary.json
```

Two CPU passes at the recorded versions on the same computer gave identical outputs excluding runtime across 409 inputs and 4,908 model/view combinations per pass. These are 200 originals, 200 reduced variants and 9 site frames. The six-image subset reuses six of the nine. `--verify` compares counts. It ignores machine details and time. The public example check compares decoded output exactly. Other platforms can produce small numerical differences.

Optional visibility audit. Run `python research/focus_review.py focus-sheet`. Open `work/focus-sheet/private-review.html` locally. Give each crop one of the displayed tags in `visibility.json`, preserving order. Then run `python research/focus_review.py focus-sheet --study my-focus`. The tags describe visibility only.

## Sources and terms

- [Aetherion Edge Vision](../LICENSE) — Apache-2.0
- [All three source credits](../media/SOURCES.md#focus) · [SHA-256](../media/focus-sources.json)
- Ultralytics team, [Construction-PPE Dataset](https://github.com/ultralytics/assets/releases/download/v0.0.0/construction-ppe.zip), November 2026 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Collected and generated images. Validation split only. The archive stays local.
- Study outputs for Construction-PPE and our additions to the demo screenshots · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites v2](https://zenodo.org/records/14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Adapted site aggregates and their charts retain these terms. No photographs or individual coordinates from this study are distributed.
- [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) — AGPL-3.0
- [RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) — Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
- [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/blob/v1.22.0/LICENSE) — MIT

Model files are fetched separately. The head model’s attribution file also lists training images under share-alike terms. No training images or weights are packaged here.

[JSON](../outputs/focus-study.json) · [JSON · Error audit](../outputs/focus-review.json) · [JSON · Examples](../outputs/focus-examples.json) · [ONNX · SHA-256](../outputs/focus-assets.json) · [Site study](site-trial.md) · [Independent evaluation](../research/field-intake.md)
