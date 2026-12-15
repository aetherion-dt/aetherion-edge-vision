# What happens to the last result when a camera stops?

[English](camera-check.md) · [한국어](camera-check.ko.md) · [日本語](camera-check.ja.md)

[**Run the check without a webcam**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=en) · [Open the monitor with your own inputs](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=en) · [Compare frame timestamps](frame-clock.md)

**The video is synthetic. Start AI runs a real model in your browser.** Your device draws the moving test pattern. Opening this check does not enumerate cameras or ask for camera access.

[![The first result after resuming a synthetic feed. Gaps in the two rows show when the input and AI stopped updating.](images/camera-check/live.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=en)

## Try it

1. Select **Start AI**. The first run needs an internet connection to fetch the runtime and model. Wait for the AI update count to climb.
2. Select **Pause input**. Check that activity stops on both rows. A late reply from an inference that was already running may increment the discard count.
3. Select **Resume input**. The timer runs until the first result from the resumed feed reaches the page.
4. Select **Disconnect**, then **Reconnect**. This closes the track and creates a new one. **Stop and clear** ends the session and clears its history.

[![Light theme during a pause. The previous result has cleared and the button now resumes the input.](images/camera-check/pause.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=en)

## Read the display

| Reading | What it measures |
|---|---|
| Generated frames | Draws of a 960 × 540 pattern with a target rate of 12 per second. The preview can trail the counter by a few frames. |
| AI updates | Results applied to the current input, including frames with no detections. |
| Updates while paused | Results accepted while the input was paused or disconnected. Expect 0. |
| Late results discarded | Replies that arrived after an input change, pause or expiry. |
| Last 12 seconds | Each of the 48 columns covers 0.25 seconds. A colored cell marks at least one new input or result during that interval. |
| Resume to first result | Time from resume or reconnect through scheduling and inference. Sensor, display and event alert latency require separate tests. |

The three language editions show captures taken at different times in one session. Counts vary with the device, workload and feed. The monitor excludes the pattern from its event list and field evaluations.

## Connect a real source

In the [live monitor](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=en), select a source and model for the channel. Enable **Keep metadata only** to discard event snapshots. Grant camera access if needed, then select **Start AI**. Use footage you have permission to process. Export any review notes you need before choosing **Stop & erase**.

- If access is blocked, check site permissions and select the camera again. If a camera disconnects, reconnect the device and select it again.
- Where supported, the monitor reads the latest frame directly from the video track and releases frames after use or replacement. On the preview path, scroll the camera into view if updates stall.
- The monitor discards replies that arrive more than 3.5 seconds after input capture. Leaving the page or receiving a browser freeze event clears inputs and review history. Select private sources again when you return.
- Physical cable removal, operating system sleep and long interruptions still need hardware tests. The pattern cannot establish field reliability or detection accuracy.

## Verify locally

Follow the [hardware and setup guide](hardware.md) for Python, Node.js, Chrome and `playwright-core`. Prepare all models and start the server in one terminal. Run the second block from the project root in another terminal.

~~~sh
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

~~~sh
node research/check-signal.cjs http://127.0.0.1:8787/
node research/check-interruptions.cjs http://127.0.0.1:8787/
node research/check-camera-live.cjs http://127.0.0.1:8787/
~~~

- The [test pattern check](../research/check-signal.cjs) covers real WASM inference, pause, reconnect, keyboard navigation, three languages and device requests.
- The [fault injection test](../research/check-interruptions.cjs) uses a virtual camera and delayed mock replies. It checks cancellation while permission is pending, interruptions, an expired first result and file cleanup.
- The [browser lifecycle test](../research/check-camera-live.cjs) runs real models on three public videos and one Chrome test camera. It pauses and resumes the offscreen input, navigates away and returns through the browser’s back/forward cache. It checks frame and track release and requires Chrome with a main-thread track processor.

## Sources and terms

- The [project code and test pattern](../LICENSE) use Apache-2.0. The screenshots show generated graphics. [Public clips](../media/SOURCES.md) have their own terms.
- The [YOLO11n model card and weights](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) list AGPL-3.0. The person class uses the model listed under `vehicle` in the [file and hash manifest](../browser-models.json). [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/blob/v1.22.0/LICENSE) uses MIT.
- The web demo fetches runtime files from jsDelivr and weights from Hugging Face. The ZIP excludes the weights. Prepare the local cache before running offline.

[Canvas captureStream()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream) · [MediaStreamTrackProcessor](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrackProcessor) · [MediaStreamTrack mute](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/mute_event) · [MediaStreamTrack ended](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/ended_event) · [Page Lifecycle API](https://developer.chrome.com/docs/web-platform/page-lifecycle-api)
