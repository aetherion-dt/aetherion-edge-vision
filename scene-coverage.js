// Aggregate metadata only. Nothing is fetched until this disclosure is opened.
window.mountSceneCoverage = (before) => {
  const sha =
    "a2f48a115ac5ecccdd6457439c1d094c4a619c7bef213a5d07b3f719dba15f1b";
  const name = "outputs/scene-index.json";
  const repo =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
  const sampleStore = "outputs/site-labels.json";
  const siteDigest =
    "f08979d014e7729d5ad5dc88356e53819ef2c6b744d1b5284cbb062521cde40a";
  const labels = {
    labelGroup: [
      "Images with at least two small boxes around people",
      "작게 찍힌 사람을 표시한 상자가 두 개 이상인 사진",
      "人物を囲む小さな枠が2つ以上ある画像",
    ],
    strict: [
      "Require every box to stay within the image",
      "모든 상자가 경계 안에 있는 사진만",
      "すべての枠が画像内に収まるものに限る",
    ],
    sourceFiles: ["Paired filenames", "사진·주석 파일 쌍", "画像と注釈の組数"],
    eligible: [
      "Usable label files",
      "집계에 남은 주석 파일",
      "集計対象の注釈ファイル",
    ],
    multipleLabels: ["At least two boxes", "상자 두 개 이상", "枠が2個以上"],
    smallLabels: [
      "At least two small boxes",
      "작은 상자 두 개 이상",
      "小さな枠が2個以上",
    ],
    sourceRows: ["Scene rows", "해당 장면 수", "該当シーン数"],
    stageNote: [
      "Small means at most 1/9 of the image height. With the box unchecked, we allow an overrun of up to one millionth of the image dimension. We leave out empty files, unknown categories and larger overruns. The helmet flag is attached to the scene.",
      "사람을 둘러싼 상자의 높이가 사진 높이의 1/9 이하면 작다고 봅니다. 체크를 해제하면 사진의 가로나 세로 길이의 100만분의 1까지 경계를 벗어나도 포함합니다. 빈 파일, 분류를 알 수 없거나 허용 범위를 넘는 주석이 있는 파일은 제외합니다. 안전모 항목은 장면 전체에 해당합니다.",
      "小さな枠の高さは画像の高さの9分の1以下です。チェックを外すと縦・横の各寸法の100万分の1まで境界のはみ出しを許容します。空ファイル、分類不明の行やそれ以上のはみ出しを含むファイルは除外します。ヘルメットの記載はシーン全体のものです。",
    ],
    extraLabels: ["Label checks", "주석 검증", "注釈の検証"],
    labelFlag: [
      "Candidate images by helmet field",
      "후보 사진의 안전모 항목",
      "ヘルメット欄別の候補画像数",
    ],
    labelSkip: ["Files set aside", "보류·빈 파일", "保留・空ファイル"],
    hint: [
      "Uses the setting selected above. No pixels were used for this count.",
      "위에서 선택한 촬영 환경을 적용합니다. 이 집계에는 사진을 불러오지 않았습니다.",
      "上で選んだ撮影環境を適用します。この集計では画像を読み込んでいません。",
    ],
    title: [
      "Which scenes merit a closer look?",
      "어떤 장면을 먼저 살펴볼까요?",
      "どの場面から確認すべきか",
    ],
    pill: ["4 source records", "자료 4종", "データ4件"],
    intro: [
      "These counts come from file lists, a workbook and camera annotations. They help select footage for review. No new recordings have been approved for independent evaluation.",
      "배포 목록과 장면표, 카메라별 주석에서 검토할 후보를 추렸습니다. 독립 평가용으로 새로 승인한 영상은 아직 없습니다.",
      "配布一覧、シーン表、カメラ別のアノテーションから、確認する候補を絞りました。独立評価用に新たに承認した映像はまだありません。",
    ],
    table: [
      "Construction · scene records",
      "산업현장 · 장면표",
      "作業現場のシーン表",
    ],
    people: ["At least 2 people", "사람 2명 이상", "2人以上の記載"],
    type: ["Setting", "촬영 환경", "撮影環境"],
    both: ["Both settings", "전체", "両方"],
    site: ["Construction site", "건설 현장", "建設現場"],
    workshop: ["Workshop", "작업장", "作業場"],
    rows: ["Workbook rows", "전체 행", "シーンの行数"],
    numeric: ["Image count given", "이미지 수 기재", "画像数の記載あり"],
    flag: ["Helmet field", "안전모 항목", "ヘルメット欄"],
    yes: ["Yes", "예", "あり"],
    no: ["No", "아니요", "なし"],
    interference: [
      "Rows noting image interference",
      "화면 방해 요인이 기재된 행",
      "映像の乱れに関する記載",
    ],
    caution: [
      "The helmet field describes a scene. It cannot tell us whether a particular worker is wearing a helmet. Rows without an image count are left out of the last two steps.",
      "안전모 항목은 장면 전체에 대한 설명입니다. 개인별 착용 여부는 알 수 없습니다. 이미지 수가 없는 행은 두 번째 단계부터 제외했습니다.",
      "ヘルメット欄は場面全体の説明です。一人ひとりの着用状況は分かりません。画像数のない行は2段目から除外しました。",
    ],
    campus: [
      "Campus · camera files",
      "캠퍼스 · 카메라별 파일",
      "大学構内のカメラ別ファイル",
    ],
    pair: [
      "Two or more person annotations overlap in time",
      "사람 주석 두 개 이상이 시간상 겹침",
      "人の項目が2件以上重なる",
    ],
    triple: [
      "A car entry also overlaps",
      "자동차 항목도 함께 겹침",
      "車の項目も同時に重なる",
    ],
    views: ["Camera files", "카메라 파일", "カメラ別ファイル"],
    blank: [
      "Blank categories among object entries",
      "전체 객체 항목 중 분류 공란",
      "全物体のうち分類が空欄の項目",
    ],
    setting: ["Scripted scene", "재연 시나리오", "撮影シナリオ"],
    all: ["Both", "두 시나리오", "両方"],
    first: ["Scene 1", "시나리오 1", "シナリオ1"],
    second: ["Scene 2", "시나리오 2", "シナリオ2"],
    include: [
      "Include views with padding or lower resolution",
      "검은 화면 보충·저해상도 이력이 있는 파일도 포함",
      "黒い補完フレームや低解像度の映像も含める",
    ],
    removed: [
      "Excluded camera files",
      "제외한 카메라 파일",
      "除外したファイル数",
    ],
    campusNote: [
      "Two staged scenes at one site. Each file is counted once when labelled rows overlap for a positive length of time. Rows can repeat a person. The views include areas beyond the car park.",
      "한 장소에서 두 시나리오를 재연했습니다. 같은 파일에서 해당 항목의 시간 구간이 겹치면 파일을 한 번만 셉니다. 같은 사람이 여러 번 표시될 수 있고 주차장 밖을 비추는 화면도 있습니다.",
      "同じ場所で2つのシナリオを撮影しました。該当項目の時間帯が重なるファイルを1回だけ数えます。同じ人が複数回現れることがあり、駐車場以外の映像も含まれます。",
    ],
    worker: [
      "Worker tracking · v1",
      "건설 작업자 추적 · 1판",
      "作業員の追跡・第1版",
    ],
    hashes: [
      "MP4 listings → distinct MD5 values",
      "MP4 항목 → 서로 다른 MD5 값",
      "MP4の項目 → 異なるMD5値",
    ],
    hashNote: [
      "Two groups have repeated checksums. The number of independent recordings is still unknown.",
      "두 그룹에서 체크섬이 반복됩니다. 독립적인 원본 영상 수는 아직 알 수 없습니다.",
      "2組でチェックサムが重複しています。独立した撮影の件数は未確認です。",
    ],
    corridor: [
      "Corridor · GICEDCAM 1.0",
      "복도 · GICEDCAM 1.0",
      "廊下・GICEDCAM 1.0",
    ],
    listed: ["Listing only", "목록만 확인", "一覧のみ確認"],
    purpose: [
      "The record lists CC BY 4.0. The author also specifies research use. No footage was retrieved.",
      "배포 항목은 CC BY 4.0이고 저자는 연구 목적을 따로 명시했습니다. 영상은 받지 않았습니다.",
      "配布情報にはCC BY 4.0とあり、著者は研究目的とも明記しています。映像は取得していません。",
    ],
    links: [
      "How we counted and credited sources",
      "집계 방법과 출처",
      "集計方法と出典",
    ],
    pilot: ["File duplication check", "파일 중복 검사", "ファイルの重複確認"],
    share: [
      "Copy this selection",
      "이 조건의 링크 복사",
      "この条件のリンクをコピー",
    ],
    copied: ["Copied", "복사했습니다", "コピーしました"],
    loading: [
      "Checking the aggregate…",
      "집계 파일 확인 중…",
      "集計ファイルを確認中…",
    ],
    failed: [
      "The aggregate could not be verified.",
      "집계 파일을 검증할 수 없습니다.",
      "集計ファイルを検証できませんでした。",
    ],
    again: ["Retry", "다시 확인", "再試行"],
  };
  const root = document.createElement("details");
  root.id = "source-audit";
  root.setAttribute("translate", "no");
  const caption = document.createElement("summary");
  const panel = document.createElement("div");
  panel.className = "sc-container";
  const spoken = document.createElement("div");
  spoken.className = "sc-sr";
  spoken.setAttribute("role", "status");
  root.append(caption, panel, spoken);
  before.before(root);
  const lang = () =>
    ["ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (key) => labels[key][{ en: 0, ko: 1, ja: 2 }[lang()]];
  const fmt = (n) => n.toLocaleString(lang());
  const types = ["both", "site", "workshop"],
    scenes = ["all", "first", "second"];
  const query = new URL(location.href).searchParams;
  let setting = types.find((k) => query.get("place") === k) || "both";
  let scene = scenes.find((k) => query.get("campus") === k) || "all";
  let include = query.get("limited") === "1";
  let record = null,
    busy = false,
    failed = false,
    siteLabels = null;
  let strict = query.get("edge") !== "tolerant";
  function link() {
    const u = new URL(location.pathname, location.href);
    u.search = new URLSearchParams({
      lang: lang(),
      place: setting,
      campus: scene,
      limited: include ? "1" : "0",
    });
    if (!strict) u.searchParams.set("edge", "tolerant");
    u.hash = "source-audit";
    return u;
  }
  function source(id, title) {
    return `<a href="https://zenodo.org/records/${id}" rel="noreferrer">${title} ↗</a>`;
  }
  function picker(k, opts, pick) {
    return `<div class="sc-picker" role="group" aria-label="${t(k)}">
       ${opts.map((v) => `<button type="button" aria-pressed="${v === pick}" data-sc-type="${k}" data-sc-option="${v}">${t(v)}</button>`).join("")}</div>`;
  }
  function funnel(values) {
    return `<div class="sc-stack">${values
      .map(
        ([k, n]) => `<div class="sc-line" data-sc-field="${k}">
      <span>${t(k)}</span><b>${fmt(n)}</b>
      <i aria-hidden="true"><u style="width:${((n / values[0][1]) * 100).toFixed(3)}%"></u></i></div>`,
      )
      .join("")}</div>`;
  }
  function parts() {
    const w = record.construction;
    const a = setting === "both" ? w : w[setting];
    const rows = record.campus.filter(
      (r, i) => scene === "all" || i + 1 === scenes.indexOf(scene),
    );
    const name = include ? "listed" : "filtered";
    const value = (k) => rows.reduce((n, r) => n + r[name][k], 0);
    const excluded = include ? 0 : rows.reduce((n, r) => n + r.excluded, 0);
    return { a, value, excluded };
  }

  function labelSummary() {
    const mode = strict ? "strict" : "tolerant";
    const row = siteLabels.rows.find(
      (r) => r.place === setting && r.mode === mode,
    );
    const plan = [
      ["sourceFiles", "files"],
      ["eligible", "usable"],
      ["multipleLabels", "pair"],
      ["smallLabels", "smallPair"],
      ["sourceRows", "groups"],
    ];
    return `<section id="sc-small" aria-labelledby="sc-label-head">
      <div class="sc-head"><h3 id="sc-label-head">${t("labelGroup")} · ${t(setting)}</h3><small>v2　·　CC BY-SA 4.0</small></div>
      <div class="sc-path">${plan.map(([k, field]) => `<div><small>${t(k)}</small><b data-sc-small="${field}">${fmt(row[field])}</b></div>`).join("")}</div>
      <div class="sc-box-row">
        <label for="sc-boundary"><input id="sc-boundary" type="checkbox" ${strict ? "checked" : ""}>${t("strict")}</label>
        <span id="sc-skipped">${t("labelSkip")}　<b>${fmt(row.excluded)} + ${fmt(row.empty)}</b></span>
        <span id="sc-sceneTag">${t("labelFlag")}　<b>${t("yes")} ${row.helmetYes} · ${t("no")} ${row.helmetNo}</b></span>
      </div>
      <p>${t("hint")} ${t("stageNote")}</p>
      <small>Waurich et al. (2025) · <a href="${repo}research/site-labels${lang() === "en" ? "" : "." + lang()}.md">${t("extraLabels")} ↗</a> · <a href="${sampleStore}">JSON ↗</a></small>
    </section>`;
  }
  function paint() {
    caption.innerHTML = `<span>${t("title")}</span><b>${t("pill")}</b>`;
    if (!record) {
      panel.innerHTML = failed
        ? `<p role="alert">${t("failed")} <button type="button" id="sc-retry">${t("again")}</button></p>`
        : `<p role="status">${t("loading")}</p>`;
      return;
    }
    const { a, value, excluded } = parts();
    const sub = lang() === "en" ? "" : "." + lang();
    const w = record.workers;
    panel.innerHTML = `<p class="sc-lead">${t("intro")}</p>
      <div class="sc-grid">
        <section id="sc-work" aria-labelledby="sc-work-title">
           <div class="sc-head"><h3 id="sc-work-title">${t("table")}</h3><small>v2　·　CC BY-SA 4.0</small></div>
           ${picker("type", types, setting)}
           ${funnel([
             ["rows", a.rows],
             ["numeric", a.reported],
             ["people", a.multiple],
           ])}
           <div class="sc-metrics">
             <div>${t("flag")}<b id="sc-flag">${t("yes")} ${a.helmetYes}　·　${t("no")} ${a.helmetNo}</b></div>
             <div>${t("interference")}<b id="sc-visual">${a.interference} / ${a.multiple}</b></div>
           </div>
           <p>${t("caution")}</p>
           <small>${source("14884208", "Waurich et al. (2025)")}</small>
        </section>
        <section id="sc-campus" aria-labelledby="sc-campus-title">
          <div class="sc-head"><h3 id="sc-campus-title">${t("campus")}</h3><small>ToCaDa 2.0.0　·　CC BY 4.0</small></div>
          ${picker("setting", scenes, scene)}
          ${funnel([
            ["views", value("views")],
            ["pair", value("pair")],
            ["triple", value("pairAndCar")],
          ])}
          <div class="sc-metrics">
            <div>${t("removed")}<b id="sc-omitted">${excluded}</b></div>
            <div>${t("blank")}<b id="sc-empty">${fmt(value("blank"))} / ${fmt(value("rows"))}</b></div>
          </div>
          <label for="sc-exception"><input type="checkbox" id="sc-exception" ${include ? "checked" : ""}>${t("include")}</label>
          <p>${t("campusNote")}</p>
          <small>${source("3697806", "Malon et al. (2018)")}</small>
        </section>
        ${labelSummary()}
        <section class="sc-extra" aria-labelledby="sc-tracking-title">
          <h3 id="sc-tracking-title">${t("worker")}</h3>
          <div><b>${w.entries} → ${w.distinctMD5}</b><span>${t("hashes")}</span></div>
          <p>${t("hashNote")}</p>
          <small>${source("1218695", "Konstantinou et al. (2018)")} · CC BY 4.0</small>
        </section>
        <section class="sc-extra" aria-labelledby="sc-corridor-title">
          <h3 id="sc-corridor-title">${t("corridor")}</h3>
          <div><b>${t("listed")}</b></div>
          <p>${t("purpose")}</p>
          <small>${source("15817431", "Honarparvar (2025)")}</small>
        </section>
      </div>
      <div class="sc-links">
        <a href="${repo}research/scene-audit${sub}.md">${t("links")} ↗</a>
        <a href="${name}">JSON ↗</a>
        <a href="#field-check">${t("pilot")} ↑</a>
        <button id="sc-share" type="button">${t("share")}</button>
      </div>`;
  }
  function apply(selector) {
    const u = link();
    history.replaceState(history.state, "", u);
    paint();
    panel.querySelector(selector).focus({ preventScroll: true });
    const { a, value } = parts();
    spoken.textContent = [
      t(setting),
      t("people") + " " + a.multiple,
      t(scene),
      t("views") + " " + value("views"),
      t("triple") + " " + value("pairAndCar"),
      t("smallLabels") +
        " " +
        panel.querySelector('[data-sc-small="smallPair"]').textContent,
    ].join(", ");
  }
  async function load() {
    if (!root.open || record || busy) return;
    const retry = failed;
    busy = true;
    failed = false;
    paint();
    try {
      const read = async (file, digest) => {
        const response = await fetch(file, {
          credentials: "omit",
          cache: "no-store",
          referrerPolicy: "no-referrer",
        });
        if (!response.ok) throw Error();
        const bytes = await response.arrayBuffer();
        const hash = new Uint8Array(
          await crypto.subtle.digest("SHA-256", bytes),
        );
        if (
          Array.from(hash, (n) => n.toString(16).padStart(2, "0")).join("") !==
          digest
        )
          throw Error();
        return JSON.parse(new TextDecoder().decode(bytes));
      };
      [record, siteLabels] = await Promise.all([
        read(name, sha),
        read(sampleStore, siteDigest),
      ]);
    } catch {
      failed = true;
    }
    busy = false;
    paint();
    if (retry && root.open)
      (panel.querySelector("button") || caption).focus({ preventScroll: true });
  }
  panel.onclick = async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "sc-retry") return load();
    if (!record) return;
    const key = b.dataset.scOption;
    if (types.includes(key) || scenes.includes(key)) {
      if (types.includes(key)) setting = key;
      else scene = key;
      apply(`[data-sc-option="${key}"]`);
    } else if (b.id === "sc-share") {
      const url = link().href;
      try {
        await navigator.clipboard.writeText(url);
        b.textContent = t("copied");
        spoken.textContent = t("copied");
      } catch {
        let input = panel.querySelector("#sc-href");
        if (!input) {
          input = document.createElement("input");
          input.id = "sc-href";
          input.readOnly = true;
          input.setAttribute("aria-label", t("share"));
          b.after(input);
        }
        input.value = url;
        input.focus();
        input.select();
      }
    }
  };
  panel.onchange = (e) => {
    if (e.target.id === "sc-boundary" && record) {
      strict = e.target.checked;
      apply("#sc-boundary");
    }
    if (e.target.id === "sc-exception" && record) {
      include = e.target.checked;
      apply("#sc-exception");
    }
  };
  root.addEventListener("toggle", load);
  function route() {
    if (location.hash === "#source-audit") {
      root.open = true;
      requestAnimationFrame(() => root.scrollIntoView({ block: "start" }));
    }
  }
  window.addEventListener("visionlanguage", () => {
    spoken.textContent = "";
    paint();
  });
  window.addEventListener("hashchange", route);
  paint();
  route();
};
