// One worker, one frame in flight. Destroying the worker releases all model sessions.
importScripts("onnx-common.js", "track.js", "scene-policy.js");
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
const nets = new Map();
const providers = new Map();
async function session(key, gpu = false) {
  if (key === "person") key = "vehicle";
  if (key.startsWith("scale")) key = "scale";
  if (key.startsWith("rtv4")) key = "rtv4";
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
async function forward(net, side) {
  const N = side * side;
  const rgba = ctx.getImageData(0, 0, side, side).data,
    rgb = new Float32Array(3 * N);
  for (let i = 0; i < N; i++)
    for (let k = 0; k < 3; k++) rgb[k * N + i] = rgba[4 * i + k] / 255;
  return net.run({
    [net.inputNames[0]]: new ort.Tensor("float32", rgb, [1, 3, side, side]),
  });
}

// Fit exactly once at model resolution, then map predictions back to the
// same 960 x 540 picture area used by the comparison overlay.
async function directFrame(net, key, frame) {
  if (!/^(scale|rtv4)(Person|Car)$/.test(key))
    throw new TypeError("Unsupported direct input");
  const rt = key.startsWith("rtv4");
  const side = 640,
    iw = frame.width,
    ih = frame.height;
  const scale = side / Math.max(iw, ih);
  const width = rt ? side : Math.max(1, Math.round(iw * scale));
  const height = rt ? side : Math.max(1, Math.round(ih * scale));
  const left = Math.floor((side - width) / 2);
  const top = Math.floor((side - height) / 2);
  ctx.fillStyle = "#727272";
  ctx.fillRect(0, 0, side, side);
  ctx.drawImage(frame, left, top, width, height);
  const out = await forward(net, side);
  const rows = out[net.outputNames[0]].data;
  const labels = names[key.endsWith("Person") ? "person" : "vehicle"];
  const fit = Math.min(960 / iw, 540 / ih);
  const viewW = iw * fit,
    viewH = ih * fit;
  const clip = (v) => Math.min(1, Math.max(0, v));
  const X = (v) =>
    (960 - viewW) / 2 + viewW * clip(rt ? v : (v - left) / width);
  const Y = (v) =>
    (540 - viewH) / 2 + viewH * clip(rt ? v : (v - top) / height);
  const boxes = [];
  for (let i = 0; i < rows.length; i += 6) {
    const [l, t, r, b, p, id] = rows.subarray(i, i + 6);
    if (!labels[id] || p < 0.35) continue;
    boxes.push({ label: labels[id], p, x: X(l), y: Y(t), r: X(r), d: Y(b) });
  }
  return boxes;
}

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
    rtv4 = key.startsWith("rtv4"),
    side = rf ? 384 : key === "smoke" ? 320 : 640;
  ctx.fillStyle = "#727272";
  ctx.fillRect(0, 0, side, side);
  const pad = rf || rtv4 || w === h ? 0 : (side * 140) / 640;
  ctx.drawImage(frame, x, y, w, h, 0, pad, side, side - 2 * pad);
  const out = await forward(net, side);
  if (rtv4) {
    const rows = out[net.outputNames[0]].data;
    const labels = names[key === "rtv4Person" ? "person" : "vehicle"];
    const clip = (n) => Math.min(1, Math.max(0, n));
    const boxes = [];
    for (let i = 0; i < rows.length; i += 6) {
      const [l, t, r, b, p, id] = rows.subarray(i, i + 6);
      if (!labels[id] || p < 0.35) continue;
      boxes.push({
        label: labels[id],
        p,
        x: w * clip(l),
        y: h * clip(t),
        r: w * clip(r),
        d: h * clip(b),
      });
    }
    return boxes;
  }
  if (key.startsWith("scale")) return out[net.outputNames[0]].data;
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
async function compareFrame(net, key, frame, mode) {
  if (mode === "source") return directFrame(net, key, frame);
  if (!key.startsWith("scale"))
    return (await predict(net, key, frame, 0, 0, 960, 540, true)).filter(
      (b) => mode === true || b.p >= 0.35,
    );
  async function region(x, y, w, h) {
    const rows = await predict(net, key, frame, x, y, w, h, true);
    const list = [];
    for (let i = 0; i < rows.length; i += 6) {
      const [l, t, r, b, p, id] = rows.subarray(i, i + 6);
      const label = names[key === "scalePerson" ? "person" : "vehicle"][id];
      if (!label || p < 0.1) continue;
      const X = (a) => x + (Math.min(640, Math.max(0, a)) * w) / 640;
      const Y = (a) => y + (Math.min(360, Math.max(0, a - 140)) * h) / 360;
      list.push({
        x: X(l),
        y: Y(t),
        r: X(r),
        d: Y(b),
        label,
        p,
        area: (X(r) - X(l)) * (Y(b) - Y(t)),
      });
    }
    return list;
  }
  const raw = await region(0, 0, 960, 540),
    out = raw.filter((b) => b.p >= 0.35);
  if (mode !== "focus") return out;
  const seeds = raw
    .filter((a) => a.area < 960 * 540 * 0.025 && a.p < 0.8)
    .map((a) => [(a.x + a.r) / 2, (a.y + a.d) / 2, 1 - a.p]);
  if (!seeds.length) return out;
  const weight = ([cx, cy]) =>
    seeds.reduce(
      (sum, [x, y, q]) =>
        sum +
        (Math.abs(x - cx) < 960 * 0.22 && Math.abs(y - cy) < 540 * 0.22
          ? q
          : 0),
      0,
    );
  const [cx, cy] = seeds.sort((a, b) => weight(b) - weight(a))[0];
  const x = Math.floor(Math.max(0, Math.min(480, cx - 240))),
    y = Math.floor(Math.max(0, Math.min(270, cy - 135)));
  for (const b of await region(x, y, 480, 270)) {
    if (
      b.p < 0.35 ||
      Math.min(
        (b.x - x) / 480,
        (b.y - y) / 270,
        1 - (b.r - x) / 480,
        1 - (b.d - y) / 270,
      ) < 0.015
    )
      continue;
    if (!out.some((a) => a.label === b.label && overlap(a, b) > 0.45))
      out.push(b);
  }
  return out;
}
onmessage = async ({ data: { key, frame, step, gpu, paired } }) => {
  try {
    const id = key.startsWith("rtv4")
      ? "rtv4"
      : key.startsWith("scale")
        ? "scale"
        : key === "person"
          ? "vehicle"
          : key;
    let net = await session(key, gpu);
    if (!frame) {
      postMessage({ ready: true });
      return;
    }
    const start = performance.now();
    let boxes;
    try {
      boxes = paired
        ? await compareFrame(net, key, frame, paired)
        : await infer(net, key, frame, step);
    } catch (e) {
      if (providers.get(id) !== "WebGPU") throw e;
      try {
        await net.release();
      } catch {}
      nets.delete(id);
      net = await session(key, false);
      boxes = paired
        ? await compareFrame(net, key, frame, paired)
        : await infer(net, key, frame, step);
    }
    postMessage({
      boxes,
      // Convert the worker clock to the window's monotonic time base on receipt.
      completed: performance.timeOrigin + performance.now(),
      provider: providers.get(id),
      ms: Math.round(performance.now() - start),
    });
  } catch (e) {
    postMessage({ error: String(e.message).slice(0, 130) });
  } finally {
    frame?.close();
  }
};
