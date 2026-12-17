// Browser inference is optional. Only pixels from the currently displayed pair
// enter a session. Requests are GETs for fixed, digest-checked public assets.
"use strict";
importScripts("plume-core.js", "focus-pixels.js", "offsets-core.js");
const C = PlumeCore,
  H = OffsetsCore;
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
const hub = "https://huggingface.co/";
const send = (type, fields = {}) => postMessage({ type, ...fields });
const sessions = new Map(),
  retry = Symbol("retry");
let stage = "manifest",
  busy = false,
  ready = false,
  seq = -1,
  keys;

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
    !ready &&
      sessions.size === 0 &&
      ["both", ...H.detectors].includes(req.choice),
  );
  keys = req.choice === "both" ? H.detectors : [req.choice];
  const [runtime, info] = await Promise.all([
    C.assets(),
    C.json("browser-models.json", H.models),
  ]);
  const gpu = Boolean(req.gpu && navigator.gpu);
  stage = "runtime";
  send("stage", { stage });
  const urls = await loadRuntime(runtime, gpu);
  try {
    for (const key of keys) {
      stage = "model";
      send("stage", { stage, key });
      const [path, hash] = info[key];
      const bytes = await C.fetchBytes(hub + path, hash, H.sizes[key]);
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
async function predict(key, image) {
  const geom = FocusPixels.layout([0, 0, image.width, image.height]);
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

    return H.detect(key, raw, out[net.outputNames[0]].dims, geom);
  } finally {
    for (const v of Object.values(out || {})) v.dispose();
    input.dispose();
  }
}

async function infer(req) {
  stage = "infer";
  C.check(
    ready &&
      Number.isSafeInteger(req.tick) &&
      req.tick > seq &&
      req.images.length === 2,
  );
  for (const { width, height, data } of req.images) {
    C.check(
      [width, height].every(
        (v) => Number.isInteger(v) && v >= 3 && v <= 8192,
      ) &&
        width * height <= 4194304 &&
        data instanceof Uint8ClampedArray &&
        data.length === 4 * width * height,
    );
  }
  seq = req.tick;
  const started = performance.now();
  let restarts = 0;
  for (;;) {
    try {
      const frames = {};
      for (const key of keys) {
        const mark = performance.now();
        const cameras = [];
        for (const image of req.images) cameras.push(await predict(key, image));
        frames[key] = { ms: performance.now() - mark, cameras };
      }
      send("result", {
        tick: seq,
        frames,
        engines: engines(),
        restarts,
        ms: performance.now() - started,
      });
      return;
    } catch (e) {
      if (e !== retry || ++restarts > 2) throw e;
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
