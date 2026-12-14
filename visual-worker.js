// One crop at a time. Model and fixed prompt embeddings only, no image uploads.
importScripts("onnx-common.js");
const cdn = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
let net, text;
const ctx = new OffscreenCanvas(224, 224).getContext("2d", {
  willReadFrequently: true,
});
onmessage = async ({ data: { frame } }) => {
  try {
    if (!frame) {
      importScripts(cdn + "ort.min.js");
      ort.env.wasm.wasmPaths = cdn;
      ort.env.wasm.numThreads = 1;
      text = await (await fetch("visual-prompts.json")).json();
      net = await ort.InferenceSession.create(await modelBytes("visual"), {
        executionProviders: ["wasm"],
      });
      postMessage({ ready: true });
      return;
    }
    const start = performance.now(),
      n = 224 * 224;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(frame, 0, 0, 224, 224);
    const pixels = ctx.getImageData(0, 0, 224, 224).data;
    ctx.clearRect(0, 0, 224, 224);
    const x = new Float32Array(3 * n);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++) x[j * n + i] = pixels[i * 4 + j] / 127.5 - 1;
    const result = await net.run(
      { pixel_values: new ort.Tensor("float32", x, [1, 3, 224, 224]) },
      ["pooler_output"],
    );
    const vector = result.pooler_output.data;
    const norm = Math.hypot(...vector);
    if (!(norm > 0) || vector.length !== 768) throw Error("Invalid embedding");
    const logits = text.vectors.map(
      (v) =>
        (v.reduce((sum, c, i) => sum + c * vector[i], 0) * text.scale) / norm,
    );
    const margin = logits[0] - Math.max(...logits.slice(1));
    if (!Number.isFinite(margin)) throw Error("Invalid scores");
    postMessage({ margin, ms: Math.round(performance.now() - start) });
  } catch (e) {
    postMessage({ error: String(e.message).slice(0, 100) });
  } finally {
    frame?.close();
  }
};
