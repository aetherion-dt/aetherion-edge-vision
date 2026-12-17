// One snapshot, five views, one user-selected detector. Inference begins
// only on request. No pixels, filenames or local path leave this worker.
"use strict";
importScripts(
  "plume-core.js",
  "focus-pixels.js",
  "tiles-device.js",
  "tiles-fusion.js",
);
const C = PlumeCore,
  D = TileDevice;
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
const hub = "https://huggingface.co/";
const send = (type, fields = {}) => postMessage({ type, ...fields });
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

let busy = false,
  stage = "manifest",
  seq = -1,
  net = null,
  graph = null,
  gpu = false,
  key;
const engine = () => (gpu ? "webgpu+wasm" : "wasm");
async function init(req) {
  C.check(!net && Object.hasOwn(D.sizes, req.choice));
  key = req.choice;
  const [runtime, info] = await Promise.all([
    C.assets(),
    C.json("browser-models.json", D.models),
  ]);
  gpu = Boolean(req.gpu && navigator.gpu);
  stage = "runtime";
  send("stage", { stage });
  const urls = await loadRuntime(runtime, gpu);
  try {
    stage = "model";
    send("stage", { stage });
    const [path, hash] = info[key];
    const original = await C.fetchBytes(hub + path, hash, D.sizes[key]);
    stage = "setup";
    send("stage", { stage });
    graph = key === "scale" ? D.exposeDense(original) : original;
    if (key === "scale") C.check((await C.sha(graph)) === D.checked);
    try {
      net = await create(graph, gpu);
    } catch (error) {
      if (!gpu) throw error;
      gpu = false;
      net = await create(graph, false);
    }
    C.check(
      net.inputNames.length === 1 &&
        (key === "scale"
          ? net.outputNames.length === 2 &&
            net.outputNames.includes("output0") &&
            net.outputNames.includes(D.dense)
          : net.outputNames.length === 1),
    );
    if (!gpu) graph = null;
    send("ready", { engine: engine() });
  } finally {
    urls.forEach((url) => URL.revokeObjectURL(url));
  }
}
async function view(image, area) {
  const g = FocusPixels.layout(area);
  const blob = new ort.Tensor(
    "float32",
    D.prepare(image, g, FocusPixels),
    [1, 3, 640, 640],
  );
  let out;
  try {
    out = await net.run({ [net.inputNames[0]]: blob });
    const dense = out[key === "scale" ? D.dense : net.outputNames[0]];
    C.check(dense.type === "float32" && dense.dims.join(",") === "1,84,8400");
    const rows = D.proposals(key, dense.data, g, image.width, image.height);
    let checked = 0;
    if (key === "scale") {
      C.check(out.output0.dims.join(",") === "1,300,6");
      checked = D.audit(out.output0.data, dense.data);
    }
    return { rows, checked };
  } finally {
    for (const item of Object.values(out || {})) item.dispose();
    blob.dispose();
  }
}
async function infer(req) {
  stage = "infer";
  C.check(net && Number.isSafeInteger(req.tick) && req.tick > seq);
  const { width, height, data } = req.image;
  C.check(
    [width, height].every((n) => Number.isInteger(n) && n >= 3 && n <= 8189) &&
      width * height <= 4194304 &&
      data instanceof Uint8ClampedArray &&
      data.length === 4 * width * height,
  );
  seq = req.tick;
  const started = performance.now();
  let retried = false;
  for (;;) {
    const boxes = [],
      calls = [];
    let verified = 0;
    try {
      for (const area of TileFusion.views(width, height)) {
        const mark = performance.now();
        const { rows, checked } = await view(req.image, area);
        verified += checked;
        boxes.push(rows);
        calls.push(performance.now() - mark);
        send("progress", { tick: seq, done: boxes.length, engine: engine() });
      }
    } catch (error) {
      if (!gpu || !graph) throw error;
      await net.release().catch(() => {});
      gpu = false;
      net = await create(graph, false);
      graph = null;
      retried = true;
      continue;
    }
    stage = "fusion";
    const mark = performance.now();
    const proof = {};
    const rankings = TileFusion.rank(width, height, boxes, proof);
    send("result", {
      tick: seq,
      key,
      rankings,
      proof: proof.F3,
      counts: boxes.map((r) => r.length),
      verified: key === "scale" ? verified : null,
      calls,
      merge: performance.now() - mark,
      engine: engine(),
      retried,
      ms: performance.now() - started,
    });
    return;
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
  } catch (_) {
    send("error", { stage });
  } finally {
    busy = false;
  }
};
