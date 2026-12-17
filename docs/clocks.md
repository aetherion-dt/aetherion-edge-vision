**English**　·　[한국어](clocks.ko.md)　·　[日本語](clocks.ja.md)

# Why does the same frame have three different times?

[**Open the last frame**](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=en&view=read&sample=S04&step=4) · [Inspect the next packet](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=en&view=trace&sample=S04&packet=1081) · [Try a model on the other recording](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local&still=s09-3) · [Mobile view](images/clocks/phone.jpg)

In file S04, frame **821** appears **43.315 seconds** into playback. Dividing its zero-based index by the average frame rate gives **33.598 seconds**. The clock visible in the picture advances **170 seconds**. For replay, use the presentation timestamp (PTS). To measure how quickly an alert reached a person, we would also need a verified capture clock and a timestamp at delivery.

[![Three time readings from the same damaged frame. The picture contains a bright band near the bottom.](images/clocks/read.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=en&view=read&sample=S04&step=4)

## Start with the three numbers

| Measurement | How to reproduce it for S04 | What it tells us |
| --- | --- | --- |
| Average rate | 820 × 45.480 s / 1,110 packets = 33.598 s | An estimate that counts decoded frames at a constant rate. |
| File time | Packet 1,080 → decoded frame 821 → PTS 43,315 ms | When to show this frame during playback. The estimate above is 9.717 s earlier. |
| In-picture clock | 18:07:02 → 18:09:52 | Difference between two displayed readings, in whole seconds. Actual elapsed time at the site is unknown. |

Click **Enlarge time display** to read the embedded digits. Choose [S09](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=en&view=read&sample=S09&step=4) at the same decoded frame number. The file times differ by less than 1 ms and the clock display advances 33 seconds. Neither recording establishes clock synchronization. We cannot attribute the discrepancy to a camera fault, acceleration, packet loss in transit or model latency.

## What happens one packet later?

[![Playback inspector at packet 1,081. The final stripe shows the remaining interval without a decoded frame.](images/clocks/gap.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=en&view=trace&sample=S04&packet=1081)

At 43.355 s a packet exists but there is no decoded picture with that PTS. The display withholds a reading. Jump to the next gap, move one packet at a time with the arrow keys, or use **Largest time difference** to return to the largest absolute difference between nominal and file time. Select a recording on the right to inspect its first gap. Each line spans that file's full video track.

| File | Packets | Frames | Missing | Runs | Over 250 ms | Peak difference (ms) |
|:--|--:|--:|--:|--:|--:|--:|
| S01 | 50 | 50 | 0 | 0 | 0 | 0.800 |
| S02 | 2638 | 2638 | 0 | 0 | 0 | 0.635 |
| S03 | 338 | 186 | 152 | 4 | 148 | 4160.077 |
| S04 | 1110 | 821 | 289 | 11 | 626 | 9717.162 |
| S05 | 179 | 179 | 0 | 0 | 0 | 0.894 |
| S06 | 997 | 997 | 0 | 0 | 0 | 0.946 |
| S07 | 607 | 607 | 0 | 0 | 0 | 40.909 |
| S08 | 610 | 610 | 0 | 0 | 0 | 39.348 |
| S09 | 1813 | 1813 | 0 | 0 | 0 | 0.712 |
| S10 | 1644 | 1644 | 0 | 0 | 0 | 1.895 |
| S11 | 1556 | 1510 | 46 | 1 | 107 | 1849.308 |

The 11 files have **11,542** video packets and **11,055** decoded frames. Three files account for all **487** missing timestamps. For **881** decoded frames the two file times differ by more than 250 ms. This illustrative tolerance was chosen during exploration. These are observations from one decoder configuration. The sample was selected for diagnosis, with no event labels, no independent sites and no confirmed event-free hours.

The packet clock starts at zero and uses integer milliseconds. For these files only, packet PTS are unique and increasing, and all decoded PTS occur in that list. Consecutive missing packets form a run from the first missing timestamp up to, but excluding, the next decoded timestamp or video stream end. A gap between packet timestamps alone does not count as a missing picture. The player does not extrapolate an event into a gap. Another decoder may recover different pictures or conceal damage.

## What can the browser detect at this distance?

[![Chrome running YOLO26s on a public construction still. NMS and SCAHI F2 select slightly different boxes.](images/clocks/inference.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local&still=s09-3)

[Open S09 at 32.886 seconds](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local&still=s09-3) and press **Analyze this frame**. Pick YOLO26s or YOLO11n. Each takes one full image and four overlapping tiles. Compare the same model outputs under different box merging rules. Selecting another model starts a new comparison when you run it. The score cutoff of 0.005 keeps weak proposals visible. Background objects can receive boxes.

The selected box is your reference. IoU here measures how much the other candidate overlaps it. No reference labels exist in this example. You cannot infer accuracy, head count or hard-hat compliance from these boxes. We left the visibly damaged final picture of S04 out of the example picker after visual inspection. Earlier stills may also contain artifacts.

The clock panels replay precomputed timing data. No model runs until you select the separate browser analysis. The web page accepts only seven predefined public image codes in its address. Selecting a local file or camera clears that reference. Private images stay in the tab. See [inference, weight terms and privacy](tiles.md) and [how prior use is checked](../research/field-intake.md).

## Selection, rights and limits

Arman Keresh · [IITU Multi-Temporal Building Floor-Count Dataset, v1](https://data.mendeley.com/datasets/ww7rt2rnk6/1) · 2026-06-01 · [DOI 10.17632/ww7rt2rnk6.1](https://doi.org/10.17632/ww7rt2rnk6.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

We inspected the central directory and retrieved individual members over byte ranges. Among 108 MP4 or MOV entries outside `__MACOSX`, we selected the smallest uncompressed member per six-digit filename prefix. Ties use the earlier ZIP header. This favors small files. The 11 filename groups do not determine the recording dates. All show the same construction site. The author describes an intended use in floor-count research.

Each of the eleven member lengths and CRC-32 values matched its directory entry. We computed SHA-256 for these members, a total of 91,275,302 bytes. The hash for the full ZIP in the [receipt](../research/site-clock-inputs.json) comes from the publisher. We did not retrieve the whole ZIP. The [stills](../outputs/site-stills.json) are crops from two recordings with the clock display transcribed manually. The [time records](../outputs/site-clock.json) contain no pixels. [Image credits and modifications](../media/SOURCES.md#clock-credits) · [Code license](../LICENSE).

## Repeat the checks

Run from the project root. The first checks require Python 3.12 and a recent Node.js. No recordings, model weights or network are needed. Python recomputes counts and time differences. JavaScript independently checks every packet and all public links into the frame inspector.

~~~sh
python3.12 -S research/site_clock.py
python3.12 -S research/site_frames.py
python3.12 -S research/field_intake.py history
python3.12 -S -m unittest test_site_clock test_field_intake
node research/check-clocks.cjs
~~~

Optional full replay uses FFmpeg and ffprobe 8.1.1. Set `IITU_ZIP` to the local path of the original release ZIP after checking the terms. The archive route verifies the entire file before opening it. Our local replay used `--members` with the same eleven pinned members. That route takes a directory with `sample-001.mp4` through `sample-011.mp4` in receipt order, with unchanged member bytes even when the original extension was MOV.

~~~sh
python3.12 -S research/site_clock.py --archive "$IITU_ZIP" --threads 1
python3.12 -S research/site_clock.py --archive "$IITU_ZIP" --threads 2
python3.12 -S research/site_frames.py --archive "$IITU_ZIP"
~~~

With [the offline offsets pack](offsets.md) running on port 8787, Playwright Core, Chrome and WebKit, verify direct inference and save new captures. The capture command expects a fresh output directory at `work/clocks-captures`. WebGPU availability and still decoding vary by device.

~~~sh
CLOCKS_LIVE=1 node research/check-clocks.cjs http://127.0.0.1:8787/
ENGINE=webkit CLOCKS_LIVE=1 node research/check-clocks.cjs http://127.0.0.1:8787/
node research/capture-clocks.cjs http://127.0.0.1:8787/
~~~

[Timing implementation](../research/site_clock.py) · [Still extraction](../research/site_frames.py) · [Browser checks](../research/check-clocks.cjs) · [Capture script](../research/capture-clocks.cjs)

**Research and education only. Do not use these demonstrations for safety decisions.**
