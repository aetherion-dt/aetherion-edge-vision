// One sample, three time readings. Milliseconds are exact packet PTS.
// Never use the pictured clock as a synchronized measurement.
((scope, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else scope.CameraClock = api;
})(globalThis, () => {
  "use strict";
  const pins = Object.freeze({
    inputs: "dba573fed6328b124a9a3fe993b3bb98c13cf0e25e70e7b24c8957796e4b8499",
    timeline:
      "d63d116ef6bf7a4fec4ec05b9ede69bbf3a7b9cefe299a850729a63d82593b1d",
    stills: "046b459f0dc9302c1c7afc06130f66c0cfb5df7bca408ecdbdfd21d63ffaea89",
  });
  const check = (x) => {
    if (!x) throw Error("Invalid time record");
  };
  const hasImages = (k) => k === "S04" || k === "S09";
  const locs = [0, 410, 661, 820];
  const integer = Number.isSafeInteger;
  const samples = Array.from(
    { length: 11 },
    (_, i) => "S" + String(i + 1).padStart(2, "0"),
  );
  const readN = (s, m, def) =>
    /^[1-9][0-9]{0,4}$/.test(s) && +s <= m ? +s - 1 : def;
  function read(query, byKey) {
    const p = new URLSearchParams(query),
      key = p.get("sample");
    if (p.get("view") === "trace") {
      const sample = samples.includes(key) ? key : "S04",
        r = byKey[sample];
      return {
        view: "trace",
        sample,
        packet: readN(
          p.get("packet"),
          r.packetMS.length,
          r.missingRuns[0]?.[0] ?? 0,
        ),
      };
    }
    return {
      view: "read",
      sample: hasImages(key) ? key : "S04",
      step: readN(p.get("step"), 4, 3),
    };
  }
  function canonical(s, lang) {
    const p = new URLSearchParams({
      lang: ["ko", "ja", "en"].includes(lang) ? lang : "en",
      view: s.view,
      sample: s.sample,
    });
    if (s.view === "read") p.set("step", s.step + 1);
    else p.set("packet", s.packet + 1);
    return "?" + p;
  }
  const equal = (summary, calc) =>
    Object.entries(calc).every(([k, v]) => summary[k] === v);
  function build(row) {
    const { packetMS: p, durationMS: d, missingRuns: runs, summary } = row;
    const n = p.length,
      frames = [],
      pos = [],
      order = [];
    check(samples.includes(row.key) && typeof row.probeErrors === "boolean");
    check(
      n >= 2 &&
        n < 5000 &&
        p[0] === 0 &&
        integer(d) &&
        d <= 150000 &&
        p[n - 1] < d,
    );
    check(
      (row.codec === "hevc" && row.size.join("x") === "1920x1080") ||
        (row.codec === "h264" && row.size.join("x") === "704x576"),
    );
    check(p.every((v, i) => integer(v) && (!i || v > p[i - 1])));
    const blocked = new Int16Array(n).fill(-1);
    let limit = -1,
      unavailableMS = 0,
      maxPacketStepMS = 0,
      maxFrameStepMS = 0,
      peakIndex = -1,
      peakNumerator = -1,
      over250MS = 0;
    for (const [id, pair] of runs.entries()) {
      const [a, b] = pair;
      check(
        pair.length === 2 &&
          integer(a) &&
          integer(b) &&
          a > limit &&
          b > a &&
          b <= n,
      );
      unavailableMS += (p[b] ?? d) - p[a];
      blocked.fill(id, a, b);
      limit = b;
    }
    for (const [i, t] of p.entries()) {
      if (i) maxPacketStepMS = Math.max(maxPacketStepMS, t - p[i - 1]);
      if (blocked[i] >= 0) {
        order.push(-1);
        continue;
      }
      const j = frames.length,
        delta = Math.abs(t * n - j * d);
      if (j) maxFrameStepMS = Math.max(maxFrameStepMS, t - frames[j - 1]);
      if (delta > peakNumerator) {
        peakIndex = j;
        peakNumerator = delta;
      }
      if (delta > 250 * n) over250MS++;
      order.push(j);
      frames.push(t);
      pos.push(i);
    }
    check(
      frames.length > 1 &&
        equal(summary, {
          packets: n,
          decoded: frames.length,
          missing: n - frames.length,
          maxPacketStepMS,
          maxFrameStepMS,
          peakIndex,
          peakNumerator,
          over250MS,
          unavailableMS,
        }),
    );
    return { ...row, frames, pos, order, blocked };
  }
  function prepare(doc) {
    check(
      doc.schema === 1 &&
        doc.input === pins.inputs &&
        doc.samples.length === samples.length,
    );
    const result = {},
      sums = {
        packets: 0,
        decoded: 0,
        missing: 0,
        over250MS: 0,
        unavailableMS: 0,
        filesWithGaps: 0,
        filesWithErrors: 0,
        listed: samples.length,
      };
    for (const [i, k] of samples.entries()) {
      const row = doc.samples[i];
      check(row.key === k);
      const v = build(row);
      for (const field of [
        "packets",
        "decoded",
        "missing",
        "over250MS",
        "unavailableMS",
      ])
        sums[field] += v.summary[field];
      if (v.summary.missing) sums.filesWithGaps++;
      if (v.probeErrors) sums.filesWithErrors++;
      result[k] = v;
    }
    check(equal(doc.totals, sums));
    return result;
  }
  function seconds(stamp) {
    check(/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(stamp));
    return stamp.split(":").reduce((v, s) => v * 60 + Number(s), 0);
  }
  function images(sheet, byKey) {
    check(
      sheet.schema === 1 &&
        sheet.clock === pins.timeline &&
        sheet.size.join(",") === "960,576" &&
        sheet.crop.join(",") === "392,8,1440,864",
    );
    check(Object.keys(sheet.samples).sort().join(",") === "S04,S09");
    for (const [k, row] of Object.entries(sheet.samples)) {
      check(row.shots.length === 4);
      let last = -1;
      for (const [i, shot] of row.shots.entries()) {
        check(
          shot.file === "media/clock-" + k.toLowerCase() + "-" + i + ".jpg" &&
            /^[0-9a-f]{64}$/.test(shot.sha256) &&
            integer(shot.bytes) &&
            shot.bytes > 0 &&
            shot.bytes < 500000,
        );
        check(
          shot.index === locs[i] &&
            integer(shot.ptsMS) &&
            shot.ptsMS > last &&
            (!byKey || shot.ptsMS === byKey[k].frames[shot.index]),
        );
        check(
          shot.displayElapsed ===
            seconds(shot.display) - seconds(row.shots[0].display),
        );
        last = shot.ptsMS;
      }
    }
    return sheet.samples;
  }
  // For a dropped packet do not reuse an earlier prediction or backfill an image.
  function inspect(v, packet) {
    check(integer(packet) && packet >= 0 && packet < v.packetMS.length);
    const pts = v.packetMS[packet],
      frame = v.order[packet];
    if (frame < 0) {
      const id = v.blocked[packet],
        [a, b] = v.missingRuns[id];
      return {
        pts,
        frame,
        id,
        from: v.packetMS[a],
        until: v.packetMS[b] ?? v.durationMS,
        count: b - a,
      };
    }
    const nominal = (frame * v.durationMS) / v.packetMS.length;
    return { pts, frame, nominal, delta: pts - nominal };
  }
  function at(v, ms) {
    const p = v.packetMS;
    check(Number.isFinite(ms));
    let lo = 0,
      hi = p.length;
    while (lo + 1 < hi) {
      const m = (lo + hi) >> 1;
      if (p[m] <= ms) lo = m;
      else hi = m;
    }
    return lo;
  }
  function advance(v, i) {
    return (
      v.missingRuns.find(([a]) => a > i)?.[0] ?? v.missingRuns[0]?.[0] ?? i
    );
  }
  function keyOf(s) {
    return s.sample.toLowerCase() + "-" + s.step;
  }
  function stillKey(token) {
    if (!/^(?:s04-[012]|s09-[0123])$/.test(token)) return null;
    return {
      view: "read",
      sample: token.slice(0, 3).toUpperCase(),
      step: Number(token[4]),
    };
  }
  return {
    pins,
    samples,
    hasImages,
    read,
    canonical,
    build,
    prepare,
    images,
    inspect,
    at,
    advance,
    keyOf,
    stillKey,
  };
});
