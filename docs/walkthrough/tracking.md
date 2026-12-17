# Follow people across gaps and camera views

**English** · [한국어](tracking.ko.md) · [日本語](tracking.ja.md)

[← Project overview](../../README.md)　·　[Explore the demos ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)　·　Demo guide 4 / 7

Research use only. Do not use these examples for safety decisions. Run commands from the repository root.

## Compare the same boxes on two clocks

Try a long gap at the end and then at the start. In camera 24, switching from equal steps to video time changed correct links from **55 to 49** in the first case and from **57 to 60** in the second. Moving the gap selects different images. Read each comparison separately. Select ARC-SORT in the table. The counts for ARC-SORT and UT with video time are 88 and 49 out of 279 pairs, or 47 and 49 among the 66 where both started.

[Try the two clocks ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=en&study=elapsed&cam=24&pace=early&mask=1&step=3&rule=arc)　·　[Protocol and reproducible results](../elapsed.md)

## Inspect four distant views

Open [the loading docks, rail yard, airport walkway and parking lot](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=distance&lang=en). Select **Start AI**. Follow a worker behind a column, then compare cars in shadow and in sunlight. The walkway camera is moving. The drone stays in place. Each clip loops independently every eight seconds. [Open one clip](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=en)

[![The library cards show a partly obscured loading dock, railway crew, moving walkway and parking lot seen from above](../images/cadence/distance.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=en)

*Four source frames resized for the catalogue.* [domdomegg · ŠJů, Wikimedia Commons · Frank Vincentz · Lukas Sevcik · CC BY-SA 4.0](../../media/SOURCES.md#distance)

**How small is a hard hat after resizing?** On the SARD v1 annotation grid, at 640 pixels wide the median projected height is **7.67 pixels**. With one coordinate convention, 50.94% of the 2,245,512 helmet boxes are shorter than 8 pixels. Counting the bottom coordinate too changes this to 46.22%. These are annotation rows, often from adjacent frames. [Change the width and counting rule](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=scale&width=640&limit=8&lang=en) · [Assumptions and data](../input-resolution.md)

<details>
<summary><strong>What can enter the next evaluation?</strong></summary>

The [production dataset](https://data.mendeley.com/datasets/xjmtb22pff/1) lists 691 MP4 entries with 658 distinct SHA-256 values. Nine hashes appear in both the training and test folders. We still need to check for shared scenes and participants. **We have admitted 0 new recordings to the independent evaluation.**

[![Catalog showing 658 unique hashes, 9 of them shared by both folders](../images/field-intake/candidates.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en#field-check)

[Switch how files are counted](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en#field-check) · [Registration, splits and independent review](../../research/field-intake.md)

**Does 20 seconds of video last 0.02 seconds?** An average-rate field suggests it might. The timestamps tell a different story. Compare all nine files, including a time-lapse we excluded. We checked the files without publishing images or running predictions.

[![Compare the timing of nine originals](../images/source-clock/airport.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=walkway&using=avg#source-clock)

[**Compare the clocks ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=walkway&using=avg#source-clock)　·　[Inspect the long gap](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=factory4&using=avg&packet=21#source-clock)　·　[Excluded time-lapse](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=park&using=avg#source-clock)　·　[Source audit](../source-clock.md)

**Do out-of-order timestamps mean a video is damaged?** Of 42 excavation files, 40 had timestamps that moved backwards in file order. All 40 passed the display-order check. Two different files had malformed packets, including one with an apparently regular clock.

[![Packet checks and exclusions](../images/streams/order.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&archive=0&frame=4#field-streams)

[Follow the simulated frames ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&archive=0&frame=4#field-streams) · [Packet checks and exclusions](../field-streams.md)

<!-- scene-audit -->
The construction workbook lists at least two people in **68 rows with an image count**. In the campus annotations, **19 of 35 camera files** left after the source checks contain two person entries and a car entry at the same time. These figures describe which records to inspect. They add **zero** approved recordings to the independent evaluation.

[Filter the scene records](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0#source-audit) · [Method and credits](../../research/scene-audit.md)
<!-- /scene-audit -->

<!-- construction-labels -->
Of 12,135 images, 178 from nine scenes had at least two boxes around people measuring at most one ninth of the image height, with every box fully inside the frame. A single scene accounted for 100 of those images. [Check the boundary choice](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=strict#source-audit) · [How many images contain at least two small boxes around people?](../../research/site-labels.md)
<!-- /construction-labels -->

</details>

<!-- field-pair -->
## Two cameras and nine worksite scenes

[**Explore both cameras ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)　·　[**Explore nine scenes ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0)　·　[Two calls each · halves → overlap](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180)

The two cameras share a 15-second clock. Choose a model, turn on the crop guides or move the divider through real browser detections. The previews are sampled once per second. The recorded measurements below use the originals.

[![WASM inference on both resized previews with a synchronized divider between the two sets of detections](../images/field-pair/campus-actual.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=en&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)

Each cell gives the matched small boxes with the full frame and then overlapping windows, followed by the number of small reference boxes. The cutoff is 0.35. Overlap requires one additional call per image.

| Model | Campus · 17 | Campus · 24 | Worksites |
| --- | ---: | ---: | ---: |
| YOLO11n | 0 → 5 / 37 | 5 → 19 / 45 | 6 → 12 / 21 |
| YOLO26s | 4 → 8 / 37 | 17 → 30 / 45 | 8 → 14 / 21 |
| RT-DETRv4-S | 17 → 19 / 37 | 27 → 37 / 45 | 13 → 14 / 21 |

What if both layouts take two model calls? For YOLO26s, moving from halves to overlapping crops raised the count from 7 to 8 on camera 17 and lowered it from 31 to 30 on camera 24. On camera 24, RT-DETRv4-S matched 37 in both cases. Each layout picked up three boxes the other missed.

The first two columns cover different views of one staged scene. A person can appear more than once. The worksite column uses one photo per selected scene and does not show any source photos. The helmet signals have no person-level ground truth. These samples cannot establish field accuracy or compliance.

**Helmet signals were concentrated in the flagged scenes.** At 0.35, overlapping crops yielded helmet-only signals for 3/21 small boxes with YOLO11n PPE and 1/21 with YOLO26s PPE. After removing the three images flagged before inference, neither model returned an assigned helmet or no-helmet signal for any of the remaining 15 boxes in either layout. Missing signals cannot establish whether someone wore a helmet.

[Explore 84 subsets](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=en&view=squares&cut=0.35&scope=small&scene=0#ws-recheck) · [Explore both cameras · Experiment and results](../two-views.md) · [Explore nine scenes · Experiment and results](../site-trial.md) · [Source credits and changes](../../media/SOURCES.md#field-pair-credits)
<!-- /field-pair -->

<!-- prior-history -->
## Does a real earlier frame help more than a copy?

[F2C24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) · [F2C17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) · [1 earlier frame → 5 earlier frames](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3) · [Methods and complete tables](../prior-history.md)

**Precomputed** · A receives a copy of the first detections. B receives the detections from 0.2 seconds earlier. Both get one extra update. We used YOLO26s on overlapping crops with ByteTrack and withheld detections to create a final gap of 800 ms.

<picture>
  <source media="(max-width: 600px)" srcset="../images/prior-history/phone.jpg">
  <img src="../images/prior-history/compare.jpg" alt="ByteTrack on camera 24, with the two input sequences and 11 versus 12 correct links among 27 reference pairs">
</picture>

| Camera | All pairs | Both detected | Start numbers · A → B | Correct links · A → B | Correct links · 5 earlier frames |
| --- | ---: | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 29 | 5 | 5 → 2 | 2 → 1 | [0](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 27 | 17 | 17 → 13 | 11 → 12 | [16](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) |

One view gained a correct link and the other lost one. Drop the single interval in each view where counts differed and the other 12 show no net change. The gaps are simulated. [Compare six trackers and five starts](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) or export all 35,100 rows.
<!-- /prior-history -->

<!-- tracker-start -->
## How much does the first tracker update matter?

[Compare six trackers](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [Read the methods and controls](../tracker-start.md) · [Plan published before tracker replay · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)

**A precomputed startup experiment.** Some trackers confirm a new track only on a later update. Our one-second test resets at the start of each interval. We ask whether the tracker can even report a number at that first instant, then measure how often the number reaches the annotated destination.

<picture>
  <source media="(max-width: 600px)" srcset="../images/tracker-start/phone.jpg">
  <img src="../images/tracker-start/compare.jpg" alt="The same ByteTrack inputs with the first frame used once and twice, followed by a six-way comparison">
</picture>

Both views are from one staged recording. A person may appear many times. The main comparison uses YOLO26s with overlapping crops and a final gap of 800 ms. Each cell shows links reaching the correct box, out of 32 reference pairs in camera 17 and 29 in camera 24. A missing detection or missing start number remains in the denominator.

The first input was supplied once → twice. A second copy adds no new image or motion. This artificial control can change initialization, track age and filter state. A zero at startup cannot by itself diagnose a detector failure or predict performance once a tracker is running.

| Method | F2C17 · n = 32 | F2C24 · n = 29 |
| --- | ---: | ---: |
| [Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) |
| [SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) |
| [ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) |
| [OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) |
| [BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) |
| [C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [8 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) |

**Camera 24.** ByteTrack had detections at both ends in 18 of 29 pairs under both conditions. With one input it issued no starting numbers for those 18 pairs. With the extra copy it issued 18 and correctly linked 12. The local rule kept 8 in both cases. The difference in correct links changed from −8 to +4. In camera 17 the corresponding difference changed from −2 to 0.
<!-- /tracker-start -->

<!-- one-second -->
## Can a tracker keep the right box across an 800 ms gap?

[Explore the one-second test](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [Read the method and counts](../one-second.md) · [F2C24 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180)

**Precomputed results.** The images come from a staged recording. We simulated loss by removing observations. The camera kept recording. These data do not measure real occlusion.

<picture>
  <source media="(max-width: 600px)" srcset="../images/continuity/phone.jpg">
  <img src="../images/continuity/compare.jpg" alt="The 800 ms test in camera 17. The timing diagram marks the three omitted observations and the matrix compares five rules.">
</picture>

The same people can appear repeatedly in 32 pairs from camera 17 and 29 from camera 24. We start a new tracker every second. The primary comparison uses YOLO26s, two overlapping crops, a 0.35 endpoint threshold and an 800 ms gap. The first fraction counts pairs detected at both ends. The next three count correct links. All four use every eligible pair as the denominator, including those missed by the detector.

| View | Both ends | Motion | Recovery | Two directions |
| --- | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5/32 | 0/32 | 2/32 | 1/32 |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18/29 | 0/29 | 8/29 | 5/29 |

**Read the striped cells first.** The motion rule forgets a box after 610 ms. An 800 ms gap exceeds that limit, so the motion column must be zero. Recovery extends the limit to 950 ms and changes the matching criteria. The comparison cannot isolate the effect of a longer timeout.

- F2C17 · The change from motion to recovery was **+2** for correct links and **0** for links to another matched box. A reverse check left 1 correct links and withheld 1 proposed links.
- F2C24 · The change from motion to recovery was **+8** for correct links and **0** for links to another matched box. A reverse check left 5 correct links and withheld 3 proposed links.
<!-- /one-second -->

<!-- parking-aerial -->
## Can two views help a detector find more people in a parking lot?

We ran three detectors locally on the **same 11 first frames**. The 177 person boxes and 679 car boxes are annotations across stills from a single parking area. People and vehicles can reappear. The online chart uses precomputed counts, with no photographs, video playback or inference.

[![Captured comparison of full-frame and tiled detection with recall, precision, false positives and time per still](../images/parking-aerial/compare.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1)

| Detector | Matched / 177 | Recall | Extra | Gained / lost | More / tie / fewer | ms per still |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 1 → 24 | 0.6% → 13.6% | 2 → 8 | 23 / 0 | 5 / 6 / 0 | 23.0 → 46.5 |
| [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=scale&target=person&cut=0.35&view=squares&still=1) | 18 → 51 | 10.2% → 28.8% | 9 → 24 | 34 / 1 | 8 / 3 / 0 | 44.0 → 88.9 |
| [RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 51 → 81 | 28.8% → 45.8% | 44 → 51 | 33 / 3 | 11 / 0 / 0 | 78.3 → 157.2 |

Each arrow reads from full image to overlapping squares. Gained and lost count the labelled boxes matched by only one of those layouts. The last three counts describe how many stills had more, the same or fewer matches. All 11 stills are included, with no selection by appearance or prediction.

At the same two calls per image and a threshold of 0.35, overlapping squares matched the same number of people as simple halves or one fewer, depending on the model. For cars, they kept or increased the number of matches and produced 20 to 28 fewer false positives across 11 images. The crop shape also changed.

[Explore the 96 settings](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=en&model=vehicle&target=person&cut=0.35&view=squares&still=1) · [How we measured](../parking-aerial.md) · [Input manifest](../../outputs/aerial-inputs.json) · [JSON](../../outputs/aerial-study.json)
<!-- /parking-aerial -->

---

[← Follow the timing of a fall](falls.md)　·　[Measure updates across four feeds →](channels.md)
