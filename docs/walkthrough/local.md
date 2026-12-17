# Run, verify and package the demo

**English** · [한국어](local.ko.md) · [日本語](local.ja.md)

[← Project overview](../../README.md)　·　[Explore the demos ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)　·　Demo guide 7 / 7

Research use only. Do not use these examples for safety decisions. Run commands from the repository root.

## Run this checkout locally

From the repository root, use Python 3.9 or later. The local links below follow this checkout even when the hosted demo runs an earlier version.

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[Frame 112](http://127.0.0.1:8787/evidence.html?frame=112&lang=en) · [Recall and false positives](http://127.0.0.1:8787/evidence.html?lang=en#holdout) · [JPEG recompression](http://127.0.0.1:8787/evidence.html?lang=en&condition=jpeg#quality)

- **Offline use**　Follow the [hardware and setup guide](../hardware.md). Prepare and verify a cache for the chosen profile while online before disconnecting.
- **Live RT-DETRv4-S inference**　The standard build shows the study’s aggregate results. To run the weights, [export the official checkpoint locally](../detector-trial.md) and start the `study` profile. Third-party weights are excluded from this repository.
- **Verification**　Run `python3 -m unittest test_home test_detector_evidence test_offline` and `python3 research/render_guide.py --check` to check annotations, aggregates, serving boundaries and plots. [Browser test](../../research/check-evidence.cjs) · [Capture script](../../research/capture-guide.cjs)
- **Build a portable ZIP**　With Python 3.10 or later, run `python3 research/package_demo.py --check` to validate files and guide links. Omit `--check` to bundle the demo and [published measurements](../../data/browser-timing-v1/README.md) in `work/release/`. After extraction, run `python3 research/verify_browser_timing.py` to reproduce the reports. Private data and model weights stay out of the archive.

To check the [action and alert analyses](../pose-actions.md), use Python 3.12 with NumPy and Node. The offline tests run with `python -m unittest test_action_study test_alert_study test_cadence`. Rebuild the research pages with `python3 research/render_fall_brief.py`. Chrome and `playwright-core` are needed for [PDFs and preview cards](../../research/print-fall-brief.cjs) and [real browser captures](../../research/capture-studies.cjs).

## Privacy and reuse

The comparison page processes frames locally, with no video upload or recording. It requests no audio and releases the webcam when the tab is hidden. The monitor can keep up to 40 event snapshots in memory. Enable **metadata only** to clear them and stop saving new snapshots. Use footage you have permission to process. Synthetic scenes and edited composites are labeled and excluded from independent field observations.

- [Project code and original charts · Apache-2.0](../../LICENSE) · [Footage, attribution and edits](../../media/SOURCES.md) · [Browser model sources and hashes](../../browser-models.json). Media and external weights have separate terms.
- [Dataset manifest](../../research/data-manifest.md) · [Subject splits and event metrics](../../research/validation-protocol.md) · [Fall pilot](../../outputs/GMDCSA24-PILOT.md) · [Full experiment notebook](../notebook.md)

---

[← Compare detectors under changing input conditions](detectors.md)　·　[Explore the demos ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=en)
