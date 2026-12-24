# What can a missing frame change?

[English](watch.md) · [한국어](watch.ko.md) · [日本語](watch.ja.md)

[Field desk ↗](https://vision.atrn.ai/watch.html?lang=en)　Research only. Do not use for safety decisions.

Try a missing observation every second, move the zone and review a one-second stay. Search four clips with SigLIP 2 or hide pose samples in three staged actions.

![A parking lot with a bright zone, numbered paths and three counts beside it](images/watch-study.jpg)

**Tracking.** Withhold every fifth observation starting at index 2. Follow box centers with constant velocity across up to two misses. G423 had 21 unambiguous person pairs detected on both sides of these gaps. Motion kept all 21 links. An adjacent-only rule cannot span a gap by design. This excludes missed endpoints. A person can recur in the count. IDs expire within each clip. Dwell requires six consecutive bottom-center observations inside a vertical band.

**Pose.** In three staged GMDCSA-24 actions by one subject, the frame rule flags a torso tilt of 60° or more. The sequence rule also requires at least 0.35 s of tilt, 0.40 s of usable history and a hip drop of at least 10% of image height within 1.5 s. A shoulder or hip score below 0.4 means abstain. Hiding samples from 1.8 to just before 2.8 s at 5 Hz removed the fall trigger. This simulates missing poses, not physical occlusion.

**Search.** Rank 40 images at 1 Hz by their raw image–text scores. Each clip keeps its best frame. Four prompts in each language were written after viewing the scenes. The browser replays scores. Run a new free-text query locally with the last command.

## YOLO26s × RT-DETRv4-S

The two detectors share the decoded frames. Every 0.2 s YOLO26s uses a letterboxed input at 0.35 and RT-DETRv4-S uses a square resize at 0.51. Both inputs are 640 × 640. Match in descending score order, once per reference, at IoU ≥ 0.50. Repeated annotations span multiple frames. Only some people are labeled. The bridge has no references.

**Who did only one model mark?** Boxes from the two models that overlap by at least half (IoU ≥ 0.50) count as the same person, one to one, closest first. The rest were marked by one model only. That can be a person the other model missed or a mistake. At 7.4 s in the parking lot, YOLO26s alone marks a fire hydrant with a score of 0.43. In 24 of the 110 frames that differ, both models returned the same number of people.

| 50 frames per clip | Frames that differ | with equal counts | Both | Only YOLO26s | Only RT-DETRv4-S |
|---|---:|---:|---:|---:|---:|
| Parking lot · G424 | 40 | 10 | 94 | 34 | 37 |
| Bridge | 9 | 0 | 2 | 8 | 1 |
| Hallway · G423 | 12 | 0 | 111 | 8 | 4 |
| Far lot · G340 | 49 | 14 | 52 | 52 | 25 |

The last three columns add up boxes over all frames, so one person is counted many times. **Next difference** stops where more people differ than in the 0.4 s before.

**Correction.** The initial release counted 57 identical rectangles twice or more within a frame. Collapsing exact duplicates reduced G340 matches for A from 104 to 59. We also exclude ambiguous identities when checking links. These are selected excerpts from known sources. Results cannot establish a detector ranking.

| Matched labels · MEVA | YOLO26s | RT-DETRv4-S |
|---|---:|---:|
| G424 | 5 / 400 | 26 / 400 |
| G423 | 113 / 210 | 110 / 210 |
| G340 | 59 / 394 | 73 / 394 |

[JSON](../outputs/watch.json) · [SigLIP 2](../outputs/watch-search.json) · [Node.js](../outputs/watch-review.json) · [ONNX](detector-trial.md)

```sh
node research/watch-review.cjs
python research/watch_search.py work/siglip2 "two people in the hallway"
```

[SigLIP 2 · Apache-2.0](https://huggingface.co/google/siglip2-base-patch16-224/tree/75de2d55ec2d0b4efc50b3e9ad70dba96a7b2fa2) → `work/siglip2/` · [Python 3.12](../research/detector-requirements.txt) · [Transformers 4.57.6](../research/watch_search.py)

[MEVA · Kitware Inc. / IARPA · CC BY 4.0 · Mikael Maffei / Sounds of Changes · CC BY 3.0 · GMDCSA-24 v2.0 · Alam et al. · CC BY 4.0](../media/SOURCES.md)
