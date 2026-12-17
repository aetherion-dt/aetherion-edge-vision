// Four measured half-hour sessions, indexed by display time. Read-only.
const WorkerMinutes = (() => {
  "use strict";
  const digest =
    "cc504734bfda088fd246b62ab48983b75002763f15f2f386b1500802a9e0e227";
  const json = "outputs/worker-endurance.json";
  const git =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
  const label = {
    jump: ["30-minute worker trials", "워커 30분 시험", "ワーカーの30分試験"],
    record: [
      "Recorded on one Mac",
      "Mac 한 대에서 사전 측정",
      "Mac 1台で計測済み",
    ],
    title: [
      "Can all four feeds keep up for 30 minutes?",
      "네 채널을 30분 내내 처리할 수 있을까요?",
      "4チャンネルを30分間、安定して処理できるか",
    ],
    lead: [
      "We ran the same clips four times. A second worker handles pose alone. To pass, a setup must meet all 16 checks in every minute of both runs.",
      "같은 영상 네 편을 함께 재생했습니다. 워커를 두 개 쓸 때는 하나가 자세 추론만 맡습니다. 각 구성으로 30분씩 두 번 실행해 매분 16개 조건을 모두 충족해야 통과합니다.",
      "同じ4本の映像を同時に再生しました。ワーカーが2つのときは一方が姿勢推定専用です。各構成で30分ずつ2回、毎分16項目すべてを満たすと合格です。",
    ],
    one: ["1 worker", "워커 1개", "ワーカー1つ"],
    two: ["2 workers", "워커 2개", "ワーカー2つ"],
    done: ["Sustained", "지속 기준 충족", "2回とも達成"],
    lost: ["Below target", "지속 기준 미달", "基準に届かず"],
    passMin: [
      "Minutes meeting all checks",
      "모든 조건을 충족한 분",
      "全項目を満たした分数",
    ],
    run: ["Run", "실행", "試験"],
    pair: ["Pair", "묶음", "第"],
    minutes: ["Minute", "경과 구간", "対象の分"],
    perMin: ["Minutes 1 to 30", "1~30분", "1〜30分目"],
    trend: ["Bar height", "막대 높이", "棒の高さ"],
    shown: ["Pose score shown", "자세 점수 표시율", "姿勢スコアの表示率"],
    fresh: ["New scores per minute", "분당 새 점수", "毎分の新規スコア数"],
    delay: [
      "Capture to update · P95",
      "입력부터 화면 갱신까지 · P95",
      "入力から画面更新まで · P95",
    ],
    update: ["Screen updates", "화면 갱신", "画面の更新回数"],
    mark: ["Minutes meeting all checks", "16개 조건 충족", "16項目すべて合格"],
    missing: ["One or more checks failed", "하나 이상 미달", "1項目以上が未達"],
    compare: [
      "Same minute in the other run",
      "같은 분의 다른 실행",
      "もう一方の試験の同じ分",
    ],
    pass: ["Met", "충족", "合格"],
    fail: ["Missed", "미달", "未達"],
    empty: ["Cannot compare", "비교 불가", "比較不可"],
    help: [
      "Select a minute to compare the two runs in its pair. Use the arrow keys to move between minutes or runs. Taller bars mean larger values.",
      "막대를 선택하면 같은 묶음의 두 실행을 비교할 수 있습니다. 좌우 키로 분을, 위아래 키로 실행을 바꿔 보세요. 막대가 높을수록 값이 큽니다.",
      "棒を選ぶと、同じ組の2回の試験を比較できます。左右のキーで分を、上下のキーで試験を切り替えられます。棒の高さは値の大きさを表します。",
    ],
    bound: ["Scale", "눈금", "目盛り"],
    cursor: ["Selected minute", "선택한 구간", "選択した区間"],
    next: [
      "Next miss for this setup",
      "이 구성의 다음 미달 구간",
      "同じ構成で次の未達へ",
    ],
    noMiss: ["No other misses", "다른 미달 구간 없음", "ほかの未達なし"],
    previous: ["Previous minute", "이전 1분", "前の1分"],
    forward: ["Next minute", "다음 1분", "次の1分"],
    score: ["Checks met", "충족 항목", "合格数"],
    poseGap: ["Pose · P95", "자세 간격 · P95", "姿勢の間隔 · P95"],
    otherGaps: [
      "Other feeds · worst P95",
      "나머지 채널 · 가장 긴 P95",
      "ほかの3画面の最大P95",
    ],
    visible: ["Visible / eligible", "표시 / 표시 가능", "表示数 / 表示対象"],
    new: ["New scores", "새 점수", "新規スコア"],
    kept: ["Sampling checks", "관측 기회", "観測機会の判定"],
    track: ["Timing checks", "간격과 표시 조건", "処理間隔と表示の判定"],
    target: ["Target", "기준", "基準"],
    clip: ["Public clips", "공개 영상", "公開映像"],
    fire: ["Fire", "화재", "火災"],
    vehicle: ["Vehicles", "차량", "車両"],
    ppe: ["Hard hats", "안전모", "ヘルメット"],
    pose: ["Pose", "자세", "姿勢"],
    sampling: [
      "Inspect the 12 sampling checks",
      "관측 기회 12개 조건 확인",
      "観測機会の12項目を確認",
    ],
    clock: ["Clock", "시각 기준", "時刻の基準"],
    playhead: ["Playhead", "재생 시각", "再生位置"],
    frame: ["Input frame", "입력 프레임 시각", "入力フレームの時刻"],
    single: ["At least one", "최소 한 번", "1回以上"],
    double: ["At least two", "최소 두 번", "2回以上"],
    opportunities: [
      "How often could a one-second window contain one or two distinct timestamps? We use only start times within an observed segment. Each share must be positive and within five percentage points of the one-worker reference or higher. Compare the same minute number within a pair.",
      "1초 구간에 서로 다른 시각이 한 번 이상 또는 두 번 이상 들어올 수 있는 시작 시점의 비율입니다. 관측 구간 안에서만 셉니다. 같은 묶음의 같은 분을 비교해 두 값이 모두 양수이고 워커 1개보다 5%p를 초과해 낮지 않아야 합니다.",
      "1秒間に異なる時刻を1回以上、または2回以上観測できる開始時点の割合です。観測区間内だけを対象にします。同じ組の同じ分で比べ、両方の値が正で、ワーカー1つを基準に低下幅が5ポイント以内なら合格です。",
    ],
    note: [
      "Timing gaps use the video playhead. The three other feeds must each meet the limit. P95 means 95% of observations were at or below this value. Checks use unrounded values.",
      "간격은 영상의 재생 시각을 기준으로 하며 자세 외 세 채널도 각각 기준을 지켜야 합니다. P95는 관측값의 95%가 이 값 이하였다는 뜻입니다. 판정에는 반올림 전 값을 씁니다.",
      "間隔は動画の再生位置で測ります。姿勢以外の3画面もそれぞれ基準を満たす必要があります。P95は観測値の95%がその値以下であることを示します。判定には丸める前の値を使います。",
    ],
    wall: [
      "Longest time between updates",
      "가장 길었던 갱신 간격",
      "最長の更新間隔",
    ],
    wallHelp: [
      "Wall time over this entire run, including gaps across minute boundaries. These gaps are descriptive and do not affect the 16 checks.",
      "선택한 실행의 30분 전체에서 잰 실제 화면 갱신 간격입니다. 분 경계도 포함합니다. 위의 16개 조건과는 별도로 표시합니다.",
      "選択した試験の30分全体で測った画面の更新間隔です。分の境目も含みます。上の16項目とは別に示します。",
    ],
    drift: [
      "First and last five minutes",
      "처음과 마지막 5분",
      "最初と最後の5分間",
    ],
    fromTo: ["Mean of minute values", "1분 단위 값의 평균", "各分の値の平均"],
    cuts: ["Loop boundaries", "영상 반복 경계", "ループの境目"],
    dropped: ["Discarded replies", "폐기한 응답", "破棄した応答"],
    details: [
      "See the 30-minute run",
      "선택한 실행의 30분 요약",
      "選択した試験の30分間を見る",
    ],
    live: [
      "Try the live 60-second view",
      "60초 실시간 화면 열기",
      "直近60秒を実機で試す",
    ],
    short: ["See the 56 short runs", "1분 실험 56회", "1分間の試験56回へ"],
    limits: [
      "Four runs on the same Mac, using looped public footage and real WASM inference. The 120 minutes are parts of these runs. This measures how often inputs and scores reached the screen. Detection accuracy, heat and power were not measured.",
      "Mac 한 대에서 공개 영상을 반복 재생하며 실제 WASM 추론을 실행했습니다. 120개 구간은 네 번의 실행을 나눠 얻었습니다. 입력과 점수를 화면에 얼마나 자주 반영했는지 측정했으며 탐지 정확도·발열·전력은 평가하지 않았습니다.",
      "Mac 1台で公開映像を繰り返し再生し、WASMで実際に推論しました。120区間は4回の試験を分けたものです。入力やスコアが画面に反映された頻度を測定しました。検出精度、発熱、消費電力は評価していません。",
    ],
    link: [
      "Copy this minute",
      "선택한 구간 링크 복사",
      "この分のリンクをコピー",
    ],
    copied: ["Link copied", "링크를 복사했습니다", "リンクをコピーしました"],
    manual: [
      "Select and copy this link",
      "이 링크를 선택해 복사하세요",
      "リンクを選んでコピーしてください",
    ],
    csv: ["All 120 minutes · CSV", "120분 전체 CSV", "全120分のCSV"],
    guide: ["Results and method", "결과와 실험 방법", "結果と試験方法"],
    traces: ["Timing traces", "갱신 시각 기록", "更新時刻の記録"],
    top: ["Back to top", "맨 위로", "先頭へ"],
    problem: [
      "The half-hour results could not be verified. No values are shown. See the report or retry.",
      "30분 시험 기록을 검증할 수 없어 수치를 표시하지 않았습니다. 보고서를 열거나 다시 시도하세요.",
      "30分間の試験記録を検証できないため、数値を表示していません。報告書を開くか、もう一度お試しください。",
    ],
    retry: ["Retry", "다시 시도", "再試行"],
  };

  const channels = ["fire", "vehicle", "ppe", "pose"];
  const clocks = ["frame", "playhead"];
  const measures = ["shown", "fresh", "delay", "update"];
  const timing = ["poseGap", "visible", "new", "otherGaps"];
  const choices = [1, 2, 3, 4];
  const times = Array.from({ length: 30 }, (_, i) => i + 1);
  const $ = (id) => document.getElementById(id);
  const lang = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (key) => label[key][{ en: 0, ko: 1, ja: 2 }[lang()]];
  const suffix = () => (lang() === "en" ? "" : "." + lang());
  const guide = () => git + "docs/worker-endurance" + suffix() + ".md";
  const sum = (items) => items.reduce((a, b) => a + b, 0);
  const group = (r) => t(r.workers === 1 ? "one" : "two");
  const runName = (r) =>
    lang() === "ja" ? "試験" + r.slot : t("run") + " " + r.slot;
  const pairName = (i) => (lang() === "ja" ? `第${i}組` : t("pair") + " " + i);
  const pad = (n) => String(n).padStart(2, "0");
  const minuteName = (i) => `${pad(i - 1)}:00–${pad(i)}:00`;
  const on = (v) => (v === true ? "true" : v === false ? "false" : "missing");
  const verdict = (v) =>
    v === true ? t("pass") : v === false ? t("fail") : t("empty");
  const pct = (v) =>
    !Number.isFinite(v)
      ? "—"
      : v > 0 && v < 0.0005
        ? "&lt;0.1%"
        : v < 1 && v >= 0.9995
          ? "&gt;99.9%"
          : (100 * v).toFixed(1) + "%";
  const ms = (us) =>
    Number.isFinite(us) ? (us / 1000).toFixed(1) + " ms" : "—";
  const fmt = (n) => (Number.isFinite(n) ? n.toLocaleString(lang()) : "—");
  const q = new URL(location.href).searchParams;
  const pick = (key, options, fallback) =>
    options.find((k) => String(k) === q.get(key)) ?? fallback;
  let slot = pick("longRun", choices, 2),
    minute = pick("longMinute", times, 1),
    kind = pick("longMeasure", measures, "shown");
  let data = null;
  const record = (n = slot) => data.runs[n - 1];
  const item = (s = slot, m = minute) => record(s).minutes[m - 1];
  const pair = () =>
    data.runs
      .filter((r) => r.block === record().block)
      .sort((a, b) => a.workers - b.workers);
  function params(u) {
    u.searchParams.set("longRun", String(slot));
    u.searchParams.set("longMinute", String(minute));
    u.searchParams.set("longMeasure", kind);
    return u;
  }
  function link() {
    const u = params(new URL(location.pathname, location.href));
    u.searchParams.set("lang", lang());
    u.hash = "worker-minutes";
    return u.href;
  }
  function demo() {
    const u = new URL("dispatch.html", location.href);
    u.search = new URLSearchParams({
      lang: lang(),
      clip: "cadence",
      study: "workers",
      workers: String(record().workers),
      feeds: "1234",
      basis: "frame",
      block: String(record().block),
    }).toString();
    return u.href;
  }
  function checkReport(d) {
    const check = (v) => {
      if (!v) throw Error("Inconsistent 30-minute report");
    };
    const integer = (v) => Number.isSafeInteger(v) && v >= 0;
    check(
      d.schema === 1 &&
        d.minutesPerRun === 30 &&
        d.runs.length === 4 &&
        /^[0-9a-f]{64}$/.test(d.traceSHA256),
    );
    const c = d.criteria;
    check(
      c.poseP95US === 500000 &&
        c.visiblePerEligible === 0.85 &&
        c.newPerSecond === 1.5 &&
        c.otherP95US === 1500000 &&
        c.windowUS === 1000000 &&
        c.allowedLossPP === 5,
    );
    for (const r of d.runs) {
      check(
        choices.includes(r.slot) &&
          d.runs[r.slot - 1] === r &&
          r.block === Math.ceil(r.slot / 2) &&
          r.workers === [1, 2, 2, 1][r.slot - 1],
      );
      check(
        r.minutes.length === 30 &&
          r.wall.length === 4 &&
          r.samples === sum(r.minutes.map((m) => sum(m.updates))),
      );
      check(
        r.metMinutes === r.minutes.filter((m) => m.met).length &&
          r.sustained === (r.metMinutes === 30),
      );
      const ref = d.runs[r.block === 1 ? 0 : 3];
      for (const [i, m] of r.minutes.entries()) {
        check(
          m.slot === r.slot &&
            m.minute === i + 1 &&
            m.workers === r.workers &&
            m.block === r.block &&
            m.required === 16 &&
            m.updates.length === 4 &&
            m.updates.every(integer),
        );
        if (m.unpaired) {
          check(!m.met && m.passed === null);
          continue;
        }
        const p = m.pose,
          g = m.playhead.map((f) => f.gapP95US);
        check(
          [p.shown, p.eligible, p.new, p.reused].every(integer) &&
            p.shown === p.new + p.reused &&
            p.shown <= p.eligible &&
            p.eligible <= m.updates[3],
        );
        const checks = [
          g[3] != null && g[3] <= 500000,
          p.eligible > 0 && 100 * p.shown >= 85 * p.eligible,
          p.new >= 90,
          g.slice(0, 3).every((n) => n != null && n <= 1500000),
        ];
        check(timing.every((k, j) => checks[j] === m.timing[k]));
        check(m.baselineSlot === ref.slot);
        for (const clock of clocks) {
          for (let j = 0; j < 3; j++) {
            const v = m[clock][j],
              baseline = ref.minutes[i][clock][j];
            check(
              [v.oneUS, v.twoUS, v.spanUS].every(integer) &&
                v.twoUS <= v.oneUS &&
                v.oneUS <= v.spanUS,
            );
            for (const [val, flag] of [
              ["oneUS", "keptOne"],
              ["twoUS", "keptTwo"],
            ]) {
              const [n, a, k, b] = [
                v[val],
                v.spanUS,
                baseline[val],
                baseline.spanUS,
              ].map(BigInt);
              const kept =
                n > 0n &&
                k > 0n &&
                a > 0n &&
                b > 0n &&
                20n * (n * b - k * a) >= -a * b;
              check(v[flag] === kept);
              checks.push(kept);
            }
          }
        }
        check(
          checks.length === 16 &&
            m.passed === checks.filter(Boolean).length &&
            m.met === checks.every(Boolean),
        );
      }
    }
    for (const n of [1, 2]) {
      const group = d.runs.filter((r) => r.workers === n),
        v = d.totals[n];
      check(
        v.metMinutes === sum(group.map((r) => r.metMinutes)) &&
          v.sustained === group.every((r) => r.sustained) &&
          v.samples === sum(group.map((r) => r.samples)),
      );
    }
    return d;
  }
  async function load() {
    if (data) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(json, {
        signal: controller.signal,
        cache: "no-cache",
      });
      if (!res.ok) throw Error();
      const bytes = await res.arrayBuffer();
      const bytesHash = new Uint8Array(
        await crypto.subtle.digest("SHA-256", bytes),
      );
      if (
        Array.from(bytesHash, (n) => n.toString(16).padStart(2, "0")).join(
          "",
        ) !== digest
      )
        throw Error();
      data = checkReport(JSON.parse(new TextDecoder().decode(bytes)));
    } catch {
      data = null;
    } finally {
      clearTimeout(timer);
    }
  }
  function value(m, k = kind) {
    switch (k) {
      case "shown":
        return m.pose?.eligible ? m.pose.shown / m.pose.eligible : null;
      case "fresh":
        return m.pose?.new ?? null;
      case "delay":
        return m.latencyUS?.p95 ?? null;
      case "update":
        return sum(m.updates);
    }
  }
  function pretty(m, k = kind) {
    const v = value(m, k);
    return k === "shown" ? pct(v) : k === "delay" ? ms(v) : fmt(v);
  }
  function limit() {
    if (kind === "shown") return 1;
    const peak = Math.max(
      0,
      ...data.runs.flatMap((r) => r.minutes.map((m) => value(m) || 0)),
    );
    const step = kind === "fresh" ? 25 : kind === "delay" ? 25000 : 100;
    return Math.max(step, Math.ceil(peak / step) * step);
  }
  function bound(n) {
    if (kind === "shown") return "100%";
    return kind === "delay" ? n / 1000 + " ms" : fmt(n);
  }
  function brief(r, m) {
    return [
      runName(r),
      group(r),
      minuteName(m.minute),
      t(kind) + " " + pretty(m),
      m.passed == null ? t("empty") : verdict(m.met) + " " + m.passed + "/16",
    ].join(", ");
  }
  function nextMiss() {
    const list = data.runs
      .filter((r) => r.workers === record().workers)
      .flatMap((r) => r.minutes)
      .filter((m) => !m.met && (m.slot !== slot || m.minute !== minute));
    return (
      list.find(
        (m) => m.slot > slot || (m.slot === slot && m.minute > minute),
      ) || list[0]
    );
  }

  function heading() {
    return `<header class="wm-start">
        <div class="wm-question">
          <div class="sectionTag">09　/　${t("record")}　·　WASM　·　<span style="white-space:nowrap">4 × 30 min</span></div>
          <h2 id="wm-title">${t("title")}</h2>
          <p>${t("lead")}</p>
        </div>
        <div class="wm-totals">${[1, 2]
          .map((n) => {
            const row = data.totals[n];
            return `<div data-good="${row.sustained}">
            <div class="wm-tally"><b>${group({ workers: n })}</b><span>${t(row.sustained ? "done" : "lost")}</span></div>
            <div class="wm-bignum">${row.metMinutes}<small> / 60</small></div>
            <small>${t("passMin")}</small>
          </div>`;
          })
          .join("")}</div>
      </header>`;
  }
  function chart() {
    const max = limit();
    const activeRun = (r) => r.slot === slot;
    return `<section id="wm-chart" aria-label="${t("perMin")}">
        <div class="wm-toolbar">
          <div class="wm-keys"><b>${t("perMin")}</b>
            <span data-good="true"><i aria-hidden="true">✓</i>${t("mark")}</span>
            <span data-good="false"><i aria-hidden="true">×</i>${t("missing")}</span>
          </div>
          <label for="wm-metric">${t("trend")}
            <select id="wm-metric">${measures.map((k) => `<option value="${k}" ${kind === k ? "selected" : ""}>${t(k)}</option>`).join("")}</select>
            <span id="wm-scale">${t("bound")} 0–${bound(max)}</span></label>
        </div>
        <div class="wm-compact" role="group" aria-label="${t("run")}">${data.runs
          .map(
            (r) => `
          <button type="button" data-wm-pick="${r.slot}" aria-pressed="${activeRun(r)}">
            <b>${runName(r)} · ${group(r)}</b><span>${r.metMinutes} / 30</span>
          </button>`,
          )
          .join("")}
        </div>
        <div class="wm-plot" role="group" aria-label="${t(kind)}" aria-describedby="wm-tips">
          ${data.runs
            .map(
              (
                r,
              ) => `<div class="wm-band" data-wm-run="${r.slot}" data-current="${activeRun(r)}">
            <div class="wm-run"><span>${runName(r)}</span><strong>${group(r)}</strong></div>
            <div class="wm-columns">
              ${r.minutes
                .map((m) => {
                  const hot = activeRun(r) && m.minute === minute;
                  const amount = value(m);
                  const fill =
                    amount === null ? 0 : Math.min(100, (100 * amount) / max);
                  const title = brief(r, m);
                  return `<button type="button" class="wm-cell" title="${title}" aria-label="${title}"
                      data-wm-slot="${r.slot}" data-wm-minute="${m.minute}" data-good="${on(m.met)}"
                      aria-pressed="${hot}" tabindex="${hot ? 0 : -1}" style="--wm-fill:${fill.toFixed(4)}%">
                    <span class="wm-bed" aria-hidden="true"><i></i><b>${m.unpaired ? "–" : m.met ? "✓" : "×"}</b></span>
                    <span aria-hidden="true">${pad(m.minute)}</span>
                  </button>`;
                })
                .join("")}
            </div>
            <span class="wm-hits" data-good="${r.sustained}">${r.metMinutes} / 30</span></div>`,
            )
            .join("")}
        </div>
        <div class="wm-below"><p id="wm-tips">${t("help")}</p>
        <button type="button" id="wm-skip" ${nextMiss() ? "" : "disabled"}>${nextMiss() ? t("next") + " →" : t("noMiss")}</button></div>
      </section>`;
  }
  function marker(flag, detail) {
    return `<span class="wm-flag" data-good="${on(flag)}"><i aria-hidden="true">${flag === true ? "✓" : flag === false ? "×" : "–"}</i><span>${detail}</span><span class="wm-sr">${verdict(flag)}</span></span>`;
  }
  function opportunityCount(m) {
    if (m.passed == null) return null;
    return m.passed - Object.values(m.timing).filter(Boolean).length;
  }
  function worst(m) {
    const gaps = m.playhead.slice(0, 3).map((g) => g?.gapP95US);
    return gaps.every(Number.isFinite) ? Math.max(...gaps) : null;
  }
  function rows() {
    const both = pair();
    const tests = [
      ["poseGap", "≤ 500 ms", (m) => ms(m.playhead[3]?.gapP95US)],
      ["otherGaps", "≤ 1,500 ms", (m) => ms(worst(m))],
      [
        "visible",
        "≥ 85%",
        (m) =>
          pretty(m, "shown") +
          ` <small>(${m.pose.shown}/${m.pose.eligible})</small>`,
      ],
      ["new", "≥ 90", (m) => fmt(m.pose.new)],
      ["kept", "12 / 12", (m) => opportunityCount(m) + " / 12"],
    ];
    return `<div class="wm-checks">
      <div class="wm-test-row wm-test-head"><b>${t("target")}</b>${both.map((r) => `<b data-wm-selected="${slot === r.slot}">${group(r)}</b>`).join("")}</div>
      ${tests
        .map(
          ([key, target, format]) => `<div class="wm-test-row">
        <div><b>${t(key)}</b> <small>${target}</small></div>
        ${both
          .map((r) => {
            const m = item(r.slot);
            const v =
              m.passed == null
                ? null
                : key === "kept"
                  ? opportunityCount(m) === 12
                  : m.timing[key];
            return marker(v, v === null ? "—" : format(m));
          })
          .join("")}
      </div>`,
        )
        .join("")}
      <p>${t("note")}</p>
    </div>`;
  }
  function compare() {
    return `<section id="wm-compare" aria-labelledby="wm-picked">
      <div class="wm-picked">
        <div class="wm-frame">
          <div class="wm-step">
            <button type="button" id="wm-back" aria-label="${t("previous")}" ${minute === 1 ? "disabled" : ""}>←</button>
            <h3 id="wm-picked">${pairName(record().block)}　·　${minuteName(minute)}</h3>
            <button type="button" id="wm-ahead" aria-label="${t("forward")}" ${minute === 30 ? "disabled" : ""}>→</button>
          </div>
          <p>${t(kind)}</p>
        </div>
        <div class="wm-pair">${pair()
          .map((r) => {
            const m = item(r.slot),
              active = r.slot === slot;
            return `<button type="button" data-wm-side="${r.slot}" aria-pressed="${active}" data-good="${on(m.met)}">
            <span>${runName(r)} · ${group(r)}</span>
            <b>${pretty(m)}</b>
            <span class="wm-result">${m.unpaired ? t("empty") : t("score") + " " + m.passed + "/16"}</span>
          </button>`;
          })
          .join("")}</div>
      </div>
      ${rows()}
    </section>`;
  }
  function coverage() {
    const both = pair();
    function twoShares(m, time, i) {
      const f = m[time]?.[i];
      return ["one", "two"]
        .map((s, index) => {
          const flag = m.unpaired ? null : f?.[index ? "keptTwo" : "keptOne"];
          const share = f?.spanUS ? pct(f[s + "US"] / f.spanUS) : "—";
          return marker(flag, share);
        })
        .join("");
    }
    return `<details id="wm-coverage">
      <summary>${t("sampling")}</summary>
      <p>${t("opportunities")}</p>
      <div class="wm-cov-grid">${clocks
        .map(
          (time) => `<div class="wm-matrix">
        <h3>${t(time)}</h3>
        <div class="wm-cov-head"><b>${t("clip")}</b><b>${t("run")}</b><b>${t("single")}</b><b>${t("double")}</b></div>
        ${channels
          .slice(0, 3)
          .map(
            (c, i) => `<div class="wm-cov-line">
          <strong>${t(c)}</strong>
          ${both.map((r) => `<span data-wm-selected="${r.slot === slot}">${runName(r)}</span>${twoShares(item(r.slot), time, i)}`).join("")}
        </div>`,
          )
          .join("")}
      </div>`,
        )
        .join("")}</div>
    </details>`;
  }
  function more() {
    const r = record();
    return `<details id="wm-more">
      <summary>${t("details")} · ${runName(r)} · ${group(r)}</summary>
      <div class="wm-extra">
        <div><h3>${t("wall")}</h3><p>${t("wallHelp")}</p>
        <div class="wm-wall">${r.wall.map((w, i) => `<span>${t(channels[i])}<b>${ms(w.longestGapUS)}</b></span>`).join("")}</div></div>
        <div><h3>${t("drift")}</h3><p>${t("fromTo")}</p>
          <div class="wm-averages">
            <div>${t("shown")} <b>${pct(r.firstFive.visibleMean)} → ${pct(r.lastFive.visibleMean)}</b></div>
            <div>${t("update")} <b>${fmt(r.firstFive.updatesMean)} → ${fmt(r.lastFive.updatesMean)}</b></div>
          </div>
          <p>${t("delay")} <b>${ms(r.latencyUS.p95)}</b> · ${t("cuts")} <b>${fmt(sum(r.cuts))}</b> · ${t("dropped")} <b>${fmt(sum(r.discards))}</b></p>
        </div>
      </div>
    </details>`;
  }

  function csv() {
    const header = [
      "run",
      "pair",
      "workers",
      "minute",
      "start_s",
      "end_s_exclusive",
      "reference_run",
      "paired",
      "criteria_met",
      "required",
      "pass",
      "eligible",
      "visible",
      "new_scores",
      "reused",
      "capture_p50_us",
      "capture_p95_us",
      "overlap_us",
      "pose_gap_pass",
      "visible_pass",
      "new_pass",
      "other_gaps_pass",
      ...channels.flatMap((c) =>
        [
          "updates",
          "loops",
          "discards",
          "playhead_gap_p95_us",
          "frame_gap_p95_us",
        ].map((z) => c + "_" + z),
      ),
      ...clocks.flatMap((k) =>
        channels
          .slice(0, 3)
          .flatMap((c) =>
            ["span_us", "one_us", "two_us", "keep_one", "keep_two"].map(
              (z) => k + "_" + c + "_" + z,
            ),
          ),
      ),
    ];
    const bool = (v) => (typeof v === "boolean" ? Number(v) : "");
    const lines = [header.join(",")];
    for (const run of data.runs) {
      for (const m of run.minutes) {
        const values = [
          run.slot,
          run.block,
          run.workers,
          m.minute,
          60 * (m.minute - 1),
          60 * m.minute,
          m.baselineSlot,
          +!m.unpaired,
          m.passed,
          m.required,
          +m.met,
          m.pose?.eligible,
          m.pose?.shown,
          m.pose?.new,
          m.pose?.reused,
          m.latencyUS?.p50,
          m.latencyUS?.p95,
          m.overlapUS,
          ...timing.map((k) => bool(m.timing?.[k])),
          ...channels.flatMap((c, i) => [
            m.updates[i],
            m.cuts[i],
            m.discards[i],
            m.playhead?.[i]?.gapP95US,
            m.frame?.[i]?.gapP95US,
          ]),
          ...clocks.flatMap((k) =>
            channels.slice(0, 3).flatMap((c, i) => {
              const f = m[k]?.[i];
              return [
                f?.spanUS,
                f?.oneUS,
                f?.twoUS,
                bool(f?.keptOne),
                bool(f?.keptTwo),
              ];
            }),
          ),
        ];
        lines.push(values.join(","));
      }
    }
    const file = new Blob([lines.join("\r\n") + "\r\n"], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "worker-minutes.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function body() {
    if (!data)
      return `<h2 id="wm-title">${t("jump")}</h2><p role="alert">${t("problem")}</p>
       <div class="wm-actions"><a href="${guide()}">${t("guide")} ↗</a><a href="${json}">JSON ↗</a>
       <button type="button" id="wm-retry">${t("retry")}</button></div>`;
    return `${heading()}${chart()}${compare()}${coverage()}${more()}
      <div class="wm-actions">
        <a id="wm-live" href="${demo()}">${t("live")} · ${group(record())} ↗</a>
        <button type="button" id="wm-link">${t("link")}</button>
        <button type="button" id="wm-csv">${t("csv")}</button>
      </div>
      <p class="wm-limits">${t("limits")}</p>
      <div class="wm-foot">
        <a href="${guide()}">${t("guide")} ↗</a>
        <a href="${json}">JSON ↗</a>
        <a href="${git}research/worker-endurance-runs.json">${t("traces")} ↗</a>
        <a href="#workers">${t("short")} ↑</a>
        <a href="#timing">${t("top")} ↑</a>
      </div>`;
  }
  function section() {
    return `<section class="timingPanel" id="worker-minutes" aria-labelledby="wm-title">
        <div id="wm-body">${body()}</div><div class="wm-sr" id="wm-status" role="status"></div>
      </section>`;
  }
  function mount() {
    const root = $("worker-minutes");
    const current = ".wm-cell[aria-pressed='true']";
    function reflect(focus, scroll = false) {
      const open = ["wm-coverage", "wm-more"].filter((id) => $(id)?.open);
      $("wm-body").innerHTML = body();
      for (const id of open) if ($(id)) $(id).open = true;
      if (!data) {
        $("wm-retry").focus({ preventScroll: true });
        return;
      }
      const address = params(new URL(location.href));
      address.searchParams.set("lang", lang());
      address.hash = "worker-minutes";
      history.replaceState(history.state, "", address);
      let aim = root.querySelector(focus);
      if (!aim || aim.disabled) aim = root.querySelector(current);
      aim.focus({ preventScroll: true });
      if (scroll) aim.scrollIntoView({ block: "nearest", inline: "nearest" });
      $("wm-status").textContent = brief(record(), item())
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">");
    }
    root.onchange = (event) => {
      if (
        event.target.id !== "wm-metric" ||
        !measures.includes(event.target.value)
      )
        return;
      kind = event.target.value;
      reflect("#wm-metric");
    };
    root.onkeydown = (event) => {
      if (
        !event.target.matches(".wm-cell") ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      switch (event.key) {
        case "ArrowLeft":
          minute = Math.max(1, minute - 1);
          break;
        case "ArrowRight":
          minute = Math.min(30, minute + 1);
          break;
        case "ArrowUp":
          slot = Math.max(1, slot - 1);
          break;
        case "ArrowDown":
          slot = Math.min(4, slot + 1);
          break;
        case "Home":
          minute = 1;
          break;
        case "End":
          minute = 30;
          break;
        default:
          return;
      }
      event.preventDefault();
      reflect(current, true);
    };
    root.onclick = async (event) => {
      const b = event.target.closest("button");
      if (!b || b.disabled) return;
      if (b.id === "wm-retry") {
        b.disabled = true;
        await load();
        reflect(current);
        return;
      }
      if (!data) return;
      if (b.id === "wm-csv") {
        csv();
        return;
      }
      if (b.id === "wm-link") {
        const url = link();
        try {
          await navigator.clipboard.writeText(url);
          b.textContent = t("copied");
          $("wm-status").textContent = t("copied");
        } catch {
          let field = $("wm-url");
          if (!field) {
            field = document.createElement("input");
            field.id = "wm-url";
            field.readOnly = true;
            field.setAttribute("aria-label", t("manual"));
            b.after(field);
          }
          field.value = url;
          field.focus();
          field.select();
          $("wm-status").textContent = t("manual");
        }
        return;
      }
      if (b.id === "wm-skip") {
        const next = nextMiss();
        if (next) {
          slot = next.slot;
          minute = next.minute;
          reflect("#wm-skip");
        }
        return;
      }
      if (b.id === "wm-back" || b.id === "wm-ahead") {
        minute += b.id === "wm-back" ? -1 : 1;
        reflect(
          minute === 1 ? "#wm-ahead" : minute === 30 ? "#wm-back" : "#" + b.id,
        );
        return;
      }
      if (b.dataset.wmSide) {
        slot = +b.dataset.wmSide;
        reflect(`[data-wm-side="${slot}"]`);
        return;
      }
      if (b.dataset.wmPick) {
        slot = +b.dataset.wmPick;
        reflect(`[data-wm-pick="${slot}"]`);
        return;
      }
      if (b.matches(".wm-cell")) {
        slot = +b.dataset.wmSlot;
        minute = +b.dataset.wmMinute;
        reflect(current);
      }
    };
  }
  return {
    load,
    section,
    mount,
    params,
    jump: () => `<a href="#worker-minutes">${t("jump")} ↓</a>`,
  };
})();
