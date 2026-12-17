// One desk for public examples, a local snapshot and the two registered studies.
// Only the public settings enter the address bar. Fetches, inference and
// device access each have independent lifetimes and stale-result checks.
(() => {
  "use strict";
  const H = TilesCore,
    C = PlumeCore;
  const $ = (name) => document.getElementById("t" + name);
  const set = (name, value) => {
    $(name).textContent = value;
  };
  const press = (b, yes) => b.setAttribute("aria-pressed", String(!!yes));
  const each = (query, f) =>
    document.querySelectorAll("#tiles " + query).forEach(f);
  function el(tag, value = "", cls = "") {
    const element = document.createElement(tag);
    element.textContent = value;
    if (cls) element.className = cls;
    return element;
  }
  const languages = ["en", "ko", "ja"];
  const locale = () =>
    languages.includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  function language() {
    const raw = new URLSearchParams(location.search).get("lang");
    let pref = navigator.language?.split("-")[0];
    try {
      pref =
        localStorage.getItem(new URL("./", location.href).href + "language") ||
        pref;
    } catch {}
    document.documentElement.lang = languages.includes(raw)
      ? raw
      : languages.includes(pref)
        ? pref
        : "en";
  }
  function t(key, params = {}) {
    const value = TileWords[key]?.[languages.indexOf(locale())];
    if (!value) throw Error("Missing translation for " + key);
    return value.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ""));
  }
  const fmt = (n) => n.toLocaleString(locale());
  language();
  let s = H.read(location.search),
    generation = 0,
    request = null,
    phase = "idle";
  let data = null,
    frames = null,
    cohorts = null,
    clusters = null,
    frame = null,
    reference = null;
  let pic = null,
    time = null,
    direct = null,
    directBoxes = null,
    change = 0,
    localIndex = 0;
  let hrefTimer = 0,
    feedback = 0,
    resize = 0;
  const local = () => s.view === "local";
  const modelContext = () => ({
    pic,
    direct,
    change,
    model: s.model,
    local: local(),
  });
  const base = { $, el, set, press, t, fmt };
  const study = TilesStudy({ ...base, update });
  const audit = TilesAudit({ ...base, update, table: study.table });
  const panel = TilesPreview({ ...base, choose });
  const device = TilesInference({
    ...base,
    ready: modelContext,
    apply: (reply, boxes) => {
      direct = reply;
      directBoxes = boxes;
      localIndex = 0;
      renderFrame();
    },
  });
  const source = TilesSource({
    ...base,
    valid: local,
    reset,
    accept: (canvas, at) => {
      pic = canvas;
      time = at;
      localIndex = 0;
      $("Work").hidden = false;
      renderFrame();
    },
  });
  function locationForView() {
    return H.canonical(s, locale());
  }
  function save(push = false) {
    clearTimeout(hrefTimer);
    const target = locationForView();
    if (location.search === target && !location.hash) return;
    try {
      history[push ? "pushState" : "replaceState"](null, "", target);
    } catch {}
  }
  function remember() {
    clearTimeout(hrefTimer);
    hrefTimer = setTimeout(() => save(), 425);
  }
  function words() {
    each("[data-t]", (node) => {
      node.textContent = t(node.dataset.t);
    });
    each("[data-label]", (node) =>
      node.setAttribute("aria-label", t(node.dataset.label)),
    );
    const query = "?lang=" + locale();
    for (const [key, path] of Object.entries({
      Home: "./",
      Meet: "offsets.html",
      Cover: "bands.html",
      Helmets: "focus.html",
    }))
      $(key).href = path + query;
    const project =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
    const suffix = locale() === "en" ? ".md" : "." + locale() + ".md";
    $("MethodPaper").href = project + "docs/support" + suffix;
    $("Notes").href = project + "docs/tiles" + suffix;
    $("Credit").href = project + "media/SOURCES" + suffix + "#tiles-credits";
    for (const k of ["Left", "Right"]) {
      $(k).replaceChildren(
        ...["regular", "variants"].map((group, i) => {
          const node = el("optgroup");
          node.label = t(group);
          for (const id of i ? H.choices.slice(H.methods.length) : H.methods)
            node.append(new Option(t(id), id));
          return node;
        }),
      );
    }
    source.words();
  }
  function controls() {
    document.title =
      t(s.view) + " · " + t("title") + " · Aetherion Edge Vision";
    each("[data-view]", (b) => press(b, b.dataset.view === s.view));
    for (const [name, k] of Object.entries({
      camera: "cam",
      limit: "cap",
      cut: "cut",
      variant: "condition",
      rate: "rate",
    }))
      each("[data-" + name + "]", (b) =>
        press(b, b.dataset[name] === String(s[k])),
      );
    for (const [name, k] of Object.entries({
      Detector: "model",
      StudyModel: "model",
      AuditModel: "model",
      Method: "condition",
      AuditCap: "cap",
      AuditCut: "cut",
      Left: "left",
      Right: "right",
      Limit: "cap",
      Cut: "cut",
      Site: "site",
      Feed: "pool",
      Subset: "group",
    }))
      $(name).value = String(s[k]);
    $("Status").hidden = phase !== "loading";
    set("Status", phase === "loading" ? t("loading") : "");
    $("Fail").hidden = phase !== "failed";
    $("Share").hidden = local() || phase !== "ready";
    $("Personal").hidden = !local();
    $("Reports").hidden =
      phase !== "ready" || !["study", "motion"].includes(s.view);
    $("Study").hidden = s.view !== "study";
    $("Motion").hidden = s.view !== "motion";
    $("Audit").hidden = phase !== "ready" || s.view !== "audit";
    $("Score").hidden = phase !== "ready" || s.view !== "score";
    $("Work").hidden = !pic || !["frame", "local"].includes(s.view);
    $("Work").setAttribute("aria-busy", String(phase === "loading"));
  }
  function renderFrame() {
    if (!pic) return;
    if (!local() && !reference)
      reference = H.extra(
        frame.rankings[s.model],
        clusters.cases[s.cam][s.model],
      );
    const current = panel.render({
      s,
      pic,
      frame,
      time,
      direct,
      reference,
      boxes: directBoxes || reference,
      selected: local() ? localIndex : s.box,
      engine: device.name(direct?.engine),
    });
    change = current.changes;
    if (local()) localIndex = current.index;
    $("Boards").dataset.source = direct ? "browser" : local() ? "local" : "cpu";
    $("Boards").dataset.model = s.model;
    device.words();
  }
  function render() {
    controls();
    if (phase !== "ready") return;
    switch (s.view) {
      case "frame":
      case "local":
        renderFrame();
        break;
      case "study":
        study.study(data, s);
        break;
      case "motion":
        study.motion(data, s);
        break;
      case "audit":
        audit.render(cohorts, s);
        break;
      case "score":
        study.score(clusters, s, pic);
        break;
    }
  }
  function choose(i) {
    const n = panel.length();
    if (!n) return;
    const index = (i + n) % n;
    if (local()) localIndex = index;
    else {
      s.box = index;
      remember();
    }
    panel.select(index);
  }
  function clearInference() {
    direct = directBoxes = reference = null;
    change = localIndex = 0;
    device.stop();
  }
  function reset() {
    $("Work").hidden = true;
    if (pic) pic.width = pic.height = 1;
    pic = frame = time = null;
    clearInference();
    panel.clear();
    delete $("Boards").dataset.source;
  }
  function update(changes) {
    if (changes.model && changes.model !== s.model) clearInference();
    if (local() && (changes.left || changes.right || changes.cap))
      localIndex = 0;
    Object.assign(s, changes);
    render();
    remember();
  }
  async function still(f, signal) {
    const bytes = await C.fetchBytes(f.file, f.sha256, f.bytes, signal);
    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: "image/png" }),
    );
    try {
      signal.throwIfAborted();
      C.check(bitmap.width === f.width && bitmap.height === f.height);
      const canvas = el("canvas");
      canvas.width = f.width;
      canvas.height = f.height;
      const ctx = canvas.getContext("2d", {
        willReadFrequently: true,
        alpha: false,
      });
      ctx.drawImage(bitmap, 0, 0);
      C.check(
        (await C.sha(ctx.getImageData(0, 0, f.width, f.height).data)) ===
          f.rgba,
      );
      return canvas;
    } finally {
      bitmap.close();
    }
  }
  async function load() {
    request?.abort();
    const turn = ++generation;
    const controller = (request = new AbortController()),
      { signal } = controller;
    source.release();
    reset();
    phase = local() ? "ready" : "loading";
    controls();
    if (local()) return;
    const timeout = setTimeout(() => controller.abort(), 60000);
    const current = () => {
      signal.throwIfAborted();
      C.check(generation === turn);
    };
    try {
      if (["frame", "score"].includes(s.view)) {
        if (!frames || !clusters) {
          const [images, peaks] = await Promise.all([
            C.json("outputs/tiles-frames.json", H.pins.frames, signal),
            C.json("outputs/tiles-clusters.json", H.pins.clusters, signal),
          ]);
          current();
          H.validate(images, peaks);
          frames = images;
          clusters = peaks;
        }
        const chosen = frames.frames[s.view === "score" ? "G424" : s.cam];
        const canvas = await still(chosen, signal);
        current();
        pic = canvas;
        frame = chosen;
      } else if (s.view === "audit") {
        if (!cohorts) {
          const r = await C.json(
            "outputs/tiles-support.json",
            H.pins.audit,
            signal,
          );
          current();
          TilesAuditLogic.verify(r);
          cohorts = r;
        }
      } else if (!data) {
        const result = await C.json(
          "outputs/tiles.json",
          H.pins.results,
          signal,
        );
        current();
        H.validateStudy(result);
        data = result;
      }
      phase = "ready";
      render();
    } catch (error) {
      if (generation !== turn) return;
      controller.abort();
      phase = "failed";
      reset();
      controls();
    } finally {
      clearTimeout(timeout);
    }
  }
  function go(view, returnToTabs = false) {
    if (view === s.view) return;
    save();
    if (view === "trigger") {
      Object.assign(s, {
        cam: "G424",
        model: "scale",
        box: H.starts.G424,
        left: "F3",
        right: s.condition,
        cap: 12,
        cut: 50,
      });
      view = "frame";
    }
    s.view = view;
    save(true);
    load();
    if (returnToTabs) {
      const b = document.querySelector("#tTabs [data-view=" + view + "]");
      b.focus({ preventScroll: true });
      $("Tabs").scrollIntoView({ block: "start" });
    }
  }
  each("[data-view]", (b) => {
    b.onclick = () => go(b.dataset.view);
  });
  each("[data-go]", (b) => {
    b.onclick = () => go(b.dataset.go, true);
  });
  each("[data-camera]", (b) => {
    const cam = b.dataset.camera;
    b.onclick = () => {
      if (cam === s.cam) return;
      Object.assign(s, { cam, box: H.starts[cam] });
      remember();
      load();
    };
  });
  for (const [attr, k] of Object.entries({
    limit: "cap",
    cut: "cut",
    variant: "condition",
    rate: "rate",
  }))
    each("[data-" + attr + "]", (b) => {
      b.onclick = () =>
        update({
          [k]:
            typeof s[k] === "number"
              ? Number(b.dataset[attr])
              : b.dataset[attr],
        });
    });
  for (const [id, k] of Object.entries({
    Detector: "model",
    StudyModel: "model",
    AuditModel: "model",
    Method: "condition",
    AuditCap: "cap",
    AuditCut: "cut",
    Left: "left",
    Right: "right",
    Limit: "cap",
    Cut: "cut",
    Site: "site",
    Feed: "pool",
    Subset: "group",
  })) {
    $(id).onchange = (e) =>
      update({
        [k]: typeof s[k] === "number" ? Number(e.target.value) : e.target.value,
      });
  }
  $("NoBoxes").onclick = () => update({ left: "nms", right: "F2" });
  $("Retry").onclick = load;
  $("Again").onclick = () => {
    clearInference();
    renderFrame();
  };
  $("Share").onclick = async () => {
    if (local()) return;
    save();
    try {
      await navigator.clipboard.writeText(
        new URL(locationForView(), location.href).href,
      );
      set("Share", t("copied"));
    } catch {
      set("Share", t("blocked"));
    }
    clearTimeout(feedback);
    feedback = setTimeout(() => set("Share", t("share")), 2400);
  };
  addEventListener("visionlanguage", () => {
    words();
    render();
    remember();
  });
  addEventListener("popstate", () => {
    clearTimeout(hrefTimer);
    s = H.read(location.search);
    load();
    remember();
  });
  addEventListener("pagehide", () => {
    ++generation;
    request?.abort();
    clearTimeout(hrefTimer);
    source.release();
    reset();
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) load();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    if (local() && source.active()) source.clear();
    if (device.busy()) device.stop("stopped");
  });
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(resize);
    resize = requestAnimationFrame(() => {
      if (!pic || phase !== "ready") return;
      if (s.view === "score") study.drawScore(clusters, s, pic);
      else panel.draw();
    });
  });
  for (const name of ["Wide", "A", "B", "Prior", "New"])
    observer.observe($(name));
  words();
  load();
  if (window.visionText) remember();
})();
