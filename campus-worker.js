// Started only by a click. The worker sees two stills, never camera handles or filenames.
"use strict";
importScripts("campus-core.js", "onnx-common.js");
const base = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
const assets = {
  "ort.min.js":
    "924e4fcdfdf69acccff3d024d6e1ad3f41ca858d27fc4dd59fc4927dd933e7db",
  "ort-wasm-simd-threaded.jsep.mjs":
    "1cbcba8f2c769c1eecbab66a1b1e55ef11704515bf4306373e3db3c37cf6dcd8",
  "ort-wasm-simd-threaded.jsep.wasm":
    "b45970d0632383a057c27ca5b660b216f8e00c17cf8db9f6207b5e4abc839368",
};
let session = null,
  active = null,
  busy = false;
const output = (type, values = {}) => self.postMessage({ type, ...values });
const guard = (x) => {
  if (!x) throw Error("Unexpected input");
};
const clock = () => performance.now();
async function verified(file) {
  const response = await fetch(base + file, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  guard(response.ok);
  const data = await response.arrayBuffer();
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  guard(
    Array.from(bytes, (v) => v.toString(16).padStart(2, "0")).join("") ===
      assets[file],
  );
  return data;
}
async function load(key) {
  guard(CampusCore.models.includes(key));
  if (session) {
    guard(active === key);
    return;
  }
  output("loading");
  const [api, module_, wasm] = await Promise.all(
    Object.keys(assets).map(verified),
  );
  const url = (data) =>
    URL.createObjectURL(new Blob([data], { type: "text/javascript" }));
  const runtime = url(api),
    mjs = url(module_),
    binary = URL.createObjectURL(
      new Blob([wasm], { type: "application/wasm" }),
    );
  try {
    importScripts(runtime);
    ort.env.wasm.numThreads = 1;
    // The module cannot resolve a relative WASM name from its blob URL.
    // Both URLs point at the bytes checked above.
    ort.env.wasm.wasmPaths = { mjs, wasm: binary };
    output("weights");
    const bytes = await modelBytes(key);
    session = await ort.InferenceSession.create(bytes, {
      executionProviders: ["wasm"],
    });
    active = key;
  } finally {
    URL.revokeObjectURL(runtime);
    URL.revokeObjectURL(mjs);
    URL.revokeObjectURL(binary);
  }
}
const side = 640,
  n = side * side;
const surface = new OffscreenCanvas(side, side);
const ctx = surface.getContext("2d", { willReadFrequently: true });
function tensor(image, region, rt) {
  const [x, y, w, h] = region,
    iw = image.width,
    ih = image.height;
  const zoom = Math.min(side / (w * iw), side / (h * ih));
  const width = rt ? side : Math.round(w * iw * zoom),
    height = rt ? side : Math.round(h * ih * zoom);
  const l = Math.floor((side - width) / 2),
    t = Math.floor((side - height) / 2);
  ctx.fillStyle = "#727272";
  ctx.fillRect(0, 0, side, side);
  ctx.drawImage(image, x * iw, y * ih, w * iw, h * ih, l, t, width, height);
  const data = ctx.getImageData(0, 0, side, side).data,
    rgb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    rgb[i] = data[4 * i] / 255;
    rgb[n + i] = data[4 * i + 1] / 255;
    rgb[n * 2 + i] = data[4 * i + 2] / 255;
  }
  return {
    input: new ort.Tensor("float32", rgb, [1, 3, side, side]),
    l,
    t,
    width,
    height,
  };
}
function dense(data, cut) {
  guard(data.length === 84 * 8400);
  const collect = [];
  for (let i = 0; i < 8400; i++) {
    const p = data[4 * 8400 + i];
    if (p < cut) continue;
    let best = true;
    for (let k = 5; k < 84; k++)
      if (data[k * 8400 + i] > p) {
        best = false;
        break;
      }
    if (!best) continue;
    const cx = data[i],
      cy = data[8400 + i],
      w = data[16800 + i],
      h = data[25200 + i];
    if (!(w > 0 && h > 0)) continue;
    collect.push({
      x: cx - w / 2,
      y: cy - h / 2,
      r: cx + w / 2,
      d: cy + h / 2,
      p,
      area: w * h,
    });
  }
  collect.sort((a, b) => b.p - a.p);
  const keep = [];
  for (const box of collect)
    if (!keep.some((v) => overlap(box, v) > 0.5)) keep.push(box);
  return keep;
}
function endToEnd(data, cut, rt) {
  guard(data.length === 300 * 6);
  const k = rt ? side : 1,
    boxes = [];
  for (let i = 0; i < data.length; i += 6) {
    const [l, t, r, b, p, cls] = data.subarray(i, i + 6);
    if (cls === 0 && p >= cut)
      boxes.push({ x: k * l, y: k * t, r: k * r, d: k * b, p });
  }
  return boxes;
}
async function crop(img, region, key, cut) {
  const rt = key === "rtv4";
  const { input, l, t, width, height } = tensor(img, region, rt);
  const [x, y, w, h, min, max] = region;
  const result = await session.run({ [session.inputNames[0]]: input });
  try {
    const data = result[session.outputNames[0]].data;
    const raw = key === "vehicle" ? dense(data, cut) : endToEnd(data, cut, rt);
    const bound = (v) => Math.min(1, Math.max(0, v));
    const X = (u) => x + w * bound((u - l) / width),
      Y = (u) => y + h * bound((u - t) / height);
    const boxes = [];
    for (const o of raw) {
      const a = X(o.x),
        b = Y(o.y),
        c = X(o.r),
        d = Y(o.d),
        center = (a + c) / 2;
      if (a < c && b < d && min <= center && center < max)
        boxes.push([a, b, c, d, o.p]);
    }
    return boxes;
  } finally {
    input.dispose?.();
    for (const tensor of Object.values(result)) tensor.dispose?.();
  }
}
self.onmessage = async ({ data }) => {
  const { model, images, layouts, cut } = data;
  let phase = "input";
  try {
    guard(
      !busy &&
        images.length === 2 &&
        images.every((im) => im.width * 9 === im.height * 16 && im.width > 0),
    );
    busy = true;
    guard(
      CampusCore.cuts.includes(cut) &&
        CampusCore.pairs.some(
          ([a, b]) => a === layouts[0] && b === layouts[1],
        ) &&
        layouts.length === 2,
    );
    phase = "load";
    await load(model);
    phase = "run";
    const values = [];
    const total =
      2 * layouts.reduce((n, view) => n + CampusCore.crops(view).length, 0);
    let calls = 0;
    output("working", { calls, total });
    for (const image of images) {
      const group = [];
      for (const layout of layouts) {
        const start = clock(),
          boxes = [];
        for (const region of CampusCore.crops(layout)) {
          boxes.push(...(await crop(image, region, model, cut)));
          output("working", { calls: ++calls, total });
        }
        group.push({ layout, boxes, ms: clock() - start });
      }
      values.push(group);
    }
    output("result", { values, model, cut, calls, provider: "WASM" });
  } catch {
    output("error", { phase });
  } finally {
    for (const image of images || []) image?.close?.();
    busy = false;
  }
};
