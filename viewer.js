const clips = samples.map((x) => [
  x.id,
  x.title,
  modelTitle[x.mode],
  x.credit,
  x.note,
]);
const $ = (id) => document.getElementById(id);
const video = $("video");
const ctx = $("layer").getContext("2d");
const names = {
  Hardhat: "안전모 착용",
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
    samples[current].mode === "fall"
      ? row[1]
      : row[1].filter((box) => box[1] >= threshold),
  );
  $("strip").replaceChildren(
    ...visible.map((boxes) => {
      const node = document.createElement("i");
      if (boxes.length) node.className = "hit";
      return node;
    }),
  );
  const total = visible.filter((boxes) => boxes.length).length;
  $("summary").textContent = total + " / " + records.length + " 감지한 장면";
  $("jump").disabled = !total;
}
function seek(t) {
  if (!Number.isFinite(video.duration)) return;
  video.pause();
  video.currentTime = t;
}
let mediaUrl;
async function openClip(i) {
  const token = ++generation;
  current = i;
  shownTime = 0;
  records = [];
  visible = [];
  const [key, title, model, source, note] = clips[i];
  video.pause();
  video.poster = "media/" + samples[i].file + ".jpg";
  video.removeAttribute("src");
  video.load();
  if (mediaUrl) URL.revokeObjectURL(mediaUrl);
  video.playbackRate = Number($("speed").value);
  $("limit").hidden = samples[i].mode === "fall";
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
    const [response, movie] = await Promise.all([
      fetch("media/" + key + ".json"),
      fetch("media/" + samples[i].file + ".mp4"),
    ]);
    if (!movie.ok) throw Error();
    const blob = await movie.blob();
    if (!response.ok) throw Error();
    const rows = await response.json();
    if (token !== generation) return;
    mediaUrl = URL.createObjectURL(blob);
    video.src = mediaUrl;
    video.playbackRate = Number($("speed").value);
    records = samples[i].mode === "fall" ? fallSeries(rows) : rows;
    updateStrip();
    const start = new URLSearchParams(location.search).get("t");
    if (token === 1 && start !== null && Number.isFinite(Number(start))) {
      const go = () => {
        if (token === generation)
          seek(Math.min(Number(start), video.duration - 0.05));
      };
      if (video.readyState >= 1) go();
      else video.addEventListener("loadedmetadata", go, { once: true });
    } else if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      video.play().catch(() => {});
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
    const color = samples[current].mode === "vehicle" ? "#62ffce" : "#ffbd58";
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.font = "bold 17px system-ui";
    if (samples[current].mode === "fall") {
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
        ? [...new Set(boxes.map((b) => names[b[0]] || b[0]))].join(" · ") +
          " 후보 " +
          boxes.length +
          "개"
        : "감지 없음";
      if ($("overlay").checked)
        for (const [label, score, x, y, r, b] of boxes) {
          ctx.strokeRect(x * 960, y * 540, (r - x) * 960, (b - y) * 540);
          const text =
            (window.visionText?.(names[label]) ?? names[label]) +
            " " +
            Math.round(score * 100) +
            "%";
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
    samples[i].file +
    '.jpg"><span>' +
    name +
    "<small>" +
    model +
    "</small></span>";
  button.onclick = () => {
    history.replaceState(null, "", "#" + key);
    openClip(i);
  };
  $("choices").append(button);
});
$("group").onchange = () => {
  const mode = $("group").value;
  [...$("choices").children].forEach(
    (b, i) => (b.hidden = !!mode && samples[i].mode !== mode),
  );
  const next = samples.findIndex((x) => x.mode === mode);
  if (next >= 0) $("choices").children[next].click();
};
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
    clips.findIndex(
      (c) =>
        c[0] === (location.hash === "#ppe" ? "site" : location.hash.slice(1)),
    ),
  ),
);
requestAnimationFrame(render);
