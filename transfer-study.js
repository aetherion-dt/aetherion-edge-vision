// An independent view of precomputed boxes. The interactive detector has
// separate state and never writes into these summaries.
const TransferStudy = (() => {
  "use strict";
  const T = CameraTransfer,
    t = TransferText,
    methods = ["residual", "position"];
  const $ = (k) => document.getElementById("tf" + k);
  const el = (tag, cls = "", text) => {
    const n = document.createElement(tag);
    if (cls) n.className = "tf-" + cls;
    if (text != null) n.textContent = String(text);
    return n;
  };
  const txt = (v, cls) => el("span", cls, v);
  const bold = (v, cls) => el("b", cls, v);
  const div = (cls, ...parts) => {
    const e = el("div", cls);
    e.append(...parts);
    return e;
  };
  const lab = (n, d = 2) =>
    n == null
      ? "—"
      : n.toLocaleString(document.documentElement.lang, {
          maximumFractionDigits: d,
        });
  const delta = (n, d = 0) =>
    n == null
      ? "—"
      : (n > 0 ? "+" : n < 0 ? "−" : "") +
        Math.abs(n).toLocaleString(document.documentElement.lang, {
          minimumFractionDigits: d,
          maximumFractionDigits: d,
        });
  const sign = (n) => (n > 0 ? "up" : n < 0 ? "down" : "even");
  const id = (n) => String(n).padStart(2, "0");
  const clock = (n) => Math.floor(n / 60) + ":" + id(n % 60);
  const name = (k) => T.cams[k] + " · " + t("site" + k);
  const button = (key, title, action, selected = null) => {
    const node = el("button", "", title);
    node.type = "button";
    node.id = "tf" + key;
    if (selected !== null) node.setAttribute("aria-pressed", String(selected));
    node.addEventListener("click", action);
    return node;
  };
  function menu(key, title, options, value, fn) {
    const box = el("label", "select");
    const field = el("select");
    field.id = "tf" + key;
    for (const [k, v] of options) field.add(new Option(v, k));
    field.value = String(value);
    field.addEventListener("change", () => fn(+field.value));
    box.append(txt(title), field);
    return box;
  }
  function create(input, report, result, s, sync) {
    const table = () => result.first[s.m][s.q];
    const current = () =>
      s.scope === -1 ? table().overall : table().cameras[s.scope];
    const series = () => (s.scope === -1 ? s.cam : s.scope);
    const before = () => methods[s.against];
    const compare = (ds) => {
      const a = ds.values[before()],
        b = ds.values.full,
        refs = ds.refs[0];
      const gain = b[4 + s.against * 2] / 15,
        lost = b[5 + s.against * 2] / 15;
      const change = (b[0] - a[0]) / 15;
      const kept = b[0] / 15 - gain,
        missed = refs - kept - lost - gain;
      if (kept < 0 || missed < 0 || gain - lost !== change)
        throw Error("Non-conserving counts");
      return {
        refs,
        old: a[0] / 15,
        next: b[0] / 15,
        gain,
        lost,
        kept,
        missed,
        change,
        rate: refs ? (100 * change) / refs : null,
        unmatched: (100 * (b[8] - a[8])) / (15 * ds.images),
      };
    };
    function set(patch, focus) {
      const prev = $(focus);
      const top = prev?.getBoundingClientRect().top;
      Object.assign(s, patch);
      paint();
      const target = $(focus);
      target?.focus({ preventScroll: true });
      if (target && top != null)
        window.scrollBy({
          top: target.getBoundingClientRect().top - top,
          behavior: "instant",
        });
      sync();
    }
    function controls() {
      const options = menu(
        "StudyModel",
        t("model"),
        report.detectors.map((name, i) => [i, name]),
        s.m,
        (x) => set({ m: x }, "StudyModel"),
      );
      const included = menu(
        "Scope",
        t("scope"),
        [[-1, t("allCams")], ...T.cams.map((_, k) => [k, name(k)])],
        s.scope,
        (x) => set({ scope: x }, "Scope"),
      );
      const ref = menu(
        "Against",
        t("against"),
        methods.map((m, i) => [i, t(m)]),
        s.against,
        (x) => set({ against: x }, "Against"),
      );
      const rule = menu(
        "Iou",
        t("overlap"),
        T.cuts.map((n, j) => [j, (n / 100).toFixed(2)]),
        s.q,
        (x) => set({ q: x }, "Iou"),
      );
      const badge = txt(
        t(
          s.against === 0 && s.q === 0 && s.m === 0 && s.scope === -1
            ? "primary"
            : "additional",
        ),
        "studybadge",
      );
      $("Filters").replaceChildren(options, included, ref, rule, badge);
    }
    const stat = (k, v, cls) => div("stat", txt(k), bold(v, cls));
    // Each small reference belongs to exactly one group. A second scale makes
    // rare gains and losses legible without changing the reported denominator.
    let matchesOnly = false;
    function shares(v) {
      const counts = [v.gain, v.lost, v.kept, v.missed];
      const union = v.refs - v.missed;
      const track = div("segments");
      track.id = "tfShares";
      track.setAttribute("aria-hidden", "true");
      const label = el("span", "base");
      label.setAttribute("aria-live", "polite");
      const toggle = button("Subset", "", () => {
        matchesOnly = !matchesOnly;
        update();
      });
      toggle.setAttribute("aria-controls", "tfShares");
      function update() {
        const visible = matchesOnly && union > 0 && union < v.refs;
        toggle.disabled = union === 0 || union === v.refs;
        toggle.textContent = t(visible ? "expandAll" : "expandMatches");
        const total = visible ? union : v.refs;
        label.textContent = visible
          ? t("matchedSubset", lab(union), lab(v.refs))
          : t("ofLabels", lab(v.refs));
        track.dataset.total = total;
        track.replaceChildren(
          ...counts.map((n, k) => {
            const cell = el("i");
            const value = visible && k === 3 ? 0 : n;
            cell.style.flexGrow = String(value);
            cell.dataset.count = String(value);
            return cell;
          }),
        );
      }
      update();
      return div("breakdown", div("row tf-band", label, toggle), track);
    }
    function score(ds) {
      const v = compare(ds);
      const line = div(
        "row tf-band",
        bold(t("denom", lab(v.refs), lab(ds.images))),
        txt(t("score", (s.m ? 0.5 : 0.35).toFixed(2))),
      );
      const diff = div(
        "paircount",
        stat(t(before()), lab(v.old)),
        txt("→", "arrow"),
        stat(t("full"), lab(v.next)),
      );
      const result = div(
        "changegrid",
        diff,
        stat(t("net"), delta(v.change), sign(v.change)),
        stat(t("per"), delta(v.rate, 2), sign(v.rate)),
        stat(t("extra"), delta(v.unmatched, 2)),
      );
      const changes = div(
        "transition",
        stat(t("gain"), lab(v.gain), "up"),
        stat(t("loss"), lab(v.lost), "down"),
        stat(t("unchanged"), lab(v.kept)),
        stat(t("missed"), lab(v.missed)),
      );
      const agree =
        s.against === 0
          ? ds.agreement
          : input.seconds.filter(
              (row) =>
                (s.scope < 0 || row[0] === s.scope) &&
                row[3 + s.m][0][3] === row[3 + s.m][0][6],
            ).length;
      const keys = el(
        "p",
        "explain",
        t("twoCounts", lab(ds.unlabeled), lab(ds.images), lab(agree)),
      );
      $("Scorecard").replaceChildren(line, result, shares(v), changes, keys);
    }
    function cameras() {
      const data = table();
      const cards = T.cams.map((cam, i) => {
        const selected = s.scope === i;
        const ds = data.cameras[i],
          v = compare(ds),
          omit = compare(data.omitted[i]);
        const key = "Cam" + i;
        const action = button(
          key,
          "",
          () => set({ scope: selected ? -1 : i }, key),
          selected,
        );
        const top = div(
          "row tf-band",
          bold(name(i)),
          bold(delta(v.change), sign(v.change)),
        );
        const cover = div(
          "row tf-band",
          txt(t("denom", lab(ds.refs[0]), lab(ds.images))),
          txt(lab(v.old) + " → " + lab(v.next)),
        );
        const blocks = div("blocks");
        for (const [j, part] of data.blocks[i].entries()) {
          const v = compare(part);
          const cell = div(
            "block",
            txt(clock(Math.max(1, 60 * j))),
            bold(v.refs ? delta(v.change) : "—", sign(v.change)),
            txt(t("baseN", v.refs)),
          );
          cell.title =
            clock(Math.max(1, j * 60)) +
            "–" +
            clock(j * 60 + 59) +
            " · " +
            lab(v.old) +
            " → " +
            lab(v.next) +
            " / " +
            lab(v.refs);
          blocks.append(cell);
        }
        const omitLine = div(
          "omit",
          txt(t("skip")),
          bold(delta(omit.change) + " / " + lab(omit.refs), sign(omit.change)),
        );
        action.ariaLabel =
          name(i) +
          " · " +
          t("net") +
          " " +
          delta(v.change) +
          " · " +
          t("denom", lab(v.refs), ds.images);
        action.append(top, cover, blocks, omitLine);
        return action;
      });
      $("Cameras").replaceChildren(
        el("h3", "", t("read")),
        el("p", "", t("blocks")),
        div("camcards", ...cards),
      );
    }
    function trace() {
      const camera = series(),
        key = 2 + s.against;
      const rows = input.seconds.slice(camera * 299, (camera + 1) * 299);
      const samples = rows.map((r) => {
        const picks = r[s.m + 3][0];
        const matrix = r[s.m + 3][1 + s.q],
          a = matrix[picks[key] + 1],
          b = matrix[picks[6] + 1];
        return {
          n: r[1],
          refs: r[2][0],
          gain: b[key * 2],
          loss: b[key * 2 + 1],
          a: a[0],
          b: b[0],
          old: picks[key],
          next: picks[6],
        };
      });
      const head = el("h3", "", t("trace"));
      const changeCam = (v) =>
        set(s.scope < 0 ? { cam: v } : { scope: v }, "Series");
      const view = menu(
        "Series",
        t("scope"),
        T.cams.map((_, i) => [i, name(i)]),
        camera,
        changeCam,
      );
      const rail = div("spark");
      const canvas = el("canvas");
      canvas.width = 299 * 5;
      canvas.height = 216;
      canvas.setAttribute("aria-hidden", "true");
      const pen = canvas.getContext("2d");
      pen.fillStyle = "#0b1a2c";
      pen.fillRect(0, 0, canvas.width, canvas.height);
      const mid = 108;
      pen.fillStyle = "#48617b";
      pen.fillRect(0, mid - 1, canvas.width, 2);
      for (let b = 1; b < 5; b++) {
        pen.fillStyle = "#213952";
        pen.fillRect((60 * b - 1) * 5, 0, 2, canvas.height);
      }
      const ceiling = Math.max(
        1,
        ...samples.map((v) => Math.max(v.gain, v.loss)),
      );
      const scale = 96 / ceiling;
      samples.forEach((v, j) => {
        pen.fillStyle = v.refs === 0 ? "#7385a1" : "#b4c8db";
        pen.fillRect(j * 5, mid - 2, 3, 4);
        pen.fillStyle = "#6eefcc";
        pen.fillRect(j * 5, mid - v.gain * scale, 5, v.gain * scale);
        pen.fillStyle = "#ffbc7a";
        pen.fillRect(j * 5, mid, 5, v.loss * scale);
      });
      const cursor = el("i", "needle");
      const range = el("input", "range");
      range.type = "range";
      range.min = 1;
      range.max = 299;
      range.step = 1;
      range.id = "tfTick";
      range.setAttribute("aria-label", t("capture") + " · " + name(camera));
      const moment = el("output", "moment");
      moment.setAttribute("for", range.id);
      const move = (v) => {
        s.time = Math.max(1, Math.min(299, v));
        seek();
        sync();
      };
      range.oninput = () => move(+range.value);
      const left = button("Prev", "←", () => move(s.time - 1)),
        right = button("Next", "→", () => move(s.time + 1));
      left.ariaLabel = t("previous");
      right.ariaLabel = t("next");
      function seekChange(key, message, test) {
        const seconds = samples.filter(test).map((row) => row.n);
        const jump = button(key, t(message, lab(seconds.length)), () => {
          if (seconds.length)
            move(seconds.find((second) => second > s.time) ?? seconds[0]);
        });
        jump.disabled = !seconds.length;
        return jump;
      }
      const jump = div(
        "row tf-jump",
        seekChange("Gain", "nextGain", (row) => row.gain > 0),
        seekChange("Loss", "nextLoss", (row) => row.loss > 0),
        seekChange("Change", "nextChange", (row) => row.next !== row.old),
      );
      const sample = T.sampleTimes[camera];
      const go = button("Sample", t("sampleTime", sample), () => move(sample));
      const a = el("a", "go", t("openPhoto", T.cams[camera], sample));
      a.id = "tfSamplePhoto";
      const link = new URL("transfer.html", location.href);
      link.searchParams.set("lang", document.documentElement.lang);
      link.searchParams.set("camera", T.cams[camera]);
      link.searchParams.set("choice", before());
      if (s.m) {
        link.searchParams.set("detector", "rf");
        link.searchParams.set("studyModel", "rf");
      }
      link.searchParams.set("trace", T.cams[camera]);
      link.searchParams.set("sec", sample);
      if (s.scope >= 0) link.searchParams.set("scope", T.cams[s.scope]);
      if (s.against) link.searchParams.set("against", "position");
      if (s.q) link.searchParams.set("iou", T.cuts[s.q]);
      link.hash = "tfTop";
      a.href = link.href;
      const teaching = div(
        "sample",
        div("row", go, a),
        el("p", "help", t("onePhoto")),
      );
      function seek() {
        const d = samples[s.time - 1];
        range.value = String(s.time);
        cursor.style.left = ((s.time - 0.5) / 299) * 100 + "%";
        const mark = t("frameInfo", s.time, d.refs);
        range.setAttribute("aria-valuetext", mark);
        go.disabled = sample === s.time;
        left.disabled = s.time <= 1;
        right.disabled = s.time >= 299;
        moment.replaceChildren(
          bold(clock(s.time) + " · " + mark),
          txt(
            t(before()) +
              " #" +
              id(d.old + 1) +
              " · " +
              (d.refs ? d.a + " / " + d.refs : "—"),
          ),
          txt(
            t("full") +
              " #" +
              id(d.next + 1) +
              " · " +
              (d.refs ? d.b + " / " + d.refs : "—"),
          ),
          bold(t("gain") + " " + d.gain, "up"),
          bold(t("loss") + " " + d.loss, "down"),
        );
      }
      const snap = (ev) => {
        const rect = rail.getBoundingClientRect();
        move(1 + Math.floor(((ev.clientX - rect.left) / rect.width) * 299));
      };
      rail.onpointerdown = (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        rail.setPointerCapture(e.pointerId);
        snap(e);
      };
      rail.onpointermove = (e) => {
        if (rail.hasPointerCapture(e.pointerId)) snap(e);
      };
      rail.append(canvas, cursor);
      const direction = div(
        "axis",
        txt("↑ " + t("gain") + " · 0–" + ceiling, "up"),
        txt("↓ " + t("loss") + " · 0–" + ceiling, "down"),
      );
      const ticks = div(
        "timepoints",
        ...[1, 60, 120, 180, 240, 299].map((n) => txt(clock(n))),
      );
      const nav = div("timebar", left, range, right);
      $("Line").replaceChildren(
        div("row tf-band", head, view),
        el("p", "", t("countNote")),
        direction,
        rail,
        ticks,
        nav,
        moment,
        jump,
        el("p", "help", t("jumpNote")),
        teaching,
      );
      seek();
    }
    function distribution(ds) {
      const keys = [before(), "full"];
      const max = Math.max(1, ...keys.flatMap((key) => ds.picks[key]));
      const maps = keys.map((key) => {
        const counts = ds.picks[key];
        const grid = div(
          "distribution",
          ...counts.map((count, index) => {
            const swatch = div(
              "frequency",
              txt(id(index + 1)),
              bold(lab(count)),
            );
            const shade = Math.sqrt(count / max);
            swatch.style.setProperty(
              "--shade",
              Math.round(
                shade > 0.57
                  ? 76 + (24 * (shade - 0.57)) / 0.43
                  : (45 * shade) / 0.57,
              ) + "%",
            );
            if (shade > 0.57) swatch.setAttribute("data-frequent", "");
            swatch.title = t(
              "frequency",
              id(index + 1),
              lab(count),
              lab(ds.images),
            );
            swatch.setAttribute("role", "img");
            swatch.setAttribute("aria-label", swatch.title);
            return swatch;
          }),
        );
        grid.dataset.method = key;
        return div(
          "map",
          el("h4", "", t(key)),
          grid,
          txt(
            t(
              "rowPreference",
              lab(counts.slice(0, 5).reduce((sum, n) => sum + n, 0)),
              lab(ds.images),
            ),
            "toprow",
          ),
          txt(t("stability", lab(ds.moves[key]), lab(ds.adjacent))),
        );
      });
      $("Maps").replaceChildren(
        div(
          "row tf-band",
          el("h3", "", t("where")),
          txt(s.scope < 0 ? t("allCams") : name(s.scope), "studybadge"),
        ),
        el("p", "", t("histogram", lab(ds.images))),
        div("maps", ...maps),
      );
    }
    function bench(ds) {
      const table = el("table", "table"),
        theads = table.createTHead(),
        row = theads.insertRow();
      const col = [
        t("selection"),
        "1–47 px",
        "48–95 px",
        "96+ px",
        t("keyframes"),
        t("remaining"),
        t("other"),
        t("move"),
      ];
      col.forEach((v, k) => {
        const val = el("th", "", v);
        val.scope = "col";
        if ((k > 0 && k <= 4) || k === 7)
          val.append(
            el(
              "small",
              "",
              t("baseN", lab(k === 7 ? ds.adjacent : ds.refs[k - 1])),
            ),
          );
        row.append(val);
      });
      const body = table.createTBody();
      for (const method of T.options) {
        const v = ds.values[method],
          tr = body.insertRow();
        tr.dataset.tested =
          method === before() ? "compare" : method === "full" ? "model" : "";
        tr.dataset.method = method;
        const title = el("th", "", t(method));
        title.scope = "row";
        tr.append(title);
        const counts = [0, 1, 2, 3, 8, 9].map((k) => v[k] / 15);
        counts.push(ds.moves[method] ?? null);
        for (const [j, n] of counts.entries()) {
          const td = tr.insertCell();
          td.textContent = lab(n);
          const denominator = j < 4 ? ds.refs[j] : j === 6 ? ds.adjacent : null;
          td.dataset.label =
            col[j + 1] +
            (denominator == null ? "" : " · " + t("baseN", lab(denominator)));
        }
      }
      const foot = el(
        "p",
        "checked",
        t("verified") + " · " + t("verify", lab(report.differences.length)),
      );
      $("Bench").replaceChildren(
        el("h3", "", t("rank")),
        el("p", "", t("tableNote")),
        table,
        el("p", "", t("shifts")),
        foot,
      );
    }
    function paint() {
      controls();
      score(current());
      cameras();
      trace();
      distribution(current());
      bench(current());
    }
    paint();
    return paint;
  }
  return { create };
})();
