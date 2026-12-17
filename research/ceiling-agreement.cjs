// One source image, one set of four possible per-person decisions. Count
// changes only on one-to-one box pairs and disclose both unmatched tails.
"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  crypto = require("node:crypto");
const C = require("../ceiling-core.js"),
  F = require("../focus-core.js");
const spec = require("./ceiling-decode-plan.json"),
  ref = require("../outputs/ceiling-scenes.json");
const root = path.resolve(__dirname, ".."),
  output = path.join(root, "outputs", "ceiling-agreement.json");
const hash = (name) =>
  crypto
    .createHash("sha256")
    .update(fs.readFileSync(path.join(root, name)))
    .digest("hex");
const pin = "bfe23d6333e64f2402b6a628440f5b8293c5f42243850e102113c23f403be481";
const engines = ["chrome", "gpu", "webkit"],
  tags = ["first", "second"],
  states = ["helmet", "noHelmet", "conflict", "absent"];
const ids = Object.entries(spec.scenes).flatMap(([k, n]) =>
  Array.from({ length: n }, (_, i) => k + "/" + i),
);
const numbers = (...values) =>
  values.every((v) => Number.isSafeInteger(v) && v >= 0);
const add = (list) => list.reduce((a, b) => a + b, 0);
const fields = (obj, keys) =>
  assert.deepEqual(Object.keys(obj).sort(), [...keys].sort());
const files = [
  "research/ceiling_pixels.py",
  "research/compare-ceiling.cjs",
  "focus-core.js",
  "focus-pixels.js",
  "plume-core.js",
  "plume-paint.js",
  "ceiling-core.js",
  "ceiling-worker.js",
];
function verifyInputs() {
  assert.equal(hash("research/ceiling-decode-plan.json"), pin);
  assert.equal(hash("outputs/ceiling-scenes.json"), spec.sceneSHA256);
  assert.equal(hash("media/focus-sources.json"), spec.sourceSHA256);
  assert.equal(hash("outputs/ceiling-assets.json"), spec.graphSHA256);
  assert.equal(C.scenes, spec.sceneSHA256);
}
function example(id, model) {
  const [name, tick] = id.split("/"),
    frame = ref.examples[name][tick];
  const { slots, areas, overflow } = frame;
  return { slots, areas, overflow, obs: frame.models[model][spec.crop] };
}
const decision = (frame, key) => C.assign(frame, key, frame.obs).states;
function verifyFrame(frame, model, engine) {
  assert(
    Array.isArray(frame.slots) &&
      frame.slots.length <= 4 &&
      frame.areas.length === frame.slots.length,
  );
  assert(numbers(frame.restarts, frame.overflow));
  assert(
    frame.slots.every(
      ([p, r], i, rows) =>
        p >= F.cut &&
        p <= 1 &&
        F.positive(r) &&
        (i === 0 || p <= rows[i - 1][0]),
    ),
  );
  assert(
    frame.areas.every(
      ([reason, area]) =>
        C.reasons.includes(reason) &&
        (area === null
          ? reason !== "usable"
          : reason === "usable" &&
            ["axis", "upright"].every(
              (k) =>
                area[k].length === 3 &&
                area[k].every(Number.isFinite) &&
                area[k][2] >= 8,
            )),
    ),
  );
  fields(frame.engines, ["multi", "scale", model]);
  for (const v of Object.values(frame.engines))
    assert(v === "wasm" || (engine === "gpu" && v === "webgpu+wasm"));
  for (const key of spec.rules)
    assert(decision(frame, key).every((v) => states.includes(v)));
}
function read(engine, tag) {
  const file = path.join(
    root,
    "work",
    "ceiling",
    "decode",
    engine + "-" + tag + ".json",
  );
  assert.equal(fs.realpathSync(file), file);
  assert(fs.statSync(file).size < 2 ** 21);
  const doc = JSON.parse(fs.readFileSync(file));
  assert.equal(doc.schema, 1);
  assert.equal(doc.engine, engine);
  assert.equal(doc.plan, pin);
  assert.equal(doc.tag, tag);
  fields(doc.source, files);
  for (const [name, digest] of Object.entries(doc.source))
    assert.equal(hash(name), digest, "Re-run with frozen source");
  assert.equal(doc.rows.length, 28);
  const byModel = {};
  for (const model of spec.models) {
    const rows = doc.rows.filter((r) => r.model === model);
    assert.equal(rows.length, ids.length);
    const table = Object.fromEntries(rows.map((q) => [q.id, q]));
    fields(table, ids);
    byModel[model] = ids.map((id) => table[id]);
    for (const row of byModel[model]) {
      const { id, fixed, native, stat, fixedTensors } = row;
      verifyFrame(fixed, model, engine);
      verifyFrame(native, model, engine);
      const [scene, k] = id.split("/"),
        frame = ref.examples[scene][k];
      assert.equal(stat.pixels, frame.width * frame.height);
      assert(
        numbers(stat.max, stat.sum, stat.changed) &&
          stat.max <= 255 &&
          stat.changed <= stat.pixels &&
          stat.sum >= stat.changed &&
          stat.sum <= stat.max * 3 * stat.changed &&
          /^[a-f0-9]{64}$/.test(stat.hash),
      );
      assert.equal(fixedTensors.length, 3 + frame.slots.length);
      assert(fixedTensors.every((v) => typeof v === "boolean"));
    }
  }
  return { version: doc.version, byModel };
}
function countPair(left, right) {
  const out = {
    left: 0,
    right: 0,
    matched: 0,
    leftOnly: 0,
    rightOnly: 0,
    changedWindows: 0,
  };
  const bins = Object.fromEntries(
    spec.rules.map((key) => [key, Array(16).fill(0)]),
  );
  assert.equal(left.length, 14);
  assert.equal(right.length, 14);
  left.forEach((a, i) => {
    const b = right[i],
      matched = C.crosswalk(a.slots, b.slots);
    out.left += a.slots.length;
    out.right += b.slots.length;
    const rules = spec.rules.map((key) => [
      key,
      decision(a, key),
      decision(b, key),
    ]);
    for (const [k, j] of matched.entries()) {
      if (j === null) continue;
      out.matched++;
      const [name, q] = ids[i].split("/"),
        { width, height } = ref.examples[name][q];
      if (
        F.crop(a.slots[k][1], width, height).join() !==
        F.crop(b.slots[j][1], width, height).join()
      )
        out.changedWindows++;
      for (const [rule, x, y] of rules)
        bins[rule][states.indexOf(x[k]) * 4 + states.indexOf(y[j])]++;
    }
  });
  out.leftOnly = out.left - out.matched;
  out.rightOnly = out.right - out.matched;
  for (const key of spec.rules) {
    const table = bins[key];
    const changes = out.matched - add([0, 5, 10, 15].map((k) => table[k]));
    out[key] = { changes, table };
  }
  return out;
}
function values(rows, arm) {
  return rows.map((r) => (arm === "cpu" ? example(r.id, r.model) : r[arm]));
}
function pixel(rows) {
  const n = rows.map((q) => q.stat);
  return {
    frames: n.length,
    exact: n.filter((v) => v.changed === 0).length,
    pixels: add(n.map((v) => v.pixels)),
    changed: add(n.map((v) => v.changed)),
    absolute: add(n.map((v) => v.sum)),
    max: Math.max(...n.map((v) => v.max)),
  };
}
function trigger(rows) {
  const r = rows.find((q) => q.id === "bridge/4"),
    q = example(r.id, r.model);
  const snap = (arm) => {
    const frame = arm === "cpu" ? q : r[arm];
    const i = C.crosswalk(q.slots, frame.slots)[0];
    return i === null
      ? null
      : spec.rules.map((rule) => decision(frame, rule)[i]);
  };
  return { cpu: snap("cpu"), fixed: snap("fixed"), native: snap("native") };
}
function outcome(rows) {
  const cpu = values(rows, "cpu"),
    fixed = values(rows, "fixed"),
    native = values(rows, "native");
  const frames = [...fixed, ...native];
  const gpuSessions = add(
    frames.map(
      (q) => Object.values(q.engines).filter((v) => v === "webgpu+wasm").length,
    ),
  );
  return {
    gpuSessions,
    restarts: add(frames.map((q) => q.restarts)),
    pixels: pixel(rows),
    trigger: trigger(rows),
    bridge4: pixel(rows.filter((row) => row.id === "bridge/4")),
    cpuFixed: countPair(cpu, fixed),
    fixedNative: countPair(fixed, native),
    cpuNative: countPair(cpu, native),
  };
}
function build() {
  verifyInputs();
  const table = {};
  let tensors = null;
  for (const engine of engines) {
    const [first, second] = tags.map((tag) => read(engine, tag));
    assert.equal(first.version, second.version);
    const out = (table[engine] = { version: first.version, results: {} });
    for (const model of spec.models) {
      const a = first.byModel[model],
        b = second.byModel[model];
      if (!tensors) tensors = a.flatMap((v) => v.fixedTensors);
      for (const rows of [a, b])
        assert.deepEqual(
          rows.flatMap((v) => v.fixedTensors),
          tensors,
        );
      out.results[model] = {
        first: outcome(a),
        second: outcome(b),
        repeated: {
          fixed: countPair(values(a, "fixed"), values(b, "fixed")),
          native: countPair(values(a, "native"), values(b, "native")),
          identicalRGB: a.filter((q, i) => q.stat.hash === b[i].stat.hash)
            .length,
        },
      };
    }
  }
  const assets = Object.fromEntries(
    [...files, "research/ceiling-agreement.cjs"].map((file) => [
      file,
      hash(file),
    ]),
  );
  return {
    schema: 1,
    study: pin,
    source: assets,
    states,
    tensors: { equal: tensors.filter(Boolean).length, all: tensors.length },
    results: table,
  };
}
function audit(q) {
  fields(q, [
    "left",
    "right",
    "matched",
    "leftOnly",
    "rightOnly",
    "changedWindows",
    ...spec.rules,
  ]);
  assert(
    numbers(
      q.left,
      q.right,
      q.matched,
      q.leftOnly,
      q.rightOnly,
      q.changedWindows,
    ) && q.changedWindows <= q.matched,
  );
  assert.equal(q.left, q.matched + q.leftOnly);
  assert.equal(q.right, q.matched + q.rightOnly);
  for (const key of spec.rules) {
    const { changes, table } = q[key];
    fields(q[key], ["changes", "table"]);
    assert(
      Array.isArray(table) && table.length === 16 && numbers(changes, ...table),
    );
    assert.equal(add(table), q.matched);
    assert.equal(changes, q.matched - add([0, 5, 10, 15].map((k) => table[k])));
  }
}
function verify(doc) {
  verifyInputs();
  fields(doc, ["schema", "study", "source", "states", "tensors", "results"]);
  assert.equal(doc.schema, 1);
  assert.equal(doc.study, pin);
  fields(doc.source, [...files, "research/ceiling-agreement.cjs"]);
  for (const [f, h] of Object.entries(doc.source)) assert.equal(hash(f), h);
  assert.deepEqual(states, doc.states);
  fields(doc.results, engines);
  fields(doc.tensors, ["equal", "all"]);
  assert.equal(doc.tensors.all, 88);
  assert(numbers(doc.tensors.equal) && doc.tensors.equal <= doc.tensors.all);
  for (const k of engines) {
    const d = doc.results[k];
    fields(d, ["version", "results"]);
    assert(/^\d+(\.\d+){1,3}$/.test(d.version));
    fields(d.results, spec.models);
    for (const model of spec.models) {
      const r = d.results[model];
      fields(r, [...tags, "repeated"]);
      for (const tag of tags) {
        const a = r[tag];
        fields(a, [
          "gpuSessions",
          "restarts",
          "pixels",
          "trigger",
          "bridge4",
          "cpuFixed",
          "fixedNative",
          "cpuNative",
        ]);
        assert(
          numbers(a.gpuSessions, a.restarts) &&
            a.gpuSessions <= (k === "gpu" ? 84 : 0),
        );
        const v = a.pixels;
        fields(v, ["frames", "exact", "pixels", "changed", "absolute", "max"]);
        assert(
          numbers(...Object.values(v)) &&
            v.frames === 14 &&
            v.exact <= 14 &&
            v.pixels === 1080 * (12 * 1920 + 1800 + 1620) &&
            v.changed <= v.pixels &&
            v.max <= 255 &&
            v.absolute <= 3 * v.max * v.changed &&
            v.absolute >= v.changed,
        );
        fields(a.bridge4, [
          "frames",
          "exact",
          "pixels",
          "changed",
          "absolute",
          "max",
        ]);
        const triggerRGB = a.bridge4;
        assert(
          numbers(...Object.values(triggerRGB)) &&
            triggerRGB.frames === 1 &&
            triggerRGB.pixels === 1920 * 1080 &&
            triggerRGB.exact === Number(triggerRGB.changed === 0) &&
            triggerRGB.max <= v.max &&
            triggerRGB.changed <= triggerRGB.pixels &&
            triggerRGB.absolute <= 3 * triggerRGB.max * triggerRGB.changed &&
            triggerRGB.absolute >= triggerRGB.changed,
        );
        fields(a.trigger, ["cpu", "fixed", "native"]);
        for (const val of Object.values(a.trigger))
          assert(
            val === null ||
              (Array.isArray(val) &&
                val.length === 2 &&
                val.every((x) => states.includes(x))),
          );
        for (const p of [a.cpuFixed, a.fixedNative, a.cpuNative]) audit(p);
        assert.equal(a.cpuFixed.left, 46);
        assert.equal(a.cpuNative.left, 46);
        assert.equal(a.cpuFixed.right, a.fixedNative.left);
        assert.equal(a.fixedNative.right, a.cpuNative.right);
      }
      fields(r.repeated, ["fixed", "native", "identicalRGB"]);
      assert(numbers(r.repeated.identicalRGB) && r.repeated.identicalRGB <= 14);
      for (const p of ["fixed", "native"]) {
        const v = r.repeated[p];
        audit(v);
        const cross = p === "fixed" ? "cpuFixed" : "cpuNative";
        assert.equal(v.left, r.first[cross].right);
        assert.equal(v.right, r.second[cross].right);
      }
    }
  }
}
if (require.main === module) {
  const mode = process.argv[2] || "--check";
  assert(["--check", "--write", "--recount"].includes(mode));
  const text = (doc) => JSON.stringify(doc) + "\n";
  const summary =
    mode === "--write" ? build() : JSON.parse(fs.readFileSync(output));
  verify(summary);
  if (mode === "--write")
    fs.writeFileSync(output, text(summary), { flag: "wx" });
  if (mode === "--recount") assert.deepEqual(build(), summary);
  assert.equal(fs.readFileSync(output, "utf8"), text(summary));
  console.log(
    "Verified 14 public frames × 2 models × 2 pixel paths × 3 browser configurations × 2 runs.",
    hash("outputs/ceiling-agreement.json"),
  );
}
module.exports = { verify, countPair };
