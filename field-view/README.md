# Camera coverage in a 3D scene

[Start in Tallinn](https://vision.atrn.ai/field-view/?site=tallinn) and select **Open City** to inspect the same crossing on a street map. The [vehicle study](../street/) shares its modules and FZI-AURA records with this viewer. Serve both directories from the repository root.

When a target leaves one view, which camera can still see its location? Play the recording alongside the 3D model, inspect the gap and test a different camera placement. The viewer runs in a browser and needs no camera account.

[![A robot and an approaching pedestrian around a corner, with two recorded views](../media/previews/field-corner.jpg)](SOURCES.md)

## Start locally

From the repository root, run `python3 -m http.server 8010 --bind 127.0.0.1` and open [field-view](http://127.0.0.1:8010/field-view/). The server must also expose the local Three.js modules, shared navigation and media one directory above this folder. Choose English, Korean or Japanese. The browser language sets the initial language.

| What to examine | Where to start | Try this |
| --- | --- | --- |
| A cyclist moving between vehicle cameras | `?site=drive` | Compare Front right, Right pair and All eight at the same instant. Use Photo mesh and Match footage to compare viewpoint and depth. |
| Two visual treatments of one moving street | `?site=drive&art=garden&before=stars&tick=10` | Let the camera circle the car. Drag the splitter over a rider, choose A or B, then select a different rendering. |
| Recorded pixels or a rendered model | `?site=drive&art=cel&artEye=rear&tick=22` | Use the split to compare the same exposure, then switch the style input between Footage and 3D model. |
| Vehicle-relative positions | `?site=drive&tracking=fusion&tick=10` | Compare Images and Images + LiDAR. Select a half-second interval to inspect a missed match or a change of track ID. |
| Image detection on a distant bicycle | `?site=drive&ai=2&tick=65` | Switch from Full to Focus, then check the same time with Tiles. |
| Direct tracking in your browser | `?site=tallinn#stream` | Start playback. Select the walker, compare Fixed with Auto pan, then select the robot and use **Find gap**. |
| A delivery robot in Tallinn | `?site=tallinn#occlusion` | Step through the signal pole and pedestrian gaps at 25 Hz. Compare the dashcam, a virtual camera and a separately dated aerial image. |
| Indoor flight near a worker | `?site=warehouse` | Compare two photos, wipe between a photo and a 3D view, then open **Flight path** to follow the drone. |
| One drone with three lenses | `?site=lenses` | See why 64 labels correspond to 36 cars. Switch to **Follow a walker** and step through the thermal frame boundary. |
| Forklift and circling drone | `?site=plaza&at=4.1` | Tap a point on the film. Compare the forklift with a fixed bin, then open the LiDAR scan. In Delivery robot, switch B from fixed to tracking. |
| A robot crossing a lobby | `?site=atrium#departure` | Try 3 s and 4 s of waiting. Compare the closest pass to P06 with the closest pass to any of the six sampled pedestrians. |
| A passenger under a roof | `?site=depot&at=9.9&focus=P01` | Switch B to the platform. Compare the result to the view across the road. Open `?site=depot#sync` to test the timing. |
| A rooftop PTZ | `?site=sion` | Select R135 and raise the mast 6 m. Compare the actual photo, the modeled ray and a section across the roofs. |
| Songdo, image registration | `?site=songdo#drift` | Check the apparent motion of stopped vehicles, then follow the yellow car. Select a repeated road marking to see a failure. |
| Songdo, Incheon | `?site=songdo&at=5.7&focus=R01#sidewalk` | Compare the recorded sidewalk with virtual B. Switch between A and A+B. Select a vehicle’s speed plot to return to the same instant in the junction. |
| Indoor drone triangulation | `?site=flight` | At 51.96 seconds cameras 2 and 3 see different drones. Switch to all four, select D2 and step through the matched views. |
| An outdoor robot | `?site=market#depth` | Tap a surface on the RGB frame and rotate its aligned depth samples. Return to the street at 2.1 s and 3.2 s to follow P03 across cameras. |
| A turn inside a building | `?site=corner` | Compare P03 at 0.7, 2.1 and 3.8 seconds. Expand B to examine visible joints. Open the point layer to compare returns with the simplified walls. |
| Automatic handoff | `?site=depot&at=6.9&handoff=1` | Play through 7.1 s. The street recording takes over from the aerial view once the bus roof fits entirely in the frame and is consistently larger. |
| Footage or a virtual lens? | `?site=market&at=2.1&handoff=1` | Advance to 2.6 s. B is a virtual PTZ. Select Film only to exclude it. The 0.7 s gap has no RGB frame. |
| Switch between active cameras | `?site=market&at=0.4&focus=P03&only=1` | Use the right arrow twice. P03 has a clear sight line to A, then to both cameras at 1.8 s, then only to B at 2.6 s. |
| Camera hand-off | `?site=market#rotation` | Compare a fixed and turning B at the same 2× zoom. Try a longer response lag, then jump to the first difference. |
| Vehicle tracking from pixels | `?site=chicago&at=4.004&focus=C02#pixels` | Start tracking. C02 and C04 draw level. Select C01 when it passes behind a ramp and inspect the later uncertain candidate. |
| Disappearance behind a ramp | `?site=chicago` | Seek to 9.009 s. C01 has no sample. At 10.81 s a candidate is visible. It stays excluded from confirmed observation time. |
| A pose in a crowd | `?site=tokyo&at=0.7&focus=P01#crowd` | Compare wrists and shoulders. Try three crops, then move the analysis window over overlapping pedestrians. |
| A moving obstruction | `?site=tokyo` | Select a mark in the street footage. Switch off the simulated robot to isolate the recorded paths. |
| Two ways to aim B | `?site=frick` | Select B28. Compare the angle that covers the most area with an angle chosen for a particular vehicle over time. |
| Which floor benefits most? | `?site=campus&level=4#building` | Compare four storeys of a real building, keep A fixed and turn B. Open the corridor at the selected time to check the result. |
| Blind spots in real room outlines | `?site=campus&level=2#blind` | Pick a floor cell and inspect the first and last time either camera can see it. Compare A alone with A and B. |
| A stationary aerial view | `?site=parking` | Compare the source frame with the model. Move the camera, then restore it to return to the recording. |

Auto selects one feed for the current subject. Visibility and a matching image mark are required for a recording. Projections, partial detections and virtual views have separate labels. A loss drops the view immediately. A stronger source must persist for 0.4 s to interrupt a view. For the bus, only two complete roof rectangles at the same resolution are compared, with a two-pixel edge margin and a 2.25× area threshold. This is a framing rule, not a detection confidence. The camera strip uses 10 Hz samples (100.1 ms intervals in Chicago). Displayed dead time sums intervals starting at an unavailable sample. The two visibility bars underneath describe geometric coverage.

TalTech uses four IFC levels, from the basement to level 3. The `level` parameter is the one-based index in this list, so `level=2` is the entrance level with 29 room boundaries.

### Camera rotation on four storeys

Each 14-second floor trial includes three pedestrians and a robot. The same short identifiers are reused independently on each floor. The yaw sweep uses −180° to +175° and the tilt change uses −15° to +40°, both in 5° steps. For each of 864 rotations, hold the mounts and camera A fixed, then count the positions visible from at least one camera at 141 instants. Discard any rotation reducing the visible count on any single route. Break ties by fewer lost positions, then smaller angular change. These are comparisons on the sampled paths, not predictions for another route.

At the third-floor example, 268 of 564 positions are visible before and 308 after. The time bars integrate visibility over 14 s with half weight on the endpoints. The number under the path score is a separate instantaneous calculation on the corridor grid. At 11.2 s, the added coverage of P02 comes at the cost of 144 floor samples. The exploded and IFC elevation modes change only the rendering. The levels do not exchange tracks.

### Controls

Drag to orbit, zoom with a wheel or pinch, or switch to plan view. Space toggles playback outside form controls. Escape closes a tool or leaves an enlarged view. Select a target from the list if it is too small to tap. The reset control returns to the framing for this scene. With WebGL unavailable the plan and original footage remain available.

## Interpret the colours

A teal sample is visible from A. Blue marks the extra area visible from B. Orange indicates an obstructed ray. A sample outside both active lenses is distinct from one hidden by a wall. The denominator includes every eligible grid sample, even when neither camera covers it. The instantaneous view and the share never covered during a period answer different questions.

* The area test uses a point **1.05 m** above each eligible floor or deck sample. It counts samples with equal weight. It does not estimate probability or observed footfall. A whole-floor result uses a different set of samples from a corridor result.
* The target test aims at **58% of proxy height**. A person's arm can appear in a video while this point remains hidden. Buildings, interior obstacles, decks and vehicle proxies cut lines of sight. The rendering and the visibility calculation share the active rig and target times.
* The period view samples an entire recording, typically at 10 Hz. Shorter occlusions may fall between the samples. Target-time statistics exclude unavailable and uncertain positions. Camera-angle proposals are evaluated on these same tracks. They are retrospective comparisons.
* Changing a real lens position, angle or zoom switches that feed to a rendered camera. Restoring the recording removes adjustments. A simulated feed cannot establish that a detector saw a target.
* The IDs are local track labels. Hiding reference objects limits the 3D display to the current geometric result. A gap does not imply that a person left. No face recognition, cross-site matching, live device connection or collision control is involved.

### In view only

Turn on **In view only** below the 3D pane. The counters group visible tracks by person, vehicle and robot. Select a projected label to pause and inspect that track. The number of labels shown adapts to the viewport. Dashed outlines distinguish simulated or uncertain targets. Select a counter to cycle through that group. A track in both views counts once. A camera carrier can be drawn as part of the rig, but only enters the count when the other camera sees it. Counts are geometric and include virtual routes where enabled. They do not measure how many people were present.

Use the arrows next to the timeline to step through changes for the selected track. A dashed pin marks the last visible sample for at most two seconds, without predicting a new position. Missing samples and uncertain matches stay out of the count. In Shibuya and the parking scene, a missing image mark also removes the 3D track at that sample. The underlying recording is unchanged.

Try `?site=songdo&at=5.7&focus=R01&eyes=1&only=1#sidewalk`. The drone alone has lost the simulated robot. Enable B to see the same instant from the ground. R01 appears in the model and in the rendered B view, never in the actual video.

## Tracking experiments

At `?site=tallinn#stream` a 25 Hz street sequence enters the browser one frame at a time. Three regions in frame 680 initialize the tracker. Go to **View B**, then compare **Fixed** and **Auto pan**. The head turns after a 200 ms delay. Use **Find gap** to inspect its limits. A dashed crop shows current pixels at the last confirmed location. A target with no position has no solid model. A new match must persist for three frames to appear again.

**Results** shows two counts. The first compares image estimates with 10 Hz reference boxes from the same recording. The second counts camera coverage at 25 Hz over frames that have an estimated position. Bearing and the assumed lane determine 3D position. A close image match can still be wrong in depth. The independent 591-frame replay under **Occlusions** uses a larger offline template bank and has different loss intervals.

The Chicago image experiment starts at frame 40 (4.004 s). Four manually chosen starting pixels and their initial decks seed the tracker. An intensity patch and a short motion prior update each location in the browser. A view ray from the recovered camera intersects the assigned ramp. A poor match, shared peak or implausible road offset ends a track. A later manual candidate never restarts it. Use **Compare in 3D** to open the reviewed trajectories at the same instant.

The image experiment uses a single clip of small dark cars on a lighter road. Its distance metric compares estimated positions to approximate image marks in the 832 × 468 playback images. It excludes seeds, missing marks and unconfirmed candidates. An omitted estimate still counts in the comparison denominator. The clip was used during development. Pixel agreement here cannot establish accuracy on other roads.

**Auto pan B** compares two B cameras with identical starting placement and zoom. The moving one accepts a cue only for an available, non-tentative target with a clear geometric view from A or B. A missing RGB frame prevents the market camera A from supplying a cue. Delay is rounded up to a replay tick. Angular speed limits the joint change in pan and tilt. A lost cue holds the last aim. The chart measures geometric visibility on known positions, even when no detector ran. The heading, drive limit and delay are simulated.

### Around the car

[![One bicycle in a vehicle camera and in a 3D street reconstruction](../media/previews/field-drive.jpg)](SOURCES.md#a-car-with-eight-cameras)

At 2.0 s the front-right view loses the cyclist. Select **Right pair** at the same instant. The rear-right image still includes the bicycle. Drag the street to orbit, use the controls to zoom or select the top view, then inspect the depth plane with **Coverage**. In **Photo mesh**, **Match footage** freezes the projection and lets you wipe between the recording and the registered scene.

**Ride** places a virtual camera above the recording car. Select **Look back** after passing the bicycle, or choose a white ring in **Positions** to inspect another track. Speed comes from a centred horizontal distance difference over a window of up to 0.4 s. At the ends the time window shortens. The 86 pose samples span 68.42 m of travel. In **Photo mesh**, use **Surface data** to distinguish image projection, extra colour supported from multiple views and remaining areas shaded by LiDAR intensity. Open `?site=drive&ride=1&skin=color` for this view.

#### Estimated positions

In **Ride**, select **Images** or **Images + LiDAR**. Both use calibrated rig poses and saved detections. The first variant estimates ground contacts and centres using ray geometry and category size priors. The second can also use an estimated surface return in a detection. Inspect the eight images to see which regions contributed at a given time. A missed target leaves no replacement model at its reference position.

The association step consumes full frames, four fixed crops per camera, and additional full views from the right pair at intermediate instants. It never receives the reference tracks or the assisted crops used in the image study. At each 0.5 s instant the eight-camera pass updates its own track history. Between those instants only the side views refine the replay. A short extrapolation is allowed between samples. Selecting the comparison after a seek uses only the corresponding prefix of observations.

The table counts repeated observations of a subject at different times. At each of the 18 shared instants, pair predictions and reference positions one to one, by category and horizontal distance. Both must be within 20 m of the rig and the pair must be within 1.5 m. The comparison covers pedestrians, bicycles with or without riders, motorcycles and cars. An e-scooter has no dedicated category here.

| Input | Pairs / 221 reference observations | Unmatched estimates | Missed references | Median / 90th percentile gap of pairs | ID changes / adjacent pairs |
| --- | ---: | ---: | ---: | ---: | ---: |
| Images | 142 | 70 | 79 | 0.630 / 1.161 m | 35 / 112 |
| Images + LiDAR | 155 | 32 | 66 | 0.169 / 0.654 m | 9 / 122 |

An ID change means that the same reference object was matched at two adjacent instants and the assigned estimate ID changed. It cannot detect a switch across a gap. Position errors exclude misses and unmatched estimates. The two rows therefore use different sets of objects. The thresholds and size priors were explored on this single short excerpt. Generalisation across sites and live inference latency were not tested.

#### Street in motion

[![A car in two illustrated renderings of the same street](../media/previews/field-styles-drive.jpg)](SOURCES.md#a-car-with-eight-cameras)

Choose **Art**. The reconstructed street follows the published 3D labels. Its time slider is independent of the camera. Hold the recording at 1.0 s to see parallax as the camera turns once per minute. **Orbit** pauses or resumes that movement. Dragging, pinching or zooming takes manual control. In this view, the renderer thins foreground points on the line of sight to the car. The recorded views, visibility test and detections remain unchanged. A request for reduced motion disables automatic movement by default.

Compare two treatments of the same frame. A common camera, colour pass and depth buffer feed a split-screen shader. A second depth pass protects visible road-user silhouettes. Cel shading, the two painted studies, woodcut, ink, neon, pointillism and stained glass are generated from colours, depth gradients and procedural marks. The sky and illumination are illustrative. Captured colours show a photo-textured 3D model.

Select **Rear right** at 2.2 s for a different comparison. The camera locks to an exposure. **Recording** shows the actual image. **Footage** applies the chosen treatment to the recorded colours with the registered depth. **3D model** applies it to the reconstructed street, including proxy cyclists and vehicles. Both share one crop. Drag to pan it on narrow displays. The side cameras step at 10 Hz when the additional images are available, otherwise at 2 Hz. A view change or a rapid seek discards stale decodes.

#### Detection in image space

**AI check** runs a separate comparison on the same recording. It displays saved image detections alongside a 3D reference. A match requires a class score of at least 0.25 and 2D intersection-over-union of at least 0.25 against the projected box of the same category. After class-wise suppression at 0.49 IoU, pairs consume each region and reference at most once in descending order of overlap. Automatic view selection favours the highest scoring match. If there is no match, it shows the largest projected reference when available. Select a single camera to keep the same image while changing detector runs. Counts still cover all eight cameras. One or more matching cameras count as one instant.

| Selected reference | Small | Full | Focus | Tiles |
| --- | ---: | ---: | ---: | ---: |
| Bicycle | 10 | 13 | 16 | 15 |
| E-scooter rider, as person | 16 | 17 | 17 | 17 |
| Pedestrian | 8 | 11 | 11 | 13 |
| Parked motorcycle | 2 | 2 | 4 | 4 |
| Parked car | 15 | 13 | 13 | 18 |
| Following car | 18 | 18 | 18 | 18 |
| Network calls for one subject | 144 | 144 | 161 | 720 |

The denominator is 18 recorded instants per row, including partial views and occlusions. Small uses YOLO26n. The other three columns use YOLO26s. Full processes each complete view once. Focus assumes a known 3D track. After the first instant it adds at most one crop per selected subject using **earlier annotated positions** and current vehicle pose. Tiles adds four overlapping crops in every view. Work for additional selected subjects would change the Focus budget. These are examples from one short clip. They cannot estimate general detector recall or false alarm rates.

For the orange ray, we use the full roof returns inside the image detection. Depth screening, box height checks and at least five consistent returns identify a candidate surface. Only a point inside the annotated volume or within 35 cm passes the additional comparison. Of 16 bicycle image matches in Focus, 11 highest-scoring views pass this surface check and five lack enough evidence. The dots and models in the 3D view remain a reference when image detection fails.

### An indoor drone and a worker

[![Warehouse visibility with a recorded flight and reconstructed camera coverage](../media/previews/field-warehouse.jpg)](SOURCES.md#an-indoor-drone-and-a-worker)

At 95 s the worker's helmet is above the crates in C4. C5 has a view down to the floor. Choose **Compare photos** and drag the divider. In **Flight path** the camera on the measured drone trajectory is simulated. Try **Signal gap** to see what remains when the position record stops, and **Closer look** to compare detector boxes. [Sources and measurement limits](SOURCES.md#an-indoor-drone-and-a-worker).

### One drone, three lenses

[![The wide camera and the reference parking model](../media/previews/field-lenses.jpg)](SOURCES.md#three-lenses-on-a-drone)

The first picture shows 36 car labels in wide and 14 each in zoom and thermal. Pick a car and switch lenses. **Drone view** changes the viewpoint of the model. **Follow a walker** (`?site=lenses&topic=edge`) replays actual thermal frames as a pedestrian exits two smaller fields. **Match positions** (`?site=lenses&topic=fit`) compares two calibrations on an edge case. Counts describe the published annotations. Layout and distance in the model are approximate.

### Tallinn crossing

[![A partially visible delivery robot and the two sightlines to the same location](../media/previews/field-tallinn.jpg)](SOURCES.md#tallinn-crossing)

Select **Delivery robot**, then **Zoom in** on camera A. The two gaps last 16 and 5 source frames. Step through each one with the arrow buttons. A dashed box is a separately reviewed estimate, not an accepted match. **View B** is a simulated close-up. **Aerial** uses a 2022 orthophoto from a different date. **How it works** compares image tracking with 77 geometric rays and two general detectors. Choose **Use this moment** to return to the 3D scene. Select a pedestrian and inspect the joints at a supported tick, for example `?site=tallinn&at=18.8&focus=P01`.

A centre ray can be hidden even when the image tracker has a usable patch. At 17.2 s the signal pole masks the centre while 42 of 77 sample points are still visible. At 21.48 s a pedestrian crosses the same line of sight. See [source terms and limitations](SOURCES.md#tallinn-crossing).

### A robot crossing a lobby

[![Overhead recording, simulated robot and the same pedestrian crossing behind a sign](../media/previews/field-atrium.jpg)](SOURCES.md#atrium-crossing)

In **Atrium crossing**, pause at 7.8 s. A sees P06 while the robot camera B faces a sign. At 8.8 s the sight line clears. At the closest sampled pass (10.2 s), the pedestrian's torso has already moved outside the forward view. Select the other two B mounts to compare simulated viewpoints at surveyed positions.

**Departures** holds the recorded pedestrian tracks fixed and shifts the robot start. At 0.65 m/s, the minimum sampled centre distance to P06 rises from 0.81 m to 1.95 m with a three-second delay. With a four-second delay the nearest of the six tracks becomes P03, during the initial wait. A centre distance is not physical clearance. Neither interactions nor braking are modelled.

### Which pedestrians need a pose?

**Shibuya → Crowd poses** keeps all available positions. Tap a person or drag across the video to narrow the search. The selected pedestrian gets the first slot if present in the window. Taller image boxes fill any remaining slots. The coloured strip shows when there is enough evidence to render the selected body. Orange means the position is available but pose evidence is insufficient. Grey means the track is absent or outside the current selection.

At 0.7 s, the frame has 36 pedestrian observations. With P07 selected and a three-person limit, P07 and P01 have supported poses and P06 has only a position. At 3.1 s, P79 overlaps 48% of the P60 image box. P60 stays a position marker. These are short tracks. The display uses precomputed poses for nine tracks. It cannot recover people's identities or directly measure depth from one camera.

| Crops per frame | Requests in one pass | Median | P90 |
| --- | ---: | ---: | ---: |
| One | 48 | 6.68 ms | 6.96 ms |
| Three | 144 | 20.00 ms | 21.57 ms |
| All available | 1,295 | 180.09 ms | 232.68 ms |

Timings are per frame in a separate full-frame RTMPose-s CPU test on an Apple M4 Pro. They exclude video decoding, detection, tracking, 3D fitting and rendering. Moving the window changes requests. It does not change these reference measurements. [Inputs, checks and reproduction](SOURCES.md#shibuya-pose-comparison).

### On the sidewalk, under a tree

Open **Drone stabilisation** in Songdo. Pick a vehicle on the image or from the list. Red and cyan fringes show where the current grey crop differs from the first. Select **Moving** for C22. The tracker starts once in a fixed lane, thresholds the yellow response and links connected components using recent displacement. Slices that meet the image boundary are rejected. The response slider changes which pixels are eligible. **View in 3D** returns to the published trajectory at the same instant. The 3D model does not claim that image tracking persisted after a loss.

With the supplied clip and threshold 43, 96 of the 99 reference samples overlap. At 9.5 s the track is 140.13 m from its starting point and the published path is 139.29 m from its own. The median difference between displacement vectors after the seed is 0.28 m. The two paths share an image source.

Across the 2,800 accepted stationary-vehicle comparisons with the first exposure, the median projected offset drops from 15.1 cm to 0.4 cm. Of 2,400 separate road-patch pairs, 2,355 give matches. The largest road offset grows from 53.8 cm to 58.8 cm. **Road marks** opens on an ambiguous stripe at 4.0 s. No high residuals were dropped from those comparisons. See [Songdo source and selection](SOURCES.md#songdo-junction).

Choose **Songdo** in the scene gallery. The drone recording and 54 vehicle tracks come from [Songdo Traffic v3](SOURCES.md#songdo-junction). Open the sidewalk strip at 2 s, 5.7 s and 7.8 s. P01 and P02 identify two short human observations on either side of the tree. Identity across the obstruction is unknown. The real footage is kept separate from the virtual robot R01 and ground camera B. In the unmodified scene, A sees the route centre for 6.8 out of 10 s. B can also see the remaining 3.2 s under the modelled canopy. This is a geometric comparison.

The bus, car and two-wheeler charts use the published speed estimates on one 0–50 km/h scale. Pick a chart to see the corresponding vehicle on the wide view. A gap means the estimate is unavailable. Selecting a different instant or switching to one camera does not fill missing positions.

### A bus shelter from three angles

The [MUTC recordings](SOURCES.md#mutc-bus-shelter) put the same bus on the aerial and street views. At 9.9 s the roof hides the passenger's torso from both the drone and G341. G506 supplies a third view inside the shelter. The projected point, the person visible in the recording and a pose inferred from the platform image are separate layers.

The time comparison shows how a clock offset affects the bus location. An 11.3 s adjustment learned from 36 shared roof observations gives 0.42 m median horizontal disagreement over the next 36. Agreement tests consistency of two estimates. It cannot establish their absolute accuracy.

### Rotating a surveyed camera

[Sion](SOURCES.md#sion-rooftop) pairs 35 individual photos with measured elevations and 228 building solids. The 1× and 2× buttons select the nearest recorded heading. The height change only applies to the model. For the first heading 3 of 28 projected roof samples are clear. At +6 m 15 of 27 clear the modeled obstacles. Use the skyline view to inspect terrain range and compare predicted ridges with the photographed edge.

### Two drones, four cameras

The [DPJAIT recording](https://doi.org/10.5281/zenodo.14748573) includes synchronized video and independent optical motion capture. Try the three camera combinations without changing the time. Dashed lines represent individual bearings without a distance estimate. Green crosses show the reference points. The horizontal strip marks frames with both drones located during the 6.04-second excerpt. The statistics below cover the longer interval from 25.00 through 74.60 seconds.

| Cameras used for triangulation | Positions available | Median marker distance, raw → corrected | 90th percentile, raw → corrected |
| --- | ---: | ---: | ---: |
| 2 and 3 | 2,405 / 2,482 | 12.8 → 5.7 cm | 24.3 → 9.9 cm |
| All four | 2,482 / 2,482 | 16.3 → 6.6 cm | 20.6 → 9.0 cm |
| 1 and 2 | 2,440 / 2,482 | 17.3 → 25.9 cm | 30.7 → 64.6 cm |

Matching detections uses all four cameras. Only the position fit changes. The first 25 seconds set a constant position offset per drone. Its effect depends on the camera combination, and missed positions do not enter the error distribution. See the [source and method](SOURCES.md#four-camera-drone-recording) and Rosner et al., [Multimodal dataset for indoor 3D drone tracking](https://doi.org/10.1038/s41597-025-04521-y), *Scientific Data* **12**, 257 (2025).

## Exchange with Open City

Use **Open City** to export a study area, then choose the map import in this viewer. For a reproducible example, use one of the built-in areas in Seoul, Tokyo, New York or Singapore. The layout comes from the map. The flight and street movements for those four presets are simulated.

The reader validates a bounded JSON document (`open-city.sight/1`) with metre coordinates in east, south, up order, a geographic origin, square bounds, building polygons and roads. The input stays local. The scene import is distinct from the exported `field-snapshot/1`, which stores one comparison time, lens adjustments, coverage grid, target status and attribution. A snapshot carries neither video nor an entire track history.

In a paired Open City build, `interop.mjs` supplies the same clock, visibility calculation and track selection. A compatible pair can link directly to the same time, subject and PTZ settings. A map from a different study origin cannot be substituted for a recording.

## Build and test

Run from this directory with Node 22, Python 3 and esbuild available.

```sh
node --test test/*.test.mjs
python3 tools/standalone.py /tmp/field-view.html --esbuild esbuild
```

The standalone build embeds the scene assets, scripts and original clip extracts. It needs no runtime model downloads. The analytic tests check camera geometry and inverse rays, source time intervals, unavailable samples, bridge clearance, control point residuals, cross-viewer parity and blind-area counts.

[Data, modifications, credits and measurement limits](SOURCES.md) · [Project overview](../README.md)
