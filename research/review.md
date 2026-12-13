# Evidence review and sampling phase

[English](review.md) · [한국어](review.ko.md) · [日本語](review.ja.md)

[Demo](https://aetherion-dt.github.io/aetherion-edge-vision/review.html) · [JSON](../outputs/review-check.json) · [Media](../media/SOURCES.md)

Search by keyword, inspect the first candidate, record a decision and export all eleven cases. The 20 Hz timeline marks uncertain joints in amber. The report is generated from fixed fields. Export excludes video and coordinates. Review notes stay in memory until export or reload.

We extracted RTMPose-s joints from the seated PPE clip and reran the staged fall after blacking out the bottom 20% of RGB pixels. Both use the already credited GMDCSA-24 subject 1 excerpts. At 20 Hz the clean fall had 12/117 positive samples, the masked fall 0/117 with 57 abstentions and sitting 0/126. This differs from the earlier 23 FPS pilot.

Each +f button shifts the starting frame before subsampling. At 10 Hz, the masked clip produced two flags at offset zero and none at offset one. The window requires round(0.4 × Hz) consecutive samples and 1.5 seconds of history at most. Sampling changes effective duration and can skip unreliable frames. These observations cannot establish that slower sampling improves performance.

Next study: compare temporal rules alone with an optional local vision-language verifier using identical event windows. Require evidence timestamps, allow abstention and keep decisions with a human. Measure false alerts per hour, missed events, unsupported descriptions, latency and review time on unseen subjects. Keyword search and templates are implemented. Model-based verification remains a proposal.

```sh
node research/review-check.cjs
# Optional · RTMPose-s + jq
python research/extract_pose.py media/ppe.mp4 work/sit-full.json
python research/extract_pose.py media/fall.mp4 work/masked-full.json --mask-bottom .2
for clip in sit masked; do
  jq -c '[.frames|to_entries[]|[.key/20, (.value[5:]|map(map(. *10000|round/10000)))]]' work/$clip-full.json > work/$clip.json
done
```
