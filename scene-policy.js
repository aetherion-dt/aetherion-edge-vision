// 960 x 540. One optional 540px crop. Probe alternately if no weak seed is visible.
function chooseStrip(boxes, step) {
  const weak = boxes
    .filter((b) => b.p >= 0.1 && b.p < 0.55 && b.r - b.x < 160)
    .sort((a, b) => b.p - a.p)[0];
  if (weak) return (weak.x + weak.r) / 2 < 480 ? "left" : "right";
  return step % 3 === 0 ? (step % 6 === 0 ? "left" : "right") : null;
}
function combineBoxes(full, extra) {
  const kept = full.filter((b) => b.p >= 0.35);
  for (const b of extra) {
    if (
      b.p >= 0.35 &&
      !kept.some((c) => c.label === b.label && affinity(c, b) > 0.5)
    )
      kept.push({ ...b, extra: true });
  }
  return kept;
}
// Require the same class in overlapping regions on two of three recent samples.
function createEvidence() {
  let past = [];
  return (boxes, t) => {
    if (t <= past.at(-1)?.t) past = [];
    past = past.filter((a) => t - a.t <= 2).slice(-2);
    const confirmed = boxes.filter((b) =>
      past.some((row) =>
        row.boxes.some((c) => c.label === b.label && affinity(b, c) >= 0.15),
      ),
    );
    past.push({ t, boxes });
    return confirmed;
  };
}
// A sudden drop followed by a lost track needs review, never automatic confirmation.
function createPoseReview(recover = false) {
  const track = createTracker(true, true, recover);
  let previous = new Map(),
    last = -1;
  return (raw, t) => {
    const sparse = last >= 0 && (t <= last || t - last > 0.55);
    if (sparse) previous.clear();
    last = t;
    const people = track(raw, t, 540),
      next = new Map(),
      lost = [];
    for (const b of people) {
      const old = previous.get(b.id);
      const history = (old?.history || []).filter((a) => t - a.t <= 0.8);
      const drop =
        b.state === "observe" &&
        b.r - b.x > b.d - b.y &&
        history.some(
          (a) =>
            a.h > 1.45 * a.w &&
            b.y - a.y > 0.32 * a.h &&
            Math.abs(b.d - a.d) < 0.32 * a.h,
        );
      if (b.state === "hold") history.length = 0;
      else history.push({ t, h: b.d - b.y, w: b.r - b.x, y: b.y, d: b.d });
      next.set(b.id, { history, drop, b });
    }
    for (const [id, old] of previous)
      if (
        old.drop &&
        !next.has(id) &&
        !people.some((b) => affinity(b, old.b) > 0.1)
      )
        lost.push({ ...old.b, state: "lost" });
    previous = next;
    return { people, lost, sparse };
  };
}
