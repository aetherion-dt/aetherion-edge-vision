# Following the frame of a changing street advertisement

[Follow the frame](https://vision.atrn.ai/signs.html?view=track) · [Compare a poster change](https://vision.atrn.ai/signs.html?view=switch) · [Move the virtual post in 3D](https://vision.atrn.ai/signs.html?view=block)

A camera can move past a display while the poster inside it moves independently. This viewer separates three questions.

1. Does the tracked quadrilateral agree with the labelled panel better than a fixed outline?
2. Does the outer housing help when the poster rolls?
3. How much of the image of the panel would a virtual post cover?

The first two use recorded images. The third is a geometric experiment. The images contain no measured obstruction, gaze, exposure time, audience counts or sales outcomes.

## Run

The default build reads only the checked-in WebP frames and measurements. It bundles the existing Three.js modules and Edge Vision pointer controls. Use Python 3.12, a local esbuild executable and Node.js 22 or later. Run from this directory.

```sh
python3 build.py /tmp/panel-replay.html --esbuild esbuild
node --test model.test.mjs
```

Open the HTML in a browser. Try `?view=switch&clip=9928&n=180` to compare frames or `?view=block&clip=2428&n=8&x=50&z=44` to place the post. Buttons and the slider work without dragging the 3D view. The plan fallback illustrates projected sight lines.

## Review a drifting outline and a changing poster

Open the built file with `?view=switch&clip=9928&n=180&alert=25&lang=en`. The orange inner rim and mint guarded estimate can be toggled against the white annotation on **both** images. The × above a bar flags a current inner rim IoU below 80%. This illustrative offline check uses annotations unavailable during ordinary tracking. It does not alter the tracker. The bar measures changed pixels in consecutive **guarded** crops.

1. At #0180 the inner rim overlaps the reference by 57.969%, the guarded estimate by 94.496%. A 40.14% change calls for visual review even after correction.
2. Choose **Drift only** to reach #0210. Inner rim IoU drops to 54.606%, yet only 3.81% of corrected pixels change.
3. Choose **Possible switch** to reach #0420 (46.02%). The buttons cycle through qualifying samples. Raising the threshold to 75% leaves no candidates.

Of 13 adjacent pairs at 25%, 7 have inner drift alone, 5 have both signals and 1 has neither. No guarded IoU falls below 80% here. A missing score or change value, or a guarded IoU below 80% on either side, withholds the comparison. The seed supplies the first reference and has no change value. The threshold includes equality for change and excludes equality for drift. These are sample flags, not verified switch events or audience measurements. The virtual post never contributes to either score.

## Data and transformations

Vincent Ogloblinsky, [AddArt Billboards, pinned revision](https://huggingface.co/datasets/vogloblinsky/addart-billboards/tree/5ed4324ced2fe163fcf9a11c7b9ffba2e5b982e7). The full collection uses mixed licenses. Only the author’s phone video frames and their panel annotations were used. Each selected image has the author and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) recorded in its metadata row. Attribution applies to the frames, outlines and screenshots. Frames were transcoded to WebP for replay. Measured tracks, comparison overlays and the virtual post were added. The author and the advertisers do not endorse these interpretations.

| Sequence | Source files | Use |
| --- | --- | --- |
| IMG_2426, IMG_2428 | train, frame 0000 through 0015 for each sequence | Camera motion |
| IMG_9928 | validation, 0060 through 0450 every 30 frames | Changing poster |
| IMG_0061, IMG_0064, IMG_0159 | train, 20, 16 and 16 frames | Additional checks, scores only |

[observations.json](observations.json) records source JPEG digests, per-frame quadrilaterals and scores. [extra.csv](extra.csv) contains 49 more comparisons. Frames are presented at an illustrative pace. Source frame IDs do not establish display duration.

### Method

- Start from four manually annotated corners on the first image only. Track two rings independently with pyramidal Lucas–Kanade flow. Reject matches with forward/backward error of 1.5 pixels or more. Fit RANSAC homographies using a 2.4 pixel inlier threshold.
- The near ring spans scales 0.88 to 1.13 about the panel centre. The outer ring spans 1.04 to 1.22. Switch permanently to the housing track for that sequence if the maximum corner disagreement exceeds 15% of the square root of the near area and fewer than 70% of the near matches support the transform.
- Compute IoU as intersection divided by union against a later annotation. Exclude the initial image in each sequence. Mean corner error uses source pixels.
- Rectify each tracked panel to 120×180, smooth with a 5×5 Gaussian kernel and compare the central 104×156 pixels. Flag a pixel when its mean absolute channel change exceeds 32 out of 255. The adjustable review threshold is the proportion of changed pixels. Glare, motion and alignment errors can also produce large changes.

The 13 post-seed images of IMG_9928 average 61.22% IoU for the near track and 95.18% for the guarded one. The three displayed sequences informed the settings. The remaining three sequences average 97.32% on 49 post-seed images versus 76.92% for a fixed outline. The near and guarded tracks agreed on those additional images. These are within-collection checks on short sequences from one city. The data cannot establish a general gain on other poster changes.

### Geometry

Assume a pinhole camera with a 65° field of view across the long image axis. Intersect the diagonals of the quadrilateral. For a planar parallelogram, its diagonal midpoints coincide, determining relative corner depths up to scale. Normalize the mean depth to 1. The simulated post is 0.072 wide and sits at depth 0.20–0.65. Its lateral position is a percentage of image width. The camera image shows the projected strip. Clipping the tracked polygon against that strip gives the covered fraction in image space. The virtual post is defined separately in camera coordinates for each image. Neither metric pose nor real scene depth is recovered.

### Recompute from original images

The measurement run used OpenCV 5.1.0, NumPy 2.6.0 and cwebp for preview encoding. Execute from the same directory. The optional download covers only the credited phone frames and sidecars.

```sh
python3 measure.py /tmp/addart-data /tmp/addart-demo --fetch --assets
python3 check_extra.py /tmp/addart-data /tmp/addart-demo --fetch
cmp observations.json /tmp/addart-demo/observations.json
cmp extra.csv /tmp/addart-demo/extra.csv
```

Omit `--fetch` if the local folder has the original JPEG basenames and the train.metadata.jsonl and validation.metadata.jsonl sidecars. Optical flow, image decoding and RANSAC may differ across implementations. Confirm the source digests before comparing scores.
