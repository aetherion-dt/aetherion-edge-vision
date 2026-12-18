// Aggregate CPU results and held-out examples. The worker checks the complete
// prediction record before an example is presented. No access to camera or files.
(() => {
  "use strict";
  const Z = ZoomCore,
    R = ZoomRoute,
    t = SelectorText;
  const pin =
    "efcd08330f17996458999d78a1afd53ccddb5f8e473f693cc886a35e8524b40e";
  const params = new URL(location.href).searchParams;
  const choices = ["any", "changed", "gain", "loss", "both", "steady", "empty"];
  const filters = [
    () => true,
    (r) => r[6] + r[7] > 0,
    (r) => r[6] > 0,
    (r) => r[7] > 0,
    (r) => r[6] * r[7] > 0,
    (r) => r[3] > 0 && r[6] + r[7] === 0,
    (r) => r[3] === 0,
  ];
  const folds = ["000", "002", "004", "006"];
  const id = (v, len = 2) => String(v).padStart(len, "0");
  const pair = (i) => folds[i] + " / " + id(i * 2 + 1, 3);
  const langs = () => document.documentElement.lang;
  const label = (n) => n.toLocaleString(langs(), { maximumFractionDigits: 2 });
  const signed = (n, d = 0) =>
    (n < 0 ? "−" : n > 0 ? "+" : "") +
    Math.abs(n).toLocaleString(langs(), {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  const diff = (n) => (n > 0 ? "pos" : n < 0 ? "neg" : "even");
  const loc = (r) =>
    [folds[r[0]], id(r[1]), id(1 + (r[2] - 300) / 600)].join("-");

  const $ = (k) => document.getElementById("sl" + k);
  const el = (tag, cls = "", text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  };
  const div = (cls, ...nodes) => {
    const field = el("div", "sl-" + cls);
    field.append(...nodes);
    return field;
  };
  const info = (text, cls = "") => el("p", cls, text);
  const txt = (v, cls = "") => el("span", cls, v);
  const bold = (v, cls = "") => el("b", cls, v);
  function button(key, title, act, pressed = null, cls = "") {
    const btn = el("button", cls, title);
    btn.type = "button";
    btn.id = "sl" + key;
    btn.onclick = act;
    if (pressed !== null) btn.setAttribute("aria-pressed", String(pressed));
    return btn;
  }
  function field(key, caption, options, selected, act) {
    const wrap = el("label", "sl-field"),
      node = el("select");
    node.id = "sl" + key;
    for (const [value, name] of options) node.add(new Option(name, value));
    node.value = String(selected);
    node.onchange = () => act(+node.value);
    wrap.append(txt(caption), node);
    return wrap;
  }
  const nav = (a, href, cls = "") => {
    const link = el("a", cls, a);
    link.href = href;
    return link;
  };
  const range = (size) => Array.from({ length: size }, (_, i) => i);
  const regionParam = params.get("region") || "";
  let lens = params.get("zoom") === "2",
    m = +(params.get("detector") === "rf"),
    scope = folds.indexOf(params.get("fold")),
    condition = Math.max(0, choices.indexOf(params.get("filter"))),
    side = +(params.get("render") === "B"),
    aim = /^(0[1-9]|1[0-5])$/.test(regionParam) ? Number(regionParam) : 0,
    focus = Number(params.get("box")) || 0,
    initial = params.get("moment"),
    n = -1,
    report = null,
    catalog = null,
    detail = null,
    worker = null,
    pageError = false,
    checkError = false,
    loading = false,
    serial = 0,
    browserTimer,
    copyTimer,
    jobTimer;
  let found = [],
    jump = location.hash === "#slStudy";
  const locationFields = () => [
    m ? "rf" : "yolo",
    scope < 0 ? "all" : folds[scope],
    choices[condition],
  ];
  const link = (hash = false) => {
    const u = new URL(location.pathname, location.origin);
    const q = u.searchParams;
    q.set("lang", langs());
    if (m) q.set("detector", "rf");
    if (scope >= 0) q.set("fold", folds[scope]);
    if (condition) q.set("filter", choices[condition]);
    if (catalog && n >= 0) {
      q.set("moment", loc(catalog[m][n]));
      if (side) q.set("render", "B");
      if (aim) q.set("region", id(aim));
      if (lens && focus) q.set("zoom", "2");
      if (focus) q.set("box", id(focus));
    }
    if (hash) u.hash = "slStudy";
    return u;
  };
  function sync() {
    clearTimeout(browserTimer);
    browserTimer = setTimeout(() => {
      const u = link();
      u.hash = location.hash;
      if (location.href !== u.href)
        try {
          history.replaceState(history.state, "", u);
        } catch {}
    }, 700);
  }
  async function share() {
    const url = link($("Study").getBoundingClientRect().top < 150).href;
    try {
      await navigator.clipboard.writeText(url);
      $("Link").textContent = t("copied");
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => ($("Link").textContent = t("link")), 1550);
    } catch {
      window.prompt(t("link"), url);
    }
  }
  function anchors() {
    document.documentElement
      .querySelectorAll("#selector [data-l]")
      .forEach((v) => (v.textContent = t(v.dataset.l)));
    document.title = t("title") + " · Aetherion Edge Vision";
    $("Back").href = "explore.html?lang=" + langs();
    $("Guide").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/selector" +
      (langs() === "en" ? "" : "." + langs()) +
      ".md";
    $("Demo").href = "zoom.html?lang=" + langs() + "&policy=learned&model=" + m;
    $("Local").href =
      "zoom.html?lang=" +
      langs() +
      "&view=local&input=file&start=learned&model=" +
      m;
  }
  const dataset = () =>
    scope < 0 ? report.models[m].overall : report.models[m].scenes[scope];
  const value = (key, position, ds = dataset()) =>
    ds.outcomes[key][position] / 15;
  const countRef = (target) => value(target, 0);
  const extras = (k, ds = dataset()) => value(k, 18, ds) + value(k, 19, ds);
  function switchStudy(nextModel, nextScope) {
    const prev = nextModel !== m && n >= 0 ? loc(catalog[m][n]) : null;
    m = nextModel;
    scope = nextScope;
    condition = 0;
    initial = prev;
    n = -1;
    focus = 0;
    aim = 0;
    detail = null;
    anchors();
    renderStudy();
    openSelection();
  }
  function headline() {
    const ds = dataset(),
      total = ds.refs[0],
      a = countRef("residual"),
      b = countRef("full"),
      delta = b - a;
    const extra = (100 * (extras("full") - extras("residual"))) / ds.images;
    const c = field(
      "Model",
      t("model"),
      Z.names.map((k, i) => [i, k]),
      m,
      (v) => {
        switchStudy(v, scope);
        $("Model").focus({ preventScroll: true });
      },
    );
    const f = field(
      "Fold",
      t("set"),
      [[-1, t("all")], ...folds.map((_, i) => [i, pair(i)])],
      scope,
      (i) => {
        switchStudy(m, i);
        $("Fold").focus({ preventScroll: true });
      },
    );
    const context = div(
      "context",
      bold(t("note", label(total), label(ds.count))),
      txt(t("sub", m ? "0.50" : "0.35")),
      txt(t("mode"), "sl-mode"),
    );
    const action = div("settings", c, f, context);
    const change = (key, k, cls, fmt) => {
      const cell = div("amount " + cls, txt(t(key)), bold(fmt));
      cell.id = "sl" + k;
      return cell;
    };
    const pairCell = (k, v) =>
      div(
        "amount",
        txt(t(k)),
        div("value", bold(label(v)), txt(" / " + label(total))),
      );
    const result = div(
      "result",
      pairCell("residual", a),
      txt("→", "sl-arrow"),
      pairCell("full", b),
    );
    const gross = div(
      "amount",
      txt(t("added") + " / " + t("lost")),
      div(
        "value",
        bold(signed(value("full", 4)), value("full", 4) ? "pos" : "even"),
        txt(" / "),
        bold(signed(-value("full", 5)), value("full", 5) ? "neg" : "even"),
      ),
    );
    const difference = change("net", "Net", diff(delta), signed(delta));
    difference.append(txt(t("change", signed((100 * delta) / total, 2))));
    const extraCell = change(
      "changedPer",
      "Extra",
      extra > 0 ? "neg" : extra < 0 ? "pos" : "even",
      signed(extra, 2),
    );
    extraCell.append(txt(t("per100")));
    const score = div("metrics", result, gross, difference, extraCell);
    const contextLine = div(
      "coverage",
      txt(t("coverage", ((100 * b) / total).toFixed(2), label(total - b))),
    );
    const sizes = div("band-shift", txt(t("byHeight")));
    const changes = [0, 6, 12].map(
      (i) => value("full", i) - value("residual", i),
    );
    const net = changes.reduce((x, y) => x + y, 0);
    ["tiny", "mid", "tall", "totalBand"].forEach((label, i) => {
      const change = i === 3 ? net : changes[i];
      sizes.append(
        div("band-value", txt(t(label)), bold(signed(change), diff(change))),
      );
    });
    $("Lead").replaceChildren(action, score, contextLine, sizes);
  }
  function showEvidence() {
    const data = dataset(),
      values = data.missed.full,
      misses = values.reduce((a, b) => a + b, 0);
    const rows = div("reasons");
    values.forEach((v, i) => {
      const track = div("track"),
        mark = el("i");
      mark.style.width = (misses ? (100 * v) / misses : 0) + "%";
      track.append(mark);
      rows.append(div("reason", txt(t("reason" + i)), track, bold(label(v))));
    });
    const a = div(
      "card",
      el("h2", "", t("evidence")),
      info(t("could", label(misses))),
      rows,
      info(t("possibleNote")),
    );
    const four = div("fold-list"),
      max = Math.max(
        ...report.models[m].scenes.map((ds) =>
          Math.abs(
            (value("full", 0, ds) - value("residual", 0, ds)) / ds.refs[0],
          ),
        ),
        0.00001,
      );
    report.models[m].scenes.forEach((d, i) => {
      const old = value("residual", 0, d),
        now = value("full", 0, d),
        change = now - old,
        rate = change / d.refs[0];
      const bar = div("zero"),
        mark = el("i", diff(rate));
      mark.style.width = Math.abs(rate / max) * 48 + "%";
      if (rate < 0) mark.style.right = "50%";
      else mark.style.left = "50%";
      bar.append(mark);
      const item = button(
        "Pair" + i,
        "",
        () => {
          switchStudy(m, scope === i ? -1 : i);
          $("Lead").scrollIntoView({ block: "start" });
          $("Fold").focus({ preventScroll: true });
        },
        scope === i,
        "sl-fold-btn",
      );
      item.append(
        bold(pair(i)),
        txt(old + " → " + now + " / " + d.refs[0]),
        bar,
        bold(signed(rate * 100, 2), diff(rate)),
      );
      item.setAttribute(
        "aria-label",
        pair(i) + " · " + t("change", signed(rate * 100, 2)),
      );
      four.append(item);
    });
    const b = div(
      "card",
      el("h2", "", t("seeAll")),
      info(t("selectFold")),
      four,
      info(t("scopeDelta") + " · " + t("residual") + " → " + t("full")),
    );
    $("Footprint").replaceChildren(a, b);
  }
  function csv() {
    const ds = dataset();
    const lines = [
      [
        "detector",
        "split",
        "rule",
        "refSmall",
        "refMedium",
        "refLarge",
        "unitsPerCount",
        "smallUnits",
        "mediumUnits",
        "largeUnits",
        "gainSmallUnits",
        "lossSmallUnits",
        "unmatchedAUnits",
        "unmatchedBUnits",
        "unmatchedEmptyAUnits",
        "unmatchedEmptyBUnits",
        "sameWindowPairs",
        "pairs",
      ],
    ];
    for (const p of report.methods) {
      const v = ds.outcomes[p];
      lines.push([
        Z.names[m],
        scope < 0 ? "all" : "pair-" + pair(scope).replace(" / ", "-"),
        p,
        ...ds.refs,
        15,
        v[0],
        v[6],
        v[12],
        v[4],
        v[5],
        ...v.slice(18),
        ds.same[p] ?? "",
        ds.count,
      ]);
    }
    const blob = new Blob(
      [lines.map((a) => a.join(",")).join("\r\n") + "\r\n"],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob),
      a = nav("", url);
    a.download =
      "crop-selection-" + locationFields().slice(0, 2).join("-") + ".csv";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  function frequencies(ds) {
    const methods = ["residual", "full", "position"];
    const max = Math.max(...methods.flatMap((k) => ds.windows[k]));
    const cells = div("counts");
    for (const k of methods) {
      const grid = div("matrix");
      grid.dataset.method = k;
      for (const [j, v] of ds.windows[k].entries()) {
        const a = div("cell", txt(id(j + 1)), bold(label(v)));
        a.setAttribute("aria-label", t("countAt", id(j + 1), label(v)));
        a.setAttribute("role", "img");
        a.style.setProperty(
          "--weight",
          (v === 0 ? 0 : 8 + (82 * v) / max).toFixed(2) + "%",
        );
        a.classList.toggle("sl-bright", v / max > 0.45);
        grid.append(a);
      }
      cells.append(div("frequency", el("h4", "", t(k)), grid));
    }
    const sub = div(
      "frequencies",
      el("h3", "", t("freq")),
      info(t("frequency", label(ds.images))),
      cells,
    );
    return sub;
  }
  function table() {
    const ds = dataset(),
      head = ["comparison", "tiny", "mid", "tall", "unmatchedSum", "agreement"];
    const box = el("table", "sl-table"),
      thead = el("thead"),
      tr = el("tr"),
      tbody = el("tbody");
    for (const k of head) {
      const th = el("th", "", t(k));
      th.scope = "col";
      tr.append(th);
    }
    thead.append(tr);
    for (const p of [
      "baseline",
      "uniform",
      "residual",
      "position",
      "content",
      "shifted",
      "full",
    ]) {
      const row = el("tr"),
        title = el("th", "", t(p));
      row.dataset.key = p;
      title.scope = "row";
      row.append(title);
      const cells = [
        ...[0, 1, 2].map(
          (k) => label(value(p, 6 * k)) + " / " + label(ds.refs[k]),
        ),
        label(extras(p)),
        ds.same[p] == null ? "—" : label(ds.same[p]) + " / " + label(ds.count),
      ];
      cells.forEach((v, i) => {
        const td = el("td", "", v);
        td.dataset.column = t(head[i + 1]);
        row.append(td);
      });
      tbody.append(row);
    }
    box.append(thead, tbody);
    $("Bench").replaceChildren(
      div("row", el("h2", "", t("test")), button("Download", t("save"), csv)),
      info(t("ablate")),
      box,
      info(t("rowNote")),
      frequencies(ds),
    );
  }
  function renderStudy() {
    $("Content").hidden = false;
    $("Loading").hidden = true;
    headline();
    showEvidence();
    table();
  }

  const category = (p) =>
    p.prev === 3 ? (p.next === 3 ? 2 : 1) : p.next === 3 ? 0 : 3;
  const palette = ["#65fbd5", "#ffc170", "#98bcff", "#abb6cc"];
  const pointText = (i) => t(["added", "lost", "kept", "missed"][i]);
  function choosePoint(point, key = "Box") {
    focus = point;
    paint();
    $(key)?.focus({ preventScroll: true });
  }
  function diagram(d, focusPoint) {
    const container = div("diagram"),
      canvas = el("canvas");
    canvas.id = "slDiagram";
    canvas.width = 1920;
    canvas.height = 1080;
    const g = canvas.getContext("2d"),
      bg = g.createLinearGradient(0, 0, 1920, 1080);
    const zoomed = lens && !!focusPoint;
    const scale = zoomed ? 2 : 1;
    const x0 = zoomed
      ? Math.max(
          0,
          Math.min(960, (focusPoint.box[0] + focusPoint.box[2]) / 2 - 480),
        )
      : 0;
    const y0 = zoomed
      ? Math.max(
          0,
          Math.min(540, (focusPoint.box[1] + focusPoint.box[3]) / 2 - 270),
        )
      : 0;
    g.scale(scale, scale);
    g.translate(-x0, -y0);
    const phone = innerWidth <= 600;
    bg.addColorStop(0, "#10243a");
    bg.addColorStop(0.62, "#0c1a2d");
    bg.addColorStop(1, "#081421");
    g.fillStyle = bg;
    g.fillRect(0, 0, 1920, 1080);
    g.strokeStyle = "#7893b422";
    g.lineWidth = 1.4;
    for (let x = 0; x <= 1920; x += 60) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 1080);
      g.stroke();
    }
    for (let y = 0; y <= 1080; y += 60) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1920, y);
      g.stroke();
    }
    g.strokeStyle = "#8ab4d247";
    g.lineWidth = 3;
    for (const [x, y] of Z.tiles) {
      const a = x + 240,
        b = y + 240;
      g.beginPath();
      g.moveTo(a - 12, b);
      g.lineTo(a + 12, b);
      g.moveTo(a, b - 12);
      g.lineTo(a, b + 12);
      g.stroke();
    }
    const rect = (no, color, symbol, offset = 0) => {
      const [x, y] = Z.tiles[no - 1];
      g.save();
      g.fillStyle = color + "19";
      g.fillRect(x, y, 480, 480);
      g.strokeStyle = color;
      g.lineWidth = 6;
      if (!symbol) g.setLineDash([22, 15]);
      g.strokeRect(
        x + 5 + offset,
        y + 5 + offset,
        470 - 2 * offset,
        470 - 2 * offset,
      );
      g.setLineDash([]);
      g.lineWidth = 10;
      for (const [a, b, dx, dy] of [
        [x + 5 + offset, y + 5 + offset, 1, 1],
        [x + 475 - offset, y + 475 - offset, -1, -1],
        [x + 475 - offset, y + 5 + offset, -1, 1],
        [x + 5 + offset, y + 475 - offset, 1, -1],
      ]) {
        g.beginPath();
        g.moveTo(a + dx * 34, b);
        g.lineTo(a, b);
        g.lineTo(a, b + dy * 34);
        g.stroke();
      }
      if (phone && !zoomed) {
        g.restore();
        return;
      }
      g.fillStyle = color;
      const tx = x + (symbol ? 375 : 18),
        ty = y + (symbol ? 390 : 18);
      g.beginPath();
      g.roundRect(tx, ty, 83, 64, 8);
      g.fill();
      g.fillStyle = "#0b1d30";
      g.font = "bold 40px system-ui";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(id(no), tx + 41, ty + 31);
      g.restore();
    };
    const prev = d.picks[0][side],
      next = d.picks[1][side];
    rect(prev, "#a3b9ff", false);
    rect(next, "#51f1ca", true, prev === next ? 14 : 0);
    if (aim) rect(aim, "#ffe771", true, aim === next || aim === prev ? 30 : 0);
    const points = d.points.map((p) => ({
      ...p,
      x: (p.box[0] + p.box[2]) / 2,
      y: (p.box[1] + p.box[3]) / 2,
    }));
    const active = points.find((p) => p.number === focusPoint?.number);
    for (const p of [
      ...points.filter((p) => p !== active),
      ...(active ? [active] : []),
    ]) {
      const i = category(p);
      const x = p.x,
        y = p.y;
      g.save();
      g.lineWidth = 3;
      g.strokeStyle = palette[i];
      g.strokeRect(
        p.box[0],
        p.box[1],
        p.box[2] - p.box[0],
        p.box[3] - p.box[1],
      );
      if (p === active) {
        g.beginPath();
        g.arc(x, y, 48, 0, Math.PI * 2);
        g.fillStyle = "#091a28b0";
        g.fill();
        g.strokeStyle = "#fcffff";
        g.lineWidth = 4;
        g.stroke();
        g.setLineDash([7, 9]);
        g.beginPath();
        g.moveTo(x + 60, y);
        g.lineTo(1920, y);
        g.moveTo(x - 60, y);
        g.lineTo(0, y);
        g.strokeStyle = "#ffffff66";
        g.lineWidth = 2;
        g.stroke();
        g.setLineDash([]);
      }
      const outline = palette[i];
      g.lineWidth = 7;
      g.strokeStyle = "#0c192b";
      g.fillStyle = i === 3 ? "#0c192b" : outline;
      g.beginPath();
      if (i === 2) g.roundRect(x - 16, y - 16, 32, 32, 5);
      else g.arc(x, y, i === 3 ? 16 : 28, 0, 2 * Math.PI);
      g.stroke();
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = outline;
      g.stroke();
      if (i < 2) {
        g.lineWidth = 7;
        g.lineCap = "round";
        g.strokeStyle = "#0c192b";
        g.beginPath();
        g.moveTo(x - 13, y);
        g.lineTo(x + 13, y);
        if (!i) {
          g.moveTo(x, y - 13);
          g.lineTo(x, y + 13);
        }
        g.stroke();
      }
      if (aim && p.shared[aim - 1] === 3) {
        g.strokeStyle = "#ffe771";
        g.lineWidth = 5;
        g.beginPath();
        g.arc(x, y, 38, 0, 2 * Math.PI);
        g.stroke();
      }
      if (p === active) {
        if (phone && !zoomed) {
          g.restore();
          continue;
        }
        const labelX = x > x0 + 1920 / scale - 265 ? x - 252 : x + 67;
        const labelY = y < y0 + 110 ? y + 48 : y - 101;
        g.beginPath();
        g.roundRect(labelX, labelY, 184, 65, 13);
        g.fillStyle = "#f0faff";
        g.fill();
        g.font = "bold 31px system-ui";
        g.fillStyle = "#0b1e33";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(
          id(p.number) + " · " + (p.box[3] - p.box[1]) + " px",
          labelX + 92,
          labelY + 32,
        );
      }
      g.restore();
    }
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      t("mapDesc", side ? "B" : "A") +
        " " +
        pointText(0) +
        " " +
        catalog[m][n][6] +
        ", " +
        pointText(1) +
        " " +
        catalog[m][n][7],
    );
    canvas.onclick = (ev) => {
      if (!points.length) return;
      const r = canvas.getBoundingClientRect();
      const x = x0 + (1920 * (ev.clientX - r.left)) / r.width / scale,
        y = y0 + (1080 * (ev.clientY - r.top)) / r.height / scale;
      const dist = (p) => Math.hypot(p.x - x, p.y - y);
      points.sort((a, b) => dist(a) - dist(b));
      if (dist(points[0]) < Math.max(45, 46080 / r.width / scale))
        choosePoint(points[0].number, "Plot");
    };
    const key = div("legend");
    for (const i of [0, 1, 2, 3]) {
      const part = txt(pointText(i));
      const icon = el("i", "", ["+", "−", "■", "○"][i]);
      icon.style.color = palette[i];
      part.prepend(icon);
      key.append(part);
    }
    const switcher = div("segments");
    switcher.setAttribute("role", "group");
    switcher.setAttribute("aria-label", t("choose"));
    for (const [i, letter] of ["A", "B"].entries())
      switcher.append(
        button(
          "Side" + i,
          t("render", letter),
          () => {
            side = i;
            paint();
            $("Side" + i)?.focus({ preventScroll: true });
          },
          side === i,
        ),
      );
    if (focusPoint) {
      const grow = button(
        "Lens",
        zoomed ? "1×" : "2×",
        () => {
          lens = !lens;
          paint();
          $("Lens")?.focus({ preventScroll: true });
        },
        zoomed,
      );
      grow.title = t(zoomed ? "revert" : "enlarge");
      grow.setAttribute("aria-label", grow.title);
      switcher.append(grow);
    }
    const chips = div(
      "footline",
      txt(t("residual") + " · " + id(prev), "blue"),
      txt(t("full") + " · " + id(next), "mint"),
    );
    if (aim) chips.append(txt(t("custom") + " · " + id(aim), "yellow"));
    container.append(
      div("plothead", txt(t("scheme")), switcher),
      canvas,
      chips,
      key,
    );
    if (focusPoint)
      container.append(
        div(
          "tip",
          txt(t("marks")),
          bold(
            t(
              "positionId",
              id(focusPoint.number),
              focusPoint.box[3] - focusPoint.box[1],
            ),
          ),
        ),
      );
    return container;
  }
  function selection(d) {
    const menu = div("picktop", bold(t("try")));
    if (aim)
      menu.append(
        button("Clear", t("clear"), () => {
          const old = aim;
          aim = 0;
          paint();
          $("Slot" + (old - 1))?.focus({ preventScroll: true });
        }),
      );
    const matrix = div("grid");
    matrix.setAttribute("role", "group");
    matrix.setAttribute("aria-label", t("try"));
    const values = d.scores[side];
    for (const j of Z.ids) {
      const btn = button(
        "Slot" + j,
        id(j + 1),
        () => {
          aim = aim === j + 1 ? 0 : j + 1;
          paint();
          $("Slot" + j)?.focus({ preventScroll: true });
        },
        aim === j + 1,
      );
      const k = values.filter((v) => v < values[j]).length;
      btn.style.setProperty("--strength", Math.floor(8 + 4.4 * k) + "%");
      const picked = d.picks[1][side] === j + 1;
      btn.setAttribute(
        "aria-label",
        t("number", id(j + 1)) + (picked ? " · " + t("full") : ""),
      );
      btn.classList.toggle("sl-high", picked);
      btn.classList.toggle("sl-bright", k > 8);
      matrix.append(btn);
    }
    const a = catalog[m][n],
      custom = aim
        ? d.points.filter((p) => p.shared[aim - 1] === 3).length
        : null;
    const counts = div("detailtable");
    counts.append(txt(""), txt(t("pairCount")), txt(t("unmatchNow")));
    for (const [key, hits, extra] of [
      ["residual", a[4], d.unmatched[0]],
      ["full", a[5], d.unmatched[1]],
      ["custom", custom, d.extras[aim - 1]],
    ]) {
      counts.append(
        txt(t(key) + (key === "custom" && aim ? " · " + id(aim) : "")),
        bold(hits == null ? "—" : hits + " / " + a[3]),
        bold(extra ?? "—"),
      );
    }
    return div(
      "picker",
      menu,
      matrix,
      info(t("teach", side ? "B" : "A")),
      counts,
    );
  }
  function inspect(d, p) {
    if (!p) return div("inspect", txt(t("empty")), info(t("explain")));
    const control = field(
      "Box",
      t("detail"),
      d.points.map((o) => [
        o.number,
        t("positionId", id(o.number), o.box[3] - o.box[1]),
      ]),
      focus,
      (v) => choosePoint(v),
    );
    const read = div("detail");
    for (const [k, v] of [
      ["residual", p.prev],
      ["full", p.next],
      ["custom", aim ? p.shared[aim - 1] : null],
    ]) {
      if (v != null) read.append(div("badge", txt(t(k)), bold(t("hit" + v))));
    }
    const line = div("box", control, read);
    return div(
      "inspect",
      line,
      info(
        (p.next !== 3 ? t("reason" + p.possible) + " · " : "") + t("explain"),
      ),
    );
  }
  function paint() {
    if (!detail || detail.index !== n || m !== detail.detector) return;
    const d = detail;
    const p =
      d.points.find((o) => o.number === focus) ||
      d.points.find((o) => category(o) < 2) ||
      d.points[0];
    focus = p?.number || 0;
    const plot = diagram(d, p);
    plot.id = "slPlot";
    plot.tabIndex = -1;
    const main = div("visual", plot, selection(d));
    $("Example").replaceChildren(main, inspect(d, p));
    $("Example").setAttribute("aria-busy", "false");
    $("Link").disabled = false;
    $("Study").dataset.ready = "yes";
    const sample = $("LinkMap");
    if (sample) {
      const r = d.view;
      sample.href =
        "zoom.html?study=1&lang=" +
        langs() +
        "&detector=" +
        (m ? "rf" : "yolo") +
        "&band=all&detail=verify&map=" +
        loc(r) +
        "-" +
        id(focus) +
        "#zStudy";
    }
    revealExample();
    sync();
  }

  function revealExample() {
    if (jump) {
      jump = false;
      requestAnimationFrame(() =>
        $("Study").scrollIntoView({ block: "start", behavior: "instant" }),
      );
    }
  }

  function chooseExample(index, idToKeep = "Moment") {
    if (!found.includes(index) || n === index) return;
    n = index;
    focus = 0;
    aim = 0;
    detail = null;
    renderBrowser();
    query();
    $(idToKeep)?.focus({ preventScroll: true });
  }
  function renderBrowser() {
    const entry = field(
      "Filter",
      t("filter"),
      choices.map((k, i) => [i, t(k)]),
      condition,
      (v) => {
        condition = v;
        initial = null;
        aim = 0;
        focus = 0;
        n = -1;
        detail = null;
        openSelection();
        $("Filter")?.focus({ preventScroll: true });
      },
    );
    const stage = div("find", entry);
    const note = div("row", info(t("picked")));
    if (n >= 0) {
      const pos = found.indexOf(n);
      const cameraKey = (j) => catalog[m][j].slice(0, 2).join("/");
      const cameras = new Map();
      for (const j of found) {
        const code = cameraKey(j);
        if (!cameras.has(code)) cameras.set(code, []);
        cameras.get(code).push(j);
      }
      const current = cameras.get(cameraKey(n));
      const options = Array.from(cameras.values(), ([j]) => [
        j,
        pair(catalog[m][j][0]) + " · C" + id(catalog[m][j][1]),
      ]);
      const camera = field("Cam", t("camera"), options, current[0], (v) => {
        const rows = cameras.get(cameraKey(v)),
          time = catalog[m][n][2];
        chooseExample(
          rows.find((j) => catalog[m][j][2] === time) ?? rows[0],
          "Cam",
        );
      });
      const menu = field(
        "Moment",
        t("moment"),
        current.map((j) => [j, t("time", catalog[m][j][2] / 30)]),
        n,
        (v) => chooseExample(v),
      );
      const step = (k, h) =>
        button(k, h === -1 ? "←" : "→", () =>
          chooseExample(found[(pos + h + found.length) % found.length], k),
        );
      const prev = step("Prev", -1),
        next = step("Next", 1);
      for (const [btn, key] of [
        [prev, "before"],
        [next, "after"],
      ]) {
        btn.setAttribute("aria-label", t(key));
        btn.title = t(key);
        btn.disabled = found.length < 2;
      }
      stage.append(
        camera,
        menu,
        div(
          "pager",
          prev,
          txt(t("where", label(pos + 1), label(found.length))),
          next,
        ),
      );
      const open = nav(t("maps"), "zoom.html?lang=" + langs() + "#zStudy");
      open.id = "slLinkMap";
      note.append(open);
    }
    $("Match").replaceChildren(stage, note);
    $("Check").textContent = t("verified", label(catalog[m].length));
  }
  function query() {
    const box = $("Example");
    $("Link").disabled = true;
    delete $("Study").dataset.ready;
    if (n < 0) {
      serial++;
      box.setAttribute("aria-busy", "false");
      const reset = button("ShowAll", t("showAll"), () => {
        switchStudy(m, scope);
        $("Filter")?.focus({ preventScroll: true });
      });
      const options = div("row", reset);
      const alternate = 1 - m;
      if (
        catalog[alternate].some(
          (r) => (scope < 0 || r[0] === scope) && filters[condition](r),
        )
      ) {
        options.append(
          button("Alternate", t("tryOther", Z.names[alternate]), () => {
            m = alternate;
            anchors();
            renderStudy();
            openSelection();
            $("Filter")?.focus({ preventScroll: true });
          }),
        );
      }
      box.replaceChildren(info(t("none")), options);
      $("Study").dataset.ready = "yes";
      revealExample();
      $("Link").disabled = false;
      sync();
      return;
    }
    box.setAttribute("aria-busy", "true");
    if (!box.firstElementChild) box.replaceChildren(info(t("waiting")));
    worker.postMessage({ stamp: ++serial, index: n, detector: m });
  }
  function openSelection() {
    if (!catalog || !worker) return;
    found = [];
    const data = catalog[m];
    data.forEach((r, i) => {
      if ((scope < 0 || r[0] === scope) && filters[condition](r)) found.push(i);
    });
    const named = initial ? found.find((i) => loc(data[i]) === initial) : null;
    if (named == null) {
      focus = 0;
      aim = 0;
    }
    n = named ?? found.find((j) => filters[1](data[j])) ?? found[0] ?? -1;
    initial = null;
    renderBrowser();
    query();
  }
  function stop() {
    serial++;
    clearTimeout(jobTimer);
    worker?.terminate();
    worker = null;
  }
  function fail() {
    stop();
    catalog = null;
    detail = null;
    n = -1;
    checkError = true;
    delete $("Study").dataset.ready;
    $("Check").textContent = t("failed");
    $("Match").replaceChildren();
    $("Example").replaceChildren(button("Retry", t("retry"), start));
    $("Example").setAttribute("aria-busy", "false");
    $("Link").disabled = true;
  }
  function start() {
    stop();
    checkError = false;
    $("Example").replaceChildren();
    $("Check").textContent = t("waiting");
    $("Example").setAttribute("aria-busy", "true");
    $("Link").disabled = true;
    try {
      const agent = new Worker("selector-worker.js");
      worker = agent;
      agent.onmessage = ({ data }) => {
        if (worker !== agent) return;
        if (data.failed) return fail();
        if (data.catalog) {
          clearTimeout(jobTimer);
          catalog = data.catalog;
          openSelection();
        } else if (data.checked)
          $("Check").textContent = t("waiting") + " " + data.checked + " / 2";
        else if (data.detail && data.stamp === serial) {
          detail = data.detail;
          paint();
        }
      };
      agent.onerror = fail;
      jobTimer = setTimeout(fail, 100000);
      agent.postMessage({ report });
    } catch {
      fail();
    }
  }
  function translate() {
    anchors();
    if (pageError) {
      $("Loading").replaceChildren(
        info(t("failed")),
        button("Reload", t("retry"), load),
      );
      return;
    }
    if (!report) {
      $("Loading").textContent = t("load");
      return;
    }
    renderStudy();
    if (checkError) return fail();
    if (catalog) {
      renderBrowser();
      if (detail) paint();
      else query();
    } else $("Check").textContent = t("waiting");
  }
  async function load() {
    if (loading) return;
    loading = true;
    pageError = false;
    translate();
    try {
      const data = await PlumeCore.json("outputs/zoom-selector.json", pin);
      Z.check(
        data.input.plan === R.plan &&
          data.input.parent === Z.plan &&
          data.scale === 15 &&
          data.allFitExcluded === true &&
          data.weightsSHA256 === R.weightsHash &&
          data.models.length === 2 &&
          data.models.every(
            (v) => v.overall.count === 1140 && v.scenes.length === 4,
          ),
      );
      report = data;
    } catch {
      pageError = true;
    }
    loading = false;
    translate();
    if (report) start();
  }
  $("Link").onclick = share;
  matchMedia("(max-width:600px)").addEventListener("change", () => {
    if (detail) paint();
  });
  addEventListener("visionlanguage", translate);
  for (const ev of ["wheel", "pointerdown", "touchstart", "keydown"])
    addEventListener(
      ev,
      () => {
        jump = false;
      },
      { once: true, passive: true, capture: true },
    );
  addEventListener("pagehide", () => {
    clearTimeout(browserTimer);
    clearTimeout(copyTimer);
    stop();
  });
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    initial = catalog && n >= 0 ? loc(catalog[m][n]) : null;
    catalog = null;
    detail = null;
    n = -1;
    jump = false;
    if (report) start();
    else if (!loading) load();
  });
  load();
})();
