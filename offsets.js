// Pair playback commits both frames atomically. An old seek or worker reply must
// never paint on a new pair. The study page has no media or model dependency.
(() => {
  "use strict";
  const H = OffsetsCore,
    P = PlumePaint,
    C = PlumeCore;
  const $ = (key) => document.getElementById("o" + key);
  const set = (key, value) => {
    $(key).textContent = value;
  };
  const all = (q) => Array.from(document.querySelectorAll("#offsets " + q));
  const attr = (el, name, v) => el.setAttribute(name, String(v));
  function el(tag, value, attrs = {}) {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    for (const [k, v] of Object.entries(attrs)) attr(node, k, v);
    return node;
  }
  const langs = ["en", "ko", "ja"];
  const code = new URLSearchParams(location.search).get("lang");
  if (langs.includes(code)) document.documentElement.lang = code;
  const lang = () =>
    langs.includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  function t(k, params = {}) {
    const s = OffsetsWords[k]?.[langs.indexOf(lang())];
    if (!s) throw Error("Missing label " + k);
    return s.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ""));
  }
  const scroll = (node) =>
    node.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "center",
    });
  const resetZoom = () => ({ x: 0.5, y: 0.5, zoom: 1 });
  const suffix = ["A", "B"];
  const A = $("CanvasA"),
    B = $("CanvasB");
  const canvases = [A, B];
  const urlRoot =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
  const read = () => H.decodeQuery(location.search);
  let s = read(),
    job = null,
    snapshot = null,
    nextId = 0,
    zoom = [resetZoom(), resetZoom()];
  let files = [null, null],
    timers = {},
    playing = false,
    deadline = 0,
    state = "",
    failed = false;
  const app = window.OffsetsInference({
    $,
    set,
    t,
    el,
    pause,
    snapshot: () => snapshot,
    draw,
    scroll,
  });

  // Limit writes during scrubbing. WebKit can refuse rapid replaceState
  // calls. A browser history quota must never be reported as a bad frame.
  let lastURL = -Infinity;
  function canonical(push = false, immediately = false) {
    clearTimeout(timers.history);
    if (!push && s.view === "pair" && !snapshot) return;
    const url = H.encodeQuery(s, lang());
    if (url === location.search) return;
    if (!push && !immediately && performance.now() - lastURL < 450) {
      timers.history = setTimeout(() => canonical(), 470);
      return;
    }
    try {
      history[push ? "pushState" : "replaceState"](history.state, "", url);
      lastURL = performance.now();
    } catch (e) {
      if (e.name !== "SecurityError") throw e;
    }
  }
  function notice(key) {
    state = key;
    set("Notice", key ? t(key) : "");
  }
  function pause() {
    playing = false;
    clearTimeout(timers.play);
    if (job?.bounds) toolbar();
  }
  function disableImage() {
    snapshot = null;
    app.invalidate();
    delete $("Screens").dataset.at;
    delete $("Screens").dataset.shift;
    for (const key of suffix) {
      set("Time" + key, "—");
      set("Subtitle" + key, "");
      const canvas = $("Canvas" + key);
      canvas.width = 896;
      canvas.height = 384;
      canvas.style.aspectRatio = "";
      canvas.removeAttribute("data-frame");
      attr(canvas, "aria-pressed", false);
    }
  }
  function release(clear = false) {
    clearTimeout(timers.history);
    const old = job;
    job = null;
    pause();
    app.stop("", false);
    disableImage();
    old?.control.abort();
    for (const { v, url } of old?.videos || []) {
      v.pause();
      v.removeAttribute("src");
      v.load();
      URL.revokeObjectURL(url);
    }
    zoom = [resetZoom(), resetZoom()];
    if (clear) {
      files = [null, null];
      $("FileA").value = $("FileB").value = "";
    }
    $("Desk").hidden = $("Study").hidden = true;
    $("Workspace").hidden = s.view !== "local";
    $("Failure").hidden = true;
    failed = false;
    attr($("Screens"), "aria-busy", false);
    clearTimeout(timers.share);
    notice("");
  }
  function error(current) {
    if (current !== job) return;
    release();
    failed = true;
    $("Failure").hidden = false;
    renderFiles();
    $("Share").hidden = true;
  }
  function renderFiles() {
    const n = files.filter(Boolean).length;
    set("Picked", t("picked", { n }));
    for (const [i, key] of suffix.entries()) {
      set("Action" + key, t(files[i] ? "changeFile" : "chooseFile"));
      const v = job?.views?.[i]?.v;
      const info = $("Info" + key);
      info.textContent =
        v && s.view === "local"
          ? t("loaded", { n: v.duration.toFixed(1) })
          : files[i]
            ? "✓"
            : "";
      info.parentElement.classList.toggle("chosen", !!files[i]);
    }
    $("Swap").disabled = n !== 2;
    $("Clear").disabled = n === 0;
  }
  function language() {
    for (const node of all("[data-t]")) node.textContent = t(node.dataset.t);
    for (const node of all("[data-label]"))
      attr(node, "aria-label", t(node.dataset.label));
    document.title = t("title") + " · Aetherion Edge Vision";
    $("Notes").href =
      urlRoot + "docs/offsets" + (lang() === "en" ? "" : "." + lang()) + ".md";
    $("SourceInfo").href =
      urlRoot +
      "media/SOURCES" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md#offsets-credits";
    for (const [id, file] of [
      ["Home", "./"],
      ["Compare", "campus.html"],
      ["Band", "bands.html"],
    ]) {
      $(id).href = file + "?lang=" + lang();
    }
    renderFiles();
    notice(state);
    for (const item of all("[data-tab]"))
      attr(item, "aria-pressed", item.dataset.tab === s.view);
    $("Example").hidden =
      $("Change").hidden =
      $("Source").hidden =
        s.view !== "pair";
    $("Pick").hidden = s.view !== "local";
    $("Share").hidden =
      s.view === "local" || failed || (!snapshot && !job?.data);
    if (job?.data) study();
    if (job?.bounds) {
      toolbar();
      if (snapshot) draw();
    }
    app.render();
  }
  function study() {
    const { t: q, c, primary } = H.studyRow(job.data, s);
    for (const id of ["Cohort", "Tolerance", "Turn", "Detail"]) {
      $(id).value = String(s[id.toLowerCase()]);
    }
    const fmt = (n) => n.toLocaleString(lang());
    set("Exposure", t("matched", { a: fmt(q.a), b: fmt(q.b) }));
    set("Baseline", t(s.turn ? "baseline" : "mainline", { n: s.turn }));
    set("Pairs", t("pairCount", { n: q.pairs }));
    const keys = ["filename", "elapsed", "written"];
    const div = Math.max(...keys.map((k) => q[k]), 1);
    $("Bars").replaceChildren(
      ...keys.map((k, i) => {
        const bar = el("div", undefined, {
          class: "o-meter",
          "data-clock-value": k,
        });
        const rail = el("div"),
          fill = el("i");
        bar.style.setProperty(
          "--tone",
          ["var(--a)", "var(--violet)", "var(--b)"][i],
        );
        fill.style.width = (q[k] * 100) / div + "%";
        rail.append(fill);
        bar.append(el("span", t(k)), rail, el("b", fmt(q[k])));
        return bar;
      }),
    );
    $("Breakdown").replaceChildren(
      ...["wins", "ties", "losses"].map((k) => {
        const item = el("div");
        item.append(t(k), el("b", c[k]));
        return item;
      }),
    );
    set("Empty", t("none", { n: q.empty, q: q.noInput }));
    const delta = q.filename - q.written;
    set("Summary", t("delta") + "　" + (delta > 0 ? "+" : "") + fmt(delta));
    const detail = s.turn === 0 && s.tolerance === 30;
    $("Break").hidden = !detail;
    $("DetailNotice").hidden = detail;
    if (!detail) {
      $("Grid").replaceChildren();
      return;
    }
    const [lo, hi] = primary.leaveDayOut;
    set("DayCount", t("dayCount", { lo, hi, n: primary.slots }));
    const table = el("table", undefined, { "aria-label": t(s.detail) });
    const head = el("thead"),
      tr = el("tr"),
      body = el("tbody");
    for (const k of [s.detail, "pairs", ...keys, "unpaired"]) {
      tr.append(el("th", t(k), { scope: "col" }));
    }
    head.append(tr);
    for (const [key, v] of Object.entries(primary[s.detail])) {
      const row = el("tr");
      row.append(el("th", key, { scope: "row" }));
      for (const k of ["pairs", ...keys, "empty"])
        row.append(el("td", fmt(v[k])));
      body.append(row);
    }
    table.append(head, body);
    $("Grid").replaceChildren(table);
  }
  for (const id of ["Cohort", "Tolerance", "Turn", "Detail"]) {
    $(id).onchange = () => {
      if (!job?.data) return;
      s[id.toLowerCase()] = ["Cohort", "Detail"].includes(id)
        ? $(id).value
        : Number($(id).value);
      study();
      canonical();
    };
  }
  const percent = (value) =>
    value === null ? "—" : (value / 100).toFixed(2) + "%";
  function svg(tag, values = {}) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(values)) attr(node, k, v);
    return node;
  }
  function traces() {
    const { a, b } = job.media.views;
    const peak = Math.max(1, ...a.change, ...b.change);
    set("Scale", "0 – " + percent(peak));
    for (const [i, key] of suffix.entries()) {
      const node = $("Wave" + key);
      const start = i ? 80 + s.shift : 0;
      if (node.dataset.start !== String(start)) {
        const values = (i ? b : a).change.slice(start, start + 160);
        const x = (k) => ((k * 1000) / 159).toFixed(2);
        const points = values
          .map((v, k) =>
            v === null ? null : x(k) + "," + (98 - (v * 94) / peak).toFixed(2),
          )
          .filter(Boolean);
        const wave = svg("svg", {
          viewBox: "0 0 1000 100",
          preserveAspectRatio: "none",
          "aria-hidden": true,
        });
        wave.append(
          svg("polygon", {
            points: [
              x(values[0] === null ? 1 : 0) + ",100",
              ...points,
              "1000,100",
            ].join(" "),
            fill: "currentColor",
            opacity: ".17",
          }),
          svg("polyline", {
            points: points.join(" "),
            stroke: "currentColor",
            "stroke-width": 1.8,
            "vector-effect": "non-scaling-stroke",
            fill: "none",
          }),
          svg("line", {
            x1: 0,
            x2: 0,
            y1: 0,
            y2: 100,
            stroke: "var(--ink)",
            "stroke-width": 2,
            "vector-effect": "non-scaling-stroke",
          }),
        );
        node.replaceChildren(wave);
        node.dataset.start = start;
      }
      const line = node.querySelector("line");
      for (const k of ["x1", "x2"]) attr(line, k, ((s.at - 310) * 1000) / 159);
      set("Amount" + key, percent((i ? b : a).change[start + s.at - 310]));
    }
  }
  function draw() {
    if (!snapshot) return;
    for (const [i, key] of suffix.entries()) {
      const canvas = canvases[i],
        img = snapshot.images[i],
        ai = app.boxes(i);
      P.draw(canvas, img, null, i, zoom[i]);
      attr(canvas, "aria-pressed", zoom[i].zoom > 1);
      const when = snapshot.at + (i ? snapshot.shift : 0);
      set("Time" + key, H.seconds(when) + " s");
      set(
        "Camera" + key,
        s.view === "pair" ? (i ? "G424" : "G340") : t("local" + key),
      );
      const source =
        s.view === "pair"
          ? t("record", { n: when * 3 })
          : t("raw", { w: img.width, h: img.height });
      set(
        "Subtitle" + key,
        source +
          (ai
            ? "　·　" + t("actual", { model: ai.label, n: ai.rows.length })
            : ""),
      );
      canvas.dataset.frame = s.view === "pair" ? String(when * 3) : "local";
      if (!ai) continue;
      const ctx = canvas.getContext("2d"),
        g = P.layout(canvas, img, zoom[i]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(g.dx, g.dy, g.sw * g.scale, g.sh * g.scale);
      ctx.clip();
      const weight = Math.max(2, canvas.width / 345);
      for (const {
        box: [x, y, r, b],
      } of ai.rows) {
        const outline = [
          g.dx + (x - g.sx) * g.scale,
          g.dy + (y - g.sy) * g.scale,
          (r - x) * g.scale,
          (b - y) * g.scale,
        ];
        ctx.strokeStyle = "rgba(7,15,30,.82)";
        ctx.lineWidth = weight * 2;
        ctx.strokeRect(...outline);
        ctx.strokeStyle = i ? "#ffbe6e" : "#64ffdb";
        ctx.lineWidth = weight;
        ctx.strokeRect(...outline);
      }
      ctx.restore();
    }
  }
  function toolbar() {
    if (!job?.bounds) return;
    const [lo, hi] = job.bounds;
    const end = s.at === hi;
    for (const item of all("[data-clock]"))
      attr(item, "aria-pressed", item.dataset.clock === H.name(s.shift));
    $("Time").min = lo;
    $("Time").max = hi;
    $("Time").value = s.at;
    const range = s.view === "local" ? 600 : 80;
    $("Shift").min = -range;
    $("Shift").max = range;
    $("Shift").value = s.shift;
    attr($("Time"), "aria-valuetext", t("step", { n: H.seconds(s.at) }));
    attr($("Shift"), "aria-valuetext", t("step", { n: H.seconds(s.shift) }));
    $("Previous").disabled = s.at === lo;
    $("Next").disabled = end;
    $("Play").disabled = $("Time").disabled = lo === hi;
    set("Current", H.seconds(s.at) + " s");
    set(
      "Diff",
      (s.shift > 0 ? "+" : "") + H.seconds(s.shift).replace("-", "−") + " s",
    );
    set("Play", t(playing ? "pause" : end ? "again" : "play"));
    const message = {
      filename: "minus",
      elapsed: "equal",
      written: "plus",
      custom: "adjusted",
    };
    set(
      "Explain",
      t(s.view === "local" ? "ownShift" : message[H.name(s.shift)]),
    );
    set("ModeLabel", t(s.view === "local" ? "own" : "mode"));
    if (s.view === "pair") traces();
    app.toolbar();
  }

  async function openVideo(current, blob) {
    const v = P.video(),
      url = URL.createObjectURL(blob);
    const item = { v, url };
    const signal = current.control.signal;
    current.videos.push(item);
    const loaded = P.event(v, "loadeddata", signal);
    const showing = current.media ? P.first(v, signal) : Promise.resolve();
    v.src = url;
    await Promise.all([loaded, showing]);
    H.check(
      !signal.aborted &&
        v.readyState >= 2 &&
        v.videoWidth > 0 &&
        v.videoHeight > 0,
    );
    return item;
  }
  async function frame(current, item, tick) {
    const { v } = item,
      signal = current.control.signal;
    if (current.media) {
      // WebKit can coalesce an initial seek to zero with the first frame.
      if (tick === 0 && v.currentTime < 0.001)
        await P.seek(v, 0.108, signal, 0.1);
      await P.seek(v, tick / 10 + 0.008, signal, tick / 10);
    } else {
      // Local containers may have arbitrary PTS and repeated frames. Seek to
      // elapsed time and make no assertion about the original frame number.
      const target = tick / 10;
      if (Math.abs(v.currentTime - target) > 0.001 || v.seeking) {
        const aim = P.event(v, "seeked", signal);
        v.currentTime = target;
        await aim;
        if (v.readyState < 2) await P.event(v, "loadeddata", signal);
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      }
    }
    H.check(!signal.aborted);
    return P.frame(v);
  }
  function nextTick() {
    clearTimeout(timers.play);
    if (!playing || !job?.bounds) return;
    if (s.at === job.bounds[1]) {
      pause();
      return;
    }
    deadline = Math.max(performance.now(), deadline + 100);
    timers.play = setTimeout(
      () => {
        if (playing) change(s.at + 1, s.shift, false);
      },
      Math.max(0, deadline - performance.now()),
    );
  }
  async function display(current) {
    if (current !== job || current.seeking || !current.bounds) return;
    current.seeking = true;
    try {
      while (current === job && current.bounds) {
        const { at, shift } = s;
        const target = current.media
          ? H.pair(at, shift)
          : { a: at, b: at + shift };
        const images = await Promise.all(
          current.views.map((v, i) =>
            frame(current, v, i ? target.b : target.a),
          ),
        );
        if (current !== job || !current.bounds) return;
        if (at !== s.at || shift !== s.shift) continue;
        snapshot = { id: ++nextId, at, shift, images };
        if (!current.media) {
          for (const canvas of canvases) {
            if (canvas.width !== 1024) {
              canvas.width = 1024;
              canvas.height = 576;
              canvas.style.aspectRatio = "16 / 9";
            }
          }
        }
        draw();
        $("Screens").dataset.at = String(at);
        $("Screens").dataset.shift = String(shift);
        attr($("Screens"), "aria-busy", false);
        $("Share").hidden = s.view === "local";
        $("Workspace").hidden =
          $("Desk").hidden =
          $("Screens").hidden =
          $("Models").hidden =
          $("Watch").hidden =
            false;
        notice("");
        toolbar();
        if (!playing || s.at === current.bounds[1]) canonical();
        nextTick();
        return;
      }
    } catch {
      error(current);
    } finally {
      current.seeking = false;
    }
  }
  function change(at, shift, freeze = true) {
    if (!job?.views) return;
    if (freeze) pause();
    const limits = job.media
      ? [310, 469]
      : H.localLimits(job.views[0].v.duration, job.views[1].v.duration, shift);
    if (!limits) {
      pause();
      job.bounds = null;
      s.shift = shift;
      $("Shift").value = shift;
      set("Diff", (shift > 0 ? "+" : "") + H.seconds(shift) + " s");
      attr($("Shift"), "aria-valuetext", t("step", { n: H.seconds(shift) }));
      set("Explain", t("empty"));
      $("Desk").hidden = false;
      $("Screens").hidden = $("Watch").hidden = $("Models").hidden = true;
      disableImage();
      return;
    }
    job.bounds = limits;
    s.at = H.clamp(at, ...limits);
    s.shift = shift;
    if (snapshot && snapshot.at === s.at && snapshot.shift === s.shift) {
      toolbar();
      if (playing) nextTick();
      return;
    }
    const repaint = !!snapshot;
    app.invalidate();
    if (repaint) draw();
    snapshot = null;
    attr($("Screens"), "aria-busy", true);
    $("Share").hidden = s.view === "local";
    toolbar();
    display(job);
  }
  async function load() {
    job = { control: new AbortController(), videos: [], seeking: false };
    const current = job,
      signal = current.control.signal;
    try {
      if (s.view === "study") {
        notice("reading");
        const data = await C.json("outputs/offsets.json", H.audit, signal);
        if (current !== job) return;
        current.data = data;
        study();
        notice("");
        $("Study").hidden = $("Share").hidden = false;
        canonical();
        return;
      }
      let blobs;
      if (s.view === "pair") {
        notice("loading");
        const info = await C.json(
          "outputs/offsets-media.json",
          H.media,
          signal,
        );
        if (current !== job) return;
        current.media = H.validateMedia(info);
        blobs = await Promise.all(
          H.cameras.map(async (k) => {
            const v = info.views[k];
            const bytes = await C.fetchBytes(v.path, v.sha256, v.bytes, signal);
            return new Blob([bytes], { type: "video/mp4" });
          }),
        );
      } else {
        if (!files.every(Boolean)) return;
        notice("opening");
        H.check(
          files.every(
            (v) =>
              v instanceof File &&
              v.size > 0 &&
              (!v.type || v.type.startsWith("video/")),
          ),
        );
        blobs = files.slice();
      }
      if (current !== job) return;
      const views = await Promise.all(
        blobs.map((blob) => openVideo(current, blob)),
      );
      if (current !== job) return;
      if (current.media) {
        for (const [i, key] of H.cameras.entries()) {
          const v = views[i].v,
            rec = current.media.views[key];
          H.check(
            v.videoWidth === rec.crop[2] &&
              v.videoHeight === rec.crop[3] &&
              Math.abs(v.duration - rec.frames / 30) < 0.006,
          );
        }
      }
      current.views = views;
      if (!current.media) renderFiles();
      change(s.at, s.shift);
    } catch {
      error(current);
    }
  }
  function activate(next, push = false) {
    if (push) canonical(false, true);
    const keep = next.view === s.view && next.view === "local" && !push;
    release(!keep);
    s = next;
    if (push) canonical(true);
    $("Workspace").hidden = s.view !== "local";
    language();
    if (document.hidden) return;
    load();
  }
  for (const item of all("[data-tab]"))
    item.onclick = () => {
      const v = item.dataset.tab;
      if (v !== s.view) activate(H.decodeQuery("?view=" + v), true);
    };
  for (const item of all("[data-clock]"))
    item.onclick = () => change(s.at, H.presets[item.dataset.clock]);
  for (const [i, key] of suffix.entries()) {
    $("File" + key).onchange = (e) => {
      const file = e.target.files[0];
      if (!file || s.view !== "local") return;
      release();
      files[i] = file;
      e.target.value = "";
      s.at = 0;
      s.shift = 0;
      renderFiles();
      load();
    };
    $("Wave" + key).onclick = (e) => {
      if (!job?.media) return;
      const r = e.currentTarget.getBoundingClientRect();
      change(
        310 + Math.round(H.clamp((e.clientX - r.left) / r.width, 0, 1) * 159),
        s.shift,
      );
    };
    const canvas = canvases[i];
    canvas.onclick = (e) => {
      if (!snapshot) return;
      if (zoom[i].zoom > 1) zoom[i] = resetZoom();
      else if (!e.detail) {
        zoom[i].zoom = 2;
      } else P.point(canvas, snapshot.images[i], zoom[i], e);
      draw();
    };
    canvas.onkeydown = (e) => {
      if (!snapshot) return;
      if ([" ", "Enter"].includes(e.key)) {
        e.preventDefault();
        canvas.click();
        return;
      }
      if (zoom[i].zoom === 1) return;
      if (e.key === "Escape") {
        zoom[i] = resetZoom();
        draw();
        return;
      }
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key))
        return;
      e.preventDefault();
      const axis = e.key === "ArrowLeft" || e.key === "ArrowRight" ? "x" : "y";
      const sign = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
      zoom[i][axis] = H.clamp(zoom[i][axis] + sign * 0.08, 0.25, 0.75);
      draw();
    };
  }
  $("Clear").onclick = () => {
    release(true);
    renderFiles();
    $("FileA").focus({ preventScroll: true });
  };
  $("Swap").onclick = () => {
    const nextAt = s.at + s.shift;
    release();
    files.reverse();
    s.shift = -s.shift;
    s.at = nextAt;
    renderFiles();
    load();
  };
  $("Shift").oninput = (e) => change(s.at, Number(e.target.value));
  $("Time").oninput = (e) => change(Number(e.target.value), s.shift);
  $("Previous").onclick = () => change(s.at - 1, s.shift);
  $("Next").onclick = () => change(s.at + 1, s.shift);
  $("Reset").onclick = () => {
    zoom = [resetZoom(), resetZoom()];
    if (snapshot) draw();
    if (s.view === "local") change(0, 0);
    else change(360, 60);
  };
  $("Play").onclick = () => {
    if (!job?.bounds) return;
    if (playing) {
      pause();
      canonical();
      return;
    }
    playing = true;
    deadline = performance.now();
    if (s.at === job.bounds[1]) change(job.bounds[0], s.shift, false);
    else {
      toolbar();
      if (snapshot) nextTick();
    }
  };
  $("Share").onclick = async () => {
    if (s.view === "local") return;
    pause();
    canonical(false, true);
    clearTimeout(timers.share);
    const current = job;
    try {
      await navigator.clipboard.writeText(
        new URL(H.encodeQuery(s, lang()), location.href).href,
      );
      if (current === job) set("Share", t("copied"));
    } catch {
      if (current === job) set("Share", t("blocked"));
    }
    timers.share = setTimeout(() => set("Share", t("share")), 2200);
  };
  $("Quick").onclick = () => {
    pause();
    scroll($("Models"));
    $("Model").focus({ preventScroll: true });
  };
  $("Retry").onclick = () => activate({ ...s });
  addEventListener("visionlanguage", () => {
    language();
    if (job?.views && !job.bounds) set("Explain", t("empty"));
    if (job && !failed) canonical();
  });
  addEventListener("popstate", () => activate(read()));
  addEventListener("pagehide", () => release(true));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pause();
      if (snapshot) canonical(false, true);
      app.stop();
      if (
        job &&
        !failed &&
        !snapshot &&
        !job.data &&
        !(s.view === "local" && job.views)
      )
        release();
    } else if (!job && !failed) {
      language();
      load();
    }
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted && !job) activate(read());
  });
  activate(s);
})();
