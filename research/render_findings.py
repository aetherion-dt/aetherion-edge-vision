"""Build a script-free research brief in three languages using only local results."""

from argparse import ArgumentParser
from pathlib import Path
from html import escape
import json

from render_guide import ROOT, load, compression

HOST = "https://aetherion-dt.github.io/aetherion-edge-vision/"
GIT = "https://github.com/aetherion-dt/aetherion-edge-vision"
LOCALES = {"en": "", "ko": ".ko", "ja": ".ja"}
TITLE = "Aetherion Edge Vision"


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


def render(lang):
    raw, stress, dev = values()

    def t(en, ko, ja):
        return {"en": en, "ko": ko, "ja": ja}[lang]

    suffix = LOCALES[lang]
    page = "findings" + suffix + ".html"
    url = HOST + page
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
        "How does JPEG compression change which detector finds more people?",
        "JPEG 재압축 후에는 어느 모델이 사람을 더 많이 찾았을까?",
        "JPEGで再圧縮すると、どちらのモデルがより多くの人物を検出できるか",
    )
    summary = t(
        "We compared YOLO26s and RT-DETRv4-S on 300 COCO evaluation images. With fixed cutoffs, YOLO26s found 25 more people in small boxes on the originals. After an extra JPEG pass, RT-DETRv4-S found 25 more.",
        "YOLO26s와 RT-DETRv4-S를 COCO 평가용 사진 300장으로 비교했습니다. 각 모델의 점수 기준을 고정하니 원본에서는 YOLO26s가, JPEG로 한 번 더 압축한 사진에서는 RT-DETRv4-S가 작게 찍힌 사람을 25개씩 더 찾았습니다.",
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
        "isBasedOn": [HOST + src for src in sources],
        "mainEntityOfPage": url,
    }

    def table_cells(cells):
        return "".join("<td>" + escape(str(c)) + "</td>" for c in cells)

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
        t("Small hits", "작은 사람 적중", "小さい人物の正検出"),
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
        "점수 기준 0.35에서 YOLO26s는 기준 설정용 사진 300장에 오탐 113건을 냈습니다. RT-DETRv4-S는 0.01 간격으로 점수를 바꿔 보며 오탐이 113건을 넘지 않는 가장 낮은 기준인 0.51을 골랐습니다. 그 뒤 두 모델을 별도 사진 300장으로 평가했습니다.",
        "調整用画像300枚でYOLO26sのしきい値を0.35にしたところ、誤検出は113件でした。RT-DETRv4-Sは0.01刻みで調べ、誤検出が113件以下になる最小のしきい値0.51に固定しました。その後、別の300枚で両モデルを評価しました。",
    )
    foot = t(
        "¹ Recall for 697 person boxes under 1,024 square pixels. ² False positives and precision cover all person sizes. We matched boxes one to one at IoU ≥ 0.50.",
        "¹ 재현율은 면적이 1,024px² 미만인 사람 상자 697개 기준입니다. ² 오탐과 정밀도는 모든 크기의 사람 검출을 포함합니다. 정답과 예측은 IoU 0.50 이상에서 일대일로 연결했습니다.",
        "¹ 再現率は面積が1,024平方ピクセル未満の人物の正解枠697件が対象です。² 誤検出数と適合率は全サイズの人物を対象とします。IoUが0.50以上の枠を1対1で対応付けました。",
    )
    note = t(
        "At the common cutoff of 0.35 the transformer found 122 more small instances and made 333 more false detections. At 0.51 it found 25 fewer and made 11 more false detections. Both models stayed below the original cap of 113, with different error counts.",
        "같은 0.35에서 RT-DETRv4-S는 작게 찍힌 사람을 122개 더 찾았고 오탐도 333건 더 많았습니다. 0.51에서는 25개 덜 찾았고 오탐이 11건 더 많았습니다. 두 모델 모두 오탐 113건 이하였지만 오탐 수는 서로 달랐습니다.",
        "両方とも0.35の場合、RT-DETRv4-Sは小さく写った人物を122件多く検出し、誤検出も333件多くなりました。0.51では正しい検出が25件少なく、誤検出が11件多くなりました。両モデルとも上限の113件を下回りましたが、誤検出数は一致しませんでした。",
    )
    p2 = t(
        "We decoded the same evaluation photos, encoded them once at JPEG quality 30, then decoded them again. Under the fixed score settings, both models missed more people. RT-DETRv4-S retained 170 correct small detections against 145 for YOLO26s. It also made 80 false detections against 68.",
        "평가용 사진을 읽어 JPEG 품질 30으로 다시 압축한 뒤 해독했습니다. 두 모델 모두 더 많은 사람을 놓쳤습니다. RT-DETRv4-S는 170개, YOLO26s는 145개를 찾았습니다. 오탐은 각각 80건과 68건이었습니다.",
        "評価画像を一度読み込み、JPEG品質30で再圧縮してから復号しました。両モデルとも見逃しが増えました。正しく検出できたのはRT-DETRv4-Sで170件、YOLO26sで145件です。誤検出はそれぞれ80件と68件でした。",
    )
    p3 = t(
        "The recall gap shifted by +7.17 percentage points. Its 95% interval was +2.96 to +11.58 using 5,000 paired image bootstrap samples. We calculated that contrast after seeing the results. Intervals are exploratory and unadjusted for multiple comparisons.",
        "두 모델의 재현율 격차는 7.17%p 변했습니다. 사진별로 원본과 변형본을 묶어 5,000회 복원추출한 95% 구간은 +2.96~+11.58%p입니다. 결과를 확인한 뒤 추가로 계산한 탐색적 비교로, 다중 비교 보정은 하지 않았습니다.",
        "両モデルの再現率の差は7.17ポイント変化しました。元の画像と加工画像を組にして5,000回復元抽出した95%区間は+2.96〜+11.58ポイントです。結果を見てから追加で計算した探索的な比較で、多重比較の補正はしていません。",
    )
    limits = t(
        "Both sets come from COCO val2017. Each has 240 photos with small person boxes and 60 with no people. IDs and file hashes do not overlap. Reusing the photos gives paired observations. It cannot tell us how a live camera, a video codec, or a fire or fall alert will perform.",
        "두 표본 모두 COCO val2017에서 골랐습니다. 각각 작게 찍힌 사람이 있는 사진 240장과 사람이 없는 사진 60장이며 ID와 파일 해시는 겹치지 않습니다. 원본과 재압축한 사진은 같은 관측입니다. 현장 카메라, 영상 코덱, 화재·쓰러짐 경보의 성능은 따로 검증해야 합니다.",
        "どちらもCOCO val2017から抽出しました。それぞれ小さく写った人物を含む240枚と人物のいない60枚で、画像IDとハッシュは重複していません。元の画像と加工画像を独立した標本には数えません。現場のカメラや動画コーデック、火災・転倒の警報への影響は別の検証が必要です。",
    )
    actions = [
        (
            "evidence.html?condition=jpeg&amp;lang=" + lang + "#quality",
            t("Explore the data", "조건별 비교", "入力条件を比較"),
        ),
        (methods, t("Reproduce", "재현 절차", "再現手順")),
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
    chart = compression(t).strip()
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
        f"<div><b>{model}</b>　P50 {p50:.2f} ms　/　P95 {p95:.2f} ms</div>"
        for model, (p50, p95) in zip(dev["models"], dev["summary"]["latency"])
    )
    return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · {TITLE}</title>
<meta name="description" content="{summary}">
<link rel="icon" href="data:,">
<link rel="canonical" href="{url}">
{related}<link rel="alternate" hreflang="x-default" href="{HOST}findings.html">
<link rel="stylesheet" href="findings.css">
<script type="application/ld+json">{json.dumps(graph, ensure_ascii=False, indent=2)}</script>
</head>
<body>
<header><a class="brand" href="./?lang={lang}">← {TITLE}</a><nav aria-label="{t("Language", "언어", "言語")}">{languages}</nav></header>
<main>
<div class="tag">{hdr}　 /　 COCO val2017</div>
<h1>{title}</h1>
<p class="lead">{summary}</p>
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
<p>{p3}</p>
</section>
<section><h2><span>03</span>{c}</h2>
<p>{limits}</p>
<div class="actions">{links}</div></section>
</main>
<footer><a href="https://atrn.ai/">Aetherion Co., Ltd.</a><a href="{GIT}">GitHub ↗</a></footer>
</body>
</html>
'''


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for lang, suffix in LOCALES.items():
        path = ROOT / ("findings" + suffix + ".html")
        page = render(lang)
        if args.check:
            if page != path.read_text():
                raise SystemExit(f"Stale brief {path.name}")
        else:
            path.write_text(page)
