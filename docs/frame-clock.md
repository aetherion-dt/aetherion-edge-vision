# Which video frame did the browser model actually use?

[English](frame-clock.md) · [한국어](frame-clock.ko.md) · [日本語](frame-clock.ja.md)

[Compare frame times](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#frame-time) · [Change the visible rows](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#viewport-test) · [Measure in this browser](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=en)

**On one Mac, the timestamp of the frame used for inference differed from the playhead by at least 25 ms on 1,057 of 1,406 updates (75.2%).** We excluded cameras and user files. This pilot is separate from the [70 archived runs](channel-cadence.md).

## Try your own device

1. Open the [timing lab](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=en) and choose **Start AI**. The browser downloads model files on first use.
2. Select CH 04 in the frame timing panel. Compare the timestamp of the frame copied for inference with the player position at capture. The other group shows elapsed time from capture until the worker completes and the page writes the result.
3. Scroll until all four videos fit on screen, then switch channels. Closing the panel clears the readings. A dash (—) means the browser did not supply a frame timestamp. The motion model continues to use the playhead.

[![Chrome measuring the media timeline and processing time for a single update on channel four.](images/frame-clock/live.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=en)

We read `timestamp` from the same `VideoFrame` that the page copies onto the inference canvas. It releases the frame immediately after the copy. We read `video.currentTime` just before capture. Both values describe a position in the video. The difference has a separate meaning from processing time or display latency.

[W3C WebCodecs](https://www.w3.org/TR/webcodecs/#videoframe-interface) · [MDN VideoFrame.timestamp](https://developer.mozilla.org/en-US/docs/Web/API/VideoFrame/timestamp) · [MDN VideoFrame.close()](https://developer.mozilla.org/en-US/docs/Web/API/VideoFrame/close)

## Four runs with the same clips

We ran four public videos at normal speed on Chrome 159.0.8154.59 with ONNX Runtime Web using WASM. The viewport was 1440×1024. The channels covered fire, vehicles, hard hats and pose, in that order. Each trial used a fresh browser. We waited for at least 3 updates on each channel before recording 60 seconds.

[![Channel updates and median absolute time differences across four trials.](images/frame-clock/channels.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#frame-time)

| Run | Schedule | Fire | Vehicle | Hard hat | Pose | New pose scores | Median absolute difference | 95th percentile |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | Round robin | 90 | 88 | 88 | 88 | 0 | 73 ms | 180.3 ms |
| 2 | Adaptive | 58 | 59 | 59 | 175 | 157 | 92 ms | 185.9 ms |
| 3 | Adaptive | 58 | 59 | 59 | 173 | 155 | 95.8 ms | 198 ms |
| 4 | Round robin | 89 | 88 | 87 | 88 | 0 | 60.2 ms | 181.9 ms |

With adaptive scheduling we saw more fresh motion scores and fewer vehicle updates, down from 88 to 59. The counts show opportunities to analyze a frame. They do not say how many vehicles or falls the models missed.

- The median absolute difference between the two media times was 91.1 ms. The 95th percentile was 182.5 ms. At 20 fps, one frame spans 50 ms. We used 25 ms as a descriptive threshold.
- Median elapsed times were 173.6 ms from capture to the worker response timestamp, 0.3 ms from that timestamp to the page update and 174.0 ms end to end. Medians of individual steps need not add up to the median total. We did not measure physical display latency.
- We recorded 116 loop boundaries and discarded 27 late responses. We observed 0 updates from an earlier segment after a boundary.
- **Post hoc diagnostic.** We checked the 550 ms gap threshold on 484 consecutive pose input pairs within the same segment. Only the playhead crossed the threshold on 4 pairs. Only frame time crossed it on 3. This calculation cannot establish that 7 alerts changed. It does not rerun the temporal model.

[Plan](../research/frame-clock-plan.json) · [Update records](../research/frame-clock-runs.json) · [Summary](../outputs/frame-clock.json) · [Runner](../research/measure-frame-clock.cjs)

## Follow-up with different scroll positions

The lower row had larger differences in the first pilot. For the follow-up we held the clips, channels, models and round-robin schedule fixed. We tested the top row alone, both rows and the bottom row alone in all 6 possible orders. We waited 4 seconds after each scroll and measured for 30 seconds, checking all four video rectangles against the viewport at every update.

In every condition we reserved at least 160 pixels of height for the timing panel and disabled smooth scrolling and scroll anchoring. Playback continued while we scrolled.

[![Interactive diagram of measured time differences for video elements inside and outside the viewport. No video frames are included.](images/frame-clock/viewport.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#viewport-test)

| Channel | Visible row only | All four visible | Outside viewport | Median paired difference |
|---|---:|---:|---:|---:|
| Fire | 24.25 ms | 18.6 ms | 163.75 ms | +141.5 ms |
| Vehicle | 23.75 ms | 22.05 ms | 165.7 ms | +140.05 ms |
| Hard hat | 22.85 ms | 21.05 ms | 161.85 ms | +140.1 ms |
| Pose | 19.9 ms | 22.65 ms | 160.7 ms | +139.8 ms |

**Across 3,172 updates, the offscreen median was larger in 24 of 24 paired comparisons.** The first three value columns give the median of 6 session medians for each condition. For the last column we first subtracted the single visible row median from the offscreen median within each session. We then took the median of those differences. The all-visible condition is a separate control.

These observations come from repeated playback on one device and browser. A video element inside the viewport may still be covered by other elements. We cannot infer a browser mechanism, performance on other devices or detection accuracy. Record the viewport size and scroll position when comparing results.

[Follow-up plan](../research/viewport-plan.json) · [18 measurement blocks](../research/viewport-runs.json) · [Paired results](../outputs/viewport-study.json) · [Runner](../research/measure-viewport.cjs)

## Reproduce the reports

Run the following with Python 3.10 or later. These offline commands recalculate the published numbers and check the chart data without loading models. In a Git clone with the measured revisions, add `--git-sources` to the verification commands to compare the original code.

~~~sh
python3 research/verify_frame_clock.py
python3 research/verify_viewport.py
python3 -m unittest -q test_frame_clock test_viewport
~~~

To collect new observations, follow the [full profile setup](hardware.md). Use Chrome, Node.js and `playwright-core`. Keep the tab in the foreground and the window fixed. Each run writes to a named folder under `work/`. Choose unused names for fresh measurements. Check the terms for code, [footage](../media/SOURCES.md) and [model weights](../browser-models.json) separately.

The live monitor now has stricter checks for interrupted inputs. To reproduce the original measurements, run the two blocks below from the project root in separate terminals. The [replay tool](../research/clock_replay.py) checks 46 source files and restores the [measured monitor script](../research/clock-v1/dispatch.js.txt) into a new folder. Use only the four bundled clips there. Open the main demo for files or cameras. If you have already prepared the folder, skip the first line.

~~~sh
python3 research/clock_replay.py
cd work/clock-v1
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

~~~sh
cd work/clock-v1
node research/measure-frame-clock.cjs http://127.0.0.1:8787/ local-clocks
python3 research/verify_frame_clock.py --run local-clocks
node research/measure-viewport.cjs http://127.0.0.1:8787/ local-view
python3 research/verify_viewport.py --run local-view
~~~

The [interruption test](../research/check-frame-clock.cjs) uses deliberately delayed mock responses, a public clip selected through the file picker and Chrome’s synthetic camera. It is separate from the measured runs. Physical camera removal and long sleep cycles still need hardware tests.
