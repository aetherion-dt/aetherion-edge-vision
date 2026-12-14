// Per-track causal dilated convolutions. Retain hidden activations, no images.
function gapStream(head) {
  const buffers = head.layers.map(() => []);
  let last = null;
  return (points, t) => {
    const valid = (p) => p && p[2] >= 0.3 && p[1] < 1;
    const ok = !!points && [0, 1, 6, 7].every((i) => valid(points[i]));
    const dt = last === null ? 0 : Math.min(2, t - last);
    let x = new Float32Array(38);
    if (ok) {
      last = t;
      const hip = [0, 1].map((j) => (points[6][j] + points[7][j]) / 2);
      points.forEach((p, i) => {
        if (valid(p))
          x.set([((p[0] - hip[0]) * 16) / 9, p[1] - hip[1], p[2]], i * 3);
      });
      x[37] = 1;
    }
    x[36] = dt;
    head.layers.forEach(({ d, shape: [out, n, k], w, b }, i) => {
      const h = buffers[i];
      h.push(x);
      if (h.length > 1 + d * (k - 1)) h.shift();
      const y = new Float32Array(out);
      for (let j = 0; j < out; j++) {
        let z = b[j];
        for (let l = 0; l < k; l++) {
          const input = h[h.length - 1 - d * (k - 1 - l)];
          if (input)
            for (let c = 0; c < n; c++) z += input[c] * w[(j * n + c) * k + l];
        }
        y[j] = out === 1 ? z : Math.max(0, z);
      }
      x = y;
    });
    return ok ? x[0] : null;
  };
}
function gapTracks(head) {
  const tracks = new Map();
  return (people, t) => {
    for (const [id, a] of tracks)
      if (t <= a.t || t - a.t > 0.55) tracks.delete(id);
    for (const b of people) {
      const a = tracks.get(b.id) || { run: gapStream(head), n: 0 };
      // Cap sampling at about 5 Hz in media time even on fast accelerators.
      if (b.state !== "hold" && t - a.t < 0.1999) {
        if (a.n >= 3) b.tcn = a.score;
        continue;
      }
      if (b.state === "hold") {
        tracks.delete(b.id);
        continue;
      }
      const z = a.run(
        b.points.slice(5).map(([x, y, p]) => [x / 960, y / 540, p]),
        t,
      );
      a.n = z === null ? 0 : a.n + 1;
      a.t = t;
      tracks.set(b.id, a);
      if (a.n >= 3) {
        b.fresh = true;
        b.tcn = a.score = 1 / (1 + Math.exp(-z));
      }
    }
  };
}
if (typeof module !== "undefined") module.exports = { gapStream, gapTracks };
