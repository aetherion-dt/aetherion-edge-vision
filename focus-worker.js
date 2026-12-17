// Runs only after an explicit user action. The single in-flight frame
// arrives as raw pixels. The worker never receives a URL, file or stream.
"use strict";
importScripts("focus-core.js", "focus-pixels.js");
const C = FocusCore,
  P = FocusPixels;
const pin = "75424e7460a6169eeec1de246ef9f497ff9dad40911264fb5ee4e5471ef99616";
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
const hub = "https://huggingface.co/";
const send = (type, x = {}) => postMessage({ type, ...x });
const time = () => performance.now();
let busy = false,
  ready = false,
  backend = "",
  model = "",
  tick = 0;
const nets = new Map();
// Some GPU providers fail on empty GatherND output. A provider failure
// is not evidence of an empty scene. Keep the exact verified graph for
// one CPU retry, and re-run the entire frame for a consistent comparison.
const retry = new Map(),
  fallback = new Set();
let phase = "engine";
async function sha(data) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
}
async function checked(url, hash, expected, fetchOptions = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 150000);
  try {
    const options = {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
      ...fetchOptions,
    };
    let res;
    try {
      res = await fetch(url, options);
      if (!res.ok) throw Error("Download failed");
    } catch (e) {
      if (
        !url.startsWith(hub) ||
        !hub.startsWith("https:") ||
        controller.signal.aborted
      )
        throw e;
      res = await fetch(url + "?download=true", options);
      if (!res.ok) throw Error("Model download failed");
    }
    const data = await res.arrayBuffer();
    if (
      (expected && data.byteLength !== expected) ||
      (await sha(data)) !== hash
    ) {
      phase = "integrity";
      throw Error("Checksum failed");
    }
    return new Uint8Array(data);
  } finally {
    clearTimeout(timer);
  }
}
async function engine(assets, gpu) {
  phase = "engine";
  send("phase", { phase });
  const js = gpu ? "ort.webgpu.min.js" : "ort.min.js";
  const files = [
    js,
    "ort-wasm-simd-threaded.jsep.mjs",
    "ort-wasm-simd-threaded.jsep.wasm",
  ];
  const assetsInfo = {
    ...assets.runtime,
    "ort.webgpu.min.js": [
      "4dec2f5e74de2ec0f496d39ef55ec23762e8c6ca58cb958e691c9f2350a7b1c8",
      357648,
    ],
  };
  const parts = await Promise.all(
    files.map((file) => checked(cdn + file, ...assetsInfo[file])),
  );
  const urls = parts.map((data, i) =>
    URL.createObjectURL(
      new Blob([data], {
        type: i === 2 ? "application/wasm" : "text/javascript",
      }),
    ),
  );
  try {
    importScripts(urls[0]);
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = { mjs: urls[1], wasm: urls[2] };
    ort.env.logLevel = "error";
    // Keep the URLs through the first session creation, including any
    // WebGPU provider fallback. They never contain input pixels.
    return urls;
  } catch (e) {
    urls.forEach((url) => URL.revokeObjectURL(url));
    throw e;
  }
}
async function init(key, requestGPU) {
  C.check(C.models.includes(key) && !model);
  model = key;
  const assets = JSON.parse(
    new TextDecoder().decode(await checked("outputs/focus-assets.json", pin)),
  );
  const gpu = Boolean(requestGPU && self.navigator.gpu);
  const urls = await engine(assets, gpu);
  backend = gpu ? "webgpu+wasm" : "wasm";
  const names = key === "rf" ? ["scale", "head", "classify"] : ["scale", key];
  try {
    for (const name of names) {
      phase = name;
      send("phase", { phase });
      const [path, hash, bytes] = assets.models[name];
      const data = await checked(hub + path, hash, bytes);
      phase = "compile";
      send("phase", { phase, name });
      const create = (providers) =>
        ort.InferenceSession.create(data, { executionProviders: providers });
      let net;
      if (gpu && name !== "classify") {
        try {
          net = await create(["webgpu", "wasm"]);
          retry.set(name, data);
        } catch {
          net = await create(["wasm"]);
          fallback.add(name);
        }
      } else net = await create(["wasm"]);
      nets.set(name, net);
    }
    ready = true;
    send("ready", { model, backend });
  } finally {
    urls.forEach((url) => URL.revokeObjectURL(url));
  }
}
async function evaluate(key, data, side, batch = 1) {
  const net = nets.get(key);
  const tensor = new ort.Tensor("float32", data, [batch, 3, side, side]);
  let result;
  try {
    try {
      result = await net.run({ [net.inputNames[0]]: tensor });
    } catch (cause) {
      if (!retry.has(key)) throw cause;
      const graph = retry.get(key);
      retry.delete(key);
      await net.release().catch(() => {});
      nets.set(
        key,
        await ort.InferenceSession.create(graph, {
          executionProviders: ["wasm"],
        }),
      );
      fallback.add(key);
      throw RetryFrame;
    }
    const output = result[net.outputNames[0]];
    const raw = output.data.slice();
    C.check(raw.every(Number.isFinite));
    return raw;
  } finally {
    tensor.dispose();
    if (result) for (const output of Object.values(result)) output.dispose();
  }
}
async function predict(img, key, region) {
  const head = key === "head",
    geom = P.layout(region, head);
  const data = P.prepare(img, geom, head);
  const raw = await evaluate(key, data, geom.side);
  if (head || key === "scale") return C.queries(raw, geom, head);
  return C.equipment(key, raw, geom);
}
async function gear(img, view, slots) {
  const then = time(),
    observations = [],
    eligible = [];
  const tiles = C.tiles(slots, img.width, img.height, view);
  for (const [owner, area] of tiles) {
    if (model !== "rf") {
      for (const [cls, p, box] of await predict(img, model, area))
        observations.push([owner, cls, p, box]);
    } else {
      for (const [p, box] of await predict(img, "head", area)) {
        const where = C.owners(slots, box);
        if (where.length === 1 && (owner === null || where[0] === owner))
          eligible.push([owner, p, box]);
        else observations.push([owner, 0, p, box]);
      }
    }
  }
  for (let i = 0; i < eligible.length; i += 8) {
    const group = eligible.slice(i, i + 8);
    const rgb = P.headPixels(
      img,
      group.map((item) => item[2]),
    );
    const probs = await evaluate("classify", rgb, 224, group.length);
    C.check(probs.length === group.length);
    group.forEach(([owner, p, box], j) => {
      C.check(probs[j] >= 0 && probs[j] <= 1);
      observations.push([owner, Number(probs[j] < 0.5), p, box]);
    });
  }
  const audit = C.associate(slots, observations);
  return {
    ...audit,
    detectorCalls: tiles.length,
    heads: eligible.length,
    classifierCalls: Math.ceil(eligible.length / 8),
    ms: time() - then,
  };
}
const RetryFrame = Symbol("restart");
async function infer(message) {
  const start = time();
  // Each retry consumes a distinct graph. Never loop on a failed CPU run.
  while (true) {
    try {
      return await processFrame(message, start);
    } catch (e) {
      if (e !== RetryFrame) throw e;
    }
  }
}
async function processFrame({ width, height, data, views, serial }, start) {
  const img = { width, height, data };
  C.check(
    ready &&
      Number.isInteger(width) &&
      Number.isInteger(height) &&
      Math.min(width, height) >= 16 &&
      Math.max(width, height) <= 4096 &&
      width * height <= 10485760 &&
      data.length === width * height * 4,
  );
  C.check(
    Array.isArray(views) &&
      views.length >= 2 &&
      views.length <= 4 &&
      new Set(views).size === views.length &&
      views.every((v) => C.modes.includes(v)),
  );
  phase = "inference";
  const first = time(),
    detections = [];
  for (const [, area] of C.tiles([], width, height, "squares"))
    detections.push(...(await predict(img, "scale", area)));
  const { slots, overflow } = C.retain(detections);
  const personMS = time() - first;
  const arms = {};
  const order = tick % 2 ? [...views].reverse() : views;
  for (const view of order) arms[view] = await gear(img, view, slots);
  tick++;
  send("frame", {
    serial,
    model,
    backend: retry.size ? "webgpu+wasm" : "wasm",
    fallback: Array.from(fallback),
    retryMS: first - start > 1 ? Math.round(first - start) : 0,
    row: {
      width,
      height,
      slots,
      overflow,
      personMS,
      models: { [model]: arms },
      ms: time() - first,
    },
  });
}
self.onmessage = async ({ data }) => {
  if (busy) return send("error", { phase: "busy" });
  busy = true;
  try {
    if (data.type === "init") await init(data.model, data.gpu);
    else if (data.type === "frame") await infer(data);
    else throw Error("Message rejected");
  } catch {
    send("error", { phase });
  } finally {
    busy = false;
  }
};
