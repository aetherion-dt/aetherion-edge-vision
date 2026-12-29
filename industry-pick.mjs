// Calibrated side view, square pixels, full horizontal field of view.
// Counts visible label marks only. A fully hidden second mark and an absent
// second mark can produce identical pixels. This is not a grasp interlock.
const FIELD = 2.12;
const LABEL_WIDTH = 0.18;
const LABEL_HEIGHT = 0.078;
const PITCH = 0.32;

function unknown() {
  return { status: "unknown", marks: [] };
}

// Four-connected components. Mark each pixel as visited when enqueuing it
// so even a solid frame fits in the scratch buffer.
function component(mask, queue, start, width) {
  let left = width, right = 0, top = mask.length, bottom = 0;
  let count = 0;
  function add(i) {
    if (mask[i]) {
      mask[i] = 0;
      queue[count++] = i;
    }
  }
  add(start);
  for (let k = 0; k < count; k++) {
    const i = queue[k];
    const x = i % width, y = Math.floor(i / width);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
    if (x > 0) add(i - 1);
    if (x + 1 < width) add(i + 1);
    if (i >= width) add(i - width);
    if (i + width < mask.length) add(i + width);
  }
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1, count };
}

/**
 * Read opaque #e51b82 marks in an RGBA snapshot. Bounds are integer pixel
 * coordinates from the top left, ordered top to bottom. No camera position
 * prior is used. Unknown results have no actionable bounds.
 */
export function readPick(image) {
  const { width, height, data } = image ?? {};
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width <= 0 || height <= 0 || !(data instanceof Uint8ClampedArray) ||
      data.length !== width * height * 4) return unknown();

  const scale = width / FIELD;
  const expectedW = LABEL_WIDTH * scale, expectedH = LABEL_HEIGHT * scale;
  const area = expectedW * expectedH;
  if (expectedH < 6 || height < expectedH + 2) return unknown();

  // Rounding opposite edges can add a pixel in width while taking one
  // from height. Keep this uncertainty separate from nominal aspect error.
  const aspectTolerance = Math.max(0.08, (1 + 1 / expectedW) / (1 - 1 / expectedH) - 1);
  const mask = new Uint8Array(width * height);
  let strong = 0, uncertain = 0;
  for (let i = 0, j = 0; i < mask.length; i++, j += 4) {
    if (data[j + 3] < 64) continue;
    const dr = data[j] - 229, dg = data[j + 1] - 27, db = data[j + 2] - 130;
    const distance = dr * dr + dg * dg + db * db;
    if (distance <= 24 ** 2 && data[j + 3] >= 245) {
      mask[i] = 1;
      strong++;
    } else if (distance <= 52 ** 2) {
      uncertain++;
    }
  }
  // A few blended edge pixels are plausible. A faint extra patch is not.
  if (strong < area * 0.7 || strong > area * 2.6 ||
      uncertain > Math.max(0.1 * area, expectedW + expectedH)) return unknown();

  const queue = new Uint32Array(strong);
  const marks = [];
  let noise = 0;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const { x, y, w, h, count } = component(mask, queue, i, width);
    if (count <= Math.max(1, area * 0.003)) {
      noise += count;
      if (noise > Math.max(2, area * 0.01)) return unknown();
      continue;
    }
    // Allow raster rounding but reject clipped, fragmented or hollow labels.
    if (marks.length === 2 || !x || !y || x + w === width || y + h === height ||
        Math.abs(w - expectedW) > Math.max(1.25, expectedW * 0.05) ||
        Math.abs(h - expectedH) > Math.max(1.25, expectedH * 0.05) ||
        Math.abs(w / h / (LABEL_WIDTH / LABEL_HEIGHT) - 1) > aspectTolerance ||
        count < w * h * 0.99) return unknown();
    marks.push({ x, y, w, h });
  }
  if (!marks.length) return unknown();
  if (marks.length === 2) {
    const [a, b] = marks;
    const offset = b.x - a.x + (b.w - a.w) / 2;
    const pitch = b.y - a.y + (b.h - a.h) / 2;
    if (Math.abs(a.w - b.w) > Math.max(1, expectedW * 0.04) ||
        Math.abs(a.h - b.h) > Math.max(1, expectedH * 0.04) ||
        Math.abs(offset) > Math.max(1, expectedW * 0.08) ||
        Math.abs(pitch - PITCH * scale) > Math.max(1.5, PITCH * scale * 0.05))
      return unknown();
  }
  return { status: marks.length === 1 ? "single" : "double", marks };
}
