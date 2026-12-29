(() => {
  "use strict";
  const root = document.querySelector("#continuity");
  const lang = () =>
    ["ja", "ko"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (k) =>
    (window.TrackerCopy[k] || window.ContinuityCopy[k])[
      ["en", "ko", "ja"].indexOf(lang())
    ];
  const $ = (id) => document.querySelector("#tr-" + id);
  const flags = [
    "recovery",
    "SORTTracker",
    "ByteTrackTracker",
    "OCSORTTracker",
    "BoTSORTTracker",
    "CBIoUTracker",
  ];
  const starts = ["direct", "repeat"];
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
  const columns = ["view", "model", "layout", "omit", "method", "t"];
  const values = [
    [17, 24],
    ["vehicle", "scale", "rtv4"],
    ["full", "halves", "squares"],
    [0, 1, 2, 3, 4],
    flags,
    Array.from({ length: 14 }, (_, i) => 180 + i),
  ];
  const first = [17, "scale", "squares", 3, "ByteTrackTracker", 180];
  const query = new URL(location.href).searchParams;
  const state = columns.map(
    (k, i) => values[i].find((v) => String(v) === query.get(k)) ?? first[i],
  );
  let raw,
    problem = false;
  const index = new Map();
  const linkToStudy = () =>
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/tracker-start" +
    (lang() === "en" ? "" : "." + lang()) +
    ".md";
  function validate(file) {
    const check = (v) => {
      if (!v) throw Error("Tracker file is inconsistent");
    };
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    check(
      file.schema === 1 &&
        file.planSHA256 ===
          "ee18b3ffab65ea030ecdc39ac26770278e816908538b61c72bbf44b070c34f68" &&
        file.doi === "10.5281/zenodo.3697806" &&
        file.license === "CC BY 4.0" &&
        file.version === "2.0.0" &&
        file.calls === 2130,
    );
    check(
      eq(
        file.models.map((m) => m.id),
        values[1],
      ) &&
        eq(file.policies, flags) &&
        eq(file.layouts, values[2]),
    );
    check(
      eq(file.starts, starts) &&
        eq(file.fields, fields) &&
        file.rows.length === 1080 &&
        file.versions.trackers === "2.7.1",
    );
    const pairs = new Map();
    index.clear();
    for (const r of file.rows) {
      const choices = [r.camera, r.model, r.layout, r.omit, r.policy];
      const key = [...choices, r.initialization].join("-");
      check(
        !index.has(key) &&
          starts.includes(r.initialization) &&
          choices.every((v, i) => values[i].includes(v)),
      );
      check(
        r.gapMS === 200 * (r.omit + 1) &&
          r.windows.length === 14 &&
          r.reference === (r.camera === 17 ? 32 : 29),
      );
      const pairKey = choices.slice(0, 3).join("-");
      const denom = r.windows.map((ar) => ar.slice(0, 2));
      if (pairs.has(pairKey)) check(eq(pairs.get(pairKey), denom));
      else pairs.set(pairKey, denom);
      for (const ar of r.windows) {
        check(
          ar.length === fields.length &&
            ar.every((n) => Number.isSafeInteger(n) && n >= 0 && n <= ar[0]),
        );
        const [n, f, a, b, c, d, e, g, h] = ar;
        check(
          d <= c &&
            c <= Math.min(a, b) &&
            Math.max(a, b) <= f &&
            f <= n &&
            c >= a + b - f &&
            a === d + e + g + h,
        );
        if (r.policy === flags[0]) check(a === f && b === f && c === f);
      }
      fields.forEach((k, i) =>
        check(r[k] === r.windows.reduce((s, w) => s + w[i], 0)),
      );
      index.set(key, r);
    }
    return file;
  }
  const label = (v) => (v === flags[0] ? t("local") : names[flags.indexOf(v)]);
  const full = (start, method = state[4]) =>
    index.get([...state.slice(0, 4), method, start].join("-"));
  const both = (method = state[4]) => starts.map((k) => full(k, method));
  const focus = (r) =>
    Object.fromEntries(fields.map((k, i) => [k, r.windows[state[5] - 180][i]]));
  const stamp = (t) => "03:" + String(t - 180).padStart(2, "0");
  function url(back = false) {
    const u = new URL(back ? "continuity.html" : "tracker.html", location.href);
    u.search = new URLSearchParams({
      lang: lang(),
      ...Object.fromEntries(
        columns.map((k, i) => [
          back && k === "method" ? "policy" : k,
          back && k === "method" ? "recovery" : String(state[i]),
        ]),
      ),
    });
    return u;
  }
  function followUp() {
    const next = url();
    next.pathname = next.pathname.replace(/tracker\.html$/, "prefix.html");
    next.searchParams.set("t", Math.max(181, state[5]));
    return next.href;
  }
  function field(i, key) {
    const name = (v) =>
      [
        () => "F2C" + v,
        () => raw.models.find((m) => m.id === v).name,
        () => t(v),
        () => (v + 1) * 200 + " ms",
        () => label(v),
      ][i]();
    return `<label><span>${t(key)}</span><select id="tr-${columns[i]}" data-pick="${i}">${values[i].map((v) => `<option value="${v}" ${state[i] === v ? "selected" : ""}>${name(v)}</option>`).join("")}</select></label>`;
  }
  function ratio(a, b) {
    return b ? ((100 * a) / b).toFixed(1) + "%" : "—";
  }
  function difference(v) {
    return v > 0 ? "+" + v : String(v).replace("-", "−");
  }
  function path(r) {
    return `<section class="tr-path ${r.initialization}" aria-label="${t(r.initialization)}">
  <div class="tr-row"><h3>${t(r.initialization)}</h3><small>${r.initialization === "direct" ? "1×" : "2×"} · ${r.initialization === "repeat" ? t("noPhoto") : "F2C" + state[0]}</small></div>
  <div class="tr-ratio"><b>${r.retained}</b><strong>/ ${r.reference}</strong><span>${ratio(r.retained, r.reference)}</span></div>
  <div class="tr-base"><small>${t("same")} / ${t("reference")}</small></div>
  <div class="tr-steps">${[
    ["paired", "inputs"],
    ["start", "number"],
    ["ready", "ready"],
    ["retained", "same"],
  ]
    .map(
      ([k, word]) => `<div>
      <div class="tr-row"><span>${t(word)}</span><b data-measure="${k}">${r[k]}</b></div><div class="tr-bar" aria-hidden="true"><span style="width:${(100 * r[k]) / r.reference}%"></span></div>
   </div>`,
    )
    .join("")}</div>
  <small>${t("both")} · ${r.retained}/${r.paired} · ${ratio(r.retained, r.paired)}</small>
 </section>`;
  }
  function compare() {
    const [a, b] = both();
    return `<div class="cn-box tr-plot">
   <div class="cn-head"><h2>${label(state[4])}</h2><small>F2C${state[0]} · ${a.gapMS} ms · ${t("context")}</small></div>
   <div class="tr-paths">${path(a)}${path(b)}</div>
   <div class="tr-row tr-change"><strong>${t("delta")}</strong><b id="tr-change">${difference(b.retained - a.retained)}</b></div>
   <p>${t("flow")}</p>
 </div>`;
  }
  function table() {
    return `<div class="cn-box tr-table">
   <div class="cn-head"><h2>${t("compare")}</h2><small>${t("one")} → ${t("two")}</small></div>
   <p>${t("impact")}</p>
   <table><thead><tr>${["method", "starts", "kept", "others"].map((k) => `<th scope="col">${t(k)}</th>`).join("")}</tr></thead>
    <tbody>${flags
      .map((f, j) => {
        const [a, b] = both(f);
        return `<tr data-method="${f}"><th scope="row"><button type="button" id="tr-which-${j}" data-row="${j}" aria-pressed="${state[4] === f}">${label(f)}</button></th>
        ${["start", "retained", "elsewhere"].map((k) => `<td data-field="${k}"><span>${a[k]}</span> <span>→</span> <strong>${b[k]}</strong></td>`).join("")}</tr>`;
      })
      .join("")}</tbody></table>
   <small>${t("otherNote")}</small>
 </div>`;
  }
  function outcomes(rows) {
    const list = [
      ["reference", (r) => r.reference],
      ["missing", (r) => r.reference - r.paired],
      ["nos", (r) => r.paired - r.start],
      ["same", (r) => r.retained],
      ["different", (r) => r.elsewhere],
      ["unknown", (r) => r.unverified],
      ["ended", (r) => r.ended],
    ];
    return `<table class="tr-account"><thead><tr><th scope="col">${t("where")}</th><th scope="col">${t("one")}</th><th scope="col">${t("two")}</th></tr></thead><tbody>
 ${list.map(([key, read]) => `<tr data-result="${key}"><th scope="row">${t(key)}</th>${rows.map((r) => `<td>${read(r)}</td>`).join("")}</tr>`).join("")}
 </tbody></table>`;
  }

  function detail() {
    const rows = both(),
      sec = state[5];
    return `<div class="tr-bottom">
  <div class="cn-box tr-all">
    <div class="cn-head"><h2>${t("why")}</h2><small>${t("context")}</small></div>
    <p>${t("breakdown")}</p>
    ${outcomes(rows)}
    <small>${t("end")} · ${rows[0].end} → ${rows[1].end}</small>
  </div>
  <div class="cn-box tr-second">
    <div class="cn-head"><h2>${t("focus")}</h2><b>${stamp(sec)}–${stamp(sec + 1)}</b></div>
    <p>${t("period")}</p>
    <div class="cn-pick" role="group" aria-label="${t("focus")}">
     ${values[5]
       .map((s, j) => {
         const pair = rows.map((r) => r.windows[j][5]).join(" → ");
         return `<button id="tr-t-${s}" data-second="${s}" aria-label="${stamp(s)} · ${t("same")} · ${pair}" tabindex="${s === sec ? 0 : -1}" aria-pressed="${s === sec}"><small>${stamp(s).slice(-2)}</small><span>${pair}</span></button>`;
       })
       .join("")}
    </div>
    ${outcomes(rows.map(focus))}
    <a href="${url(true).href}#cn-frames" id="tr-window">${t("open")} · F2C${state[0]} →</a>
  </div>
 </div>`;
  }

  function render(target = null) {
    const title = t("title");
    document.title = title + " · Aetherion Edge Vision";
    const intro = `<div class="cn-intro"><div class="cn-sub">${t("note")}</div><h1>${title}</h1><p>${t("lead")}</p></div>`;
    if (!raw) {
      root.innerHTML =
        intro +
        (problem
          ? `<p role="alert">${t("failed")}</p><button id="tr-retry">${t("retry")}</button>`
          : `<p role="status">${t("loading")}</p>`);
      return;
    }
    const open = $("limits")?.open;
    const y = target ? $(target)?.getBoundingClientRect().top : null;
    if (target) history.replaceState(history.state, "", url());
    root.innerHTML = `<section id="tr-panel">
   <header>${intro}<div class="cn-top">
   <a href="motion.html?lang=${lang()}" id="tr-motion">${t("motionStudy")} →</a>
   <a href="${linkToStudy()}" id="tr-report">${t("methodDoc")} ↗</a>
   <button id="tr-share">${t("copy")}</button><button id="tr-csv">${t("export")} · CSV</button>
   </div></header>
   <div id="cn-msg" role="status"></div>
   <div class="cn-controls" role="group" aria-label="${t("filter")}">
     ${["view", "model", "layout", "final", "method"].map((k, i) => field(i, k)).join("")}
     <button id="tr-reset">${t("clear")} ↺</button>
   </div>
   <div class="tr-top">${compare()}${table()}</div>
   <p class="tr-warning">${t("caveat")}</p>
 </section>
 <div class="cn-head tr-next"><a id="tr-prefix" href="${followUp()}">${t("next")} →</a><small>${t("common")}</small></div>
 ${detail()}
 <details id="tr-limits" class="cn-box" ${open ? "open" : ""}><summary>${t("limits")}</summary>
   <p>${t("limit1")}</p><p>${t("limit2")}</p></details>
 <footer>
   <div class="cn-nav"><a id="tr-return" href="${url(true).href}">← ${t("return")}</a>
    <a href="${linkToStudy()}">${t("methodDoc")} ↗</a>
    <a href="outputs/tracker-comparison.json">${t("json")} · JSON</a></div>
   <small><a href="https://zenodo.org/records/3697806">ToCaDa 2.0.0</a> · Thierry Malon et al. ·
   <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://github.com/roboflow/trackers/releases/tag/2.7.1">trackers 2.7.1</a> · Apache-2.0</small></footer>`;
    if (target && $(target)) {
      const el = $(target);
      el.focus({ preventScroll: true });
      const bounds = el.getBoundingClientRect();
      if (Number.isFinite(y) && Math.abs(bounds.top - y) > 1)
        scrollBy({ top: bounds.top - y, behavior: "instant" });
      const now = el.getBoundingClientRect();
      if (now.bottom > innerHeight || now.top < 72)
        el.scrollIntoView({ block: "center", behavior: "instant" });
      document.querySelector("#cn-spoken").textContent =
        `F2C${state[0]} · ${label(state[4])} · ${full("direct").gapMS} ms · ${t("same")} · ${both()
          .map((r) => r.retained)
          .join(" → ")} · ${stamp(state[5])} · ${both()
          .map((r) => focus(r).retained)
          .join(" → ")}`;
    }
  }
  function csv() {
    const out = [
      [
        "camera",
        "model",
        "layout",
        "omit",
        "gapMS",
        "policy",
        "initialization",
        "startSecond",
        ...fields,
      ].join(","),
    ];
    for (const r of raw.rows)
      r.windows.forEach((v, i) => {
        out.push(
          [
            r.camera,
            r.model,
            r.layout,
            r.omit,
            r.gapMS,
            r.policy,
            r.initialization,
            180 + i,
            ...v,
          ].join(","),
        );
      });
    const blob = new Blob([out.join("\r\n") + "\r\n"], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.download = "tracker-start-15120.csv";
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1300);
    brief(document.querySelector("#cn-msg"), t("saved"), $("csv"));
  }
  async function copy() {
    const text = url().href;
    const msg = document.querySelector("#cn-msg");
    try {
      await navigator.clipboard.writeText(text);
      brief(msg, t("copied"), $("share"));
    } catch {
      const input = document.createElement("input");
      input.readOnly = true;
      input.value = text;
      input.setAttribute("aria-label", t("link"));
      brief(msg, "");
      msg.textContent = t("link");
      msg.append(input);
      input.select();
    }
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    const id = b.id.slice(3);
    if (id === "share") return copy();
    if (id === "csv") return csv();
    if (id === "retry") return load(true);
    if (id === "reset") state.splice(0, columns.length, ...first);
    else if (b.dataset.row !== undefined)
      state[4] = flags[Number(b.dataset.row)];
    else if (b.dataset.second !== undefined)
      state[5] = Number(b.dataset.second);
    else return;
    render(id);
  });
  root.addEventListener("change", (e) => {
    const field = e.target.closest("select[data-pick]");
    if (!field) return;
    const i = Number(field.dataset.pick),
      option = values[i].find((v) => String(v) === field.value);
    if (option === undefined) return;
    state[i] = option;
    render(columns[i]);
  });
  root.addEventListener("keydown", (e) => {
    if (e.altKey || e.shiftKey || e.ctrlKey || e.metaKey) return;
    const item = e.target.closest("button[data-second],button[data-row]");
    if (!item) return;
    const times = item.dataset.second !== undefined;
    const move = times
      ? { ArrowLeft: -1, ArrowRight: 1 }
      : { ArrowDown: 1, ArrowUp: -1 };
    const keys = { ...move, Home: -20, End: 20 };
    if (!Object.hasOwn(keys, e.key)) return;
    const newIndex =
      Number(times ? item.dataset.second : item.dataset.row) + keys[e.key];
    const id = times
      ? "t-" + Math.max(180, Math.min(193, newIndex))
      : "which-" + Math.max(0, Math.min(5, newIndex));
    e.preventDefault();
    $(id).click();
  });
  async function load(retry = false) {
    problem = false;
    render();
    try {
      const res = await fetch("outputs/tracker-comparison.json", {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-cache",
      });
      if (!res.ok) throw Error("Missing counts");
      const b = await res.arrayBuffer();
      const h = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", b)),
        (x) => x.toString(16).padStart(2, "0"),
      ).join("");
      if (
        h !== "19a8b69d5000c8b8743efc60a96af5a1de1fd850714c19797cc66372c3454aa2"
      )
        throw Error("Wrong checksum");
      raw = validate(JSON.parse(new TextDecoder().decode(b)));
    } catch {
      problem = true;
    }
    render();
    if (retry) $(raw ? "view" : "retry")?.focus({ preventScroll: true });
  }
  addEventListener("visionlanguage", () => {
    document.querySelector("#cn-spoken").textContent = "";
    render();
  });
  load();
})();
