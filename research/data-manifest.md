# Clip provenance and evaluation history

[English](data-manifest.md) · [한국어](data-manifest.ko.md) · [日本語](data-manifest.ja.md)

**Paddy Data · CC BY 4.0** — The RGB-D clips and the 25-trial recordings share four trials. See the [source mapping, derivatives and training exclusions](../media/industry/README.md) for the pick, drop and delivery comparisons.

[Switch how files are counted](https://vision.atrn.ai/catalog.html?lang=en#field-check) · [Registration, splits and independent review](field-intake.md)


**17 December 2026 · Development only.** The [close-up study](../docs/focus.md) adds a 12-second bridge excerpt and two stills. Including the original library, we have seen 41 excerpts from 37 recordings in 31 groups. We also exclude the two stills and four other originals screened during selection. No new recording qualifies for a blind test.

[SHA-256](../media/focus-sources.json) · [All three source credits](../media/SOURCES.md#focus) · [JSON](../outputs/field-candidates.json)

The original catalog snapshot follows.

**16 December 2026 · Still images for development.** [Aerial Dataset for Car and Person Detection v1](https://zenodo.org/records/21216709) by Alexandros Vasileiadis, Antonis Savva and Christos Kyrkou, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We selected the first JPEG in each of 11 recording archives. The [11-still parking pilot](../docs/parking-aerial.md) publishes the frame index, digest, counts and paired results. It adds no videos to the 40-clip library. The complete annotation archives and the 11 images stay local. [SHA-256](../outputs/aerial-inputs.json) · [DOI](https://doi.org/10.5281/zenodo.21216709)

Reviewed 15 December 2026 · [Clip ledger](../media/provenance.json) · [Credits and terms](../media/SOURCES.md) · [Validation protocol](validation-protocol.md)

**All 40 examples have already been examined.** We use them for demonstrations and repeatable diagnostics. We exclude them from any new test of generalization to unseen sites. The [library](https://vision.atrn.ai/catalog.html?lang=en) links each excerpt to its source and related clips.

| Inventory | What we checked |
|---|---|
| Playback files | 312.55 seconds of silent H.264 at 960×540 and 20 fps. The ledger records SHA-256 for each of 40 MP4s and 40 previews. |
| 36 original files | 29 from Wikimedia Commons, six from GMDCSA-24 and one from the UHD dataset on Zenodo. Some supplied several excerpts. Two excerpts also appear together in a composite. |
| 30 groups of related clips | We connected clips that share a file, documented location, dataset participant or parent clip. Ten originals have no assigned site. The group count cannot establish how many independent sites are represented. |
| Source verification | We checked 35 files in full. For `works`, we matched the first 30,000,001 bytes against the corresponding range of the [298,529,662-byte original](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm). Each `verifiedSHA256` covers exactly `verifiedBytes`. |

Four additional sources are listed in [Distant views](../media/SOURCES.md#distance). The airport walkthrough and the drone shot have different viewpoints from a fixed camera. Use them to explore failure cases. The original SigLIP moment search still covers its frozen set of 16 clips.

For example, `deck` and `platform` come from different parts of the same recording. We grouped them with `works`, `rig` and `crane` from the same construction site. The pairs `roof` and `facade`, and `crowd` and `crossing`, also share a source within each pair. The **composite** `paired` shows the same participant performing a staged fall and picking up an object, side by side.

[![The source card links five excerpts from a construction site, two from the same recording.](../docs/images/cadence/origins.jpg)](https://vision.atrn.ai/catalog.html?origin=deck&lang=en)

Actual browser capture. The thumbnails are resized frames from four recordings by Acabashi. The screenshot is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Open this example](https://vision.atrn.ai/catalog.html?origin=deck&lang=en) · Acabashi [13](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_13.webm) · [19](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [21](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_21.webm) · [92](https://commons.wikimedia.org/wiki/File:Building_construction_crane_Moira_Close_Broadwater_Farm_Haringey_2025_92.webm)

## Releases and distribution

- [CAUCAFall v5](https://data.mendeley.com/datasets/7w7fccy7ky/5) · 18 March 2025 · [DOI](https://doi.org/10.17632/7w7fccy7ky.5) · Eraso et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Ten participants performed five types of falls and five everyday actions. The publisher describes capture at 1080×960 and 23 fps. We checked filenames, participant and action labels, download URLs and hashes for [100 AVIs](cauca5.json) against the version 5 records. They were used in an [earlier external evaluation](../outputs/temporal-trial.json). No CAUCAFall videos are bundled.
- [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · 26 July 2024 · [DOI](https://doi.org/10.5281/zenodo.12921216) · Alam et al. The archive specifies [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The repository's [LICENSE](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/LICENSE) lists MIT. We follow the data record for video use. Eight CSVs in the [pinned release](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/tree/d3edb5d8d5c1d047270c11139396796469d08fbc) match the [file inventory](../outputs/catalogue.json), with 81 everyday activities and 79 falls. Participants 2 and 3 shared a room, as documented in [Table 22](https://pmc.ncbi.nlm.nih.gov/articles/PMC11416611/). Source formats vary. The original for `backward` is 640×480 at about 14.95 fps on average.
- [GMDCSA-24 v2.1](https://zenodo.org/records/13354453) · 21 August 2024 · Alam et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). All 160 MP4 paths and Git blob IDs agree across the [two tagged versions](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/compare/d3edb5d8d5c1d047270c11139396796469d08fbc...5abac7693229900cf80f722e878fbb119211fc1c). The README and all eight CSV files changed. The new `Classes` column gives activity intervals. We keep the v2.0 clip labels and use the v2.1 times only for [event scoring](alert-plan.json). Reusing the same videos supplies no new independent test set.
- The six GMDCSA-24 excerpts are `fall`, `pickup`, `ppe` (the seated control), `forward`, `backward` and `seated`. The composite brings the total to seven. The repository excludes the full source collections and third-party detector weights.
- The six [playback examples](alert-playback-plan.json) reuse existing public files. In `pickup` the actor reaches toward the floor and then sits down. The v2.1 labels name walking and sitting. We use it only as a non-fall control. The fall in `seated` has no explicit interval and is excluded from interval scoring. The [diagrams and decisions](../outputs/alert-playback.json) come from a new pass over the shipped video bytes. The separate 126-clip analysis still uses the original caches.

## Why prior use matters

| Temporal pose model | Training | Evaluation at the time |
|---|---|---|
| [TCN 16](../outputs/locked.json) | 16 clips from participant 1 | 24 from participants 2–4 |
| [TCN 48](../expanded-report.json) | 48 clips from participants 1–3 | 24 from participant 4 |

Within each study, training and evaluation shared no participants, rooms or source files. Across studies, 16 of the first evaluation clips later appeared in training. Eight clips appeared in both evaluations. Adding the two evaluation counts would double-count those eight.

The source of `fall` appears in both training sets and in `paired`. The timing trials use `forward` and `backward`, separate recordings of a participant represented in TCN 48 training. These trials measure how often scores update. The grouping relies on published dataset labels and does not use face or body matching.

## Reuse and verification

The [project code](../LICENSE) uses Apache-2.0. The included [TCN 16](../gap-head.json) and [TCN 48](../expanded-head.json) coefficients carry CC BY 4.0 notices. Check the terms of each [external model](../browser-models.json). Credit the creators and describe changes such as trimming, muting, resizing, compositing and overlays. Follow the applicable version of [ShareAlike](https://creativecommons.org/licenses/by-sa/4.0/) for adaptations. Public domain labels record the rationale on each source page. Review consent, privacy and jurisdiction separately.

~~~sh
python3 research/media_audit.py
python3 -m unittest test_media_audit
python3 research/media_audit.py --remote --cauca
~~~

The first two commands run offline. The last uses curl to compare public metadata and CSVs only. To verify originals you already hold, name each file `<origin-key>.src` and pass its directory with `--originals`. Keep personal recordings and camera identifiers out of the public inventory.

<!-- scene-audit -->
[Which scenes merit a closer look?](scene-audit.md) · [Filter the scene records](https://vision.atrn.ai/catalog.html?lang=en&place=both&campus=all&limited=0#source-audit)
<!-- /scene-audit -->

<!-- construction-labels -->
[How many images contain at least two small boxes around people?](site-labels.md) · [Check the boundary choice](https://vision.atrn.ai/catalog.html?lang=en&place=both&campus=all&limited=0&edge=strict#source-audit)
<!-- /construction-labels -->

<!-- field-pair -->
## Two cameras and nine worksite scenes

Since the metadata audit, we evaluated the nine preselected worksite images and the two preselected campus views separately. The selection register remains unchanged. The development sample does not enter the independent field split or the quiet-time denominator.

[Does splitting the image help in both camera views?](../docs/two-views.md) · [Person detection and helmet signals in nine worksite scenes](../docs/site-trial.md) · [Source credits and changes](../media/SOURCES.md#field-pair-credits)
<!-- /field-pair -->

<!-- one-second -->
## One-second study

The demo reuses the same reduced and compressed stills from scenario 2, without audio or additional pictures. The records published here contain counts. The software license and model weight terms are separate.

[Read the method and counts](../docs/one-second.md) · [Source notes and weights](../media/SOURCES.md#field-pair-credits)
<!-- /one-second -->

<!-- tracker-start -->
## Read the six-way comparison

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The two scenario 2 views belong to a single staged recording. This report adds aggregate derivatives of ToCaDa 2.0.0 under CC BY 4.0. Project code and Roboflow Trackers 2.7.1 each have an Apache-2.0 license. Install the package separately. Detector weights follow their own terms. The public archive contains no model weights.

The two JSON files store the same counts in different orders. There are 2 cameras × 3 models × 3 crop layouts × 5 gaps × 6 tracker implementations × 2 starts. Multiply by 14 windows per camera to obtain 15,120 rows. A file can be checked locally without any contact with a model host.

[Read the methods and controls](../docs/tracker-start.md) · [Plan published before tracker replay · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)
<!-- /tracker-start -->

<!-- prior-history -->
## Earlier observations on 13 shared intervals

[Results and reproduction](../docs/prior-history.md) · [Study plan published before this run · 7727a3f](https://github.com/aetherion-dt/aetherion-edge-vision/blob/7727a3ff153003a6a460c999864778125b45c065/research/prefix-plan.json)

We used the one-second intervals starting at seconds 181 through 193 in F2C17 and F2C24 of ToCaDa 2.0.0, scenario 2. We excluded the interval at 180 for all starts because it lacks a full preceding second. This leaves 29 and 27 reference pairs respectively. The new tables contain 35,100 rows of aggregate counts for five histories. No additional footage, coordinates, individual paths or weights are distributed.

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache-2.0](../LICENSE) · [trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) · [SOURCES](../media/SOURCES.md#field-pair-credits)
<!-- /prior-history -->
