# Follow the timing of a fall

**English** · [한국어](falls.ko.md) · [日本語](falls.ja.md)

[← Project overview](../../README.md)　·　[Explore the demos ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)　·　Demo guide 3 / 7

Research use only. Do not use these examples for safety decisions. Run commands from the repository root.

## Which decisions change on a new indoor dataset?

[Follow the decisions across 87 clips](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=en)　·　[Methods and counts](../fall-transfer.md)

The two rules share the same pose observations. A separate clip-level study compares daily activities with staged falls under two kinds of occlusion. The HARE recordings have no onset times, so we keep the timing study below separate.

## Why did two fall signals yield only one match?

[Replay in the browser](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en&tick=20)　·　[Two at a time](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en&run=2#study)　·　[Four actions](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=en#actions)　·　[Study notes](../dropouts.md)

<picture>
  <source media="(max-width: 600px)" srcset="../images/dropouts/phone.jpg">
  <img src="../images/dropouts/replay.jpg" alt="The same 21 inputs by count, with 70.0% versus 22.9% interval overlap in the browser" width="100%">
</picture>

At **4.00 s**, both timelines flag the same staged fall. Both kept 21 of 33 observations. Skipping every other pose gave one interval with **70.0%** overlap. Skipping four at a time split it in two. Even the best possible interval at those input times reached only **22.9%** against a 30% threshold.

With pose history and no mask, the mean number of matches across eight offsets fell from **32 to 5.5 out of 61**. Of these 61 falls, 47.375 on average could never meet the score with those missing inputs and the fixed merge rule. These are precomputed decisions with simulated gaps. [Skeleton diagram from Alam et al. · GMDCSA-24 · CC BY 4.0](../../media/SOURCES.md#fall-review-examples)

## When did each method first raise an alert?

<picture>
  <source media="(max-width: 600px)" srcset="../images/fall-review/mobile.jpg">
  <img src="../images/fall-review/player.jpg" alt="At frame 76, the single-frame card shows daily activity while the motion-history card shows a fall alert. Both use the same pose.">
</picture>

In the [backward fall](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76), **motion history first alerts at 3.80 s and the single frame at 4.20 s**. Click the two first-alert times to jump between them. Mask joints in the bottom 35% of the image or halve the sampling rate to see which decisions change. These six examples use precomputed decisions from the distributed video files. [Skeleton-only mode](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76&mode=pose) loads no video.

In [live monitoring](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=en), select **Start AI** to run the model in your browser. On three public fall clips, select a possible fall and then **Compare at this time**. Inspect up to five seconds on each side of the alert, then return with the same channels and filters. Live monitoring and the two recorded classifiers use different decision rules.

In a [separate analysis of 126 source recordings](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&method=trend&iou=0.3&tail=plus800#analysis), we extended the motion alarms by 0.8 s. Matches rose from **34 to 45**, and time in alarm during daily activities rose from **95.8 to 129.0 s**. Every first alarm still started at the same time. [Methods and limits](../fall-review.md) · [Results chart](../images/fall-review/analysis.jpg) · [Mobile view](../images/fall-review/mobile.jpg)

*Actual browser capture. GMDCSA-24 by Alam et al., CC BY 4.0. [Credits and edits](../../media/SOURCES.md#fall-review-examples) cover excerpts, resizing and pose overlays.*

## Does an alert cover the fall?

[![The same 61 falls scored four ways. The selected motion method matched 34, had insufficient overlap on 20 and never alerted on seven.](../images/cadence/alerts.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=trend&iou=0.3&lang=en)

**Try changing one thing.** Open the [interval comparison](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=tcn16&iou=0.3&lang=en) with TCN 16 selected. Lower the required overlap from **0.3 to 0.1**. The same alerts now match 10 falls instead of zero. In the fall clips, 48 of 55 alerts were too short to meet the original criterion even with perfect placement.

| Question | Current pose | Motion trend |
|---|---:|---:|
| [Four actions](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=actions&lang=en) · mean recall, CAUCAFall v5 | 77% | 73% |
| Same clips with joints in the bottom 35% of the image hidden | 32.5% | 40% |
| [Fall intervals](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=en) · matches at temporal IoU ≥ 0.3 | 34 / 61 | 34 / 61 |
| Alerts without a match, including extra alerts | 85 | 105 |
| Estimated median delay among matches | 0.65 s | 0.60 s |

The first test holds out two of ten participants at a time. It scores falls, sitting, kneeling and picking up an object equally, including abstentions. The second uses 126 previously examined GMDCSA-24 clips and v2.1 annotations. It estimates video time on a 200 ms grid. The 50 ms difference cannot establish faster inference. [Study design and limits](../pose-actions.md) · [Clip counts](../../outputs/action-study.json) · [Event counts](../../outputs/alert-study.json)

---

[← Run a model and review the evidence](browser.md)　·　[Follow people across gaps and camera views →](tracking.md)
