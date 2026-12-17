// A single, cancellable local run. A new input always gets fresh media,
// a private worker, independent trackers and an empty history.
((root) => {
  "use strict";
  const R = root.CameraReview,
    G = root.CameraGeometry,
    C = root.PlumeCore;
  const problem = (code) =>
    Object.assign(Error("Live input unavailable"), { codeName: code });
  function wipe(canvas) {
    if (!canvas) return;
    canvas.width = canvas.height = 1;
    canvas.getContext("2d")?.clearRect(0, 0, 1, 1);
  }
  function create(input, config, events) {
    const camera = input.kind === "camera";
    const init = { ...config };
    const media = document.createElement("video");
    media.autoplay = false;
    media.muted = true;
    media.playsInline = true;
    media.preload = "auto";
    media.setAttribute("muted", "");
    media.setAttribute("playsinline", "");
    const cancel = new AbortController();
    const listen = (el, type, handler) =>
      el.addEventListener(type, handler, { signal: cancel.signal });
    let worker = null,
      pending = null,
      object = null,
      stream = null,
      ready = false,
      closed = false,
      serial = 0;
    let completed = null,
      scratch = null,
      scorer = R.evaluator(config);
    let ticket = 0,
      busy = false,
      job = null,
      newFrame = 0,
      guard = 0,
      mediaWatch = 0;
    let playing = false,
      ended = false,
      wall = [],
      lastVideo = -1,
      atWall = 0;
    let pendingClock = null,
      decoded = null;
    function followPresentation() {
      if (closed || !media.requestVideoFrameCallback) return;
      pendingClock = media.requestVideoFrameCallback((_, info) => {
        if (closed) return;
        decoded = Number.isFinite(info.mediaTime) ? info.mediaTime : null;
        followPresentation();
      });
    }
    const stamp = () => decoded ?? media.currentTime;
    let engine = "",
      duration = 0;
    function close() {
      if (closed) return;
      closed = true;
      ready = false;
      playing = false;
      job = null;
      ticket++;
      clearTimeout(guard);
      clearInterval(mediaWatch);
      if (newFrame) cancelAnimationFrame(newFrame);
      if (pendingClock !== null) media.cancelVideoFrameCallback?.(pendingClock);
      cancel.abort();
      worker?.terminate();
      worker = null;
      pending?.reject(problem("stopped"));
      pending = null;
      media.pause();
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      media.srcObject = null;
      media.removeAttribute("src");
      media.load();
      if (object) URL.revokeObjectURL(object);
      object = null;
      wipe(completed?.shot);
      wipe(scratch);
      scratch = null;
      completed = null;
      scorer = null;
      wall = [];
      input = null;
    }
    function fail(key) {
      if (closed) return;
      close();
      events.failed(key);
    }
    function progress(key, index = 0) {
      if (!closed) events.phase(key, index);
    }
    const active = (k) => !closed && ticket === k;
    function arm() {
      clearTimeout(guard);
      guard = setTimeout(() => fail("timeout"), 90000);
    }
    function ask(cmd, transfer = []) {
      if (closed || pending || !worker)
        return Promise.reject(problem("failure"));
      arm();
      return new Promise((ok, reject) => {
        pending = { ok, reject };
        worker.postMessage({ ...cmd, serial: ++serial }, transfer);
      });
    }
    async function models() {
      worker = new Worker("camera-worker.js");
      worker.onerror = (e) => {
        e.preventDefault();
        fail("noRuntime");
      };
      worker.onmessageerror = () => fail("failure");
      worker.onmessage = ({ data: d }) => {
        if (closed) return;
        if (!pending || d.serial !== serial) return fail("failure");
        if (d.type === "progress") {
          arm();
          return progress(
            d.stage === "model" ? "modelLoading" : d.stage,
            d.index,
          );
        }
        if (d.type === "error") {
          return fail(
            d.stage === "model"
              ? "noModel"
              : d.stage === "predict"
                ? "failure"
                : "noRuntime",
          );
        }
        const { ok } = pending;
        pending = null;
        clearTimeout(guard);
        ok(d);
      };
      const keys = R.keys(init);
      const info = await ask({ type: "init", keys, engine: init.engine });
      if (info.type !== "ready" || keys.join() !== info.keys.join())
        throw problem("failure");
      engine = info.engine;
    }
    function waitFor(name, deadline = 24000) {
      return new Promise((ok, no) => {
        function clear() {
          media.removeEventListener(name, success);
          cancel.signal.removeEventListener("abort", abort);
          clearTimeout(timer);
        }
        function success() {
          clear();
          ok();
        }
        function abort() {
          clear();
          no(problem("stopped"));
        }
        const timer = setTimeout(() => {
          clear();
          no(problem("format"));
        }, deadline);
        cancel.signal.addEventListener("abort", abort, { once: true });
        media.addEventListener(name, success, { once: true });
      });
    }
    async function cameraInput() {
      progress("request");
      let received;
      try {
        received = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      } catch {
        throw problem("denied");
      }
      if (closed) {
        received.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = received;
      const track = stream.getVideoTracks()[0];
      if (!track || track.readyState !== "live") throw problem("lost");
      listen(track, "ended", () => fail("lost"));
      listen(track, "mute", () => fail("lost"));
      listen(stream, "inactive", () => fail("lost"));
      media.srcObject = stream;
      await media.play();
      if (closed) return;
      atWall = performance.now();
      mediaWatch = setInterval(() => {
        if (closed) return;
        if (track.readyState !== "live" || track.muted) return fail("lost");
        const now = performance.now();
        if (playing && !media.paused && lastVideo === stamp()) {
          if (now - atWall > 3000) fail("lost");
        } else {
          lastVideo = stamp();
          atWall = now;
        }
      }, 250);
    }
    async function open() {
      followPresentation();
      if (input.kind !== "sample") {
        listen(document, "visibilitychange", () => {
          if (document.hidden) fail("sleep");
        });
        if (document.hidden) throw problem("sleep");
      }
      listen(media, "error", () => fail(camera ? "lost" : "format"));
      if (camera) await cameraInput();
      else {
        let file = input.file;
        if (input.kind === "sample") {
          progress("sampleLoading");
          const selected = input.clip;
          try {
            const raw = await C.fetchBytes(
              selected.path,
              selected.sha,
              selected.bytes,
              cancel.signal,
            );
            file = new Blob([raw], { type: "video/mp4" });
          } catch {
            throw problem("noSample");
          }
        }
        if (closed) return;
        progress("video");
        object = URL.createObjectURL(file);
        media.src = object;
        media.load();
      }
      if (closed) return;
      if (media.readyState < 2) await waitFor("loadeddata");
      if (!media.videoWidth || !media.videoHeight) throw problem("format");
      duration = camera ? 0 : media.duration;
      if (!Number.isFinite(duration) || (!camera && duration <= 0))
        throw problem("format");
    }
    async function seek(t) {
      t = R.clamp(t, 0, Math.max(0, duration - 0.001));
      if (Math.abs(media.currentTime - t) > 0.0001 || media.seeking) {
        decoded = null;
        const update = waitFor("seeked");
        media.currentTime = t;
        await update;
      }
      if (!closed && media.readyState < 2) await waitFor("loadeddata");
    }
    function capture() {
      const { videoWidth: vw, videoHeight: vh } = media;
      if (!vw || !vh || media.readyState < 2)
        throw problem(camera ? "lost" : "format");
      const scale = Math.min(
        1,
        1920 / Math.max(vw, vh),
        Math.sqrt((1920 * 1080) / (vw * vh)),
      );
      const w = Math.max(1, Math.floor(vw * scale)),
        h = Math.max(1, Math.floor(vh * scale));
      const canvas = scratch || document.createElement("canvas");
      scratch = canvas;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext("2d", {
        willReadFrequently: true,
        alpha: false,
      });
      ctx.drawImage(media, 0, 0, w, h);
      return canvas;
    }
    function reset() {
      wall = [];
      scorer = R.evaluator(config);
      events.reset();
    }
    function setStatus(key) {
      events.status({ key, playing, ended, engine, duration, camera });
    }
    function queue(action) {
      if (!ready || closed) return;
      if (newFrame) cancelAnimationFrame(newFrame);
      newFrame = 0;
      ticket++;
      job = { ...action, seq: ticket };
      pump();
    }
    function pause() {
      if (!ready || closed || !completed) return;
      ticket++;
      job = null;
      if (newFrame) cancelAnimationFrame(newFrame);
      playing = false;
      media.pause();
      wall = [];
      setStatus("pauseNote");
    }
    function schedule(seq) {
      if (!active(seq) || !playing) return;
      if (!camera && config.fixed) {
        const next = completed.t + 0.2;
        if (next < duration - 0.0001)
          return queue({ jump: next, resume: true, advance: true });
        ended = true;
        playing = false;
        setStatus("done");
        return;
      }
      const check = () => {
        newFrame = 0;
        if (!active(seq) || !playing) return;
        if (media.ended) {
          ended = true;
          playing = false;
          setStatus("done");
          return;
        }
        if (media.readyState < 2 || stamp() <= (completed?.t ?? -1) + 0.0001) {
          newFrame = requestAnimationFrame(check);
        } else queue({ live: true });
      };
      newFrame = requestAnimationFrame(check);
    }
    async function process(action) {
      const { seq, inspect, retain, advance, jump, live } = action;
      if (!active(seq)) return;
      const still = !!inspect;
      if (action.reset) reset();
      if (!live) {
        ended = false;
        playing = !!action.resume && !still;
        if (!playing || (!camera && config.fixed)) media.pause();
        if (!camera && jump !== undefined) {
          if (!advance) progress("seeking");
          await seek(jump);
        }
        if (!active(seq)) return;
      }
      if (playing && (camera || !config.fixed) && media.paused)
        await media.play();
      if (!active(seq)) return;
      if (still) progress("checking");
      else if (!completed) progress("first");
      const useLast = !!retain && !!completed;
      const shot = useLast ? completed.shot : capture();
      const w = shot.width,
        h = shot.height;
      const t = useLast
        ? completed.t
        : live || camera
          ? stamp()
          : media.currentTime;
      if (
        completed &&
        !useLast &&
        (w !== completed.shot.width || h !== completed.shot.height)
      )
        reset();
      const view = G.region(w, h, config.zoom, config.cx, config.cy);
      const pixels = shot.getContext("2d").getImageData(0, 0, w, h).data;
      const testArea =
        still &&
        input.kind === "sample" &&
        input.clip.key === "slab" &&
        config.cx === 0.5 &&
        config.cy === 0.5 &&
        [1, 3].includes(config.zoom)
          ? [336, 198, 624, 342]
          : null;
      const result = await ask(
        {
          type: "frame",
          view,
          kind: still
            ? "shift"
            : config.grid === "full"
              ? "plain"
              : config.grid,
          image: { w, h, pixels },
          testArea,
        },
        [pixels.buffer],
      );
      if (!active(seq)) return;
      if (result.type !== "result") throw problem("failure");
      const scored = scorer(result, t, view);
      if (!useLast) {
        scratch = completed?.shot || null;
        if (scratch)
          scratch
            .getContext("2d")
            .clearRect(0, 0, scratch.width, scratch.height);
      }
      const now = performance.now();
      if (playing) wall = [...wall.slice(-11), now];
      else wall = [];
      completed = { shot, view, t, result: scored, frequency: R.cadence(wall) };
      events.draw(completed);
      setStatus(still ? "inspectReady" : playing ? "playing" : "manual");
      if (playing) schedule(seq);
    }
    async function pump() {
      if (busy || closed) return;
      busy = true;
      try {
        while (job && !closed) {
          const action = job;
          job = null;
          try {
            await process(action);
          } catch (e) {
            if (active(action.seq)) throw e;
          }
        }
      } catch (e) {
        fail(e.codeName || "failure");
      } finally {
        busy = false;
      }
    }
    function resume() {
      if (!ready || closed || !completed) return;
      if (playing) {
        pause();
        return;
      }
      if (ended) return queue({ jump: 0, reset: true, resume: true });
      if (camera) {
        reset();
        queue({ resume: true });
        return;
      }
      if (config.fixed) {
        const next = completed.t + 0.2;
        queue({
          jump: next < duration ? next : 0,
          resume: true,
          advance: true,
          reset: completed.result.review || next >= duration,
        });
      } else queue({ jump: completed.t, resume: true, reset: true });
    }
    function move(t) {
      if (!ready || closed || camera || !Number.isFinite(t)) return;
      media.pause();
      queue({ jump: t, reset: true });
    }
    function redraw(inspect = false) {
      if (!ready || closed || !completed) return;
      const resumeAfter = playing && !inspect;
      media.pause();
      queue({ resume: resumeAfter, inspect, retain: true, reset: true });
    }
    async function boot() {
      try {
        await open();
        if (closed) return;
        await models();
        if (closed) return;
        ready = true;
        events.ready({ engine, duration, camera });
        const at = input.kind === "sample" ? init.at : 0;
        const inspect = input.kind === "sample" && init.inspect;
        queue({ jump: at, inspect, resume: at === 0 && !inspect });
      } catch (e) {
        fail(e.codeName || (camera ? "denied" : "format"));
      }
    }
    return { boot, close, pause, resume, move, redraw };
  }
  root.CameraPlayer = { create, wipe };
})(globalThis);
