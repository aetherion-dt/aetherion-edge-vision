import { $, t, lang, localize, glyph } from "./indoor-copy.js";
import { film } from "./indoor-film.js";
import { explore } from "./indoor-series.js";
import { compareDays } from "./indoor-compare.js";

const base = "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
const pins = {
  study: "864eaba7a8963d2058d94a7f0e1c9486893e743d8aa72dc19703154110d53b14",
  media: "e54a6335db92e1d9d93f7878413dfb0d29e961cb979707bf59b075dbe38ba2e1",
};
const C = PlumeCore;
const anchors = [
  "inWindow",
  "iwChart",
  "iwControls",
  "inExplore",
  "inCompare",
  "inReplay",
  "inCredits",
  "inDevice",
  "inTiming",
  "inLog",
];
const attr = (key, href) =>
  `<a rel="noreferrer" href="${href}" data-in="${key}"></a>`;

function outline() {
  return `<div class="inNav" role="navigation">
    <a href="#inReplay">${glyph("M3 5h18v14H3zM10 9l5 3-5 3z")}<span data-in="films"></span></a>
    <a href="#inExplore">${glyph("M3 3v17h18M6 14l4-5 4 3 6-7")}<span data-in="records"></span></a>
    <a href="#inCompare">${glyph("M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z")}<span data-in="score"></span></a>
    <a href="#inWindow">${glyph("M3 5h18v14H3zM8 5v14M16 5v14M10 12h4")}<span data-in="windows"></span></a>
    <span data-in="corpus"></span>
   </div>
   <section id="inReplay"></section>
   <section id="inExplore"></section>
   <section id="inCompare"></section>
   <section id="inWindow" aria-labelledby="iwHeading"></section>
   <footer class="inCard" id="inCredits">
    <div class="inAround"><h3 data-in="openSource"></h3><a href="#inReplay" data-in="top"></a></div>
    <p>Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang &amp; Gang Wang ·
     <a href="https://doi.org/10.6084/m9.figshare.28804448.v1" rel="noreferrer">MmodalFire v1</a> ·
     <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer">CC BY 4.0</a></p>
    <p data-in="edit"></p>
    <div class="inLinks">
     <a id="inGuide" data-in="guide"></a>
     ${attr("paper", "https://doi.org/10.1038/s41597-026-06810-6")}
     ${attr("plan", base + "research/indoor-plan.json")}
     ${attr("results", "outputs/indoor-study.json")}
     ${attr("provenance", base + "research/indoor-runs.json")}
    </div>
   </footer>`;
}

export async function open({ root, label }) {
  const u = new URL(location.href),
    input = u.searchParams;
  const [assets, study, media] = await Promise.all([
    C.assets(),
    C.json("outputs/indoor-study.json", pins.study),
    C.json("outputs/indoor-media.json", pins.media),
  ]);
  C.check(
    study.schema === 1 &&
      study.passes.length &&
      study.identical &&
      media.schema === 1,
  );
  const samples = await C.json("outputs/indoor-traces.json", study.records[0]);
  C.check(samples.plan === study.plan && media.plan === study.plan);
  const report = study.passes[0];
  C.check(
    report.sessions.length === 33 &&
      report.forwards === samples.forwards &&
      media.clips.length >= 2,
  );
  const host = document.createElement("div");
  host.id = "inLab";
  host.hidden = true;
  host.innerHTML = outline();
  root.append(host);
  let last = -Infinity,
    timer;
  // Keep only validated, public experiment settings in share links.
  const share = new URL("plume.html?view=indoor", location.href);
  function save(args, now = false) {
    for (const [k, v] of Object.entries(args)) {
      if (v === null) share.searchParams.delete(k);
      else share.searchParams.set(k, String(v));
    }
    function commit() {
      share.searchParams.set("lang", lang());
      share.hash = anchors.includes(location.hash.slice(1))
        ? location.hash
        : "";
      if (share.href !== location.href) {
        try {
          history.replaceState(history.state, "", share.href);
          last = performance.now();
        } catch (e) {
          if (e.name !== "SecurityError") throw e;
        }
      }
    }
    clearTimeout(timer);
    if (now || performance.now() - last > 260) commit();
    else timer = setTimeout(commit, 270);
  }
  function go(id) {
    if (!anchors.includes(id)) return;
    const target = document.getElementById(id);
    if (!target) return;
    if (target.tagName === "DETAILS") target.open = true;
    target.scrollIntoView({ behavior: "instant", block: "start" });
  }
  const explorer = explore(
    report,
    samples,
    input,
    save,
    media.clips,
    (k, n) => {
      clip.watch(k, n);
      if (location.hash !== "#inReplay") location.hash = "inReplay";
      go("inReplay");
    },
  );
  function showLog(id, k) {
    clip.pause();
    explorer.select(id, k, false);
    if (location.hash !== "#inLog") location.hash = "inLog";
    go("inLog");
  }
  const compare = compareDays(report, samples, input, save, showLog);
  const clip = film(report, samples, media, assets, input, save, showLog);
  let windowSection;
  const comparison = import("./indoor-window-view.js")
    .then((mod) =>
      mod.windows(report, samples, pins.study, input, save, showLog),
    )
    .then((paint) => {
      windowSection = paint;
    })
    .catch(() => {
      windowSection = () => {
        $("Window").textContent = label("fileError");
      };
      windowSection();
      $("Window").dataset.ready = "false";
    });
  function translate(initial = false) {
    document.title = t("title") + " · Aetherion Edge Vision";
    root.querySelector("h1").textContent = t("title");
    document.getElementById("plSubtitle").textContent = t("subtitle");
    $("Guide").href =
      base + "docs/indoor" + (lang() === "en" ? "" : "." + lang()) + ".md";
    localize(host);
    explorer.translate();
    compare();
    windowSection?.();
    if (!initial) clip.translate();
  }
  const btn = document.getElementById("plShare");
  btn.hidden = false;
  btn.onclick = async () => {
    save({}, true);
    const notice = document.getElementById("plMessage");
    try {
      await navigator.clipboard.writeText(share.href);
      notice.textContent = label("copied");
    } catch {
      notice.textContent = label("copyFailed");
    }
    setTimeout(() => {
      notice.textContent = "";
    }, 3000);
  };
  translate(true);
  host.hidden = false;
  document.getElementById("plBoot").hidden = true;
  const start = clip.start();
  const section = u.hash.slice(1);
  const fresh =
    performance.getEntriesByType("navigation")[0]?.type !== "back_forward";
  let touched = false;
  const cancel = new AbortController();
  for (const ev of ["wheel", "pointerdown", "touchstart", "keydown"]) {
    window.addEventListener(
      ev,
      () => {
        touched = true;
        cancel.abort();
      },
      { passive: true, signal: cancel.signal },
    );
  }
  if (fresh) go(section);
  window.addEventListener("visionlanguage", () => {
    translate();
    save({});
  });
  window.addEventListener("pagehide", () => {
    clearTimeout(timer);
    cancel.abort();
  });
  host.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link && link.hash !== "#inReplay") clip.pause();
  });
  await start;
  if (["inWindow", "iwChart", "iwControls", "inCredits"].includes(section))
    await comparison;
  if (fresh && !touched && location.hash === u.hash) go(section);
  cancel.abort();
}
