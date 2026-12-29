import test from "node:test";
import assert from "node:assert/strict";
import { readPick } from "./industry-pick.mjs";

const pink = [229, 27, 130, 255];
const paper = [245, 244, 238, 255];
function frame(width = 480, height = width * 0.6) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) data.set(paper, i);
  return { width, height, data };
}

function paint(image, { x, y, w, h }, color = pink) {
  const { width, height, data } = image;
  for (let v = Math.max(y, 0); v < Math.min(y + h, height); v++)
    for (let u = Math.max(x, 0); u < Math.min(x + w, width); u++)
      data.set(color, 4 * (v * width + u));
}

function scene(n, width = 480, dx = 0, dy = 0) {
  const image = frame(width), scale = width / 2.12;
  const marks = Array.from({ length: n }, (_, i) => {
    const x = width / 2 - 0.24 * scale + dx;
    const y = image.height / 2 + (i - (n - 1) / 2) * 0.32 * scale + dy;
    const left = Math.round(x - 0.09 * scale), top = Math.round(y - 0.039 * scale);
    return { x: left, y: top, w: Math.round(x + 0.09 * scale) - left,
      h: Math.round(y + 0.039 * scale) - top };
  });
  for (const mark of marks) paint(image, mark);
  return { image, marks };
}

const reject = (image) => assert.deepEqual(readPick(image), { status: "unknown", marks: [] });

test("pixel bounds follow translated marks and resolution, without mutating input", () => {
  for (const width of [240, 265, 320, 325, 480, 640, 960]) {
    for (const n of [1, 2]) {
      for (const [dx, dy] of [[0, 0], [57, -12], [-33, 14]]) {
        const { image, marks } = scene(n, width, dx, dy);
        const before = image.data.slice();
        const result = { status: n === 1 ? "single" : "double", marks };
        assert.deepEqual(readPick(image), result);
        assert.deepEqual(readPick(image), result);
        assert.deepEqual(image.data, before);
      }
    }
  }
});

test("missing, malformed, undersampled and ambiguous frames", () => {
  for (const image of [null, {}, frame(), frame(80), scene(3).image,
    { ...frame(), width: 479 }, { ...frame(), data: [] }]) reject(image);
});

test("small color variation and isolated specks versus dense clutter", () => {
  const { image, marks } = scene(1);
  paint(image, marks[0], [222, 32, 133, 255]);
  paint(image, { x: 9, y: 7, w: 1, h: 1 });
  assert.deepEqual(readPick(image), { status: "single", marks });
  for (let x = 20; x < 200; x += 4) paint(image, { x, y: 9, w: 1, h: 1 });
  reject(image);
});

test("reject edge clipping, wrong scale, near-color remnants and irregular shapes", () => {
  for (const x of [-5, 0, 439, 450]) {
    const image = frame();
    paint(image, { x, y: 100, w: 41, h: 18 });
    reject(image);
  }
  for (const [w, h] of [[20, 9], [60, 26], [18, 41], [41, 11], [5, 4]]) {
    const { image } = scene(1);
    paint(image, { x: 6, y: 8, w, h });
    reject(image);
  }
  for (const color of [[198, 26, 122, 255], [229, 27, 130, 128]]) {
    const { image, marks } = scene(2);
    paint(image, marks[1], color);
    reject(image);
  }
  for (const w of [1, 12, 34]) {
    const { image, marks: [a] } = scene(2);
    paint(image, { x: a.x + 4, y: a.y, w, h: a.h }, paper);
    reject(image);
  }
});

test("pair consistency rejects horizontal drift, wrong pitch and unequal labels", () => {
  for (const patch of [{ x: 107 }, { y: 160 }, { w: 39 }, { h: 17 }]) {
    const image = frame();
    paint(image, { x: 100, y: 50, w: 41, h: 18 });
    paint(image, { x: 100, y: 122, w: 41, h: 18, ...patch });
    if (patch.h === 17) paint(image, { x: 100, y: 50, w: 41, h: 19 });
    reject(image);
  }
});

test("complete occlusion is indistinguishable from one visible mark", () => {
  const { image, marks: [first, second] } = scene(2);
  paint(image, second, paper);
  assert.deepEqual(readPick(image), { status: "single", marks: [first] });
});


test("edge rounding preserves nominal counts across camera widths", () => {
  for (let width = 200; width <= 1000; width += 5) {
    for (const count of [1, 2]) {
      const { image, marks } = scene(count, width);
      assert.deepEqual(readPick(image).marks, marks, "width " + width);
    }
  }
});
