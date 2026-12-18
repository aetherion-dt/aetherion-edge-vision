[**English**](indoor.md) · [한국어](indoor.ko.md) · [日本語](indoor.ja.md)

# A flame on camera, a gap in the sensor log

[Open the experiment](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&take=R22&frame=275) · [Try the dry ice scene](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&take=R15&models=1) · [Compare days](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&sensors=0&mat=R32&ctrl=R27#inCompare)

**[Why a score rose when every pair tied](indoor-windows.md)** · [Try the change](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&rank=C&precision=cut#iwChart)

> Research and teaching only. Never use these scores for safety decisions or emergency alerts.

At 11 seconds the flame is still visible. The six plots on the right stop together. **The dashes mark insufficient data.** The camera score stays visible, and the joint analysis leaves this five-second block out.

![Two detectors looking at the same flame in a browser, with the gap in the sensor readings on the right](images/indoor/replay.jpg)

## Try two models on your device

1. Open one of six short, silent excerpts. Choose one of three marked times, or pause on any frame. The CPU plots use a frame from the original recording every five seconds. The cursor follows the nearest marked instant. Playback alone never starts an AI model.
2. Select **Run AI**. The browser downloads the chosen ONNX models and runtime on demand. Both models use the paused 1280 × 720 frame, then the same 640 × 360 area within it. **1× / 2×** switches the image, scores and boxes. The detail area was selected by hand for each clip. Cropping discards context and cannot recover missing detail.
3. Select **Settings** to change the target, model pair or execution provider. A solid box marks model A and a dashed box marks B. Only the highest score per model for the chosen class can draw a box, at 0.25 or above. Move to another frame and the live results clear. For another source, open [a local video or webcam](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=local&task=smoke&lang=en).

<img src="images/indoor/phone.jpg" width="330" alt="Dry ice in the 2× view, with two smoke signals from a live Chrome run">

**Why the boxes can mislead.** This is a dry ice experiment. In the pictured Chrome run, set to D-Fire and Lookout, both models crossed the smoke cutoff on the crop. Try the full view. A score measures the model’s response to this particular input. It cannot identify a substance or give the probability of a fire. The plots keep their original CPU values, even when you run different models on the re-encoded excerpt.

| Scene | What to look for |
| --- | --- |
| [R22 · Polyurethane](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&take=R22&frame=275) | A visible flame persists through the sensor gap. |
| [R03 · Cotton rope](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&take=R03) | Watch what the crop removes around a small flame. |
| [R15 · Dry ice](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&take=R15&models=1&zoom=2) | Does a transient smoke score persist? |
| [R28 · Humidifier](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&take=R28) | Mist from an appliance in a control session. |
| [R23 · Wood](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&take=R23) | Haze cannot establish an ignition time. |
| [R33 · Obstructed view](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&take=R33) | Little changes in the picture. Check the infrared channels. |

## What changes when a signal must repeat?

[Explore the 33 sessions](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&record=R22&slot=51#inExplore) and change the model, cutoff or number of observations. In the camera-only count, a five-second block is marked if either class reaches the cutoff. Lookout supplies smoke only. We count a session once, even if many blocks are marked.

![Camera signals for 24 material sessions and nine controls, with a shaded gap and a visible camera trace in R22](images/indoor/gap.jpg)

| At 0.25 | Material sessions marked, once → twice in a row | Controls marked, once → twice in a row |
| --- | ---: | ---: |
| Flame 640 and Fire + smoke 320 | 21 → 20 of 24 | 0 → 0 of 9 |
| D-Fire YOLOv8n | 23 → 22 of 24 | 2 → 0 of 9 |
| Fire Viewer YOLO26s 640 | 22 → 21 of 24 | 1 → 0 of 9 |
| Fire Viewer YOLO26s 928 | 22 → 21 of 24 | 1 → 0 of 9 |
| Lookout YOLO11n | 7 → 5 of 24 | 1 → 1 of 9 |

For YOLO26s at 928 pixels, the dry ice signal in R15 disappears under the repeat rule. One material session loses its mark too. **The workbook describes the session. It does not say which frames show flame or smoke.** These counts cannot establish event precision, recall or detection delay. Repeated marks can involve different locations or classes.

## Does adding physical measurements help on a different day?

We kept all recordings from one date out of training, repeating this for each of five dates. Only two dates had both kinds of experiment. Within each date, we counted the pairs in which the material session scored higher than the control. No pair tied.

| Input | Aug 4 · 1 × 4 | Aug 10 · 6 × 5 | Mean of the two daily AUCs |
| --- | ---: | ---: | ---: |
| Camera | 4 / 4 | 26 / 30 | 93.3% |
| Six physical channels | 4 / 4 | 30 / 30 | 100.0% |
| Camera and six channels | 4 / 4 | 30 / 30 | 100.0% |
| Recording length alone | 4 / 4 | 28 / 30 | 96.7% |

The planned difference between camera plus sensors and camera alone was **0 on Aug 4 and 4/30 on Aug 10**, or **+6.7 percentage points** with each day weighted equally. Sensors alone separated the same pairs. Dropping the empty room from scoring without retraining changed the mean difference to +8.3 points. The 34 pairs share recordings. They are dependent.

**Length alone ranked 28 of 30 pairs correctly on Aug 10.** The schedule, light and shared room may all matter. Even with the full pair count, the combined score was below zero for two material sessions, R23 and R32. Perfect ordering on these dates can coexist with misses at a fixed cutoff. This study cannot establish an advantage at another site.

[Start with camera only](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&sensors=0&mat=R32&ctrl=R27#inCompare). The four reversed pairs all involve R32 or R33, the two obstructed recordings. Turn on **Camera + sensors**, select a cell, then open either recording. The browser recomputes 132 held-out scores before it shows the table. Other combinations of channels are exploratory.

![A within-day grid with the four reversed camera-only pairs and a duration check](images/indoor/pairs.jpg)

## How the comparison works

- **Files and time.** We audited 28 long camera files in [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1). We grouped 33 sensor sessions using the workbook and paired logs. These differ from the edited sequences in the [data paper](https://doi.org/10.1038/s41597-026-06810-6). Of 4,584 complete five-second blocks, 4,565 had enough sensor samples. Nineteen consecutive blocks in R22 did not. We made no substitutions.
- **Clock check.** For each block we read the date and time printed on a keyframe, preferring second 2, then 1, then 3. The observed differences from the preferred second were −1 for 2,282 frames, zero for 2,295 and +1 for seven. This check cannot establish physical synchronization. We masked the clock and room text before the CPU runs. A damaged tail outside the experiment was excluded in advance. [Inspect the time-shift check](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en#inTiming) for delays of −30, 0 and +30 seconds. The correlations cannot estimate alarm latency.
- **Signals.** A block needs at least 40 rows in every second. We kept the lower median of six raw channels over that block. Values are in device units. The camera features are the 95th percentiles of the two YOLO26s 928 scores. Each sensor contributes its 95th minus 5th percentile. The features summarize a session and discard temporal order.
- **Fitting.** We used training means and scales only, gave the two classes equal total weight and fitted a ridge model with penalty 0.25. We tested recording length separately. Same-day AUC gives a tie half credit. The two dates get equal weight. The model treats a score of zero or more as a mark in the separate threshold check.
- **Repetition.** Two clean extractions and two CPU runs each produced 27,504 model calls on the same machine. The scalar traces and pooled digests matched exactly. In an earlier interrupted attempt the decoder stopped after 1,068 completed calls. No partial scores were used. We fixed the frame selector and checked all source timestamps again. The illustrations were chosen after scoring.

[Protocol committed before inference](https://github.com/aetherion-dt/aetherion-edge-vision/blob/3ecab2eb480c64bab5e94fd6a3e41fce27120ac5/research/indoor-plan.json) · [Source manifest](../research/indoor-sources.json) · [Time grid](../research/indoor-grid.json) · [Run records](../research/indoor-runs.json) · [Scalar traces](../outputs/indoor-traces.json) · [Results](../outputs/indoor-study.json)

## Reproduce it

From the repository root, verify the published scores without downloading video or weights. The scoring environment below runs on Python 3.12.

```sh
python3.12 -m venv work/indoor/env
py=work/indoor/env/bin/python
"$py" -m pip install numpy==2.2.6
"$py" -W error research/indoor_score.py
"$py" -m unittest test_indoor_clock test_indoor_score test_indoor_release
```

To collect everything again, use a fresh directory for each extraction. The reference used Apple silicon, Python 3.12.11, bsdtar, FFmpeg and ffprobe 8.1.1 with libx264. Download `MmodalFire.rar` from the [versioned record](https://springernature.figshare.com/articles/dataset/MmodalFire_A_Multimodal_Dataset_Comprising_Video_and_Physical_Sensing_Data_for_Detecting_Indoor_Fires/28804448/1). Save it under `work/indoor/`. Review the model terms and use [the graph preparation steps](plume.md) for `onnx`, `checkpoint` and the two exports. You can skip the FIRESENSE archives. Other systems or dependency versions may differ. The strict score check expects the reference environment recorded in the trace.

```sh
"$py" -m pip install opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
for pass in a b
do
  "$py" research/indoor_clock.py --cache "work/indoor/cache-$pass" \
    --extract work/indoor/MmodalFire.rar
  "$py" research/indoor_collect.py --cache "work/indoor/cache-$pass" \
    --output "work/indoor/pass-$pass.json"
done
cmp work/indoor/pass-a.json work/indoor/pass-b.json
"$py" research/indoor_score.py --input work/indoor/pass-a.json work/indoor/pass-b.json
"$py" research/indoor_media.py --cache work/indoor/cache-a
```

For the web checks, use the local `plume` profile, a system installation of Chrome and `playwright-core`. The check runs video and model tests and simulates corrupt responses inside the test browser. The capture script saves the real UI in all three languages.

```sh
python3 offline.py prepare --profile plume
python3 offline.py serve --profile plume --port 8787
```

In a second terminal at the repository root, run the following commands.

```sh
INFER=1 node research/check-indoor.cjs http://127.0.0.1:8787/
node research/capture-indoor.cjs http://127.0.0.1:8787/
```

## Source and rights

Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang, Gang Wang. [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1), Figshare, 2026-03-28. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

We removed the edges with overlaid text, resized and re-encoded six silent excerpts at 25 fps, and extracted posters. All clips contain 301 frames. We checked every source presentation timestamp. Retiming changed the relative clock by at most 4 ms. The plots, scores and screenshots also derive from this data. [Edits and frame map](../outputs/indoor-media.json) · [Attribution](../media/SOURCES.md).

The [code](../LICENSE) is Apache-2.0. Model weights are separate. The [model records](../research/plume-plan.json) list MIT for the two earlier models and AGPL-3.0 for D-Fire, Lookout and Fire Viewer. Check the underlying models and tools before reuse. We distribute neither the weights nor the full recordings.
