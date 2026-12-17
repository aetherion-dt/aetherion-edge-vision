// RF-DETR Keypoint Preview. No arbitrary graph, executable model code or input URL.
((root, build) => {
  if (typeof module === "object" && module.exports)
    module.exports = build(
      require("./plume-core.js"),
      require("./camera-geometry.js"),
    );
  else root.TorsoCore = build(root.PlumeCore, root.CameraGeometry);
})(globalThis, (C, G) => {
  "use strict";
  const { check } = C;
  const layout =
    "97d0347370a232dc7a7757f47404efaef0eb7a0f761cd9ee0c18ed51e14558ac";
  const source =
    "3ff440f626de4640ecc88e22eb824dcd76efbfae3d62806289d863151910a80e";
  const graph =
    "e27b4391d79a120e0b2f7ff7aec37e7be36fbdcd7e993e799386d5c1f393ac58";
  const catalog =
    "6e0f72db2a038ad8548ac7d9d863bcf95d4d03d38d8cde0d3bd51c4facb4e636";
  const lengths = { fall: 11804474, multi: 12956131, rf: 162993440 };
  const engines = { wasm: 14927386, webgpu: 28872006 };
  const keys = Object.keys(lengths);
  function restore(ops, structure, bytes, outputBytes) {
    const end = bytes.byteLength;
    check(
      bytes instanceof ArrayBuffer &&
        end % 4 === 0 &&
        structure instanceof Uint8Array,
    );
    const src = new Uint32Array(bytes),
      raw = new Uint8Array(bytes);
    const dest = new Uint8Array(outputBytes);
    let pos = 0,
      head = 0;
    // Tensor protobuf payloads need not be aligned. Use a scratch vector only
    // for a transpose, copying bit patterns without floating point evaluation.
    const scratch = new Uint32Array(589824);
    for (const cmd of ops) {
      check(
        cmd.length === 4 && cmd.every((x) => Number.isSafeInteger(x) && x >= 0),
      );
      const [out, offset, n, m] = cmd;
      const size = n * Math.max(1, m) * 4,
        gap = out - pos;
      check(
        n > 0 &&
          gap >= 0 &&
          head + gap <= structure.length &&
          offset % 4 === 0 &&
          Number.isSafeInteger(size) &&
          offset + size <= end &&
          out + size <= outputBytes,
      );
      dest.set(structure.subarray(head, head + gap), pos);
      head += gap;
      if (m === 0) dest.set(raw.subarray(offset, offset + size), out);
      else {
        check(n * m <= scratch.length);
        for (let i = 0, r = offset / 4; i < n; i++, r += m) {
          for (let j = 0, p = i; j < m; j++, p += n) scratch[p] = src[r + j];
        }
        dest.set(new Uint8Array(scratch.buffer, 0, size), out);
      }
      pos = out + size;
    }
    check(pos + structure.length - head === outputBytes);
    dest.set(structure.subarray(head), pos);
    return dest;
  }
  async function recipe() {
    const v = await C.json("outputs/torso-layout.json", layout);
    check(
      v.schema === 1 &&
        v.source[1] === lengths.rf &&
        v.source[2] === source &&
        v.output[1] === graph &&
        v.output[0] === 145070503 &&
        v.ops.length === 538,
    );
    return v;
  }
  async function rebuild(v, bytes, onVerified = () => {}) {
    check(bytes.byteLength === lengths.rf && (await C.sha(bytes)) === source);
    onVerified();
    const packed = Uint8Array.from(atob(v.structure[2]), (x) =>
      x.charCodeAt(0),
    );
    const stream = new Blob([packed])
      .stream()
      .pipeThrough(new DecompressionStream("gzip"));
    const data = await new Response(stream).arrayBuffer();
    check(
      data.byteLength === v.structure[0] &&
        (await C.sha(data)) === v.structure[1],
    );
    const model = restore(v.ops, new Uint8Array(data), bytes, v.output[0]);
    check((await C.sha(model)) === graph);
    return model;
  }
  function axis(size, off, limit, stride) {
    const a = new Int32Array(576),
      b = new Int32Array(576),
      p = new Float64Array(576);
    const index = (x) => (x >= 0 && x < limit ? x * stride : -1);
    for (let i = 0; i < 576; i++) {
      const z = Math.max(0, Math.min(size - 1, ((i + 0.5) * size) / 576 - 0.5)),
        q = Math.floor(z);
      a[i] = index(q + off);
      b[i] = index(Math.min(q + 1, size - 1) + off);
      p[i] = z - q;
    }
    return { a, b, p };
  }
  function rgb({ w, h, pixels }, view, shift) {
    G.extent(w, h);
    const [left, top, width, height] = view;
    check(
      view.length === 4 &&
        view.every(Number.isInteger) &&
        left >= 0 &&
        top >= 0 &&
        width > 0 &&
        height > 0 &&
        width + left <= w &&
        height + top <= h &&
        pixels.BYTES_PER_ELEMENT === 1 &&
        pixels.length === w * h * 4,
    );
    check(G.shifts.some((p) => p[0] === shift[0] && p[1] === shift[1]));
    const ox = left - shift[0],
      oy = top - shift[1];
    const X = axis(width, ox, w, 4),
      Y = axis(height, oy, h, 4 * w);
    const means = [0.485, 0.456, 0.406],
      std = [0.229, 0.224, 0.225],
      size = 576 * 576;
    const input = new Float32Array(3 * size);
    for (let y = 0; y < 576; y++) {
      const a = Y.a[y],
        b = Y.b[y],
        dy = Y.p[y];
      for (let x = 0; x < 576; x++) {
        const c = X.a[x],
          d = X.b[x],
          dx = X.p[x];
        for (let k = 0; k < 3; k++) {
          const tl = a < 0 || c < 0 ? 114 : pixels[a + c + k],
            tr = a < 0 || d < 0 ? 114 : pixels[a + d + k],
            bl = b < 0 || c < 0 ? 114 : pixels[b + c + k],
            br = b < 0 || d < 0 ? 114 : pixels[b + d + k];
          const u = tl + (tr - tl) * dx,
            v = bl + (br - bl) * dx;
          input[k * size + y * 576 + x] =
            ((u + (v - u) * dy) / 255 - means[k]) / std[k];
        }
      }
    }
    return { input, g: { w: width, h: height, left: ox, top: oy, side: 576 } };
  }
  const sigmoid = (x) => 1 / (1 + Math.exp(-x));
  function decode({ dets, labels, keypoints }, g) {
    for (const [t, dims] of [
      [dets, "1,100,4"],
      [labels, "1,100,2"],
      [keypoints, "1,100,34,8"],
    ]) {
      check(t.dims.join(",") === dims && t.data.every(Number.isFinite));
    }
    const prob = Array.from(labels.data, sigmoid);
    const order = Array.from(prob.keys())
      .sort((a, b) => prob[b] - prob[a] || a - b)
      .slice(0, 100);
    const poses = [];
    for (const j of order) {
      if (!(j % 2)) continue;
      const i = Math.floor(j / 2),
        pts = [];
      let weight = 0,
        total = 0;
      for (let r = 17; r < 34; r++) {
        const f = keypoints.data,
          z = 8 * (34 * i + r),
          q = sigmoid(f[z + 2]);
        pts.push([f[z] * g.w + g.left, f[z + 1] * g.h + g.top, q]);
        const p = Math.max(q, 1e-12),
          a = f[z + 4],
          b = f[z + 5],
          e = f[z + 6];
        weight += p;
        total +=
          p *
          (Math.exp(-2 * a) +
            Math.exp(-2 * e) +
            Math.max(Math.abs(b), 1e-12) ** 2 * Math.exp(-2 * (a + e)));
      }
      const trace = total / weight;
      const p = sigmoid(Math.log(prob[j]) - 0.2 * Math.log(trace));
      const [x, y, w, h] = dets.data.subarray(4 * i, 4 * i + 4);
      const item = {
        x: (x - w / 2) * g.w + g.left,
        y: (y - h / 2) * g.h + g.top,
        r: (x + w / 2) * g.w + g.left,
        d: (y + h / 2) * g.h + g.top,
        p,
        idx: i,
        points: pts,
        trace,
      };
      if (G.finite(item) && p >= 0.25) poses.push(item);
    }
    return poses.sort((a, b) => b.p - a.p || a.idx - b.idx);
  }
  return {
    keys,
    lengths,
    engines,
    catalog,
    layout,
    source,
    graph,
    restore,
    recipe,
    rebuild,
    rgb,
    decode,
  };
});
