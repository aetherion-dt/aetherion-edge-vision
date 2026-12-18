// Worker-only loader. Verify all executable bytes before importing.
"use strict";
async function verifiedRuntime(C, cdn, gpu) {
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
