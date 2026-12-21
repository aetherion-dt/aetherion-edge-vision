import { compareMinutes, reversals } from "./crossings-core.mjs";
const el = (id) => document.getElementById(id);
const text = (id, value) => (el(id).textContent = value);
const pick = (en, ko, ja) =>
  ({ en, ko, ja })[document.documentElement.lang] || en;
const signed = (n) => (n > 0 ? "+" + n : String(n));
const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Australia/Melbourne",
  hour: "2-digit",
  minute: "2-digit",
});
let counts,
  start,
  cases,
  masked = true;
function draw() {
  const i = Number(el("cursor").value);
  const clock = (k) => time.format(start + 60000 * k);
  const base = compareMinutes(counts, i),
    trial = compareMinutes(counts, i, masked);
  text(
    "clock",
    clock(i - 9) +
      " – " +
      clock(i) +
      " · " +
      pick("Melbourne", "멜버른", "メルボルン"),
  );
  text(
    "coverage",
    trial.valid + "/10 " + pick("minutes used", "분 반영", "分を使用"),
  );
  text("left", pick("Prior", "직전", "前半") + " · " + base.prior);
  text("right", pick("Last 5 min", "최근 5분", "後半") + " · " + base.recent);
  text("reference", signed(base.complete));
  text("biased", signed(trial.filled));
  text(
    "result",
    trial.complete === null
      ? pick("Hold", "보류", "保留")
      : signed(trial.complete),
  );
  const bars = counts.slice(i - 9, i + 1);
  const labels = [];
  el("plot").replaceChildren(
    ...bars.map((n, k) => {
      const bar = document.createElement("div"),
        label = document.createElement("span");
      if (k === 9 && masked) bar.className = "gap";
      label.textContent = n;
      labels.push(clock(i - 9 + k) + " " + n);
      bar.style.height = (80 * n) / Math.max(...bars, 1) + "%";
      bar.append(label);
      return bar;
    }),
  );
  el("plot").setAttribute("aria-label", labels.join(", "));
  el("cursor").setAttribute("aria-valuetext", clock(i));
  el("mask").setAttribute("aria-pressed", String(masked));
  text(
    "mask",
    masked
      ? pick("Restore minute", "1분 복원", "1分を戻す")
      : pick("Hide last minute", "마지막 1분 가리기", "最後の1分を隠す"),
  );
  text(
    "outcome",
    masked
      ? pick(
          "Simulated gap at " +
            clock(i) +
            ". Replacing " +
            counts[i] +
            " crossings with zero shifts the change from " +
            signed(base.complete) +
            " to " +
            signed(trial.filled) +
            ".",
          clock(i) +
            " 모의 결측 · 통행 " +
            counts[i] +
            "회를 0으로 채우면 증감이 " +
            signed(base.complete) +
            "회에서 " +
            signed(trial.filled) +
            "회로 바뀝니다.",
          clock(i) +
            "の模擬欠測。通過" +
            counts[i] +
            "回をゼロで埋めると、増減は" +
            signed(base.complete) +
            "回から" +
            signed(trial.filled) +
            "回に変わります。",
        )
      : pick(
          "All ten minutes are present. Both rules agree.",
          "10분 모두 관측되어 두 방식의 결과가 같습니다.",
          "10分間すべての観測値が揃い、両方の結果が一致します。",
        ),
  );
}
function render() {
  el("home").href = "./?lang=" + document.documentElement.lang;
  text(
    "record",
    "2026-12-21 · " + pick("Recorded counts", "실측 저장본", "実測記録"),
  );
  text(
    "question",
    pick(
      "Can one missing minute reverse the trend?",
      "1분이 빠지면 증가가 감소로 보일까요?",
      "1分の欠測で増加が減少に見える？",
    ),
  );
  text(
    "context",
    pick(
      "Compare two five-minute totals. The bars show measured crossings, including the striped minute hidden in the test.",
      "5분씩 두 구간을 비교합니다. 막대는 원래 통행 횟수이고 빗금은 실험에서 가린 1분입니다.",
      "5分ずつの合計を比較します。棒は実際の通過回数、斜線は実験で隠した1分です。",
    ),
  );
  text("minuteLabel", pick("Window end", "비교 종료 시각", "比較終了時刻"));
  text("observed", pick("Recorded Δ", "원본 증감", "実測の差"));
  text("fill", pick("Zero fill Δ", "0 대입", "ゼロ補完"));
  text("strict", pick("Full data only", "완전 관측만", "全件必須"));
  text("jump", pick("Next reversal →", "다음 역전 사례 →", "次の逆転例 →"));
  text(
    "method",
    pick("How we tested the gap", "실험 방법과 한계", "実験方法と限界"),
  );
  text(
    "explain",
    pick(
      "Sensor 3 counts passages in both directions, including repeat visits. This is a fixed aggregate, with no video, model inference or occupancy estimate. Do not use for safety decisions.",
      "3번 센서의 양방향 통행 횟수로 중복 통행을 포함합니다. 영상이나 모델 추론 없이 저장된 집계를 비교합니다. 재실 인원 추정이나 안전 판단에 사용하지 마세요.",
      "センサー3の双方向の通過回数で、再通過も含みます。映像やモデル推論を使わず、保存した集計値を比較します。在室人数の推定や安全判断には使用しないでください。",
    ),
  );
  text(
    "credit",
    pick(
      "Selected site 3, sorted combined minute counts by observation time. Missing data simulated locally.",
      "3번 지점의 분당 양방향 합계를 시각순으로 정렬했습니다. 결측은 브라우저에서 모의합니다.",
      "地点3の毎分の合計を時刻順に並べました。欠測はブラウザー上で再現します。",
    ),
  );
  if (!counts) return;
  text(
    "sweep",
    pick(
      "Hiding the final minute in each of 51 overlapping windows changed an increase to a decrease in " +
        cases.length +
        " windows with zero filling. These windows are not independent events.",
      "서로 겹치는 10분 구간 51개에서 각각 마지막 1분을 0으로 대체하자 " +
        cases.length +
        "개 구간에서 증가가 감소로 바뀌었습니다. 구간별 결과는 서로 독립된 사건이 아닙니다.",
      "重なり合う10分間の区間51件で最終の1分をゼロにすると、" +
        cases.length +
        "件で増加が減少に転じました。各区間は独立した事象ではありません。",
    ),
  );
  draw();
}
el("cursor").oninput = draw;
el("mask").onclick = () => {
  masked = !masked;
  draw();
};
el("jump").onclick = () => {
  el("cursor").value =
    cases.find((n) => n > Number(el("cursor").value)) ?? cases[0];
  masked = true;
  draw();
};
addEventListener("visionlanguage", render);
render();
try {
  const r = await fetch("outputs/crossings.json");
  if (!r.ok) throw Error();
  const data = await r.json();
  if (
    data.crossings.length !== 60 ||
    !data.crossings.every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    throw Error();
  start = Date.parse(data.start);
  cases = reversals(data.crossings);
  counts = data.crossings;
  render();
  el("experiment").hidden = false;
} catch {
  text(
    "error",
    pick(
      "Recording unavailable. Reload to retry.",
      "저장본을 불러오지 못했습니다. 새로고침해 주세요.",
      "記録を読み込めません。再読み込みしてください。",
    ),
  );
}
