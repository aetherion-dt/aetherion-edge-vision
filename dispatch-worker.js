// One worker, one frame in flight. Destroying the worker releases all model sessions.
importScripts("onnx-common.js", "track.js", "scene-policy.js");
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
const nets = new Map();
const providers = new Map();
async function session(key, gpu = false) {
  if (key === "person") key = "vehicle";
  if (!nets.has(key)) {
    if (!self.ort) {
      if (gpu && self.navigator.gpu) {
        try {
          importScripts(cdn + "ort.webgpu.min.js");
        } catch {}
      }
      if (!self.ort) importScripts(cdn + "ort.min.js");
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = cdn;
    }
    const bytes = await modelBytes(key);
    const create = (ep) =>
      ort.InferenceSession.create(bytes, { executionProviders: [ep] });
    if (gpu && self.navigator.gpu) {
      try {
        if (await self.navigator.gpu.requestAdapter()) {
          nets.set(key, await create("webgpu"));
          providers.set(key, "WebGPU");
        }
      } catch (e) {
        console.warn("WebGPU unavailable", e.message);
      }
    }
    if (!nets.has(key)) {
      nets.set(key, await create("wasm"));
      providers.set(key, "WASM");
    }
  }
  return nets.get(key);
}
const surface = new OffscreenCanvas(640, 640),
  ctx = surface.getContext("2d", { willReadFrequently: true });
async function predict(
  net,
  key,
  frame,
  x = 0,
  y = 0,
  w = 960,
  h = 540,
  paired = false,
) {
  const rf = key === "rf",
    side = rf ? 384 : key === "smoke" ? 320 : 640,
    N = side * side;
  ctx.fillStyle = "#727272";
  ctx.fillRect(0, 0, side, side);
  const pad = rf || w === h ? 0 : (side * 140) / 640;
  ctx.drawImage(frame, x, y, w, h, 0, pad, side, side - 2 * pad);
  const rgba = ctx.getImageData(0, 0, side, side).data,
    rgb = new Float32Array(3 * N);
  for (let i = 0; i < N; i++)
    for (let k = 0; k < 3; k++) rgb[k * N + i] = rgba[4 * i + k] / 255;
  const out = await net.run({
    [net.inputNames[0]]: new ort.Tensor("float32", rgb, [1, 3, side, side]),
  });
  if (!rf) {
    const scale = side / w;
    return decode(
      out[net.outputNames[0]],
      key,
      -x * scale,
      pad - y * scale,
      scale,
      paired
        ? 0.25
        : ["ppe", "fire", "multi", "smoke"].includes(key)
          ? 0.1
          : 0.35,
    );
  }
  return decodeDFine(out, w, h, 0.1);
}
async function infer(net, key, frame, step) {
  const boxes = await predict(net, key, frame);
  if (["ppe", "fire"].includes(key)) {
    const side = step == null ? null : chooseStrip(boxes, step);
    const extra = side
      ? await predict(net, key, frame, side === "left" ? 0 : 420, 0, 540, 540)
      : [];
    return combineBoxes(boxes, extra).filter(
      (b) => key !== "ppe" || b.label === "NO HELMET",
    );
  }
  if (key !== "rf") return boxes;
  const kept = boxes.filter((b) => b.p >= 0.35);
  const seeds = boxes
    .filter((b) => (b.r - b.x) * (b.d - b.y) < 0.035 * 960 * 540)
    .map((b) => [(b.x + b.r) / 2, (b.y + b.d) / 2]);
  if (seeds.length) {
    const score = ([cx, cy]) =>
      seeds.filter(
        ([x, y]) =>
          Math.abs(cx - x) < 0.23 * 960 && Math.abs(cy - y) < 0.23 * 540,
      ).length;
    const [cx, cy] = seeds.sort((a, b) => score(b) - score(a))[0];
    const x = Math.floor(Math.max(0, Math.min(cx - 240, 480))),
      y = Math.floor(Math.max(0, Math.min(cy - 135, 270)));
    for (const b of await predict(net, key, frame, x, y, 480, 270)) {
      if (
        b.p < 0.35 ||
        Math.min(b.x / 480, b.y / 270, 1 - b.r / 480, 1 - b.d / 270) < 0.015
      )
        continue;
      b.x += x;
      b.r += x;
      b.y += y;
      b.d += y;
      const area = (a) => ({ ...a, area: (a.r - a.x) * (a.d - a.y) });
      if (!kept.some((a) => overlap(area(a), area(b)) > 0.45)) kept.push(b);
    }
  }
  return kept;
}
onmessage = async ({ data: { key, frame, step, gpu, paired } }) => {
  try {
    const id = key === "person" ? "vehicle" : key;
    let net = await session(key, gpu);
    if (!frame) {
      postMessage({ ready: true });
      return;
    }
    const start = performance.now();
    let boxes;
    try {
      boxes = paired
        ? await predict(net, key, frame, 0, 0, 960, 540, true)
        : await infer(net, key, frame, step);
    } catch (e) {
      if (providers.get(id) !== "WebGPU") throw e;
      try {
        await net.release();
      } catch {}
      nets.delete(id);
      net = await session(key, false);
      boxes = paired
        ? await predict(net, key, frame, 0, 0, 960, 540, true)
        : await infer(net, key, frame, step);
    }
    postMessage({
      boxes,
      provider: providers.get(id),
      ms: Math.round(performance.now() - start),
    });
  } catch (e) {
    postMessage({ error: String(e.message).slice(0, 130) });
  } finally {
    frame?.close();
  }
};
