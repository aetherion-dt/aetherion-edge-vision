// Read only the registered count tables and saved evidence. No detector here.
"use strict";
window.TilesStudy = ({ $, t, set, el, press, fmt, update }) => {
  const H = TilesCore,
    P = TilesPaint;
  const old = { oc: "OC-SORT", arc: "ARC-SORT" };
  const diff = (r) => r.F2 - r.nms;
  const tone = (x) => (x < 0 ? "a" : x > 0 ? "b" : "");
  const signed = (x) => (x < 0 ? "−" + fmt(-x) : x > 0 ? "+" + fmt(x) : "0");
  function stat(label, n, style = "") {
    const box = el("div", "", "t-stat");
    box.dataset.tone = style;
    box.append(el("span", t(label)), el("strong", fmt(n)));
    return box;
  }
  function bar(value, den, style, center = false) {
    const track = el("div", "", "t-track");
    track.setAttribute("aria-hidden", "true");
    const fill = el("i"),
      w = den ? (Math.abs(value) / den) * (center ? 50 : 100) : 0;
    fill.style.width = w + "%";
    track.dataset.tone = style;
    if (center) fill.style.left = 50 - (value < 0 ? w : 0) + "%";
    track.append(fill);
    return track;
  }
  function line(label, n, d, style, note = "") {
    const row = el("div", "", "t-rankRow"),
      end = el("span", fmt(n));
    if (note) end.append(el("small", note));
    row.append(el("b", label), bar(n, d, style), end);
    return row;
  }
  function table(columns, rows, name) {
    const area = el("div", "", "t-reportTable"),
      grid = el("table");
    area.tabIndex = 0;
    area.setAttribute("role", "region");
    area.setAttribute("aria-label", name);
    grid.setAttribute("aria-label", name);
    const head = grid.createTHead().insertRow(),
      body = grid.createTBody();
    for (const h of columns) {
      const col = el("th", h);
      col.scope = "col";
      head.append(col);
    }
    for (const [label, ...entries] of rows) {
      const row = body.insertRow(),
        h = el("th", label);
      h.scope = "row";
      row.append(h);
      for (const n of entries) {
        const cell = row.insertCell();
        if (typeof n === "string") cell.textContent = n;
        else if (typeof n === "number") cell.textContent = fmt(n);
        else {
          cell.textContent = signed(n.delta);
          cell.dataset.tone = tone(n.delta);
        }
      }
    }
    area.append(grid);
    return area;
  }
  function choose(container, items, render, field) {
    // Keep pressed buttons in place while the bars move.
    if (container.children.length !== items.length)
      container.replaceChildren(...items.map(() => el("button")));
    items.forEach((x, i) => {
      const b = container.children[i];
      b.dataset[field] = x;
      render(b, x, i);
    });
  }
  function study(data, s) {
    const c = H.count(data, s),
      n = diff(c),
      frames = H.list(s).length * 300;
    set(
      "Headline",
      t(n > 0 ? "more" : n < 0 ? "less" : "sameHits", { n: fmt(Math.abs(n)) }),
    );
    $("Changes").replaceChildren(
      stat("gained", c.F2Gain, "b"),
      stat("lostRef", c.F2Loss, "a"),
      stat("common", c.F2 - c.F2Gain, "c"),
      stat("neither", c.ref - c.nms - c.F2Gain),
    );
    set("Eligible", t("allLabelCount", { n: fmt(c.ref), frames: fmt(frames) }));
    $("HitChart").replaceChildren(
      ...H.methods.map((k) =>
        line(
          t(k),
          c[k],
          c.ref,
          { nms: "a", F2: "b", F3: "c" }[k] || "",
          t("out", { n: fmt(c[k + "Out"]) }),
        ),
      ),
    );
    const changes = H.limits.map((cap) => diff(H.count(data, { ...s, cap })));
    choose(
      $("Swap"),
      H.limits,
      (b, limit, i) => {
        const value = changes[i],
          number = el("b", signed(value));
        number.dataset.tone = tone(value);
        b.replaceChildren(
          el("span", t("limitN", { n: limit })),
          bar(value, Math.max(...changes.map(Math.abs)), tone(value), true),
          number,
        );
        b.onclick = () => update({ cap: limit });
        press(b, limit === s.cap);
      },
      "budget",
    );
    set(
      "Sensitivity",
      t(
        Math.min(...changes) < 0 && Math.max(...changes) > 0
          ? "swing"
          : "steady",
      ),
    );
    choose(
      $("Cameras"),
      H.cameras,
      (b, cam) => {
        const r = H.count(data, { ...s, site: cam }),
          v = diff(r),
          badge = el("b", signed(v)),
          row = el("div", "", "t-bar");
        row.append(el("strong", t(cam)), badge);
        badge.dataset.tone = tone(v);
        b.replaceChildren(
          row,
          el(
            "small",
            cam + " · " + t("allLabelCount", { n: fmt(r.ref), frames: 300 }),
          ),
          el("span", "NMS " + fmt(r.nms) + " → F2 " + fmt(r.F2)),
        );
        press(b, s.site === cam);
        b.onclick = () => update({ site: s.site === cam ? "all" : cam });
      },
      "site",
    );
    const group = (k, label) => {
      const r = H.count(data, s, k);
      return [
        label,
        r.ref,
        r.whole,
        r.tiles,
        r.nms,
        r.F2,
        r.F3,
        { delta: diff(r) },
      ];
    };
    const cols = [
      t("labels"),
      t("whole"),
      t("tiles"),
      "NMS",
      "F2",
      "F3",
      "F2 − NMS",
    ];
    $("Split").replaceChildren(
      table(
        [t("height"), ...cols],
        ["small", "mid", "high", "key", "edge", "inside"].map((k) =>
          group(k, t(k)),
        ),
        t("subsets"),
      ),
      table(
        [t("time"), ...cols],
        Array.from({ length: 10 }, (_, i) =>
          group("b" + i, t("seconds", { a: 30 * i, b: 30 * (i + 1) })),
        ),
        t("time"),
      ),
    );
  }
  function motion(data, s) {
    const { series, opportunities: n, eligible: d } = H.motion(data, s);
    $("Sequence").replaceChildren(
      ...H.schedule(s.rate).map((k, i) => {
        const tick = el("div"),
          key = { 0: "history", 3: "start", 6: "end" }[i];
        tick.dataset.tick = k;
        tick.append(el("i"));
        if (key || k !== "image") tick.append(el("span", t(key || k)));
        return tick;
      }),
    );
    set("Explanation", t(s.rate + "Help"));
    set("LinkTitle", t("opportunities", { n: fmt(d), d: fmt(n) }));
    $("Chances").replaceChildren(
      stat("pairCount", n, "c"),
      stat("chance", d, "b"),
      stat("miss", n - d, "a"),
    );
    set("PairTotal", t("linksAllowed", { n: fmt(d), d: fmt(n) }));
    const names = H.trackers.map((k) => old[k] || t(k));
    $("Links").replaceChildren(
      ...H.trackers.map((k, i) =>
        line(
          names[i],
          series[k].same,
          d,
          ["a", "c", "b"][i],
          t("other") + " " + fmt(series[k].other),
        ),
      ),
    );
    $("Outcomes").replaceChildren(
      table(
        [t("conditions"), ...names],
        H.labels.map((k) => [t(k), ...H.trackers.map((tr) => series[tr][k])]),
        t("outcomes"),
      ),
    );
  }
  function equation(title, num, formula, style) {
    const row = el("div");
    row.dataset.tone = style;
    row.append(el("span", title));
    if (formula) row.append(el("code", formula));
    row.append(
      el(
        "output",
        num === null ? t("zeroPeak") : num.toFixed(num >= 1 ? 2 : 6),
      ),
    );
    return row;
  }
  function synthetic() {
    const n = Number($("Square").value),
      a = n / 2,
      witness = {};
    set("Side", n.toFixed(2) + " px");
    TileFusion.rank(
      1920,
      1080,
      [[], [[0.7, 441 - a, 310 - a, 441 + a, 310 + a]], [], [], []],
      witness,
    );
    if (!witness.F3.length) {
      set("Synthetic", t("noPeak"));
      return;
    }
    const m = TileBounds.scores(witness.F3[0]);
    $("Synthetic").replaceChildren(
      ...TileBounds.methods.map((k, i) =>
        equation(t(k), m[k], "", ["a", "b", "c", ""][i]),
      ),
    );
  }
  function drawScore(clusters, s, pic) {
    const ex = H.scoreCase(clusters, s.condition);
    P.callout($("Prior"), pic, ex.original.row, 0);
    P.callout($("New"), pic, ex.first.row, 1);
  }
  function score(clusters, s, pic) {
    const ex = H.scoreCase(clusters, s.condition),
      original = ex.original;
    set("Top", ex.score.toFixed(5));
    set(
      "OldScore",
      ex.order ? t("now", { n: ex.order, d: ex.kept }) : t("zeroPeak"),
    );
    set("NewScore", t("origin", { n: ex.lead + 1 }));
    const left = original.numerator.toFixed(8) + " ÷ ";
    const den =
      s.condition === "floor"
        ? "1.000001"
        : (original.support + 0.000001).toFixed(8);
    $("Equation").replaceChildren(
      equation(t("eqLeft"), original.row[0], left + "0.000001", "a"),
      equation(t("eqRight"), ex.after, ex.order ? left + den : "", "b"),
    );
    const reason = t(s.condition + "Reason");
    set("Move", ex.order ? t("moved", { n: ex.order, reason }) : reason);
    synthetic();
    drawScore(clusters, s, pic);
  }
  $("Square").oninput = synthetic;
  return { study, motion, score, drawScore, table };
};
