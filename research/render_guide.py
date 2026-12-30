"""Render the guide illustrations from committed measurements with Python 3.9+.

python3 research/render_guide.py
python3 research/render_guide.py --check
"""

from argparse import ArgumentParser
from pathlib import Path
from html import escape
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "docs/images/guide"
INK, MUTED, LINE, PAPER = "#10263c", "#486076", "#cfdee9", "#f2f7fb"
DEEP, PANEL, PALE = "#0b1c31", "#132d47", "#b8cde0"
GREEN, AMBER, TEAL, RUST = "#69efd7", "#ffbd66", "#05786c", "#aa4f13"


def load(stem):
    return json.loads((ROOT / "outputs" / (stem + ".json")).read_bytes())


class Figure:
    def __init__(self, height, title, desc, dark=False, width=1200):
        self.svg = [
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="name desc">',
            f'<title id="name">{escape(title)}</title><desc id="desc">{escape(desc)}</desc>',
            '<g font-family="system-ui, -apple-system, Segoe UI, Noto Sans CJK KR, Noto Sans CJK JP, sans-serif">',
        ]
        self.box(0, 0, width, height, DEEP if dark else PAPER, 24)
        self.title = title
        self.color = "#f6faff" if dark else INK

    def text(self, x, y, s, size=18, fill=None, weight=500, anchor="start"):
        self.svg.append(
            f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill or self.color}" text-anchor="{anchor}">{escape(str(s))}</text>'
        )

    def box(self, x, y, w, h, c, r=9):
        self.svg.append(
            f'<rect x="{x}" y="{y}" width="{w:g}" height="{h}" rx="{r}" fill="{c}"/>'
        )

    def line(self, d, stroke=LINE, width=2):
        self.svg.append(
            f'<path d="{d}" stroke="{stroke}" stroke-width="{width}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
        )

    def dot(self, x, y, r, c):
        self.svg.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>')

    def finish(self):
        result = "\n".join([*self.svg, "</g>", "</svg>", ""])
        ET.fromstring(result)
        return result


def pipeline(t):
    title = t(
        "Two models, one captured frame",
        "같은 프레임으로 두 모델 비교하기",
        "同じフレームで2つのモデルを比較",
    )
    desc = t(
        "In the browser, one decoded frame goes to two workers. The view updates after both return.",
        "브라우저에서 한 장면을 두 워커에 보내고 두 결과가 모두 도착하면 화면을 갱신합니다.",
        "ブラウザーで1枚の画像を2つのワーカーに渡し、両方の結果がそろってから表示を更新します。",
    )
    g = Figure(408, title, desc, True)
    g.text(38, 44, "AETHERION    /    EDGE VISION", 15, GREEN, 750)
    g.text(38, 92, title, 34, None, 740)
    g.text(
        1160,
        45,
        t("ON-DEVICE INFERENCE", "기기 내 실제 추론", "端末内での推論"),
        15,
        PALE,
        700,
        "end",
    )
    for j, color in enumerate((GREEN, AMBER)):
        y = 174 + j * 109
        g.line(f"M288 228 H322 V{y} H365 M356 {y - 7} l9 7 -9 7", color, 2.6)
        g.line(f"M670 {y} H712 V228 H745", color, 2.6)
        g.box(375, y - 43, 295, 86, PANEL, 13)
        g.box(375, y - 43, 6, 86, color, 3)
        g.text(398, y - 7, ("A    YOLO11n", "B    YOLO26n")[j], 23, color, 750)
        g.text(398, y + 22, "ONNX Runtime Web  /  WASM", 16, PALE)
    g.box(38, 134, 250, 188, PANEL, 15)
    for i, k in enumerate(("#375674", "#587b97", "#93b6cb")):
        g.box(65 + i * 8, 154 + i * 7, 92, 54, k, 6)
    g.box(81, 168, 92, 54, "#0a2035", 6)
    g.box(99, 181, 47, 22, GREEN, 3)
    g.box(102, 184, 41, 16, "#193950", 1)
    for i in range(7):
        g.box(189 + i * 10, 172, 5, 45, AMBER if i == 3 else "#4a6b83", 2)
    g.text(63, 263, t("Input", "프레임 선택", "フレームの選択"), 24, None, 730)
    g.text(
        63,
        293,
        t("Clip, file or camera", "샘플·파일·웹캠", "サンプル・動画・カメラ"),
        17,
        PALE,
    )
    g.box(745, 134, 415, 188, PANEL, 15)
    g.box(772, 153, 118, 75, "#061629", 9)
    g.line("M827 171 H788 V213 H827 M835 165 H877 V214 H835", GREEN, 3)
    g.line("M833 165 H877 V214 H833", AMBER, 3)
    g.line("M831 155 V226", "#f8fcff", 2)
    g.dot(831, 191, 6, "#f8fcff")
    g.text(
        915,
        180,
        t("Wait for both", "두 결과가 도착하면", "両方の結果を待つ"),
        19,
        PALE,
        600,
    )
    g.text(
        915,
        209,
        t("Same timestamp", "같은 시점에 표시", "同じ時点で表示"),
        20,
        None,
        700,
    )
    g.text(
        772,
        263,
        t("Inspect the split view", "경계선을 옮겨 비교", "境界線を動かして比較"),
        24,
        None,
        740,
    )
    g.text(
        772,
        293,
        t(
            "Boxes and time per worker",
            "검출 상자와 모델별 처리 시간",
            "検出枠とモデルごとの処理時間",
        ),
        17,
        PALE,
    )
    g.line("M38 350 H1160", "#304962", 1)
    g.dot(48, 378, 5, GREEN)
    g.text(
        67,
        384,
        t(
            "A replay reads stored predictions. Start both models to process frames on the device.",
            "사전 재생은 저장된 검출 결과를 읽습니다. 두 모델을 실행하면 기기에서 프레임을 처리합니다.",
            "再生時は保存済みの検出結果を読み込みます。両モデルを起動すると、端末でフレームを処理します。",
        ),
        18,
        PALE,
    )
    return g.finish()


def truck_data():
    raw = load("truck-reference")
    w, h = raw["size"]
    samples = load("home-compare")[raw["clip"]]["frames"]

    def iou(box, ref):
        _, _, l, u, r, d = box
        l, r, u, d = l * w, r * w, u * h, d * h
        x, y, a, b = ref
        both = max(0, min(a, r) - max(x, l)) * max(0, min(b, d) - max(y, u))
        return both / ((r - l) * (d - u) + (a - x) * (b - y) - both)

    frames = []
    for n, *gt in raw["boxes"]:
        pair = samples[n // raw["stride"]]
        values = [
            max(
                (
                    iou(row, gt)
                    for row in boxes
                    if row[0] == raw["class"] and row[1] >= raw["cutoff"]
                ),
                default=0,
            )
            for boxes in pair
        ]
        frames.append((n, values))
    return frames, raw


def disagreement(t):
    frames, raw = truck_data()
    cut = raw["iou"]
    title = t(
        "One truck at ten timestamps",
        "덤프트럭 한 대를 열 번 관찰한 결과",
        "1台のダンプトラックを10時点で比較",
    )
    dips = " · ".join(
        f"{n}" for n, values in frames if (values[0] >= cut) != (values[1] >= cut)
    )
    desc = (
        t(
            "The models disagreed on frames ",
            "판정이 갈린 프레임 ",
            "判定が分かれたフレーム ",
        )
        + dips
    )
    g = Figure(392, title, desc)
    g.text(36, 40, "01    /    T I P P E R     +     I o U", 15, TEAL, 750)
    g.text(36, 88, title, 34, INK, 740)
    g.box(954, 41, 210, 52, "#deeee9", 24)
    g.text(1059, 75, f"IoU ≥ {cut:.2f}", 24, TEAL, 750, "middle")
    g.text(38, 145, t("FRAME", "프레임", "フレーム"), 15, MUTED, 720)
    g.text(1118, 145, t("HITS", "적중", "一致"), 15, MUTED, 720, "middle")
    for j, (n, pair) in enumerate(frames):
        x = 201 + j * 86
        g.text(x + 40, 145, f"{n:03d}", 17, INK, 730, "middle")
        for i, v in enumerate(pair):
            y = 162 + 65 * i
            hit = v >= cut
            g.box(x, y, 80, 56, "#d4eee8" if hit else "#ffead5", 9)
            g.text(x + 40, y + 28, f"{v:.4f}", 17, TEAL if hit else RUST, 740, "middle")
            g.box(x + 10, y + 40, 60, 5, "#f8ffff", 2)
            g.box(x + 10, y + 40, 60 * v, 5, TEAL if hit else RUST, 2)
            g.line(f"M{x + 10 + 60 * cut} {y + 38} v9", INK, 1.3)
    for i, name in enumerate(["YOLO11n", "YOLO26n"]):
        y = 199 + 65 * i
        g.text(38, y, name, 24, INK, 720)
        count = sum(p[i] >= cut for _, p in frames)
        g.text(
            1118,
            y,
            f"{count}/{len(frames)}",
            23,
            TEAL if count == len(frames) else RUST,
            760,
            "middle",
        )
    g.line("M38 307 H1164", LINE, 1)
    g.dot(45, 336, 6, RUST)
    g.text(63, 343, desc, 20, INK, 660)
    edge = dict(frames)[112][1]
    g.text(1162, 343, f"F112    /    {edge:.4f} < {cut:.2f}", 20, RUST, 760, "end")
    g.text(
        38,
        372,
        t(
            "Highest overlap per truck candidate. Score ≥ 0.25. Each timestamp is 0.8 s apart.",
            "점수가 0.25 이상인 트럭 후보 중 겹침이 가장 큰 상자를 사용했습니다. 관찰 간격은 0.8초입니다.",
            "スコア0.25以上のトラック候補のうち、正解枠との重なりが最大のものを0.8秒ごとに評価しました。",
        ),
        16,
        MUTED,
    )
    return g.finish()


def costs(t):
    ref = load("detector-holdout")
    dev = load("detector-trial")
    small = ref["truth"][1]
    title = t(
        "What does higher recall cost?",
        "더 많이 찾을 때 오탐은 얼마나 늘어날까요?",
        "再現率を上げると誤検出はどれだけ増えるか",
    )
    desc = t(
        "Small people found and all-person false positives on the same 300 images. CPU measurements below use the separate development split.",
        "평가용 사진 300장에서 작게 찍힌 사람을 얼마나 잘 찾는지, 크기에 관계없이 오탐은 몇 건인지 비교했습니다. CPU 처리 시간은 기준 설정용 사진 300장으로 따로 측정했습니다.",
        "評価用300枚で小さく写った人物の再現率と全サイズの誤検出を比較。下段のCPU処理時間は調整用の別の300枚で測定しました。",
    )
    g = Figure(540, title, desc)
    g.text(
        36,
        42,
        t(
            "02    /    COCO VAL2017     •     300 HELD-OUT IMAGES",
            "02    /    COCO VAL2017     •     평가용 사진 300장",
            "02    /    COCO VAL2017     •     評価用画像300枚",
        ),
        16,
        TEAL,
        730,
    )
    g.text(36, 88, title, 34, INK, 740)
    g.box(36, 118, 1128, 250, "#ffffff", 15)
    for x, heading in [
        (56, t("MODEL", "모델", "モデル")),
        (306, t("SCORE", "점수", "スコア")),
        (435, t("SMALL-PERSON RECALL", "작게 찍힌 사람의 재현율", "小さく写った人物の再現率")),
        (840, t("FALSE POSITIVES · ALL SIZES", "오탐 건수 (모든 크기)", "誤検出数・全サイズ")),
    ]:
        g.text(x, 154, heading, 16, MUTED, 720)
    g.line("M56 170 H1144", LINE, 1)
    limits = [*ref["calibration"]["thresholds"], 0.35]
    for j, k in enumerate([0, 2, 1]):
        color = TEAL if k == 0 else RUST
        y = 210 + j * 63
        if j:
            g.line(f"M56 {y - 38} H1144", LINE, 1)
        g.box(56, y - 19, 6, 24, color, 2)
        g.text(74, y, dev["models"][int(k != 0)], 22, INK, 750)
        g.text(306, y, f"{limits[k]:.2f}", 21, MUTED, 650)
        _, fp, hits = ref["counts"][k]
        g.box(435, y - 13, 188, 13, "#e4edf4", 5)
        g.box(435, y - 13, 188 * hits / small, 13, color, 5)
        g.text(640, y, f"{hits / small:.1%}", 22, color, 790)
        g.text(725, y, f"{hits}/{small}", 16, MUTED, 610)
        g.box(840, y - 13, 221, 13, "#e4edf4", 5)
        g.box(840, y - 13, 221 * fp / 500, 13, color, 5)
        g.text(1138, y, str(fp), 24, color, 760, "end")
    g.text(435, 394, "0–100%", 14, MUTED)
    g.text(840, 394, "0–500", 14, MUTED)
    g.box(36, 416, 1128, 95, DEEP, 15)
    g.text(
        59,
        454,
        t("Separate CPU trial", "별도 CPU 실험", "別のCPU実験"),
        20,
        "#ffffff",
        700,
    )
    g.text(
        59,
        484,
        t("300 development images", "기준 설정용 사진 300장", "調整用画像300枚"),
        16,
        PALE,
    )
    for i, (name, latency) in enumerate(zip(dev["models"], dev["summary"]["latency"])):
        x = 418 + i * 368
        g.line(f"M{x - 24} 437 v54", "#35526e", 2)
        g.text(x, 454, name, 20, [GREEN, AMBER][i], 740)
        g.text(
            x,
            484,
            f"P50  {latency[0]:.2f} ms   /   P95  {latency[1]:.2f} ms",
            17,
            "#f0f7ff",
            600,
        )
    return g.finish()


def compression(t, number="03"):
    report = load("detector-stress")
    title = t(
        "After another JPEG pass", "JPEG로 한 번 더 압축한 결과", "JPEGで再圧縮した結果"
    )
    desc = t(
        "Both models lost detections. The calibrated transformer retained more correct small detections but had more false positives.",
        "사진을 압축하자 두 모델 모두 작게 찍힌 사람을 더 많이 놓쳤습니다. 압축한 사진에서는 점수 기준을 조정한 RT-DETRv4-S가 더 많이 찾았지만 오탐도 더 많았습니다.",
        "両モデルとも正しく検出できた件数が減少。調整後のトランスフォーマーは再圧縮後の正しい検出が多い一方、誤検出も多くなりました。",
    )
    g = Figure(492, title, desc, True)
    g.text(
        36,
        41,
        t(
            f"{number}    /    INPUT QUALITY     •     300 IMAGES",
            f"{number}    /    입력 화질    •    평가용 사진 300장",
            f"{number}    /    入力画質    •    評価用画像300枚",
        ),
        16,
        GREEN,
        730,
    )
    g.text(36, 87, title, 34, None, 730)
    rows = {r["key"]: r["cells"] for r in report["summary"]}
    for x, col, heading, cap in [
        (
            36,
            2,
            t(
                "Small people found / 697",
                "작게 찍힌 사람을 찾은 횟수 (697건 중)",
                "小さく写った人物697件のうち正しく検出",
            ),
            320,
        ),
        (
            612,
            1,
            t("False positives · all sizes", "오탐 건수 (모든 크기)", "誤検出数・全サイズ"),
            130,
        ),
    ]:
        g.box(x, 119, 552, 288, PANEL, 16)
        g.text(x + 28, 158, heading, 22, None, 720)
        g.text(x + 128, 385, t("Original", "원본", "元の画像"), 17, PALE, 640, "middle")
        g.text(x + 425, 385, "JPEG   /   Q30", 17, PALE, 640, "middle")
        for k, color in enumerate([GREEN, AMBER]):
            a, b = rows["original"][k]["counts"][col], rows["jpeg"][k]["counts"][col]
            start, end = (round(350 - 160 * v / cap, 2) for v in (a, b))
            d = -13 if a > b and a > rows["original"][1 - k]["counts"][col] else 13
            y2 = -13 if b > rows["jpeg"][1 - k]["counts"][col] else 13
            g.line(f"M{x + 128} {start} L{x + 425} {end}", color, 4)
            for at, yy, n, adjust, anchor in [
                (x + 128, start, a, d, "end"),
                (x + 425, end, b, y2, "start"),
            ]:
                if k:
                    g.box(at - 6, yy - 6, 12, 12, color, 1)
                else:
                    g.dot(at, yy, 7, color)
                g.text(
                    at + (-22 if anchor == "end" else 22),
                    yy + 7 + adjust,
                    n,
                    22,
                    color,
                    760,
                    anchor,
                )
    for i in [0, 1]:
        x = 55 + i * 265
        color = [GREEN, AMBER][i]
        if i:
            g.box(x - 6, 445, 12, 12, color, 1)
        else:
            g.dot(x, 451, 7, color)
        model, threshold = report["policies"][i]
        g.text(x + 17, 458, f"{model}   /   {threshold:.2f}", 18, color, 730)
    g.text(
        1164,
        458,
        t(
            "Same images, fixed cutoffs",
            "사진과 점수 기준은 동일합니다",
            "同じ画像でしきい値を固定",
        ),
        17,
        PALE,
        570,
        "end",
    )
    return g.finish()


def narrow_pipeline(t):
    title = t("One frame, two models", "하나의 프레임, 두 모델", "同じフレームで2モデルを比較")
    desc = t(
        "The browser gives two workers the same frame and waits for both.",
        "브라우저가 같은 프레임을 두 워커에 보내 두 결과를 기다립니다.",
        "同じフレームを2つのワーカーに渡し、両方の結果を待ちます。",
    )
    g = Figure(492, title, desc, True, 520)
    g.text(26, 39, title, 28, None, 760)
    g.box(24, 66, 472, 82, PANEL, 14)
    for i, fill in enumerate(("#46607c", "#80a1b9", "#13354c")):
        g.box(43 + 5*i, 79 + 6*i, 69, 44, fill, 6)
    g.line("M70 101 h34 v23 H70 z", GREEN, 2.5)
    g.text(149, 100, t("Select a frame", "비교할 장면 선택", "フレームを選択"), 24, None, 730)
    g.text(149, 128, t("Sample, local file or camera", "샘플·내 파일·웹캠", "サンプル・動画・カメラ"), 19, PALE)
    for j, color in enumerate((GREEN, AMBER)):
        x = 137 + 246 * j
        g.line(f"M260 148 V171 H{x} v22 m-7 -8 l7 8 7 -8", color, 3)
        g.box(x-113, 202, 226, 98, PANEL, 14)
        g.box(x-113, 202, 6, 98, color, 3)
        g.text(x, 241, ("A   YOLO11n", "B   YOLO26n")[j], 25, color, 760, "middle")
        g.text(x, 274, f"Worker {j+1}   /   WASM", 19, PALE, 600, "middle")
        g.line(f"M{x} 300 V324 H260", color, 3)
    g.line("M260 324 v23 m-7 -8 l7 8 7 -8", PALE, 3)
    g.box(24, 356, 472, 112, PANEL, 14)
    g.box(44, 378, 91, 68, DEEP, 7)
    g.line("M85 392 H55 V433 H85", GREEN, 3)
    g.line("M93 388 H124 V431 H93", AMBER, 3)
    g.line("M89 383 V441", "#ffffff", 2)
    g.dot(89, 412, 6, "#ffffff")
    g.text(154, 405, t("Wait for both results", "두 결과가 도착하면", "両方の結果がそろったら"), 24, None, 730)
    g.text(154, 435, t("Compare the split view", "경계선을 옮겨 비교", "境界線を動かして比較"), 21, PALE)
    return g.finish()


def narrow_frames(t):
    frames, raw = truck_data()
    cut = raw["iou"]
    title = t("One truck, ten frames", "트럭 한 대, 프레임 열 장", "1台を10フレームで比較")
    desc = t("Best IoU per model", "모델별 최대 IoU", "モデル別の最大IoU")
    g = Figure(684, title, desc, False, 520)
    g.text(24, 43, title, 27, INK, 760)
    g.text(24, 83, desc, 21, MUTED, 650)
    g.box(306, 55, 190, 39, "#deeee9", 18)
    g.text(401, 82, f"IoU ≥ {cut:.2f}", 22, TEAL, 770, "middle")
    g.text(70, 138, t("Frame", "프레임", "フレーム"), 19, MUTED, 660, "middle")
    g.line("M24 605 H496", LINE, 2)
    g.text(70, 651, t("Hits", "적중", "一致"), 20, MUTED, 700, "middle")
    for j, (n, pair) in enumerate(frames):
        y = 154 + 44*j
        split = (pair[0] >= cut) != (pair[1] >= cut)
        if split:
            g.box(23, y+4, 5, 29, RUST, 2)
        g.text(70, y+27, f"{n:03d}", 22, RUST if split else MUTED, 730, "middle")
        for i, value in enumerate(pair):
            x = 122 + i*190
            hit = value >= cut
            g.box(x, y, 183, 38, "#d4eee8" if hit else "#ffead5", 8)
            g.text(x+91, y+27, f"{value:.4f}", 23, TEAL if hit else RUST, 730, "middle")
    for i, name in enumerate(["YOLO11n", "YOLO26n"]):
        x = 213 + 190*i
        count = sum(p[i] >= cut for _, p in frames)
        g.text(x, 138, name, 23, INK, 740, "middle")
        g.text(x, 652, f"{count}/{len(frames)}", 27,
               TEAL if count == len(frames) else RUST, 770, "middle")
    return g.finish()


def narrow_compression(t):
    report = load("detector-stress")
    rows = {r["key"]: r["cells"] for r in report["summary"]}
    n, small = len(report["rows"]), report["truth"][1]
    title = t("JPEG recompression", "JPEG 재압축 전후", "JPEG再圧縮の前後")
    desc = t("Fixed thresholds", "점수 기준 고정", "しきい値は固定")
    g = Figure(629, title, desc, True, 520)
    g.text(26, 42, title, 27, None, 760)
    g.text(494, 42, t(f"{n} photos", f"사진 {n}장", f"写真{n}枚"), 20, PALE, 640, "end")
    for i, color in enumerate((GREEN, AMBER)):
        name, cut = report["policies"][i]
        x = (37, 247)[i]
        if i:
            g.box(x-6, 73, 12, 12, color, 1)
        else:
            g.dot(x, 79, 7, color)
        g.text(x+15, 86, f"{name} / {cut:.2f}", 19, color, 740)
    for j, (col, caption, cap) in enumerate([
        (2, t(f"Small people found / {small}", f"작게 찍힌 사람을 찾은 횟수 ({small}건 중)",
              f"小さく写る人物{small}件のうち正検出"), 320),
        (1, t("False positives, all sizes", "오탐 건수 (모든 크기)", "誤検出数・全サイズ"), 130),
    ]):
        top = 113 + 253*j
        g.box(22, top, 476, 237, PANEL, 14)
        g.text(43, top+37, caption, 22, None, 730)
        g.text(119, top+214, t("Original", "원본", "元の画像"), 20, PALE, 630, "middle")
        g.text(401, top+214, "JPEG Q30", 20, PALE, 630, "middle")
        for i, color in enumerate((GREEN, AMBER)):
            pts = []
            for k, key in enumerate(("original", "jpeg")):
                val = rows[key][i]["counts"][col]
                x = 119 + 282*k
                y = round(top + 202 - 148*val/cap, 1)
                pts.append((x, y))
                if i:
                    g.box(x-6, y-6, 12, 12, color, 1)
                else:
                    g.dot(x, y, 7, color)
                above = val > rows[key][1-i]["counts"][col]
                g.text(x+(18 if k else -18), y+(-3 if above else 18),
                       str(val), 24, color, 780, "start" if k else "end")
            g.line("M{} {} L{} {}".format(*pts[0], *pts[1]), color, 3.5)
    return g.finish()


def render():
    for i, suffix in enumerate(("", ".ko", ".ja")):

        def t(en, ko, ja):
            return (en, ko, ja)[i]

        for name, draw in [
            ("pipeline", pipeline),
            ("frames", disagreement),
            ("costs", costs),
            ("compression", compression),
            ("pipeline-narrow", narrow_pipeline),
            ("frames-narrow", narrow_frames),
            ("compression-narrow", narrow_compression),
        ]:
            yield DEST / (name + suffix + ".svg"), draw(t)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for p, svg in render():
        if args.check:
            if p.read_text() != svg:
                raise SystemExit("Stale figure: " + p.name)
        else:
            p.parent.mkdir(exist_ok=True, parents=True)
            p.write_text(svg)
        print(p.name)
