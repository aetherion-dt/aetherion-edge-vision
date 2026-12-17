// Same index on two time axes. All times refer to the scored second.
export const SCHEDULES = {
  even: [0, 2, 4, 6],
  early: [0, 1, 2, 6],
  edges: [0, 1, 5, 6],
  late: [0, 4, 5, 6],
  dense: [0, 1, 2, 3, 4, 5, 6],
  two: [0, 3, 6],
  one: [0, 6],
};
export const PATTERNS = ["even", "early", "edges", "late"];
export const METHODS = ["local", "byte", "oc", "arc", "mean", "timed"];
export const OUTCOMES = [
  "miss",
  "withheld",
  "lost",
  "other",
  "unverified",
  "same",
];
export const INITIAL = {
  cam: "24",
  model: "scale",
  pace: "early",
  mask: "1",
  step: 3,
  rule: "mean",
  zoom: false,
};
const names = { 1: "one", 2: "two", 3: "even", 6: "dense" };
export const rate = (s) => SCHEDULES[s.pace].length - 1;
export const masked = (s) => s.pace !== "one" && s.mask === "1";
export const strip = (s) => masked(s) && s.step > 0 && s.step < rate(s);
export const scenario = (s) => s.pace + (masked(s) ? "Mask" : "");
export const fmt = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + -n : "0");
export const points = (a, b, total) => (((b - a) * 100) / total).toFixed(1);
export function moments(s) {
  return SCHEDULES[s.pace].map((tick, i) => ({
    tick,
    i,
    time: tick / 6,
    estimate: i / rate(s),
  }));
}
export function detail(s) {
  const ticks = moments(s),
    current = ticks[s.step],
    before = ticks[s.step - 1];
  return {
    ...current,
    meanMs: before ? Math.round(1000 / rate(s)) : null,
    timeMs: before
      ? Math.round(((current.tick - before.tick) * 1000) / 6)
      : null,
  };
}
export function restore(parameters) {
  const s = { ...INITIAL };
  for (const [key, values] of Object.entries({
    cam: ["17", "24"],
    model: ["vehicle", "scale"],
    pace: Object.keys(SCHEDULES),
    mask: ["0", "1"],
    rule: METHODS.slice(0, -1),
  })) {
    const v = parameters.get(key);
    if (values.includes(v)) s[key] = v;
  }
  if (s.pace === "one") s.mask = "0";
  s.step = rate(s);
  const index = parameters.get("step");
  if (/^[0-6]$/.test(index) && Number(index) <= rate(s)) s.step = Number(index);
  s.zoom = parameters.get("zoom") === "1";
  return s;
}
export function record(s, lang) {
  const params = new URLSearchParams({
    study: "elapsed",
    lang,
    cam: s.cam,
    model: s.model,
    pace: s.pace,
    mask: s.mask,
    step: String(s.step),
  });
  if (s.rule !== INITIAL.rule) params.set("rule", s.rule);
  if (s.zoom) params.set("zoom", "1");
  return "?" + params;
}
export function choose(s, field, value) {
  if (field === "main") return { ...INITIAL };
  const x = { ...s };
  if (field === "rate") {
    x.pace = names[value] || s.pace;
    x.step = rate(x);
  } else if (field === "pace") {
    x.pace = value;
    x.step = rate(s) === 3 ? s.step : rate(x);
  } else if (field === "step") {
    x.step = Math.max(0, Math.min(rate(s), value));
  } else if (field === "zoom") x.zoom = !s.zoom;
  else x[field] = value;
  if (x.pace === "one") x.mask = "0";
  return x;
}

export function focus(report, s) {
  const panel = report.cameras[s.cam][s.model],
    active = panel.cases[scenario(s)],
    target = active.counts.timed;
  const paired = active.againstTimed.mean;
  const first = active.counts.mean[5],
    last = target[5];
  const primary = scenario(s) === report.primary && s.model === "scale";
  return {
    panel,
    paired,
    active,
    first,
    last,
    primary,
    changed: first !== last || paired.gained > 0 || paired.lost > 0,
    actual: detail(s),
    delta: last - first,
    uniform: !["early", "edges", "late"].includes(s.pace),
    diff: active.againstTimed[s.rule],
    compared: active.counts[s.rule],
    neighbors: PATTERNS.map((pace) => {
      const sample = panel.cases[scenario({ ...s, pace })],
        a = sample.counts.mean[5],
        b = sample.counts.timed[5];
      return { pace, a, b, net: b - a };
    }),
  };
}
export async function verified(url, digest, signal) {
  const r = await fetch(url, {
    credentials: "omit",
    cache: "no-cache",
    referrerPolicy: "no-referrer",
    signal,
  });
  if (!r.ok) throw Error("Asset is unavailable");
  const bytes = await r.arrayBuffer();
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  if (hash !== digest) throw Error("Asset does not match this edition");
  return bytes;
}
