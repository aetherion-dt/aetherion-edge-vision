// The monitor gives this module only public clip references and their
// event times. It never receives a private file, stream or image.
import { clips, t, language, seconds, guide } from "./incident-copy.js";
import { createBoard } from "./incident-board.js";
import { createInspector } from "./incident-view.js";
const $ = (id) => document.getElementById(id);
const momentSHA =
  "1361857033d0587063b47c9eb958c8078d47581c618bf1fd3f849e538f2f1ce5";
const style = document.createElement("link");
style.rel = "stylesheet";
style.href = "incident.css";
document.head.append(style);
async function read(url, hash) {
  const res = await fetch(url);
  if (!res.ok) throw Error("case data");
  const bytes = await res.arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  if (hash !== digest) throw Error("case data integrity");
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function loadCases() {
  const data = await read("outputs/review-moments.json", momentSHA);
  const [fo] = await Promise.all([
    read(
      "outputs/focus-examples.json",
      data.inputs["outputs/focus-examples.json"],
    ),
    import("./focus-core.js"),
    import("./focus-pixels.js"),
  ]);
  await import("./focus-draw.js");
  return { ...data, examples: fo.examples.bridge };
}
const make = (tag, key, parent) => {
  const el = document.createElement(tag);
  el.id = key;
  el.translate = false;
  if (tag === "button") el.type = "button";
  parent?.append(el);
  return el;
};
const isDisplayed = (node) =>
  node?.isConnected && !node.hidden && node.getClientRects().length > 0;
function verifiedTime(us, sec) {
  const n = us / 50000;
  return Number.isSafeInteger(us) &&
    us >= 0 &&
    Math.abs(n - Math.round(n)) < 0.005 &&
    Math.abs(us / 1e6 - sec) < 0.25
    ? Math.round(n)
    : null;
}
export function mount({ inspection, local, meta, models, media, active }) {
  const liveMain = $("monitorHead").closest("main");
  const ledger = new WeakMap();
  const button = make("button", "incidentTrigger");
  const preset = make("a", "incidentPreset");
  preset.className = "action";
  preset.href = "?clip=inspect&lang=" + language();
  $("presets").prepend(preset);
  button.hidden = true;
  button.setAttribute("aria-haspopup", "dialog");
  $("compareEvent").before(button);
  let selected = null,
    current = null,
    trigger = null,
    historyEntry = false,
    board = null;
  const dlg = make("dialog", "incidentDetail", document.body);
  dlg.setAttribute("aria-labelledby", "ixTitle");
  dlg.className = "ix";
  const viewer = createInspector(dlg, { close, media, meta, local });
  function onLang() {
    preset.textContent = t("preset");
    button.textContent = t("liveAction");
    board?.localize();
    viewer.localize();
    if (board?.visible())
      document.title = t("desk") + " · Aetherion Edge Vision";
  }
  function present(target, control, record = true) {
    if (dlg.open || !target || !media(target.clip)) return;
    current = target;
    trigger = control;
    if (record) {
      const url = new URL(location.href);
      // Only a hand-selected public case can go into a shareable link.
      if (target.saved && inspection)
        url.searchParams.set("moment", target.clip);
      try {
        history.pushState({ ...history.state, ixOpen: true }, "", url);
        historyEntry = true;
      } catch {
        historyEntry = false;
      }
    }
    dlg.showModal();
    dlg.scrollTop = 0;
    document.body.classList.add("ix-open");
    viewer.open(target);
  }
  function close(back = true) {
    if (!current) return;
    const focus = trigger;
    current = null;
    trigger = null;
    viewer.close();
    if (dlg.open) dlg.close();
    document.body.classList.remove("ix-open");
    if (isDisplayed(focus)) focus.focus({ preventScroll: true });
    else if (isDisplayed(button)) button.focus({ preventScroll: true });
    if (back && historyEntry && history.state?.ixOpen) history.back();
    historyEntry = false;
  }
  function restore() {
    const key = new URL(location.href).searchParams.get("moment");
    if (!board?.visible() || !clips.includes(key)) return;
    if (history.state?.ixOpen) {
      historyEntry = true;
      present(board.caseFor(key), board.trigger(key), false);
    } else {
      const u = new URL(location.href);
      u.searchParams.delete("moment");
      history.replaceState(history.state, "", u);
      present(board.caseFor(key), board.trigger(key));
    }
  }
  function toMonitor() {
    close();
    if (!board?.visible()) return;
    board.hide();
    liveMain.hidden = false;
    document.title = local("title") + " · Aetherion Edge Vision";
    const u = new URL(location.href);
    u.searchParams.set("view", "monitor");
    u.searchParams.delete("moment");
    history.replaceState(history.state, "", u);
    $("start").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function select(event) {
    selected = ledger.get(event) || null;
    button.hidden = !selected;
    if (selected)
      button.textContent =
        t("liveAction") + " · " + seconds(selected.frame / 20);
  }
  function record(event, us, boxes, metadataOnly) {
    if (
      !media(event.source) ||
      !Number.isFinite(event.sec) ||
      event.sec < 0 ||
      event.sec > 3600
    )
      return;
    const frame = verifiedTime(us, event.sec);
    // Coordinates from a public trigger stay in this tab, never in exports.
    const draws =
      metadataOnly || frame === null || event.type === "lost"
        ? []
        : boxes
            .map((b) => [b.x / 960, b.y / 540, b.r / 960, b.d / 540])
            .filter(
              (b) => b.every(Number.isFinite) && b[2] > b[0] && b[3] > b[1],
            );
    ledger.set(event, {
      clip: event.source,
      index: event.i,
      frame: frame ?? Math.floor(event.sec * 20),
      exact: frame !== null,
      saved: false,
      title: local(event.source),
      type: event.type,
      net: models[event.model],
      limit: event.limit,
      count: event.n,
      draws,
    });
  }
  button.onclick = () => present(selected, button);
  dlg.addEventListener("cancel", (ev) => {
    ev.preventDefault();
    close();
  });
  dlg.addEventListener("close", () => {
    if (!dlg.open) close();
  });
  window.addEventListener("popstate", () => {
    if (dlg.open) close(false);
    else restore();
  });
  window.addEventListener("visionlanguage", onLang);
  window.addEventListener("pagehide", () => {
    close(false);
    board?.release();
  });
  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted && board?.visible()) {
      board.refresh();
      restore();
    }
  });
  onLang();
  return {
    select,
    record,
    toMonitor,
    clear() {
      selected = null;
      if (current && !current.saved) close();
    },
    dropBoxes(events) {
      for (const entry of events) {
        const rec = ledger.get(entry);
        if (rec) rec.draws = [];
      }
      if (current && !current.saved) close();
    },
    async ready() {
      if (
        !inspection ||
        new URL(location.href).searchParams.get("view") === "monitor"
      )
        return;
      const host = make("main", "incidentCases");
      host.className = "ix";
      host.setAttribute("aria-label", t("desk"));
      liveMain.before(host);
      liveMain.hidden = true;
      host.textContent = t("loading");
      try {
        const loaded = await loadCases();
        if (active()) {
          host.remove();
          liveMain.hidden = false;
          return;
        }
        board = createBoard(host, {
          data: loaded,
          media,
          meta,
          present,
          toMonitor,
        });
        onLang();
        restore();
      } catch {
        host.replaceChildren();
        host.classList.add("ix-failure");
        make("p", "ixError", host).textContent = t("unavailable");
        make("a", "ixHelp", host).href = guide();
        $("ixHelp").textContent = t("method");
        liveMain.hidden = false;
      }
    },
  };
}
