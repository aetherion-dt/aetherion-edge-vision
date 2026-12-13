const clips = [
  [
    "berlin",
    "차량",
    "YOLO11n · COCO",
    "LarsMueller · Berlin A100 · CC0",
    "차량 박스는 초당 20회 갱신됩니다. 같은 차량이 여러 시점에 표시될 수 있습니다.",
  ],
  [
    "fire",
    "화재 · 불꽃",
    "Fire detection · ONNX",
    "Mostafameraji · Fire 08 · CC0",
    "통제된 불꽃 영상입니다. 불꽃 후보만 감지하며 화재 발생 여부는 사람이 확인해야 합니다.",
  ],
  [
    "ppe",
    "안전모 미착용",
    "YOLO11n · Construction PPE",
    "Alam et al. · GMDCSA-24 · CC BY 4.0",
    "실내 일상 영상에서 맨머리 검출을 시험합니다. 이 장소의 안전모 착용 의무는 평가하지 않습니다.",
  ],
  [
    "fall",
    "쓰러짐",
    "RTMPose-s · 20 Hz",
    "Alam et al. · GMDCSA-24 · CC BY 4.0",
    "연출된 낙상입니다. 사전 추출한 관절에서 몸통 기울기와 골반 하강을 브라우저가 계산합니다.",
  ],
];
const $ = (id) => document.getElementById(id);
const video = $("video");
const ctx = $("layer").getContext("2d");
const names = {
  car: "승용차",
  bus: "버스",
  truck: "트럭",
  motorcycle: "이륜차",
  fire: "불꽃",
  "NO-Hardhat": "안전모 미착용",
};
let current = 0,
  records = [],
  visible = [],
  generation = 0;
let shownTime = 0;
function displayedFrame(now, metadata) {
  shownTime = metadata.mediaTime;
  video.requestVideoFrameCallback(displayedFrame);
}
if (video.requestVideoFrameCallback)
  video.requestVideoFrameCallback(displayedFrame);
video.onseeked = () => {
  shownTime = video.currentTime;
};
const links = [
  [0, 1],
  [0, 2],
  [2, 4],
  [1, 3],
  [3, 5],
  [0, 6],
  [1, 7],
  [6, 7],
  [6, 8],
  [8, 10],
  [7, 9],
  [9, 11],
];


function updateStrip() {
  const threshold = Number($("threshold").value) / 100;
  $("score").value = $("threshold").value + "%";
  visible = records.map((row) =>
    current === 3 ? row[1] : row[1].filter((box) => box[1] >= threshold),
  );
  $("strip").replaceChildren(
    ...visible.map((boxes) => {
      const node = document.createElement("i");
      if (boxes.length) node.className = "hit";
      return node;
    }),
  );
  const total = visible.filter((boxes) => boxes.length).length;
  $("summary").textContent = total + " / " + records.length + " 감지 샘플";
  $("jump").disabled = !total;
}
function seek(t) {
  if (!Number.isFinite(video.duration)) return;
  video.pause();
  video.currentTime = t;
}
async function openClip(i) {
  const token = ++generation;
  current = i;
  shownTime = 0;
  records = [];
  visible = [];
  const [key, title, model, source, note] = clips[i];
  video.pause();
  video.poster = "media/" + key + ".jpg";
  video.src = "media/" + key + ".mp4";
  video.playbackRate = Number($("speed").value);
  $("limit").hidden = i === 3;
  $("threshold").value = 35;
  $("model").textContent = model;
  $("source").textContent = source;
  $("note").textContent = note;
  $("badge").textContent = title + "　/　공개 영상";
  $("result").textContent = "불러오는 중";
  [...$("choices").children].forEach((button, j) =>
    button.classList.toggle("active", i === j),
  );
  updateStrip();
  try {
    const response = await fetch("media/" + key + ".json");
    if (!response.ok) throw Error();
    const rows = await response.json();
    if (token !== generation) return;
    records = i === 3 ? fallSeries(rows) : rows;
    updateStrip();
    const start = new URLSearchParams(location.search).get("t");
    if (token === 1 && start !== null && Number.isFinite(Number(start))) {
      const go = () => {
        if (token === generation)
          seek(Math.min(Number(start), video.duration - 0.05));
      };
      if (video.readyState >= 1) go();
      else video.addEventListener("loadedmetadata", go, { once: true });
    } else video.play().catch(() => {});
  } catch {
    if (token === generation) $("result").textContent = "데이터 로드 실패";
  }
}
function render() {
  ctx.clearRect(0, 0, 960, 540);
  const t = video.requestVideoFrameCallback ? shownTime : video.currentTime;
  $("time").value = t.toFixed(2) + " s";
  $("seek").max = video.duration || 1;
  $("seek").value = t;
  $("play").textContent = video.paused ? "재생" : "일시정지";
  const index = records.findLastIndex((row) => row[0] <= t + 0.0001);
  if (index >= 0) {
    $("strip").querySelector(".now")?.classList.remove("now");
    $("strip").children[index].classList.add("now");
    const boxes = visible[index];
    const color = current === 0 ? "#62ffce" : "#ffbd58";
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.font = "bold 17px system-ui";
    if (current === 3) {
      const p = records[index][2];
      $("result").textContent = boxes.length
        ? "쓰러짐 후보"
        : records[index][3]
          ? "동작 관찰 중"
          : "판정 보류";
      if ($("overlay").checked)
        for (const [a, b] of links) {
          if (!p[a] || !p[b] || Math.min(p[a][2], p[b][2]) < 0.35) continue;
          ctx.beginPath();
          ctx.moveTo(p[a][0] * 960, p[a][1] * 540);
          ctx.lineTo(p[b][0] * 960, p[b][1] * 540);
          ctx.stroke();
        }
    } else {
      $("result").textContent = boxes.length
        ? clips[current][1] + " 후보 " + boxes.length + "개"
        : "감지 없음";
      if ($("overlay").checked)
        for (const [label, score, x, y, r, b] of boxes) {
          ctx.strokeRect(x * 960, y * 540, (r - x) * 960, (b - y) * 540);
          const text = names[label] + " " + Math.round(score * 100) + "%";
          const width = ctx.measureText(text).width + 14;
          const left = Math.min(x * 960, 960 - width);
          const top = Math.max(0, y * 540 - 27);
          ctx.fillStyle = color;
          ctx.fillRect(left, top, width, 27);
          ctx.fillStyle = "#09151c";
          ctx.fillText(text, left + 7, top + 20);
        }
    }
  }
  requestAnimationFrame(render);
}
clips.forEach(([key, name, model], i) => {
  const button = document.createElement("button");
  button.innerHTML =
    '<img alt="" src="media/' +
    key +
    '.jpg"><span>' +
    name +
    "<small>" +
    model +
    "</small></span>";
  button.onclick = () => openClip(i);
  $("choices").append(button);
});
$("play").onclick = () => (video.paused ? video.play() : video.pause());
$("speed").onchange = () => (video.playbackRate = Number($("speed").value));
$("threshold").oninput = updateStrip;
$("seek").oninput = () => seek(Number($("seek").value));
$("jump").onclick = () =>
  seek(records[visible.findIndex((boxes) => boxes.length)][0]);
$("strip").onclick = (e) => {
  const rect = $("strip").getBoundingClientRect();
  const i = Math.min(
    records.length - 1,
    Math.floor(((e.clientX - rect.left) / rect.width) * records.length),
  );
  if (records[i]) seek(records[i][0]);
};
video.onerror = () => {
  $("badge").textContent = "영상을 재생할 수 없습니다";
};
openClip(
  Math.max(
    0,
    clips.findIndex((c) => c[0] === location.hash.slice(1)),
  ),
);
requestAnimationFrame(render);
