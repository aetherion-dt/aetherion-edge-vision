(() => {
  "use strict";
  const root = document.querySelector("#continuity");
  const hash =
    "287d4147c7a954ae8edbce72e3a673768b75cf3f4ea3ffb88d0e3291c5127a48";
  const jpeg = {
    17: "39e309cb80aa30e16267079b4145686586ab1d81c37a720fb0aa3e637f570f9c",
    24: "23bb41aa8ea787bb4ad0a19fe7fb0aff450eae3a7b82b34a809894a4c8108ebf",
  };
  const cache = new Map();
  const tcode = () =>
    ["ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (k) => window.ContinuityCopy[k][{ en: 0, ko: 1, ja: 2 }[tcode()]];
  const $ = (id) => document.getElementById("cn-" + id);
  const views = [17, 24],
    models = ["vehicle", "scale", "rtv4"],
    layouts = ["full", "halves", "squares"];
  const policies = ["single", "bands", "motion", "recovery", "mutual"];
  // The last gap alone can make a link impossible under the pinned rules.
  const limitMS = {
    single: 250,
    bands: 610,
    motion: 610,
    recovery: 950,
    mutual: 950,
  };
  const expired = (r) => r.gapMS > limitMS[r.policy];
  const fields = [
    "reference",
    "paired",
    "retained",
    "elsewhere",
    "unresolved",
    "withheld",
  ];
  const omitted = [0, 1, 2, 3, 4];
  const seconds = Array.from({ length: 14 }, (_, i) => 180 + i);
  const keys = ["view", "model", "layout", "omit", "policy", "t"],
    opts = [views, models, layouts, omitted, policies, seconds];
  const initial = [17, "scale", "squares", 3, "recovery", 180];
  const params = new URL(location.href).searchParams;
  const at = keys.map(
    (key, i) =>
      opts[i].find((v) => String(v) === params.get(key)) ?? initial[i],
  );
  let data,
    failed = false;
  function verify(d) {
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    function check(v) {
      if (!v) throw Error("Unexpected tracking study");
    }
    check(
      d.doi === "10.5281/zenodo.3697806" &&
        d.version === "2.0.0" &&
        d.schema === 1 &&
        d.license === "CC BY 4.0" &&
        d.calls === 2130 &&
        d.ticks === 71,
    );
    check(
      eq(d.fields, fields) &&
        eq(
          d.models.map((m) => m.id),
          models,
        ) &&
        eq(policies, d.policies) &&
        eq(d.layouts, layouts),
    );
    check(d.rows.length === 450);
    const found = new Set(),
      denominators = new Map();
    for (const c of views)
      check(
        d.frameErrorUS[c].length === 71 &&
          d.frameErrorUS[c].every(
            (x) => Number.isSafeInteger(x) && Math.abs(x) <= 50000,
          ),
      );
    for (const r of d.rows) {
      const parts = [r.camera, r.model, r.layout, r.omit, r.policy],
        k = parts.join("/");
      check(
        !found.has(k) &&
          parts.every((v, i) => opts[i].includes(v)) &&
          r.gapMS === 200 * (r.omit + 1),
      );
      found.add(k);
      check(
        r.reference === (r.camera === 17 ? 32 : 29) &&
          r.windows.length === 14 &&
          r.missing === r.reference - r.paired,
      );
      for (const v of r.windows) {
        check(
          v.length === 6 &&
            v.every((n) => Number.isInteger(n) && n >= 0 && n <= v[0]),
        );
        const [refs, paired, kept, other, open, hold] = v;
        check(
          paired <= refs &&
            paired === kept + other + open &&
            hold <= open &&
            (r.policy === "mutual" || hold === 0),
        );
        if (expired(r)) check(kept + other + hold === 0);
      }
      fields.forEach((f, i) =>
        check(r[f] === r.windows.reduce((n, w) => n + w[i], 0)),
      );
      const key = parts.slice(0, 3).join("/"),
        p = r.windows.map((v) => v.slice(0, 2));
      if (denominators.has(key)) check(eq(denominators.get(key), p));
      else denominators.set(key, p);
    }
    return d;
  }
  const modelName = (k) => data.models.find((m) => m.id === k).name;
  const stamp = (v) => "03:" + String(v - 180).padStart(2, "0");
  function url() {
    const u = new URL("continuity.html", location.href);
    u.search = new URLSearchParams({
      lang: tcode(),
      ...Object.fromEntries(keys.map((k, i) => [k, String(at[i])])),
    });
    return u;
  }
  const report = () =>
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/one-second" +
    (tcode() === "en" ? "" : "." + tcode()) +
    ".md";
  function pairs(policy = at[4], loss = at[3]) {
    return data.rows.find(
      (r) =>
        r.camera === at[0] &&
        r.model === at[1] &&
        r.layout === at[2] &&
        r.omit === loss &&
        r.policy === policy,
    );
  }
  function perSecond(row) {
    const a = row.windows[at[5] - 180];
    return {
      missing: a[0] - a[1],
      ...Object.fromEntries(fields.map((k, i) => [k, a[i]])),
    };
  }
  function csv() {
    const values = [
      "camera",
      "model",
      "layout",
      "omit",
      "gapMS",
      "policy",
      "startSecond",
      ...fields,
      "missing",
    ];
    const lines = [values.join(",")];
    for (const r of data.rows)
      r.windows.forEach((a, j) => {
        const line = [
          r.camera,
          r.model,
          r.layout,
          r.omit,
          r.gapMS,
          r.policy,
          j + 180,
          ...a,
          a[0] - a[1],
        ];
        lines.push(line.join(","));
      });
    const file = new Blob([lines.join("\r\n") + "\r\n"], {
      type: "text/csv;charset=utf-8",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "one-second-6300.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1200);
    brief($("msg"), t("saved"), $("export"));
  }
  async function copy() {
    const value = url().href;
    try {
      await navigator.clipboard.writeText(value);
      brief($("msg"), t("copied"), $("share"));
    } catch {
      const field = document.createElement("input");
      field.value = value;
      field.readOnly = true;
      field.setAttribute("aria-label", t("link"));
      brief($("msg"), "");
      $("msg").textContent = t("link");
      $("msg").append(field);
      field.select();
    }
  }
  async function read(path, hash) {
    const response = await fetch(path, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-cache",
    });
    if (!response.ok) throw Error("File unavailable");
    const buf = await response.arrayBuffer();
    const digest = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", buf)),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
    if (digest !== hash) throw Error("Digest mismatch");
    return buf;
  }
  async function previews(cam) {
    if (cache.has(cam)) return;
    cache.set(cam, undefined);
    try {
      const image = await read("media/campus-" + cam + ".jpg", jpeg[cam]);
      const sheet = await createImageBitmap(
        new Blob([image], { type: "image/jpeg" }),
      );
      if (sheet.width !== 2880 || sheet.height !== 2700) {
        sheet.close();
        throw Error("Sheet");
      }
      cache.set(cam, sheet);
    } catch {
      cache.set(cam, null);
    }
    if (cam === at[0]) draw();
  }
  function draw() {
    const v = cache.get(at[0]);
    if ($("restore")) $("restore").hidden = v !== null;
    for (const canvas of root.querySelectorAll("canvas[data-index]")) {
      const hint = canvas.nextElementSibling;
      canvas.hidden = !v;
      hint.hidden = !!v;
      hint.textContent = t(v === null ? "noPreview" : "loading");
      if (!v) continue;
      const n = Number(canvas.dataset.index);
      canvas
        .getContext("2d")
        .drawImage(
          v,
          960 * (n % 3),
          540 * Math.floor(n / 3),
          960,
          540,
          0,
          0,
          960,
          540,
        );
    }
  }

  const label = (i, v) =>
    [
      () => "F2C" + v,
      () => modelName(v),
      () => t(v),
      () => (1 + v) * 200 + " ms",
      () => t(v),
      () => stamp(v),
    ][i]();
  function choose(i, title) {
    const current = at[i];
    return `<label><span>${t(title)}</span>
    <select id="cn-${keys[i]}" data-pick="${i}">${opts[i].map((v) => `<option value="${v}" ${v === current ? "selected" : ""}>${label(i, v)}</option>`).join("")}</select></label>`;
  }
  function scale(row) {
    const values = ["retained", "elsewhere", "unresolved", "missing"];
    return `<div class="cn-line" aria-hidden="true">${values.map((k) => (row[k] ? `<i class="cn-${k}" style="flex:${row[k]}"></i>` : "")).join("")}</div>
    <div class="cn-states">${values.map((k) => `<span><i class="cn-${k}"></i>${t(k)} <b data-field="${k}">${row[k]}</b></span>`).join("")}</div>`;
  }
  function fraction(x, y) {
    return y
      ? `<strong>${x}</strong> / ${y}<span>${((100 * x) / y).toFixed(1)}%</span>`
      : t("zero");
  }
  function change() {
    return `<div class="cn-loss cn-box">
     <div class="cn-head"><h2>${t("choose")}</h2><small>5 Hz　·　${t("omit")} ${at[3]}/4</small></div>
     <div class="cn-omit" role="group" aria-label="${t("choose")}">
       ${omitted.map((v) => `<button type="button" data-gap="${v}" id="cn-gap-${v}" aria-pressed="${at[3] === v}">${label(3, v)}</button>`).join("")}
     </div>
     <div class="cn-clock" role="group" aria-label="${t("one")}">
       ${[0, 1, 2, 3, 4, 5]
         .map((j) => {
           const pass = j === 5 || j < 5 - at[3];
           return `<div class="${pass ? "keep" : "leave"}"><small>${(j / 5).toFixed(1)} s</small>
             <i aria-hidden="true">${pass ? "●" : "×"}</i>
             <small>${t(j === 0 ? "begin" : j === 5 ? "end" : pass ? "kept" : "omitted")}</small>
           </div>`;
         })
         .join("")}
     </div>
     <p>${t("example")}</p>
    </div>`;
  }
  function totals() {
    const r = pairs();
    const rule = t("how" + r.policy[0].toUpperCase() + r.policy.slice(1));
    return `<div class="cn-box cn-counts">
     <div class="cn-head"><h2>${t(r.policy)}</h2><small>${t("all")}</small></div>
     <div class="cn-totals"><div><small>${t("main")}</small><div id="cn-all">${fraction(r.retained, r.reference)}</div></div>
      <div><small>${t("conditional")}</small><div id="cn-detected">${fraction(r.retained, r.paired)}</div></div></div>
     ${scale(r)}
     <small class="cn-held">${t("withheld")} <b id="cn-withheld">${r.withheld}</b></small>
     <small id="cn-limit" data-expired="${expired(r)}">${t("expires")} <b>${limitMS[r.policy]} ms</b> · ${t(expired(r) ? "pastLimit" : "notExpired")}</small>
     <p>${rule}</p>
    </div>`;
  }
  function matrix() {
    return `<div class="cn-box cn-matrix">
       <div class="cn-head"><h2>${t("matrix")}</h2><small>F2C${at[0]} · ${modelName(at[1])} · ${t(at[2])}</small></div>
       <p>${t("matrixNote")}</p>
       <table><thead><tr><th scope="col">${t("policy")}</th>
        ${omitted.map((k) => `<th scope="col">${label(3, k)}</th>`).join("")}</tr></thead>
       <tbody>${policies
         .map(
           (m) => `<tr><th scope="row">${t(m)}</th>
       ${omitted
         .map((k) => {
           const r = pairs(m, k);
           const pct = ((100 * r.retained) / r.reference).toFixed(3);
           return `<td><button type="button" data-rule="${m}" data-loss="${k}" data-expired="${expired(r)}" id="cn-bin-${m}-${k}" aria-label="${t(m)} · ${r.gapMS} ms · ${t("retained")} ${r.retained} / ${r.reference} · ${t(expired(r) ? "pastLimit" : "notExpired")}" aria-pressed="${k === at[3] && m === at[4]}">
          <span>${r.retained}</span><i style="width:${pct}%"></i></button></td>`;
         })
         .join("")}</tr>`,
         )
         .join("")}
       </tbody></table>
       <small class="cn-hatch">${t("hatch")}</small>
     </div>`;
  }

  function detail() {
    const r = pairs(),
      item = perSecond(r),
      second = at[5],
      cam = at[0];
    return `<div id="cn-frames" class="cn-box cn-focus">
    <div class="cn-head"><h2>${t("window")}</h2><b>F2C${cam} · ${t(at[4])} · ${r.gapMS} ms</b></div>
    <p>${t("windowNote")}</p>
    <div class="cn-pick" aria-label="${t("window")}" role="group">
    ${seconds
      .map(
        (
          s,
          i,
        ) => `<button id="cn-t-${s}" data-t="${s}" aria-label="${stamp(s)} · ${t("retained")} ${r.windows[i][2]} / ${r.windows[i][0]}" tabindex="${s === second ? 0 : -1}" aria-pressed="${s === second}">
     <small>${stamp(s).slice(-2)}</small><span>${r.windows[i][2]} / ${r.windows[i][0]}</span></button>`,
      )
      .join("")}
    </div>
    <div class="cn-stills">${[second, second + 1]
      .map(
        (sec, index) => `<figure>
        <figcaption><b>${stamp(sec)}</b> · ${t(index ? "end" : "begin")} · F2C${cam}</figcaption>
        <div class="cn-preview"><canvas width="960" height="540" data-index="${sec - 180}" aria-label="F2C${cam} · ${stamp(sec)}" hidden></canvas><div></div></div></figure>`,
      )
      .join("")}
    </div>
    ${scale(item)}
    <small class="cn-held">${t("withheld")} <b id="cn-part-held">${item.withheld}</b></small>
    <div class="cn-nav"><a id="cn-start" href="campus.html?lang=${tcode()}&amp;model=${at[1]}&amp;cut=0.35&amp;subset=small&amp;pair=${at[2] === "halves" ? "halves-squares" : "full-squares"}&amp;t=${second}">${t("opened")} →</a>
    <small><a href="https://zenodo.org/records/3697806">ToCaDa 2.0.0</a> · Thierry Malon et al. · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · ${t("credit")}</small></div></div>`;
  }

  function comparison() {
    return `<div class="cn-box cn-compare">
    <div class="cn-head"><h2>${t("contrast")}</h2><small>${label(3, at[3])} · ${label(0, at[0])}</small></div>
    <p>${t("compareNote")}</p>
    <table><thead><tr><th scope="col">${t("policy")}</th>${["retained", "elsewhere", "unresolved"].map((k) => `<th scope="col">${t(k === "unresolved" ? "noLink" : k)}</th>`).join("")}</tr></thead>
    <tbody>${policies
      .slice(2)
      .map((id) => {
        const row = pairs(id);
        return `<tr><th scope="row">${t(id)}</th>${["retained", "elsewhere", "unresolved"].map((key) => `<td data-key="${key}">${row[key]}</td>`).join("")}</tr>`;
      })
      .join("")}</tbody></table></div>`;
  }
  function say() {
    const r = pairs(),
      detail = perSecond(r);
    return `${label(0, at[0])} · ${t(r.policy)} · ${r.gapMS} ms · ${t("retained")} ${r.retained} / ${r.reference} · ${t("elsewhere")} ${r.elsewhere} · ${stamp(at[5])} · ${detail.retained} / ${detail.reference}`;
  }
  function nextStudy() {
    const u = url();
    u.pathname = u.pathname.replace(/continuity\.html$/, "tracker.html");
    u.searchParams.delete("policy");
    u.searchParams.set("method", "ByteTrackTracker");
    const l = {
      ko: "첫 장면을 두 번 분석하면 추적 결과가 달라질까요? 추적기 6종 비교",
      en: "What changes when six trackers see the first input twice?",
      ja: "最初の入力を繰り返すとどう変わるか。6通りの追跡を比較",
    }[tcode()];
    return `<a id="cn-tracker" href="${u.href}">${l} →</a>`;
  }
  function render(target, announce = false) {
    const title = t("title");
    const disclosure = $("reason")?.open;
    document.title = title + " · Aetherion Edge Vision";
    const intro = `<div class="cn-intro"><div class="cn-sub">${t("status")}</div><h1>${title}</h1>
      <p>${t("lead")}</p></div>`;
    if (!data) {
      root.innerHTML =
        intro +
        (failed
          ? `<p role="alert">${t("failure")}</p><button id="cn-retry">${t("retry")}</button>`
          : `<p role="status">${t("loading")}</p>`);
      return;
    }
    const previous = target
      ? $(target)?.getBoundingClientRect().top
      : undefined;
    if (announce) history.replaceState(history.state, "", url());
    root.innerHTML = `<div class="cn-study"><header>${intro}<div class="cn-top">
    <a id="cn-report" href="${report()}">${t("report")} ↗</a>
    <button id="cn-share">${t("copy")}</button>
    <button id="cn-export">${t("export")} · CSV</button></div></header>
    <div id="cn-msg" role="status"></div>
    <div class="cn-controls" role="group" aria-label="${t("selection")}">
    ${["view", "model", "layout", "policy"].map((k, i) => choose(i === 3 ? 4 : i, k)).join("")}
    <button id="cn-reset">${t("reset")} ↺</button></div>
    <div class="cn-panels">${change()}${totals()}</div>
    <div class="cn-panels cn-result">${matrix()}${comparison()}</div>
    </div>
    ${nextStudy()}
    ${detail()}
    <button id="cn-restore" hidden>${t("recheck")}</button>
    <details id="cn-reason" class="cn-box" ${disclosure ? "open" : ""}><summary>${t("reason")}</summary>
       <p>${t("context")}</p><p>${t("caution")}</p><p>${t("limits")}</p></details>
    <footer><p>${t("safety")}</p><div class="cn-nav"><a href="campus.html?lang=${tcode()}">← ${t("contextLink")}</a>
    <a href="${report()}">${t("report")} ↗</a>
    <a href="outputs/one-second.json">${t("raw")} · JSON</a></div></footer>`;
    draw();
    previews(at[0]);
    if (target && $(target)) {
      const destination = $(target);
      destination.focus({ preventScroll: true });
      if (
        Number.isFinite(previous) &&
        Math.abs(previous - destination.getBoundingClientRect().top) > 1
      ) {
        scrollBy({
          top: destination.getBoundingClientRect().top - previous,
          behavior: "instant",
        });
      }
      if (
        destination.getBoundingClientRect().bottom > innerHeight ||
        destination.getBoundingClientRect().top < 70
      )
        destination.scrollIntoView({ block: "center", behavior: "instant" });
    }
    if (announce) document.querySelector("#cn-spoken").textContent = say();
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    const key = b.id.slice(3);
    if (key === "share") return copy();
    if (key === "export") return csv();
    if (key === "retry") return load(true);
    if (key === "restore") {
      cache.delete(at[0]);
      render("t-" + at[5]);
      return;
    }
    if (key === "reset") at.splice(0, keys.length, ...initial);
    else if (b.dataset.t !== undefined) at[5] = Number(b.dataset.t);
    else if (b.dataset.gap !== undefined) at[3] = Number(b.dataset.gap);
    else if (b.dataset.rule) {
      at[4] = b.dataset.rule;
      at[3] = Number(b.dataset.loss);
    } else return;
    render(key, true);
    if (b.dataset.gap !== undefined)
      window.showResult?.(root.querySelector(".cn-totals"), $(key));
  });
  root.addEventListener("change", (e) => {
    const select = e.target.closest("select[data-pick]");
    if (!select) return;
    const i = Number(select.dataset.pick);
    const candidate = opts[i].find((v) => String(v) === select.value);
    if (candidate === undefined) return;
    at[i] = candidate;
    render(keys[i], true);
    window.showResult?.(root.querySelector(".cn-totals"), $(keys[i]));
  });
  root.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const button = e.target.closest("button");
    if (!button) return;
    const axis = { ArrowLeft: -1, ArrowRight: 1, Home: -99, End: 99 };
    const clamp = (x, max) => Math.min(max, Math.max(0, x));
    let next = null;
    if (button.dataset.t !== undefined && e.key in axis) {
      next = "t-" + (180 + clamp(at[5] - 180 + axis[e.key], 13));
    } else if (button.dataset.gap !== undefined && e.key in axis) {
      next = "gap-" + clamp(Number(button.dataset.gap) + axis[e.key], 4);
    } else if (button.dataset.rule) {
      if (!(e.key in axis) && !["ArrowUp", "ArrowDown"].includes(e.key)) return;
      const i =
        policies.indexOf(button.dataset.rule) +
        (e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0);
      const j = Number(button.dataset.loss) + (axis[e.key] ?? 0);
      next = "bin-" + policies[clamp(i, 4)] + "-" + clamp(j, 4);
    }
    if (next && $(next)) {
      e.preventDefault();
      $(next).click();
    }
  });
  async function load(retry = false) {
    failed = false;
    render();
    try {
      const buf = await read("outputs/one-second.json", hash);
      data = verify(JSON.parse(new TextDecoder().decode(buf)));
    } catch {
      failed = true;
    }
    render();
    if (retry) $(data ? "view" : "retry")?.focus({ preventScroll: true });
  }
  const speaker = document.createElement("div");
  speaker.id = "cn-spoken";
  speaker.setAttribute("role", "status");
  speaker.setAttribute("aria-atomic", "true");
  speaker.setAttribute("translate", "no");
  root.after(speaker);
  addEventListener("visionlanguage", () => {
    speaker.textContent = "";
    render();
  });
  load();
})();
