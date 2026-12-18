// The cohort uses only native CPU inference on the bytes read by each path.
import { line as t } from "./pixel-copy.js";
import { locale, names } from "./torso-copy.js";
const sha = "54f3c70b108c790f427d8e0cd6e2aecf9aa9662e3701d8aaf7268a311e3a5343";
const $ = (id) => document.getElementById(id);
const keys = ["fall", "multi", "rf"];
const options = (select, items, val) => {
  select.replaceChildren(...items.map(([k, v]) => new Option(v, k)));
  select.value = val;
};
const values = (a, b) => a + " → " + b;
const column = (name, v, style = "") =>
  `<div><span>${t(name)}</span><b class="${style}">${v}</b></div>`;
const percent = (a, b) =>
  ((a * 100) / b).toLocaleString(locale(), {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }) + "%";
const count = (a, b) => `<b>${a}</b><small> / ${b}</small>`;
function bars(record, n) {
  const fields = ["fewer", "equal", "more"];
  return `<div class="pxBar" aria-hidden="true">${fields.map((k) => `<i class="px-${k}" style="width:${(record[k] * 100) / n}%"></i>`).join("")}</div>
   <div class="pxNums">${fields.map((k) => `<span>${t(k)} <strong>${record[k]}</strong></span>`).join("")}</div>`;
}

export function evidence(root, params, remember) {
  let data,
    failed = false,
    k = 0,
    tag = "all",
    mode = "cd-ch",
    model = "rf";
  const html = `<div class="pxTitle"><div><small id="pxSaved"></small><h2 id="pxStudyTitle"></h2></div><label id="pxPass"><small></small><select></select></label></div>
 <p id="pxExplain"></p>
 <div class="pxGrid">
 <section id="pxCompare" class="ptCard">
  <div id="pxFilters">
   <label><small id="pxPairLabel"></small><select id="pxPairs"></select></label>
   <label><small id="pxGroupLabel"></small><select id="pxGroup"></select></label>
  </div>
  <div id="pxAggregate"></div><p id="pxTip"></p>
  <div id="pxBars"></div>
 </section>
 <section class="ptCard" id="pxDetail" aria-live="polite"></section>
 </div>
 <div id="pxStudyNote">
  <div><h3></h3><p></p></div><div><strong></strong><p></p></div>
 </div>`;
  function stats(g, x) {
    const [a, b] = mode.split("-");
    const row = x[model];
    const [ea, , , ca] = g.counts[model][a],
      [eb, , , cb] = g.counts[model][b];
    const y = g.photos;
    $("pxAggregate").innerHTML =
      `<div><span>${t("changedPhotos")}</span><span>${count(x.rgb.photos, y)}</span></div>`;
    $("pxBars").innerHTML = keys
      .map((key) => {
        const r = x[key],
          n = y - r.equal;
        return `<button type="button" data-pose="${key}" aria-pressed="${key === model}"><div class="pxBarTop"><strong>${names[key]}</strong><div><span>${t("differentPoses")}</span> ${count(n, y)}</div></div>${bars(r, y)}</button>`;
      })
      .join("");
    $("pxDetail").innerHTML = `<h3>${names[model]}</h3>
    <div id="pxMain"><span>${t("differentPoses")}</span><b>${percent(y - row.equal, y)}</b><small>${y - row.equal} / ${y}</small></div>
    <div class="pxTotals"><div><span>${t("samples")}</span><b>${values(ea, eb)}</b></div><div><span>${t("measured")}</span><b>${values(ca, cb)}</b></div></div>
    <div class="pxPairRow">${column("hit", row.changedTargets)}${column("fixed", row.equalButChanged)}</div>
    <div class="pxPairRow">${column("new", "+" + row.gained, "pxUp")}${column("lost", row.lost ? "−" + row.lost : 0, "pxDown")}</div>
    <p>${t("limit")}</p>`;
  }
  function render() {
    if (failed) {
      root.textContent = t("studyErr");
      return;
    }
    if (!data) return;
    if (!$("pxStudyTitle")) {
      root.innerHTML = html;
      const pair = $("pxPairs"),
        group = $("pxGroup"),
        pass = $("pxPass").querySelector("select");
      pair.onchange = () => {
        mode = pair.value;
        render();
      };
      group.onchange = () => {
        tag = group.value;
        render();
      };
      pass.onchange = () => {
        k = +pass.value;
        render();
      };
      $("pxBars").onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        model = b.dataset.pose;
        render();
        $("pxBars")
          .querySelector('[aria-pressed="true"]')
          .focus({ preventScroll: true });
      };
    }
    remember({
      inspectModel: model === "rf" ? null : model,
      path: mode === "cd-ch" ? null : mode,
      icc: tag === "all" ? null : tag,
    });
    const result = data.passes[k],
      g = result.groups[tag];
    const pairs = Object.keys(g.comparisons);
    $("pxSaved").textContent = t("study");
    $("pxStudyTitle").textContent = t("groupTitle");
    $("pxExplain").textContent = t("how");
    $("pxPass").hidden = data.identical;
    $("pxPass").querySelector("small").textContent = t("runIndex");
    options(
      $("pxPass").querySelector("select"),
      data.passes.map((_, i) => [String(i), t("run", i + 1)]),
      String(k),
    );
    $("pxPairLabel").textContent = t("pair");
    $("pxGroupLabel").textContent = t("profile");
    options(
      $("pxPairs"),
      [
        "cd-ch",
        "wd-wh",
        "cd-wd",
        ...pairs.filter((p) => !["cd-ch", "wd-wh", "cd-wd"].includes(p)),
      ].map((key) => [
        key,
        key
          .split("-")
          .map((tk) => t(tk))
          .join(" → "),
      ]),
      mode,
    );
    options(
      $("pxGroup"),
      ["all", "icc", "plain"].map((id) => [
        id,
        t(id) + " · " + result.groups[id].photos,
      ]),
      tag,
    );
    $("pxTip").textContent = t("caption");
    stats(g, g.comparisons[mode]);
    const [control, scope] = $("pxStudyNote").children;
    control.firstElementChild.textContent = t("control");
    control.lastElementChild.textContent = t("png", g.pngChanges, g.photos);
    scope.firstElementChild.textContent = t(
      "versions",
      result.browser.chrome,
      result.browser.webkit,
      result.calls.toLocaleString(locale()),
    );
    scope.lastElementChild.textContent =
      t(data.identical ? "sameRun" : "differentRun") + " " + t("limits");
  }
  async function load() {
    try {
      data = await PlumeCore.json("outputs/decoder-check.json", sha);
      PlumeCore.check(
        data.schema === 1 &&
          [1, 2].includes(data.passes.length) &&
          data.passes.length === (data.identical ? 1 : 2),
      );
      if (keys.includes(params.get("inspectModel")))
        model = params.get("inspectModel");
      const g = data.passes[0].groups;
      if (Object.hasOwn(g, params.get("icc") || "")) tag = params.get("icc");
      if (Object.hasOwn(g.all.comparisons, params.get("path") || ""))
        mode = params.get("path");
      render();
    } catch {
      failed = true;
      render();
    }
  }
  return { load, render };
}
