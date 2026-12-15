# Browser timing data · v1

**English** · [한국어](README.ko.md) · [日本語](README.ja.md)

[Download the standalone ZIP](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [Checksums](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1) · [Explore the measurements](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=en#method) · [Protocol](https://github.com/aetherion-dt/aetherion-edge-vision/blob/browser-timing-v1/docs/channel-cadence.md)

**Why did the monitor show a motion score on only 41.3% of eligible updates in one minute?** Open [the minute table](minute-totals.csv) and find trial 1, channel 4, minute 11. From 10:00 up to 11:00, the first WASM run had 121 eligible updates and showed a score on 50. All 50 scores were new. The 95th percentile of the gap between video samples was 880.6 ms. The model loses its motion history when a gap exceeds 550 ms. [See that minute in the demo](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&repeat=1&metric=coverage&minute=11&lang=en#long).

The 385,193 rows record updates submitted to the browser display in a single foreground tab on one Mac. Repeated playback produced many observations of the same clips. These counts cannot establish fall detection accuracy, the number of people or events, or capacity on another device. The eight channel swaps were a follow-up experiment and have a separate report.

| Directory | Design | Runs | Updates |
|---|---|---:|---:|
| `regression/` | 75 s scheduling checks | 10 | 4,142 |
| `matrix/` | 75 s comparisons across layouts, schedules and backends | 48 | 93,188 |
| `soak/` | 30 min with adaptive scheduling | 4 | 268,187 |
| `crossover/` | 75 s with the two pose feeds exchanging slots | 8 | 19,676 |

## Reproduce both reports offline

From the repository root or the unpacked ZIP folder, use Python 3.10 or newer. The standard library is enough. The command reads the original recordings and runs the aggregation code without a browser, a model, a camera or a network connection.

~~~sh
python3 -B research/verify_browser_timing.py
~~~

The [verifier](../../research/verify_browser_timing.py) checks each compressed file against the SHA-256 already recorded in the [62-run report](../../outputs/cadence.json) or the [eight-run report](../../outputs/crossover.json). It checks the trial order and analysis code, then recomputes all trial metrics with the [original aggregation functions](../../research/summarize_cadence.py). It requires byte equality for both reports and the three tables below. Add `--export reproduced` to write the results to a new folder. A mismatch returns a nonzero exit code.

In a full Git clone, add `--git-sources` to check 35 and 36 files against the two measured commits. The ZIP retains their hashes and omits the source videos. For a new inference run on your own device, follow the protocol above. Timings will vary.

## Read the data

- [File index](trace-index.csv) lists 70 paths relative to this directory, with trial settings, byte counts and SHA-256 values. The key is `suite` plus `trial`. Each folder has a `manifest.json` with the measured revision, source hashes and ordered jobs. Each `NN.json.gz` contains one JSON object. Pair each value in a row of `rows` with the name at the same position in `fields`.
- [Channel table](all-channels.csv) has 214 rows. `pass` repeats the whole 30-minute trial result on each of its four rows. A blank means the field does not apply. `loops` counts playback boundaries and `discarded` counts results discarded at a boundary.
- [Minute table](minute-totals.csv) has 480 rows across four 30-minute runs and four channels. Minutes start at 1. `p95_ms` uses consecutive media timestamps in the same loop and minute. The run-level percentile also includes pairs spanning two minutes. It cannot be recovered by averaging the minute percentiles.

| Trace fields | Meaning |
|---|---|
| `channel`, `media`, `loop` | Channel 1–4 and the video position in seconds. `loop` marks a new playback segment. |
| `captured`, `completed`, `received`, `shown`, `compute` | Milliseconds from the observation start for capture, worker completion, receipt and DOM/canvas update. `compute` is a duration in milliseconds. An in-flight capture may precede zero. `shown` does not measure a physical screen refresh. |
| `provider`, `policy`, `pressure`, `limited` | Execution backend, scheduling rule, scheduling pressure and whether optional work was curtailed. |
| `kind`, `eligible`, `held`, `sparse` | Channel state and flags for a usable pose, a held or lost track, and an input gap over 550 ms. Flags can coexist across people in a channel. |
| `fresh`, `reused`, `domScore`, `domLabel` | A new score exists, a previous score is present, the page shows a score, and its state label matches the recorded state. Count each update once. `visible / eligible` includes repeated scores. |

## Provenance and use

[48 software check groups](quality-checks.csv) passed on [the earlier build](https://github.com/aetherion-dt/aetherion-edge-vision/commit/d7dce01a31fbc17872ae56f83bc3cd102db5e613) on 15 December 2026, 06:23–06:27 UTC. `seconds` is the elapsed time at one-second resolution. The verifier checks the archived CSV hash. Running it does not repeat these tests. The 48 check groups are separate from the 48 timing comparisons.

The recordings include the Chrome version, a generic graphics adapter description where available, thermal state and clip aliases. They contain no video or audio, joint coordinates, track identifiers, personal names or access tokens. The project's code and original measurements are distributed under the [repository license](../../LICENSE). Third-party clips and model weights have [separate terms](https://github.com/aetherion-dt/aetherion-edge-vision/blob/browser-timing-v1/media/SOURCES.md) and are excluded from the data ZIP.

When citing these measurements, identify Aetherion Co., Ltd., *Aetherion Edge Vision, Browser timing data v1*, [browser-timing-v1](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1), the suite and the trial number.
