import { copy } from "./elapsed-copy.js";
import { body } from "./elapsed-view.js";
import { ruler, scene } from "./elapsed-scene.js";
import {
  PATTERNS,
  METHODS,
  OUTCOMES,
  SCHEDULES,
  choose,
  focus,
  fmt,
  masked,
  points,
  rate,
  record,
  restore,
  verified,
} from "./elapsed-core.js";

const PLAN = "8b47350c6d02c27342a7f5d0498055bae51290432b733d6b11b4bdfe4e9f374a";
const SHA = "e1f5b926ff74cd00beb65e7c3f9b6c9dcff0a7a160556e3a8b25e8d4ac6ae179";
const GIT = "https://github.com/aetherion-dt/aetherion-edge-vision/blob/";
const $ = (name) => document.getElementById("et" + name);
const make = (tag, text, cls = "") => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const press = (button, value) =>
  button.setAttribute("aria-pressed", String(value));
const locales = ["en", "ko", "ja"];
function symbol(pace) {
  const host = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  host.setAttribute("viewBox", "0 0 100 16");
  host.setAttribute("aria-hidden", "true");
  host.innerHTML =
    '<path d="M5 8h90" stroke="currentColor" stroke-width="2" opacity=".5"/>' +
    SCHEDULES[pace]
      .map(
        (tick) =>
          '<circle cx="' +
          (5 + tick * 15) +
          '" cy="8" r="4.5" fill="currentColor"/>',
      )
      .join("");
  return host;
}
export function start(loader) {
  const page = document.createElement("main");
  page.id = "timeLab";
  page.setAttribute("translate", "no");
  page.innerHTML = body;
  loader.replaceWith(page);
  let lang,
    report,
    player,
    feedback,
    failed = false;
  let s = restore(new URL(location.href).searchParams);
  let restoring = true;
  const current = () => ({ s, report });
  const word = (k, params = {}) =>
    copy[k][locales.indexOf(lang)].replace(
      /\{(\w+)\}/g,
      (_, key) => params[key] ?? "",
    );
  const text = (id, key, args) => {
    $(id).textContent = word(key, args);
  };
  // Key repeats can outpace the browser's history quota. Never block drawing
  // or copy an older selection when the address bar has to catch up.
  const changes = [];
  let queued = false,
    trailing;
  function address() {
    const where = new URL(location.href);
    where.search = record(s, lang);
    return where;
  }
  function flush() {
    queued = false;
    clearTimeout(trailing);
    const where = address();
    if (where.href === location.href) return;
    const now = performance.now();
    while (changes.length && now - changes[0] > 11000) changes.shift();
    if (changes.length >= 64) {
      trailing = setTimeout(flush, Math.max(120, 11010 - (now - changes[0])));
      return;
    }
    try {
      history.replaceState(history.state, "", where);
      changes.push(now);
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
    }
  }
  function drawRoute() {
    if (!queued) {
      queued = true;
      queueMicrotask(flush);
    }
    page.querySelector("[data-bands]").href =
      "bands.html?" +
      new URLSearchParams({
        lang,
        cam: s.cam,
        model: s.model,
        mask: masked(s) ? "1" : "0",
        rate: String(rate(s)),
      });
    $("Guide").href =
      GIT + "main/docs/elapsed" + (lang === "en" ? "" : "." + lang) + ".md";
    $("Plan").href =
      GIT +
      "bec963960b6617ed5d156b30465d2abbd18032a0/research/elapsed-plan.json";
    $("Live").href = "browser.html?model=multi&clip=hall&lang=" + lang;
  }
  function language() {
    lang = locales.includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
    page
      .querySelectorAll("[data-et]")
      .forEach((el) => (el.textContent = word(el.dataset.et)));
    page.querySelectorAll("[data-label]").forEach((el) => {
      el.title = word(el.dataset.label);
      el.setAttribute("aria-label", el.title);
    });
    document.title = word("title") + " · Aetherion Edge Vision";
    if (lang === "ja") {
      const heading = page.querySelector("h1");
      const label = word("title");
      const split = label.indexOf("追跡");
      if (split > 0)
        heading.replaceChildren(
          make("span", label.slice(0, split)),
          make("span", label.slice(split)),
        );
    }
    $("Patterns").setAttribute("aria-label", word("pace"));
    $("Feedback").textContent = "";
    if (failed) $("Wait").querySelector("p").textContent = word("error");
    drawRoute();
    build();
    if (report) render();
  }
  function build() {
    const patterns = [],
      sweeps = [];
    const headings = make("div", "", "etSweepHead");
    for (const k of ["pace", "assume", "actual", "delta"])
      headings.append(make("span", word(k)));
    sweeps.push(headings);
    for (const key of PATTERNS) {
      const b = make("button", "");
      b.append(symbol(key), make("span", word(key)));
      b.dataset.pace = key;
      patterns.push(b);
      const r = make("button", "");
      r.dataset.pace = key;
      r.append(
        make("span", word(key)),
        make("b", ""),
        make("b", ""),
        make("b", ""),
      );
      sweeps.push(r);
    }
    $("Patterns").replaceChildren(...patterns);
    $("Sweep").replaceChildren(...sweeps);
    const table = make("table", "");
    const head = table.createTHead().insertRow();
    for (const k of ["method", ...OUTCOMES]) {
      const th = make("th", word(k));
      th.scope = "col";
      head.append(th);
    }
    const main = table.createTBody();
    for (const method of METHODS) {
      const tr = main.insertRow();
      tr.dataset.kind = method;
      const th = make("th", "");
      th.scope = "row";
      const label = make(method === "timed" ? "b" : "button", word(method));
      if (method !== "timed") label.dataset.rule = method;
      th.append(label, make("span", "", "etInline"));
      tr.append(th);
      for (const name of OUTCOMES) {
        const cell = tr.insertCell();
        const small = make("small", word(name));
        small.setAttribute("aria-hidden", "true");
        cell.append(small, make("b", ""));
      }
    }
    $("Table").replaceChildren(table);
  }
  function fillControls() {
    $("Cam").value = s.cam;
    $("Model").value = s.model;
    $("Rate").value = String(rate(s));
    for (const b of page.querySelectorAll("[data-strip]")) {
      b.disabled = rate(s) === 1;
      press(b, b.dataset.strip === (masked(s) ? "1" : "0"));
    }
    $("Patterns").hidden = rate(s) !== 3;
    $("RateNote").hidden = rate(s) === 3;
    text("RateNote", rate(s) === 1 ? "oneHint" : "uniformHint");
    for (const b of page.querySelectorAll("[data-pace]"))
      press(b, b.dataset.pace === s.pace);
  }
  function details(d) {
    const { active, diff } = d;
    for (const r of $("Table").querySelectorAll("tr[data-kind]")) {
      const name = r.dataset.kind;
      const b = r.querySelector("button");
      if (b) {
        press(b, name === s.rule);
        const item = active.againstTimed[name];
        r.querySelector(".etInline").textContent =
          name === s.rule
            ? word("sharedLabel", {
                n: item.shared,
                a: item.beforeShared,
                b: item.afterShared,
              })
            : "";
      }
      r.classList.toggle("marked", name === s.rule);
      for (const [i, value] of active.counts[name].entries())
        r.cells[i + 1].querySelector("b").textContent = value;
    }
    text("CompareTitle", "move", { rule: word(s.rule) });
    text("Common", "common", {
      n: diff.shared,
      a: diff.beforeShared,
      b: diff.afterShared,
    });
    $("SecondaryGain").textContent = "+" + diff.gained;
    $("SecondaryLoss").textContent = diff.lost ? "−" + diff.lost : "0";
    $("PhaseMethod").hidden = !active.fromEven;
    if (active.fromEven) {
      const [win, lose] = active.fromEven[s.rule];
      text("PhaseMethod", "methodPhase", { name: word(s.rule), win, lose });
    }
  }
  function counts(d) {
    const { paired, panel, first, last, delta, primary, uniform, active } = d;
    text("Camera", "scope", { cam: s.cam, n: panel.windows });
    text("Total", "denominator", { total: panel.pairs });
    text("AllCount", "allLabel", { total: panel.pairs });
    $("Recap").hidden = false;
    text("Recap", "recap", { a: first, b: last });
    $("First").textContent = first;
    $("Last").textContent = last;
    $("Delta").textContent = fmt(delta);
    $("PP").textContent =
      (delta > 0 ? "+" : "") + points(first, last, panel.pairs) + word("pp");
    $("Delta").className = delta > 0 ? "inc" : delta < 0 ? "dec" : "";
    const bars = page.querySelectorAll(".etBarGroup .etTrack b");
    for (const [i, n] of [first, last].entries())
      bars[i].style.width = (n / panel.pairs) * 100 + "%";
    $("Both").textContent = paired.both;
    $("Win").textContent = paired.gained ? "+" + paired.gained : "0";
    $("Lose").textContent = paired.lost ? "−" + paired.lost : "0";
    text(
      "Observation",
      uniform
        ? "sameClock"
        : delta
          ? paired.gained === 0
            ? "lossOnly"
            : paired.lost === 0
              ? "gainsOnly"
              : "contrast"
          : paired.gained
            ? "balanced"
            : "flat",
      {
        win: paired.gained,
        lose: paired.lost,
        n: paired.gained || paired.lost,
      },
    );
    text("Paired", "paired", {
      paired: panel.paired,
      total: panel.pairs,
      missing: panel.pairs - panel.paired,
    });
    $("Omit").hidden = !primary;
    const [a, b] = panel.drop30;
    text("Omit", a === b ? "stable" : "drop", {
      lo: fmt(a),
      hi: fmt(b),
      n: fmt(a),
    });
    for (const row of d.neighbors) {
      const b = $("Sweep").querySelector('[data-pace="' + row.pace + '"]');
      const cells = b.querySelectorAll("b");
      cells[0].textContent = row.a;
      cells[1].textContent = row.b;
      cells[2].textContent = fmt(row.net);
      cells[2].className = row.net > 0 ? "inc" : row.net < 0 ? "dec" : "";
      b.setAttribute(
        "aria-label",
        [
          word(row.pace),
          word("assume") + " " + row.a,
          word("actual") + " " + row.b,
          word("delta") + " " + fmt(row.net),
        ].join(", "),
      );
    }
    $("Phase").hidden = !active.fromEven;
    if (active.fromEven) {
      const [win, lose] = active.fromEven.timed;
      text("Phase", "phaseInfo", { win, lose });
    }
    details(d);
  }
  function render() {
    player.pause();
    fillControls();
    counts(focus(report, s));
    ruler("Mean", s, word);
    ruler("Time", s, word);
    player.read();
    player.draw();
  }
  function move(k, value, playing = false) {
    if (!report) return;
    if (!playing) player.pause();
    s = choose(s, k, value);
    drawRoute();
    if (k === "step" || k === "zoom") return player.draw();
    if (k === "rule") return details(focus(report, s));
    render();
  }
  async function load() {
    failed = false;
    $("Reload").hidden = true;
    $("Wait").querySelector("p").textContent = word("load");
    let data;
    try {
      const buf = await verified("outputs/elapsed.json", SHA);
      data = JSON.parse(new TextDecoder().decode(buf));
      if (data.schema !== 1 || data.plan !== PLAN || data.sequences !== 11830)
        throw Error("Mismatch");
    } catch {
      failed = true;
      $("Wait").querySelector("p").textContent = word("error");
      $("Reload").hidden = false;
      return;
    }
    report = data;
    $("Wait").hidden = true;
    $("Body").hidden = false;
    render();
    if (
      restoring &&
      ["#etDetailed", "#etResult"].includes(location.hash) &&
      performance.getEntriesByType("navigation")[0]?.type !== "back_forward"
    )
      requestAnimationFrame(() => {
        if (restoring && ["#etDetailed", "#etResult"].includes(location.hash))
          document
            .getElementById(location.hash.slice(1))
            .scrollIntoView({ block: "start" });
      });
  }
  $("Reset").onclick = () => move("main");
  $("Cam").onchange = (e) => move("cam", e.target.value);
  $("Model").onchange = (e) => move("model", e.target.value);
  $("Rate").onchange = (e) => move("rate", e.target.value);
  $("Reload").onclick = load;
  $("Share").onclick = async () => {
    player.pause();
    drawRoute();
    clearTimeout(feedback);
    try {
      await navigator.clipboard.writeText(address().href);
      text("Feedback", "copied");
    } catch {
      text("Feedback", "useURL");
    }
    feedback = setTimeout(() => ($("Feedback").textContent = ""), 3000);
  };
  page.addEventListener("click", (e) => {
    const button = e.target.closest("[data-strip],[data-pace],[data-rule]");
    if (button)
      for (const [key, kind] of [
        ["strip", "mask"],
        ["pace", "pace"],
        ["rule", "rule"],
      ])
        if (button.dataset[key] !== undefined) move(kind, button.dataset[key]);
  });
  for (const event of ["wheel", "touchstart", "keydown", "pointerdown"])
    window.addEventListener(event, () => (restoring = false), {
      passive: true,
      once: true,
    });
  player = scene({ $, word, current, move });
  language();
  window.addEventListener("visionlanguage", language);
  load();
}
