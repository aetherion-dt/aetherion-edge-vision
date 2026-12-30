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
function describeScene() {
  const lang = document.documentElement.lang;
  const marks = ["site", "helmet"].includes(choice.value);
  const rate = {
    ko: "초당 5장씩 분석" + (marks ? " · 직접 확인한 장면과 비교" : ""),
    ja: "毎秒5枚を解析" + (marks ? " · 目視で確認した映像と比較" : ""),
    en: "Precomputed at 5 Hz" + (marks ? " · Compared with manual labels" : ""),
  };
  ui("context").textContent = rate[lang] || rate.en;
  ui("summary").replaceChildren(...rows.map((row, i) => {
    const n = row.filter(hit).length;
    const first = row.find(hit)?.t;
    const total = row.length;
    const label = {
      ko: n ? `${total}장 중 ${n}장에서 감지 · 첫 감지 ${first}초` : `${total}장 모두 감지 없음`,
      ja: n ? `全${total}枚中${n}枚で検出 · 初回 ${first}秒` : `全${total}枚で検出なし`,
      en: n ? `Detected in ${n} of ${total} frames · First at ${first} s` : `No detections in ${total} frames`,
    };
    const line = document.createElement("div");
    line.textContent = (i ? "B · " : "A · ") + (label[lang] || label.en);
    return line;
  }));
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
  if (ready) {
    describeScene();
    render();
  }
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
    "멀리 있는 작업자의 안전모가 작게 보이고 철근에도 가려집니다. B는 안전모를 쓰지 않은 것처럼 보여도 표시된 사각형의 짧은 변이 20픽셀 미만이면 판단을 보류합니다. 실제로 안전모를 쓰지 않은 사람을 놓칠 수도 있습니다.",
  hall: "주황색 옷을 입은 사람과 앞서 걷던 사람이 서로 지나친 뒤에도 각자 같은 번호로 표시되는지 보세요.",
  parking:
    "사람을 알아보기 어려운 주차장 영상입니다. 여러 사람을 추적하는 성능을 평가할 때는 이 영상을 제외했습니다.",
  paired:
    "합성 장면입니다. 같은 사람이 넘어지는 모습과 물건을 줍는 모습을 나란히 놓았습니다. 실제로 두 사람이 마주치거나 서로를 가리는 상황은 담겨 있지 않습니다.",
  ppe: "어느 쪽이 앉는 동작을 넘어졌다고 잘못 판단하는지 비교하세요.",
  site: "안전모를 쓰지 않은 장면 11개 중 A는 4개, B는 5개를 찾아냈습니다. 이 영상에 맞춰 판정 기준을 조정했습니다.",
  helmet:
    "같은 작업자가 안전모를 쓴 장면 16개를 A와 B 모두 정확히 판정했습니다.",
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
  ui("note").textContent =
    notes[k] || "연구를 위해 연출한 영상입니다. 시간은 영상이 시작된 순간부터 잽니다.";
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
  const response = await fetch("media/" + k + ".mp4");
  if (!response.ok) throw Error();
  if (src) URL.revokeObjectURL(src);
  vid.onloadeddata = () => {
    sceneState("ready");
    describeScene();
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
