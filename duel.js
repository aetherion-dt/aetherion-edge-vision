const $ = (id) => document.getElementById(id),
  video = document.createElement("video"),
  colors = ["#54e4c2", "#a6a4ff"],
  params = new URLSearchParams(location.search);
video.muted = true;
video.playsInline = true;
let db,
  clip,
  rows,
  index,
  playing = false,
  timer,
  local,
  url;
const variant = () => +$("variant").value,
  cut = () => db.thresholds[+$("score").value],
  visible = (r) => r.boxes.filter((b) => b[1] >= cut()),
  key = (i) =>
    clip.task === "person" ? ["person", "newperson"][i] : clip.models[i];
function stop() {
  clearTimeout(timer);
  playing = false;
  $("play").textContent = "▶ 재생";
}
// The helmet MP4 starts at PTS 0.05 s. OpenCV indexes its first decoded frame as zero.
const offset = () => ($("clip").value === "helmet" ? 1 : 0);
function seek(i) {
  clearTimeout(timer);
  local = null;
  index = i;
  $("seek").value = i;
  $("run").disabled = true;
  video.currentTime = (rows[i].frame + offset() + 0.25) / 20;
}
video.onseeked = () => {
  if (
    video.seeking ||
    Math.floor(video.currentTime * 20) - offset() !== rows[index].frame
  )
    return;
  $("run").disabled = false;
  render();
  if (playing) {
    let n = (index + 1) % rows.length;
    timer = setTimeout(
      () => seek(n),
      n ? (rows[n].frame - rows[index].frame) * 50 : 200,
    );
  }
};
function saveClip() {
  // This can run before the language script has read the incoming URL.
  const lang = new URLSearchParams(location.search).get("lang");
  const query = new URLSearchParams({
    clip: $("clip").value,
    tile: Number(variant() === 2),
  });
  if (["en", "ko", "ja"].includes(lang)) query.set("lang", lang);
  history.replaceState(history.state, "", "?" + query);
}
async function load() {
  stop();
  $("controls").disabled = true;
  const id = $("clip").value;
  clip = db.clips[id];
  rows = clip.frames;
  $("variant").disabled = clip.task === "ppe";
  if ($("variant").disabled) $("variant").value = 1;
  saveClip();
  $("live").href = "browser.html?model=" + key(1);
  $("credit").textContent =
    clip.task === "person"
      ? "Basile Morin · CC BY-SA 4.0 · 발췌·축소·무음 ↗"
      : "영상 출처 ↗";
  $("seek").max = rows.length - 1;
  $("status").textContent = "영상 준비 중…";
  const response = await fetch("media/" + id + ".mp4");
  if (!response.ok) throw Error("HTTP " + response.status);
  if (url) URL.revokeObjectURL(url);
  video.onloadeddata = () => {
    $("controls").disabled = false;
    seek(id === "crowd" ? 39 : 0);
  };
  video.src = url = URL.createObjectURL(await response.blob());
}
function draw(canvas, i, boxes) {
  const c = canvas.getContext("2d");
  c.drawImage(video, 0, 0, 960, 540);
  c.font = "bold 18px monospace";
  for (const [label, p, x, y, r, d] of boxes) {
    c.strokeStyle = c.fillStyle = colors[i];
    c.lineWidth = 3;
    c.strokeRect(960 * x, 540 * y, 960 * (r - x), 540 * (d - y));
    if (boxes.length <= 10) {
      const s =
          (clip.task === "person" ? "" : label + " ") +
          Math.round(p * 100) +
          "%",
        w = c.measureText(s).width + 10,
        a = Math.min(960 * x, 960 - w),
        b = Math.max(0, 540 * y - 24);
      c.fillRect(a, b, w, 24);
      c.fillStyle = "#071326";
      c.fillText(s, a + 5, b + 18);
    }
  }
  if (rows[index].point) {
    c.beginPath();
    c.arc(...rows[index].point, 9, 0, 2 * Math.PI);
    c.strokeStyle = "yellow";
    c.lineWidth = 4;
    c.stroke();
  }
}
function render() {
  const row = rows[index],
    ids = [0, variant()];
  $("cut").textContent = cut().toFixed(2);
  $("clock").textContent = (row.frame / 20).toFixed(2) + " s";
  $("status").textContent = local
    ? "● 브라우저 실측 · WASM · 준비 후 1회"
    : "● 사전 계산 · CPU · 동기화 재생";
  $("a").textContent = "A   /   YOLO11n" + (clip.task === "ppe" ? " PPE" : "");
  $("b").textContent =
    "B   /   " +
    (clip.task === "ppe" ? "YOLO26s PPE" : "YOLO26n") +
    (variant() === 2 ? " × 9" : "");
  ids.forEach((id, i) => {
    const pred = local ? local[i] : row.pair[id],
      boxes = visible(pred);
    $(i ? "cb" : "ca").textContent =
      boxes.length + " 후보 · " + pred.ms.toFixed(1) + " ms";
    draw($(i ? "right" : "left"), i, boxes);
  });
  metrics(ids);
  const shape = (p) =>
    visible(p)
      .map((b) => b[0])
      .sort()
      .join(",");
  const diff = rows
    .map((r, i) => i)
    .filter((i) => shape(rows[i].pair[0]) !== shape(rows[i].pair[variant()]));
  $("next").disabled = !diff.length;
  $("next").onclick = () => {
    stop();
    seek(diff.find((i) => i > index) ?? diff[0]);
  };
}
function metrics(ids) {
  const j = +$("score").value,
    person = clip.task === "person",
    ppe = clip.task === "ppe";
  let html =
    '<div class="row"><small>사전 평가</small><b style="color:var(--a)">A · 기존</b><b style="color:var(--b)">B · 비교</b></div>';
  function line(label, values, bar = false) {
    html +=
      '<div class="row"><span>' +
      label +
      "</span>" +
      values
        .map(
          (v, i) =>
            "<div>" +
            (bar
              ? v.toFixed(2) +
                '%<div class="bar"><i style="width:' +
                v +
                "%;background:" +
                colors[i] +
                '"></i></div>'
              : v) +
            "</div>",
        )
        .join("") +
      "</div>";
  }
  if (ppe) {
    $("heading").textContent = "안전모 · 두 영상의 주 피사체 27개 시점";
    const values = ids.map((id) => {
      let correct = 0,
        wrong = 0,
        miss = 0;
      for (const k of ["site", "helmet"])
        for (const r of db.clips[k].frames) {
          if (!r.point) continue;
          const [x, y] = r.point;
          const hit = visible(r.pair[id])
            .filter(
              ([, p, l, t, r, b]) =>
                960 * l <= x && 960 * r >= x && 540 * t <= y && 540 * b >= y,
            )
            .sort((a, b) => b[1] - a[1])[0];
          if (!hit) miss++;
          else if (hit[0] === (k === "site" ? "no-helmet" : "helmet"))
            correct++;
          else wrong++;
        }
      return [correct, wrong, miss];
    });
    line(
      "일치율",
      values.map((v) => (100 * v[0]) / 27),
      true,
    );
    line(
      "정답/오류/누락",
      values.map((v) => v.join(" / ")),
    );
    $("note").textContent =
      "노란 원은 수동 기준점입니다. 점을 포함한 최고 점수 박스만 평가합니다. 미착용 11회와 착용 16회로, 모델 크기와 학습 데이터도 다릅니다.";
  } else {
    const data = ids.map((i) => ({
      tp: 0,
      fp: 0,
      fn: 0,
      ...(person ? db.people : db.coco)[j][i],
    }));
    const f = data.map(({ tp, fp, fn }) => (200 * tp) / (2 * tp + fp + fn)),
      delta = f[1] - f[0];
    $("heading").textContent =
      "COCO val2017 · " +
      (person ? "사람 " + db.peopleN : "차량 4종 200") +
      "장   /   F1 " +
      (delta > 0 ? "+" : "") +
      delta.toFixed(2) +
      "%p";
    line(
      "정밀도",
      data.map(({ tp, fp }) => (100 * tp) / (tp + fp)),
      true,
    );
    line(
      "재현율",
      data.map(({ tp, fn }) => (100 * tp) / (tp + fn)),
      true,
    );
    line("F1", f, true);
    line(
      "정답/오탐/누락",
      data.map((v) => [v.tp, v.fp, v.fn].join(" / ")),
    );
    $("note").textContent =
      (person
        ? "차량 기준으로 뽑은 이미지 중 사람 군중 라벨 제외. "
        : "F1 차이의 95% 부트스트랩 구간 " +
          db.intervals[j][variant() - 1].join(" ~ ") +
          "%p. ") +
      "같은 클래스 IoU ≥ 0.5 기준입니다. 영상에는 정답 박스가 없어 후보 수로 정확도를 판단할 수 없습니다." +
      (variant() === 2 ? " 분할 경계에서 중복과 오탐이 늘 수 있습니다." : "");
  }
  line(
    "후보 있는 시점",
    ids.map(
      (id) =>
        rows.filter((r) => visible(r.pair[id]).length).length +
        " / " +
        rows.length,
    ),
  );
  line(
    "CPU ms",
    ids.map((id) => {
      const t = rows.map((r) => r.pair[id].ms).sort((a, b) => a - b);
      return [0.5, 0.95]
        .map((q) => t[Math.ceil(t.length * q) - 1].toFixed(1))
        .join(" / ");
    }),
  );
  $("table").innerHTML = html;
  $("detail").textContent =
    "마지막 두 행은 선택 영상의 사전 계산값입니다. CPU 시간은 중앙값 / 95백분위수이며 다운로드와 영상 디코딩을 제외합니다. 차이 이동은 사전 계산된 종류별 후보 수 기준입니다.";
}
async function infer(i) {
  const k = key(i),
    n = i && variant() === 2 ? 3 : 1;
  const net = await ort.InferenceSession.create(await modelBytes(k), {
    executionProviders: ["wasm"],
  });
  try {
    const input = document.createElement("canvas");
    input.width = input.height = 640;
    const c = input.getContext("2d", { willReadFrequently: true }),
      w = 960 / n,
      h = 540 / n;
    async function pass(col, row) {
      c.fillStyle = "#727272";
      c.fillRect(0, 0, 640, 640);
      c.drawImage(video, col * w, row * h, w, h, 0, 140, 640, 360);
      const rgb = c.getImageData(0, 0, 640, 640).data,
        size = 640 * 640,
        buf = new Float32Array(3 * size);
      for (let j = 0; j < size; j++)
        for (let a = 0; a < 3; a++) buf[a * size + j] = rgb[4 * j + a] / 255;
      const res = await net.run({
        [net.inputNames[0]]: new ort.Tensor("float32", buf, [1, 3, 640, 640]),
      });
      const norm = (x, a, b) => (a + Math.max(0, Math.min(1, x / b))) / n;
      return decode(res[net.outputNames[0]], k, 0, 140, 640 / w, 0.1).map(
        (b) => [
          b.label === "MOTO"
            ? "motorcycle"
            : b.label.toLowerCase().replace(" ", "-"),
          +b.p.toFixed(3),
          norm(b.x, col, w),
          norm(b.y, row, h),
          norm(b.r, col, w),
          norm(b.d, row, h),
        ],
      );
    }
    await pass(0, 0);
    const start = performance.now(),
      boxes = [];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) boxes.push(...(await pass(x, y)));
    return { ms: performance.now() - start, boxes };
  } finally {
    await net.release();
  }
}
$("run").onclick = async () => {
  stop();
  $("controls").disabled = true;
  try {
    $("status").textContent = ({ko:"실행 준비 중…",ja:"実行を準備中…"})[document.documentElement.lang] || "Preparing to run…";
    await loadVisionRuntime();
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths =
      "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
    const pair = [];
    for (const i of [0, 1]) {
      $("status").textContent =
        "브라우저 모델 검증 및 실행 중 · " + (i + 1) + "/2";
      pair.push(await infer(i));
    }
    local = pair;
    render();
  } catch (e) {
    local = null;
    render();
    $("status").textContent =
      (({ko:"실행 실패로 사전 결과를 표시합니다",ja:"実行できないため事前解析の結果を表示します"})[document.documentElement.lang] || "Showing replay after a failed run") + " · " + e.message;
  } finally {
    $("controls").disabled = false;
  }
};
$("play").onclick = () => {
  if (playing) return stop();
  playing = true;
  $("play").textContent = "Ⅱ 정지";
  seek((index + 1) % rows.length);
};
$("seek").oninput = () => {
  stop();
  seek(+$("seek").value);
};
$("score").oninput = () => {
  if (!video.seeking) render();
};
$("variant").onchange = () => {
  saveClip();
  local = null;
  if (!video.seeking) render();
};
function fail() {
  stop();
  $("controls").disabled = false;
  $("run").disabled = true;
  $("status").textContent =
    "자료를 불러오지 못했습니다. 페이지를 새로고침하세요.";
}
video.onerror = fail;
$("clip").onchange = () => load().catch(fail);
fetch("outputs/model-duel.json")
  .then((r) => r.json())
  .then((data) => {
    db = data;
    if (Object.hasOwn(db.clips, params.get("clip")))
      $("clip").value = params.get("clip");
    if (params.get("tile") === "1") $("variant").value = 2;
    return load();
  })
  .catch(fail);
