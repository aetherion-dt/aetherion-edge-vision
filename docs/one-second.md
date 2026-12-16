**English** · [한국어](one-second.ko.md) · [日本語](one-second.ja.md)

# Can a tracker keep the right box across an 800 ms gap?

[Explore the one-second test](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [Review both cameras](two-views.md) · [Dated plan · 44de55f](https://github.com/aetherion-dt/aetherion-edge-vision/blob/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/one-second-plan.json)

**Precomputed results.** The images come from a staged recording. We simulated loss by removing observations. The camera kept recording. These data do not measure real occlusion.

The same people can appear repeatedly in 32 pairs from camera 17 and 29 from camera 24. We start a new tracker every second. The primary comparison uses YOLO26s, two overlapping crops, a 0.35 endpoint threshold and an 800 ms gap. The first fraction counts pairs detected at both ends. The next three count correct links. All four use every eligible pair as the denominator, including those missed by the detector.

| View | Both ends | Motion | Recovery | Two directions |
| --- | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5/32 | 0/32 | 2/32 | 1/32 |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18/29 | 0/29 | 8/29 | 5/29 |

**Read the striped cells first.** The motion rule forgets a box after 610 ms. An 800 ms gap exceeds that limit, so the motion column must be zero. Recovery extends the limit to 950 ms and changes the matching criteria. The comparison cannot isolate the effect of a longer timeout.

- F2C17 · The change from motion to recovery was **+2** for correct links and **0** for links to another matched box. A reverse check left 1 correct links and withheld 1 proposed links.
- F2C24 · The change from motion to recovery was **+8** for correct links and **0** for links to another matched box. A reverse check left 5 correct links and withheld 3 proposed links.

[![The 800 ms test in camera 17. The timing diagram marks the three omitted observations and the matrix compares five rules.](images/continuity/compare.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180)

## Try it in your browser

Set the last gap to 800 ms. The tracker sees the boxes at 0.0 s, 0.2 s and 1.0 s. It misses 0.4 s, 0.6 s and 0.8 s. This creates one long gap within a 5 Hz sequence. Choosing 200 ms keeps all six observations. At 1,000 ms even the longest local timeout of 950 ms has elapsed.

Across the 450 settings, 180 have a final gap longer than the time limit. In the grid, each rule occupies a row. A zero in one of the remaining cells has a different interpretation. Check how many reference pairs even had detections at both ends.

Choose a cell in the matrix. Use the arrow keys to change the gap or rule. Below the matrix, use the 14 start times to compare a pair of frames. Home and End jump to the first and last windows. Copy the link to keep your selection or export all 6,300 rows as CSV.

[F2C17 · 200 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=0&policy=recovery&t=180) · [F2C17 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [F2C24 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [F2C24 · 1,000 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=4&policy=recovery&t=180)

## What counts as a link?

- A reference pair uses one source annotation entry with a person box marked fully_visible=1 at both endpoints. Some people are partly hidden by parked cars despite this flag. Both heights must be at most 60 pixels in the 960 × 540 annotation grid. We never interpolate boxes. A source entry can be wrong.
- Match detections to **all** eligible person boxes before limiting the analysis to small pairs. Sort detections with scores ≥ 0.35 by descending score. Take the remaining reference box with the highest IoU if it reaches 0.50. Verify the endpoint totals against the two-view experiment.
- Missing means at least one end was undetected. For pairs with detections at both ends, a link can reach the expected endpoint, reach a different matched box or remain unresolved. Unresolved includes a lost track and a link to a box without a verified match. Held links form part of this unresolved count. A dash indicates an empty denominator.
- There is no link across windows or cameras. Only counts and timing information are used to present the results. No person identifiers, descriptors, poses or predicted box positions appear in the records.

| View · rule | Both ends | Kept / all | Kept / both | Other | Open | Missing | Held |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · One pass](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=single&t=180) | 5 | 0/32 · 0.0% | 0/5 · 0.0% | 0 | 5 | 27 | 0 |
| [17 · Two passes](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=bands&t=180) | 5 | 0/32 · 0.0% | 0/5 · 0.0% | 0 | 5 | 27 | 0 |
| [17 · Motion](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=motion&t=180) | 5 | 0/32 · 0.0% | 0/5 · 0.0% | 0 | 5 | 27 | 0 |
| [17 · Recovery](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5 | 2/32 · 6.3% | 2/5 · 40.0% | 0 | 3 | 27 | 0 |
| [17 · Two directions](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=mutual&t=180) | 5 | 1/32 · 3.1% | 1/5 · 20.0% | 0 | 4 | 27 | 1 |
| [24 · One pass](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=single&t=180) | 18 | 0/29 · 0.0% | 0/18 · 0.0% | 0 | 18 | 11 | 0 |
| [24 · Two passes](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=bands&t=180) | 18 | 0/29 · 0.0% | 0/18 · 0.0% | 0 | 18 | 11 | 0 |
| [24 · Motion](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=motion&t=180) | 18 | 0/29 · 0.0% | 0/18 · 0.0% | 0 | 18 | 11 | 0 |
| [24 · Recovery](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18 | 8/29 · 27.6% | 8/18 · 44.4% | 0 | 10 | 11 | 0 |
| [24 · Two directions](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=mutual&t=180) | 18 | 5/29 · 17.2% | 5/18 · 27.8% | 0 | 13 | 11 | 3 |

- **One pass**　Start at a score of 0.35, match at IoU above 0.30 and expire a track after 250 ms.
- **Two passes**　Open a track at 0.25. Scores from 0.15 up to but excluding 0.25 can extend an existing link. Retain a track for 610 ms.
- **Motion**　For gaps over 250 ms also try the box predicted from the last centre velocity. Discount its overlap by 10%.
- **Recovery**　Retain a track for up to 950 ms. Beyond 610 ms require a score of at least 0.35, affinity of at least 0.42 and no competing overlap above 0.15.
- **Two directions**　Repeat recovery backwards. Withhold a proposed link if the reverse pass does not return to the starting box. This offline check uses both endpoints.

## What changes as the gap increases?

Each cell counts correct links using YOLO26s and overlapping crops, out of 32 reference pairs in camera 17 and 29 in camera 24. Select a value to see the underlying windows and other outcomes.

| View · rule | 200 ms | 400 ms | 600 ms | 800 ms | 1000 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 17 · One pass | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=0&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=1&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=2&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=4&policy=single&t=180) |
| 17 · Two passes | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=0&policy=bands&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=1&policy=bands&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=2&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=4&policy=bands&t=180) |
| 17 · Motion | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=0&policy=motion&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=1&policy=motion&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=2&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=4&policy=motion&t=180) |
| 17 · Recovery | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=0&policy=recovery&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=1&policy=recovery&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=2&policy=recovery&t=180) | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=4&policy=recovery&t=180) |
| 17 · Two directions | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=0&policy=mutual&t=180) | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=1&policy=mutual&t=180) | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=2&policy=mutual&t=180) | [1](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=3&policy=mutual&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=17&model=scale&layout=squares&omit=4&policy=mutual&t=180) |
| 24 · One pass | [7](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=0&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=1&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=2&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=4&policy=single&t=180) |
| 24 · Two passes | [8](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=0&policy=bands&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=1&policy=bands&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=2&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=4&policy=bands&t=180) |
| 24 · Motion | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=0&policy=motion&t=180) | [12](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=1&policy=motion&t=180) | [11](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=2&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=4&policy=motion&t=180) |
| 24 · Recovery | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=0&policy=recovery&t=180) | [12](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=1&policy=recovery&t=180) | [12](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=2&policy=recovery&t=180) | [8](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=4&policy=recovery&t=180) |
| 24 · Two directions | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=0&policy=mutual&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=1&policy=mutual&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=2&policy=mutual&t=180) | [5](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=mutual&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=4&policy=mutual&t=180) |

In camera 24 with overlapping crops and an 800 ms gap, RT-DETRv4-S detected both ends in 20 of 29 pairs and recovered 2 correct links. YOLO26s detected both ends in 18 of 29 pairs and recovered 8. The set of detected pairs can differ. These counts alone cannot tell us why.

[F2C24 · RT-DETRv4-S · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=rtv4&layout=squares&omit=3&policy=recovery&t=180) · [F2C24 · YOLO26s · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180)

In the YOLO26s example, recovery kept 9, 12, 12, 8 and 0 correct links as the gap rose from 200 to 1,000 ms. The increase from 9 to 12 came from just two windows. The intervening steps can change which box is selected. This result does not justify lowering a camera’s frame rate.

[03:00 · 200 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=0&policy=recovery&t=180) · [03:00 · 400 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=1&policy=recovery&t=180) · [03:08 · 200 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=0&policy=recovery&t=188) · [03:08 · 400 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=en&view=24&model=scale&layout=squares&omit=1&policy=recovery&t=188)

The two views cover one staged scene. The same detections, people and neighboring endpoints recur. The 6,300 rows describe repeated conditions on 28 one-second windows. They cannot establish a ranking, an independent sample of 6,300 events, HOTA, IDF1, longer-term behavior, or the reliability of an alert. Real occlusion may obscure only part of a person, change a detection score or merge two boxes.

## How the results were produced

Two views of the same scene provide 71 samples each, from 03:00.0 to 03:14.0 at 5 Hz. The largest distance to the requested presentation time was 0 μs. The 30 integer-second frames must match the two-view study byte for byte. For every sample and detector we run one full image, two disjoint halves and two overlapping windows. That costs 142 × 3 × (1 + 2 + 2) = 2,130 model calls. Reuse these boxes across all five rules and five gap settings. No tracking option runs a different detector.

Darwin arm64 · Python 3.12.11 · OpenCV 4.12.0 · NumPy 2.2.6 · ONNX Runtime 1.32.0 · Node.js v25.4.0 · FFmpeg 8.1.1

Verify the saved counts with Python’s standard library. Node.js runs the additional rule tests. Neither command downloads footage. We also checked all 6,300 rows against an independent implementation of the association rules before publication.

```sh
python3 research/verify_seconds.py
python3 -m unittest -q test_seconds
node research/check-second-links.cjs
```

For a new inference run, first follow the two-view setup through its local verification. These commands use the same verified work directory and locally prepared model files. The code refuses to overwrite a previous run. Full files stay on your computer. Source preparation can require more than a gigabyte of local space. Exact frame checks can fail if a different decoder changes the pixels.

[Review both cameras](two-views.md)

```sh
python research/second_trial.py --run campus-run
python research/verify_seconds.py --run campus-run
```

[one-second-plan.json](../research/one-second-plan.json) · [one-second-runs.json](../research/one-second-runs.json) · [one-second.json](../outputs/one-second.json) · [second_trial.py](../research/second_trial.py) · [second-links.cjs](../research/second-links.cjs) · [verify_seconds.py](../research/verify_seconds.py) · [track.js](../track.js)

## Source notes and weights

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The demo reuses the same reduced and compressed stills from scenario 2, without audio or additional pictures. The records published here contain counts. The software license and model weight terms are separate.

[Source notes and weights](../media/SOURCES.md#field-pair-credits) · [Review both cameras](two-views.md) · [LICENSE](../LICENSE)

<!-- tracker-start -->
## Read the six-way comparison

**A precomputed startup experiment.** Some trackers confirm a new track only on a later update. Our one-second test resets at the start of each interval. We ask whether the tracker can even report a number at that first instant, then measure how often the number reaches the annotated destination.

[Compare six trackers](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [Read the methods and controls](tracker-start.md) · [Plan published before tracker replay · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)
<!-- /tracker-start -->
