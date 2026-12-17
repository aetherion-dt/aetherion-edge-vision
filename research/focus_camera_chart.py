"""Draw the camera clear-time ranges from the validated traces."""
import argparse
from html import escape
from xml.etree import ElementTree as ET

if __package__:
    from . import verify_focus_camera as camera
else:
    import verify_focus_camera as camera


def chart(data, lang):
    def t(en, ko, ja):
        return (en, ko, ja)[("en", "ko", "ja").index(lang)]

    labels = {
        "stop": t("Track stopped", "영상 트랙 종료", "映像トラック停止"),
        "hidden": t("Hidden tab event", "탭 숨김 이벤트", "タブ非表示イベント"),
        "disabled": t("Track disabled", "트랙 비활성화", "トラック無効化"),
        "freeze": t("Page freeze event", "페이지 정지 이벤트", "ページ凍結イベント"),
        "stalled": t("No new frames", "새 프레임 없음", "フレームの途絶"),
    }
    title = t("When did the display clear?", "이전 영상과 판정은 언제 사라졌나요?", "映像と判定が消えるまでの時間")
    scope = t("Simulated camera   /   One computer   /   Six runs of 30 minutes",
              "모의 카메라   /   컴퓨터 1대   /   30분씩 6회",
              "模擬カメラ   /   パソコン1台   /   各30分を6回")
    mark = t("Range in ms", "소요 시간 범위 (ms)", "所要時間の範囲（ms）")
    limit = t("Test limit", "시험 기준", "試験の上限")
    note = t("Elapsed from the interruption. The camera can stall before the display clears.",
             "중단 시점부터 측정했습니다. 입력이 멎으면 표시를 지우기까지 시간이 걸립니다.",
             "中断した時点からの経過時間です。コマが届かなくなっても、表示はすぐには消えません。")
    values = {r["kind"]: r for r in data["interruptions"]}
    series = [values[k] for k in labels]
    lines = [
        '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="tt dd" '
        'width="1056" height="568" viewBox="0 0 1056 568">',
        '<title id="tt">' + escape(title) + '</title>',
        '<desc id="dd">' + escape(scope + ". " + ". ".join(
            f"{labels[r['kind']]} {r['clearMS']['min']} - {r['clearMS']['max']} ms" for r in series))
        + '</desc>',
        '<rect width="1056" height="568" fill="#eef5fc" rx="18"/>',
        '<g font-family="system-ui, sans-serif" font-variant-numeric="tabular-nums">',
    ]

    def text(x, y, value, size=19, weight=500, color="#17334a", align="start"):
        lines.append(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" '
                     f'fill="{color}" text-anchor="{align}">{escape(str(value))}</text>')

    def line(x, y, end, bottom, color, width=2):
        lines.append(f'<line x1="{x}" y1="{y}" x2="{end}" y2="{bottom}" '
                     f'stroke="{color}" stroke-width="{width}" stroke-linecap="round"/>')

    text(37, 44, scope, 19, 600, "#276253")
    text(36, 94, title, 34, 720)
    line(653, 133, 676, 133, "#147a6a", 8)
    text(690, 139, mark, 17)
    line(873, 124, 873, 142, "#ae4f07", 4)
    text(888, 139, limit, 17)
    left, width, denominator = 283, 526, 4500

    def loc(value):
        return round(left + width * value / denominator, 2)

    for stamp in (0, 1000, 2000, 3000, 4000, 4500):
        x = loc(stamp)
        text(x, 184, str(stamp), 16, 500, "#476075", "middle")
        line(x, 198, x, 463, "#ccdbe9", 1)
    text(37, 184, t("Signal", "중단 조건", "中断条件"), 17, 600, "#476075")
    text(237, 184, "n", 17, 600, "#476075", "middle")
    text(1015, 184, "ms", 17, 600, "#476075", "end")
    for i, row in enumerate(series):
        y = 217 + i * 57
        label = labels[row["kind"]]
        text(37, y + 7, label, 18, 640)
        text(237, y + 7, row["count"], 19, 500, "#476075", "middle")
        low = row["clearMS"]["min"]
        high = row["clearMS"]["max"]
        x = loc(row["clearLimitMS"])
        line(left, y, loc(denominator), y, "#c5d6e7", 4)
        line(x, y - 11, x, y + 11, "#ae4f07", 4)
        line(loc(low), y, loc(high), y, "#147a6a", 11)
        span = str(low) if low == high else f"{low} - {high}"
        text(1015, y + 7, span, 21, 700, "#075a51", "end")
    line(36, 490, 1019, 490, "#b7cadc", 1)
    text(37, 535, note, 18, 500, "#344f67")
    lines.extend(["</g>", "</svg>"])
    result = ("\n".join(lines) + "\n").encode()
    ET.fromstring(result)
    return result


def draw(write=False):
    data = camera.verify()
    for lang, suffix in [("en", ""), ("ko", ".ko"), ("ja", ".ja")]:
        raw = chart(data, lang)
        file = camera.ROOT / "docs/images/focus" / ("recovery" + suffix + ".svg")
        if write:
            with file.open("xb") as out:
                out.write(raw)
        else:
            camera.require(file.read_bytes() == raw, "Camera chart changed")
    print("Three charts match the completed camera traces.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Create new files only")
    draw(parser.parse_args().write)
