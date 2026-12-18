import {
  $,
  t,
  labels,
  name,
  q,
  pressed,
  hms,
  num,
  option,
  localize,
  glyph,
} from "./indoor-copy.js";
import { presence } from "./indoor-fit.js";

const colours = ["warm", "cool"];
const html = (v) => `<div class="inTrack">${v}</div>`;
const percent = (i, n) => (((i + 0.5) * 100) / n).toFixed(4) + "%";
const level = (v, low, high) =>
  high === low ? 0.5 : 1 - (v - low) / (high - low);

function plot(data, low, high, cut = null, clip) {
  const n = data[0].length;
  const coordinate = (j) => Number(((1000 * j) / n).toFixed(3));
  const channels = data
    .map((array, i) => {
      let d = "",
        last = null;
      array.forEach((v, j) => {
        if (v === null) {
          last = null;
          return;
        }
        const y = Number((100 * level(v, low, high)).toFixed(3));
        if (last === null) d += "M" + coordinate(j) + " " + y;
        else if (last !== y) d += "V" + y;
        if (j + 1 === n || array[j + 1] !== v) d += "H" + coordinate(j + 1);
        last = y;
      });
      return `<path class="in-${data.length === 1 ? "single" : colours[i]}" d="${d}"/>`;
    })
    .join("");
  let holes = "";
  for (let i = 0; i < n;) {
    if (data[0][i] !== null) {
      i++;
      continue;
    }
    let j = i + 1;
    while (j < n && data[0][j] === null) j++;
    holes += `<rect class="inVoid" x="${coordinate(i)}" width="${coordinate(j - i)}" height="100" />`;
    i = j;
  }
  const threshold =
    cut === null
      ? ""
      : `<line class="inCut" x1="0" x2="1000" y1="${100 * level(cut, low, high)}" y2="${100 * level(cut, low, high)}" />`;
  const region = clip
    ? `<rect class="inRegion" width="${coordinate(clip[1] - clip[0] + 1)}" x="${coordinate(clip[0])}" height="100"/>`
    : "";
  return html(
    `<svg aria-hidden="true" viewBox="0 0 1000 100" preserveAspectRatio="none">${region}${holes}${threshold}${channels}</svg><i class="inPosition" aria-hidden="true"></i>`,
  );
}

export function sensorGrid(host, rows, clip = null) {
  const count = rows.length;
  host.innerHTML = labels()
    .map((title, j) => {
      const readings = rows.map((v) => v?.[j] ?? null);
      const good = readings.filter((v) => v !== null);
      const low = Math.min(...good),
        high = Math.max(...good);
      return `<div class="inMini"><div class="inAround"><span>${title}</span><strong></strong></div>
    ${plot([readings], low, high, null, clip)}
    <div class="inLimits"><span>${num(low)}</span><span>${num(high)}</span></div></div>`;
    })
    .join("");
  const numbers = host.querySelectorAll("strong");
  return (slot) => {
    host.style.setProperty("--cursor", percent(slot, count));
    numbers.forEach(
      (label, j) => (label.textContent = num(rows[slot]?.[j] ?? null)),
    );
  };
}

const descriptors = {
  baseline: ["fire.flame", "smoke.smoke"],
  viewer: ["viewer.flame", "viewer.smoke"],
  viewer640: ["viewer640.flame", "viewer640.smoke"],
  dual: ["dual.flame", "dual.smoke"],
  lookout: ["lookout.smoke"],
};
const methods = () => ({
  viewer: "YOLO26s · 928",
  baseline: t("baseline") + " · 640 / 320",
  viewer640: "YOLO26s · 640",
  dual: "D-Fire · 640",
  lookout: "Lookout · 1280",
});
export function series(traces, record, method = "viewer") {
  const indices = descriptors[method].map((k) => traces.fields.indexOf(k));
  return record.camera.map((row) => (row ? indices.map((j) => row[j]) : null));
}

export function cameraGrid(host, vectors, cut, clip) {
  const smokeOnly = vectors.find((x) => x)?.length === 1;
  const columns = smokeOnly ? [0] : [0, 1];
  const data = columns.map((j) => vectors.map((row) => row?.[j] ?? null));
  const keys = smokeOnly ? ["smoke"] : ["flame", "smoke"];
  host.innerHTML = `<div class="inLegend">${keys.map((k) => `<span data-signal="${k}">${t(k)}<strong></strong></span>`).join("")}</div>
  <div class="inLines" data-mode="${smokeOnly ? "smoke" : "both"}">${plot(data, 0, 10000, cut, clip)}</div>
  <div class="inLimits"><span>${t("scoreTrace")} · 0 – 1</span><span>${cut === null ? "" : t("cutoff") + " " + (cut / 10000).toFixed(2)}</span></div>`;
  const numbers = host.querySelectorAll("strong");
  return (index) => {
    host.style.setProperty("--cursor", percent(index, vectors.length));
    numbers.forEach(
      (el, i) =>
        (el.textContent = vectors[index]
          ? (vectors[index][i] / 10000).toFixed(3)
          : "—"),
    );
  };
}

export function explore(report, traces, query, save, cuts, watch) {
  const root = $("Explore"),
    rows = report.sessions,
    logs = traces.records;
  const which = (id) => rows.findIndex((r) => r.id === id);
  const valid = (key) => Object.hasOwn(descriptors, key);
  let current = which(query.get("record")),
    method = valid(query.get("pair")) ? query.get("pair") : "viewer";
  const gapRow = logs.findIndex((r) => r.sensor.some((x) => !x));
  const gap = logs[gapRow].sensor.indexOf(null);
  const quick = () =>
    current === gapRow ? gap : Math.floor(rows[current].scheduled / 2);
  if (current < 0) current = gapRow;
  let slot = /^\d{1,4}$/.test(query.get("slot"))
    ? q(+query.get("slot"), rows[current].scheduled)
    : quick();
  let cutoff = [1000, 2500, 5000].includes(+query.get("cutoff"))
    ? +query.get("cutoff")
    : 2500;
  let rule = query.get("marks") === "one" ? 0 : 1;
  let channel = /^[0-5]$/.test(query.get("channel"))
    ? +query.get("channel")
    : 0;
  let pointSensors, pointCamera;
  root.innerHTML = `
  <div class="inSectionTitle"><div><small class="inBadge" data-in="saved"></small><h2 data-in="complete"></h2></div>
  <a href="#inCompare" data-in="score"></a></div>
  <p class="inLead" data-in="cameraInfo"></p>
  <div class="inCard" id="inScan">
   <div id="inControls">
    <label><span data-in="methods"></span><select id="inMethod"></select></label>
    <label><span data-in="cutoff"></span><select id="inCut"></select></label>
    <label><span data-in="rule"></span><select id="inRule"></select></label>
    <div class="inReadout"><small data-in="material"></small><b id="inPos"></b></div>
    <div class="inReadout"><small data-in="control"></small><b id="inNeg"></b></div>
   </div>
   <div class="inLedger">
    <div class="inColumn">
     <div class="inAround"><h3 data-in="selectRecord"></h3><button id="inGap" type="button" class="inText" data-in="gapJump"></button></div>
     <div id="inChoices" role="group" data-in-label="records"></div>
     <p class="inMinor" data-in="marksInfo"></p>
    </div>
    <div id="inLog">
     <div class="inAround"><h3 id="inRecordTitle"></h3><small id="inAligned"></small></div>
     <button type="button" class="inText" id="inToClip" hidden></button>
     <div id="inCameraPlot"></div>
     <div class="inScrub">
      <button id="inBack" type="button" data-in-label="prev">${glyph("m15 6-6 6 6 6")}</button>
      <input type="range" data-in-label="markers" id="inSlot" min="0" step="1">
      <button id="inNext" type="button" data-in-label="next">${glyph("m9 6 6 6-6 6")}</button>
     </div>
     <div class="inAround inStamp"><strong id="inRange"></strong><small id="inTick"></small></div>
     <p class="inMinor" id="inWarn" role="status" hidden data-in="missingInfo"></p>
     <div id="inLogSignals" class="inSignals"></div>
     <p class="inMinor" data-in="rawInfo"></p>
    </div>
   </div>
  </div>
  <details class="inCard inFine" id="inTiming">
    <summary data-in="timingLink"></summary><p data-in="lagInfo"></p>
    <label><span data-in="palette"></span> <select id="inChannel"></select></label>
    <div id="inCorrelations"></div>
    <p id="inLagNote"></p>
  </details>`;
  function remember() {
    save({
      record: rows[current].id,
      slot,
      pair: method === "viewer" ? null : method,
      cutoff: cutoff === 2500 ? null : cutoff,
      marks: rule ? null : "one",
      channel: channel || null,
    });
  }
  function rowsOf(kind) {
    return logs
      .map((r, index) => ({ r, index }))
      .filter(({ index }) => rows[index].material === kind);
  }
  function grid() {
    const html = [true, false]
      .map((material) => {
        const out = rowsOf(material).map(({ r, index }) => {
          const values = series(traces, r, method);
          const flag = presence(values, cutoff)[rule];
          PlumeCore.check(flag === rows[index].marks[cutoff][method][rule]);
          return { r, index, flag };
        });
        const ref =
          report.presence[cutoff][method][material ? "material" : "control"][
            rule
          ];
        const total = out.filter((s) => s.flag === 1).length;
        PlumeCore.check(
          total === ref.marked &&
            out.length === ref.held + ref.marked + ref.quiet,
        );
        const label = $(material ? "Pos" : "Neg");
        label.textContent = total + " / " + out.length;
        label.setAttribute("aria-label", t("groupMarks", total, out.length));
        return `<div><small>${t(material ? "material" : "control")} · ${t("groupMarks", total, out.length)}</small><div class="inMarks">${out
          .map(
            ({ r, index, flag }) =>
              `<button type="button" aria-pressed="${index === current}" data-index="${index}" data-on="${flag}" title="${name(rows[index])}" aria-label="${name(rows[index])} · ${t("labelHits")} ${flag}"><i aria-hidden="true">${flag === 1 ? "●" : flag === 0 ? "○" : "–"}</i>${r.id}</button>`,
          )
          .join("")}</div></div>`;
      })
      .join("");
    $("Choices").innerHTML = html;
  }
  function move(target) {
    const active = rows[current];
    slot = q(Math.round(target), active.scheduled);
    const start = active.start + slot * 5;
    $("Slot").value = slot;
    $("Back").disabled = slot === 0;
    $("Next").disabled = slot === active.scheduled - 1;
    const text = t("step", slot + 1, active.scheduled);
    $("Range").textContent = hms(start) + " – " + hms(start + 5);
    $("Tick").textContent = text;
    $("Slot").setAttribute(
      "aria-valuetext",
      text + " · " + $("Range").textContent,
    );
    $("Warn").hidden = logs[current].sensor[slot] !== null;
    const index = cuts.findIndex((z) => z.id === active.id);
    const link = $("ToClip");
    link.hidden = index < 0;
    link.onclick = null;
    if (index >= 0) {
      const scene = cuts[index];
      const anchor = scene.samples.find((v) => v.slot === slot);
      link.textContent = t(anchor ? "matchedClip" : "otherClip", scene.id);
      link.onclick = () => watch(index, anchor?.frame);
    }
    pointCamera(slot);
    pointSensors(slot);
  }
  function graph() {
    const active = rows[current],
      trace = logs[current];
    $("RecordTitle").textContent = name(active) + " · " + t("day", active.day);
    $("Aligned").textContent = t("eligible", active.paired, active.scheduled);
    $("Slot").max = active.scheduled - 1;
    pointCamera = cameraGrid(
      $("CameraPlot"),
      series(traces, trace, method),
      cutoff,
    );
    pointSensors = sensorGrid($("LogSignals"), trace.sensor);
    for (const el of $("Choices").querySelectorAll("button"))
      pressed(el, +el.dataset.index === current);
    move(slot);
  }
  function select(id, k, scroll = true) {
    const i = which(id);
    if (i < 0) return;
    current = i;
    slot = Number.isFinite(k) ? k : quick();
    graph();
    remember();
    if (scroll)
      $("Log").scrollIntoView({ block: "nearest", behavior: "instant" });
  }
  function lag() {
    const a = report.offsets[traces.signals[channel]];
    const cols = ["−30 s", t("sameTime"), "+30 s"];
    $("Correlations").innerHTML = a.medianPPM
      .map((v, i) => {
        const raw = v === null ? 0 : v / 1e6;
        const left = 50 + 50 * Math.min(0, raw);
        return `<div><span>${cols[i]}</span><i><u style="left:${left}%;width:${50 * Math.abs(raw)}%"></u></i><b>${v === null ? "—" : raw.toFixed(3)}</b></div>`;
      })
      .join("");
    $("LagNote").textContent = t("lagNote", a.used);
  }
  $("Method").onchange = () => {
    method = $("Method").value;
    grid();
    graph();
    remember();
  };
  $("Cut").onchange = () => {
    cutoff = +$("Cut").value;
    grid();
    graph();
    remember();
  };
  $("Rule").onchange = () => {
    rule = +$("Rule").value;
    grid();
    remember();
  };
  $("Choices").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) select(rows[+b.dataset.index].id);
  };
  $("Back").onclick = () => {
    move(slot - 1);
    remember();
  };
  $("Next").onclick = () => {
    move(slot + 1);
    remember();
  };
  $("Slot").oninput = () => {
    move(+$("Slot").value);
    remember();
  };
  $("Gap").onclick = () => select(rows[gapRow].id, gap);
  $("Channel").onchange = () => {
    channel = +$("Channel").value;
    lag();
    remember();
  };
  for (const host of [$("CameraPlot"), $("LogSignals")])
    host.onclick = (e) => {
      const line = e.target.closest(".inTrack");
      if (!line) return;
      const rect = line.getBoundingClientRect();
      move(
        Math.floor(
          ((e.clientX - rect.left) / rect.width) * rows[current].scheduled,
        ),
      );
      remember();
    };
  function translate() {
    localize(root);
    option($("Method"), Object.entries(methods()), method);
    option(
      $("Cut"),
      [1000, 2500, 5000].map((v) => [v, (v / 10000).toFixed(2)]),
      cutoff,
    );
    option(
      $("Rule"),
      [
        [0, t("once")],
        [1, t("twice")],
      ],
      rule,
    );
    option(
      $("Channel"),
      labels().map((v, i) => [i, v]),
      channel,
    );
    grid();
    graph();
    lag();
    if (
      ["record", "slot", "pair", "cutoff", "marks", "channel"].some((k) =>
        query.has(k),
      )
    )
      remember();
  }
  return { translate, select };
}
