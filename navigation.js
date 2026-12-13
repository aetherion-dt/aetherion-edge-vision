(() => {
  if (document.documentElement.hasAttribute("data-edge")) return;
  const pages = {
    "index.html": "영상 홈",
    "field.html": "다중 추적",
    "lab.html": "검증실",
    "compare.html": "모델 비교",
    "browser.html": "실시간 AI",
    "wall.html": "4채널 관제",
    "operations.html": "운영 센터",
    "review.html": "이벤트 검토",
    "pose.html": "포즈 연구",
    "simulation.html": "시뮬레이션",
  };
  const current = location.pathname.split("/").pop() || "index.html",
    dir = new URL("./", location.href).href;
  const area = document.createElement("div");
  area.id = "demo-menu";
  const root = area.attachShadow({ mode: "open" });
  const brand = "Aetherion";
  const repo = "aetherion-dt/aetherion-edge-vision";
  const original = document.querySelector(
    current === "compare.html" ? "body>nav" : "body>header",
  );
  if (original) original.style.display = "none";
  const ref = document.referrer && new URL(document.referrer);
  const previous =
    ref &&
    new URL("./", ref).href === dir &&
    (ref.pathname.split("/").pop() || "index.html");
  const canReturn = Object.hasOwn(pages, previous) && previous !== current;
  root.innerHTML = `<style>
:host{display:block;margin:0 auto 16px;max-width:1440px;--base:#101a29;--ink:#e7effb;--edge:#2b3b52;--dim:#adc0d9;--pop:#65e7c5;--chip:#163e3b}
:host([light]){--base:#fff;--ink:#1b2940;--dim:#415571;--edge:#d1dbea;--pop:#006b59;--chip:#d7f6ef}
nav{background:var(--base);color:var(--ink);padding:12px 16px 9px;border:1px solid var(--edge);border-radius:14px;font:14px/1.4 system-ui,sans-serif}
div,section{display:flex;align-items:center;gap:6px}section{margin-top:9px;flex-wrap:wrap;border-top:1px solid var(--edge);padding-top:8px}
a,button{background:none;font:inherit;border:0;border-radius:7px;text-decoration:none;cursor:pointer;color:var(--dim);padding:7px 10px;white-space:nowrap}
b{font-size:16px;color:var(--ink)}i{font-style:normal;color:var(--pop);font-size:19px}div a:first-child{margin-right:auto;padding-left:0}
[aria-current],a:hover,button:hover{background:var(--chip);color:var(--pop)}button{border:1px solid var(--edge)}
#more{display:none}
@media(max-width:820px){nav{padding:8px}a,button{font-size:13px;padding:7px}#more{display:block}section:not(.open) a:not([aria-current]):not(:first-child){display:none}div a.external{display:none}b{font-size:14px}section{margin-top:4px} #more{margin-left:auto}}
</style><nav aria-label="데모 이동"><div><a href="./"><i>◈</i> <b>${brand}</b></a><a class="external" href="https://github.com/${repo}">GitHub ↗</a><button id="back">← ${canReturn ? "이전" : "홈"}</button><button id="theme"></button></div><section>${Object.entries(
    pages,
  )
    .map(
      ([file, label]) =>
        `<a href="${file === "index.html" ? "./" : file}" ${file === current ? 'aria-current="page"' : ""}>${label}</a>`,
    )
    .join(
      "",
    )}<button aria-expanded="false" id="more">전체 메뉴 ☰</button></section></nav>`;
  document.body.prepend(area);
  const get = (id) => root.getElementById(id);
  get("more").onclick = () =>
    get("more").setAttribute(
      "aria-expanded",
      root.querySelector("section").classList.toggle("open"),
    );
  get("back").onclick = () => {
    if (canReturn && history.length > 1) history.back();
    else location.assign(canReturn ? ref.href : "./");
  };
  const style = document.createElement("style");
  style.textContent = `
body{min-width:0}#demo-menu{margin-top:12px;width:96%}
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
      theme(localStorage.getItem(dir + "theme") === "day");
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
})();
