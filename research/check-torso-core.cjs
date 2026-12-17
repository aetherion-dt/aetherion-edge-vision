// Pure geometry and assembly checks. Optional local reconstruction from fp32.
"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const T = require("../torso-core.js"),
  C = require("../plume-core.js"),
  G = require("../camera-geometry.js");
const root = path.resolve(__dirname, "..");
const read = (s) => fs.readFileSync(path.join(root, s));
async function run() {
  const layout = read("outputs/torso-layout.json");
  assert.equal(await C.sha(layout), T.layout);
  const v = JSON.parse(layout);
  assert.equal(v.ops.length, 538);
  assert.equal(
    v.ops.reduce((s, [, , n, m]) => s + 4 * n * Math.max(m, 1), 0) +
      v.structure[0],
    v.output[0],
  );
  assert.equal(v.output[1], T.graph);
  assert.equal(v.source[2], T.source);
  assert.equal(await C.sha(read("browser-models.json")), T.catalog);
  const runtime = JSON.parse(read("outputs/plume-assets.json")).runtime;
  for (const gpu of [true, false]) {
    const prefix = "ort-wasm-simd-threaded" + (gpu ? ".asyncify" : "");
    const files = [
      gpu ? "ort.webgpu.min.js" : "ort.wasm.min.js",
      prefix + ".mjs",
      prefix + ".wasm",
    ];
    assert.equal(
      files.reduce((s, k) => s + runtime[k][0], 0),
      T.engines[gpu ? "webgpu" : "wasm"],
    );
  }
  const source = Uint32Array.from([1, 2, 3, 4, 5, 6, 7, 8]);
  const table = [
    [1, 0, 2, 3],
    [27, 24, 2, 0],
  ];
  const header = Uint8Array.from([13, 14, 15, 16]);
  const out = T.restore(table, header, source.buffer, 36);
  assert.deepEqual(
    [...new Uint32Array(out.slice(1, 25).buffer)],
    [1, 4, 2, 5, 3, 6],
  );
  assert.deepEqual([...new Uint32Array(out.slice(27, 35).buffer)], [7, 8]);
  assert.deepEqual([out[0], out[25], out[26], out[35]], [13, 14, 15, 16]);
  for (const invalid of [
    [[1, 1, 2, 3]],
    [[6, 0, 1, 0]],
    [[1, 0, 8, 9]],
    [[1, -1, 1, 1]],
    [[1, 0, 1.2, 0]],
    [
      [1, 0, 2, 2],
      [8, 0, 1, 0],
    ],
  ]) {
    assert.throws(() => T.restore(invalid, header, source.buffer, 36));
  }
  await assert.rejects(T.rebuild(v, new ArrayBuffer(12)));
  const block = (...dims) => ({
    dims,
    data: new Float32Array(dims.reduce((a, b) => a * b, 1)),
  });
  const image = { w: 8, h: 8, pixels: new Uint8ClampedArray(4 * 64) };
  for (let j = 0; j < 64; j++) image.pixels.set([255, 0, 80, 255], j * 4);
  const input = T.rgb(image, [0, 0, 8, 8], [4, 0]);
  assert.equal(input.input.length, 576 * 576 * 3);
  assert.equal(input.input[0], Math.fround((114 / 255 - 0.485) / 0.229));
  assert.equal(input.input[575], Math.fround((1 - 0.485) / 0.229));
  assert.equal(input.input[576 * 576 + 575], Math.fround(-0.456 / 0.224));
  assert.throws(() => T.rgb(image, [0, 0, 8, 8], [2, 2]));
  const dets = block(1, 100, 4),
    labels = block(1, 100, 2),
    keypoints = block(1, 100, 34, 8);
  dets.data.set([0.5, 0.5, 0.5, 0.5]);
  labels.data.fill(-40);
  labels.data.set([12, 0]);
  for (let k = 17; k < 34; k++)
    keypoints.data.set([0.5, 0.25, 0, 0, 0, 1, 0, 0], 8 * k);
  const raw = { dets, labels, keypoints };
  const row = T.decode(raw, input.g);
  assert.equal(row.length, 1);
  assert.equal(row[0].points.length, 17);
  assert.deepEqual(row[0].points[0], [0, 2, 0.5]);
  assert.deepEqual([row[0].x, row[0].y, row[0].r, row[0].d], [-2, 2, 2, 6]);
  assert.equal(row[0].trace, 3);
  assert(Math.abs(row[0].p - 1 / (1 + 2 * 3 ** 0.2)) < 1e-9);
  assert(G.visible(row[0]));
  labels.data.fill(-100);
  assert.equal(T.decode(raw, input.g).length, 0);
  keypoints.data[2] = NaN;
  assert.throws(() => T.decode(raw, input.g));
  const live = process.argv[2];
  if (live) {
    const file = fs.readFileSync(live);
    const net = await T.rebuild(
      v,
      file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    );
    assert.equal(await C.sha(net), T.graph);
    file[120000] ^= 1;
    await assert.rejects(
      T.rebuild(
        v,
        file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
      ),
    );
    console.log("Exact graph reconstructed and a one-bit change rejected");
  }
  console.log(
    "Decoder, active schema, alignment, bounds, transposes and digests verified",
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
