# How many images contain at least two small boxes around people?

[English](site-labels.md) · [한국어](site-labels.ko.md) · [日本語](site-labels.ja.md)

We matched 12,135 image filenames to their annotation files. We required every box to fit inside the frame and at least two boxes around people to measure no more than one ninth of the image height. This left **178 candidate images in nine scenes**. A single scene accounted for 100 of them. Allowing tiny coordinate overruns gives 201 candidates from the same nine rows. These are label counts. No image pixels are needed to reproduce them.

[Exact](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=strict#source-audit) · [Tolerance](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=tolerant#source-audit) · [JSON](../outputs/site-labels.json) · [Scene audit](scene-audit.md)

| Filter and setting | Pairs | Excluded | Empty | Used | 2+ boxes | 2+ small | Scene rows |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [All · Exact](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=strict#source-audit) | 12135 | 1251 | 35 | 10849 | 4288 | 178 | 9 |
| [Site · Exact](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=site&campus=all&limited=0&edge=strict#source-audit) | 5835 | 827 | 7 | 5001 | 1971 | 173 | 8 |
| [Workshop · Exact](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=workshop&campus=all&limited=0&edge=strict#source-audit) | 6300 | 424 | 28 | 5848 | 2317 | 5 | 1 |
| [All · Tolerance](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=tolerant#source-audit) | 12135 | 108 | 35 | 11992 | 4780 | 201 | 9 |
| [Site · Tolerance](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=site&campus=all&limited=0&edge=tolerant#source-audit) | 5835 | 1 | 7 | 5827 | 2295 | 196 | 8 |
| [Workshop · Tolerance](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=workshop&campus=all&limited=0&edge=tolerant#source-audit) | 6300 | 107 | 28 | 6165 | 2485 | 5 | 1 |

The first five numeric columns count files. The next column counts files with at least two small boxes. The final column counts distinct workbook video names among those candidates. A new filename does not establish a distinct recording site, camera or participant. We have admitted no new data to the independent evaluation.

## Box sizes and scene descriptions

| Setting | Person boxes | Small boxes | Candidate files · helmet yes | Candidate files · helmet no |
| --- | ---: | ---: | ---: | ---: |
| [All · Exact](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=strict#source-audit) | 15766 | 999 | 6 | 172 |
| [Site · Exact](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=site&campus=all&limited=0&edge=strict#source-audit) | 7590 | 772 | 6 | 167 |
| [Workshop · Exact](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=workshop&campus=all&limited=0&edge=strict#source-audit) | 8176 | 227 | 0 | 5 |
| [All · Tolerance](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=both&campus=all&limited=0&edge=tolerant#source-audit) | 17465 | 1091 | 8 | 193 |
| [Site · Tolerance](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=site&campus=all&limited=0&edge=tolerant#source-audit) | 8804 | 856 | 8 | 188 |
| [Workshop · Tolerance](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=en&place=workshop&campus=all&limited=0&edge=tolerant#source-audit) | 8661 | 235 | 0 | 5 |

Person and small-box totals use all nonempty files that passed the checks. Only the last two columns restrict the sample to images with two or more small boxes. A helmet field comes from the scene workbook. It assigns no status to a person or a particular frame. Neither a helmet violation count nor detection precision follows from this table.

## How we counted

- Match each JPEG stem to one label file. Removing spaces from workbook column A gives 110 video names with a positive image count. Each name has exactly the number of entries in column Q.
- Interpret each line as a class followed by normalized center x, center y, width and height. The only entry in `classes.txt` is `person`. We use zero-based indexing. **107 lines have class 1**, for which there is no entry. We do not guess what it means.
- Of the other lines, 16,293 lie fully within the unit square, 1,174 extend past an edge by at most 0.000001 of the corresponding image dimension and two extend farther. An unexpected class or an invalid rectangle puts the **entire label file** aside. The 35 empty files have no reference to score.
- Count a box as small if its recorded height is at most 1/9 of the image height. This is equivalent to 60 pixels at 540 pixels high. It does not measure physical distance or establish that a helmet is readable. Both boundary settings are descriptive choices made after inspecting the labels.

## Follow-up selection

We selected one image from each of the nine scenes that passed the strict boundary check. Sort candidates within a group by the numeric suffix, then take the lower of the two middle entries if the count is even. This gives 21 small boxes out of 30. We fixed the rule before reading the images or detector output. We deliberately chose views where people occupy little of the frame. The pilot therefore describes a subset of the source data.

| Scene | Candidates | Selected suffix | Small | All boxes |
| --- | ---: | ---: | ---: | ---: |
| Video25 | 7 | 312 | 2 | 3 |
| Video26 | 2 | 287 | 2 | 2 |
| Video27 | 57 | 285 | 3 | 4 |
| Video29 | 1 | 345 | 2 | 3 |
| Video35 | 100 | 511 | 3 | 5 |
| Video36 | 1 | 242 | 2 | 3 |
| Video38 | 1 | 592 | 3 | 4 |
| Video47 | 4 | 538 | 2 | 3 |
| Video86 | 5 | 2955 | 2 | 3 |

[Fixed procedure](site-trial-plan.json) · [Selected entries](site-trial-selection.json)

SHA-256　`71a4af689319c036d5cf12c377da0b3e01f7e6b0cf76d543dcb78657013ea49e`

## Reproduce the label audit

The last command uses curl for the record and workbook. A bounded HTTPS request reads only 4,434,421 bytes from the end of the archive, starting at `classes.txt`. This covers the labels and directory. The script checks the recorded SHA-256 values and label CRCs. We did not verify the MD5 of the entire 6,960,752,905-byte archive.

~~~sh
python3 research/site_labels.py
python3 -m unittest -q test_site_labels
python3 research/site_labels.py --remote
~~~

## Source and adaptation

Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

We linked the workbook to filenames, interpreted the class list, filtered labels and computed these counts. Adapted tables and the image selection are shared under the same license. The audit code is [Apache-2.0](../LICENSE).

## Do all small boxes show distant people?

After publishing the [sampling plan](https://github.com/aetherion-dt/aetherion-edge-vision/commit/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f), we inspected the nine selected stills and their labels locally. We recorded three concerns before running any of the five detectors on these images.

- `Video26`　One box lines up with a striped road marker. It is hard to tell whether a person is visible there.
- `Video29`　Two small boxes overlap behind a person in the foreground. It is unclear whether they mark two distinct people.
- `Video36`　One box covers the head and part of the upper body of a person close to the camera.

The main analysis keeps **all nine images and 21 small boxes**. As a sensitivity check, we will leave out the three whole images above and count matches and helmet signals again on **six images with 15 small boxes**. The focus is the change from the full frame to overlapping crops at 0.35. We also report the range of changes in person matches across all 84 ways to choose six images, together with how often the count increased, stayed the same or decreased.

The flags reflect a single visual review. We have left the original labels intact. Other rows may also be ambiguous. The 84 subsets overlap, and the number of reference boxes can vary. The range describes sensitivity to the choice of images. There is no independent evaluation or person-level helmet verification here.

[site-sensitivity-plan.json](site-sensitivity-plan.json) · SHA-256　`5d408765b91f122520bc486383ae53edb29a5470690cfbfa6737f9d2c67a2a32`

<!-- field-pair -->
## Two cameras and nine worksite scenes

Since the metadata audit, we evaluated the nine preselected worksite images and the two preselected campus views separately. The selection register remains unchanged. The development sample does not enter the independent field split or the quiet-time denominator.

[Does splitting the image help in both camera views?](../docs/two-views.md) · [Person detection and helmet signals in nine worksite scenes](../docs/site-trial.md) · [Source credits and changes](../media/SOURCES.md#field-pair-credits)
<!-- /field-pair -->
