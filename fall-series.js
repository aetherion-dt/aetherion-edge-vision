function fallSeries(rows, persistence = 8) {
  const history = [];
  return rows.map(([t, p]) => {
    const valid = [0, 1, 6, 7].every((i) => p[i]?.[2] >= 0.35);
    const mid = (i, k) => (p[i][k] + p[i + 1][k]) / 2;
    const hip = valid ? mid(6, 1) : 0;
    const angle = valid
      ? Math.atan2(
          (Math.abs(mid(0, 0) - mid(6, 0)) * 16) / 9,
          Math.abs(mid(0, 1) - hip),
        )
      : 0;
    history.push({ t, hip, angle, valid });
    while (history[0].t < t - 1.5) history.shift();
    const horizontal =
      history.length >= persistence &&
      history.slice(-persistence).every((f) => f.valid && f.angle > 1.05);
    const drop = history.some(
      (f) => f.valid && f.angle < 0.55 && hip - f.hip > 0.1,
    );
    return [t, horizontal && drop ? [p] : [], p, valid];
  });
}
if (typeof module !== "undefined") module.exports = { fallSeries };
