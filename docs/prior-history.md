**English** · [한국어](prior-history.ko.md) · [日本語](prior-history.ja.md)

# Does an earlier frame help a tracker more than a copy?

[F2C24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) · [F2C17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) · [1 earlier frame → 5 earlier frames](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3) · [Study plan published before this run · 7727a3f](https://github.com/aetherion-dt/aetherion-edge-vision/blob/7727a3ff153003a6a460c999864778125b45c065/research/prefix-plan.json)

**The two cameras gave different answers.** In A we fed the tracker a copy of the first detections before scoring began. In B we fed it the detections from 0.2 seconds earlier. Each tracker received one extra update and then the same observations for the next second. The results on this page are precomputed.

[![ByteTrack on camera 24, with the two input sequences and 11 versus 12 correct links among 27 reference pairs](images/prior-history/compare.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)

We ran YOLO26s on overlapping crops and withheld detections to create an 800 ms gap at the end. The table shows ByteTrack. The last column adds a separate test with five earlier frames.

| Camera | All pairs | Both detected | Start numbers · A → B | Correct links · A → B | Correct links · 5 earlier frames |
| --- | ---: | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 29 | 5 | 5 → 2 | 2 → 1 | [0](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 27 | 17 | 17 → 13 | 11 → 12 | [16](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) |

On camera 24 the number of pairs with a starting number fell from 17 to 13, yet correct links rose from 11 to 12. On camera 17 the starting count fell from 5 to 2 and correct links fell from 2 to 1. **Assigning a number early tells us little on its own about where that number will end up.**

## Can one second account for the difference?

At [03:08 on camera 24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0), A linked one of the two pairs correctly and B linked both. At [03:12 on camera 17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0), A got one right and B missed it. Remove that one second from each view and the totals for A and B match in both cameras. A person can appear in several intervals, so we cannot count the seconds as independent cases.

[![All 13 F2C24 intervals, the selected second at 03:08 and all six trackers](images/prior-history/intervals.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)

- Select **Next change** to jump to an interval where the number of correct links changed. Choose a time or press the left and right arrow keys to move by a second. The totals at the top always cover 13 intervals.
- **View the two frames** opens photographs at those times in the one-second study. That page shows the local recovery rule. Use the browser’s Back button to return to this comparison.
- Expand **See all outcomes** for a full accounting. Each pair sits in exactly one category per column. A detection is missing, the first box has no number, the number reaches the right box, it reaches a different annotated box, it reaches an unmatched box, or it has no destination.

## Which boxes count?

The [earlier study](tracker-start.md) used 14 intervals per camera starting at 03:00. We dropped the first interval for all five conditions so every start had a full second of earlier footage available. The remaining intervals start at 03:01 through 03:13 and the last ends at 03:14. The two studies therefore have different denominators.

We followed the [one-second study](one-second.md) and selected fully visible person boxes with heights of at most 60 at both ends in the original 960 × 540 annotations. Two boxes grouped by the source as the same person form one reference pair for this second alone. We did not interpolate annotations. The source grouping itself can be wrong.

Every tracker receives the same ordered person detections with scores of at least 0.15. To score an endpoint we consider detections scoring at least 0.35 in descending score order. Each detection and annotation can match once, at an intersection over union (IoU) of 0.50 or more. Trackers never receive the annotations. For each pair detected at both ends we check whether the number on the first box reaches the expected box a second later. We count links to other annotated boxes separately.

## Planned comparison across all six methods

Each cell reads A → B. Our main denominator includes all reference pairs. We also show how many links were correct among pairs detected at both ends. The page omits a conditional percentage when there are no such pairs. Select a method to open its comparison.

| Camera · tracker | Start numbers | Correct links | Other box | Correct links / All pairs | Correct links / Both detected |
| --- | ---: | ---: | ---: | ---: | ---: |
| [17 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 5 → 5 | 2 → 2 | 0 → 0 | 2/29 → 2/29 | 2/5 → 2/5 |
| [17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | 5 → 2 | 1 → 0 | 0 → 0 | 1/29 → 0/29 | 1/5 → 0/5 |
| [17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 5 → 2 | 2 → 1 | 0 → 0 | 2/29 → 1/29 | 2/5 → 1/5 |
| [17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=188&pair=0) | 5 → 2 | 2 → 0 | 0 → 0 | 2/29 → 0/29 | 2/5 → 0/5 |
| [17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=188&pair=0) | 5 → 2 | 2 → 0 | 0 → 0 | 2/29 → 0/29 | 2/5 → 0/5 |
| [17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=192&pair=0) | 5 → 2 | 2 → 1 | 0 → 0 | 2/29 → 1/29 | 2/5 → 1/5 |
| [24 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 17 → 17 | 7 → 7 | 0 → 0 | 7/27 → 7/27 | 7/17 → 7/17 |
| [24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | 17 → 12 | 8 → 10 | 0 → 0 | 8/27 → 10/27 | 8/17 → 10/17 |
| [24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 17 → 13 | 11 → 12 | 0 → 0 | 11/27 → 12/27 | 11/17 → 12/17 |
| [24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=183&pair=0) | 17 → 12 | 9 → 11 | 0 → 0 | 9/27 → 11/27 | 9/17 → 11/17 |
| [24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=192&pair=0) | 17 → 12 | 6 → 7 | 0 → 0 | 6/27 → 7/27 | 6/17 → 7/17 |
| [24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=188&pair=0) | 17 → 15 | 8 → 9 | 0 → 0 | 8/27 → 9/27 | 8/17 → 9/17 |

## How much did individual intervals matter?

We subtract A from B. The three counts show how many intervals gained, tied or lost correct links. We then remove each of the 13 intervals in turn and sum the changes in the other 12. The last column gives the smallest and largest of those sums. This describes sensitivity to particular intervals. It provides neither a confidence interval nor a significance test. An unchanged total can conceal a change in the individual pairs.

| Camera · tracker | Δ Start numbers | Δ Correct links | Δ Other box | Up | Same | Down | Omit one |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 0 | 0 | 0 | 0 | 13 | 0 | 0 … 0 |
| [17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | −3 | −1 | 0 | 0 | 12 | 1 | −1 … 0 |
| [17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | −3 | −1 | 0 | 0 | 12 | 1 | −1 … 0 |
| [17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=188&pair=0) | −3 | −2 | 0 | 0 | 11 | 2 | −2 … −1 |
| [17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=188&pair=0) | −3 | −2 | 0 | 0 | 11 | 2 | −2 … −1 |
| [17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=192&pair=0) | −3 | −1 | 0 | 0 | 12 | 1 | −1 … 0 |
| [24 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 0 | 0 | 0 | 0 | 13 | 0 | 0 … 0 |
| [24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | −5 | +2 | 0 | 2 | 11 | 0 | +1 … +2 |
| [24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | −4 | +1 | 0 | 1 | 12 | 0 | 0 … +1 |
| [24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=183&pair=0) | −5 | +2 | 0 | 2 | 11 | 0 | +1 … +2 |
| [24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=192&pair=0) | −5 | +1 | 0 | 1 | 12 | 0 | 0 … +1 |
| [24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=188&pair=0) | −2 | +1 | 0 | 1 | 12 | 0 | 0 … +1 |

<details>
<summary>Inspect all 26 ByteTrack intervals across both cameras</summary>

Select a time to open that second. The copy, one-frame and five-frame columns give counts of correct links.

| Camera · start | All pairs | Both detected | Copy | 1 earlier frame | 5 earlier frames | Δ B − A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · 03:01](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=181&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:02](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=182&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:03](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=183&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:04](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:05](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=185&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:06](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=186&pair=0) | 1 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:07](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=187&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 2 | 1 | 1 | 1 | 0 | 0 |
| [17 · 03:09](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=189&pair=0) | 2 | 1 | 0 | 0 | 0 | 0 |
| [17 · 03:10](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=190&pair=0) | 2 | 1 | 0 | 0 | 0 | 0 |
| [17 · 03:11](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=191&pair=0) | 2 | 1 | 0 | 0 | 0 | 0 |
| [17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 2 | 1 | 1 | 0 | 0 | −1 |
| [17 · 03:13](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=193&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [24 · 03:01](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=181&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [24 · 03:02](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=182&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [24 · 03:03](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=183&pair=0) | 2 | 1 | 1 | 1 | 1 | 0 |
| [24 · 03:04](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=0) | 2 | 1 | 0 | 0 | 1 | 0 |
| [24 · 03:05](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=185&pair=0) | 3 | 2 | 1 | 1 | 1 | 0 |
| [24 · 03:06](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=186&pair=0) | 2 | 2 | 1 | 1 | 2 | 0 |
| [24 · 03:07](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=187&pair=0) | 3 | 2 | 1 | 1 | 2 | 0 |
| [24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 2 | 2 | 1 | 2 | 2 | +1 |
| [24 · 03:09](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=189&pair=0) | 3 | 3 | 2 | 2 | 3 | 0 |
| [24 · 03:10](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=190&pair=0) | 1 | 1 | 1 | 1 | 1 | 0 |
| [24 · 03:11](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=191&pair=0) | 1 | 1 | 1 | 1 | 1 | 0 |
| [24 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 2 | 2 | 2 | 2 | 2 | 0 |
| [24 · 03:13](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=193&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |

</details>

## What if the tracker sees a full second of history?

Each entry counts correct links out of all reference pairs in the view. The last column subtracts the single earlier observation from the five-observation total.

| Camera · tracker | No update | Copy | Empty | 1 earlier frame | 5 earlier frames | Δ 5 − 1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=recovery&t=192&pair=3) | 2 | 2 | 2 | 2 | 2 | 0 |
| [17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=192&pair=3) | 0 | 1 | 0 | 0 | 0 | 0 |
| [17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) | 0 | 2 | 0 | 1 | 0 | −1 |
| [17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=192&pair=3) | 0 | 2 | 0 | 0 | 1 | +1 |
| [17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=192&pair=3) | 2 | 2 | 0 | 0 | 0 | 0 |
| [17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=192&pair=3) | 2 | 2 | 0 | 1 | 0 | −1 |
| [24 · Local recovery](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=recovery&t=188&pair=3) | 7 | 7 | 7 | 7 | 7 | 0 |
| [24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=3) | 0 | 8 | 0 | 10 | 9 | −1 |
| [24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) | 0 | 11 | 0 | 12 | 16 | +4 |
| [24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=188&pair=3) | 0 | 9 | 0 | 11 | 10 | −1 |
| [24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=188&pair=3) | 6 | 6 | 0 | 7 | 6 | −1 |
| [24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=188&pair=3) | 7 | 8 | 0 | 9 | 14 | +5 |

[On camera 24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=en&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3), ByteTrack rose from 12 to 16. It gained one correct link in each of four intervals. The other nine stayed level. On camera 17 it fell from 1 to 0. The longer history also includes four more updates, so this test cannot isolate the contribution of motion information. The different responses merit replication on new recordings.

### Five ways to start

- `direct` begins at the first scored observation.
- `repeat` puts a copy of the detections at time zero into the −0.2 s slot. This artificial control adds no motion information.
- `empty` supplies an empty list at −0.2 s to check what happens when only the clock advances.
- `previous` supplies actual detections from −0.2 s.
- `second` supplies actual detections at five times from −1.0 to −0.2 s, in steps of 0.2 s.

Each interval, method, starting condition and gap gets a fresh tracker. There are six sample times from 0 to 1 s in steps of 0.2 s. We withhold zero to four intermediate updates just before the end, giving gaps of 200 to 1,000 ms. The 800 ms setting leaves only 0, 0.2 and 1 s. The five external implementations receive an empty detection list on an omitted tick. The local rule uses elapsed time and has a 950 ms limit. This experiment uses no pose scores, appearance features or cross-camera identifiers.

## Reproduce the counts

[`prefix-plan.json`](../research/prefix-plan.json) · [`prefix_trial.py`](../research/prefix_trial.py) · [`prefix-native.cjs`](../research/prefix-native.cjs) · [`verify_prefix.py`](../research/verify_prefix.py) · [`check-prefix.cjs`](../research/check-prefix.cjs) · [`prefix-runs.json`](../research/prefix-runs.json) · [`prefix-study.json`](../outputs/prefix-study.json)

Two cameras × three detectors × three crop layouts × six trackers × five gaps × five starts give 2,700 settings. Each contributes 13 intervals for 35,100 rows. The demo offers five paired comparisons and a CSV of all rows. You can verify the published counts and recreate the CSV with Python 3.12 without downloading footage or model weights. Adapter tests skip their optional components when Node.js or the tracking package is missing.

~~~sh
python3 research/verify_prefix.py
python3 -m unittest -q test_prefix
python3 research/verify_prefix.py --csv > prior-history.csv
~~~

To repeat detection and tracking on an Apple silicon Mac, prepare a fresh `campus-run` and the pinned environment in the [six-tracker instructions](tracker-start.md). Then run the following once from the project root. The scripts leave existing results intact.

~~~sh
source work/association-env/bin/activate
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python -W error::RuntimeWarning -m unittest -q test_prefix
python -W error::RuntimeWarning research/prefix_trial.py --run campus-run
python research/verify_prefix.py --run campus-run
~~~

We checked 6,300 synthetic controls before measuring the actual footage. Each replay checked the timestamps and pixel hashes of 142 decoded frames and made 2,130 detector calls. All 14,040 rows shared with the earlier study matched. We installed the pinned packages again on the same Mac and used the same detection pipeline and tracker library. Separate adapters and scoring code reproduced all 35,100 rows and 2,700 contrasts. The second implementation checks reproducibility on these recordings. External evaluation is still open. These SHA-256 values cover the released files and LF-delimited CSV.

~~~text
prefix-plan.json  6048a2d63cdcb0fd4a21c6db2ca5436e15882109282c24d52c1182e98c0dfbab
prefix-runs.json  1271eb18a98e2cb32fc0b4b59280f65dbad9be9e002c3bef53501f7a910b0535
prefix-study.json 74f5064ad6b7415b786ebba730b53ae8c1d36da3824d6f1035c938ba26e08264
prior-history.csv d0ecaac3d606d4152a166f96450351d3a6919e5ba9c2fd56b26e4451edbecedc
~~~

## Scope and reuse

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache-2.0](../LICENSE) · [trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) · [SOURCES](../media/SOURCES.md#field-pair-credits)

Both views show one staged scene. We had already inspected the footage and earlier experiments when we published the study plan. We chose 03:08 on camera 24 as the default example after seeing where the counts changed. We never join annotations across windows or cameras. Real occlusion, long-term tracking, fall detection and helmet detection require separate evaluation.

The new aggregate derivatives of ToCaDa 2.0.0 are available under CC BY 4.0. The project code and the separately installed tracking package each use Apache-2.0. Each detector’s weights retain their own terms. This comparison adds no original recording, extra photographs, box coordinates, individual paths, persistent identifiers or model weights.
