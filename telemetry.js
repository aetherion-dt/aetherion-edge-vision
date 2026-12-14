// Session-only rolling statistics. Media gaps are not decoder drop counts.
function qualityWindow() {
  const samples = [];
  return {
    add(sec, elapsed, compute) {
      if (![sec, elapsed, compute].every(Number.isFinite)) return;
      if (samples.length && sec < samples.at(-1).sec) samples.length = 0;
      samples.push({ sec, elapsed, compute });
      if (samples.length > 60) samples.shift();
    },
    read() {
      const n = samples.length;
      if (!n) return { n, hz: null, p95: null, median: null, gaps: 0 };
      const q = (key, p) =>
        Math.round(
          samples.map((a) => a[key]).sort((a, b) => a - b)[
            Math.ceil(n * p) - 1
          ],
        );
      const span = samples[n - 1].sec - samples[0].sec;
      return {
        n,
        hz: span > 0 ? +((n - 1) / span).toFixed(2) : null,
        p95: q("elapsed", 0.95),
        median: q("compute", 0.5),
        gaps: samples.filter((a, i) => i && a.sec - samples[i - 1].sec > 1)
          .length,
      };
    },
  };
}
function eventSummary(e) {
  return {
    channel: e.i + 1,
    input: ["cam", "file"].includes(e.source) ? e.source : "sample",
    mediaSeconds: +e.sec.toFixed(3),
    category: e.type,
    model: e.model,
    count: e.n,
    threshold: e.limit,
    review: e.verdict || (e.done ? "reviewed" : "pending"),
  };
}
function reviewExport(list, quality, format) {
  const rows = list.map(eventSummary);
  if (format === "json")
    return JSON.stringify(
      { version: 1, channels: quality, events: rows },
      null,
      2,
    );
  if (format !== "csv") throw Error("Unknown format");
  const fields = [
    "channel",
    "input",
    "mediaSeconds",
    "category",
    "model",
    "count",
    "threshold",
    "review",
  ];
  const cell = (value) => {
    const text = String(value ?? "");
    return (
      '"' +
      (/^[=+@\-\t\r]/.test(text) ? "'" : "") +
      text.replaceAll('"', '""') +
      '"'
    );
  };
  return (
    [
      fields.join(","),
      ...rows.map((r) => fields.map((k) => cell(r[k])).join(",")),
    ].join("\r\n") + "\r\n"
  );
}
if (typeof module !== "undefined")
  module.exports = { qualityWindow, reviewExport };
