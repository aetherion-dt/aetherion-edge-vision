# Recorded factory and warehouse scenes

The replay clock comes from the decoded video. In the two monocular scenes the browser refines a precomputed candidate against the current red pixels. A missed observation suppresses the marker. Motion analysis uses the reproducible offline track. A cap, a patch and an annotated object are different kinds of evidence. None provides a machine command, stock transaction or safety clearance.

## Cable pick and transfer

[Paddy Data, cable sorting RGB-D](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full) and [Paddy Data, 25-trial sample](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample). The adapted clips, depth grids, joint positions, landmarks, signal excerpts, classifier exports and three localized `docs/images/industry*.jpg` screenshots in this study retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No endorsement is implied.

A single operator teleoperated a pair of xArm7 robots. Follow the same trial from [pickup](https://vision.atrn.ai/industry.html?lang=en#pick) to [handoff](https://vision.atrn.ai/industry.html?lang=en#stop). The other trial shows a transfer to the right bin. Select a pixel to inspect optical-axis depth in millimetres. Change the 3D mode to compare the joint reconstruction, depth surfaces and points. No physical controls or live feed are connected.

| Cut | RGB-D episode | Original rows, inclusive | Frames | Question |
| --- | ---: | ---: | ---: | --- |
| `lift` | 2 | 432–792 | 181 | Which closure lifted the cable? |
| `drop` | 2 | 802–1078 | 139 | Did it stay in the receiving jaws? |
| `carry` | 3 | 264–474 | 106 | How did a single closure differ? |
| `bin` | 3 | 504–880 | 189 | Did the receiving bin change after release? |

### What is measured

* Each silent H.264 file is a 960 × 1350 atlas. We took every second 30 Hz row and scaled the front and overhead views to 960 × 540 each. The two 480 × 270 wrist views are crops. The video presentation time selects the same row for all four views, both grippers and the depth stream. Camera capture times can differ within a row. The interface shows the maximum absolute offset. Evidence checks reject a required camera more than 25 ms from the row clock.
* The `.bin` files contain sampled aligned depth from the lossless recordings. Each row has two 192 × 108 and two 80 × 45 grids. Zeros represent missing or out-of-range samples. Values are unsigned 16-bit millimetres with a per-frame delta predictor and independently deflated blocks of up to 15 frames. The camera intrinsics, crop rectangles, transformations and block lengths are in the accompanying JSON. The renderer undistorts rays, uses the moving wrist poses and discards samples outside the workspace. Surfaces skip depth jumps above 32 mm in fixed views or 13 mm on the wrists. Black cables and clear bin walls can have few returns. Views can disagree.
* `linkage.json` contains forward kinematics from recorded joints and the supplied robot description. Its tip check compares two representations of the same kinematics. It does not measure real-world position error. Trays and selected points along the cable are estimated from hand-marked front and overhead correspondences. The cable curve, interpolation, robot shells, bin contents and lighting are illustrative. They never enter the decision logic.
* The orange and cyan markers are projected tool centres. The rise measurement follows the front camera's vertical axis after the left opening crosses 42 mm. The near-depth fraction uses all pixels in a 144 × 130 wrist patch as its denominator and valid returns strictly between 90 and 202 mm as its numerator. The scene-view falling region uses changes in darkness below the tips. The 98 px shift is the vertical difference between two consecutive detected centroids at the original 1280 × 720 resolution. It is neither a metric fall distance nor a unique object identification.

### Inference and decisions

The browser evaluates a phase forest and a wrist-image classifier on exported features. Neither consumes the operator outcome, trial index, a later frame or the animated mesh. The separate review bookmarks and reference counts are retrospective. All scores below are descriptive of this sample. Four full recordings overlap the 25-trial sample by UUID. We excluded their counterparts 10, 13, 14 and 17 before fitting. Frame numbers in the two releases need not match.

| Check | Inputs | Result on four held-out trials |
| --- | --- | --- |
| Phase | Current tool coordinates, jaw openings and changes over 15 rows. Fifteen trees of depth at most six. | 93.58% balanced accuracy over 4,024 annotated rows. A tree using only openings scored 78.50%. The 119 unmarked rows were excluded. |
| Appearance | Logistic regression on 56 crop features including brightness, colour and edges. | 186 of 192 sampled contact-window labels matched. Six false positives. A score from 0 to 100 describes resemblance to contact in the wrist image. |
| Torque | Median magnitude of the compensated right-flange moment over 15 original samples. | Two cuts show 0.034 and 0.280 N·m. The 20 separate successful reference trials span 0.177–0.639 N·m. |

The 21-trial leave-one-trial-out checks are reported separately in `phase.json` and `wrist.json`. Wrist targets are weak interval labels derived from gripper timing with manually chosen windows on the two incomplete trials. Both wrist views and neighbouring frames are correlated. The phase classifier still predicts sorting on some rows after a drop. These scores measure neither fault detection nor successful picking.

1. **Pick.** A closure alone counts 31 events against 24 successful trials. The replay requires at least 90 mm of upward tip motion plus a front silhouette, wrist appearance and near-depth support for three consecutive samples. Both attempts in episode 2 reach 4 mm. Only the second clears the bin. Check the contact point before logging a retry.
2. **Handoff.** With the right gap nearly stationary, near-depth coverage drops from 84% to 20% in 0.13 s. Missing returns reach 64%, so this signal alone is ambiguous. A second camera detects downward motion while the receiving tip barely moves. Review the original bin and the receiving contact before counting a transfer. The paired success requires continued wrist evidence after the left opens, movement toward the bin, release and a sustained increase in the bin's dark area. It cannot count individual cables or verify colour sorting.
3. **Alternative rules.** The closure check compares counts per trial, so extras and misses do not cancel. The timing check uses the final run of rows with left and right gaps at most 42 and 60 mm respectively. One trial never reached handoff. A one-second overlap accepts the dropped cable and misses seven completions in 24 transfers. This is a replay of a decision rule, not an intervention on the robot.
4. **Load reference.** After five overlapping samples, a rise of at least 5 mm in the left opening over five rows starts the half-second torque comparison. The first complete fresh window is checked against the 20 training successes, without the four evaluation recordings. Missing readings suppress comparison. A flange moment is affected by orientation, placement and sensor compensation. It cannot measure finger pressure or establish a mechanical cause.

The side-by-side view aligns the two pick attempts at their first sampled left gap ≤42 mm. For the two transfers it uses the first displayed frame at or after the measured opening event. Original rows 977 and 622 become 978 and 622 at 15 fps. The offset is one 30 Hz sample. The pair advances only when both frames are available. Select either frame to inspect the corresponding 3D pose.

### When counts happen to match

The 25-trial check is independent of the main RGB-D review. The smaller release has wrist RGB and telemetry but no matching depth for every trial. Score each of the 21 development trials with a model fitted on the other 20. Score each of the four paired trials with the model fitted on all 21. The recording's outcome is used only after the vote.

* For each left closure ≤42 mm, find the first 90 mm rise while closed. Use the vertical of the front camera, verified against the common overhead calibration. For a handoff use the left opening event described above. Sample source rows +6, +8, +10, +12 and +14. Count wrist scores ≥0.70 within 25 ms of the sample. A pick also requires the jaw to remain closed and above the rise threshold on each voting row.
* At three supporting frames, 24 picks match the total but three overcounts cancel three misses. In 24 attempted transfers, 20 have wrist support. The remaining four include the single drop and three successful transfers. This is an example review queue. Check the second view before treating an absent cue as a failed transfer. The displayed torque does not enter the vote.
* The two releases may have different row origins and resampling. The comparison table uses only the smaller release. The synchronized player uses the full recording's original wrench samples. The region, thresholds and windows are exploratory choices from the same workcell.

There is only one recorded handoff failure. The alert rules and regions were developed on these scenes. This is an explanatory replay with no independent fault-rate or production-safety validation.

### Receiving bin across two layouts

[Compare the bin](https://vision.atrn.ai/industry.html?lang=en&receiver=0#stop) in the same four RGB-D trials. The first two recordings use a different bin layout from the last two. Open **Replay + 3D** for synchronized front and top video, two calibrated depth grids and projected tool centres. Select **Jaw opens** or **At the drop** to pause on the evidence. In **3D points**, drag either view to rotate both at the same scale.

| RGB-D episode | Front and overhead rows | Comparison windows | Dark area change | Newly dark and at least 15 mm closer | Result of the check |
| ---: | --- | --- | ---: | ---: | --- |
| 0 | 1020–1138 | 720–732 / 1126–1138 | −3.1 pp | 3,477 / 100,620 | Evidence of deposit despite overlap |
| 1 | 860–974 | 590–602 / 962–974 | +42.9 pp | 39 / 100,620 | Hold for occlusion, operator marked success |
| 2 | 918–1076 | 802–814 / 1064–1076 | +0.1 pp | 0 / 92,944 | Loss at handoff |
| 3 | 744–878 | 504–516 / 866–878 | +11.6 pp | 5,079 / 92,944 | Evidence of deposit |

Each `tray-*.mp4` is a silent atlas of two 960 × 540 views at 15 fps. Every second original row is used, with 266 playback frames across four recordings. Paired `.bin` files use the same per-second depth encoding as the main replay. The surface view back-projects both 192 × 108 grids, rejecting missing points and edges with depth jumps. The circular marker follows the projected tool centre. The dashed rectangle marks the measured patch in the top image.

The comparison runs after the work is complete. The wrist classifier, near-depth fraction, jaw openings and front motion supply the handoff evidence. A later opening of the right jaw alone cannot clear a loss flag. Original outcomes are only shown for comparison. Neither the final masks nor the recorded outcomes feed the per-frame detector.

* `tray.jpg` contains the centre frame of each window, cropped to 480 × 480. `tray.json` provides the two fixed regions (one per layout), wrist features, measurements, masks and timelines. Within the patch, use the median of seven sampled frames. Each depth point needs four returns between 140 and 970 mm. Sample the resulting surface at a two-pixel pitch using the top camera intrinsics. Values are half millimetres, with zero for missing points.
* Compare net dark area with the fraction of pixels that cross below 55/255 in luminance and simultaneously move at least 10, 15 or 30 mm closer along the optical axis. A separate window starting 18 original rows before the first window checks background changes. The illustrative rule requires at least 2% of the whole region and more than three times that earlier overlap.
* Withhold a count when over 10% of the patch is closer than 550 mm or fewer than half its pixels have paired depth. Scene-specific thresholds, views and windows were selected using these recordings. A changed patch cannot establish the identity or count of individual cables. This is a diagnostic comparison on four examples, with no independent estimate of fault-detection accuracy.

### Reproduce the cable study

Use a local copy of the [25-trial revision](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample/tree/c7c86f879fb36a96d0f9be894aab6caf0eb4f383) under `$DATA/sample` and the [four-trial revision](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full/tree/ea679ba14c7a4f079c58f82496da5f27c646545a) under `$DATA/cable`. The extraction used Python 3.12, NumPy 2.6.0, SciPy 1.18.1, scikit-learn 1.10.0, OpenCV 5.1.0, PyArrow 27.0.0 and FFmpeg 8.1.1 with libx264. The tests compare decoded data and source pixels. Different codec or numerical library versions may produce different bytes.

```sh
python3 research/industry_phase.py "$DATA/sample" "$DATA/cable" media/industry/phase.json
python3 research/industry_wrist.py "$DATA/sample" "$DATA/cable" media/industry/wrist.json
python3 research/industry_rgbd.py "$DATA/cable" media/industry
python3 research/industry_tray.py "$DATA/cable" media/industry
python3 research/industry_linkage.py "$DATA/cable" media/industry/linkage.json
RGBD_DATA="$DATA" PHASE_DATA="$DATA" python3 -B -m unittest test_industry_rgbd test_industry_phase test_industry_tray
node --test industry-evidence.test.mjs
```


## Warehouse pick transfer

Amazon Robotics, [ARMBench defect detection](https://huggingface.co/datasets/amazon/armbench-defect-video), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Chaitanya Mitash, Fan Wang, Shiyang Lu, Vikedo Terhuja, Tyler Garaas, Felipe Polido and Manikantan Nambi, [ARMBench, an object-centric benchmark dataset for robotic manipulation](https://arxiv.org/abs/2303.16382) (2023).

* `pick.mp4` is a silent, resized H.264 version of nominal video `006050001653576183360`. `pick.json` includes a 30 Hz color track in the original 1280 × 560 image plane. The motion predictor follows a patch from the input tote. The largest red component is a comparison. 134 of 140 frames have an offline candidate. This is coverage on one selected clip, not a measure of tracking accuracy. The 3D scene maps image coordinates onto a transfer plane. Its lift, robot pose, bins and dimensions are illustrative.
* The 52 resized JPEGs and their labels are 13 **other** picks from the tiny archive. Names preserve the pick and camera numbers. The four camera labels disagree in some cases. Five picks have at least one multi-pick label. Camera 2 alone lacks that label on two of those five. These are annotation counts, not model predictions or quantity ground truth. The video cannot be assigned those labels.
* These warehouse derivatives retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Warehouse clearance

Hao Pang, Maximilian Gilles, Dennis Schüthe, Sven Dierfeld and Kai Furman, [MPLog, A Multimodal Panoptic Dataset for Intralogistics](https://doi.org/10.5281/zenodo.21296275). The original data and the adapted `warehouse-1.mp4`, `warehouse-5.mp4`, `cloud1.json` and `cloud5.json` are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The two camera sequences use the centre RGB image and the paired scan from frames 70, 80, 90, 100, 110 and 120 at each site. Each frame is held for one second with no synthesized movement. RGB frames are scaled, partially blurred for privacy and encoded as silent H.264. The scan derivatives include the fitted floor, camera projection, four distance bands and a reduced point cloud. Left is positive. Clearance uses the scan and published semantic classes, not an object detector trained here. The 5 cm sensitivity check is an assumption rather than a calibrated sensor uncertainty. A suggested parallel path covers only the sampled bands 1–5 m ahead, excluding the entry, turning space and moving objects.

## Sorting arm and independent equipment signals

* Marc Auledas Noguera, [Fanuc robot sorting in BRS2 Amazon fulfilment centre in Swindon](https://commons.wikimedia.org/wiki/File:Fanuc_robot_sorting_in_BRS2_Amazon_fulfilment_centre_in_Swindon.webm), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `sort.mp4` is a silent H.264 excerpt from seconds 9–24 of the 480p VP9 rendition. `sort.json` contains a 10 Hz track of the red joint cover, with approximate background translation removed for analysis. Screen displacement maps to a vertical plane. Arm geometry and depth are schematic. The 12 visual spot checks use the same clip. A one-second low-motion window starts at 3.8 s and is confirmed at 4.8 s. Motion returns at 9.2 s. This does not establish a line fault.
* Gadidjah Ögmundsdóttir, Ronal Bejarano, Udayanto Atmojo, Pranay Jhunjhunwala, Jan Blech and Valeriy Vyatkin, [Operational data from industrial automation demonstrator EnAS](https://doi.org/10.5281/zenodo.4742256), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `research/industry-events.json` contains derived timers, aggregate results and short excerpts of this separate laboratory conveyor. There is no time link to BRS2. Fit on 104,235 records before 2021 and evaluate on 115,658 later records. Of 67 evaluable operator motion-error marks, 51 have an earlier alarm within 30 seconds. Only 51 of 1,125 alarms match. The 12 marks at segment boundaries are excluded. A timer alone is a poor basis for dispatch. Manual marks are not exact fault onset times.
* The edited video, extracted tracks and signal excerpts in this section retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No affiliation or endorsement is implied by use of these datasets. The repository's software license does not replace the media licenses.

## Rebuild from original files

Use Python 3, NumPy, OpenCV and FFmpeg with libx264. The ARMBench red-patch track in `test_industry_pick` was reproduced with OpenCV 4.13.0 (Python wheel 4.13.0.92, FFmpeg backend). Different video decoders can change the area of a thresholded mask. From the repository root, set `DATA` to a directory with these inputs.

* ARMBench `archive/armbench-defects-tiny.tar.gz` as `armmini.tgz`, `annotations/video_defect_labels_ALL_104075.csv` as `armlabels` and the selected MP4 from `archive/armbench-defects-video-0.1.tar.gz` as `arm/006050001653576183360.mp4`.
* MPLog `mplog/cali.json` and `mplog/{1,5}/{70,80,90,100,110,120}/{scan.npy,c_rgb.jpg}`.
* The Commons 480p VP9 rendition as `fanuc.webm` and the EnAS `EnAS_20200923-20210202.csv` as `enas.csv`.

```sh
python3 research/industry_pick.py "$DATA" media/industry
python3 research/industry_cloud.py "$DATA/mplog"
python3 research/industry_sort.py "$DATA/fanuc.webm" media/industry
python3 research/industry_events.py "$DATA/enas.csv" research/industry-events.json
MPLOG_ROOT="$DATA/mplog" ENAS_CSV="$DATA/enas.csv" ARMBENCH_ROOT="$DATA" \
 python3 -m unittest test_industry_pick test_industry_sort test_industry_cloud test_industry_events
```
