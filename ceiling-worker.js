// One full-frame pose pass, the same shared person proposals, then one
// selected PPE view. A transferred RGBA frame never enters a fetch call.
"use strict";
importScripts(
  "plume-core.js",
  "focus-core.js",
  "focus-pixels.js",
  "ceiling-core.js",
);
const C = PlumeCore,
  F = FocusCore,
  H = CeilingCore;
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
const hub = "https://huggingface.co/";
const send = (type, fields = {}) => postMessage({ type, ...fields });
const sessions = new Map(),
  retry = Symbol("retry");
let stage = "manifest",
  busy = false,
  ready = false,
  seq = -1,
  model;

async function loadRuntime(info, gpu) {
  const type = gpu ? "ort.webgpu.min.js" : "ort.wasm.min.js";
  const stem = gpu
    ? "ort-wasm-simd-threaded.asyncify"
    : "ort-wasm-simd-threaded";
  const sources = await Promise.all(
    [type, stem + ".mjs", stem + ".wasm"].map((name) => {
      const [length, digest] = info.runtime[name];
      return C.fetchBytes(cdn + name, digest, length);
    }),
  );
  const urls = sources.map((v, i) =>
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
    urls.forEach((u) => URL.revokeObjectURL(u));
    throw e;
  }
}
function create(bytes, gpu) {
  return ort.InferenceSession.create(bytes, {
    executionProviders: gpu ? ["webgpu", "wasm"] : ["wasm"],
    logSeverityLevel: 3,
  });
}
const engines = () =>
  Object.fromEntries(
    [...sessions].map(([k, m]) => [k, m.g ? "webgpu+wasm" : "wasm"]),
  );

async function init(req) {
  C.check(
    !ready && sessions.size === 0 && ["ppe", "newppe"].includes(req.model),
  );
  model = req.model;
  const [runtime, info] = await Promise.all([
    C.assets(),
    C.json("outputs/ceiling-assets.json", H.manifest),
  ]);
  C.check(info.schema === 1 && info.plan === H.plan);
  const gpu = Boolean(req.gpu && navigator.gpu);
  stage = "runtime";
  send("stage", { stage });
  const urls = await loadRuntime(runtime, gpu);
  try {
    for (const key of ["scale", "multi", model]) {
      stage = "model";
      send("stage", { stage, key });
      const [path, size, hash] = info.models[key];
      const bytes = await C.fetchBytes(hub + path, hash, size);
      stage = "setup";
      send("stage", { stage, key });
      let g = gpu,
        net;
      try {
        net = await create(bytes, g);
      } catch (err) {
        if (!g) throw err;
        g = false;
        net = await create(bytes, false);
      }
      C.check(net.inputNames.length === 1 && net.outputNames.length === 1);
      sessions.set(key, { net, g, graph: g ? bytes : null });
    }
    ready = true;
    send("ready", { engines: engines() });
  } finally {
    urls.forEach((u) => URL.revokeObjectURL(u));
  }
}
async function predict(key, image, region) {
  const geom = FocusPixels.layout(region);
  const item = sessions.get(key),
    net = item.net;
  const input = new ort.Tensor(
    "float32",
    FocusPixels.prepare(image, geom),
    [1, 3, 640, 640],
  );
  let out;
  try {
    try {
      out = await net.run({ [net.inputNames[0]]: input });
    } catch (error) {
      if (!item.g || !item.graph) throw error;
      await net.release().catch(() => {});
      item.net = await create(item.graph, false);
      item.graph = null;
      item.g = false;
      throw retry;
    }
    const raw = out[net.outputNames[0]].data;
    C.check(raw.every(Number.isFinite));
    if (key === "multi") return H.orient(raw, geom);
    if (key === "scale") return F.queries(raw, geom);
    return F.equipment(key, raw, geom);
  } finally {
    for (const v of Object.values(out || {})) v.dispose();
    input.dispose();
  }
}
async function measure({ image, view }) {
  const { width, height } = image;
  const counts = { person: 0, pose: 0, gear: 0 };
  const proposals = [];
  for (const [, bounds] of F.tiles([], width, height, "squares")) {
    proposals.push(...(await predict("scale", image, bounds)));
    counts.person++;
  }
  const { slots, overflow } = F.retain(proposals);
  const poses = await predict("multi", image, [0, 0, width, height, 0, width]);
  counts.pose = 1;
  const areas = H.regions(slots, poses, width, height);
  const obs = [];
  for (const [owner, bounds] of F.tiles(slots, width, height, view)) {
    for (const row of await predict(model, image, bounds))
      obs.push([owner, ...row]);
    counts.gear++;
  }
  return { width, height, slots, areas, obs, overflow, counts, model, view };
}
async function infer(req) {
  stage = "infer";
  C.check(
    ready &&
      Number.isSafeInteger(req.tick) &&
      req.tick > seq &&
      F.modes.includes(req.view),
  );
  const { width, height, data } = req.image;
  C.check(
    [width, height].every((v) => Number.isInteger(v) && v >= 3 && v <= 4096) &&
      width * height <= 4194304 &&
      data instanceof Uint8ClampedArray &&
      data.length === 4 * width * height,
  );
  seq = req.tick;
  const start = performance.now();
  let restarts = 0;
  for (;;) {
    try {
      const frame = await measure(req);
      send("result", {
        frame,
        tick: seq,
        engines: engines(),
        ms: performance.now() - start,
        restarts,
      });
      return;
    } catch (error) {
      if (error !== retry || ++restarts > 3) throw error;
    }
  }
}
self.onmessage = async ({ data: req }) => {
  if (busy) {
    send("error", { stage: "busy" });
    return;
  }
  busy = true;
  try {
    if (req.type === "init") await init(req);
    else {
      C.check(req.type === "infer");
      await infer(req);
    }
  } catch (_error) {
    send("error", { stage });
  } finally {
    busy = false;
  }
};
