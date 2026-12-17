// Count labels separately for each site. Only anonymous per-camera tables
// enter this view. No network, camera or worker is used by these functions.
"use strict";
((root, factory) => {
  const cjs = typeof module === "object" && module.exports;
  const lib = factory(cjs ? require("./tiles-core.js") : root.TilesCore);
  if (cjs) module.exports = lib;
  else root.TilesAuditLogic = lib;
})(globalThis, (H) => {
  const sites = {
    MEVA: H.groups.meva,
    ToCaDa: [...H.groups.campus2, ...H.groups.campus1],
  };
  const check = (ok) => {
    if (!ok) throw Error("Mismatched camera evidence");
  };
  function record(study, s, cams) {
    check(
      cams.length > 0 &&
        new Set(cams).size === cams.length &&
        Object.values(sites).some((all) => cams.every((k) => all.includes(k))),
    );
    const selected = cams.map((cam) => study.results[s.model][cam].table);
    const get = (k) => H.total(selected.map((r) => r.counts[k]));
    const k = s.condition,
      match = get(s.cap + "/" + s.cut),
      scores = get("F3/" + s.cap),
      order = get("order/" + s.cap);
    const diff = match[k] - match.F3;
    check(
      match[k + "Gain"] - match[k + "Loss"] === diff &&
        order.frames === scores.frames,
    );
    return {
      match,
      scores,
      order,
      diff,
      cameras: cams.length,
      prior: match.F3,
      post: match[k],
      lead: order[k + "Lead"],
      set: order[k + "Set"],
      gain: match[k + "Gain"],
      loss: match[k + "Loss"],
    };
  }
  function blocks(study, s) {
    const table = study.results[s.model][s.auditCam].table;
    return Array.from({ length: Math.ceil(table.seconds / 30) }, (_, i) => {
      const cell = (k) => table.counts["b" + i + "/" + k];
      const start = i * 30,
        frames = cell("order").frames,
        k = s.condition;
      return {
        start,
        end: start + frames,
        frames,
        n: cell("order")[k + "Lead"],
        g: cell("labels")[k + "Gain"],
        l: cell("labels")[k + "Loss"],
      };
    });
  }
  function verify(d) {
    check(
      d.plan === H.pins.support &&
        d.schema === 1 &&
        d.examples === H.pins.clusters,
    );
    for (const model of H.models)
      for (const auditCam of H.auditCams) {
        const camera = d.results[model][auditCam];
        check(
          camera.runs.length === 2 &&
            camera.runs[0] === camera.runs[1] &&
            camera.table.seconds === d.sources[auditCam].seconds,
        );
        for (const condition of ["aligned", "floor", "omit"]) {
          const s = { ...H.read(""), model, auditCam, condition },
            rows = blocks(d, s),
            r = record(d, s, [auditCam]);
          const sum = (k) => rows.reduce((t, b) => t + b[k], 0);
          check(
            rows.length === 10 &&
              sum("frames") === r.scores.frames &&
              sum("n") === r.lead &&
              sum("g") === r.gain &&
              sum("l") === r.loss,
          );
        }
      }
  }
  return Object.freeze({ sites, record, verify, blocks });
});
if (typeof window === "object")
  window.TilesAudit = ({ $, el, t, fmt, set, press, update, table }) => {
    const H = TilesCore,
      V = TilesAuditLogic;
    const sign = (n) => (n > 0 ? "+" + fmt(n) : n < 0 ? "−" + fmt(-n) : "0");
    const color = (n) => (n < 0 ? "a" : n > 0 ? "b" : "");
    function row(title, value, style) {
      const out = el("div", "", "t-bar");
      const right = el("strong", value);
      if (style) right.dataset.tone = style;
      out.append(el("span", t(title)), right);
      return out;
    }
    function card(name, result) {
      const {
        diff,
        scores,
        match,
        prior,
        post,
        lead,
        set,
        gain,
        loss,
        cameras,
      } = result;
      const text = el("div", "", "t-card"),
        header = el("div", "", "t-bar"),
        delta = el("strong", sign(diff), "t-delta");
      delta.dataset.tone = color(diff);
      delta.setAttribute("aria-label", t("hitDiff") + " " + sign(diff));
      const k = el("div", "", "t-auditName");
      k.append(
        el("h3", name),
        el("small", t("sceneCount", { n: fmt(scores.frames), c: cameras })),
      );
      header.append(k, delta);
      const fraction = el("div", "", "t-track"),
        fill = el("i");
      fill.style.width = (100 * scores.aboveFrames) / scores.frames + "%";
      fraction.dataset.tone = "c";
      fraction.append(fill);
      const ratio = el("div", "", "t-peakRatio");
      ratio.append(
        row(
          "overFrames",
          fmt(scores.aboveFrames) + " / " + fmt(scores.frames),
          "c",
        ),
        fraction,
        el(
          "p",
          t("hasPeak", {
            x: fmt(scores.above),
            n: fmt(scores.boxes),
            z: fmt(scores.both),
          }),
        ),
      );
      const totals = el("div", "", "t-gains");
      totals.append(
        row("newHits", sign(gain), "b"),
        row("priorHits", loss ? "−" + fmt(loss) : "0", "a"),
        row("rankShift", fmt(lead)),
        row("setShift", fmt(set)),
      );
      text.append(
        header,
        el(
          "b",
          t("deltaRef", {
            n: fmt(match.ref),
            before: fmt(prior),
            after: fmt(post),
          }),
        ),
        totals,
        ratio,
      );
      return text;
    }
    function cameras(d, s) {
      const views = $("ByView");
      if (!views.children.length)
        for (const [group, cams] of Object.entries(H.groups)) {
          const block = el("section", "", "t-subset");
          block.append(el("h4"));
          for (const cam of cams) {
            const b = el("button");
            b.dataset.subset = cam;
            b.onclick = () => update({ auditCam: cam });
            block.append(b);
          }
          block.dataset.group = group;
          views.append(block);
        }
      for (const group of views.children) {
        const id = group.dataset.group;
        const r = V.record(d, s, H.groups[id]);
        const caption = el("small", fmt(r.prior) + " → " + fmt(r.post));
        group.firstElementChild.replaceChildren(el("span", t(id)), caption);
        for (const button of group.querySelectorAll("button")) {
          const cam = button.dataset.subset,
            entry = V.record(d, s, [cam]);
          const value = el("b", sign(entry.diff));
          value.dataset.tone = color(entry.diff);
          button.replaceChildren(
            el("strong", cam),
            el("span", fmt(entry.prior) + " → " + fmt(entry.post)),
            value,
          );
          press(button, cam === s.auditCam);
        }
      }
    }
    function details(d, s) {
      const result = d.results[s.model][s.auditCam].table,
        counts = result.counts,
        k = s.condition;
      const rows = ["boxes", "above", "zero", "both", "beyond"].map(
        (name, i) => {
          const values = ["F2", "F3"].map(
            (method) => counts[method + "/" + s.cap][name],
          );
          return [
            t(
              ["keptCount", "aboveOne", "zeroCover", "zeroAbove", "aboveInput"][
                i
              ],
            ),
            ...values,
          ];
        },
      );
      rows.push([
        t("scoreMax"),
        result.peak.F2.toFixed(4),
        result.peak.F3.toFixed(4),
      ]);
      $("ScoreAudit").replaceChildren(
        table([t("conditions"), "F2", "F3"], rows, t("auditDetails")),
      );
      const sizes = ["small", "rest"].map((name, i) => {
        const v = counts[name];
        return [
          t(i ? "bigger" : "small"),
          v.ref,
          v.F3,
          v[k],
          v[k + "Gain"],
          v[k + "Loss"],
        ];
      });
      $("Heights").replaceChildren(
        table(
          [t("height"), t("labels"), "F3", t(k), t("newHits"), t("priorHits")],
          sizes,
          t("subsets"),
        ),
      );
    }
    function timeline(d, s) {
      const parts = V.blocks(d, s),
        wrapper = $("Blocks");
      if (!wrapper.children.length)
        for (const [i] of parts.entries()) {
          const b = el("button");
          b.onclick = () => update({ period: String(i) });
          wrapper.append(b);
        }
      parts.forEach(({ start: a, end: b, n, frames }, i) => {
        const button = wrapper.children[i],
          stem = el("span"),
          fill = el("i");
        fill.style.height = (100 * n) / frames + "%";
        stem.append(fill);
        button.replaceChildren(el("strong", n), stem, el("small", a + "s"));
        press(button, String(i) === s.period);
        button.setAttribute(
          "aria-label",
          t("blockAlt", { a, b, n, d: frames }),
        );
      });
      const { start: a, end: b, n, frames, g, l } = parts[Number(s.period)];
      set(
        "WhichCamera",
        s.auditCam + " · " + H.detectors[s.model] + " · " + t(s.condition),
      );
      set(
        "BlockDetails",
        t("blockReport", {
          interval: t("seconds", { a, b }),
          changes: n,
          frames,
          g,
          l,
        }),
      );
    }
    function render(d, s) {
      $("Sites").replaceChildren(
        ...Object.entries(V.sites).map(([k, v]) => card(k, V.record(d, s, v))),
      );
      cameras(d, s);
      timeline(d, s);
      details(d, s);
    }
    return { render };
  };
