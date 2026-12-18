// The study below the demo reads separately measured CPU results.
// Changing the demonstration above must never change this cohort.
(() => {
  "use strict";
  const Z = ZoomCore,
    T = ZoomCounts,
    t = ZoomStudyText;
  const root = document.getElementById("zStudy");
  const $ = (key) => document.getElementById("zs" + key);
  const header = document.getElementById("zResults");
  const solo = document.getElementById("zoom").dataset.study === "only";
  const home = () =>
    solo
      ? anchor(t("example"), "zoom.html?lang=" + lang())
      : anchor(t("home"), "#zoom");
  const digest =
    "7d04dd2ea3fd742181965c072d008cf118b778d1b29276862a3814fc9f9d303a";
  const protocol =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/20f345ea474883307eafb94b1c9dc2b92aaf33e5/research/zoom-plan.json";
  const source =
    "https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train";
  const tabs = ["parts", "maps", "times", "verify"];
  const bands = ["small", "medium", "large", "inside", "all"];
  const scopeNames = ["all", "000", "002", "004", "006"];
  const params = new URL(location.href).searchParams;
  const allowed = (k, arr, init) =>
    arr.includes(params.get(k)) ? params.get(k) : init;
  const code = (n, d = 2) => String(n).padStart(d, "0");
  const sceneName = (i) => code(i * 2, 3) + " / " + code(i * 2 + 1, 3);
  const isSample = () =>
    document
      .querySelector('[data-input="sample"]')
      ?.getAttribute("aria-pressed") === "true";
  const dom = (tag, cls = "", text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = String(text);
    return el;
  };
  function tag(id, name, cls, text) {
    const el = dom(name, cls, text);
    el.id = "zs" + id;
    return el;
  }
  function button(label, fn, cls = "", on = null) {
    const el = dom("button", cls, label);
    el.type = "button";
    el.onclick = fn;
    if (on !== null) el.setAttribute("aria-pressed", String(on));
    return el;
  }
  function anchor(title, url, download = false) {
    const a = dom("a", "", title);
    a.href = url;
    if (download) a.download = url.split("/").pop();
    return a;
  }
  function selector(key, title, values, value, fn) {
    const label = dom("label", "zs-field"),
      select = tag(key, "select");
    for (const [v, name] of values) select.add(new Option(name, v));
    select.value = String(value);
    select.onchange = () => fn(select.value);
    label.append(dom("span", "", title), select);
    return label;
  }
  const help = (label) => dom("p", "zs-note", label);
  const lang = () => document.documentElement.lang;
  const fmt = (n, d = 0) =>
    n === null || !Number.isFinite(n)
      ? "—"
      : n.toLocaleString(lang(), {
          maximumFractionDigits: d,
          minimumFractionDigits: d,
        });
  const decimal = (n) => fmt(n, Number.isInteger(n) ? 0 : 2);
  const raw = (n) => decimal(n / Z.N);
  const rate = (a, b) => (b ? (100 * a) / b : null);
  const percent = (n, d = 2) => (n === null ? "—" : fmt(n, d) + "%");
  const signed = (x, d = 2) =>
    x == null
      ? "—"
      : (x < 0 ? "−" : x > 0 ? "+" : "") +
        fmt(Math.abs(x), d && x && Math.abs(x) < 0.005 ? 4 : d);
  const pts = (n) => (n == null ? "—" : signed(n) + " " + t("diffUnit"));
  const unit = (v) => {
    const el = dom("span", "zs-change", pts(v));
    el.dataset.sign = v > 0 ? "up" : v < 0 ? "down" : "flat";
    return el;
  };
  const delta = (a, b, divisor) => rate(a - b, divisor);
  const first = { m: 0, g: 0, scope: -1, rule: "native", bench: 2, pane: 0 };
  const alternatives = [2, 0, 1, 3, 5, 6, 7];
  const state = {
    m: allowed("detector", ["yolo", "rf"], "yolo") === "rf" ? 1 : 0,
    g: bands.indexOf(allowed("band", bands, "small")),
    scope: scopeNames.indexOf(allowed("set", scopeNames, "all")) - 1,
    rule: allowed("rule", T.keys, "native"),
    bench: T.policies.indexOf(
      allowed(
        "against",
        alternatives.map((x) => T.policies[x]),
        "uniform",
      ),
    ),
    pane: tabs.indexOf(allowed("detail", tabs, "parts")),
  };
  let report = null,
    loading = false,
    failed = false,
    active = null;
  let camera = null,
    instant = 0,
    scene = Math.max(0, state.scope),
    point = -1,
    record = null,
    stamp = 0;
  let worker = null,
    auditState = 0,
    auditError = false,
    auditOk = false,
    timer,
    inspectKey = "";
  let shareReset, linkTimer;
  // A locator names a public synthetic reference within one camera and time only.
  // Invalid links must never launch a recount or select inputs from the live gallery.
  function readMap() {
    const current = new URL(location.href).searchParams;
    if (
      state.pane !== 3 ||
      location.hash !== "#zStudy" ||
      current.has("view") ||
      current.has("input") ||
      current.getAll("map").length !== 1
    )
      return null;
    const m =
      /^(000|002|004|006)-([01][0-9])-([01][0-9])-([0-2][0-9]|30)$/.exec(
        current.get("map") || "",
      );
    if (!m || +m[3] < 1 || +m[3] > 15) return null;
    const scene = +m[1] / 2,
      camera = +m[2];
    if ([[18], [], [6], [8, 11]][scene].includes(camera)) return null;
    return { scene, camera, instant: +m[3] - 1, point: +m[4] - 1 };
  }
  let pendingMap = readMap();
  let jumpToMap = false;
  // The browser may resolve #zStudy against the short loading row before the
  // study fills in or the image above changes height. Never move a reader
  // after they have started navigating the page themselves.
  const landing = new AbortController();
  function stopLanding() {
    landing.abort();
  }
  function settle() {
    if (
      landing.signal.aborted ||
      !active ||
      location.hash !== "#zStudy" ||
      !report
    )
      return;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (landing.signal.aborted || !active || location.hash !== "#zStudy")
          return;
        const el = state.pane === 3 && record && auditOk ? $("Audit") : root;
        if (el && Math.abs(el.getBoundingClientRect().top - 26) > 12)
          el.scrollIntoView({ block: "start", behavior: "instant" });
      }),
    );
  }
  if (location.hash === "#zStudy") {
    const signal = landing.signal;
    for (const name of [
      "wheel",
      "touchstart",
      "pointerdown",
      "keydown",
      "pagehide",
      "hashchange",
    ])
      addEventListener(name, stopLanding, {
        capture: true,
        passive: true,
        once: true,
        signal,
      });
    addEventListener("load", settle, { signal, once: true });
    addEventListener("zoomready", settle, { signal, once: true });
  } else stopLanding();
  function restoreMap() {
    if (!active || !report || !pendingMap || state.pane !== 3 || worker) return;
    ({ scene, camera, instant } = pendingMap);
    jumpToMap = true;
    runAudit();
  }
  function queueLink() {
    clearTimeout(linkTimer);
    // Share immediately, but settle the address bar after rapid filter changes.
    linkTimer = setTimeout(() => sync(true), 700);
  }
  const primary = () =>
    ["m", "g", "scope", "rule", "bench"].every((k) => state[k] === first[k]);
  const studyURL = () => {
    const url = new URL(location.href);
    url.search = "";
    url.hash = "zStudy";
    url.searchParams.set("lang", lang());
    const { m, g, scope, rule, bench, pane } = state;
    if (solo || (pane === 3 && auditOk && record))
      url.searchParams.set("study", "1");
    if (m) url.searchParams.set("detector", "rf");
    if (g) url.searchParams.set("band", bands[g]);
    if (scope >= 0) url.searchParams.set("set", scopeNames[1 + scope]);
    if (rule !== "native") url.searchParams.set("rule", rule);
    if (bench !== 2) url.searchParams.set("against", T.policies[bench]);
    if (pane) url.searchParams.set("detail", tabs[pane]);
    if (
      pane === 3 &&
      auditOk &&
      record &&
      record.camera === camera &&
      record.scene === scene
    ) {
      const mark = [
        sceneName(scene).slice(0, 3),
        code(camera),
        code(instant + 1),
        code(point + 1),
      ];
      url.searchParams.set("map", mark.join("-"));
    }
    return url;
  };
  function sync(change = false) {
    if (!active) return;
    const exact = studyURL(),
      here = new URL(location.href);
    for (const name of [
      "detector",
      "band",
      "set",
      "rule",
      "against",
      "detail",
      "map",
    ]) {
      const v = exact.searchParams.get(name);
      if (v) here.searchParams.set(name, v);
      else here.searchParams.delete(name);
    }
    if (change && root.getBoundingClientRect().top < innerHeight)
      here.hash = "zStudy";
    if (here.href !== location.href)
      try {
        history.replaceState(history.state, "", here);
      } catch {}
  }
  async function copy(event) {
    const id = event?.currentTarget?.id === "zsCopyMap" ? "CopyMap" : "Copy";
    const url = studyURL().href;
    try {
      await navigator.clipboard.writeText(url);
      if ($(id)) $(id).textContent = t("copied");
      clearTimeout(shareReset);
      const other = id === "Copy" ? "CopyMap" : "Copy";
      if ($(other))
        $(other).textContent = t(other === "CopyMap" ? "shareMap" : "share");
      shareReset = setTimeout(() => {
        if ($(id))
          $(id).textContent = t(id === "CopyMap" ? "shareMap" : "share");
      }, 1600);
    } catch {
      window.prompt(t("share"), url);
    }
  }
  function summary(row, g) {
    const counts =
      g === 4
        ? [0, 6, 12].reduce(
            (s, k) => s.map((n, j) => n + row[k + j]),
            [0, 0, 0, 0, 0, 0],
          )
        : row.slice(g * 6, g * 6 + 6);
    const total = counts.slice(0, 4).reduce((a, b) => a + b, 0);
    return {
      counts,
      total,
      hit: counts[0],
      coverage: rate(counts[0], total),
      extra: row[26] + row[27],
      row,
    };
  }
  function slice(m = state.m, s = state.scope, omit = false) {
    const data = report.tables[state.rule][m];
    const counts =
      s === -1
        ? data.overall
        : omit
          ? T.combine(T.combine(T.empty(), data.overall), data.scenes[s], -1)
          : data.scenes[s];
    const pop =
      s === -1
        ? report.population
        : omit
          ? {
              pairs: report.population.pairs - report.byScene[s].pairs,
              references:
                report.population.references - report.byScene[s].references,
              empty: report.population.empty - report.byScene[s].empty,
            }
          : report.byScene[s];
    const matrix = counts.map((c) => summary(c, state.g));
    const a = matrix[4],
      b = matrix[state.bench];
    const diff = delta(a.hit, b.hit, a.total);
    Z.check(a.total === b.total && a.hit - b.hit === b.counts[4] - b.counts[5]);
    const extra = delta(a.extra, b.extra, 2 * pop.pairs * Z.N);
    return { matrix, counts, pop, a, b, diff, extra };
  }
  function condition(m = state.m) {
    const [iou, threshold] = T.filters[state.rule];
    return t(
      "condition",
      ((threshold ?? Z.limits[m]) / 1e6).toFixed(2),
      (iou / 100).toFixed(2),
    );
  }
  function set(patch, key) {
    const prevFocus = key && $(key);
    const pos = prevFocus ? prevFocus.getBoundingClientRect().top : null;
    if ("pane" in patch || "scope" in patch) {
      pendingMap = null;
      jumpToMap = false;
    }
    Object.assign(state, patch);
    if (patch.scope != null) {
      scene = Math.max(state.scope, 0);
      camera = null;
      instant = 0;
    }
    if (["g", "m", "scope", "rule", "pane"].some((k) => k in patch)) {
      record = null;
      inspectKey = "";
      stamp++;
      point = -1;
    }
    render();
    // Avoid consuming the History API budget with each filter switch.
    queueLink();
    if (key && $(key)) {
      const next = $(key);
      next.focus({ preventScroll: true });
      if (
        pos !== null &&
        pos >= -12 &&
        pos < innerHeight &&
        Math.abs(next.getBoundingClientRect().top - pos) > 2
      )
        window.scrollBy(0, next.getBoundingClientRect().top - pos);
    }
  }
  function controls() {
    const { m, g, scope, rule } = state;
    const row = dom("div", "zs-controls");
    const pick = (k, v) => set({ [k]: v }, k);
    row.append(
      selector(
        "m",
        t("testModel"),
        Z.names.map((v, j) => [j, v]),
        m,
        (v) => pick("m", +v),
      ),
      selector(
        "g",
        t("height"),
        bands.map((_, j) => [j, t("h" + j)]),
        g,
        (v) => pick("g", +v),
      ),
      selector(
        "scope",
        t("scope"),
        [[-1, t("allScope")], ...[0, 1, 2, 3].map((i) => [i, sceneName(i)])],
        scope,
        (v) => pick("scope", +v),
      ),
      selector(
        "rule",
        t("threshold"),
        T.keys.map((k, i) => [
          k,
          [t("native"), "IoU ≥ 0.30", "IoU ≥ 0.70", t("s35"), t("s50")][i],
        ]),
        rule,
        (v) => pick("rule", v),
      ),
    );
    return row;
  }
  function headline(data) {
    const { a, b, pop, diff, extra } = data;
    const line = dom("div", "zs-compare"),
      names = dom("div", "zs-vs");
    names.append(
      dom("strong", "", t("b4")),
      dom("span", "zs-v", t("titleCompare")),
      selector(
        "bench",
        t("against"),
        alternatives.map((j) => [j, t("b" + j)]),
        state.bench,
        (v) => set({ bench: +v }, "bench"),
      ),
    );
    const meta = dom(
      "span",
      "zs-meta",
      condition() + " · " + t("sub", fmt(pop.pairs), raw(a.total)),
    );
    line.append(names, meta);
    const grid = dom("div", "zs-metrics");
    const big = dom("div", "zs-metric primary"),
      components = dom("div", "zs-metric"),
      boxes = dom("div", "zs-metric");
    const scale = dom("div", "zs-lede");
    scale.append(unit(diff));
    big.append(
      dom("h4", "", t("difference")),
      scale,
      dom("span", "zs-caption", t("diffRead", t("b" + state.bench))),
      dom("p", "zs-pct", percent(a.coverage) + "  /  " + percent(b.coverage)),
    );
    const gain = b.counts[4],
      loss = b.counts[5];
    const duo = dom("div", "zs-duo");
    for (const [k, label, n] of [
      ["up", t("b4"), gain],
      ["down", t("b" + state.bench), loss],
    ]) {
      const one = dom("div", "zs-half"),
        amount = dom(
          "strong",
          k,
          (n === 0 ? "" : k === "up" ? "+" : "−") + raw(n),
        );
      one.append(amount, dom("small", "", label));
      duo.append(one);
    }
    const split = dom("div", "zs-split");
    const part = dom("i");
    part.style.width = (rate(gain, gain + loss) ?? 0) + "%";
    if (!gain && !loss) split.classList.add("flat");
    split.append(part);
    components.append(
      dom("h4", "", t("shift")),
      duo,
      split,
      dom(
        "span",
        "zs-caption",
        t("net", signed((a.hit - b.hit) / Z.N, (a.hit - b.hit) % 15 ? 2 : 0)),
      ),
    );
    const detail = dom("div", "zs-lede", signed(extra));
    boxes.append(
      dom("h4", "", t("extras")),
      detail,
      dom("span", "zs-caption", t("per100")),
      dom(
        "p",
        "zs-pct",
        fmt(rate(a.extra, 2 * pop.pairs * 15), 2) +
          "  /  " +
          fmt(rate(b.extra, 2 * pop.pairs * 15), 2),
      ),
    );
    grid.append(big, components, boxes);
    const intro = dom("div", "zs-key");
    const visible = dom("div", "zs-visible");
    visible.append(dom("strong", "", t("matchedByMotion")));
    ["both", "onlyA", "onlyB", "neither"].forEach((label, k) => {
      const cell = dom("span");
      cell.append(dom("small", "", t(label)), dom("b", "", raw(a.counts[k])));
      visible.append(cell);
    });
    intro.append(line, grid, visible);
    return intro;
  }

  function chart(data) {
    const left = dom("div", "zs-panel");
    left.append(dom("h3", "", t("chart")), help(t("chartHint")));
    const high = Math.max(...data.matrix.map((v) => v.coverage || 0));
    const scale =
      [1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100].find(
        (h) => high <= h,
      ) ?? 100;
    const rule = dom("div", "zs-ruler");
    rule.append(
      dom("span", "", t("comparison")),
      dom("b", "", t("ruler", scale)),
    );
    left.append(rule);
    const rows = dom("div", "zs-bars");
    for (const [j, v] of data.matrix.entries()) {
      const key = "b" + j;
      const row = button(
        "",
        () => {
          if (j !== 4) set({ bench: j }, key);
        },
        "zs-row",
        j === state.bench,
      );
      row.id = "zs" + key;
      row.dataset.type =
        j === 4 ? "aim" : j === state.bench ? "reference" : "neutral";
      if (j === 4) {
        row.removeAttribute("aria-pressed");
        row.setAttribute("aria-disabled", "true");
      }
      const name = dom("span", "zs-name", t(key));
      const bar = dom("span", "zs-bar");
      bar.title = t("a" + j);
      const body = dom("i");
      body.style.width = (100 * (v.coverage || 0)) / scale + "%";
      bar.append(body);
      row.append(
        name,
        dom(
          "small",
          "zs-calls",
          j === 0 ? t("once") : t("calls", j === 7 ? 16 : 2),
        ),
        bar,
        dom("strong", "zs-score", percent(v.coverage)),
        dom("span", "zs-sum", raw(v.hit) + " / " + raw(v.total)),
      );
      rows.append(row);
    }
    left.append(rows, help(t("a4") + " " + t("a" + state.bench)));
    return left;
  }
  function scenePanel() {
    const right = dom("div", "zs-panel");
    right.append(dom("h3", "", t("scenes")), help(t("sceneHint")));
    const grid = dom("div", "zs-scenes");
    const title = dom("div", "zs-scene cap");
    for (const text of ["pair", "alone", "omit"])
      title.append(dom("small", "", t(text)));
    grid.append(title);
    for (let i = 0; i < 4; i++) {
      const key = "scene" + i,
        sel = state.scope === i;
      const row = button(
        "",
        () => set({ scope: sel ? -1 : i }, key),
        "zs-scene",
        sel,
      );
      row.id = "zs" + key;
      const one = slice(state.m, i),
        out = slice(state.m, i, true);
      const name = dom("span", "zs-name", sceneName(i));
      name.append(dom("small", "", t("denom", raw(one.a.total))));
      row.append(name, unit(one.diff), unit(out.diff));
      grid.append(row);
    }
    const cap = dom("div", "zs-across");
    cap.append(dom("h4", "", t("across")));
    for (let m = 0; m < 2; m++) {
      const s = slice(m);
      const el = button(
        "",
        () => set({ m }, "model" + m),
        "zs-cross",
        m === state.m,
      );
      el.id = "zsmodel" + m;
      const name = dom("span", "zs-name", Z.names[m]);
      name.append(dom("small", "", condition(m)));
      el.append(name, unit(s.diff));
      cap.append(el);
    }
    right.append(grid, cap);
    return right;
  }
  function table(title, head, rows) {
    const wrap = dom("div", "zs-table"),
      grid = dom("table"),
      row = dom("tr"),
      body = dom("tbody");
    const cap = dom("caption", "", title);
    for (const label of head) {
      const cell = dom("th", "", label);
      cell.scope = "col";
      row.append(cell);
    }
    const header = dom("thead");
    header.append(row);
    for (const values of rows) {
      const r = dom("tr");
      values.forEach((text, j) => {
        const cell = dom(j ? "td" : "th", "", text);
        if (j === 0) cell.scope = "row";
        else cell.dataset.label = head[j];
        r.append(cell);
      });
      body.append(r);
    }
    grid.append(cap, header, body);
    wrap.append(grid);
    return wrap;
  }
  function parts(data) {
    const { matrix, a, b, pop } = data;
    const first = table(
      t("lost"),
      ["method", "both", "onlyA", "onlyB", "neither"].map((k) => t(k)),
      matrix.map((v, j) => [t("b" + j), ...v.counts.slice(0, 4).map(raw)]),
    );
    const lines = [];
    for (const [k, col] of [
      [4, a],
      [state.bench, b],
    ]) {
      const all = summary(col.row, 4);
      for (const j of [0, 1]) {
        const found = all.hit + all.counts[1 + j];
        const n = col.row[24 + j];
        lines.push([
          t("b" + k) + " · " + (j ? "B" : "A"),
          raw(n),
          percent(rate(found, n)),
          percent(rate(found, pop.references * Z.N)),
          raw(col.row[26 + j]),
          raw(col.row[28 + j]),
        ]);
      }
    }
    const second = table(
      t("overall"),
      ["method", "count", "precision", "recall", "unmatched", "empty"].map(
        (k) => t(k),
      ),
      lines,
    );
    const div = dom("div", "zs-stack");
    div.append(
      first,
      help(t("sizeHint")),
      second,
      help(
        t("allNote", fmt(pop.references), fmt(pop.empty)) +
          " " +
          t("extraNote"),
      ),
    );
    return div;
  }
  function selections() {
    const pos = report.positions[state.m],
      total = report.population.pairs * 2;
    const grid = dom("div", "zs-stack");
    grid.append(
      dom("h3", "", t("selection")),
      help(
        t("scopeFixed") +
          " · " +
          Z.names[state.m] +
          ". " +
          t("gridNote", fmt(total), fmt(pos.changed)),
      ),
    );
    const list = dom("div", "zs-grids");
    const max = Math.max(1, ...pos.motion, ...pos.residual);
    for (const [j, arr] of [pos.motion, pos.residual].entries()) {
      const group = dom("div", "zs-pick");
      group.append(dom("h4", "", t("b" + (j + 3))));
      const map = dom("div", "zs-gridmap");
      for (const [k, n] of arr.entries()) {
        const slot = dom("div", "zs-cell");
        slot.style.setProperty("--power", Math.ceil(4 + (80 * n) / max) + "%");
        slot.append(dom("small", "", code(k + 1)), dom("b", "", fmt(n)));
        map.append(slot);
      }
      group.append(map);
      const extras = dom("dl", "zs-info");
      for (const [field, v, denom] of [
        ["same", pos.samePositionAB[j], total / 2],
        ["tie", pos.tiedMax[j], total],
        ["idle", pos.noActivity[j], total],
      ]) {
        extras.append(
          dom("dt", "", t(field)),
          dom("dd", "", fmt(v) + " / " + fmt(denom)),
        );
      }
      group.append(extras);
      list.append(group);
    }
    grid.append(list);
    return grid;
  }
  function times() {
    const grid = dom("div", "zs-stack");
    grid.append(
      dom("h3", "", t("warm")),
      help(t("scopeFixed") + ". " + t("timeNote")),
    );
    const both = dom("div", "zs-grids");
    for (const m of [0, 1]) {
      const measurement = report.timing.map((data) => data[m]);
      const numbers = [
        ["baseline", "b0"],
        ["center", "b1"],
        ["motion", "b3"],
        ["residual", "b4"],
        ["all", "b7"],
        ["activity", "activity"],
        ["residualSelection", "masked"],
      ].map(([key, id]) => [
        t(id),
        ...measurement.map((set) => set[key].map((n) => fmt(n, 3)).join(" / ")),
      ]);
      both.append(
        table(
          Z.names[m],
          ["clock", "run1", "run2"].map((k) => t(k)),
          numbers,
        ),
      );
    }
    grid.append(both, help(t("costFoot") + " " + t("timeLimit")));
    return grid;
  }
  // A portable table of counts, keeping numerator units of 1/15 to avoid rounding.
  function exportTable() {
    const data = slice();
    const names = [
      "model",
      "filter",
      "set",
      "height",
      "method",
      "frames",
      "references",
      "unit",
      "both",
      "A_only",
      "B_only",
      "neither",
      "residual_gain",
      "residual_loss",
      "pred_A",
      "pred_B",
      "unmatched_A",
      "unmatched_B",
      "empty_A",
      "empty_B",
    ];
    const rows = data.matrix.map((v, j) => [
      report.modelKeys[state.m],
      state.rule,
      scopeNames[1 + state.scope],
      bands[state.g],
      T.policies[j],
      2 * data.pop.pairs,
      v.total / 15,
      15,
      ...v.counts,
      ...v.row.slice(24),
    ]);
    const blob = new Blob(
      [[names, ...rows].map((r) => r.join(",")).join("\r\n") + "\r\n"],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const a = anchor("", url);
    a.download = "one-region-counts-x15.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function stopWorker() {
    clearTimeout(timer);
    stamp++;
    worker?.terminate();
    worker = null;
    inspectKey = "";
    auditState = 0;
    record = null;
    auditOk = false;
  }
  function failAudit() {
    stopWorker();
    auditError = true;
    drawAudit();
  }
  function runAudit() {
    if (worker) return;
    auditState = 0;
    auditError = false;
    try {
      worker = new Worker("zoom-audit.js");
      const owner = worker;
      worker.onmessage = ({ data: msg }) => {
        if (owner !== worker) return;
        if (msg.failed) return failAudit();
        if (msg.progress) {
          auditState = msg.progress;
          drawAudit();
          return;
        }
        if (msg.verified === 80) {
          clearTimeout(timer);
          auditOk = true;
          drawAudit();
          return;
        }
        if (!auditOk || msg.id !== stamp) return;
        record = msg;
        camera = msg.camera;
        inspectKey = recordKey();
        if (pendingMap) {
          if (camera === pendingMap.camera) point = pendingMap.point;
          pendingMap = null;
        }
        drawAudit();
        if (
          jumpToMap &&
          active &&
          state.pane === 3 &&
          location.hash === "#zStudy"
        ) {
          jumpToMap = false;
          settle();
        }
        if (state.pane === 3) queueLink();
      };
      worker.onerror = failAudit;
      worker.postMessage({ info: report });
      timer = setTimeout(failAudit, 120000);
      drawAudit();
    } catch {
      failAudit();
    }
  }
  function recordKey() {
    return [state.g, state.m, state.rule, scene, camera].join(":");
  }
  function requestRecord() {
    if (!auditOk || recordKey() === inspectKey) return;
    inspectKey = recordKey();
    record = null;
    point = -1;
    worker.postMessage({
      id: ++stamp,
      scene,
      camera,
      m: state.m,
      rule: state.rule,
      g: state.g,
    });
  }
  const marker = (r) => (r.left ? (r.right ? 0 : 1) : r.right ? 2 : 3);
  const markerText = (r) => t(["both", "onlyA", "onlyB", "neither"][marker(r)]);
  const markerColors = ["#57eac9", "#83c6ff", "#cea8ff", "#ffc270"];
  function diagram(el, data) {
    const g = el.getContext("2d");
    el.width = 1920;
    el.height = 1080;
    g.fillStyle = "#0b1829";
    g.fillRect(0, 0, 1920, 1080);
    g.strokeStyle = "#233346";
    g.lineWidth = 2;
    for (let k = 0; k < 1920; k += 120) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k, 1080);
      g.stroke();
    }
    for (let k = 0; k < 1080; k += 120) {
      g.beginPath();
      g.moveTo(0, k);
      g.lineTo(1920, k);
      g.stroke();
    }
    const [a, b] = data.chosen;
    for (const [j, cell] of (a === b ? [a] : data.chosen).entries()) {
      const [x, y] = Z.tiles[cell - 1];
      const col = a === b ? markerColors[0] : markerColors[j + 1];
      g.save();
      g.fillStyle = col + "18";
      g.strokeStyle = col;
      g.fillRect(x, y, 480, 480);
      g.lineWidth = 6;
      g.setLineDash(j ? [14, 10] : []);
      g.strokeRect(x + 4, y + 4, 472, 472);
      const label = (a === b ? "A+B" : j ? "B" : "A") + " · " + code(cell);
      g.font = "650 38px system-ui";
      g.textBaseline = "middle";
      const size = g.measureText(label).width;
      g.fillStyle = "#0a1728ed";
      g.fillRect(x + 8, y + 8, size + 35, 57);
      g.fillStyle = col;
      g.fillText(label, x + 24, y + 36);
      g.restore();
    }
    const spots = [];
    for (const [k, r] of data.refs.entries()) {
      const [x, y, u, v] = r.box,
        cx = (x + u) / 2,
        cy = (y + v) / 2;
      g.strokeStyle = r.focus ? markerColors[marker(r)] : "#75839c88";
      g.lineWidth = r.focus ? 4 : 2;
      g.strokeRect(x, y, u - x, v - y);
      if (!r.focus) continue;
      spots.push({ cx, cy, k });
      g.beginPath();
      g.arc(cx, cy, 13, 0, Math.PI * 2);
      g.fillStyle = markerColors[marker(r)];
      g.fill();
      g.strokeStyle = "#081522";
      g.lineWidth = 3;
      g.stroke();
    }
    const chosen = spots.find((x) => x.k === point);
    if (chosen) {
      const { cx, cy } = chosen;
      g.strokeStyle = "#fff";
      g.lineWidth = 4;
      g.beginPath();
      g.arc(cx, cy, 32, 0, Math.PI * 2);
      g.stroke();
      const x = Math.max(8, Math.min(1810, cx - 46)),
        y = cy < 120 ? cy + 46 : cy - 104;
      g.fillStyle = "#f5fbff";
      g.fillRect(x, y, 92, 58);
      g.fillStyle = "#0d2034";
      g.textBaseline = "middle";
      g.font = "bold 38px system-ui";
      g.fillText(code(point + 1), x + 18, y + 29);
    }
    el.onclick = (ev) => {
      const b = el.getBoundingClientRect();
      const x = ((ev.clientX - b.left) * 1920) / b.width,
        y = ((ev.clientY - b.top) * 1080) / b.height;
      const distance = (r) => Math.hypot(x - r.cx, y - r.cy);
      const nearest = spots.sort((l, r) => distance(l) - distance(r))[0];
      if (nearest) {
        point = nearest.k;
        queueLink();
        drawAudit();
      }
    };
  }
  function drawExplorer() {
    const wrap = dom("div", "zs-stack");
    wrap.append(
      dom("h3", "", t("find")),
      help(t("diagram") + " " + t("detailRule")),
    );
    requestRecord();
    if (!record) {
      wrap.append(help(t("load")));
      return wrap;
    }
    const menu = dom("div", "zs-explore-head"),
      frames = record.frames,
      data = frames[instant];
    function go(i, which = "") {
      instant = i;
      point = -1;
      drawAudit(which);
      queueLink();
    }
    const focused = data.refs.map((r, j) => [r, j]).filter(([r]) => r.focus);
    if (!focused.some(([, j]) => j === point))
      point = focused.length ? focused[0][1] : -1;
    const curScene = selector(
      "mapScene",
      t("pair"),
      [0, 1, 2, 3].map((i) => [i, sceneName(i)]),
      scene,
      (n) => {
        scene = +n;
        camera = null;
        go(0);
      },
    );
    const curCam = selector(
      "cam",
      t("camera"),
      record.cameras.map((i) => [i, "C" + code(i)]),
      camera,
      (n) => {
        camera = +n;
        go(0);
      },
    );
    const time = selector(
      "instant",
      t("instant"),
      frames.map((f, j) => [j, t("clockLabel", f.frame / 30)]),
      instant,
      (i) => go(+i, "instant"),
    );
    menu.append(curScene, curCam, time);
    if (focused.length) {
      const pick = selector(
        "point",
        t("refs"),
        focused.map(([r, k]) => [
          k,
          t("point", code(k + 1)) + " · " + t("pointH", r.box[3] - r.box[1]),
        ]),
        point,
        (k) => {
          point = +k;
          drawAudit("point");
          queueLink();
        },
      );
      menu.append(pick);
    }
    const headline = dom("div", "zs-context");
    headline.append(
      dom("b", "", Z.names[state.m]),
      dom("span", "", t("h" + state.g)),
      dom("span", "", condition()),
    );
    const area = dom("div", "zs-inspector"),
      stage = dom("div", "zs-stage"),
      canvas = tag("Map", "canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      t("diagram") + " " + t("b4") + " " + data.hits + " / " + data.labels,
    );
    diagram(canvas, data);
    const bar = dom("div", "zs-mini");
    const [a, b] = data.chosen;
    bar.append(
      dom("span", "", t("screen")),
      dom(
        "b",
        "",
        a === b
          ? t("sharedRegion", code(a))
          : "A · " + code(a) + "   /   B · " + code(b),
      ),
    );
    const legend = dom("div", "zs-symbols");
    ["both", "onlyA", "onlyB", "neither"].forEach((k, i) => {
      const part = dom("span", "", t(k));
      const swatch = dom("i");
      swatch.style.background = markerColors[i];
      part.prepend(swatch);
      legend.append(part);
    });
    stage.append(bar, canvas, legend);
    const side = dom("div", "zs-read"),
      box = dom("dl", "zs-info");
    for (const [k, v] of [
      ["b0", data.bothFull],
      ["b4", data.hits],
      ["b2", raw(data.base15)],
    ]) {
      box.append(dom("dt", "", t(k)), dom("dd", "", v + " / " + data.labels));
    }
    box.append(
      dom("dt", "", t("unmatched")),
      dom("dd", "", "A · " + data.extras[0] + "  /  B · " + data.extras[1]),
    );
    side.append(
      dom("h4", "", t("clockLabel", data.frame / 30) + " · " + t("both")),
      box,
    );
    if (point >= 0) {
      const r = data.refs[point];
      const selected = dom("div", "zs-point");
      selected.append(
        dom(
          "strong",
          "",
          t("point", code(point + 1)) +
            " · " +
            t("pointH", r.box[3] - r.box[1]),
        ),
        dom("span", "", t("b4") + " · " + markerText(r)),
        dom("small", "", t("pointFound", r.shared)),
      );
      side.append(selected);
    } else {
      side.append(help(t("emptyPoint")));
      for (let n = 1; n < frames.length; n++) {
        const next = (instant + n) % frames.length;
        if (frames[next].labels) {
          side.append(button(t("jump"), () => go(next, "instant")));
          break;
        }
      }
    }
    area.append(stage, side);
    const track = dom("div", "zs-times");
    const lim = Math.max(1, ...frames.map((f) => f.labels));
    frames.forEach((item, k) => {
      const btn = button("", () => go(k, "time" + k), "zs-tick", k === instant);
      btn.id = "zstime" + k;
      const h = dom("span", "zs-seen"),
        mark = dom("i"),
        base = dom("em");
      base.style.height = (100 * item.labels) / lim + "%";
      mark.style.height = (100 * item.hits) / lim + "%";
      h.append(base, mark);
      const val = item.hits + "/" + item.labels;
      btn.title = t("clockLabel", item.frame / 30) + " · " + val;
      btn.setAttribute("aria-label", btn.title);
      btn.append(dom("small", "", val), h, dom("b", "", item.frame / 30 + "s"));
      track.append(btn);
    });
    wrap.append(
      headline,
      menu,
      area,
      dom("h4", "", t("countTime") + " · " + t("b4")),
      track,
    );
    return wrap;
  }
  function drawAudit(focus = "") {
    const panel = $("Audit");
    if (!panel) return;
    const intro = dom("div", "zs-auditline");
    const title = dom("div", "zs-stack");
    title.append(dom("h3", "", t("auditTitle")), help(t("auditNote")));
    const note = dom("span", "zs-ok");
    note.setAttribute("role", "status");
    if (auditError) note.textContent = t("bad");
    else if (auditOk) note.textContent = t("verified");
    else if (worker) note.textContent = t("verifying", auditState);
    if (note.textContent) title.append(note);
    intro.append(title);
    if (!worker)
      intro.append(
        button(t(auditError ? "retry" : "verifyRun"), runAudit, "zs-primary"),
      );
    panel.replaceChildren(intro);
    if (auditOk) panel.append(drawExplorer());
    if (auditOk && record) {
      const share = button(t("shareMap"), copy);
      share.id = "zsCopyMap";
      intro.append(share);
    }
    if (focus) $(focus)?.focus({ preventScroll: true });
  }

  function render() {
    if (!active) return;
    root.hidden = false;
    header.hidden = solo;
    if (solo) document.title = t("h") + " · Aetherion Edge Vision";
    root.setAttribute("aria-label", t("label"));
    if (!report) {
      root.replaceChildren(help(t(failed ? "unavailable" : "loading")));
      if (failed) root.append(button(t("retry"), request), home());
      return;
    }
    const data = slice(),
      head = dom("div", "zs-title"),
      lead = dom("div", "zs-main"),
      actions = dom("div", "zs-tools");
    lead.append(
      dom("span", "zs-pill", t("badge")),
      dom("span", "zs-meta", t("meta")),
      dom(solo ? "h1" : "h2", "", t("h")),
    );
    const reset = button(t("reset"), () => set({ ...first }, "Reset"));
    reset.id = "zsReset";
    const share = button(t("share"), copy);
    share.id = "zsCopy";
    actions.append(reset, share, home());
    head.append(lead, actions);
    const intro = help(t("intro") + (solo ? " " + t("research") : ""));
    const key = dom("div", "zs-key-label");
    key.append(
      dom("b", "zs-pill", t(primary() ? "main" : "other")),
      dom(
        "span",
        "",
        Z.names[state.m] +
          " · " +
          t("h" + state.g) +
          " · " +
          (state.scope < 0 ? t("allScope") : sceneName(state.scope)),
      ),
    );
    const notes = dom("div", "zs-sub");
    const size = t(state.g === 3 ? "gNote" : "sizeHint");
    notes.append(
      help(size + " " + (state.rule === "native" ? "" : t("conditionNote"))),
    );
    const pair = dom("div", "zs-pair");
    pair.append(chart(data), scenePanel());
    const panel = dom("div", "zs-more");
    const top = dom("div", "zs-switch");
    top.setAttribute("role", "group");
    top.setAttribute("aria-label", t("panes"));
    tabs.forEach((k, j) => {
      const el = button(
        t(k),
        () => set({ pane: j }, "tab" + j),
        "",
        j === state.pane,
      );
      el.id = "zstab" + j;
      top.append(el);
    });
    const body =
      state.pane === 3
        ? tag("Audit", "div", "zs-stack")
        : [parts, selections, times][state.pane](data);
    panel.append(top, body);
    const refs = dom("div", "zs-fine");
    refs.append(help(t("source") + " " + t("readUnit")));
    const navigation = dom("div", "zs-tools");
    const recheck = button(t("verifyLink"), () => {
      set({ pane: 3 }, "tab3");
      $("Audit")?.scrollIntoView({ block: "start" });
    });
    if (state.pane !== 3) navigation.append(recheck);
    const exportButton = button(t("csv"), exportTable);
    exportButton.id = "zsCsv";
    navigation.append(
      exportButton,
      anchor(t("file"), "outputs/zoom-results.json", true),
      anchor(t("raw"), "outputs/zoom-proposals.json", true),
      anchor(t("frozen"), protocol),
      home(),
    );
    const credit = help(t("changes") + " ");
    credit.append(
      anchor("NVIDIA · MTMC_Tracking_2026", source),
      " · ",
      anchor("CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"),
    );
    refs.append(
      help(
        t("repeat", report.runs, fmt(report.changedViews)) +
          " · " +
          t("research"),
      ),
      credit,
      navigation,
    );
    const hs = headline(data);
    const result = tag("Result", "div", "zs-description");
    result.setAttribute("role", "status");
    result.textContent =
      t("comparison") +
      " · " +
      t("b4") +
      " " +
      percent(data.a.coverage) +
      " · " +
      t("b" + state.bench) +
      " " +
      percent(data.b.coverage) +
      " · " +
      t("extras") +
      " " +
      signed(data.extra);
    root.replaceChildren(
      head,
      intro,
      key,
      hs,
      controls(),
      notes,
      result,
      pair,
      panel,
      refs,
    );
    if (state.pane === 3) drawAudit();
    root.dataset.ready = "yes";
  }
  async function request() {
    if (loading || report) return;
    loading = true;
    failed = false;
    render();
    try {
      const data = await PlumeCore.json("outputs/zoom-results.json", digest);
      Z.check(
        data.schema === 1 &&
          data.plan === Z.plan &&
          data.demoSHA256 === Z.gallery &&
          data.runs === 2 &&
          data.unit === Z.N &&
          T.equal(data.scenarios, T.policies) &&
          T.equal(data.scoring, T.filters) &&
          data.population.pairs === 1140 &&
          data.byScene.length === 4 &&
          data.modelKeys.join() === "scale,segment",
      );
      report = data;
    } catch {
      failed = true;
    } finally {
      loading = false;
    }
    render();
    settle();
    restoreMap();
  }
  function visible() {
    const allow = isSample();
    if (active === allow && (!allow || report || loading)) return;
    active = allow;
    root.hidden = !allow;
    header.hidden = !allow;
    if (!allow) {
      pendingMap = null;
      jumpToMap = false;
      clearTimeout(linkTimer);
      stopWorker();
      if (
        location.hash === "#zStudy" ||
        new URL(location.href).searchParams.has("map")
      ) {
        const here = new URL(location.href);
        if (here.hash === "#zStudy") here.hash = "";
        here.searchParams.delete("map");
        try {
          history.replaceState(history.state, "", here);
        } catch {}
      }
      return;
    }
    if (report) render();
    else request();
  }
  const toggle = document.querySelector('[data-input="sample"]');
  new MutationObserver(visible).observe(toggle, {
    attributes: true,
    attributeFilter: ["aria-pressed"],
  });
  addEventListener("visionlanguage", render);
  addEventListener("pagehide", () => {
    stopWorker();
    clearTimeout(shareReset);
    clearTimeout(linkTimer);
  });
  addEventListener("pageshow", (ev) => {
    if (ev.persisted) {
      pendingMap = readMap();
      render();
      restoreMap();
    }
  });
  visible();
})();
