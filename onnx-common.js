const names = {
  multi: { 0: "PERSON" },
  person: { 0: "PERSON" },
  newperson: { 0: "PERSON" },
  newcar: { 2: "CAR", 3: "MOTO", 5: "BUS", 7: "TRUCK" },
  newppe: { 0: "HELMET", 1: "NO HELMET" },
  vehicle: { 2: "CAR", 3: "MOTO", 5: "BUS", 7: "TRUCK" },
  ppe: { 0: "HELMET", 2: "NO HELMET" },
  fire: { 0: "FLAME" },
  fall: { 0: "PERSON" },
};
function overlap(a, c) {
  const inter =
    Math.max(0, Math.min(a.r, c.r) - Math.max(a.x, c.x)) *
    Math.max(0, Math.min(a.d, c.d) - Math.max(a.y, c.y));
  return inter / (a.area + c.area - inter);
}
function decode({ data, dims }, key, x, y, s, cutoff = 0.35) {
  const [, channels, n] = dims,
    boxes = [];
  for (let i = 0; i < n; i++) {
    const v = (k) => data[k * n + i];
    let k = 4;
    if (key !== "fall" && key !== "multi")
      for (let j = 5; j < channels; j++) if (v(j) > v(k)) k = j;
    const label = names[key][k - 4];
    if (!label || v(k) < cutoff) continue;
    const X = (a) => (a - x) / s,
      Y = (a) => (a - y) / s;
    boxes.push({
      label,
      p: v(k),
      x: X(v(0) - v(2) / 2),
      y: Y(v(1) - v(3) / 2),
      r: X(v(0) + v(2) / 2),
      d: Y(v(1) + v(3) / 2),
      area: (v(2) * v(3)) / s / s,
      points:
        key === "fall" || key === "multi"
          ? Array.from({ length: 17 }, (_, j) => [
              X(v(5 + j * 3)),
              Y(v(6 + j * 3)),
              v(7 + j * 3),
            ])
          : null,
    });
  }
  const kept = [];
  for (const a of boxes.sort((a, c) => c.p - a.p))
    if (!kept.some((c) => a.label === c.label && overlap(a, c) > 0.5))
      kept.push(a);
  return kept;
}
async function modelBytes(key, signal) {
  key = { person: "vehicle", newperson: "newcar" }[key] || key;
  const [path, hash] = (
    await (await fetch("browser-models.json", { signal })).json()
  )[key];
  const res = await fetch("https://huggingface.co/" + path, { signal });
  if (!res.ok) throw Error("HTTP " + res.status);
  const bytes = await res.arrayBuffer();
  if (
    Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (v) => v.toString(16).padStart(2, "0"),
    ).join("") !== hash
  )
    throw Error("SHA-256 불일치");
  return new Uint8Array(bytes);
}
