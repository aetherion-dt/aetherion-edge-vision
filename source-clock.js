// Time from the source clock, with no media fetch, inference or identity data.
window.mountSourceClock = (before) => {
  const pin =
    "5aa7f0e0d7af997aa5210e0b189a7ff10573e4b4693aaf4e2fea1e891a49f175";
  const raw = "outputs/source-clock.json";
  const doc =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/source-clock";
  const lang = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (k) =>
    window.sourceClockWords[k][["en", "ko", "ja"].indexOf(lang())];
  const root = document.createElement("details");
  root.id = "source-clock";
  root.setAttribute("translate", "no");
  const heading = document.createElement("summary"),
    body = document.createElement("div");
  body.className = "pc-content";
  root.append(heading, body);
  before.before(root);
  const el = (k) => root.querySelector("#pc" + k);
  const names = [
    "walkway",
    "factory1",
    "factory2",
    "factory3",
    "factory4",
    "tunnel",
    "concourse",
    "parking",
    "park",
  ];
  const estimates = ["avg", "fixed", "rate"];
  const presets = [
    ["walkway", "avg"],
    ["factory4", "fixed"],
    ["park", "avg"],
    ["tunnel", "avg"],
  ];
  const suffix = () => (lang() === "en" ? "" : "." + lang());
  let table,
    busy = false,
    failed = false,
    feedback,
    frame;
  const here = () => location.hash === "#source-clock";
  const read = (opts, name, list, fallback) =>
    list.includes(opts.get(name)) ? opts.get(name) : fallback;
  function initial() {
    const p = new URLSearchParams(location.search);
    const key = read(p, "clock", names, "walkway"),
      chosen = p.get("packet");
    return {
      key,
      estimate: read(
        p,
        "using",
        estimates,
        key.startsWith("factory") ? "fixed" : "avg",
      ),
      position: /^\d{1,4}$/.test(chosen || "")
        ? Number(chosen)
        : key === "factory4"
          ? null
          : Infinity,
    };
  }
  let state = initial();
  function url() {
    const u = new URL(location.href);
    u.searchParams.set("lang", lang());
    u.searchParams.set("clock", state.key);
    u.searchParams.set("using", state.estimate);
    u.searchParams.set("packet", String(state.position));
    u.hash = "source-clock";
    return u.href;
  }
  function remember() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (root.open && table)
        try {
          history.replaceState(history.state, "", url());
        } catch {}
    });
  }
  function shape(row) {
    const { gaps, base, rate, avg } = row.input;
    const ratio = (s) => {
      const [a, b] = s.split("/").map(Number);
      return a / b;
    };
    const times = [0],
      unit = ratio(base);
    let total = 0;
    for (const dt of gaps) {
      total += dt;
      times.push(total * unit);
    }
    const longest = gaps.indexOf(Math.max(...gaps)) + 1;
    const { result: r } = row;
    if (
      times.length !== r.packets ||
      Math.round(total * unit * 1e6) !== r.spanUS
    )
      throw Error("Invalid timing");
    return {
      i: row.input,
      r,
      times,
      unit,
      longest,
      speed: { fixed: 24, avg: ratio(avg), rate: ratio(rate) },
      max: gaps[longest - 1],
    };
  }
  const item = () => table[state.key];
  const numeric = (v, dp = 3) => v.toFixed(dp);
  const seconds = (v) => numeric(v) + " " + t("sec");
  function signed(v) {
    const ms = Math.abs(v) * 1000;
    if (ms < 0.0005) return "0 ms";
    const sign = v < 0 ? "−" : "+";
    return (
      sign +
      (ms >= 1000 ? seconds(ms / 1000) : numeric(ms, ms < 10 ? 3 : 2) + " ms")
    );
  }
  function alertText() {
    if (state.key.startsWith("factory"))
      return (
        t("factoryWhy") + (state.key === "factory4" ? " " + t("lateWhy") : "")
      );
    return t(state.key + "Why");
  }
  function refresh() {
    const { i, r, unit, max, times, speed } = item(),
      last = times.length - 1;
    const n = (state.position = Math.min(
      state.position ?? item().longest,
      last,
    ));
    const set = (id, s) => (el(id).textContent = s);
    const hz = speed[state.estimate],
      recorded = times[n],
      estimate = n / hz;
    const scale = Math.max(times[last], last / hz);
    const slider = el("Range");
    slider.max = String(last);
    slider.value = String(n);
    slider.setAttribute(
      "aria-valuetext",
      `${n + 1} ${t("speak")} ${last + 1} · ${seconds(recorded)}`,
    );
    set("Pos", `${n + 1} / ${last + 1}`);
    set("Pts", seconds(recorded));
    set("Est", seconds(estimate));
    set("Diff", signed(estimate - recorded));
    set("Raw", state.estimate === "fixed" ? "24" : i[state.estimate]);
    set("Equation", n + " ÷ " + String(Number(numeric(hz, 5))));
    set("Edge", seconds(scale));
    el("PtsBar").style.width = (100 * recorded) / scale + "%";
    el("EstBar").style.width = (100 * estimate) / scale + "%";
    set("Median", numeric(r.medianUS / 1000) + " ms");
    set("Max", numeric(r.maxGapUS / 1000) + " ms");
    set(
      "Current",
      n ? numeric(i.gaps[n - 1] * unit * 1000) + " ms" : t("first"),
    );
    const a = Math.max(0, Math.min(n - 12, last - 23)),
      bins = [];
    for (let j = a; j < a + 23; j++) {
      const hit = j + 1 === n ? " pc-hit" : "";
      bins.push(
        `<i class="pc-gap${hit}" style="height:${(i.gaps[j] / max) * 87}%"></i>`,
      );
    }
    el("Bins").innerHTML = bins.join("");
    set("Begin", "#" + (a + 1));
    set("End", "#" + (a + 24));
    set("Meta", i.width + " × " + i.height + " · " + i.codec.toUpperCase());
    set("Why", alertText());
    el("Source").value = state.key;
    el("Rate").value = state.estimate;
    const field =
      state.estimate === "avg"
        ? "avg_frame_rate"
        : state.estimate === "rate"
          ? "r_frame_rate"
          : t("fixed");
    set("Field", field);
    for (const b of root.querySelectorAll("button[data-case]")) {
      const [name, method] = presets[+b.dataset.case];
      b.setAttribute(
        "aria-pressed",
        String(state.key === name && state.estimate === method),
      );
    }
    set("Message", "");
  }
  function pick(next, estimate) {
    state.key = next;
    state.estimate = estimate || (next.startsWith("factory") ? "fixed" : "avg");
    state.position = next === "factory4" ? item().longest : Infinity;
  }
  function draw() {
    heading.innerHTML = `<span>${t("title")}</span><b>${t("chip")}</b>`;
    if (!table) {
      body.innerHTML = failed
        ? `<div role="alert">${t("failed")} <button type="button" id="pcRetry">${t("retry")}</button></div>`
        : `<p role="status">${t("loading")}</p>`;
      return;
    }
    body.innerHTML = `<div class="pc-head"><div><b>${t("tag")}</b><p>${t("summary")}</p></div>
   <div class="pc-selects">
   <label>${t("pick")}<select id="pcSource">${names.map((k) => `<option value="${k}">${t(k)}</option>`).join("")}</select></label>
   <label>${t("rate")}<select id="pcRate"><option value="avg">${t("avg")}</option><option value="fixed">${t("fixed")}</option><option value="rate">${t("rateField")}</option></select></label></div></div>
   <div class="pc-jumps" role="group" aria-label="${t("jump")}">${presets.map((_, n) => `<button type="button" data-case="${n}"><span>0${n + 1}</span>${t("case" + (n + 1))}</button>`).join("")}</div>
   <div class="pc-grid">
   <div class="pc-board">
   <div class="pc-title"><span>${t("ticks")} <strong id="pcPos"></strong></span><small id="pcMeta"></small></div>
   <div class="pc-times" aria-live="polite" aria-atomic="true">
      <div class="pc-block"><span>${t("actual")}</span><strong id="pcPts"></strong></div>
      <div class="pc-block"><span>${t("calculated")}</span><strong id="pcEst"></strong></div>
   </div>
   <div class="pc-bars" aria-hidden="true"><div><i id="pcPtsBar"></i></div><div><i id="pcEstBar"></i></div></div>
   <div class="pc-scale" aria-hidden="true"><span>0</span><span id="pcEdge"></span></div>
   <div class="pc-diff"><span>${t("gap")}</span><b id="pcDiff"></b></div>
   <label class="pc-scrub"><span>${t("focus")}</span><input type="range" id="pcRange" min="0" step="1"></label>
   <div class="pc-steps">
    <button type="button" id="pcLong">${t("goLong")}</button>
    <button type="button" id="pcWorst">${t("goWorst")}</button>
    <button type="button" id="pcLast">${t("goEnd")}</button>
   </div>
   </div>
   <div class="pc-side">
    <div class="pc-title"><span>${t("near")}</span><b id="pcCurrent"></b></div>
    <div class="pc-bins" id="pcBins" aria-hidden="true"></div>
    <div class="pc-scale" aria-hidden="true"><span id="pcBegin"></span><span id="pcEnd"></span></div>
    <div class="pc-quantiles"><span>${t("median")} <b id="pcMedian"></b></span><span>${t("longest")} <b id="pcMax"></b></span></div>
    <p class="pc-guide">${t("nearRule")}</p>
    <div class="pc-formula"><div><samp id="pcField"></samp><b id="pcRaw"></b></div><div><span>${t("formula")}</span><b id="pcEquation"></b></div></div>
    <p id="pcWhy"></p>
   </div></div>
   <p class="pc-note">${t("privacy")}</p>
   <div class="pc-links"><button type="button" id="pcShare">${t("share")}</button><span id="pcMessage" role="status"></span>
   <a href="${doc}${suffix()}.md">${t("note")} ↗</a><a href="${raw}" download>${t("data")} ↓</a><a href="#field-check">${t("back")} ↑</a></div>`;
    refresh();
  }

  async function hydrate() {
    if (table || busy || !root.open) return;
    busy = true;
    failed = false;
    draw();
    try {
      const response = await fetch(raw, {
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) throw Error("Missing timing table");
      const bytes = await response.arrayBuffer();
      const sha = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      if (
        Array.from(sha, (x) => x.toString(16).padStart(2, "0")).join("") !== pin
      )
        throw Error("Timing table changed");
      const json = JSON.parse(new TextDecoder().decode(bytes));
      table = Object.fromEntries(
        json.sources.map((row) => [row.result.key, shape(row)]),
      );
    } catch {
      failed = true;
    }
    busy = false;
    draw();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      el("Message").textContent = t("copied");
    } catch {
      el("Message").textContent = t("manual");
    }
    clearTimeout(feedback);
    feedback = setTimeout(() => {
      if (el("Message")) el("Message").textContent = "";
    }, 3500);
  }
  body.addEventListener("input", (e) => {
    if (e.target.id !== "pcRange") return;
    state.position = Number(e.target.value);
    refresh();
  });
  body.addEventListener("change", (e) => {
    const { id, value } = e.target;
    if (id === "pcSource") pick(value);
    else if (id === "pcRate") state.estimate = value;
    else if (id !== "pcRange") return;
    refresh();
    remember();
  });
  body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "pcRetry") return hydrate();
    if (!table) return;
    if (b.id === "pcShare") {
      try {
        history.replaceState(history.state, "", url());
      } catch {}
      return copy();
    }
    if (b.dataset.case !== undefined) pick(...presets[+b.dataset.case]);
    else if (b.id === "pcLong") state.position = item().longest;
    else if (b.id === "pcLast") state.position = Infinity;
    else if (b.id === "pcWorst") {
      const r = item().r;
      const max = { avg: r.fromAverage, rate: r.fromRate, fixed: r.from24 }[
        state.estimate
      ];
      state.position = max.worstUS === 0 ? Infinity : max.ordinal;
    } else return;
    refresh();
    remember();
  });
  function route() {
    cancelAnimationFrame(frame);
    if (!here()) return;
    state = initial();
    root.open = true;
    if (table) refresh();
    requestAnimationFrame(() => {
      if (here() && root.open) root.scrollIntoView({ block: "start" });
    });
  }
  root.addEventListener("toggle", () => {
    if (root.open) {
      hydrate();
      return;
    }
    if (here()) {
      cancelAnimationFrame(frame);
      const u = new URL(location.href);
      u.hash = "";
      for (const k of ["clock", "using", "packet"]) u.searchParams.delete(k);
      try {
        history.replaceState(history.state, "", u);
      } catch {}
    }
  });
  window.addEventListener("visionlanguage", draw);
  window.addEventListener("hashchange", route);
  window.addEventListener("popstate", route);
  draw();
  route();
};
