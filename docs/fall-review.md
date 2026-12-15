# When a fall alert starts and how long it lasts

[English](fall-review.md) · [한국어](fall-review.ko.md) · [日本語](fall-review.ja.md)

[Compare at 3.80 s](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76) · [126 source recordings](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&method=trend&iou=0.3&tail=plus800#analysis) · [Input reproducibility](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en#repro) · [Live monitor](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=en)

**Both methods matched the same 34 falls. Their alarms during everyday activities were different.** Among 65 daily clips, the single-frame method raised alarms in 18 and the motion-history method in 28. Extending alarms can increase their overlap with a reference while leaving every first alert unchanged. We measured both the number of alarms and the time people would spend under alarm.

## Start with one recording

[![At frame 76, the single-frame card shows daily activity while the motion-history card shows a fall alert. Both use the same pose.](images/fall-review/player.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76)

1. Click the first-alert times to move between 3.80 s and 4.20 s. In this [backward fall](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76), motion history raised the first alert 0.40 s earlier. That difference describes this example.
2. Choose **2.5 Hz · A** to start at 0 s, or **B** to start at 0.20 s. Both sample every 0.40 s. The video still runs at 20 fps. The pose clock shows the most recent observation. Until the first sample, the display stays empty.
3. Toggle **Mask joints in bottom 35%**. This removes joints after pose extraction. A physical obstruction can also affect the detector itself, which this experiment cannot measure. Grey stripes mark missing inputs. Purple stripes mark scores too close to decide.
4. Each colored band shows sample decisions. A thin line below joins alarms separated by at most 0.30 s. Blue shows the published annotation. The [fall from a seat](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=seated) has no complete time bounds and is excluded from scoring. Daily examples contain no annotated falls.

**Replay and live inference.** The six examples use decisions computed in advance on the distributed silent videos. Opening the [skeleton-only link](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76&mode=pose) requests no MP4. It loads limb diagrams without face points, timing and decisions. Switching to that view after watching video may leave previously loaded media in the browser cache. [Mobile view](images/fall-review/mobile.jpg) · [Sources and changes](../media/SOURCES.md#fall-review-examples)

Select **Start AI** in the [live monitor](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=en) for actual browser inference. On the public forward, backward and seated falls, choose a possible fall and then **Compare at this time**. Review up to five seconds on either side, without wrapping at the clip boundary. The purple marker is the monitor alert. Select **Monitor alert** to jump back to its frame. The two cards show separate precomputed classifiers. Channels keep running. Browser Back and **Back to monitoring** preserve the filters. Local files, webcams and composite scenes never open this event comparison.

## What happened on 126 source recordings

We trained on 100 [CAUCAFall v5](https://data.mendeley.com/datasets/7w7fccy7ky/5) clips and used [v2.1 interval labels](https://zenodo.org/records/13354453) for [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) recordings of participants 2–4. We excluded two falls with incomplete bounds. This is a **retrospective analysis** of previously examined source poses. The six replays add no trials. Three participants provide little evidence about performance at a new site.

| Primary setting | Single frame | Motion history |
|---|---:|---:|
| Matches among 61 falls | 34 | 34 |
| Unmatched alarms across all clips | 85 | 105 |
| Event precision / recall | 28.6% / 55.7% | 24.5% / 55.7% |
| Median delay among matches | 0.65 s | 0.60 s |
| Withheld sample decisions | 1,124 / 5,411 | 1,470 / 5,411 |
| Daily clips with alarms | 18 / 65 | 28 / 65 |
| Daily alarm count / time | 33 / 71.8 s | 55 / 95.8 s |

The primary setting uses 5 Hz, no added mask and temporal intersection over union (tIoU) ≥ 0.3. We credit only the best qualifying overlap per fall. Extra fragments and duplicates count as false positives. Both methods see the same poses at the same times. Motion history can also use the preceding 1.5 s. In the daily clips, 16 triggered both methods, two triggered only the single-frame method, 12 triggered only motion history and 35 triggered neither.

**A first alarm and a matched alarm can start at different times.** The first alarm preceded the annotation in nine clips for the single frame and 11 for motion history. In 29 and 30 respectively it began in the first second, from onset up to but excluding 1.00 s or the annotation end, whichever came first. Across the 34 shared matches, the single frame led in ten, motion history led in five, and 19 tied. The median within-pair difference was 0 s. Source times use a nominal 0.20 s grid. We measure [browser processing time separately](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en).

**The 27 shared misses.** With motion history, all alarms in 17 clips were shorter than 30% of the annotation. They could never qualify even with perfect placement. Seven clips had no alarm and three had another mismatch. The same breakdown for the single frame was 17, six and four.

| Sampling | Single-frame matches | Motion matches | Shared | Motion decisions withheld |
|---|---:|---:|---:|---:|
| 5 Hz | 34 | 34 | 34 | 27.2% |
| 2.5 Hz A | 31 | 32 | 30 | 27.1% |
| 2.5 Hz B | 32 | 32 | 32 | 26.9% |
| Masked, 5 Hz | 4 | 4 | 3 | 33.7% |
| Masked, 2.5 Hz A | 4 | 4 | 2 | 33.5% |
| Masked, 2.5 Hz B | 3 | 4 | 3 | 33.9% |

## Changing only the closing time

[![With an extra 0.8 s, matches rose from 34 to 45 and daily alarm time from 95.8 to 129.0 seconds.](images/fall-review/analysis.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&method=trend&iou=0.3&tail=plus800#analysis)

We already knew the baseline counts and miss categories. We specified [five closing rules](../research/paired-alert-plan.json) before calculating the duration comparison. After the original merge, keep the end unchanged, extend by 0.20, 0.40 or 0.80 s, or extend by up to 0.40 s and stop at the first withheld sample. Clip at the recording end, then combine touching or overlapping intervals. The 0.30 s merge runs only once.

With motion history, adding 0.80 s raised matches **from 34 to 45**. The same 28 daily clips triggered. Joining fragments reduced daily alarms from 55 to 40 while increasing their total time from 95.8 to 129.0 s. Across all clips the alarms covered another 54.0 s of withheld decisions. First alarm times stayed fixed. We kept the original default.

## Why the same files yielded different decisions

We extracted 201 frames from the six replays and compared two Python environments on one computer. Full sampling and both half-rate phases, with and without the mask, give 1,608 paired sample decisions across the two methods and 72 alarm timelines. The table counts **differences between the environments**.

| Preprocessing | Decoded frames | Resized frames | Decisions | Alarm timelines |
|---|---:|---:|---:|---:|
| Local defaults | 201 | 201 | 27 | 4 |
| Same decoder | 0 | 201 | 4 | 1 |
| Same decoder and resize | 0 | 0 | 0 | 0 |

We checked the 20 fps presentation timestamps. The clips specify full range but no conversion matrix. We used BT.601 in FFmpeg 8.1.1 and resized to 640×360 with OpenCV `INTER_LINEAR_EXACT`. This follow-up concerns two builds on one host. Agreement here cannot establish accuracy or guarantee reproducibility across devices or browsers.

## Check or reproduce the results

**Check the public files.** From the repository root, use Python 3.12 and NumPy. Ten tests check timing, digests and aggregate consistency without pose caches, weights or video decoding. After installing dependencies you can run them offline. Start the server and open the [local page](http://127.0.0.1:8787/fall-review.html?lang=en).

~~~sh
python3.12 -m venv work/verify-alerts
. work/verify-alerts/bin/activate
python -m pip install numpy==2.2.6
python -m unittest test_alert_review
python quickstart.py --no-open --port 8787
~~~

**Recompute from the sources.** In another shell, follow the [earlier reproduction guide](pose-actions.md) to set up and activate `work/pose-env`. You need the training and evaluation pose caches, verified annotations, the pinned `work/ab/multi.onnx`, FFmpeg and ffprobe. Use fresh output paths each time. A mismatch in the source pose digest stops these checks. If it changes, use the earlier study’s `--reproduction` option to document input differences first. The playback JSON includes the software versions.

~~~sh
python research/paired_alerts.py work/paired-check.json
cmp work/paired-check.json outputs/paired-alerts.json
python3.12 -m venv work/render-env
work/render-env/bin/python -m pip install numpy==2.5.5 opencv-python==5.1.0.95 onnxruntime==1.32.0
work/render-env/bin/python research/alert_playback.py work/replay-check --fetch
cmp work/replay-check/alert-playback.json outputs/alert-playback.json
work/render-env/bin/python research/playback_inputs.py work/pose-env/bin/python work/input-check.json
cmp work/input-check.json outputs/playback-inputs.json
~~~

**Exercise the interface.** Use Chrome and the Node.js package `playwright-core`. The first two checks use the local server on 8787. For the last one, run `python offline.py prepare --profile all`, then `python offline.py serve --profile all --port 8788` in a separate terminal. The [offline launcher](../offline.py) supplies verified weights. This test runs actual browser inference on four public videos and checks the return to monitoring. Chrome uses synthetic camera devices.

~~~sh
node research/check-fall-review.cjs http://127.0.0.1:8787/
node research/capture-fall-review.cjs http://127.0.0.1:8787/ work/replay-screens
node research/check-fall-monitor.cjs http://127.0.0.1:8788/
~~~

In [replay decisions](../outputs/alert-playback.json), F means fall, D daily activity, X insufficient input and U insufficient score margin. The [paired results](../outputs/paired-alerts.json) cover six input settings × three thresholds × two methods × five closing rules. [Input checks](../outputs/playback-inputs.json) · [Baseline alarms and holds](../outputs/alert-study.json) · [Protocol](../research/validation-protocol.md) · [Data manifest](../research/data-manifest.md)

**Credits and terms.** [Project code](../LICENSE) uses Apache-2.0. CAUCAFall by Eraso et al. and GMDCSA-24 by Alam et al. use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep [video and screen credits](../media/SOURCES.md#fall-review-examples) with the material. The [YOLO26n Pose ONNX](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) weights have a separate AGPL-3.0 license and are downloaded separately. This demo is for research and teaching.
