// Extend the research menu without changing any inputs to the timing trials.
(() => {
  const root = document.querySelector("#demo-menu")?.shadowRoot;
  const anchor = root?.querySelector('nav a[href^="parking.html"]');
  if (!anchor || root.querySelector("#campus-link")) return;
  const parent = root.querySelector(".top b");
  function add(file, shape, labels) {
    const link = document.createElement("a");
    const here = location.pathname.endsWith("/" + file + ".html");
    link.id = file + "-link";
    link.setAttribute("translate", "no");
    if (here) {
      link.setAttribute("aria-current", "page");
      parent.setAttribute("translate", "no");
    }
    link.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shape}"/></svg><span></span>`;
    anchor.after(link);
    function label() {
      const code = document.documentElement.lang;
      const lang = ["en", "ko", "ja"].includes(code) ? code : "en";
      link.lastElementChild.textContent = labels[lang];
      link.href = file + ".html?lang=" + lang;
      if (here) parent.textContent = labels[lang];
    }
    addEventListener("visionlanguage", label);
    label();
  }
  add(
    "worksite",
    "M2 17h20v3H2zM4 17v-3a8 8 0 0 1 5-7M20 17v-3a8 8 0 0 0-5-7M9 12V5h6v7",
    {
      en: "Worksite signals",
      ko: "산업현장 안전모",
      ja: "作業現場のヘルメット",
    },
  );
  add("campus", "M2 5h20v14H2zM12 5v14M5 9h3M16 15h3", {
    en: "Paired views",
    ko: "두 카메라 비교",
    ja: "2台のカメラを比較",
  });
})();
