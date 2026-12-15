// Decisions use per-channel clocks and durations only. No frames or tracks are queued.
const Cadence = (() => {
  const continuity = 0.55,
    screenMS = 3500;
  const policies = ["round", "pose", "deadline"];
  const policy = (name) => (policies.includes(name) ? name : "round");
  const quantile = (numbers, p) =>
    numbers.length
      ? numbers.slice().sort((a, b) => a - b)[Math.ceil(numbers.length * p) - 1]
      : null;

  function scheduler() {
    let next = 0,
      nextPose = 0,
      nextOther = 0,
      preferPose = true;
    // Keep independent cursors when some inputs are paused, missing or replaced.
    function rotate(rows, from) {
      return rows.find((r) => r.i >= from) || rows[0];
    }
    function pick(slots, name, now) {
      const active = slots.filter((r) => r.ready);
      if (!active.length) return null;
      const poses = active.filter((r) => r.pose),
        rest = active.filter((r) => !r.pose);
      const choice = (slot, pressure = false) => ({ i: slot.i, pressure });
      if (name === "pose" && poses.length && rest.length) {
        const r = preferPose
          ? rotate(poses, nextPose)
          : rotate(rest, nextOther);
        if (preferPose) nextPose = r.i + 1;
        else nextOther = r.i + 1;
        preferPose = !preferPose;
        return choice(r);
      }
      if (name !== "deadline") {
        const r = rotate(active, next);
        next = r.i + 1;
        return choice(r);
      }
      // Use elapsed time for service estimates. A slow-motion input has more
      // wall time between media samples. Leave 85 ms under the fixed 550 ms cap.
      const cost = (r) => r.cost || 160;
      const budget = (r) => (r.pose ? 465 / r.rate : 1300);
      const age = (r) => now - r.last;
      const due = (r) => budget(r) - age(r);
      const oldest = (list) =>
        list.reduce((a, b) => (a.last <= b.last ? a : b));
      const cycle = active.reduce((sum, r) => sum + cost(r), 0);
      const pressure = active.some((r) => cycle > budget(r) || due(r) < 0);
      const cold = active.filter((r) => !r.last);
      if (cold.length) {
        const unseenPose = cold.find((r) => r.pose);
        if (unseenPose) return choice(unseenPose, pressure);
        const sinceOther = Math.max(...rest.map((r) => r.last));
        const waiting = poses.filter(
          (r) => cycle > budget(r) && r.last < sinceOther,
        );
        return choice(waiting.length ? oldest(waiting) : cold[0], pressure);
      }
      // A full round fits on fast hardware. Keep spare capacity evenly shared.
      const candidate = oldest(active);
      if (!poses.length || !rest.length) return choice(candidate, pressure);
      poses.sort((a, b) => due(a) - due(b) || a.i - b.i);
      const background = oldest(rest);
      // Two tight pose budgets cannot both be helped by letting background
      // deadlines bunch up. Space background starts one pose round apart.
      // A slower pose stream still competes with other non-urgent inputs.
      const urgent = poses.filter((r) => cycle > budget(r));
      if (urgent.length > 1) {
        const others = active.filter((r) => !urgent.includes(r));
        const previous = Math.max(...others.map((r) => r.last));
        const pending = urgent.filter((r) => r.last < previous);
        return choice(pending.length ? oldest(pending) : oldest(others), true);
      }
      // A bounded wait takes priority over further pose work on saturated devices.
      if (due(background) <= cost(poses[0])) return choice(background, true);
      if (candidate.pose)
        return choice(pressure ? poses[0] : candidate, pressure);
      // Can the oldest other feed fit before *all* scheduled pose starts?
      let delay = cost(background);
      for (const pose of poses) {
        if (delay >= due(pose)) return choice(poses[0], true);
        delay += cost(pose);
      }
      return choice(background, pressure);
    }
    return { pick };
  }
  function estimate(previous, elapsed) {
    const sample = Math.max(1, Math.min(2000, elapsed));
    return previous ? previous * 0.75 + sample * 0.25 : sample;
  }
  function classify(pose, enabled, loaded) {
    const people = pose?.people || [];
    const eligible = people.some((b) => b.state !== "hold");
    const held = people.some((b) => b.state === "hold") || !!pose?.lost.length;
    const valid = people.filter((b) => Number.isFinite(b.tcn));
    const fresh = valid.some((b) => b.fresh === true);
    const reused = valid.some((b) => !b.fresh);
    // At most one new score-bearing update per channel, regardless of crowd size.
    const kind = !pose
      ? "other"
      : !enabled
        ? "disabled"
        : !loaded
          ? "loading"
          : fresh
            ? "new"
            : reused
              ? "reused"
              : pose.sparse
                ? "sparse"
                : !eligible
                  ? held
                    ? "occluded"
                    : "empty"
                  : "building";
    return { kind, eligible, held, sparse: !!pose?.sparse, fresh, reused };
  }
  function counters() {
    const rows = [];
    let previous = null,
      loops = 0;
    function add(row) {
      if (row.loop) {
        loops++;
        previous = null;
      }
      const gap =
        previous !== null && row.media > previous
          ? (row.media - previous) * 1000
          : null;
      previous = row.media;
      rows.push({
        gap,
        kind: row.kind,
        eligible: row.eligible,
        latency: row.shown - row.captured,
      });
      if (rows.length > 60) rows.shift();
    }
    function read() {
      const gaps = rows.map((r) => r.gap).filter(Number.isFinite);
      const n = rows.length;
      const eligible = rows.filter((r) => r.eligible).length;
      const fresh = rows.filter((r) => r.kind === "new").length;
      const reused = rows.filter((r) => r.kind === "reused").length;
      const p95 = quantile(gaps, 0.95);
      return {
        n,
        loops,
        eligible,
        fresh,
        reused,
        gapP95: p95 === null ? null : Math.round(p95),
        domP95: n
          ? Math.round(
              quantile(
                rows.map((r) => r.latency),
                0.95,
              ),
            )
          : null,
      };
    }
    function pattern() {
      return rows.map((r) =>
        r.kind === "new" ? 2 : r.kind === "reused" ? 1 : 0,
      );
    }
    return { add, read, pattern };
  }
  return {
    scheduler,
    policy,
    continuity,
    screenMS,
    estimate,
    classify,
    counters,
    quantile,
  };
})();
if (typeof module !== "undefined") module.exports = Cadence;
