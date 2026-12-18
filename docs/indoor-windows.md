[**English**](indoor-windows.md) · [한국어](indoor-windows.ko.md) · [日本語](indoor-windows.ja.md)

# What changes when every camera gets 175 seconds?

[Compare observation times](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&window=first35#inWindow) · [See all 30 pairs tie](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&rank=C&precision=cut#iwChart) · [Results](../outputs/indoor-windows.json)

> Research and teaching only. Do not use these results to make safety decisions or trigger alarms.

On 10 August, six fire experiments and five controls give us 30 pairs. **A model that saw only the length of each recording ranked the fire experiment higher in 28 pairs.** That raises a question about the recording schedule. We repeated the comparison using just the first 175 seconds of each session, the length of the shortest recording.

[![The first 175 seconds of R22 with a gap in the sensor record. The chart on the right compares four ways of scoring the same experiments.](images/indoor-windows/duration.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en#inWindow)

**Adding sensors made a bigger difference, even as both rankings got worse.** The camera score fell from 93.3% to 68.3%. With sensors it fell from 100.0% to 88.3%. The gap grew from 6.7 to 20.0 percentage points because the camera alone lost more ground.

## How to read a pair

We compare one fire experiment with one control recorded on the same day. Give one point if the fire experiment ranks higher, half for a tie and zero if the control ranks higher. We average the two daily percentages with equal weight. Each triplet below reads **fire higher / tied / control higher**.

| Input and observation time | 4 Aug | 10 Aug | Mean of daily scores |
| --- | ---: | ---: | ---: |
| Camera · full | 4 / 0 / 0 | 26 / 0 / 4 | 93.3% |
| Sensors · full | 4 / 0 / 0 | 30 / 0 / 0 | 100.0% |
| Camera + sensors · full | 4 / 0 / 0 | 30 / 0 / 0 | 100.0% |
| Duration only · full | 4 / 0 / 0 | 28 / 0 / 2 | 96.7% |
| Camera · first 175 s | 4 / 0 / 0 | 10 / 2 / 18 | 68.3% |
| Sensors · first 175 s | 4 / 0 / 0 | 22 / 0 / 8 | 86.7% |
| Camera + sensors · first 175 s | 4 / 0 / 0 | 23 / 0 / 7 | 88.3% |
| Duration only · first 175 s | 0 / 4 / 0 | 0 / 30 / 0 | 50.0% |

- On 4 August, the same fire experiment appears in all four pairs. These four comparisons count as much as the 30 on 10 August. The 34 pairs share recordings and cannot be treated as independent events.
- **Ranking and flagging answer different questions.** With both inputs and the first 175 seconds, a cutoff of zero flagged 19 of the 24 fire experiments and none of the nine controls across all five days. It left out four wood burns and one heptane trial with an obstructed view. The session log cannot tell us whether flames were visible in the chosen interval.
- When all durations are equal, every pair ties on duration alone. A score of 50% here means this input cannot separate any pair.

## A better average with less information

[Set camera scores below 0.25 to zero.](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&rank=C&precision=cut#iwChart) In the first 175 seconds, both camera features now equal zero for all 11 sessions on 10 August. Each feature is a 95th percentile, so a short spike can vanish from the summary.

<img src="images/indoor-windows/phone.jpg" width="316" alt="The camera-only score reaches 75.0% across both dates even though all 30 pairs on 10 August tie">

- Originally, ten higher scores and two ties earned 11 points out of 30.
- Now all 30 pairs tie, earning 15 points. The four pairs on 4 August still earn four points. The two-day average rises from 68.3% to 75.0%.
- The change affects stored camera scores only. It says nothing about the numerical precision of the model weights or the right threshold for an alert. [Restore the original scores](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&rank=C#iwChart) and check all three counts.

## Why move the labels?

[Recompute in the browser](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&shuffle=1#iwControls) to try every way of assigning labels while keeping each day's totals fixed. Five assignments on 4 August and 462 on 10 August give 2,310 combinations, including the recorded one. Training never uses labels from the day under evaluation.

![Distribution of the difference after adding sensors for the first 175 seconds. In 275 assignments the difference was at least as large as observed.](images/indoor-windows/shuffle.jpg)

For the full recordings, 550 assignments produced a difference at least as large as the one observed after adding sensors. For the first 175 seconds, 275 did. Only eight assignments matched or beat the original duration-only ranking on the full recordings. This can happen when the schedule itself carries information about the labels. We have no basis for treating those labels as randomly assigned. These counts do not establish statistical significance or the probability of a fire.

## What stayed fixed?

We had already seen the [full-recording results](indoor.md) when we published the [follow-up plan](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f0444e402d5085d548532d6509e41090c5e63622/research/indoor-window-plan.json). This is an exploratory check on the same laboratory data. Testing individual events or a new site requires separate evidence.

- For each of 33 recordings we used the full timeline and three lengths at the start, middle and end of the paired observations. Each of the ten windows was tested with the original scores, with scores rounded to two decimals, and with values below 0.25 reset to zero. That gives 30 conditions.
- We used 60, 120 and 175 seconds. Each camera input summarizes one YOLO26s 928 score every five seconds, separately for flame and smoke. Each of six sensor inputs measures the gap between its 95th and 5th percentiles. The final 95 seconds of R22 lack sensor readings. Short windows stop before this gap. Full duration includes it. No missing readings were filled in.
- We held out a whole date at a time, refitting the class-balanced ridge model and its feature scaling on the remaining dates. The browser checks all 3,960 signed scores, covering 30 conditions, four inputs and 33 recordings. The label chart starts with a saved distribution. Run the calculation locally to check five distributions against the saved frequencies at every exact score, including ties.
- [Excluding the empty room](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=en&empty=0#iwChart) changes the pair counts only. Over the first 175 seconds the camera scores 65.6%. Sensors alone and sensors plus video both score 89.6%. Whether the combined input ranks above sensors alone depends on this single control.

## Reproduce the comparison

We checked with Python 3.12, NumPy 2.2.6, Node 25 and Chrome.

```sh
python3.12 -m venv work/indoor-windows
py=work/indoor-windows/bin/python
"$py" -m pip install numpy==2.2.6
"$py" -W error research/indoor_windows.py
node research/check-indoor-windows.cjs
"$py" -m unittest test_indoor_windows
python3 quickstart.py --no-open --port 8787
```

```sh
npm install --prefix work/window-browser --no-save --ignore-scripts playwright-core@1.66.0
export NODE_PATH="$PWD/work/window-browser/node_modules"
node research/check-window-demo.cjs http://127.0.0.1:8787/
node research/capture-indoor-windows.cjs http://127.0.0.1:8787/
```

The first two checks require no video or model weights. For the browser check, start the local server and run the browser commands in a second terminal. This statistical calculation is separate from [running detectors on a paused clip](indoor.md).

## Sources and permissions

Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang, Gang Wang. [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1), figshare, 2026-03-28 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

We aggregated scores and sensor readings over different intervals. The images on this page are Chrome captures of those summaries. The [code](../LICENSE) uses Apache-2.0. Retain the dataset attribution with the derived measurements. [Model weights](../research/plume-plan.json) have separate terms.
