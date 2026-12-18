**English**　·　[한국어](plume.ko.md)　·　[日本語](plume.ja.md)

# Can a second observation change a fire or smoke signal?

[Study plan and fixed inputs](../research/plume-plan.json) · [Local parameter reader](../research/plume_parameters.py) · [Optional conversion](../research/plume_export.py) · [Practice on public scenes](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=warehouse&reveal=1)

**[Explore six lab clips with physical readings](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en)** · [A separate study across recording dates](indoor.md). The indoor sessions are reported separately from the 49 FIRESENSE clips below.

## What changed on the 49 recordings?

[**Compare the two flame detectors ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=study&task=flame) · [Smoke](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=study&task=smoke) · [Hold the weights fixed](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=study&task=flame&a=viewer640&b=viewer) · [Change only the rule](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=study&task=flame&a=viewer&b=viewer&rule=pair)

The biggest difference was on clips **without** the target. On the 16 flame-negative recordings, both primary models signalled on the same two clips. Only Flame 640 signalled on another 13. Neither signalled on the remaining one. On the nine smoke-negative recordings, only the 320-pixel baseline signalled on three. Neither model signalled on the other six.

![Actual study view showing the paired counts for 27 flame clips](images/plume/study.jpg)

The table gives **clips with a signal / clips in that group**. The left number is desirable in the positive columns and undesirable in the negative columns. Each model gets the same frames. The prespecified rule uses 5 Hz, threshold 0.25 and two hits in up to three scheduled positions. No clip was withheld at this setting.

| Model and input | Flame present | Flame absent | Smoke present | Smoke absent |
|---|---:|---:|---:|---:|
| Flame 640 | 11/11 | 15/16 | — | — |
| Flame + smoke 320 | 11/11 | 10/16 | 13/13 | 3/9 |
| D-Fire YOLOv8n 640 | 11/11 | 7/16 | 13/13 | 3/9 |
| Lookout YOLO11n 1280 | — | — | 13/13 | 2/9 |
| Fire Viewer YOLO26s 640 | 11/11 | 3/16 | 13/13 | 0/9 |
| Fire Viewer YOLO26s 928 | 11/11 | 2/16 | 13/13 | 0/9 |

**Is input size enough to explain this?** Using the same YOLO26s weights at 640 and 928 pixels changed one flame-negative clip, from 3/16 to 2/16. Both sizes gave 0/9 on smoke-negative clips. With YOLO26s at 928, requiring confirmation instead of a single hit took the flame-negative count from 4/16 to 2/16. Both rules signalled on all 11 positive clips. The boxes can be in different places. The two hits need not describe the same object.

**Would the same clips count at 1 Hz?** [Try five starting offsets](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=study&task=smoke&hz=1&phase=2). Shift the first observation in steps of 200 ms. The smoke baseline signalled on 12–13 of 13 positives and 0–1 of 9 negatives. On flame negatives, the baseline signalled on 12–15 of 16, YOLO26s 928 on 1–2 of 16. Two hits can be 400 ms apart at 5 Hz or 2 s apart at 1 Hz. This check changes both the sampling rate and the time available for confirmation. The five offsets reuse the same footage.

**Limits.** A clip can count as a hit even if the detector reacted to a different object or a different moment. The published labels apply to whole clips. We cannot rule out overlap with training footage or related scenes. These small counts do not establish a ranking for a new site. They cannot tell us the warning time or the hourly false alarm rate. Do not use the demo for safety decisions or emergency alerts.

## Three ways to inspect an answer

1. [**Replay eight excerpts**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=scene&clip=windsor&tick=15). At 3.00 s in the car park, compare the smoke signals. Use **Next difference**, tap either image to zoom both views or **Stack views** on a phone. The bars are precomputed scores. A dot marks a signal under the selected rule. The highest-scoring box is shown when it reaches the threshold. Enlarging the view does not rerun inference.
2. [**Recount the study**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=study&task=smoke&filter=gaps&row=S%2B02). The browser reads an anonymous score file and recalculates the counts. Open a row to inspect the time series. A missing observation occupies a slot and cannot confirm a hit. This view never loads a FIRESENSE video.
3. [**Run two models in the browser**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=local&task=smoke). Choose a public clip, a local video or a camera. Select **Run both models** to load the runtime and models. They see one shared snapshot. The live view scores each frame it can process. Pause a public clip for a comparison against its stored CPU scores at the same sample time. Decoding and arithmetic can change the scores.

<picture>
  <source media="(max-width: 600px)" srcset="images/plume/phone.jpg">
  <img src="images/plume/scene.jpg" alt="A public car park scene at 3.00 seconds. Only the right-hand model signals smoke. Precomputed results.">
</picture>

The eight excerpts come from seven source recordings. Roof and House front share a source. They have no reference labels in this exercise and do not enter the 49-clip results. The motorway is useful for inspecting unexpected signals. Replaying one of these scenes cannot establish a detection rate.

![Chrome running two ONNX models on a shared public frame with the precomputed scores below](images/plume/live.jpg)

<sub>Chrome screenshots · Edited excerpts, thumbnails and overlays · [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm), Huangdan2060, Media News, Local Black Biz, Vandross01 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · LarsMueller, Mostafameraji · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [Public video and credits](../media/SOURCES.md)</sub>

The live tab starts with a pair that can be downloaded on demand. **Run on the current clip** carries the selected models across. The YOLO26s graphs are local-only. Select the exact `work/plume/viewer640.onnx` or `work/plume/viewer.onnx` built below. A changed file stops the run. You can also select one of the four hosted ONNX graphs. Model downloads go to the listed sources. No input video, camera frame, local filename or model file is uploaded. Stop and clear, change views or hide the page to disconnect the camera. No persistent identifiers are assigned.

The optional [ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1) runtime is MIT-licensed. [Pinned assets](../outputs/plume-assets.json) list the expected graph and runtime hashes. WebGPU can fall back to WASM. A provider label alone cannot identify the operations run on the GPU. The milliseconds below each image cover one model run and output decoding, excluding video decoding and startup. The two models run in sequence.

## Inspect or repeat the checks

We decoded 39,614 frames, compared with 40,184 declared by the containers. Five clips differed. [S−09](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=study&task=smoke&row=S-09) had 182 decoded frames despite a declared count of 748. Of 8,783 scheduled observations, 34 in S+02 lacked a new frame. Each of two CPU runs made 43,745 inferences. The [score file](../outputs/plume.json) matched byte for byte. No images or boxes from the 49 clips are in that file.

[Independent recount](../research/verify_plume.py) · [Teaching data](../outputs/plume-scenes.json) · [Regression tests](../test_plume_release.py) · [Browser checks](../research/check-plume.cjs) · [Frame alignment](../research/check-plume-sync.cjs) · [Live checks](../research/check-plume-live.cjs)

```sh
python3 -S research/verify_plume.py
python3 -S research/verify_plume.py --table
python3 -S research/plume_scenes.py
python3 -S -m unittest test_plume_release
```

```sh
python3 offline.py prepare --profile plume
python3 offline.py check --profile plume
python3 offline.py serve --profile plume --port 8846
```

The recount uses the standard library. It checks 360 conditions and 3,600 ordered comparisons. The optional server commands download four graph files and six runtime files once. Leave the server running and open `http://127.0.0.1:8846/plume.html?lang=en`. After preparation the demo runs from the loopback server. External references still require a connection.

The optional browser checks use Node.js, Playwright Core, installed Chrome or Playwright WebKit and FFmpeg for frame alignment. Use a separate terminal in the project root. Repeat with `ENGINE=webkit` and the matching WebKit binary. Set `TEST_CONVERTED=yes` on the live check only after building both local graphs.

```sh
node research/check-plume.cjs http://127.0.0.1:8846/
node research/check-plume-sync.cjs http://127.0.0.1:8846/
node research/check-plume-live.cjs http://127.0.0.1:8846/
```

Try a [cold start at 0.00 s](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=en&view=scene&clip=windsor&tick=0). WebKit sometimes presented the first frame only once, so seeking within that frame could time out. The player and the live demo now visit another timestamp and verify the first frame on return. The intermediate image never reaches the canvas or the model. The check covers all eight public clips. Matching a timestamp still leaves room for [small differences in color values](ceiling-pixels.md).

Chrome and WebKit on one Mac displayed all 3,300 expected scores. At all 330 sampled instants in each browser, we checked the presentation time and compared the displayed frame with FFmpeg’s decode. At 96 × 54 pixels, normalised RGB edges were closest to the expected frame among that frame and up to four neighbours on each side. This tests alignment on these excerpts. It does not imply pixel equality across browsers. The live tests ran real models with 13 simulated camera conditions, including denial, a stalled stream and a late connection. Physical camera reliability remains untested here.

The protocol below predates the first score. To check a full rerun, append these commands to the CPU steps from a clean work directory.

```sh
"$run" -S research/verify_plume.py --run first --other second
cmp work/plume/first/scores.json outputs/plume.json
"$run" research/plume_scenes.py --compute one
"$run" research/plume_scenes.py --compute two
cmp work/plume/scenes-one.json work/plume/scenes-two.json
cmp work/plume/scenes-one.json outputs/plume-scenes.json
```

## Protocol frozen on 17 December 2026

At the time we fixed this plan, we had checked the file hashes and the presentation times of 39,614 decoded frames across 49 recordings. We tested the conversion on procedural charts. We had not inspected any model scores on FIRESENSE. This section defines the analysis in advance.

**One clip gets one vote.** The publisher labels 11 flame-positive and 16 flame-negative recordings, plus 13 smoke-positive and 9 smoke-negative recordings. Keep the tasks separate. The negative label for one task says nothing about the other. We use the specific Zenodo record 836749 dated 31 July 2017. Its metadata has no separate version number.

- At 5 Hz, look for a score of at least 0.25 on two distinct observations within three scheduled positions. Compare that rule with one qualifying observation on the same predictions.
- Compare Flame 640 for flame and Fire + smoke 320 for smoke with Fire Viewer YOLO26s at its published 928-pixel input. Run the same YOLO26s checkpoint at 640 to isolate input size. Add D-Fire YOLOv8n for both tasks and a dedicated YOLO11n smoke model for smoke only.
- Report hits on positive clips, false signals on negative clips, disagreements and unavailable decisions. Keep all thresholds and all five offsets of the 1 Hz check visible. Do not select settings from these results.
- The source labels provide no onset times or boxes. They cannot measure response delay, location accuracy or false alarms per field hour. Training overlap, related cameras and related recordings may be unknown. Research use only. Do not use this work for real safety decisions or emergency alerts.

## Source terms

We distribute no FIRESENSE video, checkpoints or converted models. The teaching videos have their own credits above. The two earlier cards list MIT. The three other cards list AGPL-3.0. The optional local export uses Ultralytics 8.4.226. Check the terms of the framework, model, base model and training data separately before use. The [project license](../LICENSE) does not grant rights to those third-party artifacts.

[FIRESENSE · Nikos Grammalidis, Kosmas Dimitropoulos, Enis Cetin](https://doi.org/10.5281/zenodo.836749) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Flame 640](https://huggingface.co/sumit96verma/fire_detection) · [Fire + smoke 320](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke) · [D-Fire YOLOv8n](https://huggingface.co/tanzfisch/fire-smoke-yolov8n-onnx) · [Lookout YOLO11n](https://huggingface.co/TianchenGuan/FireSmockDetect-models) · [Fire Viewer YOLO26s](https://huggingface.co/fireviewer/yolo26s-flame-smoke-V3-928px-v3-e30/tree/7aa537cdd47be36d628f8a9b5636caa4d98f0799) · [Ultralytics](https://www.ultralytics.com/license) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

## Reproduce the CPU comparison locally

[Check or obtain inputs](../research/plume_fetch.py) · [Collect traces](../research/plume_collect.py) · [Score clips](../research/plume_score.py) · [Small synthetic tests](../test_plume_protocol.py) · [Protocol before scoring](https://github.com/aetherion-dt/aetherion-edge-vision/tree/a788dd74fbe2466d186466d5d8d691aa5be1f683)

Start in the project root. Use a fresh work directory on a local filesystem, Python 3.12.11 and both FFmpeg and ffprobe 8.1.1. The commands below use a POSIX shell and the package versions tested on Apple silicon. Read the source terms first. Each `--fetch` line downloads the selected group. Omit it if you already have those exact files. Without arguments the helper only verifies local bytes. The first unit test run skips tensor checks if NumPy or OpenCV is absent.

```sh
python3.12 -m unittest test_plume_protocol
python3.12 research/plume_fetch.py --fetch archives
python3.12 research/plume_fetch.py --fetch onnx
python3.12 research/plume_fetch.py --fetch checkpoint
python3.12 -m venv work/plume/build-env
python3.12 -m venv work/plume/score-env
build=work/plume/build-env/bin/python
run=work/plume/score-env/bin/python
"$build" -m pip install ultralytics==8.4.226 torch==2.15.0 torchvision==0.29.2 \
  onnx==1.23.2 protobuf==7.37.0 numpy==2.5.5 onnxruntime==1.32.0
"$run" -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
"$build" research/plume_export.py --size 640
"$build" research/plume_export.py --size 928
"$run" research/plume_fetch.py
"$run" -m unittest test_plume_protocol
"$run" research/plume_collect.py first
"$run" research/plume_collect.py second
cmp work/plume/first/scores.json work/plume/second/scores.json
```

The optional conversion reads only a single checksum-pinned checkpoint and extracts numeric EMA arrays. It checks 708 entries against the installed architecture, then compares each graph with its unfused PyTorch reference on two procedural inputs. Both graph sizes were built twice with identical hashes per size. Across all four checks the largest absolute difference was below 0.0053 pixel for coordinates and 0.00000014 for scores. This checks conversion fidelity only. A different export hash stops collection. Do not edit the manifest to force acceptance.

Run names create private directories under `work/plume/`. Use `--resume` only for your own interrupted run with intact, trusted local rows. Use a second empty directory to test reproducibility. Every model sees the same image at a given tick. A score of `-1` means no fresh observation. A gap still takes a slot in the three-position window. A clip with no possible pair is held, even if every visible frame scores zero. Scores are integers scaled by 10,000. Do not compare their numerical values across models as calibrated probabilities.
