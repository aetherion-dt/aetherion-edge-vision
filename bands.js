(() => {
  "use strict";
  const $ = (id) => document.getElementById("bt" + id);
  const options = new URL(location.href).searchParams;
  const langs = ["en", "ko", "ja"];
  if (options.get("study") === "elapsed") {
    const loading = document.getElementById("etLoading");
    document.getElementById("bandLab").remove();
    loading.hidden = false;
    let failed = false;
    function info() {
      const code = document.documentElement.lang;
      const msg = (key) => window.bandCopy[key][langs.indexOf(code)];
      loading.querySelector("p").textContent = msg(
        failed ? "error" : "loading",
      );
      const back = loading.querySelector("a");
      back.textContent = "← " + msg("title");
      back.href = "bands.html?lang=" + code;
    }
    info();
    addEventListener("visionlanguage", info);
    import("./elapsed.js")
      .then(({ start }) => {
        start(loading);
        removeEventListener("visionlanguage", info);
      })
      .catch(() => {
        failed = true;
        info();
      });
    return;
  }
  let lang = options.get("lang");
  if (!langs.includes(lang))
    lang = langs.includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (key, args = {}) =>
    window.bandCopy[key][langs.indexOf(lang)].replace(
      /\{(\w+)\}/g,
      (_, k) => args[k] ?? "",
    );
  const txt = (id, s) => ($(id).textContent = s);
  const ref = {
    cam: "24",
    rate: "3",
    mask: "1",
    idle: "0",
    basis: "all",
    model: "scale",
    group: "all",
    left: "oc",
    right: "arc",
    tick: 2,
    reveal: 52,
    zoom: false,
  };
  const methods = ["local", "byte", "oc", "single", "arc"],
    keys = ["miss", "withheld", "lost", "other", "unverified", "same"];
  const modes = {
    cam: ["17", "24"],
    model: ["vehicle", "scale"],
    group: ["all", "multi", "overlap", "band"],
    basis: ["all", "paired"],
    rate: ["1", "2", "3", "6"],
    mask: ["0", "1"],
    idle: ["0", "1"],
    left: methods,
    right: methods,
  };
  const icons = {
    prev: "M5 5v14M19 5L9 12l10 7Z",
    next: "M19 5v14M5 5l10 7-10 7Z",
    play: "M6 4l13 8-13 8Z",
    pause: "M8 5v14m8-14v14",
    zoom: "M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14M15 15l6 6M7 10h6m-3-3v6",
    fit: "M6 2v5H1 M18 2v5h5 M18 22v-5h5 M6 22v-5H1",
    reset: "M4 4v6h6M4 10a8 8 0 1 1 2 8",
    link: "M9 15l6-6m-5-1 3-3a4.3 4.3 0 1 1 6 6l-3 3m-2 2-3 3a4.3 4.3 0 1 1-6-6l3-3",
  };
  const icon = (name) =>
    '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" fill="none" aria-hidden="true"><path d="' +
    icons[name] +
    '"/></svg>';
  const state = { ...ref };
  for (const [k, list] of Object.entries(modes))
    if (list.includes(options.get(k))) state[k] = options.get(k);
  if (state.left === state.right)
    state.right = state.left === "arc" ? "oc" : "arc";
  if (/^-?[0-6]$/.test(options.get("tick") || ""))
    state.tick = Number(options.get("tick"));
  const defaultCenter = () =>
    state.cam === "24" ? [0.455, 0.485] : [0.33, 0.57];
  let center = defaultCenter();
  if (
    /^\d{1,3}$/.test(options.get("reveal") || "") &&
    +options.get("reveal") <= 100
  )
    state.reveal = +options.get("reveal");
  if (options.get("zoom") === "2") {
    state.zoom = true;
    for (const [i, k] of ["cx", "cy"].entries()) {
      if (
        /^\d{3,4}$/.test(options.get(k) || "") &&
        +options.get(k) >= 250 &&
        +options.get(k) <= 750
      )
        center[i] = Number(options.get(k)) / 1000;
    }
  }
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const idMap = {
    Left: "left",
    Right: "right",
    Model: "model",
    Group: "group",
  };
  const signed = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0");
  const textTime = (k) => (219 + k / 6).toFixed(3);
  const ticks = () =>
    Array.from(
      { length: Number(state.rate) * 2 + 1 },
      (_, n) => (n - Number(state.rate)) * (6 / Number(state.rate)),
    );
  const clockOn = () => state.idle === "1" && state.rate === "3";
  const keyName = () =>
    clockOn()
      ? state.mask === "1"
        ? "clockMask3"
        : "clock3"
      : (state.mask === "1" && state.rate !== "1" ? "mask" : "clear") +
        state.rate;
  const masks = (n) =>
    state.mask === "1" && state.rate !== "1" && n > 0 && n < 6;
  const tickLabel = (n) =>
    n < 0
      ? "warmup"
      : n === 0 || n === 6
        ? "endpoint"
        : masks(n)
          ? "art"
          : "clear";
  const dataSHA =
    "07415d1643e66c55de2351322a258e37586410ba4303949ddb5bdada1819e0bc";
  const imageSHA = {
    24: "c8949f9bb03a73e4d05d2b90b3143df2fdcb20deae027edafffb07cb9f572939",
    17: "33f059939043e4ae984780c932dc0a98c30e0dd5537588dd48d3e85b09be0b11",
  };
  const canvas = $("Frame"),
    ctx = canvas.getContext("2d", { alpha: false });
  let data = null,
    media = null,
    timer = null,
    shareTimer,
    request = 0,
    focused = false,
    pending = "";
  const events = (k, cb) => $(k).addEventListener("click", cb);
  const hint = (node, text) => {
    node.setAttribute("aria-label", text);
    node.title = text;
  };
  function url() {
    const u = new URL(location.href);
    for (const k of ["cx", "cy", "zoom", "reveal"]) u.searchParams.delete(k);
    if (state.reveal !== ref.reveal) u.searchParams.set("reveal", state.reveal);
    if (state.zoom) {
      u.searchParams.set("zoom", 2);
      u.searchParams.set("cx", Math.round(center[0] * 1000));
      u.searchParams.set("cy", Math.round(center[1] * 1000));
    }
    for (const k of Object.keys(modes)) u.searchParams.set(k, state[k]);
    u.searchParams.set("lang", lang);
    u.searchParams.set("tick", state.tick);
    $("Interval").href =
      "bands.html?" +
      new URLSearchParams({
        study: "elapsed",
        lang,
        cam: state.cam,
        model: state.model,
        mask: state.mask,
        pace: "early",
      });
    if (u.href !== location.href) history.replaceState(history.state, "", u);
  }
  async function loadChecked(file, check) {
    const r = await fetch(file, {
      credentials: "omit",
      cache: "no-cache",
      referrerPolicy: "no-referrer",
    });
    if (!r.ok) throw Error();
    const buf = await r.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
    if (
      Array.from(hash, (n) => n.toString(16).padStart(2, "0")).join("") !==
      check
    )
      throw Error();
    return buf;
  }
  function pressed(selector, key) {
    for (const node of document.querySelectorAll(selector))
      node.setAttribute(
        "aria-pressed",
        node.dataset[key] === state[key] ? "true" : "false",
      );
  }
  function setIcon(el, k) {
    el.innerHTML = icon(k);
  }
  function words() {
    const el = document.getElementById("bandLab");
    el.querySelectorAll("[data-word]").forEach(
      (n) => (n.textContent = t(n.dataset.word)),
    );
    el.querySelectorAll("[data-label]").forEach((n) =>
      hint(n, t(n.dataset.label)),
    );
    el.querySelectorAll("[data-icon]").forEach((n) =>
      setIcon(n, n.dataset.icon),
    );
    for (const id of ["Left", "Right"])
      $(id).replaceChildren(...methods.map((m) => new Option(t(m), m)));
    $("Doc").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/bands" +
      (lang === "en" ? "" : "." + lang) +
      ".md";
    document.title = t("title") + " · Aetherion Edge Vision";
    $("Glossary").innerHTML = [5, 0, 1, 2, 3, 4]
      .map(
        (i) =>
          "<dt>" + t(keys[i]) + "</dt><dd>" + t("def_" + keys[i]) + "</dd>",
      )
      .join("");
  }
  function draw() {
    const k = state.tick,
      mark = t(tickLabel(k));
    txt("ViewTitle", t("scene", { c: state.cam }));
    txt("Stamp", textTime(k) + " s");
    txt("CamBadge", "C" + state.cam);
    txt("MaskStamp", mark);
    $("MaskStamp").classList.toggle("btActive", masks(k));
    txt("Clock", textTime(k) + " s");
    txt(
      "Slots",
      state.rate === "1"
        ? t("none")
        : t("between", { n: Number(state.rate) - 1 }),
    );
    const compare = Boolean(media && masks(k));
    $("Wipe").hidden = !compare;
    $("Wipe").style.setProperty("--split", state.reveal + "%");
    $("Wipe").setAttribute("aria-valuenow", String(state.reveal));
    $("Wipe").setAttribute(
      "aria-valuetext",
      t("wipeVal", { n: state.reveal, m: 100 - state.reveal }),
    );
    $("Original").hidden = !compare || state.reveal < 25;
    $("MaskStamp").hidden = compare && state.reveal > 69;
    txt("Hint", t(state.zoom ? "pan" : compare ? "wipeTip" : "normal"));
    $("Zoom").setAttribute("aria-pressed", String(state.zoom));
    hint($("Zoom"), t(state.zoom ? "fit" : "zoom"));
    $("Zoom").querySelector("span").textContent = t(
      state.zoom ? "fit" : "zoom",
    );
    setIcon($("Zoom").querySelector("i"), state.zoom ? "fit" : "zoom");
    canvas.setAttribute(
      "aria-label",
      t("alt", {
        c: state.cam,
        s: textTime(k),
        mark,
        mode: t(state.zoom ? "pan" : "normal"),
      }),
    );
    canvas.tabIndex = state.zoom ? 0 : -1;
    canvas.style.cursor = state.zoom ? "crosshair" : "zoom-in";
    $("Prev").disabled = !media || k === -6;
    $("Next").disabled = !media || k === 6;
    $("Play").disabled = $("Zoom").disabled = !media;
    for (const btn of $("Ticks").children) {
      const stamp = Number(btn.dataset.time);
      btn.setAttribute("aria-current", String(stamp === k));
    }
    ctx.fillStyle = "#0a1522";
    ctx.fillRect(0, 0, 1536, 864);
    if (!media) return;
    const index = k + 6,
      z = state.zoom ? 2 : 1,
      dx = state.zoom ? clamp(center[0] - 0.25, 0, 0.5) : 0,
      dy = state.zoom ? clamp(center[1] - 0.25, 0, 0.5) : 0;
    ctx.save();
    ctx.scale(z, z);
    ctx.translate(-dx * 1536, -dy * 864);
    ctx.drawImage(
      media,
      (index % 4) * 768,
      Math.floor(index / 4) * 432,
      768,
      432,
      0,
      0,
      1536,
      864,
    );
    if (masks(k)) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect((1536 * state.reveal) / 100, 0, 1536, 864);
      ctx.clip();
      ctx.scale(z, z);
      ctx.translate(-dx * 1536, -dy * 864);
      ctx.fillStyle = "rgb(114 114 114)";
      for (let i = 0; i < 6; i++)
        ctx.fillRect((320 * i + 128) * 0.8, 0, 64 * 0.8, 864);
    }
    ctx.restore();
  }
  function makeTicks() {
    const available = ticks();
    state.tick = available.reduce(
      (prev, n) =>
        Math.abs(n - state.tick) < Math.abs(prev - state.tick) ? n : prev,
      available[0],
    );
    $("Ticks").replaceChildren(
      ...Array.from({ length: 13 }, (_, i) => {
        const k = i - 6,
          show = available.includes(k);
        const node = document.createElement(show ? "button" : "span");
        node.dataset.time = k;
        node.className =
          k < 0
            ? "btHistory"
            : k === 0 || k === 6
              ? "btEdge"
              : masks(k)
                ? "btGrey"
                : "btSeen";
        if (show) {
          hint(node, t("tick", { s: textTime(k), mark: t(tickLabel(k)) }));
          node.onclick = () => {
            stop();
            state.tick = k;
            draw();
            url();
          };
        } else node.setAttribute("aria-hidden", "true");
        return node;
      }),
    );
  }
  function controls() {
    pressed("[data-cam]", "cam");
    pressed("[data-rate]", "rate");
    pressed("[data-basis]", "basis");
    for (const [id, k] of Object.entries(idMap)) $(id).value = state[k];
    const one = state.rate === "1";
    $("Scheduler").hidden = state.rate !== "3";
    $("Idle").checked = clockOn();
    $("Sign").hidden = !clockOn();
    $("Mask")
      .querySelectorAll("button")
      .forEach((n) => {
        n.disabled = one;
        n.setAttribute(
          "aria-pressed",
          String(n.dataset.mask === (one ? "0" : state.mask)),
        );
      });
  }
  function setPlaying(playing) {
    hint($("Play"), t(playing ? "pause" : "play"));
    setIcon($("Play").querySelector("i"), playing ? "pause" : "play");
  }
  function stop() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
      url();
    }
    setPlaying(false);
  }
  function play() {
    if (!media) return;
    if (timer !== null) return stop();
    if (state.tick === 6) state.tick = -6;
    draw();
    setPlaying(true);
    function step() {
      if (state.tick === 6) {
        stop();
        return;
      }
      state.tick += 6 / Number(state.rate);
      draw();
      url();
      if (state.tick === 6) {
        stop();
        return;
      }
      timer = setTimeout(step, 4000 / Number(state.rate));
    }
    timer = setTimeout(step, 4000 / Number(state.rate));
  }
  function shift(direction) {
    stop();
    state.tick = clamp(
      state.tick + (direction * 6) / Number(state.rate),
      -6,
      6,
    );
    draw();
    url();
  }
  async function picture() {
    if (media && media.dataset.camera === state.cam) return;
    if (pending === state.cam) return;
    const c = state.cam,
      seq = ++request;
    pending = c;
    media = null;
    $("ImageFail").hidden = true;
    $("Scene").setAttribute("aria-busy", "true");
    draw();
    try {
      const buf = await loadChecked("media/bands-" + c + ".jpg", imageSHA[c]);
      if (seq !== request) return;
      const img = new Image();
      img.dataset.camera = c;
      const src = URL.createObjectURL(new Blob([buf], { type: "image/jpeg" }));
      try {
        img.src = src;
        await img.decode();
      } finally {
        URL.revokeObjectURL(src);
      }
      if (img.naturalWidth !== 3072 || img.naturalHeight !== 1728)
        throw Error();
      if (seq === request) media = img;
    } catch {
      if (seq === request) $("ImageFail").hidden = false;
    } finally {
      if (seq === request) {
        pending = "";
        $("Scene").setAttribute("aria-busy", "false");
        draw();
      }
    }
  }

  function bar(host, values, n) {
    const same = values[5],
      ratio = n ? same / n : 0;
    $(host).innerHTML =
      '<div class="btMetric"><strong>' +
      same +
      "</strong><span>/ " +
      n +
      "</span><b>" +
      (n ? (100 * ratio).toFixed(1) + "%" : "—") +
      "</b></div>" +
      '<div class="btLine" aria-hidden="true"><i style="width:' +
      100 * ratio +
      '%"></i></div>' +
      "<p>" +
      t("extra", { o: values[3], u: values[4] }) +
      "</p>";
  }
  function counts() {
    const all = data.cameras[state.cam].models[state.model].groups[state.group];
    const rows = all[keyName()],
      left = rows[state.left],
      right = rows[state.right];
    const n = left.reduce((a, b) => a + b),
      k = n - left[0],
      d = state.basis === "all" ? n : k;
    txt(
      "Population",
      t("population", { n, k }) + (n < 50 || k < 10 ? t("tiny") : ""),
    );
    bar("First", left, d);
    bar("Second", right, d);
    txt("Delta", k ? t("delta", { n: signed(right[5] - left[5]) }) : t("zero"));
    txt(
      "Reading",
      !k
        ? t("noPair")
        : state.rate === "1" && [state.left, state.right].includes("local")
          ? t("timeout")
          : t("noStart", { a: left[1], b: right[1] }),
    );
    txt(
      "Condition",
      [
        t("cam", { c: state.cam }),
        $("Model").selectedOptions[0].textContent,
        state.rate + " Hz",
        t(masks(1) ? "art" : "clear"),
        ...(clockOn() ? [t("clockActive")] : []),
        t(state.group),
        t("fullN", { n }),
      ].join(" · "),
    );
    const order = [5, 0, 1, 2, 3, 4];
    const row = (m) => {
      const v = rows[m];
      const spans = order
        .map(
          (i) =>
            '<i data-color="' +
            i +
            '" style="width:' +
            (n ? (100 * v[i]) / n : 0) +
            '%"></i>',
        )
        .join("");
      const caption = m === state.left ? "A" : m === state.right ? "B" : "";
      return (
        '<div class="btResultRow"><div class="btName"><b>' +
        t(m) +
        "</b>" +
        (caption
          ? '<i class="btPick' + caption + '">' + caption + "</i>"
          : "") +
        '</div><div class="btLine btBreak" aria-hidden="true">' +
        spans +
        "</div><dl>" +
        order
          .map(
            (i) =>
              '<div><dt data-color="' +
              i +
              '">' +
              t(keys[i]) +
              "</dt><dd>" +
              v[i] +
              "</dd></div>",
          )
          .join("") +
        "</dl></div>"
      );
    };
    $("Rows").innerHTML = methods.map(row).join("");
  }
  function fixed() {
    const mark = (label, a, b, base) => {
      const meter = (name, x) =>
        '<div class="btTiny"><span>' +
        name +
        '</span><div class="btLine" aria-hidden="true"><i style="width:' +
        (100 * x) / base +
        '%"></i></div><b>' +
        x +
        "</b></div>";
      return (
        '<div class="btSub"><div class="btTitle"><span>' +
        label +
        "</span><strong>" +
        signed(b - a) +
        "</strong></div>" +
        meter("OC-SORT", a) +
        meter("ARC-SORT", b) +
        "</div>"
      );
    };
    $("Main").innerHTML = ["17", "24"]
      .map((c) => {
        const v = data.cameras[c].models.scale.primary,
          q = v.postHocBothStarted;
        return (
          "<article><h3>" +
          t("cam", { c }) +
          "</h3>" +
          mark(t("overall", { n: v.references }), v.oc, v.arc, v.references) +
          mark(
            t("common", { n: q.eligible }) + " · " + t("later"),
            q.oc,
            q.arc,
            q.eligible,
          ) +
          "<p>" +
          t("shift", { g: v.gain, l: v.loss, h: q.gainedFromWithheld }) +
          '</p><p class="btAmber">' +
          t("warningGain", { x: v.uncertain[0], y: v.uncertain[1] }) +
          "</p></article>"
        );
      })
      .join("");
    txt("Afterword", t("after"));
  }
  function refresh() {
    if (!data) return;
    stop();
    controls();
    makeTicks();
    counts();
    url();
    draw();
    picture();
  }
  function choose(k, v) {
    if (state[k] === v) return;
    if (k === "left" && state.right === v) state.right = state.left;
    if (k === "right" && state.left === v) state.left = state.right;
    if (k === "rate") state.idle = "0";
    state[k] = v;
    if (k === "mask" && v === "1" && state.reveal >= 90)
      state.reveal = ref.reveal;
    if (k === "cam") {
      center = defaultCenter();
      state.zoom = false;
    }
    if ((k === "mask" || k === "rate") && state.rate !== "1")
      state.tick = 6 / Number(state.rate);
    if (k === "rate" && state.rate === "1") state.tick = 0;
    refresh();
  }
  function language() {
    const doc = document.documentElement.lang;
    lang = langs.includes(doc) ? doc : "en";
    words();
    if (data) {
      fixed();
      refresh();
    } else if (!$("Retry").hidden)
      $("Pending").querySelector("span").textContent = t("error");
  }
  function jump() {
    if (
      !location.hash ||
      focused ||
      performance.getEntriesByType("navigation")[0]?.type === "back_forward"
    )
      return;
    if (["#breakdown", "#paired", "#bandLab"].includes(location.hash))
      document
        .getElementById(location.hash.slice(1))
        .scrollIntoView({ block: "start" });
  }
  async function init() {
    $("Retry").hidden = true;
    $("Pending").querySelector("span").textContent = t("loading");
    try {
      const buf = await loadChecked("outputs/bands-study.json", dataSHA);
      data = JSON.parse(new TextDecoder().decode(buf));
      $("Data").hidden = false;
      $("Pending").hidden = true;
      fixed();
      refresh();
      requestAnimationFrame(jump);
    } catch {
      data = null;
      $("Pending").hidden = false;
      $("Data").hidden = true;
      $("Pending").querySelector("span").textContent = t("error");
      $("Retry").hidden = false;
    }
  }
  async function share() {
    stop();
    url();
    clearTimeout(shareTimer);
    try {
      await navigator.clipboard.writeText(location.href);
      txt("Toast", t("copied"));
    } catch {
      txt("Toast", t("copyFail"));
    }
    shareTimer = setTimeout(() => txt("Toast", ""), 3600);
  }
  function reset(preset) {
    const camera = state.cam;
    Object.assign(state, ref);
    if (preset) state.cam = camera;
    center = defaultCenter();
    refresh();
    if (preset) {
      const u = new URL(location.href);
      u.hash = "";
      history.replaceState(history.state, "", u);
      $("Camera")
        .querySelector('[aria-pressed="true"]')
        .focus({ preventScroll: true });
      document.getElementById("bandLab").scrollIntoView({ block: "start" });
    }
  }
  for (const [id, k] of Object.entries(idMap))
    $(id).onchange = () => choose(k, $(id).value);
  for (const field of ["cam", "rate", "basis", "mask"])
    document
      .querySelectorAll("[data-" + field + "]")
      .forEach((el) => (el.onclick = () => choose(field, el.dataset[field])));
  $("Idle").onchange = () => choose("idle", $("Idle").checked ? "1" : "0");
  events("Share", share);
  events("Retry", init);
  events("RetryImg", picture);
  events("Reset", () => reset(false));
  events("Preset", () => reset(true));
  events("Prev", () => shift(-1));
  events("Next", () => shift(1));
  events("Play", play);
  events("Zoom", () => {
    state.zoom = !state.zoom;
    center = defaultCenter();
    url();
    draw();
  });
  const wipe = $("Wipe");
  const pointer = (e) => {
    const r = canvas.getBoundingClientRect();
    state.reveal = clamp(
      Math.round(((e.clientX - r.x) * 100) / r.width),
      0,
      100,
    );
    draw();
  };
  wipe.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    stop();
    wipe.setPointerCapture(e.pointerId);
    pointer(e);
  };
  wipe.onpointermove = (e) => {
    if (wipe.hasPointerCapture(e.pointerId)) pointer(e);
  };
  wipe.onlostpointercapture = url;
  wipe.onkeydown = (e) => {
    const goal = {
      Home: 0,
      End: 100,
      PageUp: state.reveal + 15,
      PageDown: state.reveal - 15,
      ArrowRight: state.reveal + 3,
      ArrowUp: state.reveal + 3,
      ArrowLeft: state.reveal - 3,
      ArrowDown: state.reveal - 3,
    };
    if (!Object.hasOwn(goal, e.key)) return;
    e.preventDefault();
    stop();
    state.reveal = clamp(goal[e.key], 0, 100);
    draw();
    url();
  };
  canvas.onclick = (e) => {
    if (!media) return;
    const rect = canvas.getBoundingClientRect();
    const px = clamp((e.clientX - rect.x) / rect.width, 0, 1),
      py = clamp((e.clientY - rect.y) / rect.height, 0, 1);
    center = state.zoom
      ? [
          clamp(center[0] - 0.25, 0, 0.5) + px * 0.5,
          clamp(center[1] - 0.25, 0, 0.5) + py * 0.5,
        ]
      : [px, py];
    center = center.map((v) => clamp(v, 0.25, 0.75));
    state.zoom = true;
    draw();
    canvas.focus({ preventScroll: true });
    url();
  };
  canvas.onkeydown = (e) => {
    const arrows = {
      ArrowRight: [0.07, 0],
      ArrowLeft: [-0.07, 0],
      ArrowUp: [0, -0.07],
      ArrowDown: [0, 0.07],
    };
    if (e.key === "Escape" && state.zoom) {
      state.zoom = false;
      draw();
      url();
      $("Zoom").focus();
      return;
    }
    if (!state.zoom || !arrows[e.key]) return;
    e.preventDefault();
    center = center.map((v, i) => clamp(v + arrows[e.key][i], 0.25, 0.75));
    url();
    draw();
  };
  addEventListener("visionlanguage", language);
  for (const k of ["wheel", "pointerdown", "touchstart", "keydown"])
    window.addEventListener(k, () => (focused = true), {
      once: true,
      passive: true,
    });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  addEventListener("pagehide", stop);
  words();
  init();
})();
