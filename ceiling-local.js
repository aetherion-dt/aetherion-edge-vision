// One additional, lossless input for an already public excerpt. No private
// frames enter this control and no second inference is run without a click.
"use strict";
Object.assign(window.CeilingWords, {
  pixelTitle: [
    "Same second, same pixels?",
    "같은 4초를 골라도 픽셀값이 달라질까요?",
    "同じ4秒の場面でも画素値は同じ？",
  ],
  pixelIntro: [
    "Run the same models on a lossless copy of the frame used for the saved CPU result. We check every RGBA byte before running it.",
    "사전 계산에 쓴 같은 장면을 무손실로 저장했습니다. 모든 RGBA 바이트가 기준과 일치하는지 확인한 뒤 같은 모델을 다시 실행합니다.",
    "事前計算に使った同じ場面を可逆形式で保存しました。RGBAの全バイトが基準と一致することを確認してから、同じモデルを再実行します。",
  ],
  checkPixels: [
    "Run with reference pixels",
    "기준 픽셀로 다시 실행",
    "基準の画素で再実行",
  ],
  fixBusy: [
    "Verifying the reference and running inference…",
    "기준 픽셀 확인 및 추론 중",
    "基準の画素を確認して推論中",
  ],
  fixFail: [
    "Reference pixels could not be verified. The video result remains on screen.",
    "기준 픽셀을 확인할 수 없어 영상에서 읽은 결과만 표시합니다.",
    "基準の画素を確認できなかったため、動画から得た結果だけを表示します。",
  ],
  refData: ["Lossless reference", "무손실 기준 화면", "可逆圧縮した基準画像"],
  fromVideo: ["Decoded video", "영상에서 읽은 화면", "動画からの画像"],
  amplify: [
    "Absolute RGB difference ×12",
    "RGB 차이의 절댓값 ×12",
    "RGB差の絶対値 ×12",
  ],
  sampleDelta: [
    "Full frame · mean absolute channel difference {mae} / 255 · maximum {hi} / 255.",
    "전체 화면의 RGB 채널별 절대 차이는 평균 {mae}/255, 최대 {hi}/255입니다.",
    "画面全体のRGB各成分の差の絶対値は、平均{mae}/255、最大{hi}/255です。",
  ],
  pixelCaveat: [
    "The three images show the same crop. The difference is magnified for display only. Changing the pixels can also move the person boxes and the detector crop.",
    "아래 세 이미지는 같은 위치를 잘라낸 것입니다. 색상 차이는 보기 쉽도록 표시할 때만 키웠습니다. 입력 픽셀이 바뀌면 사람 상자와 모델의 확대 위치도 달라질 수 있습니다.",
    "下の3枚は同じ位置の切り出しです。差を強調するのは表示時だけです。画素値が変わると、人物枠やモデルが切り出す位置も変わる場合があります。",
  ],
  currentPixels: [
    "Input used for both rules",
    "두 규칙에 쓰는 입력",
    "両方のルールに使う入力",
  ],
  pixelMove: [
    "Changing input did not preserve a match for this box. Showing the first available box.",
    "입력을 바꾸면서 기존 상자와 짝을 찾지 못해 첫 번째 상자를 표시합니다.",
    "入力変更後に対応する枠を見つけられなかったため、最初の枠を表示します。",
  ],
  pixelMatch: [
    "For this box the two pixel inputs agree on both rules.",
    "선택한 상자에서는 두 규칙 모두 입력에 따른 판정 차이가 없습니다.",
    "この枠ではどちらのルールも画素による判定の違いはありません。",
  ],
  pixelChange: [
    "The input changes the outcome for {rules}.",
    "입력 픽셀을 바꾸면 {rules} 판정이 달라집니다.",
    "画素を変えると{rules}の判定が変わります。",
  ],
  pixelCompare: [
    "Pixel values and model decisions",
    "픽셀 값과 모델 판정 비교",
    "画素値と判定を比較",
  ],
});
window.CeilingPixels = ({ $, set, t, s, submit, display, timing, current }) => {
  const C = PlumeCore,
    H = CeilingCore,
    F = FocusCore;
  const sha =
    "1f0d31940349ce44d888ea6c89eecc1fa7b488f2810f45d9940aebcc66cf47f3";
  let active = null,
    token = null;
  const eligible = () =>
    s.tab === "local" &&
    s.source === "example" &&
    s.sample === "bridge" &&
    s.tick === 4;
  const read = (canvas) =>
    canvas
      .getContext("2d", { willReadFrequently: true })
      .getImageData(0, 0, canvas.width, canvas.height);
  async function reference(signal) {
    const meta = await C.json("outputs/ceiling-reference.json", sha, signal);
    C.check(
      meta.sources === H.media && meta.frame === 80 && meta.seconds === 4,
    );
    const bytes = await C.fetchBytes(
      meta.path,
      meta.sha256,
      meta.bytes,
      signal,
    );
    const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      C.check(meta.width === img.width && meta.height === img.height);
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d", { alpha: false, willReadFrequently: true }).drawImage(
        img,
        0,
        0,
      );
      const pixels = read(c);
      C.check((await C.sha(pixels.data)) === meta.rgba);
      return { c, pixels };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function difference(video, input) {
    const a = read(video),
      b = input.data;
    C.check(a.data.length === b.length);
    let sum = 0,
      hi = 0;
    for (let i = 0; i < b.length; i++) {
      if (i % 4 === 3) continue;
      const v = Math.abs(a.data[i] - b[i]);
      sum += v;
      hi = Math.max(hi, v);
      a.data[i] = v * 12;
    }
    const heat = document.createElement("canvas");
    heat.width = video.width;
    heat.height = video.height;
    heat.getContext("2d", { alpha: false }).putImageData(a, 0, 0);
    return { heat, mae: (sum / (3 * heat.width * heat.height)).toFixed(2), hi };
  }
  function choose(key) {
    const state = active;
    if (!state?.[key] || state.mode === key || !current(token)) return;
    const previous = state[state.mode].frame;
    const choice = state[key];
    const slot = H.crosswalk(previous.slots, choice.frame.slots)[s.slot];
    s.slot = slot ?? 0;
    state.missing = slot == null;
    state.mode = key;
    timing(choice.timing);
    display(choice.image, choice.frame, 4);
  }
  function accept(job, image, frame, performance) {
    if (!eligible()) return false;
    const record = { image, frame, timing: performance };
    if (!active) {
      active = {
        native: record,
        mode: "native",
        busy: false,
        failed: false,
        missing: false,
      };
      token = job;
      return false;
    }
    if (job === token && active.busy) {
      active.fixed = record;
      active.busy = false;
      choose("fixed");
      return true;
    }
    return false;
  }
  function reset() {
    token = null;
    active = null;
    $("Pixels").hidden = $("Heat").hidden = true;
    $("PixelChoice").hidden = true;
    for (const id of ["Decoded", "Ref", "Diff"]) $(id).width = $(id).width;
    set("PixelNumber", "");
    set("PixelEffect", "");
  }
  function update() {
    $("Pixels").hidden = !active;
    if (!active) return;
    const { native, fixed, mode, busy, failed } = active;
    const ready = !!fixed;
    $("Fix").hidden = ready;
    $("Fix").disabled = busy;
    $("PixelChoice").hidden = $("Heat").hidden = !ready;
    set(
      "PixelHint",
      t(
        ready
          ? "currentPixels"
          : busy
            ? "fixBusy"
            : failed
              ? "fixFail"
              : "pixelIntro",
      ),
    );
    if (!ready) return;
    $("Native").setAttribute("aria-pressed", mode === "native");
    $("Fixed").setAttribute("aria-pressed", mode === "fixed");
    set("PixelNumber", t("sampleDelta", active));
    const f = active[mode].frame;
    const other = mode === "fixed" ? native.frame : fixed.frame;
    const j = H.crosswalk(f.slots, other.slots)[s.slot];
    let note = "";
    if (j != null) {
      const changed = ["A", "B"].filter(
        (k) =>
          H.assign(f, s[k], f.obs).states[s.slot] !==
          H.assign(other, s[k], other.obs).states[j],
      );
      note = t(changed.length ? "pixelChange" : "pixelMatch", {
        rules: changed.join(" · "),
      });
    }
    set("PixelEffect", active.missing ? t("pixelMove") : note);
    const rect = f.slots[s.slot]?.[1];
    const region = rect
      ? F.crop(rect, f.width, f.height)
      : [0, 0, f.width, f.height];
    const [l, y, r, b] = region;
    [native.image, fixed.image, active.heat].forEach((image, k) => {
      const canvas = $(["Decoded", "Ref", "Diff"][k]);
      canvas
        .getContext("2d", { alpha: false })
        .drawImage(
          image,
          l,
          y,
          r - l,
          b - y,
          0,
          0,
          canvas.width,
          canvas.height,
        );
    });
  }
  $("Fix").onclick = async () => {
    if (
      !eligible() ||
      !active ||
      active.busy ||
      active.fixed ||
      !current(token)
    )
      return;
    const job = token;
    active.busy = true;
    active.failed = false;
    update();
    try {
      const { c, pixels } = await reference(job.signal);
      if (token !== job || !current(job)) return;
      Object.assign(active, difference(active.native.image, pixels));
      submit(job, c, 4, pixels);
    } catch {
      if (token !== job || !current(job)) return;
      active.busy = false;
      active.failed = true;
      update();
    }
  };
  $("Native").onclick = () => choose("native");
  $("Fixed").onclick = () => choose("fixed");
  return {
    reset,
    accept,
    update,
    slot: () => {
      if (active) active.missing = false;
    },
    both: (slot, rule) => {
      if (!active?.fixed) return null;
      const f = active[active.mode].frame;
      return ["native", "fixed"].map((k) => {
        const frame = active[k].frame;
        const j =
          k === active.mode ? slot : H.crosswalk(f.slots, frame.slots)[slot];
        return j == null ? null : H.assign(frame, rule, frame.obs).states[j];
      });
    },
    selected: () => (active?.fixed ? active.mode : null),
    label: () =>
      active?.fixed ? t(active.mode === "fixed" ? "refData" : "fromVideo") : "",
  };
};

// The private source and transferred snapshots never enter the page URL,
// local storage or the public example cache. Stop on any camera gap.
("use strict");
window.CeilingLocal = ({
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
}) => {
  const P = PlumePaint;
  let job = null,
    message = "waiting",
    params = {};
  const current = (r) =>
    job === r && !r.signal.aborted && s.tab === "local" && !document.hidden;
  const text = (key, vars = {}) => {
    message = key;
    params = vars;
    set("Live", t(key, vars));
  };
  const active = () => Boolean(job);
  const pixels = CeilingPixels({
    $,
    set,
    t,
    s,
    submit: infer,
    display,
    timing: (v) => text("timing", v),
    current,
  });
  const lock = () => {
    for (const id of [
      "Model",
      "View",
      "Source",
      "Engine",
      "File",
      "Public",
      "Start",
    ])
      $(id).disabled = active();
    $("Stop").disabled = !active();
    $("FileLabel").hidden = s.source !== "movie";
    $("PublicLabel").hidden = s.source !== "example";
  };
  function ui() {
    select("Source", ["example", "movie", "camera"], s.source);
    select("Engine", ["gpu", "cpu"], s.engine);
    select("Public", ["bridge", "crew", "road"], s.sample);
    lock();
    const offline = !!document.querySelector('meta[name="edge-local"]');
    set(
      "Traffic",
      offline ? t("offline") : t("traffic", { n: assetMB(s.model, s.engine) }),
    );
    text(message, params);
  }
  function stop(why = "stopped", redraw = true) {
    const r = job;
    job = null;
    pixels.reset();
    if (r) {
      r.abort.abort();
      clearTimeout(r.timeout);
      clearTimeout(r.watch);
      r.worker?.terminate();
      if (r.video) {
        if (r.callback != null) r.video.cancelVideoFrameCallback?.(r.callback);
        r.video.pause();
        r.video.srcObject = null;
        r.video.removeAttribute("src");
        r.video.load();
      }
      r.stream?.getTracks().forEach((track) => track.stop());
      if (r.url) URL.revokeObjectURL(r.url);
      r.snapshot = null;
    }
    $("File").value = "";
    lock();
    text(why);
    if (redraw && s.tab === "local") {
      clear();
      refresh();
    }
  }
  function change(id, value) {
    if (job) return;
    s[id] = value;
    if (id === "sample") s.tick = value === "bridge" ? 4 : 0;
    if (id === "source") $("File").value = "";
    text("waiting");
    refresh();
    link();
  }
  function fail(r, why) {
    if (r === job) stop(why);
  }
  function create(r, gpu) {
    if (!current(r)) return;
    r.worker?.terminate();
    const w = (r.worker = new Worker("ceiling-worker.js"));
    const error = () => {
      if (w !== r.worker || !current(r)) return;
      if (gpu && !r.loaded) {
        clearTimeout(r.timeout);
        create(r, false);
      } else fail(r, r.loaded ? "inferError" : "loadError");
    };
    r.timeout = setTimeout(error, 180000);
    w.onmessageerror = error;
    w.onerror = error;
    w.onmessage = ({ data: d }) => {
      if (!current(r) || w !== r.worker) return;
      if (d.type === "error") return error();
      if (d.type === "stage") {
        if (d.key)
          text("progress", {
            name: {
              scale: "YOLO26s",
              multi: "YOLO26n-pose",
              ppe: "YOLO11n PPE",
              newppe: "YOLO26s PPE",
            }[d.key],
          });
        return;
      }
      clearTimeout(r.timeout);
      if (d.type === "ready") {
        r.loaded = true;
        input(r).catch(() =>
          fail(r, s.source === "camera" ? "permission" : "sourceFail"),
        );
        return;
      }
      if (d.type !== "result" || d.tick !== r.tick || !r.busy) return error();
      r.busy = false;
      if (r.token === r.sent && r.snapshot) {
        const engine = Object.values(d.engines).some((v) =>
          v.includes("webgpu"),
        )
          ? "WebGPU + WASM"
          : "WASM";
        const n = Object.values(d.frame.counts).reduce((a, b) => a + b, 0);
        const elapsed = { engine, n, ms: Math.round(d.ms) };
        text("timing", elapsed);
        if (!pixels.accept(r, r.snapshot, d.frame, elapsed))
          display(r.snapshot, d.frame, r.time);
        r.snapshot = null;
      }
      if (!current(r)) return;
      if (r.goal !== null) seek(r);
      else if (r.video && r.playing && !r.stream) next(r);
    };
    w.postMessage({ type: "init", model: s.model, gpu });
  }
  function infer(r, image, time = null, checked = null) {
    if (!current(r) || r.busy || r.seeking) return;
    const { width: w, height: h } = image;
    if (!w || !h || w * h > 16777216 || w > 8192 || h > 8192)
      throw Error("Unsupported image");
    const ratio = Math.min(1, 2048 / Math.max(w, h));
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (Math.min(width, height) < 3) throw Error("Image too narrow");
    const snap = checked ? image : document.createElement("canvas");
    if (!checked) {
      snap.width = width;
      snap.height = height;
      snap
        .getContext("2d", { alpha: false, willReadFrequently: true })
        .drawImage(image, 0, 0, width, height);
    }
    const { data } =
      checked || snap.getContext("2d").getImageData(0, 0, width, height);
    if (!r.tick) text("inferring");
    r.snapshot = snap;
    r.busy = true;
    r.sent = r.token;
    r.time = time;
    r.timeout = setTimeout(() => fail(r, "inferError"), 30000);
    r.worker.postMessage(
      {
        type: "infer",
        image: { data, width, height },
        view: s.view,
        tick: ++r.tick,
      },
      [data.buffer],
    );
  }
  function arm(r, ms = 3500) {
    clearTimeout(r.watch);
    r.watch = setTimeout(() => fail(r, "disconnected"), ms);
  }
  function next(r) {
    if (!current(r) || !r.playing || r.callback != null) return;
    const v = r.video;
    r.callback = v.requestVideoFrameCallback((now, meta) => {
      r.callback = null;
      if (!current(r) || !r.playing) return;
      try {
        const time = Number.isFinite(meta.mediaTime)
          ? meta.mediaTime
          : v.currentTime;
        if (r.stream) {
          if (
            r.stream
              .getVideoTracks()
              .some((track) => track.muted || track.readyState !== "live")
          )
            return fail(r, "disconnected");
          const serial = Number.isSafeInteger(meta.presentedFrames)
            ? meta.presentedFrames
            : time;
          if (!Number.isFinite(serial) || serial <= r.last) {
            next(r);
            return;
          }
          r.last = serial;
          arm(r);
          next(r);
        }
        if (!r.busy) infer(r, P.frame(v), time);
      } catch {
        fail(r, "sourceFail");
      }
    });
  }
  async function input(r) {
    text("decoding");
    if (s.source === "example") {
      const image = await publicImage(s.sample, s.tick, r.signal);
      return infer(r, image, s.sample === "bridge" ? s.tick : null);
    }
    if (s.source === "movie") {
      r.url = URL.createObjectURL(r.file);
      if (["image/jpeg", "image/png", "image/webp"].includes(r.file.type)) {
        const img = new Image();
        img.src = r.url;
        await img.decode();
        return infer(r, img);
      }
    }
    const v = (r.video = P.video());
    const guard = (node, event, why) =>
      node.addEventListener(event, () => fail(r, why), { signal: r.signal });
    guard(v, "error", "sourceFail");
    if (s.source === "camera") {
      text("asking");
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
      if (!track || track.readyState !== "live") throw Error("No track");
      guard(track, "ended", "disconnected");
      guard(track, "mute", "disconnected");
      guard(stream, "inactive", "disconnected");
      guard(v, "ended", "disconnected");
      guard(v, "pause", "disconnected");
      v.srcObject = stream;
      // A camera can deliver frames before play() settles. Do not let
      // those callbacks renew a stalled startup or display a decision.
      arm(r, 9000);
      await v.play();
      if (!current(r)) return;
      r.playing = true;
      arm(r);
      next(r);
      return;
    }
    guard(v, "ended", "finished");
    const first = P.first(v, r.signal);
    v.src = r.url;
    await Promise.all([first, P.event(v, "loadeddata", r.signal)]);
    if (!current(r)) return;
    if (!Number.isFinite(v.duration) || !v.duration || v.duration > 86400)
      throw Error("No usable timebase");
    r.duration = v.duration;
    infer(r, P.frame(v), 0);
  }
  function start() {
    if (active() || s.tab !== "local" || document.hidden) return;
    const file = s.source === "movie" ? $("File").files[0] : null;
    if (
      s.source === "movie" &&
      (!file ||
        file.size > 2 ** 31 ||
        ![
          "image/jpeg",
          "image/png",
          "image/webp",
          "video/webm",
          "video/mp4",
          "video/quicktime",
        ].includes(file.type))
    )
      return text("choosing");
    const abort = new AbortController();
    const r = (job = {
      abort,
      signal: abort.signal,
      file,
      tick: 0,
      token: 0,
      last: -1,
      goal: null,
      playing: false,
    });
    clear();
    lock();
    text("workerWait");
    refresh();
    try {
      create(r, s.engine === "gpu");
    } catch {
      fail(r, "loadError");
    }
  }
  function pause(r) {
    r.playing = false;
    r.video.pause();
    if (r.callback != null) r.video.cancelVideoFrameCallback(r.callback);
    r.callback = null;
  }
  function toggle() {
    const r = job;
    if (!r?.duration || r.goal !== null || r.seeking) return;
    if (r.playing) pause(r);
    else {
      r.playing = true;
      r.video.play().catch(() => fail(r, "sourceFail"));
      if (!r.busy) next(r);
    }
    refresh();
  }
  async function seek(r) {
    if (r.seeking || r.busy || !current(r) || r.goal === null) return;
    const goal = r.goal;
    r.goal = null;
    r.seeking = true;
    try {
      if (Math.abs(r.video.currentTime - goal) > 0.002)
        await P.seek(r.video, goal, r.signal);
      if (!current(r)) return;
      r.seeking = false;
      if (r.goal !== null) return seek(r);
      infer(r, P.frame(r.video), r.video.currentTime);
    } catch {
      fail(r, "sourceFail");
    }
  }
  function jump(tick) {
    const r = job;
    if (!r?.duration) return;
    pause(r);
    r.token++;
    r.goal = Math.min(Math.max(tick, 0), Math.max(0, r.duration - 0.06));
    clear(true);
    text("decoding");
    seek(r);
  }
  $("Start").addEventListener("click", start);
  $("Stop").addEventListener("click", () => stop());
  $("Source").addEventListener("change", (e) =>
    change("source", e.target.value),
  );
  $("Public").addEventListener("change", (e) =>
    change("sample", e.target.value),
  );
  $("Engine").addEventListener("change", (e) =>
    change("engine", e.target.value),
  );
  $("File").addEventListener("change", () => text("waiting"));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && job) stop();
  });
  addEventListener("pagehide", () => {
    if (job) stop();
  });
  return {
    ui,
    pixels,
    stop,
    active,
    toggle,
    jump,
    video: () => job?.duration || 0,
    playing: () => Boolean(job?.playing),
  };
};
