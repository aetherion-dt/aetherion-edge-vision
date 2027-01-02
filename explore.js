// The URL carries only predefined filter names. No free text, media or camera requests.
(() => {
  "use strict";
  const rows = window.demoTasks,
    questions = window.demoQuestions,
    { tags, inputs, kinds, find } = window.demoFinder,
    dir = new URL("./", location.href).href,
    $ = (id) => document.getElementById("x" + id);
  const locale = () =>
    ["en", "ko", "ja"].indexOf(document.documentElement.lang);
  const tr = (en, ko, ja) => [en, ko, ja][locale()] || en;
  const a11y = (element, label) => element.setAttribute("aria-label", label);
  const illustrations = {
    busShelter: ["previews/field-depot.jpg", "MEVA · MUTC", "Kitware, Inc. & IARPA · CC BY 4.0"],
    sionMast: ["previews/field-sion.jpg", "PTZcalDB", "Gilbert Maître · CC BY 4.0 · ©swisstopo"],
    streetSurround: ["previews/field-drive.jpg", "3D · FZI-AURA", "FZI Forschungszentrum Informatik · Polley et al. · CC BY-SA 4.0"],
    streetStyles: ["previews/field-styles-drive.jpg", "3D · FZI-AURA", "FZI Forschungszentrum Informatik · Polley et al. · CC BY-SA 4.0"],
    warehouseFlight: ["previews/field-warehouse.jpg", "3D · MD21", "THUIL · Awasthi et al. · CC BY 4.0"],
    droneLenses: ["previews/field-lenses.jpg", "3D · H20T", "KIOS · Vasileiadis et al. · CC BY 4.0"],
    dronePlaza: ["previews/field-plaza.jpg", "3D · LiDAR", "JB3D · Hermann et al. · CC BY 4.0"],
    tallinnRobot: ["previews/field-tallinn.jpg", "3D · 25 fps", "Sillerkiil · CC BY-SA 4.0 · Maa- ja Ruumiamet"],
    canopySight: ["previews/field-songdo.jpg", "Open City", "Fonod et al. · CC BY 4.0 · © OSM"],
    dronePair: ["previews/field-flight.jpg", "3D · Vicon", "Rosner et al. · CC BY 4.0"],
    lobbyCrossing: ["previews/field-atrium.jpg", "CMU · 3D", "TBDLab Admin · CC BY 4.0"],
    streetDepth: ["previews/field-market.jpg", "RGB-D", "CrowdBot v2 · CC BY 4.0"],
    ringTracks: ["previews/field-frick.jpg", "3D", "Espadaler-Clapés et al. · CC BY 4.0 · © OSM"],
    lotFlight: ["previews/field-parking.jpg", "3D", "Lukas Sevcik · CC BY 4.0"],
    fieldCoverage: ["previews/field-corner.jpg", "3D · A/B", "NavWareSet · CC BY 4.0"],
    indoorSight: ["previews/field-campus.jpg", "IFC · PTZ", "SmartlivingEPC · CC BY 4.0"],
    rampGap: ["previews/field-chicago.jpg", "Open City", "Sea Cow · CC BY-SA 4.0 · © OSM"],
    streetRobot: ["previews/field-tokyo.jpg", "Open City", "Basile Morin · CC BY-SA 4.0 · © OSM"],
    signs: ["previews/signs-preview.jpg", "AddArt · Rennes", "Vincent Ogloblinsky · AddArt Billboards · CC BY 4.0"],
    retry: ["industry/usb-pair.jpg", "REBOOT · USB-A", "Owusu Ofori-Ampofo et al. · REBOOT · CC BY 4.0"],
    boardReturn: ["previews/board-preview.jpg", "3D · Ep. 5", "Humanola · CC BY 4.0"],
    handTransfer: ["previews/pieces-preview.jpg", "3D · Ep. 4", "Humanola · CC BY 4.0"],
    industry: ["previews/cable-preview.jpg", "RGB-D · Ep. 2", "Paddy Data · CC BY 4.0"],
    split: [
      "watch/G424.jpg",
      "G424",
      "MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0",
    ],
    field: ["hall.jpg", "Kwasa Damansara Station", "Slleong · CC0"],
    smoke: ["windsor.jpg", "Windsor", "Marius Nilsen · CC BY 3.0"],
    pose: [
      "alert-pose-backward.png",
      "GMDCSA-24",
      "Alam et al. · GMDCSA-24 v2.0 · CC BY 4.0",
    ],
    hat: [
      "focus/bridge-thumb.jpg",
      "Hämeensilta",
      "Mikael Maffei / Sounds of Changes · CC BY 3.0",
    ],
    truck: ["tipper.jpg", "NewAsphaltToleBi", "Ds02006 · Public domain"],
  };
  // These demos use the same camera or recording.
  illustrations.flame = illustrations.smoke;
  illustrations.watch = ["watch/G423.jpg", "G423", illustrations.split[2]];
  const icons = {
    coverage: "M3 5h13v14H3zM16 10l5-3v10l-5-3zM7 12h5M9.5 9v6",
    motion: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10",
    robot: "M3 20h10M6 20v-6l6-7M4 13l6-8 4-1 5 4-2 3-5-4M16 14l1-3 4 1 1 3M6 16v.1",
    safety: "M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5zM9 12l2 2 4-5",
    people:
      "M7 19v-2a5 5 0 0 1 10 0v2M8.8 8a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0-6.4 0M6 3H3v4M18 3h3v4M6 21H3v-4M18 21h3v-4",
    tracking: "M3 7V3h4M17 3h4v4M3 17v4h4M17 21h4v-4M7 16l4-7 3 4 4-6M15 7h3v3",
    fall: "M3 18h18M8 12l5-3 5 6M11 10l-4-4M5 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4",
    ppe: "M3 16h18v3H3zM5 16v-2a7 7 0 0 1 5-7m4 0a7 7 0 0 1 5 7v2M10 11V5h4v6",
    fire: "M12 2c0 5-7 7-7 13a7 7 0 0 0 14 0c0-3-2-6-4-8 0 3-.4 4-1.3 4.5C15 7 13 4 12 2z",
    vehicle: "M4 12l2-6h12l2 6m-17 0h18v6H3zM6 15h1m10 0h1M6 18v2m12-2v2",
    channels: "M3 4h18v14H3zM12 4v14M3 11h18M8 21h8",
    compare: "M3 5h18v14H3zM12 3v18M6 10h3v5H6zM15 8h3v7h-3z",
    own: "M3 6h12v12H3zM15 10l6-4v12l-6-4zM9 15V9m-2.500 2.500L9 9l2.500 2.500",
    trust: "M4 20h16M6 16v-5m4 5V6m4 10v-7m4 7V4",
    start: "M12 3v11m-4-4 4 4 4-4M4 16v4h16v-4",
    all: "M4 6h16M4 12h16M4 18h16",
    arrow: "M4 12h16m-7-7 7 7-7 7",
    back: "M20 12H4m7 7-7-7 7-7",
    next: "m9 5 7 7-7 7",
  };
  function el(name, cs, txt) {
    const n = document.createElement(name);
    if (cs) n.className = cs;
    if (txt !== undefined) n.textContent = txt;
    return n;
  }
  function icon(key) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const path = document.createElementNS(svg.namespaceURI, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", icons[key]);
    svg.append(path);
    return svg;
  }
  function photo(key) {
    const [file] = illustrations[key],
      frame = el("span", "xPic xPic-" + key);
    const img = el("img");
    img.alt = "";
    img.src = "media/" + file;
    img.addEventListener(
      "error",
      () => {
        img.remove();
        frame.classList.add("xMissing");
        frame.append(icon("channels"));
      },
      { once: true },
    );
    frame.append(img);
    return frame;
  }
  const pictured = (key) => key === "desk" || Object.hasOwn(illustrations, key);
  const coverCache = new Map();
  function cover(key, subject) {
    if (coverCache.has(key)) return coverCache.get(key);
    const image = el("span", "xArt");
    image.setAttribute("aria-hidden", "true");
    if (key === "desk") {
      image.classList.add("xQuad");
      for (const id of ["hat", "smoke", "truck", "pose"])
        image.append(photo(id));
    } else if (key === "pose") {
      // Unmasked samples from the same public sprite as the fall player.
      // Eight 384 × 216 tiles per row. Center crops are for display only.
      const series = el("span", "xSequence");
      for (const [sample, mid] of [
        [12, 154],
        [19, 195],
        [21, 204],
      ]) {
        const window = el("span", "xMoment"),
          frame = photo("pose");
        const dx = (100 * ((sample % 8) * 384 + mid)) / 3072,
          dy = (100 * Math.floor(sample / 8)) / 12;
        frame.firstChild.style.transform =
          "translate(-" + dx + "%,-" + dy + "%)";
        window.append(
          frame,
          el("span", "xSeconds", (sample / 5).toFixed(2) + " s"),
        );
        series.append(window);
      }
      image.append(series, photo("pose"));
    } else if (illustrations[key]) image.append(photo(key));
    else {
      image.classList.add("xPlain");
      image.dataset.subject = subject;
      image.append(icon(subject));
    }
    coverCache.set(key, image);
    return image;
  }
  // The first sentence is enough to choose from a list.
  const brief = (text) =>
    text.match(/^.+?(?:[.!?](?=\s|$)|[。？！])/u)?.[0] || text;

  const query = $("Query"),
    desk = $("Desk"),
    grid = $("Grid"),
    menu = $("Topics"),
    source = $("Input"),
    mode = $("Kind");
  // Below this width the questions and their answer take turns on the screen.
  const narrow = matchMedia("(max-width:759px)");
  const topics = Object.fromEntries(questions.map((item) => [item.key, item]));
  topics.all = null;
  let topic, input, kind;
  function read() {
    const params = new URL(location.href).searchParams;
    const choice = (key, menu, none) => {
      const pick = params.get(key);
      return pick !== null && Object.hasOwn(menu, pick) ? pick : none;
    };
    topic = choice("topic", topics, "");
    input = choice("input", inputs, "all");
    kind = choice("mode", kinds, "all");
  }
  read();
  const snapshot = history.state?.explore,
    mark = location.hash.match(/^#demo-([a-zA-Z]+)$/)?.[1];
  if (snapshot?.zoom === false)
    $("Scale").setAttribute("aria-pressed", "false");
  if (typeof snapshot?.filter === "string")
    query.value = snapshot.filter.slice(0, 80);
  // A link to one card needs a list to show it in.
  if (mark && narrow.matches && !query.value && !topic)
    if (input === "all" && kind === "all") topic = "all";

  function url() {
    const u = new URL(location.href);
    u.hash = "";
    for (const [key, value] of Object.entries({
      topic,
      input: input === "all" ? "" : input,
      mode: kind === "all" ? "" : kind,
    })) {
      if (value) u.searchParams.set(key, value);
      else u.searchParams.delete(key);
    }
    u.searchParams.set("lang", document.documentElement.lang);
    return u;
  }
  // Only store the search in this history entry when a visitor follows a link.
  // Never put the typed string in a URL, storage key, log or network request.
  function remember(node) {
    const visible = !!node && grid.contains(node);
    const state = {
      zoom: $("Scale").getAttribute("aria-pressed") === "true",
      filter: query.value.slice(0, 80),
      key: visible ? node.dataset.key : null,
      top: visible ? node.getBoundingClientRect().top : null,
      fromList: history.state?.explore?.fromList,
    };
    const here = url();
    try {
      history.replaceState({ ...history.state, explore: state }, "", here);
    } catch {}
    if (!visible) return;
    // The shared header reads this address to open the list at the same card.
    here.hash = "demo-" + node.dataset.key;
    try {
      sessionStorage.setItem(dir + "list", here.href);
    } catch {}
  }

  const personal = () =>
    input === "camera" || input === "file" || topic === "own";
  function card(row, style, note, subject) {
    const mine = personal() && !!row.own;
    const copy = mine ? row.own : row.text;
    const [title, text] = copy[locale()] || copy[0];
    const path = personal() && row.ownPath ? row.ownPath : row.to;
    const link = el("a", style);
    link.id = "demo-" + row.key;
    link.dataset.key = row.key;
    link.dataset.kind = row.kind;
    const dest = new URL(path, document.baseURI);
    if (personal() && row.key === "zoom")
      dest.searchParams.set("input", input === "camera" ? "camera" : "file");
    dest.searchParams.set("lang", document.documentElement.lang);
    if (path.startsWith("motion-stage/") || path.startsWith("street/") || path.startsWith("field-view/"))
      dest.searchParams.set("theme", document.documentElement.classList.contains("day") ? "light" : "dark");
    link.href = path.split(/[?#]/)[0] + dest.search + dest.hash;
    const info = el("span", "xInfo");
    if (note) info.append(el("span", "xNote", note));
    const name = el("span", "xName");
    name.append(el("strong", "", title));
    if (style !== "xPick") name.append(icon("arrow"));
    info.append(name);
    if (style === "xPick" || style === "xRow")
      info.append(
        el("span", "xCaption", style === "xPick" ? text : brief(text)),
      );
    const line = el("span", "xLine");
    line.append(el("span", "xMark", tr(...kinds[row.kind])));
    const sources = Object.entries(inputs).filter(
      ([key]) => key !== "all" && row.sources.includes(key[0]),
    );
    const marks =
      row.sources === "d" || row.sources === "p"
        ? []
        : input !== "all"
          ? [inputs[input]]
          : sources
              .filter(([key]) => !personal() || key === "file" || key === "camera")
              .map(([, labels]) => labels);
    if (marks.length)
      line.append(
        el("span", "xFormats", marks.map((labels) => tr(...labels)).join(" · ")),
      );
    info.append(line);
    if (style === "xPick") {
      const go = el("span", "xGo", tr("Open", "데모 열기", "デモを開く"));
      go.append(icon("arrow"));
      info.append(go);
    }
    if (style === "xPick" && !mine && pictured(row.key))
      link.append(cover(row.key));
    if (style === "xTile") link.append(cover(row.key, subject));
    link.append(info);
    return link;
  }
  // The first question that recommends a demo. It decides the group in the full list.
  const home = new Map();
  for (const { key, picks } of questions)
    for (const pick of picks) if (!home.has(pick)) home.set(pick, key);
  const byKey = new Map(rows.map((row) => [row.key, row]));
  function answers({ key, picks }) {
    const first = picks.map((pick) => byKey.get(pick));
    return [
      ...first,
      ...rows.filter(
        (row) =>
          !first.includes(row) &&
          (row.tags.includes(key) ||
            (key === "own" && /[cf]/.test(row.sources))),
      ),
    ];
  }
  const count = (n) =>
    tr(n === 1 ? "1 demo" : n + " demos", "데모 " + n + "개", "デモ " + n + "件");

  let shown;
  function render() {
    const typed = query.value.trim();
    const question = typed ? null : topics[topic];
    if (question) dispatchEvent(new CustomEvent("visiontopic", {detail: topic}));
    const filtered = input !== "all" || kind !== "all";
    const everything = !typed && !question && !filtered;
    const result = typed ? find(typed) : null;
    const hits = (
      typed ? result.rows : question ? answers(question) : rows
    ).filter(
      (row) =>
        (input === "all" || row.sources.includes(input[0])) &&
        (kind === "all" || kind === row.kind),
    );
    const n = hits.length;
    shown = everything && topic !== "all" ? "ask" : "list";
    desk.dataset.view = shown;
    desk.dataset.scope = question ? "question" : everything ? "all" : "some";
    desk.toggleAttribute("data-filtered", filtered);
    desk.toggleAttribute("data-empty", !n);
    for (const link of menu.children) {
      const on =
        shown === "list" || !narrow.matches
          ? !typed && link.dataset.tag === (topic || (filtered ? "" : "all"))
          : false;
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    $("Ask").textContent = typed
      ? tr("Search results", "검색 결과", "検索結果")
      : question
        ? tr(...question.ask)
        : filtered
          ? [input, kind]
              .map((key, i) => (key === "all" ? "" : tr(...[inputs, kinds][i][key])))
              .filter(Boolean)
              .join(" · ")
          : tr("All demos", "전체 데모", "すべてのデモ");
    $("Summary").textContent = count(n);
    $("Near").hidden = !(result?.close && n);
    $("List").hidden = !topic && !filtered;
    $("Empty").hidden = n !== 0;
    $("Reset").hidden = !filtered && !typed;
    $("Scale").hidden = !everything || narrow.matches;
    $("Scale").textContent = tr("Zoom previews", "미리보기 확대", "拡大表示");
    grid.classList.toggle(
      "zoom",
      $("Scale").getAttribute("aria-pressed") === "true",
    );
    grid.replaceChildren(...(everything ? full() : some(hits, typed, question)));
    float();
  }
  function some(hits, typed, question) {
    const parts = [];
    let rest = hits;
    if ((typed || question) && hits.length) {
      parts.push(
        card(
          hits[0],
          "xPick",
          typed
            ? tr("Closest match", "가장 가까운 데모", "いちばん近いデモ")
            : tr("Start here", "먼저 볼 데모", "最初に見るデモ"),
        ),
      );
      rest = hits.slice(1);
    }
    // Demos chosen for the question first, then others on the same subject.
    const next = question
      ? rest.filter((row) => question.picks.includes(row.key))
      : rest;
    const others = rest.filter((row) => !next.includes(row));
    const group = (list, style, title) => {
      if (!list.length) return;
      const box = el("div", "xList");
      box.append(...list.map((row) => card(row, style)));
      if (title) parts.push(el("h3", "xMore", title));
      parts.push(box);
    };
    group(
      next,
      "xRow",
      parts.length &&
        tr(
          next.length + " more to try",
          "이어서 볼 데모 " + next.length + "개",
          "続けて見る " + next.length + "件",
        ),
    );
    group(
      others,
      "xRow xShort",
      tr(
        others.length + " more on this subject",
        "같은 주제의 다른 데모 " + others.length + "개",
        "同じテーマのほかのデモ " + others.length + "件",
      ),
    );
    return parts;
  }
  function full() {
    // A phone shows the questions first and the whole list as short rows.
    if (narrow.matches && topic !== "all") return [];
    const parts = [],
      seen = new Set(),
      tiles = narrow.matches
        ? []
        : questions.filter(({ key, picks }) => {
            const lead = picks[0];
            if (seen.has(lead) || (!["own", "safety"].includes(key) && !pictured(lead))) return false;
            seen.add(lead);
            return true;
          }),
      first = tiles.map(({ picks }) => picks[0]);
    if (tiles.length) {
      const showcase = el("div", "xShowcase");
      showcase.append(
        ...tiles.map(({ key, ask, picks }) =>
          card(byKey.get(picks[0]), "xTile", tr(...ask), key),
        ),
      );
      parts.push(showcase);
    }
    for (const { key, ask } of questions) {
      const others = rows.filter(
        (row) => home.get(row.key) === key && !first.includes(row.key),
      );
      if (!others.length) continue;
      const list = el("div", "xList");
      list.append(...others.map((row) => card(row, "xRow xShort")));
      parts.push(el("h3", "xMore", tr(...ask)), list);
    }
    return parts;
  }

  function populate() {
    const lang = document.documentElement.lang;
    const suffix = lang === "en" ? "" : "." + lang;
    const title = tr("Explore the demos", "데모 찾기", "デモを探す");
    document.title =
      (document.title.startsWith("[Offline] ") ? "[Offline] " : "") +
      title +
      " · Aetherion Edge Vision";
    $("Title").textContent = tr(
      "What would you like to find out?",
      "무엇이 궁금한가요?",
      "何を確かめたいですか？",
    );
    const description = tr(
      "Pick a question to find a demo. Browser AI, recorded model outputs and open research on distant people, hard hats, smoke, falls, traffic and multi-camera timing.",
      "궁금한 질문을 고르면 알맞은 데모를 추천합니다. 로봇이 물건을 놓친 순간부터 멀리 있는 사람, 안전모, 화재, 낙상, 차량까지 영상과 분석 결과를 함께 살펴보세요.",
      "質問を選ぶと、最初に見るデモが分かります。遠景の人物、ヘルメット、火災、転倒、車両、複数カメラの時刻を対象に、ブラウザ推論、保存済みの結果、研究資料を探せます。",
    );
    document.querySelector('meta[name="description"]').content = description;
    a11y(query, tr("Search the demos", "데모 검색", "デモを検索"));
    query.placeholder = tr(
      "Or type: smoke, webcam…",
      "직접 입력: 안전모, 연기, 웹캠…",
      "入力して検索：煙、カメラ…",
    );
    a11y(menu, tr("Choose a question", "질문 선택", "質問を選ぶ"));
    menu.replaceChildren(
      ...[...questions, { key: "all" }].map(({ key, ask }) => {
        const link = el("a", "xChip");
        link.dataset.tag = key;
        link.href = "explore.html?topic=" + key + "&lang=" + lang;
        const label = ask
          ? tr(...ask)
          : tr(
              "See all " + rows.length + " demos",
              "전체 데모 " + rows.length + "개 보기",
              "全" + rows.length + "件を見る",
            );
        link.append(icon(key), el("span", "", label), icon("next"));
        return link;
      }),
    );
    for (const [select, options, selected, name] of [
      [source, inputs, input, tr("Input source", "입력 선택", "入力の種類")],
      [mode, kinds, kind, tr("How it works", "실행 방식", "実行方法")],
    ]) {
      a11y(select, name);
      select.replaceChildren(
        ...Object.entries(options).map(
          ([key, labels]) => new Option(tr(...labels), key),
        ),
      );
      select.value = selected;
    }
    $("List").replaceChildren(
      icon("back"),
      tr("All questions", "질문 목록", "質問一覧"),
    );
    $("List").href = "explore.html?lang=" + lang;
    $("Reset").textContent = tr("Clear", "조건 지우기", "条件をクリア");
    $("Restart").textContent = tr(
      "Show all demos",
      "전체 데모 보기",
      "すべて表示",
    );
    $("Near").textContent = tr(
      "No demo matches every word. These are the closest.",
      "모든 낱말에 맞는 데모는 없어 가까운 순서로 보여 드립니다.",
      "すべての語に合うデモはないため、近い順に表示しています。",
    );
    $("Miss").textContent = tr(
      "No demos match",
      "일치하는 데모가 없습니다",
      "一致するデモがありません",
    );
    $("Suggest").textContent = tr(
      "Try another word, remove a filter or pick a question.",
      "다른 말로 바꾸거나 조건을 지우고, 질문에서 골라 보세요.",
      "別の語にするか、条件を外すか、質問から選んでください。",
    );
    $("Up").lastElementChild.textContent = tr("Top", "맨 위로", "上へ");
    $("Hint").textContent = tr(
      "Research only. Never use for safety decisions.",
      "연구용입니다. 실제 안전 판정에 사용하지 마세요.",
      "研究用です。実際の安全判断には使用しないでください。",
    );
    $("Use").textContent = tr(
      "Search runs in this tab. Saved results open without running a model. To run AI, open a demo and start the model. Its first download may require a network connection. Choose only media you have permission to use.",
      "검색은 이 탭 안에서만 처리합니다. 저장된 결과는 모델을 실행하지 않고 바로 열립니다. AI는 데모를 열고 직접 시작하세요. 첫 모델 다운로드에는 인터넷 연결이 필요할 수 있습니다. 사용 권한이 있는 영상만 선택하세요.",
      "検索はこのタブの中で行います。保存済みの結果はモデルを動かさずに開きます。AIはデモを開いてから開始してください。初回はモデルの取得に通信が必要な場合があります。使用許可のある映像だけを選んでください。",
    );
    $("Source").textContent =
      tr("Preview credits", "미리보기 출처", "プレビューの出典") +
      " · " +
      [...new Set(Object.values(illustrations))]
        .map(([, label, by]) => label + " — " + by)
        .join(" / ");
    const repo =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
    for (const [key, file, label] of [
      [
        "Credits",
        "media/SOURCES",
        tr("Sources and edits", "출처와 편집 내역", "出典と編集内容"),
      ],
      [
        "Guide",
        "docs/hardware",
        tr("Hardware and setup", "장치와 설치 안내", "機器と導入手順"),
      ],
      [
        "Setup",
        "README",
        tr("Project on GitHub", "GitHub 프로젝트", "GitHubで見る"),
      ],
    ]) {
      $(key).textContent = label + " ↗";
      $(key).href = repo + file + suffix + ".md";
    }
    $("Browse").hidden = false;
    render();
  }

  // A chosen question replaces the list on a phone, so Back returns to the list.
  function choose(next) {
    const leaving = shown === "ask" && narrow.matches;
    query.value = "";
    if (leaving) {
      remember();
      topic = next;
      try {
        history.pushState({ explore: { fromList: true } }, "", url());
      } catch {}
    } else {
      topic = next;
      remember();
    }
    render();
    if (narrow.matches) scrollTo(0, 0);
    else if (desk.querySelector(".xAnswer").getBoundingClientRect().top < 0)
      desk.querySelector(".xBody").scrollIntoView({ block: "start" });
    $("Ask").focus({ preventScroll: true });
  }
  function questionList() {
    if (history.state?.explore?.fromList) return history.back();
    topic = "";
    input = kind = source.value = mode.value = "all";
    query.value = "";
    remember();
    render();
    scrollTo(0, 0);
  }
  function reset() {
    if (!topics[topic]) topic = narrow.matches ? "all" : "";
    kind = input = mode.value = source.value = "all";
    query.value = "";
    remember();
    render();
  }
  function float() {
    $("Up").hidden = scrollY < Math.max(700, innerHeight);
  }
  function top() {
    document.documentElement.scrollTo(0, 0);
    // Focusing the field on a phone would open the keyboard over the list.
    if (matchMedia("(pointer:fine)").matches)
      query.focus({ preventScroll: true });
  }
  menu.addEventListener("click", (event) => {
    const link = event.target.closest("[data-tag]");
    if (
      !link ||
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    choose(link.dataset.tag);
  });
  $("List").addEventListener("click", (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    questionList();
  });
  source.addEventListener("change", () => {
    input = source.value;
    remember();
    render();
  });
  mode.addEventListener("change", () => {
    kind = mode.value;
    remember();
    render();
  });
  query.addEventListener("input", () => {
    // Typing asks a new question across every demo.
    if (query.value.trim() && topics[topic]) topic = "";
    render();
  });
  $("Scale").addEventListener("click", () => {
    const zoom = grid.classList.toggle("zoom");
    $("Scale").setAttribute("aria-pressed", String(zoom));
  });
  $("Reset").addEventListener("click", () => {
    reset();
    if (!narrow.matches) query.focus();
  });
  $("Restart").addEventListener("click", () => {
    topic = "all";
    reset();
    scrollTo(0, 0);
    $("Ask").focus({ preventScroll: true });
  });
  $("Up").addEventListener("click", (event) => {
    event.preventDefault();
    top();
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      document.querySelector("#demo-menu")?.hasAttribute("open")
    )
      return;
    if (event.target === query) {
      if (event.key === "Enter") {
        event.preventDefault();
        grid.querySelector("a")?.focus();
      } else if (event.key === "Escape" && query.value) {
        event.preventDefault();
        query.value = "";
        remember();
        render();
      }
      return;
    }
    if (
      event.key === "/" &&
      event.target !== source &&
      event.target !== mode &&
      event.target.id !== "demo-menu"
    ) {
      event.preventDefault();
      document.documentElement.scrollTo(0, 0);
      query.focus({ preventScroll: true });
    }
  });
  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const a = event.composedPath().find((n) => n instanceof HTMLAnchorElement);
    if (a && a.origin === location.origin) remember(a);
  });
  window.addEventListener("scroll", float, { passive: true });
  narrow.addEventListener("change", () => render());
  let language;
  window.addEventListener("visionlanguage", () => {
    if (language === document.documentElement.lang) return;
    language = document.documentElement.lang;
    populate();
  });
  window.addEventListener("popstate", () => {
    const state = history.state?.explore;
    read();
    source.value = input;
    mode.value = kind;
    query.value = typeof state?.filter === "string" ? state.filter : "";
    render();
  });
  // A return without a page cache has to recreate the filtered grid before
  // native scroll restoration. Restore the chosen card even after a resize.
  function restore() {
    const type = performance.getEntriesByType("navigation")[0]?.type;
    const back = type === "back_forward" && Number.isFinite(snapshot?.top);
    const key = back ? snapshot.key : mark;
    const card =
      key &&
      Array.from(grid.querySelectorAll("a")).find((n) => n.dataset.key === key);
    if (!card) return;
    const y = back
      ? Math.max(12, Math.min(snapshot.top, innerHeight - 90))
      : Math.max(12, (innerHeight - card.offsetHeight) / 2);
    card.focus({ preventScroll: true });
    window.scrollBy(0, card.getBoundingClientRect().top - y);
  }
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) requestAnimationFrame(restore);
    float();
  });
  new MutationObserver(() => {
    const theme = document.documentElement.classList.contains("day") ? "light" : "dark";
    for (const a of grid.querySelectorAll('a[href^="motion-stage/"],a[href^="field-view/"]')) {
      const url = new URL(a.href);
      url.searchParams.set("theme", theme);
      a.href = url.href;
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  language = document.documentElement.lang;
  populate();
})();
