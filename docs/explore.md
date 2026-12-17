# Find the experiment you want

**English** · [한국어](explore.ko.md) · [日本語](explore.ja.md)

The [demo finder](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en) opens on six scenes. Switch off **Zoom previews** to see more of each scene. The preview crops help locate the action. They have no effect on the model input.

[![Six previews including a worksite, smoke and three poses from a staged fall](images/explore/gallery.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)

<sub>Arman Keresh · IITU v1 · CC BY 4.0 / Marius Nilsen · CC BY 3.0 / Alam et al. · GMDCSA-24 v2.0 · CC BY 4.0 / Mikael Maffei, Sounds of Changes · CC BY 3.0 / Ds02006 · Public domain · [Source media, changes and licenses](../media/SOURCES.md)</sub>

## Compare the same person in both views

[Run the two pose models](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=en)　Choose **Two views** to see both estimates for the selected time. Try **Skeleton only** to hide the frame. The square stop button disconnects a private source.

[Does shifting the image affect the pose?](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=en)　Explore the saved measurements on a distant construction site. Jump to a frame where the counts change, then run both models locally.

[Instructions, counts and limits](camera-lab.md)

## What each label means

| Mode | First step |
| --- | --- |
| **Run AI here** | [Find a distant worker](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=en&view=local&still=s09-3). Choose a model and run it. The same detector processes the full photo and four overlapping crops. Compare how the candidate boxes are merged. The photo has no reference boxes. |
| **Replay results** | [Review a staged fall](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=en&clip=backward&frame=76&mode=pose). This link uses only the skeleton and saved data. Step between 3.80 and 4.20 seconds to see the first signals for two rules in this example. |
| **Study results** | [Check the JPEG experiment](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=en&condition=jpeg#quality). The chart uses held-out images and thresholds chosen on different images. Opening the chart runs no model. |
| **Tools & guides** | [Mark an interval](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=paver&tick=8#anWorkspace). Mark your own start and end before looking at the model. Keep uncertain intervals separate. |

## From a sample to your own camera

1. Choose [Webcam + Run AI here](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en&input=camera&mode=run) to show only demos that can take a camera feed. For a recording, choose [My files](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en&input=file&mode=run). The input filter never requests a device or starts inference.
2. Open a task, choose the input there and start inference. Allow camera access only for a scene you may process. A first run can download a runtime and model weights. To prepare a disconnected setup, see [hardware and offline use](hardware.md).
3. In the four-channel demo, [review selected events](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=en&clip=inspect) or [start live analysis](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=en&clip=inspect&view=monitor). The selected events come from independent recordings. On the live monitor, the video can play before AI starts. The metadata-only option clears event images held in memory.

[![Webcam filter in dark mode. Camera access has not been requested.](images/explore/camera.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en&input=camera&mode=run)

## Find your place again

Use Back to return to your results. The topic, input and mode travel in the link. Typed searches stay out of the URL and can be restored from the tab’s history entry. Search across the three languages, even with a different display language. Try **ヘルメット**, **smoke** or **WebGPU**.

Press **/** to focus search, **Enter** to focus the first result and **Esc** to clear search or close the menu. [Phone screenshot](images/explore/phone.jpg).

## Reproduce the checks

Start the local server from the repository root. In a second terminal with Node.js, Playwright Core and Chrome, run the checks below. Use the matching Playwright WebKit for the last command.

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

~~~sh
EXPLORE_ROUTES=1 node research/check-explore.cjs
ENGINE=webkit EXPLORE_ROUTES=1 node research/check-explore.cjs
~~~

[Browser test](../research/check-explore.cjs) · [Screenshot script](../research/capture-explore.cjs) · [Task list](../explore-tasks.js). These checks cover navigation and do not measure detector accuracy. Research use only. Do not use this demo for safety decisions.
