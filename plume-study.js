// Re-aggregate published observation scores. Never fetch or decode the study videos.
"use strict";
window.PlumeStudy = ({
  $,
  t,
  lang,
  s,
  sides,
  title,
  chosen,
  methods,
  changeView,
  controls,
  remember,
  info,
}) => {
  const C = PlumeCore,
    P = PlumePaint;
  const digest =
    "939de2764ed1d571f18c06939284257f018719cf80903363d1f8bf51f8b915dc";
  const source = "outputs/plume.json";
  const refs =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
  let data,
    busy = false,
    failed = false,
    entries = [],
    selected,
    index = 0;
  const tag = (word, on) => `<strong data-result="${word}">${on}</strong>`;
  const status = (v) => (v < 0 ? "hold" : v === 1 ? "hit" : "none");
  const rate = (v, n) => (n ? Math.round((1000 * v) / n) / 10 + "%" : "—");
  const fraction = (v, n) => `<b>${v}<small> / ${n}</small></b>`;
  const known = (v, n) => (n ? rate(v, n) : t("undefined"));
  const rows = (label, r, kind) => {
    const count = r[kind],
      n = r[kind === "TP" ? "P" : "N"];
    return `<div class="pl-rate" data-k="${kind}"><div><span>${t(label)}</span>${fraction(count, n)}</div><div><i style="width:${(count * 100) / n}%"></i></div></div>`;
  };
  function card(r) {
    return (
      rows("positives", r, "TP") +
      rows("negatives", r, "FP") +
      `<dl><div><dt>${t("recall")}</dt><dd>${rate(r.TP, r.P)}</dd></div><div><dt>${t("precision")}</dt><dd>${known(r.TP, r.TP + r.FP)}</dd></div><div><dt>${t("deferred")}</dt><dd>${r.heldP + r.heldN}</dd></div></dl>`
    );
  }
  function pair(a, b, summary) {
    const list = ["both", "loss", "gain", "neither", "held"];
    const n = t(s.task + "Noun");
    const sentence = t("compareText", {
      name: n,
      noun: n,
      n: a.N,
      a: a.FP,
      b: b.FP,
    });
    const line = (
      kind,
    ) => `<div class="pl-paired"><strong>${t(kind)}</strong><div>
 ${list.map((k) => `<span data-kind="${k}"><b>${summary[kind][k]}</b>${t(k)}</span>`).join("")}</div></div>`;
    return `<section class="pl-block pl-decision">
 <h2>${t("pairTitle")}</h2><p id="plVerdict" aria-live="polite">${sentence}</p>
 ${line("pos")}${line("neg")}<p>${t("transition")}</p>
 <p class="pl-flag">${t("signalNote")}</p></section>`;
  }
  function configure(id, items, current) {
    const el = $(id);
    el.replaceChildren(...items.map(([k, v]) => new Option(v, k)));
    el.value = String(current);
  }
  function top() {
    const preset =
      s.models.every((k, i) => k === info.tasks[s.task].primaryPair[i]) &&
      s.cut === 2500 &&
      s.rule === "confirm" &&
      s.step === 1 &&
      !s.rulePair;
    const control = (name, label, hidden) =>
      `<label class="pl-tight" ${hidden ? "hidden" : ""}><span>${t(label)}</span><select id="pl${name}"></select></label>`;
    $("StudyControls").innerHTML = `<div class="pl-inline">
 ${control("StRule", "test", s.rulePair)}
 ${control("Rate", "rate", false)}
 ${control("Phase", "phase", s.step === 1)}
 </div><strong>${t(preset ? "baselineTag" : "explore")}</strong>`;
    configure(
      "StRule",
      C.rules.map((v) => [v, t(v)]),
      s.rule,
    );
    configure(
      "Rate",
      [
        [1, "5 Hz"],
        [5, "1 Hz"],
      ],
      s.step,
    );
    configure(
      "Phase",
      Array.from({ length: 5 }, (_, i) => [i, i * 200 + " ms"]),
      s.offset,
    );
    $("StRule").onchange = (e) => {
      s.rule = e.target.value;
      refresh();
    };
    $("Rate").onchange = (e) => {
      s.step = Number(e.target.value);
      s.offset = 0;
      refresh();
    };
    $("Phase").onchange = (e) => {
      s.offset = Number(e.target.value);
      refresh();
    };
  }
  function two(step = s.step, offset = s.offset) {
    const pair = (i) => ({ ...chosen(i), step, offset });
    return C.duo(data.clips, s.task, pair(0), pair(1));
  }
  function groups() {
    const results = Array.from({ length: 5 }, (_, i) => two(5, i));
    const line = (
      d,
      i,
    ) => `<button type="button" id="plShift${i}" data-offset="${i}" aria-pressed="${s.step === 5 && s.offset === i}">
 <b>${i * 200} ms</b>
 ${[d.a, d.b].map(({ totals: r }, j) => `<span data-side="${sides[j]}"><strong>${sides[j]}</strong><span>${t("posShort")} ${r.TP}/${r.P}</span><span>${t("negShort")} ${r.FP}/${r.N}</span><span>${t("deferred")} ${r.heldN + r.heldP}</span></span>`).join("")}</button>`;
    return `<section class="pl-block"><h2>${t("phaseTitle")}</h2><p>${t("phaseHelp")}</p><div class="pl-shifts">${results.map(line).join("")}</div>
 <button type="button" id="plFast">${t("backRate")}</button></section>`;
  }
  function allRows() {
    const table = methods()
      .map((k) => {
        const metrics = C.rules
          .map((rule) => {
            const r = C.evaluate(data.clips, s.task, k, {
              ...chosen(0),
              rule,
            }).totals;
            return `<div><strong>${t(rule)}</strong><span>${t("posShort")} ${r.TP}/${r.P}</span><span>${t("negShort")} ${r.FP}/${r.N}</span><span>${t("deferred")} ${r.heldP + r.heldN}</span></div>`;
          })
          .join("");
        return `<div class="pl-allrow"><b>${title(k)}</b>${metrics}</div>`;
      })
      .join("");
    return `<section class="pl-block"><h2>${t("allModels")}</h2><p>${t("caption")}</p><div>${table}</div></section>`;
  }
  const selectEntry = (e) =>
    s.filter === "all" ||
    e.kind === s.filter ||
    (s.filter === "change" && e.a.verdict !== e.b.verdict) ||
    (s.filter === "gaps" && e.a.row.length > e.a.observed);
  function mark() {
    const e = selected;
    const k = e.a.row.length;
    const v = (i) => e[i].row[index];
    $("Probe").value = index;
    const stamp = t("sourceTime", {
      time: ((index * s.step + s.offset) / 5).toFixed(2),
    });
    $("Probe").setAttribute("aria-valuetext", stamp);
    $("ProbeResult").textContent = k
      ? stamp +
        "  ·  " +
        ["a", "b"]
          .map(
            (i) =>
              i.toUpperCase() +
              " " +
              (v(i) < 0 ? t("noSample") : (v(i) / 10000).toFixed(4)),
          )
          .join("  ·  ")
      : t("noPhase");
    for (const i of ["a", "b"]) {
      const m = $(i + "Trace").querySelector("i");
      if (m) m.style.left = ((index + 0.5) * 100) / k + "%";
    }
  }
  function inspect() {
    for (const b of $("TraceList").querySelectorAll("[data-row]"))
      b.setAttribute("aria-pressed", String(b.dataset.row === s.record));
    if (!entries.length) {
      $("ProbePanel").hidden = true;
      return;
    }
    const e = (selected =
      entries.find((v) => v.key === s.record) || entries[0]);
    const r = e.clip;
    const length = e.a.row.length;
    index = C.clamp(index, 0, Math.max(0, length - 1));
    const detail = (
      k,
      row,
    ) => `<div class="pl-line" data-side="${k.toUpperCase()}">
 <div><strong>${k.toUpperCase()}</strong><span>${t("events")} ${row.hits} / ${row.observed}</span>
 <span>${t("peak")} ${row.observed ? (row.peak / 10000).toFixed(4) : "—"}</span>
 ${tag(status(row.verdict), t(status(row.verdict)))}</div>
 <div id="pl${k}Trace" class="pl-big-wave"></div></div>`;
    $("ProbePanel").hidden = false;
    $("ProbePanel").innerHTML =
      `<div class="pl-trace-meta"><b>${e.key} · ${t(e.kind)}</b>
 <span>${t("span")} ${(r.durationMS / 1000).toFixed(3)} s</span><span>${t("frames")} ${r.decoded}</span><span>${t("declared")} ${r.declared}</span><span>${t("missing")} ${length - e.a.observed}</span></div>
 ${detail("a", e.a)}${detail("b", e.b)}
 <label class="pl-probe"><span>${t("watchScore")}</span><input type="range" id="plProbe" min="0" max="${Math.max(0, length - 1)}" step="1" ${length ? "" : "disabled"}/><output id="plProbeResult" for="plProbe"></output></label>
 <p>${t("legend")} ${t("clocks")}</p>`;
    for (const i of ["a", "b"])
      P.wave(
        $(i + "Trace"),
        e[i],
        s.cut,
        i === "a" ? 0 : 1,
        length ? index : -1,
      );
    $("Probe").oninput = (e) => {
      index = Number(e.target.value);
      mark();
    };
    mark();
  }
  function traces() {
    const list = $("TraceList");
    list.innerHTML =
      entries
        .map(
          (
            { key, kind, a, b },
            i,
          ) => `<button type="button" data-row="${key}" id="plClip${i}">
 <b>${key}</b><span>${t(kind + "Short")}</span>
 <span class="pl-mini" data-part="a"></span><span class="pl-mini" data-part="b"></span>
 <strong data-difference="${a.verdict !== b.verdict}">${t(C.category(a.verdict, b.verdict))}</strong>
 </button>`,
        )
        .join("") || `<p>${t("noRows")}</p>`;
    entries.forEach((e, i) =>
      ["a", "b"].forEach((k, j) =>
        P.wave(
          $("Clip" + i).querySelector('[data-part="' + k + '"]'),
          e[k],
          s.cut,
          j,
          -1,
          true,
        ),
      ),
    );
    if (!entries.some((e) => e.key === s.record)) {
      const pick =
        entries.find((e) => e.a.verdict !== e.b.verdict) || entries[0];
      s.record = pick?.key || "";
    }
    inspect();
  }
  function traceHeader() {
    return `<section class="pl-block">
 <h2>${t("traceTitle")}</h2><div class="pl-spread"><p>${t("voice")}</p>
 <label class="pl-tight"><span>${t("traceFilter")}</span><select id="plFilter"></select></label></div>
 <div id="plProbePanel"></div><p>${t("shortBar")}</p><div id="plTraceList"></div>
 </section>`;
  }
  function refresh() {
    const id = document.activeElement?.id;
    controls();
    draw();
    remember();
    if (id && document.getElementById(id))
      document.getElementById(id).focus({ preventScroll: true });
  }
  function draw() {
    if (s.view !== "study") return;
    top();
    if (!data) {
      sides.forEach((k) => $(k + "Stats").replaceChildren());
      $("Analysis").innerHTML = failed
        ? `<p role="alert">${t("fileError")}</p><button type="button" id="plRecount">${t("retry")}</button>`
        : `<p role="status">${t("loading")}</p>`;
      if (failed) $("Recount").onclick = open;
      return;
    }
    const d = two();
    const a = d.a.totals,
      b = d.b.totals;
    const clips = data.clips.filter((v) => v.task === s.task);
    entries = clips
      .map((v, i) => ({
        clip: v,
        key: v.key,
        kind: v.truth,
        a: d.a.rows[i],
        b: d.b.rows[i],
      }))
      .filter(selectEntry);
    $("AStats").innerHTML = card(a);
    $("BStats").innerHTML = card(b);
    const time =
      !s.rulePair && s.rule === "single"
        ? t("brief")
        : t("timeRule", {
            hz: 5 / s.step,
            gap: s.step === 1 ? "400 ms" : "2 s",
          });
    $("Analysis").innerHTML =
      `<div class="pl-meta"><b>${t("coverage", { p: a.P, n: a.N, k: a.P + a.N })}</b><span>${time}</span></div>
 <p class="pl-narrow">${t("limit")}</p>
 ${pair(a, b, d.paired)}
 ${traceHeader()}${groups()}${allRows()}
 <div class="pl-end">
 <a href="${source}">${t("traceData")} ↗</a>
 <a href="${refs}a788dd74fbe2466d186466d5d8d691aa5be1f683/research/plume-plan.json" rel="noreferrer">${t("studyPlan")} ↗</a>
 <button id="plToClip" type="button">${t("teaching")} →</button></div>`;
    configure(
      "Filter",
      ["all", "change", "pos", "neg", "gaps"].map((k) => [k, t(k)]),
      s.filter,
    );
    $("Filter").onchange = (e) => {
      s.filter = e.target.value;
      s.record = "";
      index = 0;
      refresh();
    };
    $("Fast").onclick = () => {
      s.step = 1;
      s.offset = 0;
      refresh();
    };
    $("ToClip").onclick = () => changeView("scene");
    for (const b of $("Analysis").querySelectorAll("[data-offset]"))
      b.onclick = () => {
        s.offset = Number(b.dataset.offset);
        s.step = 5;
        refresh();
      };
    $("TraceList").onclick = (e) => {
      const row = e.target.closest("[data-row]");
      if (!row) return;
      s.record = row.dataset.row;
      index = 0;
      inspect();
      remember();
      if ($("ProbePanel").getBoundingClientRect().top < 72)
        $("ProbePanel").scrollIntoView({ block: "start" });
    };
    traces();
  }
  async function open() {
    if (data || busy) {
      draw();
      return;
    }
    failed = false;
    busy = true;
    draw();
    try {
      const d = await C.json(source, digest);
      C.check(d.schema === 1 && d.plan === C.plan && d.clips.length === 49);
      data = d;
    } catch {
      failed = true;
    }
    busy = false;
    if (s.view === "study") {
      draw();
      remember();
    }
  }
  return { draw, open };
};
