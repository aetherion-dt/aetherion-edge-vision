# Pilot results

[English](GMDCSA24-PILOT.md) · [한국어](GMDCSA24-PILOT.ko.md) · [日本語](GMDCSA24-PILOT.ja.md)

The table reports frame / temporal fall flags (total samples) for a staged fall, sitting and picking up then sitting, in that order. Rows cover clean 23 and 5 FPS, bottom 20% joint removal at 23 FPS, then bottom 20% RGB masking with new pose extraction at 23 and 5 FPS. One GMDCSA-24 participant, no kneeling. Exclude this participant from external testing. CAUCAFall downloads returned HTTP 403.

Clean first flags appeared at approximately 2.30 and 2.70 s using mean FPS. Temporal flags disappeared on both daily activities and on the RGB-masked fall. Fall abstentions increased from 62 to 80 of 135. Joint removal caused 165 abstentions on the pickup clip, while RGB masking left 14 frame-rule flags. Event precision, recall and onset delay remain unknown. Verify hashes below. Run `research/extract_pose.py INPUT OUTPUT` with and without `--mask-bottom .2`, then `node research/pilot.cjs POSE_JSON...`.

| Input | Fall | Sit | Pickup + Sit |
| --- | ---: | ---: | ---: |
| 23 FPS, Clean | 79 / 11 (135) | 2 / 0 (146) | 14 / 0 (165) |
| 5 FPS, Clean | 17 / 3 (30) | 1 / 0 (32) | 3 / 0 (36) |
| 23 FPS, Joint mask 20% | 3 / 0 (135) | 0 / 0 (146) | 0 / 0 (165) |
| 23 FPS, RGB mask 20% | 8 / 0 (135) | 0 / 0 (146) | 14 / 0 (165) |
| 5 FPS, RGB mask 20% | 0 / 0 (30) | 0 / 0 (32) | 3 / 0 (36) |

| v2.0 path | SHA-256 |
| --- | --- |
| Subject 1/Fall/05.mp4 | `1aad4e2ee93b5498283fdc4a0478a5913dffc2ac8e2538574cd821ffb1b485f1` |
| Subject 1/ADL/13.mp4 | `406dd142be0bf973302caabf38f1109d939b5f0154ef88158b3adc5a50859d51` |
| Subject 1/ADL/15.mp4 | `2cf0d421cfd8e34280bf02afc67a4f1d1abee3cd87a23f11e69ef393fedc6fdb` |

- <https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/tree/d3edb5d8d5c1d047270c11139396796469d08fbc>
- <https://zenodo.org/records/12921216>
- <https://data.mendeley.com/datasets/7w7fccy7ky/5>
