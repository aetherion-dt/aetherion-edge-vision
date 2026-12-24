// Drawing and localization are independent of the capture/worker lifetime.
// A language or theme change never starts a model or restarts a camera.
window.FocusUI = (() => {
  "use strict";
  const id = (key) => document.getElementById("fl" + key);
  const query = new URL(location.href).searchParams;
  let code = query.get("lang") || document.documentElement.lang;
  const lang = () => (["en", "ko", "ja"].includes(code) ? code : "en");
  const t = (key, ...args) => {
    const str = FocusWords[key][{ en: 0, ko: 1, ja: 2 }[lang()]];
    return str.replace(/\{(\d+)\}/g, (_, i) => String(args[i]));
  };
  const icons = {
    link: "M9 15l6-6 M11 6l1.7-1.7a5 5 0 0 1 7 7L18 13 M6 11l-1.7 1.7a5 5 0 0 0 7 7L13 18",
    file: "M3 19h18V9H3z M3 9V5h7l2 2h6v2 M9 14h6m-3-3v6",
    camera: "M3 6h12v12H3z M15 10l6-3v10l-6-3",
    box: "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5 M8 9h8v6H8z",
    expand: "M4 10V4h6M4 4l6 6m4 4l6 6m-6 0h6v-6",
    collapse: "M4 4l6 6m0-6v6H4m16 10l-6-6m6 0h-6v6",
    focus:
      "M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4 M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0",
    prev: "M17 6l-7 6 7 6zM6 6v12",
    next: "M7 6l7 6-7 6zM18 6v12",
    play: "M7 4v16l13-8z",
    pause: "M8 5v14M16 5v14",
    undo: "M4 4v6h6M4.5 10a8 8 0 1 1 1.5 7",
    close: "M6 6l12 12M6 18L18 6",
    stop: "M5 5h14v14H5z",
    check: "M4 12l5 5L20 6",
  };
  function icon(el, key) {
    el.dataset.icon = key;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="${["play", "stop"].includes(key) ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;
  }
  function title(el, key) {
    el.title = t(key);
    el.setAttribute("aria-label", t(key));
  }
  const pad = (n) => String(n).padStart(2, "0");
  const clock = (n) => pad(Math.floor(n / 60)) + ":" + pad(Math.floor(n % 60));
  function text(name, message) {
    const el = id(name);
    if (el.textContent !== message) el.textContent = message;
  }
  function localize(s, update = false) {
    if (update) code = document.documentElement.lang;
    const root = document.getElementById("lensLab");
    for (const el of root.querySelectorAll("[data-msg]"))
      el.textContent = t(el.dataset.msg);
    for (const el of root.querySelectorAll("[data-label]"))
      title(el, el.dataset.label);
    for (const el of root.querySelectorAll("[data-icon]"))
      icon(el, el.dataset.icon);
    document.title = t("title") + " · Aetherion Edge Vision";
    for (const [key, name] of [
      ["Gallery", "explore.html"],
      ["Return", "worksite.html"],
      ["Wall", "dispatch.html"],
    ])
      id(key).href = name + "?lang=" + lang();
    for (const link of root.querySelectorAll(".fl-doc"))
      link.href =
        "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/focus" +
        (lang() === "en" ? "" : "." + lang()) +
        ".md";
    for (const b of id("Examples").children) {
      b.querySelector("b").textContent = t(b.dataset.source);
      b.querySelector("small").textContent = t(
        b.dataset.source === "bridge" ? "video" : "still",
      );
    }
    if (s.report) FocusChart.show(t, s.report);
    title(
      id("Expand"),
      document.body.classList.contains("fl-large") ? "collapse" : "expand",
    );
  }
  function setup(s) {
    id("Examples").innerHTML = s.catalog.sources
      .map(
        (x) =>
          `<button data-source="${x.key}"><img alt="" src="${x.thumbnail}" width="79" height="49"><span><b></b><small></small></span></button>`,
      )
      .join("");
    id("Sides").innerHTML = [0, 1]
      .map(
        (i) => `<div class="fl-side" id="flSide${i}">
 <b></b><canvas width="520" height="520" role="img"></canvas>
 <div class="fl-signal"><i></i><span></span></div>
 <div class="fl-score"></div>
 <div class="fl-density"><span></span><b></b></div>
 <div class="fl-gauge"><div></div></div></div>`,
      )
      .join("");
    localize(s);
  }
  function evidence(s) {
    const { row, source, selection: i, model, base, actual } = s;
    const slot = row?.slots[i],
      arms = row?.models[model];
    text(
      "Selected",
      slot ? t("person", pad(i + 1)) : t(row ? "noPerson" : "waiting"),
    );
    text(
      "Height",
      slot ? t("height", Math.round(slot[1][3] - slot[1][1])) : "",
    );
    const pixels = slot
      ? source
          .getContext("2d", { willReadFrequently: true })
          .getImageData(0, 0, source.width, source.height)
      : null;
    const states = [];
    const counts = [];
    [base, "focus"].forEach((mode, j) => {
      const panel = id("Side" + j),
        canvas = panel.querySelector("canvas");
      const evidence = arms?.[mode],
        pair = evidence?.evidence[i],
        state = FocusCore.state(pair);
      states.push(state);
      panel.firstElementChild.textContent = t(mode);
      canvas.setAttribute("aria-label", t(mode) + " · " + t(state));
      panel.dataset.state = state;
      const signal = !pair
        ? "empty"
        : state === "absent" && evidence.overlaps?.[i]
          ? "ambiguous"
          : state;
      panel.querySelector(".fl-signal span").textContent = t(signal);
      if (evidence)
        counts.push(
          `<p><b>${t(mode)}</b> · ${t("cost", evidence.detectorCalls)}${model === "rf" ? " · " + t("classifier", evidence.classifierCalls) : ""}<br>${t("rejects", evidence.ambiguous, evidence.outside)}</p>`,
        );
      if (!pair) {
        canvas.width = 520;
        panel.querySelector(".fl-score").textContent = "—";
        panel.querySelector(".fl-density span").textContent = "";
        panel.querySelector(".fl-density b").textContent = "";
        panel.querySelector(".fl-gauge div").style.width = "0";
        return;
      }
      const dim = FocusDraw.closeup(
        canvas,
        pixels,
        row,
        i,
        mode,
        model === "rf",
        pair,
      );
      const scores = pair
        .filter(Boolean)
        .map((v) => v[0].toFixed(2))
        .join(" / ");
      panel.querySelector(".fl-score").textContent = scores
        ? t(model === "rf" ? "rfConf" : "score", scores)
        : "—";
      panel.querySelector(".fl-density span").textContent = t(
        dim.clipped ? "clipped" : "pixelHeight",
      );
      panel.querySelector(".fl-density b").textContent = dim.height + " px";
      panel.querySelector(".fl-gauge div").style.width =
        Math.min(100, (100 * dim.height) / dim.side) + "%";
    });
    const known = (x) => x === "helmet" || x === "noHelmet";
    const [a, b] = states;
    let change = "held",
      why = "holdWhy";
    if (!slot) {
      change = row ? "noPerson" : "waiting";
      why = row ? "noBox" : "before";
    } else if (
      a === "conflict" ||
      b === "conflict" ||
      (known(a) && known(b) && a !== b)
    ) {
      change = "clash";
      why = "reviewBoth";
    } else if (known(a) && known(b)) {
      change = "same";
      why = "caveat";
    } else if (known(b)) {
      change = "identity";
      why = "gainWhy";
    } else if (known(a)) {
      change = "lost";
      why = "lossWhy";
    }
    text("Change", t(change));
    text("Why", t(why));
    text("Score", t(model === "rf" ? "rfScore" : "yoloScore"));
    id("Counts").innerHTML = counts.join("");
    const line = (label, n) => `<div><span>${label}</span><b>${n}</b></div>`;
    id("Timings").innerHTML = arms
      ? [
          line(
            t("shared"),
            actual ? Math.round(row.personMS) + " ms" : t("unit", 2),
          ),
          ...[base, "focus"].map((m) =>
            line(
              t(m),
              actual
                ? Math.round(arms[m].ms) + " ms"
                : t("unit", arms[m].detectorCalls),
            ),
          ),
          actual && row.retryMS ? line(t("retry"), row.retryMS + " ms") : "",
          actual
            ? line(t("total"), Math.round(row.ms + (row.retryMS || 0)) + " ms")
            : "",
        ].join("")
      : "";
    id("Timings").hidden = !arms;
  }
  function notices(s) {
    document
      .getElementById("lensLab")
      .classList.toggle(
        "fl-simple",
        !!s.item && !s.busy && !s.pending && !s.fail && !s.actual,
      );
    const isSample = !!s.item;
    const cam = s.kind === "camera";
    const actual = s.actual && !!s.row;
    const badge = actual ? "actual" : s.row ? "replayTag" : "preview";
    id("StatusTag").dataset.mode = badge;
    text("StatusTag", t(badge));
    const key =
      s.note?.[0] ||
      (s.pending
        ? "opening"
        : actual
          ? s.playing
            ? "stream"
            : "loaded"
          : isSample
            ? s.video
              ? "sampled"
              : "ready"
            : cam
              ? "liveReady"
              : "fileReady");
    text(
      "Status",
      t(
        key,
        ...(s.note?.slice(1) || [
          s.backend,
          Math.round((s.row?.ms || 0) + (s.row?.retryMS || 0)),
        ]),
      ) + (actual && s.fallback ? " · " + t("fallback", s.fallback) : ""),
    );
    id("Status").classList.toggle("fl-error", !!s.fail);
    text(
      "Hint",
      actual
        ? t("noUpload")
        : t(
            s.model === "rf" ? "heavy" : "download",
            { newppe: 99, ppe: 71, rf: 269 }[s.model],
          ),
    );
    const stop = s.busy || (s.playing && actual);
    const run = stop
      ? s.playing
        ? "end"
        : "cancel"
      : actual
        ? "rerun"
        : cam
          ? "start"
          : "run";
    text("RunName", t(run));
    id("Run").disabled = !s.hasImage || s.pending;
    id("Run").classList.toggle("fl-stop", stop);
    icon(id("Run").firstElementChild, stop ? "stop" : "play");
    id("Busy").hidden = !s.busy;
    id("Recorded").hidden = !s.item || (!s.actual && !s.fail && !s.busy);
    id("GPU").disabled = !navigator.gpu || s.busy;
    id("Camera").lastElementChild.textContent = t(
      cam ? "stopCamera" : "camera",
    );
    id("Camera").setAttribute("aria-pressed", cam);
    id("File").setAttribute("aria-pressed", s.kind === "file");
    id("Share").disabled = !isSample || s.pending || !s.hasImage;
    for (const b of id("Examples").children)
      b.setAttribute("aria-pressed", s.item?.key === b.dataset.source);
    id("Play").disabled = (!s.playing && s.busy) || s.pending;
    icon(id("Play").firstElementChild, s.playing ? "pause" : "play");
    title(id("Play"), s.playing ? "pause" : "play");
    id("Overlay").setAttribute("aria-pressed", s.overlay);
    id("Overlay").disabled = !s.row;
    id("Expand").disabled = !s.hasImage;
  }
  function timeline(s) {
    id("Timeline").hidden = !s.video || s.kind === "camera" || !s.hasImage;
    if (id("Timeline").hidden) return;
    const slider = id("Seek"),
      saved = !!s.item && !s.actual;
    const max = saved ? s.item.seconds - 1 : Math.max(0, s.length - 0.02);
    slider.max = max;
    slider.step = saved ? 1 : 0.01;
    if (!s.seeking) slider.value = FocusCore.clamp(s.second, 0, max);
    id("Prev").disabled = s.second <= 0 || s.pending;
    id("Next").disabled = s.second >= max || s.pending;
    text("Clock", clock(s.second) + " / " + clock(s.length));
  }
  function display(s) {
    notices(s);
    timeline(s);
    const item = s.item;
    text(
      "SourceName",
      t(
        item?.key ||
          (s.kind === "camera"
            ? "camera"
            : s.kind === "none"
              ? "waiting"
              : "privateFile"),
      ),
    );
    id("Viewport").style.setProperty(
      "--ratio",
      s.hasImage ? s.source.width / s.source.height : 5 / 3,
    );
    text("Size", s.hasImage ? s.source.width + " × " + s.source.height : "");
    const credit = id("Credit");
    credit.innerHTML = item
      ? `<a href="${item.source}" target="_blank" rel="noopener noreferrer">${item.credit}</a> · <a href="${item.terms}" target="_blank" rel="noopener noreferrer">${item.license}</a>${item.seconds ? " · 48–60 s" : ""}`
      : t("noUpload");
    if (s.hasImage)
      FocusDraw.stage(
        id("Scene"),
        id("Pins"),
        s.source,
        s.row,
        s.selection,
        s.overlay,
        t,
      );
    else {
      id("Scene").width = 1800;
      id("Scene").height = 1080;
      id("Pins").replaceChildren();
    }
    id("Curtain").hidden = s.hasImage;
    text("Curtain", s.hasImage ? "" : t(s.fail ? "waiting" : "loading"));
    const list = id("Numbers");
    const n = s.row?.slots.length || 0;
    while (list.childElementCount > n) list.lastElementChild.remove();
    for (let i = 0; i < n; i++) {
      let el = list.children[i];
      if (!el) {
        el = document.createElement("button");
        el.textContent = pad(i + 1);
        el.dataset.index = String(i);
        list.append(el);
      }
      el.setAttribute("aria-pressed", s.selection === i);
      el.setAttribute("aria-label", t("person", pad(i + 1)));
    }
    text(
      "Limit",
      s.row
        ? s.row.overflow
          ? t("over", s.row.overflow)
          : n
            ? t("used", n)
            : t("noPerson")
        : "",
    );
    evidence(s);
  }
  return {
    id,
    lang,
    t,
    icon,
    title,
    setup,
    localize,
    display,
    notices,
    timeline,
  };
})();
