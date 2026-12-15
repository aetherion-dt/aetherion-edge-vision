// Opt-in, fixed public clips only. The live panel keeps up to 60 s of
// anonymous timings in this tab. It never reads frames or handles devices.
const sets = ["1234", "124", "134", "234", "14", "24", "34"];
const copy = {
  excluded: [
    "Channel off for this run",
    "이번 실행에서 제외한 채널",
    "今回の計測には使用しません",
  ],
  title: [
    "How often is each feed sampled with a dedicated pose worker?",
    "자세 추론을 분리하면 다른 영상도 더 자주 분석할 수 있을까요?",
    "姿勢の推論を分けると、ほかの映像の処理頻度はどう変わる？",
  ],
  intro: [
    "Live browser inference · public clips only · 1× · WASM",
    "브라우저 실시간 추론 · 공개 영상만 사용 · 1배속 · WASM",
    "ブラウザ内で推論・公開映像のみ・等速・WASM",
  ],
  one: ["1 worker", "워커 1개", "ワーカー1つ"],
  two: ["2 workers", "워커 2개", "ワーカー2つ"],
  oneHint: [
    "One worker takes turns across the selected channels.",
    "워커 하나가 선택한 채널을 차례로 처리합니다.",
    "1つのワーカーが選択したチャンネルを順番に処理します。",
  ],
  twoHint: [
    "Worker 2 processes pose alone. Worker 1 takes turns across the other channels. This can use more CPU and memory.",
    "워커 2는 자세만 분석합니다. 워커 1은 나머지 채널을 차례로 처리합니다. CPU와 메모리 사용량이 늘 수 있습니다.",
    "ワーカー2は姿勢専用です。ワーカー1がほかのチャンネルを順番に処理します。CPUやメモリの使用量が増える場合があります。",
  ],
  order: ["Worker", "워커", "ワーカー"],
  fire: ["Fire", "화재", "火災"],
  vehicle: ["Vehicle", "차량", "車両"],
  ppe: ["Hard hats", "안전모", "ヘルメット"],
  pose: ["Pose", "자세", "姿勢"],
  choose: ["Clips", "영상 구성", "映像の組み合わせ"],
  setup: ["Open setup", "이 구성 열기", "この構成を開く"],
  clear: [
    "Changing the setup restarts the page. Select Start AI to run it.",
    "구성을 바꾸면 처음부터 다시 엽니다. AI 시작을 눌러 실행하세요.",
    "構成を変えると画面がリセットされます。「AI 開始」で実行できます。",
  ],
  results: [
    "See recorded comparisons ↗",
    "사전 측정 결과 비교 ↗",
    "計測済みの結果を見る ↗",
  ],
  switch: ["Change the number of workers", "워커 수 전환", "ワーカー数を変更"],
  time: ["Timestamps", "시각 기준", "時刻の基準"],
  frame: ["Input frame", "입력 프레임 시각", "入力フレーム時刻"],
  playhead: ["Playhead", "재생 위치", "再生位置"],
  gap: [
    "Frame timestamps unavailable. Select Playhead.",
    "프레임 시각을 읽을 수 없습니다. 재생 위치를 선택하세요.",
    "フレーム時刻を取得できません。再生位置を選んでください。",
  ],
  twice: ["At least twice / 1 s", "1초에 두 번 이상", "1秒間に2回以上"],
  once: ["At least once", "한 번 이상", "1回以上"],
  shown: ["Score shown", "점수 표시율", "スコア表示率"],
  fresh: ["New scores", "새 점수", "新規スコア"],
  taken: ["Updates", "갱신", "更新"],
  wait: [
    "Waiting for a full interval",
    "측정할 구간을 기다리는 중",
    "測定区間を待っています",
  ],
  span: ["Available starts", "시작 가능 시간", "開始できる時間"],
  valid: ["Eligible updates", "판독 가능 횟수", "判定可能な更新"],
  seconds: ["s", "초", "秒"],
  legend: [
    "Each tick marks an update in the past 6 s. The numbers cover up to 60 s, including warm-up. Sampling shares count the possible starts of a continuous one-second window with distinct timestamps. The pose share includes reused scores among eligible updates. No event accuracy is measured.",
    "눈금은 최근 6초간 화면이 갱신된 시점입니다. 수치는 준비 시간을 포함한 최근 최대 60초 기준입니다. 영상이 반복되지 않는 1초 구간의 시작 시각 중 서로 다른 시점의 영상을 한 번 이상 또는 두 번 이상 받은 비율입니다. 자세는 판독 가능한 갱신 중 이전 점수까지 포함해 점수가 보인 비율입니다. 사건 탐지 정확도는 측정하지 않습니다.",
    "目盛りは直近6秒の画面更新を示します。数値は準備中を含む直近最大60秒間の集計です。映像の繰り返しをまたがない1秒区間について、異なる時刻の映像を1回以上、または2回以上取得できた開始時刻の割合です。姿勢は、判定可能な更新のうち前回分を含めスコアが表示された割合です。検出精度は評価していません。",
  ],
};
const names = ["fire", "vehicle", "ppe", "pose"];
const text = (k) =>
  copy[k][{ en: 0, ko: 1, ja: 2 }[document.documentElement.lang] ?? 0];
function pct(num, den) {
  if (!den) return "—";
  const share = (100 * num) / den;
  if (num && share < 0.05) return "<0.1%";
  if (num < den && share >= 99.95) return ">99.9%";
  return share.toFixed(1) + "%";
}
const node = (id) => document.getElementById(id);

export async function install(query, clips) {
  const feeds = sets.includes(query.get("feeds")) ? query.get("feeds") : "1234";
  const count = query.get("workers") === "2" ? 2 : 1;
  const group = /^[1-4]$/.test(query.get("block")) ? query.get("block") : "1";
  const order = clips.map((k, i) =>
    feeds.includes(String(i + 1)) ? k : "off",
  );
  const assigned = (i) => (count === 2 && i === 3 ? 2 : 1);
  let basis = query.get("basis") === "playhead" ? "playhead" : "frame";
  const root = document.createElement("section");
  root.id = "workerLab";
  root.setAttribute("aria-labelledby", "wkTitle");
  root.setAttribute("translate", "no");
  root.innerHTML = `<div class="wk-head"><div><small data-w="intro"></small><h2 id="wkTitle" data-w="title"></h2></div><a id="wkResults" data-w="results"></a></div>
 <form class="wk-picker"><nav id="wkModes"><a data-w="one"></a><a data-w="two"></a></nav>
 <label><span data-w="choose"></span><select id="wkFeeds"></select></label><button id="wkApply" data-w="setup" type="submit"></button>
 <label><span data-w="time"></span><select id="wkTime"><option value="frame" data-w="frame"></option><option value="playhead" data-w="playhead"></option></select></label></form>
 <p><span id="wkHint"></span> <span data-w="clear"></span></p>
 <div id="wkBoard"></div><p id="wkNoTime" data-w="gap" hidden></p><small data-w="legend"></small>`;
  const cards = [...feeds].map((d) => {
    const ch = Number(d);
    const cell = document.createElement("div");
    cell.dataset.channel = d;
    cell.dataset.worker = assigned(ch - 1);
    cell.innerHTML = `<div><b>0${ch}　<span data-w="${names[ch - 1]}"></span></b><small><span data-w="order"></span> ${cell.dataset.worker}</small></div>
   <div><span data-w="${ch === 4 ? "shown" : "twice"}"></span><strong class="wk-main">—</strong></div>
   <div><span data-w="${ch === 4 ? "fresh" : "once"}"></span><b class="wk-minor">—</b></div>
   <canvas width="520" height="38" aria-hidden="true"></canvas>
   <div><small class="wk-span"></small><small class="wk-n"></small></div>`;
    root.querySelector("#wkBoard").append(cell);
    const get = (s) => cell.querySelector(s);
    return {
      ch,
      cell,
      ctx: get("canvas").getContext("2d"),
      main: get(".wk-main"),
      minor: get(".wk-minor"),
      n: get(".wk-n"),
      span: get(".wk-span"),
    };
  });
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "worker-test.css";
  await new Promise((resolve, reject) => {
    css.onload = resolve;
    css.onerror = () => reject(new Error("worker-test.css"));
    document.head.append(css);
  });
  document.body.classList.add("wk-mode");
  node("slotPanel").before(root);
  const feedChoice = node("wkFeeds");
  for (const k of sets) feedChoice.add(new Option(k, k));
  feedChoice.value = feeds;
  node("wkTime").value = basis;
  const languageKey = () => document.documentElement.lang;
  function results() {
    return (
      "timing.html?" +
      new URLSearchParams({
        lang: languageKey(),
        feeds,
        workers: count,
        basis,
        block: group,
      }) +
      "#workers"
    );
  }
  function runUrl(set, n) {
    return (
      "dispatch.html?" +
      new URLSearchParams({
        clip: "cadence",
        study: "workers",
        lang: languageKey(),
        feeds: set,
        workers: n,
        block: group,
        basis,
      })
    );
  }
  function links() {
    node("wkResults").href = node("compareTiming").href = results();
    [...node("wkModes").children].forEach((a, i) => {
      a.href = runUrl(feeds, i + 1);
      if (i + 1 === count) a.setAttribute("aria-current", "page");
    });
  }
  root.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    if (sets.includes(feedChoice.value) && feedChoice.value !== feeds)
      location.assign(runUrl(feedChoice.value, count));
  };
  node("wkApply").disabled = true;
  feedChoice.onchange = () => {
    node("wkApply").disabled = feedChoice.value === feeds;
  };
  node("wkTime").onchange = () => {
    basis = node("wkTime").value;
    const url = new URL(location.href);
    url.searchParams.set("basis", basis);
    history.replaceState(history.state, "", url);
    links();
    paint(active, true);
  };
  let rows = [],
    active = false,
    previous = -Infinity;
  function language() {
    document
      .querySelectorAll(".wk-muted")
      .forEach((el) => (el.textContent = text("excluded")));
    root
      .querySelectorAll("[data-w]")
      .forEach((el) => (el.textContent = text(el.dataset.w)));
    node("wkModes").setAttribute("aria-label", text("switch"));
    node("wkHint").textContent = text(count === 2 ? "twoHint" : "oneHint");
    for (const opt of feedChoice.options)
      opt.textContent = [...opt.value]
        .map((k) => text(names[Number(k) - 1]))
        .join(" · ");
    links();
    paint(active, true);
  }
  function lock() {
    [...node("wkModes").children][count - 1].onclick = (e) =>
      e.preventDefault();
    document.querySelectorAll("#screens article").forEach((el, i) => {
      if (order[i] !== "off") return;
      el.classList.add("wk-off");
      el.querySelector(".expand").disabled = true;
      const note = document.createElement("span");
      note.className = "wk-muted";
      el.querySelector(".view").append(note);
    });
    for (const id of ["adaptive", "recover", "gpu", "evidence", "visual"])
      node(id).checked = false;
    for (const id of [
      "policy",
      "adaptive",
      "normal",
      "recover",
      "gpu",
      "evidence",
      "metadata",
      "visual",
      "gap",
    ])
      node(id).disabled = true;
    node("policy").value = "round";
    node("normal").checked = node("metadata").checked = true;
  }
  function record(row, segment, frameUS) {
    rows.push({
      channel: row.channel,
      segment,
      at: row.shown,
      head: row.media,
      pts: frameUS === null ? null : frameUS / 1e6,
      eligible: row.eligible,
      kind: row.kind,
    });
    if (rows.length > 8192) rows.shift();
  }
  function clear() {
    rows = [];
    paint(false, true);
  }
  function paint(running, force = false) {
    const now = performance.now();
    if (!force && running === active && now - previous < 230) return;
    active = running;
    previous = now;
    while (rows.length && rows[0].at <= now - 60000) rows.shift();
    let missing = false;
    for (const card of cards) {
      const { ch, cell, ctx, main, minor, n, span } = card;
      const subset = rows.filter((r) => r.channel === ch);
      n.textContent = text("taken") + " " + subset.length;
      if (ch === 4) {
        const eligible = subset.filter((r) => r.eligible).length;
        const recent = subset.filter((r) => r.kind === "new").length;
        const reused = subset.filter((r) => r.kind === "reused").length;
        main.textContent = pct(recent + reused, eligible);
        minor.textContent = String(recent);
        span.textContent = text("valid") + " " + eligible;
      } else {
        const absent = basis === "frame" && subset.some((r) => r.pts === null);
        missing ||= absent;
        const [den, one, two] = absent
          ? [0, 0, 0]
          : SlotOrder.counts(
              subset.map((r) => ({
                channel: ch,
                segment: r.segment,
                media: basis === "playhead" ? r.head : r.pts,
              })),
              ch,
              1000,
            );
        main.textContent = pct(two, den);
        minor.textContent = pct(one, den);
        span.textContent = den
          ? text("span") + " " + (den / 1e6).toFixed(1) + text("seconds")
          : absent
            ? "—"
            : text("wait");
      }
      ctx.clearRect(0, 0, 520, 38);
      ctx.fillStyle = getComputedStyle(cell).getPropertyValue("--tick");
      for (const r of subset) {
        if (r.at > now - 6000)
          ctx.fillRect(
            2 + Math.round(((6000 - now + r.at) * 513) / 6000),
            5,
            4,
            28,
          );
      }
    }
    node("wkNoTime").hidden = !missing;
  }
  return {
    order,
    count,
    assigned,
    results,
    language,
    lock,
    record,
    clear,
    paint,
  };
}
