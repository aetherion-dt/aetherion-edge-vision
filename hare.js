(() => {
  "use strict";
  const H = HareCounts,
    $ = (s) => document.getElementById("h" + s);
  const lang = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const text = (...values) => values[["en", "ko", "ja"].indexOf(lang())];
  const t = (key) => text(...HareText[key]);
  const read = (key, choices, def = choices[0]) => {
    const v = new URL(location.href).searchParams.get(key);
    return choices.includes(v) ? v : def;
  };
  const defaults = {
    cohort: "all",
    model: "fall",
    input: "intact",
    step: "1",
    activity: "daily",
  };
  const state = {
    cohort: read("cohort", H.cohorts),
    model: read("model", H.models),
    input: read("input", H.variants),
    step: read("step", ["1", "2"]),
    activity: read("activity", ["daily", ...H.activity]),
  };
  let selected = Number(
    read(
      "cell",
      Array.from({ length: 9 }, (_, i) => String(i)),
      "-1",
    ),
  );
  let data,
    failed = false,
    syncTimer,
    copyTimer,
    exportUrl;
  const current = () =>
    data.panels.find(
      ({ model, input, step }) =>
        model === state.model && input === state.input && step === +state.step,
    ).groups[state.cohort];
  const nfmt = (n) => n.toLocaleString(lang());
  const units = (n) =>
    text(
      nfmt(n) + (n === 1 ? " clip" : " clips"),
      nfmt(n) + "편",
      nfmt(n) + "本",
    );
  const dec = (v) => (100 * v).toFixed(1);
  const pct = (v) => (v === null ? "—" : dec(v) + "%");
  const delta = (v) =>
    (v > 0 ? "+" : "") + dec(v) + text(" pp", "%p", " ポイント");
  const ratio = (n, d) => (d ? nfmt(n) + " / " + nfmt(d) : t("none"));
  const linkLocale = (prefix) => prefix + "?lang=" + lang();
  const version = (name) => name + (lang() === "en" ? "" : "." + lang());
  const target = (id, opts, choice, print = t) => {
    const select = $(id);
    select.replaceChildren(...opts.map((key) => new Option(print(key), key)));
    select.value = choice;
  };
  function address() {
    const u = new URL("fall-transfer.html", location.href);
    u.searchParams.set("lang", lang());
    for (const [key, value] of Object.entries(state))
      if (value !== defaults[key]) u.searchParams.set(key, value);
    if (selected >= 0) u.searchParams.set("cell", String(selected));
    if (
      ["#hTransitions", "#hControls", "#hRecord", "#hLayers"].includes(
        location.hash,
      )
    )
      u.hash = location.hash;
    return u;
  }
  function sync() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      const to = address();
      if (to.href === location.href) return;
      try {
        history.replaceState(history.state, "", to.href);
      } catch (e) {
        if (e.name !== "SecurityError") throw e;
      }
    }, 115);
  }
  const matrixCols = ["flag", "clear", "hold"];
  const statusName = (i) => t(matrixCols[i]);
  function lines(values, side) {
    const which = side ? "temporal" : "instant";
    return `<div class="hRail"><b>${t(which)}</b>${H.states.map((k, i) => `<div class="hNode hn${i} ${(side ? selected % 3 : Math.floor(selected / 3)) === i ? "hLit" : ""}"><strong>${values[i]}</strong><span>${t(k)}</span></div>`).join("")}</div>`;
  }
  // All paths in the two columns use the same pixels-per-clip scale.
  function ribbons(cells, from, to) {
    const scale = 72 / Math.max(...from, ...to, 1);
    const axis = (totals) =>
      totals.map((n, i) => 50 + 100 * i - (n * scale) / 2);
    const a = axis(from),
      b = axis(to),
      bands = [];
    for (let j = 0; j < 9; j++) {
      const source = Math.floor(j / 3),
        end = j % 3,
        weight = cells[j] * scale;
      if (weight === 0) continue;
      const x = a[source],
        y = b[end];
      const path = `M0 ${x} C108 ${x} 132 ${y} 240 ${y} v${weight} C132 ${y + weight} 108 ${x + weight} 0 ${x + weight}Z`;
      a[source] += weight;
      b[end] += weight;
      const gradient = `<linearGradient id="htG${j}"><stop class="hn${source}" stop-color="currentColor"/><stop offset="1" class="hn${end}" stop-color="currentColor"/></linearGradient>`;
      const focus = j === selected;
      bands.push({
        focus,
        src: `<defs>${gradient}</defs><path data-route="${j}" d="${path}" fill="url(#htG${j})" opacity="${focus ? 0.96 : 0.36}" ${focus ? 'stroke="var(--h-fg)" stroke-width="1.2" vector-effect="non-scaling-stroke"' : ""}/>`,
      });
    }
    bands.sort((l, r) => Number(l.focus) - Number(r.focus));
    return `<svg viewBox="0 0 240 300" width="100%" height="100%" preserveAspectRatio="none" focusable="false">${bands.map((b) => b.src).join("")}</svg>`;
  }
  function quick() {
    const block = current();
    const a = H.score(block, "instant"),
      b = H.score(block, "temporal");
    const pos = a.tp + a.fn + a.holdPos,
      neg = a.fp + a.tn + a.holdNeg;
    const views = [
      [
        "daily",
        text("Daily false flags", "일상 오탐", "日常の誤検出"),
        a.fp,
        b.fp,
        neg,
      ],
      [
        "Fall",
        text("Falls flagged", "낙상 검출", "転倒の検出"),
        a.tp,
        b.tp,
        pos,
      ],
      [
        "hold",
        text("Undecided", "판정 보류", "判定保留"),
        a.holdPos + a.holdNeg,
        b.holdPos + b.holdNeg,
        pos + neg,
      ],
    ];
    const markup = views
      .map(([key, title, left, right, total]) => {
        const hint = key === "hold" ? t("compare") : t(key);
        return `<button type="button" data-show="${key}" aria-label="${title} · ${t("instant")} ${left}, ${t("temporal")} ${right} / ${units(total)} · ${hint}">
         <span>${title}<small>${units(total)}</small></span><strong>${left} <i>→</i> ${right}</strong></button>`;
      })
      .join("");
    if (quick.previous !== markup) {
      $("Quick").innerHTML = markup;
      quick.previous = markup;
    }
    for (const b of $("Quick").querySelectorAll("button")) {
      if (b.dataset.show !== "hold")
        b.setAttribute(
          "aria-pressed",
          String(state.activity === b.dataset.show),
        );
    }
  }
  $("Quick").addEventListener("click", (event) => {
    const pick = event.target.closest("button[data-show]");
    if (!pick || !data) return;
    const activity = pick.dataset.show;
    if (activity === "hold") {
      const el = $("Record");
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "start" });
      return;
    }
    state.activity = activity;
    selected = -1;
    $("Activity").value = activity;
    overview();
    sync();
    $("Activity").focus({ preventScroll: true });
    $("Quick").scrollIntoView({ block: "start" });
  });
  function overview() {
    quick();
    const block = current(),
      act = state.activity;
    const from = H.outcomes(block, "instant", act),
      to = H.outcomes(block, "temporal", act);
    const cells = H.paired(block, act),
      total = H.sum(cells);
    if (selected < 0) {
      const changed = cells.map((n, j) => (j % 4 === 0 ? 0 : n));
      const choices = Math.max(...changed) ? changed : cells;
      selected = choices.indexOf(Math.max(...choices));
    }
    $("Flow").innerHTML =
      lines(from, false) + ribbons(cells, from, to) + lines(to, true);
    $("N").textContent = t(act) + " · " + units(total);
    const src = Math.floor(selected / 3),
      end = selected % 3;
    const pick = cells[selected],
      label = statusName(src) + " → " + statusName(end);
    const sentence = text(
      from[src]
        ? `${pick} of ${units(from[src])} in the “${statusName(src)}” row (${pct(pick / from[src])}).`
        : "No clip was in this starting group.",
      from[src]
        ? `순간 자세 판정이 ‘${statusName(src)}’인 ${units(from[src])} 중 ${units(pick)}(${pct(pick / from[src])})입니다.`
        : "이 행에 해당하는 영상이 없습니다.",
      from[src]
        ? `姿勢のみで「${statusName(src)}」だった${units(from[src])}のうち${units(pick)}（${pct(pick / from[src])}）です。`
        : "該当する映像はありません。",
    );
    $("Sentence").innerHTML =
      `<strong>${label}</strong><span>${sentence}</span>`;
    $("How").textContent = t("paths");
    const buttons = Array.from($("Grid").querySelectorAll("button"));
    const focus = buttons.indexOf(document.activeElement);
    $("Grid").innerHTML =
      `<table><thead><tr><th scope="col">${t("short")}</th>${H.states.map((word, j) => `<th class="hn${j}" scope="col">${t(word)}</th>`).join("")}</tr></thead>
 <tbody>${H.states
   .map(
     (s, r) =>
       `<tr><th scope="row" class="hn${r}">${t(s)}</th>${H.states
         .map((q, c) => {
           const i = r * 3 + c,
             value = cells[i];
           return `<td><button type="button" aria-pressed="${i === selected}" data-route="${i}" aria-label="${t("instant")} · ${t(s)} → ${t("temporal")} · ${t(q)} · ${units(value)}" style="--cap:${value / Math.max(...cells)}"><b>${value}</b><span>${pct(value / total)}</span></button></td>`;
         })
         .join("")}</tr>`,
   )
   .join("")}</tbody></table>`;
    if (focus >= 0)
      $("Grid")
        .querySelectorAll("button")
        [focus].focus({ preventScroll: true });
    $("Legend").textContent =
      text(
        "Percentages use all " + total + " clips in this table. ",
        "표의 비율은 " + units(total) + " 전체를 기준으로 합니다. ",
        "表の割合は全" + units(total) + "を分母にしています。",
      ) + t("legend");
  }
  function bar(key, n, d, i, showCount = true) {
    const value = d ? n / d : null;
    return `<div class="hMetric hn${i}"><span>${t(key)}</span><b>${showCount ? ratio(n, d) : ""}</b><em>${pct(value)}</em><i><i style="width:${(value || 0) * 100}%"></i></i></div>`;
  }
  function measures() {
    const block = current();
    const n = H.sum(H.paired(block, "Fall")),
      k = H.sum(H.paired(block, "daily"));
    $("Size").textContent = t(state.cohort);
    $("Methods").innerHTML = H.methods
      .map((name, i) => {
        const r = H.score(block, name);
        return `<article><h3>${t(name)}<small>${["1", "TCN", "ALL"][i]}</small></h3>
    ${bar("recall", r.tp, n, 0)}${bar("falseFlagRate", r.fp, k, 3)}${bar("holdRate", r.holdPos + r.holdNeg, n + k, 2)}${bar("precision", r.tp, r.tp + r.fp, 1)}
    </article>`;
      })
      .join("");
    $("Definition").textContent = t("definition");
    $("Coverage").innerHTML = H.variants
      .map((name, i) => {
        const { ticks, usable, absent, multiple } = data.panels.find(
          (x) =>
            x.model === state.model &&
            x.step === +state.step &&
            x.input === name,
        ).groups[state.cohort].inputs;
        const detail = (k, v) =>
          `<div><dt>${t(k)}</dt><dd>${nfmt(v)}</dd></div>`;
        return `<article class="${name === state.input ? "hMatch" : ""}"><h3>${t(name)}</h3>
   ${bar("usable", usable, ticks, 0)}
   <dl>${detail("absent", absent)}${detail("multiple", multiple)}${detail("insufficient", ticks - absent - multiple - usable)}</dl>
   </article>`;
      })
      .join("");
    $("Missing").textContent = t("availability");
  }
  function reference() {
    const all = data.panels[0].groups.all.difference;
    $("Bound").innerHTML = ["recall", "falseFlagRate", "holdRate"]
      .map((k) => {
        const [lo, hi] = data.leaveOneOut[k];
        return `<article><h3>${t(k)}</h3><dl><div><dt>${t("overall")}</dt><dd>${delta(all[k])}</dd></div>
  <div><dt>${t("range")}</dt><dd>${delta(lo)} … ${delta(hi)}</dd></div></dl></article>`;
      })
      .join("");
    $("Cite").innerHTML = `<p>${t("credit")}</p>
 <p>R. Rabbi, F. M. Siraj, U. M. Chaman, A. Noor, Z. Ahmed &amp; A. N. Zereen (2026). <a href="https://doi.org/10.5281/zenodo.24432867">HARE · An Indoor CCTV Video Dataset for Fall Detection under Bright and Dark Lighting Sessions</a>. <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
 <p>${text("Fixed rule weights trained on 48 clips from", "판정 모델을 학습한 별도 자료 48편", "判定モデルの学習には別の48本を使用")} · <a href="https://zenodo.org/records/12921216">Alam et al. · GMDCSA-24 v2.0</a> · CC BY 4.0.</p>`;
  }
  function controls() {
    if (
      state.cohort === "complete" &&
      !["daily", "Fall"].includes(state.activity)
    )
      state.activity = "daily";
    target("Group", H.cohorts, state.cohort);
    target("Model", H.models, state.model, (key) =>
      key === "fall" ? "YOLO11n-pose" : "YOLO26n-pose",
    );
    target("Step", ["1", "2"], state.step, (key) => 5 / +key + "\u00a0Hz");
    target("Input", H.variants, state.input);
    target(
      "Activity",
      state.cohort === "complete"
        ? ["daily", "Fall"]
        : ["daily", ...H.activity],
      state.activity,
    );
    $("Read").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/" +
      version("fall-transfer") +
      ".md";
  }
  function compact() {
    const open = $("Toggle").getAttribute("aria-expanded") === "true";
    $("FilterText").textContent = open
      ? text("Hide settings", "설정 접기", "設定を閉じる")
      : text("Change conditions", "조건 바꾸기", "条件を変える");
    $("Settings").textContent = ["Group", "Model", "Input", "Step"]
      .map((id) => $(id).selectedOptions[0].textContent)
      .join(" · ");
  }
  $("Toggle").onclick = () => {
    $("Toggle").setAttribute(
      "aria-expanded",
      String($("Toggle").getAttribute("aria-expanded") !== "true"),
    );
    compact();
  };
  function render() {
    document
      .querySelectorAll("#ht [data-h]")
      .forEach((el) => (el.textContent = t(el.dataset.h)));
    document.title = t("title") + " · Aetherion Edge Vision";
    $("ToReview").href = linkLocale("fall-review.html");
    $("Explore").href = linkLocale("explore.html");
    $("Alert").textContent = t(failed ? "error" : "loading");
    $("Alert").hidden = !!data;
    $("Loaded").hidden = $("Copy").hidden = !data;
    if (!data) return;
    controls();
    compact();
    overview();
    measures();
    reference();
    sync();
  }
  function choose(route) {
    if (!data || !Number.isInteger(route) || route < 0 || route > 8) return;
    selected = route;
    overview();
    sync();
  }
  for (const who of ["Flow", "Grid"]) {
    $(who).addEventListener("click", (e) => {
      const touch = e.target.closest("[data-route]");
      if (touch) {
        const route = Number(touch.dataset.route);
        choose(route);
        if (who === "Grid")
          $("Grid")
            .querySelectorAll("button")
            [route].focus({ preventScroll: true });
      }
    });
  }
  $("Grid").addEventListener("keydown", (e) => {
    const pick = e.target.closest("[data-route]");
    const dir = { ArrowUp: -3, ArrowDown: 3, ArrowLeft: -1, ArrowRight: 1 }[
      e.key
    ];
    if (!pick || !dir) return;
    e.preventDefault();
    const at = (Number(pick.dataset.route) + dir + 9) % 9;
    $("Grid").querySelectorAll("button")[at].focus({ preventScroll: true });
    choose(at);
  });
  for (const [id, key] of Object.entries({
    Group: "cohort",
    Model: "model",
    Input: "input",
    Step: "step",
    Activity: "activity",
  })) {
    $(id).onchange = () => {
      state[key] = $(id).value;
      selected = -1;
      if (key === "cohort") controls();
      compact();
      overview();
      if (key !== "activity") measures();
      sync();
    };
  }
  $("Reset").onclick = () => {
    Object.assign(state, defaults);
    selected = -1;
    render();
  };
  $("Copy").onclick = async () => {
    const link = address().href;
    try {
      await navigator.clipboard.writeText(link);
      $("Copy").textContent = t("copied");
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => ($("Copy").textContent = t("share")), 1900);
    } catch {
      const box = document.createElement("input");
      box.readOnly = true;
      box.value = link;
      box.setAttribute("aria-label", t("share"));
      box.addEventListener("blur", () => box.remove(), { once: true });
      $("Copy").after(box);
      box.focus();
      box.select();
    }
  };
  addEventListener("visionlanguage", render);
  render();
  (async () => {
    try {
      const response = await fetch("outputs/hare-results.json", {
        credentials: "omit",
      });
      if (!response.ok) throw Error("study unavailable");
      const bytes = await response.arrayBuffer();
      if (!globalThis.crypto?.subtle)
        throw Error("Requires HTTPS or localhost");
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(new Uint8Array(hash), (v) =>
        v.toString(16).padStart(2, "0"),
      ).join("");
      if (
        hex !==
        "6d20d8da82ec7818d7a1fd80d4fb6bced99c266a4fd65c26ad963bdb11e77740"
      )
        throw Error("unexpected study digest");
      data = H.validate(JSON.parse(new TextDecoder().decode(bytes)));
      exportUrl = URL.createObjectURL(
        new Blob([H.csv(data)], { type: "text/csv;charset=utf-8" }),
      );
      $("Download").href = exportUrl;
    } catch {
      data = null;
      failed = true;
    }
    render();
    // The browser may have resolved the fragment while the study was still hidden.
    // Restore it once after hydration, leaving manual and history scrolls untouched.
    const fragment = data && address().hash;
    if (fragment)
      requestAnimationFrame(() => {
        if (location.hash === fragment && window.scrollY < 1)
          document
            .getElementById(fragment.slice(1))
            ?.scrollIntoView({ block: "start", behavior: "instant" });
      });
  })();
})();
