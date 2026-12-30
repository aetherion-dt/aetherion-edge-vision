"""Build localized, script-free pages for the clip and interval studies.

The print version uses the same document and links. Keep the source data
fixed until an editor has reviewed all prose, charts, titles and captions.
"""

import argparse
from html import escape
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOST = "https://vision.atrn.ai/"
GIT = "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/"
LOCALES = {"en": "", "ko": ".ko", "ja": ".ja"}
LANGS = ["English", "한국어", "日本語"]
DATE = "2026-12-15"
DOIS = ["10.17632/7w7fccy7ky.5", "10.5281/zenodo.12921216", "10.5281/zenodo.13354453"]


def data():
    actions, events = (json.loads((ROOT / "outputs" / (k + "-study.json")).read_bytes())
                       for k in ("action", "alert"))
    primary = actions["results"]["cauca"]
    row = primary["conditions"]["full"]
    interval = events["results"]["full"]["0.3"]
    pair = [row["methods"][k] for k in ("instant", "trend")]
    widths = events["retrospective"]["duration"]["full"]["tcn16"]
    tests = [
        actions["matchingInputs"] and events["matchingInputs"],
        actions["inputs"] == events["inputs"],
        primary["clips"] == 100,
        primary["bootstrap"]["intervalPP"] == [-13.0, 4.5],
        [p["focusRecall"] for p in pair] == [.77, .73],
        [p["correct"] for p in pair] == [77, 79],
        [[m["correct"] for m in p["metrics"]] for p in pair] == [[44, 7, 9, 6, 11], [41, 8, 7, 6, 17]],
        [row["vsInstant"]["trend"][k] for k in ["gained", "lost"]] == [9, 7],
        [primary["conditions"]["lower"]["methods"][k]["focusRecall"]
         for k in ("instant", "trend")] == [.325, .40],
        events["sources"] == dict(fall=61, daily=65, missing=2, joined=1, clipped=1),
        [(v["tp"], v["fp"]) for v in interval.values()] == [(34, 85), (34, 105), (35, 126), (0, 107)],
        [interval["trend"][k] for k in ["noAlarm", "lowOverlap", "dailyAlarms"]] == [7, 20, 55],
        [interval[k]["delayMS"]["nonnegativeMedian"] for k in ("instant", "trend")] == [700, 700],
        [events["results"]["lower"]["0.3"][k]["tp"] for k in ("instant", "trend")] == [4, 4],
        [widths[k] for k in ("medianMS", "referenceMedianMS", "inPositive", "shorterThanThirtyPercent")]
        == [600, 3600, 55, 48],
    ]
    if not all(tests):
        raise ValueError("Review brief against results at checks " + str([i for i, v in enumerate(tests) if not v]))
    return pair, interval


def page(lang):
    pair, alerts = data()
    index = list(LOCALES).index(lang)

    def t(*phrases):
        return phrases[index]

    suffix = LOCALES[lang]
    file = "fall-study" + suffix + ".html"
    base = "docs/research/Fall-Study-" + lang.upper()
    canonical = HOST + file
    org = "Aetherion Co., Ltd."
    title = t("Does motion help distinguish a fall?", "움직임까지 분석하면 낙상을 더 잘 알아볼까요?",
              "直前の動きで転倒を見分けやすくなるか")
    description = t(
        "Using the same poses, mean recall for four actions was 77% with current pose and 73% with recent motion. In a separate interval test, both matched 34 of 61 staged falls.",
        "같은 포즈로 네 행동을 비교한 평균 재현율은 순간 자세 77%, 시계열 변화 73%였습니다. 별도 구간 평가에서는 두 방식 모두 재연 낙상 61건 중 34건을 찾았습니다.",
        "同じ姿勢データで4動作を比べた平均再現率は、姿勢だけで77%、動きを加えると73%でした。別の区間評価ではどちらも再現した転倒61件中34件を検出しました。")
    date = t("15 December 2026", "2026년 12월 15일", "2026年12月15日")
    types = t("Research note", "연구 요약", "研究ノート")
    pdf_label = t("Download PDF", "PDF 내려받기", "PDFを保存")
    info = {
        "@context": "https://schema.org", "@type": "TechArticle", "headline": title,
        "inLanguage": lang, "description": description, "datePublished": DATE,
        "author": {"@type": "Organization", "name": org, "url": "https://atrn.ai/"},
        "isPartOf": {"@type": "SoftwareSourceCode", "name": "Aetherion Edge Vision",
                     "codeRepository": "https://github.com/aetherion-dt/aetherion-edge-vision"},
        "url": canonical, "mainEntityOfPage": canonical, "image": HOST + base + ".png",
        "encoding": {"@type": "MediaObject", "contentUrl": HOST + base + ".pdf",
                     "encodingFormat": "application/pdf"},
        "citation": ["https://doi.org/" + s for s in DOIS],
    }
    alternate = "".join(f'<link rel="alternate" hreflang="{k}" href="{HOST}fall-study{s}.html">\n'
                        for k, s in LOCALES.items())
    nav = "".join(
        f'<a lang="{k}" hreflang="{k}" href="fall-study{s}.html"'
        + (' aria-current="page"' if k == lang else '') + f'>{LANGS[i]}</a>'
        for i, (k, s) in enumerate(LOCALES.items()))
    instant = t("Current pose", "순간 자세", "その時点の姿勢")
    trend = t("Motion trend", "시계열 변화", "動きの傾向")
    names = [instant, trend, t("Torso tilt", "몸통 기울기", "上体の傾き"), "TCN 16"]
    classes = t(["Fall", "Sit down", "Kneel", "Pick up", "Walk or hop"],
                ["쓰러짐", "앉기", "무릎 꿇기", "물건 줍기", "걷기·뛰기"],
                ["転倒", "座る", "ひざまずく", "物を拾う", "歩く・跳ぶ"])
    eyebrow = t("Same poses, two decisions", "같은 포즈, 두 가지 판정", "同じ姿勢データで2つの判定")
    headline = t(
        "The classifier that used recent motion got one more sitting clip right, but missed three more falls and two more kneeling clips.",
        "움직임을 함께 보면 앉기는 더 잘 구분했습니다. 대신 쓰러짐과 무릎 꿇기를 더 많이 놓쳤습니다. 전체 영상에서 맞힌 개수만 보면 이 차이가 드러나지 않습니다.",
        "動きを加えると座る動作は見分けやすくなりましたが、転倒とひざまずく動作の見逃しが増えました。正解総数だけでは見えない違いです。")
    caption = t("Mean recall across four actions", "네 동작의 평균 재현율", "4動作の平均再現率")
    group = t("CAUCAFall v5 · 100 staged clips · 10 participants",
              "CAUCAFall v5 · 재연 영상 100편 · 참여자 10명",
              "CAUCAFall v5・再現動画100本・参加者10人")
    how = t(
        "We trained on eight people at a time and tested the remaining two, so everyone was tested once. Both methods used the same 5 Hz poses. The second also used up to 1.5 s of earlier motion. Both needed the full clip for the final decision.",
        "매번 8명으로 학습하고 나머지 2명으로 평가해 한 사람당 한 번씩 평가했습니다. 두 방법은 같은 5Hz 포즈를 사용했습니다. 시계열 방식은 직전 1.5초 이내의 변화도 봅니다. 두 방법 모두 최종 판정에는 영상 전체가 필요합니다.",
        "8人分で学習し、残り2人分で評価する手順を繰り返し、全員を1度ずつ評価しました。両手法とも同じ5Hzの姿勢を使い、一方には直前1.5秒以内の変化を加えました。どちらも最終判定には動画全体が必要です。")
    story = t(
        "Motion corrected nine clips and lost seven that the pose alone had classified correctly. Six extra correct walks or hops lifted the total from 77 to 79. These two actions form the separate “other” class.",
        "연속된 동작을 분석하자 아홉 편을 새로 맞혔지만, 한 장면의 자세만 봐도 맞혔던 일곱 편을 놓쳤습니다. 걷기·뛰기를 여섯 편 더 맞힌 덕분에 맞힌 영상은 77편에서 79편으로 늘었습니다. 두 동작은 ‘기타’로 따로 집계합니다.",
        "動きを加えると9本が新たに正解し、姿勢だけで正解した7本を見逃しました。歩行と跳躍で正解が6本増え、全体では77本から79本になりました。この2動作は「その他」として分けています。")
    scope = t(
        "Each of the first four actions has equal weight. Abstentions stay in the denominator. The difference was −4 percentage points. A 95% interval from resampling participants 5,000 times spanned −13 to +4.5 points. This sample gives no clear winner.",
        "앞의 네 동작에 같은 비중을 주고 보류도 분모에 넣었습니다. 평균 차이는 −4%p였습니다. 참여자를 5,000번 복원 추출한 95% 구간은 −13~+4.5%p입니다. 이 표본으로 어느 방식이 더 낫다고 단정하기 어렵습니다.",
        "最初の4動作を同じ重みで平均し、保留も分母に含めました。差は−4ポイントでした。参加者を5,000回復元抽出した95%区間は−13〜+4.5ポイントです。この標本から優劣は判断できません。")
    hide = t(
        "Hiding joints in the bottom 35% reduced mean recall to 32.5% and 40%. We removed coordinates after pose extraction. Real occlusion can change the extraction itself.",
        "화면 아래 35%에 있는 관절을 숨기자 평균 재현율은 각각 32.5%, 40%로 떨어졌습니다. 포즈를 추출한 뒤 좌표를 지웠습니다. 실제 가림은 포즈 추출 자체에도 영향을 줄 수 있습니다.",
        "画面下部35%の関節を隠すと平均再現率はそれぞれ32.5%、40%に下がりました。今回は抽出後の座標を除きました。実際の遮蔽では姿勢の推定自体も変わり得ます。")
    counts = []
    for i, label in enumerate(classes):
        cells = []
        for head in pair:
            row = head["metrics"][i]
            correct, size = row["correct"], row["support"]
            cells.append(f'<span class="cell"><i aria-hidden="true"><em style="width:{100*correct/size}%"></em></i>'
                         f'<b>{correct}<small> / {size}</small></b></span>')
        counts.append('<div class="bars"><span>' + label + '</span>' + ''.join(cells) + '</div>')
    chart = ''.join(counts)
    hero = "".join(f'<div><span>{names[i]}</span><b>{p["focusRecall"]:.0%}</b></div>'
                   for i, p in enumerate(pair))
    alerts_url = f"inputs.html?view=alerts&amp;lang={lang}"
    clips_url = f"inputs.html?view=actions&amp;lang={lang}"
    note = GIT + "docs/pose-actions" + suffix + ".md"
    follow = t("Compare clips", "동작별로 비교", "動作ごとに比較")
    view_alerts = t("Explore alerts", "알림 구간 비교", "アラートを比較")
    online = t("Read online", "웹에서 읽기", "ウェブで読む")
    page_label = t("Correct clips / all clips in each class", "동작별로 맞힌 영상 수 / 전체 영상 수", "動作別の正解数 / 動画数")
    details = t("What the total leaves out", "총점에서 보이지 않는 차이", "合計から見えない違い")
    bounds = t("What the difference means", "차이를 해석할 때", "差の読み方")
    mask_label = t("Hiding joints near the bottom", "하체 쪽 관절이 가려지면", "下部の関節を隠すと")
    subtitle = t("Did the alert arrive during the fall?", "실제로 넘어졌을 때 알림이 울렸을까요?",
                 "転倒の時間帯にアラートが出たか")
    subhead = t(
        "We replayed previously studied GMDCSA-24 recordings with v2.1 annotations. After excluding two clips without clear time bounds, we kept 61 staged falls and 65 everyday clips from three participants.",
        "앞서 사용한 GMDCSA-24 영상에 v2.1 시간 주석을 적용했습니다. 시각이 명확하지 않은 2편을 제외하고 참여자 3명의 재연 낙상 61편과 일상 동작 65편을 평가했습니다.",
        "過去に使用したGMDCSA-24の映像にv2.1の時刻情報を適用しました。区間を確定できない2本を除き、参加者3人の転倒の再現61本と日常動作65本を評価しました。")
    bar_title = t("Motion trend · 61 reference falls", "시계열 변화 · 낙상 61건의 결과", "動きの傾向・転倒61件の内訳")
    bucket = t(["Matched", "Too little overlap", "No alert"],
               ["구간 일치", "겹침 부족", "알림 없음"],
               ["一致", "重なり不足", "アラートなし"])
    report = alerts["trend"]
    band = ''.join(f'<div style="--part:{report[key]}"><b>{report[key]}</b>{bucket[i]}</div>'
                   for i, key in enumerate(("tp", "lowOverlap", "noAlarm")))
    col = t(["Method", "Matches", "Unmatched alerts", "Precision", "Recall", "Held samples"],
            ["판정 방식", "탐지", "남은 알림", "정밀도", "재현율", "표본 보류율"],
            ["手法", "一致", "不一致の通知", "適合率", "再現率", "保留率"])
    cells = "".join(f'<th scope="col">{k}</th>' for k in col)
    lines = ""
    for i, record in enumerate(alerts.values()):
        stats = [record["tp"], record["fp"], f'{record["precision"]:.1%}',
                 f'{record["recall"]:.1%}', f'{record["holdRate"]:.1%}']
        lines += (f'<tr><th scope="row">{names[i]}</th>'
                  + "".join(f'<td data-field="{k}">{v}</td>' for k, v in zip(col[1:], stats))
                  + "</tr>")
    threshold = t(
        "At each 200 ms step we used only current and earlier poses. We joined alert gaps up to 300 ms. A match needs at least 30% overlap in time, measured as intersection divided by union. Each fall can match one alert. Extra or misaligned alerts remain in the count.",
        "200ms마다 현재와 과거의 자세로만 판정하고 간격이 300ms 이하인 알림을 합쳤습니다. 공통 구간 길이를 합집합 길이로 나눈 값이 0.3 이상일 때 낙상 한 건에 알림 한 건을 연결했습니다. 남은 알림과 시간대가 어긋난 알림도 집계했습니다.",
        "200ミリ秒ごとに現在と過去の姿勢だけで判定し、間隔が300ミリ秒以下のアラートを結合しました。共通部分を和集合の長さで割った値が0.3以上のとき、転倒1件にアラート1件を対応付けました。余分な通知や時間がずれた通知も数えました。")
    table_title = t("Unmasked poses at 5 Hz · temporal IoU ≥ 0.3", "추가 가림 없음 · 5Hz · 시간 IoU ≥ 0.3",
                    "マスクなし・5Hz・時間IoU ≥ 0.3")
    alert_title = t("20 more unmatched alerts", "재현율은 같아도 남은 알림은 20건 더 많았습니다",
                    "再現率は同じ、余分な通知は20件増")
    alert_note = t(
        "For the motion method, 55 of 105 unmatched alerts came from everyday clips. After removing early alerts, both methods had an estimated median delay of 0.7 s among matches. We used nominal video time. A lower 35% joint mask left each method with only 4 matches.",
        "시계열 방식에서 일치하지 않은 알림 105건 중 55건은 일상 동작에서 나왔습니다. 두 방식 모두 조기 알림을 뺀 탐지 지연 중앙값은 0.7초였습니다. 영상 표본 시각으로 추정한 값입니다. 하단 35% 관절을 숨기면 두 방식 모두 4건만 탐지했습니다.",
        "動きを見る手法の不一致105件のうち55件は日常動作で発生しました。早期分を除く遅れの中央値は両手法とも0.7秒で、標本の時刻からの推定です。下部35%の関節を隠すと、どちらも検出は4件に減りました。")
    pulse_title = t("Why no TCN matches?", "TCN의 알림은 왜 실제 낙상과 한 건도 맞지 않았을까요?", "TCNの一致が0件だった理由")
    pulse_note = t(
        "TCN 16 learned from a separate GMDCSA participant. It produced short alerts. A later check found that 48 of 55 alerts in fall clips were too short to meet the 30% rule even if fully inside the fall. Labels may include time lying down.",
        "TCN 16은 GMDCSA의 다른 참여자 자료로 학습했습니다. 사후에 길이를 보니 낙상 영상의 알림 55건 중 48건은 정답 구간 안에 들어가도 30%에 못 미칠 만큼 짧았습니다. 주석은 쓰러진 뒤 누운 시간도 포함할 수 있습니다.",
        "TCN 16はGMDCSAの別の参加者で学習しました。後から長さを調べると、転倒動画のアラート55件中48件は区間内に収まっても30%に届かない短さでした。注釈は倒れた後の時間も含み得ます。")
    caution = t(
        "Exploratory replay on previously viewed recordings. Two participants shared a room. These data cannot establish field reliability, medical performance or false alerts per hour.",
        "이전에 본 영상을 재사용한 탐색 연구입니다. 참여자 두 명이 같은 방에서 촬영했습니다. 이 자료만으로 현장 신뢰성, 의료 성능이나 시간당 오경보 수를 판단할 수 없습니다.",
        "過去に見た映像を再利用した探索研究です。参加者のうち2人は同じ部屋で撮影しました。現場での信頼性や医療上の性能、1時間あたりの誤報数は判断できません。")
    sources = t("Methods and sources", "실험 방법과 출처", "手法と出典")
    clips_json = t("Clip counts", "영상 단위 집계", "動画の集計")
    events_json = t("Alert counts", "알림 집계", "通知の集計")
    credit = t("Data by Eraso et al. and Alam et al.", "데이터 제공 Eraso 외, Alam 외", "データ提供 Eraso ほか、Alam ほか")
    def foot(i, left, right):
        return (f'<footer><div>{left}</div><div>{right}</div><span>{i} / 2</span></footer>')
    a1 = f'<a href="{clips_url}">{follow} ↗</a>'
    a2 = f'<a href="{alerts_url}">{view_alerts} ↗</a>'
    a3 = f'<a href="{file}">{online} ↗</a>'
    a4 = f'<a href="{note}">{sources} ↗</a>'
    brand = f'<a class="name" href="./?lang={lang}"><span aria-hidden="true"></span>Aetherion Edge Vision</a>'
    return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)} · Aetherion Edge Vision</title>
    <script defer src="visits.js"></script>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{canonical}">
{alternate}<link rel="alternate" hreflang="x-default" href="{HOST}fall-study.html">
<link rel="alternate" type="application/pdf" href="{base}.pdf">
<meta property="og:type" content="article">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{HOST}{base}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{title} {caption} · 77% / 73%">
<meta property="og:url" content="{canonical}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="stylesheet" href="fall-study.css">
<script type="application/ld+json">{json.dumps(info, ensure_ascii=False, indent=2)}</script>
</head>
<body>
<nav aria-label="{t('Language and PDF', '언어와 PDF', '言語とPDF')}">{brand}<div>{nav}</div><a class="pdf" href="{base}.pdf">{pdf_label} ↓</a></nav>
<main>
<article class="sheet">
<header>{brand}<span>{types} <i>01</i></span></header>
<div class="intro">
<div class="overline">{eyebrow}<time datetime="{DATE}">{date}</time></div>
<h1>{title}</h1>
<p class="lead">{headline}</p>
<div class="hero">
<div class="caption"><strong>{caption}</strong><span>{group}</span></div><div class="score">{hero}</div>
</div>
</div>
<p>{how}</p>
<figure><figcaption>{page_label}</figcaption>
<div class="bars legend"><span></span><b>{instant}</b><b>{trend}</b></div>{chart}</figure>
<div class="notes"><section><h2>{details}</h2><p>{story}</p></section>
<section><h2>{bounds}</h2><p>{scope}</p></section></div>
<aside><b>{mask_label}</b> {hide}</aside>
{foot(1, a1, a3)}
</article>
<article class="sheet" id="intervals">
<header>{brand}<span>{types} <i>02</i></span></header>
<div class="overline">GMDCSA-24 v2.1<span>{date}</span></div>
<h2 class="title">{subtitle}</h2>
<p class="lead">{subhead}</p>
<figure class="band"><figcaption>{bar_title}</figcaption><div class="stack" style="--ratio:{report['tp']}fr {report['lowOverlap']}fr {report['noAlarm']}fr">{band}</div></figure>
<p>{threshold}</p>
<table><caption>{table_title}</caption><thead><tr>{cells}</tr></thead><tbody>{lines}</tbody></table>
<div class="notes"><section><h3>{alert_title}</h3><p>{alert_note}</p></section>
<section><h3>{pulse_title}</h3><p>{pulse_note}</p></section></div>
<aside>{caution}</aside>
<div class="source"><p>{credit} · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
<p><a href="https://doi.org/{DOIS[0]}">CAUCAFall v5</a> · <a href="https://doi.org/{DOIS[1]}">GMDCSA-24 v2.0</a> · <a href="https://doi.org/{DOIS[2]}">v2.1</a> · <a href="outputs/action-study.json">{clips_json}</a> · <a href="outputs/alert-study.json">{events_json}</a></p></div>
{foot(2, a2, a4)}
</article>
</main>
</body>
</html>
'''


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    for lang, suffix in LOCALES.items():
        dest = ROOT / ("fall-study" + suffix + ".html")
        html = page(lang)
        if args.check:
            if html != dest.read_text(encoding="utf-8"):
                raise SystemExit(f"Stale copy in {dest.name}")
        else:
            dest.write_text(html, encoding="utf-8")
