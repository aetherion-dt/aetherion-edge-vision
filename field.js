const ui = (id) => document.getElementById(id),
  vid = document.createElement("video"),
  choice = ui("clip");
vid.muted = true;
vid.playsInline = true;
let db,
  rows,
  pos = 0,
  active = false,
  timer,
  src,
  ready = false,
  gear,
  hits = [];
function sceneState(state) {
  const available = state === "ready";
  ready = available;
  choice.disabled = state === "loading" || !db;
  ui("retryScene").hidden = state !== "failed";
  for (const id of ["comparison", "results", "credit"])
    ui(id).hidden = !available;
  for (const id of ["play", "seek", "bones"]) ui(id).disabled = !available;
  ui("gear").disabled = !available || !gear;
  for (const id of ["jump", "backHit", "forwardHit"])
    ui(id).disabled = !available || !hits.length;
  if (!available) {
    stop();
    for (const id of [
      "ac",
      "bc",
      "clock",
      "summary",
      "note",
      "legend",
      "hitPosition",
    ])
      ui(id).textContent = "";
    ui("alerts").replaceChildren();
    ui("seek").value = 0;
    ui("seek").removeAttribute("aria-valuetext");
    for (const id of ["old", "fresh"])
      ui(id).getContext("2d").clearRect(0, 0, 960, 540);
    if (state === "loading") ui("context").textContent = "불러오는 중…";
  }
}
function hitPosition() {
  const lang = document.documentElement.lang;
  const t = (en, ko, ja) => ({ ko, ja })[lang] || en;
  ui("backHit").textContent = t("‹ Previous", "‹ 이전 후보", "‹ 前の候補");
  ui("forwardHit").textContent = t("Next ›", "다음 후보 ›", "次の候補 ›");
  const index = hits.indexOf(pos);
  ui("hitPosition").textContent = hits.length
    ? (index < 0 ? "—" : index + 1) + " / " + hits.length
    : t("No candidates", "후보 없음", "候補なし");
}
addEventListener("visionlanguage", () => {
  if (ready) render();
  else if (!ui("retryScene").hidden) failureMessage();
});
sceneState("loading");
const credits = {
  works: "Acabashi · CC BY-SA 4.0 · 무음 발췌 및 축소",
  hall: "Slleong · CC0",
  parking: "Supercircuits · Wikimedia Commons PD",
  site: "Akum20 · CC0",
  helmet: "NIOSH · US PD",
};
const notes = {
  works:
    "원거리 작업자의 안전모가 작고 철근에 가립니다. B는 짧은 변이 20px 미만인 미착용 후보를 보류합니다. 실제 미착용도 놓칠 수 있습니다.",
  hall: "주황색 옷을 입은 보행자와 앞서 걷는 보행자의 임시 번호가 교차 후에도 유지되는지 비교하세요.",
  parking:
    "사람이 뚜렷하지 않은 주차장 배경입니다. 다중 인원 평가에는 사용하지 않습니다.",
  paired:
    "합성 장면입니다. 같은 참가자의 쓰러짐과 물건 줍기를 나란히 배치했습니다. 실제 두 사람의 상호작용이나 가림을 재현하지 않습니다.",
  ppe: "앉는 동작에서 발생하는 쓰러짐 오탐을 비교하세요.",
  site: "미착용 기준점 11개 중 A 4개, B 5개 일치. 같은 영상에서 기준을 조정한 탐색 결과입니다.",
  helmet:
    "착용 기준점 16개 모두 두 방식이 맞혔습니다. 한 작업자의 반복 관측입니다.",
};
function stop() {
  active = false;
  clearTimeout(timer);
  ui("play").textContent = "▶ 재생";
}
function seek(i) {
  if (!ready) return;
  clearTimeout(timer);
  pos = i;
  ui("seek").value = i;
  vid.currentTime =
    rows[0][i].t + (choice.value === "helmet" ? 0.05 : 0) + 0.012;
}
function hit(r) {
  return gear
    ? r.hats.some((b) => b.label === "no-helmet")
    : r.people.some((b) => b.state === "fall");
}
function draw(canvas, r, i) {
  const c = canvas.getContext("2d");
  const lang = document.documentElement.lang;
  const t = (en, ko, ja) => ({ ko, ja })[lang] || en;
  c.drawImage(vid, 0, 0, 960, 540);
  function paint(b, col, label, below) {
    c.strokeStyle = c.fillStyle = col;
    c.lineWidth = 3;
    c.strokeRect(b.x, b.y, b.r - b.x, b.d - b.y);
    c.font = "bold 18px system-ui";
    const w = c.measureText(label).width + 12,
      x = Math.max(0, Math.min(960 - w, b.x)),
      y = Math.max(0, Math.min(514, below ? b.d : b.y - 26));
    c.fillRect(x, y, w, 26);
    c.fillStyle = "#061624";
    c.fillText(label, x + 6, y + 20);
  }
  for (const b of r.people) {
    const col =
      b.state === "fall"
        ? "#ff966c"
        : b.state === "hold"
          ? "#d0d4dc"
          : i
            ? "#b3aaff"
            : "#62f6d0";
    paint(
      b,
      col,
      "#" +
        b.id +
        {
          hold: t(" Hold", " 보류", " 保留"),
          fall: t(" Fall?", " 쓰러짐", " 転倒候補"),
          observe: "",
        }[b.state],
      true,
    );
    c.beginPath();
    for (const [x, y] of b.trail) c.lineTo(x, y);
    c.stroke();
    if (ui("bones").checked)
      for (const [a, d] of [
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
        const [x, y, p] = b.points[a],
          [u, v, q] = b.points[d];
        if (Math.min(p, q) < 0.3) continue;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(u, v);
        c.stroke();
      }
  }
  if (ui("gear").checked)
    for (const b of r.hats)
      paint(
        b,
        b.label === "helmet" ? "#fff195" : "#ff9866",
        b.label === "helmet"
          ? t("Helmet", "착용", "着用")
          : t("No helmet", "미착용", "未着用"),
        false,
      );
  ui(i ? "bc" : "ac").textContent =
    "추적 " +
    r.people.length +
    "　보류 " +
    r.people.filter((b) => b.state === "hold").length +
    "　쓰러짐 " +
    r.people.filter((b) => b.state === "fall").length +
    (gear
      ? "　미착용 " +
        r.hats.filter((b) => b.label === "no-helmet").length +
        (r.uncertain ? "　소형 보류 " + r.uncertain : "")
      : "");
}
function render() {
  if (!ready || vid.seeking) return;
  rows.forEach((r, i) => draw(ui(i ? "fresh" : "old"), r[pos], i));
  ui("clock").textContent = rows[0][pos].t.toFixed(2) + " s";
  ui("seek").setAttribute("aria-valuetext", ui("clock").textContent);
  hitPosition();
  Array.from(ui("alerts").children).forEach((b, i) =>
    b.classList.toggle("here", i === pos),
  );
}
vid.onseeked = () => {
  render();
  if (active)
    timer = setTimeout(
      () => seek((pos + 1) % rows[0].length),
      pos + 1 < rows[0].length
        ? 1000 * (rows[0][pos + 1].t - rows[0][pos].t)
        : 200,
    );
};
async function load() {
  sceneState("loading");
  if (!db) {
    const response = await fetch("outputs/field.json");
    if (!response.ok) throw Error();
    db = await response.json();
    const id = new URLSearchParams(location.search).get("clip");
    if (Object.hasOwn(db, id)) choice.value = id;
  }
  const k = choice.value,
    raw = db[k];
  // This can run before the language script has read the incoming URL.
  const lang = new URLSearchParams(location.search).get("lang");
  const query = new URLSearchParams({ clip: k });
  if (["en", "ko", "ja"].includes(lang)) query.set("lang", lang);
  history.replaceState(history.state, "", "?" + query);
  gear = !!raw[0].ppe;

  ui("gear").checked = gear;
  rows = [0, 1].map((i) => fieldRows(raw, i));
  const description =
    "사전 추론 · 5 Hz" +
    (["site", "helmet"].includes(k) ? " + 기준점" : "") +
    "　/　" +
    choice.selectedOptions[0].textContent;
  ui("note").textContent =
    notes[k] || "연출한 연구 영상입니다. 표시 시각은 영상 시작 기준입니다.";
  ui("credit").textContent =
    (credits[k] || "Alam et al. · GMDCSA-24 · CC BY 4.0") + " ↗";
  ui("legend").textContent =
    "주황색 · A 또는 B에 " + (gear ? "미착용" : "쓰러짐") + " 후보가 있는 시점";
  ui("seek").max = raw.length - 1;
  hits = [];
  ui("alerts").replaceChildren(
    ...raw.map((r, i) => {
      const b = document.createElement("button");
      b.title = r.t + " s";
      b.setAttribute("aria-label", b.title);
      b.onclick = () => {
        stop();
        seek(i);
      };
      if (rows.some((a) => hit(a[i]))) {
        b.className = "hit";
        hits.push(i);
      }
      return b;
    }),
  );
  ui("backHit").onclick = () => {
    stop();
    seek(
      hits
        .slice()
        .reverse()
        .find((j) => j < pos) ?? hits.at(-1),
    );
  };
  ui("forwardHit").onclick = () => ui("jump").click();
  ui("jump").onclick = () => {
    stop();
    seek(hits.find((j) => j > pos) ?? hits[0]);
  };
  ui("summary").textContent = rows
    .map(
      (r, i) =>
        (i ? "B" : "A") +
        " · 후보 " +
        r.filter(hit).length +
        "/" +
        r.length +
        " 시점 · 최초 " +
        (r.find(hit)?.t != null ? r.find(hit).t + "초" : "없음"),
    )
    .join("　　 ");
  const response = await fetch("media/" + k + ".mp4");
  if (!response.ok) throw Error();
  if (src) URL.revokeObjectURL(src);
  vid.onloadeddata = () => {
    ui("context").textContent = description;
    sceneState("ready");
    seek(k === "works" ? 6 : k === "hall" ? 24 : k === "paired" ? 15 : 0);
  };
  vid.src = src = URL.createObjectURL(await response.blob());
}
function failureMessage() {
  const lang = document.documentElement.lang;
  ui("context").textContent =
    {
      ko: "불러오기 실패 · 다시 시도하세요.",
      ja: "読み込めませんでした。もう一度お試しください。",
    }[lang] || "Could not load the scene. Try again.";
}
function fail() {
  sceneState("failed");
  failureMessage();
}
vid.onerror = fail;
choice.onchange = () => load().catch(fail);
ui("seek").oninput = () => {
  stop();
  seek(+ui("seek").value);
};
ui("play").onclick = () => {
  if (!ready) return;
  if (active) return stop();
  active = true;
  ui("play").textContent = "Ⅱ 정지";
  seek((pos + 1) % rows[0].length);
};
ui("gear").onchange = ui("bones").onchange = render;
ui("retryScene").onclick = () => load().catch(fail);
load().catch(fail);
