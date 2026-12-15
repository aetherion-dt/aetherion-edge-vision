// Clip-level summaries only. No video, individual scores, pose or trained head.
window.inputActionStudy = (() => {
  const source = "action-study";
  const datasets = ["cauca", "gmd"],
    names = ["CAUCAFall v5", "GMDCSA-24 v2.0"];
  const methods = ["instant", "context", "trend"];
  const rates = ["full", "even", "odd"];
  const conditions = [...rates, "lower", "lowerEven", "lowerOdd"];
  const captions = ["howInstant", "howContext", "howTrend"];
  const labels = {
    cauca: ["fall", "sit", "kneel", "pickup", "other"],
    gmd: ["fall", "daily"],
  };
  const sizes = { cauca: [50, 10, 10, 10, 20], gmd: [63, 65] };
  let report, state, ui;
  const check = (ok) => {
    if (!ok) throw Error("Invalid action results");
  };
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const sum = (values) => values.reduce((a, b) => a + b, 0);
  const close = (a, b) => Number.isFinite(a) && Math.abs(a - b) < 0.00000051;
  const count = (v) => Number.isSafeInteger(v) && v >= 0;
  const ratio = (correct, total, rate) =>
    total ? close(rate, correct / total) : rate === null;
  function comparePair(a, b, p, total) {
    check(
      [
        p.both,
        p.gained,
        p.lost,
        p.neither,
        p.unchanged,
        p.enteredHold,
        p.leftHold,
      ].every(count),
    );
    check(
      p.both + p.lost === a.correct &&
        p.both + p.gained === b.correct &&
        p.both + p.gained + p.lost + p.neither === total,
    );
    check(
      p.unchanged >= p.both &&
        p.unchanged <= p.both + p.neither &&
        p.enteredHold - p.leftHold === b.held - a.held,
    );
  }
  function validate(data) {
    check(
      data.schema === 1 &&
        data.unit === "clip" &&
        data.priorExposure &&
        data.matchingInputs &&
        equal(data.methods, methods),
    );
    check(
      equal(
        data.settings.map((c) => c.name),
        conditions,
      ),
    );
    for (const set of datasets) {
      const r = data.results[set],
        m = r.classesInMean,
        keys = labels[set],
        n = keys.length;
      check(
        equal(r.labels, keys) &&
          r.clips === sum(sizes[set]) &&
          m === (set === "gmd" ? 2 : 4),
      );
      for (const key of conditions) {
        const row = r.conditions[key];
        check(
          [row.sampled, row.usable, row.underMinimum].every(count) &&
            row.usable <= row.sampled,
        );
        for (const k of methods) {
          const z = row.methods[k],
            matrix = z.matrix;
          check(matrix.length === n && z.metrics.length === n);
          let correct = 0,
            held = 0,
            focus = 0;
          for (const [i, arr] of matrix.entries()) {
            check(
              arr.length === n + 1 &&
                arr.every(count) &&
                sum(arr) === sizes[set][i],
            );
            correct += arr[i];
            held += arr[n];
            if (i < m) focus += arr[i] / sum(arr);
            const stat = z.metrics[i];
            check(
              stat.label === keys[i] &&
                stat.support === sum(arr) &&
                stat.correct === arr[i] &&
                stat.called === sum(matrix.map((x) => x[i])),
            );
            check(
              ratio(arr[i], stat.support, stat.recall) &&
                ratio(arr[i], stat.called, stat.precision),
            );
          }
          check(
            close(z.focusRecall, focus / m) &&
              correct === z.correct &&
              held === z.held &&
              z.wrong === r.clips - correct - held,
          );
          check(
            count(z.marginHolds) && held === row.underMinimum + z.marginHolds,
          );
          comparePair(r.conditions.full.methods[k], z, row.vsClean[k], r.clips);
          if (k !== "instant")
            comparePair(row.methods.instant, z, row.vsInstant[k], r.clips);
        }
      }
      for (const [a, b] of [
        ["even", "odd"],
        ["lowerEven", "lowerOdd"],
      ])
        for (const k of methods) {
          comparePair(
            r.conditions[a].methods[k],
            r.conditions[b].methods[k],
            r.phaseSensitivity[a][k],
            r.clips,
          );
        }
    }
    const main = data.results.cauca,
      full = main.conditions.full.methods;
    const { deltaPP, intervalPP } = main.bootstrap;
    check(
      close(
        deltaPP,
        100 * (full.trend.focusRecall - full.instant.focusRecall),
      ) &&
        intervalPP.length === 2 &&
        intervalPP.every(Number.isFinite) &&
        intervalPP[0] <= 0 &&
        intervalPP[1] >= 0,
    );
  }
  async function load({ json, choose }) {
    report = await json(source);
    validate(report);
    const dataset = choose("dataset", datasets, "cauca");
    state = {
      dataset,
      rate: choose("rate", rates, "full"),
      mask: choose("mask", [0, 35], 0),
      method: choose("method", methods, "trend"),
      action: choose("action", labels[dataset], "fall"),
    };
  }
  const params = () => ({ ...state });
  const condition = () =>
    conditions[(state.mask ? 3 : 0) + rates.indexOf(state.rate)];
  const group = () => report.results[state.dataset];
  const sample = () => group().conditions[condition()];
  const mean = () => ui.t(group().classesInMean === 4 ? "mean4" : "mean2");
  const model = () => sample().methods[state.method];
  const summaryName = (i) =>
    ui.t(rates[i % 3]) + " · " + ui.t(i < 3 ? "clearJoints" : "maskJoints");
  function update(change, selector, jump) {
    Object.assign(state, change);
    if (!group().labels.includes(state.action)) state.action = "fall";
    render(ui);
    ui.body.querySelector(selector)?.focus({ preventScroll: true });
    if (jump) ui.byId(jump).scrollIntoView({ block: "start" });
  }
  function head() {
    const { t, buttons } = ui;
    const external = state.dataset === "gmd";
    return `<header class="labHeading actionIntro">
     <div class="kick"><strong>${t("actionStatus")}</strong>${t(external ? "transferScope" : "actionScope")}</div>
     <h1>${t(external ? "transferHeading" : "actionHeading")}</h1><p>${t(external ? "transferIntro" : "actionIntro")}</p>
    </header>
    <div class="paper labControls actionControls" id="actionBar">
     ${buttons(
       "dataset",
       "actionData",
       datasets.map((d, i) => [d, names[i]]),
       state.dataset,
     )}
     ${buttons(
       "rate",
       "inputRate",
       rates.map((k) => [k, t(k)]),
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
  function cards() {
    const { t, pct, fmt } = ui;
    return `<section aria-label="${t("actionMethod")}">
    <div class="actionCards">
     ${methods
       .map((k, i) => {
         const z = sample().methods[k],
           n = group().clips;
         return `<button class="methodCard" type="button" data-method="${k}" aria-pressed="${state.method === k}">
       <span class="methodHeading">${t(k)} <i aria-hidden="true"></i></span>
       <small>${t(captions[i])}</small>
       <span class="methodValue"><b>${pct(z.focusRecall)}</b> ${mean()}</span>
       <span class="clipBar" aria-hidden="true"><i style="width:${(100 * z.correct) / n}%"></i><i style="width:${(100 * z.wrong) / n}%"></i></span>
       <span class="methodCounts">${[
         ["trueCount", z.correct],
         ["wrongCount", z.wrong],
         ["holdCount", z.held],
       ]
         .map(
           ([key, v]) =>
             `<span><small>${t(key)}</small><b>${fmt(v)}</b></span>`,
         )
         .join("")}</span>
       </button>`;
       })
       .join("")}
    </div><p class="smallHint">${state.dataset === "cauca" ? t("barGuide") + " " : ""}${t("readAction")}</p>
   </section>`;
  }
  function matrix() {
    const { t } = ui;
    const { labels, clips } = group(),
      n = labels.length;
    return `<section id="actionDetail" class="paper" aria-labelledby="actionFigure">
   <div class="blockHead"><div><h2 id="actionFigure" tabindex="-1">${t("actionMatrix")}</h2>
    <p>${t("actionExplain")}</p></div>
    <strong class="actionActive">${t(state.method)}　·　${summaryName(conditions.indexOf(condition()))}</strong></div>
   <div class="actionStudyGrid">
    <div class="confusion">
     <div class="matrixAxes"><span>${t("actionTruth")} ↓</span><span>${t("actionOutput")} →</span></div>
     <table aria-label="${t(state.method)} · ${t("actionMatrix")}">
       <thead><tr><th scope="col">n = ${clips}</th>${[...labels, "held"].map((k) => `<th scope="col">${t(k)}</th>`).join("")}</tr></thead>
       <tbody>${model()
         .matrix.map((row, i) => {
           const label = labels[i],
             selected = label === state.action;
           return `<tr class="${selected ? "active" : ""}"><th scope="row"><button type="button" data-action="${label}" aria-pressed="${selected}">${t(label)}</button></th>
          ${row.map((v, j) => `<td class="${v === 0 ? "zero" : i === j ? "diagonal" : j === n ? "heldCell" : "offCell"}" style="--shade:${(11 + (40 * v) / sum(row)).toFixed(2)}%">${v}</td>`).join("")}</tr>`;
         })
         .join("")}</tbody>
     </table>
    </div>
    <div class="classDetail" id="classDetail" aria-live="polite"></div>
   </div>
   <dl class="actionBreakdown">
    ${[
      [
        "actionValid",
        ui.fmt(sample().usable) + " / " + ui.fmt(sample().sampled),
      ],
      ["actionShort", sample().underMinimum],
      ["actionMargin", model().marginHolds],
    ]
      .map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`)
      .join("")}
   </dl>
   <p class="smallHint">${t("definition")}</p>
  </section>`;
  }
  function classDetail() {
    const { t, byId, pct } = ui;
    const i = group().labels.indexOf(state.action);
    const { support, called, correct } = model().metrics[i];
    byId("classDetail").innerHTML =
      `<h3>${t(state.action)} · ${t(state.method)}</h3>
    <dl class="actionMeasure">
      <div><dt>${t("actionRecall")}</dt><dd>${pct(correct, support)} <small>${correct} / ${support}</small></dd></div>
      <div><dt>${t("actionPrecision")}</dt><dd>${pct(correct, called)} <small>${called ? correct + " / " + called : t("actionNoGuess")}</small></dd></div>
    </dl>
    <div class="classCompare">${methods
      .map((k) => {
        const s = sample().methods[k].metrics[i];
        return `<div><span>${t(k)}</span><span class="rowTrack"><i style="width:${(100 * s.correct) / s.support}%"></i></span><b>${s.correct} / ${s.support}</b></div>`;
      })
      .join("")}</div>`;
  }
  function paired() {
    const { t, fixed } = ui;
    const p = sample().vsInstant.trend;
    const interval = group().bootstrap;
    const signed = (v) => (v > 0 ? "+" : "") + fixed(v);
    return `<section class="paper" id="actionPairs">
     <h2>${t("actionPairs")}</h2><p>${t("clipPairs")}</p>
     <dl class="pairedCounts">${[
       ["pairEq", "both"],
       ["pairUp", "gained"],
       ["pairDown", "lost"],
       ["pairMiss", "neither"],
     ]
       .map(([label, k]) => `<div><dt>${t(label)}</dt><dd>${p[k]}</dd></div>`)
       .join("")}</dl>
     ${
       interval && condition() === "full"
         ? `<div class="interval"><div><strong>${t("actionInterval")}</strong><p>${t("actionCaution")}</p></div>
       <dl><div><dt>${t("deltaMethod")}</dt><dd>${signed(interval.deltaPP)} ${t("actionPoints")}</dd></div>
        <div><dt>${t("actionBounds")}</dt><dd>${interval.intervalPP.map(signed).join(" … ")} ${t("actionPoints")}</dd></div></dl>
      </div>`
         : ""
     }
     <p class="smallHint">${t("noAlert")}</p>
    </section>`;
  }
  function rows() {
    const { t, pct, doc, git, lang } = ui;
    const { phaseSensitivity, clips } = group();
    const shift =
      phaseSensitivity[state.mask ? "lowerEven" : "even"][state.method];
    return `<section class="paper" id="counts">
    <div class="blockHead">
      <div><h2>${t("overConditions")}</h2><p>${t("channelEffect")}</p></div>
      <button id="exportAction" type="button">${t("download")}</button></div>
    <div class="actionRows">
      <div><b>${mean()}</b>${methods.map((k) => `<span>${t(k)}</span>`).join("")}</div>
      ${conditions.map((name, i) => `<button type="button" data-condition="${name}" aria-pressed="${name === condition()}"><span>${summaryName(i)}</span>${methods.map((k) => `<b>${pct(group().conditions[name].methods[k].focusRecall)}</b>`).join("")}</button>`).join("")}
    </div>
    <div class="phaseSummary"><span>${t("actionChanges")} · ${t(state.method)} · ${t(state.mask ? "maskJoints" : "clearJoints")}</span><strong>${clips - shift.unchanged} / ${clips}</strong></div>
    <p>${t("actionWarning")}</p>
    <div class="labRefs"><a hreflang="${lang()}" href="fall-study${lang() === "en" ? "" : "." + lang()}.html">${t("alResearchNote")} ↗</a><a href="${doc("pose-actions")}">${t("actionMethodDoc")} ↗</a>
     <a href="inputs.html?view=alerts&amp;lang=${lang()}">${t("alerts")} →</a>
     <a href="pose.html?lang=${lang()}">${t("actionToy")} →</a>
     <a href="timing.html?lang=${lang()}">${t("actionTiming")} →</a>
     <a href="${git}research/validation-protocol${lang() === "en" ? "" : "." + lang()}.md">${t("actionProtocol")} ↗</a>
     <a href="${git}research/data-manifest${lang() === "en" ? "" : "." + lang()}.md">${t("source")} ↗</a>
     <a href="outputs/action-study.json">${t("results")} JSON</a></div>
   </section>`;
  }
  function exportTable() {
    const out = [
      [
        "dataset",
        "condition",
        "method",
        "reference",
        "prediction",
        "clips",
        "all_in_reference",
        "mean_recall_classes",
        "mean_recall",
      ],
    ];
    for (const key of datasets) {
      const r = report.results[key];
      for (const c of conditions)
        for (const m of methods) {
          const z = r.conditions[c].methods[m];
          z.matrix.forEach((row, i) =>
            row.forEach((n, j) => {
              out.push([
                key,
                c,
                m,
                r.labels[i],
                r.labels[j] || "hold",
                n,
                sum(row),
                r.classesInMean,
                z.focusRecall,
              ]);
            }),
          );
        }
    }
    ui.save("pose-actions", out);
  }
  function render(tools) {
    ui = tools;
    const { body, byId, sync } = ui;
    body.innerHTML = head() + cards() + matrix() + paired() + rows();
    classDetail();
    sync();
    byId("exportAction").onclick = exportTable;
    body.querySelectorAll("[data-switch]").forEach(
      (b) =>
        (b.onclick = () => {
          const { switch: key, value } = b.dataset;
          update(
            { [key]: key === "mask" ? Number(value) : value },
            `[data-switch="${key}"][data-value="${value}"]`,
          );
        }),
    );
    body.querySelectorAll("[data-method]").forEach(
      (b) =>
        (b.onclick = () => {
          const m = b.dataset.method;
          update({ method: m }, `[data-method="${m}"]`);
        }),
    );
    body.querySelectorAll("[data-action]").forEach(
      (b) =>
        (b.onclick = () => {
          state.action = b.dataset.action;
          body.querySelectorAll("[data-action]").forEach((el) => {
            el.setAttribute("aria-pressed", String(el === b));
            el.closest("tr").classList.toggle("active", el === b);
          });
          classDetail();
          sync();
        }),
    );
    body.querySelectorAll("[data-condition]").forEach(
      (b, i) =>
        (b.onclick = () => {
          const active = `[data-method="${state.method}"]`;
          update(
            { rate: rates[i % 3], mask: i < 3 ? 0 : 35 },
            active,
            "actionBar",
          );
        }),
    );
  }
  return { load, render, params, source };
})();
