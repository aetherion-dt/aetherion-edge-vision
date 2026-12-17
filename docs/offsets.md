**English**　·　[한국어](offsets.ko.md)　·　[日本語](offsets.ja.md)

# Why do two readings of the parking cameras differ by 12 seconds?

[Fixed comparison plan](../research/offsets-plan.json) · [Clip table](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/meva-clip-camera-and-time-table.txt) · [Offset equation](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/clip-table-readme.md) · [Evaluation list](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware/list-of-annotated-meva-clips.txt)

[Open both views](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=pair&at=36.0&clock=filename) · [Inspect the study](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=study) · [Use two local videos](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=local)

[![Camera A at 36 s and B at 30 s with the two pixel change traces](images/offsets/turn.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=pair&at=36.0&clock=filename)

## Try the comparison

- Play the turn in A. Switching clocks keeps A fixed and changes where you look in B. The times refer to the **original files**. Select a view to zoom in, then pan with the arrow keys. The demo does not follow a car or decide whether two views show the same vehicle.
- The **precomputed** traces show the share of pixels whose luma changed by at least 20 over 100 ms. Two peaks can coincide by chance. [See the mobile layout](images/offsets/phone.jpg)
- Select **Try vehicle AI**, choose YOLO11n, YOLO26s or both, then select **Run on both views**. The browser pauses playback and runs real inference on the displayed pair. Seeking or resuming clears the boxes. Zoom affects only the display. First use downloads the runtime and selected weights. Images and filenames stay on the device.
- Under **My videos**, select two supported local files and shift B by up to 60 s in either direction. Playback covers the common interval. Local seek times are approximate. The app does not save the files or include them in a link.

[![The two frames after running both models in Chrome, with YOLO26s selected](images/offsets/direct.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=pair&at=36.0&clock=filename)

We show cars, buses and trucks scoring at least 0.35 and suppress same-class overlaps above 0.50 IoU. YOLO26s also filters proposals inside its graph. Browser decoding can change the boxes at the same timestamp. Counts cannot establish accuracy or rank the detectors. Research only. Never use this for safety decisions.

[![Matched start counts under three clocks with a breakdown by clip pair](images/offsets/study.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=en&view=study)

## Three ways to find the same moment

For one pair of parking views in [MEVA](https://mevadata.org/) on 7 March 2018, the filename for A (G340) starts at 16:55:00. B (G424) starts six seconds later by its filename. Where would you look in B for a moment 40 seconds into A?

| Reading | Seek in B | Calculation |
|---|---:|---|
| Start times in the filenames | 34 s | Assume that B started six seconds later |
| Equal elapsed time | 40 s | Start both files together |
| Documented equation | 46 s | Add the listed 180 frames to A at 30 frames per second |

The first and third answers differ by 12 seconds. The two readings imply opposite directions for the adjustment. Arithmetic alone cannot establish the recording time or a fault in either camera.

Of the 4,220 table rows, 2,275 refer to themselves and 721 have no reference clip. Of the 1,224 rows naming a different clip, 484 have equal start times and 740 have different starts. In all 740, at 30 fps the adjustment implied by the filenames is the negative of the one in the equation. One named target has no matching row of its own.

## Check against action labels

We chose the following comparison after inspecting the table and part of the parking material. We set aside all 16 G340/G424 pairs for exploration. The primary comparison uses the **80 remaining pairs with nonzero offsets**. The other 59 pairs have zero offsets and must give the same count under every clock.

- Compare action onsets in A from 15 s up to, but excluding, 285 s. Under each clock, match to the same action class in B within one second of the predicted time. Each onset can be used once.
- Repeat with tolerances of 0.5 s and 2 s and after rotating the B records by 75, 150 and 225 s. Preserve counts by day and camera pair and disclose pairs without a match under any clock.
- The 80 pairs share 40 time slots. Coinciding labels could describe different events or people. We make no changes to camera timestamps and draw no conclusions about field performance.

Plan SHA-256 `c54752da872ee683d881962cbe3212253c812ce4d6d0378071348f1039c0bd5d`. This check uses action labels only. It never identifies people or links individuals across cameras.

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · Kitware Inc. and the Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt). We derived times and counts from the supplied data. The [code license](../LICENSE) is separate.

## What happened in the 80 comparison pairs?

Using the start times in the filenames gave **373 matches** between starts of the same activity class within one second. Equal elapsed time gave 156 and the documented equation gave 77. The difference of 296 between the filename and equation readings was uneven across pairs.

| Setting | Filenames | Elapsed | Equation | Pairs with no matches under any rule |
|---|---:|---:|---:|---:|
| ±0.5 s | 245 | 60 | 32 | 38/80 |
| **±1 s** | **373** | **156** | **77** | **34/80** |
| ±2 s | 467 | 271 | 184 | 34/80 |
| Rotate B by +75 s, ±1 s | 31 | 34 | 36 | 63/80 |
| Parking examples, ±1 s | 37 | 16 | 17 | 10/16 |
| Equal-start controls, ±1 s | 1,626 | 1,626 | 1,626 | 14/59 |

- The filename reading produced more matches in 43 pairs, fewer in two and the same count as the equation in 35. Nine pairs had no eligible starts on at least one side. We counted 1,919 starts on side A and 1,848 on B, including reuse of the same clips across pairs.
- Grouping by time slot gave 31 increases and nine ties. All six days had a positive difference. Leaving out each day in turn gave differences between 154 and 293. These were staged activities at one facility. Coincidences and different fields of view can both affect agreement.
- From 299 files we retained 11,181 starts after removing 212 duplicate class and frame combinations. We included 19 empty inputs. Earliest-first pairing and an independent dynamic program yielded identical counts.

## Reproduce the counts

[Aggregate](../outputs/offsets.json) · [Counting code](../research/offsets_eval.py) · [Crops and pixel changes](../research/offsets_media.py) · [Source and edits](../media/SOURCES.md#offsets-credits) · [Next experiment](tiles.md)

These offline checks use the published files. Install FFmpeg and ffprobe for the video check. No model is required.

```sh
python -S research/offsets_eval.py
python -S research/offsets_media.py
python -m unittest test_offsets test_offsets_release
```

For a full recount use Python 3.12 with PyYAML 6.0.4. The first three commands use clock metadata and activity annotations. Only the last two need the two original recordings. We compared encodes using FFmpeg 8.1.1. A different encoder build can change file bytes. Keep originals and intermediate files private in `work/offsets`.

```sh
python research/offsets_inputs.py --fetch table
python research/offsets_inputs.py --fetch actions
python -S research/offsets_eval.py --recount
python -S research/offsets_media.py --fetch
python -S research/offsets_media.py --rebuild
```

## Browser checks

We checked 520 pairs each in Chrome 159 and WebKit 26.4. Each preset covers 160 positions, plus 20 at each extreme of ±8 s. In each browser all 1,040 presentation timestamps were within 2 ms of the target. Downsampled RGB edges were closer to the intended FFmpeg frame than to either available neighbor. This checks playback of the published excerpts. The cameras' physical clocks are still unverified.

Use the first two commands with Python 3.9+ to prepare the optional offline profile. The remaining commands use Node.js with Playwright Core, Chrome, WebKit and FFmpeg. Captures require a fresh `work/offsets-captures` directory.

```sh
python offline.py prepare --profile offsets
python offline.py serve --profile offsets --port 8787
```

[http://127.0.0.1:8787/offsets.html?lang=en](http://127.0.0.1:8787/offsets.html?lang=en)

```sh
node research/check-offsets.cjs
INFER=1 node research/check-offsets.cjs http://127.0.0.1:8787/
node research/check-offsets-sync.cjs http://127.0.0.1:8787/
ENGINE=webkit node research/check-offsets-sync.cjs http://127.0.0.1:8787/
node research/capture-offsets.cjs http://127.0.0.1:8787/
```
