import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { catalog, translate } from "./handling-cases.mjs";
import {
  cellAt,
  moveCell,
  initialCell,
  unpack,
  values,
  indexOfFrame,
  phaseAt,
  seconds,
  evidence,
  gripCue,
  reviewSignal,
  percentValid,
} from "./handling-core.mjs";

const root = new URL("./media/handling/", import.meta.url);
const cases = catalog("en");
const source = {
  assembly: "REBOOT",
  parcel: "ARMBench",
  shelf: "HSR",
  bin: "Vulcan",
  stow: "Stow",
};
function raw(key) {
  const bytes = readFileSync(new URL(key + ".bin", root));
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  );
}
function read(key) {
  return unpack(raw(key), key);
}
function webp(chunk) {
  const bytes = Buffer.from(chunk);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
  assert.equal(bytes.toString("ascii", 12, 16), "VP8 ");
}
function present(s) {
  assert.equal(typeof s, "string");
  assert.ok(
    s.trim().length > 0 && !s.includes("|") && !s.includes("undefined"),
  );
}
test("Every published recording has a localized three-stage review", () => {
  assert.equal(cases.length, 26);
  assert.equal(new Set(cases.map((c) => c.key)).size, cases.length);
  const names = cases.flatMap((c) =>
    c.family === "assembly" ? [c.key, c.key + "-bench"] : [c.key],
  );
  assert.deepEqual(
    readdirSync(root)
      .filter((n) => n.endsWith(".bin"))
      .sort(),
    names.map((n) => n + ".bin").sort(),
  );
  for (const locale of ["en", "ko", "ja"]) {
    const rows = catalog(locale);
    assert.equal(rows.length, cases.length);
    rows.forEach(({ key, family, title, question, guide, chapters }, j) => {
      assert.equal(key, cases[j].key);
      assert.equal(family, cases[j].family);
      [title, question, guide].forEach(present);
      assert.equal(chapters.length, 3);
      chapters.forEach(({ start, at, tab, head, why, action }, i) => {
        assert.equal(cases[j].chapters[i].start, start);
        assert.equal(cases[j].chapters[i].at, at);
        [tab, head, why, action].forEach(present);
      });
    });
  }
  assert.equal(translate("fr")("가|a|あ"), "a");
});

test("Chapters land on recorded frames and depth grids retain their sample counts", async () => {
  for (const { key, family, chapters } of cases) {
    const d = read(key);
    assert.equal(d.source, source[family]);
    const size = d.shape[2] * d.shape[3];
    const camera = family === "assembly" ? read(key + "-bench") : null;
    if (camera) {
      assert.equal(camera.episode, d.episode);
      assert.equal(camera.part, d.part);
      assert.equal(camera.camera, "bench");
      assert.equal(d.camera, "wrist");
      assert.deepEqual(
        camera.frames.map(({ f, score, joint }) => [f, score, joint]),
        d.frames.map(({ f, score, joint }) => [f, score, joint]),
      );
    }
    for (const view of camera ? [d, camera] : [d]) {
      let prev = -1;
      for (const [index, r] of view.frames.entries()) {
        const time = seconds(view, index);
        assert.ok(Number.isFinite(time) && time > prev);
        prev = time;
        assert.ok(evidence(view, index).flag);
        const [rgb, context, z] = r.chunks;
        webp(rgb);
        if (context.length) webp(context);
        if (size) {
          const length = view.shape[2] * view.shape[3];
          const depth = inflateSync(z, { maxOutputLength: 2 * length });
          assert.equal(depth.length, length * 2);
          if (index === 0) {
            const plane = await values(z, length);
            assert.deepEqual(Buffer.from(plane.buffer), depth);
            const coverage = percentValid(plane, r.available);
            assert.ok(coverage >= 0 && coverage <= 100);
          }
        } else assert.equal(z.length, 0);
      }
      for (const [j, c] of chapters.entries()) {
        for (const frame of [c.start, c.at]) {
          const idx = indexOfFrame(view, frame);
          assert.equal(view.frames[idx].f, frame, key);
          assert.equal(phaseAt(view, idx, chapters), j, key);
        }
      }
    }
  }
});

test("A visible bar at first contact does not establish that it was lifted", () => {
  const d = read("miss");
  const sample = (f) => indexOfFrame(d, f);
  const at = (f) => evidence(d, sample(f));
  assert.deepEqual(
    [266, 278, 510].map((f) => Math.round(at(f).a)),
    [92, 3, 98],
  );
  assert.deepEqual(
    [266, 278, 510].map((f) => at(f).flag),
    ["pending", "empty", "seen"],
  );
  assert.ok(
    Math.abs(seconds(d, sample(278)) - seconds(d, sample(266)) - 0.4) < 1e-8,
  );
  assert.equal(at(522).flag, "seen");
  const synth = (joint, score) =>
    Array.from({ length: 3 }, () => ({ joint, score }));
  assert.equal(gripCue(synth(0.9, 0.95), 2), "conflict");
  assert.equal(gripCue(synth(5, 0.18), 2), "conflict");
  assert.equal(gripCue(synth(5, 0.95), 1), "pending");
  assert.equal(gripCue(synth(13, 0.95), 2), "open");
  assert.equal(
    gripCue([...synth(2, 0.98), { joint: 5, score: 0.98 }], 3),
    "pending",
  );
});

test("Motion alerts stay independent from hand-marked shelf intervals", () => {
  const fall = read("fall"),
    neighbour = read("neighbour"),
    blind = read("blind");
  const count = (d, i = 1) =>
    d.frames.filter(
      (r, j) =>
        reviewSignal(d, j, i) === "alert" &&
        d.spans.some(([lo, hi]) => r.f >= lo && r.f <= hi),
    ).length;
  assert.equal(count(fall), 0);
  assert.equal(count(neighbour), 12);
  const unknown = blind.frames.findIndex((r) => !r.valid);
  assert.ok(unknown >= 0);
  assert.equal(reviewSignal(blind, unknown), "uncertain");
  for (const d of [fall, neighbour, blind, read("lean"), read("steady")]) {
    const unmarked = { ...d, spans: [] };
    d.frames.forEach((_, i) => {
      assert.deepEqual(evidence(d, i), evidence(unmarked, i));
    });
    assert.deepEqual(
      d.levels.map(({ events, hits, normal, false_alarms }) => [
        events,
        hits,
        normal,
        false_alarms,
      ]),
      [
        [66, 43, 7, 5],
        [66, 37, 7, 2],
        [66, 18, 7, 0],
      ],
    );
  }
});

test("A fixed review budget includes both false positives and misses", () => {
  const {
    budget: { total, failed, hits },
  } = read("tin");
  assert.equal(total, 72652);
  assert.equal(failed, 10219);
  assert.equal(hits.length, 100);
  assert.equal(hits.at(-1), failed);
  assert.equal(hits[9], 3342);
  assert.equal(hits[19], 5278);
  hits.forEach((n, i) =>
    assert.ok(n >= 0 && n <= failed && (!i || hits[i - 1] <= n)),
  );
  const limit = Math.round(total * 0.1);
  assert.equal(read("crowd").failed, false);
  assert.ok(read("crowd").rank <= limit);
  assert.equal(read("strap").failed, true);
  assert.ok(read("strap").rank > limit);
});

test("Arm and tool paths share one index, independent from the three stills", () => {
  const paths = { pouch: 241, narrow: 191, blue: 135, ribbon: 185, knot: 265 };
  for (const [key, n] of Object.entries(paths)) {
    const d = read(key);
    assert.deepEqual(
      d.frames.map((row) => row.stage),
      ["pre", "mid", "post"],
    );
    assert.ok(!("failed" in d));
    const { arm, blade, actions } = d.trajectory;
    for (const path of [arm, blade]) {
      assert.equal(path.length, n);
      for (const p of path)
        assert.ok(p.length === 3 && p.every(Number.isFinite));
    }
    assert.equal(actions.length, 6);
    let left = 0;
    for (const [start, end] of actions) {
      assert.ok(start >= left && end > start && end <= n);
      left = end;
    }
  }
});

test("Reject incomplete downloads, inconsistent frame metadata and overlong depth planes", async () => {
  const bytes = raw("tin");
  assert.throws(() => unpack(bytes, "crowd"), /recording/);
  assert.throws(() => unpack(bytes.slice(0, 6), "tin"), /length/);
  assert.throws(() => unpack(bytes.slice(0, -1), "tin"), /offset/);
  const extra = new Uint8Array(bytes.byteLength + 1);
  extra.set(new Uint8Array(bytes));
  assert.throws(() => unpack(extra.buffer, "tin"), /length/);
  for (const apply of [
    (d) => (d.frames[1].f = d.frames[0].f),
    (d) => (d.frames[0].bytes[1] = 0),
    (d) => (d.frames[2].bytes[1] = -1),
    (d) => (d.shape[2] = 676),
    (d) => (d.shape[0] = 99999),
  ]) {
    const d = read("tin");
    d.frames.forEach((f) => delete f.chunks);
    apply(d);
    const header = Buffer.from(JSON.stringify(d));
    const start = new DataView(bytes).getUint32(0, true) + 4;
    const changed = new Uint8Array(
      4 + header.length + bytes.byteLength - start,
    );
    new DataView(changed.buffer).setUint32(0, header.length, true);
    changed.set(header, 4);
    changed.set(new Uint8Array(bytes, start), 4 + header.length);
    assert.throws(() => unpack(changed.buffer, "tin"));
  }
  const d = read("fall"),
    z = d.frames[0].chunks[2],
    n = d.shape[2] * d.shape[3];
  await assert.rejects(values(z, n - 1), /Excess depth/);
  await assert.rejects(values(z, n + 1), /sample count/);
  await assert.rejects(values(z, 100000), /sample grid/);
});

import { markedReview, reviewBudget } from "./handling-core.mjs";
test("A marked event can contain an alert, a missed peak or an unscored interval", () => {
  const drop = read("fall");
  for (const i of [0, 1, 2]) {
    const {
      windows: [w],
      marked,
    } = markedReview(drop, i);
    assert.equal(w.first, -1);
    assert.equal(drop.frames[w.peak].f, 365);
    assert.equal(drop.frames[w.peak].extra.toFixed(2), "0.85");
    assert.equal(marked.filter(Boolean).length, 43);
    const next = markedReview(read("neighbour"), i);
    assert.ok(next.windows[0].first >= 0);
  }
  const {
    windows: [w],
  } = markedReview(read("blind"));
  assert.equal(w.seen, 111);
  assert.equal(w.unknown, 108);
  assert.equal(markedReview(read("steady")).windows.length, 0);
  assert.equal(
    markedReview({
      ...drop,
      frames: drop.frames.map((f) => ({ ...f, valid: false })),
    }).windows[0].peak,
    -1,
  );
});
test("Review counts conserve total failures and the number of checked jobs", () => {
  const { budget } = read("box");
  assert.deepEqual(reviewBudget(budget, 10), {
    checked: 7265,
    found: 3342,
    expected: 1022,
    missed: 6877,
    passed: 3923,
  });
  for (let i = 1; i <= 100; ++i) {
    const { found, missed, checked, passed } = reviewBudget(budget, i);
    assert.equal(found + missed, budget.failed);
    assert.equal(found + passed, checked);
    assert.ok(passed >= 0);
  }
  assert.throws(() => reviewBudget(budget, 0));
  assert.throws(() => reviewBudget(budget, 2.1));
});

test("Probe links refer to one case and a real cell, including missing samples", () => {
  for (const [key, col, row, expected] of [
    ["bar", 80, 60, 1733], ["fall", 80, 60, 0], ["pouch", 42, 54, 16638],
  ]) {
    const data = read(key);
    const [, , w, h] = data.shape;
    const point = initialCell([key, col, row].join("."), key, w, h);
    const frame = cases.find((r) => r.key === key).chapters[0].at;
    const grid = inflateSync(data.frames[indexOfFrame(data, frame)].chunks[2]);
    assert.equal(grid.readUInt16LE(2 * point), expected);
    assert.equal(initialCell(key + ".80.60", key + "-bench", w, h), -1);
    for (const bad of [null, key + ".-1.0", key + ".0." + h, key + ".0.1.2"])
      assert.equal(initialCell(bad, key, w, h), -1);
  }
});

test("Flat map, keyboard and RGB sample centres agree across camera crops", () => {
  for (const [w, h] of [[160, 120], [140, 105]]) {
    for (let i = 0; i < w*h; i++) {
      const x = Math.floor((i % w + 0.5) * 640 / w);
      const y = Math.floor((Math.floor(i / w) + 0.5) * 480 / h);
      assert.equal(cellAt(x, y, w, h), i);
    }
    assert.equal(cellAt(640, 479, w, h), -1);
    assert.equal(cellAt(-1, 0, w, h), -1);
    assert.equal(moveCell(-1, "Enter", w, h), cellAt(320, 240, w, h));
    assert.equal(moveCell(w-1, "ArrowRight", w, h), w-1);
    assert.equal(moveCell(w, "ArrowUp", w, h), 0);
    assert.equal(moveCell(w*h-1, "ArrowDown", w, h), w*h-1);
  }
});
