(() => {
  if (document.documentElement.hasAttribute("data-edge")) return;
  const brand = "Aetherion",
    repo = "aetherion-dt/aetherion-edge-vision";
  const pages = [
    [
      "WORKSPACE",
      [
        "index",
        "개요",
        "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
      ],
      [
        "wall",
        "4채널 관제",
        "M3 4h18v13H3z M8 21h8 M12 17v4 M3 10h18 M12 4v13",
      ],
      [
        "evidence",
        "검출 근거",
        "M3 4h18v16H3z M12 4v16 M6 8h3v6H6z M15 9h3v6h-3z",
      ],
      ["dispatch", "실시간 통합 관제", "M3 4h18v16H3z M12 4v16 M3 12h18"],
      ["fall-review", "낙상 경보 비교", "M2 12h4l3-8 4 16 4-12 2 4h3"],
      ["browser", "실시간 AI", "M3 6h12v12H3z M15 10l6-4v12l-6-4z"],
      ["operations", "운영 센터", "M3 12h4l3-8 4 16 3-8h4"],
      ["review", "이벤트 검토", "M5 3h14v18H5z M8 8h8 M8 12h5 M8 16h7"],
    ],
    [
      "RESEARCH",
      ["fusion", "판정 근거", "M3 12h4l3-8 4 16 3-8h4"],
      ["experiments", "추가 실험", "M4 19h16M5 16l4-6 4 3 6-9"],
      [
        "range",
        "원거리 비교",
        "M8 3H3v5 M16 3h5v5 M3 16v5h5 M21 16v5h-5 M8 8h8v8H8z",
      ],
      ["field", "다중 추적", "M4 17l4-6 5 3 6-9 M16 5h3v3 M4 20h16"],
      ["compare", "모델 비교", "M3 5h18v14H3z M12 2v20 M6 9h3 M15 14h3"],
      [
        "inputs",
        "영상 입력 실험",
        "M4 3h4M16 3h4M3 4v4M3 16v4M21 4v4M21 16v4M4 21h4M16 21h4M7 7h10v10H7zM12 7v10M7 12h10",
      ],
      ["timing", "채널 갱신 비교", "M3 12h3l2-7 4 14 3-10 2 3h4 M3 3v18h18"],
      ["lab", "연구 검증실", "M9 3h6 M10 3v7L4 20h16L14 10V3 M8 14h8"],
      [
        "pose",
        "포즈 연구",
        "M10 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M12 7v7 M5 9l7 2 7-2 M7 21l5-7 5 7",
      ],
    ],
    [
      "LIBRARY",
      [
        "parking",
        "주차장 항공 촬영",
        "M3 4h18v16H3z M12 4v16 M7 8h1m8 0h1 M7 16h1m8 0h1",
      ],
      ["catalog", "데이터셋", "M3 7l9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4"],
      ["replay", "영상 리플레이", "M3 4h18v16H3z M10 9l5 3-5 3z"],
      [
        "simulation",
        "공간 시뮬레이션",
        "M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10",
      ],
      [
        "devices",
        "장치 · 설치",
        "M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3",
      ],
    ],
  ];
  const links = Object.fromEntries(
    pages.flatMap((g) => g.slice(1)).map((item) => [item[0], item]),
  );
  pages.splice(
    0,
    pages.length,
    ...[
      ["바로 시작", "index", "evidence", "browser", "catalog", "devices"],
      ["관제 센터", "dispatch", "fall-review", "wall", "operations", "review"],
      ["AI 실험실", "compare", "range", "parking", "field", "replay", "pose"],
      [
        "연구 자료",
        "timing",
        "inputs",
        "lab",
        "experiments",
        "fusion",
        "simulation",
      ],
    ].map(([name, ...keys]) => [name, ...keys.map((key) => links[key])]),
  );
  const current = location.pathname.split("/").pop().split(".")[0] || "index",
    dir = new URL("./", location.href).href;
  const all = pages.flatMap((g) => g.slice(1)),
    name = all.find((a) => a[0] === current)?.[1];
  const original = document.querySelector(
    current === "compare" ? "body>nav" : "body>header",
  );
  if (original) original.style.display = "none";
  const ref = document.referrer && new URL(document.referrer);
  const back =
    ref &&
    new URL("./", ref).href === dir &&
    ref.pathname !== location.pathname;
  const area = document.createElement("div");
  area.id = "demo-menu";
  const root = area.attachShadow({ mode: "open" });
  const icon = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
  root.innerHTML = `<style>
 :host{--bg:#0d1521;--fg:#e6edf8;--muted:#a0aec2;--line:#223043;--brand:#66e3c5;--hover:#152538;--sel:#153833;display:block;font:14px/1.4 system-ui,sans-serif;color:var(--fg);text-align:left}
 :host([light]){--bg:#fff;--fg:#172941;--muted:#51617a;--line:#d6deea;--brand:#046d5d;--hover:#edf2f8;--sel:#d8f5eb}
 *{box-sizing:border-box}svg{width:18px;height:18px;flex:none}a,button{font:inherit;cursor:pointer;color:var(--muted);text-decoration:none;display:flex;gap:11px;align-items:center;padding:8px 12px;border:0;background:none;border-radius:8px;white-space:nowrap}
 button:hover,a:hover{background:var(--hover);color:var(--fg)}[aria-current]{color:var(--brand);background:var(--sel);font-weight:650}
 nav{position:fixed;z-index:1001;inset:0 auto 0 0;background:var(--bg);width:216px;border-right:1px solid var(--line);padding:16px 13px;overflow:auto;display:flex;flex-direction:column;gap:2px}
 h3{font-size:10px;margin:18px 12px 6px;letter-spacing:1.6px;color:var(--muted)}.brand{font-size:17px;font-weight:700;color:var(--fg);letter-spacing:-.4px;margin-bottom:3px}.brand svg{width:26px;height:26px;color:var(--brand)}
 .brand small{display:block;font:10px/1.4 system-ui;letter-spacing:2px;color:var(--muted)}
 .top{display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--line);min-height:58px;padding:5px 0;margin-bottom:20px}.top b{margin-right:auto}.top button{border:1px solid var(--line);padding:7px 10px}.top span{font-size:12px;color:var(--muted)}
 .git{margin-top:auto;padding-top:18px;font-size:13px}#more,#veil{display:none}
 @media(max-width:1100px){nav{display:none}:host([open]) nav{display:flex}:host([open]) #veil{display:block;background:#050c18a6;position:fixed;inset:0;z-index:1000;border-radius:0}#more{display:flex}.top{margin-bottom:12px;gap:6px}.top b{font-size:13px}.top span{display:none}.top button{font-size:13px;padding:7px}}
 .returnHome{border:1px solid var(--line);padding:8px;display:flex;color:var(--fg)}
 .top a:focus-visible,.top button:focus-visible,nav a:focus-visible{outline:3px solid #3586fa;outline-offset:1px}
 @media(max-width:430px){.top{gap:4px}.top button,.top a{padding:6px;font-size:12px}.top svg{width:16px;height:16px}}
 @media(max-width:355px){.top button,.top a{padding:5px}.top #locale{width:68px;font-size:12px;padding:4px}}
 #locale{background:var(--bg);color:var(--fg);border:1px solid var(--line);font:inherit;border-radius:8px;padding:6px;max-width:100px}@media(max-width:550px){.top b{display:none}#locale{margin-left:auto;max-width:82px}} </style><div class="top"><button id="more" aria-label="전체 메뉴" aria-expanded="false">${icon("M3 6h18 M3 12h18 M3 18h18")}</button><button id="back">${back ? "← 이전" : "⌂ 홈"}</button><span>Edge Vision　/</span><b>${name}</b><select id="locale" aria-label="Language" translate="no"><option value="en">English</option><option value="ko">한국어</option><option value="ja">日本語</option></select><button id="theme"></button></div><button id="veil" aria-label="메뉴 닫기"></button>
 <nav aria-label="데모 이동"><a class="brand" href="./">${icon("M12 2l10 10-10 10L2 12z M12 7l5 5-5 5-5-5z M10 12h4")}<div>${brand}<small>EDGE VISION</small></div></a>
 ${pages.map(([group, ...items]) => "<h3>" + group + "</h3>" + items.map(([file, title, d]) => `<a href="${file === "index" ? "./" : file + ".html"}" ${file === current ? 'aria-current="page"' : ""}>${icon(d)}${title}</a>`).join("")).join("")}
 <a class="git" href="https://github.com/${repo}">${icon("M13 5h6v6 M19 5L9 15 M9 5H4v15h15v-5")} GitHub</a></nav>`;
  document.body.prepend(area);
  const get = (id) => root.getElementById(id);
  if (back) {
    const home = document.createElement("a");
    home.className = "returnHome";
    home.href = "./";
    home.setAttribute("aria-label", "홈");
    home.title = "홈";
    home.innerHTML = icon("M3 11l9-8 9 8v10h-6v-7H9v7H3z");
    get("back").after(home);
  }
  function menu(open) {
    area.toggleAttribute("open", open);
    get("more").setAttribute("aria-expanded", open);
    if (open)
      (
        root.querySelector("[aria-current]") || root.querySelector("nav a")
      ).focus();
    else get("more").focus();
  }
  const small = matchMedia("(max-width:1100px)");
  small.addEventListener("change", () => {
    if (!small.matches && area.hasAttribute("open")) menu(false);
  });
  get("more").onclick = () => menu(!area.hasAttribute("open"));
  get("veil").onclick = () => menu(false);
  document.addEventListener("keydown", (e) => {
    if (!area.hasAttribute("open")) return;
    if (e.key === "Escape") menu(false);
    if (e.key === "Tab") {
      const items = root.querySelectorAll("nav a");
      const first = items[0],
        last = items[items.length - 1];
      if (e.shiftKey && root.activeElement === first) {
        last.focus();
        e.preventDefault();
      } else if (!e.shiftKey && root.activeElement === last) {
        first.focus();
        e.preventDefault();
      }
    }
  });
  get("back").onclick = () => {
    if (back && history.length > 1) history.back();
    else
      location.assign(
        "./?lang=" + encodeURIComponent(document.documentElement.lang),
      );
  };
  const style = document.createElement("style");
  style.textContent = `
body{min-width:0}#demo-menu{width:96%;margin:0 auto}
@media(min-width:1101px){html{padding-left:216px;box-sizing:border-box}body{max-width:100%;box-sizing:border-box}}
@media(min-width:1101px) and (max-width:1240px){main,.layout,.lab{min-width:0}main{max-width:100%}}

html.day{background:#edf3fa;color-scheme:light}
html.day body{background:#edf3fa!important;color:#152840!important}
html.day :is(main,article,section,aside,fieldset,footer,.panel,.card,.top,.toolbar,.row,.line,.grid,.controls,.wrap,.head,.box,.summary,.metric,.tile,.tabs,.rail,.bar,.stats,.sidebar){color:#172a43;background-color:transparent}
html.day :is(section,article,aside,.card,.panel,.box,.metric,.tile,.stats){border-color:#cbd7e5!important;background:#fff!important}
html.day :is(button,select,input,textarea){color:#17314d!important;background:#f7faff!important;border-color:#adbfd3!important}
html.day :is(a,small,p,label,footer,output,summary,h1,h2,h3,em,strong){color:#33506d}
html.day :is(button:hover,button.selected,button.active,button.now,#run,#play){background:#006b5d!important;color:white!important}
html.day :is(#status,#state,#a,#b,#heading,#table b){color:#106458!important}
html.day #table .bar{background:#e8edf8}
html.day #table .bar i{filter:brightness(.72)}
html.day :is(.screen,.stage,.video,.frame,.monitor,.player,.viewport){color:#eef5ff;background:#0c1420}
html.day :is(.screen,.stage,.video,.frame,.monitor,.player,.viewport) :is(small,p,strong){color:#eee}
`;
  document.head.append(style);
  function theme(light) {
    area.toggleAttribute("light", light);
    document.documentElement.classList.toggle("day", light);
    get("theme").textContent = light ? "☾ 다크" : "☀ 라이트";
  }
  function restore() {
    try {
      theme(
        (localStorage.getItem(dir + "theme") ??
          ([
            "index",
            "evidence",
            "inputs",
            "catalog",
            "lab",
            "experiments",
            "devices",
          ].includes(current)
            ? "day"
            : "night")) === "day",
      );
    } catch {
      theme(false);
    }
  }
  restore();
  addEventListener("pageshow", restore);
  get("theme").onclick = () => {
    const day = !area.hasAttribute("light");
    theme(day);
    try {
      localStorage.setItem(dir + "theme", day ? "day" : "dark");
    } catch {}
  };
  function loadScript(src, done) {
    const script = document.createElement("script");
    script.src = src;
    script.onload = done;
    document.head.append(script);
  }
  loadScript("translations.js", () =>
    loadScript("i18n.js", () => window.localizeVision(root, dir)),
  );
})();
