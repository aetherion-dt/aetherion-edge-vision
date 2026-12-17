// Trilingual controls. All video information shown here is from the current run.
((root) => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const R = root.CameraReview,
    G = root.CameraGeometry,
    D = root.CameraDraw;
  const labels = root.cameraWords;
  const paths = {
    pose: "M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M4 7l8 3 8-3M12 10v4l-6 7m6-7 6 7",
    ppe: "M3 16v-2a9 9 0 0 1 6-8m6 0a9 9 0 0 1 6 8v2M9 12V4h6v8M2 16h20v3H2z",
    person:
      "M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M17 4q6 4 0 7m2 3q3 1 3 6",
    vehicle:
      "M3 11h18l-3-6H6zM3 11l-1 3v4h20v-4l-1-3M5 15h2m10 0h2M5 19v2m14-2v2",
    fire: "M12 2q6 6 2 11 3-1 4-5 4 5 1 10a8 8 0 0 1-14-7q0 3 3 3Q6 9 12 2Z",
    smoke: "M3 18h18M7 14q-4-3 0-6t0-5M12 14q-4-3 0-6t0-5M17 14q-4-3 0-6t0-5",
    play: "M7 4l13 8-13 8Z",
    pause: "M8 5v14m8-14v14",
    end: "M5 5h14v14H5Z",
    previous: "M5 5v14M19 5 8 12l11 7Z",
    next: "M19 5v14M5 5l11 7-11 7Z",
    drag: "m8 7-5 5 5 5m8-10 5 5-5 5",
    file: "M2 7V5h7l3 3h10v11H2zM8 14h8m-4-3v6",
    camera: "M2 6h13v12H2zM15 10l7-4v12l-7-4",
    target: "M19 12a7 7 0 1 1-14 0a7 7 0 1 1 14 0M12 2v5m0 10v5M2 12h5m10 0h5",
    help: "M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1",
    plot: "M3 4v16h18M6 14l4-5 4 3 6-7",
    shield: "M12 2l8 4v6q0 6-8 10-8-4-8-10V6zM8 12l3 3 5-6",
    link: "m9 15 6-6M7 10l-3 3a5 5 0 1 0 7 7l3-3M17 14l3-3a5 5 0 1 0-7-7l-3 3",
    focus:
      "M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
    restart: "M3 5v6h6M4 10a8 8 0 1 1 1 7",
  };
  const lang = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const index = () => ["en", "ko", "ja"].indexOf(lang());
  const word = (key, args = {}) =>
    (labels[key]?.[index()] || key).replace(/\{(\w+)\}/g, (_, k) =>
      String(args[k] ?? ""),
    );
  const make = (name, s, cls) => {
    const a = document.createElement(name);
    if (s !== undefined) a.textContent = s;
    if (cls) a.className = cls;
    return a;
  };
  function icon(el, name) {
    if (el.querySelector("svg")?.dataset.name === name) return;
    el.querySelector("svg")?.remove();
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg"),
      path = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.dataset.name = name;
    path.setAttribute("d", paths[name]);
    svg.append(path);
    el.prepend(svg);
  }
  function text(id, value) {
    if ($(id).textContent !== value) $(id).textContent = value;
  }
  const show = (id, on) => {
    $(id).hidden = !on;
  };
  function label(el, caption) {
    if (el.getAttribute("aria-label") !== caption)
      el.setAttribute("aria-label", caption);
    if (el.tagName === "BUTTON") el.title = caption;
  }
  const press = (el, on) => el.setAttribute("aria-pressed", String(on));
  const short = (n) => n.toFixed(2);
  const clip = (k) => root.cameraClips.find((c) => c.key === k);
  const time = (n) =>
    n >= 60
      ? Math.floor(n / 60) + ":" + short(n % 60).padStart(5, "0")
      : short(n);
  function build(s, v) {
    const selected = () => clip(s.clip);
    const isCamera = () => v.input === "camera";
    const isSample = () => v.input === "sample";
    const snapshot = () => v.last?.shot || v.poster;
    function populate() {
      const family = R.family(s.model);
      $("mode").replaceChildren(
        ...R.options.map(
          (k) => new Option(word(R.family(k)) + " · " + R.models[k], k),
        ),
      );
      $("mode").value = s.model;
      const examples = root.cameraClips.filter((clip) =>
        clip.tasks.includes(family),
      );
      $("example").replaceChildren(
        ...examples.map((c) => new Option(c.title[index()], c.key)),
      );
      $("example").value = s.clip;
    }
    function localize() {
      const tasks = Object.keys(R.families);
      if (!$("tasks").childElementCount) {
        for (const task of tasks) {
          const button = make("button");
          button.dataset.task = task;
          button.dataset.icon = task;
          const title = make("span");
          title.dataset.c = task;
          button.append(title);
          $("tasks").append(button);
        }
      }
      for (const a of $("camReady").querySelectorAll("[data-c]"))
        a.textContent = word(a.dataset.c);
      for (const a of $("camReady").querySelectorAll("[data-icon]"))
        icon(a, a.dataset.icon);
      for (const a of $("camReady").querySelectorAll("[data-label]"))
        label(a, word(a.dataset.label));
      document.title = word("title") + " · Aetherion Edge Vision";
      $("camSources").href =
        "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/media/SOURCES" +
        (index() ? "." + lang() : "") +
        ".md";
      $("camTorso").href = "browser.html?study=torso&lang=" + lang();
      $("camStudy").href = "browser.html?study=crop&lang=" + lang();
      populate();
      form();
      present();
    }
    function form() {
      const group = R.family(s.model),
        family = R.families[group],
        c = selected(),
        sample = isSample();
      for (const a of $("tasks").children) press(a, a.dataset.task === group);
      for (const a of $("paint").children) {
        press(a, a.dataset.paint === s.paint);
        a.hidden = a.dataset.paint === "skeleton" && !R.locality(s);
      }
      for (const a of $("region").children) {
        press(a, Number(a.dataset.zoom) === s.zoom);
        a.disabled = s.grid !== "full";
      }
      $("mode").value = s.model;
      $("example").value = s.clip;
      $("engine").value = s.engine;
      $("pace").value = s.fixed && !isCamera() ? "five" : "live";
      $("pace").disabled = isCamera();
      $("pair").checked = s.pair;
      $("motion").checked = s.motion;
      $("zoom").checked = s.grid !== "full";
      $("layout").value = s.grid === "full" ? v.layout : s.grid;
      show("zoomOption", R.canGrid(s));
      show("tileSetting", s.grid !== "full");
      show("tileNote", s.grid !== "full");
      show("pairOption", !!family.pair);
      show("motionOption", R.canProbe(s));
      show("modelChoice", !s.pair);
      show("pairNames", s.pair);
      show("inspectLine", R.canProbe(s));
      $("pairNames").replaceChildren(
        ...(s.pair
          ? R.keys(s).map((k, i) => {
              const a = make("span", R.models[k]);
              a.prepend(make("b", i ? "B" : "A", i ? "markB" : "markA"));
              return a;
            })
          : []),
      );
      text(
        "modeHint",
        word(group === "pose" && !R.canProbe(s) ? "soloHint" : group + "Hint"),
      );
      text(
        "paceHint",
        word(s.fixed && !isCamera() ? "fixedHint" : "liveHint") +
          (s.engine === "webgpu" ? " " + word("warnGPU") : ""),
      );
      const extra =
        c.key === "paired"
          ? "synthetic"
          : ["fall", "forward", "backward", "pickup", "seated", "ppe"].includes(
                c.key,
              )
            ? "staged"
            : ["fire", "smoke"].includes(group) &&
                [
                  "works",
                  "hall",
                  "crowd",
                  "night",
                  "parking",
                  "helmet",
                ].includes(c.key)
              ? "negative"
              : [
                    "slab",
                    "bridge",
                    "railcrew",
                    "works",
                    "passage",
                    "docks",
                    "aerial",
                  ].includes(c.key)
                ? "uncertain"
                : null;
      show("sourceNotice", !sample || !!extra);
      text(
        "sourceNotice",
        sample ? (extra ? word(extra) : "") : word("privateNote"),
      );
      text(
        "context",
        sample
          ? c.credit +
              " · " +
              word("clipInfo") +
              " · " +
              short(c.ms / 1000) +
              " s"
          : word("privacyShort"),
      );
      text(
        "sourceName",
        sample ? c.title[index()] : word(isCamera() ? "camName" : "localName"),
      );
      $("mapPick").disabled = s.grid !== "full" || !snapshot();
      $("resetMap").disabled = s.grid !== "full" || !snapshot();
      $("share").disabled = !sample;
      $("sample").querySelector("span").textContent = word(
        v.session && sample
          ? "rerun"
          : s.inspect
            ? "checkAt"
            : s.at
              ? "goAt"
              : "run",
        { s: short(s.at) },
      );
      const canTest = !!v.last && !v.phase && R.canProbe(s);
      $("inspect").disabled = !canTest;
      $("stop").disabled = !(v.session || v.poster || v.preview);
      for (const id of ["openFile", "camera"])
        $(id).classList.toggle(
          "chosenSource",
          v.input === (id === "camera" ? "camera" : "file"),
        );
    }

    function render() {
      const shot = snapshot(),
        result = v.last?.result;
      const view =
        v.last?.view ||
        (shot ? G.region(shot.width, shot.height, s.zoom, s.cx, s.cy) : null);
      const pair = !!(s.pair && result && s.paint !== "raw");
      const split = pair && v.side === "split";
      const both = pair && v.side === "both";
      const layout = both
        ? $("surface").clientWidth >= 680
          ? "across"
          : "stack"
        : "single";
      if ($("surface").dataset.panels !== layout)
        $("surface").dataset.panels = layout;
      for (const a of $("paint").children) {
        const caption = word(
          ($("surface").clientWidth < 415 ? "small" : "") + a.dataset.paint,
        );
        if (a.textContent !== caption) a.textContent = caption;
        label(a, word(a.dataset.paint));
      }
      if (split || both) {
        text("labelA", "A · " + R.models[R.keys(s)[0]]);
        text("labelB", "B · " + R.models[R.keys(s)[1]]);
      }
      show("modelView", pair);
      show("camCompare", split || both);
      show("divider", split);
      show("seam", split);
      for (const a of $("modelView").children)
        press(a, a.dataset.camera === v.side);
      $("divider").value = String(v.divider);
      $("seam").style.left = v.divider + "%";
      const corner =
        s.paint === "raw" && result
          ? "raw"
          : v.preview && shot && s.paint !== "skeleton"
            ? "pending"
            : pair && !split && !both
              ? v.side.toUpperCase()
              : null;
      show("viewLabel", !!corner);
      text(
        "viewLabel",
        corner
          ? pair && !split
            ? corner + " · " + R.models[R.keys(s)[v.side === "a" ? 0 : 1]]
            : word(corner)
          : "",
      );
      show("ratioTag", !!shot && s.zoom > 1);
      if (shot) text("ratioTag", s.zoom + "×");
      D.render(
        $("screen"),
        shot,
        view,
        result,
        s,
        word,
        v.side,
        v.divider,
        layout,
      );
      D.overview($("mini"), shot, view, s.paint === "skeleton", s.grid);
      text(
        "regionHint",
        word(
          s.grid !== "full"
            ? "mapTipGrid"
            : s.zoom > 1
              ? "mapTipZoom"
              : "mapTip",
        ) + (view ? " " + word("size", { w: view[2], h: view[3] }) : ""),
      );
      $("mapPick").disabled = $("resetMap").disabled =
        s.grid !== "full" || !shot;
    }
    function ticks() {
      const runnable = !!v.last && !v.phase;
      const seekable = runnable && !isCamera();
      $("pause").disabled = !runnable;
      $("backStep").disabled =
        $("nextStep").disabled =
        $("playhead").disabled =
          !seekable;
      const t = v.last?.t ?? (isSample() ? s.at : 0),
        max = v.duration || selected().ms / 1000;
      $("playhead").max = String(max);
      if (!v.scrub) {
        $("playhead").value = String(t);
        $("playhead").style.setProperty(
          "--done",
          R.clamp((t / max) * 100, 0, 100) + "%",
        );
        text(
          "timecode",
          isCamera()
            ? time(t) + " s"
            : (v.preview && !s.at ? "—" : time(t)) + " / " + time(max),
        );
      }
      icon($("pause"), v.ended ? "restart" : v.playing ? "pause" : "play");
      label(
        $("pause"),
        word(v.ended ? "restart" : v.playing ? "pause" : "resume"),
      );
      $("inspect").disabled = !runnable || !R.canProbe(s);
    }
    function state() {
      const error = v.error && v.error !== "sleep";
      const status = v.phase
        ? "loading"
        : error
          ? "error"
          : v.last?.result.review
            ? "inspectState"
            : v.ended
              ? "finish"
              : v.playing
                ? "running"
                : v.last
                  ? "still"
                  : v.preview
                    ? "preview"
                    : "idle";
      $("signal").dataset.state = status;
      text("signal", word(status));
      text(
        "engineBadge",
        v.engine ? (v.engine === "wasm" ? "WASM" : "WebGPU + WASM") : "ONNX",
      );
      const reason =
        v.error ||
        v.phase ||
        (v.notice === "pauseNote" && isCamera() ? "camPaused" : v.notice) ||
        "idleHint";
      const fallback =
        v.engine === "wasm" && s.engine === "webgpu"
          ? " " + word("fallback")
          : "";
      const detail = word(reason, {
        name: R.models[R.keys(s)[v.phaseIndex] || s.model],
      });
      text("state", detail + fallback);
      $("state").classList.toggle("error", !!error);
      const noPreview = v.preview && s.paint === "skeleton";
      show("camShade", !!v.phase || !snapshot() || noPreview);
      show("spinner", !!v.phase || (!snapshot() && v.preview));
      text(
        "shadeText",
        v.phase || v.error
          ? detail
          : noPreview
            ? word("idlePose")
            : v.preview
              ? word("preview")
              : word("cleared"),
      );
      $("surface").setAttribute("aria-busy", String(!!v.phase));
      $("stop").disabled = !(v.session || v.poster || v.preview);
      ticks();
    }
    function reading(name, value, accent = "") {
      const group = make("div", undefined, accent);
      group.append(make("b", value), make("span", word(name)));
      return group;
    }
    function chart() {
      const history = v.markers.slice(-40);
      show("historyCard", history.length > 0);
      const a = $("observation");
      if (!history.length) {
        a.replaceChildren();
        return;
      }
      const n = history[0].counts.length;
      const max = Math.max(
        1,
        ...history.flatMap((m) => m.counts.map((c) => c.n)),
      );
      const bars = [];
      for (let i = 0; i < n; i++) {
        const row = make("div", undefined, i ? "obsB" : "obsA");
        if (n === 2) row.append(make("b", i ? "B" : "A"));
        const strip = make("div");
        for (let j = 0; j < 40; j++) {
          const m = history[j - 40 + history.length];
          const cell = make("i");
          if (m) {
            const c = m.counts[i];
            cell.className = c.signal
              ? "hit"
              : c.hold
                ? "hold"
                : c.n
                  ? "present"
                  : "blank";
            cell.style.setProperty(
              "--h",
              Math.max(2, Math.round((100 * c.n) / max)) + "%",
            );
            cell.title = time(m.at) + " s · " + c.n;
          }
          strip.append(cell);
        }
        row.append(strip);
        bars.push(row);
      }
      a.replaceChildren(...bars);
      const movement = R.locality(s),
        r = v.last?.result;
      const hint = r?.review
        ? "reviewHistory"
        : movement
          ? "poseTimeline"
          : ["fire", "smoke", "ppe"].includes(R.family(s.model))
            ? "warnTimeline"
            : "simpleTimeline";
      text("historyCaption", word(hint));
      if (!r || r.dt === null) text("gapText", "—");
      else
        text(
          "gapText",
          word(movement && r.dt > 0.55 ? "gapReset" : "gap", {
            ms: Math.round(r.dt * 1000),
          }),
        );
    }
    function board() {
      const rows = R.keys(s),
        group = R.family(s.model),
        data = v.last?.result;
      const score = $("score");
      score.classList.toggle("takeTwo", s.pair);
      const out = [];
      for (let i = 0; i < rows.length; i++) {
        const key = rows[i],
          result = data?.rows[i];
        const box = make(
          "div",
          undefined,
          "modelReport " + (i ? "reportB" : "reportA"),
        );
        const head = make("div", undefined, "reportTitle");
        const name = make("strong", R.models[key]);
        if (s.pair)
          name.prepend(make("b", i ? "B" : "A", i ? "markB" : "markA"));
        const calls = data?.calls || 0;
        head.append(
          name,
          make(
            "span",
            result
              ? (calls > 1 ? word("calls", { n: calls }) + " · " : "") +
                  Math.round(result.ms) +
                  " ms"
              : "—",
          ),
        );
        box.append(head);
        const row = make("div", undefined, "reportNumbers");
        const items = [];
        const value = (name) => (result ? result[name] : "—");
        const n = result?.boxes.length ?? "—";
        if (group === "pose") {
          if (data?.review) {
            items.push(
              reading("box", n),
              reading("joints", result.summary.torsos[0]),
              reading("agree", value("stable"), "strong"),
              reading("hold", value("hold")),
            );
          } else {
            items.push(
              reading(s.model === "fall" && !s.pair ? "box" : "tracked", n),
              reading("flat", value("flat")),
              reading("fall", value("falls"), result?.falls ? "alert" : ""),
              reading("hold", value("hold")),
            );
          }
        } else if (group === "ppe") {
          items.push(
            reading("hat", value("head")),
            reading("bare", value("bare"), result?.bare ? "alert" : ""),
          );
          if (s.grid !== "full") items.push(reading("added", value("extra")));
        } else if (s.grid !== "full") {
          items.push(
            reading("whole", value("observed")),
            reading("added", value("extra")),
            reading("box", n),
          );
        } else {
          items.push(
            reading(
              group === "vehicle" || group === "person" ? "box" : "signals",
              n,
              n > 0 && ["fire", "smoke"].includes(group) ? "alert" : "",
            ),
          );
          if (result && n > 0) {
            const extra = make("div", undefined, "typeCounts");
            const by = {};
            for (const a of result.boxes) by[a.label] = (by[a.label] || 0) + 1;
            for (const [type, count] of Object.entries(by))
              extra.append(make("span", word(type) + " × " + count));
            items.push(extra);
          }
        }
        row.append(...items);
        box.append(row);
        if (!n)
          box.append(
            make(
              "p",
              word(["ppe", "pose"].includes(group) ? "unsure" : "unknown"),
              "none",
            ),
          );
        out.push(box);
      }
      score.replaceChildren(...out);
      text(
        "stats",
        data
          ? word("elapsedMS", { ms: Math.round(data.elapsed) }) +
              (v.last.frequency === null
                ? ""
                : " · " + word("cadence", { n: v.last.frequency.toFixed(1) }))
          : word("pending"),
      );
      const note = data?.review
        ? word("inspectReady") +
          (data.area && s.clip === "slab" && isSample() && data.area[0] === 336
            ? " " + word("probeArea")
            : "")
        : word("inspectNote");
      text("inspectNote", note);
      chart();
    }
    function present() {
      render();
      board();
      state();
    }
    return {
      form,
      populate,
      state,
      render,
      board,
      present,
      localize,
      snapshot,
    };
  }
  root.CameraUI = { build, word, lang, index, icon, label, clip, time, $ };
})(globalThis);
