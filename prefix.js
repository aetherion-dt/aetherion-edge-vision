// All scores are precomputed. No camera, model, image or persistent identifier is needed.
(() => {
  "use strict";
  const root = document.getElementById("continuity");
  const $ = (key) => document.getElementById("pr-" + key);
  const lang = () =>
    ["ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (key) =>
    (PrefixCopy[key] || TrackerCopy[key] || ContinuityCopy[key])[
      ["en", "ko", "ja"].indexOf(lang())
    ];
  const histories = ["direct", "repeat", "empty", "previous", "second"];
  const pairs = [
    [1, 3],
    [0, 2],
    [2, 3],
    [3, 4],
    [0, 1],
  ];
  const methods = [
    "recovery",
    "SORTTracker",
    "ByteTrackTracker",
    "OCSORTTracker",
    "BoTSORTTracker",
    "CBIoUTracker",
  ];
  const names = ["local", "SORT", "ByteTrack", "OC-SORT", "BoT-SORT", "C-BIoU"];
  const fields = [
    "reference",
    "paired",
    "start",
    "end",
    "ready",
    "retained",
    "elsewhere",
    "unverified",
    "ended",
  ];
  const keys = ["view", "model", "layout", "omit", "method", "t", "pair"];
  const opts = [
    [17, 24],
    ["vehicle", "scale", "rtv4"],
    ["full", "halves", "squares"],
    [0, 1, 2, 3, 4],
    methods,
    Array.from({ length: 13 }, (_, i) => 181 + i),
    [0, 1, 2, 3, 4],
  ];
  const defaults = [24, "scale", "squares", 3, "ByteTrackTracker", 188, 0];
  const incoming = new URL(location.href).searchParams;
  const state = keys.map(
    (k, i) => opts[i].find((v) => String(v) === incoming.get(k)) ?? defaults[i],
  );
  const index = new Map();
  const plan =
    "6048a2d63cdcb0fd4a21c6db2ca5436e15882109282c24d52c1182e98c0dfbab";
  const fingerprint =
    "74f5064ad6b7415b786ebba730b53ae8c1d36da3824d6f1035c938ba26e08264";
  const file = "outputs/prefix-study.json";
  const doc = () =>
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/prior-history" +
    (lang() === "en" ? "" : "." + lang()) +
    ".md";
  let data = null,
    error = false;
  function validate(raw) {
    const check = (v) => {
      if (!v) throw Error("Invalid paired counts");
    };
    const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    check(
      raw.schema === 1 &&
        raw.planSHA256 === plan &&
        raw.doi === "10.5281/zenodo.3697806" &&
        raw.version === "2.0.0" &&
        raw.license === "CC BY 4.0" &&
        raw.calls === 2130 &&
        raw.versions.trackers === "2.7.1",
    );
    check(
      equal(
        raw.models.map((m) => m.id),
        opts[1],
      ) &&
        equal(raw.layouts, opts[2]) &&
        equal(raw.seconds, opts[5]) &&
        equal(raw.fields, fields) &&
        equal(raw.policies, methods) &&
        equal(raw.pairs, pairs) &&
        equal(raw.conditions, histories) &&
        raw.rows.length === 540,
    );
    const denominators = new Map();
    index.clear();
    for (const r of raw.rows) {
      const choice = [r.camera, r.model, r.layout, r.omit, r.policy],
        key = choice.join("/");
      check(
        !index.has(key) &&
          choice.every((v, i) => opts[i].includes(v)) &&
          r.gapMS === (r.omit + 1) * 200 &&
          r.windows.length === 5 &&
          r.totals.length === 5 &&
          r.contrasts.length === 5,
      );
      for (const [i, w] of r.windows.entries()) {
        check(w.length === 13);
        const match = choice.slice(0, 3).join("/"),
          base = w.map((c) => c.slice(0, 2));
        if (denominators.has(match))
          check(equal(base, denominators.get(match)));
        else denominators.set(match, base);
        for (const c of w) {
          const [n, p, a, b, d, s, f, u, e] = c;
          check(
            c.length === 9 &&
              c.every((n) => Number.isSafeInteger(n) && n >= 0) &&
              p <= n &&
              Math.max(a, b) <= p &&
              s <= d &&
              d <= Math.min(a, b) &&
              d >= a + b - p &&
              s + f + u + e === a,
          );
          if (r.policy === methods[0])
            check(a === p && d === p && (r.omit !== 4 || s + f + u === 0));
        }
        check(
          equal(
            r.totals[i],
            fields.map((_, j) => w.reduce((n, c) => n + c[j], 0)),
          ) && r.totals[i][0] === (r.camera === 17 ? 29 : 27),
        );
      }
      for (const [i, [a, b]] of pairs.entries()) {
        const delta = r.windows[b].map((v, j) => v[5] - r.windows[a][j][5]);
        const sums = [2, 5, 6].map((k) => r.totals[b][k] - r.totals[a][k]);
        check(
          equal(r.contrasts[i], [
            ...sums,
            ...[1, 0, -1].map(
              (sign) => delta.filter((v) => Math.sign(v) === sign).length,
            ),
            sums[1] - Math.max(...delta),
            sums[1] - Math.min(...delta),
          ]),
        );
      }
      index.set(key, r);
    }
    return raw;
  }
  const group = (m = state[4]) =>
    index.get([...state.slice(0, 4), m].join("/"));
  const pair = () => pairs[state[6]];
  const method = (m) =>
    m === methods[0] ? t("local") : names[methods.indexOf(m)];
  const stamp = (s) => "03:" + String(s - 180).padStart(2, "0");
  const diff = (n) => (n < 0 ? "−" + -n : n > 0 ? "+" + n : "0");
  const pct = (n, d) => (d ? ((n / d) * 100).toFixed(1) + "%" : "—");
  const range = (ns) => ns.map(diff).join(" … ");
  const both = (row, focus = false) =>
    pair().map((k) => (focus ? row.windows[k][state[5] - 181] : row.totals[k]));
  function link(page = "prefix") {
    const u = new URL(page + ".html", location.href);
    if (page === "continuity") u.hash = "cn-frames";
    u.searchParams.set("lang", lang());
    keys.forEach((key, i) => {
      if (page !== "prefix" && key === "pair") return;
      if (page === "continuity" && key === "method")
        u.searchParams.set("policy", "recovery");
      else u.searchParams.set(key, state[i]);
    });
    return u.href;
  }
  function inputs() {
    const labels = [
      "view",
      "model",
      "layout",
      "final",
      "method",
      "ticks",
      "preset",
    ];
    const names = [
      (v) => "F2C" + v,
      (v) => data.models.find((m) => m.id === v).name,
      t,
      (v) => (v + 1) * 200 + " ms",
      method,
      stamp,
      (v) => t("names")[v],
    ];
    return `<div class="cn-controls" role="group" aria-label="${t("filter")}">${[0, 1, 2, 3, 4, 6].map((i) => `<label><span>${t(labels[i])}</span><select id="pr-${keys[i]}" data-pick="${i}">${opts[i].map((v) => `<option value="${v}" ${v === state[i] ? "selected" : ""}>${names[i](v)}</option>`).join("")}</select></label>`).join("")}</div>`;
  }
  const tags = ["A", "B"];
  function timeline(k, idx) {
    const marks = ["unused", "blank", "artificial", "real", "skipped"];
    const prior = [
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 2],
      [0, 0, 0, 0, 1],
      [0, 0, 0, 0, 3],
      [3, 3, 3, 3, 3],
    ][k];
    const after = [
      3,
      ...[1, 2, 3, 4].map((x) => (x <= 4 - state[3] ? 3 : 4)),
      3,
    ];
    return `<div class="pr-rail pr-side-${idx}"><span class="pr-chip">${tags[idx]}</span><div class="pr-marks">${[...prior, ...after].map((v) => `<i class="pr-${marks[v]}"></i>`).join("")}</div></div>`;
  }
  function score(row, k, idx) {
    const [n, p, start, , , correct, other] = row.totals[k];
    return `<section class="pr-side-${idx} pr-score" aria-label="${tags[idx]} · ${t(histories[k])}">
  <h3><span class="pr-chip">${tags[idx]}</span>${t(histories[k])}</h3>
  <div class="pr-ratio"><b data-keep="${idx}">${correct}</b><strong>/ ${n}</strong><span>${pct(correct, n)}</span></div>
  <div class="pr-meter" aria-hidden="true"><i style="width:${(correct / n) * 100}%"></i></div>
  <div class="pr-mini"><span>${t("until")}</span><b>${p ? correct + " / " + p : "—"}</b></div>
  <div class="pr-mini"><span>${t("number")}</span><b data-start="${idx}">${start}</b></div>
  <div class="pr-mini"><span>${t("others")}</span><b data-other="${idx}">${other}</b></div>
  </section>`;
  }
  function summary(row) {
    const planned =
      state[1] === "scale" &&
      state[2] === "squares" &&
      state[3] === 3 &&
      state[6] === 0;
    return `<div class="cn-box pr-summary">
   <div class="cn-head"><h2>${method(row.policy)} · F2C${row.camera}</h2><small>${t(planned ? "primary" : "secondary")} · ${row.gapMS} ms</small></div>
   <div class="pr-topline"><strong>${t("summary")}</strong><small>${t("denominator")}</small></div>
   <div class="pr-sides">${pair()
     .map((k, i) => score(row, k, i))
     .join("")}</div>
   <div class="pr-total"><span>${t("delta")} · ${t("change")}</span><b id="pr-change">${diff(row.contrasts[state[6]][1])}</b></div>
   <p>${t("notes")[state[6]]} ${row.policy === methods[0] && row.omit === 4 ? t("timeout") : ""}</p>
   </div>`;
  }
  function diagram() {
    const withheld = [1, 2, 3, 4]
      .slice(4 - state[3])
      .map((v) => "+" + v * 200 + " ms");
    const alt =
      pair()
        .map((k, j) => tags[j] + " · " + t(histories[k]))
        .join(" / ") +
      " · " +
      t("missingTime") +
      " · " +
      (withheld.join(", ") || t("none"));
    return `<div class="pr-clock" role="img" aria-label="${alt}">
    <div class="pr-clock-head"><span>${t("earlier")}</span><span>${t("scored")}</span></div>
    ${pair().map(timeline).join("")}
    <div class="pr-scale"><span>${t("leadTime")}</span><span>0</span><span>${t("endTime")}</span></div>
    <div class="pr-key">${["real", "artificial", "blank", "skipped", "unused"].map((k) => `<span><i class="pr-${k}"></i>${t(k)}</span>`).join("")}</div>
  </div>`;
  }
  function intervals(row) {
    const [a, b] = pair(),
      j = state[6],
      m = row.contrasts[j],
      sec = state[5];
    return `<section class="cn-box pr-intervals">
    <div class="cn-head"><h2>${t("seconds")}</h2>${m[4] === 13 ? "<small>03:01 – 03:14</small>" : `<button type="button" id="pr-jump">${t("jump")} →</button>`}</div>
    <p>${t("timeNote")}</p>
    <div class="pr-strip" role="group" aria-label="${t("ticks")}">${opts[5]
      .map((v, i) => {
        const change = row.windows[b][i][5] - row.windows[a][i][5];
        return `<button id="pr-t-${v}" data-second="${v}" data-sign="${Math.sign(change)}" aria-label="${stamp(v)} · ${t("delta")} · ${diff(change)}" tabindex="${v === sec ? 0 : -1}" aria-pressed="${v === sec}"><small>${stamp(v)}</small><b>${diff(change)}</b></button>`;
      })
      .join("")}</div>
    <div class="pr-tally">${["higher", "equal", "lower"].map((k, i) => `<span>${t(k)} <b id="pr-${k}">${m[i + 3]}</b></span>`).join("")}</div>
    <div class="pr-total"><span>${t("leave")}</span><b id="pr-range">${range(m.slice(-2))}</b></div>
    <p>${t("rangeNote")}</p>
   </section>`;
  }
  function table() {
    return `<section class="cn-box tr-table">
   <div class="cn-head"><h2>${t("compare")}</h2><small>A → B · ${t("tally")}</small></div>
   <table><thead><tr>${["method", "starts", "kept", "others"].map((k) => `<th scope="col">${t(k)}</th>`).join("")}</tr></thead><tbody>
    ${methods
      .map((m, i) => {
        const [a, b] = both(group(m));
        return `<tr data-method="${m}"><th scope="row"><button type="button" id="pr-which-${i}" data-row="${i}" aria-pressed="${m === state[4]}">${method(m)}</button></th>${[2, 5, 6].map((k) => `<td data-field="${fields[k]}"><span>${a[k]}</span> <span>→</span> <strong>${b[k]}</strong></td>`).join("")}</tr>`;
      })
      .join("")}
   </tbody></table><p>${t("chooseRow")}</p>
  </section>`;
  }
  function all(row) {
    return `<section class="cn-box pr-all">
    <div class="cn-head"><h2>${t("histories")}</h2><small>${method(row.policy)}</small></div>
    <table><thead><tr>${["allKeys", "kept", "others", "noStart"].map((k) => `<th scope="col">${t(k)}</th>`).join("")}</tr></thead>
    <tbody>${row.totals
      .map((v, i) => {
        const j = pair().indexOf(i);
        return `<tr data-history="${histories[i]}" class="pr-side-${j}"><th scope="row">${j < 0 ? "" : `<span class="pr-chip">${tags[j]}</span> `}${t(histories[i])}</th>
       <td><strong>${v[5]}</strong> / ${v[0]}<div class="pr-meter" aria-hidden="true"><i style="width:${(v[5] / v[0]) * 100}%"></i></div></td><td>${v[6]}</td><td>${v[1] - v[2]}</td></tr>`;
      })
      .join("")}</tbody></table><p>${t("allNote")}</p>
    <small>${t("historyNote")}</small>
   </section>`;
  }
  function breakdown(cols) {
    const read = (r) => [r[0], r[0] - r[1], r[1] - r[2], ...r.slice(5)];
    const [a, b] = cols.map(read);
    return `<table class="tr-account"><thead><tr><th scope="col">${t("where")}</th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody>
  ${["reference", "missing", "nos", "same", "different", "unknown", "ended"].map((k, i) => `<tr data-result="${k}"><th scope="row">${t(k)}</th><td>${a[i]}</td><td>${b[i]}</td></tr>`).join("")}
  </tbody></table>`;
  }
  function sectionTitle() {
    return `<div class="pr-pair">${pair()
      .map(
        (k, i) =>
          `<span class="pr-side-${i}"><span class="pr-chip">${tags[i]}</span> ${t(histories[k])}</span>`,
      )
      .join("")}</div>`;
  }
  function draw(target = null) {
    const title = t("title");
    document.title = title + " · Aetherion Edge Vision";
    const intro = `<div class="cn-intro"><div class="cn-sub">${t("note")}</div><h1>${title}</h1><p>${t("lead")}</p></div>`;
    if (!data) {
      root.innerHTML =
        intro +
        (error
          ? `<p role="alert">${t("failed")}</p><button id="pr-retry">${t("retry")}</button>`
          : `<p role="status">${t("loading")}</p>`);
      return;
    }
    const opened = $("limits")?.open,
      sec = state[5],
      row = group(),
      oldY = target ? $(target)?.getBoundingClientRect().top : null;
    if (target) history.replaceState(history.state, "", link());
    root.innerHTML = `<section id="pr-panel"><header>${intro}
    <div class="cn-top">
     <a href="${doc()}" id="pr-report">${t("methodDoc")} ↗</a>
     <button id="pr-share">${t("copy")}</button><button id="pr-csv">${t("export")} · CSV</button>
    </div>
   </header>
   <div id="cn-msg" role="status"></div>
   ${inputs()}
   <div class="pr-topline pr-metadata"><span>${t("caveat")}</span><button id="pr-reset">${t("clear")} ↺</button></div>
   <div class="pr-grid">${summary(row)}<div class="cn-box pr-before">
     <div class="cn-head"><h2>${t("earlier")} → ${t("scored")}</h2><b>5 Hz</b></div>
     ${diagram()}<p>${t("timing")}</p>
   </div></div></section>
  <div id="pr-detail" class="pr-grid">
   ${intervals(row)}
   <section class="cn-box pr-focus">
    <div class="cn-head"><h2>${stamp(sec)} – ${stamp(sec + 1)}</h2><a id="pr-window" href="${link("continuity")}">${t("open")} →</a></div>
    ${sectionTitle()}
    ${breakdown(both(row, true))}
   </section>
   ${table()}${all(row)}
  </div>
  <details id="pr-limits" class="cn-box" ${opened ? "open" : ""}><summary>${t("counts")} · ${t("limits")}</summary>
   <div class="pr-grid"><div><h2>${t("tally")}</h2>${sectionTitle()}${breakdown(both(row))}</div>
   <div><p>${t("breakdown")}</p><p>${t("otherNote")}</p><p>${t("limit1")}</p><p>${t("limit2")}</p></div></div>
  </details>
  <footer>
    <div class="cn-nav"><a id="pr-return" href="${link("tracker")}">← ${t("back")}</a><a href="${doc()}">${t("methodDoc")} ↗</a><a href="${file}">${t("json")} · JSON</a></div>
    <small><a href="https://zenodo.org/records/3697806">ToCaDa 2.0.0</a> · Thierry Malon et al. · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://github.com/roboflow/trackers/releases/tag/2.7.1">trackers 2.7.1</a> · Apache-2.0</small>
  </footer>`;
    if (target && $(target)) {
      const element = $(target);
      element.focus({ preventScroll: true });
      const y = element.getBoundingClientRect().top;
      if (Number.isFinite(oldY) && Math.abs(y - oldY) > 1)
        scrollBy({ top: y - oldY, behavior: "instant" });
      const now = element.getBoundingClientRect();
      if (now.top < 72 || now.bottom > innerHeight)
        element.scrollIntoView({ block: "center", behavior: "instant" });
      document.querySelector("#cn-spoken").textContent =
        `F2C${row.camera} · ${method(row.policy)} · ${row.gapMS} ms · ${t("names")[state[6]]} · ${t("same")} · ${both(
          row,
        )
          .map((v) => v[5])
          .join(" → ")} · ${stamp(sec)} · ${both(row, true)
          .map((v) => v[5])
          .join(" → ")}`;
    }
  }
  function csv() {
    const out = [
      [
        "camera",
        "model",
        "layout",
        "tracker",
        "gapMS",
        "history",
        "second",
        ...fields,
        "noStart",
        "missed",
      ].join(","),
    ];
    for (const row of data.rows)
      row.windows.forEach((w, i) =>
        w.forEach((v, j) =>
          out.push(
            [
              row.camera,
              row.model,
              row.layout,
              row.policy,
              row.gapMS,
              histories[i],
              opts[5][j],
              ...v,
              v[1] - v[2],
              v[0] - v[1],
            ].join(","),
          ),
        ),
      );
    const url = URL.createObjectURL(
      new Blob([out.join("\n") + "\n"], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "prior-history-35100.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1800);
    brief(document.querySelector("#cn-msg"), t("saved"), $("csv"));
  }
  async function share() {
    const href = link(),
      where = document.getElementById("cn-msg");
    try {
      await navigator.clipboard.writeText(href);
      brief(where, t("copied"), $("share"));
    } catch {
      const field = document.createElement("input");
      field.value = href;
      field.readOnly = true;
      field.setAttribute("aria-label", t("link"));
      brief(where, "");
      where.textContent = t("link");
      where.append(field);
      field.select();
    }
  }
  root.addEventListener("click", (e) => {
    const item = e.target.closest("button");
    if (!item || item.disabled) return;
    const id = item.id.slice(3);
    if (id === "share") return share();
    if (id === "csv") return csv();
    if (id === "retry") return load(true);
    if (id === "jump") {
      const changed = Array.from(
        root.querySelectorAll(".pr-strip [data-sign]:not([data-sign='0'])"),
      );
      const next =
        changed.find((b) => Number(b.dataset.second) > state[5]) || changed[0];
      next?.click();
      return;
    }
    if (id === "reset") state.splice(0, keys.length, ...defaults);
    else if (item.dataset.row !== undefined)
      state[4] = methods[Number(item.dataset.row)];
    else if (item.dataset.second !== undefined)
      state[5] = Number(item.dataset.second);
    else return;
    draw(id);
  });
  root.addEventListener("change", (e) => {
    const elem = e.target.closest("select[data-pick]");
    if (!elem) return;
    const i = Number(elem.dataset.pick),
      v = opts[i].find((v) => String(v) === elem.value);
    if (v === undefined) return;
    state[i] = v;
    draw(keys[i]);
  });
  root.addEventListener("keydown", (e) => {
    if (e.altKey || e.shiftKey || e.ctrlKey || e.metaKey) return;
    const item = e.target.closest("button[data-second],button[data-row]");
    if (!item) return;
    const sec = item.dataset.second !== undefined;
    const move = sec
      ? { ArrowLeft: -1, ArrowRight: 1 }
      : { ArrowUp: -1, ArrowDown: 1 };
    const nav = { ...move, Home: -20, End: 20 };
    if (!Object.hasOwn(nav, e.key)) return;
    e.preventDefault();
    const n = Number(sec ? item.dataset.second : item.dataset.row) + nav[e.key];
    const id = sec
      ? "t-" + Math.max(181, Math.min(193, n))
      : "which-" + Math.max(0, Math.min(5, n));
    $(id).click();
  });
  async function load(retry = false) {
    error = false;
    draw();
    try {
      const res = await fetch(file, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-cache",
      });
      if (!res.ok) throw Error("Missing counts");
      const bytes = await res.arrayBuffer();
      const digest = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      if (digest !== fingerprint) throw Error("Checksum mismatch");
      data = validate(JSON.parse(new TextDecoder().decode(bytes)));
    } catch {
      error = true;
    }
    draw();
    if (retry) $(data ? "view" : "retry")?.focus({ preventScroll: true });
  }
  addEventListener("visionlanguage", () => {
    document.querySelector("#cn-spoken").textContent = "";
    draw();
  });
  load();
})();
