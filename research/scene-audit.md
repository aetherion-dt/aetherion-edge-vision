# Which scenes merit a closer look?

[English](scene-audit.md) · [한국어](scene-audit.ko.md) · [日本語](scene-audit.ja.md)

The construction workbook lists at least two people in **68 rows with an image count**. In the campus annotations, **19 of 35 camera files** left after the source checks contain two person entries and a car entry at the same time. These figures describe which records to inspect. They add **zero** approved recordings to the independent evaluation.

[![Interactive counts from a construction workbook and two staged campus scenes, with filters for image counts and camera exceptions](../docs/images/field-intake/source.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0#source-audit)

[Filter the scene records](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0#source-audit) · [JSON](../outputs/scene-index.json) · [Collection protocol](field-intake.md)

## A scene record cannot tell us who wore a helmet

| Setting | Rows | Image count given | 2+ people | Helmet yes | Helmet no | Interference | Images¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Both settings](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0#source-audit) | 136 | 110 | 68 | 31 | 37 | 12 | 12135 |
| [Construction site](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=site&campus=all&limited=0#source-audit) | 62 | 62 | 42 | 28 | 14 | 0 | 5835 |
| [Workshop](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=workshop&campus=all&limited=0#source-audit) | 74 | 48 | 26 | 3 | 23 | 12 | 6300 |

¹ The image total covers every row with a positive image count, including single-person scenes. In worksheet 1, read rows 6–141. Start with column Q. A dash means the count was not used. Then retain rows with two or more people in column F. Columns N and P describe only that subset in this table. P contributes a count when it differs from `no`. For instance, 12 rows in the workshop subset mention an image interference condition. A helmet flag describes the scene as a whole. It does not establish compliance, the number of uncovered heads, usable video duration or the number of sites.

## 49 views of two staged scenes

| Scope | Views | Rows | Blank | People | Cars | Two people¹ | With a car¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Scene 1 · All](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=first&limited=1#source-audit) | 25 | 412 | 338 | 31 | 26 | 3 | 3 |
| [Scene 2 · All](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=second&limited=1#source-audit) | 24 | 633 | 2 | 256 | 288 | 22 | 22 |
| [Both · All](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=1#source-audit) | 49 | 1045 | 340 | 287 | 314 | 25 | 25 |
| [Scene 1 · Filtered](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=first&limited=0#source-audit) | 17 | 268 | 195 | 31 | 26 | 3 | 3 |
| [Scene 2 · Filtered](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=second&limited=0#source-audit) | 18 | 472 | 1 | 181 | 226 | 16 | 16 |
| [Both · Filtered](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0#source-audit) | 35 | 740 | 196 | 212 | 252 | 19 | 19 |

¹ The last two columns count **camera files**. For each file, inspect `visualObj` entries and their `visible_times`. Trim spaces and ignore case. Count `person` and `human` as people, and only `car` as a car. Merge intervals within an entry. The last columns require overlap for a positive duration between at least two person entries, then between those entries and a car. Touching at an endpoint does not count. This says nothing about how long they were together or how many different people they represent.

In scene 1, **338 of 412** category fields are blank. We never assign them a class from clothing, appearance, a name, a neighboring camera or the model output. In scene 2 only **2 of 633** are blank. A direct comparison of these counts could confuse a difference in annotation practice with a difference in activity.

The two scenarios share a campus. The views cover a car park, paths, a building and other areas. Some cameras recorded the same action. We kept the scenarios separate. No row was linked across views. We excluded each whole file that the authors list as lower-resolution or padded with black frames. Eight files were flagged in scene 1 and six in scene 2, counting a file only once. Camera 1 is absent in scene 2. The source and our [exception list](scene-plan.json) identify the views.

## Worker tracking and corridors

The worker-tracking release has 16 MP4 entries and 14 distinct published MD5 values. Two checksums occur twice. This metadata cannot prove that 14 independent recordings exist. For the corridor release we examined the listing only. It specifies CC BY 4.0 and separately describes a research purpose. We have not assumed that the recordings can be republished.

## A fixed two-camera follow-up

Can splitting an image change the number of matched small-person boxes in both views? We knew the parking results, the camera exceptions and the distribution of labels before fixing the selection rule locally. We then applied it to 316 candidate start times and recorded the choice here before reading video from either selected file. This procedure deliberately favors small people. It uses a single staged development scene.

In scenario 2, we chose **F2C17** and **F2C24**, from second 180 up to but excluding second 195. The manual labels have 37 and 45 fully visible human boxes at most 60 units tall on the 960 × 540 annotation plane. In 14 of 15 one-second samples, both views have at least two. Each label counts once per time and camera. The 82 boxes may depict some of the same people.

Check the original frame dimensions, timestamps and label alignment before inference. Keep both views or report why the comparison was blocked. Unmatched predictions remain unverified. No unannotated person should be treated as a confirmed false alarm.

[Selection rule](two-view-plan.json) · [Time-by-time counts](two-view-selection.json)

SHA-256　`55584a08df9d8312a33f2654c18244158de4718ad414bc980aac72b0cc4693dc`

## Reproduce these counts

The first two commands check the frozen result and synthetic examples with Python 3.10 or later. The last command uses curl to retrieve four Zenodo metadata records and three small files totaling 402,089 bytes, excluding the four listings. It verifies their hashes and recomputes the table in memory. No video, audio or image download is needed. We inspected the fields before choosing this descriptive analysis. This is not a preregistered evaluation.

~~~sh
python3 research/scene_scan.py
python3 -m unittest -q test_scene_scan
python3 research/scene_scan.py --remote
~~~

## Sources and changes

1. Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · CC BY-SA 4.0.
2. Thierry Malon et al. (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [ACM SIGMM](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/) · CC BY 4.0.
3. Eirini Konstantinou, Joan Lasenby, Ioannis Brilakis (2018). [Adaptive Computer Vision-Based 2D Tracking of Workers in Complex Environments, v1](https://zenodo.org/records/1218695) · [10.5281/zenodo.1218695](https://doi.org/10.5281/zenodo.1218695) · CC BY 4.0.
4. Sepehr Honarparvar (2025). [GICEDCAM sample datasets, 1.0](https://zenodo.org/records/15817431) · [10.5281/zenodo.15817431](https://doi.org/10.5281/zenodo.15817431) · [GICEDCam, Sensors](https://doi.org/10.3390/s25175331) · CC BY 4.0.

The scene table is adapted from the workbook in the first source and is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). We grouped rows and calculated counts. Campus counts are derived from the second source under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The code is [Apache-2.0](../LICENSE). No source workbook, annotation archive, video, audio, identity, individual bounding box or model weight is included with this audit.

<!-- construction-labels -->
[How many images contain at least two small boxes around people?](site-labels.md) · [Check the boundary choice](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=strict#source-audit)
<!-- /construction-labels -->

## One-second continuity test

For a separate test we counted source annotations in which the same object has a small, fully visible person box at two adjacent whole seconds. The selected window has **32 pairs in camera 17 and 29 in camera 24**. A person may contribute more than one pair. The counts were known before the experiment. We fixed the following protocol before retrieving the videos or running any model on them.

Sample at 5 Hz and omit zero to four intermediate observations. Use the same detections for five association rules, resetting after every second. The primary question is whether recovery at a gap of 0.8 seconds keeps more links without reaching a different annotated box. A separate check requires agreement in both time directions. Omission is simulated. It does not reproduce real occlusion. No person identifiers, coordinates, extra pictures or cross-camera links are released.

[one-second-plan.json](one-second-plan.json) · SHA-256　`3b61803c0a0678132c3d6daeb9d0bb34231805bb5ab6e89003a629f87e7f9e8a`

<!-- field-pair -->
## Two cameras and nine worksite scenes

Since the metadata audit, we evaluated the nine preselected worksite images and the two preselected campus views separately. The selection register remains unchanged. The development sample does not enter the independent field split or the quiet-time denominator.

[Does splitting the image help in both camera views?](../docs/two-views.md) · [Person detection and helmet signals in nine worksite scenes](../docs/site-trial.md) · [Source credits and changes](../media/SOURCES.md#field-pair-credits)
<!-- /field-pair -->
