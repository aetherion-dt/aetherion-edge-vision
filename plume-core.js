// Pure timing rules and small shared checks for the flame and smoke study.
((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PlumeCore = api;
})(globalThis, () => {
  "use strict";
  const manifest =
    "3c5873eceac0e3b453f0079119f0a2abcf476df9724d404a44dbeeb80330af24";
  const examples =
    "2a536bdc38249828a999b8318cd48bc4fd026b8a5d6e67a8df376c9377442606";
  const plan =
    "e4522a17c78b5d607be3bafb98abf69a81a6b4428ba096cbfef5a6665690c730";
  const tasks = ["flame", "smoke"],
    rules = ["single", "confirm"],
    thresholds = [1000, 2500, 5000];
  function check(test) {
    if (!test) throw Error("Check the source or model version");
  }
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const even = (n) => (n % 1 === 0.5 ? 2 * Math.round(n / 2) : Math.round(n));
  async function sha(bytes) {
    return Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
  }
  async function fetchBytes(url, pin, n = 0, signal) {
    const res = await fetch(url, {
      cache: "default",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal,
    });
    check(res.ok);
    const bytes = await res.arrayBuffer();
    check((!n || bytes.byteLength === n) && (await sha(bytes)) === pin);
    return bytes;
  }
  async function json(url, pin, signal) {
    return JSON.parse(
      new TextDecoder().decode(await fetchBytes(url, pin, 0, signal)),
    );
  }
  async function assets() {
    const info = await json("outputs/plume-assets.json", manifest);
    check(info.schema === 1 && info.plan === plan);
    return info;
  }
  function observe(scores, cut, rule) {
    check(thresholds.includes(cut) && rules.includes(rule));
    const need = rule === "single" ? 1 : 2;
    const marks = new Int8Array(scores.length);
    let signal = -1,
      peak = 0,
      eligible = false,
      hits = 0,
      observed = 0;
    for (let i = 0; i < scores.length; i++) {
      const v = scores[i];
      check(Number.isInteger(v) && v >= -1 && v <= 10000);
      if (v < 0) {
        marks[i] = -1;
        continue;
      }
      observed++;
      if (v >= cut) hits++;
      peak = Math.max(v, peak);
      const other1 = scores[i - 1],
        other2 = scores[i - 2];
      const available = need === 1 || other1 >= 0 || other2 >= 0;
      if (available) eligible = true;
      if (v >= cut && (need === 1 || other1 >= cut || other2 >= cut)) {
        if (signal === -1) signal = i;
        marks[i] = 2;
      } else if (v >= cut) marks[i] = 1;
    }
    return {
      verdict: signal !== -1 ? 1 : eligible ? 0 : -1,
      first: signal,
      marks,
      hits,
      observed,
      peak,
    };
  }
  function settings({
    step = 1,
    offset = 0,
    rule = "confirm",
    cut = 2500,
  } = {}) {
    check(
      [1, 5].includes(step) &&
        Number.isInteger(offset) &&
        offset >= 0 &&
        offset < step &&
        rules.includes(rule) &&
        thresholds.includes(cut),
    );
    return { step, offset, cut, rule };
  }
  function select(values, opts) {
    const { step, offset } = settings(opts);
    return step === 1 ? values : values.filter((_v, i) => i % step === offset);
  }
  function series(values, opts) {
    const row = select(values, opts);
    return { row, ...observe(row, opts.cut, opts.rule) };
  }
  function counts(rows) {
    const bins = { P: 0, N: 0, TP: 0, FP: 0, TN: 0, FN: 0, heldP: 0, heldN: 0 };
    for (const { truth, verdict: v } of rows) {
      const pos = truth === "pos";
      check((pos || truth === "neg") && [-1, 0, 1].includes(v));
      bins[pos ? "P" : "N"]++;
      if (v < 0) bins[pos ? "heldP" : "heldN"]++;
      if (pos) bins[v === 1 ? "TP" : "FN"]++;
      else if (v !== -1) bins[v ? "FP" : "TN"]++;
    }
    return bins;
  }
  function category(x, y) {
    return x < 0 || y < 0
      ? "held"
      : x !== y
        ? y
          ? "gain"
          : "loss"
        : y
          ? "both"
          : "neither";
  }
  function compare(a, b) {
    const bins = () => ({ gain: 0, loss: 0, both: 0, neither: 0, held: 0 });
    const pair = { pos: bins(), neg: bins() };
    check(a.length === b.length);
    for (let i = 0; i < a.length; i++) {
      const x = a[i],
        y = b[i];
      check(x.key === y.key && x.truth === y.truth);
      pair[x.truth][category(x.verdict, y.verdict)]++;
    }
    return pair;
  }
  function evaluate(clips, task, model, opts) {
    const method = settings(opts);
    const rows = clips
      .filter((c) => c.task === task)
      .map((c) => {
        const { key, truth, durationMS } = c;
        return { key, truth, durationMS, ...series(c.scores[model], method) };
      });
    return { model, rows, totals: counts(rows) };
  }
  function duo(clips, task, one, two) {
    const a = evaluate(clips, task, one.model, one);
    const b = evaluate(clips, task, two.model, two);
    const paired = compare(a.rows, b.rows);
    return { a, b, paired };
  }
  function layout(w, h, n) {
    check(
      [w, h, n].every(Number.isInteger) &&
        w >= 2 &&
        h >= 2 &&
        w * h <= 16777216 &&
        [320, 640, 928, 1280].includes(n),
    );
    const width = even((n * w) / Math.max(w, h)),
      height = even((n * h) / Math.max(w, h));
    check(width >= 1 && height >= 1);
    return {
      side: n,
      region: [0, 0, w, h],
      width,
      height,
      x: Math.floor((n - width) / 2),
      y: Math.floor((n - height) / 2),
    };
  }
  function tensor(image, n, pixels) {
    const g = layout(image.width, image.height, n);
    check(image.data.length === image.width * image.height * 4);
    const data = pixels.prepare(image, g, true);
    for (let i = 0; i < data.length; i++) data[i] /= 255;
    return { data, g };
  }
  const f = Math.fround;
  function decode(matrix, g, spec) {
    const { dims, data } = matrix;
    const n = spec.anchors,
      size = spec.outputs.length;
    check(
      dims.length === 3 &&
        dims[0] === 1 &&
        dims[1] === 4 + size &&
        dims[2] === n &&
        n * (4 + size) === data.length &&
        spec.size === g.side,
    );
    const left = g.x,
      top = g.y,
      right = g.x + g.width,
      bottom = g.y + g.height;
    const best = Array(size).fill(0),
      rects = Array(size);
    for (let i = 0; i < n; i++) {
      const x = data[i],
        y = data[n + i],
        w = data[2 * n + i],
        h = data[3 * n + i];
      const a = data[4 * n + i],
        b = size === 2 ? data[5 * n + i] : 0;
      check(
        a >= 0 && a <= 1 && b >= 0 && b <= 1 && Number.isFinite(x + y + w + h),
      );
      const k = b > a ? 1 : 0,
        v = k ? b : a;
      if (v <= best[k] || w <= 0 || h <= 0) continue;
      const x1 = f(x - w / 2),
        y1 = f(y - h / 2),
        x2 = f(x + w / 2),
        y2 = f(y + h / 2);
      if (x2 <= left || x1 >= right || y2 <= top || y1 >= bottom) continue;
      best[k] = v;
      rects[k] = [x1, y1, x2, y2];
    }
    const out = {};
    const [, , W, H] = g.region;
    spec.outputs.forEach((name, i) => {
      const p = Math.floor(10000 * best[i]);
      if (p < 1000) {
        out[name] = [p];
        return;
      }
      const [l, t, r, b] = rects[i];
      const x = clamp(even(((l - left) * W) / g.width), 0, W - 1);
      const y = clamp(even(((t - top) * H) / g.height), 0, H - 1);
      out[name] = [
        p,
        x,
        y,
        clamp(even(((r - left) * W) / g.width), x + 1, W),
        clamp(even(((b - top) * H) / g.height), y + 1, H),
      ];
    });
    return out;
  }
  return {
    check,
    manifest,
    examples,
    plan,
    assets,
    json,
    fetchBytes,
    sha,
    clamp,
    even,
    tasks,
    rules,
    thresholds,
    observe,
    settings,
    select,
    series,
    counts,
    category,
    compare,
    evaluate,
    duo,
    layout,
    tensor,
    decode,
  };
});
