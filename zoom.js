(() => {
  "use strict";
  const Z = ZoomCore,
    H = WarehouseCore,
    C = PlumeCore,
    t = ZoomText;
  const $ = (id) => document.getElementById("z" + id),
    all = (s) => Array.from(document.querySelectorAll("#zoom " + s));
  const params = new URL(location.href).searchParams;
  // Open a study link independently. Do not initialize the demo, media,
  // detector or local inputs for a reader inspecting published measurements.
  if (
    params.get("study") === "1" &&
    !params.has("view") &&
    !params.has("input")
  ) {
    const root = document.getElementById("zoom");
    const app = $("App");
    for (const el of root.children) el.hidden = el !== app;
    for (const el of app.children) el.hidden = el !== $("Study");
    root.dataset.study = "only";
    root
      .querySelector('[data-input="sample"]')
      .setAttribute("aria-pressed", "true");
    return;
  }
  const allow = (key, opts, defaultValue) => {
    const x = params.get(key);
    return opts.includes(x) ? x : defaultValue;
  };
  const pNum = (key, opts, defaultValue) =>
    Number(allow(key, opts.map(String), String(defaultValue)));
  const policies = ["manual", "center", "motion", "residual", "learned", "all"];
  const motionRules = ["motion", "residual", "learned"];
  let refit = null,
    selectionFailed = false;
  let waitingForMotion =
    params.get("view") === "local" && params.get("start") === "learned";
  function useRequestedRule(frame) {
    if (
      !waitingForMotion ||
      !refit ||
      !frame?.prior ||
      active() ||
      computed ||
      isSample()
    )
      return;
    policy = "learned";
    waitingForMotion = false;
  }
  async function initSelector() {
    try {
      const values = await C.json(
        "outputs/zoom-weights.json",
        ZoomRoute.weightsHash,
      );
      refit = ZoomRoute.checkRefit(values);
      useRequestedRule(current);
    } catch {
      selectionFailed = true;
    }
    render();
  }
  function sampledRoute() {
    if (policy !== "learned" || !refit || !current?.prior) return null;
    if (computed) return computed.ranking;
    if (!isSample() || !method) return null;
    return ZoomRoute.route(
      current.sums,
      method.sums,
      method.views[0].boxes,
      m,
      refit[m],
    );
  }
  function drawRoute() {
    const r = sampledRoute();
    $("Scores").hidden = !r;
    if (!r) return;
    const { scores, choice } = r;
    $("Choice").textContent = t("ranked", code(choice + 1));
    if (!$("Rank").children.length)
      for (const j of Z.ids) {
        const node = document.createElement("i");
        node.textContent = code(j + 1);
        $("Rank").append(node);
      }
    for (const j of Z.ids) {
      const el = $("Rank").children[j];
      const k = scores.filter((v) => v < scores[j]).length;
      el.style.setProperty("--tone", Math.round(4 + k * 5.1) + "%");
      el.classList.toggle("dark", k >= 9);
      el.classList.toggle("chosen", choice === j);
    }
  }
  const blank = () => ({ kept: [], full: [], extra: 0 });
  const localFiles = !!document.querySelector("meta[name=edge-local]");
  const setPressed = (el, on) => el.setAttribute("aria-pressed", String(!!on));
  let source = "sample",
    example = null,
    gallery = null,
    method = null,
    cam = pNum("cam", [0, 3, 16], 3),
    frame = pNum("frame", [75, 225], 75),
    v = pNum("render", [0, 1], 0),
    m = pNum("model", [0, 1], 1),
    tile =
      pNum(
        "region",
        Array.from({ length: 15 }, (_, i) => i + 1),
        4,
      ) - 1,
    policy = allow("policy", policies, "manual"),
    after = allow("show", ["before", "after"], "after") !== "before",
    heat = params.get("motion") === "1",
    showRefs = params.get("refs") === "1",
    showMasks = params.get("mask") !== "0",
    fit = params.get("fit") === "1",
    highlight = -1,
    current = null,
    computed = null,
    pending = false,
    streaming = false,
    input,
    generation = 0,
    requestId = 0,
    abort,
    worker,
    timeout,
    stage = "",
    seq = 0,
    notice = "",
    warn = false,
    values = [],
    urlTimer;
  const isSample = () => source === "sample";
  const code = (n) => String(n).padStart(2, "0");
  const label = (k, j, s) =>
    "C" +
    code(k) +
    " · " +
    (s ? "B" : "A") +
    " · " +
    (j / 30).toFixed(2) +
    " s";
  const fileSize = () => (m === 1 ? 123 : 38);
  const lang = () =>
    ["ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const allowPrior = () => !!current?.prior;
  const exampleOriginal = () =>
    cam === 3 && v === 0 && frame === 75 && tile === 3;
  function message(name = "", error = false, ...args) {
    notice = name;
    warn = error;
    values = args;
    $("Message").toggleAttribute("data-error", error);
    $("Message").textContent = name ? t(name, ...args) : "";
  }
  function link(update = true) {
    const u = new URL(location.href);
    u.searchParams.delete("input");
    u.searchParams.delete("view");
    if (!isSample()) {
      u.searchParams.set("view", "local");
      u.searchParams.set("input", source);
    }
    for (const key of [
      "cam",
      "frame",
      "render",
      "model",
      "region",
      "policy",
      "show",
      "motion",
      "refs",
      "mask",
      "fit",
    ])
      u.searchParams.delete(key);
    const set = (key, value, base) => {
      if (value !== base) u.searchParams.set(key, String(value));
    };
    u.searchParams.set("lang", lang());
    if (isSample()) {
      set("cam", cam, 3);
      set("frame", frame, 75);
      set("render", v, 0);
      set("model", m, 1);
      set("region", tile + 1, 4);
      set("policy", policy, "manual");
      set("show", after ? "after" : "before", "after");
      set("motion", Number(heat), 0);
      set("refs", Number(showRefs), 0);
      set("mask", Number(showMasks), 1);
      set("fit", Number(fit), 0);
    }
    if (update && u.href !== location.href) {
      clearTimeout(urlTimer);
      urlTimer = setTimeout(() => {
        try {
          // Another panel may have changed the URL in the meantime.
          const dest = link(false);
          if (dest.href !== location.href)
            history.replaceState(history.state, "", dest);
        } catch {}
      }, 700);
    }
    return u;
  }
  function stop(clear = true) {
    requestId++;
    clearTimeout(timeout);
    if (worker) {
      worker.terminate();
      worker = null;
    }
    stage = "";
    pending = false;
    streaming = false;
    seq = 0;
    if (clear) computed = null;
  }
  const active = () => pending || streaming;
  function available() {
    if (policy === "learned" && !refit) return null;
    return computed || method;
  }
  function sumInfo() {
    return computed?.residual || (isSample() ? method?.sums : null);
  }
  function policyChoice() {
    if (!current) return tile;
    if (computed) return computed.chosen;
    if (policy === "all") return Z.ALL;
    if (policy === "center") return 7;
    if (policy === "motion" && current.prior)
      return example?.choice ?? Z.choose(current.sums);
    if (policy === "residual" && isSample()) return method.choice;
    if (policy === "learned") return sampledRoute()?.choice ?? tile;
    return tile;
  }
  function resultInfo() {
    const chosen = policyChoice(),
      views = available()?.views,
      ref = example?.references;
    if (chosen !== Z.ALL && views) tile = chosen;
    const result = views ? Z.run(ref, views, chosen, m) : blank();
    return { result, views, ref, chosen };
  }
  function preview() {
    const { result, views, ref, chosen } = resultInfo();
    let activity = null;
    if (current?.prior && heat) {
      activity =
        policy === "residual" && views
          ? Z.remaining(current.motion, views[0].boxes, Z.limits[m])
          : current.motion;
    }
    ZoomView.paint(current?.image || null, {
      result,
      views,
      ref,
      chosen,
      m,
      tile,
      after,
      showMasks,
      showRefs,
      heat: activity,
      fit,
      highlight,
    });
    return result;
  }
  function table(result) {
    if (!$("Data").open && streaming) {
      $("BoxTable").replaceChildren();
      return;
    }
    const root = $("BoxTable");
    root.replaceChildren();
    if (!result.kept.length) {
      root.textContent = t("noBoxes");
      return;
    }
    const grid = document.createElement("table"),
      header = grid.createTHead().insertRow(),
      body = grid.createTBody();
    for (const k of ["boxLabel", "location", "score", "height", "reference"]) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = t(k);
      header.append(th);
    }
    result.kept.forEach(({ b, t: pick }, i) => {
      const tr = body.insertRow(),
        target = result.byBox?.[i];
      const data = [
        i + 1,
        pick === Z.FULL ? t("first") : t("added", pick + 1),
        (b[4] / 1e6).toFixed(3),
        Math.round((b[3] - b[1]) / 1000) + " px",
        target === undefined ? "—" : target < 0 ? "?" : "#" + (target + 1),
      ];
      data.forEach((value) => {
        tr.insertCell().textContent = value;
      });
      tr.onmouseenter = () => {
        highlight = i;
        preview();
      };
      tr.onmouseleave = () => {
        highlight = -1;
        preview();
      };
    });
    root.append(grid);
  }

  function labels() {
    const sample = isSample();
    all("[data-z]").forEach((e) => {
      e.textContent = t(e.dataset.z);
    });
    all("[data-aria]").forEach((e) =>
      e.setAttribute("aria-label", t(e.dataset.aria)),
    );
    all("[data-scene]").forEach((e) => {
      const [a, b] = e.dataset.scene.split("-");
      e.setAttribute(
        "aria-label",
        "C" + code(a) + " · " + t(+b ? "transfer" : "base"),
      );
    });
    all("[data-tile]").forEach((e) =>
      e.setAttribute(
        "aria-label",
        t("region") + " " + (Number(e.dataset.tile) + 1),
      ),
    );
    $("Guide").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/zoom" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md";
    $("Back").href = "explore.html?lang=" + lang();
    $("Compare").href =
      "selector.html?lang=" + lang() + "&detector=" + (m ? "rf" : "yolo");
    document.title = t("title") + " · Aetherion Edge Vision";
    $("LocalRule").textContent = t("localRule");
    $("More").textContent = t("timeNote");
    message(notice, warn, ...values);
    input?.display();
    if (gallery || !sample) render();
    if (window.zoomStudyLabels) window.zoomStudyLabels();
  }
  let ageTimer;
  function freshness() {
    clearTimeout(ageTimer);
    if (
      !isSample() &&
      current &&
      computed &&
      input.isMoving() &&
      current.captured != null
    ) {
      $("Flag").textContent = t(
        "lag",
        ((performance.now() - current.captured) / 1000).toFixed(1),
      );
      $("Flag").title = t("lagNote");
      ageTimer = setTimeout(freshness, 200);
    } else {
      $("Flag").textContent = t(computed ? "frozen" : "direct");
      $("Flag").removeAttribute("title");
    }
  }
  function dynamic() {
    const sample = isSample(),
      ready = !!current,
      has = !!available(),
      live = !!computed;
    const needsMotion = motionRules.includes(policy) && !allowPrior();
    $("Samples").hidden =
      $("Refs").hidden =
      $("UnmatchedLegend").hidden =
        !sample;
    $("Local").hidden = $("LiveInfo").hidden = sample;
    $("RefLegend").hidden = !sample || !showRefs;
    $("Credit").hidden = !sample;
    $("Credit").textContent = t("sampleTag");
    $("Link").hidden = !sample;
    $("Warehouse").href =
      "warehouse.html?lang=" +
      lang() +
      "&cam=" +
      cam +
      "&frame=" +
      frame +
      "&model=scale";
    $("Method").textContent = t(
      sample ? "moreInfo" : "ownInfo",
      (Z.limits[m] / 1e6).toFixed(2),
    );
    $("Flag").hidden = sample || !ready;
    freshness();
    $("Heat").disabled = !ready || !allowPrior();
    $("Refs").disabled = !ready;
    $("Extent").disabled = !ready;
    $("Masks").disabled = m !== 1 || !has;
    $("Model").value = String(m);
    $("Lock").hidden = ready;
    $("Lock").textContent = ready
      ? ""
      : t(
          notice ||
            (!sample ? (source === "file" ? "open" : "askCam") : "loading"),
        );
    $("Run").disabled = !ready || (!active() && needsMotion);
    $("Run").classList.toggle("running", active());
    $("Run").textContent = t(streaming ? "stop" : pending ? "cancel" : "run");
    $("Run").title = localFiles ? t("offline") : t("downloaded", fileSize());
    $("Status").toggleAttribute("data-live", live);
    $("Status").textContent = t(live ? "live" : sample ? "saved" : "direct");
    $("Reset").hidden = !sample || !live;
    $("Progress").hidden = !pending || !!(streaming && live);
    $("Caption").textContent = sample
      ? label(cam, frame, v)
      : t(source) +
        (current?.at != null ? " · " + current.at.toFixed(2) + " s" : "");
    $("LeftKey").textContent = t(sample ? "beforeResult" : "beforeProposal");
    $("RightKey").textContent = t(sample ? "afterResult" : "afterProposal");
    $("TileLabel").textContent = t("region") + " " + code(tile + 1) + " / 15";
    $("Pick").textContent = t(policy);
    $("SourceChoice").textContent =
      sample && policy === "manual" && exampleOriginal()
        ? t("picked")
        : t(policy);
    $("Why").textContent = t(
      policy === "manual" && sample && exampleOriginal()
        ? "whyIntro"
        : "why" + policy[0].toUpperCase() + policy.slice(1),
    );
    if (needsMotion) $("Why").textContent = t("missing");
    if (!sample && waitingForMotion && !computed)
      $("Why").textContent = t(selectionFailed ? "failedLearn" : "warmup");
    if (policy === "learned" && !refit) {
      $("Why").textContent = t(selectionFailed ? "failedLearn" : "loading");
      $("Run").disabled = true;
    }
    $("Compare").href =
      "selector.html?lang=" + lang() + "&detector=" + (m ? "rf" : "yolo");
    drawRoute();
    if (
      allowPrior() &&
      ((policy === "motion" && current.sums.every((x) => !x)) ||
        (policy === "residual" && sumInfo()?.every((x) => !x)))
    )
      $("Why").textContent += " " + t("zero");
    $("Region").value = String(tile);
    setPressed($("Heat"), heat && allowPrior());
    setPressed($("Masks"), m === 1 && showMasks && has);
    setPressed($("Refs"), showRefs && sample);
    for (const el of all("[data-input]"))
      setPressed(el, el.dataset.input === source);
    for (const el of all("[data-policy]")) {
      setPressed(el, el.dataset.policy === policy);
      el.disabled =
        !ready ||
        (el.dataset.policy === "learned" && !refit) ||
        (!allowPrior() && motionRules.includes(el.dataset.policy));
    }
    for (const el of all("[data-view]")) {
      setPressed(el, (el.dataset.view === "after") === after);
      el.disabled = !has;
    }
    for (const el of all("[data-tile]")) {
      setPressed(el, Number(el.dataset.tile) === tile);
      el.tabIndex = Number(el.dataset.tile) === tile ? 0 : -1;
      el.disabled = !ready;
    }
    for (const el of all("[data-sec]"))
      setPressed(el, Number(el.dataset.sec) === frame);
    for (const el of all("[data-scene]"))
      setPressed(el, el.dataset.scene === cam + "-" + v);
  }
  function progress() {
    const label = stage === "model" ? "modelLoad" : stage;
    const msg = label ? t(label, label === "modelLoad" ? fileSize() : seq) : "";
    let note = localFiles ? t("offline") : t("downloaded", fileSize());
    if (computed) {
      const ms = computed.views.filter(Boolean).reduce((a, v) => a + v.call, 0);
      note = t(
        "ms",
        computed.engine,
        Math.round(ms),
        Math.round(computed.wall),
      );
      if (current?.gap != null) note += " · " + t("interval", current.gap);
    }
    const text = msg && !(streaming && computed) ? msg : note;
    if ($("Runtime").textContent !== text) $("Runtime").textContent = text;
    $("Runtime").setAttribute("aria-live", streaming ? "off" : "polite");
    $("Runtime").hidden = false;
  }
  function render() {
    const sample = isSample(),
      r = preview();
    dynamic();
    const left = sample ? r.before : r.full.length,
      right = sample ? r.after : r.kept.length;
    const ok = !!available();
    $("Base").textContent = ok ? String(left) : "—";
    $("Next").textContent = ok ? String(right) : "—";
    $("Added").textContent = !ok
      ? ""
      : right === left
        ? t("same")
        : t(sample ? "newHits" : "newBoxes", right - left);
    $("Outcome").textContent = ok
      ? sample
        ? t(
            "refSummary",
            example.references.length - right,
            example.references.length,
            r.unmatched,
          )
        : t("localSummary")
      : current
        ? t("waiting")
        : "";
    $("Loads").textContent = ok ? t("calls", policy === "all" ? 16 : 2) : "";
    const currentResult = ok
      ? (sample ? t("matched") : t("proposals")) + " " + left + " → " + right
      : "";
    $("Wide").setAttribute(
      "aria-label",
      t("wide") + " " + $("Caption").textContent + " " + currentResult,
    );
    $("DetailView").setAttribute(
      "aria-label",
      $("TileLabel").textContent +
        " " +
        t(after ? "after" : "before") +
        " " +
        currentResult,
    );
    table(r);
    progress();
    if (sample && !pending) link();
  }
  function info(img, prior, at, gap) {
    const temp = document.createElement("canvas");
    temp.width = 1920;
    temp.height = 1080;
    const g = temp.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const rgb = H.rgb(g.getImageData(0, 0, 1920, 1080));
    const activity = Z.motion(prior, Z.luma(rgb));
    return {
      image: img,
      prior,
      rgb,
      at,
      gap,
      motion: activity,
      sums: Z.totals(activity),
    };
  }
  async function sampleImage() {
    const id = ++generation;
    abort?.abort();
    abort = new AbortController();
    stop();
    current = null;
    method = null;
    example = null;
    message("loading");
    render();
    try {
      const e = gallery.examples.find(
        (o) => o.camera === cam && o.frame === frame && o.render === v,
      );
      Z.check(e && /^c(00|03|16)-(75|225)-[01]\.webp$/.test(e.still));
      const bytes = await C.fetchBytes(
        "media/warehouse/" + e.still,
        e.sha256,
        0,
        abort.signal,
      );
      const img = new Image(),
        url = URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
      try {
        img.src = url;
        await img.decode();
      } finally {
        URL.revokeObjectURL(url);
      }
      if (id !== generation) return;
      const data = info(img, Z.decode64(e.luma), e.frame / 30, 500);
      Z.check(
        (await C.sha(data.rgb)) === e.rgb &&
          data.sums.join() === e.motion.join(),
      );
      if (id !== generation) return;
      example = e;
      method = e.methods[m];
      current = data;
      message("");
      render();
    } catch {
      if (id === generation) {
        message("unavailable", true);
        render();
      }
    }
  }

  function abortRun(name = "", error = false) {
    stop();
    message(name, error);
    render();
  }
  function analyze(frameInfo) {
    const data = frameInfo || current;
    if (!data || pending) return;
    if (motionRules.includes(policy) && !data.prior) {
      if (!streaming) message("missing", true);
      return;
    }
    const id = ++requestId;
    const known = isSample();
    const expected = known
      ? method.views.map((v) => [v.pixels, v.tensor])
      : null;
    pending = true;
    stage = worker ? "full" : "runtime";
    seq = 0;
    const fail = () => {
      if (id === requestId) abortRun("failed", true);
    };
    clearTimeout(timeout);
    timeout = setTimeout(fail, 180000);
    if (!streaming || !computed) {
      message("");
      render();
    }
    try {
      if (!worker) worker = new Worker("zoom-worker.js");
      worker.onerror = fail;
      worker.onmessage = ({ data: reply }) => {
        if (id !== requestId) return;
        if (reply.failed) return fail();
        if (reply.stage) {
          stage = reply.stage;
          seq = reply.n;
          progress();
          return;
        }
        clearTimeout(timeout);
        pending = false;
        stage = "";
        seq = 0;
        current = data;
        computed = reply.result;
        render();
      };
      const rgb = data.rgb.slice();
      worker.postMessage(
        {
          m,
          rgb,
          prior: data.prior,
          policy,
          tile,
          expected,
          preferGPU: $("Device").value === "auto",
        },
        [rgb.buffer],
      );
    } catch {
      fail();
    }
  }
  function change(run) {
    const wasComputed = !!computed || active();
    stop();
    run();
    if (example) method = example.methods[m];
    message(wasComputed && isSample() ? "resetHint" : "");
    after = true;
    highlight = -1;
    render();
  }
  function pick(j, manual = true) {
    waitingForMotion = false;
    if (!current || !Z.ids.includes(j)) return;
    if (policy === "all" && !manual) {
      tile = j;
      after = true;
      render();
      return;
    }
    if (policy === "manual" && tile === j) return;
    change(() => {
      policy = "manual";
      tile = j;
    });
  }
  // The pictures stand above these controls on a narrow screen.
  function reveal(part, control) {
    window.showResult?.(document.querySelector("#zoom " + part), control);
  }
  async function mode(value) {
    if (source === value) return;
    if (value === "sample") waitingForMotion = false;
    generation++;
    abort?.abort();
    stop();
    current = null;
    method = null;
    example = null;
    source = value;
    highlight = -1;
    policy = "manual";
    tile = 3;
    showRefs = false;
    after = true;
    heat = false;
    input.mode(isSample() ? "" : source);
    if (isSample()) {
      if (!gallery) return initData();
      return sampleImage();
    }
    message(source === "file" ? "open" : "askCam");
    render();
    link();
  }
  function connections() {
    input = ZoomInput({
      clear(name) {
        current = null;
        highlight = -1;
        if (motionRules.includes(policy)) policy = "manual";
        abortRun(name, ["mediaError", "disconnected"].includes(name));
      },
      ready() {
        return !pending;
      },
      frame(snapshot) {
        if (isSample()) return;
        if (snapshot.prior) {
          snapshot.motion = Z.motion(snapshot.prior, Z.luma(snapshot.rgb));
          snapshot.sums = Z.totals(snapshot.motion);
        }
        if (streaming) {
          analyze(snapshot);
          return;
        }
        current = snapshot;
        computed = null;
        useRequestedRule(snapshot);
        if (notice === "loading" || notice === "askCam" || notice === "open")
          message("");
        render();
      },
      freeze() {
        stop();
        render();
      },
    });
    for (const el of all("[data-input]"))
      el.onclick = () => mode(el.dataset.input);
    for (const el of all("[data-view]"))
      el.onclick = () => {
        after = el.dataset.view === "after";
        render();
      };
    for (const el of all("[data-policy]"))
      el.onclick = () => {
        const next = el.dataset.policy;
        waitingForMotion = false;
        if (next !== policy)
          change(() => {
            policy = next;
            if (next === "center") tile = 7;
          });
        reveal(".z-sides > section + section", el);
      };
    for (const el of all("[data-sec]"))
      el.onclick = () => {
        if (+el.dataset.sec !== frame) {
          frame = +el.dataset.sec;
          after = true;
          sampleImage();
          reveal(".z-sides");
        }
      };
    const strip = document.querySelector("#zoom .z-filmstrip");
    for (const c of [3, 16, 0])
      for (const r of [0, 1]) {
        const btn = document.createElement("button"),
          img = document.createElement("img"),
          text = document.createElement("b");
        btn.dataset.scene = c + "-" + r;
        img.src = "media/warehouse/c" + code(c) + ".jpg";
        img.alt = "";
        text.textContent = "C" + code(c) + " · " + (r ? "B" : "A");
        img.style.objectPosition = r ? "right center" : "left center";
        const pane = document.createElement("span");
        pane.className = "z-mini";
        pane.append(img);
        btn.append(pane, text);
        btn.onclick = () => {
          if (cam === c && v === r) return;
          cam = c;
          v = r;
          after = true;
          sampleImage();
          reveal(".z-sides");
        };
        strip.append(btn);
      }
    for (const j of Z.ids) {
      const btn = document.createElement("button");
      btn.dataset.tile = String(j);
      btn.onclick = () => pick(j);
      btn.onkeydown = (e) => {
        const step = {
          ArrowLeft: -1,
          ArrowRight: 1,
          ArrowUp: -5,
          ArrowDown: 5,
        }[e.key];
        if (step) {
          e.preventDefault();
          const target = (j + step + 15) % 15;
          pick(target);
          $("Picker").children[target].focus({ preventScroll: true });
        }
      };
      $("Picker").append(btn);
      $("Region").add(new Option(code(j + 1), String(j)));
    }
    const step = (j) => {
      pick(j, false);
      reveal(".z-sides > section + section", $("Region"));
    };
    $("Region").onchange = (e) => step(Number(e.target.value));
    $("Previous").onclick = () => step((tile + 14) % 15);
    $("NextTile").onclick = () => step((tile + 1) % 15);
    $("Model").onchange = () =>
      change(() => {
        m = Number($("Model").value);
      });
    $("Device").onchange = () => change(() => {});
    $("Heat").onclick = () => {
      heat = !heat;
      render();
    };
    $("Refs").onclick = () => {
      showRefs = !showRefs;
      render();
    };
    $("Masks").onclick = () => {
      showMasks = !showMasks;
      render();
    };
    $("Extent").onclick = () => {
      fit = !fit;
      render();
    };
    $("Data").ontoggle = () => {
      if ($("Data").open) render();
    };
    $("Run").onclick = () => {
      waitingForMotion = false;
      if (active()) return abortRun();
      if (!current) return;
      streaming = !isSample() && input.isMoving();
      analyze();
    };
    $("Reset").onclick = () => abortRun();
    $("Link").onclick = async () => {
      if (!isSample()) return;
      // Share the example alone. A separate link points into the paired study.
      const liveUrl = link(false);
      const target = new URL(liveUrl.pathname, liveUrl.origin);
      for (const key of [
        "lang",
        "cam",
        "frame",
        "render",
        "model",
        "region",
        "policy",
        "show",
        "motion",
        "refs",
        "mask",
        "fit",
      ]) {
        if (liveUrl.searchParams.has(key))
          target.searchParams.set(key, liveUrl.searchParams.get(key));
      }
      const url = target.href;
      try {
        await navigator.clipboard.writeText(url);
        $("Link").textContent = t("copied");
        setTimeout(() => {
          $("Link").textContent = t("share");
        }, 1650);
      } catch {
        window.prompt(t("manualCopy"), url);
      }
    };
  }
  async function initData() {
    const id = ++generation;
    message("loading");
    try {
      const data = await C.json("outputs/zoom-examples.json", Z.gallery);
      Z.check(
        data.plan === Z.plan &&
          data.synthetic === true &&
          data.examples.length === 12,
      );
      gallery = data;
      if (id === generation && isSample()) await sampleImage();
    } catch {
      if (id === generation) {
        message("unavailable", true);
        render();
      }
    } finally {
      dispatchEvent(new Event("zoomready"));
    }
  }
  connections();
  initSelector();
  $("App").hidden = false;
  labels();
  render();
  if (params.get("view") === "local")
    mode(params.get("input") === "camera" ? "camera" : "file");
  else initData();
  addEventListener("visionlanguage", labels);
  addEventListener("pagehide", () => {
    stop();
    clearTimeout(urlTimer);
    clearTimeout(ageTimer);
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) render();
  });
})();
