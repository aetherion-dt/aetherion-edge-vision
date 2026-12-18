import {
  $,
  t,
  labels,
  lang,
  name,
  pressed,
  localize,
  glyph,
} from "./indoor-copy.js";
import { train, byDate, reproduce } from "./indoor-fit.js";

const percent = (v) =>
  v === null
    ? "—"
    : (v * 100).toLocaleString(lang(), {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }) + "%";
const delta = (v) =>
  t("point", (v > 0 ? "+" : v < 0 ? "−" : "") + (100 * Math.abs(v)).toFixed(1));
const sign = (v) => (v > 0 ? "higher" : v < 0 ? "lower" : "tie");
const score = (v) => (v < 0 ? "−" : "+") + (Math.abs(v) / 1000000).toFixed(4);
const tick = (v) => (v > 0 ? "✓" : v < 0 ? "×" : "=");

export function compareDays(report, traces, query, save, openRow) {
  const root = $("Compare");
  // Compute every held-out score before presenting the interactive controls.
  const { rows, scaled } = reproduce(report, traces);
  const filters = new URLSearchParams(query);
  const initial = Number(filters.get("sensors") ?? 63);
  let mask =
    Number.isInteger(initial) && initial >= 0 && initial <= 63 ? initial : 63;
  let day = filters.get("day") === "4" ? 4 : 10;
  let camera = filters.get("camera") !== "0";
  if (!mask) camera = true;
  let noBlank = filters.get("blank") === "0",
    cal,
    ours;
  let positiveId = filters.get("mat"),
    controlId = filters.get("ctrl");
  root.innerHTML = `
    <div class="inSectionTitle">
      <div><small class="inBadge mint" data-in="fitted"></small><h2 data-in="auditTitle"></h2></div>
      <a href="#inReplay" data-in="top"></a>
    </div>
    <p class="inLead" data-in="auditIntro"></p>
    <div class="inScoring">
     <section class="inCard" id="inTrain">
      <div class="inAround"><h3 data-in="selectFeatures"></h3><button type="button" class="inText" id="inRevert" data-in="reset"></button></div>
      <div class="inSteps" id="inPresets" role="group" data-in-label="presets">
       <button type="button" data-fit="C" data-in="onlyCamera"></button>
       <button type="button" data-fit="S" data-in="onlySensors"></button>
       <button type="button" data-fit="C+S" data-in="fusion"></button>
      </div>
      <div id="inInputs" role="group" data-in-label="presets">
        <label><input type="checkbox" id="inCamera"><b data-in="camera"></b><small>YOLO26s · 928</small></label>
        ${Array.from({ length: 6 }, (_, j) => `<label><input type="checkbox" data-index="${j}"><span></span></label>`).join("")}
      </div>
      <div class="inDiv"></div>
      <div class="inAround"><h3 data-in="metric"></h3><small id="inVariant" class="inBadge"></small></div>
      <div id="inMetrics" aria-live="polite" aria-atomic="true"></div>
      <p class="inMinor" data-in="metricHint"></p>
      <div class="inDuration"><b data-in="shortcut"></b><p id="inSchedule"></p></div>
     </section>
     <section class="inCard" id="inWithin">
      <div class="inAround">
       <h3 data-in="gridLabel"></h3>
       <div class="inSteps" role="group" id="inDays" data-in-label="days">
         <button type="button" data-date="4"></button><button type="button" data-date="10"></button>
       </div>
      </div>
      <div class="inAround inMatrixCaption"><span id="inSplit"></span><b id="inPairN"></b></div>
      <p class="inMinor" data-in="pairInfo"></p>
      <div class="inMatrix" id="inTable"></div>
      <div id="inKey"></div>
      <div id="inPairDetails" aria-live="polite" aria-atomic="true"></div>
      <p class="inMinor" data-in="compareWhy"></p>
      <div class="inDiv"></div>
      <label id="inBlankLabel"><input type="checkbox" id="inBlank"><span data-in="useControls"></span></label>
      <p class="inMinor" data-in="blankInfo"></p>
     </section>
    </div>
    <details class="inCard inFine"><summary data-in="verify"></summary>
      <h3 id="inParity"></h3><p data-in="method"></p>
      <div id="inAllFits"></div>
      <p data-in="caveat"></p>
    </details>`;
  function memo() {
    save({
      sensors: mask === 63 ? null : mask,
      camera: camera ? null : "0",
      blank: noBlank ? "0" : null,
      day: day === 10 ? null : day,
      mat: positiveId || null,
      ctrl: controlId || null,
    });
  }
  const summarize = (scores) => byDate(rows, scores, noBlank);
  const preset = () =>
    camera
      ? mask === 0
        ? "C"
        : mask === 63
          ? "C+S"
          : null
      : mask === 63
        ? "S"
        : null;
  function metrics() {
    const ref = summarize(scaled.C);
    const duration = summarize(scaled.duration).days[1];
    $("Schedule").textContent = t(
      "schedule",
      duration.wins,
      duration.n,
      ref.days[1].wins,
    );
    $("Metrics").innerHTML =
      `<div class="inAUC">
     <div><small>${t("dateMean")}</small><strong>${percent(cal.mean)}</strong></div>
     <div><small>${t("shift")}</small><b>${delta(cal.mean - ref.mean)}</b></div>
    </div>` +
      cal.days
        .map(
          (g, j) => `<div class="inMeasure">
       <div class="inAround"><b>${t("day", g.day)}</b><small>${t("pairs", g.n)}</small></div>
       ${[
         [t("onlyCamera"), ref.days[j].auc],
         [t("yourChoice"), g.auc],
       ]
         .map(
           ([key, x]) =>
             `<div class="inRate"><span>${key}</span><i><u style="width:${100 * x}%"></u></i><b>${percent(x)}</b></div>`,
         )
         .join("")}
     </div>`,
        )
        .join("");
    $("Variant").textContent = t(
      preset() && !noBlank ? "original" : "optional",
    );
    $("AllFits").innerHTML = `<div class="inBackcheck">
      <div><b>${t("presets")}</b><b>${t("day", 4)}</b><b>${t("day", 10)}</b><b>${t("dateMean")}</b></div>
      ${Object.entries({
        C: "onlyCamera",
        S: "onlySensors",
        "C+S": "fusion",
        duration: "length",
      })
        .map(([mode, title]) => {
          const a = summarize(scaled[mode]);
          return `<div><span>${t(title)}</span><span>${percent(a.days[0].auc)}</span><span>${percent(a.days[1].auc)}</span><b>${percent(a.mean)}</b></div>`;
        })
        .join("")}
    </div>`;
  }
  function selectCell(a, b) {
    const x = rows[a],
      y = rows[b];
    positiveId = x.id;
    controlId = y.id;
    const state = sign(ours[a] - ours[b]);
    for (const el of $("Table").querySelectorAll("button"))
      pressed(el, +el.dataset.a === a && +el.dataset.b === b);
    $("PairDetails").innerHTML =
      `<div class="inVerdict" data-win="${state}">${tick(ours[a] - ours[b])} ${t(state)}</div>
      ${[a, b].map((i) => `<button type="button" data-sample="${rows[i].id}"><span>${name(rows[i])}</span><b>${score(ours[i])}</b> ${glyph("M6 18 18 6M6 6h12v12")}</button>`).join("")}`;
  }
  function matrix() {
    const g = cal.days.find((v) => v.day === day);
    const fold = report.folds.find((v) => v.day === day);
    $("Split").textContent = t("fitStats", fold.train.length, fold.test.length);
    $("PairN").textContent = t("pairs", g.n);
    for (const button of $("Days").children) {
      const v = +button.dataset.date;
      button.textContent = t("day", v);
      pressed(button, v === day);
    }
    const table = $("Table");
    table.style.setProperty("--columns", g.control.length);
    table.innerHTML =
      `<span aria-hidden="true">↘</span>${g.control.map((i) => `<strong>${rows[i].id}</strong>`).join("")}` +
      g.matrix
        .map((record, r) => {
          const a = g.positive[r];
          return (
            `<strong>${rows[a].id}</strong>` +
            record
              .map((v, k) => {
                const b = g.control[k];
                return `<button type="button" data-win="${sign(v)}" data-a="${a}" data-b="${b}" aria-label="${name(rows[a])} / ${name(rows[b])} · ${t(sign(v))}">${tick(v)}</button>`;
              })
              .join("")
          );
        })
        .join("");
    $("Key").innerHTML = [
      ["higher", "✓", g.wins],
      ["tie", "=", g.ties],
      ["lower", "×", g.losses],
    ]
      .map(
        ([key, symbol, count]) =>
          `<span><i data-win="${key}">${symbol}</i>${t(key)} <b>${count}</b></span>`,
      )
      .join("");
    const find = (set, id) => set.find((i) => rows[i].id === id) ?? set[0];
    selectCell(find(g.positive, positiveId), find(g.control, controlId));
  }
  function refresh() {
    $("Camera").checked = camera;
    $("Camera").disabled = !mask;
    for (const el of $("Inputs").querySelectorAll("[data-index]")) {
      const n = +el.dataset.index;
      el.checked = Boolean(mask & (1 << n));
      el.disabled = !camera && mask === 1 << n;
      el.nextElementSibling.textContent = labels()[n];
    }
    for (const el of $("Presets").children)
      pressed(el, preset() === el.dataset.fit);
    $("Blank").checked = !noBlank;
    ours = train(rows, { camera, sensors: mask });
    cal = summarize(ours);
    metrics();
    matrix();
  }
  $("Inputs").onchange = (e) => {
    const el = e.target;
    if (el.id === "inCamera") camera = el.checked;
    else if (el.hasAttribute("data-index"))
      mask ^= 1 << Number(el.dataset.index);
    if (!camera && !mask) camera = true;
    refresh();
    memo();
  };
  $("Presets").onclick = (e) => {
    const k = e.target.closest("button")?.dataset.fit;
    if (!k) return;
    mask = k === "C" ? 0 : 63;
    camera = k !== "S";
    refresh();
    memo();
  };
  $("Blank").onchange = () => {
    noBlank = !$("Blank").checked;
    refresh();
    memo();
  };
  $("Revert").onclick = () => {
    day = 10;
    mask = 63;
    camera = true;
    noBlank = false;
    positiveId = null;
    controlId = null;
    refresh();
    memo();
  };
  $("Days").onclick = (e) => {
    const k = e.target.closest("button")?.dataset.date;
    if (!k) return;
    day = +k;
    matrix();
    memo();
  };
  $("Table").onclick = (e) => {
    const el = e.target.closest("button");
    if (el) {
      selectCell(+el.dataset.a, +el.dataset.b);
      memo();
    }
  };
  $("PairDetails").onclick = (e) => {
    const el = e.target.closest("button");
    if (el) openRow(el.dataset.sample);
  };
  return () => {
    localize(root);
    $("Parity").textContent = t(
      "inputSummary",
      rows.filter((r) => r.vector).length * 4,
    );
    refresh();
    if (
      ["camera", "sensors", "mat", "ctrl", "day", "blank"].some((k) =>
        query.has(k),
      )
    )
      memo();
  };
}
