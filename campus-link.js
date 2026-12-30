// Extend the research menu without changing any inputs to the timing trials.
(() => {
  // These targets appear after the data have been verified. A later language
  // render can move them again. Respect history and stop on the first input.
  const section = location.hash;
  const content = document.querySelector(
    "main#campus,main#worksite,main#continuity",
  );
  if (
    content &&
    ["#cp-bands", "#ws-recheck", "#ws-params", "#cn-frames"].includes(
      section,
    ) &&
    performance.getEntriesByType("navigation")[0]?.type !== "back_forward"
  ) {
    const controller = new AbortController();
    const observer = new MutationObserver(align);
    function stop() {
      observer.disconnect();
      controller.abort();
    }
    function align() {
      if (location.hash !== section) return stop();
      const part = content.querySelector(section);
      if (!part) return;
      part.scrollIntoView({ block: "start", behavior: "instant" });
      if (
        document.readyState === "complete" &&
        (section !== "#cp-bands" ||
          content.querySelector("#cp-board canvas, #cp-retry-image"))
      )
        stop();
    }
    const opts = { signal: controller.signal, passive: true };
    observer.observe(content, { childList: true });
    addEventListener("load", align, opts);
    for (const name of [
      "wheel",
      "touchstart",
      "pointerdown",
      "keydown",
      "pagehide",
      "hashchange",
    ])
      addEventListener(name, stop, opts);
  }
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
  add("continuity", "M2 12h4m3 0h2m3 0h1m4 0h3M4 7v10M20 7v10", {
    en: "One-second tracking",
    ko: "1초 추적 비교",
    ja: "1秒間の追跡比較",
  });
  add(
    "tracker",
    "M4 7h4m4 0h1m4 0h3M4 17h4m4 0h1m4 0h3M4 4v6M4 14v6M20 4v6M20 14v6",
    { en: "Six trackers", ko: "추적기 6종", ja: "追跡器6種" },
  );
  add("prefix", "M20 12a8 8 0 1 1-2.2-5.5M18 2v5h-5M12 8v5l3 2", {
    en: "Earlier observations",
    ko: "직전 관측 비교",
    ja: "直前の観測を比較",
  });
  add(
    "bands",
    "M3 5h18v14H3z M7 9v6 M12 5v14 M17 9v6",
    {
      en: "Gaps and occlusion",
      ko: "가림과 추적 비교",
      ja: "遮蔽と追跡の比較",
    },
  );
  add(
    "dropouts",
    "M3 6h18M3 18h18M4 10v4m4-4v4m8-4v4m4-4v4",
    { en: "Missing frames", ko: "프레임 누락과 낙상", ja: "フレーム欠落と転倒" },
  );
  add("annotation", "M3 3h18v12H3zM4 20h4m3 0h9M8 6v6m6-6v6", {
    en: "Mark an event",
    ko: "사건 구간 기록",
    ja: "事象の記録",
  });
  add("plume", "M12 2c0 5-6 7-6 12a6 6 0 0 0 12 0c0-3-1-5-3-7 0 2-1 3-2 3 1-4 0-6-1-8z", {
    en: "Flame and smoke",
    ko: "불꽃·연기 비교",
    ja: "炎と煙の比較",
  });
  add("ceiling", "M3 20h18M5 17v-3a7 7 0 0 1 14 0v3M4 17h16M9 10V5h6v5M8 3l8 0", {
    en: "Posture and hard hats",
    ko: "자세와 안전모",
    ja: "姿勢とヘルメット",
  });
  add("clocks", "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2", {
    en: "Three clocks", ko: "세 가지 시각", ja: "三つの時刻",
  });
  add("offsets", "M3 5v14M21 5v14M7 8h9l-2-2m3 10H8l2 2M12 4v16", {
    en: "Camera clocks",
    ko: "카메라 시간차",
    ja: "カメラの時間差",
  });
  add(
    "focus",
    "M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0",
    {
      en: "Hard hat close-up",
      ko: "안전모 확대 비교",
      ja: "ヘルメットを拡大",
    },
  );
  add(
    "tiles",
    "M3 8V3h5M16 3h5v5M3 16v5h5M16 21h5v-5M9 17v-2a3 3 0 0 1 6 0v2M10 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
    {
      en: "Distant people",
      ko: "멀리 있는 사람 찾기",
      ja: "遠くの人物検出",
    },
  );
})();
