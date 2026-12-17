// Only this controller and its text are bundled into a private form.
// The practice module is loaded on the public site only.
(() => {
  "use strict";
  const $ = (name) => document.getElementById("an" + name);
  const list = (sel) => [...document.querySelectorAll("#annotator " + sel)];
  const hidden = (name, on) => {
    $(name).hidden = !!on;
  };
  const print = (name, value) => {
    $(name).textContent = value;
  };
  const node = (tag, label = "", cls = "") => {
    const e = document.createElement(tag);
    e.textContent = label;
    if (cls) e.className = cls;
    return e;
  };
  const button = (label, fn, cls = "") => {
    const el = node("button", label, cls);
    el.type = "button";
    el.onclick = fn;
    return el;
  };
  const cap = (v, a, b) => Math.max(a, Math.min(v, b));
  const modes = ["en", "ko", "ja"],
    root = document.documentElement;
  const privateMode = Object.hasOwn(window, "privateTask");
  const prefix = privateMode ? "private" : "practice";
  const publicUI = privateMode ? null : window.annotationPractice;
  const languages = window.AText;
  let lang = "en";
  const t = (key) => languages[key]?.[modes.indexOf(lang)] || key;
  const digits = (n) => String(n).padStart(2, "0");
  function time(ms) {
    if (ms === null || ms === undefined) return "—";
    const part = Math.floor(ms / 1000);
    const h = Math.floor(part / 3600);
    const base = h
      ? h + ":" + digits(Math.floor(part / 60) % 60) + ":"
      : part >= 60
        ? Math.floor(part / 60) + ":"
        : "";
    return (
      base +
      (part >= 60 ? digits(part % 60) : part) +
      "." +
      String(ms % 1000).padStart(3, "0")
    );
  }
  const seconds = (ms) => time(ms) + " s";
  const kinds = [
    "flame",
    "smoke",
    "vehicle",
    "noHelmet",
    "fall",
    "helmet",
    "sit",
    "kneel",
    "pickup",
  ];
  const points = ["impactMS", "floorInMS", "floorOutMS"];
  const canvas = $("Screen"),
    ctx = canvas.getContext("2d", { alpha: false });
  let movie = $("Movie"),
    objectURL,
    task = null,
    times = [],
    epoch = 0;
  let frame = 0,
    atFrame = -1,
    playing = false,
    ready = false,
    target = -1,
    pending = false;
  let handle = 0,
    timer = 0,
    status = "loading",
    verify = "",
    note = "",
    warning = "";
  let zoom = 1,
    center = [0.5, 0.5],
    measuring = false,
    drag = null,
    receipt = false;
  let events = [],
    draft = {},
    dirty = false,
    editing = -1,
    undo = null,
    proposed = null;
  let signals = false,
    comparing = false;
  const visible = () => ready && frame === atFrame && !pending;
  const marked = () =>
    events.length > 0 || dirty || $("NoMarks").checked || $("Doubt").checked;
  const current = () => times[frame];
  const context = () => ({
    frame,
    time,
    seconds,
    t,
    lang,
    task,
    now: current(),
    signals,
    comparing,
    events,
    markedEmpty: $("NoMarks").checked,
    borderline: $("Doubt").checked,
    changed: () => {
      updateTracks();
      draw();
    },
    node,
    button,
    $,
    locate: (ms) => seek(atTime(ms)),
  });
  function warn(key) {
    warning = key;
    print("Warn", key ? t(key) : "");
  }
  function notify(key) {
    note = key;
    print("Note", key ? t(key) : "");
  }
  function waitFor(message, retry = false) {
    status = message;
    hidden("Preparing", !message);
    $("Preparing").firstElementChild.textContent = message ? t(message) : "";
    hidden("Retry", !retry);
  }
  function localStatus(key) {
    verify = key;
    print("LocalStatus", key ? t(key) : "");
  }
  function changeLocale() {
    const selected = privateMode ? $("Locale").value : root.lang;
    lang = modes.includes(selected) ? selected : "en";
    if (privateMode) root.lang = lang;
    for (const item of list("[data-l]")) item.textContent = t(item.dataset.l);
    document.title = t(prefix + "Title") + " · Aetherion Edge Vision";
    print("Title", t(prefix + "Title"));
    print("Purpose", t(prefix + "Purpose"));
    print("PracticeLimits", t(prefix + "Info"));
    print("Delivery", t(prefix + "Delivery"));
    print("Badge", t(prefix + "Badge"));
    print("Boot", t("loading"));
    print("Theme", t(root.classList.contains("day") ? "dark" : "light"));
    if (!privateMode) {
      print("Return", t("exportHint"));
      publicUI?.translate(context());
    }
    $("Zoom").setAttribute("aria-label", t("zoom"));
    $("Screen").setAttribute("aria-label", t("assigned"));
    for (const key of ["Prev", "Next"]) {
      const label = t(key.toLowerCase());
      $(key).setAttribute("aria-label", label);
      $(key).title = label;
      print(key, key === "Prev" ? "‹" : "›");
    }
    const kind = $("Kind").value;
    $("Kind").replaceChildren(...kinds.map((k) => new Option(t(k), k)));
    $("Kind").value = kind || "flame";
    localStatus(verify);
    waitFor(status, !$("Retry").hidden);
    notify(note);
    warn(warning);
    heading();
    hints();
    renderDraft();
    renderList();
    playLabel();
    if (task) {
      stamp();
      updateTracks();
      draw();
    }
  }
  function heading() {
    const source = privateMode ? t("assigned") : t(task?.ticket || "public");
    print("Scene", source);
    print(
      "Origin",
      privateMode
        ? t("one")
        : t(task?.ticket === "forward" ? "staged" : "public"),
    );
    $("Screen").setAttribute("aria-label", source);
  }
  function hints() {
    print("Hint", t(measuring ? "ruler" : "hint"));
    $("Measure").setAttribute("aria-pressed", String(measuring));
    $("Stage").classList.toggle("measuring", measuring);
    for (const el of list("[data-zoom]"))
      el.setAttribute("aria-pressed", String(Number(el.dataset.zoom) === zoom));
    $("Center").disabled = zoom === 1;
  }
  function playLabel() {
    print("Play", t(playing ? "pause" : "play"));
    $("Play").classList.toggle("playing", playing);
  }
  function stamp() {
    if (!times.length) return;
    $("Position").value = String(current());
    const s = seconds(current());
    $("Position").setAttribute(
      "aria-valuetext",
      s + " · " + t("frame") + " " + (frame + 1),
    );
    print("Stamp", s);
    $("Stamp").title =
      t("frame") + " " + (frame + 1) + " / " + (times.length - 1);
    const labels = $("Clock").children;
    labels[0].textContent = time(task.begin);
    labels[1].textContent = frame + 1 + " / " + (times.length - 1);
    labels[2].textContent = seconds(task.end);
    $("Play").disabled = times.length <= 2;
    $("Prev").disabled = frame === 0;
    $("Next").disabled = frame === times.length - 2;
    $("Bands").style.setProperty(
      "--cursor",
      (100 * (current() - task.begin)) / (task.end - task.begin) + "%",
    );
  }
  function region() {
    const w = 1 / zoom;
    const x = cap(center[0] - w / 2, 0, 1 - w),
      y = cap(center[1] - w / 2, 0, 1 - w);
    return [x, y, w];
  }
  // Freeze the decoded pixels corresponding to the reported PTS. Scrubbing,
  // pausing or changing zoom must not draw a later decoded frame by mistake.
  const pixels = document.createElement("canvas");
  const copy = pixels.getContext("2d", { alpha: false });
  function draw() {
    if (!visible() || movie.readyState < 2) return;
    const [x, y, w] = region(),
      cw = canvas.width,
      ch = canvas.height;
    ctx.drawImage(
      pixels,
      x * task.width,
      y * task.height,
      w * task.width,
      w * task.height,
      0,
      0,
      cw,
      ch,
    );
    if (signals)
      publicUI.overlay(
        context(),
        ctx,
        {
          x: x * task.width,
          y: y * task.height,
          scale: cw / (w * task.width),
        },
        pixels,
      );
  }
  function cancelGesture() {
    drag = null;
    hidden("MeasureValue", true);
    hidden("RulerGuide", true);
  }
  function ruler(active) {
    measuring = active;
    cancelGesture();
    hints();
  }
  function atTime(ms) {
    let a = 0,
      b = times.length - 1;
    while (a + 1 < b) {
      const c = (a + b) >> 1;
      if (times[c] <= ms) a = c;
      else b = c;
    }
    return a;
  }
  function cancelFrame() {
    if (handle && movie.cancelVideoFrameCallback)
      movie.cancelVideoFrameCallback(handle);
    handle = 0;
  }
  function pause() {
    if (!pending) cancelFrame();
    playing = false;
    movie.pause();
    playLabel();
  }
  function renderFrame(where) {
    copy.drawImage(movie, 0, 0, task.width, task.height);
    frame = atFrame = where;
    pending = false;
    ready = true;
    clearTimeout(timer);
    waitFor("");
    stamp();
    draw();
    if (signals) publicUI.position(context());
    publicUI?.arrived();
  }
  function watch(m, n) {
    if (!playing || movie !== m || n !== epoch || !m.requestVideoFrameCallback)
      return;
    handle = m.requestVideoFrameCallback((_, info) => {
      if (n !== epoch || m !== movie || !playing) return;
      const ms = Math.round(info.mediaTime * 1000);
      if (ms >= task.end) {
        pause();
        seek(times.length - 2);
        return;
      }
      if (ms >= task.begin || frame === 0) renderFrame(atTime(ms));
      if (frame === times.length - 2) pause();
      else watch(m, n);
    });
  }
  async function play() {
    if (playing) {
      pause();
      return;
    }
    if (!ready || pending) return;
    ruler(false);
    if (times.length <= 2) return;
    if (frame === times.length - 2) {
      seek(0, true);
      return;
    }
    const m = movie,
      n = epoch;
    playing = true;
    playLabel();
    watch(m, n);
    try {
      await m.play();
    } catch {
      if (n === epoch && playing) {
        pause();
        warn("error");
      }
    }
  }
  let resume = false,
    acknowledged = false;
  function seek(where, thenPlay = false) {
    if (!ready) return;
    pause();
    cancelGesture();
    frame = cap(where, 0, times.length - 2);
    if (!pending && atFrame === frame) {
      stamp();
      if (thenPlay && times.length > 2) play();
      return;
    }
    resume = thenPlay;
    stamp();
    // Seek into the frame, not the adjacent frame at a rounded PTS boundary.
    target = (times[frame] + times[frame + 1]) / 2000;
    cancelFrame();
    acknowledged = false;
    pending = true;
    waitFor("loading");
    scheduleFailure();
    try {
      confirmPixels(movie, epoch, frame);
      movie.currentTime = target;
    } catch {
      failed();
    }
  }
  // On WebKit, 'seeked' and 'canplay' can precede the first composited
  // image. Only a callback for the requested source frame can unlock marks.
  function confirmPixels(m, n, i) {
    handle = m.requestVideoFrameCallback((_, info) => {
      if (n !== epoch || m !== movie || !pending || i !== frame) return;
      const ms = Math.round(1000 * info.mediaTime);
      if (
        ms >= times[i + 1] ||
        (ms < times[i] && (i > 0 || times[0] - ms > 250))
      ) {
        confirmPixels(m, n, i);
        return;
      }
      acknowledged = true;
      settle();
    });
  }
  // Chromium can deliver the callback while readyState is HAVE_METADATA.
  // Wait for both the source timestamp and decoded pixels, in either order.
  function settle() {
    if (
      !pending ||
      !acknowledged ||
      movie.seeking ||
      movie.readyState < 2 ||
      Math.abs(movie.currentTime - target) > 0.002
    )
      return;
    const playAfter = resume;
    resume = false;
    renderFrame(frame);
    if (playAfter) play();
  }
  function failed() {
    cancelFrame();
    pause();
    clearTimeout(timer);
    pending = false;
    ready = false;
    ctx.fillStyle = "#101c29";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    waitFor("error", !privateMode);
    if (privateMode) {
      hidden("Chooser", false);
      hidden("Lab", true);
      $("Input").value = "";
      $("Input").disabled = false;
      localStatus("error");
    }
  }
  function scheduleFailure() {
    clearTimeout(timer);
    const n = epoch;
    timer = setTimeout(() => {
      if (n === epoch) failed();
    }, 25000);
  }
  function resetPlayer() {
    cancelFrame();
    pause();
    clearTimeout(timer);
    ready = false;
    pending = false;
    resume = false;
    if (objectURL) {
      URL.revokeObjectURL(objectURL);
      objectURL = null;
    }
    const m = movie.cloneNode(false);
    m.removeAttribute("src");
    movie.replaceWith(m);
    movie.removeAttribute("src");
    movie.load();
    movie = m;
    movie.muted = true;
    movie.defaultMuted = true;
    movie.playbackRate = Number($("Speed").value);
    ctx.fillStyle = "#101c29";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    frame = 0;
    atFrame = -1;
    pixels.width = pixels.height = 1;
    zoom = 1;
    center = [0.5, 0.5];
    ruler(false);
  }
  function openMovie(blob, initial, inspect) {
    times = [task.begin];
    for (const [step, count] of task.timeline) {
      for (let i = 0; i < count; i++) times.push(times.at(-1) + step);
    }
    if (times.at(-1) !== task.end || times.length < 2) throw Error("clock");
    $("Position").min = String(task.begin);
    $("Position").max = String(task.end);
    if (!movie.requestVideoFrameCallback || task.width * task.height > 33554432)
      throw Error("Verify the browser video clock");
    pixels.width = task.width;
    pixels.height = task.height;
    const w = Math.min(task.width, 2560);
    canvas.width = w;
    canvas.height = Math.round((task.height * w) / task.width);
    $("Stage").style.aspectRatio = task.width + " / " + task.height;
    $("Pixels").max = task.height;
    const m = movie,
      n = epoch;
    const own = (fn) => () => {
      if (m === movie && epoch === n) fn();
    };
    m.onerror = own(failed);
    m.onloadedmetadata = own(() => {
      // One pinned public excerpt uses SAR 1215:1216. WebKit reports
      // 959 display pixels, Chromium 960. Restore the 960-pixel analysis
      // grid in the source canvas. Never relax geometry for a field form.
      const displayRounding =
        !privateMode && task.ticket === "site" && m.videoWidth === 959;
      if (
        (m.videoWidth !== task.width && !displayRounding) ||
        m.videoHeight !== task.height ||
        !Number.isFinite(m.duration) ||
        m.duration * 1000 + 2 < task.end
      ) {
        failed();
        return;
      }
      ready = true;
      if (privateMode) {
        localStatus("");
        $("Input").disabled = true;
        hidden("Chooser", true);
      }
      hidden("Lab", false);
      if (inspect && !privateMode) show(true, false);
      seek(initial);
    });
    m.onseeked = own(settle);
    m.oncanplay = own(settle);
    m.onloadeddata = own(settle);
    m.ontimeupdate = own(() => {
      if (!playing) return;
      if (m.currentTime * 1000 >= task.end) {
        pause();
        seek(times.length - 2);
      }
    });
    m.onended = own(() => {
      if (playing) {
        pause();
        seek(times.length - 2);
      }
    });
    m.onpause = own(() => {
      if (playing && m.paused && !m.ended) pause();
    });
    objectURL = URL.createObjectURL(blob);
    m.preload = "auto";
    scheduleFailure();
    m.src = objectURL;
  }
  function setup(next) {
    task = next;
    events = [];
    undo = null;
    receipt = false;
    proposed = null;
    if (!privateMode) hidden("Swap", true);
    signals = false;
    comparing = false;
    list("input[type=checkbox]").forEach((el) => (el.checked = false));
    $("NoMarks").checked = false;
    $("Kind").value = privateMode ? "flame" : publicUI.first(next.ticket);
    $("Lesson").replaceChildren();
    hidden("Lesson", true);
    heading();
    resetDraft();
    renderList();
    notify("");
  }
  async function digest(buffer) {
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", buffer));
    return Array.from(h, (n) => n.toString(16).padStart(2, "0")).join("");
  }
  async function selectLocal() {
    const item = $("Input").files?.[0],
      next = window.privateTask;
    if (!item || $("Input").disabled) return;
    const n = ++epoch;
    resetPlayer();
    times = [];
    hidden("Lab", true);
    if (task !== next) setup(next);
    $("Verify").max = next.chunks.length;
    $("Verify").value = 0;
    localStatus("verifying");
    hidden("Verify", false);
    try {
      if (
        item.size !== next.bytes ||
        next.chunks.length !== Math.ceil(item.size / next.block)
      )
        throw Error();
      for (let i = 0; i < next.chunks.length; i++) {
        const chunk = await item
          .slice(i * next.block, (i + 1) * next.block)
          .arrayBuffer();
        if ((await digest(chunk)) !== next.chunks[i]) throw Error();
        if (n !== epoch) return;
        $("Verify").value = i + 1;
      }
      $("Input").value = "";
      localStatus("loading");
      openMovie(item.slice(0, item.size, next.mime), 0, false);
    } catch {
      if (n === epoch) {
        $("Input").value = "";
        localStatus("wrong");
      }
    } finally {
      if (n === epoch) hidden("Verify", true);
    }
  }
  async function selectPublic(key, tick = 0, inspect = false) {
    const n = ++epoch;
    resetPlayer();
    times = [];
    if (task?.ticket !== key) setup(publicUI.task(key));
    hidden("Lab", false);
    publicUI.choose(context());
    updateTracks();
    waitFor("loading");
    try {
      const blob = await publicUI.load(key, digest);
      if (n === epoch) openMovie(blob, tick, inspect);
    } catch {
      if (n === epoch) failed();
    }
  }
  function spanLine(rows, extra = "") {
    const line = node("div", "", "an-line " + extra);
    for (const r of rows) {
      const dx = task.end - task.begin;
      const span = node("i", "", r.certainty === "unclear" ? "unclear" : "");
      span.style.left = ((r.fromMS - task.begin) * 100) / dx + "%";
      span.style.width = ((r.toMS - r.fromMS) * 100) / dx + "%";
      line.append(span);
    }
    return line;
  }
  function updateTracks() {
    const bands = $("Bands");
    bands.replaceChildren();
    if (!task) return;
    const selected = signals ? publicUI.channel() : $("Kind").value;
    bands.append(spanLine(events.filter((r) => r.kind === selected)));
    if (draft.fromMS != null && draft.toMS > draft.fromMS)
      bands.append(spanLine([draft], "draft"));
    if (publicUI) publicUI.tracks(context(), spanLine);
  }
  function show(open, compare = false) {
    if (privateMode) return;
    if (compare) publicUI.selectMarked(events, $("Kind").value);
    signals = open;
    comparing = compare;
    publicUI.panel(context());
    updateTracks();
    if (visible()) draw();
  }
  function stale() {
    receipt = false;
    notify("");
    warn("");
    undo = null;
    hidden("Undo", true);
    $("All").checked = $("Blind").checked = false;
    if (comparing) show(false);
  }
  function change() {
    stale();
    dirty = true;
    $("NoMarks").checked = false;
    renderDraft();
    updateTracks();
  }
  function resetDraft(row = null) {
    editing = row ? events.indexOf(row) : -1;
    dirty = !!row;
    draft = row
      ? { ...row }
      : {
          kind: $("Kind").value,
          fromMS: null,
          toMS: null,
          certainty: "",
          visibility: "",
          heightPX: null,
          measureMS: null,
          impactMS: null,
          floorInMS: null,
          floorOutMS: null,
          leftOpen: false,
          rightOpen: false,
        };
    $("Kind").value = draft.kind;
    $("Pixels").value = draft.heightPX ?? "";
    $("Certainty").value = draft.certainty;
    $("Visibility").value = draft.visibility;
    ruler(false);
    warn("");
    renderDraft();
    updateTracks();
  }
  function renderDraft() {
    const kind = draft.kind || $("Kind").value;
    print("Action", t(editing < 0 ? "mark" : "editTitle"));
    print("Save", t(editing < 0 ? "save" : "apply"));
    print("Rule", t("rule_" + kind));
    $("Start").lastElementChild.textContent = secondsOrDash(draft.fromMS);
    $("End").lastElementChild.textContent = secondsOrDash(draft.toMS);
    $("QuickStart").lastElementChild.textContent = secondsOrDash(draft.fromMS);
    $("QuickEnd").lastElementChild.textContent = secondsOrDash(draft.toMS);
    const valid = draft.fromMS != null && draft.toMS > draft.fromMS;
    print(
      "Length",
      valid ? ((draft.toMS - draft.fromMS) / 1000).toFixed(3) + " s" : "",
    );
    hidden("Fall", kind !== "fall");
    $("Left").parentElement.hidden = draft.fromMS !== task?.begin;
    $("Right").parentElement.hidden = draft.toMS !== task?.end;
    $("Left").checked = !!draft.leftOpen;
    $("Right").checked = !!draft.rightOpen;
    print("Measured", secondsOrDash(draft.measureMS));
    for (const el of list("[data-point]")) {
      const value = draft[el.dataset.point] ?? null;
      el.lastElementChild.textContent = secondsOrDash(value);
      el.setAttribute("aria-pressed", String(value !== null));
    }
  }
  function secondsOrDash(value) {
    return value == null ? "—" : seconds(value);
  }
  function mark(fn) {
    if (!visible()) {
      warn("notReady");
      return;
    }
    pause();
    fn();
    if (draft.fromMS !== task.begin) draft.leftOpen = false;
    if (draft.toMS !== task.end) draft.rightOpen = false;
    change();
  }
  function errors() {
    const {
      kind,
      fromMS: a,
      toMS: b,
      certainty,
      visibility,
      heightPX,
      measureMS,
      impactMS: contact,
      floorInMS: down,
      floorOutMS: up,
    } = draft;
    if (!visible()) return "notReady";
    if (a == null || b == null || a >= b) return "order";
    if (!certainty || !visibility) return "partialFields";
    if (certainty === "observed" && visibility === "blocked") return "hidden";
    if (
      !$("Pixels").validity.valid ||
      (heightPX !== null &&
        (!Number.isInteger(heightPX) ||
          heightPX < 1 ||
          heightPX > task.height ||
          !(a <= measureMS && measureMS < b)))
    )
      return "sizeError";
    if (
      (contact != null && (contact < a || contact >= b)) ||
      (down != null && (down < a || (contact != null && down < contact))) ||
      (up != null && (down == null || up <= down))
    )
      return "timeError";
    if (
      events.some(
        (r, i) =>
          i !== editing && r.kind === kind && r.fromMS < b && a < r.toMS,
      )
    )
      return "overlap";
    return "";
  }
  function save() {
    const invalid = errors();
    if (invalid) {
      warn(invalid);
      return;
    }
    pause();
    stale();
    if (editing >= 0) events[editing] = { ...draft };
    else events.push({ ...draft });
    events.sort(
      (a, b) =>
        a.fromMS - b.fromMS || a.toMS - b.toMS || (a.kind < b.kind ? -1 : 1),
    );
    $("NoMarks").checked = false;
    resetDraft();
    renderList();
    notify(review() ? "needs" : "saved");
    document.getElementById("marks").scrollIntoView({ block: "nearest" });
  }
  function jump(ms) {
    seek(atTime(ms));
    $("Workspace").scrollIntoView({ block: "start" });
  }
  function renderList() {
    const rows = $("Items");
    rows.replaceChildren();
    print("Count", t("labels") + " · " + events.length);
    hidden("Empty", events.length > 0);
    hidden("Clean", events.length > 0);
    hidden("Undo", !undo);
    events.forEach((r, index) => {
      const container = node("div", "", "an-item");
      container.classList.toggle("pending", r.certainty === "unclear");
      const group = node("div");
      const go = button(
        (r.leftOpen ? "← " : "") +
          time(r.fromMS) +
          " – " +
          seconds(r.toMS) +
          (r.rightOpen ? " →" : ""),
        () => jump(r.fromMS),
        "an-time",
      );
      const desc = [t(r.certainty), t(r.visibility)];
      if (r.heightPX != null)
        desc.push(r.heightPX + " px @ " + seconds(r.measureMS));
      for (const [j, k] of points.entries())
        if (r[k] != null)
          desc.push(t(["impact", "down", "up"][j]) + " " + seconds(r[k]));
      group.append(node("b", t(r.kind)), go, node("p", desc.join(" · ")));
      const edit = button(t("edit"), () => {
        if (dirty) {
          notify("oneAtTime");
          return;
        }
        stale();
        resetDraft(r);
        jump(r.fromMS);
      });
      const remove = button(t("remove"), () => {
        if (dirty) {
          notify("oneAtTime");
          return;
        }
        stale();
        undo = { index, r };
        events.splice(index, 1);
        renderList();
        updateTracks();
        notify("removed");
      });
      for (const control of [edit, remove])
        control.setAttribute(
          "aria-label",
          control.textContent + " " + t(r.kind) + " " + time(r.fromMS),
        );
      container.append(group, edit, remove);
      rows.append(container);
    });
  }
  function review() {
    return $("Doubt").checked || events.some((r) => r.certainty === "unclear");
  }
  function submissionError() {
    if (dirty) return "saveFirst";
    if (!visible()) return "notReady";
    if (!events.length && !$("NoMarks").checked) return "blank";
    if (privateMode && (!$("All").checked || !$("Blind").checked))
      return "check";
    return "";
  }
  function download() {
    const invalid = submissionError();
    if (invalid) {
      notify(invalid);
      return;
    }
    pause();
    const result = {
      schema: 1,
      mode: task.mode,
      policy: task.policy,
      ticket: task.ticket,
      events,
      checkedAll: privateMode,
      blinded: privateMode,
      empty: !events.length,
      borderline: review(),
    };
    const blob = new Blob([JSON.stringify(result, null, 2) + "\n"], {
      type: "application/json",
    });
    const link = node("a");
    link.href = URL.createObjectURL(blob);
    link.download = (privateMode ? "" : "practice-") + task.ticket + ".json";
    document.body.append(link);
    link.click();
    link.remove();
    receipt = true;
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    notify("downloaded");
  }
  function gesture(e) {
    const b = canvas.getBoundingClientRect();
    const [x, y, w] = region();
    const u = cap((e.clientX - b.left) / b.width, 0, 1),
      v = cap((e.clientY - b.top) / b.height, 0, 1);
    return { x: x + u * w, y: y + v * w, u, v };
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || !visible() || !e.isPrimary) return;
    const p = gesture(e);
    if (!measuring) {
      if (zoom > 1) {
        center = [p.x, p.y];
        draw();
      } else {
        zoom = 2;
        center = [p.x, p.y];
        hints();
        draw();
      }
      return;
    }
    e.preventDefault();
    pause();
    canvas.setPointerCapture(e.pointerId);
    drag = p;
    hidden("RulerGuide", false);
    const line = $("RulerGuide");
    line.style.left = p.u * 100 + "%";
    line.style.top = p.v * 100 + "%";
    line.style.height = "0px";
  };
  function slide(e) {
    if (!drag || !e.isPrimary) return 0;
    const p = gesture(e),
      pixels = Math.round(Math.abs(p.y - drag.y) * task.height);
    const line = $("RulerGuide");
    line.style.top = Math.min(p.v, drag.v) * 100 + "%";
    line.style.height = Math.abs(p.v - drag.v) * 100 + "%";
    print("MeasureValue", pixels + " px");
    hidden("MeasureValue", false);
    return pixels;
  }
  canvas.onpointermove = slide;
  canvas.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    const pixels = slide(e);
    if (!pixels) {
      cancelGesture();
      return;
    }
    $("Pixels").value = String(pixels);
    draft.heightPX = pixels;
    draft.measureMS = current();
    drag = null;
    change();
  };
  canvas.onpointercancel = cancelGesture;
  $("Measure").onclick = () => {
    pause();
    ruler(!measuring);
  };
  $("Center").onclick = () => {
    cancelGesture();
    center = [0.5, 0.5];
    draw();
  };
  for (const el of list("[data-zoom]"))
    el.onclick = () => {
      zoom = Number(el.dataset.zoom);
      if (zoom === 1) center = [0.5, 0.5];
      cancelGesture();
      hints();
      draw();
    };
  $("Speed").onchange = () => (movie.playbackRate = Number($("Speed").value));
  $("Play").onclick = play;
  $("Prev").onclick = () => seek(frame - 1);
  $("Next").onclick = () => seek(frame + 1);
  $("Position").oninput = () => seek(atTime(Number($("Position").value)));
  $("Position").onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const steps = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowUp: 1,
      ArrowDown: -1,
      PageUp: 10,
      PageDown: -10,
    };
    if (!Object.hasOwn(steps, e.key)) return;
    e.preventDefault();
    seek(frame + steps[e.key]);
  };
  $("Kind").onchange = () => {
    const prev = draft.kind;
    draft.kind = $("Kind").value;
    if (prev !== draft.kind && prev === "fall")
      for (const p of points) draft[p] = null;
    if (dirty) change();
    else {
      renderDraft();
      updateTracks();
    }
  };
  $("Start").onclick = () => mark(() => (draft.fromMS = current()));
  $("End").onclick = () => mark(() => (draft.toMS = times[frame + 1]));
  $("QuickStart").onclick = () => $("Start").click();
  $("QuickEnd").onclick = () => $("End").click();
  $("Whole").onclick = () =>
    mark(() => {
      draft.fromMS = task.begin;
      draft.toMS = task.end;
    });
  $("Left").onchange = () => {
    draft.leftOpen = $("Left").checked;
    change();
  };
  $("Right").onchange = () => {
    draft.rightOpen = $("Right").checked;
    change();
  };
  for (const item of list("[data-point]"))
    item.onclick = () =>
      mark(() => {
        const name = item.dataset.point;
        draft[name] =
          draft[name] != null
            ? null
            : times[frame + (name === "floorOutMS" ? 1 : 0)];
      });
  $("Pixels").oninput = () => {
    pause();
    draft.heightPX = $("Pixels").value ? Number($("Pixels").value) : null;
    draft.measureMS = draft.heightPX === null ? null : current();
    cancelGesture();
    change();
  };
  $("Certainty").onchange = () => {
    draft.certainty = $("Certainty").value;
    change();
  };
  $("Visibility").onchange = () => {
    draft.visibility = $("Visibility").value;
    change();
  };
  $("Save").onclick = save;
  $("Clear").onclick = () => {
    notify("");
    resetDraft();
  };
  $("NoMarks").onchange = () => {
    if (dirty || events.length) {
      $("NoMarks").checked = false;
      notify("saveFirst");
      return;
    }
    stale();
  };
  $("Doubt").onchange = () => {
    stale();
    if (review()) notify("needs");
  };
  $("All").onchange = $("Blind").onchange = () => {
    receipt = false;
    notify(submissionError() ? "" : "done");
  };
  $("Undo").onclick = () => {
    if (undo) {
      events.splice(undo.index, 0, undo.r);
      stale();
      renderList();
      updateTracks();
    }
  };
  $("Return").onclick = download;
  $("Theme").onclick = () => {
    root.classList.toggle("day");
    changeLocale();
  };
  $("Locale").onchange = changeLocale;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) pause();
  });
  addEventListener("pagehide", () => {
    pause();
    if (privateMode) {
      epoch++;
      resetPlayer();
      events = [];
      task = null;
      times = [];
      draft = {};
      $("Input").value = "";
      $("Input").disabled = false;
      hidden("Chooser", false);
      hidden("Lab", true);
      localStatus("");
    }
  });
  addEventListener("beforeunload", (e) => {
    if (privateMode && marked() && !receipt) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  function publicSelect(key) {
    if (task?.ticket === key) return;
    if (marked() && !receipt) {
      pause();
      proposed = key;
      hidden("Swap", false);
      $("Stay").focus();
      return;
    }
    selectPublic(key);
  }
  function startPrivate() {
    $("Nav").remove();
    $("Scenes").remove();
    $("Reveal").remove();
    $("Lesson").hidden = true;
    for (const item of list(".an-public")) item.remove();
    for (const item of list(".an-private")) item.hidden = false;
    const guess = navigator.language.split("-")[0];
    $("Locale").value = modes.includes(guess) ? guess : "en";
    root.classList.toggle(
      "day",
      !matchMedia("(prefers-color-scheme: dark)").matches,
    );
    hidden("Local", false);
    changeLocale();
    if (location.protocol !== "file:") {
      print("Boot", t("separate"));
      return;
    }
    if (!globalThis.crypto?.subtle) {
      print("Boot", t("verifySupport"));
      return;
    }
    if (
      window.privateTask?.mode !== "private" ||
      window.privateTask?.schema !== 1
    ) {
      print("Boot", t("assignmentError"));
      return;
    }
    hidden("Boot", true);
    hidden("Chooser", false);
    $("Input").value = "";
    $("Input").onchange = selectLocal;
  }
  async function startPublic() {
    $("Input").remove();
    hidden("Nav", false);
    hidden("Reveal", false);
    for (const el of list(".an-public")) el.hidden = false;
    $("Inspect").onclick = () => show(!signals, false);
    $("Reveal").onclick = () => {
      const error = submissionError();
      if (error) {
        notify(error);
        return;
      }
      pause();
      show(true, true);
      $("Lesson").focus({ preventScroll: true });
      $("Lesson").scrollIntoView({ block: "start" });
    };
    $("Stay").onclick = () => {
      hidden("Swap", true);
      proposed = null;
    };
    $("Leave").onclick = () => {
      if (proposed) selectPublic(proposed);
    };
    $("Retry").onclick = () => selectPublic(task.ticket, frame, signals);
    addEventListener("visionlanguage", changeLocale);
    changeLocale();
    try {
      const selection = await publicUI.init(context(), publicSelect, digest);
      hidden("Boot", true);
      hidden("Scenes", false);
      changeLocale();
      await selectPublic(...selection);
    } catch {
      print("Boot", t("error"));
    }
  }
  if (privateMode) startPrivate();
  else startPublic();
})();
