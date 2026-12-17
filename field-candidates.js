// Fetch only the pinned aggregate. No media or third-party API calls.
window.mountFieldCandidates = (before) => {
  const digest =
    "033444aa2172ddff0ccdb3cec212eedeec1a251f2cdbb0dfe59f0b1b4b230430";
  const labels = {
    focus: [
      "Development examples · 2 photos and a bridge clip",
      "개발용 예시 · 사진 2장과 교량 공사 영상",
      "開発用の例 · 写真2枚と橋の工事映像",
    ],
    title: [
      "How many new recordings have we accepted for evaluation?",
      "독립 평가용으로 새로 등록한 영상은 몇 편일까요?",
      "独立評価用に新しく登録した映像は何本ですか？",
    ],
    preview: [
      "2 candidate datasets",
      "후보 데이터셋 2종",
      "候補データセット 2件",
    ],
    zero: ["0 accepted", "신규 등록 0편", "新規登録 0本"],
    lead: [
      "The 41 demonstration clips, two additional photos and both campus recordings are excluded. Below we count publisher file entries. We checked the timing of selected files separately.",
      "데모 영상 41편과 별도 사진 2장, 기존 주차장 원본 2편은 제외합니다. 아래는 배포처의 파일 목록을 집계한 결과입니다. 일부 원본의 재생 시각은 따로 검증했습니다.",
      "デモ映像41本と追加の写真2枚、駐車場の元映像2本は除外しました。以下は配布元のファイル一覧の集計です。一部の原本については再生時刻を別に確認しました。",
    ],
    source: ["Production floor · v1", "생산시설 · 1판", "生産現場・第1版"],
    source2: ["Excavation site · v2", "굴착 공사 · 2판", "掘削工事・第2版"],
    listing: ["File entries", "파일 항목", "ファイル項目"],
    unique: ["Distinct hashes", "고유 해시", "異なるハッシュ値"],
    count: ["Count by", "집계 방식", "集計方法"],
    train: ["Training folder", "학습 폴더", "学習フォルダ"],
    test: ["Test folder", "시험 폴더", "テストフォルダ"],
    across: [
      "Hashes in both folders",
      "두 폴더에 공통으로 나타난 해시",
      "両フォルダで共通のハッシュ値",
    ],
    entries: [
      "Publisher entries include repeated files. Switch to distinct SHA-256 hashes to count each value once.",
      "파일 항목에는 같은 파일이 여러 번 포함될 수 있습니다. 고유 해시를 선택하면 같은 SHA-256 값을 한 번만 셉니다.",
      "同じファイルが複数の項目に含まれることがあります。ハッシュ値に切り替えると同じSHA-256を1回だけ数えます。",
    ],
    distinct: [
      "Subtract the shared hashes once. Files can carry multiple labels. Distinct hashes alone cannot establish separate scenes or participants.",
      "양쪽에 나타난 해시는 한 번 뺍니다. 한 파일에 여러 행동이 표시될 수 있습니다. 해시가 달라도 같은 장면이나 참여자가 나올 수 있습니다.",
      "両方にあるハッシュ値を1回差し引きます。1本の映像に複数のラベルが付くこともあります。値が違っても場面や参加者が同じ可能性があります。",
    ],
    archives: ["Archives listed", "압축 파일", "圧縮ファイル"],
    inspected: [
      "Four video archives contain 42 MP4 files. Separate checks found damaged packets in two files. The number of independent recordings is still unknown.",
      "영상 압축 파일 4개에 MP4 파일 42개가 있습니다. 별도 검사에서 파일 2개의 패킷 손상을 확인했습니다. 독립된 촬영본 수는 아직 알 수 없습니다.",
      "映像用の圧縮ファイル4件にMP4が42件入っていました。別の検査で2件にパケットの破損が見つかりました。独立した撮影の件数は未確認です。",
    ],
    inside: ["Inspect the packets", "패킷 검사 보기", "パケットの検査を見る"],
    note: [
      "File inventory · no footage added",
      "파일 목록 · 영상 추가 없음",
      "ファイル一覧・映像の追加なし",
    ],
    clock: ["Check the video clocks", "영상 시각표 비교", "映像の時刻を比較"],
    split: ["Review and split rules", "검토 및 분할 기준", "確認と分割の基準"],
    parking: [
      "Separate study · 11 parking stills",
      "별도 실험 · 주차장 사진 11장",
      "別の試行 · 駐車場の写真11枚",
    ],
    raw: ["Aggregate results · JSON", "집계 결과 JSON", "集計結果のJSON"],
    unavailable: [
      "The file listing could not be verified.",
      "목록 데이터를 검증할 수 없습니다.",
      "ファイル一覧を検証できませんでした。",
    ],
    retry: ["Retry", "다시 시도", "再試行"],
    loading: [
      "Checking the listing…",
      "목록 확인 중…",
      "ファイル一覧を確認中…",
    ],
  };
  const root = document.createElement("details");
  root.id = "field-check";
  root.setAttribute("translate", "no");
  const heading = document.createElement("summary");
  const body = document.createElement("div");
  body.className = "fi-content";
  root.append(heading, body);
  before.before(root);
  window.mountSourceClock?.(before);
  window.mountFieldStreams?.(before);
  window.mountSceneCoverage?.(before);
  let data,
    failed = false,
    active = "unique",
    waiting = false;
  const language = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (k) => labels[k][["en", "ko", "ja"].indexOf(language())];
  function draw() {
    heading.innerHTML =
      "<span>" +
      t("title") +
      "</span><b>" +
      t(data ? "zero" : "preview") +
      "</b>";
    if (!data) {
      body.innerHTML = failed
        ? t("unavailable") +
          ' <button type="button" data-retry>' +
          t("retry") +
          "</button>"
        : t("loading");
      return;
    }
    const { production: p, excavation: x } = data.candidates;
    const code = language() === "en" ? "" : "." + language();
    const md =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/research/field-intake" +
      code +
      ".md";
    body.innerHTML =
      "<p>" +
      t("lead") +
      '</p><div class="fi-list">' +
      '<div class="fi-box"><div class="fi-caption"><a rel="noreferrer" href="https://data.mendeley.com/datasets/xjmtb22pff/1">' +
      t("source") +
      " ↗</a>" +
      '<div class="fi-options" role="group" aria-label="' +
      t("count") +
      '">' +
      ["listing", "unique"]
        .map(
          (k) =>
            '<button type="button" data-by="' + k + '">' + t(k) + "</button>",
        )
        .join("") +
      "</div></div>" +
      '<div class="fi-values" aria-live="polite"></div></div>' +
      '<div class="fi-box"><div class="fi-caption"><a rel="noreferrer" href="https://data.mendeley.com/datasets/xjm2czccx9/2">' +
      t("source2") +
      " ↗</a></div>" +
      '<div class="fi-number">' +
      x.extensions[".rar"] +
      " <small>" +
      t("archives") +
      " · RAR</small></div><p>" +
      t("inspected") +
      ' <a href="#field-streams">' +
      t("inside") +
      "</a>" +
      "</p></div></div>" +
      '<div class="fi-links"><small>' +
      t("note") +
      '</small><a href="' +
      md +
      '">' +
      t("split") +
      ' ↗</a><a href="#source-clock">' +
      t("clock") +
      ' ↓</a><a href="parking.html?lang=' +
      language() +
      '">' +
      t("parking") +
      ' ↗</a><a href="focus.html?lang=' +
      language() +
      '">' +
      t("focus") +
      ' ↗</a><a href="outputs/field-candidates.json" download>' +
      t("raw") +
      " ↓</a></div>";
    update(p);
  }
  function update(p) {
    const k = active === "unique" ? "distinctSHA256" : "entries",
      dedup = k === "distinctSHA256";
    const train = p.partitions.train[k],
      test = p.partitions.test[k];
    for (const b of root.querySelectorAll("[data-by]"))
      b.setAttribute("aria-pressed", String(b.dataset.by === active));
    const count = (label, value) =>
      "<div><span>" + t(label) + "</span><strong>" + value + "</strong></div>";
    const shared = dedup ? p.inBoth : 0,
      span = train + test - shared;
    root.querySelector(".fi-values").innerHTML =
      '<div class="fi-stats">' +
      count("train", train) +
      count("test", test) +
      count(active, p[k]) +
      "</div>" +
      '<div class="fi-bar" aria-hidden="true"><i style="width:' +
      ((train - shared) * 100) / span +
      '%"></i><i style="width:' +
      (shared * 100) / span +
      '%"></i><i style="width:' +
      ((test - shared) * 100) / span +
      '%"></i></div>' +
      '<div class="fi-eq">' +
      train +
      " + " +
      test +
      (dedup ? " − " + shared : "") +
      " = " +
      p[k] +
      (dedup ? " <em>" + t("across") + " · " + shared + "</em>" : "") +
      "</div><p>" +
      t(dedup ? "distinct" : "entries") +
      "</p>";
  }
  async function load() {
    if (data || waiting || !root.open) return;
    failed = false;
    waiting = true;
    draw();
    try {
      const response = await fetch("outputs/field-candidates.json", {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
      });
      if (!response.ok) throw Error();
      const bytes = await response.arrayBuffer();
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      if (
        Array.from(hash, (n) => n.toString(16).padStart(2, "0")).join("") !==
        digest
      )
        throw Error();
      data = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      failed = true;
    }
    waiting = false;
    draw();
  }
  root.addEventListener("toggle", load);
  body.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-retry")) load();
    else if (data && button.dataset.by) {
      active = button.dataset.by;
      update(data.candidates.production);
    }
  });
  function route() {
    if (location.hash === "#field-check") {
      root.open = true;
      requestAnimationFrame(() => root.scrollIntoView({ block: "start" }));
    }
  }
  window.addEventListener("visionlanguage", draw);
  window.addEventListener("hashchange", route);
  draw();
  route();
};
