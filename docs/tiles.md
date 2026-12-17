**English**　·　[한국어](tiles.ko.md)　·　[日本語](tiles.ja.md)

# One person, several tiles. Which box survives?

[Registered comparison](../research/tiles-plan.json) · [Two clocks in the parking lot](offsets.md) · [Earlier tracking experiment](bands.md)

A person at a tile boundary may appear in several boxes. Greedy non-maximum suppression (NMS) keeps a high-scoring box and removes close overlaps. SCAHI combines evidence across views of the same frame. **Both get the same input boxes and can return at most 12 per frame.** We count newly matched and lost references separately.

<!-- clocks -->
[**Try an unlabelled construction still**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local&still=s09-3) · [Check the clocks and missing frames](clocks.md). This example needs a click to run inference. IoU compares one candidate with another.
<!-- /clocks -->

## Try the comparison

[**Look by the cones**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G424&box=4) · [My file or camera](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local) · [900 frames](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=study) · [Track at 1 Hz](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=motion&rate=sparse) · [Why 128.86?](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=score&condition=aligned)

The person bent over near the cones is just **52 pixels tall** in the annotation. Look at the white dashed rectangle. In this example only the green F2 box meets the overlap rule. Switch to [Behind the cars](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G340&box=5) for a counterexample. Choose **Analyze this frame** to replace the saved CPU result with a run on your device.

[![One distant worker in the same crop. NMS misses annotation 4 and SCAHI F2 matches it.](images/tiles/frame.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G424&box=4)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · Selected frames, crops and overlays](../media/SOURCES.md#tiles-credits) · [Try it on a phone](images/tiles/phone.jpg) · [Hallway](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G423&box=1)

Select a number under the image. The white dashes trace the public annotation. Each solid rectangle is the candidate assigned to that annotation, or the closest overlap if no candidate qualifies. A candidate already paired to a different label cannot be counted twice. Arrow keys move between thumbnails. A public view link restores the example and settings. It always opens the saved CPU result.

<details>
<summary>Run a detector on this device and check the five passes</summary>

Click **Analyze this frame**. One worker processes the whole frame and its four tiles with the selected detector. The badge reports WebGPU + WASM or WASM. Timing begins after model setup. Only the public examples have reference labels. The counts for all 900 frames and the one-second links always come from the CPU study.

[![Chrome ran the model on the parking view in five passes](images/tiles/live.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=frame&cam=G340&box=5)

Use a file you have permission to process or a consenting camera source. Pause a video and choose one frame. The camera stops once you select a frame. Analysis starts only on a separate click. In the local tab, A and B numbers are ranks within that frame. The IoU is between candidate boxes, with no ground truth. A very low cut of 0.005 can admit background. Clear the image when you finish.

No frame, file name or device ID is sent or stored by this page. Online inference fetches runtime files from jsDelivr and the selected model from Hugging Face. Use the offline pack to keep those requests on loopback. Model weights are separate from the Apache-2.0 code. See the license links below. This is a research tool. Do not use it to make safety decisions.

</details>

## What changed at the same output limit?

On YOLO26s, SCAHI F2 matched **171 additional rectangles but lost 141**, a net gain of 30 over NMS. One parking view accounts for the gain. Leave out G424 and the difference falls to −31. Across the three leave-one-camera checks it ranges from −31 to +47. We are keeping the current defaults. This is an exploratory comparison at one site.

| View | Labels | Whole | 4 tiles | NMS | F2 | F3 | F2 only¹ | NMS only¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G340 | 879 | 212 | 379 | 389 | 372 | 370 | 23 | 40 |
| G424 | 2,326 | 969 | 1,247 | 1,192 | 1,253 | 1,236 | 140 | 79 |
| G423 | 424 | 296 | 333 | 335 | 321 | 321 | 8 | 22 |
| YOLO26s | 3,629 | 1,477 | 1,959 | 1,916 | 1,946 | 1,927 | 171 | 141 |
| YOLO11n | 3,629 | 1,068 | 1,598 | 1,572 | 1,580 | 1,550 | 168 | 160 |

¹ Pairwise comparison between F2 and NMS. Each model row pools the three views. At most 12 boxes per frame, IoU ≥ 0.50. Whole, tiles and the three combined methods cost one, four and five calls respectively. On YOLO26s, among the 3,012 labels shorter than 64 pixels, F2 matched 1,566 and NMS matched 1,524. On 357 keyframe labels the counts were 189 and 188.

| Model | Limit | NMS outputs | F2 outputs | NMS matches | F2 matches | Difference |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | 4 | 3,279 | 3,217 | 1,241 | 1,316 | +75 |
| YOLO26s | 12 | 8,534 | 7,696 | 1,916 | 1,946 | +30 |
| YOLO26s | 24 | 13,229 | 11,682 | 2,100 | 2,056 | −44 |
| YOLO11n | 4 | 3,416 | 3,334 | 1,019 | 1,071 | +52 |
| YOLO11n | 12 | 9,465 | 8,783 | 1,572 | 1,580 | +8 |
| YOLO11n | 24 | 15,624 | 13,798 | 1,816 | 1,748 | −68 |

The limit is a ceiling. Actual counts vary. With a limit of 24, NMS matched more on both detectors. Even at 12, changing the minimum IoU to 0.30 put F2 behind NMS by 24 on YOLO26s. The labels are incomplete, so fewer outputs do not establish a lower false alarm rate.

<details>
<summary>How much did F2 gain or lose in each 30-second segment?</summary>

| YOLO26s | 0 s | 30 s | 60 s | 90 s | 120 s | 150 s | 180 s | 210 s | 240 s | 270 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G340 | -1 | 2 | -2 | 0 | 0 | -1 | -2 | -5 | -9 | 1 |
| G424 | 0 | 12 | 11 | 14 | 8 | 2 | 3 | 4 | 1 | 6 |
| G423 | 0 | -1 | 0 | -5 | 0 | -8 | 2 | -4 | 1 | 1 |

Column headers are start times. Each cell is F2 minus NMS at 12 boxes and 0.50 IoU. Adjacent segments share subjects.

</details>

[![At a limit of 4, 12 or 24, F2 minus NMS changes sign](images/tiles/study.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=study)

## Which boxes survive in three real frames?

We chose **one frame per camera after seeing the results**. These stills show how a match changes. They should not be used to estimate average performance. The 52-pixel label near the cones in G424 matched only with F2 in the NMS vs F2 comparison. The selected labels in the G340 parking lot and G423 passage matched only with NMS. The boxes in a single frame have no persistent identifiers.

The JS implementation and the CPU reference gave the same label assignments at all nine limit and IoU settings on 1,800 model and frame combinations. We compared 120,919 ranked outputs across the five methods. The comparison allowed 0.000001 pixels for a corner and 0.000000001 for a score. It tests the ranking step on identical input candidates.

Then we loaded the three PNGs and ran both ONNX models twice per browser configuration. The 15 unique input tensors matched the CPU digests in Chrome with WASM, Chrome with WebGPU and WASM available, and WebKit with WASM. All 180 forward calls ran on one Apple M4 Pro. At the same rank, corner coordinates differed by less than 0.001 pixels from the CPU run. Label matches and the ranks of their boxes stayed the same. Raw scores differed by up to 0.00674. A GPU-enabled session may still run some operators on the CPU.

**A score above one.** In G424 at 113 s the first F3 output scored 128.86. For this peak, the scale window gave zero coverage, while nearby predictions still contributed 0.00012886. Dividing by the numerical safeguard of 0.000001 amplified that contribution. We show the original ranking score. It has no probability interpretation. [Does fixing a ranking score help find people?](support.md) · [Compare all eight cameras](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=audit)

[Licensed examples](../media/SOURCES.md#tiles-credits) · [Measured comparisons](../outputs/tiles-parity.json) · [Score experiment](../research/support-plan.json) · [JS](../tiles-fusion.js) · [NOTICE](../research/scahi-NOTICE.txt)

[![The first-ranked box drops to rank 27 when only its scoring rule changes](images/tiles/score.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=score&condition=aligned)

## Could the tracker keep the same link for one second?

Each row covers 3,132 pairs across 625 overlapping windows. At 1 Hz the motion-only ARC-SORT variant kept 97 more links than OC-SORT, but links to other labeled destinations rose from 6 to 23. In 2,285 pairs at least one endpoint lacked a qualifying detection. A different annotation can still refer to the same person. Unverified means the linked box was outside the labeled matches.

| Input | Tracker | Same | Unverified | Other label | Lost | Start withheld | Missing endpoint |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3 Hz | OC-SORT | 778 | 10 | 5 | 20 | 34 | 2,285 |
| 3 Hz | ARC-SORT | 809 | 13 | 4 | 21 | 0 | 2,285 |
| 1 Hz | OC-SORT | 593 | 8 | 6 | 48 | 192 | 2,285 |
| 1 Hz | ARC-SORT | 690 | 27 | 23 | 107 | 0 | 2,285 |
| 1 Hz + empty updates | OC-SORT | 596 | 6 | 7 | 46 | 192 | 2,285 |
| 1 Hz + empty updates | ARC-SORT | 702 | 26 | 26 | 93 | 0 | 2,285 |
| 3 Hz with a gap | OC-SORT | 764 | 7 | 8 | 34 | 34 | 2,285 |
| 3 Hz with a gap | ARC-SORT | 778 | 13 | 8 | 48 | 0 | 2,285 |

Both trackers received the same YOLO26s NMS boxes from all five views, up to 24 with score ≥ 0.15. Endpoints required a score ≥ 0.35 and IoU ≥ 0.50. We reset state for every window and allowed one second of history. Empty updates keep the clock at 3 Hz. The gap removes two inputs between endpoints after a full history. These are simulated interruptions. A box touching another box does not prove occlusion.

Two passes through the recordings produced identical hashes for the inputs, proposals, rankings and counts. Across **54,000 forward calls** on one Apple M4 Pro, the YOLO26s full-frame path averaged 34.1 and 34.7 ms per call, plus 33.6 and 34.4 ms per tile. NMS on all five views took 0.20 and 0.21 ms per frame on average. F2 took 3.10 and 3.23 ms after assembling its inputs. NMS timing covers 3 Hz and F2 timing 1 Hz. These CPU timings include processing specific to the experiment and do not estimate live browser latency.

[Counts for every setting](../outputs/tiles.json) · [Verification code](../research/tiles_report.py) · [Frozen plan in Git](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f8de7310b9fb7ddc35ed4b45481ab84ef108f9a1/research/tiles-plan.json)

[![One-second pair counts with only one update per second](images/tiles/motion.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=motion&rate=sparse)

## How we measured it

1. Use five minutes each from two parking cameras and one passage camera. Each second, process the whole frame once and four overlapping corner crops with about 20% overlap. Each forward pass uses 640 × 640 pixels.
2. Read YOLO26s scores in memory before the limit on the number of outputs. On the same combined pool of person candidates, compare greedy NMS with SCAHI F2, which gives less weight to evidence near internal tile edges. Count one-to-one matches with an intersection over union (IoU) of at least 0.50.
3. Check the whole frame alone, tiles alone, scale weighting with F3, and a second detector, YOLO11n. Vary the limit to 4 and 24 and group results by person size and tile boundaries. In a separate motion test, give OC-SORT and ARC-SORT identical NMS outputs. Check links one second apart with three updates per second, one update per second and artificial gaps.

## What this sample can tell us

We selected these development clips after inspecting the scenes and the distribution of annotations. Both parking cameras cover the same session. All three views come from one training site. The passage falls short of our field requirement at 1,072 pixels high. We do not link people across cameras.

At 900 time points, 3,866 person records reduce to 3,629 distinct rectangles after merging identical coordinates within each frame. A person can appear many times. These annotations focus on activities and can omit bystanders. **We cannot count every unpaired prediction as a false positive or estimate field accuracy.** This research preview must not be used for safety decisions.

## Sources and terms

We use just the CPU file below from a recent preprint. Its license does not cover the entire upstream repository. This one-class adaptation cannot establish a state-of-the-art result or replicate the paper's benchmark. [Our code](../LICENSE) and model weights have separate licenses.

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · Kitware Inc. / Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [KPF](https://gitlab.kitware.com/meva/meva-data-repo/-/tree/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware)

[YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

S. Becker, J. Bayer, D. Münch, W. Hübner. [When Does Sliced Inference Pay Off? Resolution, Tiling and Dense Fusion for Small Object Detection](https://arxiv.org/abs/2611.12657) (2026). [scalespace.py](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/scahi/fusion/scalespace.py) · © 2026 Fraunhofer IOSB · [NOTICE](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/NOTICE) · [Apache-2.0](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/LICENSES/Apache-2.0.txt)

SHA-256 · [tiles-plan.json](../research/tiles-plan.json) · `35b134fd3d92298324353d4e892aeadc57e352676e9e3794bf27955448f6b10c`

## Reproduce the person detection study

Use a separate Python 3.12 environment. These hash-locked wheels target Apple Silicon on macOS. Review the data and upstream terms first. The commands retrieve three recordings and their annotations under `work/tiles/raw`, one CPU file and its notices under `work/tiles/vendor`, and the weights and browser runtime under `work/offline`. The [protocol](../research/tiles-plan.json) pins the 13 source and license files separately from the weights.

```sh
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python research/tiles_inputs.py --get core
python offline.py prepare --profile offsets
python research/tiles_inputs.py
python -m unittest test_tiles
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
export NUMEXPR_NUM_THREADS=1 SUPERVISION_NO_ANALYTICS=1
for pass in first second; do
  for model in scale vehicle; do
    for camera in G340 G424 G423; do
      python -B research/tiles_trial.py "$pass" "$camera" "$model" || exit 1
    done
  done
done
python research/tiles_report.py --compare
```

`scale` means YOLO26s and `vehicle` means YOLO11n. The second run checks the pixel, proposal and ranked-list digests and the full counts for each camera. Timings are recorded separately. After diagnosing a failure, rerun just the missing invocation. Keep originals private. The trial does not export individual tracks.

To verify the published counts without any downloads, run `python -S research/tiles_report.py` and `python -S -m unittest test_tiles_report`. The full comparison checks the two local reruns against the release, excluding times.

## Check browser inference

Run the ranking cross-check with Node.js and the CPU environment above. Test browser inference separately with Playwright and the two locally prepared detectors. Start the loopback server in a second terminal. Each test uses a fresh page and only the three licensed pictures.

Use a machine with Chrome and the WebKit build for Playwright installed. We used Chrome 159 and WebKit 26.4. Results can vary with hardware and runtime. A machine unable to start the requested GPU session will fail the comparison.

```sh
python offline.py serve --profile offsets --port 8849
```

```sh
python -S research/tiles_frames.py
python -S research/tiles_parity.py
node research/check-tiles-device.cjs
python research/tiles_frames.py --replay
mkdir -p work/tiles/qa
for model in scale vehicle; do
  for camera in G340 G424 G423; do
    python research/tiles_crosscheck.py "$camera" "$model" \
      > "work/tiles/qa/port-$model-$camera.json" || exit 1
  done
done
export NODE_PATH="$PWD/work/tiles/qa/node_modules"
npm install --prefix work/tiles/qa playwright-core@1.66.0
base=http://127.0.0.1:8849/
testfile=research/check-tiles-device.cjs
node "$testfile" "$base" > work/tiles/qa/tl-browser-chrome.json
GPU=1 node "$testfile" "$base" > work/tiles/qa/tl-browser-gpu.json
npm install --prefix work/tiles/qa/wk playwright-core@1.59.1
node work/tiles/qa/wk/node_modules/playwright-core/cli.js install webkit
NODE_PATH="$PWD/work/tiles/qa/wk/node_modules" ENGINE=webkit node "$testfile" "$base" > work/tiles/qa/tl-browser-webkit.json
python research/tiles_parity.py --from-dir work/tiles/qa
```

The interface check exercises three languages, two themes, history, narrow screens, a corrupt data file, a local video and a virtual camera made from a public still. It never opens a real camera. The live option additionally runs the offline models. The capture script writes a new directory at `work/tiles-captures`. Inspect it before using any image.

```sh
python -S research/support_cases.py
node research/check-tiles.cjs
TILES_LIVE=1 node research/check-tiles.cjs "$base"
NODE_PATH="$PWD/work/tiles/qa/wk/node_modules" ENGINE=webkit TILES_LIVE=1 node research/check-tiles.cjs "$base"
node research/capture-tiles.cjs "$base"
```
