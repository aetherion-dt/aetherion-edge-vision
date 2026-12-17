**English**　·　[한국어](field-streams.ko.md)　·　[日本語](field-streams.ja.md)

# Does a jump in time mean the video is damaged?

[**Trace a frame ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&archive=0&frame=4#field-streams) · [Why both files in archive 04 were excluded](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&archive=4&frame=4#field-streams) · [Aggregate data](../outputs/field-streams.json) · [Sources and thresholds](../research/pit-sources.json)

**38 of 42 excavation videos passed the technical checks.** We kept three files in a private review queue. No recording has entered the independent evaluation, and no time has been certified as event-free. We have not inspected the scenes, counted people or run models on these videos.

[![Aggregate counts and a simulated example. The second frame read is displayed fifth.](images/streams/order.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&archive=0&frame=4#field-streams)

Select **160 ms** in the simulated five-frame example. The decoder reads that frame second and displays it fifth. A decoder can use a later picture to reconstruct an earlier one. [FFmpeg documents the difference between decoding and presentation timestamps](https://ffmpeg.org/doxygen/8.0/structAVPacket.html).

## Check time and contents separately

| Archive | Files | Packets | Pass in read order | Pass in display order | Damaged | Too small | Pass all checks | Queued |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 01 | 12 | 8,051 | 0 | 12 | 0 | 1 | 11 | 1 |
| 02 | 22 | 19,366 | 0 | 22 | 0 | 1 | 21 | 1 |
| 03 | 6 | 9,710 | 0 | 6 | 0 | 0 | 6 | 1 |
| 04 | 2 | 10,074 | 1 | 1 | 2 | 0 | 0 | 0 |
| **Σ** | **42** | **47,201** | **1** | **41** | **2** | **2** | **38** | **3** |

1. We matched the size and SHA-256 of all four archives and verified the CRC-32 of each extracted member. Comparing complete MP4 bytes and comparing sequences of video packet sizes and payload hashes both gave 42 distinct results. Edits or re-encodings can still come from one recording.
2. In 40 streams, presentation timestamps went backwards in file order. All 40 passed the display-order check. Decode times must increase. Presentation times must be distinct and agree with the stream origin. We allowed a displacement of up to eight positions, with three observed at most. Gaps had to be at most twice the median and at most 250 ms.
3. After two files triggered H.264 errors, we added a check of the original byte offsets, packet hashes and length prefixes. In archive 04, one packet failed in the first file and two in the second. One of those files had a regular clock. Both were excluded without repair.
4. Two additional files missed the size requirements of 1,920 px on the long edge and 1,080 px on the short edge. For files with a valid duration and presentation span of at least five seconds each, a fixed seed and file hash determined which one to retain per archive. The three private candidates span 68.065 seconds in total. Timestamps agreed for all 3,243 decoded frames. None of this time is credited as event-free.

<img src="images/streams/phone.jpg" alt="Archive 04 on a phone. Three malformed packets across two excluded files." width="295">

## Reproduce the checks

[The inventory script](../research/pit_inventory.py) checks the aggregate offline without original files by default.

~~~sh
python3 research/pit_inventory.py
python3 -m unittest test_pit_inventory
~~~

If authorized, obtain the four RAR files in the manifest and place them in `work/field/pit-screen/archives/`. We used ffprobe from FFmpeg 8.1.1 and bsdtar 3.5.3. The first command handles one temporary file at a time. Only run the second command if `queue/` does not exist. It saves the private shortlist and metadata, then decodes the shortlisted files to check timing without saving frames. Keep the workspace private.

~~~sh
python3 research/pit_inventory.py --inspect pit-screen
python3 research/pit_inventory.py --inspect pit-screen --keep --decode
~~~

For the [browser checks](../research/check-streams.cjs), start the demo with `python3 quickstart.py --no-open --port 8787` and use a second terminal. Install Node.js, playwright-core, Chrome and the matching WebKit build. The tests cover keyboard navigation and handling of an altered aggregate.

~~~sh
node research/check-streams.cjs http://127.0.0.1:8787/
ENGINE=webkit node research/check-streams.cjs http://127.0.0.1:8787/
~~~

## Source and limits

Cheng Zhao, Weiwei Ye, Jinquan Xing, Xingyu Zhang, Jialun Niu, Huiguan Chen (2025). [A Comprehensive Image and Video Dataset for Computer Vision-Based Safety Monitoring in Foundation Pit Construction, v2](https://data.mendeley.com/datasets/xjm2czccx9/2). Mendeley Data · [10.17632/xjm2czccx9.2](https://doi.org/10.17632/xjm2czccx9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

This release provides aggregate file properties, code and a simulated diagram. It contains no footage from this study. Site, viewing distance and overlap between participant groups still need review. [Field intake rules](../research/field-intake.md) · [A separate nine-file clock study](source-clock.md) · [Review without predictions](annotation.md).
