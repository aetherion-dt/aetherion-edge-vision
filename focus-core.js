// Shared by the viewer, the ONNX worker and Node tests. Pixel boxes are
// half-open xyxy. Array positions are valid for one frame only.
((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FocusCore = api;
})(globalThis, () => {
  "use strict";
  const modes = ["full", "squares", "wide", "focus"];
  const models = ["newppe", "ppe", "rf"];
  const cut = 0.35;
  function check(ok) {
    if (!ok) throw new Error("Invalid focus input");
  }
  const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
  const positive = (b) =>
    b?.length === 4 && b.every(Number.isFinite) && b[0] < b[2] && b[1] < b[3];
  function retain(detections) {
    const ranked = detections
      .filter(
        ([p, b]) => Number.isFinite(p) && p >= cut && p <= 1 && positive(b),
      )
      .sort((a, b) => b[0] - a[0]);
    return {
      slots: ranked.slice(0, 4),
      overflow: Math.max(0, ranked.length - 4),
    };
  }
  function crop(rect, w, h, wide = false) {
    check(positive(rect) && Math.min(w, h) > 0);
    const [l, t, r, b] = rect;
    let side = Math.min(
      w,
      h,
      Math.max(96, Math.ceil(1.25 * (b - t)), Math.ceil(1.5 * (r - l))),
    );
    if (wide) side = Math.min(w, h, 2 * side);
    const x = clamp(Math.round((l + r - side) / 2), 0, w - side);
    const y = clamp(Math.round(t + 0.34 * (b - t) - side / 2), 0, h - side);
    return [x, y, x + side, y + side, x, x + side];
  }
  function tiles(slots, w, h, view) {
    check(modes.includes(view) && Math.min(w, h) >= 3);
    if (view === "full") return [[null, [0, 0, w, h, 0, w]]];
    if (view === "squares") {
      const mid = Math.round(w / 2);
      return [
        [null, [0, 0, Math.round((w * 9) / 16), h, 0, mid]],
        [null, [Math.round((w * 7) / 16), 0, w, h, mid, w]],
      ];
    }
    return slots.map(([, rect], i) => [i, crop(rect, w, h, view === "wide")]);
  }
  function owners(slots, rect) {
    const x = (rect[0] + rect[2]) / 2,
      y = (rect[1] + rect[3]) / 2;
    const out = [];
    slots.forEach(([, [l, t, r, b]], i) => {
      if (l <= x && x < r && t <= y && y < t + 0.4 * (b - t)) out.push(i);
    });
    return out;
  }
  function associate(slots, obs) {
    const evidence = slots.map(() => [null, null]),
      overlaps = slots.map(() => 0);
    let ambiguous = 0,
      outside = 0;
    for (const [owner, cls, p, b] of obs) {
      check((cls === 0 || cls === 1) && p >= 0 && p <= 1 && positive(b));
      const where = owners(slots, b);
      if (where.length > 1) {
        ambiguous++;
        where.forEach((i) => overlaps[i]++);
        continue;
      }
      if (!where.length || (owner !== null && where[0] !== owner)) {
        outside++;
        continue;
      }
      const pair = evidence[where[0]];
      if (!pair[cls] || p > pair[cls][0]) pair[cls] = [p, b];
    }
    return { evidence, ambiguous, outside, overlaps };
  }
  function state(pair) {
    if (!pair) return "empty";
    return pair[0]
      ? pair[1]
        ? "conflict"
        : "helmet"
      : pair[1]
        ? "noHelmet"
        : "absent";
  }
  function restore(area, coords) {
    check(coords.length === 4 && coords.every(Number.isFinite));
    const [l, t, r, b, start, end] = area;
    const box = coords.map((v, i) =>
      i % 2 ? t + clamp(v, 0, 1) * (b - t) : l + clamp(v, 0, 1) * (r - l),
    );
    const x = (box[0] + box[2]) / 2;
    return positive(box) && start <= x && x < end ? box : null;
  }
  function iou(a, b) {
    const area = ([l, t, r, d]) => (r - l) * (d - t);
    const c =
      Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
      Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    return c / (area(a) + area(b) - c);
  }
  function nms(rows, threshold) {
    const kept = [];
    for (const row of rows.sort((a, b) => b[0] - a[0]))
      if (!kept.some((prev) => iou(prev[1], row[1]) > threshold))
        kept.push(row);
    return kept;
  }
  function unfold(data, geom) {
    const { region, x, y, width, height } = geom;
    return restore(region, [
      (data[0] - x) / width,
      (data[1] - y) / height,
      (data[2] - x) / width,
      (data[3] - y) / height,
    ]);
  }
  function queries(data, geom, head = false) {
    check(data.length === 1800);
    const candidates = [];
    for (let i = 0; i < data.length; i += 6) {
      if (data[i + 5] !== Number(head) || data[i + 4] < (head ? 0.3 : cut))
        continue;
      const p = data[i + 4],
        box = head
          ? restore(geom.region, data.slice(i, i + 4))
          : unfold(data.slice(i, i + 4), geom);
      if (box) candidates.push([p, box]);
    }
    return head ? nms(candidates, 0.5) : candidates;
  }
  function equipment(key, data, geom) {
    const groups = [[], []],
      n = 8400,
      modern = key === "newppe",
      channels = modern ? 9 : 14;
    check((modern || key === "ppe") && data.length === n * channels);
    for (let i = 0; i < n; i++) {
      let winner = 4;
      for (let k = 5; k < channels; k++)
        if (data[k * n + i] > data[winner * n + i]) winner = k;
      const conf = data[winner * n + i],
        cls = winner === 4 ? 0 : winner === (modern ? 5 : 6) ? 1 : -1;
      if (cls === -1 || conf < cut) continue;
      const x = data[i],
        y = data[n + i],
        w = data[2 * n + i],
        h = data[3 * n + i];
      const box = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
      if (positive(box)) groups[cls].push([conf, box]);
    }
    const obs = [];
    groups.forEach((rows, cls) => {
      for (const [p, rect] of nms(rows, modern ? 0.7 : 0.5)) {
        const b = unfold(rect, geom);
        if (b) obs.push([cls, p, b]);
      }
    });
    return obs;
  }
  function pairedRegion(row, index, view) {
    if (!row.slots[index]) return null;
    const w = row.width,
      h = row.height,
      rect = row.slots[index][1],
      x = (rect[0] + rect[2]) / 2;
    return tiles(row.slots, w, h, view).find(([owner, b]) =>
      owner === null ? x >= b[4] && x < b[5] : owner === index,
    )[1];
  }
  return Object.freeze({
    modes,
    models,
    cut,
    clamp,
    check,
    positive,
    retain,
    crop,
    tiles,
    owners,
    associate,
    state,
    restore,
    iou,
    nms,
    queries,
    equipment,
    pairedRegion,
  });
});
