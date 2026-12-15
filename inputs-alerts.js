// Every view is computed from aggregate interval counts. No personal tracks.
window.inputAlertStudy = (() => {
  const source = "alert-study",
    methods = ["instant", "trend", "geometry", "tcn16"],
    names = ["instant", "trend", "alGeometry", "alTcn"],
    rates = ["full", "even", "odd"],
    settings = [...rates, "lower", "lowerEven", "lowerOdd"],
    thresholds = [0.1, 0.3, 0.5];
  let ui, data, state;
  const assert = (v) => {
    if (!v) throw Error("Invalid interval results");
  };
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  const ratio = (n, d, v) =>
    d === 0
      ? v === null
      : Number.isFinite(v) && Math.abs(n / d - v) < 0.00000051;
  function verify(r) {
    assert(
      r.schema === 1 &&
        r.unit === "fall interval" &&
        r.priorExposure === true &&
        r.matchingInputs === true &&
        r.sources.fall === 61 &&
        r.sources.daily === 65 &&
        r.sources.missing === 2,
    );
    for (const c of settings) {
      let sampled, missing;
      for (const m of methods) {
        const d = r.retrospective.duration[c][m];
        assert(
          d.referenceMedianMS === 3600 &&
            count(d.medianMS) &&
            d.medianMS > 0 &&
            count(d.inPositive) &&
            count(d.shorterThanThirtyPercent) &&
            d.shorterThanThirtyPercent <= d.inPositive,
        );
        let prev = 61;
        const base = r.results[c]["0.3"][m];
        for (const t of thresholds) {
          const a = r.results[c][t][m],
            h = a.holds,
            lag = a.delayMS;
          assert(
            [
              a.tp,
              a.fp,
              a.fn,
              a.lowOverlap,
              a.noAlarm,
              a.dailyAlarms,
              a.dailyWithAlarm,
              a.sampled,
              a.held,
              a.noDecision,
              a.unsampled,
              h.missing,
              h.margin,
              h.warmup,
              lag.early,
            ].every(count),
          );
          assert(
            a.clips === 126 &&
              a.events === 61 &&
              a.negatives === 65 &&
              a.tp + a.fn === 61 &&
              a.predictions === a.tp + a.fp &&
              a.tp <= prev,
          );
          prev = a.tp;
          sampled ??= a.sampled;
          missing ??= h.missing;
          assert(
            a.sampled === sampled &&
              h.missing === missing &&
              a.held <= sampled &&
              a.held === h.missing + h.margin + h.warmup &&
              a.noDecision <= 61 &&
              a.unsampled <= a.noDecision,
          );
          assert(
            a.fn === a.noAlarm + a.lowOverlap &&
              a.dailyAlarms <= a.fp &&
              a.dailyAlarms + d.inPositive === a.predictions &&
              a.dailyWithAlarm <= Math.min(65, a.dailyAlarms),
          );
          for (const key of [
            "predictions",
            "dailyAlarms",
            "dailyWithAlarm",
            "noDecision",
            "noAlarm",
            "held",
          ])
            assert(a[key] === base[key]);
          assert(
            ratio(a.tp, 61, a.recall) &&
              ratio(a.tp, a.predictions, a.precision) &&
              ratio(a.held, a.sampled, a.holdRate),
          );
          const q = [lag.p25, lag.median, lag.p75, lag.p90];
          assert(
            lag.early <= a.tp &&
              (a.tp
                ? q.every((n, i) => Number.isFinite(n) && (!i || q[i - 1] <= n))
                : q.every((n) => n === null)),
          );
          assert(
            a.tp === lag.early
              ? lag.nonnegativeMedian === null
              : Number.isFinite(lag.nonnegativeMedian) &&
                  lag.nonnegativeMedian >= 0,
          );
        }
      }
    }
  }
  async function load(u) {
    ui = u;
    const { json, choose } = ui;
    data = await json(source);
    verify(data);
    state = {
      rate: choose("rate", rates, "full"),
      mask: choose("mask", [0, 35], 0),
      iou: choose("iou", thresholds, 0.3),
      method: choose("method", methods, "trend"),
    };
  }
  const params = () => ({ ...state });
  const condition = () =>
    settings[rates.indexOf(state.rate) + (state.mask ? 3 : 0)];
  const rows = () => data.results[condition()][state.iou];
  const methodName = (m) => ui.t(names[methods.indexOf(m)]);
  const sec = (ms) =>
    Number.isFinite(ms) ? (ms / 1000).toFixed(3).replace(/0$/, "") + " s" : "—";
  const stats = (items) =>
    `<dl class="alStats">${items.map(([key, n]) => `<div><dt>${ui.t(key)}</dt><dd>${n}</dd></div>`).join("")}</dl>`;
  function header() {
    const { t, buttons, lang } = ui;
    const link = new URLSearchParams({
      lang: lang(),
      rate: state.rate,
      mask: state.mask,
      iou: state.iou,
    });
    if (["instant", "trend"].includes(state.method))
      link.set("method", state.method);
    return `<header class="labHeading actionIntro"><div class="kick"><strong>${t("alSource")}</strong>${t("alSize")}</div><h1>${t("alTitle")}</h1><p>${t("alIntro")}</p>
    <div class="labRefs"><a id="alertReplay" href="fall-review.html?${link}">${t("alReplay")} →</a></div></header>
    <div class="paper labControls actionControls">
    ${buttons(
      "iou",
      "alIou",
      thresholds.map((v) => [v, v === 0.3 ? t("alDefault") : String(v)]),
      state.iou,
    )}
    ${buttons(
      "rate",
      "inputRate",
      rates.map((v) => [v, t(v)]),
      state.rate,
    )}
    ${buttons(
      "mask",
      "visibility",
      [
        [0, t("clearJoints")],
        [35, t("maskJoints")],
      ],
      state.mask,
    )}
    </div>`;
  }
  function overview() {
    const { t, pct } = ui;
    const bar = (key, n, d) =>
      `<span class="alRate"><span>${t(key)}</span><b>${pct(n, d)}</b><span aria-hidden="true"><i style="width:${(100 * n) / d}%"></i></span></span>`;
    return `<section class="alWrap" aria-label="${t("alMethod")}"><div class="alCards">${methods
      .map((m) => {
        const z = rows()[m];
        return `<button type="button" data-switch="method" data-value="${m}" aria-pressed="${state.method === m}">
      <span class="alLabel">${methodName(m)}<span aria-hidden="true">${state.method === m ? "✓" : "↓"}</span></span>
      <span class="alNumber"><b>${z.tp}</b> / 61 <span>${t("alMatched")}</span></span>
      ${bar("actionRecall", z.tp, 61)}${bar("actionPrecision", z.tp, z.predictions)}
      <span class="alPair"><span>${t("alUnmatched")}</span><b>${z.fp}</b></span>
      <span class="alPair"><span>${t("alMedian")}</span><b>${sec(z.delayMS.median)}</b></span>
      <span class="alPair"><span>${t("holdCount")}</span><b>${pct(z.held, z.sampled)}</b></span></button>`;
      })
      .join(
        "",
      )}</div><p class="alFoot">${t("alSwitch")} ${t("alRatio")} ${t("alAfter")}</p></section>`;
  }
  function analysis() {
    const { t, fmt, pct } = ui;
    const m = state.method,
      z = rows()[m],
      d = data.retrospective.duration[condition()][m],
      lag = z.delayMS;
    const section = (title, body) =>
      `<section class="paper"><h3>${t(title)}</h3>${body}</section>`;
    const symbols = ["✓", "≈", "–"],
      totals = [z.tp, z.lowOverlap, z.noAlarm],
      keys = ["alMatchBoth", "alTooShort", "alAbsent"];
    const cells = totals
      .map((n, i) =>
        `<span class="alCell kind${i}">${symbols[i]}</span>`.repeat(n),
      )
      .join("");
    const bands = (key, ms) =>
      `<div class="alBand"><div><span>${t(key)}</span><b>${sec(ms)}</b></div><div aria-hidden="true"><span style="width:${(100 * ms) / Math.max(d.medianMS, d.referenceMedianMS)}%"></span></div></div>`;
    const events = `<div aria-hidden="true" class="alTiles">${cells}</div>
      <div class="alLegend">${totals.map((n, i) => `<span><span aria-hidden="true" class="alCell kind${i}">${symbols[i]}</span>${t(keys[i])} <b>${n}</b></span>`).join("")}</div>
      ${stats([
        ["alDaily", z.dailyAlarms],
        ["alPositive", z.fp - z.dailyAlarms],
        ["alHours", z.dailyWithAlarm + " / 65"],
      ])}
      <p>${t("alWhy")}</p>`;
    const durations = `${bands("alObserved", d.referenceMedianMS)}${bands("alReported", d.medianMS)}
     <div class="alBound"><b>${d.shorterThanThirtyPercent} / ${d.inPositive}</b><span>${t("alShort")}</span></div><p>${t("alPost")}</p>`;
    const delay = `${
      z.tp
        ? stats([
            ["alMedian", sec(lag.median)],
            ["alQuartiles", sec(lag.p25) + " – " + sec(lag.p75)],
            ["alP90", sec(lag.p90)],
            ["alEarly", lag.early + " / " + z.tp],
            ["alNonneg", sec(lag.nonnegativeMedian)],
          ])
        : `<p class="alBound">${t("alNoMatches")}</p>`
    }
       <p>${t("alExplain")}</p>`;
    const holds = stats([
      [
        "alHeld",
        fmt(z.held) + " / " + fmt(z.sampled) + " · " + pct(z.held, z.sampled),
      ],
      ["alMissing", fmt(z.holds.missing)],
      ["alWarmup", fmt(z.holds.warmup)],
      ["alMargin", fmt(z.holds.margin)],
      ["alNoDecision", z.noDecision + " / 61"],
    ]);
    return `<div id="alertDetail"><h2 aria-live="polite">${methodName(m)} · ${t(state.rate)} · ${t(state.mask ? "maskJoints" : "clearJoints")} · tIoU ≥ ${state.iou}</h2>
     <div class="alGrid">${section("alBreak", events)}${section("alDur", durations)}</div>
     <div class="alGrid">${section("alLatency", delay)}${section("alHold", holds)}</div></div>`;
  }
  function links() {
    const { t, doc, git, lang } = ui;
    return `<section class="paper"><div class="blockHead"><h2>${t("alLimits")}</h2><button id="saveAlerts" type="button">${t("download")}</button></div><p>${t("alNotes")}</p>
    <div class="labRefs"><a hreflang="${lang()}" href="fall-study${lang() === "en" ? "" : "." + lang()}.html">${t("alResearchNote")} ↗</a><a href="${doc("pose-actions")}#intervals">${t("alDoc")} ↗</a><a href="inputs.html?view=actions&amp;dataset=gmd&amp;lang=${lang()}">${t("actions")} →</a><a href="${git}research/alert-plan.json">${t("actionProtocol")} ↗</a>
     <a href="https://zenodo.org/records/13354453">GMDCSA-24 v2.1 ↗</a>
     <a href="outputs/alert-study.json">${t("results")} JSON</a></div></section>`;
  }
  function save() {
    const cols = [
      "tp",
      "fp",
      "fn",
      "precision",
      "recall",
      "noAlarm",
      "lowOverlap",
      "dailyAlarms",
      "dailyWithAlarm",
      "sampled",
      "held",
      "holdRate",
      "noDecision",
      "unsampled",
    ];
    const lags = ["median", "p25", "p75", "p90", "early", "nonnegativeMedian"];
    const table = [
      [
        "condition",
        "tIoU",
        "method",
        ...cols,
        "missing",
        "warmup",
        "margin",
        ...lags.map((k) => (k === "early" ? k : k + "_ms")),
      ],
    ];
    for (const setting of settings)
      for (const t of thresholds)
        for (const m of methods) {
          const z = data.results[setting][t][m];
          table.push([
            setting,
            t,
            m,
            ...cols.map((k) => z[k]),
            z.holds.missing,
            z.holds.warmup,
            z.holds.margin,
            ...lags.map((k) => z.delayMS[k]),
          ]);
        }
    ui.save("fall-intervals", table);
  }
  function render(u) {
    ui = u;
    const { body, sync, byId } = ui;
    body.innerHTML = header() + overview() + analysis() + links();
    sync();
    byId("saveAlerts").onclick = save;
    body.querySelectorAll("[data-switch]").forEach(
      (b) =>
        (b.onclick = () => {
          const { switch: key, value: v } = b.dataset;
          state[key] = key === "iou" || key === "mask" ? +v : v;
          render(ui);
          body
            .querySelector(`[data-switch="${key}"][data-value="${v}"]`)
            .focus({ preventScroll: true });
        }),
    );
  }
  return { source, load, params, render };
})();
