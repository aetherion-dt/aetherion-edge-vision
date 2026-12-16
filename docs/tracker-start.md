**English** · [한국어](tracker-start.ko.md) · [日本語](tracker-start.ja.md)

# How much does the first tracker update matter?

[Compare six trackers](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [One-second observation gaps](one-second.md) · [Plan published before tracker replay · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)

**A precomputed startup experiment.** Some trackers confirm a new track only on a later update. Our one-second test resets at the start of each interval. We ask whether the tracker can even report a number at that first instant, then measure how often the number reaches the annotated destination.

**Camera 24.** ByteTrack had detections at both ends in 18 of 29 pairs under both conditions. With one input it issued no starting numbers for those 18 pairs. With the extra copy it issued 18 and correctly linked 12. The local rule kept 8 in both cases. The difference in correct links changed from −8 to +4. In camera 17 the corresponding difference changed from −2 to 0.

[![The same ByteTrack inputs with the first frame used once and twice, followed by a six-way comparison](images/tracker-start/compare.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180)

Try camera 24 first. Select a tracker to compare how many pairs had a start number and a correct link. Use the buttons below the table to move between the 14 start times. The upper totals continue to cover all 14 intervals.

## Inspect the primary comparison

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

In the primary setting SORT, ByteTrack and OC-SORT returned no nonnegative start numbers for the eligible pairs on the first update. BoT-SORT, C-BIoU and the local rule did. Startup alone cannot explain every difference. In camera 24, C-BIoU issued 18 start numbers either way, yet correct links rose from 8 to 9. In camera 17, one C-BIoU link ended at an unmatched detection in each condition. None of the primary outcomes reached another verified box. An unmatched detection remains unresolved.

## What can prevent a correct link?

1. First find annotated pairs with detections scoring at least 0.35 at both ends. Apply the same one-to-one IoU ≥ 0.50 assignment to all eligible person boxes before selecting small pairs.
2. A nonnegative tracker number counts at the start or end if it belongs to the annotated detection. A negative placeholder never forms a link. Both numbered counts pairs with two available numbers, even if the numbers disagree.
3. Each emitted start can reach the expected box, another matched box or an unmatched box, or have no destination. Missing detections and missing start numbers are separate. The last column subtracts the local rule’s correct count in the same camera and start condition.

| Method | Both ends | Start | End | Both numbered | Correct | Other box | Unmatched | Ended | Gap vs. local |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [F2C17 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | 5 | 5 → 5 | 5 → 5 | 5 → 5 | 2 → 2 | 0 → 0 | 0 → 0 | 3 → 3 | 0 → 0 |
| [F2C17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | 5 | 0 → 5 | 2 → 1 | 0 → 1 | 0 → 1 | 0 → 0 | 0 → 0 | 0 → 4 | −2 → −1 |
| [F2C17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | 5 | 0 → 5 | 2 → 2 | 0 → 2 | 0 → 2 | 0 → 0 | 0 → 0 | 0 → 3 | −2 → 0 |
| [F2C17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | 5 | 0 → 5 | 2 → 2 | 0 → 2 | 0 → 2 | 0 → 0 | 0 → 0 | 0 → 3 | −2 → 0 |
| [F2C17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 5 | 5 → 5 | 2 → 2 | 2 → 2 | 2 → 2 | 0 → 0 | 0 → 0 | 3 → 3 | 0 → 0 |
| [F2C17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 5 | 5 → 5 | 2 → 2 | 2 → 2 | 2 → 2 | 0 → 0 | 1 → 1 | 2 → 2 | 0 → 0 |
| [F2C24 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) | 18 | 18 → 18 | 18 → 18 | 18 → 18 | 8 → 8 | 0 → 0 | 0 → 0 | 10 → 10 | 0 → 0 |
| [F2C24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | 18 | 0 → 18 | 11 → 10 | 0 → 10 | 0 → 9 | 0 → 0 | 0 → 0 | 0 → 9 | −8 → +1 |
| [F2C24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | 18 | 0 → 18 | 13 → 13 | 0 → 13 | 0 → 12 | 0 → 0 | 0 → 0 | 0 → 6 | −8 → +4 |
| [F2C24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | 18 | 0 → 18 | 11 → 12 | 0 → 12 | 0 → 10 | 0 → 0 | 0 → 0 | 0 → 8 | −8 → +2 |
| [F2C24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 18 | 18 → 18 | 9 → 9 | 9 → 9 | 7 → 7 | 0 → 0 | 0 → 0 | 11 → 11 | −1 → −1 |
| [F2C24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 18 | 18 → 18 | 10 → 11 | 10 → 11 | 8 → 9 | 0 → 0 | 0 → 0 | 10 → 9 | 0 → +1 |

## What changed when we repeated the first input?

The table subtracts the result with one input from the result with two. A positive value in the last column means more links went to another matched box. Zero means that the total did not change. It does not guarantee that the same pairs were linked.

| Method | Δ Start | Δ Correct | Δ Other box |
| --- | ---: | ---: | ---: |
| [F2C17 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | 0 | 0 | 0 |
| [F2C17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | +5 | +1 | 0 |
| [F2C17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | +5 | +2 | 0 |
| [F2C17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | +5 | +2 | 0 |
| [F2C17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 0 | 0 | 0 |
| [F2C17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 0 | 0 | 0 |
| [F2C24 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) | 0 | 0 | 0 |
| [F2C24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | +18 | +9 | 0 |
| [F2C24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | +18 | +12 | 0 |
| [F2C24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | +18 | +10 | 0 |
| [F2C24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 0 | 0 | 0 |
| [F2C24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 0 | +1 | 0 |

## Does the result depend on the final gap?

Correct links with the first input used once → twice. At 200 ms all six observations are present. At 800 ms only the observations at 0, 0.2 and 1 s remain. At 1,000 ms both endpoints remain. A 1,000 ms gap forces only the local rule to expire under our protocol. No such outcome is required of the five external trackers. Select a value to inspect all five gaps.

| Method | 200 ms | 800 ms | 1,000 ms |
| --- | ---: | ---: | ---: |
| 17 · Local recovery | [3 → 3](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=0&method=recovery&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [0 → 0](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=4&method=recovery&t=180) |
| 17 · SORT | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=0&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=4&method=SORTTracker&t=180) |
| 17 · ByteTrack | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=0&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=4&method=ByteTrackTracker&t=180) |
| 17 · OC-SORT | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=0&method=OCSORTTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=4&method=OCSORTTracker&t=180) |
| 17 · BoT-SORT | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=0&method=BoTSORTTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [1 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=4&method=BoTSORTTracker&t=180) |
| 17 · C-BIoU | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=0&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=17&model=scale&layout=squares&omit=4&method=CBIoUTracker&t=180) |
| 24 · Local recovery | [9 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=0&method=recovery&t=180) | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) | [0 → 0](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=4&method=recovery&t=180) |
| 24 · SORT | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=0&method=SORTTracker&t=180) | [0 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=4&method=SORTTracker&t=180) |
| 24 · ByteTrack | [0 → 13](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=0&method=ByteTrackTracker&t=180) | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=4&method=ByteTrackTracker&t=180) |
| 24 · OC-SORT | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=0&method=OCSORTTracker&t=180) | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=4&method=OCSORTTracker&t=180) |
| 24 · BoT-SORT | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=0&method=BoTSORTTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [6 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=4&method=BoTSORTTracker&t=180) |
| 24 · C-BIoU | [11 → 13](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=0&method=CBIoUTracker&t=180) | [8 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=4&method=CBIoUTracker&t=180) |

## Boundaries of this test

- The denominator counts pairs of small annotation boxes one second apart. Both boxes use the source visibility flag and are at most 60 units high on the 960 × 540 annotation grid. In camera 17, parked vehicles still hide parts of people. In camera 24 some people have no evaluation box. We do not infer a real distance or a physical occlusion level from height.
- An unmatched destination can be a real person without an annotation. A missing start number cannot count as an identity switch. The sample includes 14 overlapping-endpoint intervals per view from one location. It cannot establish long-term identity performance, HOTA, IDF1, event accuracy or operational reliability.
- Every interval starts with empty state. The repeat condition is a diagnostic control. It changes internal history and the number of updates. A deployment decision needs real lead-in footage, longer independent recordings, a camera-specific calibration set and an untouched test set.

A follow-up tests one genuine earlier frame against one extra copy on the same 13 intervals per camera. The first interval is excluded for every method so that up to one second of earlier footage is available. This study reports only the direct and repeated starts. [prefix-plan.json](../research/prefix-plan.json)

## How the six implementations receive observations

We decoded the same 142 images again and checked each timestamp and pixel digest. Each replay made 2,130 detector calls across three models and three layouts. For each camera, model, layout and second, we gave every tracker the same ordered list of detections with scores at least 0.15. The eligibility threshold of 0.35 is used separately when assigning the two reference endpoints. A new tracker handles each setting for one second only. There is no cross-camera matching, face recognition, appearance embedding or persistent identifier.

Both starts score the same interval from 0 to 1 s. Direct passes the first detection list once. Repeat adds one copy immediately before it. Our local path gives that copy a synthetic time of −0.2 s. The five external trackers receive one additional update. We insert empty detections on missing ticks for those five trackers. Our rule instead receives the elapsed time at the next observation. Its maximum gap is 950 ms. The package controls retirement internally. Identical option names need not result in identical behavior.

For each constructor we applied only the options it accepts. All other settings use the package defaults. Camera motion compensation was disabled on OC-SORT and BoT-SORT. These results apply to the package version and settings shown here.

~~~json
{
  "frame_rate": 5,
  "lost_track_buffer": 30,
  "minimum_consecutive_frames": 1,
  "track_activation_threshold": 0.25,
  "high_conf_det_threshold": 0.25,
  "enable_cmc": false
}
~~~

[tracker_rules.py](../research/tracker_rules.py) · [tracker-native.cjs](../research/tracker-native.cjs) · [track.js](../track.js) · [association_trial.py](../research/association_trial.py) · [verify_association.py](../research/verify_association.py)

## Audit the counts without video or weights

We checked all 1,080 settings and all 15,120 window counts. All 1,260 direct runs with the local rule reproduced the previous recovery counts. We repeated inference in a fresh environment and used a separate evaluator for the adapters and counting. The five tracker implementations came from the same package in both runs. We also checked 2,520 synthetic control cases separately. No boxes, individual tracks, weights or extra images are in the results.

The package contains counts, checksums and the browser comparison. The following commands use the public tables. The adapter tests use Node.js and the five external trackers. If either dependency is missing, its test is skipped. The UI can export 15,120 rows with one row per second, camera, cropping method, detector, tracker, initialization and gap.

~~~sh
python3 research/verify_association.py
python3 -m unittest -q test_association
~~~

### Reading the raw counts

The two JSON files store the same counts in different orders. There are 2 cameras × 3 models × 3 crop layouts × 5 gaps × 6 tracker implementations × 2 starts. Multiply by 14 windows per camera to obtain 15,120 rows. A file can be checked locally without any contact with a model host.

[association-plan.json](../research/association-plan.json) · [association-runs.json](../research/association-runs.json) · [tracker-comparison.json](../outputs/tracker-comparison.json)

## Reproduce the detector and tracker run on Apple silicon

[Two camera views and model setup](two-views.md) · [One-second observation gaps](one-second.md) · [association-macos-arm64.txt](../research/association-macos-arm64.txt)

For the full replay, prepare a fresh `campus-run` directory using the two-view instructions, then follow the one-second study. Reuse the same local files for all three studies. From the repository root, use a separate CPython 3.12 environment for this step. The 34 pinned wheels target macOS arm64. Some require macOS 14 or later. One wheel fixes the NumPy OpenBLAS build used for the experiment. We observed numerical warnings on a different linear algebra backend in preliminary controls. This run stops on a RuntimeWarning.

Darwin arm64 · Python 3.12.11 · Node.js v25.4.0 · trackers 2.7.1 · supervision 0.33.4 · NumPy 2.2.6 · SciPy 1.18.1 · OpenCV 4.12.0.88 · ONNX Runtime 1.32.0 · scipy-openblas

~~~sh
python3.12 -m venv work/association-env
source work/association-env/bin/activate
python -m pip install --only-binary=:all: --require-hashes -r research/association-macos-arm64.txt
python -m pip check
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python -W error::RuntimeWarning -m unittest -q test_association
python -W error::RuntimeWarning research/association_trial.py --run campus-run
python research/verify_association.py --run campus-run
~~~

The comparison page runs from the bundled tables without these packages. The replay checks the detector files, original frames, versions and the prior measurements. Give a new run its own directory. To rerun, follow the same preparation steps with a new directory name. The script never overwrites its result.

## Source recording, code and weights

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The two scenario 2 views belong to a single staged recording. This report adds aggregate derivatives of ToCaDa 2.0.0 under CC BY 4.0. Project code and Roboflow Trackers 2.7.1 each have an Apache-2.0 license. Install the package separately. Detector weights follow their own terms. The public archive contains no model weights.

[trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) · [PyPI](https://pypi.org/project/trackers/2.7.1/) · [LICENSE](../LICENSE) · [Source recording, code and weights](../media/SOURCES.md#field-pair-credits)
