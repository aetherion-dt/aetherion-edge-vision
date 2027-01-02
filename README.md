# Aetherion Edge Vision

**English**　·　[한국어](README.ko.md)　·　[日本語](README.ja.md)

**Watch in 20 seconds:** [AI found both hands. So where is the left one?](https://www.youtube.com/shorts/Qqx1u2SXpvo)　·　[한국어](https://www.youtube.com/shorts/wUpR6jIPyIU)　·　[日本語](https://www.youtube.com/shorts/HOsMqemLnFU)

[**Where did the bicycle go?**](https://vision.atrn.ai/street/?lang=en) Turn the street at 2.2 s and check the rear camera. Compare tracking with images alone and with LiDAR.

## Did the robot drop the bar or miss it?

[**Watch the first attempt**](https://vision.atrn.ai/handling.html?lang=en#miss). The bar is to the right of the fingers, yet the model gives it 92 out of 100. Select **0.4 s later**. The tips meet with nothing between them, and the score falls to 3. Choose **Retry** to see the bar between the fingers.

[![Wrist image, measured depth, and a chart of the visual score and finger motion at the same instant](docs/images/handling.jpg)](https://vision.atrn.ai/handling.html?lang=en#miss)

Explore **26 cases** from research labs and warehouses across five tasks.

| Task | What to look for |
| --- | --- |
| [Assembly](https://vision.atrn.ai/handling.html?lang=en#roll) | Use two camera angles and their depth readings to trace a cylinder as it rolls away after release. |
| [Packaging](https://vision.atrn.ai/handling.html?lang=en#carton) | Use 2D motion arrows to distinguish a separating piece from the moving tote behind it. |
| [Shelving](https://vision.atrn.ai/handling.html?lang=en#fall) | A book falls without an alert. Change the threshold and compare [a neighboring book moving](https://vision.atrn.ai/handling.html?lang=en#neighbour). |
| [Stow](https://vision.atrn.ai/handling.html?lang=en#tin) | Choose a share of 72,652 jobs to inspect. The top 10% contain 3,342 failures and leave 6,877 unseen. |
| [Robot paths](https://vision.atrn.ai/handling.html?lang=en#pouch) | Find the yellow pouch in three photos. Rotate and replay the arm and blade paths in 3D. |

The wrist score estimates whether material appears between the fingers. A lift needs separate verification. Alerts and ranks are precomputed. Scene explanations and proposed checks are editorial. In the warehouse path examples, the three stills and trajectories belong to the same cycle, but individual poses have no verified photo timestamps.

<sub>Screenshot adapted from REBOOT by Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou and Joseph Thekinen. Wrist frame with analysis overlay. [Sources and license terms](media/SOURCES.md) · [Methods and reproduction](research/handling/README.md)</sub>

## Which camera sees the pedestrian first?

[![Two views of the same moment as a robot approaches a blind corner](media/previews/field-corner.jpg)](field-view/README.md)

The robot sees a wall. A second camera sees someone walking towards the corner. Pause on the first partial detection, then turn the second camera to find out which part of the corridor drops out of view. The Chicago drone study explores a different failure mode. A car disappears under a ramp, and the viewer leaves the returning trace unconfirmed.

In **Atrium crossing**, a fixed camera records a pedestrian approaching an aisle. Switch B between a simulated robot and two elevated mounts. Try **Departures** to compare the closest passes using the same recorded paths.

In [the three-person replay](https://vision.atrn.ai/field-view/?site=tokyo&lang=en&at=0.7&focus=P01#crowd), choose **Keep tracking · 3**. With P01 selected and the full frame in view, consecutive pose pairs rise from 37 to 45 for the same 144 crop requests. This measures continuity in the clip. It does not score joint accuracy.

In **Shibuya**, open **Crowd poses** and choose one or three pedestrians. Orbit the scene to compare a pose to the source frame. At 3.1 seconds the selected box overlaps a neighbour. The view keeps only the position when joint evidence is weak. [Pose checks and timing](field-view/SOURCES.md#shibuya-pose-comparison)

Open **Songdo** and select **Sidewalk**. At 5.7 s, compare the simulated robot’s location under the tree from above and from street level. Choose a vehicle’s speed plot to find it in the same drone frame. [Recording, source and assumptions](field-view/SOURCES.md#songdo-junction).

In **Bus stop**, change the street camera at 9.9 seconds and see who is under the shelter. In **Sion rooftop**, raise a virtual mast and compare the sightline with the original photo. [Bus recordings](field-view/SOURCES.md#mutc-bus-shelter) · [Rooftop photos and survey](field-view/SOURCES.md#sion-rooftop)

In **Indoor drones**, stop at 51.96 seconds. Both cameras have a detection, but each sees a different aircraft. Switch to all four and compare the recovered locations with the [motion-capture record](field-view/SOURCES.md#four-camera-drone-recording).

In **Drone & forklift**, follow the cab until leaves block it. Select the fixed orange bin to see [why 329 pixels of apparent motion correspond to only 11 cm of estimated drift](field-view/SOURCES.md#dortmund-entrance-plaza).

In **Delivery robot**, compare the [Tallinn dashcam and the 3D crossing](field-view/SOURCES.md#tallinn-crossing). Open **Zoom in** to inspect the gaps caused by a signal pole and a passing pedestrian, one frame at a time.

[Around the car](field-view/README.md#around-the-car) · Follow one cyclist as a car passes. Check the original image, change to the reconstructed street and compare the image detections with projected 3D boxes. The [FZI-AURA recording](field-view/SOURCES.md#a-car-with-eight-cameras) includes eight cameras and two roof LiDARs.

Move the divider across a cyclist in [two renderings of the same instant](field-view/README.md#street-in-motion). In **Art**, the camera circles the car independently of the replay clock. Choose **Rear right** at 2.2 seconds to compare the captured image with a stylised 3D view.

[![Street in motion](media/previews/field-styles-drive.jpg)](field-view/README.md#street-in-motion)

[Warehouse visibility](field-view/SOURCES.md#an-indoor-drone-and-a-worker) · Compare a real photo with a 3D view, look behind the crates and see when a flying camera would lose the worker.

[One drone, three cameras](field-view/SOURCES.md#three-lenses-on-a-drone) · In **Wide, zoom, thermal**, select a vehicle in the parking model. Check which other cameras recorded a mark at the same position, then follow a pedestrian past the thermal image boundary.

[Run the camera study](field-view/README.md) · [Measurements, assumptions and media terms](field-view/SOURCES.md)

## When did the hands let go?

Start with the [five demo topics](https://vision.atrn.ai/?lang=en) or go directly to the [cutting board replay](https://vision.atrn.ai/motion-stage/transfer.html?lang=en&task=return). The navigation stays available across the three motion views. On a narrow screen use **All demos**.

In [**Pick and place**](https://vision.atrn.ai/motion-stage/transfer.html?lang=en), compare the arrival of the carrot pieces with the moment the hands move away. Then switch to the cutting board. It returns to the worktop, but the recording ends before a clean release can be confirmed.

Select **Check rest** to see the last observation in a stable surface window after the hands withdraw. **My recording** pairs your MP4 with [calibrated 3D observations](docs/motion-stage.md#local-3d-recordings) in the browser.

[![The two hands lifting carrot pieces, a reconstructed path and a height trace at the same instant](docs/images/hand-transfer.jpg)](https://vision.atrn.ai/motion-stage/transfer.html?lang=en)

- [**Watch two people cross**](https://vision.atrn.ai/motion-stage/?clip=exchange&lang=en). Check the track numbers before and after the overlap. Missing observations stay empty. Select one track to follow its wrist path. For a local video, region search can propose a third pose when three distinct person detections support it.
- [**Inspect a hidden hand**](https://vision.atrn.ai/motion-stage/hands.html?case=2&lang=en). Both hands were initially located in the same area. Compare the initial estimate with a second pass that traces the left hand back from a clearer frame.

The object path combines surface estimates from stereo video with recorded joints. Contact force is unknown. Personal video and camera input run in the browser. The first session downloads tracking models from Google.

<sub>Example image · Humanola, Egocentric Sample · excerpt from episode 4 with a 3D path overlay · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Sources, methods and reproducible checks](docs/motion-stage.md)</sub>

## Where was the USB plug when the fingers moved?

[Compare two attempts](https://vision.atrn.ai/retry.html?lang=en) · [Timing and measurement](research/handling/README.md)

![Two wrist camera views of the same USB plug and matched depth samples](docs/images/usb.jpg)

On a matching finger signal, the plug centre sits **159.5 px left** of the fingertip midpoint on the first approach and **10.5 px right** on the second. Switch to depth and step across the same relative frames. These staged, teleoperated trials support an image comparison. They provide no metric displacement estimate.

## Did the camera move or did the poster change?

[Track a panel](https://vision.atrn.ai/signs.html?lang=en&view=track) · [Compare posters](https://vision.atrn.ai/signs.html?lang=en&view=switch&n=180) · [Move a virtual post](https://vision.atrn.ai/signs.html?lang=en&view=block) · [Method and limits](research/signs/README.md)

[![Camera, billboard and a virtual obstruction with the source frame beside the 3D view](docs/images/signs.jpg)](https://vision.atrn.ai/signs.html?lang=en&view=block)

Start at frame **0180** in the poster comparison. The inner track overlaps the annotation by **58.0%**. Following the outer housing raises the overlap to **94.5%**. In the 3D experiment, move a post across the camera’s view to see which part of the panel it would cover. The post is simulated. Visible area in an image does not measure audience attention or advertising reach.

<sub>Image sequence with tracking overlays and a simulated post · [AddArt Billboards](https://huggingface.co/datasets/vogloblinsky/addart-billboards/tree/5ed4324ced2fe163fcf9a11c7b9ffba2e5b982e7) · © Vincent Ogloblinsky · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)</sub>

## Where do two detectors disagree?

**[Compare four scenes ↗](https://vision.atrn.ai/watch.html?lang=en)**　At six seconds YOLO26s marks two people and RT-DETRv4-S marks four. Press Next difference to enlarge each person only one of them marked. These are predictions. At 7.4 seconds YOLO26s takes a fire hydrant for a person. The four 10-second excerpts come from previously studied recordings.

**Largest gap** takes you to 2.2 s in the parking lot. Four boxes have no match across models (one from A and three from B). Use **Next difference** to see equal counts at 3.4 s with one unmatched box on each side. **Previous difference** takes you back. Repeated presses of **Largest gap** cycle through tied peaks.

At 2.2 s, press **Compare 4 ↗**. Both panels show the same crop. With **Only A #1** selected, tap 2.0, 2.2 and 2.4 s. The counts (A/B) change from 0/0 to 1/0 to 1/1. Each panel counts boxes whose centers fall inside the fixed area. This does not establish identity across frames. Close to return to 2.2 s.

If a local server cannot seek within a clip, the viewer retries just the selected clip in memory (up to 8 MiB). Switching cameras cancels the retry and releases the temporary URL. If the frame still cannot load, reload the page to try again.

[![At 6 seconds, YOLO26s marks two people and RT-DETRv4-S marks the same two and two more, shown enlarged.](docs/images/watch.jpg)](https://vision.atrn.ai/watch.html?lang=en)

<sub>MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · [Mikael Maffei / Sounds of Changes · CC BY 3.0](media/SOURCES.md) · [JSON](outputs/watch.json)</sub>

**[What can a missing frame change?](docs/watch.md)** Try a missing observation every second, move the zone and review a one-second stay. Search four clips with SigLIP 2 or hide pose samples in three staged actions.

[Compare your device ↗](https://vision.atrn.ai/watch.html?lang=en#results)　[Run the WASM test, export JSON and compare it locally with an Apple M4 Pro.](docs/hardware.md)

**Which part of this parking lot would you enlarge?** Aetherion Edge Vision is an open-source lab for video AI in browsers and on edge devices. Pick one of 15 regions. See what the detector missed, then run two models on the same crop in your browser.

[**Choose a region ↗**](https://vision.atrn.ai/transfer.html?lang=en&camera=G340&choice=tap&region=01)　·　[Compare two models](https://vision.atrn.ai/transfer.html?lang=en&camera=G423&choice=tap&region=08&pair=1#tfPair)　·　[Explore 897 frames](https://vision.atrn.ai/transfer.html?lang=en&study=1#tfStudy)　·　[All demos](https://vision.atrn.ai/explore.html?lang=en)

<a href="https://vision.atrn.ai/transfer.html?lang=en&amp;camera=G340&amp;choice=tap&amp;region=01">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/transfer/phone.jpg">
    <img src="docs/images/transfer/camera.jpg" alt="G340 at 10 seconds. YOLO26s matches none of eight labels in the full image and five after region 01 is added. The right panel shows the selected crop." width="100%">
  </picture>
</a>

**Try region 01.** In this photo, YOLO26s matches **0 of 8** labels in the full image and **5 of 8** with a second pass. A model trained to pick regions in synthetic warehouses chooses region 04 and finds none. Start with saved CPU predictions or choose **Run AI** to compute your own.

**What happens beyond this photo?** Across 897 images from three cameras, the motion rule matched **151** of 1,074 small labels. The learned choice matched **80** with the same detector. It gained 17 and lost 88. These are repeated observations of staged activity. Some people are unlabeled. [Methods and limitations](docs/transfer.md) · [Counts](outputs/zoom-transfer.json)

<sub>Research only. Do not use for safety decisions. · MEVA KF1 1.0 · Kitware Inc. / IARPA · CC BY 4.0 · [Source and edits](media/SOURCES.md)</sub>

<details>
<summary>See where each method looked</summary>

[![YOLO26s matches 151 versus 80 of 1,074 small labels. The grids count how often each region was chosen across 897 frames.](docs/images/transfer/card.jpg)](https://vision.atrn.ai/transfer.html?lang=en&study=1#tfStudy)

</details>

## Did the cable move with the robot?

[![Synchronized robot video and 3D replay showing a cable falling between two grippers](docs/images/industry.jpg)](https://vision.atrn.ai/industry.html?lang=en&trial=drop&frame=982#stop)

* [Robot pick](https://vision.atrn.ai/industry.html?lang=en#pick) — Two attempts reached the same 4 mm jaw gap. Step through the reopening and the lift. Only one pick counts.
* [Sorting arm](https://vision.atrn.ai/industry.html?lang=en#stop) — At 6.00 s the cable slips while the receiving jaws stay 20 mm apart. Compare the right wrist with the front view, then check a successful delivery.
* [Check the bin before and after](https://vision.atrn.ai/industry.html?lang=en&receiver=0#stop) — The robot added a cable, yet the dark area fell by 3.1 percentage points. In **3 · Overlap**, find where colour and depth changed together. Open **Replay + 3D** to inspect the jaw opening. In **4 · Blocked**, the arm obscures the bin and the count stays on hold.
* [Aisle clearance](https://vision.atrn.ai/industry.html?lang=en#aisle) — The first LiDAR scan leaves 115 cm on a centred path. Adjust robot width and test a lateral offset across four bands.

Follow the same trial from pickup to handoff. Select a pixel to inspect depth in millimetres, then switch the 3D view to the measured surface or points. Four cameras, robot joints and a right wrist sensor share a clock. The arm housings and cable shape are approximations.

**Guided replay** switches to the camera that shows each cue. Use **Compare side by side** to align both attempts and inspect either frame in 3D. In the [25-trial sample](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample), the wrist check and the recorded outcomes both total 24 picks. A trial-by-trial comparison reveals three overcounts and three misses.

The phase classifier reached 93.6% balanced accuracy over 4,024 annotated rows in four held-out trials. That measures task phase only. One recorded drop is insufficient to estimate a fault detection rate. This replay sends no equipment commands.

[Warehouse pick](https://vision.atrn.ai/industry.html?lang=en&view=record#pick) · [Sorting pause](https://vision.atrn.ai/industry.html?lang=en&view=record#stop) · [Simulation](https://vision.atrn.ai/industry.html?lang=en&view=sim#pick) · [Sources and reproduction](media/industry/README.md)

<sub>[Paddy Data](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · Sampled and cropped recordings · [three.js r180 · MIT](three-LICENSE.txt)</sub>

## One walker, five tracking numbers

In a selected four-second clip, one pedestrian received five different numbers at five one-second samples. Predicting where the box would move kept one number across all five. This offline experiment uses the same detections for both methods. The live demo still uses its existing tracker.

| Six additional windows | Previous box | Motion prediction | Comparable pairs / eligible pairs |
|---|---:|---:|---:|
| RT-DETRv4-S | 27/39 | **32/39** | 39/110 |
| YOLO26s | 17/19 | **18/19** | 19/110 |

Each count measures whether the same local number appears one second later for a matched pedestrian. Most reference pairs could not be matched at both ends. One RT-DETRv4-S window fell from 3/5 to 2/5. These are correlated observations in one staged scenario. They cannot establish uninterrupted tracking or performance on new people.

[Run the comparison](research/overlap_trial.py) with `python -m research.overlap_trial --motion` · [Linking code](research/motion_link.cjs) · [Counts by window](research/motion-counts.json)

[Replay the five samples](https://vision.atrn.ai/motion.html?lang=en)

Open the 0.2-second detail at 184.4–184.6 s. The old box and the next detection have zero overlap. The projected box reaches 0.85 IoU, giving a weighted score of 0.68 against a threshold of 0.16. Drag to an adjacent sample to compare. The trace uses relative box geometry and clip-local numbers.

[![At 185 seconds the previous box method assigns 27. Motion prediction retains 14.](docs/images/motion.jpg)](https://vision.atrn.ai/motion.html?lang=en)

<sub>Malon et al. · [ToCaDa 2.0.0](https://doi.org/10.5281/zenodo.3697806) · CC BY 4.0 · Scenario 2 · F2C24 · 183–187 s · YOLO26s</sub>

## [Can one missing minute reverse the trend?](https://vision.atrn.ai/crossings.html?lang=en)

At 17:14 in Melbourne, crossings rose from **157 to 170** across two five-minute windows. Hide the final 55 crossings and fill the gap with zero. The apparent change flips from **+13 to −42**. Restore the minute or jump to the next reversal.

We repeated the same intervention in all 51 overlapping ten-minute windows. An increase became a decrease in 25. These windows share observations. This is a sensitivity check on one recorded hour of outdoor sensor totals, independent of video inference. Repeat crossings count. The data cannot establish occupancy or detector accuracy.

**Select any bar** to move the simulated gap. In the opening example the recorded change is +13. Zeroing the first minute gives +54, while zeroing the last gives −42. We tried each of ten positions separately in each window. In **210 of 510 trials** the sign flipped. Ties were excluded from the reversal count. This measures sensitivity to the position of one omission, not the frequency of real outages.

Open **Minute pairs** to trace the change. At 17:09 and 17:14 the sensor recorded 25 and 55 crossings. This pair contributes +30 to the total change. Replacing 55 with zero makes its contribution −25. The other four pairs stay unchanged, so the error is −55. This explains the arithmetic, not why street traffic changed.

**Would you need to recover the missing minute?** The ranges use only the other nine counts. For 17:14, a missing count of 0–41 means a decrease, 42 means no change and 43 or more means an increase. Across the 510 simulated omissions, 41 had the same direction for every nonnegative count. The remaining 469 require checking the source to distinguish all possible outcomes. The ranges do not estimate the missing count.

**Try a count range** with just the information you have. At 17:14 a minimum of 43 guarantees an increase of at least one crossing. A maximum of 41 guarantees a decrease. A minimum of 42 still allows a tie, so check the source. A blank minimum allows zero and a blank maximum leaves the count uncapped. With both limits set to 43–55, the change is +1 to +13. Changing minutes clears the fields. These scenarios leave the recording untouched.

**Set a review cutoff** for the absolute change between the two five-minute totals. For a missing count of 43–55, the increase ranges from 1 to 13. At a cutoff of 1 every case qualifies. At 10 only some qualify, so check the source. At 14 none qualify. The cutoff is inclusive and applies to drops too. The default of 10 is an example for research, not a safety rule.

**Missed** and **Added** jump to the next disagreement between recorded and zero-filled decisions. At a cutoff of 10 crossings, zero filling removed 66 reviews, added 138 and left 306 decisions unchanged across 510 simulated omissions. For example, a rise of 31 became a drop of 4, below the cutoff. These overlapping comparisons count review decisions, not incidents. The sweep uses the cutoff alone, independently of any assumed count range.

**Follow one gap** keeps the simulated omission at 17:14 as you select successive window ends. Set the cutoff to 30. At 17:15, +31 becomes −24 and a review is missed. At 17:16, +12 becomes −43 and a review is added. At 17:24 the missing minute leaves the window and both changes are +39.

**Check first** opens the largest missed change for that gap. At a cutoff of 30, it selects 17:18 (+42 → −13) over 17:15 (+31 → −24). If nothing was missed, it selects the largest zero-filled change among added reviews. Ranking uses absolute changes, then the earliest window end.

**Wait or fill with zero?** Simulate the 17:14 count arriving five minutes late with a cutoff of 30. Zero filling misses two reviews and adds three. Waiting for the original count defers five overlapping windows by 5, 4, 3, 2 and 1 minutes (mean 3). The 17:19 window already has the count. Delays are hypothetical.

**After zero fill** lists only decisions that change when the original arrives. Step through missed reviews first, then added reviews, in the order used by **Check first**. With the same five-minute delay, the first correction is 17:18 (−13 → +42), one minute before recovery. These are simulated changes to overlapping windows.

**Compare gap starts** replays each missing minute separately. With a five-minute delay and a cutoff of 30, 47 of 60 starts have all five windows. Zero filling at 17:18 misses three reviews and adds two, compared with two missed and three added at 17:14. Select any eligible start to inspect its corrections. The order prioritizes missed reviews, then added reviews, then earlier starts. It does not estimate outage probability.

**Avoided** ranks the change from 10 to 5 minutes or from 5 to 1 minute for the same eligible starts. At a cutoff of 30, 17:18 has the highest five-minute impact, but faster recovery avoids more missed reviews at 17:20 (3 → 0) than at 17:18 (3 → 1). The earlier result is simulated, not a measured service improvement.

**Window decisions** compares each review with the complete record at the time the window closes. For the simulated 17:18 gap above, one-minute recovery still misses the 17:18 review (−3 instead of +42). It prevents misses at 17:21 and 17:22. Matching decisions need not have identical counts.

**Consecutive gaps** compares zero filling for one to five consecutive missing minutes. At a cutoff of 10, a two-minute gap removed a review in 5 of 408 trials (1.2%) within one five-minute period and 9 of 51 (17.6%) spanning the boundary. Each percentage uses all eligible placements in its row, including trials below the original cutoff. The windows overlap and cover a single recorded hour. These shares describe this simulation only.

[![A two-minute gap spanning both periods removes 9 reviews and adds 7 in 51 simulations.](docs/images/crossings.jpg)](https://vision.atrn.ai/crossings.html?lang=en)

<sub>[City of Melbourne · Pedestrian Counting System – Past Hour (counts per minute)](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-past-hour-counts-per-minute/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · 2026-12-21 · Site 3 · Combined minute totals in time order · Simulated gap · [JSON](outputs/crossings.json) · [`node --test crossings.test.mjs`](crossings.test.mjs)</sub>

## Try the synthetic warehouse

**Can you find the four workers behind the pallets?** Choose one region in this synthetic warehouse, then run the same person detector twice, once on the full image and once on your crop.

[**Explore this scene ↗**](https://vision.atrn.ai/zoom.html?lang=en)　·　[Try a local file](https://vision.atrn.ai/zoom.html?lang=en&view=local&input=file)　·　[All demos](https://vision.atrn.ai/explore.html?lang=en)

<a href="https://vision.atrn.ai/zoom.html?lang=en">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/zoom/phone.jpg">
    <img src="docs/images/zoom/scene.jpg" alt="In a synthetic warehouse, RF-DETR Seg Nano matches three reference boxes in the full frame and seven after looking at region 04. Four new outlines are highlighted." width="100%">
  </picture>
</a>

On camera 03 at 2.50 s, the full image yields **3 matches out of 19**. Another look at region 04 raises that to **7**. We picked this example after seeing the scores. Try another region, show the missed locations, or choose **Run AI** to replace the saved results with your own browser run.

<sub>RF-DETR Seg Nano · NVIDIA Physical AI Smart Spaces · 020/021 · CC BY 4.0 · [Method, credits and model checks](docs/zoom.md) · [Explore the motion map](https://vision.atrn.ai/zoom.html?lang=en&cam=16&frame=225&policy=residual&motion=1)</sub>

**One extra crop across 76 camera views.** In four other synthetic scene pairs, YOLO26s followed motion outside boxes it had already found. It matched **0 of 2,872** small boxes in both renders. A random region averaged **1.73** matches. Following motion lowered paired recall by **0.06 percentage points** and added **2.09 unmatched predictions per 100 images** across all sizes. [**Compare all 8 choices**](https://vision.atrn.ai/zoom.html?lang=en&study=1#zStudy) · [Recount 80 settings](https://vision.atrn.ai/zoom.html?lang=en&study=1&detail=verify#zStudy) · [Raw counts](outputs/zoom-results.json)

<details>
<summary>Inspect the paired results and timing</summary>

[![Measured matches from both renders, gains and losses for the prespecified rule](docs/images/zoom/study.jpg)](https://vision.atrn.ai/zoom.html?lang=en&study=1#zStudy)

[Two CPU runs and the method](docs/zoom.md)

</details>

**Can a model learn where to zoom?** With one extra crop and YOLO26s, the motion rule matched **0** small boxes in both synthetic views. Learning from the other scenes raised that to **11 of 2,872 (0.38%)**. For RF-DETR Seg Nano the count stayed at **5**. Four gains canceled out four losses. YOLO26s added 30 paired matches at 48–95 px and lost 27 at 96 px and above.

[**Learned selection**](https://vision.atrn.ai/selector.html?lang=en) · [RF-DETR losses](https://vision.atrn.ai/selector.html?lang=en&detector=rf&filter=loss#slStudy) · [Run on device](https://vision.atrn.ai/zoom.html?lang=en&policy=learned&model=1&refs=1) · [Method and weights](docs/selector.md)

<details>

<summary>See the choices, including missed boxes</summary>

<a href="https://vision.atrn.ai/selector.html?lang=en">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/selector/mobile.jpg">
    <img src="docs/images/selector/compare.jpg" alt="How the learned choice and motion rule change which small boxes are matched in synthetic warehouse images" width="100%">
  </picture>
</a>

Location alone matched **2** of the small references with YOLO26s. Using only motion and box counts matched **8**. The full selector changed the motion rule’s choice on **2,066 of 2,280 images**. It chose the same region in A and B for **769 of 1,140 pairs**. A fixed location may work when camera layouts repeat. Check the individual pairs before drawing conclusions about motion.

[Data and coefficients](outputs/zoom-selector.json)

</details>

> **Research and teaching only. Do not use these signals for safety decisions or emergency alerts.**

<details>
<summary>Try the same idea on a real construction photo</summary>

**Can you spot the worker in red?** Run a detector on this construction photo, zoom in on the same worker and compare how two methods combine the boxes. Aetherion Edge Vision is an open-source computer vision lab for browsers and edge devices.

[**Run on this scene ↗**](https://vision.atrn.ai/tiles.html?view=local&still=s09-3&lang=en)　·　[Explore all demos](https://vision.atrn.ai/explore.html?lang=en)

<a href="https://vision.atrn.ai/tiles.html?view=local&amp;still=s09-3&amp;lang=en">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/clocks/worker-phone.jpg">
    <img src="docs/images/clocks/inference.jpg" alt="Chrome running YOLO26s on the device. The wide view shows the selected area. Two crops show the same worker after NMS and SCAHI F2." width="100%">
  </picture>
</a>

Choose **Analyze this frame**. One model processes the whole image and four overlapping crops. Select a box to find its closest match in the other view. **The box count cannot tell you how many people are present.** This photo has no reference annotations.

<sub>Chrome · YOLO26s · WebGPU + WASM · Arman Keresh · IITU v1 · CC BY 4.0 · [Excerpt, crop and overlays](docs/clocks.md) · [Inspect the timestamps](https://vision.atrn.ai/clocks.html?view=read&sample=S09&step=4&lang=en)</sub>

</details>

**Does a four-pixel shift matter?** In one distant construction clip, we looked for a single pose that matched in at least three directions. Out of 250 frames, the marked area in the full view yielded 0 for both models. A 3× crop yielded **39 for YOLO11n and 8 for YOLO26n**. A repeatable pose can still be wrong. [Explore the saved frames](https://vision.atrn.ai/browser.html?study=crop&frame=101&metric=repeat&lang=en) · [Run on the crop](https://vision.atrn.ai/browser.html?model=multi&clip=slab&pair=1&panes=both&zoom=3&at=4.071&inspect=1&lang=en) · [Method and counts](docs/camera-lab.md)

## Three boxes on each side. Which ones match?

YOLO11n finds three boxes on each side of this synthetic warehouse scene. **Two line up with the same references.** Select the worker next to the shelving and lower the cutoff from 0.35 to 0.15. The score changes between renders even though the reference coordinates are identical.

<a href="https://vision.atrn.ai/warehouse.html?lang=en&amp;cam=16&amp;frame=225&amp;model=vehicle&amp;box=2">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/warehouse/phone.jpg">
    <img src="docs/images/warehouse/pair.jpg" alt="Synthetic warehouse, camera 16. At the selected location the score is 0.206 in one render and 0.500 in the other." width="100%">
  </picture>
</a>

[**Compare in your browser ↗**](https://vision.atrn.ai/warehouse.html?lang=en&cam=16&frame=225&model=vehicle&box=2)　·　[Results from 16 cameras](https://vision.atrn.ai/warehouse.html?lang=en&chart=scale#whStudy)　·　[Methods and limitations](docs/warehouse.md)

This is one synthetic site. The 7,754 boxes include repeated observations. Switch between saved results and on-device inference for three YOLO models. RT-DETRv4-S runs with a separate local export.

<sub>Chrome · NVIDIA Physical AI Smart Spaces · MTMC_Tracking_2026 · CC BY 4.0 · [020 / 021](media/SOURCES.md)</sub>

## Choose a scene or bring a video

The hosted demos need no installation. [Filter by local file](https://vision.atrn.ai/explore.html?lang=en&input=file&mode=run) or [camera](https://vision.atrn.ai/explore.html?lang=en&input=camera&mode=run). Open a task, select the input and start the model. First use may download model weights and the runtime. The language menu and search work in English, Korean and Japanese.

**[Can a pose be stable and still be wrong?](https://vision.atrn.ai/browser.html?study=torso&detail=1&lang=en)** · Three pose models<br>
Slide the divider across the travelers in the background. Compare RF-DETR Keypoint Preview with two YOLO models. On 296 labeled and control photos, five passes gave no clear advantage over ranking by score at the same count. [See the counts](https://vision.atrn.ai/browser.html?study=torso&panel=labels&lang=en) · [Try it and check the method](docs/pose-check.md) · [Results](outputs/torso-check.json)

**[Why does the same photo give 9 poses, then 11?](https://vision.atrn.ai/browser.html?study=torso&panel=pixels&lang=en)** · Browser inference<br>
Slide across a station photo to reveal tiny changes in color. Run RF-DETR on both readings and inspect each box left without a match. We saw 9 and 11 in Chrome, 9 and 9 in WebKit. [Check 296 photos](https://vision.atrn.ai/browser.html?study=torso&panel=pixels&lang=en#pxStudy) · [Reproduce the test](docs/pixels.md)

**[Compare two pose models at the station](https://vision.atrn.ai/browser.html?model=multi&clip=hall&at=2.8&pair=1&line=59&lang=en)** · Browser inference<br>
Run YOLO11n and YOLO26n together. Drag the divider or switch to **Two views**. On your own video, select **Skeleton only** to hide the original.

**[Can a smoke detector mistake dry ice for smoke?](https://vision.atrn.ai/plume.html?view=indoor&lang=en&take=R15&models=1)** · Browser inference and sensor logs<br>
Select **Run AI** and switch between 1× and 2× on the same frame. Then [watch a flame during a gap in the sensor log](https://vision.atrn.ai/plume.html?view=indoor&lang=en&take=R22&frame=275). [Results and limits across 33 lab sessions](docs/indoor.md)

**[Smoke over a parking lot](https://vision.atrn.ai/plume.html?view=local&task=smoke&lang=en)** · Browser inference<br>
Run two smoke models, pause and compare the same frame.

**[A hard hat at a distance](https://vision.atrn.ai/focus.html?sample=bridge&at=9&slot=1&lang=en)** · Saved results<br>
Pick a worker on the bridge and switch from the full view to a crop. [Run it yourself](https://vision.atrn.ai/focus.html?lang=en&sample=road&slot=4).

**[A staged fall](https://vision.atrn.ai/fall-review.html?clip=backward&frame=76&mode=pose&lang=en)** · Saved results<br>
Replay only the skeleton. Compare first alerts, then [remove observations](https://vision.atrn.ai/dropouts.html?lang=en&clip=forward&tick=20).

**[People crossing paths](https://vision.atrn.ai/field.html?clip=hall&lang=en)** · Saved results<br>
Inspect short tracks in a corridor and [try an occlusion](https://vision.atrn.ai/bands.html?lang=en&cam=24&rate=3&mask=1#paired). · [Move the longest gap](https://vision.atrn.ai/bands.html?lang=en&study=elapsed&cam=24&pace=early&mask=1&step=3) ([study](docs/elapsed.md))

**[Vehicles on two cameras](https://vision.atrn.ai/offsets.html?view=pair&at=36.0&clock=filename&lang=en)** · Browser inference<br>
Align two views of a parking lot and run vehicle detection on both.

**[Four channels](https://vision.atrn.ai/dispatch.html?clip=inspect&view=monitor&lang=en)** · Browser inference<br>
Start AI, open an event and review the frame. [Replay four examples](https://vision.atrn.ai/dispatch.html?lang=en&clip=inspect) without downloading weights.

<a href="https://vision.atrn.ai/browser.html?study=torso&amp;detail=1&amp;lang=en">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/pose-check/phone.jpg">
    <img src="docs/images/pose-check/live.jpg" alt="Station close-up in Chrome. The wide screen shows live results on the same still. The phone layout shows saved skeletons." width="100%">
  </picture>
</a>

<sub>Chrome · Desktop capture from WebGPU + WASM · Narrow view from saved WASM results · Slleong · Kwasa Damansara Station 2 · CC0 · [Silent excerpt and overlays](media/SOURCES.md) · [How to navigate](docs/explore.md)</sub>

## How the live comparison works

On the [comparison page](https://vision.atrn.ai/?lang=en&clip=mdina&frame=20), start **Run both models**. The page sends the same frame to two workers and waits for both results before updating. The default pair uses ONNX Runtime Web with WASM. Other experiments offer WebGPU with a WASM fallback.

<a href="https://vision.atrn.ai/?clip=mdina&amp;frame=20&amp;lang=en">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/pipeline-narrow.svg">
    <img src="docs/images/guide/pipeline.svg" alt="One frame goes to YOLO11n and YOLO26n in separate browser workers. The split view updates when both finish." width="100%">
  </picture>
</a>

Your files and webcam frames are processed in the tab. The four-channel monitor can keep up to 40 event snapshots in memory. Turn on **metadata only** to clear those images and stop keeping new ones. Use only footage you have permission to process.

## One truck, two boxes, ten frames

Open [frame 112](https://vision.atrn.ai/evidence.html?lang=en&frame=112) at 5.60 s. Both detectors found the truck. YOLO26n’s box overlaps a hand-drawn reference by **0.4998** IoU, rounded to four decimal places. Lower the threshold from **0.50 to 0.49**. The box stays in place and now qualifies.

<a href="https://vision.atrn.ai/evidence.html?frame=112&amp;lang=en">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/frames-narrow.svg">
    <img src="docs/images/guide/frames.svg" alt="With IoU at least 0.50, YOLO11n matches in 10 of 10 frames and YOLO26n in 7. The three differences are at frames 48, 112 and 144." width="100%">
  </picture>
</a>

At IoU ≥ 0.50, YOLO11n matched **10/10** and YOLO26n **7/10**. All ten observations follow the same vehicle. They cannot establish which detector performs better on other roads.

[**See the boxes ↗**](https://vision.atrn.ai/evidence.html?frame=112&lang=en)　·　[Hand-drawn references](outputs/truck-reference.json)　·　Ds02006 · NewAsphaltToleBi · [Public domain](media/SOURCES.md)

## What changes the result?

<a href="https://vision.atrn.ai/evidence.html?condition=jpeg&amp;lang=en#quality">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/compression-narrow.svg">
    <img src="docs/images/guide/compression.svg" alt="The count of correctly detected small people fell after JPEG quality 30, from 284 to 145 for YOLO26s and from 259 to 170 for RT-DETRv4-S. The order reversed." width="100%">
  </picture>
</a>

**[Distant people](docs/detector-trial.md)**<br>
YOLO26s and RT-DETRv4-S matched **284 and 259** small people on the original images. After JPEG recompression at quality 30, they matched **145 and 170**. Thresholds of 0.35 and 0.51 were fixed using 300 COCO photos and evaluated on 300 others. The compressed images reuse the evaluation scenes.

**[Missing hard hats](docs/focus.md)**<br>
On 200 images, YOLO26s PPE matched **30 of 179** visible bare-head labels on full frames and **56** with person crops. The crop still missed **123**. This pilot reused known data. A missing helmet box alone cannot establish non-use.

**[Flame signals](docs/plume.md)**<br>
On FIRESENSE, Flame 640 and Fire Viewer YOLO26s 928 both signalled on **11/11** positive clips. On negative clips the counts were **15/16 and 2/16**. One count per clip at 5 Hz, threshold 0.25 and two hits in up to three sampling positions. The labels cannot establish detection delay.

**[Why a score rose when every pair tied](docs/indoor-windows.md)**<br>
For the first 175 seconds, replacing camera scores below 0.25 with zero made all 30 pairs on 10 August tie. The two-day ranking rose from **68.3% to 75.0%**. A tie earns half a point. [Try the change](https://vision.atrn.ai/plume.html?view=indoor&lang=en&rank=C&precision=cut#iwChart)

**[A staged fall](docs/fall-review.md)**<br>
The temporal rule first flagged one backward fall at **3.80 s**. The single-frame rule first flagged it at **4.20 s** using the same joints. One staged backward fall. These are positions in the video. A delay measurement needs a defined onset.

**[Fewer false flags, more missed falls](docs/fall-transfer.md)**<br>
On 87 staged indoor clips, adding motion cut false flags on daily activities from **40 to 11 of 69**. Falls flagged also fell from **13 to 5 of 18**. Undecided clips rose from 1 to 6. Both rules used the same YOLO11n-pose observations at 5 Hz. This small external study reports clip counts only. [Trace the paired decisions](https://vision.atrn.ai/fall-transfer.html?lang=en)

**Result files**　[JPEG](outputs/detector-stress.json)　·　[PPE](outputs/focus-study.json)　·　[FIRESENSE](outputs/plume.json)　·　[Pose signals](outputs/alert-playback.json)

[Read the research note](https://vision.atrn.ai/findings.html)　·　[PDF](docs/research/Edge-Vision-Study-EN.pdf)　·　[Study of falls](https://vision.atrn.ai/fall-study.html)　·　[PDF](docs/research/Fall-Study-EN.pdf)

## Go deeper

| Field guide | Open in your browser |
| --- | --- |
| [What can a distant camera show?](docs/walkthrough/views.md) | [Check camera clocks](https://vision.atrn.ai/offsets.html?view=pair&clock=filename&at=36.0&lang=en) |
| [Run a model and review the evidence](docs/walkthrough/browser.md) | [Mark an event](https://vision.atrn.ai/annotation.html?clip=paver&tick=8&lang=en#anWorkspace) |
| [Follow the timing of a fall](docs/walkthrough/falls.md) | [Try lower frame rates](https://vision.atrn.ai/dropouts.html?clip=forward&tick=20&lang=en) |
| [Follow people across gaps and camera views](docs/walkthrough/tracking.md) | [Compare six trackers](https://vision.atrn.ai/tracker.html?view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180&lang=en) |
| [Measure updates across four feeds](docs/walkthrough/channels.md) | [Inspect a half-hour run](https://vision.atrn.ai/timing.html?longRun=2&longMinute=1&longMeasure=shown&lang=en#worker-minutes) |
| [Compare detectors under changing input conditions](docs/walkthrough/detectors.md) | [Change the JPEG quality](https://vision.atrn.ai/evidence.html?condition=jpeg&lang=en#quality) |
| [Run, verify and package the demo](docs/walkthrough/local.md) | [Check this device](https://vision.atrn.ai/devices.html?lang=en) |

**Device latency** uses three public images, not a live stream. With 12 runs per model, nearest-rank P95 equals the maximum. Select 120 runs to see P95 (rank 114) and the average of the slowest six measurements separately. The comparison view hides its 12-run reference when importing 120 runs.

[Navigation and shortcuts](docs/explore.md)　·　[Try multi-person tracking](https://vision.atrn.ai/browser.html?model=multi&lang=en)　·　[Subjects, events and evaluation protocol](research/validation-protocol.md)　·　[Experiment notebook](docs/notebook.md)

## Run a local copy

[Hardware and setup](docs/hardware.md)

In a copy of this repository, use Python 3.9 or later. From the project root run

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

Open [the local demo finder](http://127.0.0.1:8787/explore.html?lang=en). To work offline, [prepare and verify a model cache](docs/hardware.md) before disconnecting. The hosted JPEG study shows stored results. [Export RT-DETRv4-S locally](docs/detector-trial.md) for inference with those weights.

## Code, footage and weights

- **Original code and charts** use [Apache-2.0](LICENSE).
- **Media and annotations** have individual terms. Consult the [credits and edits](media/SOURCES.md) and [dataset manifest](research/data-manifest.md) before reuse. Staged, synthetic and composite examples are labeled separately.
- **Third-party models** retain their own licenses. We omit third-party weights. Our [selector coefficients](outputs/zoom-weights.json) are included under Apache-2.0. Check the [browser model sources and hashes](browser-models.json) and [flame and smoke assets](outputs/plume-assets.json) against the upstream terms before use or redistribution.

**Aetherion Co., Ltd.**　[Website](https://atrn.ai/)　·　[YouTube](https://www.youtube.com/@aetherion-dt)
