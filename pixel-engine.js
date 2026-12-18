// Use the public stills only. No picker, canvas fingerprint or client ID.
// Each variant is a fresh, full-size draw. Never hash private pixels.
const C = window.PlumeCore;
const check = C.check;
export const scenes = ["hall", "site", "slab", "forward"];

export async function readPair(book, key, signal) {
  check(scenes.includes(key));
  const { url, w, h } = book.scenes[key];
  check(
    w * h <= 960 * 540 &&
      w / h === 16 / 9 &&
      url === window.cameraClips.find((c) => c.key === key).poster,
  );
  const raw = await C.fetchBytes(url, book.pins[url], undefined, signal);
  const src = URL.createObjectURL(new Blob([raw], { type: "image/jpeg" }));
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    check(img.naturalWidth === w && img.naturalHeight === h);
    function read(hint) {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = hint
        ? canvas.getContext("2d", { willReadFrequently: true })
        : canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h);
      canvas.width = canvas.height = 1;
      return pixels;
    }
    if (signal.aborted) throw Error("Stopped");
    const left = read(false),
      right = read(true);
    return { w, h, left, right, ...compare(left, right) };
  } finally {
    URL.revokeObjectURL(src);
  }
}

export function compare(a, b) {
  check(
    a.width === b.width &&
      a.height === b.height &&
      a.data.length === a.width * a.height * 4 &&
      b.data.length === a.data.length,
  );
  const mark = new ImageData(a.width, a.height);
  const palette = [
    [9, 24, 42],
    [61, 216, 192],
    [255, 186, 97],
  ];
  let peak = 0,
    changed = 0,
    strong = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    check(a.data[i + 3] === 255 && b.data[i + 3] === 255);
    const d = Math.max(
      Math.abs(a.data[i] - b.data[i]),
      Math.abs(a.data[i + 1] - b.data[i + 1]),
      Math.abs(a.data[i + 2] - b.data[i + 2]),
    );
    changed += Number(d > 0);
    strong += Number(d > 1);
    peak = Math.max(d, peak);
    const color = palette[Math.min(d, 2)];
    mark.data[i] = color[0];
    mark.data[i + 1] = color[1];
    mark.data[i + 2] = color[2];
    mark.data[i + 3] = 255;
  }
  return { mark, peak, changed, strong };
}

// Serialize A and B through one already-initialized worker. This prevents
// accidental model or backend changes between the two requests.
export async function infer(pair, key, engine, progress, signal) {
  check(TorsoCore.keys.includes(key) && ["wasm", "webgpu"].includes(engine));
  const worker = new Worker("torso-worker.js");
  let seq = 0,
    active = null,
    timer;
  function finish() {
    clearTimeout(timer);
    worker.terminate();
    signal.removeEventListener("abort", finish);
    active?.reject(Error("Stopped"));
    active = null;
  }
  signal.addEventListener("abort", finish, { once: true });
  function failed() {
    active?.reject(Error("Unavailable"));
  }
  worker.onerror = failed;
  worker.onmessageerror = failed;
  worker.onmessage = ({ data }) => {
    if (!active || data.serial !== seq || data.type === "error")
      return failed();
    if (data.type === "progress") {
      progress(data.stage, data.percent);
      return;
    }
    clearTimeout(timer);
    const ok = active.resolve;
    active = null;
    ok(data);
  };
  function send(fields, transfer = []) {
    return new Promise((resolve, reject) => {
      check(!active && !signal.aborted);
      active = { resolve, reject };
      timer = setTimeout(failed, 180000);
      worker.postMessage({ ...fields, serial: ++seq }, transfer);
    });
  }
  try {
    const init = await send({ type: "init", keys: [key], engine });
    check(
      init.type === "ready" && init.keys.length === 1 && init.keys[0] === key,
    );
    const overlays = [],
      sets = [];
    for (const side of ["left", "right"]) {
      progress(side);
      const pixels = new Uint8ClampedArray(pair[side].data);
      const response = await send(
        {
          type: "frame",
          image: { w: pair.w, h: pair.h, pixels },
          inspect: false,
          zoom: 1,
          cx: 0.5,
          cy: 0.5,
        },
        [pixels.buffer],
      );
      check(
        response.type === "result" &&
          response.results.length === 1 &&
          response.calls === 1 &&
          response.results[0].key === key,
      );
      const layer = document.createElement("canvas");
      layer.width = 1920;
      layer.height = 1080;
      const count = TorsoDraw.marks(layer, response.results[0], response.view);
      sets.push(response.results[0].boxes);
      overlays.push({
        layer,
        count: count.strong,
        weak: count.boxes - count.strong,
      });
    }
    return { overlays, backend: init.backend, review: unmatched(...sets) };
  } finally {
    finish();
  }
}

// A visual aid for two reads of one still. Boxes identify regions in this
// comparison only. This pairing has no temporal or ground-truth semantics.
export function unmatched(left, right) {
  const sides = [left.filter((x) => x.strong), right.filter((x) => x.strong)];
  const candidates = [];
  for (const [i, a] of sides[0].entries())
    for (const [j, b] of sides[1].entries()) {
      const iou = CameraGeometry.intersects(a, b);
      if (iou >= 0.5) candidates.push({ i, j, iou });
    }
  const used = [new Set(), new Set()];
  candidates.sort((a, b) => b.iou - a.iou || a.i - b.i || a.j - b.j);
  for (const { i, j } of candidates) {
    if (used[0].has(i) || used[1].has(j)) continue;
    used[0].add(i);
    used[1].add(j);
  }
  const items = [];
  for (const [side, rows] of sides.entries()) {
    for (const [i, { x, y, r, d }] of rows.entries()) {
      if (!used[side].has(i))
        items.push({ x, y, r, d, side, prediction: rows[i] });
    }
  }
  return items.sort((a, b) => a.x - b.x || a.side - b.side || a.y - b.y);
}

export function detail(canvas, image, layer, box, side) {
  const c = canvas.getContext("2d");
  const limit = (x, top) => Math.max(0, Math.min(x, top));
  const ratio = canvas.width / canvas.height;
  const h = Math.min(
      image.height,
      image.width / ratio,
      Math.max(66, (box.d - box.y) * 1.5, ((box.r - box.x) * 1.55) / ratio),
    ),
    w = h * ratio;
  const left = limit((box.x + box.r - w) / 2, image.width - w);
  const top = limit((box.y + box.d - h) / 2, image.height - h);
  c.save();
  c.drawImage(image, left, top, w, h, 0, 0, canvas.width, canvas.height);
  c.fillStyle = "rgba(3,16,36,.21)";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.globalAlpha = 0.3;
  const f = layer.width / image.width;
  c.drawImage(
    layer,
    left * f,
    top * f,
    w * f,
    h * f,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  c.globalAlpha = 1;
  if (box.side === side) {
    const emphasize = document.createElement("canvas");
    emphasize.width = canvas.width;
    emphasize.height = canvas.height;
    TorsoDraw.marks(emphasize, { boxes: [box.prediction] }, [left, top, w, h]);
    c.drawImage(emphasize, 0, 0);
    emphasize.width = emphasize.height = 1;
    const scale = canvas.width / w;
    const x = (box.x - left) * scale - 6,
      y = (box.y - top) * scale - 6;
    const bw = (box.r - box.x) * scale + 12,
      bh = (box.d - box.y) * scale + 12;
    c.lineWidth = 8;
    c.strokeStyle = "#151239";
    c.strokeRect(x, y, bw, bh);
    c.lineWidth = 5;
    c.strokeStyle = "#ffde87";
    c.strokeRect(x, y, bw, bh);
  }
  c.restore();
}
