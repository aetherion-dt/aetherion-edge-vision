// Display logic for the live lab. No network, wall-clock decisions or storage.
((root, build) => {
  if (typeof module === "object" && module.exports)
    module.exports = build(
      require("./camera-geometry"),
      require("./track").createTracker,
    );
  else root.CameraReview = build(root.CameraGeometry, createTracker);
})(globalThis, (G, newTracker) => {
  "use strict";
  const families = {
    pose: { modes: ["multi", "fall"], pair: ["fall", "multi"], first: "hall" },
    ppe: { modes: ["newppe", "ppe"], pair: ["ppe", "newppe"], first: "bridge" },
    person: {
      modes: ["newperson", "person", "rf", "dfine"],
      pair: ["person", "newperson"],
      first: "works",
    },
    vehicle: {
      modes: ["newcar", "vehicle"],
      pair: ["vehicle", "newcar"],
      first: "tipper",
    },
    fire: { modes: ["fire"], first: "windsor" },
    smoke: { modes: ["smoke"], first: "warehouse" },
  };
  const family = (k) =>
    Object.keys(families).find((id) => families[id].modes.includes(k));
  const options = Object.values(families).flatMap((g) => g.modes);
  const models = {
    multi: "YOLO26n Pose",
    fall: "YOLO11n Pose",
    ppe: "YOLO11n PPE",
    newppe: "YOLO26s PPE",
    person: "YOLO11n",
    newperson: "YOLO26n",
    rf: "RF-DETR Nano",
    dfine: "D-FINE Nano",
    newcar: "YOLO26n",
    vehicle: "YOLO11n",
    fire: "Fire · 640",
    smoke: "Fire & smoke · 320",
  };
  const keys = (s) => (s.pair ? families[family(s.model)].pair : [s.model]);
  const clamp = (q, a, b) => Math.max(a, Math.min(b, q));
  const locality = (s) => family(s.model) === "pose";
  const canProbe = (s) => locality(s) && (s.pair || s.model === "multi");
  const canGrid = (s) =>
    !s.pair && ["fire", "smoke", "ppe"].includes(family(s.model));
  function start(clips, p) {
    const chosen = clips.find((x) => x.key === p.get("clip"));
    const requested = p.get("model");
    const model = options.includes(requested)
      ? requested
      : families[chosen?.tasks[0] || "pose"].modes[0];
    const id = family(model),
      f = families[id];
    const clip = chosen?.tasks.includes(id)
      ? chosen.key
      : model === "fall"
        ? "backward"
        : f.first;
    const pair = !!f.pair && p.get("pair") === "1";
    const read = (key, values, fallback) =>
      values.includes(p.get(key)) ? p.get(key) : fallback;
    const fraction = (k) =>
      /^(0(\.[0-9]{1,4})?|1(\.0{1,4})?)$/.test(p.get(k))
        ? Number(p.get(k))
        : 0.5;
    const ms = clips.find((x) => x.key === clip).ms;
    const at = /^\d{1,3}(\.\d{1,4})?$/.test(p.get("at"))
      ? clamp(+p.get("at"), 0, (ms - 1) / 1000)
      : 0;
    const s = {
      model,
      clip,
      pair,
      at,
      engine: read("engine", ["webgpu"], "wasm"),
      paint: read(
        "paint",
        id === "pose" ? ["raw", "skeleton"] : ["raw"],
        "overlay",
      ),
      motion: id === "pose" && p.get("motion") === "1",
      zoom: +read("zoom", ["2", "3"], "1"),
      cx: fraction("cx"),
      cy: fraction("cy"),
      grid: "full",
      fixed: p.get("pace") === "5",
      inspect: false,
    };
    if (canGrid(s)) s.grid = read("tiles", ["two", "grid"], "full");
    if (s.grid !== "full") s.zoom = 1;
    if (s.zoom === 1) s.cx = s.cy = 0.5;
    s.inspect = canProbe(s) && p.get("inspect") === "1";
    return s;
  }
  function link(s, lang, at = 0) {
    const p = new URLSearchParams({ lang, model: s.model, clip: s.clip });
    if (s.pair) p.set("pair", "1");
    if (s.engine === "webgpu") p.set("engine", "webgpu");
    if (s.paint !== "overlay") p.set("paint", s.paint);
    if (s.motion) p.set("motion", "1");
    if (s.grid !== "full") p.set("tiles", s.grid);
    else if (s.zoom !== 1) {
      p.set("zoom", String(s.zoom));
      for (const key of ["cx", "cy"])
        if (s[key] !== 0.5) p.set(key, String(+s[key].toFixed(4)));
    }
    if (s.fixed) p.set("pace", "5");
    if (at > 0 && Number.isFinite(at)) p.set("at", String(+at.toFixed(4)));
    if (s.inspect && canProbe(s)) p.set("inspect", "1");
    return "browser.html?" + p;
  }
  function shape(a) {
    if (!G.visible(a)) return null;
    const p = a.points;
    return {
      hip: (p[11][1] + p[12][1]) / 2,
      dx: Math.abs(p[11][0] + p[12][0] - p[5][0] - p[6][0]) / 2,
      dy: (p[11][1] + p[12][1] - p[5][1] - p[6][1]) / 2,
    };
  }
  function instant(a, scale = Math.max(a.r - a.x, a.d - a.y)) {
    const v = shape(a);
    if (!v) return "hold";
    return v.dx > Math.abs(v.dy) && v.dx > 0.045 * scale ? "flat" : "other";
  }
  // Preserve the single-person rule used by the original YOLO11n mode.
  function single() {
    let past = [];
    return (boxes, time, h) => {
      const person = boxes.length === 1 ? boxes[0] : null;
      const p = person && shape(person);
      if (!p) {
        past = [];
        return boxes.map((a) => ({ ...a, state: "hold", instant: "hold" }));
      }
      const state = instant(person, h);
      const last = past.at(-1)?.time;
      if (time - last > 0.55 || time <= last) past = [];
      past = past.filter((v) => time - v.time <= 1.5);
      past.push({
        time,
        hip: p.hip,
        up: p.dy > p.dx && p.dy > 0.08 * h,
        flat: state === "flat",
      });
      const recent = past.filter((v) => time - v.time <= 0.55);
      const flag =
        recent.every((v) => v.flat) &&
        time - recent[0].time >= 0.2 &&
        past.some((v) => v.up && p.hip - v.hip > 0.1 * h);
      return [{ ...person, instant: state, state: flag ? "fall" : "observe" }];
    };
  }
  function evaluator(s) {
    const group = family(s.model),
      solo = !s.pair && s.model === "fall";
    const trackers = keys(s).map(() =>
      solo ? single() : newTracker(true, s.motion),
    );
    let last = null;
    return (result, t, view) => {
      const dt = last === null ? null : t - last;
      last = t;
      const [x, y, w, h] = view,
        area = result.area || [x, y, x + w, y + h];
      const rows = result.rows.map((row, i) => {
        const fresh = group === "pose";
        const review = !!row.summary;
        const raw = row.boxes.filter((a) => G.inArea(a, area));
        let boxes = raw;
        if (fresh) {
          // A translation check is a still-image measurement. It cannot start,
          // advance or end a fall event. Do not advance any tracking history here.
          if (review) {
            boxes = raw
              .filter((a) => a.p >= 0.25)
              .map((a) => ({
                ...a,
                instant: instant(a),
                state: a.support >= 3 ? "repeat" : "hold",
              }));
          } else {
            boxes = trackers[i](raw, t, h).map((a) => ({
              ...a,
              instant: solo ? a.instant : instant(a),
            }));
          }
        }
        const count = (k, v) => boxes.filter((a) => a[k] === v).length;
        return {
          ...row,
          boxes,
          hold: count("state", "hold"),
          falls: count("state", "fall"),
          flat: count("instant", "flat"),
          stable: count("state", "repeat"),
          bare: count("label", "NO HELMET"),
          head: count("label", "HELMET"),
          observed: boxes.filter((a) => !a.extra).length,
          extra: boxes.filter((a) => a.extra).length,
        };
      });
      return {
        t,
        dt,
        rows,
        elapsed: result.elapsed,
        calls: result.calls,
        review: !!result.rows[0].summary,
        area: result.area,
      };
    };
  }
  function markers(result) {
    return {
      at: result.t,
      inspect: result.review,
      counts: result.rows.map((row) => ({
        n: row.boxes.length,
        hold: row.hold,
        signal:
          row.falls +
          row.bare +
          row.boxes.filter((b) => b.label === "FLAME" || b.label === "SMOKE")
            .length,
        flat: row.flat,
        stable: row.stable,
      })),
    };
  }
  function cadence(times) {
    if (times.length < 2) return null;
    const t = times[times.length - 1] - times[0];
    return t > 0 ? ((times.length - 1) * 1000) / t : null;
  }
  return {
    families,
    models,
    family,
    options,
    keys,
    clamp,
    locality,
    canProbe,
    canGrid,
    start,
    link,
    instant,
    evaluator,
    markers,
    cadence,
  };
});
