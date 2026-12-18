// The player has six clips. The paired study always uses all 126 cached recordings.
(() => {
  "use strict";
  const {
    mount,
    t,
    icon,
    sec,
    load,
    language,
    git,
    localizedFile,
    saveCSV,
    defaults,
    publicURL,
    condition,
    rateControls,
  } = window.FallReview;
  const el = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const methods = ["instant", "trend"],
    thresholds = ["0.3", "0.1", "0.5"];
  const tails = ["base", "plus200", "plus400", "plus800", "bounded400"];
  const pick = (k, values, otherwise) =>
    values.includes(params.get(k)) ? params.get(k) : otherwise;
  let view = defaults(params),
    study,
    audit,
    player,
    failed = false;
  let generation = 0,
    copyTimer,
    historyTimer,
    pendingHash = location.hash;
  const compare = {
    method: pick("method", methods, "trend"),
    iou: pick("iou", thresholds, "0.3"),
    tail: pick("tail", tails, "plus800"),
  };
  const pct = (v) => (v == null ? "—" : (v * 100).toFixed(1) + "%");
  const total = (v) => (v / 1000).toFixed(1) + t("unit");
  const signed = (v) =>
    v == null ? "—" : (v > 0 ? "+" : "") + (v / 1000).toFixed(3) + t("unit");
  const inputLink = () =>
    "inputs.html?" +
    new URLSearchParams({
      view: "alerts",
      lang: language(),
      method: compare.method,
      iou: compare.iou,
      rate: view.rate,
      mask: view.mask ? 35 : 0,
    });
  function address() {
    const url = publicURL(view, compare);
    if (["#analysis", "#repro", "#replay"].includes(location.hash))
      url.hash = location.hash;
    return url;
  }
  function sync() {
    clearTimeout(historyTimer);
    const here = address().href;
    if (window.visionText && location.href !== here)
      history.replaceState(history.state, "", here);
  }
  function changed(state) {
    const newCondition = view.mask !== state.mask || view.rate !== state.rate;
    view = state;
    if (newCondition && study) analysis();
    if (el("frMissing")) el("frMissing").href = missingLink();
    if (el("frMonitor")) el("frMonitor").href = monitorLink();
    // Avoid exceeding browser history update limits when scrubbing.
    clearTimeout(historyTimer);
    historyTimer = setTimeout(sync, 85);
    if (el("frAddress")) el("frAddress").hidden = true;
  }
  function missingLink() {
    return "dropouts.html?" + new URLSearchParams({
      lang: language(),
      clip: view.key,
      tick: Math.floor(view.frame / 4),
      method: compare.method,
      threshold: compare.iou.slice(-1),
      mask: view.mask ? "lower" : "clear",
      mode: "pose",
    });
  }
  function monitorLink() {
    const url = new URL("dispatch.html", location.href);
    url.searchParams.set("lang", language());
    if (["backward", "forward", "seated"].includes(view.key))
      url.searchParams.set("clip", view.key);
    return url;
  }
  function header() {
    document.title = t("title") + " · Aetherion Edge Vision";
    el("frHeader").innerHTML = `<div class="fr-heading">
      <div><h1>${t("title")}</h1><p>${t("intro")}</p></div>
      <div class="fr-actions">
        <a id="frTransfer" href="fall-transfer.html?lang=${language()}">${({ en: "87-clip study", ko: "87편 판정 비교", ja: "87本の判定を比較" })[language()]}</a>
        <a id="frMissing" href="${missingLink()}">${({ en: "Missing frames", ko: "누락 비교", ja: "欠落を比較" })[language()]}</a>
        <a id="frMonitor" href="${monitorLink()}">${icon("view")}${t("monitor")}</a>
        <button type="button" id="frShare">${icon("link")}<span role="status">${t("share")}</span></button>
        <a class="fr-highlight" href="#analysis">${t("analysis")}${icon("jump")}</a>
      </div></div>
      <input id="frAddress" aria-label="${t("address")}" readonly hidden />`;
    el("frShare").onclick = async () => {
      player?.pause();
      sync();
      const link = address().href;
      try {
        await navigator.clipboard.writeText(link);
        const label = el("frShare").querySelector("span");
        label.textContent = t("copied");
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => (label.textContent = t("share")), 2000);
      } catch {
        const field = el("frAddress");
        field.hidden = false;
        field.value = link;
        field.select();
      }
    };
  }
  function csv() {
    const keys = Object.keys(
      study.results.full.thresholds["0.3"].controls.trend.base,
    );
    const starts = ["before", "withinSecond", "later", "after", "absent"];
    const rows = [
      [
        "setting",
        "tIoU",
        "method",
        "endRule",
        ...keys,
        ...starts.map((k) => "first_" + k),
      ],
    ];
    for (const [setting, data] of Object.entries(study.results)) {
      for (const iou of thresholds)
        for (const method of methods)
          for (const tail of tails) {
            const r = data.thresholds[iou].controls[method][tail];
            rows.push([
              setting,
              iou,
              method,
              tail,
              ...keys.map((k) => r[k]),
              ...starts.map((k) => data.timing[method].first[k]),
            ]);
          }
    }
    saveCSV("fall-alerts-126", rows);
  }
  const table = (
    caption,
    headers,
    rows,
  ) => `<div class="fr-overflow" role="region" tabindex="0" aria-label="${t(caption)}">
    <table><caption>${t(caption)}</caption>
    <thead><tr>${headers.map((k) => `<th scope="col">${["TP", "FP", "FN"].includes(k) ? k : t(k)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([key, ...values]) => `<tr data-row="${key}"${key === compare.tail ? ' class="fr-selected"' : ""}><th scope="row">${t(key)}</th>${values.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  function pairings(r, timing) {
    const keys = ["both", "instantOnly", "trendOnly", "neither"];
    const times = ["before", "withinSecond", "later", "after", "absent"];
    const paired = r.falls.both;
    return `<div class="fr-part">
      <h3>${t("detail")}</h3><p>${t("pairNote")}</p>
      <div class="fr-pair-grid">
        <div><h4>${t("byMethod")}</h4>${table(
          "byMethod",
          ["setting", ...keys],
          ["falls", "daily"].map((k, i) => [
            i ? "everyday" : "falls",
            ...keys.map((key) => r[k][key]),
          ]),
        )}
          <p>${paired ? t("median", { n: paired, delay: signed(r.pairedDelay.medianMS) }) : t("noPairs")}</p>
        </div>
        <div><h4>${t("sharedMisses")} · ${r.falls.neither}</h4>${table(
          "sharedMisses",
          ["method", "short", "noAlarm", "other"],
          methods.map((k) => {
            const a = r.commonMisses[k];
            return [k, a.short, a.noAlert, a.other];
          }),
        )}<p>${t("why")}</p></div>
      </div>
      <h3>${t("firstTitle")}</h3>
      ${table(
        "firstTitle",
        ["method", ...times],
        methods.map((k) => [
          k,
          ...times.map((field) => timing[k].first[field]),
        ]),
      )}
      <p>${t("onsetNote")}</p></div>`;
  }
  function metric(key, a, b, limit, format = String) {
    const bar = (v) =>
      `<div><i style="width:${(100 * v) / Math.max(limit, 1)}%"></i></div>`;
    return `<div class="fr-metric" data-metric="${key}"><span>${t(key)}</span>
      <div class="fr-delta"><span>${format(a)}</span>${icon("jump")}<b>${format(b)}</b></div>
      <div class="fr-bars" aria-hidden="true">${bar(a)}${bar(b)}</div></div>`;
  }
  function selector(key, label, items) {
    return `<label><span>${t(label)}</span><select data-analysis="${key}">${items
      .map(
        (value) =>
          `<option value="${value}" ${value === compare[key] ? "selected" : ""}>${key === "iou" ? value : t(value)}</option>`,
      )
      .join("")}</select></label>`;
  }

  function analysis() {
    if (el("frMissing")) el("frMissing").href = missingLink();
    if (!study) return;
    const focus = document.activeElement;
    const current = el("analysis").contains(focus)
      ? focus.hasAttribute("data-mask")
        ? "[data-mask]"
        : focus.dataset.rate
          ? "[data-rate=" + focus.dataset.rate + "]"
          : focus.dataset.analysis
            ? "[data-analysis=" + focus.dataset.analysis + "]"
            : null
      : null;
    const { method, iou, tail } = compare;
    const data = study.results[condition(view.rate, view.mask)];
    const row = data.thresholds[iou],
      rules = row.controls[method],
      a = rules.base,
      b = rules[tail];
    const peak = (key) =>
      Math.max(...Object.values(rules).map((item) => item[key]));
    el("analysis").innerHTML = `<div class="fr-section-head">
      <span class="fr-kicker">${t("different")}</span>
      <h2>${t("researchTitle")}</h2><p>${t("population")}</p></div>
      <div class="fr-panel">
        <div class="fr-pickers">
          <div class="fr-selects">
            ${selector("method", "method", methods)}
            ${selector("iou", "threshold", thresholds)}
            ${selector("tail", "tail", tails)}
          </div>
          <div class="fr-group fr-settings" role="group" aria-label="${t("setting")}">${rateControls(view.rate, view.mask)}</div>
        </div>
        <div class="fr-metrics-head"><b>${t("base")} ${icon("jump")} ${t(tail)}</b><span>${t("hypothesis")}</span></div>
        <div class="fr-measures" aria-live="polite">
          ${metric("matched", a.tp, b.tp, 61, (n) => n + " / 61")}
          ${metric("dailyClips", a.dailyWithAlarm, b.dailyWithAlarm, 65, (n) => n + " / 65")}
          ${metric("signals", a.dailyAlarms, b.dailyAlarms, peak("dailyAlarms"))}
          ${metric("totalDaily", a.dailyMS, b.dailyMS, peak("dailyMS"), total)}
        </div>
        <p class="fr-story">${t("story", { gained: b.gained, lost: b.lost, held: total(b.extraHeldMS) })}</p>
        <p>${t("unitHint")}</p>
        <div class="fr-part">
          <h3>${t("table")}</h3>
          ${table(
            "table",
            [
              "tail",
              "TP",
              "FP",
              "FN",
              "precision",
              "recall",
              "late",
              "dailyTime",
              "holdTime",
            ],
            tails.map((k) => {
              const o = rules[k];
              return [
                k,
                o.tp,
                o.fp,
                o.fn,
                pct(o.precision),
                pct(o.recall),
                sec(o.p50MS),
                total(o.dailyMS),
                total(o.extraHeldMS),
              ];
            }),
          )}
          <p>${t("abbreviation")}</p>
        </div>
        ${pairings(row, data.timing)}
        <div class="fr-actions">
          <button type="button" data-study-csv>${icon("download")}${t("exportStudy")}</button>
          <a href="${inputLink()}">${t("rest")}${icon("jump")}</a>
          <a href="#replay">${t("returnPlayer")} ↑</a>
        </div>
      </div>`;
    if (current)
      el("analysis").querySelector(current)?.focus({ preventScroll: true });
  }
  function reproducibility() {
    if (!audit) return;
    const ratio = (a, b) => a + " / " + b.toLocaleString("en");
    el("repro").innerHTML = `<div class="fr-section-head">
      <span class="fr-kicker">${t("check")}</span>
      <h2>${t("experiment")}</h2><p>${t("build")}</p></div>
      <div class="fr-panel">
        ${table(
          "experiment",
          ["pipeline", "bgr", "resized", "decisions", "timelines"],
          ["native", "sharedDecode", "sharedBoth"].map((k) => {
            const v = audit.measurements[k];
            return [
              k,
              ratio(v.different.bgr, audit.frames),
              ratio(v.different.resized, audit.frames),
              ratio(v.decisions, audit.decisions),
              ratio(v.timelines, audit.timelines),
            ];
          }),
        )}
        <p>${t("caution")}</p>
        <div class="fr-actions">
          <a class="fr-highlight" href="${git}docs/fall-review${localizedFile()}.md">${t("reading")} ↗</a>
          <a href="outputs/paired-alerts.json" download>${t("studyData")}</a>
          <a href="outputs/alert-playback.json" download>${t("replayData")}</a>
          <a href="outputs/playback-inputs.json" download>${t("inputData")}</a>
          <a href="#replay">${t("returnPlayer")} ↑</a>
        </div></div>`;
  }
  function render() {
    header();
    player?.localize();
    if (failed) {
      el("analysis").innerHTML =
        `<div class="fr-panel" role="alert">${t("unavailableData")} <button type="button" data-retry>${t("retry")}</button></div>`;
    } else {
      analysis();
      reproducibility();
    }
    sync();
  }
  async function loadData() {
    const ticket = ++generation;
    try {
      const result = await Promise.all([
        load("paired-alerts"),
        load("playback-inputs"),
      ]);
      if (ticket !== generation) return;
      [study, audit] = result;
      failed = false;
    } catch {
      if (ticket !== generation) return;
      failed = true;
    }
    render();
    if (["#analysis", "#repro"].includes(pendingHash)) {
      const target = pendingHash;
      requestAnimationFrame(() => el(target.slice(1)).scrollIntoView());
    }
    pendingHash = "";
  }
  function begin() {
    header();
    player = mount(el("frPlayer"), {
      params: publicURL(view).searchParams,
      onChange: changed,
    });
    if (study) render();
    else loadData();
  }
  el("analysis").addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const d = button.dataset;
    if ("retry" in d) loadData();
    else if ("studyCsv" in d) csv();
    else if ("mask" in d) player.setCondition(view.rate, !view.mask);
    else if (d.rate) player.setCondition(d.rate, view.mask);
  });
  el("analysis").addEventListener("change", (e) => {
    const key = e.target.dataset.analysis;
    if (!Object.hasOwn(compare, key)) return;
    compare[key] = e.target.value;
    analysis();
    sync();
  });
  window.addEventListener("visionlanguage", render);
  window.addEventListener("pagehide", () => {
    generation++;
    clearTimeout(copyTimer);
    clearTimeout(historyTimer);
    if (player) {
      view = player.state();
      player.destroy();
      player = null;
    }
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !player) begin();
  });
  begin();
})();
