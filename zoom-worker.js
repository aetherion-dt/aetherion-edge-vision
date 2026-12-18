// Network inputs are hash-checked detectors, local selector coefficients and ONNX Runtime.
// Keep the model between frames, never a user's pixels or identity.
"use strict";
importScripts(
  "plume-core.js",
  "warehouse-core.js",
  "zoom-core.js",
  "zoom-route.js",
  "worker-runtime.js",
);
const C = PlumeCore,
  Z = ZoomCore,
  check = Z.check,
  cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/",
  hub = "https://huggingface.co/",
  files = [
    [
      "qtpose/yolo26s-detect-onnx/resolve/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5/yolo26s_detect.onnx",
      "f13b5ed01c2db50b6cd0009422ad3ae672b45f51f5536bb9c4f910b154f3ce80",
      38264385,
    ],
    [
      "imagingforgood/rfdetr-seg-nano-coco-onnx/resolve/df998cd462307c9c7f70440db272896e7a845703/model.onnx",
      "c03620923d319de71fc756c8585e2585a5ecc6e3d4398cf298c8d2991ceb37c6",
      122833543,
    ],
  ];
let stage = "",
  model = -1,
  gpu = false,
  active = false,
  net = null,
  weights = null,
  urls = [],
  refit = null;
function update(name, n = 0) {
  stage = name;
  postMessage({ stage, n });
}
async function create() {
  net = await ort.InferenceSession.create(gpu ? weights.slice(0) : weights, {
    executionProviders: gpu ? ["webgpu", "wasm"] : ["wasm"],
    logSeverityLevel: 3,
  });
  check(
    net.inputNames.length === 1 &&
      net.outputNames.length === (model === 1 ? 3 : 1),
  );
}
async function start(m, prefer) {
  check(m === 0 || m === 1);
  if (net) {
    check(m === model);
    return;
  }
  model = m;
  gpu = !!(prefer && navigator.gpu);
  update("runtime");
  urls = await verifiedRuntime(C, cdn, gpu);
  update("model");
  const [path, pin, size] = files[m];
  weights = await C.fetchBytes(hub + path, pin, size);
  update("initializing");
  await create();
}
async function one(rgb, t, expected) {
  const px = Z.pixels(rgb, model, t),
    tensor = Z.tensor(px, model);
  if (expected) {
    const pair = expected[t + 1];
    check((await C.sha(px)) === pair[0] && (await C.sha(tensor)) === pair[1]);
  }
  const n = model ? 312 : 640,
    input = new ort.Tensor("float32", tensor, [1, 3, n, n]);
  let outputs;
  try {
    const start = performance.now();
    outputs = await net.run({ [net.inputNames[0]]: input });
    const call = performance.now() - start;
    const result = Z.decode(model, outputs, t);
    return { ...result, call };
  } finally {
    input.dispose();
    for (const val of Object.values(outputs || {})) val.dispose();
  }
}
// Only the three published MEVA stills have a precomputed activity input.
// A file or camera always uses freshly computed local luminance differences.
const approvedSamples = [
  [
    "f25c78f7c78c834df16695c7a421394686de5f63db25dd8fb1985ae8eb0bdb49",
    "970d6fd31d03f54afe4677c6fb5866a26a3bb2de052ecf34b2634b4971443e48",
  ],
  [
    "6f326794d93bd73b3289713824768139efaa8e2a01354936a229c73aa5adc8cd",
    "e1b909e274fb9cd8eedccf46c3ff1089d986c8d4ca8c27f730c495a9b1065d7a",
  ],
  [
    "38f8cf67f109ded25e9969a5ab273b4f933c5b45a9b499487c7642dd35dc620d",
    "b52ea3ead9cd8cbeb7e1d0f40990a46acca5391180ceba14472c8b6a442b57e5",
  ],
];
async function evaluate({ rgb, expected, policy, tile, prior, activityGrid }) {
  const start = performance.now();
  check(rgb instanceof Uint8Array && rgb.length === 1920 * 1080 * 3);
  check(
    ["manual", "center", "motion", "residual", "learned", "all"].includes(
      policy,
    ),
  );
  check(
    prior === null ||
      (prior instanceof Uint8Array && prior.length === 320 * 180),
  );
  if (activityGrid != null) {
    check(prior === null && Array.isArray(expected) && expected.length === 16);
    check(
      activityGrid instanceof Uint8Array && activityGrid.length === 320 * 180,
    );
    const digest = await C.sha(rgb);
    const sample = approvedSamples.find((pair) => pair[0] === digest);
    check(sample && sample[1] === (await C.sha(activityGrid)));
  }
  if (policy === "learned") {
    check(prior || activityGrid);
    if (!refit)
      refit = ZoomRoute.checkRefit(
        await C.json("outputs/zoom-weights.json", ZoomRoute.weightsHash),
      );
  }
  const views = Array(16).fill(null);
  update("full");
  views[0] = await one(rgb, Z.FULL, expected);
  const activity =
    activityGrid ?? (prior ? Z.motion(prior, Z.luma(rgb)) : null);
  const motion = activity ? Z.totals(activity) : null;
  const residual = activity
    ? Z.totals(Z.remaining(activity, views[0].boxes, Z.limits[model]))
    : null;
  const ranking =
    policy === "learned"
      ? ZoomRoute.route(motion, residual, views[0].boxes, model, refit[model])
      : null;
  const chosen = ranking
    ? ranking.choice
    : policy === "motion"
      ? Z.choose(motion)
      : policy === "residual"
        ? Z.choose(residual)
        : policy === "center"
          ? 7
          : policy === "all"
            ? Z.ALL
            : tile;
  check(Z.ids.includes(chosen) || chosen === Z.ALL);
  const list = chosen === Z.ALL ? Z.ids : [chosen];
  for (let i = 0; i < list.length; i++) {
    update("crop", i + 1);
    const t = list[i];
    views[t + 1] = await one(rgb, t, expected);
  }
  return {
    views,
    chosen,
    motion,
    residual,
    ranking,
    wall: performance.now() - start,
    engine: gpu ? "WebGPU + WASM" : "WASM",
  };
}
async function processFrame(data) {
  try {
    await start(data.m, data.preferGPU);
    return await evaluate(data);
  } catch (error) {
    if (!gpu || !weights) throw error;
    update("fallback");
    if (net) await net.release().catch(() => {});
    net = null;
    gpu = false;
    await create();
    return await evaluate(data);
  }
}
onmessage = async ({ data }) => {
  if (active) return;
  active = true;
  try {
    if (data.close) {
      if (net) await net.release().catch(() => {});
      urls.forEach((u) => URL.revokeObjectURL(u));
      self.close();
    } else {
      const result = await processFrame(data);
      if (!gpu) weights = null;
      postMessage({ result });
    }
  } catch {
    postMessage({ failed: stage || "verify" });
  } finally {
    active = false;
  }
};
