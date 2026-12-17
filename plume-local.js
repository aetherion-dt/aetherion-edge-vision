// Model downloads are opt-in. A file, track, object URL or filename never enters a share link.
"use strict";
window.PlumeLocal = ({
  $,
  set,
  t,
  link,
  option,
  pressed,
  s,
  sides,
  info,
  scenes,
  title,
  draw: paint,
  resetZoom,
  credit,
}) => {
  const C = PlumeCore,
    P = PlumePaint;
  const offline = !!document.querySelector('meta[name="edge-local"]');
  const files = new Map();
  let mode = "example",
    movie = null,
    backend = "auto",
    status = "ready",
    statusKey = "",
    job = null,
    built = false;
  let n = 0,
    position = 0;
  const names = () => Array.from(new Set(s.models));
  const current = (r) =>
    job === r && s.view === "local" && !r.controller.signal.aborted;
  function message(code, key = "") {
    status = code;
    statusKey = key;
    if (built) {
      const msg = t(status, statusKey ? { model: title(statusKey) } : {});
      if ($("Status").textContent !== msg) set("Status", msg);
      $("Status").dataset.error = String(
        [
          "runError",
          "engineError",
          "wrongModel",
          "inputLost",
          "cameraStopped",
          "sourceFailed",
          "cameraError",
        ].includes(code),
      );
    }
  }
  function empty() {
    s.image = s.scores = s.ms = s.engines = null;
    s.pending = false;
    s.bad = false;
    if (built) {
      $("LiveMeter").replaceChildren();
      $("Reference").replaceChildren();
      $("Current").textContent = "";
      for (const k of sides) {
        const cv = $(k + "Canvas");
        if (cv) cv.width = cv.width;
        $(k + "Result")?.replaceChildren();
      }
    }
  }
  function close(alsoFiles) {
    const r = job;
    job = null;
    if (r) {
      clearTimeout(r.timeout);
      r.controller.abort();
      r.cancel?.();
      r.worker?.terminate();
      if (r.frameId !== null) {
        if (r.v.cancelVideoFrameCallback)
          r.v.cancelVideoFrameCallback(r.frameId);
        else cancelAnimationFrame(r.frameId);
      }
      r.v.pause();
      for (const track of r.stream?.getTracks() || []) track.stop();
      r.v.srcObject = null;
      r.v.removeAttribute("src");
      r.v.load();
      if (r.url) URL.revokeObjectURL(r.url);
    }
    empty();
    n = 0;
    position = 0;
    if (built) {
      $("Scrub").value = 0;
      $("Timeline").hidden = true;
    }
    if (alsoFiles) {
      files.clear();
      movie = null;
      mode = "example";
      if (built)
        for (const input of $("Device").querySelectorAll('input[type="file"]'))
          input.value = "";
    }
    if (s.view === "local") resetZoom();
  }
  function release() {
    close(true);
    status = "ready";
    statusKey = "";
  }
  function reset(reason = "ready", all = false) {
    close(all);
    message(reason);
    if (s.view === "local") {
      draw();
      paint();
    }
  }
  function interrupt() {
    if (job || movie || files.size) reset("tabLeft", true);
  }
  function guard(r, k) {
    if (!current(r)) return;
    reset(k);
  }
  function build() {
    if (built) return;
    built = true;
    const labels = ["example", "movie", "webcam"];
    $("Device").innerHTML = `<div class="pl-inputs">
 <div class="pl-switch" role="group" id="plKinds">${labels.map((k) => `<button type="button" data-kind="${k}" data-local="${k}"></button>`).join("")}</div>
 <label class="pl-tight" id="plExample"><span data-local="samples"></span><select id="plLocalClip"></select></label>
 <div id="plFile"><label class="pl-file">
 <span id="plMovieText"></span><input id="plMovie" type="file" accept="video/*"/></label></div>
 <label class="pl-tight"><span data-local="engine"></span><select id="plEngine"><option value="auto">WebGPU + WASM</option><option>WASM</option></select></label>
 </div>
 <div id="plNeedGraph"></div>
 <p id="plDownload"></p>
 <div class="pl-live-controls"><button class="pl-primary" id="plStart" type="button"></button>
 <button id="plClear" type="button" data-local="stop"></button>
 <strong id="plStatus" role="status"></strong><span id="plLiveMeter"></span></div>
 <div class="pl-position" id="plTimeline">
 <button id="plStream" type="button" data-local="play"></button>
 <input type="range" id="plScrub" min="0" max="1" step="0.05" value="0"/>
 <output id="plCurrent" for="plScrub"></output></div>`;
    for (const b of $("Kinds").querySelectorAll("button"))
      b.onclick = () => {
        if (mode === b.dataset.kind) return;
        close(false);
        mode = b.dataset.kind;
        movie = null;
        $("Movie").value = "";
        message("ready");
        draw();
        paint();
      };
    $("Engine").onchange = (e) => {
      backend = e.target.value === "auto" ? "auto" : "cpu";
      reset();
    };
    $("Movie").onchange = (e) => {
      movie = e.target.files?.[0] || null;
      e.target.value = "";
      reset();
    };
    $("LocalClip").onchange = (e) => {
      s.clip = e.target.value;
      s.tick = 15;
      reset();
    };
    $("Start").onclick = start;
    $("Clear").onclick = () => reset("ready", true);
    $("Stream").onclick = () => stream(job);
    $("Scrub").oninput = (e) => {
      if (job && !job.running)
        set("Current", Number(e.target.value).toFixed(2) + " s");
    };
    $("Scrub").onchange = (e) => {
      const r = job;
      if (!r || !r.ready || r.running) return;
      r.goal = Number(e.target.value);
      r.token++;
      if (!r.pending) still(r);
    };
  }
  function refs() {
    const box = $("Reference");
    box.replaceChildren();
    if (
      mode !== "example" ||
      !job ||
      !s.scores ||
      job.running ||
      job.at === null
    )
      return;
    const target = scenes.clips[job.key].scores;
    const values = s.models.map((k, i) => {
      const or = target[k][s.task][job.at][0],
        now = s.scores[k][s.task][0];
      return `<div data-side="${sides[i]}"><strong>${sides[i]}</strong><span>${t("recorded")} <b>${(or / 10000).toFixed(4)}</b></span><span>${t("directLabel")} <b>${(now / 10000).toFixed(4)}</b></span></div>`;
    });
    box.innerHTML = values.join("") + `<p>${t("bothData")}</p>`;
  }
  function controls() {
    if (!built) return;
    const hasSource = mode !== "movie" || movie;
    const can = names().every((k) => info.models[k].path || files.has(k));
    $("Start").disabled = !!job || !hasSource || !can;
    $("Clear").disabled = !(job || movie || files.size);
    $("Timeline").hidden = mode === "webcam" || !job?.ready;
    $("Stream").disabled = !job?.ready || (!job.running && job.pending);
    $("Scrub").disabled = !!job?.running;
    set("Start", t(mode === "webcam" ? "startCamera" : "start"));
    set("Stream", t(job?.running ? "pause" : "play"));
    set("MovieText", t(movie ? "fileSet" : "loadMovie"));
    if (!job && ["ready", "needMovie", "needModel"].includes(status))
      message(!hasSource ? "needMovie" : !can ? "needModel" : "ready");
  }
  function draw() {
    if (s.view !== "local") return;
    build();
    $("DeviceNote").innerHTML =
      `<div id="plReference"></div><p id="plLiveCredit" hidden></p><p>${t("privacy")}</p><p>${t("warm")} ${t("engineNote")}</p><p>${t("fileHint")}</p>`;
    if (mode === "example") {
      $("LiveCredit").hidden = false;
      credit($("LiveCredit"), s.clip);
    }
    for (const e of $("Device").querySelectorAll("[data-local]"))
      e.textContent = t(e.dataset.local);
    for (const b of $("Kinds").querySelectorAll("button"))
      pressed(b, b.dataset.kind === mode);
    $("Kinds").setAttribute("aria-label", t("input"));
    $("Scrub").setAttribute("aria-label", t("time"));
    $("Example").hidden = mode !== "example";
    $("File").hidden = mode !== "movie";
    $("LocalClip").replaceChildren(...info.scenes.map((k) => option(k, t(k))));
    $("LocalClip").value = s.clip;
    $("Engine").value = backend === "auto" ? "auto" : "WASM";
    const keys = names().filter((k) => !info.models[k].path);
    const need = $("NeedGraph");
    need.replaceChildren();
    need.hidden = !keys.length;
    if (keys.length) {
      const p = document.createElement("p");
      p.append(
        t("localOnly") + " ",
        link($("Guide").href, t("publicRead") + " ↗"),
      );
      need.append(p);
      for (const k of keys) {
        const label = document.createElement("label");
        label.className = "pl-file";
        label.textContent =
          title(k) + " · " + t(files.has(k) ? "verified" : "modelFile");
        const file = document.createElement("input");
        file.type = "file";
        file.accept = ".onnx";
        file.dataset.graph = k;
        file.onchange = () => {
          const v = file.files?.[0];
          if (!v) return;
          files.delete(k);
          if (v.size === info.models[k].bytes) files.set(k, v);
          reset(files.has(k) ? "ready" : "wrongModel");
        };
        label.append(file);
        need.append(label);
      }
    }
    const total = names().reduce(
      (sum, k) => sum + (info.models[k].path ? info.models[k].bytes : 0),
      0,
    );
    const runtime = (gpu) =>
      Object.keys(info.runtime)
        .filter((k) =>
          gpu
            ? k.includes("asyncify") || k.includes("webgpu")
            : !k.includes("asyncify") && !k.includes("webgpu"),
        )
        .reduce((sum, key) => sum + info.runtime[key][0], 0);
    const mb = Math.ceil(
      (total + runtime(false) + (backend === "auto" ? runtime(true) : 0)) / 1e6,
    );
    set(
      "Download",
      offline ? t("offline") : t("network") + " " + t("download", { mb }) + ".",
    );
    message(status, statusKey);
    controls();
    refs();
    if (n) set("LiveMeter", t("activeCount", { n }));
  }
  function request(r, msg, transfer = [], ms = 180000) {
    return new Promise((resolve, reject) => {
      const w = r.worker;
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        r.cancel = null;
        w.onmessage = w.onerror = w.onmessageerror = null;
        if (error) reject(Error(error));
        else resolve(value);
      };
      const timer = setTimeout(
        () => finish(msg.type === "init" ? "engineError" : "runError"),
        ms,
      );
      r.cancel = () => finish("cancelled");
      w.onerror = (e) => {
        e.preventDefault();
        finish(msg.type === "init" ? "engineError" : "runError");
      };
      w.onmessageerror = () => finish("runError");
      w.onmessage = ({ data: d }) => {
        if (!current(r)) return finish("cancelled");
        if (d.type === "stage") {
          message(
            {
              model: "loadingGraph",
              setup: "creating",
              runtime: "loadingEngine",
            }[d.stage],
            d.key,
          );
          return;
        }
        if (d.type === "error")
          return finish(
            d.stage === "local"
              ? "wrongModel"
              : d.stage === "infer"
                ? "runError"
                : "engineError",
          );
        if (
          msg.type === "init"
            ? d.type !== "ready"
            : d.type !== "result" || d.tick !== msg.tick
        )
          return finish("runError");
        finish(null, d);
      };
      try {
        w.postMessage(msg, transfer);
      } catch {
        finish("runError");
      }
    });
  }
  async function launch(r, gpu) {
    r.worker = new Worker("plume-worker.js");
    const local = {};
    for (const k of names()) if (files.has(k)) local[k] = files.get(k);
    try {
      await request(r, { type: "init", names: names(), local, gpu });
    } catch (e) {
      if (!current(r) || !gpu || e.message !== "engineError") throw e;
      r.worker.terminate();
      await launch(r, false);
    }
  }
  async function camera(r) {
    message("waitingCamera");
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { width: { ideal: 960 }, height: { ideal: 540 } },
    });
    if (!current(r)) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    r.stream = stream;
    const track = stream.getVideoTracks()[0];
    C.check(track && track.readyState === "live");
    for (const name of ["ended", "mute"])
      track.addEventListener(name, () => guard(r, "cameraStopped"), {
        signal: r.controller.signal,
      });
    stream.addEventListener("inactive", () => guard(r, "cameraStopped"), {
      signal: r.controller.signal,
    });
    // A granted camera can stall even before play() resolves.
    r.timeout = setTimeout(() => guard(r, "inputLost"), 2500);
    r.v.srcObject = stream;
    await r.v.play();
    if (!current(r)) return;
    if (r.v.readyState < 2)
      await P.event(r.v, "loadeddata", r.controller.signal);
    if (!current(r)) return;
    r.ready = r.running = true;
    message("inferenceLive");
    controls();
    next(r);
  }
  async function playback(r) {
    const signal = r.controller.signal;
    message("prep");
    const clip = scenes.clips[r.key];
    const data =
      mode === "movie"
        ? movie
        : new Blob(
            [
              await C.fetchBytes(
                "media/" + r.key + ".mp4",
                clip.sha256,
                0,
                signal,
              ),
            ],
            { type: "video/mp4" },
          );
    if (!current(r)) return;
    r.url = URL.createObjectURL(data);
    const v = r.v;
    const wait = Promise.all([
      P.event(v, "loadeddata", signal, 30000),
      mode === "example" ? P.first(v, signal) : null,
    ]);
    v.src = r.url;
    await wait;
    if (!current(r)) return;
    C.check(
      Number.isFinite(v.duration) &&
        v.duration > 0 &&
        v.videoWidth &&
        v.videoHeight,
    );
    if (mode === "example")
      C.check(
        v.videoWidth === 960 &&
          v.videoHeight === 540 &&
          Math.abs(v.duration - clip.frames / 20) < 0.002,
      );
    v.addEventListener(
      "ended",
      () => {
        if (current(r)) {
          r.running = false;
          message("ended");
          controls();
        }
      },
      { signal },
    );
    v.addEventListener("error", () => guard(r, "sourceFailed"), { signal });
    r.ready = true;
    r.goal = mode === "example" ? s.tick / 5 : 0;
    $("Scrub").step = mode === "example" ? 0.2 : 0.05;
    $("Scrub").max =
      mode === "example"
        ? (clip.frames / 4 - 1) / 5
        : Math.max(0, v.duration - 0.01);
    $("Scrub").value = r.goal;
    await still(r);
  }
  async function analyse(r, at, record) {
    const token = r.token,
      start = performance.now();
    const image = P.frame(r.v);
    const pixels = image
      .getContext("2d")
      .getImageData(0, 0, image.width, image.height);
    const result = await request(
      r,
      { type: "infer", tick: ++r.id, image: pixels },
      [pixels.data.buffer],
      35000,
    );
    if (!current(r) || token !== r.token) return;
    if (mode === "webcam" && performance.now() - start > 2500) {
      guard(r, "inputLost");
      return;
    }
    n++;
    s.image = image;
    s.pending = false;
    s.scores = result.scores;
    s.ms = result.ms;
    s.engines = result.engines;
    position = at;
    r.at = record;
    set("LiveMeter", t("activeCount", { n }));
    if (mode !== "webcam") {
      $("Scrub").value = position;
      set("Current", position.toFixed(2) + " s");
      if (mode === "example" && record !== null) s.tick = record;
    }
    paint();
    refs();
  }
  async function still(r) {
    if (!current(r) || r.running || r.pending) return;
    r.pending = true;
    controls();
    try {
      while (current(r)) {
        const v = r.v,
          token = r.token;
        let at = r.goal,
          record = null;
        if (mode === "example") {
          record = C.clamp(
            Math.round(at * 5),
            0,
            scenes.clips[r.key].frames / 4 - 1,
          );
          at = record / 5;
        }
        empty();
        s.pending = true;
        paint();
        message("prep");
        await P.seek(
          v,
          at + (mode === "example" ? 0.012 : 0),
          r.controller.signal,
          mode === "example" ? at : null,
        );
        if (!current(r)) return;
        if (token !== r.token) continue;
        message("busy");
        await analyse(r, at, record);
        if (!current(r)) return;
        if (token === r.token) break;
      }
      if (current(r)) message("inferenceDone");
    } catch (e) {
      guard(r, e.message === "runError" ? "runError" : "sourceFailed");
    } finally {
      if (current(r)) {
        r.pending = false;
        controls();
      }
    }
  }
  function next(r, fresh = true) {
    if (!current(r) || !r.running) return;
    if (mode === "webcam" && fresh) {
      clearTimeout(r.timeout);
      r.timeout = setTimeout(() => guard(r, "inputLost"), 2500);
    }
    const receive = async (time, meta) => {
      r.frameId = null;
      if (!current(r) || !r.running) return;
      const token = r.token;
      r.pending = true;
      try {
        const at = Number.isFinite(meta?.mediaTime)
          ? meta.mediaTime
          : r.v.currentTime;
        if (mode === "webcam") {
          if (
            r.stream
              ?.getVideoTracks()
              .some((track) => track.muted || track.readyState !== "live")
          ) {
            guard(r, "cameraStopped");
            return;
          }
          // Some live streams report mediaTime=0 throughout. A new presented
          // frame is stronger evidence of delivery than a ticking wall clock.
          const delivered = Number.isSafeInteger(meta?.presentedFrames)
            ? meta.presentedFrames
            : at;
          if (!Number.isFinite(delivered) || delivered <= r.last) {
            r.pending = false;
            next(r, false); // do not extend the watchdog on a repeated callback
            return;
          }
          r.last = delivered;
        }
        await analyse(r, at, null);
        if (!current(r) || token !== r.token) return;
        r.pending = false;
        if (r.running) next(r);
        else controls();
      } catch {
        guard(r, "runError");
      } finally {
        if (current(r) && !r.running && token !== r.token) {
          r.pending = false;
          still(r);
        }
      }
    };
    if ("requestVideoFrameCallback" in r.v)
      r.frameId = r.v.requestVideoFrameCallback(receive);
    else r.frameId = requestAnimationFrame((t) => receive(t, null));
  }
  async function stream(r) {
    if (!r || !current(r) || !r.ready || mode === "webcam") return;
    if (r.running) {
      r.token++;
      r.running = false;
      r.v.pause();
      if (r.frameId !== null) {
        if ("cancelVideoFrameCallback" in r.v)
          r.v.cancelVideoFrameCallback(r.frameId);
        else cancelAnimationFrame(r.frameId);
        r.frameId = null;
      }
      r.goal = Math.min(r.v.currentTime, +$("Scrub").max);
      controls();
      if (!r.pending) await still(r);
      return;
    }
    if (r.pending) return;
    try {
      r.running = true;
      r.at = null;
      controls();
      refs();
      if (r.v.ended) r.v.currentTime = 0;
      await r.v.play();
      if (!current(r) || !r.running) return;
      message("inferenceLive");
      next(r);
    } catch {
      guard(r, "sourceFailed");
    }
  }
  async function start() {
    if (job || s.view !== "local" || document.hidden || $("Start").disabled)
      return;
    empty();
    s.pending = true;
    paint();
    const r = (job = {
      controller: new AbortController(),
      key: s.clip,
      v: P.video(),
      worker: null,
      url: null,
      stream: null,
      pending: false,
      ready: false,
      running: false,
      token: 0,
      id: 0,
      last: -Infinity,
      at: null,
      frameId: null,
    });
    controls();
    message("loadingEngine");
    try {
      await launch(r, backend === "auto");
    } catch (e) {
      guard(r, e.message === "wrongModel" ? "wrongModel" : "engineError");
      return;
    }
    if (!current(r)) return;
    try {
      if (mode === "webcam") await camera(r);
      else await playback(r);
    } catch {
      guard(r, mode === "webcam" ? "cameraError" : "sourceFailed");
    }
  }
  function open() {
    draw();
    paint();
  }
  return { open, draw, release, reset, interrupt };
};
