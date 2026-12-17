// Shared frame, one in-flight request. No user URL, track key or model code.
"use strict";
importScripts(
  "plume-core.js",
  "camera-geometry.js",
  "onnx-common.js",
  "torso-core.js",
);
const T = TorsoCore,
  G = CameraGeometry,
  C = PlumeCore;
const hub = "https://huggingface.co/",
  cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
const send = (type, fields = {}) => postMessage({ type, serial, ...fields });
const sessions = new Map();
let serial = -1,
  busy = false,
  stage = "manifest",
  ready = false;
function phase(name, extra = {}) {
  stage = name;
  send("progress", { stage, ...extra });
}
async function runtime(gpu) {
  const info = await C.assets();
  const prefix = gpu
    ? "ort-wasm-simd-threaded.asyncify"
    : "ort-wasm-simd-threaded";
  phase("runtime");
  const files = await Promise.all(
    [
      gpu ? "ort.webgpu.min.js" : "ort.wasm.min.js",
      prefix + ".mjs",
      prefix + ".wasm",
    ].map((name) => {
      const [n, sha] = info.runtime[name];
      return C.fetchBytes(cdn + name, sha, n);
    }),
  );
  const urls = files.map((v, i) =>
    URL.createObjectURL(
      new Blob([v], { type: i === 2 ? "application/wasm" : "text/javascript" }),
    ),
  );
  try {
    importScripts(urls[0]);
    ort.env.logLevel = "error";
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = { mjs: urls[1], wasm: urls[2] };
    return urls;
  } catch (e) {
    for (const u of urls) URL.revokeObjectURL(u);
    throw e;
  }
}
async function download(key, part, size) {
  phase("fetch", { key, percent: 0 });
  const res = await fetch(hub + part, {
    cache: "default",
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  C.check(res.ok && res.body);
  const bytes = new Uint8Array(size),
    reader = res.body.getReader();
  let read = 0,
    last = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      C.check(value.byteLength + read <= size);
      bytes.set(value, read);
      read += value.byteLength;
      const percent = Math.floor((read * 100) / size);
      if (percent >= last + 2 || percent === 100) {
        last = percent;
        phase("fetch", { key, percent });
      }
    }
    C.check(read === size);
  } finally {
    reader.releaseLock();
  }
  phase("verify", { key });
  return bytes.buffer;
}
async function model(key) {
  if (key === "rf") {
    const v = await T.recipe();
    return T.rebuild(v, await download(key, v.source[0], v.source[1]), () =>
      phase("assemble", { key }),
    );
  }
  const catalog = await C.json("browser-models.json", T.catalog);
  const [part, pin] = catalog[key];
  const bytes = await download(key, part, T.lengths[key]);
  C.check((await C.sha(bytes)) === pin);
  return new Uint8Array(bytes);
}
async function begin(m) {
  C.check(
    !ready &&
      !sessions.size &&
      Array.isArray(m.keys) &&
      m.keys.length >= 1 &&
      m.keys.length <= 3 &&
      new Set(m.keys).size === m.keys.length &&
      m.keys.every((k) => T.keys.includes(k)) &&
      ["wasm", "webgpu"].includes(m.engine),
  );
  const gpu = m.engine === "webgpu" && !!navigator.gpu;
  stage = "runtime";
  const urls = await runtime(gpu);
  try {
    for (const key of m.keys) {
      stage = "manifest";
      const bytes = await model(key);
      phase("setup", { key });
      const net = await ort.InferenceSession.create(bytes, {
        executionProviders: gpu ? ["webgpu", "wasm"] : ["wasm"],
        logSeverityLevel: 3,
      });
      C.check(
        net.inputNames.length === 1 &&
          (key === "rf"
            ? ["dets", "labels", "keypoints"].every((n) =>
                net.outputNames.includes(n),
              )
            : net.outputNames.length === 1),
      );
      sessions.set(key, net);
    }
    ready = true;
    send("ready", { keys: m.keys, backend: gpu ? "webgpu+wasm" : "wasm" });
  } finally {
    for (const u of urls) URL.revokeObjectURL(u);
  }
}
async function infer(net, key, { g, input }) {
  const x = new ort.Tensor("float32", input, [1, 3, g.side, g.side]);
  let outputs;
  const t = performance.now();
  try {
    outputs = await net.run({ [net.inputNames[0]]: x });
    const ms = performance.now() - t;
    const boxes =
      key === "rf"
        ? T.decode(outputs, g)
        : decode(
            outputs[net.outputNames[0]],
            key,
            g.x - g.left * g.scale,
            g.y - g.top * g.scale,
            g.scale,
            0.25,
          );
    return { ms, boxes: boxes.filter(G.finite) };
  } finally {
    x.dispose();
    if (outputs) for (const a of Object.values(outputs)) a.dispose();
  }
}
function summarize(key, row, area, inspect) {
  const { views, ms } = row;
  const counts = inspect ? G.stability(views, area).votes : null;
  return {
    key,
    ms,
    boxes: views[0]
      .filter((a) => a.p >= 0.25 && G.inArea(a, area))
      .map((a) => ({
        x: a.x,
        y: a.y,
        r: a.r,
        d: a.d,
        p: a.p,
        strong: G.visible(a),
        votes: counts?.get(a) ?? null,
        // Leave out nose, eyes and ears, even when the source is public.
        points: a.points.slice(5, 17),
      })),
  };
}
async function observe({ image, zoom, cx, cy, inspect }) {
  C.check(
    ready &&
      typeof inspect === "boolean" &&
      [cx, cy].every((f) => Number.isFinite(f) && f >= 0 && f <= 1),
  );
  const view = G.region(image.w, image.h, zoom, cx, cy);
  const area = [view[0], view[1], view[0] + view[2], view[1] + view[3]];
  const steps = inspect ? G.shifts : G.shifts.slice(0, 1);
  const rows = new Map(
    [...sessions.keys()].map((k) => [k, { views: [], ms: [] }]),
  );
  const t = performance.now();
  let calls = 0;
  for (const shift of steps) {
    let shared;
    for (const [key, net] of sessions) {
      if (inspect)
        phase("run", { key, calls, total: steps.length * sessions.size });
      const sample =
        key === "rf"
          ? T.rgb(image, view, shift)
          : (shared ??= G.rgb(image, view, shift));
      const result = await infer(net, key, sample);
      rows.get(key).views.push(result.boxes);
      rows.get(key).ms.push(result.ms);
      calls++;
    }
  }
  const results = [...rows].map(([k, row]) => summarize(k, row, area, inspect));
  return { results, view, calls, elapsed: performance.now() - t, inspect };
}
self.onmessage = async ({ data: m }) => {
  if (busy || !Number.isSafeInteger(m?.serial) || m.serial <= serial)
    return send("error", { stage: "order" });
  busy = true;
  serial = m.serial;
  try {
    if (m.type === "init") await begin(m);
    else {
      stage = "run";
      C.check(m.type === "frame" && ready);
      send("result", await observe(m));
    }
  } catch {
    send("error", { stage });
  } finally {
    m.image?.pixels?.fill?.(0);
    busy = false;
  }
};
