// Recompute from the compact trace. No inference engine or media is requested.
"use strict";
importScripts("plume-core.js", "warehouse-core.js");
const H = WarehouseCore;
const same = (u, v) => JSON.stringify(u) === JSON.stringify(v);
onmessage = async ({ data: { digest, summary, filters } }) => {
  try {
    const j = await PlumeCore.json("outputs/warehouse-records.json", digest);
    H.check(j.plan === H.plan && j.rows.length === 960);
    j.rows.forEach(([c, f], i) =>
      H.check(c === H.cameras[Math.floor(i / 60)] && f === (i % 60) * 150 + 75),
    );
    let n = 0;
    for (const [name, test] of Object.entries(filters)) {
      for (let m = 0; m < 4; m++) {
        const observed = H.summarize(j.rows, m, test);
        const wanted = summary[name][m];
        for (const key of [
          "all",
          "cameras",
          "interior",
          "subsets",
          "bands",
          "emptyPredictions",
          "equal",
        ])
          H.check(same(observed[key], wanted[key]));
        const a = observed.all;
        const terms = observed.cameras.map(
          (b) =>
            (100 * (a[2] - b[2] - (a[1] - b[1]))) /
            (a[0] + a[1] + a[2] + a[3] - b[0] - b[1] - b[2] - b[3]),
        );
        H.check(
          [Math.min(...terms), Math.max(...terms)].every(
            (x, i) => Math.abs(x - wanted.omitCameraPP[i]) <= 0.00005000001,
          ),
        );
        postMessage({ n: ++n });
      }
    }
    postMessage({ ok: n === 44 });
  } catch {
    postMessage({ ok: false });
  }
};
