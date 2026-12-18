// Saved measurements and on-device inference are separate paths. No camera
// permission, pixels or model requests are needed for the 897-frame recount.
(() => {
  "use strict";
  const C = PlumeCore,
    Z = ZoomCore,
    T = CameraTransfer,
    t = TransferText,
    check = Z.check;
  const studyPlan =
    "7d36a425114f6dcf6375198ec78d4f20ae0392919a41c1aa3fd96787b0dcc4a7";
  const reportPin =
    "8b0cd30c2e6824da878d8a0623cc791768041c452ef0e705234e3ee0097eddf2";
  const examplePin =
    "1c4aeaad6c82064c46d0f506e6d1b321ff514be70c62f98677fa19a95f03acfd";
  const $ = (key) => document.getElementById("tf" + key);
  const lang = () => document.documentElement.lang;
  const node = (key, text) => {
    const el = document.createElement(key);
    if (text != null) el.textContent = String(text);
    return el;
  };
  const pressed = (v, yes) => v.setAttribute("aria-pressed", String(yes));
  const id = (i) => String(i).padStart(2, "0");
  const query = new URL(location.href).searchParams;
  const allowed = (key, opts, init) =>
    opts.includes(query.get(key)) ? query.get(key) : init;
  const parseModel = (k) => Number(query.get(k) === "rf");
  const pick = ["full", "residual", "position", "tap"];
  const params = {
    cam: Math.max(0, T.cams.indexOf(query.get("camera"))),
    model: parseModel("detector"),
    method: allowed("choice", pick, "full"),
    tap: Math.max(0, Z.ids.map((v) => id(v + 1)).indexOf(query.get("region"))),
    refs: query.get("labels") !== "0",
    heat: query.get("motion") === "1",
    plain: query.get("plain") === "1" && query.get("motion") !== "1",
  };
  const s = {
    m: parseModel("studyModel"),
    scope: T.cams.indexOf(query.get("scope")),
    q: Math.max(0, T.cuts.indexOf(Number(query.get("iou")))),
    against: Number(query.get("against") === "position"),
    cam: Math.max(0, T.cams.indexOf(query.get("trace"))),
    time: Math.min(299, Math.max(1, Math.floor(Number(query.get("sec")) || 1))),
  };
  let examples = null,
    photo = null,
    direct = null,
    active = null,
    timeout,
    abort = null,
    version = 0,
    study = null,
    error = null,
    imageError = false,
    feedback = "",
    clockTimer,
    copyTimer,
    ready = false,
    loading = true,
    firstJump = ["#tfStudy", "#tfLine", "#tfPair"].includes(location.hash)
      ? location.hash.slice(3)
      : "";
  const state = () => examples[params.cam];
  const studyOnly = query.get("study") === "1";
  let compareOpen =
    !studyOnly && (query.get("pair") === "1" || location.hash === "#tfPair");
  let together = null,
    phase = 0;
  function href(target = "") {
    const url = new URL("transfer.html", location.href),
      q = url.searchParams;
    q.set("lang", lang());
    if (studyOnly) q.set("study", "1");
    if (!studyOnly) {
      q.set("camera", T.cams[params.cam]);
      if (params.model) q.set("detector", "rf");
      if (params.method !== "full") q.set("choice", params.method);
      if (params.method === "tap") q.set("region", id(params.tap + 1));
      if (!params.refs) q.set("labels", "0");
      if (params.heat) q.set("motion", "1");
      if (params.plain) q.set("plain", "1");
      if (compareOpen) q.set("pair", "1");
      if (target === "tfPair" && photo) {
        q.set("choice", "tap");
        q.set("region", id(selectedState().pos + 1));
      }
    }
    if (s.m) q.set("studyModel", "rf");
    if (s.q) q.set("iou", T.cuts[s.q]);
    if (s.scope >= 0) q.set("scope", T.cams[s.scope]);
    if (s.against) q.set("against", "position");
    if (s.cam) q.set("trace", T.cams[s.cam]);
    if (s.time !== 1) q.set("sec", s.time);
    url.hash =
      target ||
      (location.hash === "#tfPair" && !compareOpen ? "tfTop" : location.hash);
    return url;
  }
  function sync() {
    const text = href();
    text.searchParams.set("study", "1");
    for (const key of [
      "camera",
      "detector",
      "choice",
      "region",
      "plain",
      "labels",
      "motion",
      "pair",
    ])
      text.searchParams.delete(key);
    text.hash = "tfStudy";
    $("Standalone").href = text.href;
    if (studyOnly) {
      const src = new URL(text);
      src.searchParams.delete("study");
      src.hash = "tfTop";
      $("Here").href = src.href;
      $("Return").href = src.href;
    }
    clearTimeout(clockTimer);
    clockTimer = setTimeout(() => {
      const to = href();
      if (location.href !== to.href) {
        try {
          history.replaceState(history.state, "", to);
        } catch {}
      }
    }, 700);
  }
  async function share(event) {
    const button = event.currentTarget;
    const link = href(
      button.id === "tfLinkPair"
        ? "tfPair"
        : button.id === "tfLinkTime"
          ? "tfLine"
          : button.id === "tfLinkStudy" || studyOnly
            ? "tfStudy"
            : "tfTop",
    ).href;
    try {
      await navigator.clipboard.writeText(link);
      clearTimeout(copyTimer);
      for (const x of ["Link", "LinkStudy", "LinkTime", "LinkPair"]) {
        $(x).textContent = t($(x).dataset.tf);
      }
      button.textContent = t("copied");
      copyTimer = setTimeout(
        () => (button.textContent = t(button.dataset.tf)),
        1600,
      );
    } catch {
      window.prompt(t("copy"), link);
    }
  }
  function staticText() {
    document.title = t("title") + " · Aetherion Edge Vision";
    document
      .querySelectorAll("[data-tf]")
      .forEach((el) => (el.textContent = t(el.dataset.tf)));
    document
      .querySelectorAll("[data-tf-label]")
      .forEach((el) => el.setAttribute("aria-label", t(el.dataset.tfLabel)));
    $("How").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/transfer" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md";
    $("Finder").href = "explore.html?lang=" + lang();
    $("Selector").href = "selector.html?lang=" + lang();
    $("Local").href =
      "zoom.html?lang=" +
      lang() +
      "&view=local&input=file&start=learned&model=" +
      params.model;
    $("Status").textContent = t(error ? "blocked" : "ready");
    if (studyOnly) {
      $("Deck").textContent = t("filtered");
      $("Standalone").hidden = true;
      $("Link").textContent = t("copyStudy");
      document.querySelector(".tf-attrib span").textContent = t("sourceNote");
      $("Here").textContent = t("photo");
      $("Here").href = "transfer.html?lang=" + lang();
      $("Return").href = $("Here").href;
    }
    $("Top").querySelector("nav").ariaLabel = t("title");
  }
  function activeChoice(sample) {
    const { method, tap, model } = params;
    return method === "tap"
      ? tap
      : sample.stats[model].choices[T.names.indexOf(method)];
  }
  function selectedState() {
    const item = state(),
      stored = item.stats[params.model],
      record = direct || stored;
    const pos = direct ? direct.chosen : activeChoice(item);
    const scores = direct?.ranking?.scores || stored.scores;
    const order = Z.ids.slice().sort((a, b) => {
      if (scores[b] !== scores[a]) return scores[b] - scores[a];
      const dist = (i) =>
        (Z.tiles[i][0] - 720) ** 2 + (Z.tiles[i][1] - 300) ** 2;
      return dist(a) - dist(b) || a - b;
    });
    const counts = Z.run(item.e.references, record.views, pos, params.model);
    return { item, pos, order, counts };
  }
  const ink = { whole: "#79bcff", extra: "#66ffda", missing: "#ffc36b" };
  function draw({ pos, item, counts }) {
    const [x, y] = Z.tiles[pos];
    const { e } = item;
    function region(canvas, zoom, result = counts) {
      const ctx = canvas.getContext("2d"),
        scale = zoom ? 2 : 1;
      const W = zoom ? 480 : 1920,
        H = zoom ? 480 : 1080,
        ox = zoom ? x : 0,
        oy = zoom ? y : 0;
      ctx.save();
      ctx.scale(scale, scale);
      ctx.translate(-ox, -oy);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(photo.source, 0, 0);
      if (params.heat) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const k = ctx.createImageData(320, 180);
        for (let i = 0; i < item.data.length; i++) {
          const a = item.data[i] / 63;
          k.data[i * 4] = 255;
          k.data[i * 4 + 1] = Math.round(230 - 150 * a);
          k.data[i * 4 + 2] = 42;
          k.data[i * 4 + 3] = Math.round(Math.sqrt(a) * 225);
        }
        const glow = document.createElement("canvas");
        glow.width = 320;
        glow.height = 180;
        glow.getContext("2d").putImageData(k, 0, 0);
        ctx.drawImage(glow, 0, 0, 1920, 1080);
        ctx.restore();
      }
      if (!zoom && !params.plain) {
        ctx.fillStyle = params.plain ? "rgba(4,18,35,0)" : "rgba(4,18,35,.24)";
        ctx.beginPath();
        ctx.rect(0, 0, 1920, 1080);
        ctx.rect(x, y, 480, 480);
        ctx.fill("evenodd");
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(127,255,219,.9)";
        ctx.strokeRect(x + 2, y + 2, 476, 476);
        ctx.lineWidth = 8;
        ctx.beginPath();
        for (const ix of [0, 1])
          for (const iy of [0, 1]) {
            const l = x + (ix ? 476 : 4),
              u = y + (iy ? 476 : 4);
            ctx.moveTo(l + (ix ? -33 : 33), u);
            ctx.lineTo(l, u);
            ctx.lineTo(l, u + (iy ? -33 : 33));
          }
        ctx.stroke();
        const badgeX = Math.min(1840, x + 413),
          badgeY = y < 540 ? y + 424 : y + 12;
        ctx.fillStyle = "#91ffdf";
        ctx.fillRect(badgeX, badgeY, 55, 43);
        ctx.fillStyle = "#06262b";
        ctx.font = "750 29px ui-sans-serif,system-ui";
        ctx.textAlign = "center";
        ctx.fillText(id(pos + 1), badgeX + 27, badgeY + 32);
      }
      const edge = (b, cls) => {
        const [u, v, r, h] = b;
        if (r <= ox || h <= oy || u >= ox + W || v >= oy + H) return;
        const line = zoom ? 2.1 : 3.9;
        ctx.save();
        if (cls === "missing") ctx.setLineDash(zoom ? [5, 3] : [9, 6]);
        ctx.strokeStyle = "#031729da";
        ctx.lineWidth = line * 1.95;
        ctx.strokeRect(u, v, r - u, h - v);
        ctx.strokeStyle = ink[cls];
        ctx.lineWidth = line;
        ctx.strokeRect(u, v, r - u, h - v);
        ctx.restore();
      };
      if (!params.plain) {
        if (params.refs)
          e.references.forEach((b, j) => {
            if (result.hits[j] === -1) edge(b, "missing");
          });
        for (const p of result.kept) {
          edge(
            p.b.slice(0, 4).map((v) => v / 1000),
            p.t === Z.FULL ? "whole" : "extra",
          );
        }
      }
      ctx.restore();
    }
    const before =
      t("whole") + " · " + counts.before + " / " + e.references.length;
    const after = t("detail", id(pos + 1));
    $("WideLabel").textContent = before;
    $("CloseLabel").textContent = after;
    const alt = t(
      "picked",
      counts.before,
      e.references.length,
      id(pos + 1),
      counts.after,
    );
    $("Full").setAttribute("aria-label", e.camera + " · " + alt);
    $("Tile").setAttribute("aria-label", after + " · " + alt);
    region($("Full"), false);
    region($("Tile"), true);
    if (compareOpen) {
      const rows = [0, 1].map((m) => {
        const source = together ? together[m] : item.stats[m];
        const summary = Z.run(e.references, source.views, pos, m);
        const text = t(
          "pairNumbers",
          summary.before,
          summary.after,
          e.references.length,
        );
        $("Exec" + m).textContent = together ? source.engine : "";
        $("PairStats" + m).textContent = text;
        $("Pair" + m).setAttribute(
          "aria-label",
          (m ? "RF-DETR Seg Nano" : "YOLO26s") + " · " + after + " · " + text,
        );
        region($("Pair" + m), true, summary);
        return summary;
      });
      $("PairTitle").textContent =
        e.camera + " · " + t("time", e.second) + " · " + after;
      $("PairLegend").replaceChildren(
        ...Array.from($("Legend").children, (el) => el.cloneNode(true)),
      );
      $("PairOrigin").textContent = t(together ? "live" : "stored");
      $("PairOrigin").toggleAttribute("data-live", !!together);
      $("PairReset").hidden = !together;
      $("PairStatus").textContent = phase
        ? t("pairStep", phase, t(feedback))
        : feedback === "failed"
          ? t("failed")
          : "";
      const groups = [0, 0, 0, 0];
      e.references.forEach(
        (_, j) =>
          groups[
            Number(rows[0].hits[j] < 0) * 2 + Number(rows[1].hits[j] < 0)
          ]++,
      );
      $("PairCounts").replaceChildren(
        ...["both", "yoloOnly", "rfOnly", "neither"].map((key, j) => {
          const v = node("div");
          v.append(node("span", t(key)), node("b", groups[j]));
          return v;
        }),
      );
    }
    if ($("Lens").open) {
      $("Large").getContext("2d").drawImage($("Tile"), 0, 0);
      $("Large").setAttribute("aria-label", after + " · " + alt);
      $("LensTitle").textContent = item.e.camera + " · " + after;
      $("ZoomOrigin").textContent =
        t(direct ? "live" : "stored") + (direct ? " · " + direct.engine : "");
      $("ZoomCount").textContent = alt;
      pressed($("Raw"), params.plain);
      Z.ids.forEach((j) => pressed($("LensTile" + j), pos === j));
    }
  }
  function paint() {
    const unavailable = !photo;
    $("Run").disabled = unavailable || !!phase;
    $("RunPair").disabled = unavailable || (!!active && !phase);
    $("OpenPair").disabled = unavailable;
    $("OpenPair").setAttribute("aria-expanded", String(compareOpen));
    $("Pair").hidden = !compareOpen || unavailable;
    $("RunPair").textContent = t(phase ? "stop" : "runPair");
    pressed($("PairPlain"), params.plain);
    $("Inspect").disabled = $("InspectBelow").disabled = unavailable;
    $("Photo").setAttribute("aria-busy", String(unavailable && !imageError));
    $("Run").textContent = t(active && !phase ? "stop" : "run");
    $("Device").disabled = !!active;
    $("Model").value = params.model;
    for (const [k, key] of [
      ["Plain", "plain"],
      ["Refs", "refs"],
      ["Heat", "heat"],
    ])
      pressed($(k), params[key]);
    $("Reset").hidden = !direct;
    $("Refs").disabled = params.plain;
    $("Loading").hidden = !unavailable;
    $("Loading").textContent = t(imageError ? "noImage" : "waiting");
    T.cams.forEach((cam, i) => {
      const btn = $("CamTab" + i);
      btn.textContent = t("site" + i) + " · " + cam;
      pressed(btn, params.cam === i);
    });
    $("Origin").textContent = t(direct ? "live" : "stored");
    $("Origin").toggleAttribute("data-live", !!direct);
    $("Backend").textContent = direct
      ? direct.engine + " · " + Math.round(direct.wall) + " ms"
      : feedback
        ? t(feedback)
        : "";
    $("Clock").textContent =
      state().e.camera + " · " + t("time", state().e.second);
    $("Legend").replaceChildren(
      ...[
        ["whole", "first"],
        ["extra", "plus"],
        ["missing", "missing"],
      ]
        .filter(([k]) => !params.plain && (k !== "missing" || params.refs))
        .map(([k, v]) => {
          const tag = node("span"),
            dot = node("i");
          dot.className = k;
          tag.append(dot, t(v));
          return tag;
        }),
    );
    $("Link").disabled = false;
    const view = selectedState(),
      { pos, item, order, counts } = view,
      n = item.e.references.length;
    if (photo) draw(view);
    else {
      for (const name of ["Full", "Tile", "Large", "Pair0", "Pair1"]) {
        const el = $(name);
        el.getContext("2d").clearRect(0, 0, el.width, el.height);
        el.removeAttribute("aria-label");
      }
      $("WideLabel").textContent = "";
      $("CloseLabel").textContent = "";
    }
    $("Pos").textContent = t("region", id(pos + 1), order.indexOf(pos) + 1);
    for (const j of Z.ids) {
      const cell = $("Tile" + j);
      const rank = order.indexOf(j);
      // Leave a contrast gap between cells with light and dark numerals.
      const power = rank < 8 ? 94 - 6 * rank : 44 - 6 * (rank - 8);
      cell.style.setProperty("--amp", power + "%");
      cell.toggleAttribute("data-dark", power > 50);
      cell.title = t("region", id(j + 1), rank + 1);
      cell.ariaLabel = cell.title;
      pressed(cell, j === pos);
    }
    for (const k of pick) {
      const btn = $("Choice" + k);
      const tile =
        k === "tap"
          ? params.tap
          : k === "full"
            ? order[0]
            : k === "residual" && direct
              ? Z.choose(direct.residual)
              : item.stats[params.model].choices[T.names.indexOf(k)];
      btn.replaceChildren(
        node("b", t(k)),
        node("span", id((params.method === k ? pos : tile) + 1)),
      );
      pressed(btn, k === params.method);
    }
    const metric = (title, value, cls = "") => {
      const row = node("div"),
        num = node("b", value);
      num.className = cls;
      row.append(node("span", t(title)), num);
      return row;
    };
    $("Counts").replaceChildren(
      metric("first", counts.before + " / " + n),
      metric("added", "+" + (counts.after - counts.before), "tf-up"),
      metric("matched", counts.after + " / " + n),
      metric("remaining", counts.unmatched),
    );
    const reason =
      "why" + params.method.charAt(0).toUpperCase() + params.method.slice(1);
    $("Rule").textContent =
      t("picked", counts.before, n, id(pos + 1), counts.after) +
      " " +
      t(reason);
  }
  function cancel() {
    clearTimeout(timeout);
    if (active) active.terminate();
    active = null;
    direct = null;
    phase = 0;
    together = null;
    feedback = "";
  }
  async function selectCamera(i) {
    cancel();
    abort?.abort();
    const key = ++version;
    abort = new AbortController();
    photo = null;
    imageError = false;
    params.cam = i;
    paint();
    sync();
    try {
      const image = await TransferExamples.read(state().e, abort.signal);
      if (key !== version) return;
      photo = image;
    } catch {
      if (key !== version) return;
      imageError = true;
    }
    paint();
  }
  function change(patch) {
    cancel();
    Object.assign(params, patch);
    staticText();
    paint();
    sync();
  }
  function run(compare = false) {
    if (!photo) return;
    if (active) {
      cancel();
      paint();
      return;
    }
    if (compare) {
      params.tap = selectedState().pos;
      params.method = "tap";
      sync();
    }
    cancel();
    const queue = compare ? [0, 1] : [params.model];
    const completed = [];
    function next() {
      const fail = () => {
        cancel();
        feedback = "failed";
        paint();
      };
      try {
        const entry = state();
        const m = queue[completed.length],
          method = params.method;
        phase = compare ? completed.length + 1 : 0;
        const expected = entry.e.methods[m].expected;
        const policy =
          method === "full"
            ? "learned"
            : method === "residual"
              ? "residual"
              : "manual";
        const worker = new Worker("zoom-worker.js");
        active = worker;
        const tile = activeChoice(entry);
        const rgb = photo.rgb.slice(),
          activityGrid = entry.data.slice();
        feedback = "loading";
        paint();
        timeout = setTimeout(() => {
          if (active === worker) fail();
        }, 180000);
        worker.onmessage = ({ data }) => {
          if (worker !== active) return;
          if (data.failed) return fail();
          if (data.stage) {
            if (data.stage === "fallback") feedback = "fallback";
            else if (data.stage === "crop" || data.stage === "full")
              feedback = data.stage === "crop" ? "cropPass" : "wholePass";
            const msg = phase ? t("pairStep", phase, t(feedback)) : t(feedback);
            $("Backend").textContent = msg;
            if (phase) $("PairStatus").textContent = msg;
            return;
          }
          try {
            const out = data.result;
            check(
              out &&
                out.views.length === 16 &&
                (out.engine === "WASM" || out.engine === "WebGPU + WASM"),
            );
            check(
              out.views.filter(Boolean).length === 2 &&
                out.views[0] &&
                out.views[out.chosen + 1] &&
                Z.ids.includes(out.chosen),
            );
            const r = Z.totals(
              Z.remaining(entry.data, out.views[0].boxes, Z.limits[m]),
            );
            check(
              T.same(out.motion, entry.e.motion) && T.same(out.residual, r),
            );
            const ranking = ZoomRoute.route(
              out.motion,
              r,
              out.views[0].boxes,
              m,
              fit[m],
            );
            if (method === "full")
              check(
                out.chosen === ranking.choice && T.same(out.ranking, ranking),
              );
            else
              check(
                out.chosen === (method === "residual" ? Z.choose(r) : tile),
              );
            completed.push({ ...out, ranking });
            cancel();
            if (completed.length < queue.length) {
              next();
              return;
            }
            if (compare) together = completed;
            direct = completed[queue.indexOf(params.model)];
            paint();
          } catch {
            fail();
          }
        };
        worker.onerror = () => {
          if (active === worker) fail();
        };
        worker.postMessage(
          {
            m,
            rgb,
            prior: null,
            activityGrid,
            expected,
            policy,
            tile,
            preferGPU: $("Device").value === "auto",
          },
          [rgb.buffer, activityGrid.buffer],
        );
      } catch {
        fail();
      }
    }
    next();
  }
  function showPair(visible) {
    compareOpen = visible;
    if (!visible && phase) cancel();
    paint();
    const anchor = visible ? "Pair" : "OpenPair";
    $(visible ? "RunPair" : "OpenPair").focus({ preventScroll: true });
    $(anchor).scrollIntoView({
      block: visible ? "start" : "center",
      behavior: "instant",
    });
    const target = href(visible ? "tfPair" : "tfTop");
    try {
      history.replaceState(history.state, "", target);
    } catch {}
    sync();
  }
  function install() {
    const add = (key, where, text, on) => {
      const button = node("button", text);
      button.id = "tf" + key;
      button.type = "button";
      button.onclick = on;
      $(where).append(button);
    };
    T.cams.forEach((_, j) =>
      add("CamTab" + j, "Cams", "", () => selectCamera(j)),
    );
    Z.ids.forEach((j) =>
      add("Tile" + j, "Grid", id(j + 1), () =>
        change({ method: "tap", tap: j }),
      ),
    );
    pick.forEach((key) =>
      add("Choice" + key, "Methods", "", () => change({ method: key })),
    );
    $("Model").onchange = (ev) => change({ model: +ev.target.value });
    $("Device").onchange = () => change({});
    $("Reset").onclick = () => change({});
    $("Plain").onclick = () => {
      params.plain = !params.plain;
      if (params.plain) params.heat = false;
      paint();
      sync();
    };
    $("Heat").onclick = () => {
      params.heat = !params.heat;
      if (params.heat) params.plain = false;
      paint();
      sync();
    };
    $("Refs").onclick = () => {
      params.refs = !params.refs;
      paint();
      sync();
    };
    $("Run").onclick = () => run(false);
    $("RunPair").onclick = () => run(true);
    $("PairReset").onclick = () => change({});
    $("PairPlain").onclick = () => $("Plain").click();
    $("OpenPair").onclick = () => showPair(true);
    $("ClosePair").onclick = () => showPair(false);
    $("InspectBelow").onclick =
      $("Tile").onclick =
      $("Inspect").onclick =
        () => {
          if (!photo || $("Lens").open) return;
          $("Lens").showModal();
          $("Lens").scrollTop = 0;
          paint();
        };
    $("Dismiss").onclick = () => $("Lens").close();
    $("Raw").onclick = () => $("Plain").click();
    const lensMove = (step) => {
      if (photo)
        change({ method: "tap", tap: (selectedState().pos + step + 15) % 15 });
    };
    $("Lens").addEventListener("keydown", (event) => {
      const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -5, ArrowDown: 5 };
      if (Object.hasOwn(moves, event.key)) {
        event.preventDefault();
        lensMove(moves[event.key]);
      }
    });
    $("PairPrev").onclick = $("Left").onclick = () => lensMove(-1);
    $("PairNext").onclick = $("Right").onclick = () => lensMove(1);
    Z.ids.forEach((j) =>
      add("LensTile" + j, "Tiles", id(j + 1), () =>
        change({ method: "tap", tap: j }),
      ),
    );
    $("Full").onclick = (ev) => {
      if (!photo) return;
      const r = $("Full").getBoundingClientRect();
      const u = ((ev.clientX - r.left) / r.width) * 1920,
        v = ((ev.clientY - r.top) / r.height) * 1080;
      const dist = ([x, y]) => (u - x - 240) ** 2 + (v - y - 240) ** 2;
      const target = Z.tiles.reduce(
        (best, p, k) => (dist(p) < dist(Z.tiles[best]) ? k : best),
        0,
      );
      change({ method: "tap", tap: target });
    };
  }
  let fit = null;
  async function boot() {
    staticText();
    $("Link").onclick =
      $("LinkStudy").onclick =
      $("LinkTime").onclick =
      $("LinkPair").onclick =
        share;
    try {
      const report = await C.json("outputs/zoom-transfer.json", reportPin);
      check(report.plan === studyPlan);
      const data = await C.json(
        "outputs/zoom-transfer-seconds.json",
        report.secondsSHA256,
      );
      const result = await T.verify(data, report);
      study = TransferStudy.create(data, report, result, s, sync);
      $("Stage").hidden = studyOnly;
      if (studyOnly) $("Footer").append(document.querySelector(".tf-attrib"));
      if (!studyOnly) {
        const [gallery, file] = await Promise.all([
          C.json("outputs/zoom-transfer-examples.json", examplePin),
          C.json("outputs/zoom-weights.json", ZoomRoute.weightsHash),
        ]);
        fit = ZoomRoute.checkRefit(file);
        examples = TransferExamples.verify(gallery, report, data, fit);
        install();
      }
      ready = true;
      $("Workspace").hidden = false;
      $("Status").hidden = true;
      $("Link").disabled = false;
      if (!studyOnly) await selectCamera(params.cam);
      sync();
      $("Workspace").dataset.ready = "yes";
      if (firstJump)
        requestAnimationFrame(() => {
          if (firstJump)
            $(firstJump).scrollIntoView({
              block: "start",
              behavior: "instant",
            });
        });
    } catch {
      error = true;
      ready = false;
      $("Workspace").hidden = true;
      $("Status").hidden = false;
      $("Status").textContent = t("blocked");
    } finally {
      loading = false;
    }
  }
  for (const ev of ["wheel", "touchstart", "pointerdown", "keydown"])
    addEventListener(
      ev,
      () => {
        firstJump = false;
      },
      { once: true, passive: true, capture: true },
    );
  addEventListener("visionlanguage", () => {
    staticText();
    if (ready) {
      study();
      if (!studyOnly) paint();
      sync();
    }
  });
  addEventListener("pagehide", () => {
    cancel();
    abort?.abort();
    version++;
    clearTimeout(clockTimer);
    clearTimeout(copyTimer);
  });
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    if (!ready || loading) {
      location.reload();
      return;
    }
    if (!studyOnly) {
      if (!photo) selectCamera(params.cam);
      else paint();
    }
  });
  boot();
})();
