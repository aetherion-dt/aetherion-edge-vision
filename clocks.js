// All displayed numbers are calculated from verified, precomputed timestamps.
// Only the separate person-detection page can load an AI model.
(() => {
  "use strict";
  const H = CameraClock,
    C = PlumeCore,
    langs = ["en", "ko", "ja"];
  const $ = (name) => document.getElementById("c" + name);
  const set = (id, value) => ($(id).textContent = value);
  const all = (s, f) => document.querySelectorAll("#clocks " + s).forEach(f);
  const press = (el, yes) => el.setAttribute("aria-pressed", String(!!yes));
  function make(tag, txt = "", cls = "") {
    const e = document.createElement(tag);
    e.textContent = txt;
    if (cls) e.className = cls;
    return e;
  }
  const lang = () =>
    langs.includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  function t(k, values = {}) {
    const label = ClockWords[k]?.[langs.indexOf(lang())];
    if (!label) throw Error("Missing message");
    return label.replace(/\{(\w+)\}/g, (_, v) => values[v]);
  }
  const fmt = (n) => n.toLocaleString(lang());
  const time = (ms, digits = 3) =>
    t("seconds", { n: (ms / 1000).toFixed(digits) });
  function delta(ms) {
    if (ms === 0) return t("same");
    if (Math.abs(ms) < 1) return t("almost");
    return t(ms > 0 ? "ahead" : "behind", { diff: time(Math.abs(ms)) });
  }
  let state = null,
    index,
    shots,
    data,
    shotImage = null,
    zoom = false,
    controller = null,
    serial = 0,
    pictureTask = null,
    shareTimer = 0,
    urlTimer = 0;
  const canv = $("Picture"),
    ctx = canv.getContext("2d");
  function initLang() {
    let code = new URLSearchParams(location.search).get("lang");
    if (!langs.includes(code)) {
      try {
        code = localStorage.getItem(
          new URL("./", location.href).href + "language",
        );
      } catch {}
    }
    if (!langs.includes(code)) code = navigator.language?.split("-")[0];
    document.documentElement.lang = langs.includes(code) ? code : "en";
  }
  function translate() {
    all("[data-t]", (e) => (e.textContent = t(e.dataset.t)));
    all("[data-label]", (e) =>
      e.setAttribute("aria-label", t(e.dataset.label)),
    );
    document.title = t("title") + " · Aetherion Edge Vision";
    $("Home").href = "./?lang=" + lang();
    $("Pair").href = "offsets.html?lang=" + lang();
    $("Catalog").href = "catalog.html?lang=" + lang() + "#source-clock";
    $("Methods").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/clocks" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md";
  }
  function save(push = false) {
    clearTimeout(urlTimer);
    if (!state) return;
    const url = H.canonical(state, lang());
    if (location.search === url && !location.hash) return;
    try {
      history[push ? "pushState" : "replaceState"](null, "", url);
    } catch {}
  }
  function choose(s, push = false, focus = false) {
    state = s;
    zoom = false;
    set("Feedback", "");
    save(push);
    render();
    if (focus) {
      const b = document.querySelector('#cViews [aria-pressed="true"]');
      b.focus({ preventScroll: true });
      $("Views").scrollIntoView({ block: "start", behavior: "instant" });
    }
  }
  function current() {
    const v = index[state.sample],
      shot = shots[state.sample].shots[state.step];
    return { v, shot, row: H.inspect(v, v.pos[shot.index]) };
  }
  function dropPicture() {
    pictureTask?.abort();
    pictureTask = null;
    shotImage = null;
    ctx.clearRect(0, 0, canv.width, canv.height);
    canv.removeAttribute("aria-label");
    $("Mark").hidden =
      $("ImageError").hidden =
      $("ImageBusy").hidden =
      $("Stamp").hidden =
        true;
    $("Zoom").disabled = true;
    $("AI").hidden = true;
    delete canv.dataset.file;
  }
  function paint() {
    const { shot } = current();
    if (!shotImage) return;
    if (zoom) {
      ctx.fillStyle = "#09121f";
      ctx.fillRect(0, 0, 960, 576);
      ctx.drawImage(shotImage, 0, 0, 154, 49, 40, 148, 880, 280);
    } else ctx.drawImage(shotImage, 0, 0);
    $("Mark").hidden = zoom;
    $("Stamp").hidden = false;
    press($("Zoom"), zoom);
    set("Zoom", t(zoom ? "full" : "zoom"));
    $("Zoom").disabled = false;
    canv.setAttribute(
      "aria-label",
      t("picture", { file: state.sample, time: shot.display }),
    );
    canv.dataset.file = shot.file;
    $("AI").hidden = !H.stillKey(H.keyOf(state));
  }
  async function photo() {
    dropPicture();
    const { shot } = current();
    $("ImageBusy").hidden = false;
    const task = new AbortController();
    pictureTask = task;
    let objectURL;
    try {
      const b = await C.fetchBytes(
        shot.file,
        shot.sha256,
        shot.bytes,
        task.signal,
      );
      if (pictureTask !== task) return;
      const im = new Image();
      objectURL = URL.createObjectURL(new Blob([b], { type: "image/jpeg" }));
      im.src = objectURL;
      await im.decode();
      if (pictureTask !== task) return;
      C.check(im.naturalWidth === 960 && im.naturalHeight === 576);
      shotImage = im;
      paint();
    } catch {
      if (pictureTask === task) $("ImageError").hidden = false;
    } finally {
      if (objectURL) URL.revokeObjectURL(objectURL);
      if (pictureTask === task) $("ImageBusy").hidden = true;
    }
  }
  function showFrame() {
    const { v, shot, row } = current();
    const raw = shots[state.sample].shots;
    all("[data-case]", (b) => press(b, b.dataset.case === state.sample));
    all("#cSteps button", (b, i) => {
      b.textContent = i ? time(raw[i].ptsMS) : t("first");
      b.setAttribute(
        "aria-label",
        t("tick", { i: fmt(raw[i].index + 1), time: time(raw[i].ptsMS) }),
      );
      press(b, i === state.step);
    });
    set("Caption", t("caption", { i: state.step + 1 }));
    set("Stamp", state.sample + " · " + time(shot.ptsMS));
    set("Number", t("badge", { n: fmt(shot.index + 1) }));
    set("Nom", time(row.nominal));
    set("Pts", time(row.pts));
    set("Wall", time(shot.displayElapsed * 1000, 0));
    set(
      "Formula",
      shot.index +
        " / " +
        ((v.packetMS.length * 1000) / v.durationMS).toFixed(4) +
        " FPS",
    );
    set("Delta", delta(row.delta));
    set("Transcribe", raw[0].display + " → " + shot.display);
    const high = Math.max(
      ...raw.map((a) => a.displayElapsed * 1000),
      ...raw.map((a) => a.ptsMS),
    );
    [row.nominal, row.pts, shot.displayElapsed * 1000].forEach(
      (value, i) => ($("M" + (i + 1)).style.width = (100 * value) / high + "%"),
    );
    set(
      "Note",
      t(!state.step ? "origin" : state.sample === "S04" ? "watch" : "steady"),
    );
    const token = H.keyOf(state),
      suitable = H.stillKey(token);
    set("NextTitle", t(suitable ? "next" : "damaged"));
    set("Now", t(suitable ? "try" : "invalid"));
    $("Instead").hidden = !!suitable;
    if (suitable)
      $("AI").href = "tiles.html?lang=" + lang() + "&view=local&still=" + token;
    else $("AI").removeAttribute("href");
    if (shot.file === canv.dataset.file) paint();
    else photo();
  }
  function track(box, v) {
    const fragment = document.createDocumentFragment();
    for (const [a, b] of v.missingRuns) {
      const x = v.packetMS[a],
        y = v.packetMS[b] ?? v.durationMS;
      const stripe = make("i");
      stripe.style.left = (x / v.durationMS) * 100 + "%";
      stripe.style.width = ((y - x) / v.durationMS) * 100 + "%";
      fragment.append(stripe);
    }
    box.replaceChildren(fragment);
  }
  function breakdown() {
    const f = data.totals;
    const cards = [
      ["missingSummary", f.filesWithGaps, f.listed],
      ["missingCount", f.missing, f.packets],
      ["driftCount", f.over250MS, f.decoded],
    ];
    $("Summary").replaceChildren(
      ...cards.map(([id, count, max]) => {
        const d = make("div"),
          line = make("b", fmt(count));
        line.append(make("span", " / " + fmt(max)));
        d.append(line, make("span", t(id)));
        return d;
      }),
    );
  }
  function details() {
    const v = index[state.sample],
      q = state.packet,
      p = H.inspect(v, q),
      ok = p.frame >= 0;
    const reading = t("packet", {
      n: fmt(q + 1),
      total: fmt(v.packetMS.length),
    });
    set("Selected", reading);
    const status = t(ok ? "hasFrame" : "noFrame");
    set("Quality", status);
    $("Quality").className = ok ? "" : "cc-lost";
    $("Cursor").value = p.pts;
    $("Cursor").setAttribute(
      "aria-valuetext",
      reading + " · " + time(p.pts) + " · " + status,
    );
    $("Back").disabled = q === 0;
    $("Forward").disabled = q === v.packetMS.length - 1;
    $("Gap").disabled =
      !v.missingRuns.length ||
      (v.missingRuns.length === 1 && q === v.missingRuns[0][0]);
    $("Peak").disabled = p.frame === v.summary.peakIndex;
    $("Detail").className = ok ? "" : "cc-lost";
    const a = make("strong", time(p.pts)),
      b = make("p"),
      c = make("p");
    if (ok) {
      b.textContent = t("drift", {
        n: fmt(p.frame + 1),
        time: time(p.nominal),
      });
      c.textContent = delta(p.delta);
    } else {
      b.textContent = t("gapSpan", {
        id: p.id + 1,
        count: fmt(p.count),
        start: time(p.from),
        stop: time(p.until),
      });
      c.textContent = t("hold");
    }
    $("Detail").replaceChildren(a, b, c);
    const matched = shots[v.key]?.shots.findIndex((s) => s.index === p.frame);
    $("ToRead").hidden = !H.hasImages(v.key);
    set("ToRead", t(matched >= 0 ? "reveal" : "see"));
  }
  function showTrace() {
    const v = index[state.sample];
    breakdown();
    $("Select").value = state.sample;
    set("Codec", v.codec.toUpperCase() + " · " + v.size.join(" × "));
    set("Length", time(v.durationMS));
    $("Cursor").max = v.durationMS;
    track($("Track"), v);
    all("#cList button", (b) => {
      const r = index[b.dataset.key];
      press(b, r.key === v.key);
      b.setAttribute(
        "aria-label",
        t("record", {
          key: r.key,
          missing: fmt(r.summary.missing),
          all: fmt(r.summary.packets),
        }),
      );
    });
    details();
  }
  function render() {
    if (!state) return;
    for (const k of ["Read", "Trace"])
      $(k).hidden = state.view !== k.toLowerCase();
    all("[data-view]", (b) => press(b, b.dataset.view === state.view));
    if (state.view === "read") showFrame();
    else {
      dropPicture();
      showTrace();
    }
  }
  function move(packet, delay = false) {
    const v = index[state.sample];
    state.packet = Math.min(Math.max(packet, 0), v.packetMS.length - 1);
    details();
    clearTimeout(urlTimer);
    if (delay) urlTimer = setTimeout(() => save(), 300);
    else save();
  }
  function trace(sample) {
    choose(H.read("?view=trace&sample=" + sample, index));
  }
  function jump() {
    if (state.view === "read") {
      const { v, shot } = current();
      choose(
        { view: "trace", sample: v.key, packet: v.pos[shot.index] },
        true,
        true,
      );
    } else {
      const v = index[state.sample],
        frame = v.order[state.packet],
        list = shots[state.sample]?.shots;
      const i = list?.findIndex((s) => s.index === frame);
      choose(
        {
          view: "read",
          sample: list ? state.sample : "S04",
          step: i >= 0 ? i : 3,
        },
        true,
        true,
      );
    }
  }
  function mount() {
    const controls = [],
      choices = [],
      rows = [];
    for (let i = 0; i < 4; i++) {
      const btn = make("button");
      btn.onclick = () => choose({ ...state, step: i });
      controls.push(btn);
    }
    for (const key of H.samples) {
      choices.push(new Option(key, key));
      const b = make("button"),
        span = make("span", "", "cc-track");
      b.dataset.key = key;
      span.setAttribute("aria-hidden", "true");
      track(span, index[key]);
      b.append(
        make("b", key),
        span,
        make("strong", fmt(index[key].summary.missing)),
      );
      b.onclick = () => {
        trace(key);
        if (matchMedia("(max-width:860px)").matches) {
          $("Select").focus({ preventScroll: true });
          $("Select").scrollIntoView({ block: "start", behavior: "instant" });
        }
      };
      rows.push(b);
    }
    $("Steps").replaceChildren(...controls);
    $("List").replaceChildren(...rows);
    $("Select").replaceChildren(...choices);
  }
  async function init() {
    const id = ++serial;
    controller?.abort();
    controller = new AbortController();
    state = null;
    clearTimeout(urlTimer);
    dropPicture();
    $("Load").hidden = false;
    for (const k of ["Share", "Read", "Trace", "Views", "Error"])
      $(k).hidden = true;
    try {
      const [a, b] = await Promise.all([
        C.json("outputs/site-clock.json", H.pins.timeline, controller.signal),
        C.json("outputs/site-stills.json", H.pins.stills, controller.signal),
      ]);
      if (serial !== id) return;
      index = H.prepare(a);
      data = a;
      shots = H.images(b, index);
      mount();
      choose(H.read(location.search, index));
      $("Share").hidden = $("Views").hidden = false;
    } catch {
      if (serial === id) $("Error").hidden = false;
    } finally {
      if (serial === id) $("Load").hidden = true;
    }
  }
  initLang();
  translate();
  all(
    "[data-view]",
    (e) =>
      (e.onclick = () => {
        if (e.dataset.view !== state.view) jump();
      }),
  );
  all(
    "[data-case]",
    (e) => (e.onclick = () => choose({ ...state, sample: e.dataset.case })),
  );
  $("Inspect").onclick = $("ToRead").onclick = jump;
  $("Instead").onclick = () => choose({ ...state, sample: "S09" });
  $("Retry").onclick = init;
  $("Again").onclick = photo;
  $("Zoom").onclick = () => {
    zoom = !zoom;
    paint();
  };
  $("Select").onchange = () => trace($("Select").value);
  $("Gap").onclick = () => move(H.advance(index[state.sample], state.packet));
  $("Peak").onclick = () =>
    move(index[state.sample].pos[index[state.sample].summary.peakIndex]);
  $("Back").onclick = () => move(state.packet - 1);
  $("Forward").onclick = () => move(state.packet + 1);
  $("Cursor").oninput = (e) =>
    move(H.at(index[state.sample], e.target.valueAsNumber), true);
  $("Cursor").onchange = () => save();
  $("Cursor").onkeydown = (e) => {
    const n = state.packet;
    const points = {
      ArrowLeft: n - 1,
      ArrowDown: n - 1,
      ArrowUp: n + 1,
      ArrowRight: n + 1,
      Home: 0,
      End: index[state.sample].packetMS.length - 1,
      PageDown: n - 10,
      PageUp: n + 10,
    };
    if (Object.hasOwn(points, e.key)) {
      e.preventDefault();
      move(points[e.key], true);
    }
  };
  $("Share").onclick = async () => {
    save();
    const href = location.href;
    let key = "copied";
    try {
      await navigator.clipboard.writeText(href);
    } catch {
      key = "copyError";
    }
    if (href !== location.href) return;
    clearTimeout(shareTimer);
    set("Feedback", t(key));
    shareTimer = setTimeout(() => set("Feedback", ""), 3500);
  };
  addEventListener("visionlanguage", () => {
    set("Feedback", "");
    translate();
    render();
    save();
  });
  addEventListener("popstate", () => {
    if (!state) return;
    initLang();
    translate();
    choose(H.read(location.search, index));
  });
  addEventListener("pagehide", () => {
    clearTimeout(urlTimer);
    clearTimeout(shareTimer);
    controller?.abort();
    serial++;
    dropPicture();
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) {
      if (!state) init();
      else render();
    }
  });
  init();
})();
