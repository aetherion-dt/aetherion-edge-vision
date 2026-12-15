// Pure unit fixtures. No camera, media files or network.
const assert = require("node:assert/strict");
const clock = require("../frame-clock.js");
const video = { currentTime: 1.5, ended: false, paused: false, seeking: false };
const channel = { rev: 3, segment: 5, error: false, v: video };
const task = { c: channel, rev: 3, segment: 5, sec: 1.3 };
assert(clock.current(task));
for (const field of ["rev", "segment"]) {
  assert(!clock.current({ ...task, [field]: 0 }));
}
for (const field of ["ended", "paused", "seeking"]) {
  assert(
    !clock.current({
      ...task,
      c: { ...channel, v: { ...video, [field]: true } },
    }),
  );
}
assert(!clock.current({ ...task, c: { ...channel, error: true } }));
assert(!clock.current({ ...task, sec: 1.6 }));

const draws = [];
let closed = 0;
class Frame {
  constructor(v) {
    assert.equal(v, video);
    this.timestamp = 1350000;
  }
  close() {
    closed++;
  }
}
const draw = (item) => draws.push(item);
assert.equal(clock.capture(video, draw, true, Frame), 1350000);
assert(draws.pop() instanceof Frame);
assert.equal(closed, 1);
const broken = class {
  constructor() {
    throw Error("test");
  }
};
const invalid = class extends Frame {
  constructor(v) {
    super(v);
    this.timestamp = NaN;
  }
};
for (const [enabled, Api] of [
  [true, broken],
  [true, null],
  [false, Frame],
  [true, invalid],
]) {
  assert.equal(clock.capture(video, draw, enabled, Api), null);
  assert.equal(draws.pop(), video);
}
assert.equal(closed, 2);
assert.equal(
  clock.capture(
    video,
    (frame) => {
      if (frame instanceof Frame) throw Error("unsupported surface");
      draw(frame);
    },
    true,
    Frame,
  ),
  null,
);
assert.equal(draws.pop(), video);
assert.equal(closed, 3);
const row = {
  media: 1.25,
  frameUS: 1350000,
  captured: 0.5,
  completed: 50.5,
  shown: 57.5,
};
assert.deepEqual(clock.points(row), {
  delta: 100,
  toWorker: 50,
  toDom: 7,
  total: 57,
});
assert.equal(clock.points({ ...row, frameUS: null }).delta, null);
assert.equal(clock.points({ ...row, frameUS: 0 }).delta, -1250);
assert.equal(clock.points({ ...row, completed: 58 }).toDom, -0.5);
console.log(
  "Frame ownership, exact PTS, fallback, clearing and stale-job guards passed",
);
