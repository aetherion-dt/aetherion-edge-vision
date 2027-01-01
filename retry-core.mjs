// Two windows in one recording. They share an event clock, not a wall clock.
import { clamp, unpack } from "./handling-core.mjs";
export const start = 18,
  count = 55,
  step = 2,
  hz = 30;
export const presets = [start, start + 6, start + 24];
export function readPair(buffer) {
  const data = unpack(buffer, "usb-pair");
  if (
    data.source !== "REBOOT" ||
    data.shape.join() !== "640,480,213,160" ||
    data.hz !== hz ||
    data.reference?.join() !== "154,267" ||
    data.frames.length !== 2 * count ||
    data.offsets?.length !== count
  )
    throw Error("Unexpected paired recording");
  data.frames.forEach(({ f, delta, joint, edges, valid, sensitivity }, i) => {
    const j = i % count;
    if (
      delta !== (j - start) * step ||
      data.offsets[j] !== delta ||
      f !== data.reference[+(i >= count)] + delta ||
      !Number.isFinite(joint) ||
      !Number.isInteger(valid) ||
      valid < 0 ||
      valid > 213 * 160 ||
      (edges !== null && (!offsetAllowed(delta) || !validRuns(edges))) ||
      (j === start &&
        (!edges ||
          !Array.isArray(sensitivity) ||
          sensitivity.length !== 2 ||
          !sensitivity.every(validRuns)))
    )
      throw Error("Inconsistent paired frame");
  });
  // One common display range, pivot and illustrative focal length. No metric calibration.
  return { ...data, shade: true, zRange: [870, 2360], pivot: 1450, pixelStride: 3 };
}
const validRuns = (e) =>
  Array.isArray(e) &&
  e.length === 4 &&
  e.every((n) => Number.isInteger(n) && n >= 0 && n < 640) &&
  e[0] < e[1] &&
  e[2] < e[3];
const offsetAllowed = (delta) => delta >= -24 && delta <= 6;
export const signedOffset = (e) => (e ? (e[2] + e[3] - e[0] - e[1]) / 2 : null);
export const phase = (i) =>
  i < start - 12 ? 0 : i < start + 4 ? 1 : i < start + 17 ? 2 : 3;
export const tickFromDelta = (delta) =>
  clamp(Math.round(delta / step) + start, 0, count - 1);
export function cursor(href) {
  const p = new URL(href).searchParams;
  const view = p.get("view"),
    delta = Number(p.get("df"));
  return {
    i: Number.isFinite(delta) ? tickFromDelta(delta) : start,
    view: ["bench", "depth"].includes(view) ? view : "wrist",
  };
}
export function address(href, i, view) {
  const url = new URL(href);
  const delta = (i - start) * step;
  if (delta) url.searchParams.set("df", String(delta));
  else url.searchParams.delete("df");
  if (view !== "wrist") url.searchParams.set("view", view);
  else url.searchParams.delete("view");
  return url.href;
}
export function series(data, i) {
  if (!Number.isInteger(i) || i < 0 || i >= count)
    throw RangeError("Paired time");
  return [data.frames[i], data.frames[i + count]];
}
export function relative(i) {
  const dt = ((i - start) * step) / hz;
  return (dt > 0 ? "+" : dt < 0 ? "−" : "") + Math.abs(dt).toFixed(2);
}
export function sensitivity(row) {
  const offsets = [row.edges, ...row.sensitivity].map((e) =>
    Math.abs(signedOffset(e)),
  );
  return [Math.min(...offsets), Math.max(...offsets)];
}
export function depthPixel(index) {
  if (!Number.isInteger(index) || index < 0 || index >= 160 * 213) return null;
  return [1 + 3 * (index % 213), 1 + 3 * Math.floor(index / 213)];
}
