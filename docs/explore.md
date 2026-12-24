# Find the experiment you want

**English** · [한국어](explore.ko.md) · [日本語](explore.ja.md)

The [demo finder](https://vision.atrn.ai/explore.html?lang=en) starts with eleven questions, such as **Can it find people far away?** Choose one to see the demo to start with and the ones that follow from it. On a phone the questions come first. On a wide screen the answer appears beside them. You can also type your own words. Preview crops help locate the action. They have no effect on the model input.

[![Eleven questions on the left. On the right, one picture for each, including a parking lot, a worksite, smoke and three poses from a staged fall](images/explore/gallery.jpg)](https://vision.atrn.ai/explore.html?lang=en)

<sub>MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 / Slleong · CC0 / Marius Nilsen · CC BY 3.0 / Alam et al. · GMDCSA-24 v2.0 · CC BY 4.0 / Mikael Maffei, Sounds of Changes · CC BY 3.0 / Ds02006 · Public domain · [Source media, changes and licenses](../media/SOURCES.md)</sub>

## Compare the same person in both views

[Run the two pose models](https://vision.atrn.ai/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=en)　Choose **Two views** to see both estimates for the selected time. Try **Skeleton only** to hide the frame. The square stop button disconnects a private source.

[Does shifting the image affect the pose?](https://vision.atrn.ai/browser.html?study=crop&frame=101&metric=repeat&lang=en)　Explore the saved measurements on a distant construction site. Jump to a frame where the counts change, then run both models locally.

[Instructions, counts and limits](camera-lab.md)

## What each label means

| Mode | First step |
| --- | --- |
| **Run AI here** | [Find a distant worker](https://vision.atrn.ai/tiles.html?lang=en&view=local&still=s09-3). Choose a model and run it. The same detector processes the full photo and four overlapping crops. Compare how the candidate boxes are merged. The photo has no reference boxes. |
| **Saved results** | [Review a staged fall](https://vision.atrn.ai/fall-review.html?lang=en&clip=backward&frame=76&mode=pose). This link uses only the skeleton and saved data. Step between 3.80 and 4.20 seconds to see the first signals for two rules in this example. |
| **Study results** | [Check the JPEG experiment](https://vision.atrn.ai/evidence.html?lang=en&condition=jpeg#quality). The chart uses held-out images and thresholds chosen on different images. Opening the chart runs no model. |
| **Tools & guides** | [Mark an interval](https://vision.atrn.ai/annotation.html?lang=en&clip=paver&tick=8#anWorkspace). Mark your own start and end before looking at the model. Keep uncertain intervals separate. |

## From a sample to your own camera

1. Choose [Webcam + Run AI here](https://vision.atrn.ai/explore.html?lang=en&input=camera&mode=run) to show only demos that can take a camera feed. For a recording, choose [My files](https://vision.atrn.ai/explore.html?lang=en&input=file&mode=run). The input filter never requests a device or starts inference.
2. Open a task, choose the input there and start inference. Allow camera access only for a scene you may process. A first run can download a runtime and model weights. To prepare a disconnected setup, see [hardware and offline use](hardware.md).
3. In the four-channel demo, [review selected events](https://vision.atrn.ai/dispatch.html?lang=en&clip=inspect) or [start live analysis](https://vision.atrn.ai/dispatch.html?lang=en&clip=inspect&view=monitor). The selected events come from independent recordings. On the live monitor, the video can play before AI starts. The metadata-only option clears event images held in memory.

[![Webcam filter in dark mode. Camera access has not been requested.](images/explore/camera.jpg)](https://vision.atrn.ai/explore.html?lang=en&input=camera&mode=run)

## Find your place again

Press **Explore demos** at the top of a demo, or Back, to return to the same question, card and scroll position. The question, input and mode travel in the link. Typed searches stay out of the URL and can be restored from the tab’s history entry.

Search with a whole question in any of the three languages. Try **is it smoke or steam**, **안전모 안 쓴 사람 찾기** or **遠くの人**. The closest demo comes first. A note appears when no demo matches every word.

Press **/** to focus search, **Enter** to focus the first result and **Esc** to clear search or close the menu. [Phone screenshot](images/explore/phone.jpg).

## Reproduce the checks

Start the local server from the repository root. In a second terminal with Node.js, Playwright Core and Chrome, run the checks below. Use the matching Playwright WebKit for the last command.

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

~~~sh
node --test explore-search.test.mjs
node research/check-header.cjs
EXPLORE_ROUTES=1 node research/check-explore.cjs
ENGINE=webkit EXPLORE_ROUTES=1 node research/check-explore.cjs
~~~

[Browser test](../research/check-explore.cjs) · [Screenshot script](../research/capture-explore.cjs) · [Questions and demos](../explore-tasks.js) · [Search](../explore-search.js). These checks cover navigation and do not measure detector accuracy. Research use only. Do not use this demo for safety decisions.
