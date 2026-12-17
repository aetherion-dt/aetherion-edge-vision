(() => {
  "use strict";
  const U = FocusUI,
    C = FocusCore,
    { id, t } = U;
  const modelNames = {
    scale: "YOLO26s",
    ppe: "YOLO11n PPE",
    newppe: "YOLO26s PPE",
    head: "RF-DETR Small",
    classify: "DINOv2",
  };
  const initial = new URL(location.href);
  const option = (key, possible, otherwise) =>
    possible.includes(initial.searchParams.get(key))
      ? initial.searchParams.get(key)
      : otherwise;
  const integer = (url, key, min, max, otherwise) => {
    const raw = url.searchParams.get(key);
    if (!raw || !/^\d{1,3}$/.test(raw)) return otherwise;
    return C.clamp(Number(raw), min, max);
  };
  const canvas = () => document.createElement("canvas");
  const s = {
    model: option("model", C.models, "newppe"),
    base: option("base", C.modes.slice(0, -1), "full"),
    source: canvas(),
    pending: false,
    overlay: true,
    selection: 0,
    kind: "sample",
    item: null,
    video: false,
    media: null,
    hasImage: false,
    actual: false,
    playing: false,
    busy: false,
    fail: false,
    note: ["loading"],
    second: 0,
    length: 0,
    row: null,
    backend: "",
    stream: null,
    objectURL: null,
  };
  let epoch = 0,
    request = 0,
    cycle = 0,
    task = 0,
    expiry = 0,
    toast = 0,
    pulse = null,
    scrub = 0;
  let stopWait = () => {};
  const running = new FocusRunner((phase, key) => {
    if (!s.busy) return;
    s.note =
      phase === "engine"
        ? ["engine"]
        : [
            phase === "compile" ? "compile" : "weights",
            modelNames[key || phase],
          ];
    U.notices(s);
  });
  function status(note = null, fail = false) {
    s.note = note;
    s.fail = fail;
    U.notices(s);
  }
  function syncLink() {
    const url = new URL(location.href);
    const lang = U.lang();
    url.search = "";
    url.searchParams.set("lang", lang);
    if (s.item) {
      url.searchParams.set("sample", s.item.key);
      url.searchParams.set("model", s.model);
      url.searchParams.set("base", s.base);
      if (s.video) url.searchParams.set("at", String(Math.floor(s.second)));
      if (s.row?.slots[s.selection])
        url.searchParams.set("slot", String(s.selection + 1));
    }
    if (url.href !== location.href)
      history.replaceState(history.state, "", url);
    return url.href;
  }
  function clearFrame() {
    s.row = null;
    s.hasImage = false;
    s.actual = false;
    s.source.width = 1;
    s.source.height = 1;
    id("Scene").width = 1;
  }
  function stopPlaying() {
    clearTimeout(task);
    s.playing = false;
    ++cycle;
    if (s.video && s.kind !== "camera") s.media?.pause();
  }
  function abortWork() {
    request++;
    if (s.busy) running.stop();
    s.busy = false;
  }
  function reset(clearModel = true) {
    ++epoch;
    abortWork();
    stopPlaying();
    stopWait();
    if (clearModel) running.stop();
    pulse?.close();
    pulse = null;
    clearTimeout(expiry);
    clearTimeout(toast);
    id("Share").lastElementChild.textContent = t("share");
    U.icon(id("Share").firstElementChild, "link");
    clearTimeout(scrub);
    if (s.stream) {
      s.stream.getTracks().forEach((track) => track.stop());
      s.stream = null;
    }
    if (s.media) {
      if (s.video) {
        s.media.pause();
        s.media.srcObject = null;
        s.media.removeAttribute("src");
        s.media.load();
      } else s.media.removeAttribute("src");
    }
    if (s.objectURL) URL.revokeObjectURL(s.objectURL);
    id("Picker").value = "";
    clearFrame();
    Object.assign(s, {
      media: null,
      video: false,
      objectURL: null,
      pending: false,
      seeking: false,
      item: null,
      second: 0,
      length: 0,
      selection: 0,
      fail: false,
      note: null,
    });
  }
  function mediaError(key) {
    reset();
    s.kind = "none";
    s.note = [key];
    s.fail = true;
    U.display(s);
    syncLink();
  }
  function cameraLost(key = "cameraGone") {
    if (s.kind !== "camera") return;
    mediaError(key);
  }
  // A live MediaStream advances its playhead even if the camera has
  // stopped delivering frames. Count presentations, never currentTime.
  function watchCamera(el, stream, track, gen) {
    const timeout = 3500;
    let next = 0,
      closed = false,
      presented = 0,
      delivered = performance.now(),
      wall = Date.now(),
      resolveFirst;
    const first = new Promise((resolve) => (resolveFirst = resolve));
    const active = () => !closed && gen === epoch;
    const recent = () =>
      performance.now() - delivered < timeout && Date.now() - wall < timeout;
    const ok = () =>
      active() &&
      !document.hidden &&
      stream.active &&
      track.enabled &&
      track.readyState === "live" &&
      !track.muted &&
      !el.ended &&
      (!presented || !el.paused);
    const api = typeof el.requestVideoFrameCallback === "function";
    function frame(n) {
      if (!active()) return;
      if (!ok() || !recent()) return cameraLost();
      if (n <= presented || !Number.isFinite(n)) return;
      presented = n;
      delivered = performance.now();
      wall = Date.now();
      resolveFirst();
    }
    function arrived(_, meta) {
      frame(meta.presentedFrames);
      if (active()) next = el.requestVideoFrameCallback(arrived);
    }
    if (api) next = el.requestVideoFrameCallback(arrived);
    const interval = setInterval(() => {
      if (!active()) return;
      if (!ok() || !recent()) return cameraLost();
      if (!api) {
        const q = el.getVideoPlaybackQuality?.();
        if (q) frame(q.totalVideoFrames - q.droppedVideoFrames);
      }
    }, 125);
    return {
      first,
      valid: () => ok() && recent() && presented > 0,
      count: () => presented,
      used: 0,
      close() {
        closed = true;
        if (api) el.cancelVideoFrameCallback?.(next);
        clearInterval(interval);
        resolveFirst();
      },
    };
  }
  function waitFor(el, event, timeout = 16000) {
    stopWait();
    return new Promise((resolve, reject) => {
      const clean = () => {
        clearTimeout(expiry);
        el.removeEventListener(event, done);
        el.removeEventListener("error", bad);
        stopWait = () => {};
      };
      const done = () => {
        clean();
        resolve();
      };
      const bad = () => {
        clean();
        reject(Error("badFile"));
      };
      stopWait = () => {
        clean();
        reject(Error("interrupted"));
      };
      el.addEventListener(event, done);
      el.addEventListener("error", bad);
      expiry = setTimeout(bad, timeout);
    });
  }
  function video() {
    const el = document.createElement("video");
    el.playsInline = true;
    el.muted = true;
    el.defaultMuted = true;
    el.preload = "auto";
    el.disablePictureInPicture = true;
    return el;
  }
  function dimensions() {
    const w = s.video ? s.media.videoWidth : s.media.naturalWidth,
      h = s.video ? s.media.videoHeight : s.media.naturalHeight;
    if (!w || !h || Math.min(w, h) < 16) throw Error("badFile");
    const scale = Math.min(
      1,
      4096 / w,
      4096 / h,
      Math.sqrt(10485760 / (w * h)),
    );
    return [Math.floor(w * scale), Math.floor(h * scale)];
  }
  function capture() {
    if (s.video && (s.media.readyState < 2 || s.media.seeking))
      throw Error("badFile");
    const [w, h] = dimensions();
    const img = canvas();
    img.width = w;
    img.height = h;
    const ctx = img.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(s.media, 0, 0, w, h);
    return img;
  }
  function sampleFrame(second) {
    const frame = s.examples.examples[s.item.key][second];
    if (
      !frame ||
      frame.width !== s.source.width ||
      frame.height !== s.source.height
    )
      throw Error("invalid");
    return frame;
  }
  function showSaved(pos, slot) {
    s.second = pos;
    s.actual = false;
    s.row = sampleFrame(pos);
    s.selection = C.clamp(
      slot ?? (s.item.key === "road" ? 2 : 0),
      0,
      Math.max(0, s.row.slots.length - 1),
    );
    s.fail = false;
    s.note = null;
  }
  async function seekMedia(second, exact) {
    const target = Math.min(
      s.length - 0.001,
      Math.max(0, second + (exact ? 0.0125 : 0)),
    );
    if (Math.abs(target - s.media.currentTime) < 0.0005 && !s.media.seeking)
      return;
    const waiting = waitFor(s.media, "seeked");
    s.media.currentTime = target;
    await waiting;
  }
  async function open(kind, value, at = 0, slot) {
    reset();
    const gen = epoch;
    s.kind = kind;
    s.pending = true;
    s.note = [kind === "camera" ? "permission" : "opening"];
    if (kind === "sample")
      s.item = s.catalog.sources.find((item) => item.key === value);
    U.display(s);
    try {
      if (kind === "camera") {
        if (!navigator.mediaDevices?.getUserMedia) throw Error("blocked");
        syncLink();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (gen !== epoch || document.hidden) {
          stream.getTracks().forEach((track) => track.stop());
          if (gen === epoch) cameraLost("hidden");
          return;
        }
        s.stream = stream;
        s.video = true;
        const track = stream.getVideoTracks()[0];
        const gone = () => {
          if (gen === epoch) cameraLost();
        };
        track.addEventListener("ended", gone);
        track.addEventListener("mute", gone);
        stream.addEventListener("inactive", gone);
        const el = (s.media = video());
        el.addEventListener("error", gone);
        el.addEventListener("ended", gone);
        el.srcObject = stream;
        pulse = watchCamera(el, stream, track, gen);
        await Promise.all([el.play(), pulse.first]);
        if (gen !== epoch) return;
        if (!pulse?.valid()) return cameraLost();
      } else {
        if (!s.item) {
          syncLink();
          if (
            !value ||
            (!/^video\//.test(value.type) &&
              !/^image\/(png|jpeg|webp|avif)$/.test(value.type))
          )
            throw Error("badFile");
          s.objectURL = URL.createObjectURL(value);
        }
        const src = s.item ? s.item.path : s.objectURL;
        s.video = s.item
          ? Boolean(s.item.seconds)
          : value.type.startsWith("video/");
        const el = (s.media = s.video ? video() : new Image());
        const ready = waitFor(el, s.video ? "loadeddata" : "load", 30000);
        el.src = src;
        if (s.video) el.load();
        await ready;
        if (gen !== epoch) return;
        if (s.video) {
          s.length = s.item ? s.item.seconds : el.duration;
          if (!Number.isFinite(s.length) || s.length < 0.02)
            throw Error("badFile");
          await seekMedia(at, !!s.item);
          if (gen !== epoch) return;
          el.addEventListener("error", () => {
            if (gen === epoch) mediaError("badFile");
          });
        }
      }
      s.source = capture();
      s.hasImage = true;
      s.pending = false;
      s.note = null;
      if (s.item) showSaved(at, slot);
      syncLink();
      U.display(s);
      if (kind === "camera") previewCamera(gen);
    } catch (e) {
      if (gen === epoch && e.message !== "interrupted")
        mediaError(
          kind === "camera"
            ? "blocked"
            : kind === "sample"
              ? "invalid"
              : "badFile",
        );
    }
  }
  function previewCamera(gen) {
    if (gen !== epoch || s.kind !== "camera" || s.busy || s.actual || s.playing)
      return;
    if (s.media.readyState >= 2) {
      const output = id("Scene");
      output
        .getContext("2d")
        .drawImage(s.media, 0, 0, output.width, output.height);
    }
    task = setTimeout(() => previewCamera(gen), 70);
  }

  // Never draw an old set of results on a newer frame. Between samples the
  // last completed image and its own boxes remain a single frozen pair.
  async function runFrame(continuous = false) {
    if (s.busy || s.pending || !s.hasImage) return;
    const gen = epoch,
      sequence = ++request;
    const model = s.model,
      base = s.base,
      cam = s.kind === "camera";
    if (cam) {
      if (!pulse?.valid()) return cameraLost();
      if (pulse.used === pulse.count()) return;
    }
    const fresh = () => gen === epoch && sequence === request;
    const trackTime = s.video && !cam ? s.media.currentTime : 0;
    const gpu = id("GPU").checked;
    const prior = s.row?.slots[s.selection]?.[1];
    const sameMoment =
      !continuous &&
      s.kind !== "camera" &&
      (!s.video || Math.abs(trackTime - s.second) < 0.026);
    s.busy = true;
    s.fail = false;
    if (!continuous || !s.actual) {
      s.row = null;
      s.actual = false;
      s.note = ["inference"];
      U.display(s);
    } else U.notices(s);
    try {
      await running.start(model, gpu);
      if (!fresh()) return;
      if (cam && !pulse?.valid()) return cameraLost();
      if (cam) pulse.used = pulse.count();
      if (!continuous || !s.actual) status(["inference"]);
      const second = s.video && !cam ? s.media.currentTime : 0;
      const shot = capture();
      const input = shot
        .getContext("2d", { willReadFrequently: true })
        .getImageData(0, 0, shot.width, shot.height);
      const row = await running.frame(input, base);
      if (!fresh()) return;
      if (cam && !pulse?.valid()) return cameraLost();
      const overlaps =
        sameMoment && prior ? row.slots.map(([, b]) => C.iou(prior, b)) : [];
      const index =
        overlaps.length && Math.max(...overlaps) >= 0.5
          ? overlaps.indexOf(Math.max(...overlaps))
          : 0;
      const backend =
        running.backend === "webgpu+wasm" ? "WebGPU + WASM" : "WASM";
      Object.assign(s, {
        source: shot,
        row,
        actual: true,
        busy: false,
        note: null,
        fail: false,
        second,
        selection: index,
        backend,
        fallback: running.fallback.map((x) => modelNames[x]).join(", "),
      });
      U.display(s);
      syncLink();
    } catch (e) {
      if (!fresh()) return;
      const msg = ["network", "timeout", "integrity", "unsupported"].includes(
        e.message,
      )
        ? e.message
        : "unsupported";
      if (cam) {
        cameraLost(msg);
        return;
      }
      s.busy = false;
      s.actual = false;
      stopPlaying();
      running.stop();
      s.row = null;
      s.fail = true;
      s.note = [msg];
      U.display(s);
    }
  }
  function interrupt() {
    const cam = s.kind === "camera";
    if (cam) {
      cameraLost("interrupted");
      return;
    }
    stopPlaying();
    abortWork();
    running.stop();
    s.row = null;
    s.actual = false;
    s.note = ["interrupted"];
    s.fail = false;
    U.display(s);
  }
  async function seek(seconds, saved, slot, fromPlay = false) {
    if (!s.video || s.kind === "camera" || !s.media || !s.hasImage) return;
    if (!fromPlay) stopPlaying();
    abortWork();
    stopWait();
    const gen = epoch,
      version = ++request;
    const shouldRun = s.actual && !saved;
    const target = saved
      ? C.clamp(Math.floor(seconds), 0, s.length - 1)
      : C.clamp(seconds, 0, s.length - 0.02);
    s.pending = true;
    s.seeking = false;
    // Leave the previous still visible, but clear all boxes while decoding.
    s.row = null;
    s.note = ["opening"];
    if (!fromPlay) U.display(s);
    try {
      await seekMedia(target, saved);
      if (gen !== epoch || version !== request) return;
      s.source = capture();
      s.second = target;
      s.note = null;
      s.pending = false;
      if (saved) showSaved(target, slot);
      else {
        s.actual = false;
        s.fail = false;
        s.row = null;
        s.selection = 0;
      }
      U.display(s);
      if (shouldRun) await runFrame();
      if (!fromPlay) syncLink();
    } catch (e) {
      if (gen === epoch && version === request && e.message !== "interrupted")
        mediaError("badFile");
    }
  }
  function replay() {
    if (!s.item) return;
    abortWork();
    running.stop();
    stopPlaying();
    if (s.video) {
      const at = Math.floor(s.second);
      return seek(at, true, Math.abs(s.second - at) < 0.026 ? s.selection : 0);
    }
    showSaved(0, s.selection);
    U.display(s);
    syncLink();
  }
  function pause() {
    stopPlaying();
    if (s.busy) {
      abortWork();
      s.note = null;
    }
    if (s.kind === "camera") {
      cameraLost("interrupted");
      return;
    }
    if (
      s.video &&
      !s.item &&
      !s.actual &&
      s.media.readyState >= 2 &&
      !s.media.seeking
    ) {
      s.second = s.media.currentTime;
      s.source = capture();
    }
    U.display(s);
    syncLink();
  }
  async function play() {
    if (s.playing) {
      pause();
      return;
    }
    if (s.pending || s.busy || !s.hasImage) return;
    const cam = s.kind === "camera";
    const saved = s.item && !s.actual && !cam;
    const stream = cam || s.actual;
    const version = ++cycle;
    s.playing = true;
    clearTimeout(task);
    U.notices(s);
    const valid = () => version === cycle && s.playing;
    if (saved) {
      if (s.second >= s.length - 1) await seek(0, true, 0, true);
      async function step() {
        if (!valid()) return;
        const start = performance.now();
        if (s.second >= s.length - 1) {
          pause();
          return;
        }
        await seek(s.second + 1, true, 0, true);
        if (valid())
          task = setTimeout(
            step,
            Math.max(25, 1000 - (performance.now() - start)),
          );
      }
      if (valid()) task = setTimeout(step, 850);
      return;
    }
    if (!cam) {
      try {
        if (s.media.ended || s.media.currentTime >= s.length - 0.03)
          await seekMedia(0, false);
        if (!valid()) return;
        await s.media.play();
      } catch {
        if (valid()) mediaError("badFile");
        return;
      }
    }
    const step = async () => {
      if (!valid()) return;
      if (!cam && s.media.ended) {
        pause();
        return;
      }
      if (s.media.readyState >= 2 && !s.media.seeking) {
        if (stream) await runFrame(true);
        else {
          s.second = s.media.currentTime;
          const output = id("Scene");
          output
            .getContext("2d")
            .drawImage(s.media, 0, 0, output.width, output.height);
          U.timeline(s);
        }
      }
      if (valid()) task = setTimeout(step, stream ? 55 : 40);
    };
    await step();
  }
  function configuration() {
    stopPlaying();
    abortWork();
    running.stop();
    s.model = id("Model").value;
    s.base = id("Base").value;
    s.note = null;
    s.fail = false;
    if (s.pending || !s.hasImage) return;
    if (s.item) {
      if (s.video && s.actual) {
        replay();
        return;
      }
      showSaved(Math.floor(s.second), s.selection);
    } else {
      s.row = null;
      s.actual = false;
      if (s.video && s.media.readyState >= 2) {
        s.source = capture();
        s.second = s.kind === "camera" ? 0 : s.media.currentTime;
      }
      if (s.kind === "camera") previewCamera(epoch);
    }
    U.display(s);
    syncLink();
  }
  function choose(event) {
    const button = event.target.closest("button[data-index]");
    if (!button || !s.row) return;
    const i = Number(button.dataset.index);
    if (!s.row.slots[i]) return;
    if (s.playing && !s.busy && s.kind !== "camera") pause();
    s.selection = i;
    s.overlay = true;
    U.display(s);
    syncLink();
    if (
      matchMedia("(max-width: 920px)").matches &&
      !document.body.classList.contains("fl-large")
    ) {
      const top = id("Viewport").getBoundingClientRect().top;
      const bottom = id("Sides").getBoundingClientRect().bottom;
      if (bottom > innerHeight && top > 30)
        window.scrollBy({
          top: top - 14,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
    }
  }
  function expand() {
    const large = document.body.classList.toggle("fl-large");
    U.title(id("Expand"), large ? "collapse" : "expand");
    U.icon(id("Expand").firstElementChild, large ? "collapse" : "expand");
    id("Expand").focus({ preventScroll: true });
    id("Viewport").parentElement.scrollIntoView({ block: "nearest" });
  }

  function bind() {
    id("Examples").onclick = (e) => {
      const item = e.target.closest("[data-source]")?.dataset.source;
      if (item) open("sample", item, item === "bridge" ? 9 : 0);
    };
    for (const el of [id("Pins"), id("Numbers")]) el.onclick = choose;
    id("Overlay").onclick = () => {
      s.overlay = !s.overlay;
      U.display(s);
    };
    id("Expand").onclick = expand;
    id("File").onclick = () => id("Picker").click();
    id("Picker").onchange = (e) => {
      const file = e.target.files?.[0];
      if (file) open("file", file);
    };
    id("Camera").onclick = () =>
      s.kind === "camera" ? cameraLost("interrupted") : open("camera");
    id("Model").onchange = configuration;
    id("Base").onchange = configuration;
    id("GPU").onchange = () => {
      running.stop();
      if (s.kind === "camera" && s.playing) configuration();
      else if (s.playing) pause();
    };
    id("Run").onclick = async () => {
      if (s.busy || (s.playing && s.actual)) {
        interrupt();
        return;
      }
      if (s.kind === "camera") return play();
      if (s.playing) pause();
      await runFrame();
    };
    id("Recorded").onclick = replay;
    id("Play").onclick = play;
    id("Prev").onclick = () => seek(s.second - 1, !!s.item && !s.actual);
    id("Next").onclick = () => seek(s.second + 1, !!s.item && !s.actual);
    id("Seek").oninput = (e) => {
      stopPlaying();
      abortWork();
      s.seeking = true;
      const saved = !!s.item && !s.actual;
      s.row = null;
      U.display(s);
      clearTimeout(scrub);
      const second = Number(e.target.value);
      scrub = setTimeout(() => seek(second, saved), 90);
    };
    id("Share").onclick = async () => {
      if (!s.item || s.pending) return;
      const gen = epoch,
        link = syncLink();
      try {
        await navigator.clipboard.writeText(link);
        if (gen !== epoch) return;
        id("Status").textContent = t("copied");
        U.icon(id("Share").firstElementChild, "check");
        clearTimeout(toast);
        toast = setTimeout(() => {
          U.notices(s);
          U.icon(id("Share").firstElementChild, "link");
        }, 2300);
      } catch {
        if (gen === epoch) prompt(t("share"), link);
      }
    };
    for (const name of ["StudySet", "StudyModel", "StudyClass"])
      id(name).onchange = () => FocusChart.show(t, s.report);
    const apply = () => {
      U.localize(s, true);
      U.display(s);
    };
    window.addEventListener("visionlanguage", apply);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.body.classList.contains("fl-large"))
        expand();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) return;
      if (s.kind === "camera") cameraLost("hidden");
      else if (s.playing) pause();
    });
    document.addEventListener("freeze", () => cameraLost("hidden"));
    window.addEventListener("pagehide", () => {
      reset();
      s.kind = "file";
      U.display(s);
    });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) restoreSample(new URL(location.href));
    });
  }
  function restoreSample(url) {
    const key = url.searchParams.get("sample");
    const sample = s.catalog.sources.some((x) => x.key === key) ? key : "road";
    const seconds = sample === "bridge" ? integer(url, "at", 0, 11, 9) : 0;
    const slot = integer(url, "slot", 1, 4, sample === "road" ? 3 : 1) - 1;
    return open("sample", sample, seconds, slot);
  }
  async function readJSON(path, expected) {
    const resp = await fetch(path, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!resp.ok) throw Error("invalid");
    const bytes = await resp.arrayBuffer();
    if (!crypto.subtle) throw Error("unsupported");
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
    if (hash !== expected) throw Error("integrity");
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function init() {
    U.localize(s);
    id("Model").value = s.model;
    id("Base").value = s.base;
    id("GPU").checked = !!navigator.gpu;
    for (const key of ["Camera", "File", "Share", "Expand", "Overlay"])
      id(key).disabled = true;
    try {
      [s.catalog, s.examples, s.report] = await Promise.all([
        readJSON(
          "media/focus-sources.json",
          "703accd70551b0ca61cc7a33ec5e9c33456c29c2a30d02d141d02785d8452490",
        ),
        readJSON(
          "outputs/focus-examples.json",
          "afd656422d75a7671819836deb556421b1687e078bb3f455fbd74176536c1810",
        ),
        readJSON(
          "outputs/focus-study.json",
          "72da5805d12af039e7fa9861ea6944c3d1e327285317ebf1e86ab445a2bd11f4",
        ),
      ]);
      C.check(
        s.examples.sources ===
          "703accd70551b0ca61cc7a33ec5e9c33456c29c2a30d02d141d02785d8452490" &&
          s.examples.plan === s.report.plan,
      );
      codeReady();
    } catch (e) {
      const problem = ["integrity", "unsupported"].includes(e.message)
        ? e.message
        : "invalid";
      id("Status").textContent = t(problem);
      id("Status").classList.add("fl-error");
      id("Curtain").textContent = t(problem);
    }
  }
  function codeReady() {
    id("File").disabled = false;
    id("Camera").disabled = false;
    U.setup(s);
    U.localize(
      s,
      !!document
        .getElementById("demo-menu")
        ?.shadowRoot?.getElementById("locale")?.value &&
        !!window.localizeVision,
    );
    bind();
    restoreSample(initial).then(() => {
      if (location.hash === "#results")
        requestAnimationFrame(() =>
          document.getElementById("results").scrollIntoView({ block: "start" }),
        );
    });
  }
  init();
})();
