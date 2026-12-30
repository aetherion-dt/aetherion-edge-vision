(() => {
  const $ = (k) => document.getElementById(k),
    main = $("studio"),
    args = new URLSearchParams(location.search);
  const outdoor = ["deck", "rig", "puri", "gate"];
  const fieldKeys = ["warehouse", "mdina", "antenna"];
  const library = [
    ...distanceScenes.map((s) => [s.file, s.title, "원거리 현장", s.credit]),
    ...[
      [
        "windsor",
        "윈저 주차장 차량 화재",
        "원거리 화재",
        "Marius Nilsen · CC BY 3.0",
      ],
      [
        "grozny",
        "그로즈니 야간 건물 화재",
        "원거리 화재",
        "Media News · CC BY 3.0",
      ],
    ],
    ["tipper", "덤프트럭", "도로와 주차장", "Ds02006 · Public domain"],
    ["garage", "기계식 주차장", "도로와 주차장", "Rameshng · CC BY-SA 3.0"],
    ["paver", "도로 포장 작업", "도로와 주차장", "Alexis Jazz · CC BY 4.0"],
    [
      "asphalt",
      "시야가 흐린 도로",
      "도로와 주차장",
      "Antti Makkonen · Sounds of Changes · CC BY 3.0",
    ],

    [
      "warehouse",
      "창사 창고 화재 연기",
      "산업현장",
      "Huangdan2060 · CC BY 3.0",
    ],
    ["mdina", "몰타 공사장 원경", "산업현장", "Frank Vincentz · CC BY-SA 3.0"],
    ["antenna", "옥상 안테나 작업", "산업현장", "Acabashi · CC BY-SA 4.0"],
    ...researchScenes.map((s) => [
      s.file,
      s.title,
      { fire: "불꽃", ppe: "안전모", fall: "자세" }[s.mode],
      s.credit,
    ]),
    ["deck", "건설 현장 원경", "여러 사람", "Acabashi · CC BY-SA 4.0"],
    ["rig", "나뭇잎 가림 현장", "여러 사람", "Acabashi · CC BY-SA 4.0"],
    [
      "puri",
      "야간 이륜차 주차장",
      "여러 사람",
      "Government of Odisha · CC BY 4.0",
    ],
    ["gate", "주차 차단기", "차량", "Sounds of Changes · CC BY 3.0"],

    ["works", "건설 현장", "여러 사람", "Acabashi · CC BY-SA 4.0"],
    ["hall", "역사 통로", "여러 사람", "Slleong · CC0"],
    ["crowd", "시부야 군중", "여러 사람", "Basile Morin · CC BY-SA 4.0"],
    ["crossing", "시부야 횡단보도", "여러 사람", "Basile Morin · CC BY-SA 4.0"],
    ["parking", "주차장 대조군", "배경", "Supercircuits · Commons PD"],
    ["paired", "합성 · 쓰러짐과 줍기", "합성", "Alam et al. · CC BY 4.0"],
    ...samples.map((s) => [
      s.file,
      s.title,
      { fire: "불꽃", vehicle: "차량", ppe: "안전모", fall: "자세" }[s.mode],
      s.credit,
    ]),
  ];
  const info = (k) => library.find((a) => a[0] === k),
    title = (k) => info(k)[1];
  const get = async (k) => {
    const r = await fetch("outputs/" + k + ".json");
    if (!r.ok) throw Error(k);
    return r.json();
  };
  const intro = (name, note, links = "") =>
    `<div class="title"><div><h1>${name}</h1><p>${note}</p></div><div class="buttons">${links}</div></div>`;
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) + "%" : "—");
  const card = (heading, value, desc, href, color = "good") =>
    `<div class="card2 pad"><div class="flex"><h3>${heading}</h3><a href="${href}">열기 ↗</a></div><div class="stat ${color}">${value}</div><p>${desc}</p></div>`;
  const action = (url, text, primary = false) =>
    `<a class="action ${primary ? "primary" : ""}" href="${url}">${text}</a>`;
  const fullname = (k) =>
    `<a href="https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/media/SOURCES.ko.md">${info(k)[3]} ↗</a>`;
  const opt = (v, text) => `<option value="${v}">${text}</option>`;
  async function catalog() {
    main.innerHTML =
      intro(
        "공개 영상 라이브러리",
        "40개 구간 · 합성 영상 1개 포함 · 학습용 원본은 별도 관리",
        action("catalog.html?set=distance", "원거리 현장 4편") +
          action("catalog.html?set=roads", "도로와 주차장") +
          action("catalog.html?set=fires", "원거리 화재") +
          action("catalog.html?set=new", "새 연구 영상 7편") +
          action("lab.html#search", "유사 장면 검색 ↗", true),
      ) +
      '<div class="buttons"><input id="q" type="search" placeholder="제목 · 저작자 · 라이선스" aria-label="영상 검색"><select id="group" aria-label="영상 유형">' +
      ["전체", "새 연구 영상 7편", ...new Set(library.map((a) => a[2]))]
        .map((t) => opt(t, t))
        .join("") +
      '</select><small id="count"></small></div><div class="gallery" id="cards"></div>';
    const panel = document.createElement("div");
    const guide = document.createElement("aside");
    guide.className = "distanceIntro card2 pad";
    guide.innerHTML =
      "<p>8초씩 재생하는 실제 영상입니다. AI 시작을 누르면 이 기기에서 분석합니다. 작업자의 보호구 착용 여부와 사고 발생 여부는 확인되지 않았습니다.</p>" +
      action("inputs.html?view=scale", "화면 속 안전모의 높이는 몇 픽셀일까요?") +
      action("dispatch.html?clip=distance", "원거리 4채널 열기", true);
    $("cards").before(guide);
    const showOrigins = window.bindClipOrigins?.(library);
    window.mountFieldCandidates?.($("cards"));
    if (args.get("set") === "distance") $("group").value = "원거리 현장";
    if (args.get("set") === "new") $("group").value = "새 연구 영상 7편";
    if (args.get("set") === "roads") $("group").value = "도로와 주차장";
    if (args.get("set") === "fires") $("group").value = "원거리 화재";
    if (args.get("set") === "industrial") $("group").value = "산업현장";
    const every = () => $("group").value === "전체";
    panel.hidden =
      !every() && ["new", "distance", "industrial"].includes(args.get("set"));
    function update() {
      const latest = $("group").value === "새 연구 영상 7편";
      guide.hidden = $("group").value !== "원거리 현장";
      $("cards").classList.toggle("distanceSet", !guide.hidden);
      // A chosen type puts its clips right below the list.
      if (every()) main.append($("cards"));
      else guide.after($("cards"));
      const list = library.filter(
        (a) =>
          (latest
            ? researchScenes.some((s) => s.file === a[0])
            : $("group").value === "전체" || a[2] === $("group").value) &&
          a
            .flatMap((v) => [v, ...(window.visionLabels?.[v] || [])])
            .join(" ")
            .toLowerCase()
            .includes($("q").value.trim().toLowerCase()),
      );
      $("count").textContent = list.length + "개 구간";
      $("cards").innerHTML =
        list
          .map(([k, name, group, credit]) => {
            const scene = distanceScenes.find((s) => s.file === k);
            if (scene) {
              const wall = "dispatch.html?clip=" + k;
              const live =
                "browser.html?model=" + scene.modes[0] + "&clip=" + k;
              return `<div class="card2 distanceCard">
                <a href="${wall}"><img src="media/${k}.jpg" alt="${name}" width="960" height="540"></a>
                <div class="pad"><div class="distanceTopic"><span class="badge">${scene.focus}</span><span>08 s</span></div>
                <h3>${name}</h3><small>${credit}</small><p>${scene.note}</p>
                <div class="flex details"><a href="${wall}">실시간 통합 관제</a><a href="${live}">브라우저 AI ↗</a></div></div>
              </div>`;
            }
            if (group === "도로와 주차장")
              return `<div class="card2"><a href="index.html?clip=${k}"><img src="media/${k}.jpg" alt="${name}"></a><div class="pad"><span class="badge">${group}</span><h3>${name}</h3><small>${credit}</small><div><a href="index.html?clip=${k}">모델 비교</a> <a href="browser.html?model=vehicle&clip=${k}">브라우저 AI ↗</a> <a href="dispatch.html?clip=${k}">실시간 통합 관제</a></div></div></div>`;
            if (fieldKeys.includes(k) || group === "원거리 화재")
              return `<div class="card2"><a href="dispatch.html?clip=${k}"><img src="media/${k}.jpg" alt="${name}"></a><div class="pad"><span class="badge">${group}</span><h3>${name}</h3><small>${credit}</small><div><a href="dispatch.html?clip=${k}">실시간 통합 관제</a> ${k === "warehouse" ? "" : `<a href="browser.html?model=${group === "원거리 화재" ? "fire" : "ppe"}&clip=${k}">브라우저 AI ↗</a>`}</div></div></div>`;
            const sample = samples.find((a) => a.file === k);
            const live = researchScenes.find((r) => r.file === k);
            const link = live
              ? "browser.html?model=" + live.mode + "&clip=" + k
              : outdoor.includes(k)
                ? "dispatch.html?clip=" + k
                : sample
                  ? "replay.html#" + sample.id
                  : (k === "paired" ? "field" : "range") + ".html?clip=" + k;
            const model = live
              ? live.mode
              : outdoor.includes(k)
                ? k === "gate"
                  ? "vehicle"
                  : "rf"
                : sample?.mode || (k === "paired" ? "multi" : "dfine");
            return `<div class="card2"><a href="${link}"><img loading="lazy" src="media/${k}.jpg" alt="${name}"></a><div class="pad"><span class="badge">${group}</span><h3>${name}</h3><small>${credit}</small><div class="flex details">${live ? (live.mode === "fall" ? "" : `<a href="dispatch.html?clip=${k}">실시간 통합 관제</a>`) : `<a href="${link}">${outdoor.includes(k) ? "실시간 통합 관제" : "리플레이"}</a>`}<a href="browser.html?model=${model}&clip=${k}">브라우저 AI ↗</a></div></div></div>`;
          })
          .join("") || "<p>조건에 맞는 영상이 없습니다.</p>";
      showOrigins?.(list);
    }
    $("group").onchange = () => {
      const url = new URL(location.href);
      if ($("group").value === "새 연구 영상 7편")
        url.searchParams.set("set", "new");
      else if ($("group").value === "원거리 현장")
        url.searchParams.set("set", "distance");
      else if ($("group").value === "산업현장")
        url.searchParams.set("set", "industrial");
      else if ($("group").value === "도로와 주차장")
        url.searchParams.set("set", "roads");
      else if ($("group").value === "원거리 화재")
        url.searchParams.set("set", "fires");
      else url.searchParams.delete("set");
      history.replaceState(null, "", url);
      const top = $("group").getBoundingClientRect().top;
      if (every()) panel.hidden = false;
      update();
      scrollBy({
        top: $("group").getBoundingClientRect().top - top,
        behavior: "instant",
      });
      // Wait for the translated card titles, they can take another line.
      if (!every())
        requestAnimationFrame(() =>
          window.showResult?.($("cards").firstElementChild, $("group")),
        );
    };
    $("q").oninput = update;
    update();
    // The async search panel is inserted above these anchors. Keep a
    // deep link in view while loading, unless the visitor starts navigating.
    const anchor = location.hash;
    const restore = [
      "#source-clock",
      "#field-check",
      "#field-streams",
      "#source-audit",
    ].includes(anchor);
    const navigation = new AbortController();
    if (restore)
      for (const event of ["wheel", "touchstart", "pointerdown", "keydown"])
        window.addEventListener(event, () => navigation.abort(), {
          once: true,
          passive: true,
          signal: navigation.signal,
        });
    const searches = await get("moments");
    panel.className = "card2 pad";
    panel.style.marginBottom = "18px";
    panel.innerHTML =
      '<div class="flex"><h2>영상 속 장면 찾기</h2><select aria-label="사전 계산 질의" id="prompt">' +
      [
        "안전모를 쓴 작업자",
        "야외 주차장",
        "기차역의 보행자",
        "붐비는 횡단보도",
        "야간 차량",
        "건물 소방 훈련",
        "파란 타일 방",
        "작은 불꽃",
      ]
        .map((t, i) => opt(i, t))
        .join("") +
      '</select></div><p>기존 영상 16편에서 초당 한 프레임씩 SigLIP으로 미리 검색했습니다. 결과를 선택하면 해당 영상에서 점수가 가장 높은 시점으로 이동합니다.</p><div class="two"><div><button type="button" id="momentCover"><img alt=""><span><span aria-hidden="true">▷</span> 영상 열기 <b></b></span></button><video id="resultVideo" controls playsinline muted hidden></video></div><div><div id="peaks" style="display:grid;gap:6px"></div><p id="origin"></p></div></div>';
    main.children[1].before(panel);
    function rank() {
      const list = searches[+$("prompt").value].peaks;
      const cover = $("momentCover");
      const vid = $("resultVideo");
      if (vid.hasAttribute("src")) {
        vid.pause();
        vid.onloadedmetadata = null;
        vid.removeAttribute("src");
        vid.load();
      }
      vid.hidden = true;
      cover.hidden = false;
      cover.querySelector("img").src = "media/" + list[0].clip + ".jpg";
      cover.querySelector("b").textContent = list[0].t.toFixed(2) + " s";
      $("origin").innerHTML = fullname(list[0].clip);
      $("peaks").replaceChildren(
        ...list.map(({ clip, t }, i) => {
          const button = document.createElement("button");
          button.className = "flex";
          button.innerHTML =
            "<span>0" +
            (i + 1) +
            "　" +
            title(clip) +
            "</span><b>" +
            t.toFixed(2) +
            " s</b>";
          button.onclick = () => {
            for (const el of $("peaks").children)
              el.classList.toggle("primary", el === button);
            cover.hidden = true;
            vid.hidden = false;
            vid.onloadedmetadata = () => {
              vid.currentTime = t;
            };
            vid.src = "media/" + clip + ".mp4";
            $("origin").innerHTML = fullname(clip);
          };
          return button;
        }),
      );
      cover.onclick = () => {
        $("peaks").firstElementChild.click();
        vid.focus({ preventScroll: true });
      };
    }
    $("prompt").onchange = rank;
    rank();
    if (restore) {
      const align = () =>
        requestAnimationFrame(() => {
          if (navigation.signal.aborted || location.hash !== anchor) return;
          const target = document.querySelector(anchor);
          if (target?.open) target.scrollIntoView({ block: "start" });
        });
      align();
      Promise.allSettled([
        document.fonts.ready,
        $("momentCover").querySelector("img").decode(),
      ]).then(align);
    }
  }
  async function devices() {
    const data = await get("checks"),
      bench = await get("precision");
    const rows = ["dfine", "int8"]
      .map((k) => {
        const samples = bench.samples.map((r) => r[k]),
          times = samples.map((s) => s.ms).sort((a, b) => a - b),
          [tp, fp, fn] = samples.reduce(
            (a, v) => a.map((n, i) => n + v.counts[i]),
            [0, 0, 0],
          );
        return (
          "<tr><td>" +
          (k === "dfine" ? "FP32" : "INT8") +
          "</td><td>" +
          (bench.bytes[k] / 1e6).toFixed(2) +
          " MB</td><td>" +
          ((times[49] + times[50]) / 2).toFixed(1) +
          " ms</td><td>" +
          pct(2 * tp, 2 * tp + fp + fn) +
          "</td></tr>"
        );
      })
      .join("");
    main.innerHTML =
      intro(
        "장치 및 설치",
        "이 브라우저의 실행 환경과 별도로 측정한 로컬 시험 결과",
        action(
          "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/hardware.ko.md",
          "장비 · 설치 가이드 ↗",
          true,
        ),
      ) +
      `<div class="trio">${card("브라우저 추론", typeof WebAssembly === "object" ? "WASM 지원" : "미지원", "모델 실행은 실시간 AI에서 확인하세요.", "browser.html")}${card("카메라 API", navigator.mediaDevices?.getUserMedia ? "사용 가능" : "확인 필요", "권한 요청이나 카메라 연결은 하지 않았습니다.", "browser.html?model=multi", "alt")}${card("논리 프로세서", (navigator.hardwareConcurrency || "—") + " 개", "브라우저가 보고하는 수입니다.", "lab.html#checks", "warn")}</div>
 <div class="two"><div class="card2 pad"><h2>내 장치에서 시작</h2><p>설치 없이 샘플 또는 내 영상을 선택하세요. 최초 실행에는 모델 다운로드가 필요합니다.</p><div class="buttons details">${action("browser.html?model=dfine&clip=works", "D-FINE 실행 ↗", true)}${action("browser.html?model=multi", "다중 추적")}</div><p id="gpu">WebGPU 어댑터 미확인</p><button id="test">GPU 지원 확인</button></div>
 <div class="card2 pad"><h2>로컬 엣지 서비스</h2><p>USB 카메라와 RTSP 입력, 채널 권한, 사건 기록은 로컬 Python 서비스에서 제공합니다. 웹 데모에서 실제 장치를 원격 제어하지 않습니다.</p><div class="buttons details">${action("operations.html", "운영 센터 체험")}${action("lab.html#checks", "복구 시험")}</div></div></div>
 <div class="card2 pad" style="margin-bottom:16px"><h2>D-FINE Nano · 양자화 실험</h2><p>동일한 COCO 100장을 CPU에서 번갈아 실행했습니다. 파일이 작아져도 이 장치에서는 더 느렸습니다. 웹에서는 FP32를 사용합니다.</p>
 <table><tr><th>정밀도</th><th>크기</th><th>중앙값</th><th>F1</th></tr>${rows}</table><p>INT8의 ConvInteger 연산은 테스트한 브라우저 WASM 환경에서 지원되지 않았습니다. <a href="outputs/precision.json">원자료 ↗</a></p></div>
 <div class="card2 pad"><h2>기록된 부하 시험 · 현재 장치와 무관</h2><p>macOS arm64 · 720p MJPEG · 포즈 전용 60초 · 처리 속도는 마지막 표본</p><table><tr><th>채널</th><th>FPS</th><th>처리 p95</th><th>누락</th></tr>${Object.entries(
   data.wall.channels,
 )
   .map(
     ([id, r]) =>
       `<tr><td>CH 0${id}</td><td>${r.fps}</td><td>${r.sampled_processing_p95_ms} ms</td><td>${r.dropped}</td></tr>`,
   )
   .join("")}</table></div>`;
    mountProbe(main);
    $("test").onclick = async () => {
      try {
        const gpu = await navigator.gpu?.requestAdapter();
        $("gpu").textContent = gpu
          ? "WebGPU 어댑터 사용 가능 · 기본 추론은 WASM"
          : "사용 가능한 어댑터가 없습니다.";
      } catch {
        $("gpu").textContent = "어댑터 확인 실패";
      }
    };
  }
  function metrics(db) {
    return db.models.map((model, i) => {
      const values = db.samples
        .map((s) => s.scores[i])
        .reduce((v, a) => v.map((x, j) => x + a[j]), [0, 0, 0, 0, 0]);
      const [tp, fp, fn, small, miss] = values,
        times = db.samples.map((s) => s.ms[i]).sort((a, b) => a - b);
      return {
        model,
        tp,
        fp,
        fn,
        small,
        recall: pct(small, small + miss),
        precision: pct(tp, tp + fp),
        f1: pct(2 * tp, 2 * tp + fp + fn),
        ms: ((times[49] + times[50]) / 2).toFixed(1),
      };
    });
  }
  function draw(c, pred, color) {
    c.lineWidth = 3;
    c.strokeStyle = color;
    c.font = "bold 17px system-ui";
    for (const [p, l, t, r, b] of pred.boxes) {
      c.strokeRect(l * 960, t * 540, (r - l) * 960, (b - t) * 540);
      if (pred.boxes.length < 12) {
        const x = Math.min(906, l * 960),
          y = Math.max(0, t * 540 - 24);
        c.fillStyle = color;
        c.fillRect(x, y, 53, 24);
        c.fillStyle = "#061421";
        c.fillText(Math.round(p * 100) + "%", x + 6, y + 18);
      }
    }
    if (pred.crop) {
      c.setLineDash([9, 6]);
      c.strokeStyle = "#ffca78";
      c.strokeRect(pred.crop[0] * 960, pred.crop[1] * 540, 480, 270);
      c.setLineDash([]);
    }
  }
  async function arena(home) {
    const [db, mon, raw] = await Promise.all(
        ["range", "monitor", "signals"].map(get),
      ),
      stats = metrics(db);
    const ids = Object.keys(db.clips),
      opts = db.models.map((s, i) => opt(i, s)).join("");
    let key = ids.includes(args.get("clip")) ? args.get("clip") : "works",
      a = 1,
      b = 5,
      flames = false;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const visual =
      '<div class="visual"><canvas width="960" height="540"></canvas></div>';
    const pair = (i) =>
      `<div class="card2"><div class="flex caption"><b class="${i ? "alt" : "good"}">${i ? "B" : "A"}</b><select aria-label="모델 ${i ? "B" : "A"}" id="net${i}">${opts}</select><button class="zoom" aria-label="화면 확대">⛶</button></div>${visual}<div class="flex caption" id="cap${i}"></div></div>`;
    const controls = `<div class="controls"><button class="primary" id="play">▶ 재생</button><output id="time">0.0 s</output><input type="range" id="seek" aria-label="시간에 따른 판정 변화" min="0" value="0"><label><input type="checkbox" id="box" checked> 검출</label><button id="next">차이 이동 ›</button></div><div class="legend"><span id="legend"></span><span id="count"></span></div><div class="timeline" id="timeline"></div>`;
    const header = home
      ? intro(
          "영상 분석 개요",
          "공개 영상으로 감지 결과를 확인하고 내 장치에서 직접 실행하세요.",
          action("dispatch.html", "실시간 통합 관제") +
            action("catalog.html", "영상 40개") +
            action(
              "browser.html?model=dfine&clip=works",
              "▶ 브라우저 AI",
              true,
            ),
        )
      : intro(
          "멀리 있는 사람과 불꽃 찾기",
          "같은 영상을 초당 5장씩 미리 분석했습니다. 표시된 수는 실제 사람이나 불꽃의 수와 다를 수 있습니다.",
          action(
            "browser.html?model=dfine&clip=works",
            "D-FINE 직접 실행 ↗",
            true,
          ),
        );
    main.innerHTML =
      header +
      (home
        ? `<div class="hero"><div class="card2"><div class="visual" id="focus"><canvas width="960" height="540"></canvas><div class="stamp" id="stamp"></div><button id="enlarge" aria-label="화면 확대">⛶</button></div>${controls}</div>
 <div class="card2 queue"><div class="flex"><h2>장면 선택</h2><span class="badge">미리 분석</span></div>
 ${["works", "hall", "crowd", "crossing"].map((k, i) => `<button data-id="${k}"><img src="media/${k}.jpg" alt=""><div><b>${title(k)}</b><small>${["공사장 · 작업자", "실내 · 교차 보행", "광장 · 고밀도", "교차로 · 원거리"][i]}</small></div></button>`).join("")}
 <footer id="source"></footer><a class="action primary" id="compare">이 장면으로 모델 비교 →</a></div></div>
 <div class="trio">${card("원거리 비교", "6개 방식", "COCO 100장 · 작게 찍힌 사람을 표시한 영역 276개", "range.html")}${card("검증실", "24편", "쓰러짐 12편 · 일상 12편", "lab.html", "alt")}${card("4채널 관제", "60초 시험", "로컬 재생 · 처리 p95 최대 180ms", "devices.html", "warn")}</div>
 <div class="two"><div class="card2 pad"><div class="flex"><h2>장면 검색</h2><a href="lab.html#search">시각 유사도 검색 ↗</a></div><p>공개 영상에서 비슷한 장면을 찾고 근거 이미지와 AI 설명을 확인하세요.</p></div><div class="card2 pad"><div class="flex"><h2>공간 시뮬레이션</h2><a href="simulation.html">물류 센터 열기 ↗</a></div><p>합성 물류 현장에서 채널별 이벤트와 동선을 살펴보세요.</p></div></div>`
        : `<div class="flex"><div class="buttons"><button id="people" class="primary">사람 감지</button><button id="flame">불꽃 후보</button></div><select id="clip" aria-label="영상 선택"></select></div>
 <div class="two" id="pairs">${pair(0)}${pair(1)}</div><div class="card2">${controls}</div><p id="source" class="foot"></p><div id="analysis"></div><div id="space" class="card2 pad"><div class="flex"><h2>검출 위치 · 영상 좌표</h2><div class="buttons"><button id="tilt">입체 보기</button><label>회전 <input type="range" min="-50" max="50" value="-18" id="rotate"></label></div></div><canvas id="map" width="960" height="300"></canvas><p>각 박스 하단 중심을 영상 좌표에 투영합니다. 실제 거리나 건물 평면도가 아닙니다. 민트색은 A, 보라색은 B입니다.</p></div>`);
    const canvases = [...main.querySelectorAll("canvas")],
      ctx = canvases.map((c) => c.getContext("2d"));
    let rows = [],
      index = 0,
      playing = false,
      url,
      gen = 0;
    const getPairs = (r) =>
      home ? [r.pairs[2]] : flames ? r.pairs : [r.pairs[a], r.pairs[b]];
    const delta = (r) =>
      Math.abs(
        r.pairs[home ? 2 : flames ? 0 : a].boxes.length -
          r.pairs[home ? 1 : flames ? 1 : b].boxes.length,
      );
    let tilt = false;
    if (!home) {
      $("rotate").oninput = paint;
      $("tilt").onclick = () => {
        tilt = !tilt;
        $("tilt").textContent = tilt ? "평면 보기" : "입체 보기";
        paint();
      };
    }
    function spatial(row) {
      const ctx = $("map").getContext("2d"),
        angle = tilt ? (+$("rotate").value * Math.PI) / 180 : 0;
      const project = (x, y, z) => {
        let u = (x - 0.5) * 650,
          v = (y - 0.5) * 245;
        return [
          480 + u * Math.cos(angle) - v * Math.sin(angle),
          155 +
            (u * Math.sin(angle) + v * Math.cos(angle)) * (tilt ? 0.32 : 1) -
            z,
        ];
      };
      ctx.clearRect(0, 0, 960, 300);
      ctx.strokeStyle = "#324759";
      ctx.lineWidth = 1;
      for (let j = 0; j <= 12; j++) {
        ctx.beginPath();
        ctx.moveTo(...project(j / 12, 0, 0));
        ctx.lineTo(...project(j / 12, 1, 0));
        ctx.moveTo(...project(0, j / 12, 0));
        ctx.lineTo(...project(1, j / 12, 0));
        ctx.stroke();
      }
      getPairs(row).forEach((p, i) => {
        ctx.fillStyle = ctx.strokeStyle = i ? "#b3a4ff" : "#64ebcc";
        ctx.lineWidth = 3;
        for (const [, l, t, r, d] of p.boxes) {
          const [x, y] = project((l + r) / 2, d, 0),
            sy = tilt ? Math.min(45, 70 * (d - t)) : 0;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y - sy);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y - sy, i ? 4 : 7, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
    function paint() {
      if (video.readyState < 2 || video.seeking || !rows.length) return;
      const row = rows[index];
      if (!home && !flames) spatial(row);
      getPairs(row).forEach((p, i) => {
        const c = ctx[i];
        c.drawImage(video, 0, 0, 960, 540);
        if ($("box").checked)
          draw(c, p, flames ? "#ffbd68" : i ? "#bab0ff" : "#63ffce");
        if (home)
          $("stamp").textContent = "D-FINE Nano　/　후보 " + p.boxes.length;
        else
          $("cap" + i).textContent =
            (flames
              ? i
                ? "위치·시간 필터"
                : "프레임 기준"
              : db.models[i ? b : a]) +
            "　·　" +
            p.boxes.length +
            " 후보" +
            (p.ms ? "　·　" + p.ms.toFixed(1) + " ms" : "");
      });
      $("time").textContent =
        row.t.toFixed(1) + " / " + video.duration.toFixed(1) + " s";
      $("seek").value = index;
      $("timeline").querySelector(".now")?.classList.remove("now");
      $("timeline").children[index]?.classList.add("now");
    }
    function plots() {
      const values = rows.map(delta),
        max = Math.max(1, ...values);
      $("timeline").replaceChildren(
        ...values.map((v, i) => {
          let btn = document.createElement("button");
          btn.title = rows[i].t.toFixed(1) + "s · Δ " + v;
          btn.setAttribute("aria-label", btn.title);
          btn.style.height = 4 + (26 * v) / max + "px";
          btn.onclick = () => seek(i);
          return btn;
        }),
      );
      $("legend").textContent = home
        ? "후보 수 차이 · D-FINE / YOLO26n"
        : "후보 수 차이 · A / B";
      $("count").textContent =
        values.filter(Boolean).length + " / " + rows.length + " 시점";
      $("next").disabled = !values.some(Boolean);
    }
    function stop() {
      video.pause();
      playing = false;
      $("play").textContent = "▶ 재생";
    }
    function seek(i) {
      if (!Number.isFinite(video.duration) || !rows[i]) return;
      stop();
      index = i;
      video.currentTime = Math.min(rows[i].t + 0.012, video.duration - 0.01);
    }
    function tick() {
      if (!playing) return;
      index = Math.min(rows.length - 1, Math.floor(video.currentTime * 5));
      paint();
      requestAnimationFrame(tick);
    }
    video.onended = stop;
    video.onseeked = paint;
    $("play").onclick = async () => {
      if (playing) return stop();
      if (video.readyState < 2) return;
      if (index >= rows.length - 1) video.currentTime = 0;
      await video.play();
      playing = true;
      $("play").textContent = "Ⅱ 정지";
      tick();
    };
    $("seek").oninput = (e) => seek(+e.target.value);
    $("next").onclick = () => {
      const next = rows.findIndex((r, i) => i > index && delta(r));
      seek(next >= 0 ? next : rows.findIndex(delta));
    };
    $("box").onchange = paint;
    for (const btn of main.querySelectorAll(".zoom,#enlarge"))
      btn.onclick = () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else btn.closest(".card2").requestFullscreen?.();
      };
    function analysis() {
      if (home) return;
      $("analysis").innerHTML = flames
        ? `<div class="card2 pad"><h2>불꽃 후보가 남은 시점</h2><p>A는 점수 0.35 이상입니다. B는 0.5 이상이고 앞선 두 시점 중 한 번 이상 겹침 비율이 0.25를 넘는 박스만 표시합니다. 실제 불꽃도 놓칠 수 있습니다.</p><table><tr><th>장면</th><th>전체</th><th>A</th><th>B</th></tr>${Object.entries(
            mon.flame,
          )
            .map(
              ([k, v]) =>
                `<tr><td>${title(k)}</td><td>${raw[k].length}</td><td>${v.raw}</td><td>${v.stable}</td></tr>`,
            )
            .join(
              "",
            )}</table><p>불꽃이 없는 시부야 군중에서도 후보가 남습니다. 실제 화재 경보로 사용하지 마세요.</p></div>`
        : `<div class="card2 pad"><div class="flex"><h2>별도 COCO 평가 · 100장</h2><a href="outputs/range.json">측정값 JSON ↗</a></div><p>사람을 표시한 영역 505개 중 276개가 1,024px² 미만 · 점수 ≥ 0.35 · IoU ≥ 0.5 · RF-DETR 384 · YOLO / D-FINE 640</p><div class="scroll"><table><tr><th>모델</th><th>작게 찍힌 사람의 재현율</th><th>전체 정밀도</th><th>전체 F1</th><th>오탐</th><th>CPU 중앙값</th></tr>${stats.map((v, i) => `<tr><td class="${i === a ? "good" : i === b ? "alt" : ""}">${v.model}</td><td>${v.recall} (${v.small})<div class="bar2"><i style="width:${v.recall}"></i></div></td><td>${v.precision}</td><td>${v.f1}</td><td>${v.fp}</td><td>${v.ms} ms</td></tr>`).join("")}</table></div><p>노란 점선은 확대 분석한 영역입니다. 작은 박스는 원본에서 면적 1,024px² 미만입니다. 물리적 거리나 영상 속 실제 인원은 측정하지 않았습니다.</p></div>
 <div class="two"><div class="card2 pad"><h2>가림 복구 실험</h2><p>5개 수동 경로 · 인위적으로 관측을 제거한 뒤 1초 간격에서 같은 번호를 유지한 쌍</p><table><tr><th>누락</th><th>겹침 연결</th><th>속도 예측 추가</th></tr>${[0, 1, 2].map((n) => `<tr><td>${n} 표본</td><td>${mon.links[n * 2].ok}/18</td><td>${mon.links[n * 2 + 1].ok}/18</td></tr>`).join("")}</table></div><div class="card2 pad"><h2>안전모 미착용 · 필터의 한계</h2><div class="stat warn">${mon.ppe.site.hits.join(" → ")} / 11</div><p>현장 영상의 수동 기준점 일치 수입니다. 시간 필터를 적용하면 후보와 함께 정답도 줄어 기존 방식을 유지했습니다.</p><a href="field.html?clip=site">현장 영상 보기 ↗</a></div></div>`;
    }
    async function load(k) {
      stop();
      const id = ++gen;
      key = k;
      video.onloadeddata = null;
      video.removeAttribute("src");
      video.load();
      rows = flames
        ? raw[k].map((boxes, i) => ({
            t: i / 5,
            pairs: [{ boxes }, { boxes: mon.flame[k].filtered[i] }],
          }))
        : db.clips[k];
      index = 0;
      plots();
      analysis();
      $("seek").max = rows.length - 1;
      $("source").innerHTML = fullname(k);
      if (!home) {
        const jump = main.querySelector(".title a");
        jump.textContent = flames ? "불꽃 직접 실행 ↗" : "D-FINE 직접 실행 ↗";
        jump.href =
          "browser.html?model=" + (flames ? "fire" : "dfine") + "&clip=" + k;
      }
      if (home) {
        main
          .querySelectorAll("[data-id]")
          .forEach((b) => b.classList.toggle("selected", b.dataset.id === k));
        $("compare").href = "range.html?clip=" + k;
      } else {
        // Keep the language in the address. The translations read it a moment later.
        const here = new URL(location.href);
        here.searchParams.set("clip", k);
        if (flames) here.searchParams.set("task", "fire");
        else here.searchParams.delete("task");
        history.replaceState(null, "", here);
      }
      const res = await fetch("media/" + k + ".mp4");
      if (!res.ok) throw Error();
      const blob = await res.blob();
      if (gen !== id) return;
      if (url) URL.revokeObjectURL(url);
      video.onloadeddata = () => {
        if (gen === id) seek(k === "hall" ? 24 : k === "crowd" ? 39 : 6);
      };
      video.src = url = URL.createObjectURL(blob);
    }
    if (home) {
      for (const btn of main.querySelectorAll("[data-id]"))
        btn.onclick = () => load(btn.dataset.id).catch(fail);
    } else {
      $("net0").value = a;
      $("net1").value = b;
      for (const id of ["net0", "net1"])
        $(id).onchange = () => {
          a = +$("net0").value;
          b = +$("net1").value;
          plots();
          analysis();
          paint();
        };
      $("clip").onchange = () => load($("clip").value).catch(fail);
      function mode(fire, k) {
        flames = fire;
        $("space").hidden = fire;
        $("net0").hidden = $("net1").hidden = fire;
        $("people").classList.toggle("primary", !fire);
        $("flame").classList.toggle("primary", fire);
        $("clip").innerHTML = (fire ? Object.keys(raw) : ids)
          .map((t) => opt(t, title(t)))
          .join("");
        $("clip").value = k;
        return load(k);
      }
      $("people").onclick = () => mode(false, "works").catch(fail);
      $("flame").onclick = () => mode(true, "burn").catch(fail);
      if (args.get("task") === "fire")
        return mode(
          true,
          Object.hasOwn(raw, args.get("clip")) ? args.get("clip") : "burn",
        );
      return mode(false, key);
    }
    await load(key);
  }
  function fail() {
    main.innerHTML = '<p>자료를 읽을 수 없습니다. <a href="">다시 시도</a></p>';
  }
  const page = document.body.dataset.page;
  if (page === "catalog") catalog().catch(fail);
  else if (page === "devices") devices().catch(fail);
  else arena(page === "index" || args.get("overview") === "1").catch(fail);
})();
