// A common crop for both panels. The public examples link by annotation,
// while local comparisons link only by spatial overlap with the selected box.
"use strict";
window.TilesPreview = ({ $, t, el, set, fmt, press, choose }) => {
  const H = TilesCore,
    P = TilesPaint,
    sides = ["A", "B"];
  const stamp = (time) =>
    [Math.floor(time / 60), Math.floor(time % 60)]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  let area = null,
    selectAt = null;
  const code = (entry) => sides[entry.side] + " " + (entry.index + 1);
  function clear() {
    area = selectAt = null;
    for (const c of document.querySelectorAll("#tWork canvas")) c.width = 1;
    $("Strip").replaceChildren();
    $("Description").replaceChildren();
    for (const k of [
      "Size",
      "Index",
      "Now",
      "Stamp",
      "TagA",
      "TagB",
      "Meta",
      "Mode",
      "MetricA",
      "MetricB",
      "PickTitle",
      "Prompt",
    ])
      set(k, "");
    for (const k of ["A", "B", "Wide"]) $(k).removeAttribute("aria-label");
    delete $("Boards").dataset.box;
  }
  function thumb(i, ref, local, entries, pair, pic) {
    const b = el("button", "", "t-thumb"),
      c = el("canvas");
    const id = local ? code(entries[i]) : "#" + (i + 1);
    const info = el("i");
    let label = local
      ? id
      : t("region", { n: i + 1, height: Math.round(ref[3] - ref[1]) });
    if (local) info.append(el("b", Math.round(ref[3] - ref[1]) + "px"));
    else
      for (let j = 0; j < 2; j++) {
        const yes = pair[j].assignment[i] >= 0;
        const chip = el("b", yes ? sides[j] : "–");
        if (yes) chip.dataset.found = sides[j];
        info.append(chip);
        label += " · " + sides[j] + " " + t(yes ? "matches" : "notMatched");
      }
    c.setAttribute("aria-hidden", "true");
    b.setAttribute("aria-label", label);
    b.append(c, el("span", id), info);
    P.thumbnail(c, pic, ref);
    b.onclick = () => choose(i);
    b.onkeydown = (e) => {
      const delta = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -1,
        ArrowDown: 1,
        Home: -i,
        End: area.refs.length - 1 - i,
      }[e.key];
      if (delta === undefined) return;
      e.preventDefault();
      const next = (i + delta + area.refs.length) % area.refs.length;
      choose(next);
      $("Strip").children[next]?.focus();
    };
    return b;
  }
  function localDetail(a, ref, entry, side) {
    const best = H.nearest(a.rows, ref),
      pos = entry.side === side ? entry.index : best.index;
    return {
      row: a.rows[pos],
      position: pos,
      selected: entry.side === side,
      overlap: entry.side === side ? 1 : best.overlap,
    };
  }
  function panel(x, side, method, local) {
    const key = sides[side],
      pos = x.position;
    const step = pos < 0 ? "" : t("rank", { n: pos + 1 });
    const label = local
      ? step || t("noBox")
      : t(
          x.matched
            ? "matches"
            : x.elsewhere
              ? "taken"
              : pos < 0
                ? "noBox"
                : "notMatched",
        );
    const metric =
      pos < 0
        ? ""
        : local
          ? (x.selected ? t("anchorBox") : "IoU " + x.overlap.toFixed(3)) +
            " · " +
            t("size", { n: Math.round(x.row[4] - x.row[2]) })
          : step + " · IoU " + x.overlap.toFixed(3);
    $("Tag" + key).dataset.hit = (local ? pos >= 0 : x.matched) ? "yes" : "no";
    set("Tag" + key, label);
    set("Metric" + key, metric);
    $(key).setAttribute(
      "aria-label",
      [key, t(method), label, metric].filter(Boolean).join(" · "),
    );
  }
  function draw() {
    if (!area || $("Work").hidden || !$("Wide").clientWidth) return;
    const { pic, refs, index, local, details } = area,
      ref = refs[index],
      show = $("Show").checked;
    const ratio = () =>
      Math.min(
        ...sides.map((k) => $(k).clientWidth / Math.max(1, $(k).clientHeight)),
      );
    const crop = ref
      ? H.focus(ref, pic.width, pic.height, ratio() || 1, $("Zoom").value / 100)
      : null;
    selectAt = P.overview(
      $("Wide"),
      pic,
      refs,
      index,
      crop,
      $("Grid").getAttribute("aria-pressed") === "true",
      show,
    );
    if (!ref) return;
    for (let j = 0; j < 2; j++)
      P.detail(
        $(sides[j]),
        pic,
        crop,
        details[j].row,
        local ? null : ref,
        show,
        j,
      );
  }
  function select(index) {
    if (!area?.refs.length) return;
    const { refs, local, entries, pair, cut } = area;
    index = (index + refs.length) % refs.length;
    const ref = refs[index],
      entry = entries[index];
    const details = pair.map((a, j) =>
      local ? localDetail(a, ref, entry, j) : H.detail(a, ref, index, cut),
    );
    area.index = index;
    area.details = details;
    $("Boards").dataset.box = index + 1;
    set("Index", index + 1 + " / " + refs.length);
    for (const [i, b] of Array.from($("Strip").children).entries())
      press(b, i === index);
    details.forEach((x, j) => panel(x, j, pair[j].method, local));
    const [A, B] = details;
    let explanation = local
      ? t("localExplain")
      : A.matched !== B.matched
        ? t("matchedOne", { method: t(pair[A.matched ? 0 : 1].method) })
        : t(A.matched ? "matchedBoth" : "matchedNeither");
    if (A.elsewhere || B.elsewhere) explanation += " " + t("elsewhere");
    const region = local
      ? code(entry)
      : t("region", { n: index + 1, height: Math.round(ref[3] - ref[1]) });
    set("Now", region);
    $("Description").replaceChildren(
      el("strong", region),
      el("span", explanation),
    );
    $("Wide").setAttribute("aria-label", region + " · " + t("roi"));
    draw();
  }
  function render({
    s,
    pic,
    direct,
    boxes,
    reference,
    frame,
    time,
    selected,
    engine,
  }) {
    const local = s.view === "local",
      truth = local ? [] : frame.boxes;
    const assess = (rows) =>
      [s.left, s.right].map((k) => H.assess(truth, rows, k, s.cap, s.cut));
    const pair = boxes ? assess(boxes) : [],
      entries = local && pair.length ? H.localTargets(...pair) : [];
    const refs = local ? entries.map((e) => e.box) : truth;
    const counts = direct
      ? direct.counts
      : local
        ? null
        : frame.proposals[s.model];
    const choices = refs.length > 0;
    const when = local
      ? time === null
        ? ""
        : " · " + time.toFixed(3) + " s"
      : " · " + stamp(frame.second);
    set("Stamp", (local ? t("localName") : s.cam) + when);
    set("Size", pic.width + " × " + pic.height);
    set(
      "Mode",
      direct ? t("browser", { engine }) : t(local ? "getReady" : "recorded"),
    );
    $("Mode").dataset.live = direct ? "yes" : "no";
    set(
      "Prompt",
      t(
        !local
          ? s.cam + "Hint"
          : !boxes
            ? "localFirst"
            : choices
              ? "localHint"
              : "localEmpty",
      ),
    );
    const tallies = pair.map((a) =>
      local
        ? t("out", { n: a.rows.length })
        : t("tally", { n: a.count, d: truth.length }),
    );
    set(
      "Meta",
      counts
        ? t("rankCompare", { a: tallies[0], b: tallies[1] })
        : t("pending"),
    );
    $("Views").hidden = $("LegendRef").hidden = $("CutLabel").hidden = local;
    $("Boards").classList.toggle("t-single", !choices);
    $("Pair").hidden = $("Selections").hidden = $("Tools").hidden = !choices;
    $("NoBoxes").hidden =
      !boxes || choices || (s.left === "nms" && s.right === "F2");
    $("Mini").hidden = !choices;
    $("Strip").classList.toggle("t-candidates", local);
    $("LowScores").hidden = !local || !direct;
    $("Strip").replaceChildren(
      ...refs.map((ref, i) => thumb(i, ref, local, entries, pair, pic)),
    );
    $("Wide").setAttribute("aria-label", t("wholeFrame"));
    set("PickTitle", t(local ? "chooseLocal" : "chooseRef"));
    const index = choices ? Math.min(selected, refs.length - 1) : 0;
    area = { pic, refs, entries, local, pair, index, cut: s.cut };
    if (choices) select(index);
    else {
      delete $("Boards").dataset.box;
      $("Description").replaceChildren();
      for (const k of sides) $(k).width = 1;
      draw();
    }
    const changes =
      direct && !local
        ? assess(reference).reduce(
            (sum, x, j) =>
              sum +
              x.assignment.filter(
                (a, i) => a >= 0 !== pair[j].assignment[i] >= 0,
              ).length,
            0,
          )
        : 0;
    return { index, changes };
  }
  $("BackResult").onclick = () => {
    $("Example").focus({ preventScroll: true });
    $("Example").scrollIntoView({ block: "start" });
  };
  $("Wide").onclick = (e) => {
    if (!selectAt) return;
    const { left, top } = $("Wide").getBoundingClientRect(),
      i = selectAt(e.clientX - left, e.clientY - top);
    if (i >= 0) choose(i);
  };
  $("StepBack").onclick = $("Prev").onclick = () => choose(area.index - 1);
  $("StepOn").onclick = $("Next").onclick = () => choose(area.index + 1);
  $("Zoom").oninput = $("Show").onchange = draw;
  $("Reset").onclick = () => {
    $("Zoom").value = "100";
    draw();
  };
  $("Grid").onclick = () => {
    press($("Grid"), $("Grid").getAttribute("aria-pressed") !== "true");
    draw();
  };
  return { select, render, draw, clear, length: () => area?.refs.length || 0 };
};
