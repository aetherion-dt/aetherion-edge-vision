**English**　·　[한국어](source-clock.ko.md)　·　[日本語](source-clock.ja.md)

# Why does a 20-second video come out to 0.02 seconds?

[**Compare the clocks ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=walkway&using=avg#source-clock)　·　[Inspect the long gap](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=factory4&using=avg&packet=21#source-clock)　·　[Excluded time-lapse](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=park&using=avg#source-clock)

In the airport file, ffprobe 8.1.1 reports `avg_frame_rate = 30000/1`. Dividing 599 intervals by that number gives 0.01997 seconds. Its 600 video packets actually span **19.987 seconds** from the first presentation timestamp (PTS) to the last. Switch to `r_frame_rate = 30000/1001` and the error falls below 1 ms for this file. In the station concourse file both fields give the same misleading estimate.

![Chrome capture comparing 19.987 s with 0.020 s](images/source-clock/airport.jpg)

We verified original bytes and read the video packet clocks of nine files. **Eight candidates, one excluded time-lapse, zero independent field registrations and zero reviewed hours without events.** No one has visually assessed this sample for our study. No detections were run. The demo displays relative intervals and a calculation. The page does not request the nine videos.

## One interval is enough to change the result

Select the second example. The bar at packet 22 represents 68.984 ms. Each of the other 226 gaps is 40 ms. Choose the reported average. The final estimate misses by only 0.127 ms, but at packet 22 it is off by 26.315 ms. The file does not tell us why the gap is longer. A small end error can hide a larger local shift.

<details>
<summary>Phone capture at packet 22 with the 24 fps assumption</summary>

<img src="images/source-clock/interval.jpg" width="345" alt="A 68.984 ms interval on a phone">

</details>

## Nine source clocks

Each link opens the final packet with the reported average selected. Error is the estimated elapsed time minus the PTS span. Positive means late. We also compare the factory files with the 24 fps stated in the release description. A dash means the assumption is not attributed to that source. The viewer lets you try it as a hypothetical case on any file.

| File | Packets | PTS span (s) | avg_frame_rate | Error (ms) | At 24 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Factory 01](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=factory1&using=avg&packet=322#source-clock) | 323 | 12.968184 | 2483/100 | 0 | +448.483 |
| [Factory 02](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=factory2&using=avg&packet=299#source-clock) | 300 | 11.960000 | 25/1 | 0 | +498.333 |
| [Factory 03](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=factory3&using=avg&packet=238#source-clock) | 239 | 9.585179 | 2483/100 | 0 | +331.487 |
| [Factory 04](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=factory4&using=avg&packet=227#source-clock) | 228 | 9.108984 | 2918400/117107 | −0.127 | +349.349 |
| [Airport](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=walkway&using=avg&packet=599#source-clock) | 600 | 19.987000 | 30000/1 | −19967.033 | — |
| [Underpass](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=tunnel&using=avg&packet=2448#source-clock) | 2449 | 97.920000 | 25/1 | 0 | — |
| [Concourse](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=concourse&using=avg&packet=604#source-clock) | 605 | 10.209000 | 21902/339 | −860.265 | — |
| [Parking](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=parking&using=avg&packet=1909#source-clock) | 1910 | 63.633000 | 30/1 | +0.333 | — |
| [Time-lapse](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=park&using=avg&packet=920#source-clock) | 921 | 30.697000 | 2997/100 | +0.364 | — |

## Which clock can we use?

Use `(PTS[n] − PTS[0]) × time_base`. For comparison use `n ÷ rate` with a zero-based ordinal n. The screen numbers packets starting at 1. One packet can differ from one distinct exposure. An accurate playback timeline does not establish wall time, clock alignment across cameras, inference delay or the time when the browser painted a frame. A time-lapse can have an almost perfect playback clock.

All nine selected streams had strictly increasing video packet timestamps in read order. Reject missing, reordered, repeated, flagged or widely spaced packets in this narrow check. This excludes some valid streams. For WebM or Matroska with no video duration, use at most the first-to-last video span, capped by the container end. Never add a guessed final frame duration or audio tail. Re-encodes, shared participants, scale, site independence, permissions and event labels still require review.

FFmpeg · [AVPacket](https://ffmpeg.org/doxygen/trunk/structAVPacket.html) · [AVStream](https://ffmpeg.org/doxygen/trunk/structAVStream.html) · [ffprobe](https://ffmpeg.org/ffprobe.html)

## Selection and rights

For the production release, use only training-folder entries that occur once by SHA-256 across the whole release. Within each of four selected classes choose the first hash after deterministic ordering with the recorded seed. The four files agree with the publisher hashes. This descriptive sample is small and comes from the same facility. Its class mix does not estimate event frequency.

The initial range check found 12, 22, 6 and 2 MP4 entries in the four excavation archives. In a subsequent study we verified all 42 extracted files. We keep that inventory separate from these nine recordings. [Packet checks and exclusions](field-streams.md) · [Follow the simulated frames ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&archive=0&frame=4#field-streams)

The audit code is Apache-2.0. No model weights were used. We publish relative intervals, derived measures and a selection rule. No source clips, audio, absolute timestamps or individual factory file keys are included. The source terms below apply separately.

- Oğuzhan Önal, Emre Dandıl (2024). [Video Dataset for Safe and Unsafe Behaviours, v1](https://data.mendeley.com/datasets/xjmtb22pff/1). Mendeley Data. [10.17632/xjmtb22pff.1](https://doi.org/10.17632/xjmtb22pff.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Cheng Zhao, Weiwei Ye, Jinquan Xing, Xingyu Zhang, Jialun Niu, Huiguan Chen (2025). [A Comprehensive Image and Video Dataset for Computer Vision-Based Safety Monitoring in Foundation Pit Construction, v2](https://data.mendeley.com/datasets/xjm2czccx9/2). Mendeley Data. [10.17632/xjm2czccx9.2](https://doi.org/10.17632/xjm2czccx9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Life-Of-Vids · [Airport moving walkway](https://commons.wikimedia.org/wiki/File:Airport_moving_walkway.webm) · 2017-03-13 · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- Sounds of Changes / Työväenmuseo Werstas / Laura Vaara · [The Station Tunnel of the Tampere Station](https://commons.wikimedia.org/wiki/File:The_Station_Tunnel_Of_The_Tampere_Station.webm) · 2018-12-10 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Celsoazevedo · [King’s Cross Station, January 2025](https://commons.wikimedia.org/wiki/File:King%E2%80%99s_Cross_Station,_London,_UK_-_January_2025.webm) · 2026-01-28 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- HendrixHammer · [Vacuum-cleaning the roof of a shopping cart shed](https://commons.wikimedia.org/wiki/File:Vacuum-cleaning_the_roof_of_a_shopping_cart_shed.webm) · 2026-08-01 · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- YellowstoneNPS / Jacob W. Frank · [Tower Fall parking area timelapse](https://commons.wikimedia.org/wiki/File:Tower_Fall_parking_area_timelapse_%2836948468311%29.webm) · 2025-05-25 · [Public domain](https://commons.wikimedia.org/wiki/File:Tower_Fall_parking_area_timelapse_%2836948468311%29.webm)

[Apache-2.0](../LICENSE) · [JSON](../outputs/source-clock.json) · [SHA-256](../research/source-clock-sample.json) · [Registration](../research/field-intake.md)

## Repeat the checks

From the project root with Python 3.10 or newer, rebuild every delta calculation offline. No images or extra packages are required.

```sh
python3 research/source_clock.py
python3 -m unittest test_packet_clock test_source_clock
```

Optional. The first command checks release metadata and selected archive headers. The second writes a private checklist with source links and file hashes under `work/field/clock-check/`. Both contact the publisher. Obtain the files only if allowed. Keep the checklist and originals out of public folders. Name each original by its SHA-256 digest with no extension under `media/` inside that private folder. The last command uses ffprobe 8.1.1 to repeat the audit and compare with the published file. It writes once per directory. Neither these commands nor a matching hash grants publication rights.

```sh
python3 research/source_clock.py --remote
python3 research/source_clock.py --index clock-check
```

```sh
python3 research/source_clock.py --local clock-check
```

[Python](../research/source_clock.py) · [PTS](../research/packet_clock.py) · [RAR5](../research/field_archives.py) · [Playwright Core / Chrome](../research/check-source-clock.cjs)
