// Numeric state, frame-local matching and study arithmetic. No I/O.
((root, build) => {
  const cjs = typeof module === "object" && module.exports;
  const api = cjs
    ? build(require("./tiles-fusion.js"), require("./tiles-bounds.js"))
    : build(root.TileFusion, root.TileBounds);
  if (cjs) module.exports = api;
  else root.TilesCore = api;
})(globalThis, (F, B) => {
  "use strict";
  const pins = Object.freeze({
    audit: "608679b8373b5352bac1f8b65246dc04ce1da04815f4c0963f53da2e9f5b9b89",
    frames: "079192db288e99be32a3cb15b050e62304ba16982c4d64a7ae611268c66c2997",
    results: "a0c811c9cc850d5cb7a828c4fd34d4cd7480fcd7c196f2522559e5dff77e6fbc",
    clusters:
      "6dad19f465679be099b1696db56f5ae8cbb14d4201b68d1fe57bcfa6b0f39ce0",
    plan: "35b134fd3d92298324353d4e892aeadc57e352676e9e3794bf27955448f6b10c",
    support: "ce176c61fe514d6ee56f9f419624a41f188b9457e2bbbfdcf74981bf7f05b2d5",
    parity: "d6d2ed817469730ee7c56e3eab9d3b1d1f262a4cfec61ca9ee7dc51006a9fd5e",
  });
  const cameras = ["G424", "G340", "G423"],
    views = ["frame", "local", "study", "motion", "score", "audit"];
  const groups = Object.freeze({
    meva: cameras,
    campus2: ["F2C17", "F2C24"],
    campus1: ["F1C1", "F1C2", "F1C12"],
  });
  const auditCams = Object.freeze(Object.values(groups).flat());
  const models = ["scale", "vehicle"],
    detectors = { scale: "YOLO26s", vehicle: "YOLO11n" };
  const methods = ["whole", "tiles", "nms", "F2", "F3"],
    choices = [...methods, "aligned", "floor", "omit"];
  const limits = [4, 12, 24],
    cuts = [30, 50, 70],
    rates = ["full", "sparse", "clock", "gap"];
  const strata = ["all", "multi", "overlap", "short"],
    trackers = ["oc", "single", "arc"];
  const labels = ["miss", "withheld", "lost", "other", "unverified", "same"];
  const totals = { G424: 7, G340: 8, G423: 6 },
    starts = { G424: 3, G340: 4, G423: 0 };
  const clamp = (a, l, h) => Math.max(l, Math.min(h, a));
  function check(ok) {
    if (!ok) throw Error("Invalid study input");
  }
  function read(query) {
    const p = new URLSearchParams(query);
    function pick(k, allowed, d = allowed[0]) {
      return allowed.includes(p.get(k)) ? p.get(k) : d;
    }
    const view = pick("view", views),
      cam = pick("cam", cameras),
      site = pick("site", ["all", ...cameras]);
    const chosen = Number(p.get("box")) - 1;
    const cap = Number(p.get("cap")),
      cut = Math.round(Number(p.get("iou")) * 100);
    const select =
      Number.isInteger(chosen) && chosen >= 0 && chosen < totals[cam]
        ? chosen
        : starts[cam];
    const entry = {
      view,
      cam,
      site,
      model: pick("model", models),
      box: select,
      cap: limits.includes(cap) ? cap : 12,
      cut: cuts.includes(cut) ? cut : 50,
      left: pick("left", choices, "nms"),
      right: pick("right", choices, "F2"),
      rate: pick("rate", rates),
      group: pick("group", strata),
      pool: pick("pool", ["nms", "whole"]),
      auditCam: pick("camera", auditCams, "G424"),
      period: pick(
        "period",
        Array.from({ length: 10 }, (_, i) => String(i)),
        "3",
      ),
      condition: pick("condition", ["aligned", "floor", "omit"]),
    };
    return entry;
  }
  function canonical(s, lang) {
    const p = new URLSearchParams({
      lang: ["en", "ko", "ja"].includes(lang) ? lang : "en",
      view: s.view,
    });
    if (s.view === "local") return "?" + p;
    if (s.view === "score") {
      p.set("condition", s.condition);
      return "?" + p;
    }
    p.set("model", s.model);
    if (s.view === "frame") {
      p.set("cam", s.cam);
      p.set("box", s.box + 1);
      p.set("left", s.left);
      p.set("right", s.right);
    } else if (s.view === "audit") {
      p.set("camera", s.auditCam);
      p.set("condition", s.condition);
      p.set("period", s.period);
    } else p.set("site", s.site);
    if (s.view === "motion") {
      for (const k of ["pool", "rate", "group"]) p.set(k, s[k]);
    } else {
      p.set("cap", s.cap);
      p.set("iou", (s.cut / 100).toFixed(2));
    }
    return "?" + p;
  }
  function extra(rank, proof) {
    const v = B.compare(proof).ranks;
    check(
      v.F3.length === rank.F3.length &&
        v.F3.every((r, i) =>
          r.every(
            (value, j) =>
              Math.abs(value - rank.F3[i][j]) <= (j === 0 ? 1e-9 : 1e-6),
          ),
        ),
    );
    return { ...rank, aligned: v.aligned, floor: v.floor, omit: v.omit };
  }
  function validate(frames, clusters) {
    check(
      frames.plan === pins.plan &&
        frames.results === pins.results &&
        clusters.examples === pins.frames &&
        clusters.plan === pins.support,
    );
    for (const cam of cameras) {
      const a = frames.frames[cam];
      check(
        a.file === "media/tiles/" + cam.toLowerCase() + ".png" &&
          a.boxes.length === totals[cam] &&
          a.selection === starts[cam],
      );
      for (const m of models) extra(a.rankings[m], clusters.cases[cam][m]);
    }
  }
  function validateStudy(results) {
    check(results.plan === pins.plan);
    for (const m of models)
      for (const cam of cameras) {
        const r = results.results[m][cam];
        check(
          r.runs.length === 2 &&
            r.runs[0] === r.runs[1] &&
            r.motion.outcomes.join("/") === labels.join("/"),
        );
      }
  }
  function assess(refs, boxes, method, cap, cut) {
    const rows = boxes[method].slice(0, cap);
    const assignment = F.assign(refs, rows, cut / 100);
    return {
      rows,
      method,
      assignment,
      count: assignment.filter((i) => i >= 0).length,
    };
  }
  function detail(a, ref, index, cut) {
    const matched = a.assignment[index];
    const best = nearest(a.rows, ref);
    const position = matched >= 0 ? matched : best.index;
    const overlap =
      matched >= 0 ? F.iou(ref, a.rows[matched].slice(1)) : best.overlap;
    return {
      position,
      matched: matched >= 0,
      overlap,
      elsewhere: matched < 0 && overlap >= cut / 100,
      row: a.rows[position],
    };
  }
  function nearest(rows, ref) {
    let index = -1,
      overlap = 0;
    rows.forEach((candidate, i) => {
      const value = F.iou(ref, candidate.slice(1));
      if (value > overlap) {
        overlap = value;
        index = i;
      }
    });
    return { index, overlap };
  }
  function localTargets(a, b) {
    // No reference labels for user media. A display-only index into the selected candidate list.
    return [a, b].flatMap((v, side) =>
      v.rows.map((r, i) => ({ side, index: i, box: r.slice(1) })),
    );
  }
  function focus(rect, W, H, aspect, factor = 1) {
    const [x, y, r, b] = rect;
    let w = Math.max((r - x) * 4.2, (b - y) * 2.9 * aspect, 145) / factor;
    w = Math.min(w, W, H * aspect);
    const h = w / aspect;
    return [
      clamp((x + r - w) / 2, 0, W - w),
      clamp((y + b - h) / 2, 0, H - h),
      w,
      h,
    ];
  }
  function list(s) {
    return s.site === "all" ? cameras : [s.site];
  }
  function total(rows) {
    const result = {};
    for (const row of rows)
      for (const [k, n] of Object.entries(row)) {
        check(Number.isSafeInteger(n) && n >= 0);
        result[k] = (result[k] ?? 0) + n;
      }
    return result;
  }
  function count(data, s, group = null) {
    return total(
      list(s).map((cam) => {
        const m = data.results[s.model][cam].coverage;
        return group ? m.groups[group] : m.cells[s.cap + "/" + s.cut];
      }),
    );
  }
  function motion(data, s) {
    const series = {},
      seen = list(s);
    let windows = 0;
    for (const cam of seen)
      windows += data.results[s.model][cam].motion.windows;
    for (const method of trackers) {
      const k = [s.pool, s.rate, method].join("/");
      const rows = seen.map(
        (cam) => data.results[s.model][cam].motion.counts[k][s.group],
      );
      series[method] = Object.fromEntries(
        labels.map((n, i) => [n, rows.reduce((sum, row) => sum + row[i], 0)]),
      );
    }
    const opportunities = Object.values(series.oc).reduce((a, b) => a + b, 0);
    check(
      trackers.every(
        (k) =>
          series[k].miss === series.oc.miss &&
          Object.values(series[k]).reduce((a, b) => a + b, 0) === opportunities,
      ),
    );
    return {
      series,
      windows,
      opportunities,
      eligible: opportunities - series.oc.miss,
    };
  }
  function schedule(rate) {
    check(rates.includes(rate));
    return Array.from({ length: 7 }, (_, i) => {
      if (i % 3 === 0 || rate === "full" || (rate === "gap" && i < 3))
        return "image";
      return rate === "sparse" ? "skip" : "empty";
    });
  }
  function scoreCase(clusters, condition) {
    const rows = clusters.cases.G424.scale,
      tagged = rows
        .map((v, i) => ({ i, value: B.scores(v)[condition] }))
        .filter((x) => x.value !== null)
        .sort((a, b) => b.value - a.value || a.i - b.i);
    check(B.methods.includes(condition));
    const lead = tagged[0].i;
    return {
      original: rows[0],
      first: rows[lead],
      lead,
      order: tagged.findIndex((v) => v.i === 0) + 1,
      after: B.scores(rows[0])[condition],
      score: tagged[0].value,
      total: rows.length,
      kept: tagged.length,
    };
  }
  return Object.freeze({
    pins,
    cameras,
    groups,
    auditCams,
    views,
    models,
    detectors,
    methods,
    choices,
    limits,
    cuts,
    rates,
    strata,
    trackers,
    labels,
    totals,
    starts,
    read,
    canonical,
    extra,
    validate,
    validateStudy,
    assess,
    detail,
    nearest,
    localTargets,
    focus,
    list,
    total,
    count,
    motion,
    schedule,
    scoreCase,
  });
});
