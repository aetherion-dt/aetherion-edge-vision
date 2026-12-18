import { $, t, lang, name, option, pressed } from "./indoor-copy.js";
import { w } from "./indoor-window-copy.js";
import { byDate } from "./indoor-fit.js";
import {
  anchors,
  choices,
  widths,
  versionNames,
  modes,
  rowKey,
  counts,
  quantize,
  confirm,
  verifyHistogram,
} from "./indoor-window-core.js";

const link = "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
const artifact = "outputs/indoor-windows.json";
const pin = "a98e6b799accea8eb8e4c32d26303e87f93933c825680b52429d15f59bab74c7";
const item = (key) => document.getElementById("iw" + key);
const positive = (x) => (x > 1e-9 ? "+" : x < -1e-9 ? "−" : "");
const points = (delta) =>
  w("points", positive(delta) + (Math.abs(delta) * 100).toFixed(1));
const pct = (rate) => (100 * rate).toFixed(1) + "%";
const list = (labels, selected) =>
  labels.includes(selected) ? selected : labels[0];
const steps = (id, title, items) =>
  `<div id="iw${id}" class="inSteps" role="group" data-wa="${title}">${items.map((v) => `<button type="button" data-v="${v}"></button>`).join("")}</div>`;
function skeleton() {
  return `<div class="inSectionTitle">
  <div><small class="inBadge mint" data-w="experimenting"></small><h2 id="iwHeading" data-w="heading"></h2></div>
  <a href="#inReplay" data-in="top"></a>
 </div>
 <p class="inLead" data-w="intro"></p>
 <div id="iwMain">
  <section class="inCard" id="iwTime">
   <div class="inAround"><h3 data-w="lengths"></h3><button type="button" class="inText" id="iwReset" data-in="reset"></button></div>
   ${steps("Lengths", "lengths", [...widths, "whole"])}
   <div class="iwSectionLabel" data-w="anchor"></div>
   ${steps("Anchors", "anchor", anchors)}
   <label class="iwSelect"><span data-w="camera"></span><select id="iwPrecision"></select></label>
   <a id="iwQuick" href="#iwChart">
      <span><b data-w="C"></b><strong id="iwFrom"></strong></span>
      <span><b data-w="C+S"></b><strong id="iwTo"></strong></span>
      <span data-w="more"></span>
    </a>
   <div class="iwThin"></div>
   <label class="iwSelect"><span data-w="trace"></span><select id="iwTrace"></select></label>
   <div class="iwTimeLine" id="iwTimeLine"></div>
   <div class="iwFeatures"><span data-w="feature"></span><span><span data-in="flame"></span> <b id="iwFlame"></b></span><span><span data-in="smoke"></span> <b id="iwSmoke"></b></span></div>
   <p class="inMinor" data-w="smoke"></p>
   <div class="inAround"><button type="button" class="inText" id="iwSource" data-w="source"></button></div>
   <p class="inMinor" id="iwScope"></p>
  </section>
  <section class="inCard" id="iwChart">
   <div class="inAround"><h3 data-w="score"></h3><small class="iwStamp" data-w="checked"></small></div>
   <div class="iwImpact">
    <b data-w="extra"></b>
    <div id="iwDelta" aria-live="polite" aria-atomic="true"></div>
   </div>
   <p id="iwWhy" class="inMinor"></p>
   <div class="iwKey"><span data-w="reference"></span><span data-w="selected"></span></div>
   <div role="group" id="iwPlot" data-wa="choose">
    ${modes.map((m) => `<button type="button" class="iwLine" data-mode="${m}"></button>`).join("")}
   </div>
   <p class="inMinor iwCaption" data-w="rule"></p>
   <p data-w="choose" class="iwChoose"></p>
   <button type="button" id="iwWeak"></button>
   <div class="iwPairs">
    <b id="iwPairTitle"></b>
    <div id="iwPairTable"></div>
    <p class="inMinor" id="iwHit"></p>
   </div>
   <label id="iwBlank"><input type="checkbox" id="iwOmit"><span data-w="omit"></span></label>
   <p class="inMinor" id="iwHold" data-w="held" hidden></p>
    <a id="iwReturn" href="#inWindow" data-w="adjust"></a>
  </section>
 </div>
 <p class="inMinor iwFoot" data-w="limit"></p>
 <details class="inCard inFine" id="iwControls">
  <summary data-w="question"></summary>
  <div class="iwFold">
   <div class="iwSidebar">
    <p data-w="method"></p>
    <p class="inMinor" data-w="fixedCase"></p>
    ${steps("Groups", "trial", ["first35", "whole"])}
    <label class="iwSelect"><span data-w="diagMetric"></span><select id="iwTest"></select></label>
    <button type="button" class="inAction" id="iwRun"></button>
    <p role="status" id="iwState" class="inMinor"></p>
   </div>
   <div id="iwDist">
    <div class="inAround"><small class="inBadge" id="iwSaved"></small><span id="iwObserved"></span></div>
    <div id="iwHistogram" role="img"></div>
    <strong id="iwTail"></strong><p id="iwWithin"></p>
    <p id="iwWarning" class="inMinor" data-w="warning"></p>
   </div>
  </div>
 </details>
 <div class="inLinks iwLinks">
  <a id="iwGuide" data-w="link"></a>
  <a href="${link}research/indoor-window-plan.json" data-w="plan"></a>
  <a href="${artifact}" data-w="results"></a>
 </div>`;
}

const timeLabel = (a, b) => w("picked", 5 * a, 5 * b);
function plotTimeline(trace, columns, kind, [a, b], n) {
  const count = trace.camera.length;
  const width = 600;
  const x = (slot) => (slot * width) / count;
  const step = width / count;
  const scores = trace.camera.map(
    (v) => Math.max(...columns.map((k) => quantize(v[k], kind))) / 10000,
  );
  let path = "M0,108";
  scores.forEach((s, j) => {
    const y = 108 - 96 * s;
    path += " L" + (x(j) + step / 2).toFixed(2) + "," + y.toFixed(2);
  });
  path += " L600,108";
  const gap = n < count;
  const lo = x(a),
    hi = x(b);
  const shade = `<rect x="${lo}" y="0" width="${hi - lo}" height="116" class="iwBand"/>`;
  const caption = `<div class="inAround iwBounds"><b>${timeLabel(a, b)}</b><span>${w("full", count * 5)}</span></div>`;
  return (
    caption +
    `<div class="iwGraph">
  <svg aria-hidden="true" viewBox="0 0 600 116" preserveAspectRatio="none">
   <defs>
    <pattern id="iwMissing" patternUnits="userSpaceOnUse" width="12" height="12"><path d="M-2 2l4 -4M0 12L12 0M10 14l4 -4" stroke="var(--dim)" stroke-width="2" opacity=".5"/></pattern>
    <clipPath id="iwInterval"><rect x="${lo}" width="${Math.max(0, Math.min(x(n), hi) - lo)}" height="116"/></clipPath>
   </defs>
   ${shade}
   <path d="M0 12H600M0 60H600M0 108H600" stroke="var(--line)" stroke-dasharray="5 7"/>
   <path d="${path}" class="iwStroke"/>
   <path d="${path}" class="iwStroke iwFocus" clip-path="url(#iwInterval)"/>
   ${gap ? `<rect x="${x(n)}" width="${600 - x(n)}" height="116" fill="url(#iwMissing)"/>` : ""}
   <path d="M${lo},0V116M${hi},0V116" stroke="var(--pa)" stroke-width="2"/>
  </svg>
  <div><span>0:00</span><span>${Math.floor(count / 12)}:${String((count * 5) % 60).padStart(2, "0")}</span></div>
 </div>
 <div class="iwBandKey"><span>${w("band")}</span>${gap ? `<span>${w("gap")}</span>` : ""}</div>`
  );
}

function strip(mode, ref, now, selected) {
  const el = item("Plot").querySelector(`[data-mode="${mode}"]`);
  pressed(el, selected);
  el.setAttribute("aria-label", w("row", w(mode), pct(ref), pct(now)));
  // Inset both end markers by a radius, including values at zero and one.
  const position = (x) => "calc(9px + var(--rail) * " + x + ")";
  el.innerHTML = `<b>${w(mode)}</b>
 <span class="iwTrack" aria-hidden="true">
   <i style="left:${position(Math.min(ref, now))};width:calc(var(--rail) * ${Math.abs(now - ref)})"></i><u style="left:${position(ref)}"></u><em style="left:${position(now)}"></em>
 </span>
 <span class="iwNumbers"><span>${pct(ref)}</span><strong>${pct(now)}</strong></span>`;
}

function paintPairs(rank, mode, marks, constant) {
  item("PairTitle").textContent = w("compare", w(mode));
  item("PairTable").innerHTML =
    `<div class="iwPairRow iwKeys"><span></span>
 ${["higher", "tie", "lower"].map((v) => `<span>${w(v)}</span>`).join("")}</div>` +
    rank.days
      .map((d) => {
        const cells = [d.wins, d.ties, d.losses];
        return `<div class="iwPairRow" role="img" aria-label="${w("arialabel", w("date", d.day), ...cells)}">
    <b>${w("date", d.day)}</b>${cells.map((n) => `<span>${n}</span>`).join("")}
    <div class="iwProportion">${cells.map((n) => `<i style="width:${(n * 100) / d.n}%"></i>`).join("")}</div>
   </div>`;
      })
      .join("");
  item("Hit").textContent = constant ? w("fixed") : w("marked", ...marks);
}

function histogram(current, metric) {
  const delta = metric === "delta";
  const fmt = (v) => (delta ? points(v / 240) : pct(v / 240));
  const bins = Array(41).fill(0);
  const position = (x) => (delta ? (x + 240) / 480 : x / 240);
  const at = position(current.observed);
  const group = (x) => Math.round(position(x) * 40);
  for (const [x, n] of current.histogram) bins[group(x)] += n;
  const peak = Math.max(...bins);
  item("Observed").textContent = w("obs") + " · " + fmt(current.observed);
  item("Tail").textContent = w("above", current.atLeast.toLocaleString(lang()));
  item("Within").textContent = w(
    "aboveText",
    current.equal.toLocaleString(lang()),
  );
  const image = item("Histogram");
  image.setAttribute(
    "aria-label",
    [
      w("histogram"),
      item("Observed").textContent,
      item("Tail").textContent,
      item("Within").textContent,
    ].join(". "),
  );
  // Visual bins are for display only. The tail includes exact ties at full resolution.
  image.innerHTML = `<div class="iwBuckets">${bins.map((n, i) => `<i style="height:${(100 * n) / peak}%" class="${n ? "nonzero " : ""}${group(current.observed) === i ? "chosen" : ""}"></i>`).join("")}
  <span style="left:${(100 * (0.5 + at * 40)) / 41}%"></span>
 </div>
 <div class="iwScale"><span>${fmt(delta ? -240 : 0)}</span><span>${fmt(delta ? 0 : 120)}</span><span>${fmt(240)}</span></div>`;
}

function buttons(id, current, display = (v) => w(v), disabled = false) {
  for (const b of item(id).querySelectorAll("button")) {
    const v = b.dataset.v;
    b.textContent = display(v);
    b.disabled = disabled;
    pressed(b, v === String(current) && !disabled);
  }
}

function configure(rows, traces, results, audit, query, save, openRow) {
  const root = $("Window");
  root.innerHTML = skeleton();
  const cols = ["viewer.flame", "viewer.smoke"].map((k) =>
    traces.fields.indexOf(k),
  );
  const initial = query.get("window");
  let span = choices.includes(initial) ? initial : "first35";
  let anchor = span === "whole" ? "first" : span.slice(0, -2);
  let kind = list(versionNames, query.get("precision")),
    mode = list(["C+S", ...modes], query.get("rank"));
  let record = rows.findIndex((r) => r.id === query.get("sample"));
  if (record < 0) record = rows.findIndex((r) => r.id === "R22");
  let omit = query.get("empty") === "0";
  const checkNames = ["delta", ...modes];
  let trial = list(["first35", "whole"], query.get("trial"));
  let metric = list(checkNames, query.get("test"));
  let worker = null,
    progress = 0,
    failed = false;
  const done = new Set();
  item("Controls").open = query.get("shuffle") === "1";
  const get = (sp, kind) => results.get(rowKey(sp, kind));
  const current = () => get(span, kind);
  const original = get("whole", "exact");
  function memo() {
    const expanded = item("Controls").open;
    save({
      window: span === "first35" ? null : span,
      precision: kind === "exact" ? null : kind,
      rank: mode === "C+S" ? null : mode,
      sample: rows[record].id === "R22" ? null : rows[record].id,
      empty: omit ? "0" : null,
      shuffle: expanded ? "1" : null,
      trial: expanded && trial === "whole" ? trial : null,
      test: expanded && metric !== "delta" ? metric : null,
    });
  }
  function preview() {
    item("Trace").value = rows[record].id;
    const [flame, smoke] = current().design[record].vector;
    item("Flame").textContent = (flame / 10000).toFixed(4);
    item("Smoke").textContent = (smoke / 10000).toFixed(4);
    const trace = traces.records[record];
    item("TimeLine").innerHTML = plotTimeline(
      trace,
      cols,
      kind,
      current().ranges[record],
      rows[record].paired,
    );
    item("Scope").textContent = w(
      rows[record].id === "R22" ? "endNote" : "timelineNote",
    );
  }
  const rank = (entry, m) =>
    omit ? byDate(rows, entry.scores[m], true) : entry.ranks[m];
  const diff = (e) => rank(e, "C+S").mean - rank(e, "C").mean;
  function refresh() {
    const whole = span === "whole";
    buttons("Lengths", whole ? "whole" : span.slice(-2), (v) =>
      v === "whole" ? w(v) : w("seconds", 5 * Number(v)),
    );
    buttons("Anchors", anchor, (v) => w(v), whole);
    item("Precision").value = kind;
    item("Omit").checked = omit;
    item("Hold").hidden = !omit;
    const here = current();
    preview();
    item("From").textContent = pct(rank(here, "C").mean);
    item("To").textContent = pct(rank(here, "C+S").mean);
    const wider =
      diff(here) > diff(original) + 1e-9 &&
      rank(here, "C+S").mean < rank(original, "C+S").mean;
    const day = rank(here, "C").days[1];
    item("Why").textContent =
      day.n > 0 && day.n === day.ties
        ? w("tiedNote", day.n)
        : w(wider ? "chartNote" : "numeric");
    item("Weak").textContent = w(kind === "cut" ? "undoCut" : "tryCut");
    item("Delta").innerHTML =
      `<span>${points(diff(original))}</span> <span aria-hidden="true">→</span> <strong>${points(diff(here))}</strong>`;
    for (const m of modes)
      strip(m, rank(original, m).mean, rank(here, m).mean, mode === m);
    paintPairs(
      rank(here, mode),
      mode,
      counts(rows, here.scores[mode]),
      !whole && mode === "duration",
    );
  }
  function status() {
    const verified = done.has(trial);
    item("Run").textContent = w(worker ? "stop" : "run");
    item("Saved").textContent = w(verified ? "verified" : "stored");
    item("State").textContent = worker
      ? w("running", progress.toLocaleString(lang()))
      : failed
        ? w("failed")
        : verified
          ? w("done")
          : "";
  }
  function diagnostic() {
    buttons("Groups", trial);
    item("Test").value = metric;
    histogram(audit[trial][metric], metric);
    status();
  }
  function stop() {
    if (worker) worker.terminate();
    worker = null;
    progress = 0;
    status();
  }
  function run() {
    if (worker) {
      stop();
      return;
    }
    failed = false;
    const target = trial;
    done.delete(target);
    const fail = () => {
      failed = true;
      stop();
    };
    try {
      const task = new Worker(
        new URL("./indoor-window-worker.js", import.meta.url),
        { type: "module" },
      );
      worker = task;
      task.onmessage = (e) => {
        if (worker !== task) return;
        try {
          if (e.data.failed) throw Error("Fit unavailable");
          if (e.data.hist) {
            verifyHistogram(e.data.hist, audit[target]);
            done.add(target);
            stop();
          } else {
            if (
              !Number.isInteger(e.data.n) ||
              e.data.n < progress ||
              e.data.n > 2310
            )
              throw Error("Invalid count");
            progress = e.data.n;
            status();
          }
        } catch {
          fail();
        }
      };
      task.onerror = (e) => {
        e.preventDefault();
        if (worker === task) fail();
      };
      task.onmessageerror = () => {
        if (worker === task) fail();
      };
      task.postMessage(get(target, "exact").design);
      status();
    } catch {
      fail();
    }
  }
  window.addEventListener("pagehide", stop);
  const group = (id, cb) => {
    item(id).onclick = (e) => {
      const v = e.target.closest("button[data-v]")?.dataset.v;
      if (!v) return;
      cb(v);
      memo();
    };
  };
  group("Lengths", (v) => {
    span = v === "whole" ? v : anchor + v;
    refresh();
  });
  group("Anchors", (v) => {
    if (span === "whole") return;
    anchor = v;
    span = v + span.slice(-2);
    refresh();
  });
  group("Groups", (v) => {
    stop();
    failed = false;
    trial = v;
    diagnostic();
  });
  item("Controls").ontoggle = () => {
    if (!item("Controls").open) stop();
    memo();
  };
  item("Test").onchange = (e) => {
    metric = e.target.value;
    diagnostic();
    memo();
  };
  item("Run").onclick = run;
  item("Precision").onchange = (e) => {
    kind = e.target.value;
    refresh();
    memo();
  };
  item("Omit").onchange = (e) => {
    omit = e.target.checked;
    refresh();
    memo();
  };
  item("Trace").onchange = (e) => {
    record = rows.findIndex((r) => r.id === e.target.value);
    preview();
    memo();
  };
  item("Source").onclick = () =>
    openRow(rows[record].id, current().ranges[record][0]);
  item("Plot").onclick = (e) => {
    const k = e.target.closest("button[data-mode]")?.dataset.mode;
    if (modes.includes(k)) {
      mode = k;
      refresh();
      memo();
    }
  };
  item("Weak").onclick = () => {
    kind = kind === "cut" ? "exact" : "cut";
    mode = "C";
    refresh();
    memo();
  };
  item("Reset").onclick = () => {
    span = "first35";
    anchor = "first";
    kind = "exact";
    mode = "C+S";
    omit = false;
    record = rows.findIndex((r) => r.id === "R22");
    refresh();
    memo();
  };
  function translate() {
    for (const n of root.querySelectorAll("[data-w]"))
      n.textContent = w(n.dataset.w);
    for (const n of root.querySelectorAll("[data-wa]"))
      n.setAttribute("aria-label", w(n.dataset.wa));
    for (const n of root.querySelectorAll("[data-in]"))
      n.textContent = t(n.dataset.in);
    item("Guide").href =
      link +
      "docs/indoor-windows" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md";
    option(
      item("Precision"),
      versionNames.map((k) => [k, w(k)]),
      kind,
    );
    option(
      item("Test"),
      checkNames.map((k) => [k, w(k)]),
      metric,
    );
    option(
      item("Trace"),
      rows.map((r) => [r.id, name(r)]),
      rows[record].id,
    );
    refresh();
    diagnostic();
  }
  return translate;
}

export async function windows(report, traces, prior, query, save, showLog) {
  const root = $("Window");
  try {
    const check = await PlumeCore.json(artifact, pin);
    const results = confirm(report.sessions, traces, prior, check);
    const paint = configure(
      report.sessions,
      traces,
      results,
      check.diagnostic,
      query,
      save,
      showLog,
    );
    paint();
    root.dataset.ready = "true";
    return paint;
  } catch {
    // A failed sensitivity check must not disable the original evidence viewer.
    root.innerHTML =
      '<div class="inCard inAround" role="status"><p></p><button type="button"></button></div>';
    const button = root.querySelector("button");
    button.onclick = () => location.reload();
    const paint = () => {
      root.querySelector("p").textContent = w("error");
      button.textContent = w("fresh");
    };
    paint();
    root.dataset.ready = "false";
    return paint;
  }
}
