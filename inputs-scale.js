// Projection uses aggregate counts only. No boxes, footage or person indices.
window.inputScaleStudy = (() => {
  const source = "site-scale";
  const widths = [320, 416, 512, 640, 768, 960, 1280, 1920];
  const limits = [4, 8, 12, 16, 24, 32];
  const kinds = ["helmet", "person"];
  const files = ["all", 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const defaults = {
    object: "helmet",
    width: 640,
    limit: 8,
    member: "all",
    endpoint: 0,
  };
  let state, report;
  const require = (ok) => {
    if (!ok) throw Error("Unexpected distribution");
  };
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  function validate(r) {
    require(
      r.schema === 1 &&
        r.scope === "annotation-geometry-only" &&
        r.record.doi === "10.5281/zenodo.23457780",
    );
    for (const [actual, expected] of [
      [r.grid, [1920, 1080]],
      [r.widths, widths],
      [r.thresholds, limits],
    ])
      require(JSON.stringify(actual) === JSON.stringify(expected));
    require(r.members.length === 9 && r.featureMetadata.files.length === 9);
    for (const set of [r, ...r.members]) {
      for (const key of kinds) {
        const s = set.scales[key],
          totals = set === r ? r.text : set;
        require(
          count(s.rows) &&
            s.rows > 0 &&
            s.rows === totals.classes[key] - (totals.excluded[key] || 0),
        );
        require(
          [s.p10, s.p50, s.p90].every(count) &&
            s.p10 > 0 &&
            s.p10 <= s.p50 &&
            s.p50 <= s.p90 &&
            s.p90 < 1080,
        );
        for (const matrix of [s.below, s.belowInclusive]) {
          require(matrix.length === widths.length);
          matrix.forEach((row, i) => {
            require(
              row.length === limits.length &&
                row.every(
                  (n, j) =>
                    count(n) &&
                    n <= s.rows &&
                    (!j || n >= row[j - 1]) &&
                    (!i || n <= matrix[i - 1][j]) &&
                    n <= s.below[i][j],
                ),
            );
          });
        }
      }
    }
    for (const kind of kinds) {
      const sum = (f) => r.members.reduce((a, m) => a + f(m.scales[kind]), 0);
      require(sum((s) => s.rows) === r.scales[kind].rows);
      for (const name of ["below", "belowInclusive"])
        widths.forEach((w, i) =>
          limits.forEach((l, j) => {
            require(sum((s) => s[name][i][j]) === r.scales[kind][name][i][j]);
          }),
        );
    }
  }
  async function load({ json, choose }) {
    const incoming = await json(source);
    validate(incoming);
    report = incoming;
    state = {
      object: choose("object", kinds, defaults.object),
      member: choose("member", files, defaults.member),
      width: choose("width", widths, defaults.width),
      limit: choose("limit", limits, defaults.limit),
      endpoint: choose("endpoint", [0, 1], defaults.endpoint),
    };
  }
  const params = () => ({ ...state });
  const current = (m = state.member) =>
    m === "all" ? report : report.members[m - 1];
  const dist = (m = state.member) => current(m).scales[state.object];
  const numberBelow = (s = dist(), w = state.width, e = state.endpoint) =>
    s[e ? "belowInclusive" : "below"][widths.indexOf(w)][
      limits.indexOf(state.limit)
    ];
  const height = (s = dist(), q = "p50", w = state.width) =>
    ((s[q] + state.endpoint) * w) / 1920;
  function render(ui) {
    const {
      byId: $,
      body,
      t,
      lang,
      fixed,
      fmt,
      pct,
      pick,
      buttons,
      sync,
      save,
      doc,
      git,
    } = ui;
    const label = (m) => (m === "all" ? t("all") : String(m) + ".txt");
    const selected = (k) => k === state.object;
    const line = (key, val) => `<div><dt>${t(key)}</dt><dd>${val}</dd></div>`;
    const record = report.record.catalogue,
      metadata = report.featureMetadata;
    const sourceLink = "https://zenodo.org/records/23457780";
    body.innerHTML = `
 <div class="labHeading">
  <div class="kick"><strong>${t("siteBadge")}</strong> <span>${t("scope")}</span></div>
  <h1 id="scaleHeadline"></h1>
  <p>${t("scaleIntro")}</p>
 </div>
 <div class="paper labControls">
   ${buttons(
     "object",
     "object",
     kinds.map((k) => [k, t(k)]),
     state.object,
   )}
   ${pick(
     "limit",
     "threshold",
     limits.map((n) => [n, n + " px"]),
     state.limit,
   )}
   ${pick(
     "member",
     "sample",
     files.map((m) => [m, label(m)]),
     state.member,
   )}
   <label class="checkBox"><input type="checkbox" id="endpoint" ${state.endpoint ? "checked" : ""}><span>${t("endpoint")}</span></label>
   <button type="button" id="resetLab">${t("reset")}</button>
 </div>
 <section class="scaleGrid" id="projection" aria-label="${t("results")}">
   <div class="paper rulerCard">
     <div class="scaleSummary" role="status"></div>
     <div id="ruleSketch" aria-hidden="true"></div>
     <div class="underDiagram"><small>${t("diagram")}</small><small id="ruleStep"></small></div>
     <dl class="statPair" id="quartiles"></dl>
   </div>
   <div class="paper widthCard">
     <div class="distHead"><div><div id="belowCount"></div><p id="belowBase"></p></div>
       <div class="imageSize"><small>${t("videoArea")}</small><strong id="pixelDims"></strong></div>
     </div>
     <div id="widthChart" class="widthChart" role="group" aria-label="${t("width")}">
       ${widths
         .map(
           (w) => `<button type="button" class="widthBar" data-width="${w}">
         <span class="fillTrack"><span class="fillBar"><b></b></span></span><strong>${w}</strong></button>`,
         )
         .join("")}
     </div>
     <div class="widthFoot"><b>${t("width")} (px)</b><small>${t("tryWidth")}</small></div>
     <p class="dimNote">${t("contribution")}</p>
   </div>
 </section>
 <section class="paper sensitivity" aria-labelledby="sensitivityTitle">
  <div><h2 id="sensitivityTitle">${t("endpoints")}</h2><p>${t("convention")}</p></div>
  <div class="endpointGroup"><div id="shortEndpoint"></div><div id="wideEndpoint"></div></div>
 </section>
 <section class="paper" id="files" aria-labelledby="filesTitle">
   <div class="blockHead"><div><h2 id="filesTitle">${t("fileTitle")}</h2><p>${t("fileIntro")}</p></div>
    <button id="saveCounts">${t("download")}</button></div>
   <dl class="rateGroups" id="fileWeighting"></dl>
   <p class="smallHint">${t("fileBalance")}</p>
   <div class="fileCounts">
     <div class="countHeader" aria-hidden="true"><span>${t("file")}</span><span>${t("eligible")}</span><span>${t("ruler")}</span><span id="rowLabel"></span></div>
     ${files
       .map(
         (
           m,
         ) => `<button type="button" data-member="${m}"><strong>${label(m)}</strong><span class="freq"></span>
       <span class="boxHeight"></span><span class="rate"></span></button>`,
       )
       .join("")}
   </div>
 </section>
 <section class="paper auditBlock" id="counts" aria-labelledby="readTitle">
  <h2 id="readTitle">${t("audit")}</h2>
  <p>${t("unresolved")}</p>
  <div class="dataSources">
   <div><h3>${t("publisher")}</h3><dl>${line("advertised", fmt(record.annotatedFrames))}${line("personBoxes", fmt(record.personBoxes))}</dl></div>
   <div><h3>${t("text")}</h3><dl>${line("allKeys", fmt(report.text.keys))}${line("personRows", fmt(report.text.classes.person))}</dl></div>
   <div><h3>${t("features")}</h3><dl>${line("requested", fmt(metadata.frameCount))}${line("complete", fmt(metadata.complete) + " / 9")}</dl></div>
  </div>
  <p>${t("geometry")} ${t("caveat")}</p>
  <dl class="statPair" id="shapeRules"></dl>
  <div class="attribution">Chengfeng Wu &amp; Khalid Mosalam · <a href="${sourceLink}">SARD, Zenodo 23457780 ↗</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 ↗</a></div>
  <div class="labRefs"><a href="${doc("input-resolution")}#scale">${t("method")} ↗</a>
    <a href="outputs/site-scale.json">JSON ↗</a><a href="${git}research/site-scale-plan.json">${t("sourceFiles")} ↗</a>
    <a href="${git}research/site_scale.py">Python ↗</a></div>
 </section>
 <section class="separateMedia" aria-labelledby="tryTitle">
   <div><h2 id="tryTitle">${t("otherClips")}</h2><p>${t("separate")}</p>
    <a href="catalog.html?set=distance&amp;lang=${lang()}">${t("source")} ↗</a></div>
   <a href="browser.html?model=ppe&amp;clip=railcrew&amp;lang=${lang()}"><img src="media/railcrew.jpg" loading="lazy" width="320" height="180" alt=""><b>${t("rail")} ↗</b><small>ŠJů, Wikimedia Commons · CC BY 4.0</small></a>
   <a href="browser.html?model=person&amp;clip=docks&amp;lang=${lang()}"><img src="media/docks.jpg" loading="lazy" width="320" height="180" alt=""><b>${t("docks")} ↗</b><small>domdomegg · CC BY 4.0</small></a>
 </section>`;
    const cap = (v) =>
      v === 0
        ? "0%"
        : v === 1
          ? "100%"
          : v < 0.001
            ? "<0.1%"
            : v > 0.999
              ? ">99.9%"
              : pct(v);
    const below = () => t("smaller") + " < " + state.limit + " px";
    function sketch() {
      const median = height(),
        limit = state.limit;
      // The visual cells have a discrete step while the height and the threshold
      // are continuous. Keep both in view even at the extremes of the controls.
      const step =
        [1, 2, 4, 8, 12, 16, 20].find(
          (s) => s * 13 >= Math.max(median, limit),
        ) || 32;
      const y = (v) => 174 - (v * 12) / step;
      const Y = y(median).toFixed(3),
        yLimit = y(limit).toFixed(3);
      $("ruleSketch").innerHTML =
        `<svg viewBox="0 0 320 194" preserveAspectRatio="xMidYMid meet">
      <defs><pattern id="rulerGrid" patternUnits="userSpaceOnUse" x="14" y="6" width="12" height="12"><path d="M0 12V0H12" fill="none" class="gridInk" stroke-width="1.35"/></pattern></defs>
      <rect x="14" y="6" width="144" height="168" fill="url(#rulerGrid)"/>
      <rect x="50" y="${Y}" width="60" height="${174 - Y}" class="observed"/>
      <rect x="50" y="${Y}" width="60" height="${174 - Y}" fill="url(#rulerGrid)"/>
      <path d="M50 ${Y}H184M50 174H184" class="medianRule"/>
      <path d="M177 ${Y}V174" class="medianRule"/>
      <text x="193" y="${Math.min(124, Math.max(22, Y * 1 - 3))}" class="medianText">${fixed(median, 2)} px</text>
      <path d="M13 ${yLimit}H165" class="limitRule"/>
      <path d="M202 167H227" class="limitRule"/><text x="233" y="172" class="limitText">${limit} px</text>
      <text x="13" y="190" class="gridText">0</text></svg>`;
      $("ruleStep").textContent = t("units") + " " + step + " px";
    }
    function draw() {
      const s = dist(),
        width = state.width;
      const summary = $("projection").querySelector(".scaleSummary");
      const rate = cap(numberBelow() / s.rows);
      summary.innerHTML = `<span>${t(state.object)} · ${t("ruler")}</span><strong>${fixed(height(), 2)} <small>px</small></strong>
      <small>1920 × 1080 · ${s.p50 + state.endpoint} px · ${label(state.member)}</small>`;
      $("scaleHeadline").textContent = t(
        state.object === "helmet" ? "scaleTitle" : "personTitle",
      );
      sketch();
      $("quartiles").innerHTML =
        line("q10", fixed(height(s, "p10"), 2) + " px") +
        line("q90", fixed(height(s, "p90"), 2) + " px");
      $("belowCount").innerHTML =
        `<span>${t(state.object)} · &lt; ${state.limit} px</span><strong></strong>`;
      $("belowCount").lastChild.textContent = rate;
      $("belowBase").textContent =
        fmt(numberBelow()) +
        " " +
        t("of") +
        " " +
        fmt(s.rows) +
        " · " +
        t("rows");
      $("pixelDims").textContent = width + " × " + (width * 9) / 16 + " px";
      for (const btn of body.querySelectorAll("[data-width]")) {
        const w = Number(btn.dataset.width),
          fraction = numberBelow(s, w) / s.rows;
        const value = cap(fraction);
        btn.setAttribute("aria-pressed", String(width === w));
        btn.setAttribute("aria-label", w + " px · " + below() + " · " + value);
        btn.querySelector(".fillBar").style.height = 100 * fraction + "%";
        btn
          .querySelector(".fillBar")
          .style.setProperty("--portion", 100 * fraction + "%");
        btn.querySelector(".fillBar b").textContent = value;
      }
      for (const [i, id] of ["shortEndpoint", "wideEndpoint"].entries()) {
        const n = numberBelow(s, width, i);
        const node = $(id);
        node.classList.toggle("activeEnd", state.endpoint === i);
        node.innerHTML = `<span>${t(i ? "inclusive" : "exclusive")}</span><b></b><code>${s.p50 + i} × ${width} / 1920</code>`;
        node.querySelector("b").textContent = cap(n / s.rows);
      }
      const rates = files
        .slice(1)
        .map((i) => numberBelow(dist(i)) / dist(i).rows);
      $("fileWeighting").innerHTML =
        line("rowWeights", cap(numberBelow(dist("all")) / dist("all").rows)) +
        line(
          "fileWeights",
          cap(rates.reduce((a, b) => a + b, 0) / rates.length),
        ) +
        line(
          "fileRange",
          cap(Math.min(...rates)) + " – " + cap(Math.max(...rates)),
        );
      $("rowLabel").textContent = "< " + state.limit + " px";
      for (const [i, btn] of Array.from(
        body.querySelectorAll("[data-member]"),
      ).entries()) {
        const m = files[i],
          group = dist(m),
          h = fixed(height(group), 2) + " px",
          f = numberBelow(group) / group.rows;
        btn.setAttribute("aria-pressed", String(m === state.member));
        btn.setAttribute(
          "aria-label",
          [
            label(m),
            t("eligible") + " " + fmt(group.rows),
            t("ruler") + " " + h,
            below() + " " + cap(f),
          ].join(" · "),
        );
        btn.querySelector(".freq").textContent = fmt(group.rows);
        btn.querySelector(".boxHeight").textContent = h;
        const rateCell = btn.querySelector(".rate");
        rateCell.innerHTML = `<i><i style="width:${100 * f}%"></i></i><b></b>`;
        rateCell.querySelector("b").textContent = cap(f);
      }
      const counts = state.member === "all" ? report.text : current();
      $("shapeRules").innerHTML =
        line("excluded", fmt(counts.excluded[state.object] || 0)) +
        line("repeats", fmt(counts.duplicates[state.object]));
      $("member").value = String(state.member);
      $("endpoint").checked = Boolean(state.endpoint);
      $("limit").value = String(state.limit);
      for (const b of body.querySelectorAll('[data-switch="object"]'))
        b.setAttribute("aria-pressed", String(selected(b.dataset.value)));
    }
    const action = (next) => {
      Object.assign(state, next);
      draw();
      sync();
    };
    $("limit").onchange = (e) => action({ limit: Number(e.target.value) });
    $("member").onchange = (e) =>
      action({ member: files.find((m) => String(m) === e.target.value) });
    $("endpoint").onchange = (e) =>
      action({ endpoint: Number(e.target.checked) });
    $("resetLab").onclick = () => action(defaults);
    for (const b of body.querySelectorAll('[data-switch="object"]'))
      b.onclick = () => action({ object: b.dataset.value });
    for (const b of body.querySelectorAll("[data-width]"))
      b.onclick = () => action({ width: Number(b.dataset.width) });
    body
      .querySelectorAll("[data-member]")
      .forEach((btn, i) => (btn.onclick = () => action({ member: files[i] })));
    $("saveCounts").onclick = () => {
      const rows = [
        [
          "archive",
          "member",
          "label",
          "image_width",
          "threshold_px",
          "height_includes_endpoint",
          "valid_rows",
          "below_without_rounding",
          "median_height_px",
        ],
      ];
      for (const m of files)
        for (const w of widths) {
          const s = dist(m);
          rows.push([
            "23457780",
            m,
            state.object,
            w,
            state.limit,
            state.endpoint,
            s.rows,
            numberBelow(s, w),
            fixed(height(s, "p50", w), 6),
          ]);
        }
      save("site-scale-" + state.object + "-" + state.limit, rows);
    };
    draw();
  }
  return { source, params, render, load };
})();
