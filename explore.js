// The URL carries only predefined filter names. No free text, media or camera requests.
(() => {
  "use strict";
  const rows = window.demoTasks,
    $ = (id) => document.getElementById("x" + id);
  const locale = () =>
    ["en", "ko", "ja"].indexOf(document.documentElement.lang);
  const tr = (en, ko, ja) => [en, ko, ja][locale()] || en;
  const a11y = (element, label) => element.setAttribute("aria-label", label);
  const tags = {
    all: ["All", "전체", "すべて"],
    people: ["People", "사람", "人物"],
    tracking: ["Tracking", "추적", "追跡"],
    fall: ["Falls", "쓰러짐", "転倒"],
    ppe: ["Hard hats", "안전모", "ヘルメット"],
    fire: ["Fire & smoke", "화재·연기", "火災・煙"],
    vehicle: ["Vehicles", "차량", "車両"],
    channels: ["Cameras", "관제", "複数映像"],
  };
  const inputs = {
    all: ["All inputs", "모든 입력", "すべての入力"],
    public: ["Public samples", "공개 자료", "公開サンプル"],
    file: ["My files", "내 파일", "手元のファイル"],
    camera: ["Webcam", "웹캠", "ウェブカメラ"],
    synthetic: ["Synthetic", "합성 입력", "合成データ"],
  };
  const kinds = {
    all: ["All modes", "모든 방식", "すべての方式"],
    run: ["Run AI here", "브라우저 추론", "ブラウザで推論"],
    saved: ["Replay results", "결과 재생", "結果を再生"],
    study: ["Study results", "연구 결과", "研究結果"],
    tool: ["Tools & guides", "도구·안내", "ツール・手順"],
  };
  const words = {
    fall: "falling fallen fall-down fall detection stumble 낙상 넘어짐 넘어지다 쓰러지다 넘어지는 転ぶ 転倒検出",
    fire: "fire flame smoke flames burn 불 불길 연기 화재 불꽃 火災 炎 煙",
    ppe: "helmet hardhat hard hat ppe protective gear safety 개인보호구 안전 장비 미착용 保護帽 未着用",
    people:
      "person people human pedestrians worker 사람 보행자 작업자 人物 歩行者",
    channels:
      "4 ch feeds camera monitor 4채널 모니터링 통합 관제 카메라 カメラ チャンネル",
    vehicle: "vehicle car truck automobile 차량 자동차 차 車両 自動車",
    tracking:
      "tracking tracker motion pose multi id 추적 다중 인원 트래킹 追跡 トラッキング",
    run: "live onnx ai WASM browser model inference local realtime 실시간 브라우저 추론 모델 AI 실행 リアルタイム 推論",
    saved:
      "precomputed predictions recorded replay 사전 추론 미리 계산 재생 녹화 事前計算 再生",
    study:
      "research evidence results evaluation metrics 연구 분석 실험 평가 검증 研究 検証",
    tool: "tutorial guide guidebook hands-on 도구 안내 도구 사용 手順 ガイド",
  };
  const illustrations = {
    zoom: [
      "zoom-preview.jpg",
      "C03",
      "NVIDIA · Physical AI Smart Spaces 2026 · CC BY 4.0",
    ],
    warehouse: [
      "warehouse/c16.jpg",
      "C16",
      "NVIDIA · Physical AI Smart Spaces 2026 · CC BY 4.0",
    ],
    crew: ["clock-s09-3.jpg", "S09", "Arman Keresh · IITU v1 · CC BY 4.0"],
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
  const icons = {
    people:
      "M7 19v-2a5 5 0 0 1 10 0v2M8.8 8a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0-6.4 0M6 3H3v4M18 3h3v4M6 21H3v-4M18 21h3v-4",
    tracking: "M3 7V3h4M17 3h4v4M3 17v4h4M17 21h4v-4M7 16l4-7 3 4 4-6M15 7h3v3",
    fall: "M3 18h18M8 12l5-3 5 6M11 10l-4-4M5 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4",
    ppe: "M3 16h18v3H3zM5 16v-2a7 7 0 0 1 5-7m4 0a7 7 0 0 1 5 7v2M10 11V5h4v6",
    fire: "M12 2c0 5-7 7-7 13a7 7 0 0 0 14 0c0-3-2-6-4-8 0 3-.4 4-1.3 4.5C15 7 13 4 12 2z",
    vehicle: "M4 12l2-6h12l2 6m-17 0h18v6H3zM6 15h1m10 0h1M6 18v2m12-2v2",
    channels: "M3 4h18v14H3zM12 4v14M3 11h18M8 21h8",
    arrow: "M4 12h16m-7-7 7 7-7 7",
  };
  const fold = (x) =>
    x
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\s\p{P}\p{S}]+/gu, "");
  const index = new Map(
    rows.map((row) => {
      const list = [
        row.key,
        row.to.split(/[?#]/)[0],
        row.aliases,
        ...row.text.flat(),
        ...(row.own || []).flat(),
        words[row.kind],
        ...kinds[row.kind],
      ];
      if (row.kind === "run") list.push("WebGPU");
      for (const tag of row.tags) list.push(...tags[tag], words[tag]);
      for (const [id, labels] of Object.entries(inputs))
        if (id !== "all" && row.sources.includes(id[0])) list.push(...labels);
      return [row, list.map(fold)];
    }),
  );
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
  const featured = new Set([...Object.keys(illustrations), "desk"]);
  const coverCache = new Map();
  function cover(key) {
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
    } else image.append(photo(key));
    coverCache.set(key, image);
    return image;
  }
  function card(row, large) {
    const personal = input === "camera" || input === "file";
    const copy = personal && row.own ? row.own : row.text;
    const [title, desc] = copy[locale()] || copy[0];
    const path = personal && row.ownPath ? row.ownPath : row.to;
    const link = el("a", large ? "xTile" : "xRow");
    link.dataset.key = row.key;
    link.dataset.kind = row.kind;
    const dest = new URL(path, document.baseURI);
    if (personal && row.key === "zoom") dest.searchParams.set("input", input);
    dest.searchParams.set("lang", document.documentElement.lang);
    link.href = path.split(/[?#]/)[0] + dest.search + dest.hash;
    const tag = el("span", "xMark", tr(...kinds[row.kind]));
    const info = el("span", "xInfo");
    const details = el("span", "xLine");
    details.append(tag);
    const sources = Object.entries(inputs)
      .filter(([key]) => key !== "all" && row.sources.includes(key[0]))
      .map(([, labels]) => tr(...labels));
    if (!row.sources.includes("p") || row.sources.length > 1) {
      const marks =
        row.sources === "d"
          ? []
          : input === "all"
            ? sources
            : [tr(...inputs[input])];
      if (marks.length)
        details.append(el("span", "xFormats", marks.join(" · ")));
    }
    info.append(details);
    const main = el("span", "xName");
    main.append(el("strong", "", title), icon("arrow"));
    info.append(main, el("span", "xCaption", desc));
    if (!personal && featured.has(row.key)) link.append(cover(row.key));
    else {
      const symbol = el("span", "xSymbol");
      symbol.dataset.subject = row.tags[0];
      symbol.append(icon(row.tags[0]));
      link.append(symbol);
    }
    link.append(info);
    return link;
  }
  const query = $("Query"),
    grid = $("Grid"),
    topicBar = $("Topics"),
    source = $("Input"),
    mode = $("Kind");
  const snapshot = history.state?.explore;
  const params = new URL(location.href).searchParams;
  function choice(key, menu) {
    const pick = params.get(key);
    return Object.hasOwn(menu, pick) && pick !== "all" ? pick : "all";
  }
  let topic = choice("topic", tags),
    input = choice("input", inputs),
    kind = choice("mode", kinds);
  if (snapshot?.zoom === false)
    $("Scale").setAttribute("aria-pressed", "false");
  if (typeof snapshot?.filter === "string")
    query.value = snapshot.filter.slice(0, 80);
  function url() {
    const u = new URL(location.href);
    for (const [key, value] of Object.entries({ topic, input, mode: kind })) {
      if (value === "all") u.searchParams.delete(key);
      else u.searchParams.set(key, value);
    }
    u.searchParams.set("lang", document.documentElement.lang);
    return u;
  }
  // Only store the search in this history entry when a visitor follows a link.
  // Never put the typed string in a URL, storage key, log or network request.
  function remember(node) {
    const visible = !!node && grid.contains(node);
    const state = {
      zoom: grid.classList.contains("zoom"),
      filter: query.value.slice(0, 80),
      key: visible ? node.dataset.key : null,
      top: visible ? node.getBoundingClientRect().top : null,
    };
    try {
      history.replaceState({ ...history.state, explore: state }, "", url());
    } catch {}
  }
  function render(resetURL) {
    const words = query.value.trim().split(/\s+/u).map(fold).filter(Boolean);
    const filtered =
      words.length || topic !== "all" || input !== "all" || kind !== "all";
    const hits = rows.filter(
      (row) =>
        (topic === "all" || row.tags.includes(topic)) &&
        (input === "all" || row.sources.includes(input[0])) &&
        (kind === "all" || kind === row.kind) &&
        words.every((word) => index.get(row).some((s) => s.includes(word))),
    );
    for (const btn of topicBar.children)
      btn.setAttribute("aria-pressed", String(btn.dataset.tag === topic));
    const n = hits.length;
    $("Summary").textContent = tr(
      n === 1 ? "1 activity" : n + " activities",
      "실험·도구 " + n + "개",
      n + "件",
    );
    $("Empty").hidden = n !== 0;
    $("Reset").hidden = !filtered && !query.value;
    $("Scale").hidden = !!filtered;
    $("Scale").textContent = tr("Zoom previews", "미리보기 확대", "拡大表示");
    grid.classList.toggle(
      "zoom",
      $("Scale").getAttribute("aria-pressed") === "true",
    );
    $("Hint").textContent = tr(
      "Research only. Never use for safety decisions.",
      "연구용입니다. 실제 안전 판정에 사용하지 마세요.",
      "研究用です。実際の安全判断には使用しないでください。",
    );
    const showcase = el("div", "xShowcase"),
      list = el("div", "xList");
    for (const row of hits) {
      const large = !filtered && featured.has(row.key);
      (large ? showcase : list).append(card(row, large));
    }
    const pieces = [];
    if (showcase.childElementCount)
      pieces.push(
        showcase,
        el(
          "h2",
          "xMore",
          tr(
            "More ways to explore",
            "다른 실험과 도구",
            "その他の実験とツール",
          ),
        ),
      );
    pieces.push(list);
    grid.replaceChildren(...pieces);
    if (resetURL) remember();
    float();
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
      "What would you like to try?",
      "무엇을 실험해 볼까요?",
      "試したいデモを探す",
    );
    const description = tr(
      "Explore browser AI, recorded model outputs and open research on distant people, hard hats, smoke, falls, traffic and multi-camera timing.",
      "원거리 사람, 안전모, 화재, 낙상, 차량, 다중 카메라를 주제로 브라우저 AI와 저장된 검출 결과, 연구 자료를 찾아보세요.",
      "遠景の人物、ヘルメット、火災、転倒、車両、複数カメラの時刻を対象に、ブラウザ推論、保存済みの結果、研究資料を探せます。",
    );
    document.querySelector('meta[name="description"]').content = description;
    a11y(query, tr("Search the demos", "데모 검색", "デモを検索"));
    query.placeholder = tr(
      "Search, e.g. smoke or WebGPU",
      "연기, 안전모, WebGPU 등으로 검색",
      "煙、ヘルメット、WebGPU などで検索",
    );
    a11y(topicBar, tr("Choose a topic", "주제 선택", "テーマを選ぶ"));
    const chips = Object.entries(tags).map(([key, labels]) => {
      const b = el("button", "xChip", tr(...labels));
      b.type = "button";
      b.dataset.tag = key;
      b.setAttribute("aria-controls", "xGrid");
      return b;
    });
    topicBar.replaceChildren(...chips);
    for (const [menu, options, selected, name] of [
      [source, inputs, input, tr("Input source", "입력 선택", "入力の種類")],
      [mode, kinds, kind, tr("How it works", "실행 방식", "実行方法")],
    ]) {
      a11y(menu, name);
      menu.replaceChildren(
        ...Object.entries(options).map(
          ([key, labels]) => new Option(tr(...labels), key),
        ),
      );
      menu.value = selected;
    }
    $("Reset").textContent = tr("Clear filters", "조건 지우기", "条件をクリア");
    $("Restart").textContent = tr(
      "Show all demos",
      "전체 데모 보기",
      "すべて表示",
    );
    $("Miss").textContent = tr(
      "No demos match",
      "일치하는 데모가 없습니다",
      "一致するデモがありません",
    );
    $("Suggest").textContent = tr(
      "Try another term or remove an input filter.",
      "검색어를 바꾸거나 입력 조건을 지워 보세요.",
      "検索語を変えるか、入力の条件を外してください。",
    );
    $("Up").lastElementChild.textContent = tr(
      "Filters",
      "검색 조건",
      "絞り込み",
    );
    $("Use").textContent = tr(
      "Search runs in this tab. A replay uses saved results. To run AI, open a demo and start the model. Its first download may require a network connection. Choose only media you have permission to use.",
      "검색은 이 탭 안에서만 처리합니다. 결과 재생은 미리 계산한 자료를 씁니다. 브라우저 추론은 데모를 열고 직접 시작하세요. 첫 모델 다운로드에는 인터넷 연결이 필요할 수 있습니다. 사용 권한이 있는 영상만 선택하세요.",
      "検索はこのタブの中で行います。結果の再生には計算済みのデータを使います。ブラウザ推論はデモを開いてから開始してください。初回はモデルの取得に通信が必要な場合があります。使用許可のある映像だけを選んでください。",
    );
    $("Source").textContent =
      tr("Preview credits", "미리보기 출처", "プレビューの出典") +
      " · " +
      Object.values(illustrations)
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
    $("Fallback").hidden = true;
    $("Browse").hidden = false;
    render(false);
  }
  function reset() {
    topic = kind = input = mode.value = source.value = "all";
    query.value = "";
    render(true);
    query.focus();
  }
  function float() {
    $("Up").hidden = scrollY < Math.max(390, innerHeight * 0.75);
  }
  function top() {
    document.documentElement.scrollTo(0, 0);
    query.focus({ preventScroll: true });
  }
  topicBar.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-tag]");
    if (!chip) return;
    topic = chip.dataset.tag;
    render(true);
  });
  source.addEventListener("change", () => {
    input = source.value;
    render(true);
  });
  mode.addEventListener("change", () => {
    kind = mode.value;
    render(true);
  });
  query.addEventListener("input", () => render(false));
  $("Scale").addEventListener("click", () => {
    const zoom = grid.classList.toggle("zoom");
    $("Scale").setAttribute("aria-pressed", String(zoom));
  });
  $("Reset").addEventListener("click", reset);
  $("Restart").addEventListener("click", reset);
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
        render(true);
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
      top();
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
  window.addEventListener("visionlanguage", populate);
  // A return without a page cache has to recreate the filtered grid before
  // native scroll restoration. Restore the chosen card even after a resize.
  function restore() {
    if (
      performance.getEntriesByType("navigation")[0]?.type !== "back_forward" ||
      !snapshot?.key ||
      !Number.isFinite(snapshot.top)
    )
      return;
    const card = Array.from(grid.querySelectorAll("a")).find(
      (n) => n.dataset.key === snapshot.key,
    );
    if (!card) return;
    const y = Math.max(12, Math.min(snapshot.top, innerHeight - 90));
    card.focus({ preventScroll: true });
    window.scrollBy(0, card.getBoundingClientRect().top - y);
  }
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) requestAnimationFrame(restore);
    float();
  });
  if (window.visionText) populate();
})();
