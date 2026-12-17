**English**　·　[한국어](annotation.ko.md)　·　[日本語](annotation.ja.md)

# Where would you mark the start of the event?

[**Try a scene without predictions ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=site)　·　[See the fire at 2.80 s](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=windsor&tick=56&reveal=1#anWorkspace)　·　[Compare hard-hat signals](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=paver&tick=8&reveal=1#anLesson)　·　[Field intake](../research/field-intake.md)

At 0.40 s in the road work clip, look at the worker on the right. One model draws a **17 × 17 pixel** box over a hard hat. The other gives no signal. Can you judge what the worker is wearing at the original size?

[![An actual Chrome view of a parking lot fire. Two crops show the same pixels and two different flame boxes. Marius Nilsen, CC BY 3.0.](images/annotation/scene.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=windsor&tick=56&reveal=1#anWorkspace)

## Try it in the browser

1. Select an excerpt and pause. Step with the arrows on the time slider. Set the start and end. The end includes the displayed frame. If an event is already underway at the first frame or continues past the last frame, tick the corresponding box.
2. Mark what is visible anywhere in the scene. Keep an interval open while any instance of that category remains visible. Different categories can overlap. Choose **Unclear** for an unreadable head or ambiguous smoke. A completely blocked event cannot be confirmed.
3. For an optional size estimate, switch on **Measure height** and drag vertically, or type a whole number at that frame. Zoom changes the display only. It saves a height and time, with no spatial coordinates.
4. Select **Add interval**, then compare beneath the list. If there was nothing to mark, record that explicitly. You can also explore the AI signals first. That view only describes the model outputs. Practice files cannot be submitted as field reviews.

[![Signals from two PPE models on the road work excerpt. Eight of 40 samples and zero of 40.](images/annotation/compare.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=paver&tick=8&reveal=1#anLesson)

## What is being counted?

Each cell counts samples with a signal over all scheduled samples in one **previously used** clip. A detector contributes the highest scoring eligible box per scene category if its score is at least 0.25. Scores are uncalibrated. The boxes can cover different objects. A hard-hat signal and an uncovered-head signal can coexist. A missing hard-hat signal says nothing about whether a head is uncovered.

| Clip | Category and methods, in order | Positive samples | Original and license |
|---|---|---|---|
| [Parking lot fire](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=windsor&reveal=1) | Flame · 640 / fire + smoke 320 | 37/40 · 38/40 | [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · CC BY 3.0 |
| [Parking lot](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=parking&reveal=1) | Vehicle · YOLO11n / YOLO26n | 30/30 · 30/30 | [Supercircuits](https://commons.wikimedia.org/wiki/File:BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm) · Public domain |
| [Road work](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=paver&reveal=1) | Hard hat · YOLO11n PPE / YOLO26s PPE | 8/40 · 0/40 | [Alexis Jazz](https://commons.wikimedia.org/wiki/File:Las_Vegas,_Nevada_-_Paving_the_road_with_asphalt,_Weiler_E2850B.webm) · CC BY 4.0 |
| [Track work](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=railcrew&reveal=1) | Hard hat · same pair | 2/40 · 0/40 | [ŠJů, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Bubene%C4%8D,_zast%C3%A1vka_Praha-Podbaba,_kolejov%C3%BD_je%C5%99%C3%A1b_EDK_750.webm) · CC BY 4.0 |
| [Warehouse](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=warehouse&reveal=1) | Smoke · fire + smoke 320 only | 40/40 | [Huangdan2060](https://commons.wikimedia.org/wiki/File:Smoke_from_a_warehouse_fire_in_Changsha,_Hunan,_China_2021060501.webm) · CC BY 3.0 |
| [Staged fall](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=forward&reveal=1) | Single pose / pose sequence | 17/33 · 17/33 | [Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo, Ibrahim A. Hameed](https://zenodo.org/records/12921216) · CC BY 4.0 |
| [Work crew](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=site&reveal=1) | Uncovered head · YOLO11n PPE / YOLO26s PPE | 11/27 · 1/27 | [Akum20](https://commons.wikimedia.org/wiki/File:Men_at_work_in_building_site.webm) · CC0 |
| [Road traffic](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=berlin&reveal=1) | Vehicle · YOLO11n / YOLO26n | 40/40 · 40/40 | [LarsMueller](https://commons.wikimedia.org/wiki/File:Berlin_Bundesautobahn_100_2026-03-25_mov03.webm) · CC0 |

The fall is staged. Both rules read the same [saved pose decisions](../outputs/alert-playback.json) on the original 5 Hz schedule. Gray hatching denotes an undecided sample or an uncertain mark. The period of descent can end while a pose signal is still active. Impact and time on the floor are optional separate fields.

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=en&clip=paver&tick=8&reveal=1#anWorkspace"><img src="images/annotation/phone.jpg" width="316" alt="Road work at 0.40 s, zoomed 4× in a phone-sized Chrome viewport. Alexis Jazz, CC BY 4.0."></a>

The public page downloads the selected excerpt, public thumbnails and [saved signals](../outputs/practice-signals.json). It does the matching locally. **No live inference runs on this page.** [Run a model locally in your browser](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=en&sample=bridge&at=9&slot=1). No preview of an original private recording is available on the practice site.

### Reading the comparison

The excerpt has 20 frames per second. Every fourth frame supplies one 200 ms observation, clipped at the end. Select the displayed sample time to inspect its exact frame. Between samples, dashed outlines can be up to 150 ms old. In the two crops both models see the same area. Changing the display magnification never reruns a detector.

- Keep raw samples on the bars. For matching, join signals separated by at most 300 ms. The time intersection divided by the time union must reach 0.30. Match one to one, maximizing the number of pairs first, then summed overlap.
- The median signed offset is signal start minus marked start in matched pairs. Negative values mean earlier signals. This measures clip time, excluding compute and delivery latency. No pair means no offset.
- Withhold the comparison for uncertain marks or an event continuing outside the clip in the selected category, or if the whole review was flagged. An unmarked category is left unscored unless an empty review was explicitly declared. These are practice comparisons against the viewer's marks. **Do not use them for safety decisions, real alerts or worker assessment.**

## Independent review of private recordings

Start with [a verified, frozen register](../research/field-intake.md). Use a dedicated private checkout at one fixed revision, with current Python and FFmpeg tools. Only authorized reviewers may access the **whole** recording. The form limits the view to the assigned interval, but it cannot restrict access to the file outside the form. Never send private data to the demo, an issue or a public repository.

In the example below, `example` is the study and `1` is the one-based register row. Set `REVIEWER_A` and `REVIEWER_B` to different randomly chosen 16-character lowercase hexadecimal codes for independent reviewers within this study. The custodian keeps the mapping private. Work on one ledger at a time.

```sh
python3 research/blind_review.py status example
python3 research/blind_review.py assign example 1 primary "$REVIEWER_A"
python3 research/blind_review.py assign example 1 second "$REVIEWER_B"
python3 research/blind_review.py status example
```

- Give each reviewer only the assigned HTML under `work/field/example/blind/forms/` and the verified original through the approved private channel. Open the HTML directly from disk. No server, model or peer answers are included. It checks the bytes in 8 MiB chunks, keeps the audio muted, and requires Web Crypto and video frame callbacks. An unsupported codec, clock or orientation needs a separate review. Preserve the original file.
- Follow the [policy](../research/annotation-policy.json). Use the source presentation clock in milliseconds. An interval includes its start and excludes its end. A height belongs to one frame inside the interval. For headgear measure the head, for an action the visible figure, otherwise the visible region. Leave an unreliable measurement empty.
- Save each JSON under `blind/returns/` with its issued name. Confirm the entire interval and independent review. The form stores no video or free text in the response. The custodian must still check permissions, blinding and actual reviewer independence.
- Check `status` for outstanding assignments. Every ambiguous case and the fixed sample in each stratum needs an independent second review. When the two answers differ, assign `resolution` to a third code and document the reason privately in `blind/notes/<ticket>.txt`. Preserve the original forms and both responses. Only the digest of the reason enters the assembled review.

```sh
python3 research/blind_review.py assemble example
python3 research/blind_review.py assemble example --install
python3 research/field_intake.py finalize example
python3 research/blind_review.py audit example
```

The first command is a dry run. Installation backs up and fills only a blank review. The final audit rebuilds the record from the ledger. A modified form, a mismatched file, repeated reviewers for one row, a practice response or an unresolved disagreement blocks completion. A final decision that remains uncertain cannot establish event-free time.

## Reproduce and test

Use Python 3.12 and FFmpeg with libx264. Install Node and `playwright-core` with a compatible system Chrome and WebKit for the browser checks. Run the second block in another terminal. The optional capture name creates a new folder under `work/`. Only public scenes without answers are captured.

```sh
python3 -m unittest test_annotation
node research/check-intervals.cjs
python3 quickstart.py --no-open --port 8787
```

```sh
node research/check-annotation.cjs http://127.0.0.1:8787/ annotation-shots
ENGINE=webkit node research/check-annotation.cjs http://127.0.0.1:8787/
```

For the optional CPU rerun, review the terms of the six weights first. We used NumPy 2.2.6, OpenCV 4.12.0 and ONNX Runtime 1.32.0. The first command downloads the pinned files. The generator itself runs offline and reuses the pose replay. Keep the destination new. Numeric output can change with the runtime or video decoder.

```sh
python3 - <<'PY'
from research.compare_data import download, CACHE
import json
from pathlib import Path
pins = json.loads(Path("browser-models.json").read_bytes())
for key in ["fire", "smoke", "vehicle", "newcar", "ppe", "newppe"]:
    url, digest = pins[key]
    download("https://huggingface.co/"+url, CACHE/(key+".onnx"), digest)
PY
python3 research/practice_signals.py work/practice-local.json
cmp work/practice-local.json outputs/practice-signals.json
```

On one Mac, Chrome 159 and WebKit 26.4 each passed 56 frame checks on a synthetic variable-rate chart, including cuts inside the first and last displayed frames. A separate check enumerated 7,921 interval combinations. These tests cover the software and timing. No independent field reviews were performed for this example.

## Credits and scope

The [excerpt manifest](../media/provenance.json) records source cuts, resizing, muting and transcoding. The images above are Chrome screenshots with zoom, boxes or timelines. The parking lot fire is by Marius Nilsen, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Road work is by Alexis Jazz, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the source credits with reused material. [CC0](https://creativecommons.org/publicdomain/zero/1.0/) and public-domain items are listed separately in the table.

[Project code · Apache-2.0](../LICENSE) · [Media and model terms](../media/SOURCES.md) · [Model pins](../browser-models.json) · [Generator](../research/practice_signals.py) · [Offline forms](../research/blind_review.py)

PPE and vehicle model cards list AGPL-3.0. The fire and smoke cards list MIT. Upstream training provenance and base model terms need separate checks. We distribute no detector weights in this update.
