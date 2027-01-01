# Motion, visibility and object support

[Body tracking](https://vision.atrn.ai/motion-stage/?clip=exchange) · [Hand estimates](https://vision.atrn.ai/motion-stage/hands.html?case=2) · [Pick and place](https://vision.atrn.ai/motion-stage/transfer.html)

A person can leave the image while the track remains useful. A block of missing coordinates can also be the most important result of a replay. These experiments expose the video and the evidence for each decision at the same timestamp.

## Run and inspect

From the repository root, run `python3 quickstart.py`. Open `/motion-stage/` on the local server. Use a current browser with WebGL 2. The example clips and their observations are part of the checkout. To run the event and data checks separately, use:

```sh
node --test motion-stage.test.mjs
```

- **Two people crossing.** Pause at the overlap. Compare the numbers on either side with and without reassociation. Drag the model to see the reconstructed depth, then use the reset control to return to the original view.
- **Occluded fingers.** Compare the first pass and the relocated left hand. Compare the two lenses separately. Turn off wrist alignment to inspect position errors as well as finger shape.
- **Moving pieces.** Select a trip, then compare the lift, arrival and withdrawal markers. Switch to the stereo surface view for the visible geometry. Withhold a hand for five frames, then eight. A [second recording](https://vision.atrn.ai/motion-stage/transfer.html?task=return) has a board returning to the worktop without clear evidence of release.

### Local recordings

The body view accepts a camera or a local video. A secure context or localhost is required for the camera. The file reader samples up to the first 60 seconds. Frames stay in the browser. The browser fetches the selected person, pose, hand and face models from Google and checks their digests. Those model requests disclose ordinary connection metadata to the host. The browser runtime is MediaPipe. The NVIDIA comparisons and the two calibrated work areas use previously processed recordings.

With **Region search · up to 3**, a second model ([EfficientDet](https://ai.google.dev/edge/mediapipe/solutions/vision/object_detector)) proposes people. The browser checks smaller regions near the last visible torsos. For local files, a third person is considered only when three separate person boxes support three distinct poses. The extra pass favours upright subjects. Small figures, close overlap and clipped bodies may still be missed. The lower-latency camera path remains limited to two. It may take longer than the recording. The file pass examines nearby observations to discard isolated secondary tracks. A suspected cut resets the track history. The camera uses a smaller model and runs forward only. If the additional model is unavailable, the base pose detector still runs.

Choose a **Track** in the crossing or in a recording with multiple tracks. The 3D pose, wrist paths and chart follow that number. A gap is a missing observation. **Next sighting** jumps to the next visible interval. Return to **All** for the full group. The selector changes the inspection view, leaving all original tracks in the export. On local files, a single reversed torso between two consistent adjacent poses is suppressed within the same shot.

In a saved recording, inspect `sceneChanges` and `regionSearch`. A short tracking gap can have a suggested link to a later track. The time buttons jump to its last observation, a missing sample and the first observation after the gap. No body is generated during the gap. The plot marks samples with fewer than two tracks when the recording has a pair.

A visible, isolated wrist can trigger a fresh pass on the original pixels. `wristSearch` identifies hands recovered in these crops. For up to 140 ms, a hand shape can be held relative to an observed wrist. The overlay draws a dashed hand during this interval. `handEstimated` is then true and the corresponding exported hand is null. Close wrists, motion blur and an obstructed camera can all prevent a match.

Use only material you have permission to process. Tracks are temporary numbers, not verified identities. Facial channels are motion estimates. A camera view cannot establish another person's intent, safety or consent. Saving a JSON file stores pose and motion information on the device.

## What each view estimates

### A track across an overlap

[continuity.mjs](../motion-stage/continuity.mjs) assigns detections jointly within the frame using predicted torso motion, body scale, pose and garment colour. Close crossings slow the appearance update. An unmatched track can be reassigned for a short time. Frames without detections retain empty observations. When two wrists are too close to distinguish, a hand may remain unassigned. A visible wrist can support a brief visual hold of up to 140 ms. Held fingers are omitted from exported measurements.

In the 116-sample juggling excerpt the foreground detector returns two subjects in 101 frames. The second track has seven consecutive missing samples at 20 Hz, from 1.65 s up to 2.00 s. The original association uses three numbers for the first shot. Relinking uses two. The cut at 5.30 s starts new tracks. The number of detections is unchanged. This is a continuity check on one selected recording. Two people in the frame can still be confused, particularly if they dress alike or turn together.

The export uses approximate camera coordinates in metres with right, up and toward-camera axes. Body joints follow the 33-point MediaPipe order. The two-take view is a side-by-side comparison and has no common physical origin. Monocular depth, body proportions and facial detail are estimates.

### Relocating a hand

In episode 2 the first detector boxes cover the same region. A later frame with a clearer separation is used to track the left-hand crop backwards and run the first-person hand estimator again. This offline pass replaces 14 left-lens and 10 right-lens left-hand estimates. The other hand and the recorded comparison joints are retained. The original and revised estimates are available in [episode2.json](../motion-stage/assets/hands/episode2.json).

The mean Euclidean distance to the recorded joint positions over 150 frames, two hands and 21 joints per hand changes from 49.2 to 37.5 mm on the left lens and from 34.2 to 25.9 mm on the right lens. Both passes use the same five-second excerpt, including the unchanged frames. These figures are comparisons with a recorded tracker on a selected case. They do not establish accuracy on new subjects.

Camera coordinates use metres, X right, Y down and Z away. The head pose is a translation and an XYZW quaternion. The right lens is expressed in the left camera frame using the baseline and a fitted row correction. Wrist alignment is a viewing option and does not change exported joint locations.

### Pick, place and release

[stereo_surfaces.py](../research/stereo_surfaces.py) computes stereo disparity in both directions. The scene-specific vertical registration uses a cubic fit to corresponding image features. The input is 960 × 600 pixels per lens after downsampling. Inconsistent correspondences and sparse depth neighbourhoods are rejected. A registered point is transformed by the recorded head pose. Colour, depth and fixed workspace bounds produce candidate surfaces independently of the hand joints. The blue board uses a trimmed plane. Orange pieces are grouped into local surface peaks. Unseen backs and gaps are left out of the depth view.

[transfer-model.mjs](../motion-stage/transfer-model.mjs) first removes any withheld observations. It associates candidates with the remaining hands. The exported position represents the observed group, not the centre of each individual piece. The motion sequence separates approach, lift, arrival, placement and hand withdrawal. A static object near a moving hand does not establish a lift. Placement without withdrawal stays marked as supported. An interrupted path cannot confirm a continuous transfer. The times are event estimates. There is no force sensor.

For a short interior gap, the replay checks the neighbouring motion, the visible hand and nearby object evidence. It can consult both sides of the gap, so it is unsuitable for real-time control. The limit at 30 Hz is six missing frames. In the test, hide five consecutive samples of one hand at a time, starting one frame after lift and stepping by eight until placement. Compare the resulting joints with the original positions only where the method returns the entire interval. The linear baseline uses exactly those intervals and the two endpoints.

| Recording | Complete windows / attempts | Mean distance to recorded joints | Linear interpolation |
|---|---:|---:|---:|
| Three transfers | 28 / 28 | 3.20 mm | 8.37 mm |
| Lowering the board | 29 / 34 | 2.97 mm | 5.73 mm |

Five windows remain empty. Withholding a joint record tests an interruption in tracking. It does not reproduce the optical effects of an obstacle in the camera image. The thresholds and work areas were chosen on these recordings. The intervals are correlated and should not be treated as independent trials.

### Local 3D recordings

Select **My recording** and try the paired downloads for the current example. Open the MP4 and the corresponding JSON together. The browser recomputes the events from the measurements, ignoring supplied event labels. Use **Check rest** to inspect the destination after the hand moves away. None of these files are sent to a server. A saved analysis is an output, not a replacement for the input measurements.

* Use 960 × 600 reference video at a constant 30 fps, 1–30 seconds, at most 150 MB. Use a matching UTF-8 JSON file up to 8 MiB. Start both at the same exposure. Trim both sources together. The browser checks dimensions and duration. Matching durations alone cannot confirm synchronization or calibration.
* Set `fps` to 30, `first` to the optional nonnegative source frame index and `cal` to `[f, cx, cy]` for square pixels in a rectified pinhole image. Coordinates are in pixels with the origin at upper left. Supply one entry in `frames` for each video frame.
* Each `head` is `[x, y, z, qx, qy, qz, qw]`, the optical centre in metres followed by the camera-to-world unit quaternion. Camera axes point right, down and forward. Use a common local world frame with Y pointing down.
* `hands` contains two entries in left, right order. Use `null` for an unseen hand. A tracked hand has 21 world-space `[x, y, z]` points in millimetres. The order is wrist then thumb, index, middle, ring and little finger, with four points per digit from base to tip. The grip reference uses indices 4, 8 and 12.
* `surfaces` contains zero to 64 observations per frame. Each is `[x, y, z, pixels, spread]` with world-space coordinates in millimetres, a count of valid image pixels and depth dispersion in millimetres. The association excludes regions with fewer than 12 pixels or dispersion above 40 mm. Use `[]` for a missing observation. The optional dense stereo view uses an additional atlas available only for the built-in examples.

For a different layout include this optional top-level field.

```json
{
  "workArea": {
    "start": [48, 815, -39],
    "end": [164, 790, 657],
    "hand": "both",
    "rise": 55,
    "horizontal": 139,
    "approach": 126,
    "flat": 43
  }
}
```

Use `left` or `right` for a single active hand and `both` for a two-handed load. In single-hand mode the other hand is optional and the two-hand gap test is disabled. Omit the whole field to use the currently selected example layout. The station centres must be 180–1500 mm apart in the horizontal plane. `horizontal` is the capture radius. `approach` limits the spacing between the two grip references. `flat` is the surface tolerance around the starting height. `rise` is the lift threshold. All four are distances in millimetres. For a lift and return, set `returnsToStart` to `true` and use `end` for the intermediate position. That task establishes renewed support, leaving hand separation unresolved.

A transfer has distinct moments for lift, entry into the destination, lowering and hand withdrawal. After withdrawal, the replay looks for four consecutive observations within 24 mm of their median in the next 0.4 seconds. It rejects a similarly sized competing region and an observed surface moving away with the hand. A green ring marks the observed destination during those frames. The exported `rest` interval uses inclusive frame indices. The optional `withheldLeft` interval uses an exclusive end.

These checks estimate consistency with a placement. Other objects already in the destination can look alike. A stable surface cannot prove which individual item it came from. A single uncalibrated video supplies neither metric depth nor touch measurements.

### Rebuilding the workbench inputs

Use local copies of the files from the [Humanola sample revision](https://huggingface.co/datasets/humanola-inc/egocentric-sample/tree/3c6e782911b4e82a56b288f6830d3a43bdb85d49). Set `DATA` to its root. The extractor uses Python 3.12, OpenCV 4.14, DuckDB 1.5, NumPy 2.6 and SciPy 1.18. Use separate output directories that do not exist yet.

```sh
for episode in 4 5
do
  name=$(printf 'episode_%06d' "$episode")
  python3 research/stereo_surfaces.py --episode "$episode" \
    --intrinsics "$DATA/meta/camera_intrinsics.json" \
    --records "$DATA/data/chunk-000/$name.parquet" \
    --left "$DATA/videos/chunk-000/observation.images.main_stereo_left/$name.mp4" \
    --right "$DATA/videos/chunk-000/observation.images.main_stereo_right/$name.mp4" \
    --out "work/observation-$episode"
done
```

A local contiguous slice can be used with `--origin` set to its original first frame number. A NumPy slice contains 960 × 600 BGR frames as uint8. Compressed frames from the demo are unsuitable as stereo inputs. The files in [workbench](../motion-stage/assets/workbench) contain the following fields:

| Field | Meaning |
|---|---|
| `episode`, `first`, `fps` | Source episode, first frame and samples per second |
| `cal` | Half-size focal length, principal X and principal Y in pixels |
| `head` | Translation in metres followed by XYZW rotation, camera to recording frame |
| `hands` | Recorded left and right hands with 21 joints each, millimetres in the recording frame, Y down |
| `surfaces` | Candidate X, Y, Z in millimetres, support pixel count and depth spread in millimetres |
| `axes` | Board tangent and normal where supported |
| Depth PNGs | 10 columns × 12 rows of 192 × 120 tiles. Zero means missing. Other codes represent `180 + 4 × code` mm, clipped at the encoding limits. |

## Recording credits and terms

The excerpts have been trimmed, resized and muted. The stills, preview images, paired views, overlays, 3D renderings and analysis records derive from the recordings below. Keep attribution, the original links, the corresponding licence, and a description of changes when reusing this material.

| Source | Use | Terms |
|---|---|---|
| [Humanola · Egocentric Hand-Pose Dataset, Sample Delivery](https://huggingface.co/datasets/humanola-inc/egocentric-sample/tree/3c6e782911b4e82a56b288f6830d3a43bdb85d49) | Episode 1 from 1.5 s, episodes 2 and 6 from the start, five seconds each. Main stereo episodes 4 and 5, frames 2300–2779 and 4560–4799 respectively. Includes the finger and transfer previews. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216) | Subject 1, ADL 15, ADL 13 and staged Fall 05. The paired view uses segments from separate recordings. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Nasfarley88 · BSL, eleven](https://commons.wikimedia.org/wiki/File%3ABSL_Su%40DistalSternumhigh_Twist_with_lip_pattern_%27eleven%27.webm) | Hand and face motion, without sign language interpretation. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Luke Burrage · Combat juggling Berlin, 2011](https://commons.wikimedia.org/wiki/File:Combat_juggling_Berlin-2011.webm) | First 5.8 seconds, foreground pose estimates and crossing preview. | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

[Three.js r188](https://github.com/mrdoob/three.js/tree/r188) uses the [MIT licence](../motion-stage/assets/vendor/three-license.txt). The local [MediaPipe Tasks Vision 1.5.0](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/1.5.0) bundle has usage reporting disabled and source map references removed. See its [licence](../motion-stage/assets/vendor/LICENSE), [notices](../motion-stage/assets/vendor/NOTICE) and [model URLs and checksums](../motion-stage/assets/vendor/downloads.txt).

Selected offline comparisons use [GEM-X](https://github.com/NVlabs/GEM-X/tree/4aef1452e5df171deff4f293c08e643eb450981e), [Native77](https://huggingface.co/nvidia/GEM-X/tree/b111f2dcf3ebcf57965fd53499cb645dfa5ba25c), [SOMA-X](https://github.com/NVlabs/SOMA-X), YOLOX HumanArt, ByteTrack, [RT-DETR Hand Detector](https://huggingface.co/nvidia/RT-DETR-Hand-Detector-v1) and [EgoHand v1](https://huggingface.co/nvidia/EgoHand-v1/tree/a153616c5192e6a8b09dbd302f682093080c5b83). The offline weights are excluded. Consult each model card and the recording terms before further use.
