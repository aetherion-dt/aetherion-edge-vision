# Recorded factory and warehouse scenes

The replay clock comes from the decoded video. In the two monocular scenes the browser refines a precomputed candidate against the current red pixels. A missed observation suppresses the marker. Motion analysis uses the reproducible offline track. A cap, a patch and an annotated object are different kinds of evidence. None provides a machine command, stock transaction or safety clearance.

## Pick transfer

Amazon Robotics, [ARMBench defect detection](https://huggingface.co/datasets/amazon/armbench-defect-video), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Chaitanya Mitash, Fan Wang, Shiyang Lu, Vikedo Terhuja, Tyler Garaas, Felipe Polido and Manikantan Nambi, [ARMBench, an object-centric benchmark dataset for robotic manipulation](https://arxiv.org/abs/2303.16382) (2023).

* `pick.mp4` is a silent, resized H.264 version of nominal video `006050001653576183360`. `pick.json` includes a 30 Hz color track in the original 1280 × 560 image plane. The motion predictor follows a patch from the input tote. The largest red component is a comparison. 134 of 140 frames have an offline candidate. This is coverage on one selected clip, not a measure of tracking accuracy. The 3D scene maps image coordinates onto a transfer plane. Its lift, robot pose, bins and dimensions are illustrative.
* The 52 resized JPEGs and their labels are 13 **other** picks from the tiny archive. Names preserve the pick and camera numbers. The four camera labels disagree in some cases. Five picks have at least one multi-pick label. Camera 2 alone lacks that label on two of those five. These are annotation counts, not model predictions or quantity ground truth. The video cannot be assigned those labels.
* These derivatives and the three localized pick screenshots in `docs/images` retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Warehouse clearance

Hao Pang, Maximilian Gilles, Dennis Schüthe, Sven Dierfeld and Kai Furman, [MPLog, A Multimodal Panoptic Dataset for Intralogistics](https://doi.org/10.5281/zenodo.21296275). The original data and the adapted `warehouse-1.mp4`, `warehouse-5.mp4`, `cloud1.json` and `cloud5.json` are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The two camera sequences use the centre RGB image and the paired scan from frames 70, 80, 90, 100, 110 and 120 at each site. Each frame is held for one second with no synthesized movement. RGB frames are scaled, partially blurred for privacy and encoded as silent H.264. The scan derivatives include the fitted floor, camera projection, four distance bands and a reduced point cloud. Left is positive. Clearance uses the scan and published semantic classes, not an object detector trained here. The 5 cm sensitivity check is an assumption rather than a calibrated sensor uncertainty. A suggested parallel path covers only the sampled bands 1–5 m ahead, excluding the entry, turning space and moving objects.

## Sorting arm and independent equipment signals

* Marc Auledas Noguera, [Fanuc robot sorting in BRS2 Amazon fulfilment centre in Swindon](https://commons.wikimedia.org/wiki/File:Fanuc_robot_sorting_in_BRS2_Amazon_fulfilment_centre_in_Swindon.webm), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `sort.mp4` is a silent H.264 excerpt from seconds 9–24 of the 480p VP9 rendition. `sort.json` contains a 10 Hz track of the red joint cover, with approximate background translation removed for analysis. Screen displacement maps to a vertical plane. Arm geometry and depth are schematic. The 12 visual spot checks use the same clip. A one-second low-motion window starts at 3.8 s and is confirmed at 4.8 s. Motion returns at 9.2 s. This does not establish a line fault.
* Gadidjah Ögmundsdóttir, Ronal Bejarano, Udayanto Atmojo, Pranay Jhunjhunwala, Jan Blech and Valeriy Vyatkin, [Operational data from industrial automation demonstrator EnAS](https://doi.org/10.5281/zenodo.4742256), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `research/industry-events.json` contains derived timers, aggregate results and short excerpts of this separate laboratory conveyor. There is no time link to BRS2. Fit on 104,235 records before 2021 and evaluate on 115,658 later records. Of 67 evaluable operator motion-error marks, 51 have an earlier alarm within 30 seconds. Only 51 of 1,125 alarms match. The 12 marks at segment boundaries are excluded. A timer alone is a poor basis for dispatch. Manual marks are not exact fault onset times.
* The edited video, extracted tracks and signal excerpts in this section retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No affiliation or endorsement is implied by use of these datasets. The repository's software license does not replace the media licenses.

## Rebuild from original files

Use Python 3, NumPy, OpenCV and FFmpeg with libx264. From the repository root, set `DATA` to a directory with these inputs.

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
