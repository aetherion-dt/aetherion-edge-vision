# Around the car

[English](https://vision.atrn.ai/street/?lang=en) · [한국어](https://vision.atrn.ai/street/?lang=ko) · [日本語](https://vision.atrn.ai/street/?lang=ja)

[![Two views of the same reconstructed street, frozen at one second](cover.jpg)](https://vision.atrn.ai/street/)

A bicycle leaves the front-right camera. Check the rear camera at 2.2 s and rotate the reconstruction without advancing time. The bicycle centre lies about 4 m from the sensor rig origin in the horizontal plane. The estimate interpolates the reference positions. It does not measure clearance between surfaces.

Open **Explore in 3D** to drag the view or split the image between two of nine styles. Select **Rear camera** to inspect a recorded frame. **Compare positions** opens the tracking replay. The separate [one-minute film](https://vision.atrn.ai/street/orbit.mp4) holds the drive at 1.0 s for a full turn. Its Korean captions identify two treatments and the angle.

## Run the example

From the repository root, run `python3 quickstart.py --no-open` and visit [the local page](http://127.0.0.1:8787/street/). Use a browser with WebGL 2 for the free view. Browser modules use the bundled [Three.js distribution](../motion-stage/assets/vendor/three-license.txt). The interactive view downloads about 56 MB of recorded and derived data on demand. The film loads separately.

Run `node --test street/test/*.test.mjs` with Node 22 to check projection, coverage, alignment and track scoring. To try a different camera pairing, inspect `driveModel` in [road-motion.mjs](road-motion.mjs) and the inputs to `replayTracks` in [road-playback.mjs](road-playback.mjs). The tests read the same samples as the viewer. They use saved detections and require no model weights.

## Reading the comparison

At 2.0 s the front-right view loses the cyclist. Select **Right pair** at the same instant. The rear-right image still includes the bicycle. Drag the street to orbit, use the controls to zoom or select the top view, then inspect the depth plane with **Coverage**. In **Photo mesh**, **Match footage** freezes the projection and lets you wipe between the recording and the registered scene.

### Estimated positions

In **Ride**, select **Images** or **Images + LiDAR**. Both use calibrated rig poses and saved detections. The first variant estimates ground contacts and centres using ray geometry and category size priors. The second can also use an estimated surface return in a detection. Inspect the eight images to see which regions contributed at a given time. A missed target leaves no replacement model at its reference position.

The association step consumes full frames, four fixed crops per camera, and additional full views from the right pair at intermediate instants. It never receives the reference tracks or the assisted crops used in the image study. At each 0.5 s instant the eight-camera pass updates its own track history. Between those instants only the side views refine the replay. A short extrapolation is allowed between samples. Selecting the comparison after a seek uses only the corresponding prefix of observations.

The table counts repeated observations of a subject at different times. At each of the 18 shared instants, pair predictions and reference positions one to one, by category and horizontal distance. Both must be within 20 m of the rig and the pair must be within 1.5 m. The comparison covers pedestrians, bicycles with or without riders, motorcycles and cars. An e-scooter has no dedicated category here.

| Input | Pairs / 221 reference observations | Unmatched estimates | Missed references | Median / 90th percentile gap of pairs | ID changes / adjacent pairs |
| --- | ---: | ---: | ---: | ---: | ---: |
| Images | 142 | 70 | 79 | 0.630 / 1.161 m | 35 / 112 |
| Images + LiDAR | 155 | 32 | 66 | 0.169 / 0.654 m | 9 / 122 |

An ID change means that the same reference object was matched at two adjacent instants and the assigned estimate ID changed. It cannot detect a switch across a gap. Position errors exclude misses and unmatched estimates. The two rows therefore use different sets of objects. The thresholds and size priors were explored on this single short excerpt. Generalisation across sites and live inference latency were not tested.

## Attribution

Recorded and adapted material from FZI-AURA 1.0.3 by Rupert Polley et al., FZI Forschungszentrum Informatik, is distributed under [CC BY-SA 4.0](data/LICENSE). See [data provenance and changes](SOURCES.md). The original application code is licensed under [Apache 2.0](../LICENSE).
