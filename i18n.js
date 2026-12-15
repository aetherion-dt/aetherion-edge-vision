window.localizeVision = function (root, dir) {
  const labels = window.visionLabels,
    select = root.getElementById("locale"),
    key = dir + "language",
    cache = new WeakMap();
  let lang = navigator.language.split("-")[0];
  try {
    lang = localStorage.getItem(key) || lang;
  } catch {}
  const queryLang = new URL(location.href).searchParams.get("lang");
  const languages = ["ko", "en", "ja"];
  if (languages.includes(queryLang)) {
    lang = queryLang;
    try {
      localStorage.setItem(key, lang);
    } catch {}
  }
  if (!languages.includes(lang)) lang = "en";
  const parts = Object.keys(labels)
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(parts.join("|"), "g");
  function translate(s) {
    if (lang === "ko" || !/[가-힣]/.test(s)) return s;
    const index = lang === "ja" ? 1 : 0;
    const ja = lang === "ja";
    const normalized = s.trim().replace(/\s+/g, " ");
    const phrase = normalized
      .replace(/사람 (\d+)장/g, (_, n) =>
        ja ? "人物検出・" + n + "枚" : "People · " + n + " images",
      )
      .replace(
        /(\d+) 샘플 · 연속 구간 (\d+)개 · 보류 (\d+) 샘플/g,
        (_, n, x, h) =>
          ja
            ? n + "サンプル・連続区間 " + x + "件・保留 " + h + "件"
            : n + " samples · intervals " + x + " · deferred " + h,
      )
      .replace(/(\d+)편 · 중앙값/g, (_, n) =>
        ja ? n + "本・中央値" : n + " clips · median",
      )
      .replace(/(\d+)편/g, (_, n) => (ja ? n + "本" : n + " clips"))
      .replace(/검출 (\d+)건/g, (_, n) =>
        ja
          ? "検出 " + n + "件"
          : n + (n === "1" ? " detection" : " detections"),
      )
      .replace(/(\d+)개 구간/g, (_, n) =>
        ja ? n + "本" : n + (n === "1" ? " clip" : " clips"),
      )
      .replace(/(\d+)건/g, (_, n) =>
        ja ? n + "件" : n + (n === "1" ? " event" : " events"),
      )
      .replace(/(\d+)개/g, (_, n) => (ja ? n + "件" : n))
      .replace(/(\d+) 후보/g, (_, n) =>
        ja
          ? "候補 " + n + "件"
          : n + (n === "1" ? " detection" : " detections"),
      )
      .replace(/(\d+(?:\.\d+)?)초 구간/g, (_, n) =>
        ja ? n + "秒間" : n + " s interval",
      )
      .replace(/(\d+(?:\.\d+)?)초(?= |$)/g, (_, n) =>
        ja ? n + "秒" : n + " s",
      )
      .replace(
        /추적 (\d+) 보류 (\d+) 쓰러짐 (\d+) 미착용 (\d+)/g,
        (_, a, b, c, d) =>
          ja
            ? "追跡 " + a + "・保留 " + b + "・転倒 " + c + "・未着用 " + d
            : "Tracked " +
              a +
              " · deferred " +
              b +
              " · falls " +
              c +
              " · missing helmets " +
              d,
      )
      .replace(
        /검출 (\d+) 오탐 (\d+) 놓침 (\d+) 정상 (\d+) 보류 (\d+)/g,
        (_, a, b, c, d, e) =>
          ja
            ? "正検出 " +
              a +
              "・誤検出 " +
              b +
              "・見逃し " +
              c +
              "・正しく除外 " +
              d +
              "・保留 " +
              e
            : "Hits " +
              a +
              " · false positives " +
              b +
              " · misses " +
              c +
              " · true negatives " +
              d +
              " · deferred " +
              e,
      )
      .replace(/정밀도 ([\d.]+%) 재현율 ([\d.]+%)/g, (_, a, b) =>
        ja
          ? "適合率 " + a + "・再現率 " + b
          : "Precision " + a + " · recall " + b,
      )
      .replace(/(오전|오후) (\d+:\d+:\d+)/g, (_, a, b) =>
        ja
          ? (a === "오전" ? "午前" : "午後") + b
          : b + (a === "오전" ? " AM" : " PM"),
      );
    const result =
      labels[normalized]?.[index] ??
      phrase.replace(pattern, (k) => labels[k][index]);
    return s.replace(/\S[\s\S]*\S|\S/, () => result);
  }
  window.visionText = translate;
  function update(n, field) {
    const text = field ? n.getAttribute(field) : n.data;
    if (!text) return;
    if (!cache.has(n)) cache.set(n, new Map());
    const state = cache.get(n),
      last = state.get(field),
      src = last?.value === text ? last.src : text;
    if (!/[가-힣]/.test(src)) return;
    const value = translate(src);
    state.set(field, { src, value });
    if (value === text) return;
    if (field) n.setAttribute(field, value);
    else n.data = value;
  }
  // A link should open in the same language in a new tab, even if browser
  // storage is blocked. Only carry the language, never the current query.
  function localLink(n) {
    if (!n.matches?.("a[href]:not([download]):not([hreflang])")) return;
    const raw = n.getAttribute("href");
    if (!raw || raw.startsWith("#")) return;
    const sources =
      /^https:\/\/github\.com\/aetherion-dt\/aetherion-edge-vision\/blob\/main\/media\/SOURCES(?:\.(?:ko|ja))?\.md$/;
    if (sources.test(raw)) {
      const dest = raw.replace(
        /(?:\.(?:ko|ja))?\.md$/,
        (lang === "en" ? "" : "." + lang) + ".md",
      );
      if (dest !== raw) n.setAttribute("href", dest);
      return;
    }
    let dest;
    try {
      dest = new URL(raw, document.baseURI);
    } catch {
      return;
    }
    if (
      dest.protocol !== location.protocol ||
      dest.origin !== location.origin ||
      new URL("./", dest).href !== dir ||
      !/\/(?:[a-z][a-z0-9-]*\.html)?$/.test(dest.pathname) ||
      /\/findings\.html$/.test(dest.pathname) ||
      dest.searchParams.get("lang") === lang
    )
      return;
    dest.searchParams.set("lang", lang);
    n.setAttribute("href", raw.split(/[?#]/, 1)[0] + dest.search + dest.hash);
  }
  function walk(n) {
    if (n.nodeType === 3) {
      if (
        !n.parentElement?.closest(
          "script,style,textarea,[translate=no],code,[contenteditable]",
        )
      )
        update(n);
      return;
    }
    if (n.nodeType === 1) {
      if (n.localName === "a") localLink(n);
      if (n.matches("textarea")) {
        for (const a of attrs) update(n, a);
        return;
      }
      if (
        n.matches("script,style,textarea,[translate=no],code,[contenteditable]")
      )
        return;
      if (n.matches("option:not([value])")) n.value = n.textContent;
      for (const a of attrs) update(n, a);
    }
    for (const c of n.childNodes) walk(c);
  }
  const attrs = ["placeholder", "title", "aria-label", "alt"];
  const watch = new MutationObserver((rows) => {
    for (const r of rows) {
      if (r.type === "attributes") {
        if (r.attributeName === "href") localLink(r.target);
        else update(r.target, r.attributeName);
      } else if (r.type === "characterData") walk(r.target);
      else r.addedNodes.forEach(walk);
    }
  });
  function render() {
    select.value = lang;
    document.documentElement.lang = lang;
    for (const target of [root, document.documentElement]) {
      walk(target);
      watch.observe(target, {
        childList: true,
        subtree: true,
        characterData: true,
        attributeFilter: [...attrs, "href"],
      });
    }
    window.dispatchEvent(new Event("visionlanguage"));
  }
  select.onchange = () => {
    lang = select.value;
    const here = new URL(location.href);
    if (here.searchParams.get("lang") !== lang) {
      here.searchParams.set("lang", lang);
      history.replaceState(history.state, "", here);
    }
    try {
      localStorage.setItem(key, lang);
    } catch {}
    render();
  };
  render();
};
