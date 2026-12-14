// Replay and navigation never need the inference library. Fetch it only on
// an explicit run, with the same pinned digest used by the offline cache.
let runtimeRequest;
function loadVisionRuntime() {
  if (globalThis.ort?.InferenceSession) return Promise.resolve(globalThis.ort);
  if (runtimeRequest) return runtimeRequest;
  const url =
    "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.min.js";
  runtimeRequest = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.crossOrigin = "anonymous";
    script.referrerPolicy = "no-referrer";
    script.integrity = "sha256-kk5Pzf32mszP89Ak1uGtP0HKhY0n/E3Vn8SSfdkz59s=";
    script.src = url;
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      runtimeRequest = undefined;
      reject(
        Error(
          {
            ko: "실행 파일을 불러오지 못했습니다. 연결을 확인하고 다시 실행하세요.",
            ja: "実行ファイルを読み込めません。接続を確認して再試行してください。",
          }[document.documentElement.lang] ||
            "Could not load the runtime. Check the connection and try again.",
        ),
      );
    };
    const timer = setTimeout(fail, 30000);
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timer);
      if (!globalThis.ort?.InferenceSession) return fail();
      resolve(globalThis.ort);
    };
    document.head.append(script);
  });
  return runtimeRequest;
}
const names = {
  smoke: { 1: "SMOKE" },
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
    let k = key === "smoke" ? 5 : 4;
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
  let url, hash;
  if (key === "rtv4") {
    const study = await (
      await fetch("outputs/detector-trial.json", { signal })
    ).json();
    hash = study.weights[1];
    url = "./weights/rtv4-s.onnx";
  } else {
    const manifest = await (
      await fetch("browser-models.json", { signal })
    ).json();
    const [path, digest] = manifest[key];
    url = "https://huggingface.co/" + path;
    hash = digest;
  }
  const res = await fetch(url, { signal });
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

function decodeDFine({ logits, pred_boxes }, w, h, cutoff = 0.35) {
  const rects = pred_boxes.data,
    boxes = [],
    scores = logits.data;
  for (let i = 0; i < logits.dims[1]; i++) {
    const offset = i * logits.dims[2],
      logit = scores[offset + (logits.dims[2] === 91 ? 1 : 0)],
      p = 1 / (1 + Math.exp(-logit));
    if (
      p < cutoff ||
      scores.subarray(offset, offset + logits.dims[2]).some((v) => v > logit)
    )
      continue;
    const [cx, cy, width, height] = rects.subarray(i * 4, i * 4 + 4);
    const norm = (x) => Math.max(0, Math.min(1, x));
    boxes.push({
      x: w * norm(cx - width / 2),
      y: h * norm(cy - height / 2),
      r: w * norm(cx + width / 2),
      d: h * norm(cy + height / 2),
      label: "PERSON",
      p,
    });
  }
  return boxes.sort((a, b) => b.p - a.p);
}
