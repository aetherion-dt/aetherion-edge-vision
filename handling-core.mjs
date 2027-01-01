// All indices in the replay address a single recorded frame and its signals.
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function unpack(buffer, key) {
  if (buffer.byteLength < 8 || buffer.byteLength > 32000000)
    throw Error("Invalid payload length");
  const length = new DataView(buffer).getUint32(0, true);
  if (length > buffer.byteLength - 4 || length > 4000000 || length < 45)
    throw Error("Invalid record header");
  const data = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 4, length)),
  );
  const [w, h, n, m] = data.shape;
  if (
    data.version !== 1 ||
    data.key !== key ||
    ![w, h, n, m].every(Number.isSafeInteger) ||
    w < 1 ||
    h < 1 ||
    n < 0 ||
    m < 0 ||
    w > 1920 ||
    h > 1080 ||
    n > w ||
    m > h ||
    !n !== !m ||
    n * m > 99000 ||
    !Array.isArray(data.frames) ||
    !Number.isFinite(data.hz) ||
    data.hz <= 0 ||
    !["Stow", "Vulcan", "REBOOT", "ARMBench", "HSR"].includes(data.source) ||
    ["Vulcan", "REBOOT", "HSR"].includes(data.source) !== !!n ||
    !data.frames.length ||
    data.frames.length > 1800
  )
    throw Error("Invalid recording");
  let offset = length + 4,
    previous;
  for (const entry of data.frames) {
    if (
      !Number.isSafeInteger(entry.f) ||
      !(entry.f >= 0) ||
      (previous !== undefined && !(entry.f > previous)) ||
      !Array.isArray(entry.bytes) ||
      entry.bytes.length !== 3
    )
      throw Error("Invalid sequence");
    previous = entry.f;
    entry.chunks = entry.bytes.map((len) => {
      if (
        !Number.isSafeInteger(len) ||
        len < 0 ||
        offset + len > buffer.byteLength
      )
        throw Error("Invalid frame offset");
      const part = new Uint8Array(buffer, offset, len);
      offset += len;
      return part;
    });
    if (
      !entry.bytes[0] ||
      Boolean(entry.bytes[2]) !== Boolean(n * m) ||
      Boolean(entry.bytes[1]) !==
        (["Stow", "ARMBench"].includes(data.source) ||
          (data.source === "REBOOT" && key === "usb-pair"))
    )
      throw Error("Missing observation");
  }
  if (offset !== buffer.byteLength) throw Error("Unexpected payload length");
  return data;
}

export async function values(chunk, count) {
  if (!count) return null;
  const stream = new Response(chunk).body
    .pipeThrough(new DecompressionStream("deflate"));
  if (!Number.isInteger(count) || count < 0 || count > 99000)
    throw Error("Invalid sample grid");
  const bytes = new ArrayBuffer(2 * count);
  const reader = stream.getReader();
  const output = new Uint8Array(bytes);
  let at = 0;
  for (;;) {
    const part = await reader.read();
    if (part.done) break;
    if (at + part.value.byteLength > output.length) {
      await reader.cancel();
      throw Error("Excess depth data");
    }
    output.set(part.value, at);
    at += part.value.byteLength;
  }
  if (at !== 2 * count) throw Error("Incorrect depth sample count");
  const data = new DataView(bytes);
  const z = new Uint16Array(count);
  for (let k = 0; k < count; k++) z[k] = data.getUint16(2 * k, true);
  return z;
}

export function indexOfFrame(data, frame) {
  let index = 0;
  for (let i = 1; i < data.frames.length; i++)
    if (
      Math.abs(data.frames[i].f - frame) <
      Math.abs(data.frames[index].f - frame)
    )
      index = i;
  return index;
}

export function seconds(data, i) {
  const row = data.frames[i],
    first = data.frames[0];
  return row.ms != null
    ? (row.ms - first.ms) / 1000
    : (row.f - first.f) / data.hz;
}

export function percentValid(grid, samples = grid.length) {
  let n = 0;
  for (const z of grid) if (z !== 0) n++;
  return (100 * n) / samples;
}

// Descriptive rules on the sampled window. Neither the visual score nor
// a single joint channel measures grasp force or the success of an insertion.
export function gripCue(rows, i) {
  const row = rows[i];
  if (row.joint >= 11) return "open";
  if (i < 2) return "pending";
  const window = rows.slice(i - 2, i + 1);
  if (window.every((r) => r.joint < 1.5 && r.score <= 0.35)) return "empty";
  const gaps = window.map((r) => r.joint);
  const stable = Math.max(...gaps) - Math.min(...gaps) <= 0.75;
  if (
    stable &&
    window.every((r) => r.joint >= 1.5 && r.joint <= 9 && r.score >= 0.68)
  )
    return "seen";
  if (
    (row.score >= 0.68 && row.joint < 1.5) ||
    (row.score < 0.35 && row.joint >= 1.5 && row.joint <= 9)
  )
    return "conflict";
  return "pending";
}

export function reviewSignal(d, i, level = 1) {
  const row = d.frames[i];
  if (!row.valid || row.extra == null) return "uncertain";
  return row.extra > d.levels[level].limit ? "alert" : "baseline";
}
// Compare the model output to the annotation only after inference.
// Keep unknown frames separate, especially where the camera is obscured.
export function markedReview(data, level = 1) {
  const flags = data.frames.map((_, i) => reviewSignal(data, i, level));
  const marked = data.frames.map((r) =>
    data.spans.some(([a, b]) => a <= r.f && r.f <= b),
  );
  const windows = data.spans.map(([a, b]) => {
    let seen = 0,
      unknown = 0,
      first = -1,
      peak = -1;
    data.frames.forEach((r, i) => {
      if (r.f < a || r.f > b) return;
      seen++;
      if (flags[i] === "uncertain") {
        unknown++;
        return;
      }
      if (peak < 0 || data.frames[peak].extra < r.extra) peak = i;
      if (first < 0 && flags[i] === "alert") first = i;
    });
    return { a, b, seen, unknown, first, peak };
  });
  return { flags, marked, windows };
}

export function reviewBudget(budget, percent) {
  if (!Number.isInteger(percent) || percent < 1 || percent > 100)
    throw Error("Invalid review share");
  const checked = Math.round((budget.total * percent) / 100);
  const found = budget.hits[percent - 1];
  return {
    checked,
    found,
    missed: budget.failed - found,
    passed: checked - found,
    expected: Math.round((checked * budget.failed) / budget.total),
  };
}

export function evidence(d, i, level = 1) {
  const r = d.frames[i];
  switch (d.source) {
    case "REBOOT":
      return { a: 100 * r.score, b: r.joint, flag: gripCue(d.frames, i) };
    case "ARMBench":
      return {
        a: r.change[0],
        b: r.change[1],
        flag:
          r.change[0] === null
            ? "reference"
            : r.tracks[0].length < 3 || r.tracks[1].length < 3
              ? "few"
              : "flow",
      };
    case "HSR":
      return { a: r.motion, b: r.expected, flag: reviewSignal(d, i, level) };
    case "Stow":
      return { a: null, b: null, flag: "still" };
    case "Vulcan":
      return { a: null, b: null, flag: "still" };
    default:
      throw Error("Unsupported signal");
  }
}

export function phaseAt(d, i, chapters) {
  const f = d.frames[i].f;
  return f >= chapters[2].start ? 2 : f >= chapters[1].start ? 1 : 0;
}

// Bound memory while seeking across cameras and hundreds of frames.
async function photo(bytes) {
  if (!bytes.length) return null;
  const blob = new Blob([bytes], { type: "image/webp" });
  if (globalThis.createImageBitmap) {
    try {
      return await createImageBitmap(blob);
    } catch {}
  }
  const img = new Image(),
    url = URL.createObjectURL(blob);
  try {
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export class Playback {
  constructor(data) {
    this.data = data;
    this.cache = new Map();
    this.alive = true;
    this.displayed = -1;
  }
  async frame(index) {
    if (!this.alive) throw Error("Closed");
    const cache = this.cache;
    if (cache.has(index)) return cache.get(index);
    const row = this.data.frames[index];
    const task = Promise.all([
      photo(row.chunks[0]),
      photo(row.chunks[1]),
      values(row.chunks[2], this.data.shape[2] * this.data.shape[3]),
    ]).then(([rgb, overview, grid]) => {
      if (!this.alive) {
        rgb.close?.();
        overview?.close?.();
        return null;
      }
      return {
        rgb,
        overview,
        grid,
        row,
        index,
        coverage: grid ? percentValid(grid, row.available) : null,
      };
    });
    cache.set(index, task);
    if (cache.size > 15) {
      const old = [...cache.keys()]
        .filter((k) => k !== this.displayed && k !== index)
        .sort((a, b) => Math.abs(b - index) - Math.abs(a - index))[0];
      this.drop(old);
    }
    try {
      return await task;
    } catch (e) {
      cache.delete(index);
      throw e;
    }
  }
  drop(index) {
    this.cache.get(index)?.then(
      (v) => {
        v?.rgb.close?.();
        v?.overview?.close?.();
      },
      () => {},
    );
    this.cache.delete(index);
  }
  close() {
    this.alive = false;
    for (const k of this.cache.keys()) this.drop(k);
  }
}

// Coordinates refer to depth cells in one image, never to a tracked object.
export function cellAt(x, y, w, h) {
  if (!(x >= 0 && x < 640 && y >= 0 && y < 480 && w > 0 && h > 0)) return -1;
  return Math.floor(y * h / 480) * w + Math.floor(x * w / 640);
}

export function initialCell(query, key, w, h) {
  const parts = query?.split(".");
  if (parts?.length !== 3 || parts[0] !== key ||
      !parts.slice(1).every((v) => /^\d+$/.test(v))) return -1;
  const x = Number(parts[1]), y = Number(parts[2]);
  return x < w && y < h ? y * w + x : -1;
}

export function moveCell(index, key, w, h) {
  if (index < 0) return Math.floor(h / 2) * w + Math.floor(w / 2);
  const x = index % w, y = Math.floor(index / w);
  const dx = Number(key === "ArrowRight") - Number(key === "ArrowLeft");
  const dy = Number(key === "ArrowDown") - Number(key === "ArrowUp");
  return clamp(y + dy, 0, h - 1) * w + clamp(x + dx, 0, w - 1);
}
