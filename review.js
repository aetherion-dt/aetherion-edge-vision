const $ = (id) => document.getElementById(id),
  video = document.querySelector("video");
const cases = [
  ["fall", "넘어지는 동작 재현", "fall 낙상 転倒", "fall"],
  ["masked", "넘어지는 장면 · 아래쪽 20% 가림", "fall 낙상 mask occlusion 転倒 遮蔽", "fall"],
  ["sit", "비교 영상 · 앉기", "sit sitting 着座", "ppe"],
  ...samples
    .filter((s) => !["fall", "sit"].includes(s.id))
    .map((s) => [
      s.id,
      s.title,
      s.mode +
        " " +
        s.id +
        " " +
        {
          vehicle: "차량 車両 car",
          fire: "화재 炎 flame",
          ppe: "helmet ヘルメット",
          fall: "낙상 着座",
        }[s.mode],
      s.file,
      s.mode === "fall" ? null : modelTitle[s.mode],
    ]),
];
let items = [],
  active;
function intervals(flags) {
  const spans = [];
  flags.forEach((v, i) => {
    if (!v) return;
    if (!flags[i - 1]) spans.push([i / 20, (i + 1) / 20]);
    else spans.at(-1)[1] = (i + 1) / 20;
  });
  return spans;
}
function renderSummary() {
  if (!active) return;
  const { hits, frames, spans, flags } = active;
  const held = flags.filter((flag) => flag === "unknown").length;
  const first = hits ? spans[0][0].toFixed(2) : "";
  const lang = document.documentElement.lang;
  const text = {
    ko: `전체 ${frames}장 중 ${hits}장에서 감지 · 감지 구간 ${spans.length}개 · 판정 보류 ${held}장` +
      (hits ? ` · 첫 감지 ${first}초` : ""),
    en: `Detected in ${hits} of ${frames} frames · Intervals ${spans.length} · Deferred frames ${held}` +
      (hits ? ` · First detection at ${first} s` : ""),
    ja: `全${frames}枚中${hits}枚で検出 · 検出区間 ${spans.length}か所 · 判定保留 ${held}枚` +
      (hits ? ` · 初回検出 ${first}秒` : ""),
  };
  $("summary").textContent = text[lang] || text.en;
}
addEventListener("visionlanguage", renderSummary);
function progress() {
  $("progress").textContent =
    items.filter((a) => a.decision !== "미검토").length + " / 11 검토";
}
function list(keepSelection = false) {
  const q = $("query").value.trim().toLowerCase();
  const matches = items.filter((a) =>
    [
      a.title,
      a.keywords,
      a.decision,
      a.model,
      a.note,
      ...(window.visionLabels?.[a.title] || []),
      ...(window.visionLabels?.[a.decision] || []),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
  $("list").replaceChildren(
    ...matches.map((a) => {
      const button = document.createElement("button"),
        img = new Image(),
        text = document.createElement("span"),
        meta = document.createElement("small");
      img.src = "media/" + a.clip + ".jpg";
      img.alt = "";
      if (a.id === "masked") img.style.clipPath = "inset(0 0 20% 0)";
      text.textContent = a.title + (a.id === "site" ? " · 미착용 후보" : "");
      meta.textContent = a.hits + " / " + a.frames + "　" + a.decision;
      text.append(meta);
      button.append(img, text);
      button.classList.toggle("on", active === a);
      button.setAttribute("aria-pressed", String(active === a));
      button.onclick = () => select(a, true);
      return button;
    }),
  );
  if (!matches.length) $("list").textContent = "검색 결과가 없습니다.";
  const rail = $("list");
  const selected = rail.querySelector(".on");
  if (!selected) return;
  if (keepSelection) selected.focus({ preventScroll: true });
  if (rail.scrollWidth > rail.clientWidth) {
    // Reveal only the selected card, without moving the page or the video.
    const box = selected.getBoundingClientRect();
    const view = rail.getBoundingClientRect();
    rail.scrollLeft += box.left - view.left + (box.width - view.width) / 2;
  }
}
let loadId = 0,
  pendingTime = 0,
  mediaUrl;
function seek(t) {
  video.pause();
  pendingTime = t;
  if (video.readyState) video.currentTime = t;
}
async function loadVideo(clip) {
  const ticket = ++loadId;
  pendingTime = 0;
  video.removeAttribute("src");
  video.load();
  if (mediaUrl) URL.revokeObjectURL(mediaUrl);
  $("play").disabled = true;
  $("clock").textContent = "로딩 중…";
  try {
    const response = await fetch("media/" + clip + ".mp4");
    if (!response.ok) throw Error(response.status);
    const blob = await response.blob();
    if (ticket !== loadId) return;
    mediaUrl = URL.createObjectURL(blob);
    video.onloadedmetadata = () => {
      if (ticket !== loadId) return;
      $("play").disabled = false;
      video.currentTime = pendingTime;
    };
    video.src = mediaUrl;
  } catch (error) {
    if (ticket === loadId)
      $("clock").textContent = "영상 오류 " + error.message;
  }
}
function select(a, keepSelection) {
  active = a;
  list(keepSelection);
  $("detail").hidden = false;
  video.pause();
  loadVideo(a.clip);
  $("title").textContent = a.title + (a.id === "site" ? " · 미착용 후보" : "");
  $("model").textContent = a.model;
  $("mask").hidden = a.id !== "masked";
  $("decision").value = a.decision;
  $("note").value = a.note;
  $("seek").max = (a.frames - 1) / 20;
  $("seek").value = 0;
  $("timeline").replaceChildren(
    ...a.flags.map((flag, i) => {
      const bar = document.createElement("i");
      bar.className = flag;
      bar.title = (i / 20).toFixed(2) + " s";
      return bar;
    }),
  );
  renderSummary();
  showSweep(a);
  $("jump").disabled = !a.hits;
  $("jump").onclick = () => seek(a.spans[0][0]);
  progress();
}
video.ontimeupdate = () => {
  $("seek").value = video.currentTime;
  $("clock").textContent =
    video.currentTime.toFixed(2) +
    " / " +
    (active.frames / 20).toFixed(2) +
    " s";
};
video.onplay = () => ($("play").textContent = "Ⅱ 정지");
video.onpause = () => ($("play").textContent = "▶ 재생");
$("play").onclick = () => (video.paused ? video.play() : video.pause());
$("seek").oninput = (e) => seek(Number(e.target.value));
$("query").oninput = () => list();
$("decision").onchange = (e) => {
  active.decision = e.target.value;
  list();
  progress();
};
$("note").oninput = (e) => {
  active.note = e.target.value;
};
$("save").disabled = true;
$("save").onclick = () => {
  const data = {
    schema: "review-v1",
    created: new Date().toISOString(),
    fps: 20,
    intervals: "seconds [start,end)",
    cases: items.map(({ flags, keywords, pose, ...row }) => row),
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = "review.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
Promise.all(
  cases.map(async ([id, title, keywords, clip, model]) => {
    const rows = await (await fetch("media/" + id + ".json")).json();
    const flags = model
      ? rows.map(([, boxes]) =>
          boxes.some(
            (b) =>
              b[1] >= 0.35 &&
              (id !== "site" || b[0] === "NO-Hardhat") &&
              (id !== "helmet" || b[0] === "Hardhat"),
          )
            ? "hit"
            : "",
        )
      : fallSeries(rows).map(([, boxes, , valid]) =>
          !valid ? "unknown" : boxes.length ? "hit" : "",
        );
    const spans = intervals(flags.map((x) => x === "hit")),
      unknown = intervals(flags.map((x) => x === "unknown")),
      hits = flags.filter((x) => x === "hit").length;
    const summary =
      title +
      " · 후보 " +
      hits +
      "/" +
      flags.length +
      " 샘플 · 연속 구간 " +
      spans.length +
      "개 · 보류 " +
      flags.filter((x) => x === "unknown").length +
      " 샘플" +
      (hits ? " · 최초 " + spans[0][0].toFixed(2) + "초" : "");
    return {
      id,
      title,
      keywords,
      clip,
      model: model || "RTMPose-s · 1.5 s",
      flags,
      frames: flags.length,
      pose: model ? undefined : rows,
      hits,
      spans,
      unknown,
      decision: "미검토",
      note: "",
      summary,
    };
  }),
)
  .then((rows) => {
    items = rows;
    select(rows[0]);
    $("save").disabled = false;
  })
  .catch((e) => ($("list").textContent = "데이터 로드 실패 " + e.message));

function showSweep(a) {
  const panel = $("sweep");
  panel.replaceChildren();
  if (!["fall", "masked", "sit", "pickup"].includes(a.id)) return;
  const hint = document.createElement("small");
  hint.textContent =
    "초당 20장씩 분석한 영상에서 시작 장면과 분석 간격을 바꿔 봅니다. 버튼을 누르면 해당 조건에서 처음 감지한 장면으로 이동합니다. 타임라인과 검토 기록은 초당 20장 기준입니다.";
  panel.append(hint);
  for (const hz of [20, 10, 5]) {
    const line = document.createElement("div");
    line.style.margin = "8px 0";
    line.append(hz + " Hz　");
    for (let offset = 0; offset < 20 / hz; offset++) {
      const samples = a.pose.filter((_, i) => i % (20 / hz) === offset);
      const hits = fallSeries(samples, Math.round(0.4 * hz)).filter(
        (x) => x[1].length,
      );
      const button = document.createElement("button");
      button.textContent =
        "+" + offset + "f · " + hits.length + "/" + samples.length;
      button.style.fontSize = "13px";
      button.style.color = hits.length ? "#57e5c3" : "#afbdca";
      button.disabled = !hits.length;
      button.onclick = () => seek(hits[0][0]);
      line.append(button);
    }
    panel.append(line);
  }
}
