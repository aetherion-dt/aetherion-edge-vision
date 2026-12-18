# Which recordings can enter a new evaluation?

[English](field-intake.md) · [한국어](field-intake.ko.md) · [日本語](field-intake.ja.md)

<!-- clocks -->
**We have accepted 0 independent field recordings and verified 0 event-free hours.** The initial discovery reports retain their original 348 full-file fingerprints. The active intake check now excludes **2,012 distinct SHA-256 fingerprints**, 36 legacy SHA-1 values and three byte prefixes. Files include photographs, excerpts and originals. Counting hashes does not count independent recordings.

[Receipt of added exclusions](field-exposure.json) · [Local checks](field_exposure.py) · [Construction camera clock audit](../docs/clocks.md). The additional checks cover 1,664 new whole-file hashes after deduplication, including 49 FIRESENSE videos, the MEVA and campus recordings, eleven IITU members, still-image studies and published crops. The two additional prefixes cover old screening files whose full extent we cannot certify. The [296 additional COCO images](torso-exclusions.json) in the [pose check](torso-plan.json) are also excluded. Only the fingerprints are published.

[The S09 video crop and its JPEG](../outputs/site-excerpt.json) add two file hashes from an already reviewed camera. Both derivatives and their source stay outside the independent test set.

The command `history` and all private registration steps use this extended set. Older candidate reports retain their historical values. To verify a past freeze, use the matching project revision. Do not rewrite an old lock. Use `python3.12 -S research/field_exposure.py --archives --coco` only with the four local study archives and the original 900-image cache present. No network request is made. Re-encodes, shared people, related locations and edited excerpts still need a manual check.
<!-- /clocks -->

[**Prepare offline review forms**](../docs/annotation.md) · [Practice on eight public clips](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en) · [Event policy](annotation-policy.json). Public practice files are ineligible. The offline form reads only the assigned file from disk and keeps predictions out of the review.

[![Chrome capture of the catalog. The two folders contain 544 and 123 distinct hashes with 9 in common, giving 658 in total.](../docs/images/field-intake/candidates.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en#field-check)

[Switch the counting method](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en#field-check) · [Aggregate results](../outputs/field-candidates.json) · [Prior exposure](data-manifest.md) · [Collection plan](field-intake-plan.json)

## Lab recordings are separate from field evidence

We added [28 long camera files](indoor-sources.json) from [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1) to the exclusion list. The publisher also supplies an experiment log and six physical channels. We grouped the data into **33 sensor sessions**. A recording can cross a video file boundary. A session involving fire material can also contain quiet periods. These distinctions rule out using the number of files or marked frames as a count of incidents.

[Study plan](indoor-plan.json) · [Time grid](indoor-grid.json) · [Clock checks](indoor_clock.py)

The grid includes 4,584 five-second blocks. In 19 of them there are too few sensor readings to use in the joint analysis. We preserve the gap and use the other 4,565 blocks for paired comparisons. We reserve an entire recording day for each evaluation fold. Only two dates contain both material and control sessions. We specify the analysis here before running the models. No field footage has been certified through this exercise. The [six excerpts and six stills](../outputs/indoor-media.json) also count as previously seen. [Results and limitations](../docs/indoor.md).

## How can a file appear in both folders?

We grouped the MP4 entries in the production dataset v1 by the SHA-256 values supplied by the publisher.

| Count | Training folder | Test folder | Subtract once | Total |
|---|---:|---:|---:|---:|
| File entries | 566 | 125 | 0 | 691 |
| Distinct SHA-256 values | 544 | 123 | 9 | 658 |

We found 32 hashes under multiple activity labels. A scene can contain more than one action. Check the 9 shared hashes before using these folders in an experiment. Treating copies of the same file as independent would put the same content on both sides of a split. Even different hashes can represent re-encodings of one recording, the same participants or the same site.

The excavation release v2 lists 21 RAR archives and one TXT file. In a separate offline check of 42 MP4 files in the four video archives, 38 passed the technical checks. We kept three private candidates. Distance, people and recording families still require review. [Packet checks and exclusions](../docs/field-streams.md) · [Follow the simulated frames ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&archive=0&frame=4#field-streams)

[Timing check · 9 originals, no images](../docs/source-clock.md) · [**Compare the clocks ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=walkway&using=avg#source-clock)　·　[Inspect the long gap](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=factory4&using=avg&packet=21#source-clock)　·　[Excluded time-lapse](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&clock=park&using=avg#source-clock)

### Sources and permissions

- Oğuzhan Önal, Emre Dandıl (2024). [Video Dataset for Safe and Unsafe Behaviours, v1](https://data.mendeley.com/datasets/xjmtb22pff/1). Mendeley Data. [10.17632/xjmtb22pff.1](https://doi.org/10.17632/xjmtb22pff.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Cheng Zhao, Weiwei Ye, Jinquan Xing, Xingyu Zhang, Jialun Niu, Huiguan Chen (2025). [A Comprehensive Image and Video Dataset for Computer Vision-Based Safety Monitoring in Foundation Pit Construction, v2](https://data.mendeley.com/datasets/xjm2czccx9/2). Mendeley Data. [10.17632/xjm2czccx9.2](https://doi.org/10.17632/xjm2czccx9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

These are the licenses listed by the publishers. This update adds aggregate counts and analysis code only. Check research use, publication permissions and withdrawal procedures separately for each source involving people. See the separate terms for [project code](../LICENSE) and [existing media and models](../media/SOURCES.md).

### Separate decisions on parking and corridor data

The [11-still parking pilot](../docs/parking-aerial.md) uses one image per recording at one parking area, only for development. Neither those images nor their source sequences count toward the independent video target. Keep the whole location out of the reserved split.

For [CITIC-MTMC v2025-11-03_lfs](https://zenodo.org/records/17512043), we reviewed the record and the [authors’ notes](https://github.com/GTEC-UDC/citic-mtmc-dataset/blob/v2025-11-03_lfs/Readme.md) only. The PF and PC passageway cameras record at up to 12.5 fps at 1920 × 1080. The released streams were converted to a constant 25 fps. Do not equate that with 25 independent observations per second. The dataset uses [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The MIT license applies to the accompanying code. We excluded the footage from this company demo and did not download or score it.

## Reproduce the counts

Run from the repository root with Python 3.10 or later. These checks work offline with the standard library and the public files.

~~~sh
python3 research/field_intake.py history
python3 research/field_candidates.py
python3 -m unittest -q test_field_candidates test_field_intake
~~~

The optional command below uses `curl` to fetch the two versioned folder and file listings through [the metadata checker](field_candidates.py). It skips media URLs and stops if the published listings differ from the saved aggregate. The browser verifies the aggregate’s hash before displaying any results.

~~~sh
python3 research/field_candidates.py --remote
~~~

## Register field material locally

For **each** setting (industrial floor, parking lot, corridor), aim for at least **8 original recording families across 3 sites**. Reserve at least 1 site per setting for evaluation. Separately, collect 6 hours of unseen recordings that reviewers confirm contain no target events. Meeting collection targets alone establishes neither performance nor permission to publish.

1. Choose a new study code. These commands create an empty register and show what is missing. Initialization refuses to overwrite an existing directory.

~~~sh
python3 research/field_intake.py init pilot-a
python3 research/field_intake.py preview pilot-a
~~~

2. Have the custodian verify permissions and the withdrawal procedure. Under `work/field/pilot-a/`, place the original bytes in `media/` and the supporting document in `rights/`. Name each file with its own 64-character lowercase SHA-256 digest. Omit extensions and symbolic links. Video checks require `ffprobe`, at least 1080 pixels on the short edge and 1920 on the long edge, and a known video stream duration. We also exclude both original campus recordings and all four preview sheets. A WebM or Matroska stream with no stated duration is eligible for a conservative bound only when [the packet checks](packet_clock.py) succeed. Count from the first to the last video timestamp, capped at the container end. Exclude any extra audio and the unknown length of the final frame. A regular playback clock cannot establish real elapsed time in a time-lapse.
3. Copy `row-template.json` into the `records` array of `register.json` once per interval. Use random, study-local 16-character lowercase hexadecimal codes. Keep names, face features, individual identifiers and original paths out of the register.

| Field | What to enter |
|---|---|
| `sha256`, `receipt` | Filenames of the original and the supporting document, respectively |
| `scene`, `split` | One of `industrial`, `parking`, `corridor` and either `development` or `reserved` |
| `purpose`, `exposure` | `sample` or `quiet` and `seen` or `unseen`. Anything seen by the modeling team stays in development. Use a separate unseen, reserved session for `quiet`. |
| `site`, `session`, `family`, `pools` | Site, synchronized recording session, group of originals and derivatives, and a list of groups whose participants may overlap. Include every relevant pool and keep each on one side of the split. |
| `inMS`, `outMS`, `sessionMS` | Inclusive start and exclusive end within the file. `sessionMS` is the start of that interval on the shared session clock. Use whole milliseconds starting at 0. |
| `farView`, `multiplePeople`, `borderline` | Booleans for distance, multiple visible people and ambiguity. All intervals require a distant view. A `sample` must show multiple people. |
| `checks` | Set each of the 6 flags to `true` only after checking provenance, research rights, withdrawal, overlap, groupings and clock alignment. |

4. Run [the register checks](field_intake.py). The `freeze` command accepts a nonempty register even before collection goals are met. Always read `belowTarget`.

~~~sh
python3 research/field_intake.py preview pilot-a
python3 research/field_intake.py freeze pilot-a
python3 research/field_intake.py verify pilot-a
~~~

`freeze.json` records the registration fingerprint, plan, implementation and review assignments. `verify` recomputes them. Checks cover known full and partial digests, declared group separation, time bounds and overlapping intervals in a file. If two cameras cover seconds 0–10 and 6–14 of one session, only 14 seconds count. `proposedQuietMS` reports the total before review.

## Review without seeing predictions

One reviewer labels every interval. A second independently labels a deterministic 20% sample rounded up within each combination of scene, split and purpose, plus every ambiguous interval. Withhold model predictions and the other reviewer’s decisions. The custodian combines completed records in `reviews.json`.

- In `primary` and any required `second` entry, supply a temporary `reviewer` code, confirmation of blinding (`blinded`), absence of a target event (`eventFree`) and uncertainty (`borderline`). Use `labels` for the SHA-256 of the annotation file in a common format without reviewer information. If the first reviewer identifies new ambiguity, obtain a second review too.
- If label hashes or event status differ, preserve both decisions. In `resolution` record the final `labels` and `eventFree`, plus `reason`, the SHA-256 of the adjudication note. Revisit registration if a target event appears in a quiet interval.
- Run these commands only once the reviews are complete.

~~~sh
python3 research/field_intake.py finalize pilot-a
python3 research/field_intake.py audit pilot-a
~~~

`finalize` writes `final.json` once. `audit` checks for changes in registration or reviews. `exactLabelAgreement` counts pairs with matching label hashes and event status before adjudication. `reviewedQuietMS` reports reviewed time.

These checks cannot establish consent, independence of reviewers, absence of near duplicates or label quality. Freeze the model, weights, code, thresholds and scoring rules separately before evaluation. Keep `work/` and review material private. Use `quickstart.py` for local demonstrations and avoid serving the entire repository.

<!-- scene-audit -->
[Which scenes merit a closer look?](scene-audit.md) · [Filter the scene records](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0#source-audit)
<!-- /scene-audit -->

<!-- construction-labels -->
[How many images contain at least two small boxes around people?](site-labels.md) · [Check the boundary choice](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=strict#source-audit)
<!-- /construction-labels -->
