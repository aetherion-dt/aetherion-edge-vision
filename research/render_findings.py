"""Build a script-free research brief in three languages using only local results."""

from argparse import ArgumentParser
from pathlib import Path
from html import escape
from html.parser import HTMLParser
import json

if __package__:
    from .render_guide import ROOT, load, compression
else:
    from render_guide import ROOT, load, compression

HOST = "https://vision.atrn.ai/"
GIT = "https://github.com/aetherion-dt/aetherion-edge-vision"
LOCALES = {"en": "", "ko": ".ko", "ja": ".ja"}
TITLE = "Aetherion Edge Vision"
PUBLISHED = "2026-12-15"


def values():
    raw = load("detector-holdout")
    stress = load("detector-stress")
    dev = load("detector-trial")
    if (
        raw["truth"] != [1353, 697]
        or len(raw["rows"]) != 300
        or len(dev["rows"]) != 300
        or raw["counts"] != [[829, 101, 284], [797, 112, 259], [993, 434, 406]]
        or raw["calibration"]["thresholds"] != [0.35, 0.51]
        or stress["summary"][2]["key"] != "jpeg"
        or [r["counts"] for r in stress["summary"][2]["cells"]]
        != [[622, 68, 145], [667, 80, 170], [854, 308, 290]]
        or stress["posthoc"]["paired"][2]["interaction"]["pp"] != 7.17
    ):
        raise ValueError("Review the editorial copy against the changed measurements")
    return raw, stress, dev


def browser_section(t, lang):
    """Keep the browser measurements separate from inference on the CPU runtime."""
    report = load("browser-inputs")
    shapes = load("browser-aspects")
    sample = shapes["groups"]["near169"]
    rows = report["summary"]
    if (
        [r["policy"] for r in rows] != shapes["policies"]
        or len(report["rows"]) != 300
        or report["truth"] != [1353, 697]
        or [(r["viewport"][2], r["source"][2]) for r in rows]
        != [(190, 283), (187, 256), (328, 410)]
        or len(report["runs"]) != 2
        or report["runs"][0] != report["runs"][1]
        or report["differentCountsOnRepeat"]
        or sample["photos"] != 8
        or sample["small"] != 15
        or [r["smallTP"] for r in sample["results"]] != [[5, 5], [5, 5], [7, 7]]
    ):
        raise ValueError("Review browser findings against the source data")
    narrow_gain = sum(
        group["results"][0]["smallTP"][1] - group["results"][0]["smallTP"][0]
        for group in (shapes["groups"]["portrait"], shapes["groups"]["standard"])
    )
    if narrow_gain != 91:
        raise ValueError("Review the aspect-ratio interpretation")

    title = t(
        "What changes when the browser resizes an image twice?",
        "브라우저에서 사진 크기를 두 번 바꾸면 어떻게 될까?",
        "ブラウザーで画像を二度リサイズするとどうなるか",
    )
    intro = t(
        "In a separate Chrome experiment, we reused the 300 evaluation photos. One path fits each photo into a 960 × 540 canvas before model preprocessing. The other resizes the decoded image directly for each model. We ran both paths twice with ONNX Runtime Web and WebAssembly. Per-image counts agreed across runs.",
        "같은 평가 사진 300장으로 Chrome에서 별도 실험을 했습니다. 한쪽은 사진을 960 × 540 화면에 맞춘 뒤 모델 입력 크기로 바꿨고, 다른 쪽은 원본에서 바로 변환했습니다. ONNX Runtime Web과 WebAssembly로 두 번 실행했을 때 각 사진의 집계값이 일치했습니다.",
        "同じ評価画像300枚を使い、Chromeで別の実験を行いました。いったん960 × 540の画面に収めてからモデルの入力サイズに変換する場合と、元画像から直接変換する場合を比べました。ONNX Runtime WebとWebAssemblyで2回実行し、画像ごとの集計値が一致することを確認しました。",
    )
    subtitle = t(
        "Correct detections out of 697 small person boxes",
        "작게 찍힌 사람을 찾은 횟수 (697건 중)",
        "小さく写る人物の正解枠697件のうち、検出できた件数",
    )
    count_names = (t("16:9 canvas", "16:9 화면", "16:9に調整"), t("Direct", "원본 입력", "直接入力"))
    false_pos = t("False positives, all sizes", "오탐 건수 (모든 크기)", "人物全体の誤検出")
    charts = []
    for i in (0, 2, 1):
        data = rows[i]
        bars = []
        for method, label in zip(["viewport", "source"], count_names):
            hits = data[method][2]
            bars.append(
                f'<div class="result-line {method}"><span>{label}</span>'
                f'<div class="track" aria-hidden="true"><i style="width:{100 * hits / 697:.4f}%"></i></div>'
                f'<b>{hits}</b></div>'
            )
        model, cutoff = data["policy"].split(" at ")
        charts.append(
            f'<div class="pair"><h4>{model} <span>{cutoff}</span></h4>'
            + "".join(bars)
            + f'<p>{false_pos}　<strong>{data["viewport"][1]} → {data["source"][1]}</strong></p></div>'
        )
    caveat = t(
        "Can we expect the same gain on widescreen video?",
        "16:9 영상에서도 같은 효과를 기대할 수 있을까?",
        "16:9の映像でも同じ効果が得られるか",
    )
    geometry = t(
        "With YOLO26s, direct input yielded 93 more correct small detections and 9 more false positives. Photos with a width-to-height ratio below 1.6 accounted for 91 of the 93 additional matches. Only eight photos were within 1% of 16:9. On those, YOLO26s matched 5 of 15 small boxes with either path.",
        "YOLO26s는 원본에서 바로 변환했을 때 적중이 93건, 오탐이 9건 늘었습니다. 늘어난 적중 93건 중 91건은 가로가 세로의 1.6배 미만인 사진에서 나왔습니다. 16:9와의 상대 차이가 1% 이내인 사진은 8장뿐이었습니다. 이 8장에서는 두 방식 모두 기준 상자 15개 중 5개를 찾았습니다.",
        "YOLO26sでは元画像から直接変換すると、正しく検出できた件数が93件、誤検出が9件増えました。正解数の増加分のうち91件は、横幅が高さの1.6倍未満の写真での増加です。16:9との相対差が1%以内の写真は8枚しかなく、この8枚ではどちらの入力方法でも正解枠15件のうち5件を検出しました。",
    )
    limits = t(
        "This small subset cannot establish a benefit on cameras. Scene content and resolution vary with image shape. Decoding, interpolation and runtimes also differ between the browser and the CPU experiment. Compare the two paths within Chrome.",
        "사진마다 해상도와 장면이 달라 화면 비율만의 영향이나 현장 카메라에서의 개선 폭은 알 수 없습니다. 앞의 CPU 실험과는 사진을 읽고 크기를 바꾸는 과정과 실행 환경이 다릅니다. 브라우저 안에서 두 입력 방식을 비교해 주세요.",
        "画像によって解像度や被写体も異なるため、縦横比だけの影響や実際のカメラでの改善幅は判断できません。前のCPU実験とは復号、補間、実行環境が異なります。ここではChrome内での入力方法の差を比べてください。",
    )
    links = [
        ("evidence.html?lang=" + lang + "#input-path", t("Compare input paths", "입력 방식 비교", "入力方法を比較")),
        ("evidence.html?lang=" + lang + "#frame-shape", t("Explore aspect ratios", "화면 비율별 비교", "縦横比別に見る")),
        ("outputs/browser-inputs.json", t("Image counts", "사진별 측정값", "画像別の集計") + " · JSON"),
        ("outputs/browser-aspects.json", t("Group counts", "비율별 측정값", "縦横比別の集計") + " · JSON"),
    ]
    actions = "".join(f'<a href="{u}">{label}</a>' for u, label in links)
    return f"""<section class="browser" id="browser">
<h2><span>03</span>{title}</h2>
<p>{intro}</p>
<div class="distribution"><h3>{subtitle}</h3>{"".join(charts)}</div>
<h3>{caveat}</h3><p>{geometry}</p><p class="small">{limits}</p>
<div class="explore">{actions}</div></section>"""


def compact_compression(t, stress):
    """Stack the two slope charts without shrinking their labels on phones."""
    records = {row["key"]: row["cells"] for row in stress["summary"]}
    models = stress["policies"][:2]
    original = t("Original", "원본", "元の画像")
    panels = []
    for index, limit, label in [
        (2, 320, t("Small people found out of 697", "작게 찍힌 사람을 찾은 횟수 (697건 중)", "小さな人物の検出数（全697件）")),
        (1, 130, t("False positives across all sizes", "오탐 건수 (모든 크기)", "全サイズの人物の誤検出数")),
    ]:
        labels = []
        series = []
        for j, (model, cutoff) in enumerate(models):
            start, end = (records[k][j]["counts"][index] for k in ("original", "jpeg"))
            labels.append(f"{model} ({cutoff:.2f}) {original} {start}, JPEG Q30 {end}")
            y1, y2 = (round(117 - 105 * v / limit, 1) for v in (start, end))
            marks = "".join(
                f'<rect x="{x - 5}" y="{y - 5}" width="10" height="10" rx="1"/>'
                if j else f'<circle cx="{x}" cy="{y}" r="5"/>'
                for x, y in ((59, y1), (237, y2))
            )
            # Separate close values by placing the higher label above its marker.
            offsets = [
                -3 if records[k][j]["counts"][index] > records[k][1-j]["counts"][index] else 15
                for k in ("original", "jpeg")
            ]
            series.append(
                f'<g class="line-{j}" fill="currentColor">'
                f'<path d="M59 {y1}L237 {y2}" stroke="currentColor" stroke-width="3"/>'
                f'{marks}<text x="46" y="{y1 + offsets[0]}" text-anchor="end">{start}</text>'
                f'<text x="250" y="{y2 + offsets[1]}">{end}</text></g>'
            )
        alt = escape(" · ".join(labels), quote=True)
        panels.append(
            f'<div><h3>{label}</h3><svg viewBox="0 0 296 138" role="img" aria-label="{alt}">'
            + "".join(series)
            + f'<g fill="#cbdded" font-size="14" font-weight="550" text-anchor="middle">'
            f'<text x="59" y="130">{original}</text><text x="237" y="130">JPEG Q30</text></g>'
            '</svg></div>'
        )
    symbols = ("●", "■")
    legend = "".join(
        f'<span class="line-{j}">{symbols[j]} {label} · {cutoff:.2f}</span>'
        for j, (label, cutoff) in enumerate(models)
    )
    return '<figure class="compact"><figcaption>' + legend + "</figcaption>" + "".join(panels) + "</figure>"


def render(lang):
    raw, stress, dev = values()

    def t(en, ko, ja):
        return {"en": en, "ko": ko, "ja": ja}[lang]

    suffix = LOCALES[lang]
    page = "findings" + suffix + ".html"
    url = HOST + page
    prefix = "docs/research/Edge-Vision-Study-" + lang.upper()
    pdf = prefix + ".pdf"
    card = prefix + ".png"
    browser = browser_section(t, lang)
    pdf_label = t("Download PDF", "PDF 내려받기", "PDFをダウンロード")
    demo_label = t("Compare the models", "데모에서 비교", "デモで比較")
    date = t("15 December 2026", "2026년 12월 15일", "2026年12月15日")
    landing = t("Read online", "온라인 연구 요약", "ウェブ版の研究概要")
    banner = t("Small person detection", "작게 찍힌 사람 검출", "小さく写る人物の検出")
    method_label = t("Methods and data", "실험 방법과 데이터", "実験方法とデータ")
    compare = "evidence.html?condition=jpeg&amp;lang=" + lang + "#quality"
    methods = GIT + "/blob/main/docs/detector-trial" + suffix + ".md"
    related = "".join(
        f'<link rel="alternate" hreflang="{code}" href="{HOST}findings{suf}.html">\n'
        for code, suf in LOCALES.items()
    )
    languages = "".join(
        '<a href="findings'
        + suf
        + '.html" lang="'
        + code
        + '" hreflang="'
        + code
        + '"'
        + (' aria-current="page"' if code == lang else "")
        + ">"
        + label
        + "</a>"
        for (code, suf), label in zip(LOCALES.items(), ["English", "한국어", "日本語"])
    )
    title = t(
        "Which detector finds more people after JPEG recompression?",
        "사진을 다시 압축하면 사람 검출 결과가 어떻게 바뀔까?",
        "JPEG再圧縮で人物の検出数はどう変わる？",
    )
    summary = t(
        "On 300 COCO images, YOLO26s correctly detected 25 more small figures than RT-DETRv4-S. After JPEG recompression, RT-DETRv4-S detected 25 more. We kept each model’s score cutoff fixed.",
        "COCO 사진 300장에서 작게 찍힌 사람을 찾았습니다. 모델별 점수 기준을 고정했을 때 원본에서는 YOLO26s의 적중 수가 25건 더 많았습니다. 같은 사진을 JPEG로 다시 압축하자 RT-DETRv4-S가 25건 앞섰습니다.",
        "COCOの評価用画像300枚でYOLO26sとRT-DETRv4-Sを比較しました。各モデルのしきい値を固定すると、小さく写った人物を正しく検出した件数は、元の画像ではYOLO26sが25件多く、JPEGで再圧縮した画像ではRT-DETRv4-Sが25件多くなりました。",
    )
    sources = [
        "outputs/detector-trial.json",
        "outputs/detector-holdout.json",
        "outputs/detector-stress.json",
    ]
    graph = {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        "url": url,
        "headline": title,
        "inLanguage": lang,
        "datePublished": PUBLISHED,
        "image": HOST + card,
        "encoding": {
            "@type": "MediaObject",
            "contentUrl": HOST + pdf,
            "encodingFormat": "application/pdf",
            "inLanguage": lang,
        },
        "description": summary,
        "author": {
            "@type": "Organization",
            "name": "Aetherion Co., Ltd.",
            "url": "https://atrn.ai/",
        },
        "about": ["Object detection", "RT-DETRv4-S", "YOLO26s", "COCO val2017"],
        "citation": [
            "https://arxiv.org/abs/2510.25257",
            "https://cocodataset.org/#termsofuse",
            methods,
        ],
        "isBasedOn": [HOST + src for src in sources + [
            "outputs/browser-inputs.json", "outputs/browser-aspects.json"
        ]],
        "mainEntityOfPage": url,
    }

    def table_cells(cells):
        return "".join(
            f'<td data-label="{escape(label)}">{escape(str(value))}</td>'
            for label, value in zip(headings[1:], cells)
        )

    def row(j):
        name, score = stress["policies"][j]
        tp, fp, found = raw["counts"][j]
        cells = [
            f"{score:.2f}",
            f"{found} / {raw['truth'][1]}",
            f"{found / raw['truth'][1]:.1%}",
            fp,
            f"{tp / (tp + fp):.1%}",
        ]
        return '<tr><th scope="row">' + name + "</th>" + table_cells(cells) + "</tr>"

    headings = [
        t("Detector", "모델", "モデル"),
        t("Score", "점수 기준", "しきい値"),
        t("Small boxes found", "작게 찍힌 사람을 찾은 횟수", "小さな枠の正解数"),
        t("Recall¹", "재현율¹", "再現率¹"),
        t("FP²", "오탐²", "誤検出²"),
        t("Precision²", "정밀도²", "適合率²"),
    ]
    th = "".join('<th scope="col">' + h + "</th>" for h in headings)
    body = "".join(row(j) for j in [0, 2, 1])
    hdr = t("Research note", "연구 노트", "リサーチノート")
    a = t(
        "Compare the two score policies",
        "점수 기준을 어떻게 정했나",
        "しきい値をどう決めたか",
    )
    b = t(
        "The same images after recompression",
        "같은 사진을 한 번 더 압축한 결과",
        "同じ画像で再圧縮の影響を調べる",
    )
    c = t(
        "How to read these results",
        "이 수치로 알 수 있는 범위",
        "結果を読むうえでの注意点",
    )
    p1 = t(
        "With a score cutoff of 0.35 on 300 development images, YOLO26s produced 113 false positives. We tried RT-DETRv4-S cutoffs in steps of 0.01 and locked the lowest value that met this limit, 0.51. We then evaluated both models on a separate set of 300 images.",
        "기준 설정용 사진 300장에서 YOLO26s의 점수 기준을 0.35로 두었을 때 오탐은 113건이었습니다. RT-DETRv4-S는 0.01 간격으로 점수를 바꿔 보며 오탐이 113건을 넘지 않는 가장 낮은 기준인 0.51을 골랐습니다. 이렇게 정한 기준으로 나머지 평가 사진 300장을 분석했습니다.",
        "調整用画像300枚でYOLO26sのしきい値を0.35にしたところ、誤検出は113件でした。RT-DETRv4-Sは0.01刻みで調べ、誤検出が113件以下になる最小のしきい値0.51に固定しました。その後、別の300枚で両モデルを評価しました。",
    )
    foot = t(
        "¹ Recall for 697 person boxes under 1,024 square pixels. ² False positives and precision cover all person sizes. We matched boxes one to one at IoU ≥ 0.50.",
        "¹ 재현율은 사진에서 사람을 표시한 영역이 1,024px² 미만인 697건을 기준으로 구했습니다. ² 오탐과 정밀도는 영역 크기에 관계없이 계산했습니다. 사람이 표시한 영역과 모델이 찾은 영역은 겹침 비율(IoU)이 0.50 이상일 때만 일대일로 연결했습니다.",
        "¹ 再現率は面積が1,024平方ピクセル未満の人物の正解枠697件が対象です。² 誤検出数と適合率は全サイズの人物を対象とします。IoUが0.50以上の枠を1対1で対応付けました。",
    )
    note = t(
        "At 0.35 for both models, RT-DETRv4-S recorded 122 more correct small detections and 333 more false positives than YOLO26s. Raising only its cutoff to 0.51 left it with 25 fewer correct small detections and 11 more false positives than YOLO26s.",
        "두 모델 모두 0.35로 설정하면 RT-DETRv4-S가 YOLO26s보다 적중이 122건 많고 오탐도 333건 많았습니다. RT-DETRv4-S의 기준만 0.51로 높이자 적중은 YOLO26s보다 25건 적고 오탐은 11건 많았습니다.",
        "両方とも0.35の場合、RT-DETRv4-Sは小さく写った人物を122件多く検出し、誤検出も333件多くなりました。0.51では正しい検出が25件少なく、誤検出が11件多くなりました。両モデルとも上限の113件を下回りましたが、誤検出数は一致しませんでした。",
    )
    p2 = t(
        "We decoded the same evaluation photos, encoded them once at JPEG quality 30, then decoded them again. Under the fixed score settings, both models missed more people. RT-DETRv4-S retained 170 correct small detections against 145 for YOLO26s. It also made 80 false detections against 68.",
        "평가용 사진을 JPEG 품질 30으로 다시 저장한 뒤 같은 조건에서 분석했습니다. 두 모델 모두 더 많은 사람을 놓쳤습니다. 작게 찍힌 사람을 정확히 검출한 횟수는 RT-DETRv4-S가 170건, YOLO26s가 145건이었습니다. 오탐은 각각 80건과 68건이었습니다.",
        "評価画像を一度読み込み、JPEG品質30で再圧縮してから復号しました。両モデルとも見逃しが増えました。正しく検出できたのはRT-DETRv4-Sで170件、YOLO26sで145件です。誤検出はそれぞれ80件と68件でした。",
    )
    p3 = t(
        "Recompression shifted the recall gap by 7.17 percentage points in favor of RT-DETRv4-S. Its 95% interval was +2.96 to +11.58 using 5,000 paired image bootstrap samples. We calculated that contrast after seeing the results. Intervals are exploratory and unadjusted for multiple comparisons.",
        "RT-DETRv4-S의 재현율에서 YOLO26s의 재현율을 뺀 값은 재압축 후 7.17%p 높아졌습니다. 사진별로 원본과 변형본을 묶어 5,000회 복원추출한 95% 구간은 +2.96~+11.58%p입니다. 결과를 확인한 뒤 추가로 계산한 탐색적 비교로, 다중 비교 보정은 하지 않았습니다.",
        "RT-DETRv4-Sの再現率からYOLO26sの再現率を引いた値は、再圧縮後に7.17ポイント上昇しました。元の画像と加工画像を組にして5,000回復元抽出した95%区間は+2.96〜+11.58ポイントです。結果を見てから追加で計算した探索的な比較で、多重比較の補正はしていません。",
    )
    limits = t(
        "Both sets come from COCO val2017. Each has 240 photos with small person boxes and 60 with no person annotations. IDs and file hashes do not overlap. Reusing the photos gives paired observations. It cannot tell us how a live camera, a video codec, or a fire or fall alert will perform.",
        "두 표본 모두 COCO val2017에서 골랐습니다. 각각 작게 찍힌 사람이 있는 사진 240장과 사람 주석이 없는 사진 60장으로 구성했고, ID와 파일 해시는 겹치지 않습니다. 원본과 재압축본은 같은 사진이므로 별개의 표본으로 세지 않았습니다. 현장 카메라, 영상 코덱, 화재·쓰러짐 경보의 성능은 따로 검증해야 합니다.",
        "どちらもCOCO val2017から抽出しました。それぞれ小さく写った人物を含む240枚と人物のアノテーションがない60枚で、画像IDとハッシュは重複していません。元の画像と加工画像を独立した標本には数えません。現場のカメラや動画コーデック、火災・転倒の警報への影響は別の検証が必要です。",
    )
    actions = [
        (
            compare,
            t("Explore the data", "조건별 비교", "入力条件を比較"),
        ),

        ("https://arxiv.org/abs/2510.25257", "RT-DETRv4 · ECCV 2026"),
        ("https://cocodataset.org/#termsofuse", "COCO val2017"),
        *list(
            zip(
                sources,
                [
                    t("Development", "기준 설정", "調整用"),
                    t("Evaluation", "평가", "評価用"),
                    t("Sensitivity", "화질", "画質"),
                ],
            )
        ),
    ]
    links = "".join(
        f'<a href="{u}">{s}{" · JSON" if u in sources else ""}</a>' for u, s in actions
    )
    label = t(
        "Measurements on original images", "원본 사진 측정 결과", "元の画像での測定結果"
    )
    chart = compression(t, number="02").strip()
    timingTitle = t(
        "CPU time on the separate development images",
        "기준 설정용 사진에서 잰 CPU 처리 시간",
        "調整用の画像で測ったCPU処理時間",
    )
    timingNote = t(
        "Three runs per image, four threads, preprocessing included. Browser timings are measured separately.",
        "각 사진을 스레드 4개로 3회씩 처리했습니다. 전처리를 포함한 시간이며 브라우저 속도는 별도 측정합니다.",
        "各画像を4スレッドで3回ずつ実行しました。前処理を含む測定値です。ブラウザーの速度は別途測定します。",
    )
    latency = "".join(
        f"<div><b>{model}</b><span>P50 {p50:.2f} ms　/　P95 {p95:.2f} ms</span></div>"
        for model, (p50, p95) in zip(dev["models"], dev["summary"]["latency"])
    )
    return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · {TITLE}</title>
    <script defer src="visits.js"></script>
<meta name="description" content="{escape(summary)}">
<meta name="author" content="Aetherion Co., Ltd.">
<meta property="og:type" content="article">
<meta property="og:site_name" content="{TITLE}">
<meta property="og:locale" content="{t('en_US', 'ko_KR', 'ja_JP')}">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(summary)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{HOST}{card}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{escape(summary)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="citation_title" content="{escape(title)}">
<meta name="citation_author" content="Aetherion Co., Ltd.">
<meta name="citation_publication_date" content="{PUBLISHED.replace('-', '/')}">
<meta name="citation_language" content="{lang}">
<meta name="citation_pdf_url" content="{HOST}{pdf}">
<link rel="alternate" type="application/pdf" href="{HOST}{pdf}" title="{pdf_label}">
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="canonical" href="{url}">
{related}<link rel="alternate" hreflang="x-default" href="{HOST}findings.html">
<link rel="stylesheet" href="findings.css">
<script type="application/ld+json">{json.dumps(graph, ensure_ascii=False, indent=2)}</script>
</head>
<body>
<header><a class="brand" href="./?lang={lang}">← {TITLE}</a><nav aria-label="{t("Language", "언어", "言語")}">{languages}</nav></header>
<main>
<div class="byline"><span>{hdr}　/　COCO val2017</span><time datetime="{PUBLISHED}">{date}</time></div>
<h1>{title}</h1>
<p class="lead">{summary}</p>
<div class="entry">
<a class="pdf" href="{pdf}" download>↓　{pdf_label}</a>
<a href="{compare}">{demo_label} ↗</a>
<a href="{methods}">{method_label} ↗</a>
</div>
<section><h2><span>01</span>{a}</h2>
<p>{p1}</p>
<div class="overflow" role="region" tabindex="0" aria-label="{label}">
<table><caption>{label}</caption><thead><tr>{th}</tr></thead><tbody>{body}</tbody></table></div>
<p class="small">{foot}</p>
<p>{note}</p>
<aside><strong>{timingTitle}</strong>{latency}<p class="small">{timingNote}</p></aside>
</section>
<section><h2><span>02</span>{b}</h2>
<p>{p2}</p>
{chart}
{compact_compression(t, stress)}
<p>{p3}</p>
<h3>{c}</h3>
<p class="small">{limits}</p>
<div class="actions">{links}</div></section>
{browser}
<div class="resources">
<strong>{TITLE}　/　{banner}</strong>
<a class="print-source" href="{page}">{landing}</a>
<a href="{methods}">{method_label}</a>
<a class="screen" href="{pdf}" download>{pdf_label} ↓</a>
</div>
</main>
<footer><a href="https://atrn.ai/">Aetherion Co., Ltd.</a><a href="{GIT}">GitHub ↗</a></footer>
</body>
</html>
'''



class PageMetadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.excluded = False

    def handle_starttag(self, tag, attrs):
        item = dict(attrs)
        if tag == "link" and "canonical" in (item.get("rel") or "").lower().split():
            self.canonical.append(item.get("href"))
        if tag == "meta" and (item.get("name") or "").lower() in ("robots", "googlebot"):
            self.excluded |= "noindex" in (item.get("content") or "").lower()


def sitemap(site):
    """List the existing entry routes and all self-canonical public pages exactly once."""
    routes = {"dispatch.html": "dispatch.html?clip=inspect", "index.html": "",
              "evidence.html": "evidence.html"}
    public = json.loads((ROOT / "public-files.json").read_bytes())
    if not set(routes).issubset(public):
        raise ValueError("Missing public entry route")
    urls = set()
    for filename in public:
        if not filename.endswith(".html"):
            continue
        meta = PageMetadata()
        meta.feed(site[filename] if filename in site else (ROOT / filename).read_text(encoding="utf-8"))
        meta.close()
        if meta.excluded:
            continue
        if filename in routes:
            urls.add(routes[filename])
        elif filename.endswith("/index.html") and meta.canonical == [HOST + filename.removesuffix("index.html")]:
            urls.add(filename.removesuffix("index.html"))
        elif meta.canonical == [HOST + filename]:
            urls.add(filename)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f'  <url><loc>{escape(HOST + p)}</loc></url>\n' for p in sorted(urls))
        + '</urlset>\n'
    )


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    site = {("findings" + suffix + ".html"): render(lang) for lang, suffix in LOCALES.items()}
    site["sitemap.xml"] = sitemap(site)
    for name, page in site.items():
        path = ROOT / name
        if args.check:
            if page != path.read_text():
                raise SystemExit(f"Stale brief {path.name}")
        else:
            path.write_text(page)
