// Only the fixed, aggregate CPU report is used here. Live frames and their
// timings are never appended to, or compared against, the study population.
window.FocusChart = (() => {
  "use strict";
  const id = (s) => document.getElementById(s);
  const percent = (p) => (p === null ? "—" : (100 * p).toFixed(1) + "%");
  const line = (name, number) =>
    `<div><dt>${name}</dt><dd>${number}</dd></div>`;
  const views = ["full", "squares", "wide", "focus"];
  function show(t, report) {
    const set = id("flStudySet").value,
      key = id("flStudyModel").value;
    const group = report.results[set],
      models = group.models[key];
    const field = ["site", "sensitivity"].includes(set);
    const select = id("flStudyClass");
    if (field && !select.disabled) {
      select.dataset.before = select.value;
      select.add(new Option(t("tSignal"), "small"));
      select.value = "small";
      select.disabled = true;
    } else if (!field && select.disabled) {
      select.disabled = false;
      select.remove(2);
      select.value = select.dataset.before || "noHelmet";
    }
    if (field) select.options[2].text = t("tSignal");
    const cls = select.value,
      baseline = models.full[cls],
      detail = models.focus[cls];
    const metric = field ? t("signals") : t("matched");
    const denominator = field ? baseline.matched : baseline.targets;
    const chart = views
      .map((view) => {
        const a = models[view],
          r = a[cls],
          n = field ? r.matched - r.abstained : r.matched;
        return `<div class="fl-bar-line ${view === "focus" ? "fl-highlight" : ""}">
 <span class="fl-which">${t(view)}</span>
 <div class="fl-bar-track"><div style="width:${denominator ? (100 * n) / denominator : 0}%"></div></div>
 <b aria-label="${metric} ${n} / ${denominator}">${n} <small>/ ${denominator}</small></b>
 <span><small>${t(field ? "abstained" : "extra")}</small>${field ? r.abstained : r.extra}</span>
 <span><small>${t(field ? "missed" : "abstained")}</small>${field ? r.missed : a.abstained}</span>
 <span><small>${t("timing")}</small>${a.time.medianMS.toFixed(1)} <i>·</i> ${a.time.p95MS.toFixed(1)}</span>
 </div>`;
      })
      .join("");
    const first = field
      ? t(
          "siteCaption",
          detail.matched,
          detail.targets,
          detail.matched - detail.abstained,
        )
      : t("heldOf", models.focus.abstained, group.slots);
    const summary = field
      ? line(
          t("signals"),
          baseline.matched -
            baseline.abstained +
            " → " +
            (detail.matched - detail.abstained),
        ) +
        line(t("abstained"), baseline.abstained + " → " + detail.abstained) +
        line(t("missed"), detail.missed)
      : line(t("gained"), "+" + detail.vsFull.gained) +
        line(t("lostMatch"), "−" + detail.vsFull.lost) +
        line(t("unresolved"), detail.missed) +
        line(t("precision"), percent(detail.precision)) +
        line(t("recall"), percent(detail.recall));
    id("flChart").innerHTML = `
 <div class="fl-axis"><span>${metric}</span><span>${t(field ? "abstained" : "extra")}</span><span>${t(field ? "missed" : "abstained")}</span><span>${t("timing")} (ms)</span></div>
 ${chart}
 <div class="fl-pair"><h3>${t("compared")}</h3><dl>${summary}</dl><p>${first}</p></div>`;
    const notes = [];
    if (key === "rf") notes.push(t("rfNote"));
    if (!field) notes.push(t("testNote"));
    if (set === "stress") notes.push(t("stressNote"));
    notes.push(t("cpu", group.personTime.medianMS.toFixed(1)));
    id("flResearchFoot").innerHTML = notes
      .map((note) => `<p>${note}</p>`)
      .join("");
  }
  return { show };
})();
