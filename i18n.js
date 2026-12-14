window.localizeVision = function (root, dir) {
  const labels = window.visionLabels,
    select = root.getElementById("locale"),
    key = dir + "language",
    cache = new WeakMap();
  let lang = navigator.language.split("-")[0];
  try {
    lang = localStorage.getItem(key) || lang;
  } catch {}
  if (!["ko", "en", "ja"].includes(lang)) lang = "en";
  const parts = Object.keys(labels)
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(parts.join("|"), "g");
  function translate(s) {
    if (lang === "ko" || !/[가-힣]/.test(s)) return s;
    const index = lang === "ja" ? 1 : 0;
    return s.replace(/\S[\s\S]*\S|\S/, (v) =>
      v.replace(/\s+/g, " ").replace(pattern, (k) => labels[k][index]),
    );
  }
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
      if (n.matches("textarea")) {
        update(n, "placeholder");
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
  const attrs = ["placeholder", "title", "aria-label"];
  const watch = new MutationObserver((rows) => {
    for (const r of rows) {
      if (r.type === "attributes") update(r.target, r.attributeName);
      else if (r.type === "characterData") walk(r.target);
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
        attributeFilter: attrs,
      });
    }
    window.dispatchEvent(new Event("visionlanguage"));
  }
  select.onchange = () => {
    lang = select.value;
    try {
      localStorage.setItem(key, lang);
    } catch {}
    render();
  };
  render();
};
