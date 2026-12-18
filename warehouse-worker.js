// Explicit one-pair run. The only network requests are GETs for pinned dependencies.
// No image, pixel data or result is sent outside this worker and its parent page.
"use strict";
importScripts("plume-core.js", "warehouse-core.js");
const C = PlumeCore,
  H = WarehouseCore;
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
const hub = "https://huggingface.co/";
const rtPin =
  "377e66aff187f6b6b69d51932eebd7dc0303e914f470f05759eca929a8cd8360";
let step = "verify",
  busy = false;
const stage = (code) => {
  step = code;
  postMessage({ step });
};

async function runtime(gpu) {
  const manifest = await C.assets();
  const stem = gpu
    ? "ort-wasm-simd-threaded.asyncify"
    : "ort-wasm-simd-threaded";
  const libs = await Promise.all(
    [
      gpu ? "ort.webgpu.min.js" : "ort.wasm.min.js",
      stem + ".mjs",
      stem + ".wasm",
    ].map((name) => {
      const [n, h] = manifest.runtime[name];
      return C.fetchBytes(cdn + name, h, n);
    }),
  );
  const urls = libs.map((b, i) =>
    URL.createObjectURL(
      new Blob([b], { type: i === 2 ? "application/wasm" : "text/javascript" }),
    ),
  );
  try {
    importScripts(urls[0]);
    ort.env.logLevel = "error";
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = { mjs: urls[1], wasm: urls[2] };
    return urls;
  } catch (error) {
    urls.forEach((url) => URL.revokeObjectURL(url));
    throw error;
  }
}
async function graph(model) {
  H.check(H.keys[model]);
  if (model === 3)
    return C.fetchBytes("./weights/rtv4-s.onnx", rtPin, H.sizes[3]);
  const registry = await C.json("browser-models.json", H.models);
  const [path, digest] = registry[H.keys[model]];
  return C.fetchBytes(hub + path, digest, H.sizes[model]);
}
async function pair(model, inputs, weights, gpu) {
  const net = await ort.InferenceSession.create(weights, {
    executionProviders: gpu ? ["webgpu", "wasm"] : ["wasm"],
    logSeverityLevel: 3,
  });
  try {
    H.check(net.inputNames.length === 1 && net.outputNames.length === 1);
    const boxes = [],
      ms = [];
    stage("inference");
    for (const src of inputs) {
      let out;
      const t = new ort.Tensor("float32", H.chw(src), [1, 3, 640, 640]);
      try {
        const t0 = performance.now();
        out = await net.run({ [net.inputNames[0]]: t });
        const values = out[net.outputNames[0]];
        const data = values.data;
        ms.push(performance.now() - t0);
        boxes.push(H.decode(model, data, values.dims));
      } finally {
        for (const v of Object.values(out || {})) v.dispose();
        t.dispose();
      }
    }
    return { boxes, ms, engine: gpu ? "WebGPU + WASM" : "WASM" };
  } finally {
    await net.release().catch(() => {});
  }
}
async function run({ model, rgb, expected, preferGPU }) {
  H.check(
    Number.isInteger(model) &&
      H.keys[model] &&
      rgb.length === 2 &&
      expected.length === 2,
  );
  const input = [];
  for (let i = 0; i < 2; i++) {
    const pixels = H.pixels(rgb[i], model === 3);
    H.check((await C.sha(pixels)) === expected[i]);
    input.push(pixels);
  }
  const gpu = !!(preferGPU && navigator.gpu);
  stage("runtime");
  const urls = await runtime(gpu);
  try {
    stage("weights");
    const weights = await graph(model);
    stage("session");
    try {
      return await pair(model, input, weights, gpu);
    } catch (err) {
      if (!gpu) throw err;
      stage("fallback");
      return await pair(model, input, weights, false);
    }
  } finally {
    urls.forEach((url) => URL.revokeObjectURL(url));
  }
}
onmessage = async ({ data }) => {
  if (busy) return;
  busy = true;
  try {
    postMessage({ result: await run(data) });
  } catch {
    postMessage({ failed: step });
  }
};
