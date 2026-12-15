let associate = createTracker();
samples.push(
  ...researchScenes,
  ...[
    {
      file: "windsor",
      title: "윈저 주차장 차량 화재",
      mode: "fire",
      credit: "Marius Nilsen · CC BY 3.0",
      note: "8 s · 960×540 · media/SOURCES.md",
    },
    {
      file: "grozny",
      title: "그로즈니 야간 건물 화재",
      mode: "fire",
      credit: "Media News · CC BY 3.0",
      note: "8 s · 960×540 · media/SOURCES.md",
    },
  ],
  ...[
    {
      file: "tipper",
      title: "덤프트럭",
      mode: "vehicle",
      credit: "Ds02006 · Public domain",
      note: "8 s · 960×540 · media/SOURCES.md",
    },
    {
      file: "garage",
      title: "기계식 주차장",
      mode: "vehicle",
      credit: "Rameshng · CC BY-SA 3.0",
      note: "8 s · 960×540 · media/SOURCES.md",
    },
    {
      file: "paver",
      title: "도로 포장 작업",
      mode: "vehicle",
      credit: "Alexis Jazz · CC BY 4.0",
      note: "8 s · 960×540 · media/SOURCES.md",
    },
    {
      file: "asphalt",
      title: "시야가 흐린 도로",
      mode: "vehicle",
      credit: "Antti Makkonen · Sounds of Changes · CC BY 3.0",
      note: "8 s · 960×540 · media/SOURCES.md",
    },
  ],
);
samples.push(
  {
    file: "mdina",
    title: "몰타 공사장 원경",
    credit: "Frank Vincentz · CC BY-SA 3.0",
    mode: "ppe",
    note: "8 s · 960×540 · media/SOURCES.md",
  },
  {
    file: "antenna",
    title: "옥상 안테나 작업",
    credit: "Acabashi · CC BY-SA 4.0",
    mode: "ppe",
    note: "8 s · 960×540 · media/SOURCES.md",
  },
);
samples.push({
  file: "deck",
  title: "건설 현장 원경",
  mode: "person",
  credit: "Acabashi · CC BY-SA 4.0",
  note: "9 s · 960×540 · media/SOURCES.md",
});
samples.push({
  file: "rig",
  title: "나뭇잎 가림 현장",
  mode: "person",
  credit: "Acabashi · CC BY-SA 4.0",
  note: "9 s · 960×540 · media/SOURCES.md",
});
samples.push({
  file: "puri",
  title: "야간 이륜차 주차장",
  mode: "person",
  credit: "Government of Odisha · CC BY 4.0",
  note: "9 s · 960×540 · media/SOURCES.md",
});
samples.push({
  file: "gate",
  title: "주차 차단기",
  mode: "vehicle",
  credit: "Sounds of Changes · CC BY 3.0",
  note: "9 s · 960×540 · media/SOURCES.md",
});
for (const [file, title, credit] of [
  ["works", "공사장 · 다중 작업자", "Acabashi · CC BY-SA 4.0"],
  ["hall", "역 통로 · 보행자", "Slleong · CC0"],
  ["parking", "주차장 · 대조군", "Supercircuits · Commons PD"],
  ["paired", "합성 · 쓰러짐 + 물건 줍기", "Alam et al. · CC BY 4.0"],
]) {
  for (const mode of ["fall", "person", ...(file === "works" ? ["ppe"] : [])])
    samples.push({
      file,
      title,
      credit,
      mode,
      note: "무음·축소·발췌 · 임시 번호는 영상 전환 시 초기화됩니다.",
    });
}
samples.push(
  ...["crowd", "crossing"].map((file, i) => ({
    file,
    title: i ? "시부야 · 원거리 보행" : "시부야 · 군중 횡단",
    mode: "person",
    credit: "Basile Morin · CC BY-SA 4.0",
    note: "축소·발췌·무음 · media/SOURCES.md · 검출 수는 실제 인원과 다를 수 있습니다.",
  })),
);
for (const clip of ["works", "hall", "crowd", "night", "parking", "helmet"]) {
  const item = samples.find((s) => s.file === clip);
  if (item)
    samples.push({
      ...item,
      mode: "fire",
      note: "불꽃이 없는 대조 영상입니다. " + item.note,
    });
}
for (const {file, title, credit, modes, note} of distanceScenes) {
  for (const mode of modes)
    samples.push({file, title, credit, mode, note});
}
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
let generation = 0,
  url,
  historyFrames = [],
  session,
  queue = Promise.resolve(),
  controller;
function stop(clear = true) {
  if (clear) el("pair").hidden = true;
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
  associate = createTracker(true, el("motion").checked);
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
    side = key === "rf" ? 384 : 640,
    s = 640 / Math.max(w, h),
    x = Math.floor((640 - Math.round(w * s)) / 2),
    y = Math.floor((640 - Math.round(h * s)) / 2);
  f.drawImage(video, 0, 0, w, h);
  b.fillStyle = "#727272";
  b.fillRect(0, 0, side, side);
  if (key === "dfine" || key === "rf") b.drawImage(frame, 0, 0, side, side);
  else b.drawImage(frame, x, y, Math.round(w * s), Math.round(h * s));
  const rgba = b.getImageData(0, 0, side, side).data,
    N = side * side,
    rgb = new Float32Array(3 * N);
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 3; j++) rgb[j * N + i] = rgba[4 * i + j] / 255;
  const net = session,
    result = await net.run({
      [net.inputNames[0]]: new ort.Tensor("float32", rgb, [1, 3, side, side]),
    });
  if (id !== generation) return;
  let boxes =
    key === "dfine" || key === "rf"
      ? decodeDFine(result, w, h)
      : decode(
          result[net.outputNames[0]],
          key,
          x,
          y,
          s,
          key === "multi" ? 0.1 : 0.35,
        );
  const zoom = !el("zoomOption").hidden && el("zoom").checked;
  const baseline = boxes.length;
  if (zoom) {
    // Reuse the captured frame even while playback advances during inference.
    const grid = el("layout").value === "grid";
    const cw = grid
        ? Math.ceil((w * 3) / 8)
        : Math.min(w, Math.max(h, Math.ceil(w * 0.5625))),
      ch = grid
        ? Math.ceil((h * 2) / 3)
        : Math.min(h, Math.max(w, Math.ceil(h * 0.5625)));
    const scale = side / Math.max(cw, ch),
      dw = Math.round(cw * scale),
      dh = Math.round(ch * scale);
    const px = Math.floor((side - dw) / 2),
      py = Math.floor((side - dh) / 2);
    const candidates = [];
    const windows = grid
      ? [0, Math.floor((w - cw) / 2), w - cw].flatMap((x) => [
          [x, 0],
          [x, h - ch],
        ])
      : [
          [0, 0],
          [w - cw, h - ch],
        ];
    for (const [left, top] of windows) {
      // Let the stop control run between synchronous WASM calls.
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (
        id !== generation ||
        !el("zoom").checked ||
        grid !== (el("layout").value === "grid")
      )
        return;
      b.fillStyle = "#727272";
      b.fillRect(0, 0, side, side);
      b.drawImage(frame, left, top, cw, ch, px, py, dw, dh);
      const pixels = b.getImageData(0, 0, side, side).data;
      for (let i = 0; i < N; i++)
        for (let j = 0; j < 3; j++) rgb[j * N + i] = pixels[4 * i + j] / 255;
      const out = await net.run({
        [net.inputNames[0]]: new ort.Tensor("float32", rgb, [1, 3, side, side]),
      });
      if (id !== generation) return;
      candidates.push(
        ...decode(
          out[net.outputNames[0]],
          key,
          px - left * scale,
          py - top * scale,
          scale,
        ),
      );
    }
    for (const a of candidates.sort((a, b) => b.p - a.p)) {
      if (!boxes.some((c) => a.label === c.label && overlap(a, c) > 0.5))
        boxes.push({ ...a, extra: true });
    }
    el("baseCount").textContent = baseline;
    el("extraCount").textContent = boxes.length - baseline;
  }
  if (zoom && !el("zoom").checked) return;
  el("pair").hidden = !zoom;
  if (key === "multi") boxes = associate(boxes, t, h);
  ctx.drawImage(frame, 0, 0);
  const size = Math.max(12, Math.round(w / 60));
  ctx.lineWidth = size / 7;
  ctx.font = "bold " + size + "px monospace";
  for (const a of boxes) {
    ctx.strokeStyle = ctx.fillStyle =
      key === "fire" || key === "ppe" || key === "newppe"
        ? "#ffaa57"
        : "#50ffd0";
    if (a.extra) {
      ctx.strokeStyle = ctx.fillStyle = "#52caff";
      ctx.setLineDash([6, 4]);
    }
    ctx.strokeRect(a.x, a.y, a.r - a.x, a.d - a.y);
    if (a.extra) ctx.setLineDash([]);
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
    const label =
        (a.id ? "#" + a.id + " " + a.state : a.label) +
        " " +
        Math.round(a.p * 100) +
        "%",
      width = ctx.measureText(label).width + 8,
      left = Math.max(0, Math.min(w - width, a.x)),
      top = Math.max(size * 1.4, a.y);
    ctx.fillRect(left, top - size * 1.4, width, size * 1.4);
    ctx.fillStyle = "#07131d";
    ctx.fillText(label, left + 4, top - 4);
  }
  score.textContent =
    key === "multi"
      ? "추적 " +
        boxes.length +
        " · 쓰러짐 후보 " +
        boxes.filter((b) => b.state === "fall").length +
        " · 보류 " +
        boxes.filter((b) => b.state === "hold").length
      : key === "fall"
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
      state.textContent = (({ko:"실행 실패",ja:"実行できませんでした"})[document.documentElement.lang] || "Run failed") + " · " + e.message;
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
    await loadVisionRuntime();
    if (id !== generation) return;
    const bytes = await modelBytes(key, signal);
    if (id !== generation) return;
    queue = queue
      .then(async () => {
        if (id !== generation) return;
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.wasmPaths =
          "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
        const net = await ort.InferenceSession.create(bytes, {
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
        state.textContent =
          "● 실제 추론 중 · " + mode.selectedOptions[0].textContent;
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

let previewId = -1;
function paintPreviewLabel() {
  ctx.fillStyle = "#081726";
  ctx.fillRect(20, 20, 266, 40);
  ctx.fillStyle = "#70eacc";
  ctx.font = "bold 18px system-ui";
  const name = "공개 영상 미리보기 · 추론 전";
  ctx.fillText(window.visionText?.(name) ?? name, 32, 47, 244);
}
window.addEventListener("visionlanguage", () => {
  if (previewId === generation) paintPreviewLabel();
});
function preview() {
  stop();
  const id = generation;
  const poster = new Image();
  poster.onload = () => {
    if (id !== generation) return;
    screenCanvas.width = 960;
    screenCanvas.height = 540;
    ctx.drawImage(poster, 0, 0);
    previewId = generation;
    paintPreviewLabel();
  };
  poster.src = "media/" + el("example").value + ".jpg";
}
function choose() {
  const x =
    samples.find(
      (s) => s.file === el("example").value && s.mode === mode.value,
    ) || samples.find((s) => s.file === el("example").value);
  el("context").textContent = x.credit + " · " + x.note;
  preview();
}
function loadExamples() {
  el("zoomOption").hidden = !["fire", "ppe", "newppe"].includes(mode.value);
  el("motionOption").hidden = mode.value !== "multi";
  el("example").replaceChildren(
    ...samples
      .filter(
        (s) =>
          s.mode ===
          ({
            multi: "fall",
            dfine: "person",
            rf: "person",
            newperson: "person",
            newcar: "vehicle",
            newppe: "ppe",
          }[mode.value] || mode.value),
      )
      .map((s) => new Option(s.title, s.file)),
  );
  choose();
}
el("zoom").onchange = () => {
  if (!el("zoom").checked) el("pair").hidden = true;
};
mode.onchange = loadExamples;
el("example").onchange = choose;
const requested = new URLSearchParams(location.search).get("model");
if ([...mode.options].some((o) => o.value === requested))
  mode.value = requested;
loadExamples();

const exampleId = new URLSearchParams(location.search).get("clip");
if ([...el("example").options].some((o) => o.value === exampleId)) {
  el("example").value = exampleId;
  choose();
}
el("motion").onchange = () => {
  associate = createTracker(true, el("motion").checked);
};
