(() => {
  "use strict";
  const core = window.CampusCore;
  const root = document.querySelector("#campus");
  const params = new URL(location.href).searchParams;
  const input = (k, options, fallback) =>
    options.find((v) => String(v) === params.get(k)) ?? fallback;
  let model = input("model", core.models, "scale");
  let subset = input("subset", core.groups, "small");
  let threshold = input("cut", core.cuts, 0.35);
  let second = input("t", core.seconds, 180);
  let pair = input(
    "pair",
    core.pairs.map((v) => v.join("-")),
    "full-squares",
  );
  let data,
    active,
    tick,
    worker,
    ticket = 0,
    timer,
    peer,
    playing = false;
  let route,
    preview = "previewWait",
    error = "",
    progress = "",
    overlay = "side",
    display = "pre",
    detailsOpen = false;
  let guide = "clean",
    split = 50,
    drag = null;
  const capsules = new Map();
  const art = [
    [
      "media/campus-17.jpg",
      "39e309cb80aa30e16267079b4145686586ab1d81c37a720fb0aa3e637f570f9c",
    ],
    [
      "media/campus-24.jpg",
      "23bb41aa8ea787bb4ad0a19fe7fb0aff450eae3a7b82b34a809894a4c8108ebf",
    ],
  ];
  const hash =
    "604a96c3b61de7c70f01824e9e90a8bd55642ce1d5b00514172e2e7b6c4d5aba";
  const lang = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (k) => window.CampusLabels[k][{ en: 0, ko: 1, ja: 2 }[lang()]];
  const $ = (id) => document.getElementById("cp-" + id);
  const modelName = (key) => data.models.find((m) => m.id === key).name;
  const titles = () => pair.split("-");
  const number = (v) =>
    new Intl.NumberFormat(lang(), {
      maximumFractionDigits: 1,
      minimumFractionDigits: 1,
    }).format(v);
  const signed = (v) => (v > 0 ? "+" + v : v < 0 ? "−" + -v : "0");
  const stamp = (s) => "03:" + String(s - 180).padStart(2, "0");
  const doc = () =>
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/two-views" +
    (lang() === "en" ? "" : "." + lang()) +
    ".md";
  const offline = () =>
    document.querySelector('meta[name="edge-study"][content="rtv4"]') !== null;
  const supported = () =>
    typeof OffscreenCanvas !== "undefined" &&
    typeof createImageBitmap === "function" &&
    !!window.crypto?.subtle &&
    !!window.Worker &&
    !!window.WebAssembly;
  const canRun = () =>
    !preview && supported() && (model !== "rtv4" || offline());
  const shown = () => display === "actual" && !!active;
  const busy = () => display === "progress";
  const icon = (shape) =>
    `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${shape}"/></svg>`;
  const btn = (id, label, x = "") =>
    `<button type="button" id="cp-${id}" ${x}>${label}</button>`;
  function address() {
    const url = new URL("campus.html", location.href);
    url.search = new URLSearchParams({
      lang: lang(),
      model,
      cut: String(threshold),
      subset,
      pair,
      t: String(second),
    });
    if (heightMode === "binary64") url.searchParams.set("height", "float");
    return url;
  }
  function sync() {
    history.replaceState(history.state, "", address());
  }
  function speak(s) {
    if ($("announce")) $("announce").textContent = s;
  }
  function focus(id) {
    if (id && document.getElementById(id))
      document.getElementById(id).focus({ preventScroll: true });
  }
  function pill(key, choices, value, text, label) {
    return `<div class="cp-control" role="group" aria-label="${t(label)}">
      <small>${t(label)}</small><div>${choices.map((x) => `<button type="button" id="cp-${key}-${x}" data-cp-${key}="${x}" aria-pressed="${x === value}">${text(x)}</button>`).join("")}</div></div>`;
  }
  function dropdown(key, options, value, title, label) {
    return `<label class="cp-select"><span>${t(title)}</span><select id="cp-${key}">${options.map((x) => `<option value="${x}" ${x === value ? "selected" : ""}>${label(x)}</option>`).join("")}</select></label>`;
  }
  function symbol(v) {
    const rects = core.crops(v);
    return `<svg viewBox="-1 -1 34 20" width="38" height="25" aria-hidden="true">
      ${rects.map(([x, y, w, h]) => `<rect x="${32 * x}" y="${18 * y}" width="${32 * w}" height="${18 * h}" rx=".4" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width=".95"/>`).join("")}</svg>`;
  }
  function layoutName(v, i, short = false) {
    const n = core.crops(v).length;
    return `<span class="cp-method cp-${i}">${symbol(v)}<b>${i ? "B" : "A"}</b> ${t(v)} ${short ? "" : `<small>· ${n}${lang() === "en" ? " " : ""}${t(n === 1 ? "callOne" : "callUnit")}</small>`}</span>`;
  }
  function controls() {
    return `<div class="cp-form" aria-label="${t("controls")}" role="group">
    ${pill("model", core.models, model, modelName, "model")}
    ${dropdown(
      "pair",
      core.pairs.map((r) => r.join("-")),
      pair,
      "choose",
      (k) => k.split("-").map(t).join("  /  "),
    )}
    ${dropdown("cut", core.cuts, threshold, "cut", (x) => x.toFixed(2))}
    ${pill("scope", core.groups, subset, t, "subset")}
    </div>`;
  }
  function getPair(cam, key = model) {
    const r = data.rows.find(
      (r) =>
        r.camera === cam &&
        r.model === key &&
        r.threshold === threshold &&
        r.subset === subset &&
        r.a + "-" + r.b === pair,
    );
    return { r, items: core.series(data, r).entries };
  }
  function times() {
    const list = core.cameras.map((c) => getPair(c).items);
    return `<div class="cp-clock">
     <div class="cp-bar"><div class="cp-time">
     ${btn("play", playing ? icon("M8 5v14m8-14v14") : icon("M7 4l12 8-12 8Z"), `aria-label="${t(playing ? "pause" : "play")}" aria-pressed="${playing}"`)}
     ${btn("before", icon("M14 6l-6 6 6 6"), `aria-label="${t("before")}" ${second === 180 ? "disabled" : ""}`)}
     <b id="cp-stamp">${stamp(second)}</b><span>/ 03:14</span>
     ${btn("after", icon("M10 6l6 6-6 6"), `aria-label="${t("after")}" ${second === 194 ? "disabled" : ""}`)}
     </div><span class="cp-sync">${t("sync")}</span>
     ${btn("diff", t("changed") + " ↗", changed() === null ? "disabled" : "")}</div>
     <div class="cp-track-label"><b>${t("delta")}</b><small>${t("deltaHelp")}</small></div>
     <div class="cp-track" role="group" aria-label="${t("delta")}">
      <div class="cp-edge" aria-hidden="true"><span>17</span><span>24</span><small>03:</small></div>
      ${core.seconds
        .map((s, j) => {
          const d = list.map((row) => row[j].matchedB - row[j].matchedA);
          const text = core.cameras
            .map((c, i) => t("view") + " " + c + " " + signed(d[i]))
            .join(" · ");
          return (
            (j % 5 === 0 && j
              ? '<div class="cp-edge cp-extra" aria-hidden="true"><span>17</span><span>24</span><small>03:</small></div>'
              : "") +
            `<button type="button" id="cp-sec-${s}" data-time="${s}" aria-label="${stamp(s)} · ${text}" aria-pressed="${s === second}" tabindex="${s === second ? 0 : -1}">
          ${d.map((v) => `<span class="${v > 0 ? "gain" : v < 0 ? "loss" : "even"}">${signed(v)}</span>`).join("")}
          <small>${stamp(s).slice(-2)}</small></button>`
          );
        })
        .join("")}
      </div>
    </div>`;
  }
  function changed() {
    const series = core.cameras.map((c) => getPair(c).items);
    for (let d = 1; d < 15; d++) {
      const j = (second - 180 + d) % 15;
      if (series.some((v) => v[j].onlyA || v[j].onlyB)) return j + 180;
    }
    return null;
  }
  function previewTag(cam, i) {
    const tUS = data.frameErrorUS[cam][second - 180];
    return `<div class="cp-screen-label"><strong><span>${cam}</span> F2C${cam}</strong><small>${stamp(second)} · ${t("timing")} ${tUS > 0 ? "+" : ""}${number(tUS / 1000)} ms</small></div>`;
  }
  function counts(cam, i) {
    const live = shown(),
      tail = getPair(cam).items[second - 180],
      a = [tail.matchedA, tail.matchedB];
    return `<div class="cp-read" data-camera="${cam}">
       <small><b>F2C${cam}</b> ${live ? t("detections") : t("score")}</small>
       ${[0, 1].map((l) => `<div class="cp-${l}"><span>${l ? "B" : "A"}</span><strong>${live ? active.values[i][l].boxes.length : a[l]}</strong><small>${live ? number(active.values[i][l].ms) + " ms" : " / " + tail.reference}</small></div>`).join("")}
      </div>`;
  }
  function shot(cam, i) {
    const live = shown();
    const wipe = live && overlay === "curtain";
    const which = wipe
      ? [2]
      : live && overlay === "side"
        ? [0, 1]
        : live && overlay !== "original"
          ? [overlay === "sideA" ? 0 : 1]
          : [-1];
    const tail = getPair(cam).items[second - 180];
    return `<div class="cp-screen" data-camera="${cam}">${previewTag(cam, i)}
      <div class="cp-panes ${which.length === 2 ? "dual" : ""}">
        ${which
          .map(
            (layer) => `<div class="cp-view">
         ${preview ? `<div class="cp-empty">${t(preview)}</div>` : `<canvas width="960" height="540" aria-label="${t("view")} ${cam} · ${stamp(second)} · ${t(layer === -1 ? "preview" : "detections")}${layer < 0 ? "" : ", " + (wipe ? t("curtain") : t(titles()[layer]))}" id="cp-view-${cam}-${layer < 0 ? "x" : layer}" data-mark="${layer}" data-frame="${i}"></canvas>`}
        ${wipe ? [0, 1].map((k) => `<span class="cp-layer cp-${k} cp-drag-${k}">${k ? "B" : "A"} · ${active.values[i][k].boxes.length}</span>`).join("") : layer === -1 ? "" : `<span class="cp-layer cp-${layer}">${layer ? "B" : "A"} · ${active.values[i][layer].boxes.length}</span>`}</div>`,
          )
          .join("")}
      </div>
      ${live ? "" : `<div class="cp-at cp-states" role="group" aria-label="${t("now")}">${["both", "onlyA", "onlyB", "neither"].map((k) => `<span><i class="cp-${k}"></i>${t(k)} <b data-now="${k}">${tail[k]}</b></span>`).join("")}</div>`}
      ${trackingLink(cam)}
    </div>`;
  }
  function trackingLink(cam) {
    const from = Math.min(second, 193);
    const [a, b] = titles();
    const layout = b === "grid" ? a : b;
    const prompt = {
      en: "Test a tracking gap",
      ko: "1초 동안 추적 비교",
      ja: "1秒間の追跡を比較",
    }[lang()];
    const path = new URLSearchParams({
      lang: lang(),
      view: String(cam),
      model,
      layout,
      omit: "3",
      policy: "recovery",
      t: String(from),
    });
    return `<a class="cp-continuity" href="continuity.html?${path.toString().replaceAll("&", "&amp;")}">
        <b>${prompt} →</b><span>${stamp(from)}–${stamp(from + 1)} · ${t("pre")} · ${t(layout)} · ${t("small")} · 0.35</span>
    </a>`;
  }
  function board() {
    return `<div id="cp-board" class="cp-surface" data-type="${shown() ? "actual" : "pre"}">
       <div class="cp-bar">
         <div class="cp-chips"><strong class="cp-mode">${t(shown() ? "actual" : "pre")}</strong><span>${t("setting")} · ${t("preview")}</span></div>
         <div class="cp-methods" role="group" aria-label="${t("calls")}">${titles()
           .map((v, i) => layoutName(v, i))
           .join("")}</div>
       </div>
       <div class="cp-reads">${core.cameras.map(counts).join("")}</div>
       ${
         shown()
           ? `<div class="cp-toggles">${pill("overlay", ["original", "sideA", "sideB", "side", "curtain"], overlay, t, "visible")}<small>${t("liveWarn")}</small></div>
       ${overlay === "curtain" ? `<div class="cp-rail"><label for="cp-split">${t("reveal")}</label><b>A</b><input type="range" min="0" max="100" id="cp-split" value="${split}" /><b>B</b><output id="cp-number" for="cp-split">${split}%</output></div>` : ""}`
           : `<div class="cp-guidance">
       ${preview ? "" : pill("guide", ["clean", "cropA", "cropB"], guide, t, "geometry")}
       <button id="cp-equal" type="button" aria-pressed="${pair === "halves-squares"}">${t("newCut")} · ${t("halves")} / ${t("squares")}</button>
       ${preview ? "" : `<small class="cp-unmarked">${t("unmarked")}</small>`}</div>`
       }
       <div class="cp-screens">${core.cameras.map(shot).join("")}</div>
       ${times()}
    </div>`;
  }
  function localControls() {
    const status = error
      ? t(error)
      : busy()
        ? t(progress) + (peer ? " · " + peer : "")
        : shown()
          ? t("finished") +
            " · WASM · " +
            active.calls +
            (lang() === "en" ? " " : "") +
            t("callUnit")
          : "";
    const help = preview
      ? t(preview)
      : model === "rtv4" && !offline()
        ? t("local")
        : !supported()
          ? t("unavailable")
          : t("liveNote");
    return `<div class="cp-try">
      <div><h2>${t("real")}</h2><p>${help}</p><div id="cp-runtime" role="status">${status}</div></div>
      <div class="cp-actions">
      ${btn("run", busy() ? t("stop") : shown() ? t("again") : t("run") + " →", `class="${busy() ? "" : "primary"}" ${canRun() ? "" : "disabled"}`)}
      ${shown() ? btn("back", t("back")) : ""}
      ${preview === "previewOff" ? btn("retry-image", t("retry")) : ""}
      </div></div>`;
  }

  function outcome(cam) {
    const { r } = getPair(cam);
    const categories = ["both", "onlyA", "onlyB", "neither"];
    const x = [r.matchedA, r.matchedB],
      u = [r.unverifiedA, r.unverifiedB],
      ms = [r.medianUSA, r.medianUSB],
      p = [r.candidatesA, r.candidatesB];
    return `<div class="cp-surface cp-outcome" data-total="${cam}">
      <div class="cp-bar"><h3>F2C${cam}</h3><span>${t("reference")}　<b>${r.reference}</b></span></div>
      <div class="cp-bands" aria-hidden="true">${categories.map((k) => (r[k] ? `<i class="cp-${k}" style="flex:${r[k]}"></i>` : "")).join("")}</div>
      <div class="cp-states">${categories.map((k) => `<span><i class="cp-${k}"></i>${t(k)}　<b data-state="${k}">${r[k]}</b></span>`).join("")}</div>
      <table class="cp-table"><thead><tr><th scope="col">${t("allTimes")}</th>
      ${titles()
        .map(
          (v, i) =>
            `<th scope="col" class="cp-${i}">${i ? "B" : "A"} · ${t(v)}</th>`,
        )
        .join("")}
      </tr></thead><tbody>${[
        [t("score"), x.map((n) => `<b>${n}</b> / ${r.reference}`)],
        [t("candidates"), p],
        [t("extra"), u],
        [t("cpu"), ms.map((n) => number(n / 1000) + " ms")],
      ]
        .map(
          ([label, values]) =>
            `<tr><th scope="row">${label}</th>${values.map((v) => `<td>${v}</td>`).join("")}</tr>`,
        )
        .join("")}</tbody></table>
       <div class="cp-trends"><small>${t("seconds")}</small><div>${["more", "equal", "fewer"].map((k) => `<span>${t(k)} <b>${r[k]}</b></span>`).join("")}</div></div>
    </div>`;
  }
  function matrix() {
    return `<div class="cp-surface cp-models">
      <h2>${t("matrix")}</h2><p>${t("matrixNote")}</p>
      <div class="cp-modelhead"><span>${t("model")}</span>
      ${core.cameras.map((cam) => `<span>F2C${cam} · A → B</span>`).join("")}</div>
      ${core.models
        .map(
          (
            key,
          ) => `<button type="button" data-switch="${key}" id="cp-row-${key}" aria-pressed="${model === key}">
      <b>${modelName(key)}</b>
      ${core.cameras
        .map((cam) => {
          const { r } = getPair(cam, key);
          return `<span><span class="cp-sr">F2C${cam}</span>
          <span class="cp-scores"><strong>${r.matchedA}</strong> → <strong>${r.matchedB}</strong> / ${r.reference}</span>
          <span class="cp-bars" aria-hidden="true"><i style="width:${(100 * r.matchedA) / r.reference}%"></i><i style="width:${(100 * r.matchedB) / r.reference}%"></i></span>
        </span>`;
        })
        .join("")}</button>`,
        )
        .join("")}
    </div>`;
  }
  let bands;
  let heightMode = params.get("height") === "float" ? "binary64" : "records";
  function usePrecision(k) {
    if (!["records", "binary64"].includes(k)) return;
    heightMode = k;
    sync();
    render("cp-height-" + k);
  }
  function validateHeights(report, data) {
    const assert = (x) => {
      if (!x) throw Error("Height bin mismatch");
    };
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    assert(
      report.schema === 1 &&
        report.doi === data.doi &&
        report.sourceSHA256 === hash &&
        report.score === 0.35 &&
        report.iou === 0.5,
    );
    assert(
      report.calls === 1260 &&
        same(report.layouts, data.layouts) &&
        same(report.inclusiveBounds, [20, 40, 60]),
    );
    assert(report.records.length === 6);
    for (const [j, r] of report.records.entries()) {
      const name = core.models[Math.floor(j / 2)],
        cam = core.cameras[j % 2];
      assert(r.model === name && r.camera === cam && r.hist.length === 3);
      const counts = cam === 17 ? [26, 10, 1] : [19, 19, 7];
      assert(
        r.hist.every(
          (h, i) =>
            h.length === 16 &&
            h.every((v) => Number.isInteger(v) && v >= 0) &&
            h.reduce((a, b) => a + b) === counts[i],
        ),
      );
      const expected = data.frames
        .find((m) => m.model === name)
        .samples.filter((s) => s.camera === cam)
        .map((s) => s.counts[1].small);
      for (let i = 0; i < 16; i++)
        assert(
          r.hist.reduce((n, h) => n + h[i], 0) ===
            expected.reduce((n, h) => n + h[i], 0),
        );
    }
    assert(
      report.binary64.length === 6 &&
        report.heightArithmetic.binary64 === "float-endpoints" &&
        report.heightArithmetic.records === "source-decimal",
    );
    for (const [j, r] of report.binary64.entries()) {
      const d = report.records[j];
      assert(
        d.camera === r.camera &&
          d.model === r.model &&
          r.hist.length === 3 &&
          r.hist.every(
            (h) =>
              h.length === 16 && h.every((v) => Number.isInteger(v) && v >= 0),
          ),
      );
      const diff = r.hist.map((h, i) => h.map((v, b) => v - d.hist[i][b]));
      if (r.camera === 17) assert(same(d.hist, r.hist));
      else
        assert(
          diff[0].every((v) => v === 0 || v === 1) &&
            diff[0].reduce((n, v) => n + v, 0) === 1 &&
            diff[1].every((v, k) => v === -diff[0][k]) &&
            diff[2].every((v) => v === 0),
        );
    }
    return report;
  }
  function heightPanel() {
    const [a, b] = titles(),
      bit = (k) => 1 << data.layouts.indexOf(k);
    const gain = (h, x, y) =>
      h.reduce(
        (n, v, i) => n + (i & bit(x) && (!y || !(i & bit(y))) ? v : 0),
        0,
      );
    return `<section class="cp-surface cp-height" id="cp-bands">
    <div class="cp-bar"><h2>${t("heightTitle")}</h2><span class="cp-mode">${modelName(model)} · 0.35 · ${t("small")}</span></div>
    <p>${t("heightNote")}</p>
    <div class="cp-band-switch">${pill("height", ["records", "binary64"], heightMode, t, "arithmetic")}<p>${t("heightPrecision")}</p></div>
    <div class="cp-methods">${[a, b].map((v, i) => layoutName(v, i, true)).join("")}</div>
    <div class="cp-rows">${core.cameras
      .map((cam) => {
        const h = bands[heightMode].find(
          (r) => r.model === model && r.camera === cam,
        ).hist;
        return `<div class="cp-bins"><h3>F2C${cam}</h3>
      ${h
        .map((hist, j) => {
          const n = hist.reduce((s, v) => s + v),
            x = gain(hist, a),
            y = gain(hist, b);
          return `<div data-band="${cam}-${j}" class="cp-band">
         <strong>${j === 0 ? "≤ 20" : j === 1 ? "20 &lt; h ≤ 40" : "40 &lt; h ≤ 60"}</strong>
         <span><span>${t("onlyA")} <b data-count="onlyA">${gain(hist, a, b)}</b></span> · <span>${t("onlyB")} <b data-count="onlyB">${gain(hist, b, a)}</b></span></span>
         <div class="cp-levels">${[x, y]
           .map(
             (v, i) => `<div class="cp-level"><b>${i ? "B" : "A"}</b>
             <i aria-hidden="true"><i style="width:${(100 * v) / n}%"></i></i>
             <strong data-count="${i ? "b" : "a"}">${v} / ${n}</strong>
           </div>`,
           )
           .join("")}
         </div></div>`;
        })
        .join("")}</div>`;
      })
      .join("")}</div>
      <p class="cp-visibility">${t("heightLimits")}</p>
      ${btn("height-csv", t("heightCsv") + " · CSV ↓")}
    </section>`;
  }
  function summary() {
    return `<div class="cp-sum">
      <div class="cp-bar"><h2>${t("summary")}</h2>
       <div class="cp-chips"><strong class="cp-mode">${t("pre")}</strong><span>${modelName(model)} · ${threshold.toFixed(2)} · ${t(subset)}</span></div>
      </div>
      <p>${t("why")}</p>
      <div class="cp-panels">${core.cameras.map(outcome).join("")}</div>
      <div class="cp-warning">${t("unverified")}</div>
      ${matrix()}
      ${heightPanel()}
      <details id="cp-method" ${detailsOpen ? "open" : ""}><summary>${t("notice")}</summary>
        <div>${["sourceNote", "sampleNote", "timingNote"].map((k) => `<p>${t(k)}</p>`).join("")}</div>
      </details>
      <div class="cp-end">
       <a href="${doc()}">${t("paper")} ↗</a>
       <a href="catalog.html?lang=${lang()}#source-audit">${t("scenes")} →</a>
       <a href="parking.html?lang=${lang()}">${t("park")} →</a>
       <a href="outputs/two-view-study.json">JSON ↓</a>
      </div>
    </div>`;
  }
  function credits() {
    return `<div class="cp-credit"><a href="https://zenodo.org/records/3697806">ToCaDa 2.0.0</a> · Thierry Malon et al. (2018) · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · ${t("credit")}</div>`;
  }
  function draw() {
    if (preview) return;
    const j = second - 180;
    for (const canvas of root.querySelectorAll("canvas[data-frame]")) {
      const i = +canvas.dataset.frame,
        layer = +canvas.dataset.mark;
      const ctx = canvas.getContext("2d");
      const { width: w, height: h } = canvas;
      ctx.drawImage(
        capsules.get(i),
        w * (j % 3),
        h * Math.floor(j / 3),
        w,
        h,
        0,
        0,
        w,
        h,
      );
      if (!shown() || layer < 0) {
        if (guide !== "clean" && !shown()) {
          const n = guide === "cropA" ? 0 : 1;
          ctx.save();
          ctx.strokeStyle = n ? "#64ffce" : "#8dc7ff";
          ctx.lineWidth = 4;
          ctx.shadowColor = "#081827";
          ctx.shadowBlur = 3;
          ctx.fillStyle = n ? "#64ffce22" : "#8dc7ff22";
          for (const [x, y, a, b] of core.crops(titles()[n])) {
            ctx.fillRect(x * w, y * h, a * w, b * h);
            ctx.strokeRect(x * w + 2, y * h + 2, a * w - 4, b * h - 4);
          }
          ctx.restore();
        }
        continue;
      }
      function mark(k) {
        for (const [x, y, r, b] of active.values[i][k].boxes) {
          const pos = [x * w, y * h, (r - x) * w, (b - y) * h];
          ctx.strokeStyle = "#09202f";
          ctx.lineWidth = 6;
          ctx.strokeRect(...pos);
          ctx.strokeStyle = k ? "#64ffce" : "#8dc7ff";
          ctx.lineWidth = 3;
          ctx.strokeRect(...pos);
        }
      }
      if (layer !== 2) {
        mark(layer);
        continue;
      }
      const fence = (w * split) / 100;
      for (let k = 0; k < 2; k++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(k ? fence : 0, 0, k ? w - fence : fence, h);
        ctx.clip();
        mark(k);
        ctx.restore();
      }
      if (split > 0 && split < 100) {
        ctx.save();
        ctx.fillStyle = "#081421ab";
        ctx.fillRect(fence - 4, 0, 8, h);
        ctx.fillStyle = "#fff";
        ctx.fillRect(fence - 1.5, 0, 3, h);
        ctx.beginPath();
        ctx.arc(fence, h / 2, 22, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = "#0d2137";
        ctx.lineWidth = 3;
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (const n of [-1, 1]) {
          ctx.moveTo(fence + n * 5, h / 2 - 7);
          ctx.lineTo(fence + n * 12, h / 2);
          ctx.lineTo(fence + n * 5, h / 2 + 7);
        }
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  function render(id) {
    document.title = t("title") + " · Aetherion Edge Vision";
    if (!data) {
      root.innerHTML = `<h1>${t("title")}</h1><div role="status" class="cp-error">${t(route === "error" ? "readError" : "busy")}</div>
        ${route === "error" ? btn("retry", t("retry")) : ""} <a href="${doc()}">${t("paper")} ↗</a>`;
      return;
    }
    detailsOpen = $("method")?.open || false;
    root.innerHTML = `<div id="cp-lead">
      <div class="cp-hero"><div>
        <small class="cp-eyebrow">TOCADA　/　${t("eyebrow")}</small>
        <h1>${t("title")}</h1>
        <p>${t("intro")}</p>
      </div>
      <div class="cp-actions">
      ${btn("copy", icon("M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1") + t("copy"))}
      ${btn("export", t("export") + " · CSV ↓")}
      </div></div>
      <div id="cp-msg" role="status"></div>
      ${controls()}${board()}${localControls()}${credits()}</div>${summary()}
      <span id="cp-announce" class="cp-sr" role="status"></span>`;
    draw();
    focus(id);
  }
  function showCounts(id) {
    window.showResult?.(
      root.querySelector(".cp-reads"),
      document.getElementById(id),
    );
  }
  function pointOnly(id) {
    const box = $("board");
    if (!box || box.dataset.type !== "pre" || busy() || shown()) {
      render(id);
      return;
    }
    box.outerHTML = board();
    draw();
    focus(id);
  }
  function halt() {
    clearInterval(tick);
    playing = false;
  }
  function reset(dispose = false) {
    ticket++;
    clearTimeout(timer);
    if ((busy() || dispose) && worker) {
      worker.terminate();
      worker = null;
    }
    active = null;
    display = "pre";
    progress = "";
    error = "";
    peer = "";
  }
  function moveTo(s, id) {
    if (!core.seconds.includes(s)) return;
    halt();
    const prior = busy() || shown() || error;
    reset();
    second = s;
    sync();
    if (prior) render(id);
    else pointOnly(id);
    speak(stamp(s));
  }
  function toggle() {
    if (playing) {
      halt();
      pointOnly("cp-play");
      return;
    }
    reset();
    if (second === 194) second = 180;
    playing = true;
    sync();
    render("cp-play");
    tick = setInterval(() => {
      if (second < 194) second++;
      if (second === 194) halt();
      const id = $("board")?.contains(document.activeElement)
        ? document.activeElement.id
        : null;
      pointOnly(id);
      sync();
    }, 1000);
  }
  function validInference(message) {
    const valid = (box) =>
      Array.isArray(box) &&
      box.length === 5 &&
      box.every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
      box[0] < box[2] &&
      box[1] < box[3] &&
      box[4] >= threshold;
    return (
      Array.isArray(message.values) &&
      message.values.length === 2 &&
      message.values.every(
        (rows) =>
          Array.isArray(rows) &&
          rows.length === 2 &&
          rows.every(
            (row, j) =>
              row &&
              row.layout === titles()[j] &&
              Array.isArray(row.boxes) &&
              row.boxes.every(valid) &&
              Number.isFinite(row.ms) &&
              row.ms >= 0,
          ),
      )
    );
  }
  function viewError() {
    reset(true);
    error = "liveError";
    render("cp-run");
  }
  async function infer() {
    if (busy()) {
      reset(true);
      render("cp-run");
      speak(t("cancel"));
      return;
    }
    if (!canRun()) return;
    halt();
    reset();
    const run = ticket,
      at = second - 180;
    display = "progress";
    progress = "loading";
    render("cp-run");
    timer = setTimeout(() => {
      if (run === ticket) viewError();
    }, 120000);
    let images = [];
    try {
      if (!worker) worker = new Worker("campus-worker.js");
      const w = worker;
      w.onerror = (event) => {
        event.preventDefault();
        if (run === ticket) viewError();
      };
      w.onmessage = ({ data: r }) => {
        if (run !== ticket || w !== worker || !busy()) return;
        if (!r || r.type === "error") {
          viewError();
          return;
        }
        if (r.type === "result") {
          const n = titles().reduce(
            (sum, key) => sum + core.crops(key).length * 2,
            0,
          );
          if (
            r.calls !== n ||
            r.model !== model ||
            r.cut !== threshold ||
            r.provider !== "WASM" ||
            !validInference(r)
          ) {
            viewError();
            return;
          }
          clearTimeout(timer);
          display = "actual";
          active = r;
          overlay = "side";
          render("cp-run");
          speak(t("finished"));
          $("board").scrollIntoView({ block: "nearest" });
          return;
        }
        if (!["loading", "weights", "working"].includes(r.type)) return;
        progress = r.type;
        peer = r.total ? String(r.calls) + " / " + String(r.total) : "";
        if ($("runtime"))
          $("runtime").textContent = t(progress) + (peer ? " · " + peer : "");
      };
      for (const i of [0, 1]) {
        const bitmap = await createImageBitmap(
          capsules.get(i),
          960 * (at % 3),
          540 * Math.floor(at / 3),
          960,
          540,
        );
        images.push(bitmap);
        if (run !== ticket) return;
      }
      w.postMessage(
        { model, images, layouts: titles(), cut: threshold },
        images,
      );
      images = [];
    } catch {
      if (run === ticket) viewError();
    } finally {
      for (const bitmap of images) bitmap.close();
    }
  }

  async function copy() {
    const value = String(address());
    try {
      await navigator.clipboard.writeText(value);
      brief($("msg"), t("copied"), $("copy"));
    } catch {
      const field = document.createElement("input");
      field.readOnly = true;
      field.value = value;
      field.setAttribute("aria-label", t("manual"));
      brief($("msg"), "");
      $("msg").textContent = t("manual");
      $("msg").append(field);
      field.select();
    }
  }
  function heightCsv() {
    const rows = [
      "heightArithmetic,model,camera,heightExclusive,heightInclusive,reference,full,halves,squares,grid,overlapOnlyVsFull,fullOnlyVsOverlap,overlapOnlyVsHalves,halvesOnlyVsOverlap",
    ];
    for (const kind of ["records", "binary64"]) {
      for (const { model, camera, hist } of bands[kind]) {
        hist.forEach((bins, j) => {
          const count = (yes = 0, no = 0) =>
            bins.reduce(
              (s, n, i) => s + ((i & yes) === yes && !(i & no) ? n : 0),
              0,
            );
          rows.push(
            [
              bands.heightArithmetic[kind],
              model,
              camera,
              20 * j,
              20 * (j + 1),
              count(),
              count(1),
              count(2),
              count(4),
              count(8),
              count(4, 1),
              count(1, 4),
              count(4, 2),
              count(2, 4),
            ].join(","),
          );
        });
      }
    }
    return rows.join("\n") + "\n";
  }
  function save(heights = false) {
    const text = heights ? heightCsv() : core.csv(data);
    const link = document.createElement("a");
    const file = new Blob([text], { type: "text/csv;charset=utf-8" });
    link.href = URL.createObjectURL(file);
    link.download = heights ? "scale-strata-36.csv" : "two-views-4320.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1200);
    brief(
      $("msg"),
      t(heights ? "heightDone" : "saved"),
      $(heights ? "height-csv" : "export"),
    );
  }
  function divider(value) {
    split = Math.min(100, Math.max(0, Math.round(value)));
    $("split").value = String(split);
    $("number").value = split + "%";
    draw();
  }
  root.addEventListener("input", (e) => {
    if (e.target.id === "cp-split") divider(+e.target.value);
  });
  function offset(e) {
    const r = e.target.getBoundingClientRect();
    return (100 * (e.clientX - r.left)) / r.width;
  }
  root.addEventListener("pointerdown", (e) => {
    if (
      !e.target.matches("canvas[data-mark='2']") ||
      e.button !== 0 ||
      !e.isPrimary
    )
      return;
    drag = e.pointerId;
    e.target.setPointerCapture(drag);
    divider(offset(e));
  });
  root.addEventListener("pointermove", (e) => {
    if (drag === e.pointerId && e.target.matches("canvas[data-mark='2']"))
      divider(offset(e));
  });
  for (const key of ["pointercancel", "lostpointercapture", "pointerup"]) {
    root.addEventListener(key, (e) => {
      if (e.pointerId === drag) drag = null;
    });
  }
  root.addEventListener("keydown", (e) => {
    const item = e.target.closest("[data-time]");
    if (!item || !data) return;
    const pos = {
      ArrowLeft: Math.max(180, second - 1),
      ArrowRight: Math.min(194, second + 1),
      Home: 180,
      End: 194,
    }[e.key];
    if (typeof pos === "number") {
      e.preventDefault();
      moveTo(pos, "cp-sec-" + pos);
      $("sec-" + pos).scrollIntoView({ block: "nearest" });
    }
  });
  root.addEventListener("change", (e) => {
    const next = e.target.value;
    if (e.target.id === "cp-cut" && core.cuts.includes(Number(next)))
      threshold = Number(next);
    else if (
      e.target.id === "cp-pair" &&
      core.pairs.some((v) => v.join("-") === next)
    )
      pair = next;
    else return;
    halt();
    reset();
    sync();
    render(e.target.id);
    showCounts(e.target.id);
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    const d = b.dataset,
      key = d.cpModel || d.switch;
    if (d.cpHeight) return usePrecision(d.cpHeight);
    if (key && core.models.includes(key)) {
      halt();
      reset(key !== model);
      model = key;
      sync();
      render(d.switch ? "cp-model-" + key : b.id);
      if (d.switch)
        root.querySelector(".cp-form").scrollIntoView({ block: "start" });
      showCounts("cp-model-" + key);
    } else if (d.cpScope && core.groups.includes(d.cpScope)) {
      halt();
      reset();
      subset = d.cpScope;
      sync();
      render(b.id);
      showCounts(b.id);
    } else if (["clean", "cropA", "cropB"].includes(d.cpGuide) && !shown()) {
      guide = d.cpGuide;
      pointOnly(b.id);
    } else if (
      ["original", "sideA", "sideB", "side", "curtain"].includes(d.cpOverlay) &&
      shown()
    ) {
      overlay = d.cpOverlay;
      render(b.id);
    } else if (d.time) moveTo(Number(d.time), b.id);
    else
      switch (b.id) {
        case "cp-equal":
          halt();
          reset();
          pair = "halves-squares";
          sync();
          render("cp-equal");
          showCounts("cp-equal");
          break;
        case "cp-play":
          toggle();
          break;
        case "cp-before":
          moveTo(second - 1, second === 181 ? "cp-play" : b.id);
          break;
        case "cp-after":
          moveTo(second + 1, second === 193 ? "cp-play" : b.id);
          break;
        case "cp-diff":
          moveTo(changed(), b.id);
          break;
        case "cp-copy":
          copy();
          break;
        case "cp-export":
          save();
          break;
        case "cp-height-csv":
          save(true);
          break;
        case "cp-run":
          infer();
          break;
        case "cp-back":
          reset();
          render("cp-run");
          break;
        case "cp-retry":
          load();
          break;
        case "cp-retry-image":
          loadImages();
          break;
      }
  });
  async function verified(url, digest) {
    const response = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-cache",
    });
    if (!response.ok) throw Error("Study unavailable");
    const bytes = await response.arrayBuffer();
    const computed = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (v) => v.toString(16).padStart(2, "0"),
    ).join("");
    if (computed !== digest) throw Error("Checksum mismatch");
    return bytes;
  }
  async function loadImages() {
    preview = "previewWait";
    render();
    try {
      for (let i = 0; i < 2; i++) {
        const bytes = await verified(...art[i]);
        const image = await createImageBitmap(
          new Blob([bytes], { type: "image/jpeg" }),
        );
        if (image.width !== 2880 || image.height !== 2700) {
          image.close();
          throw Error("Unexpected preview");
        }
        capsules.set(i, image);
      }
      preview = "";
    } catch {
      for (const im of capsules.values()) im.close();
      capsules.clear();
      preview = "previewOff";
    }
    render(
      root.contains(document.activeElement) ? document.activeElement.id : null,
    );
  }
  async function load() {
    route = "loading";
    render();
    try {
      const bytes = await verified("outputs/two-view-study.json", hash);
      const primary = core.validate(
        JSON.parse(new TextDecoder().decode(bytes)),
      );
      const extra = await verified(
        "outputs/scale-strata.json",
        "d1501d781edb539fe7b19a26110958f4244f9433922e64ea6644a8397c7cf382",
      );
      bands = validateHeights(
        JSON.parse(new TextDecoder().decode(extra)),
        primary,
      );
      data = primary;
    } catch {
      route = "error";
      render();
      focus("cp-retry");
      return;
    }
    route = "ready";
    await loadImages();
  }
  function leave() {
    halt();
    reset(true);
    if (data) render();
  }
  addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave();
  });
  addEventListener("visionlanguage", () => {
    halt();
    render();
  });
  load();
})();
