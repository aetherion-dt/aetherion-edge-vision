// Four distinct data flows. Visiting a link can never start a model, file reader or camera.
(() => {
  "use strict";
  const C = PlumeCore,
    P = PlumePaint;
  const $ = (id) => document.getElementById("pl" + id);
  const set = (id, s) => ($(id).textContent = s);
  const root = document.getElementById("plume");
  const all = (selector) => Array.from(root.querySelectorAll(selector));
  const requestedLanguage = new URLSearchParams(location.search).get("lang");
  if (["en", "ko", "ja"].includes(requestedLanguage))
    document.documentElement.lang = requestedLanguage;
  let wide = false,
    sceneSettings = null;
  const lang = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (key, vars = {}) => {
    const line = window.PlumeWords[key]?.[["en", "ko", "ja"].indexOf(lang())];
    if (!line) throw Error("Unknown message " + key);
    return line.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
  };
  const link = (href, word) => {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = word;
    a.rel = "noreferrer";
    return a;
  };
  const option = (value, label) => new Option(label, value);
  const pressed = (el, on) => el.setAttribute("aria-pressed", String(!!on));
  const select = (el, key) =>
    all("[data-" + el + "]").forEach((b) =>
      pressed(b, b.dataset[el] === String(key)),
    );
  const oneOf = (x, values, d) => (values.includes(x) ? x : d);
  const integer = (val, lo, hi, d) =>
    /^\d{1,5}$/.test(val ?? "") ? C.clamp(Number(val), lo, hi) : d;
  const sides = ["A", "B"];
  const repo =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/plume";
  const s = {
    view: "scene",
    task: "smoke",
    cut: 2500,
    rule: "confirm",
    step: 1,
    offset: 0,
    clip: "windsor",
    tick: 15,
    zoom: 1,
    x: 0.5,
    y: 0.5,
    overlay: true,
    rulePair: false,
    models: [],
    filter: "all",
    record: "",
    image: null,
    scores: null,
    engines: null,
    ms: null,
    pending: false,
    playing: false,
    bad: false,
  };
  let info,
    scenes,
    study,
    device,
    playTimer,
    load,
    copyTimer,
    nonce = 0,
    sceneCache,
    requested = 0,
    clock = 0,
    goal = 0,
    rendering = false,
    ready = false;
  const methods = () => info.tasks[s.task].methods;
  const title = (k) =>
    ["viewer", "viewer640"].includes(k)
      ? "YOLO26s · " + info.models[k].size
      : t(
          {
            fire: "baselineFire",
            smoke: "baselineSmoke",
            dual: "dualName",
            lookout: "lookoutName",
          }[k],
        );
  const pickRule = (i) => (s.rulePair ? (i ? "confirm" : "single") : s.rule);
  const chosen = (i) => ({
    model: s.models[i],
    cut: s.cut,
    step: s.step,
    offset: s.offset,
    rule: pickRule(i),
  });
  const base = () =>
    s.view === "local"
      ? [info.tasks[s.task].primaryPair[0], "dual"]
      : [...info.tasks[s.task].primaryPair];
  const samePair = (arr) => s.models.every((x, i) => x === arr[i]);
  const clip = () => scenes.clips[s.clip];
  const count = () => clip().frames / 4;
  function setLayout() {
    root.classList.toggle("pl-stacked", wide);
    pressed($("Expand"), wide);
    set("Expand", t(wide ? "side" : "stack"));
  }
  function url() {
    const u = new URL(location.href);
    u.search = "";
    u.hash = "";
    const params = {
      lang: lang(),
      view: s.view,
      task: s.task,
      cut: (s.cut / 10000).toFixed(2),
      a: s.models[0],
      b: s.models[1],
    };
    if (s.view !== "local") params.rule = s.rulePair ? "pair" : s.rule;
    if (s.view === "scene")
      Object.assign(params, {
        clip: s.clip,
        tick: s.tick,
        zoom: s.zoom,
        x: Math.round(s.x * 1000),
        y: Math.round(s.y * 1000),
        boxes: s.overlay ? 1 : 0,
      });
    if (s.view === "study")
      Object.assign(params, {
        hz: 5 / s.step,
        phase: s.offset,
        filter: s.filter,
        row: s.record,
      });
    for (const [key, val] of Object.entries(params))
      if (val !== "") u.searchParams.set(key, val);
    return u.href;
  }
  // Coalesce slider and keyboard edits. A tab change still gets a history entry.
  let writeTimer,
    lastWrite = -Infinity;
  function cancelWrite() {
    clearTimeout(writeTimer);
    writeTimer = undefined;
  }
  function writeLink(push = false) {
    cancelWrite();
    const href = url();
    if (href === location.href) return;
    try {
      history[push ? "pushState" : "replaceState"](history.state, "", href);
      lastWrite = performance.now();
    } catch {
      // A sandbox can disable history. The copy button always uses the live state.
    }
  }
  function remember(push = false) {
    if (!ready || (!push && !window.visionText && !requestedLanguage)) return;
    const left = lastWrite + 450 - performance.now();
    if (push || left <= 0) return writeLink(push);
    if (writeTimer === undefined) writeTimer = setTimeout(writeLink, left);
  }
  function restore() {
    const q = new URLSearchParams(location.search);
    s.view = oneOf(q.get("view"), ["scene", "study", "local"], "scene");
    s.task = oneOf(q.get("task"), C.tasks, "smoke");
    s.models = ["a", "b"].map((k, i) => oneOf(q.get(k), methods(), base()[i]));
    s.cut = oneOf(q.get("cut"), ["0.10", "0.25", "0.50"], "0.25") * 10000;
    s.rule = oneOf(q.get("rule"), C.rules, "confirm");
    s.rulePair = q.get("rule") === "pair" && s.view !== "local";
    if (s.rulePair) s.models[1] = s.models[0];
    s.step = q.get("hz") === "1" ? 5 : 1;
    s.offset = integer(q.get("phase"), 0, s.step - 1, 0);
    s.filter = oneOf(
      q.get("filter"),
      ["all", "change", "pos", "neg", "gaps"],
      "all",
    );
    s.record = /^[FS][+-]\d{2}$/.test(q.get("row") || "") ? q.get("row") : "";
    s.clip = oneOf(q.get("clip"), info.scenes, "windsor");
    s.tick = integer(q.get("tick"), 0, count() - 1, 15);
    s.zoom = Number(oneOf(q.get("zoom"), ["1", "2", "4"], "1"));
    s.x = integer(q.get("x"), 0, 1000, 500) / 1000;
    s.y = integer(q.get("y"), 0, 1000, 500) / 1000;
    s.overlay = q.get("boxes") !== "0";
  }
  function stop() {
    clearTimeout(playTimer);
    s.playing = false;
    if (!ready) return;
    $("Play").querySelector("span").textContent = t("play");
    $("Play").querySelector("path").setAttribute("d", "M7 4v16l13-8z");
  }
  function resetZoom() {
    s.zoom = 1;
    s.x = s.y = 0.5;
  }
  function cleanMedia() {
    stop();
    nonce++;
    requested++;
    rendering = false;
    const old = load;
    load = null;
    old?.controller.abort();
    if (old?.v) {
      old.v.pause();
      old.v.removeAttribute("src");
      old.v.load();
    }
    if (old?.url) URL.revokeObjectURL(old.url);
    device?.release();
    s.scores = s.image = s.engines = s.ms = null;
    s.bad = s.pending = false;
    sceneCache = null;
  }
  function changeView(view, save = true, keepPair = false) {
    if (save) writeLink();
    if (view === "local" && s.view !== "local") {
      const { models, task, clip, tick, rulePair, rule, cut, overlay } = s;
      sceneSettings = {
        models: models.slice(),
        task,
        clip,
        tick,
        rulePair,
        rule,
        cut,
        overlay,
      };
    } else if (s.view === "local" && view !== "local" && sceneSettings) {
      Object.assign(s, sceneSettings);
      sceneSettings = null;
    }
    cleanMedia();
    s.view = view;
    resetZoom();
    if (view === "local") {
      s.rulePair = false;
      if (!keepPair) s.models = base();
      s.overlay = true;
    }
    if (save) remember(true);
    enter();
  }
  function preset(kind) {
    if (s.view === "local") return;
    if (kind === "rule") {
      s.models = ["viewer", "viewer"];
      s.rulePair = true;
    } else {
      s.rulePair = false;
      s.models = kind === "size" ? [...info.tasks[s.task].sizeControl] : base();
      s.rule = "confirm";
    }
    s.cut = 2500;
    s.step = 1;
    s.offset = 0;
    s.filter = "all";
    s.record = "";
    change();
  }
  function modes() {
    for (const b of all("[data-tab]")) {
      const active = b.dataset.tab === s.view;
      pressed(b, active);
      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
    $("Sources").hidden = s.view !== "scene";
    $("Presets").hidden = s.view === "local";
    $("Reel").hidden = s.view !== "scene";
    $("StudyControls").hidden = $("Analysis").hidden = s.view !== "study";
    $("Device").hidden = $("DeviceNote").hidden = s.view !== "local";
    $("ScreenControls").hidden = s.view === "study";
    $("Share").hidden = s.view === "local";
    root.dataset.view = s.view;
    $("SwitchLayout").hidden = s.view === "study";
    setLayout();
  }
  function explain() {
    const kind = { scene: "fixed", study: "recount", local: "direct" }[s.view];
    set("Source", t(kind));
    const size = samePair(info.tasks[s.task].sizeControl);
    set(
      "Explain",
      t(
        s.rulePair
          ? "ruleInfo"
          : size && s.view !== "local"
            ? "sameInfo"
            : kind + "Info",
      ),
    );
    select("task", s.task);
    $("Cut").value = (s.cut / 10000).toFixed(2);
    $("Rule").value = s.rule;
    $("Rule").closest("label").hidden = s.rulePair;
    select(
      "preset",
      s.rulePair ? "rule" : samePair(base()) ? "primary" : size ? "size" : "",
    );
  }
  function controls() {
    explain();
    sides.forEach((side, i) => {
      const el = $(side + "Select");
      el.replaceChildren(...methods().map((k) => option(k, title(k))));
      el.value = s.models[i];
      el.setAttribute("aria-label", t("model") + " " + side);
      $(side + "Canvas").setAttribute("aria-label", t("imageAlt", { side }));
      $(side + "Canvas").parentElement.hidden = s.view === "study";
      $(side + "Result").hidden = s.view === "study";
      $(side + "Stats").hidden = s.view !== "study";
      $(side + "Sub").textContent = s.view === "local" ? "" : t(pickRule(i));
    });
  }
  function notice(k) {
    clearTimeout(copyTimer);
    set("Message", k ? t(k) : "");
    if (k) copyTimer = setTimeout(() => set("Message", ""), 4500);
  }
  function modelChanged(index, event) {
    const key = event.target.value;
    if (!methods().includes(key)) return;
    if (s.view === "local") device.reset();
    s.models[index] = key;
    if (s.rulePair) s.models[1 - index] = key;
    change();
  }
  function change() {
    s.record = "";
    s.filter = "all";
    sceneCache = null;
    controls();
    if (s.view === "study") study.draw();
    else if (s.view === "scene") {
      showScene();
      draw();
    } else {
      device.draw();
      draw();
    }
    remember();
  }
  function renderPair() {
    sides.forEach((side, index) => {
      const panel = $(side);
      panel.dataset.side = side;
      panel.innerHTML = `<div class="pl-select"><b>${side}</b><select id="pl${side}Select"></select><span id="pl${side}Sub"></span></div>
 <div class="pl-window"><canvas tabindex="0" id="pl${side}Canvas" width="960" height="540" role="img"></canvas>
 <span id="pl${side}Shade"></span></div>
 <div id="pl${side}Result" class="pl-out"></div>
 <div id="pl${side}Stats" class="pl-stats" hidden></div>`;
      $(side + "Select").onchange = (e) => modelChanged(index, e);
      const cv = $(side + "Canvas");
      cv.onclick = (e) => {
        if (s.image) {
          P.point(cv, s.image, s, e);
          draw();
          remember();
        }
      };
      cv.onkeydown = (e) => {
        const shift = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowDown: [0, 1],
          ArrowUp: [0, -1],
        }[e.key];
        if (!s.image || !shift || s.zoom === 1) return;
        e.preventDefault();
        s.x = C.clamp(s.x + (shift[0] * 0.25) / s.zoom, 0, 1);
        s.y = C.clamp(s.y + (shift[1] * 0.25) / s.zoom, 0, 1);
        draw();
        remember();
      };
    });
  }
  function draw() {
    if (s.view === "study") return;
    select("z", s.zoom);
    pressed($("Overlay"), s.overlay);
    $("ZoomHint").hidden = s.zoom === 1;
    let hasBox = false;
    sides.forEach((side, i) => {
      const name = s.models[i];
      const row = s.scores?.[name]?.[s.task];
      const el = $(side + "Result");
      const p = row?.[0];
      const signal =
        s.view === "scene" ? sceneCache?.[i]?.marks[s.tick] === 2 : p >= s.cut;
      const status =
        p === undefined
          ? "pending"
          : signal
            ? "hit"
            : p >= s.cut
              ? "waiting"
              : "none";
      const cv = $(side + "Canvas");
      P.draw(cv, s.image, row, i, s);
      const shade = $(side + "Shade");
      shade.hidden = !!s.image;
      shade.textContent = s.pending
        ? t("prep")
        : s.bad
          ? t("sourceFailed")
          : t("noData");
      el.innerHTML = `<strong data-result="${status}">${t(status)}</strong><span>${t("slot")} <b>${p === undefined ? "—" : (p / 10000).toFixed(4)}</b></span>`;
      hasBox ||= p >= s.cut && row?.length === 5;
      if (s.view === "local") {
        $(side + "Sub").textContent = s.engines?.[name]?.toUpperCase() || "";
        if (s.ms?.[name] !== undefined)
          el.append(
            Object.assign(document.createElement("span"), {
              textContent: Math.round(s.ms[name]) + " ms",
            }),
          );
      }
    });
    $("Center").disabled = !hasBox;
    set(
      "Frame",
      !s.image
        ? ""
        : s.view === "scene"
          ? t("frame", { n: s.tick * 4, ms: (s.tick / 5).toFixed(2) })
          : t("frameLocal", { size: s.image.width + " × " + s.image.height }),
    );
  }
  let readingKey = "";
  function showScene() {
    const now = clip();
    if (!sceneCache)
      sceneCache = s.models.map((key, i) =>
        C.observe(
          now.scores[key][s.task].map((v) => v[0]),
          s.cut,
          pickRule(i),
        ),
      );
    const n = count();
    $("Seek").max = n - 1;
    $("Seek").value = s.tick;
    $("Seek").setAttribute(
      "aria-valuetext",
      t("frame", { n: s.tick * 4, ms: (s.tick / 5).toFixed(2) }),
    );
    set("Time", (s.tick / 5).toFixed(2) + " / " + (n / 5).toFixed(2) + " s");
    $("Prev").disabled = s.tick === 0;
    $("Next").disabled = s.tick === n - 1;
    $("Play").disabled = s.bad || !load?.ready;
    for (const [i, key] of s.models.entries()) {
      const a = sceneCache[i];
      P.wave(
        $("Wave" + sides[i]),
        { row: now.scores[key][s.task].map((v) => v[0]), marks: a.marks },
        s.cut,
        i,
        s.tick,
      );
    }
    const signature = [
      nonce,
      lang(),
      ...s.models,
      s.task,
      s.rulePair,
      s.rule,
      s.cut,
    ].join(":");
    if (readingKey === signature) return;
    readingKey = signature;
    $("Reading").innerHTML =
      `<div>${sceneCache.map((d, i) => `<span data-side="${sides[i]}"><b>${sides[i]}</b> ${t("howMany", { n: d.marks.filter((x) => x === 2).length, k: n })}</span>`).join("")}</div><p>${s.rulePair || s.rule === "confirm" ? t("twice") : t("brief")} ${t("noTruth")}</p><div><button type="button" id="plUseStudy">${t("move")} →</button><button type="button" id="plUseLive">${t("realEx")} →</button></div>`;
    $("UseStudy").onclick = () => changeView("study");
    $("UseLive").onclick = () => changeView("local", true, true);
    credit($("Footage"), s.clip);
  }
  function credit(node, key) {
    const now = scenes.clips[key];
    node.replaceChildren(
      link(now.source, now.by + " ↗"),
      " · ",
      link(
        now.license === "CC0"
          ? "https://creativecommons.org/publicdomain/zero/1.0/"
          : "https://creativecommons.org/licenses/by/3.0/",
        now.license,
      ),
      " · ",
      t("trim", { start: now.start, end: now.start + now.frames / 20 }),
    );
  }
  function stopBad() {
    cleanMedia();
    s.bad = true;
    set("Message", "");
    showScene();
    draw();
    $("Disagree").disabled = true;
    $("Play").disabled = false;
    $("Play").querySelector("span").textContent = t("retry");
  }
  function move(tick, pause = true) {
    if (s.view !== "scene") return;
    if (pause) stop();
    goal = C.clamp(tick, 0, count() - 1);
    requested++;
    $("Seek").value = goal;
    if (!load?.ready) return;
    if (!rendering) seek(load, nonce);
  }
  // Only the eight public excerpts have the known 20 fps clock. Some
  // decoders coalesce a seek within the already presented first frame.
  // Visit a different verified frame before seeking back. Neither view
  // can submit the intermediate image for display or inference.
  async function seekSample(video, seconds, signal) {
    if (seconds === 0 && video.currentTime < 0.001)
      await P.seek(video, 0.112, signal, 0.1);
    await P.seek(video, seconds + 0.012, signal, seconds);
  }
  async function seek(job, tag) {
    rendering = true;
    try {
      for (;;) {
        const next = goal,
          version = requested;
        await seekSample(job.v, next / 5, job.controller.signal);
        if (tag !== nonce) return;
        if (version !== requested) continue;
        s.image = P.frame(job.v);
        s.tick = next;
        s.pending = false;
        s.scores = Object.fromEntries(
          Object.entries(clip().scores).map(([model, r]) => [
            model,
            Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v[next]])),
          ]),
        );
        showScene();
        draw();
        if (!s.playing || next === count() - 1) {
          stop();
          remember();
        } else {
          clock += 200;
          playTimer = setTimeout(
            () => move(next + 1, false),
            Math.max(0, clock - performance.now()),
          );
        }
        return;
      }
    } catch {
      if (tag === nonce) stopBad();
    } finally {
      if (tag === nonce) rendering = false;
    }
  }
  async function chooseClip(key, tick = 15, reset = true) {
    if (!info.scenes.includes(key) || s.view !== "scene") return;
    cleanMedia();
    const tag = nonce;
    s.clip = key;
    $("Review").href =
      "annotation.html?lang=" +
      lang() +
      "&clip=" +
      (["windsor", "warehouse"].includes(key) ? key : "windsor");
    s.tick = C.clamp(tick, 0, count() - 1);
    goal = s.tick;
    if (reset) resetZoom();
    const job = (load = {
      v: P.video(),
      controller: new AbortController(),
      ready: false,
    });
    s.pending = true;
    select("clip", key);
    $("Scene").value = key;
    $("Disagree").disabled = false;
    showScene();
    draw();
    remember();
    try {
      const bytes = await C.fetchBytes(
        "media/" + key + ".mp4",
        clip().sha256,
        0,
        job.controller.signal,
      );
      if (tag !== nonce) return;
      job.url = URL.createObjectURL(new Blob([bytes], { type: "video/mp4" }));
      const v = job.v;
      const waiter = Promise.all([
        P.event(v, "loadeddata", job.controller.signal),
        P.first(v, job.controller.signal),
      ]);
      v.src = job.url;
      await waiter;
      if (tag !== nonce) return;
      C.check(
        v.videoWidth === 960 &&
          v.videoHeight === 540 &&
          Math.abs(v.duration - clip().frames / 20) < 0.002,
      );
      job.ready = true;
      move(goal);
    } catch {
      if (tag === nonce) stopBad();
    }
  }
  function language() {
    const l = lang(),
      ext = l === "en" ? "" : "." + l;
    document.title = t("title") + " · Aetherion Edge Vision";
    for (const el of all("[data-t]")) el.textContent = t(el.dataset.t);
    for (const el of all("[data-label]"))
      el.setAttribute("aria-label", t(el.dataset.label));
    $("Guide").href = repo + ext + ".md";
    $("Return").href = "./?lang=" + l;
    $("Review").href =
      "annotation.html?lang=" +
      l +
      "&clip=" +
      (["windsor", "warehouse"].includes(s.clip) ? s.clip : "windsor");
    $("Monitor").href = "dispatch.html?lang=" + l + "&clip=inspect";
    if (!ready) {
      set("Boot", t("loading"));
      return;
    }
    set("Subtitle", t(s.view + "Intro"));
    setLayout();
    const list = info.scenes;
    $("Thumbs").innerHTML = list
      .map(
        (key) =>
          `<button type="button" data-clip="${key}"><img src="media/${key}.jpg" loading="lazy" alt="" width="160" height="90"/><span>${t(key)}</span></button>`,
      )
      .join("");
    select("clip", s.clip);
    $("Scene").replaceChildren(...list.map((key) => option(key, t(key))));
    $("Scene").value = s.clip;
    $("Licenses").replaceChildren();
    for (const [k, v] of Object.entries(info.models)) {
      const a = link(v.card, title(k) + " ↗");
      const item = document.createElement("div");
      item.append(
        a,
        document.createTextNode(" · " + v.license.split(" on ")[0]),
      );
      $("Licenses").append(item);
    }
    $("Origins").replaceChildren(
      link(
        "https://doi.org/10.5281/zenodo.836749",
        "FIRESENSE · N. Grammalidis, K. Dimitropoulos, E. Cetin",
      ),
      " · ",
      link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"),
      " · ",
      link(
        "https://www.npmjs.com/package/onnxruntime-web/v/1.31.1",
        "ONNX Runtime Web 1.31.1 · MIT",
      ),
      " · ",
      link("outputs/plume-assets.json", "SHA-256 ↗"),
      " · ",
      link(
        repo.slice(0, repo.lastIndexOf("/docs/")) +
          "/media/SOURCES" +
          ext +
          ".md",
        t("samples") + " · " + t("source") + " ↗",
      ),
    );
    controls();
    if (s.view === "scene") {
      if (s.bad) $("Play").querySelector("span").textContent = t("retry");
      else if (s.playing)
        $("Play").querySelector("span").textContent = t("pause");
      showScene();
    } else if (s.view === "study") study.draw();
    else device.draw();
    draw();
  }
  function enter() {
    modes();
    notice("");
    language();
    if (s.view === "scene") chooseClip(s.clip, s.tick, false);
    else if (s.view === "study") study.open();
    else device.open();
  }
  function bind() {
    $("Expand").onclick = () => {
      wide = !wide;
      setLayout();
    };

    for (const el of all("[data-tab]"))
      el.onclick = () => {
        if (s.view !== el.dataset.tab) changeView(el.dataset.tab);
      };
    for (const el of all("[data-preset]"))
      el.onclick = () => preset(el.dataset.preset);
    for (const el of all("[data-task]"))
      el.onclick = () => {
        if (el.dataset.task === s.task) return;
        if (s.view === "local") device.reset();
        const previous = s.models.slice();
        const old = s.task;
        s.task = el.dataset.task;
        const original = info.tasks[old].primaryPair[0];
        s.models = previous.map((model, i) =>
          !methods().includes(model) || (model === original && i === 0)
            ? base()[i]
            : model,
        );
        if (s.rulePair) s.models[1] = s.models[0];
        change();
      };
    $("Thumbs").onclick = (e) => {
      const b = e.target.closest("[data-clip]");
      if (b) chooseClip(b.dataset.clip);
    };
    $("Scene").onchange = (e) => chooseClip(e.target.value);
    $("Cut").onchange = (e) => {
      s.cut = Math.round(Number(e.target.value) * 10000);
      sceneCache = null;
      if (s.view === "study") study.draw();
      else if (s.view === "scene") {
        showScene();
        draw();
      } else draw();
      remember();
    };
    $("Rule").onchange = (e) => {
      s.rule = e.target.value;
      change();
    };
    $("Play").onclick = () => {
      if (s.bad) return chooseClip(s.clip, s.tick, false);
      if (!load?.ready) return;
      if (s.playing) {
        stop();
        remember();
        return;
      }
      s.playing = true;
      clock = performance.now();
      $("Play").querySelector("span").textContent = t("pause");
      $("Play").querySelector("path").setAttribute("d", "M9 5v14M15 5v14");
      move(s.tick >= count() - 1 ? 0 : s.tick + 1, false);
    };
    $("Next").onclick = () => move(goal + 1);
    $("Prev").onclick = () => move(goal - 1);
    $("Seek").oninput = (e) => move(Number(e.target.value));
    $("Disagree").onclick = () => {
      stop();
      for (let j = 1; j <= count(); j++) {
        const q = (s.tick + j) % count();
        if ((sceneCache[0].marks[q] === 2) !== (sceneCache[1].marks[q] === 2))
          return move(q);
      }
      notice("sameTicks");
    };
    $("Overlay").onclick = () => {
      s.overlay = !s.overlay;
      draw();
      remember();
    };
    $("Center").onclick = () => {
      const v = s.models
        .map((k) => s.scores?.[k]?.[s.task])
        .find((r) => r?.length === 5 && r[0] >= s.cut);
      if (!s.image || !v) return;
      s.x = (v[1] + v[3]) / (2 * s.image.width);
      s.y = (v[2] + v[4]) / (2 * s.image.height);
      s.zoom = Math.max(2, s.zoom);
      draw();
      remember();
    };
    for (const el of all("[data-z]"))
      el.onclick = () => {
        s.zoom = Number(el.dataset.z);
        if (s.zoom === 1) resetZoom();
        draw();
        remember();
      };
    $("Share").onclick = async () => {
      if (s.view === "local") return;
      stop();
      remember();
      try {
        await navigator.clipboard.writeText(url());
        notice("copied");
      } catch {
        notice("copyFailed");
      }
    };
    window.addEventListener("popstate", () => {
      cancelWrite();
      sceneSettings = null;
      cleanMedia();
      restore();
      enter();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (s.view === "scene") {
          stop();
          remember();
        } else if (s.view === "local") device.interrupt();
      }
    });
    window.addEventListener("pagehide", () => {
      if (writeTimer !== undefined) writeLink();
      cleanMedia();
      draw();
    });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) enter();
    });
  }
  async function boot() {
    try {
      set("Boot", t("loading"));
      info = await C.assets();
      scenes = await C.json("outputs/plume-scenes.json", C.examples);
      C.check(
        scenes.schema === 1 &&
          scenes.plan === C.plan &&
          scenes.kind === "teaching" &&
          scenes.rate === 5,
      );
      restore();
      const ctx = {
        $,
        set,
        all,
        lang,
        t,
        link,
        option,
        pressed,
        select,
        sides,
        s,
        info,
        scenes,
        title,
        chosen,
        methods,
        controls,
        change,
        changeView,
        draw,
        remember,
        notice,
        resetZoom,
        credit,
        seekSample,
      };
      study = window.PlumeStudy(ctx);
      device = window.PlumeLocal(ctx);
      renderPair();
      bind();
      ready = true;
      if (window.ResizeObserver) {
        const ro = new ResizeObserver(() => {
          if (s.image && s.view !== "study") draw();
        });
        ro.observe($("ACanvas"));
      }
      $("Boot").hidden = true;
      $("Root").hidden = false;
      enter();
    } catch (e) {
      ready = false;
      $("Root").hidden = true;
      $("Boot").hidden = false;
      const failed = () => {
        const retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = t("retry");
        retry.onclick = () => location.reload();
        $("Boot").replaceChildren(t("fileError") + " ", retry);
      };
      failed();
      window.addEventListener("visionlanguage", failed);
    }
  }
  if (new URL(location.href).searchParams.get("view") === "indoor") {
    $("IndoorOpen").setAttribute("aria-current", "page");
    pressed($("IndoorOpen"), true);
    root.dataset.view = "indoor";
    for (const el of all("[data-tab]")) {
      pressed(el, false);
      el.onclick = () => {
        location.assign(
          "plume.html?lang=" + lang() + "&view=" + el.dataset.tab,
        );
      };
    }
    const base = () => {
      for (const el of all("[data-t]")) el.textContent = t(el.dataset.t);
      $("Tabs").setAttribute("aria-label", t("chooseMode"));
      $("Return").href = "./?lang=" + lang();
      $("Guide").href =
        repo.replace(/plume$/, "indoor") +
        (lang() === "en" ? "" : "." + lang()) +
        ".md";
      document.title = t("indoor") + " · Aetherion Edge Vision";
    };
    base();
    window.addEventListener("visionlanguage", base);
    set("Boot", t("loading"));
    const css = Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: "indoor.css",
    });
    const styled = new Promise((ok, fail) => {
      css.onload = ok;
      css.onerror = fail;
    });
    document.head.append(css);
    Promise.all([import("./indoor-view.js"), styled])
      .then(([mod]) => mod.open({ root, lang, label: t }))
      .catch(() => {
        function fail() {
          const retry = document.createElement("button");
          retry.textContent = t("retry");
          retry.onclick = () => location.reload();
          $("Boot").hidden = false;
          $("Boot").replaceChildren(t("fileError") + " ", retry);
        }
        fail();
        window.addEventListener("visionlanguage", fail);
      });
    return;
  }
  $("IndoorOpen").onclick = () =>
    location.assign("plume.html?view=indoor&lang=" + lang());
  window.addEventListener("visionlanguage", () => {
    language();
    remember();
  });
  boot();
})();
