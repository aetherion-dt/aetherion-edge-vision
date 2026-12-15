// Each study owns its state. Share only the enumerated public settings.
(() => {
  const byId = (id) => document.getElementById(id);
  const header = byId("inputsNav"),
    body = byId("inputsBody");
  const initialLanguage = new URL(location.href).searchParams.get("lang");
  const languages = ["en", "ko", "ja"];
  const localization = () => {
    if (!window.visionText && languages.includes(initialLanguage))
      return initialLanguage;
    return languages.includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  };
  const t = (k) =>
    window.inputLabels[k][{ en: 0, ko: 1, ja: 2 }[localization()]];
  const fmt = (v) =>
    Number.isFinite(v) ? Number(v).toLocaleString(localization()) : "—";
  const fixed = (v, d = 1) => (Number.isFinite(v) ? Number(v).toFixed(d) : "—");
  const pct = (v, n = 1) => (n ? fixed((100 * v) / n) + "%" : "—");
  const git =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
  const doc = (name) =>
    git +
    "docs/" +
    name +
    (localization() === "en" ? "" : "." + localization()) +
    ".md";
  const json = async (path) => {
    const res = await fetch("outputs/" + path + ".json");
    if (!res.ok) throw Error();
    return res.json();
  };
  const studies = {
    scale: window.inputScaleStudy,
    video: window.inputVideoStudy,
    actions: window.inputActionStudy,
    alerts: window.inputAlertStudy,
  };
  const options = new URL(location.href).searchParams;
  const choose = (key, values, fallback) =>
    values.find((v) => String(v) === options.get(key)) ?? fallback;
  const view = choose(
    "view",
    Object.keys(studies).filter((k) => studies[k]),
    "scale",
  );
  const study = studies[view];
  let ready = false,
    failed = false;
  const pick = (
    id,
    label,
    items,
    v,
  ) => `<label class="picker"><span>${t(label)}</span>
    <select id="${id}">${items.map(([key, name]) => `<option value="${key}"${key === v ? " selected" : ""}>${name}</option>`).join("")}</select></label>`;
  const buttons = (key, label, items, v) =>
    `<div class="picker"><span>${t(label)}</span><div class="pillGroup" role="group" aria-label="${t(label)}">${items.map(([k, name]) => `<button type="button" data-switch="${key}" data-value="${k}" aria-pressed="${k === v}">${name}</button>`).join("")}</div></div>`;
  const href = () => {
    const out = new URL("inputs.html", location.href);
    out.search = new URLSearchParams({
      view,
      lang: localization(),
      ...study.params(),
    });
    return out;
  };
  function sync() {
    // Translation files load asynchronously. A quick JSON response must
    // never overwrite the requested or previously stored language.
    if (!window.visionText) return;
    const out = href();
    if (["#files", "#counts", "#observations"].includes(location.hash))
      out.hash = location.hash;
    history.replaceState(history.state, "", out);
    byId("copySelection").textContent = t(study.shareLabel?.() ?? "share");
    byId("shareAddress")?.remove();
  }
  async function copy() {
    const url = href().href;
    try {
      await navigator.clipboard.writeText(url);
      byId("copySelection").textContent = t("copied");
    } catch {
      let box = byId("shareAddress");
      if (!box) {
        box = document.createElement("input");
        box.readOnly = true;
        box.id = "shareAddress";
        box.setAttribute("aria-label", t("share"));
        header.append(box);
      }
      box.value = url;
      box.select();
    }
  }
  function save(filename, rows) {
    const csv = rows
      .map((row) =>
        row
          .map((value) => '"' + String(value ?? "").replaceAll('"', '""') + '"')
          .join(","),
      )
      .join("\r\n");
    const file = new Blob([csv + "\r\n"], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.download = filename + ".csv";
    a.href = URL.createObjectURL(file);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const ui = {
    byId,
    body,
    lang: localization,
    t,
    fmt,
    fixed,
    pct,
    doc,
    git,
    json,
    choose,
    pick,
    buttons,
    sync,
    save,
  };
  function paint() {
    const lang = localization();
    document.title = t("page") + " · Aetherion Edge Vision";
    header.innerHTML = `<nav aria-label="${t("switcher")}">${Object.entries(
      studies,
    )
      .filter(([, s]) => s)
      .map(
        ([k, s]) =>
          `<a href="inputs.html?view=${k}&amp;lang=${lang}" ${k === view ? 'aria-current="page"' : ""}>${t(k)}</a>`,
      )
      .join("")}</nav>
    <button type="button" id="copySelection" aria-live="polite" ${ready ? "" : "disabled"}>${t("share")}</button>`;
    byId("copySelection").onclick = copy;
    body.setAttribute("aria-busy", String(!ready && !failed));
    if (!ready) {
      body.innerHTML = failed
        ? `<div class="paper" role="alert"><h1>${t("page")}</h1><p>${t("failed")}</p><button id="retryLab">${t("retry")}</button> <a href="outputs/${study.source}.json">JSON ↗</a></div>`
        : `<p role="status">${t("loading")}</p>`;
      if (failed) byId("retryLab").onclick = load;
      return;
    }
    study.render(ui);
  }
  async function load() {
    failed = ready = false;
    paint();
    try {
      await study.load(ui);
      ready = true;
      paint();
      if (["#files", "#counts", "#observations"].includes(location.hash))
        byId(location.hash.slice(1))?.scrollIntoView();
    } catch {
      failed = true;
      ready = false;
      paint();
    }
  }
  window.addEventListener("visionlanguage", paint);
  load();
})();
