// The caller captures one frame at a time. The worker keeps the model sessions,
// never media or track state. Terminating the worker cancels the entire run.
"use strict";
importScripts("plume-core.js", "onnx-common.js", "camera-geometry.js");
const C = PlumeCore,
  G = CameraGeometry;
const hub = "https://huggingface.co/";
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
const modelList =
  "6e0f72db2a038ad8548ac7d9d863bcf95d4d03d38d8cde0d3bd51c4facb4e636";
const sizes = {
  ppe: 10672292,
  vehicle: 10720228,
  fire: 12265181,
  fall: 11804474,
  newcar: 10249081,
  newppe: 38162231,
  multi: 12956131,
  dfine: 15434994,
  rf: 108074865,
  smoke: 12139911,
  scale: 38264385,
};
const runtime = {
  "ort-wasm-simd-threaded.jsep.mjs": [
    44677,
    "1cbcba8f2c769c1eecbab66a1b1e55ef11704515bf4306373e3db3c37cf6dcd8",
  ],
  "ort-wasm-simd-threaded.jsep.wasm": [
    21872216,
    "b45970d0632383a057c27ca5b660b216f8e00c17cf8db9f6207b5e4abc839368",
  ],
  "ort-wasm-simd-threaded.mjs": [
    20856,
    "30dd851d9c00622940500f71ddd2ff8820c5cb65270816080175b958705385a8",
  ],
  "ort-wasm-simd-threaded.wasm": [
    11210254,
    "71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4",
  ],
  "ort.min.js": [
    357641,
    "924e4fcdfdf69acccff3d024d6e1ad3f41ca858d27fc4dd59fc4927dd933e7db",
  ],
  "ort.webgpu.min.js": [
    357648,
    "4dec2f5e74de2ec0f496d39ef55ec23762e8c6ca58cb958e691c9f2350a7b1c8",
  ],
};

const graph = (k) => ({ person: "vehicle", newperson: "newcar" })[k] || k;
const pose = (k) => k === "multi" || k === "fall";
const flags = {
  "fall,multi": "pose",
  "ppe,newppe": "ppe",
  "vehicle,newcar": "vehicle",
  "person,newperson": "person",
};
let busy = false,
  stage = "setup",
  serial = -1,
  keys = [],
  engine = "";
const sessions = new Map();
function send(type, content = {}) {
  self.postMessage({ type, serial, ...content });
}
function phase(name, extra = {}) {
  stage = name;
  send("progress", { stage, ...extra });
}
async function loadRuntime(gpu) {
  const stem = "ort-wasm-simd-threaded" + (gpu ? ".jsep" : "");
  const files = [
    gpu ? "ort.webgpu.min.js" : "ort.min.js",
    stem + ".mjs",
    stem + ".wasm",
  ];
  const data = await Promise.all(
    files.map((name) =>
      C.fetchBytes(cdn + name, runtime[name][1], runtime[name][0]),
    ),
  );
  const urls = data.map((buffer, i) =>
    URL.createObjectURL(
      new Blob([buffer], {
        type: i === 2 ? "application/wasm" : "text/javascript",
      }),
    ),
  );
  try {
    importScripts(urls[0]);
    ort.env.logLevel = "error";
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = { mjs: urls[1], wasm: urls[2] };
    return urls;
  } catch (err) {
    urls.forEach((url) => URL.revokeObjectURL(url));
    throw err;
  }
}
async function init(msg) {
  C.check(
    !keys.length &&
      Array.isArray(msg.keys) &&
      msg.keys.length >= 1 &&
      msg.keys.length <= 2,
  );
  keys = msg.keys;
  C.check(
    keys.every(
      (k) =>
        typeof k === "string" &&
        Object.hasOwn(sizes, graph(k)) &&
        k !== "scale",
    ),
  );
  C.check(keys.length === 1 || Object.hasOwn(flags, keys.join(",")));
  C.check(["wasm", "webgpu"].includes(msg.engine));
  phase("manifest");
  const info = await C.json("browser-models.json", modelList);
  let gpu = Boolean(msg.engine === "webgpu" && self.navigator.gpu);
  if (gpu) {
    try {
      gpu = Boolean(await navigator.gpu.requestAdapter());
    } catch {
      gpu = false;
    }
  }
  phase("runtime");
  const urls = await loadRuntime(gpu);
  try {
    const models = [];
    for (const [index, key] of keys.entries()) {
      phase("model", { index });
      const name = graph(key),
        [url, hash] = info[name];
      models.push(await C.fetchBytes(hub + url, hash, sizes[name]));
    }
    const create = async (useGPU) => {
      for (const [i, key] of keys.entries()) {
        phase("setup", { index: i });
        const session = await ort.InferenceSession.create(models[i], {
          executionProviders: useGPU ? ["webgpu", "wasm"] : ["wasm"],
          logSeverityLevel: 3,
        });
        C.check(session.inputNames.length === 1);
        sessions.set(key, session);
      }
    };
    try {
      await create(gpu);
    } catch (err) {
      if (!gpu) throw err;
      for (const session of sessions.values()) await session.release();
      sessions.clear();
      gpu = false;
      await create(false);
    }
    engine = gpu ? "webgpu+wasm" : "wasm";
    send("ready", { engine, keys });
  } finally {
    for (const u of urls) URL.revokeObjectURL(u);
  }
}
async function predict(key, prepared, cut) {
  const net = sessions.get(key);
  const { g, input } = prepared;
  const tensor = new ort.Tensor("float32", input, [1, 3, g.side, g.side]);
  const t = performance.now();
  let output;
  try {
    output = await net.run({ [net.inputNames[0]]: tensor });
    const ms = performance.now() - t;
    let boxes;
    if (key === "rf" || key === "dfine") {
      boxes = decodeDFine(output, g.w, g.h, cut).map((a) => ({
        ...a,
        x: a.x + g.left,
        r: a.r + g.left,
        y: a.y + g.top,
        d: a.d + g.top,
      }));
    } else {
      boxes = decode(
        output[net.outputNames[0]],
        key,
        g.x - g.left * g.scale,
        g.y - g.top * g.scale,
        g.scale,
        cut,
      );
    }
    return { boxes: boxes.filter(G.finite), ms };
  } finally {
    tensor.dispose();
    if (output) for (const value of Object.values(output)) value.dispose();
  }
}
async function pass(image, view, shift, threshold) {
  const prepared = new Map(),
    answers = [];
  for (const key of keys) {
    const square = key === "rf" || key === "dfine";
    const side = key === "rf" ? 384 : key === "smoke" ? 320 : 640;
    const style = side + (square ? "/square" : "/fit");
    if (!prepared.has(style))
      prepared.set(style, G.rgb(image, view, shift, side, square));
    answers.push(await predict(key, prepared.get(style), threshold));
  }
  return answers;
}
async function shiftTest(image, view, area, trace) {
  const observations = [];
  for (const shift of G.shifts)
    observations.push(await pass(image, view, shift, 0.1));
  const rows = [];
  for (const [i, key] of keys.entries()) {
    const raw = observations.map((a) => a[i].boxes);
    const { summary, votes } = G.stability(raw, area);
    if (trace) {
      // One digest of the five complete prediction arrays. No joint coordinates
      // or persistent object IDs cross the worker boundary in the research run.
      const checksum = await C.sha(
        new TextEncoder().encode(JSON.stringify(raw)),
      );
      rows.push({ key, summary, checksum });
    } else {
      const boxes = raw[0].map((a) =>
        votes.has(a) ? { ...a, support: votes.get(a) } : a,
      );
      rows.push({
        key,
        boxes,
        summary,
        ms: observations.reduce((sum, r) => sum + r[i].ms, 0),
      });
    }
  }
  return rows;
}
async function probe(image) {
  C.check(
    engine === "wasm" &&
      keys.join(",") === "fall,multi" &&
      image.w === 960 &&
      image.h === 540,
  );
  const area = [336, 198, 624, 342];
  const wide = await shiftTest(image, [0, 0, 960, 540], area, true);
  const crop = await shiftTest(image, [320, 180, 320, 180], area, true);
  return { wide, crop };
}
async function run(msg) {
  const { image, view, kind } = msg;
  const { w, h } = image;
  const isPose = keys.every(pose);
  const single = keys.length === 1 && keys[0] === "fall";
  C.check(["plain", "shift", "two", "grid"].includes(kind));
  const start = performance.now();
  let rows,
    calls = 1,
    area = null;
  if (kind === "shift") {
    C.check(isPose && !single);
    const [x, y, width, height] = view;
    const bounded = msg.testArea || [x, y, x + width, y + height];
    area = bounded;
    rows = await shiftTest(image, view, bounded, false);
    calls = 5;
  } else if (kind === "plain") {
    rows = (
      await pass(image, view, [0, 0], isPose && !single ? 0.1 : 0.35)
    ).map((a, i) => ({ ...a, key: keys[i] }));
  } else {
    C.check(
      !isPose &&
        keys.length === 1 &&
        ["fire", "ppe", "newppe", "smoke"].includes(keys[0]),
    );
    const views = G.grid(w, h, kind);
    calls = views.length;
    const [base] = await pass(image, views[0], [0, 0], 0.35);
    const main = base.boxes.length;
    const more = [];
    for (const other of views.slice(1)) {
      const [added] = await pass(image, other, [0, 0], 0.35);
      more.push(...added.boxes);
      base.ms += added.ms;
    }
    for (const box of more.sort((a, b) => b.p - a.p)) {
      if (
        !base.boxes.some(
          (a) => a.label === box.label && G.intersects(a, box) > 0.5,
        )
      )
        base.boxes.push({ ...box, extra: true });
    }
    rows = [{ ...base, key: keys[0], main }];
  }
  return { rows, calls, area, elapsed: performance.now() - start };
}
self.onmessage = async ({ data: msg }) => {
  if (busy || !Number.isSafeInteger(msg.serial) || msg.serial <= serial)
    return send("error", { stage: "order" });
  busy = true;
  serial = msg.serial;
  try {
    if (msg.type === "init") await init(msg);
    else {
      stage = "predict";
      C.check(engine && ["probe", "frame"].includes(msg.type));
      if (msg.type === "probe") send("counts", await probe(msg.image));
      else send("result", await run(msg));
    }
  } catch {
    send("error", { stage });
  } finally {
    if (msg.image?.pixels?.fill) msg.image.pixels.fill(0);
    busy = false;
  }
};
