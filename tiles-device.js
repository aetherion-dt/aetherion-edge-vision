// Dense outputs are read from an in-memory session only. The worker verifies
// the exact model file before adding an output, then verifies the new bytes.
// Neither the weights nor the augmented model are part of this distribution.
((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TileDevice = api;
})(globalThis, () => {
  "use strict";
  const dense = "/model/model.23/Concat_3_output_0";
  const sizes = { scale: 38264385, vehicle: 10720228 };
  const models =
    "6e0f72db2a038ad8548ac7d9d863bcf95d4d03d38d8cde0d3bd51c4facb4e636";
  const checked =
    "7fafe45df0d0ba31ace1fd102b81237b3395f38aa956e7b76b45bf60f01e76e5";
  function check(ok) {
    if (!ok) throw Error("Unexpected graph, tensor or candidate");
  }
  function varint(n) {
    const out = [];
    do {
      const byte = n % 128;
      n = Math.floor(n / 128);
      out.push(byte + (n ? 128 : 0));
    } while (n);
    return out;
  }
  function field(number, data) {
    return [...varint(number * 8 + 2), ...varint(data.length), ...data];
  }
  function exposeDense(original) {
    // Pinned ModelProto.graph = field 7, four-byte size at byte offset 20.
    const raw = new Uint8Array(original),
      size = 38262625,
      at = 24 + size;
    check(
      raw.length === sizes.scale &&
        raw[19] === 58 &&
        varint(size).every((v, i) => raw[i + 20] === v),
    );
    // GraphProto.output = field 12. Its ValueInfoProto describes one tensor
    // of float32 xyxy coordinates and class scores, shape [1,84,8400].
    const dims = [1, 84, 8400].flatMap((n) => field(1, [8, ...varint(n)]));
    const tensor = [8, 1, ...field(2, dims)];
    const output = field(12, [
      ...field(1, new TextEncoder().encode(dense)),
      ...field(2, field(1, tensor)),
    ]);
    const length = varint(size + output.length);
    check(length.length === 4 && output.length === 58);
    const bytes = new Uint8Array(raw.length + output.length);
    bytes.set(raw.subarray(0, at));
    bytes.set(length, 20);
    bytes.set(output, at);
    bytes.set(raw.subarray(at), at + output.length);
    return bytes.buffer;
  }
  function prepare(image, geometry, pixels) {
    // Ask for the unscaled bytes, then divide as in the CPU implementation.
    const tensor = pixels.prepare(image, geometry, true);
    for (let i = 0; i < tensor.length; i++) tensor[i] /= 255;
    return tensor;
  }
  const size = 8400;
  function proposals(key, raw, geometry, width, height) {
    check(
      Object.hasOwn(sizes, key) &&
        raw instanceof Float32Array &&
        raw.length === 84 * size &&
        raw.every(Number.isFinite),
    );
    const [x, y, r, b] = geometry.region,
      gain = 640 / Math.max(r - x, b - y);
    const rows = [];
    outer: for (let i = 0; i < size; i++) {
      const score = raw[4 * size + i];
      if (score < 0.005) continue;
      check(score <= 1);
      for (let k = 5; k < 84; k++)
        if (raw[k * size + i] > score) continue outer;
      let a = raw[i],
        c = raw[size + i],
        d = raw[2 * size + i],
        e = raw[3 * size + i];
      if (key === "vehicle") {
        const w = d / 2,
          h = e / 2;
        d = a + w;
        e = c + h;
        a -= w;
        c -= h;
      }
      a = (a - geometry.x) / gain + x;
      d = (d - geometry.x) / gain + x;
      c = (c - geometry.y) / gain + y;
      e = (e - geometry.y) / gain + y;
      const cx = (a + d) / 2,
        cy = (c + e) / 2;
      if (cx < x || cx >= r || cy < y || cy >= b) continue;
      a = Math.max(0, a);
      c = Math.max(0, c);
      d = Math.min(width, d);
      e = Math.min(height, e);
      if (a < d && c < e) rows.push([score, a, c, d, e]);
    }
    return rows;
  }
  function audit(selected, raw) {
    check(
      selected instanceof Float32Array &&
        selected.length === 1800 &&
        selected.every(Number.isFinite),
    );
    let total = 0;
    for (let offset = 0; offset < 1800; offset += 6) {
      const score = selected[offset + 4],
        label = selected[offset + 5];
      if (score === 0) {
        check(selected.subarray(offset, offset + 6).every((v) => v === 0));
        continue;
      }
      check(score > 0 && Number.isInteger(label) && label >= 0 && label < 80);
      let found = false;
      for (let i = 0; i < size; i++) {
        if (raw[(label + 4) * size + i] !== score) continue;
        if (
          [0, 1, 2, 3].every((k) => raw[k * size + i] === selected[offset + k])
        ) {
          found = true;
          break;
        }
      }
      check(found);
      total++;
    }
    return total;
  }
  return Object.freeze({
    dense,
    sizes,
    models,
    checked,
    exposeDense,
    prepare,
    proposals,
    audit,
  });
});
