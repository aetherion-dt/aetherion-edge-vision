// Pure clock arithmetic and a vehicle decoder. The activity counts are independent.
((host, build) => {
  const api = build();
  if (typeof module === "object" && module.exports) module.exports = api;
  else host.OffsetsCore = api;
})(globalThis, () => {
  "use strict";
  const plan =
    "c54752da872ee683d881962cbe3212253c812ce4d6d0378071348f1039c0bd5d";
  const audit =
    "b8f437ea7ade93700880e5ed0d2cca88c68f1211131b7adef73dd99999612464";
  const media =
    "20ca1c090af14ca922027bb52312c10a7ad0edc048da6cc1b40c6f21e5f4acc4";
  const models =
    "6e0f72db2a038ad8548ac7d9d863bcf95d4d03d38d8cde0d3bd51c4facb4e636";
  const sizes = { scale: 38264385, vehicle: 10720228 };
  const presets = { written: 60, elapsed: 0, filename: -60 };
  const cameras = ["a", "b"],
    detectors = ["vehicle", "scale"];
  const clamp = (x, l, h) => Math.max(l, Math.min(x, h));
  function check(ok) {
    if (!ok) throw Error("Check the selected view or clock");
  }
  const oneOf = (v, a, base) => (a.includes(v) ? v : base);
  const tenths = (value, min, max, base) => {
    if (!/^-?\d{1,3}(?:\.\d)?$/.test(value || "")) return base;
    const n = Math.round(Number(value) * 10);
    return n >= min && n <= max ? n : base;
  };
  function decodeQuery(query) {
    const p = new URLSearchParams(query);
    const view = oneOf(p.get("view"), ["pair", "study", "local"], "pair");
    const at = tenths(p.get("at"), 310, 469, 360);
    const clock = oneOf(
      p.get("clock"),
      [...Object.keys(presets), "custom"],
      "written",
    );
    const shift =
      clock === "custom" ? tenths(p.get("shift"), -80, 80, 0) : presets[clock];
    return {
      view,
      at: view === "pair" ? at : 0,
      shift: view === "pair" ? shift : 0,
      cohort: oneOf(
        p.get("cohort"),
        ["comparison", "discovery", "zero"],
        "comparison",
      ),
      tolerance: oneOf(Number(p.get("tolerance")), [15, 30, 60], 30),
      turn: oneOf(Number(p.get("turn")), [0, 75, 150, 225], 0),
      detail: oneOf(p.get("detail"), ["days", "cameras"], "days"),
    };
  }
  const name = (s) =>
    Object.keys(presets).find((k) => presets[k] === s) || "custom";
  const seconds = (t) => (t / 10).toFixed(1);
  function encodeQuery(s, lang) {
    const p = new URLSearchParams({ lang, view: s.view });
    if (s.view === "pair") {
      const clock = name(s.shift);
      p.set("at", seconds(s.at));
      p.set("clock", clock);
      if (clock === "custom") p.set("shift", seconds(s.shift));
    }
    if (s.view === "study") {
      for (const key of ["cohort", "tolerance", "turn", "detail"])
        p.set(key, s[key]);
    }
    return "?" + p.toString();
  }
  // All public tick arithmetic is integral. A covers [31,47), B covers [23,55).
  function pair(at, shift) {
    check(
      Number.isInteger(at) &&
        at >= 310 &&
        at <= 469 &&
        Number.isInteger(shift) &&
        Math.abs(shift) <= 80,
    );
    const a = at - 310,
      b = at + shift - 230;
    return { a, b, frameA: at * 3, frameB: (at + shift) * 3 };
  }
  function localLimits(a, b, shift) {
    check([a, b].every((v) => Number.isFinite(v) && v > 0 && v <= 21600));
    check(Number.isInteger(shift) && Math.abs(shift) <= 600);
    const low = Math.max(0, -shift),
      high = Math.min(Math.ceil(a * 10) - 1, Math.ceil(b * 10) - 1 - shift);
    return low <= high ? [low, high] : null;
  }
  function validateMedia(info) {
    check(
      info.schema === 1 &&
        info.plan === plan &&
        info.fps === 30 &&
        info.rate === 10 &&
        info.license === "CC BY 4.0",
    );
    for (const k of cameras) {
      const r = info.views[k];
      check(
        r.path === `media/offsets/${k}.mp4` &&
          r.start === (k === "a" ? 930 : 690) &&
          r.frames === (k === "a" ? 480 : 960) &&
          r.change.length === r.frames / 3 &&
          r.change[0] === null &&
          r.change
            .slice(1)
            .every((x) => Number.isInteger(x) && x >= 0 && x <= 1e4),
      );
    }
    return info;
  }
  function studyRow(d, s) {
    check(d.plan === plan && d.schema === 1);
    const block = d.results[s.cohort],
      primary = block.primary;
    const row = block.conditions[s.tolerance + "/" + s.turn * 30],
      t = row.total,
      c = row.decisions;
    check(
      t.pairs === c.wins + c.ties + c.losses &&
        t.empty <= c.ties &&
        t.noInput <= t.empty,
    );
    check(
      Object.keys(presets).every(
        (key) => t[key] >= 0 && t[key] <= Math.min(t.a, t.b),
      ),
    );
    return { t, c, primary };
  }
  function overlap(a, b) {
    const u =
      Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
      Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    return (
      u / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - u)
    );
  }
  function detect(model, raw, dims, geom) {
    const {
      region: [, , w, h],
      width,
      height,
      x,
      y,
    } = geom;
    const cand = [];
    function add(cls, p, a, b, r, s) {
      if (![2, 5, 7].includes(cls) || p < 0.35) return;
      check(
        Number.isFinite(p) && p <= 1 && [a, b, r, s].every(Number.isFinite),
      );
      const box = [
        clamp(((a - x) * w) / width, 0, w),
        clamp(((b - y) * h) / height, 0, h),
        clamp(((r - x) * w) / width, 0, w),
        clamp(((s - y) * h) / height, 0, h),
      ];
      if (box[2] > box[0] && box[3] > box[1]) cand.push({ cls, p, box });
    }
    if (model === "scale") {
      check(dims.join() === "1,300,6" && raw.length === 1800);
      for (let i = 0; i < raw.length; i += 6)
        add(raw[i + 5], raw[i + 4], raw[i], raw[i + 1], raw[i + 2], raw[i + 3]);
    } else {
      const n = 8400;
      check(
        model === "vehicle" &&
          dims.join() === "1,84,8400" &&
          raw.length === 84 * n,
      );
      for (let i = 0; i < n; i++) {
        let label = 0,
          p = raw[4 * n + i];
        for (let id = 1; id < 80; id++)
          if (raw[(4 + id) * n + i] > p) {
            label = id;
            p = raw[(4 + id) * n + i];
          }
        if (p < 0.35) continue;
        const hw = raw[2 * n + i] * 0.5,
          hh = raw[3 * n + i] * 0.5;
        add(
          label,
          p,
          raw[i] - hw,
          raw[n + i] - hh,
          raw[i] + hw,
          raw[n + i] + hh,
        );
      }
    }
    // YOLO26s has internal selection. Apply the same display filter to both outputs.
    const out = [];
    for (const row of cand.sort((a, b) => b.p - a.p))
      if (!out.some((b) => b.cls === row.cls && overlap(row.box, b.box) > 0.5))
        out.push(row);
    return out;
  }
  return {
    audit,
    media,
    models,
    sizes,
    presets,
    cameras,
    detectors,
    clamp,
    check,
    name,
    seconds,
    decodeQuery,
    encodeQuery,
    pair,
    localLimits,
    validateMedia,
    studyRow,
    detect,
  };
});
