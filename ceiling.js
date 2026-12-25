// Public examples are decoded at the stored source second. Only an explicit
// button press on the device tab can start a worker or open the camera.
(() => {
  "use strict";
  const H = CeilingCore,
    C = PlumeCore,
    F = FocusCore,
    P = PlumePaint,
    Draw = CeilingPaint;
  const $ = (k) => document.getElementById("c" + k),
    set = (k, v) => {
      $(k).textContent = v;
    };
  const all = (q) => Array.from(document.querySelectorAll("#ceiling " + q));
  const langs = ["en", "ko", "ja"],
    samples = ["bridge", "road", "crew"],
    tabs = ["scene", "lab", "study", "local"];
  const doc = document.documentElement;
  const initial = new URLSearchParams(location.search).get("lang");
  if (langs.includes(initial)) doc.lang = initial;
  const lang = () => (langs.includes(doc.lang) ? doc.lang : "en");
  function t(key, values = {}) {
    const v = window.CeilingWords[key]?.[langs.indexOf(lang())];
    if (!v) throw Error("Missing message " + key);
    return v.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ""));
  }
  function el(tag, value, attr = {}) {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    for (const [k, v] of Object.entries(attr)) node.setAttribute(k, String(v));
    return node;
  }
  const anchor = (url, value) =>
    el("a", value, { href: url, rel: "noreferrer" });
  const select = (key, items, current) => {
    const target = $(key);
    if (items.join("/") !== target.dataset.keys) {
      target.replaceChildren(
        ...items.map((v) => el("option", "", { value: v })),
      );
      target.dataset.keys = items.join("/");
    }
    Array.from(target.options).forEach((e, i) => {
      e.textContent = t((key === "Pose" ? "pose_" : "") + items[i]);
    });
    target.value = current;
  };
  const sides = ["A", "B"];
  const s = {};
  const gallery = [
    ["bridge", 4, 0, "ppe", "focus", "band", "axis"],
    ["crew", 0, 3, "newppe", "focus", "band", "axis"],
    ["bridge", 8, 0, "rf", "focus", "upright", "axis"],
    ["road", 0, 3, "rf", "full", "band", "axis"],
  ];
  let ready = false,
    library,
    media,
    assets,
    runtime,
    local,
    study,
    load,
    cache = null,
    timer,
    sharing,
    playing = false,
    token = 0;
  let snapshot = null,
    row = null,
    at = null,
    pending = "",
    activeView = "",
    played = null;
  function parse() {
    const p = new URLSearchParams(location.search);
    const opt = (k, v, d) => (v.includes(p.get(k)) ? p.get(k) : d);
    const num = (k, a, b, d) =>
      /^-?[0-9]{1,4}$/.test(p.get(k) || "") ? F.clamp(+p.get(k), a, b) : d;
    s.tab = opt("view", tabs, "scene");
    s.sample = opt("sample", samples, "bridge");
    s.tick = s.sample === "bridge" ? num("at", 0, 11, 4) : 0;
    s.slot = num("slot", 1, 4, 1) - 1;
    s.model = opt(
      "model",
      s.tab === "local" ? ["ppe", "newppe"] : F.models,
      s.tab === "study" ? "newppe" : "ppe",
    );
    s.view = opt("crop", F.modes, "focus");
    s.A = opt("a", H.rules, "band");
    s.B = opt("b", H.rules, "axis");
    s.overlay = p.get("lines") !== "0";
    s.zoom = p.has("zoom") ? p.get("zoom") !== "0" : s.tab !== "lab";
    s.angle = num("angle", -100, 100, 90);
    s.pose = opt("pose", H.reasons, "usable");
    s.signal = opt(
      "signal",
      ["helmet", "noHelmet", "absent", "conflict"],
      "helmet",
    );
    s.source = opt("source", ["example", "movie", "camera"], "example");
    s.engine = opt("engine", ["cpu", "gpu"], "gpu");
    s.variant = opt("condition", ["native", "half", "roll"], "native");
    s.target = opt("target", ["helmet", "noHelmet"], "noHelmet");
    s.pair = opt(
      "pair",
      ["orientation", "direction", "permissive", "whole", "crop"],
      "orientation",
    );
  }
  function href() {
    const p = new URLSearchParams({ lang: lang(), view: s.tab });
    const add = (values) =>
      Object.entries(values).forEach(([k, v]) => p.set(k, v));
    if (s.tab === "study")
      add({
        model: s.model,
        condition: s.variant,
        target: s.target,
        pair: s.pair,
      });
    else {
      if (s.tab === "lab")
        add({ angle: s.angle, pose: s.pose, signal: s.signal });
      else {
        add({ model: s.model, crop: s.view });
        if (s.tab === "local") add({ source: s.source, engine: s.engine });
        if (s.tab === "scene" || s.source === "example") {
          add({ sample: s.sample, at: s.tick });
          if (s.tab === "scene") p.set("slot", s.slot + 1);
        }
      }
      add({ a: s.A, b: s.B });
      if (!s.overlay) p.set("lines", "0");
      if (!s.zoom || s.tab === "lab") p.set("zoom", s.zoom ? "1" : "0");
    }
    return "?" + p.toString();
  }
  const edits = [];
  let delayed, queued;
  function cancelEdit() {
    clearTimeout(delayed);
    queued = null;
  }
  function storeState(url, push = false) {
    if (url === location.search) return;
    const now = performance.now();
    while (edits.length && now - edits[0] > 10000) edits.shift();
    try {
      history[push ? "pushState" : "replaceState"](history.state, "", url);
      edits.push(now);
    } catch (error) {
      // A busy browser may throttle history changes. Never block rendering.
      if (error.name !== "SecurityError") throw error;
      cancelEdit();
      delayed = setTimeout(() => link(), 1200);
    }
  }
  function link(push = false) {
    if (!ready) return;
    const url = href();
    if (push && queued) storeState(queued);
    cancelEdit();
    const last = edits.at(-1);
    if (
      !push &&
      url !== location.search &&
      edits.length >= 40 &&
      performance.now() - last < 400
    ) {
      queued = url;
      delayed = setTimeout(() => {
        const next = queued;
        queued = null;
        if (next && next === href()) storeState(next);
      }, 430);
    } else storeState(url, push);
    const target = new URLSearchParams({ lang: lang() });
    if (s.tab === "scene") {
      target.set("sample", s.sample);
      target.set("at", s.tick);
      target.set("slot", s.slot + 1);
      target.set("model", s.model);
    }
    $("Focus").href = "focus.html?" + target.toString();
  }
  function credit(node, key, details = false) {
    const m = media[key];
    node.replaceChildren(
      anchor(m.source, m.title),
      " · ",
      m.credit,
      " · ",
      anchor(m.terms, m.license),
    );
    if (details) node.append(" · ", t("change"));
  }
  function stopPlayback() {
    playing = false;
    clearTimeout(timer);
    set("Play", t("play"));
  }
  function clear(keep = false) {
    snapshot = null;
    $("Against").replaceChildren();
    $("Against").hidden = true;
    if (!keep) $("Slots").replaceChildren();
    row = null;
    at = null;
    for (const id of ["Full", "CanvasA", "CanvasB"]) {
      const canvas = $(id);
      canvas.width = canvas.width;
      canvas.removeAttribute("data-tick");
    }
    for (const id of [
      "Read",
      "Rows",
      "Credit",
      "StatusBox",
      "SourceName",
      "Detail",
      "Count",
      "Boxes",
      "ReasonA",
      "ReasonB",
      "StateA",
      "StateB",
      "Clock",
    ])
      $(id).replaceChildren();
    $("Compare").hidden = !keep;
    if (!keep) $("Transport").hidden = true;
  }
  function dispose() {
    cancelEdit();
    token++;
    stopPlayback();
    load?.abort();
    load = null;
    if (cache) {
      cache.video?.pause();
      cache.video?.removeAttribute("src");
      cache.video?.load();
      URL.revokeObjectURL(cache.url);
      cache = null;
    }
    if (local?.active() || activeView === "local") local.stop("waiting", false);
    pending = "";
    played = null;
    clear();
  }
  async function publicImage(key, tick, signal) {
    const item = media[key];
    if (!cache || cache.key !== key || cache.signal !== signal) {
      const raw = await C.fetchBytes(item.path, item.sha256, 0, signal);
      signal.throwIfAborted();
      if (cache) URL.revokeObjectURL(cache.url);
      const url = URL.createObjectURL(
        new Blob([raw], { type: item.seconds ? "video/mp4" : "image/jpeg" }),
      );
      const part = (cache = { key, url, signal });
      signal.addEventListener(
        "abort",
        () => {
          URL.revokeObjectURL(url);
          if (cache === part) {
            part.video?.pause();
            part.video?.removeAttribute("src");
            part.video?.load();
            cache = null;
          }
        },
        { once: true },
      );
      if (item.seconds) {
        const v = (part.video = P.video());
        const waiter = Promise.all([
          P.first(v, signal),
          P.event(v, "loadeddata", signal),
        ]);
        v.src = url;
        await waiter;
        C.check(
          v.videoWidth === item.width &&
            v.videoHeight === item.height &&
            Math.abs(v.duration - item.seconds) < 0.002,
        );
      } else {
        const img = (part.img = new Image());
        img.src = url;
        await img.decode();
        C.check(img.width === item.width && img.height === item.height);
      }
    }
    signal.throwIfAborted();
    if (!item.seconds) return cache.img;
    const v = cache.video;
    // WebKit may not send a second presentation for an intra-frame
    // seek from the initial t=0 image. Visit a different known frame first.
    if (tick === 0 && v.currentTime < 0.001)
      await P.seek(v, 0.112, signal, 0.1);
    await P.seek(v, tick + 0.012, signal, tick);
    return P.frame(v);
  }
  // Coalesce rapid slider changes. A late video callback must never be
  // paired with a different frame's candidates or the previous person's crop.
  async function showScene(next = s.tick) {
    if (s.tab !== "scene") return;
    s.tick = F.clamp(next, 0, library[s.sample].length - 1);
    link();
    $("Seek").value = s.tick;
    if (played) {
      played.goal = s.tick;
      return;
    }
    const mark = token;
    const run = (played = { goal: s.tick });
    if (!load) load = new AbortController();
    try {
      do {
        const tick = run.goal;
        pending = "loadingFrame";
        // The picture on screen and its results stay together until the next picture is
        // ready. Emptying the page first would make it collapse once a second.
        const held = Boolean(row && s.sample === "bridge");
        if (!held) {
          clear();
          empty();
        }
        const frame = await publicImage(s.sample, tick, load.signal);
        if (token !== mark) return;
        if (tick !== run.goal) continue;
        if (held) clear(true);
        s.tick = tick;
        pending = "";
        display(
          frame,
          library[s.sample][tick],
          s.sample === "bridge" ? tick : null,
        );
        if (playing)
          timer = setTimeout(() => showScene((s.tick + 1) % 12), 960);
        return;
      } while (mark === token);
    } catch {
      if (token === mark) {
        load.abort();
        load = null;
        stopPlayback();
        clear();
        pending = "failedFrame";
        refresh();
      }
    } finally {
      if (played === run) played = null;
    }
  }
  function empty() {
    $("Empty").hidden = Boolean(row);
    if (!row)
      $("Empty").firstElementChild.textContent = t(
        pending || (local.active() ? "inferring" : "waiting"),
      );
  }
  function display(image, frame, time) {
    snapshot = image;
    row = frame;
    at = time;
    s.slot = F.clamp(s.slot, 0, Math.max(0, row.slots.length - 1));
    $("Compare").hidden = false;
    empty();
    draw();
    link();
  }
  function drawLab() {
    const sim = H.diagram(s.angle, s.pose, s.signal);
    display(Draw.robot(sim), sim, null);
  }
  function caption(result, i, obs, which) {
    const state = result.states[i] || "empty";
    set("State" + which, t(state + "State"));
    const target = "Reason" + which;
    if (!row.slots[i]) {
      set(target, t("noSignal"));
      return;
    }
    const area = row.areas[i],
      reg = H.gate(area, s[which]);
    const back = !area[1] && ["axis", "upright"].includes(s[which]);
    const note = back ? t("fallback", { why: t(area[0]) }) + " " : "";
    if (state === "conflict") {
      set(target, note + t("bothSignals"));
      return;
    }
    const selected = result.rows[i].find(Boolean);
    const [l, top, r, b] = row.slots[i][1];
    const localCandidate = obs
      .map(([owner, , p, rect], index) => {
        const [x, y] = H.center(rect);
        return {
          index,
          p,
          show:
            owner === i ||
            (owner === null && l <= x && x < r && top <= y && y < b),
        };
      })
      .filter((v) => v.show)
      .sort((a, b) => b.p - a.p)[0];
    const index = selected?.[2] ?? localCandidate?.index;
    if (index === undefined) {
      set(target, note + t("noMatch"));
      return;
    }
    const entry = result.detail[index];
    if (
      !selected &&
      (entry.reason === "ambiguous" || entry.reason === "owner")
    ) {
      set(target, note + t(entry.reason));
      return;
    }
    const [x, y] = H.center(obs[index][3]);
    let line;
    if (!(l <= x && x < r && top <= y && y < b)) line = t("outBox");
    else if (reg === "box") line = t("inBox");
    else if (reg === "band")
      line = t(y < top + 0.4 * (b - top) ? "inBand" : "outBand");
    else {
      const margin = reg[2] - Math.hypot(x - reg[0], y - reg[1]);
      line = t(margin >= 0 ? "insideCircle" : "outsideCircle", {
        px: Math.abs(margin) < 0.05 ? "<0.1" : Math.abs(margin).toFixed(1),
      });
    }
    set(target, note + line);
  }

  function rows(obs, pair) {
    set("Count", t("candidates", { n: obs.length }));
    $("Rows").replaceChildren();
    if (!obs.length) {
      $("Rows").append(el("p", t("noMatch")));
      return;
    }
    if (s.tab !== "lab" && ["wide", "focus"].includes(s.view))
      $("Rows").append(el("p", t("cropNote")));
    obs.forEach(([owner, cls, score], index) => {
      const line = el("div", undefined, { class: "c-record" });
      const label =
        t(cls ? "noHelmet" : "helmet") +
        (s.tab === "lab" ? "" : " · " + score.toFixed(3));
      const desc = el("div");
      desc.append(
        el("b", "#" + (index + 1) + " · " + label),
        el("p", owner === null ? t("allCrops") : t("forBox", { n: owner + 1 })),
      );
      line.append(desc);
      pair.forEach((r, j) => {
        const { reason, fits } = r.detail[index];
        const slot = fits[0];
        const msg =
          reason === "accepted"
            ? t(r.rows[slot][cls][2] === index ? "selected" : "lower", {
                n: slot + 1,
              })
            : t(reason);
        const part = el("div", undefined, { "data-side": sides[j] });
        part.append(el("b", sides[j] + " · "), msg);
        line.append(part);
      });
      $("Rows").append(line);
    });
  }
  function timeline() {
    const movie = s.tab === "local" && local.video();
    const video = s.tab === "scene" && s.sample === "bridge";
    $("Transport").hidden = !movie && !video;
    if (movie || video) {
      const run = movie ? local.playing() : playing;
      set("Play", t(run ? "pause" : "play"));
      $("Seek").max = movie ? Math.max(0.01, movie - 0.06) : 11;
      $("Seek").step = movie ? 0.01 : 1;
      $("Seek").value = movie ? at : s.tick;
      set(
        "Clock",
        t("time", { s: movie ? Number(at || 0).toFixed(2) : s.tick }),
      );
    }
  }
  function reference(results) {
    const root = $("Against");
    root.replaceChildren();
    root.hidden = s.tab !== "local" || s.source !== "example" || !row;
    if (root.hidden) return;
    const ref = library[s.sample][s.tick],
      paired = H.crosswalk(row.slots, ref.slots);
    const k = paired[s.slot];
    if (k == null) {
      root.append(el("strong", t("unpaired")));
      return;
    }
    const selected = local.pixels.selected();
    const vals = sides.map((side, j) => {
      const saved = H.assign(ref, s[side], ref.models[s.model][s.view]).states[
        k
      ];
      const now = results[j].states[s.slot];
      return { saved, now, side, inputs: local.pixels.both(s.slot, s[side]) };
    });
    const overlap = F.iou(row.slots[s.slot][1], ref.slots[k][1]);
    root.append(
      el(
        "strong",
        t(
          selected
            ? "baselines"
            : vals.every((v) => v.saved === v.now)
              ? "matchesSaved"
              : "differsSaved",
        ),
      ),
      el("p", t("pairedLive", { n: k + 1, v: overlap.toFixed(3) })),
    );
    const table = el("table"),
      head = el("thead"),
      tr = el("tr");
    const keys = selected
      ? ["ruleHeader", "compareSaved", "localNative", "localLossless"]
      : ["ruleHeader", "compareSaved", "compareBrowser"];
    const highlighted =
      selected === "native" ? 2 : selected === "fixed" ? 3 : -1;
    tr.append(
      ...keys.map((key, i) =>
        el("th", t(key), {
          scope: "col",
          ...(i === highlighted ? { "data-active": "yes" } : {}),
        }),
      ),
    );
    head.append(tr);
    const body = el("tbody");
    for (const { saved, now, side, inputs } of vals) {
      const line = el("tr", undefined, { "data-side": side });
      const states = [saved, ...(inputs || [now])];
      line.append(
        el("th", side + " · " + t(s[side]), { scope: "row" }),
        ...states.map((value, i) =>
          el(
            "td",
            t(value ? value + "State" : "unavailable"),
            i + 1 === highlighted ? { "data-active": "yes" } : {},
          ),
        ),
      );
      if (new Set(states).size > 1) line.dataset.delta = "yes";
      body.append(line);
    }
    table.append(head, body);
    root.append(table, el("p", t("decodingNote")));
  }
  function draw() {
    const lab = s.tab === "lab",
      scene = s.tab === "scene",
      pub = scene || (s.tab === "local" && s.source === "example");
    const mode = lab ? "Lab" : scene ? "Scene" : "Local";
    set("Mode", t("mode" + mode));
    $("Mode").dataset.active = s.tab;
    const humanName = lab
      ? t("drawing")
      : pub
        ? t(s.sample)
        : t(s.source === "camera" ? "camera" : "localSnapshot");
    if (pub) credit($("Credit"), s.sample, true);
    else set("Credit", lab ? t("labNote") : "");
    if (!row) {
      set("SourceName", humanName);
      set("Detail", "");
      return;
    }
    const stamp = lab
      ? s.angle + "°"
      : at === null
        ? t("still")
        : t("time", { s: pub ? at : at.toFixed(2) });
    set(
      "SourceName",
      [humanName, stamp, local.pixels.label()].filter(Boolean).join(" · "),
    );
    const obs = scene ? row.models[s.model][s.view] : row.obs;
    const i = s.slot,
      n = i + 1;
    set(
      "Detail",
      t(
        !obs.length
          ? "sharedNone"
          : obs.length === 1
            ? "sharedOne"
            : "shareData",
        { n: obs.length },
      ),
    );
    Draw.scene($("Full"), snapshot, row, i, s.overlay);
    set(
      "Boxes",
      t(
        row.overflow
          ? "boxes"
          : row.slots.length === 1
            ? "justOne"
            : "retained",
        { n: row.slots.length, o: row.overflow },
      ),
    );
    const buttons = $("Slots");
    if (buttons.children.length !== row.slots.length) {
      buttons.replaceChildren(
        ...row.slots.map((_, j) =>
          el("button", "", { type: "button", "data-slot": j }),
        ),
      );
    }
    Array.from(buttons.children).forEach((b, j) => {
      b.textContent = t("personBox", { n: j + 1 });
      b.setAttribute("aria-pressed", j === i);
    });
    const area = row.areas[i];
    set(
      "StatusBox",
      area
        ? t("boxInfo", {
            n,
            px: Math.round(row.slots[i][1][3] - row.slots[i][1][1]),
            reason: t(area[0]),
          })
        : t("noPerson"),
    );
    const pair = sides.map((side, j) => {
      const rule = s[side],
        r = H.assign(row, rule, obs),
        canvas = $("Canvas" + side);
      Draw.compare(canvas, snapshot, row, i, rule, obs, r, j, s);
      caption(r, i, obs, side);
      canvas.setAttribute(
        "aria-label",
        side +
          " · " +
          t(rule) +
          " · " +
          $("State" + side).textContent +
          " · " +
          $("Reason" + side).textContent,
      );
      if (pub) canvas.dataset.tick = s.tick;
      return r;
    });
    if (pub) $("Full").dataset.tick = s.tick;
    set(
      "Legend",
      (scene && s.sample === "bridge" ? t("perFrame") + " · " : "") +
        t(s.overlay ? "legend" : "plain"),
    );
    $("Try").hidden = !scene || s.model === "rf";
    timeline();
    const circle = sides.some((k) => ["axis", "upright"].includes(s[k]));
    // In the clip this sentence would come and go every second and move the page.
    const fallback =
      circle && ((scene && s.sample === "bridge") || (area && !area[1]));
    const text = !area
      ? "noPerson"
      : s.A === s.B
        ? "sameRule"
        : pair[0].states[i] === pair[1].states[i]
          ? "same"
          : "changed";
    $("Read").replaceChildren(el("strong", t(text, { n })));
    if (fallback) $("Read").append(el("p", t("fallbackNote")));
    if (!lab) $("Read").append(el("p", t(scene ? "limitsScene" : "direct")));
    rows(obs, pair);
    reference(pair);
    local.pixels.update();
  }
  const mobile = matchMedia("(max-width: 800px)");
  function adapt() {
    const compact = mobile.matches;
    const context = $("Context"),
      pair = context.parentElement.querySelector(".c-pair");
    if (compact && context.nextElementSibling === pair) pair.after(context);
    if (!compact && context.previousElementSibling === pair)
      pair.before(context);
    const toggle = $("Config");
    toggle.hidden = !compact || s.tab !== "scene";
    $("Control").hidden =
      !toggle.hidden && toggle.getAttribute("aria-expanded") !== "true";
    toggle.textContent =
      t(s.model) +
      " · " +
      t(s.view) +
      "   " +
      t("showSettings") +
      (toggle.getAttribute("aria-expanded") === "true" ? "  −" : "  +");
  }
  function refresh() {
    if (!ready) return;
    const tab = s.tab;
    set("Subtitle", t("sub" + tab[0].toUpperCase() + tab.slice(1)));
    all("[data-tab]").forEach((b) =>
      b.setAttribute("aria-pressed", tab === b.dataset.tab),
    );
    $("Share").hidden = tab === "local";
    $("SceneBar").hidden = tab !== "scene";
    $("Lab").hidden = tab !== "lab";
    $("Local").hidden = tab !== "local";
    $("Visual").hidden = tab === "study";
    $("Analysis").hidden = tab !== "study";
    if (tab === "study") {
      study.render();
      return;
    }
    all("[data-scene]").forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.scene === s.sample),
    );
    const lab = tab === "lab";
    $("ModelLabel").hidden = $("ViewLabel").hidden = lab;
    if (lab) {
      $("Angle").value = s.angle;
      set("Degrees", s.angle + "°");
      select("Pose", ["usable", "unmatched", "unclear", "short"], s.pose);
      select("Signal", ["helmet", "noHelmet", "conflict", "absent"], s.signal);
    }
    $("Overlay").checked = s.overlay;
    $("Zoom").checked = s.zoom;
    select("Model", tab === "local" ? ["ppe", "newppe"] : F.models, s.model);
    select("View", F.modes, s.view);
    for (const side of sides) select(side, H.rules, s[side]);
    adapt();
    if (tab === "local") local.ui();
    empty();
    draw();
  }
  function language() {
    if (!ready) return;
    all("[data-t]").forEach((n) => (n.textContent = t(n.dataset.t)));
    all("[data-label]").forEach((n) =>
      n.setAttribute("aria-label", t(n.dataset.label)),
    );
    all("[data-scene]").forEach(
      (b) => (b.lastElementChild.textContent = t(b.dataset.scene)),
    );
    document.title = t("title") + " · Aetherion Edge Vision";
    $("Notes").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/ceiling" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md";
    $("Audit").href = "annotation.html?lang=" + lang();
    $("Credits").replaceChildren(
      ...samples.map((key) => {
        const n = el("p");
        credit(n, key);
        return n;
      }),
    );
    set("Attribution", t("change"));
    set("Status", "");
    refresh();
    link();
  }

  function render(push = false) {
    activeView = s.tab;
    if (s.tab === "local" && s.model === "rf") s.model = "ppe";
    if (s.tab === "lab") s.slot = 0;
    if (s.tab === "scene") pending = "loadingFrame";
    link(push);
    language();
    if (s.tab === "scene") showScene();
    if (s.tab === "lab") drawLab();
  }
  function pickSample(
    key,
    tick,
    slot = 0,
    model = s.model,
    view = s.view,
    a = s.A,
    b = s.B,
    push = false,
  ) {
    dispose();
    Object.assign(s, {
      tab: "scene",
      sample: key,
      tick,
      slot,
      model,
      view,
      A: a,
      B: b,
    });
    render(push);
  }
  function switchTab(tab) {
    if (s.tab === tab) return;
    const prev = s.tab;
    dispose();
    s.tab = tab;
    if (tab === "study" && prev !== "study")
      Object.assign(s, {
        model: "newppe",
        variant: "native",
        target: "noHelmet",
        pair: "orientation",
      });
    if (tab === "lab")
      Object.assign(s, {
        angle: 90,
        pose: "usable",
        signal: "helmet",
        A: "band",
        B: "axis",
        overlay: true,
        zoom: false,
      });
    if (prev === "lab") s.zoom = true;
    if (tab === "local") {
      s.source = "example";
      s.engine = "gpu";
    }
    render(true);
  }
  function choose(i) {
    if (!row?.slots[i]) return;
    s.slot = i;
    local.pixels.slot();
    draw();
    link();
  }
  function changeTick(v) {
    if (s.tab === "local") local.jump(+v);
    else if (s.tab === "scene") {
      stopPlayback();
      showScene(+v);
    }
  }
  function bind() {
    mobile.addEventListener("change", adapt);
    $("Config").onclick = () => {
      const b = $("Config");
      b.setAttribute(
        "aria-expanded",
        b.getAttribute("aria-expanded") !== "true",
      );
      adapt();
    };
    $("Samples").replaceChildren(
      ...samples.map((key) => {
        const b = el("button", "", { type: "button", "data-scene": key });
        b.append(
          el("img", "", {
            src: media[key].thumbnail,
            alt: "",
            width: 62,
            height: 38,
          }),
          el("span", t(key)),
        );
        b.onclick = () => {
          if (s.sample !== key || !row)
            pickSample(
              key,
              key === "bridge" ? 4 : 0,
              0,
              s.model,
              s.view,
              s.A,
              s.B,
              true,
            );
        };
        return b;
      }),
    );
    all("[data-tab]").forEach(
      (b) => (b.onclick = () => switchTab(b.dataset.tab)),
    );
    $("Next").onclick = () => {
      const i = gallery.findIndex(
        (line) =>
          line.join(",") ===
          [s.sample, s.tick, s.slot, s.model, s.view, s.A, s.B].join(","),
      );
      s.overlay = s.zoom = true;
      pickSample(...gallery[(i + 1) % gallery.length], true);
    };
    $("Try").onclick = () => switchTab("local");
    $("Full").onclick = (e) => {
      if (row) choose(Draw.pick($("Full"), row, e));
    };
    $("Slots").onclick = (e) => {
      const b = e.target.closest("[data-slot]");
      if (b) choose(+b.dataset.slot);
    };
    $("Play").onclick = () => {
      if (s.tab === "local") return local.toggle();
      if (playing) stopPlayback();
      else {
        playing = true;
        set("Play", t("pause"));
        showScene((s.tick + 1) % 12);
      }
    };
    $("Advance").onclick = () => changeTick(+$("Seek").value + 1);
    $("Prev").onclick = () => changeTick(+$("Seek").value - 1);
    $("Seek").oninput = (e) => changeTick(e.target.value);
    for (const [id, key] of Object.entries({
      A: "A",
      B: "B",
      View: "view",
      Model: "model",
      Zoom: "zoom",
      Overlay: "overlay",
      Angle: "angle",
      Pose: "pose",
      Signal: "signal",
    })) {
      const node = $(id);
      node[id === "Angle" ? "oninput" : "onchange"] = () => {
        s[key] =
          node.type === "checkbox"
            ? node.checked
            : id === "Angle"
              ? +node.value
              : node.value;
        if (s.tab === "lab") drawLab();
        refresh();
        link();
      };
    }
    $("Reset").onclick = () => {
      Object.assign(s, {
        angle: 90,
        pose: "usable",
        signal: "helmet",
        A: "band",
        B: "axis",
        zoom: false,
        overlay: true,
      });
      drawLab();
      refresh();
      link();
    };
    $("Share").onclick = async () => {
      if (s.tab === "local") return;
      stopPlayback();
      link();
      clearTimeout(sharing);
      const url = new URL(href(), location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        brief($("Status"), t("copied"), $("Share"));
      } catch {
        brief($("Status"), "");
        set("Status", url);
      }
      sharing = setTimeout(() => set("Status", ""), 9000);
    };
    addEventListener("visionlanguage", language);
    addEventListener("popstate", () => {
      dispose();
      parse();
      render();
    });
    addEventListener("pagehide", dispose);
    addEventListener("pageshow", (e) => {
      if (e.persisted && ready) {
        parse();
        render();
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopPlayback();
    });
  }
  async function init() {
    parse();
    set("Loading", t("load"));
    const [scenes, sources, info, engine] = await Promise.all([
      C.json("outputs/ceiling-scenes.json", H.scenes),
      C.json("media/focus-sources.json", H.media),
      C.json("outputs/ceiling-assets.json", H.manifest),
      C.assets(),
    ]);
    C.check(
      scenes.plan === H.plan &&
        info.plan === H.plan &&
        scenes.sources === H.media &&
        scenes.mode === "precomputed",
    );
    library = scenes.examples;
    media = Object.fromEntries(sources.sources.map((m) => [m.key, m]));
    assets = info;
    runtime = engine.runtime;
    const assetMB = (model, provider) => {
      const prefer = provider === "gpu",
        stem = "ort-wasm-simd-threaded" + (prefer ? ".asyncify" : "");
      const bytes = [
        prefer ? "ort.webgpu.min.js" : "ort.wasm.min.js",
        stem + ".mjs",
        stem + ".wasm",
      ].reduce((n, k) => n + runtime[k][0], 0);
      return Math.round(
        ["scale", "multi", model].reduce(
          (n, k) => n + assets.models[k][1],
          bytes,
        ) / 1e6,
      );
    };
    local = CeilingLocal({
      $,
      set,
      t,
      link,
      s,
      select,
      display,
      clear,
      publicImage,
      refresh,
      assetMB,
    });
    study = CeilingStudy({ $, el, s, t, select, link, anchor, lang });
    $("Loading").hidden = true;
    $("Workspace").hidden = false;
    bind();
    ready = true;
    render();
  }
  init().catch(() => {
    $("Loading").hidden = false;
    $("Workspace").hidden = true;
    set("Loading", t("failure"));
  });
})();
