// Coordinates always refer to the unpadded source. Only the preview uses
// the 960×540 public excerpt. Rebuild every match independently of the report.
window.inputBoxes = (() => {
  const clips = ["works", "mdina", "parking", "hall", "windsor", "warehouse"];
  const ticks = [40, 80];
  const nets = [
    ["scale", 0.35, "YOLO26s"],
    ["rtv4", 0.51, "RT-DETRv4-S"],
    ["rtv4", 0.35, "RT-DETRv4-S"],
  ];
  const paths = [
    ["direct", "viewport"],
    ["viewport", "fit"],
    ["fit", "replica"],
    ["replica", "shipped"],
    ["direct", "shipped"],
    ["direct", "crop"],
  ];
  const outcomeKeys = ["empty", "matched", "shifted", "countChanged"];
  const check = (ok) => {
    if (!ok) throw Error("Invalid video study");
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const area = (b) => (b[3] - b[1]) * (b[4] - b[2]);
  function overlap(a, b) {
    const w = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const h = Math.max(0, Math.min(a[4], b[4]) - Math.max(a[2], b[2]));
    const union = area(a) + area(b) - w * h;
    return union ? (w * h) / union : 0;
  }
  function groups(left, right, cutoff, crop) {
    const min = crop ? 0.25 : 0,
      max = 1 - min;
    const inside = (v) => v >= min && v <= max;
    const keep = (boxes) =>
      new Map(
        boxes.flatMap(([label, l, t, r, b, p], i) => {
          if (p < cutoff || !inside((l + r) / 2) || !inside((t + b) / 2))
            return [];
          return [
            [
              i,
              [
                label,
                Math.max(min, l),
                Math.max(min, t),
                Math.min(max, r),
                Math.min(max, b),
                p,
              ],
            ],
          ];
        }),
      );
    const a = keep(left),
      b = keep(right),
      candidates = [];
    for (const [i, u] of a)
      for (const [j, v] of b)
        if (u[0] === v[0]) {
          const s = overlap(u, v);
          if (s >= 0.5) candidates.push([i, j, s]);
        }
    candidates.sort(([i, j, u], [k, l, v]) => v - u || i - k || j - l);
    const pairs = [],
      freeA = new Set(a.keys()),
      freeB = new Set(b.keys());
    for (const [i, j, s] of candidates) {
      if (!freeA.has(i) || !freeB.has(j)) continue;
      pairs.push([i, j, s]);
      freeA.delete(i);
      freeB.delete(j);
    }
    const leftOnly = [...freeA],
      rightOnly = [...freeB];
    const outcome =
      a.size !== b.size
        ? "countChanged"
        : !a.size
          ? "empty"
          : leftOnly.length
            ? "shifted"
            : "matched";
    return {
      a,
      b,
      left: a.size,
      right: b.size,
      pairs,
      leftOnly,
      rightOnly,
      outcome,
    };
  }
  function validate(boxes, task, center = false) {
    const lo = center ? 0.25 : 0,
      hi = 1 - lo;
    const labels =
      task === "Person" ? ["PERSON"] : ["CAR", "TRUCK", "BUS", "MOTO"];
    for (const [label, l, t, r, b, p] of boxes)
      check(
        labels.includes(label) &&
          [l, t, r, b, p].every(Number.isFinite) &&
          p >= 0.35 &&
          p <= 1 &&
          lo <= l &&
          l <= r &&
          r <= hi &&
          lo <= t &&
          t <= b &&
          b <= hi,
      );
  }
  function sample(scene, tick) {
    const index = ticks.indexOf(tick);
    return { row: scene.rows[index], alignment: scene.audit.alignment[index] };
  }
  function verify(data, report) {
    check(
      data.schema === 1 &&
        report.schema === 1 &&
        data.provider === "WASM" &&
        data.controlsMatched === true &&
        data.unexpectedRequests === 0,
    );
    check(
      data.scenes.length === clips.length &&
        report.observations === 12 &&
        report.comparisons.length === 18,
    );
    check(data.files["research/video-input-plan.json"] === report.planSHA256);
    const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    for (const [i, scene] of data.scenes.entries()) {
      const { audit } = scene;
      check(
        audit.clip === clips[i] &&
          audit.task ===
            (["parking", "windsor"].includes(clips[i]) ? "Car" : "Person"),
      );
      check(
        equal(
          [audit.source.width, audit.source.height],
          i === 5 ? [2160, 3840] : [1920, 1080],
        ),
      );
      check(
        typeof audit.exactReplica === "boolean" &&
          Number.isFinite(audit.start) &&
          ["bt601", "bt709"].includes(audit.matrix) &&
          Number.isInteger(audit.crf),
      );
      for (const tick of ticks) {
        const { row, alignment } = sample(scene, tick);
        check(
          row.tick === tick &&
            alignment.tick === tick &&
            equal(
              row.encodedArea,
              i === 5 ? [328, 0, 304, 540] : [0, 0, 960, 540],
            ),
        );
        check(
          alignment.yMAE.length === 5 &&
            alignment.yMAE.every(
              (v) => Number.isFinite(v) && v >= 0 && v <= 255,
            ),
        );
        const [a, b, c, d, e] = alignment.yMAE;
        check(alignment.uniqueMinimum === c < Math.min(a, b, d, e));
        for (const key of ["scale", "rtv4"]) {
          const model = row.models[key];
          for (const name of new Set(paths.flat())) {
            validate(model.paths[name].boxes, audit.task, name === "crop");
            check(/^[a-f0-9]{64}$/.test(model.paths[name].sha256));
          }
          for (const [j, [a, b]] of paths.entries()) {
            const delta = model.diffs[j];
            if (b === "crop") {
              check(delta === null);
              continue;
            }
            for (const k of ["full", "viewportContent"]) {
              const { pixels, changed, l1 } = delta[k];
              check(
                [pixels, changed, l1].every(Number.isSafeInteger) &&
                  pixels ===
                    (k === "full"
                      ? 409600
                      : (i === 5 ? 202 : 640) *
                        (key === "scale" ? 360 : 640)) &&
                  0 <= changed &&
                  changed <= pixels &&
                  l1 >= changed &&
                  l1 <= 765 * changed,
              );
            }
            check(
              (delta.full.changed === 0) ===
                (model.paths[a].sha256 === model.paths[b].sha256),
            );
          }
        }
      }
    }
    for (const [m, [model, cutoff]] of nets.entries())
      for (const [j, [a, b]] of paths.entries()) {
        const comp = report.comparisons[m * paths.length + j];
        check(
          comp.model === model &&
            comp.cutoff === cutoff &&
            comp.a === a &&
            comp.b === b &&
            comp.rows.length === 12,
        );
        const outcomes = Object.fromEntries(outcomeKeys.map((k) => [k, 0]));
        const totals = {
          left: 0,
          right: 0,
          matched: 0,
          leftOnly: 0,
          rightOnly: 0,
        };
        for (const [i, row] of comp.rows.entries()) {
          const scene = data.scenes[Math.floor(i / 2)];
          check(row.clip === scene.audit.clip && row.tick === ticks[i % 2]);
          const bank = sample(scene, row.tick).row.models[model].paths;
          const result = groups(
            bank[a].boxes,
            bank[b].boxes,
            cutoff,
            b === "crop",
          );
          for (const k of ["outcome", "left", "right", "leftOnly", "rightOnly"])
            check(equal(row[k], result[k]));
          check(result.pairs.length === row.pairs.length);
          result.pairs.forEach(([l, r, s], idx) => {
            const [x, y, v] = row.pairs[idx];
            check(
              l === x &&
                r === y &&
                Number.isFinite(v) &&
                Math.abs(s - v) < 0.00000051,
            );
          });
          outcomes[row.outcome]++;
          for (const k of Object.keys(totals))
            totals[k] +=
              k === "matched"
                ? row.pairs.length
                : ["left", "right"].includes(k)
                  ? row[k]
                  : row[k].length;
        }
        for (const k of outcomeKeys) check(comp.outcomes[k] === outcomes[k]);
        for (const k of Object.keys(totals))
          check(comp.counts[k] === totals[k]);
      }
  }
  // Same inverse transform as the offline measurement harness.
  function normalize(raw, [x, y, w, h], task) {
    const X = (v) => clamp((v - x) / w, 0, 1),
      Y = (v) => clamp((v - y) / h, 0, 1);
    const boxes = raw.map((box) => [
      box.label,
      X(box.x),
      Y(box.y),
      X(box.r),
      Y(box.d),
      box.p,
    ]);
    validate(boxes, task);
    return boxes;
  }
  return {
    clips,
    ticks,
    nets,
    paths,
    outcomeKeys,
    verify,
    sample,
    groups,
    normalize,
    clamp,
  };
})();
