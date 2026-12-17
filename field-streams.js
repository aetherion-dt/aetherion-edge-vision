// Aggregate video transport checks. The diagram is synthetic and makes no media requests.
window.mountFieldStreams = (before) => {
  const pin =
    "70c346ec9de6527e94a3eb5fa0e6d11f341a90584584c18fb90cabc5f481579d";
  const src = "outputs/field-streams.json",
    docs =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/field-streams";
  const langs = ["en", "ko", "ja"];
  const lang = () =>
    langs.includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (k) => window.evStreamsWords[k][langs.indexOf(lang())];
  const root = document.createElement("details"),
    title = document.createElement("summary"),
    body = document.createElement("div");
  root.id = "field-streams";
  root.setAttribute("translate", "no");
  body.className = "fs-content";
  root.append(title, body);
  before.before(root);
  const readOrder = [0, 4, 1, 2, 3],
    display = [0, 1, 2, 3, 4];
  const active = () => location.hash === "#field-streams";
  const init = () => {
    const q = new URLSearchParams(location.search);
    const pick = (key, d) =>
      /^[0-4]$/.test(q.get(key) || "") ? Number(q.get(key)) : d;
    return { pack: pick("archive", 0), sample: pick("frame", 4) };
  };
  let info = null,
    loading = false,
    failed = false,
    state = init();
  const lookup = (key) => body.querySelector("#fs" + key);
  function updateRoute() {
    const u = new URL(location.href);
    if (root.open) {
      u.hash = root.id;
      u.searchParams.set("archive", state.pack);
      u.searchParams.set("frame", state.sample);
    } else if (active()) {
      u.hash = "";
      u.searchParams.delete("archive");
      u.searchParams.delete("frame");
    } else return;
    try {
      history.replaceState(history.state, "", u);
    } catch {}
  }
  function draw() {
    title.innerHTML = `<span>${t("title")}</span><b>${t("tag")}</b>`;
    if (!info) {
      body.innerHTML = failed
        ? `<p role="alert">${t("error")} <button type="button" id="fsRetry">${t("again")}</button></p>`
        : `<p role="status">${t("loading")}</p>`;
      return;
    }
    const suffix = lang() === "en" ? "" : "." + lang();
    const tiles = (arr, label) =>
      `<div class="fs-tiles" role="group" aria-label="${t(label)}">${arr.map((n, i) => `<button type="button" data-frame="${n}" aria-label="${t(label)} · ${t("position")} ${i + 1} · ${n * 40} ms"><strong>${n * 40}</strong> <small>ms</small></button>`).join("")}</div>`;
    const paths = readOrder
      .map(
        (n, i) =>
          `<path data-track="${n}" d="M${10 + i * 20} 0 C${10 + i * 20} 48, ${10 + n * 20} 52, ${10 + n * 20} 100" vector-effect="non-scaling-stroke" />`,
      )
      .join("");
    body.innerHTML = `<div class="fs-label"><h2>${t("open")}</h2><div role="group" aria-label="${t("legend")}" class="fs-filter">${display.map((i) => `<button data-pack="${i}" aria-label="${i ? t("archive") + " " + i : t("all")}" type="button">${i ? "0" + i : t("all")}</button>`).join("")}</div></div>
 <div id="fsSummary" class="fs-stats" aria-live="polite" aria-atomic="true"></div>
 <div class="fs-grid">
 <article><div class="fs-strip"><h3>${t("diagnostic")}</h3><span>${t("example")}</span></div>
 <div class="fs-flow"><div class="fs-strip"><span>${t("sequence")}</span><strong id="fsRead"></strong></div>${tiles(readOrder, "sequence")}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>
 ${tiles(display, "view")}<div class="fs-strip"><span>${t("view")}</span><strong id="fsView"></strong></div></div>
 <p>${t("explain")}</p></article>
 <article><h3>${t("inventory")}</h3><div id="fsMetrics"></div>
 <p id="fsNote"></p><p class="fs-limit">${t("note")}</p></article>
 </div>
 <div class="fs-footer"><p>${t("limit")}</p><div><a href="${docs + suffix}.md" rel="noreferrer">${t("docs")} ↗</a>
 <a href="${src}">${t("json")} ↗</a></div></div>`;
    refresh();
  }
  function refresh() {
    if (!info) return;
    const d = state.pack ? info.perArchive[state.pack - 1] : info.totals;
    for (const b of body.querySelectorAll("[data-pack]"))
      b.setAttribute("aria-pressed", Number(b.dataset.pack) === state.pack);
    lookup("Summary").innerHTML = [
      ["streams", d.distinctStreams],
      ["pass", d.gates.eligible],
      ["queue", d.candidateLimit],
      ["accepted", info.registered],
    ]
      .map(([k, v]) => `<div><b>${v}</b><span>${t(k)}</span></div>`)
      .join("");
    lookup("Metrics").innerHTML = [
      ["read", d.strict, true],
      ["sorted", d.ordered, true],
      ["packet", d.packets],
      ["damaged", d.damagedPackets],
      ["drop", d.gates.damaged],
      ["small", d.gates.size],
    ]
      .map(
        ([k, v, withBase]) =>
          `<div class="fs-item" data-name="${k}"><span>${t(k)}</span><b>${v.toLocaleString("en-US")}${withBase ? " / " + d.distinctStreams : ""}</b></div>`,
      )
      .join("");
    lookup("Note").textContent = d.reordered
      ? t("normal").replaceAll("{r}", d.reordered)
      : t("quarantine");
    focus();
  }
  function focus() {
    for (const b of body.querySelectorAll("[data-frame]"))
      b.setAttribute("aria-pressed", Number(b.dataset.frame) === state.sample);
    for (const path of body.querySelectorAll("path"))
      path.classList.toggle(
        "fs-hot",
        Number(path.dataset.track) === state.sample,
      );
    const hot = body.querySelector(".fs-hot");
    hot.parentNode.append(hot);
    lookup("Read").textContent =
      t("position") + " " + (readOrder.indexOf(state.sample) + 1);
    lookup("View").textContent = t("position") + " " + (state.sample + 1);
  }
  async function hydrate() {
    if (!root.open || loading || info) return;
    loading = true;
    failed = false;
    draw();
    try {
      const res = await fetch(src, {
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!res.ok) throw Error();
      const bytes = await res.arrayBuffer();
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      if (
        [...hash].map((n) => n.toString(16).padStart(2, "0")).join("") !== pin
      )
        throw Error();
      info = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      failed = true;
    }
    loading = false;
    draw();
  }
  function route() {
    if (!active()) return;
    state = init();
    root.open = true;
    refresh();
    requestAnimationFrame(() => {
      if (root.open && active()) root.scrollIntoView({ block: "start" });
    });
  }
  body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "fsRetry") return hydrate();
    if (!info) return;
    if (b.dataset.pack !== undefined) {
      state.pack = Number(b.dataset.pack);
      refresh();
    } else if (b.dataset.frame !== undefined) {
      state.sample = Number(b.dataset.frame);
      focus();
    } else return;
    updateRoute();
  });
  root.addEventListener("toggle", () =>
    root.open ? hydrate() : updateRoute(),
  );
  window.addEventListener("visionlanguage", draw);
  window.addEventListener("hashchange", route);
  window.addEventListener("popstate", route);
  draw();
  route();
};
