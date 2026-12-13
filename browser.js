const el = (id) => document.getElementById(id),
  video = document.querySelector("video"),
  mode = el("mode"),
  screenCanvas = el("screen"),
  ctx = screenCanvas.getContext("2d"),
  state = el("state"),
  score = el("score"),
  stats = el("stats");
const buffer = document.createElement("canvas"),
  b = buffer.getContext("2d", { willReadFrequently: true });
buffer.width = buffer.height = 640;
const frame = document.createElement("canvas"),
  f = frame.getContext("2d");
const names = {
  vehicle: { 2: "CAR", 3: "MOTO", 5: "BUS", 7: "TRUCK" },
  ppe: { 0: "HELMET", 2: "NO HELMET" },
  fire: { 0: "FLAME" },
  fall: { 0: "PERSON" },
};
let generation = 0,
  url,
  historyFrames = [],
  session,
  queue = Promise.resolve(),
  controller;
function stop(clear = true) {
  generation++;
  controller?.abort();
  video.pause();
  video.srcObject?.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
  video.removeAttribute("src");
  video.load();
  if (url) URL.revokeObjectURL(url);
  url = null;
  historyFrames = [];
  const old = session;
  session = null;
  queue = queue.then(() => old?.release()).catch(console.error);
  if (clear) {
    ctx.clearRect(0, 0, screenCanvas.width, screenCanvas.height);
    score.textContent = "입력 소스를 선택하세요";
    stats.textContent = "— FPS · — ms";
    state.textContent = "대기 중";
  }
}
function overlap(a, c) {
  const inter =
    Math.max(0, Math.min(a.r, c.r) - Math.max(a.x, c.x)) *
    Math.max(0, Math.min(a.d, c.d) - Math.max(a.y, c.y));
  return inter / (a.area + c.area - inter);
}
function decode({ data, dims }, key, x, y, s) {
  const [, channels, n] = dims,
    boxes = [];
  for (let i = 0; i < n; i++) {
    const v = (k) => data[k * n + i];
    let k = 4;
    if (key !== "fall")
      for (let j = 5; j < channels; j++) if (v(j) > v(k)) k = j;
    const label = names[key][k - 4];
    if (!label || v(k) < 0.35) continue;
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
        key === "fall"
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
function posture(boxes, time, h) {
  const p = boxes[0]?.points;
  if (boxes.length !== 1 || [5, 6, 11, 12].some((i) => p[i][2] < 0.3)) {
    historyFrames = [];
    return "판정 보류 · 관절 또는 인원 확인";
  }
  const hip = (p[11][1] + p[12][1]) / 2;
  const dx = Math.abs(p[11][0] + p[12][0] - p[5][0] - p[6][0]) / 2,
    dy = hip - (p[5][1] + p[6][1]) / 2;
  if (time - historyFrames.at(-1)?.time > 0.55) historyFrames = [];
  historyFrames = historyFrames.filter((a) => time - a.time <= 1.5);
  const flat = dx > Math.abs(dy) && dx > 0.045 * h;
  historyFrames.push({ time, hip, up: dy > dx && dy > 0.08 * h, flat });
  const recent = historyFrames.filter((a) => time - a.time <= 0.55);
  if (
    recent.every((a) => a.flat) &&
    time - recent[0].time >= 0.2 &&
    historyFrames.some((a) => a.up && hip - a.hip > 0.1 * h)
  )
    return "쓰러짐 후보";
  return flat ? "수평 자세 · 관찰 중" : "자세 관찰 중";
}
async function infer(id, key, t) {
  const start = performance.now(),
    w = frame.width,
    h = frame.height,
    s = 640 / Math.max(w, h),
    x = Math.floor((640 - Math.round(w * s)) / 2),
    y = Math.floor((640 - Math.round(h * s)) / 2);
  f.drawImage(video, 0, 0, w, h);
  b.fillStyle = "#727272";
  b.fillRect(0, 0, 640, 640);
  b.drawImage(frame, x, y, Math.round(w * s), Math.round(h * s));
  const rgba = b.getImageData(0, 0, 640, 640).data,
    N = 640 * 640,
    rgb = new Float32Array(3 * N);
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 3; j++) rgb[j * N + i] = rgba[4 * i + j] / 255;
  const net = session,
    result = await net.run({
      [net.inputNames[0]]: new ort.Tensor("float32", rgb, [1, 3, 640, 640]),
    });
  if (id !== generation) return;
  const boxes = decode(result[net.outputNames[0]], key, x, y, s);
  ctx.drawImage(frame, 0, 0);
  const size = Math.max(12, Math.round(w / 60));
  ctx.lineWidth = size / 7;
  ctx.font = "bold " + size + "px monospace";
  for (const a of boxes) {
    ctx.strokeStyle = ctx.fillStyle =
      key === "fire" || key === "ppe" ? "#ffaa57" : "#50ffd0";
    ctx.strokeRect(a.x, a.y, a.r - a.x, a.d - a.y);
    if (a.points)
      for (const [i, j] of [
        [5, 6],
        [5, 7],
        [7, 9],
        [6, 8],
        [8, 10],
        [5, 11],
        [6, 12],
        [11, 12],
        [11, 13],
        [13, 15],
        [12, 14],
        [14, 16],
      ]) {
        const [u, v] = [a.points[i], a.points[j]];
        if (Math.min(u[2], v[2]) > 0.3) {
          ctx.beginPath();
          ctx.moveTo(u[0], u[1]);
          ctx.lineTo(v[0], v[1]);
          ctx.stroke();
        }
      }
    const label = a.label + " " + Math.round(a.p * 100) + "%",
      width = ctx.measureText(label).width + 8,
      left = Math.max(0, Math.min(w - width, a.x)),
      top = Math.max(size * 1.4, a.y);
    ctx.fillRect(left, top - size * 1.4, width, size * 1.4);
    ctx.fillStyle = "#07131d";
    ctx.fillText(label, left + 4, top - 4);
  }
  score.textContent =
    key === "fall"
      ? posture(boxes, t, h)
      : boxes.length
        ? "검출 " + boxes.length + "건 · " + boxes[0].label
        : "해당 후보 없음";
  const ms = performance.now() - start;
  stats.textContent =
    t.toFixed(2) +
    " s  ·  " +
    Math.round(ms) +
    " ms  ·  " +
    (1000 / ms).toFixed(1) +
    " FPS (처리)";
}
async function start(source) {
  stop();
  const id = generation,
    key = mode.value;
  controller = new AbortController();
  const signal = controller.signal;
  const fail = (e) => {
    if (id === generation) {
      stop();
      state.textContent = "실행 실패 · " + e.message;
    }
  };
  state.textContent = "모델 다운로드 및 SHA-256 검증 중…";
  try {
    if (source === "cam") {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      if (id !== generation) return stream.getTracks().forEach((t) => t.stop());
      video.srcObject = stream;
      stream.getVideoTracks()[0].onended = () => {
        if (id === generation) stop();
      };
    } else
      video.src =
        source === "sample"
          ? "media/" + el("example").value + ".mp4"
          : (url = URL.createObjectURL(source));
    video.onerror = () => fail(Error("영상 형식을 확인하세요"));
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
    if (id !== generation) return;
    queue = queue
      .then(async () => {
        if (id !== generation) return;
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.wasmPaths =
          "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
        const net = await ort.InferenceSession.create(new Uint8Array(bytes), {
          executionProviders: ["wasm"],
        });
        if (id !== generation) return net.release();
        session = net;
        await video.play();
        if (id !== generation) return;
        const scale = Math.min(
          1,
          1280 / Math.max(video.videoWidth, video.videoHeight),
        );
        frame.width = screenCanvas.width = Math.round(video.videoWidth * scale);
        frame.height = screenCanvas.height = Math.round(
          video.videoHeight * scale,
        );
        state.textContent = "● 실제 추론 중 · " + key.toUpperCase();
        let last = -1;
        function tick() {
          if (id !== generation) return;
          if (video.ended) {
            stop(false);
            state.textContent = "영상 종료 · 마지막 분석 화면";
            return;
          }
          if (video.readyState < 2 || video.currentTime === last)
            return requestAnimationFrame(tick);
          last = video.currentTime;
          queue = queue
            .then(() => infer(id, key, last))
            .then(() => requestAnimationFrame(tick))
            .catch(fail);
        }
        tick();
      })
      .catch(fail);
  } catch (e) {
    fail(e);
  }
}
el("sample").onclick = () => start("sample");
el("camera").onclick = () => start("cam");
el("openFile").onclick = () => el("file").click();
el("file").onchange = (e) => {
  if (e.target.files.length) start(e.target.files[0]);
  e.target.value = "";
};
el("stop").onclick = () => stop();
window.addEventListener("pagehide", () => stop());

function preview() {
  stop();
  const id = generation;
  const poster = new Image();
  poster.onload = () => {
    if (id !== generation) return;
    screenCanvas.width = 960;
    screenCanvas.height = 540;
    ctx.drawImage(poster, 0, 0);
    ctx.fillStyle = "#081726cc";
    ctx.fillRect(20, 20, 244, 40);
    ctx.fillStyle = "#70eacc";
    ctx.font = "bold 18px system-ui";
    ctx.fillText("공개 영상 미리보기 · 추론 전", 32, 47);
  };
  poster.src = "media/" + el("example").value + ".jpg";
}
function choose() {
  const x = samples.find((s) => s.file === el("example").value);
  el("context").textContent = x.credit + " · " + x.note;
  preview();
}
function loadExamples() {
  el("example").replaceChildren(
    ...samples
      .filter((s) => s.mode === mode.value)
      .map((s) => new Option(s.title, s.file)),
  );
  choose();
}
mode.onchange = loadExamples;
el("example").onchange = choose;
loadExamples();
