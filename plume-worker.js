// Accept one transferred RGBA frame at a time. No identifiers or media URLs.
"use strict";
importScripts("plume-core.js", "focus-pixels.js");
const C = PlumeCore;
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
const hub = "https://huggingface.co/";
const send = (type, fields = {}) => postMessage({ type, ...fields });
let stage = "manifest",
  busy = false,
  initialized = false,
  seq = -1;
const sessions = new Map();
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
async function graph(spec, file) {
  if (file) {
    C.check(file instanceof File && file.size === spec.bytes);
    const bytes = await file.arrayBuffer();
    C.check((await C.sha(bytes)) === spec.graphSHA256);
    return bytes;
  }
  C.check(typeof spec.path === "string" && spec.path.length > 0);
  return C.fetchBytes(hub + spec.path, spec.graphSHA256, spec.bytes);
}
function create(bytes, gpu) {
  return ort.InferenceSession.create(bytes, {
    executionProviders: gpu ? ["webgpu", "wasm"] : ["wasm"],
    logSeverityLevel: 3,
  });
}
async function init(req) {
  C.check(!initialized && sessions.size === 0);
  const info = await C.assets();
  C.check(
    Array.isArray(req.names) && req.names.length >= 1 && req.names.length <= 2,
  );
  const names = [...new Set(req.names)];
  for (const k of names) {
    C.check(Object.hasOwn(info.models, k));
    if (!info.models[k].path) C.check(req.local?.[k]);
  }
  const gpu = !!(req.gpu && navigator.gpu);
  // Reject any incorrect local asset before contacting a runtime or weight provider.
  const local = new Map();
  for (const key of names) {
    if (req.local?.[key]) {
      stage = "local";
      local.set(key, await graph(info.models[key], req.local[key]));
    }
  }
  stage = "runtime";
  send("stage", { stage });
  const urls = await loadRuntime(info, gpu);
  try {
    for (const key of names) {
      const spec = info.models[key];
      stage = "model";
      send("stage", { stage, key });
      const data = local.get(key) || (await graph(spec));
      stage = "setup";
      send("stage", { stage, key });
      let net,
        g = gpu;
      try {
        net = await create(data, g);
      } catch (e) {
        if (!g) throw e;
        g = false;
        net = await create(data, false);
      }
      C.check(net.inputNames.length === 1 && net.outputNames.length === 1);
      sessions.set(key, { net, spec, g, graph: g ? data : null });
    }
    initialized = true;
    send("ready", { engines: engines() });
  } finally {
    urls.forEach((u) => URL.revokeObjectURL(u));
  }
}
const engines = () =>
  Object.fromEntries(
    [...sessions].map(([k, m]) => [k, m.g ? "webgpu+wasm" : "wasm"]),
  );
async function run(item, input) {
  const feed = new ort.Tensor("float32", input.data, [
    1,
    3,
    item.spec.size,
    item.spec.size,
  ]);
  let out;
  try {
    out = await item.net.run({ [item.net.inputNames[0]]: feed });
    return C.decode(out[item.net.outputNames[0]], input.g, item.spec);
  } finally {
    for (const t of Object.values(out || {})) t.dispose();
    feed.dispose();
  }
}
async function infer(req) {
  stage = "infer";
  C.check(initialized && Number.isSafeInteger(req.tick) && req.tick > seq);
  const { image } = req;
  C.check(image.data instanceof Uint8ClampedArray);
  seq = req.tick;
  const scores = {},
    ms = {},
    inputs = new Map();
  for (const [key, item] of sessions) {
    const n = item.spec.size;
    if (!inputs.has(n)) inputs.set(n, C.tensor(image, n, FocusPixels));
    let start = performance.now();
    try {
      scores[key] = await run(item, inputs.get(n));
    } catch (e) {
      if (!item.g || !item.graph) throw e;
      await item.net.release().catch(() => {});
      item.g = false;
      item.net = await create(item.graph, false);
      item.graph = null;
      start = performance.now();
      scores[key] = await run(item, inputs.get(n));
    }
    ms[key] = performance.now() - start;
  }
  send("result", { tick: req.tick, scores, ms, engines: engines() });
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
