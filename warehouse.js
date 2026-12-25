(() => {
  "use strict";
  const H = WarehouseCore,
    C = PlumeCore,
    t = WarehouseText;
  const $ = (id) => document.getElementById("wh" + id),
    all = (sel) => Array.from(document.querySelectorAll("#warehouse " + sel));
  const reportHash =
    "c34abfd7cc55614e73b5421e49230a3d5da94ee25988972cb02714f5c2a06b14";
  const params = new URL(location.href).searchParams;
  const num = (key, options, d) =>
    params.has(key) && options.includes(Number(params.get(key)))
      ? Number(params.get(key))
      : d;
  const deployment = document.querySelector("meta[name=edge-local]") !== null,
    rt = document.querySelector("meta[name=edge-study]") !== null;
  const clamp = C.clamp;
  const cam = (c) => String(c).padStart(2, "0");
  let camera = num("cam", [0, 3, 16], 16),
    frame = num("frame", [75, 225], 225),
    model = Math.max(0, H.keys.indexOf(params.get("model"))),
    layer = ["hits", "ref", "change", "clean"].includes(params.get("layer"))
      ? params.get("layer")
      : "hits",
    split =
      params.has("split") && /^\d{1,3}$/.test(params.get("split"))
        ? clamp(+params.get("split"), 0, 100)
        : 48,
    override = num("cut", [0, 15, 25, 35, 51, 65], 0),
    selected = -1,
    report,
    record,
    asset,
    result,
    stored,
    imagePair = null,
    loadId = 0,
    task = null,
    signal,
    progress = "",
    notice = "",
    runtimeResult = null,
    moving = false,
    filmId = 0,
    movieURL = null,
    waiting = false,
    activeFilm = null,
    paintId = 0,
    slide = null;
  const canvas = $("Stage"),
    screen = $("Screen"),
    film = $("Film"),
    ctx = canvas.getContext("2d", { alpha: false });
  const ink = ["#54ffd0", "#ffbd49", "#67ceff", "#b3c2d9"];
  const methods =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/warehouse";
  const label = (el, v) => el.setAttribute("aria-label", v);
  const floor = (k) =>
    override ? override * 10000 : Math.round(report.models[k].score * 1e6);
  const single = (data, k) => H.single(data, k, { score: floor(k) });
  function detail(v, selected) {
    const j = result.hits[v][selected];
    const candidates = runtimeResult?.boxes[v] || record[4][v][model];
    const target = result.ref[selected].map((n) => n * 1000);
    const iou = (b) => {
      const n = H.inter(target, b);
      return n / (H.area(target) + H.area(b) - n);
    };
    let chosen = j >= 0 ? result.boxes[v][j] : null;
    if (!chosen) {
      let max = 0;
      for (const b of candidates) {
        const r = iou(b);
        if (r > max) {
          max = r;
          chosen = b;
        }
      }
    }
    if (!chosen) return [t("noHit"), t("noCandidate")];
    const r = iou(chosen);
    const reason =
      j >= 0
        ? "matched"
        : r < 0.5
          ? "partial"
          : chosen[4] < floor(model)
            ? "below"
            : "taken";
    return [
      t(reason),
      t("metrics", (chosen[4] / 1e6).toFixed(3), r.toFixed(3)),
    ];
  }
  function comparison() {
    $("Rows").replaceChildren(
      ...report.models.map((entry, k) => {
        const btn = document.createElement("button");
        btn.className = "wh-matrix";
        btn.setAttribute("aria-pressed", String(k === model));
        const res = single(record, k);
        const [both, a, b] = res.totals;
        const limits =
          k === 2 && floor(k) <= 250000 ? ">0.25" : (floor(k) / 1e6).toFixed(2);
        const vals = [
          entry.name,
          both + a,
          both + b,
          both,
          t("state" + res.states[selected]),
        ];
        for (const [i, value] of vals.entries()) {
          const span = document.createElement("span");
          span.textContent = value;
          if (i === 0) {
            const small = document.createElement("small");
            small.textContent = limits;
            span.append(small);
          }
          if (i === 4) span.dataset.state = res.states[selected];
          btn.append(span);
        }
        label(
          btn,
          entry.name +
            " · " +
            limits +
            " · A " +
            vals[1] +
            " · B " +
            vals[2] +
            " · " +
            t("state0") +
            " " +
            both +
            " · " +
            t("spot") +
            " " +
            vals[4],
        );
        btn.onclick = () => {
          switchModel(k);
          $("Rows").children[k].focus({ preventScroll: true });
        };
        return btn;
      }),
    );
    $("Limit").hidden = floor(2) > 250000;
  }
  function story() {
    const [same, left, right, , a, b] = result.totals;
    const equal = a === b && a > 0 && left === right && left > 0;
    return {
      same,
      a,
      b,
      equal,
      heading: equal ? t("equal", a) : t("normal"),
      text: equal
        ? t("tied", a, same, result.ref.length)
        : t("agreement", same, result.ref.length, same + left, same + right),
    };
  }
  // Coalesce changes in the inspector and chart. WebKit rate-limits history
  // writes, including changes triggered by holding down a key. A rejected
  // URL update must never invalidate an already verified image or inference.
  const route = {};
  let queued,
    lastWrite = -Infinity;
  function link(clean = false) {
    const url = new URL(location.href);
    if (clean) {
      url.search = "";
      if (url.hash !== "#whStudy") url.hash = "";
      url.searchParams.set("lang", document.documentElement.lang);
    }
    for (const [k, v] of Object.entries(route)) url.searchParams.set(k, v);
    return url;
  }
  function flush() {
    clearTimeout(queued);
    const url = link();
    if (url.href === location.href) return;
    lastWrite = performance.now();
    try {
      history.replaceState(history.state, "", url);
    } catch (err) {
      if (err.name !== "SecurityError") throw err;
    }
  }
  function updateLink(changes) {
    Object.assign(route, changes);
    const delta = performance.now() - lastWrite;
    clearTimeout(queued);
    if (delta >= 200) flush();
    else queued = setTimeout(flush, 201 - delta);
  }
  function save() {
    updateLink({
      cam: camera,
      frame,
      model: H.keys[model],
      cut: override,
      box: selected + 1,
      layer,
      split,
    });
  }
  function marks() {
    for (const [name, value] of [
      ["cam", camera],
      ["frame", frame],
      ["layer", layer],
    ]) {
      for (const el of all("[data-" + name + "]"))
        el.setAttribute(
          "aria-pressed",
          String(el.dataset[name] === String(value)),
        );
    }
  }
  function staticLabels() {
    const lang = document.documentElement.lang;
    for (const el of all("[data-i]")) el.textContent = t(el.dataset.i);
    for (const el of all("[data-label]")) label(el, t(el.dataset.label));
    $("Methods").href = methods + (lang === "en" ? "" : "." + lang) + ".md";
    $("Title").textContent = t("title");
    document.title = t("title") + " · Aetherion Edge Vision";
    $("Message").textContent = notice ? t(notice) : "";
    if (!report) return;
    render();
  }
  function cropWindow(b) {
    const [x, y, r, d] = b;
    const h = Math.min(1080, Math.max(68, (d - y) * 1.69, (r - x) * 1.8));
    const w = (h * 440) / 380;
    return [
      clamp((r + x - w) / 2, 0, 1920 - w),
      clamp((y + d - h) / 2, 0, 1080 - h),
      w,
      h,
    ];
  }
  function stroke(g, box, color, width, dashed = false) {
    const [x, y, r, b] = box;
    g.save();
    g.setLineDash(dashed ? [3.2 * width, 2.6 * width] : []);
    g.lineJoin = "round";
    g.strokeStyle = "rgba(4,12,23,.84)";
    g.lineWidth = width * 1.9;
    g.strokeRect(x, y, r - x, b - y);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.strokeRect(x, y, r - x, b - y);
    g.restore();
  }
  const predicted = (v, i) =>
    result.boxes[v][result.hits[v][i]]?.slice(0, 4).map((n) => n / 1000);
  function focusOutline(g, b, width) {
    const gap = width * 2.5,
      [x, y, x2, y2] = b;
    const len = Math.max(10, Math.min(26, (y2 - y) * 0.19));
    g.save();
    g.strokeStyle = "#ffffff";
    g.lineWidth = width * 0.85;
    g.shadowColor = "black";
    g.shadowBlur = 3 * width;
    for (const [a, c, l, k] of [
      [x - gap, y - gap, 1, 1],
      [x2 + gap, y - gap, -1, 1],
      [x - gap, y2 + gap, 1, -1],
      [x2 + gap, y2 + gap, -1, -1],
    ]) {
      g.beginPath();
      g.moveTo(a + l * len, c);
      g.lineTo(a, c);
      g.lineTo(a, c + k * len);
      g.stroke();
    }
    g.restore();
  }
  function paintView(v, line) {
    const x = v ? line : 0,
      w = v ? 1920 - line : line;
    if (w <= 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, 0, w, 1080);
    ctx.clip();
    if (moving && film.readyState >= 2)
      ctx.drawImage(film, v * 960, 0, 960, 540, 0, 0, 1920, 1080);
    else ctx.drawImage(imagePair[v].image, 0, 0);
    if (layer !== "clean" && !moving) {
      const width = clamp((1920 / (screen.clientWidth || 700)) * 1.9, 3, 8);
      if (layer === "ref")
        result.ref.forEach((b, i) => {
          stroke(ctx, b, ink[result.states[i]], width * 0.72, true);
        });
      if (layer !== "ref") {
        const index = new Map(result.hits[v].map((j, i) => [j, i]));
        result.boxes[v].forEach((box, j) => {
          const i = index.get(j),
            s = i === undefined ? 3 : result.states[i];
          if (layer === "change" && (s === 0 || s === 3)) return;
          stroke(
            ctx,
            box.slice(0, 4).map((q) => q / 1000),
            i === undefined ? "#fe92df" : ink[s],
            width,
          );
        });
      }
      const focus = result.ref[selected];
      if (focus) {
        stroke(ctx, focus, "#ffffff", width * 0.45, true);
        focusOutline(ctx, focus, width);
      }
    }
    ctx.restore();
  }
  function crop(v) {
    const el = $(v ? "Right" : "Left"),
      g = el.getContext("2d", { alpha: false });
    const box = result.ref[selected];
    if (!box) return;
    const [x, y, w, h] = cropWindow(box);
    const draw = (b, col, n, dash) =>
      stroke(
        g,
        [
          ((b[0] - x) * 440) / w,
          ((b[1] - y) * 380) / h,
          ((b[2] - x) * 440) / w,
          ((b[3] - y) * 380) / h,
        ],
        col,
        n,
        dash,
      );
    if (moving && film.readyState >= 2)
      g.drawImage(film, v * 960 + x / 2, y / 2, w / 2, h / 2, 0, 0, 440, 380);
    else g.drawImage(imagePair[v].image, x, y, w, h, 0, 0, 440, 380);
    if (!moving && layer !== "clean") {
      const b = predicted(v, selected);
      if (b && layer !== "ref") draw(b, ink[result.states[selected]], 5, false);
      draw(box, "#fff", 2.6, true);
    }
  }
  function paint() {
    if (!imagePair || !result) return;
    cancelAnimationFrame(paintId);
    const p = Math.round((1920 * split) / 100);
    paintView(0, p);
    paintView(1, p);
    crop(0);
    crop(1);
    const time = moving ? film.currentTime : frame / 30;
    $("Time").textContent = "C" + cam(camera) + " · " + time.toFixed(2) + " s";
    if (moving) paintId = requestAnimationFrame(paint);
  }
  function divider() {
    $("Slider").value = String(split);
    screen.style.setProperty("--split", split + "%");
    $("Slider").setAttribute(
      "aria-valuetext",
      `A ${split}% · B ${100 - split}%`,
    );
    screen.querySelector(".wh-a").style.visibility = split < 22 ? "hidden" : "";
    screen.querySelector(".wh-b").style.visibility = split > 78 ? "hidden" : "";
    paint();
  }
  function choose(start = -1) {
    const states = result.states;
    const dif = states.findIndex((s) => s === 1 || s === 2);
    selected =
      start >= 0 && start < states.length
        ? start
        : dif >= 0
          ? dif
          : states.includes(0)
            ? states.indexOf(0)
            : 0;
  }
  function moveChoice(direction, onlyChanges = false) {
    if (!result || moving) return;
    const n = result.ref.length;
    for (let j = 1; j <= n; j++) {
      const i = (selected + direction * j + n) % n;
      if (!onlyChanges || [1, 2].includes(result.states[i])) {
        selected = i;
        break;
      }
    }
    render();
    save();
  }
  function interaction() {
    const slider = $("Slider");
    slider.oninput = () => {
      split = +slider.value;
      divider();
      save();
    };
    function seek(ev) {
      const rect = screen.getBoundingClientRect();
      split = clamp(
        Math.round(((ev.clientX - rect.left) * 100) / rect.width),
        0,
        100,
      );
      divider();
    }
    screen.onpointerdown = (ev) => {
      if (
        !imagePair ||
        !ev.isPrimary ||
        ev.button !== 0 ||
        ev.target === slider
      )
        return;
      const r = screen.getBoundingClientRect();
      const x = ev.clientX - r.left,
        y = ev.clientY - r.top;
      slide = {
        x: ev.clientX,
        y: ev.clientY,
        drag: Math.abs(x - (r.width * split) / 100) < 19,
        token: ev.pointerId,
      };
      screen.setPointerCapture(ev.pointerId);
      if (slide.drag) seek(ev);
    };
    screen.onpointermove = (ev) => {
      if (!slide || slide.token !== ev.pointerId) return;
      if (Math.abs(ev.clientX - slide.x) > 6) slide.drag = true;
      if (slide.drag) seek(ev);
    };
    screen.onpointerup = (ev) => {
      if (!slide || ev.pointerId !== slide.token) return;
      if (slide.drag) seek(ev);
      else if (!moving) {
        const r = screen.getBoundingClientRect();
        const x = ((ev.clientX - r.left) * 1920) / r.width,
          y = ((ev.clientY - r.top) * 1080) / r.height;
        const d = result.ref.map(([l, t, a, b], i) => [
          Math.hypot(Math.max(0, l - x, x - a), Math.max(0, t - y, y - b)),
          Math.hypot((l + a) / 2 - x, (t + b) / 2 - y),
          i,
        ]);
        d.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        if (d[0][0] < Math.max(23, (1920 / r.width) * 10)) {
          selected = d[0][2];
          render();
        } else seek(ev);
      } else seek(ev);
      slide = null;
      save();
    };
    screen.onpointercancel = () => {
      slide = null;
    };
    $("Prev").onclick = () => moveChoice(-1);
    $("Next").onclick = () => moveChoice(1);
    $("Changed").onclick = () => moveChoice(1, true);
    $("Target").onchange = () => {
      selected = +$("Target").value;
      render();
      save();
    };
    for (const el of all("[data-cam]"))
      el.onclick = () => {
        camera = +el.dataset.cam;
        loadFrame();
      };
    for (const el of all("[data-frame]"))
      el.onclick = () => {
        frame = +el.dataset.frame;
        loadFrame();
      };
    for (const el of all("[data-layer]"))
      el.onclick = () => {
        layer = el.dataset.layer;
        render();
        save();
      };
    $("Cut").onchange = () => {
      override = +$("Cut").value;
      if (record) {
        stored = single(record, model);
        result = runtimeResult
          ? H.compare(record[2], runtimeResult.boxes, floor(model))
          : stored;
      }
      render();
      save();
    };
    $("Model").onchange = () => switchModel(+$("Model").value);
    $("Device").onchange = () => {
      if (task) stopRun("stopped");
    };
    $("Run").onclick = () => (task ? stopRun("stopped") : infer());
    $("Reset").onclick = () => {
      stopRun("");
      render();
    };
    $("Play").onclick = () =>
      activeFilm || moving || waiting ? endFilm() : play();
    film.onended = () => endFilm();
    $("Copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(link(true).href);
        $("Copy").textContent = t("copied");
      } catch {
        $("Copy").textContent = t("address");
      }
      setTimeout(() => ($("Copy").textContent = t("copy")), 2500);
    };
    window.addEventListener("resize", () => {
      if (!moving) paint();
    });
  }

  function view() {
    const m = report.media.views.find((v) => v.camera === camera);
    H.check(m && m.film === "c" + cam(camera) + ".mp4");
    return m;
  }
  function displayStatus() {
    const busy = Boolean(task),
      clip = moving || waiting,
      localRun = !!runtimeResult;
    const ready = Boolean(result && imagePair);
    $("Source").textContent = clip
      ? t("synthetic")
      : t(localRun ? "local" : "saved");
    $("Source").classList.toggle("is-run", localRun && !clip);
    $("Fetch").textContent =
      model === 3 && !rt
        ? t("rt")
        : deployment
          ? t("loopback")
          : t("load", (H.sizes[model] / 1e6).toFixed(1));
    $("PlayLabel").textContent = t(clip ? "playing" : "play");
    $("Play").disabled = !ready || busy;
    $("Play").querySelector("span").textContent = clip ? "▪" : "▷";
    $("Run").textContent = t(busy ? "cancel" : "run");
    $("Run").disabled = !ready || clip || (model === 3 && !rt);
    $("Device").disabled = $("Run").disabled || busy;
    $("Reset").hidden = !localRun || clip;
    $("Progress").hidden = !progress || clip;
    $("Progress").textContent = progress ? t(progress) : "";
    $("Details").hidden = !localRun || clip;
    if (localRun && !clip) {
      const head = document.createElement("b"),
        description = document.createElement("span");
      const r = runtimeResult;
      const differences = result.states.filter(
        (s, i) => s !== stored.states[i],
      ).length;
      head.textContent =
        report.models[model].name +
        " · " +
        r.engine +
        "  /  A " +
        r.ms[0].toFixed(1) +
        " ms · B " +
        r.ms[1].toFixed(1) +
        " ms";
      description.textContent = t("timing", differences);
      $("Details").replaceChildren(head, description);
    }
  }
  function render() {
    $("ZoomLink").href =
      "zoom.html?lang=" +
      document.documentElement.lang +
      "&cam=" +
      camera +
      "&frame=" +
      frame;
    if (!report) return;
    const playing = waiting || moving;
    $("Model").value = String(model);
    $("Cut").options[0].textContent =
      t("standard") + " " + report.models[model].score.toFixed(2);
    $("Cut").value = String(override);
    $("Cut").disabled = playing || !imagePair;
    $("Frame").hidden = !imagePair;
    for (const el of [$("Frame"), $("Counts"), $("Changed")]) {
      el.inert = playing;
      el.classList.toggle("wh-paused", playing);
    }
    $("Frame").dataset.playing = String(playing);
    marks();
    displayStatus();
    $("Cover").hidden = Boolean(imagePair) && !waiting;
    $("Cover").textContent = t(
      notice === "unavailable" ? "unavailable" : "loading",
    );
    const changed =
      result?.states.filter((s) => s === 1 || s === 2).length || 0;
    for (const el of [
      $("Target"),
      $("Prev"),
      $("Next"),
      ...all("[data-layer]"),
    ])
      el.disabled = playing || !imagePair;
    const only = changed === 1 && [1, 2].includes(result?.states[selected]);
    $("Changed").disabled = !imagePair || playing || !changed || only;
    $("Changed").textContent = t(
      only ? "singleChange" : changed ? "nextChange" : "noChange",
    );
    $("Tip").textContent = t(
      playing ? "orient" : layer === "clean" ? "tipClean" : "tip",
    );
    if (!imagePair || !result) {
      $("Title").textContent = t("title");
      $("Counts").replaceChildren();
      $("Explain").textContent = "";
      $("Size").textContent = $("Outcome").textContent = "";
      for (const id of ["Status0", "Status1", "Prob0", "Prob1"])
        $(id).textContent = "";
      $("Target").replaceChildren();
      for (const el of [canvas, $("Left"), $("Right")]) {
        const g = el.getContext("2d");
        g.fillStyle = "#0a192d";
        g.fillRect(0, 0, el.width, el.height);
        label(el, t("loading"));
      }
      return;
    }
    const { heading, text } = story();
    $("Title").textContent = playing ? t("normal") : heading;
    const box = result.ref[selected],
      state = result.states[selected];
    $("Target").replaceChildren(
      ...result.ref.map((b, i) => {
        const option = new Option(`${i + 1} / ${result.ref.length}`, String(i));
        option.selected = i === selected;
        label(option, `${i + 1} · ${t("state" + result.states[i])}`);
        return option;
      }),
    );
    $("Size").textContent = playing
      ? t("synthetic")
      : t("bounding", box[2] - box[0], box[3] - box[1]);
    $("Outcome").textContent = playing ? "" : t("state" + state);
    $("Outcome").dataset.state = String(state);
    $("Counts").replaceChildren(
      ...result.totals.slice(0, 4).map((v, j) => {
        const entry = document.createElement("div"),
          num = document.createElement("b"),
          title = document.createElement("span");
        entry.dataset.state = j;
        num.textContent = v;
        title.textContent = t("state" + j);
        entry.append(num, title);
        return entry;
      }),
    );
    for (const v of [0, 1]) {
      const el = $("Status" + v),
        j = result.hits[v][selected],
        parts = detail(v, selected);
      el.textContent = playing ? t(v ? "b" : "a") : parts[0];
      $("Prob" + v).textContent = playing ? "\u00a0" : parts[1];
      el.classList.toggle("yes", !playing && j !== -1);
      label($(v ? "Right" : "Left"), t(v ? "b" : "a") + " · " + el.textContent);
    }
    if (!playing) comparison();
    const threshold = floor(model) / 1e6;
    $("Explain").textContent = playing
      ? t("orient")
      : text +
        (model === 2 && floor(model) <= 250000 ? " " + t("outputFloor") : "");
    label(
      canvas,
      "C" +
        cam(camera) +
        " · " +
        (playing
          ? t("orient")
          : text +
            " · " +
            report.models[model].name +
            " ≥ " +
            threshold +
            " · IoU ≥ 0.50"),
    );
    divider();
  }
  function switchModel(k) {
    endFilm(false);
    stopRun("", false);
    model = k;
    if (record) {
      stored = single(record, model);
      result = stored;
      if (selected < 0 || selected >= result.ref.length) choose();
    }
    render();
    save();
  }
  async function image(meta, token) {
    const buf = await C.fetchBytes(
      "media/warehouse/" + meta.file,
      meta.sha256,
      meta.bytes,
      token,
    );
    const url = URL.createObjectURL(new Blob([buf], { type: "image/webp" }));
    const image = new Image();
    try {
      image.src = url;
      await image.decode();
      H.check(image.naturalWidth === 1920 && image.naturalHeight === 1080);
      const decoder = document.createElement("canvas");
      decoder.width = 1920;
      decoder.height = 1080;
      const g = decoder.getContext("2d", {
        willReadFrequently: true,
        colorSpace: "srgb",
      });
      g.drawImage(image, 0, 0);
      const rgb = H.rgb(g.getImageData(0, 0, 1920, 1080));
      decoder.width = 1;
      return { image, rgb, ok: (await C.sha(rgb)) === meta.rgb };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function message(key) {
    notice = key;
    $("Message").textContent = key ? t(key) : "";
    if (key === "unavailable") {
      const button = document.createElement("button");
      button.textContent = t("reload");
      button.onclick = () => (report ? loadFrame() : location.reload());
      $("Message").append(" ", button);
    }
  }
  async function loadFrame(start = -1) {
    const n = ++loadId;
    endFilm(false);
    stopRun("", false);
    if (signal) signal.abort();
    signal = new AbortController();
    record = null;
    imagePair = null;
    result = null;
    stored = null;
    message("");
    render();
    try {
      const row = report.examples.find(
        (r) => r[0] === camera && r[1] === frame,
      );
      const images = view().anchors.find((a) => a.frame === frame).views;
      H.check(
        row &&
          images.length === 2 &&
          images.every(
            (m, j) =>
              m.file === `c${cam(camera)}-${frame}-${j}.webp` &&
              m.bgr === row[3][j],
          ),
      );
      const downloaded = await Promise.all(
        images.map((m) => image(m, signal.signal)),
      );
      if (n !== loadId) return;
      imagePair = downloaded;
      record = row;
      asset = images;
      stored = single(row, model);
      result = stored;
      choose(start);
      render();
      save();
    } catch (err) {
      if (n === loadId) {
        message("unavailable");
        render();
      }
    }
  }
  function endFilm(refresh = true) {
    filmId++;
    if (activeFilm) activeFilm.abort();
    activeFilm = null;
    waiting = false;
    moving = false;
    cancelAnimationFrame(paintId);
    film.pause();
    if (movieURL) {
      film.removeAttribute("src");
      film.load();
      URL.revokeObjectURL(movieURL);
      movieURL = null;
    }
    if (refresh) render();
  }
  async function play() {
    if (!imagePair || task || waiting || moving) return;
    const n = ++filmId,
      media = view();
    message("");
    waiting = true;
    render();
    activeFilm = new AbortController();
    try {
      const buf = await C.fetchBytes(
        "media/warehouse/" + media.film,
        media.sha256,
        media.bytes,
        activeFilm.signal,
      );
      if (n !== filmId) return;
      movieURL = URL.createObjectURL(new Blob([buf], { type: "video/mp4" }));
      film.muted = true;
      film.src = movieURL;
      await film.play();
      if (n !== filmId) return;
      waiting = false;
      moving = true;
      render();
    } catch (err) {
      if (n === filmId) {
        endFilm();
        message("filmError");
      }
    }
  }
  function stopRun(key, refresh = true) {
    if (task) {
      clearTimeout(task.timer);
      task.worker.terminate();
    }
    task = null;
    progress = key;
    runtimeResult = null;
    result = stored;
    if (refresh) render();
  }
  function infer() {
    if (!imagePair || moving || waiting || task || (model === 3 && !rt)) return;
    if (imagePair.some((r) => !r.ok)) {
      stopRun("mismatch");
      return;
    }
    stopRun("verify");
    try {
      const worker = new Worker("warehouse-worker.js");
      const running = (task = {
        worker,
        timer: setTimeout(() => {
          if (task === running) stopRun("error");
        }, 150000),
      });
      const rgb = imagePair.map((im) => im.rgb.slice());
      displayStatus();
      worker.onmessage = ({ data }) => {
        if (task !== running) return;
        if (data.step) {
          progress = data.step;
          displayStatus();
          return;
        }
        if (data.failed) {
          stopRun(data.failed === "verify" ? "mismatch" : "error");
          return;
        }
        if (!data.result) {
          stopRun("error");
          return;
        }
        stopRun("", false);
        runtimeResult = data.result;
        result = H.compare(record[2], runtimeResult.boxes, floor(model));
        render();
      };
      worker.onerror = (e) => {
        e.preventDefault();
        if (task === running) stopRun("error");
      };
      worker.postMessage(
        {
          model,
          rgb,
          expected: asset.map((pair) =>
            model === 3 ? pair.stretched : pair.padded,
          ),
          preferGPU: $("Device").value === "gpu",
        },
        rgb.map((v) => v.buffer),
      );
    } catch {
      stopRun("error");
    }
  }
  async function init() {
    staticLabels();
    message("loading");
    try {
      report = await C.json("outputs/warehouse-study.json", reportHash);
      H.check(
        report.plan === H.plan &&
          report.examples.length === 6 &&
          report.models.every((m, i) => m.key === H.keys[i]),
      );
      $("Model").replaceChildren(
        ...report.models.map((m, i) => new Option(m.name, String(i))),
      );
      $("Body").hidden = false;
      interaction();
      staticLabels();
      if (report.summary) window.mountWarehouseStudy(report, updateLink);
      await loadFrame(
        params.has("box") && /^\d{1,2}$/.test(params.get("box"))
          ? Number(params.get("box")) - 1
          : -1,
      );
      if (location.hash === "#whStudy")
        $("Study").scrollIntoView({ block: "start" });
    } catch {
      message("unavailable");
    }
  }
  addEventListener("visionlanguage", staticLabels);
  addEventListener("pagehide", () => {
    endFilm(false);
    stopRun("", false);
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) render();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (moving || waiting)) endFilm();
  });
  init();
})();
