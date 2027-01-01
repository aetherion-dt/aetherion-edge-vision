# Robot handling records

[Open the replay](https://vision.atrn.ai/handling.html?lang=en#miss) · [한국어](https://vision.atrn.ai/handling.html?lang=ko#miss) · [日本語](https://vision.atrn.ai/handling.html?lang=ja#miss) · [Media credits and terms](../../media/SOURCES.md)

How much of a failed pickup can a reviewer actually see? Use **First try**, **0.4 s later** and **Retry** to compare the measured finger motion with the wrist camera. Switch to the overhead view at exactly the same frame. For the shelf examples, compare alerts with the source annotations. For warehouse stows, budget the number of records to inspect.

The replay contains 26 selected cases. Timelines and model traces are computed offline. Notes and proposed checks are editorial interpretations of specific points in each excerpt. They are not automated root cause findings, control signals or safety checks. Records from different sources do not represent a single robot, location or operating period.

| Task | Cases | Evidence | Interpretation |
| --- | ---: | --- | --- |
| [Assembly](https://vision.atrn.ai/handling.html?lang=en#roll) | 7 | Two color and depth cameras, finger joint stream | Visual classifier plus a three-sample check |
| [Packages](https://vision.atrn.ai/handling.html?lang=en#carton) | 5 | Cropped and wide 2D warehouse video | Image change and feature motion |
| [Shelves](https://vision.atrn.ai/handling.html?lang=en#fall) | 5 | Color and depth sequence, joint positions, wrist wrench, camera poses and source intervals | Compare observed motion to a learned baseline |
| [Stow](https://vision.atrn.ai/handling.html?lang=en#tin) | 4 | Item and bin photographs, operator fields and structured inputs | Rank a fixed set for human review |
| [Bin paths](https://vision.atrn.ai/handling.html?lang=en#pouch) | 5 | Three color and depth pairs, sampled arm and blade paths | Examine independent signals within one cycle |

## Reproduce the records

The browser downloads the selected case and a second camera only on request. No model installation or external camera is needed for playback. From the repository root, run `python3 quickstart.py` and open `/handling.html?lang=en#miss` on the local server. Run `node --test handling.test.mjs` to check the delivered media and match chapter boundaries, scores, alerts and review totals with the data.

To rebuild the inputs, install [the tested dependencies](requirements.txt) in a separate Python 3.12 environment. Download the files at the revisions below, retaining the published paths. Use the scripts from the repository root with a separate output directory. The commands make no network requests. Do not replace the delivered files until the results have been compared. Encoding and model floating point results may vary by platform.

```sh
python3 research/handling/grip.py input/reboot output
python3 research/handling/parcels.py input/parcels output
python3 research/handling/shelves.py input/hsr output
python3 research/handling/stow.py input/stow output
python3 research/handling/bins.py input/blade output
```

The display files contain a little-endian 32-bit JSON length, a UTF-8 metadata block and the chunks described by each row in order. The first chunk is WebP. Optional context frames are WebP. Optional measured depths are deflated little-endian uint16 planes. Missing depth remains zero. A software depth buffer chooses the nearest projected sample when rotating. Coverage is the share of valid depths in the sampled field, excluding the letterbox when a valid mask is available. Camera-specific projection assumptions below matter even when the point cloud looks plausible.

## Assembly

[REBOOT](https://nanayawoa.github.io/REBOOT/) by Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou and Joseph Thekinen. These are laboratory teleoperation trials with deliberately induced errors and recovery actions. The project attributes the dataset under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The two distribution cards also specify [Apache 2.0](../../LICENSE). The screenshots and preview frames are adapted from these recordings. The original authors do not endorse this interpretation.

Place the two LeRobot v3 folders below `input/reboot`. Each needs `meta/episodes`, numbered data files with joint and depth columns, and the camera video files identified by the episode tables. The display key, episode, first and last frame are defined in [grip.py](grip.py).

* [16mm-bar_recovery_install](https://huggingface.co/datasets/REBOOT26/16mm-bar_recovery_install/tree/bd57968af5f3ed48bf9ac440c26d7fd062183c39) supplies bar episodes 5, 32 and 45.
* [16mm-cylinder_recovery_install](https://huggingface.co/datasets/REBOOT26/16mm-cylinder_recovery_install/tree/f1aec3a47371e2f5c0841e0fadd2021ecb60bb5f) supplies cylinder episodes 29, 0, 47 and 31.
* [Recovery annotations](https://huggingface.co/datasets/REBOOT26/annotation_data) provide trial context. Labels for fingertip appearance are defined separately in the script.

Every second frame from the 30 Hz source is retained. Frame 266 is therefore 0.4 s before frame 278. The overhead view crops the image and removes a screen edge. Both views retain strided depth samples from their own cameras. A nominal focal length of 535 pixels in the full 640 × 480 image, adjusted for the crop, supports relative perspective only. No calibrated distance or contact force is reported. The trace uses channel 13 of the recorded state scaled by 1,000 as an indicator of finger opening. Switching cameras leaves the wrist score unchanged.

The binary visual model uses pooled appearance features in a 224 × 224 crop starting at (208, 216). It estimates whether material appears between the fingertips. A high score alone cannot show that an object rose, stayed secure or reached its destination. The positive cue requires three consecutive sampled scores of at least 0.68 with joint readings between 1.5 and 9 and a range no greater than 0.75. The empty cue uses three low readings with scores no higher than 0.35 and joint values below 1.5. These are demonstration settings.

| Evaluation | Episodes | Labeled frames | True negatives | False positives | False negatives | True positives |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Five folds grouped by part type and episode | 103 | 307 | 139 | 2 | 0 | 166 |
| Held out from fitting | 9 | 27 | 15 | 0 | 0 | 12 |

These counts refer to the image classifier at its default decision boundary. They say nothing about accuracy on every video frame. Samples around closure and release were selected and visually labeled as described in `tags`. Two false positives were bar episode 30 frame 298 and cylinder episode 43 frame 296. All display episodes were held out. For bar episode 5 the dedicated evaluation subset covers frames 285, 307 and 356. **Frame 266 is outside that subset.** The bar is to the right, yet the classifier gives a score of 92/100. The three-sample rule withholds a decision. At 278 the score falls to 3 and the fingers meet. On retry it reaches 98 at 510. This counterexample is why the replay shows the images and the signal together.

## Packages

[Amazon.com, Inc. – ARMBench Defect Video](https://huggingface.co/datasets/amazon/armbench-defect-video/tree/9dfc617a584afbdeee737f2806af34271e95acdb), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [Mitash et al., ARMBench (2023)](https://arxiv.org/abs/2303.16382).

Place the five MP4 members listed in [parcels.py](parcels.py) directly under `input/parcels`, preserving the pick IDs and leading zeroes. They include four defect examples and one nominal control. Frame numbers follow decoded presentation order. A crop is resized to 640 × 480 and paired with a wide preview. The source onsets are annotation indices. In each of two hand-picked regions the change trace counts pixels whose grayscale value changed by at least 24. The arrows show tracked image features with a reverse check. Occlusion, rotation and a moving tote can all change these values. The regions were chosen after viewing the footage. They do not establish defect detection accuracy, metric trajectories or distances.


## Shelves

Santosh Thoduka, Juergen Gall and Paul G. Plöger, [A robot dataset of successful and failed placement executions](https://zenodo.org/records/4578539), 2021, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [the study](https://sthoduka.github.io/motion_anomaly_detection/) and the [HSR RGB calibration](https://github.com/sthoduka/motion_anomaly_detection/blob/204d91e1ea0f7012e27400fb0842e44debc035f2/apps/robot_render/rgb_camera_calibration.txt).

Extract the three published archives under `input/hsr` as `train`, `validation` and `test`, each containing the numbered `trial_XXX` folders. Keep the renderer masks, camera and sensor records, annotations, RGB and depth. [shelves.py](shelves.py) reads these files. The displayed frame index counts from zero within a trial. The 24-frame playback rate is illustrative. The recorded camera matrix parameters supply a pinhole approximation for the display. Lens distortion and occlusion can affect alignment.

A comparison with five frames earlier combines textured motion over two pixels after median flow subtraction with valid depth changes of at least 35 raw units. The arm mask excludes robot pixels. An outlined cell marks the most changed area, not an object detection. One tree ensemble estimates expected change from joint motion, camera movement and scene quality. A second learns the usual error from grouped predictions on training trials. The positive residual is divided by this estimated error plus 0.35 percentage points. A three-frame trailing median limits isolated peaks. Insufficient data suppresses the alert. Joint positions and changes in the wrist force vector are contextual readings.

The model uses 48 normal training runs. Three cutoffs use quantiles on six separate normal validation runs. The 67 test runs contain 60 runs with incidents and seven without. There are 66 inclusive incident intervals in 27,304 frames. Of these frames, 647 were unscored, including startup and insufficient observations. An interval counts as detected when any eligible alert overlaps it. A normal run with any alert counts once.

| Setting | Validation quantile | Approximate threshold | Intervals hit | Normal runs with alerts |
| --- | ---: | ---: | ---: | ---: |
| Sensitive | 0.95 | 1.33 | 43/66 | 5/7 |
| Standard | 0.975 | 2.14 | 37/66 | 2/7 |
| Strict | 1 | 4.12 | 18/66 | 0/7 |

The standard setting flags 963 frames. Only 365 of those are inside annotated intervals. At trial 48, the interval peak of 0.85 remains below even the sensitive threshold. In trial 113, only three frames of the 111-frame interval could be scored. Overlap on such a trial is weak evidence. This is an exploratory replay study. Inspection of test examples informed the method, so these numbers are not a blinded benchmark or a deployment estimate.

## Warehouse stow review

Amazon.com, Inc. – [ARMBench Stow Success Prediction](https://huggingface.co/datasets/amazon/armbench-stow-success-prediction/tree/0178eca0fb9b44b66f4a04a0a5fd8e1fad389f6a), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [Hudson et al., Stow (2025)](https://arxiv.org/abs/2505.04572) and [Mitash et al., ARMBench (2023)](https://arxiv.org/abs/2303.16382).

[stow.py](stow.py) uses `tabular/tabular_data.parquet` and the four selected cycle IDs under `image/induct` and `image/primary_pedestal_{pre,mid,post}`. The incoming item photo stays fixed. The three bin photographs are separate observations, with no interpolated movie or depth plane.

A gradient boosted tree classifier uses 12 initial fields and three size ratios. It does not use photos, final measurements or operator decisions as inputs. The target is failure according to `computed_success`. Five folds group records by 25 distinct bin geometries after rounding to millimeters. Each score comes from a fit without the corresponding geometry. The set has 72,652 cycles, including 10,219 failures. Average precision was 0.3938, ROC AUC 0.7758 and Brier score 0.1030. These are retrospective scores. Neither facility separation nor the availability of each initial feature before a real intervention is established.

| Review share | Jobs checked | Failures found | Failures missed | Successful jobs checked |
| --- | ---: | ---: | ---: | ---: |
| 1% | 727 | 500 | 9,719 | 227 |
| 10% | 7,265 | 3,342 | 6,877 | 3,923 |
| 20% | 14,530 | 5,278 | 4,941 | 9,252 |

The random baseline is the expected number of failures for a uniform sample of that size. The rank gives a review order, not a fault diagnosis. The example ranked eighth succeeded. Another failure ranked 70,642nd.

## Warehouse tool paths

Amazon.com, Inc. – [ARMBench Blade Insertion Affordance](https://huggingface.co/datasets/amazon/armbench-blade-insertion-affordance/tree/aa8201989219b7391f739657fb59e797f3688104), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [Hudson et al., Stow (2025)](https://arxiv.org/abs/2505.04572) and [Mitash et al., ARMBench (2023)](https://arxiv.org/abs/2303.16382).

[bins.py](bins.py) expects the five `ENGAGE_WALL_INSERT_run_*` folders listed in [bins.json](bins.json). The manifest pins all 35 inputs. The restricted reader recognizes the specific numeric representation from that release without importing arbitrary classes or calling a general object loader. These are different cycles from the stow review. No success labels are transferred between datasets.

Each cycle provides three RGB and depth observations and two ordered position traces. The image transformation uses mid-cycle camera calibration, each image's own crop and nearest-neighbor depth sampling. The 3D display compares relative shape only. The physical depth scale and registration between images and trajectory coordinates have not been verified. The path view preserves 241, 191, 135, 185 and 265 samples for runs 29358, 29359, 29360, 29363 and 29366, respectively. Six phase spans per cycle are matched to the recorded arm and blade sequences. Unassigned samples remain visible. Playback at 25 samples per second illustrates order, with no frame-to-photo synchronization claim.

## Two approaches to a USB-A connector

[Replay the pair](https://vision.atrn.ai/retry.html) · [Data and credits](../../media/SOURCES.md) · [Source revision](https://huggingface.co/datasets/REBOOT26/USB-A_recovery_install/tree/cfa3498a3982eb24554e88e77140247871eee3eb)

Use a local HTTP server at the project root for the binary payload. Two approaches in episode 0 share the original 30 Hz source clock. The first two downward crossings of 10 in the stored joint trace occur at frames 154 and 267. The 55 offsets per approach run from −36 to +72 in steps of 2. The wrist view, the cropped context view and the joint value come from one source frame. The reference event is a reproducible signal crossing, not a contact sensor.

The estimator looks for three dark runs in row 300 of the wrist image over offsets −24 through +6. It measures the midpoint of the plug relative to the midpoint of the two inner jaw edges. Positive means right in the image. Check the sensitivity traces at thresholds 45, 51 and 65. A missing run produces no estimate. The 213×160 depth grid takes the central return of each 3×3 cell, marks samples outside 460–3,600 mm as missing and never fills holes. Interpret the geometry in the camera frame only.

With the published directory named USB-A_recovery_install under the input root, run from the repository root using the same environment as the other handling extractors.

```sh
python3 research/handling/connector.py INPUT_ROOT /tmp/usb-pair.bin
cmp /tmp/usb-pair.bin media/industry/usb-pair.bin
node --test retry.test.mjs handling.test.mjs
```

The provided pack has SHA-256 `2ae824bb5f7cdaaace80614f52fd4349a09f3ec8b21f17f9ecaf31712d8cc631`. A codec change can alter the encoded bytes. Compare decoded frames, reference IDs and depth counts separately when changing dependencies.
