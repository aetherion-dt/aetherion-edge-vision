**English**　·　[한국어](offsets.ko.md)　·　[日本語](offsets.ja.md)

# Why do two readings of the parking cameras differ by 12 seconds?

[Fixed comparison plan](../research/offsets-plan.json) · [Clip table](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/meva-clip-camera-and-time-table.txt) · [Offset equation](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/clip-table-readme.md) · [Evaluation list](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware/list-of-annotated-meva-clips.txt)

## Three ways to find the same moment

For one pair of parking views in [MEVA](https://mevadata.org/) on 7 March 2018, the filename for A (G340) starts at 16:55:00. B (G424) starts six seconds later by its filename. Where would you look in B for a moment 40 seconds into A?

| Reading | Seek in B | Calculation |
|---|---:|---|
| Start times in the filenames | 34 s | Assume that B started six seconds later |
| Equal elapsed time | 40 s | Start both files together |
| Documented equation | 46 s | Add the listed 180 frames to A at 30 frames per second |

The first and third answers differ by 12 seconds. The two readings imply opposite directions for the adjustment. Arithmetic alone cannot establish the recording time or a fault in either camera.

Of the 4,220 table rows, 2,275 refer to themselves and 721 have no reference clip. Of the 1,224 rows naming a different clip, 484 have equal start times and 740 have different starts. In all 740, at 30 fps the adjustment implied by the filenames is the negative of the one in the equation. One named target has no matching row of its own.

## Check against action labels

We chose the following comparison after inspecting the table and part of the parking material. We set aside all 16 G340/G424 pairs for exploration. The primary comparison uses the **80 remaining pairs with nonzero offsets**. The other 59 pairs have zero offsets and must give the same count under every clock.

- Compare action onsets in A from 15 s up to, but excluding, 285 s. Under each clock, match to the same action class in B within one second of the predicted time. Each onset can be used once.
- Repeat with tolerances of 0.5 s and 2 s and after rotating the B records by 75, 150 and 225 s. Preserve counts by day and camera pair and disclose pairs without a match under any clock.
- The 80 pairs share 40 time slots. Coinciding labels could describe different events or people. We make no changes to camera timestamps and draw no conclusions about field performance.

Plan SHA-256 `c54752da872ee683d881962cbe3212253c812ce4d6d0378071348f1039c0bd5d`. This check uses action labels only. It never identifies people or links individuals across cameras.

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · Kitware Inc. and the Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt). We derived times and counts from the supplied data. The [code license](../LICENSE) is separate.
