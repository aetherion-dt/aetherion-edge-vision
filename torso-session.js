// One tab, one worker and one pending frame. Never send a media URL to a worker.
const { check, fetchBytes } = window.PlumeCore;
export function wipe(canvas) {
  if (canvas) canvas.width = canvas.height = 1;
}
const videoFrame = (el, target) => {
  const vw = el.videoWidth || el.naturalWidth,
    vh = el.videoHeight || el.naturalHeight;
  check(vw > 0 && vh > 0);
  const scale = Math.min(
    1,
    1920 / Math.max(vw, vh),
    Math.sqrt((1920 * 1080) / (vw * vh)),
  );
  const w = Math.max(1, Math.floor(vw * scale)),
    h = Math.max(1, Math.floor(vh * scale));
  if (w !== target.width || h !== target.height) {
    target.width = w;
    target.height = h;
  }
  // Use the same default canvas path as the frozen JPEG preview.
  // Reading with the frequent-read hint can change decoded RGB on Chromium.
  const ctx =
    el instanceof HTMLImageElement
      ? target.getContext("2d")
      : target.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(el, 0, 0, w, h);
};
export function create(input, config, events) {
  const camera = input.kind === "camera",
    still = input.kind === "still",
    privateInput = camera || input.kind === "file";
  const signal = new AbortController();
  const listen = (el, name, fn) =>
    el.addEventListener(name, fn, { signal: signal.signal });
  const media = document.createElement("video");
  media.autoplay = false;
  media.preload = "auto";
  media.muted = true;
  media.playsInline = true;
  media.setAttribute("playsinline", "");
  media.setAttribute("muted", "");
  let closed = false,
    playing = false,
    ready = false,
    busy = false,
    worker = null,
    waiter = null,
    serial = 0,
    timer = 0,
    anim = 0,
    trackCallback = null,
    stream = null,
    obj = null,
    stage = "runtime",
    job = null,
    duration = 0,
    decoded = null,
    backend = "",
    clock = 0,
    watch = 0,
    timeout = 0;
  let shown = null,
    spare = document.createElement("canvas"),
    end = false,
    first = true;
  const stopTracks = (s) => s?.getTracks().forEach((t) => t.stop());
  function close() {
    if (closed) return;
    closed = true;
    ready = playing = false;
    job = null;
    cancelAnimationFrame(anim);
    clearTimeout(timer);
    clearTimeout(timeout);
    clearInterval(watch);
    signal.abort();
    if (trackCallback !== null) media.cancelVideoFrameCallback?.(trackCallback);
    worker?.terminate();
    worker = null;
    waiter?.reject(Error("closed"));
    waiter = null;
    stopTracks(stream);
    stream = null;
    media.pause();
    media.srcObject = null;
    media.removeAttribute("src");
    media.load();
    if (obj) URL.revokeObjectURL(obj);
    obj = null;
    wipe(spare);
    wipe(shown);
    spare = shown = null;
    publicPixels?.fill(0);
    publicPixels = null;
    input = null;
  }
  function fail(code) {
    if (closed) return;
    close();
    events.fail(code);
  }
  function progress(fields) {
    if (closed) return;
    stage = fields.stage;
    events.progress(fields);
    if (waiter) {
      clearTimeout(timer);
      timer = setTimeout(() => fail(stage), 180000);
    }
  }
  function request(msg, transfer = []) {
    check(!closed && worker && !waiter);
    return new Promise((resolve, reject) => {
      waiter = { resolve, reject };
      timer = setTimeout(() => fail(stage), 180000);
      worker.postMessage({ ...msg, serial: ++serial }, transfer);
    });
  }
  async function initialize() {
    worker = new Worker("torso-worker.js");
    worker.onerror = () => fail(stage);
    worker.onmessageerror = () => fail(stage);
    worker.onmessage = ({ data }) => {
      if (closed) return;
      if (!waiter || data.serial !== serial || data.type === "error")
        return fail(data.stage || stage);
      if (data.type === "progress") return progress(data);
      clearTimeout(timer);
      const done = waiter;
      waiter = null;
      done.resolve(data);
    };
    const result = await request({
      type: "init",
      keys: config.keys,
      engine: config.engine,
    });
    check(
      result.type === "ready" &&
        result.keys.join("|") === config.keys.join("|"),
    );
    backend = result.backend;
  }
  function wait(name) {
    return new Promise((resolve, reject) => {
      const finish = () => {
        clearTimeout(timeout);
        media.removeEventListener(name, finish);
        signal.signal.removeEventListener("abort", aborted);
        resolve();
      };
      const aborted = () => {
        clearTimeout(timeout);
        reject(Error("closed"));
      };
      signal.signal.addEventListener("abort", aborted, { once: true });
      media.addEventListener(name, finish, {
        once: true,
        signal: signal.signal,
      });
      timeout = setTimeout(() => fail("media"), 35000);
    });
  }
  function clockLoop() {
    if (closed || !media.requestVideoFrameCallback) return;
    trackCallback = media.requestVideoFrameCallback((_, info) => {
      if (closed) return;
      decoded = Number.isFinite(info.mediaTime) ? info.mediaTime : null;
      clock = performance.now();
      clockLoop();
    });
  }
  async function prepare() {
    if (still) return;
    progress({ stage: camera ? "permit" : "media" });
    listen(media, "error", () => fail(camera ? "camera" : "media"));
    listen(media, "ended", () => {
      if (camera) return fail("camera");
      if (!playing) return;
      playing = false;
      end = true;
      events.playing(false, true);
      if (ready) enqueue({ kind: "new" });
    });
    if (camera) {
      check(navigator.mediaDevices?.getUserMedia);
      const opened = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      if (closed) {
        stopTracks(opened);
        return;
      }
      stream = opened;
      const video = stream.getVideoTracks()[0];
      check(video && video.readyState === "live");
      listen(video, "ended", () => fail("camera"));
      media.srcObject = stream;
      await media.play();
      if (closed) return;
      clock = performance.now();
      watch = setInterval(() => {
        if (
          video.readyState !== "live" ||
          video.muted ||
          (!media.paused &&
            media.requestVideoFrameCallback &&
            performance.now() - clock > 15000)
        )
          fail("camera");
      }, 3000);
    } else {
      let file = input.file;
      if (input.kind === "clip") {
        const c = input.clip;
        const data = await fetchBytes(c.path, c.sha, c.bytes, signal.signal);
        if (closed) return;
        file = new Blob([data], { type: "video/mp4" });
      }
      check(file instanceof Blob && file.size > 0);
      obj = URL.createObjectURL(file);
      media.src = obj;
      media.load();
    }
    if (media.readyState < 2) await wait("loadeddata");
    if (closed) return;
    duration = camera ? 0 : media.duration;
    check(camera || (Number.isFinite(duration) && duration > 0));
    clockLoop();
  }
  const stamp = () => decoded ?? media.currentTime;
  async function seek(t) {
    stage = "media";
    decoded = null;
    const goal = Math.max(0, Math.min(duration - 0.001, t));
    if (Math.abs(media.currentTime - goal) > 0.0001 || media.seeking) {
      const done = wait("seeked");
      media.currentTime = goal;
      await done;
    }
    if (!closed && media.readyState < 2) await wait("loadeddata");
    // A pre-seek presentation callback can arrive during seeked. When
    // stopped, show the settled media position of the requested frame.
    decoded = null;
  }
  function enqueue(action) {
    if (closed || !ready) return;
    cancelAnimationFrame(anim);
    job = action;
    if (!busy) pump();
  }
  let last = null,
    publicPixels = null,
    matched = null;
  function follow() {
    if (closed || !playing || busy || job) return;
    anim = requestAnimationFrame(() => {
      if (playing && media.readyState >= 2 && stamp() !== last)
        enqueue({ kind: "new" });
      else follow();
    });
  }
  async function pump() {
    if (closed || !ready || busy || !job) return;
    busy = true;
    const action = job;
    job = null;
    try {
      if (action.kind === "seek") await seek(action.t);
      if (closed || job) return;
      const cached = action.kind === "same" && shown;
      const canvas = cached ? shown : spare;
      if (!cached) {
        videoFrame(still ? input.image : media, canvas);
        last = still
          ? null
          : action.kind === "seek"
            ? media.currentTime
            : stamp();
      }
      const w = canvas.width,
        h = canvas.height;
      const pixels =
        still && publicPixels
          ? publicPixels.slice()
          : canvas.getContext("2d").getImageData(0, 0, w, h).data;
      // Digest only a bundled public example. Never hash user media.
      if (still && !publicPixels) {
        publicPixels = pixels.slice();
        const tag = await window.PlumeCore.sha(publicPixels);
        if (closed || job) return;
        matched = tag === input.reference;
      }
      const inspect = !!action.inspect;
      const { zoom, cx, cy } = events.geometry();
      if (!playing || first || inspect)
        progress({
          stage: "run",
          calls: 0,
          total: config.keys.length * (inspect ? 5 : 1),
        });
      stage = "run";
      const result = await request(
        { type: "frame", zoom, cx, cy, inspect, image: { w, h, pixels } },
        [pixels.buffer],
      );
      if (closed || job) return;
      check(
        result.type === "result" &&
          result.results.length === config.keys.length,
      );
      if (!cached) {
        spare = shown || document.createElement("canvas");
        shown = canvas;
        wipe(spare);
      }
      events.frame(result, shown, {
        t: last,
        matched,
        playing,
        backend,
        duration,
        still,
        camera,
        end,
      });
      if (first && camera) {
        playing = true;
        events.playing(true, false);
      }
      first = false;
    } catch {
      fail(stage);
    } finally {
      busy = false;
      if (!closed) {
        if (job) pump();
        else follow();
      }
    }
  }
  function pause() {
    if (!ready || still || closed) return;
    playing = false;
    cancelAnimationFrame(anim);
    media.pause();
    events.playing(false, end);
  }
  async function resume() {
    if (closed || !ready || still || playing || busy || job) return;
    try {
      if (end) {
        await seek(0);
        end = false;
      }
      if (closed) return;
      await media.play();
      if (!closed) {
        clock = performance.now();
        playing = true;
        events.playing(true, false);
        follow();
      }
    } catch {
      fail(camera ? "camera" : "media");
    }
  }
  function move(t) {
    if (camera || still || closed || !ready || !Number.isFinite(t)) return;
    pause();
    end = false;
    progress({ stage: "media" });
    enqueue({ kind: "seek", t });
  }
  function redo(inspect) {
    if (!ready || !shown || closed) return;
    pause();
    enqueue({ kind: "same", inspect });
  }
  async function boot() {
    try {
      if (privateInput) {
        listen(document, "visibilitychange", () => {
          if (document.hidden) fail("hidden");
        });
        if (document.hidden) return fail("hidden");
      }
      await initialize();
      if (closed) return;
      await prepare();
      if (closed) return;
      ready = true;
      enqueue({ kind: "new", inspect: still && config.inspect });
    } catch {
      fail(stage);
    }
  }
  return { boot, close, redo, move, pause, resume };
}
