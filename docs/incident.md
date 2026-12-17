# Follow an event back to its frame

**English**　·　[한국어](incident.ko.md)　·　[日本語](incident.ja.md)

[**Open all four channels ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en)　·　[Run the monitor](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&view=monitor)　·　[Example data](../outputs/review-moments.json)

The clips were recorded separately. The center of the slider means **the example in each clip**. It has no shared wall time. Move back or forward a second, switch to the original or choose a channel. In the player you can step by one video frame (50 ms) or half a second. Only the marked frames have evidence. A blank box on a neighboring frame says nothing about the event.

[![Four clips aligned to an event in each recording. Select the bridge, the parking lot fire, the truck or the staged fall.](images/incident/channels.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en)

<sub>Chrome · Precomputed examples · Mikael Maffei / Sounds of Changes · Marius Nilsen · Ds02006 · Alam et al. · [Sources, licenses and edits](../media/SOURCES.md#incident)</sub>

Use **Back to channels**, Escape, or browser Back to return to the same offset and keyboard focus. The sample board runs without downloading model weights. The four examples were selected to illustrate specific decisions and cannot establish accuracy on new sites.

| CH | Time (s) | What to look for |
| --- | --- | --- |
| [01 · Hard hat](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&moment=bridge) | 9.00 → 6.00 | At 9 s a crop of person 01 produces a hard hat signal. At 6 s neither view resolves the question. Numbers restart each frame. Individual labels are unavailable. |
| [02 · Flame](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&moment=windsor) | 4.00 → 7.00 | The closest box passes both tests at 4 s. At 7 s the overlap increases but the score drops below the cutoff. |
| [03 · Truck](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&moment=tipper) | 5.60 | Change IoU from 0.50 to 0.49. The YOLO26n box scores 0.49982473 before display rounding. Only the match rule changes. |
| [04 · Staged fall](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&moment=backward) | 3.80 → 4.20 | On the same pose sequence, the motion rule triggers first. The gap of 0.40 s belongs to this example alone. Pose samples are 0.20 s apart. |

## Why can a box line up with the flames and still miss the cutoff?

Open **CH 02** and switch from **4.00 s** to **7.00 s**. The box with the most overlap has a score of **0.247**, just below **0.25**. Move one frame forward and the saved boxes disappear. Step back to see exactly which frame the numbers describe.

[![At 7 s the score is 0.247 and the overlap is 0.814](images/incident/fire.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&moment=windsor)

IoU is the area shared by two boxes divided by the area covered by either. The dashed outline is a manual reference drawn on a 240 × 135 preview. We retain flame proposals down to 0.10 and display the one with the greatest overlap. To count as a match, a single proposal must meet **both** thresholds. These scores are model outputs. They do not measure fire severity or the probability of an emergency.

| Time | Score ≥ 0.25 | IoU ≥ 0.50 | Match |
| --- | --- | --- | --- |
| 4.00 s | 0.494 | 0.574 | Yes |
| 7.00 s | 0.247 | 0.814 | No |

At 7 s the other two proposals clear 0.25, but their IoUs are 0.000 and 0.190. Combining the best score and best overlap from different boxes would produce a false match. A monitor can still show a flame candidate elsewhere in this frame.

## Try the same recordings on your device

1. Choose **Open live monitoring → Start AI**. The browser loads the four recordings and runs the monitor models. The starting choices are YOLO11n PPE, Fire, YOLO11n Vehicle and YOLO26n Pose. They have different settings from the examples. A posed person in channel 04 is not itself a fall alert.

2. Select an event on a public clip and choose **Review event time**. The live feeds continue while a second player opens that clip. It replays the saved event and never reruns inference. If a decoded timestamp is unavailable or inconsistent, the view is approximate and no detection boxes are drawn.

3. Local files and webcams never get this replay link. No recording or upload is needed. The monitor keeps at most 40 recent events in tab memory. Metadata-only mode discards snapshots and stored box coordinates. Stop clears the list. Only the four prepared examples have shareable event links.

[![A hard hat signal after cropping the selected worker](images/incident/closeup.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=en&moment=bridge)

[Hard hat experiment](focus.md) · [Fall replay](fall-review.md) · [Phone view](images/incident/phone.jpg)

## Reproduce the checks

The public demo needs no installation. To repeat the checks locally, review the weight terms first. From the project root prepare the cache while online. The loopback server defaults to port 8787.

```sh
python3 offline.py prepare --profile all
python3 offline.py serve --profile all
```

In a second terminal in the project root, use Python 3.12, Node and an installed Chrome. The first command after installation verifies the pinned inputs and reruns the two flame frames on the CPU. The browser test uses the same public file through two input paths and rejects non-local or write requests.

```sh
python3.12 -m venv work/incident-tests
. work/incident-tests/bin/activate
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
python research/review_moments.py
python -m unittest test_review_moments
npm install --prefix work/incident-tests --ignore-scripts --no-save playwright-core@1.66.0
NODE_PATH="$PWD/work/incident-tests/node_modules" node research/check-incident.cjs
NODE_PATH="$PWD/work/incident-tests/node_modules" node research/capture-incident.cjs incident-screens
```

[Apache-2.0](../LICENSE) · [Sources, licenses and edits](../media/SOURCES.md#incident) · [Model references and hashes](../browser-models.json) · [Frame check](../research/review_moments.py) · [Chrome](../research/check-incident.cjs)

**This is a research demo. Never use it for safety decisions.** The code license does not cover external weights or recordings.
