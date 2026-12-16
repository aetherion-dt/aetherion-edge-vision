// A read-only view over the measured runs. It never starts a model or requests a camera.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const root = $("timing");
  const git = "https://github.com/aetherion-dt/aetherion-edge-vision/";
  const policies = ["round", "pose", "deadline"];
  const layouts = ["one", "two", "four", "dual"];
  const providers = ["WASM", "WebGPU"];
  const metrics = ["gap", "coverage", "rate", "maxOther"];
  const focusClips = {
    roof: "fire",
    tipper: "vehicle",
    crane: "ppe",
    forward: "forward",
    backward: "backward",
  };
  const query = new URL(location.href).searchParams;
  const choose = (key, values, fallback) =>
    values.find((v) => String(v) === query.get(key)) ?? fallback;
  const options = {
    layout: choose("layout", layouts, "four"),
    provider: choose("provider", providers, "WASM"),
    repeat: choose("repeat", [1, 2], 1),
    focus: choose("focus", [3, 4], 4),
    duration: choose("duration", [250, 500, 1000, 1500, 2000], 1000),
    hits: choose("hits", [1, 2], 2),
    metric: choose("metric", metrics, "gap"),
    cursor: choose(
      "cursor",
      Array.from({ length: 161 }, (_, i) => i * 50),
      8000,
    ),
    minute: choose(
      "minute",
      Array.from({ length: 30 }, (_, i) => i + 1),
      1,
    ),
  };
  if (options.layout !== "dual") options.focus = 4;
  let report,
    error = false;
  const lang = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (k) => window.timingLabels[k][{ en: 0, ko: 1, ja: 2 }[lang()]];
  const en = (v) => (Number.isFinite(v) ? v.toLocaleString(lang()) : "—");
  const fixed = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : "—");
  const pct = (v) => (Number.isFinite(v) ? fixed(v * 100, 1) + "%" : "—");
  const ms = (v) => (Number.isFinite(v) ? fixed(v, 1) + " ms" : "—");
  const div = (a, b) => (b ? a / b : null);
  const channel = (n) => "CH " + String(Number(n)).padStart(2, "0");
  const order = (r) => policies.indexOf(r.policy);
  const block = (provider, repeat) =>
    ({ WASM: [1, 4], WebGPU: [2, 3] })[provider][repeat - 1];
  const items = (layout = options.layout) =>
    report.matrix
      .filter(
        (r) =>
          r.layout === layout &&
          r.block === block(options.provider, options.repeat) &&
          r.provider === options.provider,
      )
      .sort((a, b) => order(a) - order(b));
  const valid = (runs) =>
    runs.length === 3 &&
    runs.every((r, i) => r.policy === policies[i] && r.validProvider);
  const msg = () =>
    `<p class="signalNotice">${t("notAvailable")} <a href="outputs/cadence.json">JSON ↗</a></p>`;
  function updateURL() {
    const url = new URL(location.pathname, location.href);
    url.searchParams.set("lang", lang());
    for (const [k, v] of Object.entries(options)) {
      if (k !== "focus" || options.layout === "dual")
        url.searchParams.set(k, v);
    }
    if (
      [
        "#long",
        "#window",
        "#frame-time",
        "#viewport-test",
        "#reserve",
        "#sampling",
        "#workers",
        "#worker-minutes",
        "#method",
        "#swap",
        ...Array.from({ length: 8 }, (_, i) => "#swap-" + (i + 1)),
        ...policies.map((k) => "#policy-" + k),
      ].includes(location.hash)
    )
      url.hash = location.hash;
    if (url.hash === "#workers") WorkerResults.params(url);
    if (url.hash === "#worker-minutes") WorkerMinutes.params(url);
    if (url.hash === "#reserve" || url.hash === "#sampling") SlotResults.params(url);
    history.replaceState(history.state, "", url);
    const copy = $("copyRun");
    if (copy) copy.textContent = t("copy");
    $("copyText")?.remove();
  }
  async function share() {
    updateURL();
    try {
      await navigator.clipboard.writeText(location.href);
      $("copyRun").textContent = t("copied");
    } catch {
      const field = document.createElement("input");
      field.id = "copyText";
      field.setAttribute("aria-label", t("copy"));
      field.value = location.href;
      field.readOnly = true;
      $("copyRun").after(field);
      field.select();
    }
  }
  function live(policy, trial) {
    const s = new URLSearchParams({
      clip: "cadence",
      lang: lang(),
      layout: trial ? trial.layout : options.layout,
      provider: trial ? trial.provider : options.provider,
      policy,
    });
    if (trial) s.set("swapTrial", trial.trial);
    else {
      s.set("repeat", options.repeat);
      if (options.layout === "dual") s.set("focus", options.focus);
    }
    return "dispatch.html?" + s;
  }
  function select(name, label, values, labels) {
    return `<label class="pick"><span>${t(label)}</span>
    <select id="pick-${name}" data-setting="${name}">${values.map((v, i) => `<option value="${v}"${v === options[name] ? " selected" : ""}>${labels[i]}</option>`).join("")}</select></label>`;
  }
  function segments(name, label, values, labels) {
    return `<div class="choice"><span>${t(label)}</span><div role="group" aria-label="${t(label)}">
    ${values.map((v, i) => `<button type="button" data-switch="${name}" data-value="${v}" aria-pressed="${options[name] === v}">${labels[i]}</button>`).join("")}</div></div>`;
  }
  function plot(samples) {
    // Time is the DOM update clock, not a frame index or the looped video time.
    const tick = { new: [6, 41], reused: [20, 41], other: [20, 41] };
    const height = { new: "new", reused: "reuse" };
    const path = { new: "", reuse: "", missing: "", loop: "" };
    for (const [stamp, kind, loop] of samples) {
      const x = ((Number(stamp) * 320) / report.previewMS).toFixed(2);
      const [from, to] = Object.hasOwn(tick, kind) ? tick[kind] : [32, 41];
      path[Object.hasOwn(height, kind) ? height[kind] : "missing"] +=
        `M${x} ${from}V${to}`;
      if (loop) path.loop += `M${x} 1V44`;
    }
    return `<div class="strip" aria-hidden="true"><svg viewBox="0 0 320 44" preserveAspectRatio="none">
       <path class="cross" d="M80 1V43 M160 1V43 M240 1V43 M0 41H320"/>
       ${Object.keys(path)
         .map((c) => `<path class="ink-${c}" d="${path[c]}"/>`)
         .join("")}<path class="traceMark" d="" /></svg>
       <div><span>0</span><span>2</span><span>4</span><span>6</span><span>8 s</span></div></div>`;
  }
  function source(row) {
    const id = row.clip;
    if (!Object.hasOwn(focusClips, id)) throw Error();
    return `<a class="srcChip" href="catalog.html?lang=${lang()}&amp;origin=${id}" title="${t("source")}">
      <img src="media/${id}.jpg" width="68" height="39" alt="" />
      <span><small>${channel(row.channel)}</small>${t(focusClips[id])} <span aria-hidden="true">↗</span></span></a>`;
  }
  function comparisonCard(run) {
    const name = run.policy;
    const ch = run.channels.find((c) => c.channel === options.focus);
    const m = ch.motion;
    return `<article id="policy-${name}" data-order="${name}" class="timingPanel policyCard">
        <div class="nameRow"><h3>${t(name)}</h3><span class="caseId">${t("trial")} ${String(Number(run.trial)).padStart(2, "0")}</span></div>
        <p>${t("how_" + name)}</p>
        <div class="mainStat"><strong>${pct(m.visiblePerEligible)}</strong><span>${en(m.visible)} / ${en(m.eligible)}<br><small>${t("eligible")}</small></span></div>
        ${plot(ch.preview)}
        <dl class="readings">
          <div><dt>${t("gap")}</dt><dd>${ms(ch.gapMS.p95)}</dd></div>
          <div><dt>${t("rate")}</dt><dd>${fixed(m.freshHz, 2)}</dd></div>
          <div><dt>${t("fresh")} / ${t("reuse")}</dt><dd>${en(m.fresh)} / ${en(m.reused)}</dd></div>
          <div><dt>${t("lapse")}</dt><dd>${en(ch.over550)}</dd></div>
        </dl>
        <a class="runTiming" href="${live(name)}">${t("runNow")} <span aria-hidden="true">↗</span></a>
      </article>`;
  }
  function table(headers, rows, caption) {
    return `<div class="scrollTable" role="region" tabindex="0" aria-label="${caption}"><table><caption>${caption}</caption>
    <thead><tr>${headers.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([first, ...row]) => `<tr><th scope="row">${first}</th>${row.map((value) => `<td>${value}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function detailTable(runs) {
    const labels = [
      "order",
      "channel",
      "updates",
      "gap",
      "shown",
      "fresh",
      "reuse",
      "missing",
      "hold",
    ];
    const rows = runs.flatMap((run) =>
      run.channels.map((c) => {
        const m = c.motion;
        return [
          t(run.policy),
          channel(c.channel),
          en(c.n),
          ms(c.gapMS.p95),
          ms(c.displayMS.p95),
          en(m?.fresh),
          en(m?.reused),
          en(m?.noScore),
          en(m?.held),
        ];
      }),
    );
    return `<details><summary>${t("details")}</summary>${table(labels.map(t), rows, t("details"))}
     <p>${t("heldNote")}</p><button type="button" id="saveTab">${t("download")} ↓</button></details>`;
  }
  function saveTable() {
    const rows = [
      [
        "backend",
        "repeat",
        "trial",
        "layout",
        "policy",
        "channel",
        "clip",
        "updates",
        "gap_p95_ms",
        "submitted_p95_ms",
        "eligible",
        "visible",
        "fresh",
        "reused",
        "no_score",
        "held",
        "fresh_per_s",
        "visible_per_eligible",
        "sparse",
        "within_loop_pairs",
        "gaps_over_550_ms",
        "loops",
        "discarded_at_boundary",
      ],
    ];
    const set = items();
    if (!valid(set)) return;
    for (const run of set)
      for (const c of run.channels) {
        const m = c.motion;
        // No URL-derived free text or untrusted cells.
        const cells = [
          options.provider,
          options.repeat,
          Number(run.trial),
          options.layout,
          run.policy,
          Number(c.channel),
          c.clip,
          c.n,
          c.gapMS.p95,
          c.displayMS.p95,
          m?.eligible,
          m?.visible,
          m?.fresh,
          m?.reused,
          m?.noScore,
          m?.held,
          m?.freshHz,
          m?.visiblePerEligible,
          m?.sparse,
          c.nGaps,
          c.over550,
          c.loops,
          c.discarded,
        ];
        if (
          !Object.hasOwn(focusClips, c.clip) ||
          !cells.slice(7).every((v) => v == null || Number.isFinite(v))
        )
          throw Error();
        rows.push(cells);
      }
    const a = document.createElement("a");
    a.download =
      "timing-" +
      [options.provider, options.layout, options.repeat].join("-") +
      ".csv";
    a.href = URL.createObjectURL(
      new Blob([rows.map((r) => r.join(",")).join("\r\n") + "\r\n"], {
        type: "text/csv;charset=utf-8",
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  let stopTrace = () => {};
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopTrace();
  });
  addEventListener("pagehide", () => stopTrace());
  function traceControls(runs) {
    const play = $("tracePlay"),
      slider = $("traceClock"),
      info = $("traceText");
    const series = runs.map(
      (run) => run.channels.find((c) => c.channel === options.focus).preview,
    );
    const markers = Array.from(root.querySelectorAll(".traceMark"));
    const labels = Array.from(root.querySelectorAll(".tracePoint"));
    const lookup = { new: "fresh", reused: "reuse" };
    let raf = 0;
    function label() {
      const key = raf
        ? "pause"
        : options.cursor > 0 && options.cursor < report.previewMS
          ? "resume"
          : "play";
      play.title = t("timeline");
      play.textContent = (raf ? "Ⅱ " : "▶ ") + t(key);
    }
    function paint(ms) {
      options.cursor =
        Math.round(Math.min(report.previewMS, Math.max(0, ms)) / 50) * 50;
      slider.value = options.cursor;
      const stamp = fixed(options.cursor / 1000, 2) + " s";
      slider.setAttribute("aria-valuetext", stamp);
      info.textContent = stamp;
      const x = (options.cursor * 320) / report.previewMS;
      series.forEach((samples, i) => {
        const at = samples.findLast((v) => v[0] <= options.cursor);
        markers[i].setAttribute(
          "d",
          options.cursor === report.previewMS ? "" : `M${x} 1V44`,
        );
        const key = !at
          ? "noSample"
          : Object.hasOwn(lookup, at[1])
            ? lookup[at[1]]
            : "missing";
        const content = at ? fixed(at[0] / 1000, 2) + " s · " + t(key) : t(key);
        if (labels[i].textContent !== content) labels[i].textContent = content;
      });
    }
    stopTrace = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      label();
    };
    function seek(ms) {
      stopTrace();
      paint(ms);
      label();
      updateURL();
    }
    slider.oninput = () => seek(Number(slider.value));
    for (const strip of root.querySelectorAll(".strip svg")) {
      strip.onclick = (e) => {
        const rect = strip.getBoundingClientRect();
        seek((report.previewMS * (e.clientX - rect.left)) / rect.width);
      };
    }
    play.onclick = () => {
      if (raf) {
        seek(options.cursor);
        return;
      }
      const initial = options.cursor >= report.previewMS ? 0 : options.cursor;
      const started = performance.now();
      const step = (now) => {
        const elapsed = initial + now - started;
        if (elapsed >= report.previewMS) {
          seek(report.previewMS);
          return;
        }
        paint(elapsed);
        raf = requestAnimationFrame(step);
      };
      paint(initial);
      raf = requestAnimationFrame(step);
      label();
    };
    paint(options.cursor);
    label();
  }

  function comparison() {
    stopTrace();
    const runs = items();
    if (!valid(runs)) {
      $("compareBody").innerHTML = msg();
      return;
    }
    const focus = channel(options.focus);
    $("compareBody").innerHTML = `
      <div class="feedRow">${runs[0].channels.map(source).join("")}</div>
      ${options.layout === "one" ? `<p class="signalNotice">${t("solo")}</p>` : ""}
      <div class="headingRow">
      <h2><span class="topic">${focus} · TCN 16</span>${t("compare")}</h2>
      <div class="key"><b>${t("timeline")}</b>${["fresh", "reuse", "missing", "loop"].map((name) => `<span><i class="stroke-${name}" aria-hidden="true"></i>${t(name)}</span>`).join("")}</div></div>
      <div class="mobileRead">
        <div><span>${t("order")}</span><span>${t("coverage")}</span><span>P95</span></div>
        ${runs
          .map((run) => {
            const v = run.channels.find((c) => c.channel === options.focus);
            return `<a href="#policy-${run.policy}"><span>${t(run.policy)} ↓</span><b>${pct(v.motion.visiblePerEligible)}</b><b>${ms(v.gapMS.p95)}</b></a>`;
          })
          .join("")}
      </div>
      <div class="traceControls">
        <button type="button" id="tracePlay"></button>
        <input type="range" aria-label="${t("timeline")}" min="0" max="8000" step="50" id="traceClock" />
        <span id="traceText"></span>
      </div>
      <div class="mobileTrace"><span>${t("stateAt")}</span>${policies.map((k) => `<span>${t(k)} <b class="tracePoint"></b></span>`).join("")}</div>
      <div class="comparison">${runs.map(comparisonCard).join("")}</div>
      <p class="notes">${t("denom")} ${t("timingNote")}</p>
      <p class="notes">${t("openNote")}</p>
      ${detailTable(runs)}`;
    traceControls(runs);
    $("saveTab").onclick = saveTable;
  }
  function opportunities() {
    const runs = items("four");
    $("windowRun").textContent = [
      options.provider,
      t("r" + options.repeat),
      t("fixed"),
    ].join("  ·  ");
    if (!valid(runs)) {
      $("coverageRows").innerHTML = msg();
      return;
    }
    $("coverageRows").innerHTML = runs[0].channels
      .filter((c) => !c.motion)
      .map(
        (c) => `
      <div class="interval">
        ${source(c)}
        <div class="samples">${runs
          .map((run) => {
            const feed = run.channels.find((x) => x.channel === c.channel);
            const window = feed.opportunity.find(
              (x) => x.ms === options.duration,
            );
            const value =
              options.hits === 1 ? window.atLeastOne : window.atLeastTwo;
            return `<div class="sampleLine ${run.policy}"><span>${t(run.policy)}</span>
          <div class="gauge" aria-hidden="true"><i style="width:${Number(value) * 100}%"></i></div>
          <b>${pct(value)}</b><small>P95　${ms(feed.gapMS.p95)}</small></div>`;
          })
          .join("")}</div>
      </div>`,
      )
      .join("");
  }
  const value = (x, k) =>
    k === "coverage" ? pct(x) : k === "rate" ? fixed(x, 2) : ms(x);
  function numbers(run, minute) {
    const get = (c) => (minute == null ? c : c.minutes[minute - 1]);
    const gap = (c) => (minute == null ? c.gapMS.p95 : c.gapP95);
    const pose = run.channels.find((c) => c.channel === 4);
    const row = minute == null ? pose.motion : get(pose);
    const gaps = run.channels
      .filter((c) => c.channel !== 4)
      .map((c) => gap(get(c)));
    return {
      gap: gap(get(pose)),
      coverage: div(row.visible, row.eligible),
      rate: div(row.fresh, minute == null ? run.seconds : 60),
      maxOther: gaps.every(Number.isFinite) ? Math.max(...gaps) : null,
    };
  }
  function limit(k) {
    const limits = report.limits;
    return {
      gap: limits.maxPoseGapP95,
      coverage: limits.minVisiblePerEligible,
      rate: limits.minFreshPerSecond,
      maxOther: limits.maxOtherGapP95,
    }[k];
  }
  const low = (k) => k === "gap" || k === "maxOther";
  const within = (x, k) =>
    Number.isFinite(x) && (low(k) ? x <= limit(k) : x >= limit(k));
  const aim = (k) => (low(k) ? "≤ " : "≥ ") + value(limit(k), k);
  function selectedRun() {
    return report.soak.find(
      (r) =>
        r.block === block(options.provider, options.repeat) &&
        r.provider === options.provider,
    );
  }
  function drawTrend() {
    const run = selectedRun();
    if (!run?.validProvider) return;
    const k = options.metric;
    const vals = Array.from({ length: 30 }, (_, j) => numbers(run, j + 1)[k]);
    const ceiling =
      k === "coverage"
        ? 1
        : Math.max(limit(k), ...vals.filter(Number.isFinite)) * 1.12;
    const x = (i) => (1000 * (i + 0.5)) / 30;
    const y = (v) => 165 - (150 * v) / ceiling;
    let prev = false;
    const d = vals
      .map((v, i) => {
        const valid = Number.isFinite(v);
        const letter = prev ? "L" : "M";
        prev = valid;
        return valid ? `${letter}${x(i)} ${y(v)}` : "";
      })
      .join("");
    $("chartScale").innerHTML =
      `<span>${value(ceiling, k)}</span><span>${value(ceiling / 2, k)}</span><span>0</span>`;
    $("targetLabel").textContent = t("target") + " " + aim(k);
    $("chartLine").innerHTML =
      `<path class="guidePath" d="M0 15H1000 M0 90H1000 M0 165H1000"/>
      <path class="goalLine" d="M0 ${y(limit(k))}H1000"/>
      <path class="trendLine" d="${d}"/>
      <path id="selectedTime" d="" />`;
    $("chart").dataset.ceiling = ceiling;
    updateMinute();
  }
  function updateMinute() {
    const run = selectedRun();
    if (!run?.validProvider) return;
    const k = options.metric;
    const n = options.minute;
    const x = (n - 0.5) / 30;
    const point = numbers(run, n);
    const val = point[k];
    const y = 165 - (150 * val) / Number($("chart").dataset.ceiling);
    $("selectedTime").setAttribute("d", `M${x * 1000} 6V171`);
    $("pin").style.left = x * 100 + "%";
    $("pin").hidden = !Number.isFinite(val);
    $("pin").style.top = (y / 180) * 100 + "%";
    $("minuteInput").value = n;
    $("minuteInput").setAttribute(
      "aria-valuetext",
      `${n - 1}–${n} min · ${t(k)} ${value(val, k)}`,
    );
    $("minuteOutput").textContent = `${n - 1}–${n} min　/　${value(val, k)}`;
    $("readMinute").innerHTML = metrics
      .map(
        (metric) =>
          `<span>${t(metric)} <b>${value(point[metric], metric)}</b></span>`,
      )
      .join("");
  }
  function longContent() {
    const run = selectedRun();
    if (!run?.validProvider) {
      $("longData").innerHTML = msg();
      return;
    }
    const stats = numbers(run);
    const state = [
      ...new Set(
        run.thermal.map((s) =>
          ["nominal", "fair", "serious", "critical"].includes(s)
            ? s
            : "unknown",
        ),
      ),
    ];
    $("longData").innerHTML = `
      <div class="overall">${metrics
        .map(
          (
            k,
          ) => `<div class="goal" data-level="${within(stats[k], k) ? "pass" : "miss"}">
        <span>${t(k)}</span><strong>${value(stats[k], k)}</strong>
        <small>${within(stats[k], k) ? "✓" : "×"} ${t("target")} ${aim(k)}</small>
      </div>`,
        )
        .join("")}</div>
      <div class="otherGaps"><b>${t("longGaps")}</b> ${run.channels.map((c) => `<span>${channel(c.channel)}　${ms(c.gapMS.p95)}</span>`).join("")}</div>
      <div class="trendSelect">
        ${select("metric", "trend", metrics, metrics.map(t))}
        <span id="targetLabel"></span>
        <output id="minuteOutput" for="minuteInput"></output>
      </div>
      <div class="trendPlot" aria-hidden="true">
        <div id="chartScale"></div>
        <div><div id="chart">
        <svg id="chartLine" viewBox="0 0 1000 180" preserveAspectRatio="none"></svg>
        <i id="pin"></i></div>
        <div class="plotAxis"><span>0</span><span>5</span><span>10</span><span>15</span><span>20</span><span>25</span><span>30 min</span></div></div>
      </div>
      <label class="seek"><span>${t("minute")}</span>
        <input id="minuteInput" min="1" max="30" type="range" value="${options.minute}" aria-describedby="inspectHint"/></label>
      <div id="readMinute"></div>
      <p id="inspectHint">${t("observe")} ${t("minutesNote")}</p>
      <p>${t("thermal")}　${state.map(t).join(" · ")}</p>
      <details><summary>${t("longTable")}</summary>
        ${table(
          [t("minute"), ...metrics.map(t)],
          Array.from({ length: 30 }, (_, i) => {
            const p = numbers(run, i + 1);
            return [`${i}–${i + 1}`, ...metrics.map((k) => value(p[k], k))];
          }),
          t("longTable"),
        )}
      </details>`;
    $("minuteInput").oninput = (e) => {
      options.minute = Number(e.target.value);
      updateMinute();
      updateURL();
    };
    const pick = (e) => {
      const r = $("chart").getBoundingClientRect();
      options.minute = Math.max(
        1,
        Math.min(30, Math.floor((30 * (e.clientX - r.x)) / r.width) + 1),
      );
      updateMinute();
    };
    $("chart").onpointermove = (e) => {
      if (e.pointerType === "mouse") pick(e);
    };
    $("chart").onclick = (e) => {
      pick(e);
      updateURL();
    };
    drawTrend();
  }
  function sync() {
    document
      .querySelectorAll("#timing [data-switch]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(options[b.dataset.switch]) === b.dataset.value,
        ),
      );
    document
      .querySelectorAll("#timing [data-setting]")
      .forEach((s) => (s.value = options[s.dataset.setting]));
    $("whichFeed").hidden = options.layout !== "dual";
    $("longRuns")
      .querySelectorAll("button")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(block(options.provider, options.repeat)) === b.dataset.block,
        ),
      );
    $("signal").textContent = [
      options.provider,
      t("r" + options.repeat),
      t(options.layout),
      channel(options.focus),
    ].join(" · ");
  }
  let followUp;
  function verifySwap(d) {
    const integer = (n) => Number.isSafeInteger(n) && n >= 0;
    const sameRatio = (n, base, value) =>
      base === 0
        ? value === null
        : Number.isFinite(value) && Math.abs(n / base - value) < 0.00000051;
    const alternating = [
      "dual",
      "swapped",
      "swapped",
      "dual",
      "dual",
      "swapped",
      "swapped",
      "dual",
    ];
    if (
      d.schema !== 1 ||
      d.trials !== 8 ||
      !Array.isArray(d.crossover) ||
      d.crossover.length !== 8 ||
      !/^[0-9a-f]{40}$/.test(d.revision) ||
      d.disagreements !== 0 ||
      d.sources["research/cadence-plan.json"] !==
        report.sources["research/cadence-plan.json"]
    )
      throw Error();
    for (const [i, r] of d.crossover.entries()) {
      const layout = alternating[i],
        blockNumber = Math.floor(i / 2) + 1;
      const expectedClips =
        layout === "dual"
          ? ["roof", "tipper", "backward", "forward"]
          : ["roof", "tipper", "forward", "backward"];
      if (
        r.layout !== layout ||
        r.trial !== i + 1 ||
        r.channels.length !== 4 ||
        r.policy !== "deadline" ||
        r.seconds !== 75 ||
        r.block !== blockNumber ||
        r.provider !== ["WASM", "WebGPU", "WebGPU", "WASM"][blockNumber - 1]
      )
        throw Error();
      for (const [idx, c] of r.channels.entries()) {
        if (c.clip !== expectedClips[idx] || c.channel !== idx + 1)
          throw Error();
        if (idx < 2) continue;
        const m = c.motion,
          y = c.cycles;
        if (
          ![
            m.visible,
            m.eligible,
            m.fresh,
            m.reused,
            y.complete,
            y.withoutFresh,
            c.loops,
          ].every(integer) ||
          m.visible > m.eligible ||
          m.visible !== m.fresh + m.reused ||
          y.withoutFresh > y.complete ||
          !sameRatio(m.fresh, r.seconds, m.freshHz) ||
          !sameRatio(m.visible, m.eligible, m.visiblePerEligible) ||
          (y.complete === y.withoutFresh
            ? y.firstNewMS.p50 !== null
            : !Number.isFinite(y.firstNewMS.p50))
        )
          throw Error();
      }
    }
  }
  function posePair(r) {
    return ["forward", "backward"].map((clip) =>
      r.channels.find((c) => c.clip === clip),
    );
  }
  function difference(r) {
    const [f, b] = posePair(r).map((c) =>
      div(c.motion.visible, c.motion.eligible),
    );
    return f === null || b === null || !r.validProvider ? null : 100 * (f - b);
  }
  function saveSwap() {
    const data = [
      [
        "trial",
        "requested",
        "matched_provider",
        "layout",
        "channel",
        "clip",
        "visible",
        "eligible",
        "forward_minus_backward_pp",
        "gap_p95_ms",
        "fresh_per_s",
        "loop_restarts",
        "complete_loops",
        "loops_without_new_score",
        "first_new_median_media_ms",
      ],
    ];
    for (const r of followUp.crossover) {
      for (const c of posePair(r)) {
        data.push([
          r.trial,
          r.provider,
          r.validProvider,
          r.layout,
          c.channel,
          c.clip,
          c.motion.visible,
          c.motion.eligible,
          fixed(difference(r), 4),
          c.gapMS.p95,
          c.motion.freshHz,
          c.loops,
          c.cycles.complete,
          c.cycles.withoutFresh,
          c.cycles.firstNewMS.p50,
        ]);
      }
    }
    const file = new Blob(
      [data.map((r) => r.join(",")).join("\r\n") + "\r\n"],
      { type: "text/csv;charset=utf-8" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "channel-swap.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function swapContent() {
    const host = $("swapContent");
    if (!host) return;
    if (followUp === undefined) {
      host.innerHTML = `<p>${t("loading")}</p>`;
      return;
    }
    if (!followUp) {
      host.innerHTML = `<p>${t("loadError")} <button id="retrySwap">${t("retry")}</button></p>`;
      $("retrySwap").onclick = loadSwap;
      return;
    }
    const lane = (
      c,
    ) => `<span class="swapLane ${c.clip}"><span>${channel(c.channel)}</span>
      <span class="smallBar" aria-hidden="true"><i style="width:${100 * (c.motion.visiblePerEligible || 0)}%"></i></span>
      <b>${pct(c.motion.visiblePerEligible)}</b></span>`;
    const summary = (r) => {
      const [f, b] = posePair(r),
        delta = difference(r);
      const gap =
        delta === null
          ? "—"
          : (delta > 0 ? "+" : "") + fixed(delta, 1) + " " + t("points");
      const caption = `${t("trial")} ${r.trial} · ${r.provider}`;
      return `<details class="swapRow" id="swap-${r.trial}" data-swap="${r.trial}"${location.hash === "#swap-" + r.trial ? " open" : ""}><summary><span class="swapTrial"><b>${r.trial} · ${r.provider}</b> <small>${t(r.layout === "dual" ? "originalOrder" : "swappedOrder")}</small></span>
      <span class="swapPair"><span><small>${t("forward")}</small>${lane(f)}</span>
      <span><small>${t("backward")}</small>${lane(b)}</span></span>
      <strong class="swapGap">${gap}</strong></summary>
      ${r.validProvider ? "" : `<p>${t("fallback")}</p>`}
      ${table(
        [
          t("channel"),
          ...[f, b].map(
            (c) =>
              `${t(c.clip)} <span class="swapChannel">${channel(c.channel)}</span>`,
          ),
        ],
        [
          [
            "eligible",
            (c) => en(c.motion.visible) + " / " + en(c.motion.eligible),
          ],
          ["gap", (c) => ms(c.gapMS.p95)],
          ["rate", (c) => fixed(c.motion.freshHz, 2)],
          ["loop", (c) => en(c.loops)],
          ["cycles", (c) => en(c.cycles.complete)],
          ["noneFresh", (c) => en(c.cycles.withoutFresh)],
          ["firstFresh", (c) => ms(c.cycles.firstNewMS.p50)],
        ].map(([key, field]) => [t(key), field(f), field(b)]),
        caption,
      )}
      <a class="runTiming" href="${live("deadline", r)}">${t("runNow")} · ${caption} <span aria-hidden="true">↗</span></a>
      </details>`;
    };
    host.innerHTML = `<div class="swapLegend"><span>${t("forward")}</span><span>${t("backward")}</span><span>${t("swapDelta")}</span></div>
      <div class="swapList">${followUp.crossover.map(summary).join("")}</div>
      <p>${t("swapDetail")}</p><p>${t("swapLimit")}</p>
      <div class="references">
        <button type="button" id="downloadSwap">${t("download")}</button>
        <a href="outputs/crossover.json">${t("jumpSwap")} · JSON</a>
        <a href="${git}tree/${followUp.revision}">${t("version")} · ${followUp.revision.slice(0, 7)}</a>
      </div>`;
    for (const row of host.querySelectorAll("[data-swap]")) {
      row.addEventListener("toggle", () => {
        if (!row.isConnected) return;
        const key = "#" + row.id;
        const url = new URL(location.href);
        if (row.open) url.hash = key;
        else if (url.hash === key) url.hash = "swap";
        else return;
        history.replaceState(history.state, "", url);
      });
    }
    $("downloadSwap").onclick = saveSwap;
  }
  async function loadSwap() {
    followUp = undefined;
    swapContent();
    try {
      const response = await fetch("outputs/crossover.json");
      if (!response.ok) throw Error();
      const d = await response.json();
      verifySwap(d);
      followUp = d;
    } catch {
      followUp = null;
    }
    swapContent();
  }
  // A separate experiment. Its four runs are not pooled with the earlier schedules.
  const clockProof = JSON.parse($("clockEvidence").textContent);
  let chosenClock = choose("clockChannel", [1, 2, 3, 4], 4);
  const clockNames = ["fire", "vehicle", "ppe", "clockPose"];
  const clockName = (i) => channel(i) + " · " + t(clockNames[i - 1]);
  function clockSection() {
    const data = clockProof.overall;
    const suffix = lang() === "en" ? "" : "." + lang();
    const stat = (key, value, extra = "") =>
      `<div><dt>${t(key)}</dt><dd>${value}${extra}</dd></div>`;
    return `<section id="frame-time" class="timingPanel" aria-labelledby="clockHeading">
      <div class="ck-top">
      <div><div class="sectionTag">04　/　${t("clockDisclaimer")}　·　${t("clockLab")}</div>
      <h2 id="clockHeading">${t("clockTitle")}</h2></div>
      <a class="runTiming" id="startClocks" href="dispatch.html?clip=cadence&amp;policy=deadline&amp;clock=1&amp;lang=${lang()}">${t("clockLaunch")} ↗</a></div>
      <p>${t("clockIntro")}</p>
      <dl class="ck-stats">
        ${stat("clockMeasure", en(data.paired))}
        ${stat("clockAbs", ms(data.offset.p50 / 1000))}
        ${stat("clockP95", ms(data.offset.p95 / 1000))}
        ${stat("clockHalf", pct(data.outside / data.paired), `<small>${en(data.outside)} / ${en(data.paired)}</small>`)}
      </dl>
      <div class="ck-top">
        <h3 id="ck-focus">${t("clockChannel")}</h3>
        <div class="ck-pick" role="group" aria-labelledby="ck-focus">
          ${clockNames.map((_, index) => `<button type="button" data-clock-pick="${index + 1}">${clockName(index + 1)}</button>`).join("")}
        </div>
      </div>
      <div class="ck-table" id="clockRows" aria-live="polite"></div>
      <p class="ck-reading">${t("clockExplain")}</p>
      <div class="ck-delay"><span>${t("clockDelay")} <b>${ms(data.elapsed.p50 / 1000)}</b></span>
        <p>${t("clockCaveat")}</p></div>
      <div class="ck-links">
        <a href="${git}blob/main/docs/frame-clock${suffix}.md">${t("clockGuide")} ↗</a>
        <a href="${git}blob/main/outputs/frame-clock.json">${t("clockReport")} ↗</a>
        <a href="${git}blob/main/research/frame-clock-runs.json">${t("clockRecords")} ↗</a>
      </div>
    </section>`;
  }
  function compareClock() {
    const controls = $("frame-time").querySelectorAll("[data-clock-pick]");
    for (const b of controls) {
      b.setAttribute(
        "aria-pressed",
        String(+b.dataset.clockPick === chosenClock),
      );
    }
    const rows = clockProof.trials;
    const cell = (n, label, metric, full) =>
      `<div class="ck-cell ck-${metric}"><small>${t(metric === "offset" ? "clockOffset" : "clockUpdates")}</small><div class="ck-bar" aria-hidden="true"><i style="width:${(100 * n) / full}%"></i></div><b>${label}</b></div>`;
    $("clockRows").innerHTML =
      `<div class="ck-head"><b>${clockName(chosenClock)}</b><span>${t("clockUpdates")}</span><span>${t("clockOffset")}</span></div>` +
      rows
        .map((r) => {
          const c = r.perChannel[chosenClock - 1];
          return `<div class="ck-row" data-trial="${r.slot}"><span><small>${String(r.slot).padStart(2, "0")}</small> ${t(r.policy)}</span>
          ${cell(c.updates, en(c.updates), "updates", 200)}
          ${cell(c.offset, ms(c.offset / 1000), "offset", 200000)}
          </div>`;
        })
        .join("");
  }

  // The follow-up sweeps all three scroll positions on the same channel.
  const viewProof = $("viewportEvidence")
    ? JSON.parse($("viewportEvidence").textContent)
    : null;
  let viewChoice = "top",
    chosenSession = 0;
  const viewPositions = ["top", "all", "bottom"];
  const positionLabel = (k) =>
    t({ top: "vTop", all: "vAll", bottom: "vBottom" }[k]);
  function viewSection() {
    if (!viewProof) return "";
    const suffix = lang() === "en" ? "" : "." + lang();
    return `<section id="viewport-test" class="timingPanel" aria-labelledby="vp-title">
      <div class="sectionTag">05　/　${t("vPilot")}</div>
      <h2 id="vp-title">${t("vTitle")}</h2>
      <p>${t("vIntro")}</p>
      <div class="vp-actions">
        <div role="group" aria-label="${t("vPosition")}">${viewPositions.map((k) => `<button type="button" data-viewport="${k}">${positionLabel(k)}</button>`).join("")}</div>
        <label><span>${t("vSessions")}</span> <select id="vp-session">
          <option value="0">${t("vSummary")}</option>
          ${viewProof.orders.map((_, i) => `<option value="${i + 1}">${t("vOne")} ${i + 1}</option>`).join("")}
        </select></label>
      </div>
      <div id="vp-data" aria-live="polite"></div>
      <p class="vp-foot">${t("vScope")}</p>
      <div class="ck-links">
        <a href="${git}blob/main/docs/frame-clock${suffix}.md">${t("clockGuide")} ↗</a>
        <a href="${git}blob/main/outputs/viewport-study.json">${t("vReport")} ↗</a>
        <a href="${git}blob/main/research/viewport-runs.json">${t("vRecords")} ↗</a>
      </div>
    </section>`;
  }
  function showViewport() {
    if (!viewProof) return;
    const panel = $("viewport-test");
    for (const b of panel.querySelectorAll("[data-viewport]")) {
      b.setAttribute("aria-pressed", String(b.dataset.viewport === viewChoice));
    }
    $("vp-session").value = String(chosenSession);
    const current = (c) => (chosenSession ? c.runs[chosenSession - 1] : c);
    const amount = (n, sign = false) =>
      n === null ? "—" : (sign && n > 0 ? "+" : "") + fixed(n / 1000, n % 100 === 0 ? 1 : 2);
    const timeline = chosenSession
      ? viewProof.orders[chosenSession - 1].map(positionLabel).join(" → ")
      : t("vSummary");
    const tiles = viewProof.channels
      .map((c) => {
        const k = c.channel,
          visible =
            viewChoice === "all" || (viewChoice === "top" ? k <= 2 : k > 2);
        const r =
          current(c)[
            viewChoice === "all" ? "all" : visible ? "visible" : "outside"
          ];
        return `<div class="vp-tile" data-visible="${visible}" data-vp-channel="${k}">
       <b>${clockName(k)}</b>
       <span class="vp-state">${t(visible ? "vChosen" : "vOutside")}</span>
       <strong>${r.offset === null ? "—" : amount(r.offset) + " ms"}</strong>
       <small>${en(r.n)}${lang() === "en" ? " " : ""}${t("vCount")}</small>
      </div>`;
      })
      .join("");
    const entries = viewProof.channels
      .map((c) => {
        const d = current(c);
        return `<tr><th scope="row">${channel(c.channel)}</th>
        <td>${amount(d.visible.offset)}</td><td>${amount(d.outside.offset)}</td>
        <td>${amount(d.pairedUS, true)}</td></tr>`;
      })
      .join("");
    const shifts = viewProof.channels
      .map((c) => current(c).pairedUS)
      .filter(Number.isFinite);
    const more = chosenSession
      ? shifts.filter((n) => n > 0).length
      : viewProof.totals.larger;
    const pairs = chosenSession ? shifts.length : viewProof.totals.comparisons;
    $("vp-data").innerHTML = `<div class="vp-layout">
      <div class="vp-graph">
        <div class="vp-line"><b>${t("clockDisclaimer")}</b><span>${timeline}</span></div>
        <div class="vp-grid" data-position="${viewChoice}">${tiles}</div>
        <p>${t("vHelp")}</p>
      </div>
      <div class="vp-diff">
        <table><caption>${t("vPairs")} · ms</caption>
         <thead><tr><th scope="col">${t("vChannel")}</th><th scope="col">${t("vOn")}</th><th scope="col">${t("vOff")}</th><th scope="col">${t("vChange")}</th></tr></thead>
         <tbody>${entries}</tbody></table>
        <div class="vp-score"><strong>${more} / ${pairs}</strong><span>${t("vDirection")}</span></div>
        <p>${t("vPairRule")}</p>
      </div>
    </div>`;
  }

  function methods() {
    const release = git + "releases/download/browser-timing-v1/";
    const path = lang() === "en" ? "" : "." + lang();
    return `<div class="sectionTag">04　/　${t("jumpMethod")}</div><h2>${t("method")}</h2>
      <dl class="readings totals">
      <div><dt>${t("trials")}</dt><dd>${en(report.trials)}</dd></div>
      <div><dt>${t("measurements")}</dt><dd>${en(report.updates)}</dd></div>
      <div><dt>${t("mismatch")}</dt><dd>${en(report.disagreements)}</dd></div>
      </dl>
      <p>${t("scope")} ${t("measure")}</p>
      <p class="rig">Apple M4 Pro · 64 GB · macOS 27.2.1 · Chrome ${report.chrome[0]} · ONNX Runtime Web 1.22.0</p>
      <div class="references">
        <a href="${git}blob/main/docs/channel-cadence${path}.md">${t("guide")} ↗</a>
        <a href="outputs/cadence.json">${t("data")} · JSON</a>
        <a href="${git}tree/${report.revision}">${t("version")} · ${report.revision.slice(0, 7)}</a>
        <a href="${git}blob/main/media/SOURCES${path}.md">${t("sourceList")} ↗</a></div>
      <article class="timingRelease" aria-labelledby="releaseTitle">
        <div>
          <h3 id="releaseTitle">${t("releaseTitle")}</h3>
          <p>${t("releaseBody")}</p>
          <div class="references">
            <a href="${git}blob/browser-timing-v1/data/browser-timing-v1/README${path}.md">${t("releaseGuide")} ↗</a>
            <a href="${release}all-channels.csv">${t("releaseChannels")} · CSV</a>
            <a href="${release}minute-totals.csv">${t("releaseMinutes")} · CSV</a>
            <a href="${git}releases/tag/browser-timing-v1">${t("releaseFiles")} ↗</a>
          </div>
        </div>
        <a class="getTimingZip" href="${release}aetherion-browser-timing-v1.zip">
          <span>${t("releaseGet")} ↓</span>
          <small>v1 · 6.7 MB · Python 3.10+</small>
        </a>
      </article>`;
  }
  function render() {
    stopTrace();
    document.title = t("meta") + " · Aetherion Edge Vision";
    if (!report) {
      if (error) {
        root.innerHTML = `<div id="pending" role="alert"><p>${t("loadError")}</p>
          <button id="retry">${t("retry")}</button> <a href="dispatch.html?clip=cadence&amp;lang=${lang()}">${t("monitor")} →</a></div>`;
        $("retry").onclick = load;
      } else {
        root.innerHTML = `<div id="pending" role="status">${t("loading")}</div>`;
      }
      return;
    }
    root.innerHTML = `
      <div class="timingHero">
        <div class="recordStamp"><b>${t("recorded")}</b><span>${t("setup")}</span></div>
        <h1>${t("title")}</h1>
        <p>${t("intro")}</p>
        <div class="quickLinks">
          <a href="#window">${t("jumpWindow")} ↓</a>
          ${WorkerResults.jump()}
          ${WorkerMinutes.jump()}
          ${SlotResults.jump()}
          <a href="#long">${t("jumpLong")} ↓</a>
          <a href="#swap">${t("jumpSwap")} ↓</a>
          <a href="#frame-time">${t("clockLink")} ↓</a>
          ${viewProof ? `<a href="#viewport-test">${t("vLink")} ↓</a>` : ""}
          <a href="#method">${t("jumpMethod")} ↓</a>
          <button id="copyRun" type="button" aria-live="polite">${t("copy")}</button>
        </div>
      </div>
      <div id="settingsBar" class="timingPanel">
        ${segments("provider", "backend", providers, providers)}
        ${select("layout", "inputs", layouts, layouts.map(t))}
        ${select("repeat", "repetition", [1, 2], [t("r1"), t("r2")])}
        <div id="whichFeed" hidden>${segments("focus", "poseFeed", [3, 4], [channel(3), channel(4)])}</div>
      </div>
      <div id="signal" role="status"></div>
      <div id="compareBody"></div>
      <section id="window" class="timingPanel" aria-labelledby="windowTitle">
        <div class="sectionTag">01　/　${t("explore")}</div>
        <h2 id="windowTitle">${t("opportunity")}</h2>
        <p>${t("whatIf")}</p>
        <div class="whatControls">
          ${segments("duration", "duration", [250, 500, 1000, 1500, 2000], ["0.25 s", "0.5 s", "1 s", "1.5 s", "2 s"])}
          ${segments("hits", "hits", [1, 2], [t("once"), t("twice")])}
        </div>
        <div id="windowRun"></div>
        <div id="coverageRows" aria-live="polite"></div>
        <p>${t("estimate")}</p>
      </section>
      <section id="long" class="timingPanel" aria-labelledby="longTitle">
        <div class="sectionTag">02　/　${t("recorded")}</div>
        <h2 id="longTitle">${t("sustained")}</h2>
        <p>${t("longDetail")}</p>
        <div id="longRuns" role="group" aria-label="${t("repetition")}">
        ${report.soak
          .map((r) => {
            const label = block(r.provider, 1) === r.block ? "r1" : "r2";
            const status = !r.validProvider
              ? "fallback"
              : r.gate.passed
                ? "success"
                : "shortfall";
            return `<button type="button" data-block="${Number(r.block)}"><b>${r.provider} · ${t(label)}</b>
          <span class="${status}">${status === "success" ? "✓" : "×"} ${t(status)}</span></button>`;
          })
          .join("")}</div>
        <div id="longData"></div>
      </section>
      <section id="swap" class="timingPanel" aria-labelledby="swapTitle">
        <div class="sectionTag">03　/　${t("explore")}　·　8 × 75 s</div>
        <h2 id="swapTitle">${t("swapTitle")}</h2>
        <p>${t("swapIntro")}</p><div id="swapContent"></div>
      </section>
      ${clockSection()}
      ${viewSection()}
      ${SlotResults.section()}
      ${WorkerResults.section()}
      ${WorkerMinutes.section()}
      <section id="method" class="timingPanel">${methods()}</section>
      <p class="timingFooter">${t("accuracy")}</p>`;
    compareClock();
    showViewport();
    SlotResults.mount();
    WorkerResults.mount();
    WorkerMinutes.mount();
    $("copyRun").onclick = share;
    sync();
    comparison();
    opportunities();
    longContent();
    swapContent();
  }
  function set(key, next) {
    if (options[key] === next) return;
    options[key] = next;
    if (options.layout !== "dual") options.focus = 4;
    sync();
    if (key === "metric") drawTrend();
    else if (key === "duration" || key === "hits") opportunities();
    else {
      comparison();
      if (key === "provider" || key === "repeat") {
        opportunities();
        longContent();
      }
    }
    updateURL();
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (viewPositions.includes(b.dataset.viewport)) {
      viewChoice = b.dataset.viewport;
      showViewport();
      return;
    }
    if (b.dataset.clockPick) {
      chosenClock = +b.dataset.clockPick;
      compareClock();
      return;
    }
    if (b.dataset.switch) {
      const name = b.dataset.switch;
      set(
        name,
        typeof options[name] === "number"
          ? Number(b.dataset.value)
          : b.dataset.value,
      );
    }
    if (b.dataset.block) {
      const run = report.soak.find((r) => String(r.block) === b.dataset.block);
      options.repeat = block(run.provider, 1) === run.block ? 1 : 2;
      options.provider = run.provider;
      sync();
      comparison();
      opportunities();
      longContent();
      updateURL();
    }
  });
  root.addEventListener("change", (e) => {
    if (e.target.id === "vp-session") {
      chosenSession = +e.target.value;
      showViewport();
      return;
    }
    const key = e.target.dataset.setting;
    if (key)
      set(
        key,
        typeof options[key] === "number"
          ? Number(e.target.value)
          : e.target.value,
      );
  });
  // Localized line lengths can change the position of a deep link by an
  // entire screen on mobile. Restore the target once both loads have settled.
  let initialAnchor = location.hash.slice(1);
  function revealTarget() {
    if (!initialAnchor || !report || followUp === undefined) return;
    if (!window.visionText && document.readyState !== "complete") return;
    const target = /^swap-[1-8]$/.test(initialAnchor)
      ? $(initialAnchor) || $("swap")
      : [
            "long",
            "window",
            "method",
            "swap",
            "frame-time",
            "viewport-test",
            "reserve",
            "sampling",
            "workers",
            "worker-minutes",
          ].includes(initialAnchor)
        ? $(initialAnchor)
        : null;
    initialAnchor = "";
    target?.scrollIntoView();
  }
  addEventListener("visionlanguage", () => {
    render();
    revealTarget();
  });
  addEventListener("load", revealTarget, { once: true });
  async function load() {
    error = false;
    render();
    try {
      const [response] = await Promise.all([
        fetch("outputs/cadence.json"),
        WorkerMinutes.load(),
      ]);
      if (!response.ok) throw Error();
      const data = await response.json();
      if (
        data.schema !== 1 ||
        data.previewMS !== 8000 ||
        !/^[0-9a-f]{40}$/.test(data.revision) ||
        !/^\d+(\.\d+){3}$/.test(data.chrome[0]) ||
        !data.soak.every(
          (r) =>
            providers.includes(r.provider) &&
            r.channels.length === 4 &&
            r.channels.every((c) => c.minutes.length === 30),
        ) ||
        !data.matrix.every(
          (r) =>
            providers.includes(r.provider) &&
            policies.includes(r.policy) &&
            layouts.includes(r.layout) &&
            r.channels.every(
              (c) =>
                Array.isArray(c.preview) && Object.hasOwn(focusClips, c.clip),
            ),
        )
      )
        throw Error();
      report = data;
      render();
      await loadSwap();
      revealTarget();
    } catch {
      error = true;
      report = null;
      render();
    }
  }
  load();
})();
