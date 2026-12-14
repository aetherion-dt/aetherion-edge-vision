(() => {
  const $ = (k) => document.getElementById(k);
  const titles = {
    berlin: "베를린 도로",
    night: "야간 도로",
    junction: "원거리 교차로",
    works: "공사장 · 안전모",
    site: "작업자 · 안전모 미착용",
    helmet: "안전모 착용",
    hall: "역 통로",
    parking: "주차장",
    fall: "연출 쓰러짐",
    ppe: "앉기",
    pickup: "물건 줍기",
    paired: "합성 · 쓰러짐과 줍기",
    fire: "작은 불꽃",
    burn: "건물 소방 훈련",
    crowd: "시부야 군중",
    crossing: "시부야 원거리 보행",
  };
  const labels = [
    "공사장 안전모",
    "야외 주차장",
    "기차역 통로",
    "혼잡한 횡단보도",
    "야간 차량",
    "건물 소방 훈련",
    "파란 타일 방",
    "작은 불꽃",
  ];
  let test, search, audit, checks, current;
  function tab(k) {
    if (!["scores", "checks", "search"].includes(k)) k = "scores";
    for (const b of document.querySelectorAll("[data-tab]")) {
      const on = b.dataset.tab === k;
      b.setAttribute("aria-pressed", on);
      $(b.dataset.tab).hidden = !on;
    }
    history.replaceState(null, "", "#" + k);
  }
  const pct = (n, d) => (d ? ((100 * n) / d).toFixed(1) + "%" : "—");
  function chart() {
    const cases = test.test
      .map((r, i) => ({ ...r, i }))
      .filter((r) => !+$("subject").value || r.subject === +$("subject").value);
    const start = $("condition").selectedIndex * 4;
    $("bars").replaceChildren();
    $("matrix").replaceChildren();
    test.scores.slice(start, start + 4).forEach((s, i) => {
      const a = { tp: 0, fp: 0, fn: 0, tn: 0, hold: 0 };
      for (const r of cases) {
        const v = s.predictions[r.i],
          code =
            v === null
              ? "hold"
              : v
                ? r.label
                  ? "tp"
                  : "fp"
                : r.label
                  ? "fn"
                  : "tn";
        a[code]++;
        if (i === $("model").selectedIndex) {
          const b = document.createElement("button");
          b.textContent = { hold: "?", tp: "✓", tn: "✓", fp: "+", fn: "−" }[
            code
          ];
          b.className = code[0] === "t" ? "ok" : "bad";
          b.title = r.id;
          b.setAttribute("aria-label", r.id + " " + b.textContent);
          b.onclick = () => {
            $("info").textContent =
              r.id +
              " · 방 " +
              r.room +
              " / 정답 " +
              (r.label ? "쓰러짐" : "일상") +
              " / 예측 " +
              (v === null ? "보류" : v ? "쓰러짐" : "일상");
          };
          $("matrix").append(b);
        }
      }
      const card = document.createElement("div");
      card.className = "model";
      card.innerHTML =
        '<div class="flex"><b>' +
        $("model").options[i].textContent +
        '</b><span class="stats">정밀도 ' +
        pct(a.tp, a.tp + a.fp) +
        "　재현율 " +
        pct(a.tp, cases.filter((c) => c.label).length) +
        '</span></div><div class="meter"><i style="width:' +
        pct(a.tp, cases.length) +
        '"></i><i style="width:' +
        pct(a.fp, cases.length) +
        '"></i></div><small>검출 ' +
        a.tp +
        "　오탐 " +
        a.fp +
        "　놓침 " +
        a.fn +
        "　정상 " +
        a.tn +
        "　보류 " +
        a.hold +
        "</small>";
      $("bars").append(card);
    });
    ($("matrix").querySelector(".bad") || $("matrix").firstChild).click();
  }
  function inspect(k) {
    current = k;
    for (const b of $("results").children)
      b.classList.toggle("chosen", b.dataset.id === k);
    $("captionTitle").textContent = titles[k];
    $("proof").src = "media/" + k + ".jpg";
    $("watch").href = ["crowd", "crossing"].includes(k)
      ? "compare.html?clip=" + k
      : ["works", "parking", "hall", "paired"].includes(k)
        ? "field.html?clip=" + k
        : "./#" + (k === "ppe" ? "sit" : k);
    const item = audit?.captions[k];
    $("show").disabled = !item;
    $("comment").hidden = !item || !$("show").checked;
    $("gen").textContent = item?.text || "";
    $("warning").textContent = item?.warning
      ? "검토 보류 · " + item.warning
      : "검토 대상 · 자동 설명";
    $("cost").textContent = item ? item.ms + " ms · 로컬 사전 생성" : "";
  }
  function results(seed) {
    const q = search.queries[$("query").selectedIndex],
      words = $("words").value.trim().toLowerCase();
    const ids = words
      ? Object.keys(titles).filter((k) =>
          [titles[k], k, ...(window.visionLabels?.[titles[k]] || [])]
            .join(" ")
            .toLowerCase()
            .includes(words),
        )
      : seed
        ? search.similar[seed].slice(0, 5)
        : q.ranked.slice(0, 5);
    $("ranktitle").textContent = words
      ? "제목 필터 · " + ids.length + "건"
      : seed
        ? titles[seed] + " 유사 장면"
        : q.q;
    $("results").replaceChildren();
    for (const k of ids) {
      const b = document.createElement("button");
      b.dataset.id = k;
      const img = new Image();
      img.src = "media/" + k + ".jpg";
      img.alt = "";
      b.append(img, titles[k]);
      b.onclick = () => inspect(k);
      $("results").append(b);
    }
    $("captionTitle").parentElement.hidden = !ids.length;
    if (ids.length) inspect(ids[0]);
  }
  async function init() {
    const load = async (k) => {
      const r = await fetch("outputs/" + k + ".json");
      if (!r.ok) throw Error();
      return r.json();
    };
    [test, search, audit, checks] = await Promise.all([
      load("locked"),
      load("retrieval"),
      load("captions").catch(() => null),
      load("checks"),
    ]);
    for (const b of document.querySelectorAll("[data-tab]"))
      b.onclick = () => tab(b.dataset.tab);
    for (const id of ["model", "subject", "condition"]) $(id).onchange = chart;
    labels.forEach((name, i) => $("query").add(new Option(name, i)));
    $("query").onchange = () => {
      $("words").value = "";
      results();
    };
    $("words").oninput = () => results();
    $("similar").onclick = () => {
      $("words").value = "";
      results(current);
    };
    $("show").onchange = () => inspect(current);
    $("recall").textContent =
      "예시 8개 평균 Recall@5 " +
      pct(
        search.queries.reduce((v, q) => v + q.recall, 0),
        search.queries.length,
      ) +
      " · 작은 수동 검색 목록";
    $("captionAudit").textContent = audit
      ? "검토 보류 " +
        audit.flagged +
        "/16편 · 중앙값 " +
        audit.medianMs +
        " ms · 최대 관측 RSS " +
        audit.maxSampledRSS +
        " MiB"
      : "설명 없음 · 원래 검색 결과 유지";
    for (const [id, c] of Object.entries(checks.wall.channels)) {
      const row = $("channels").insertRow();
      for (const v of [
        id,
        c.fps,
        c.sampled_processing_p95_ms + " ms",
        c.dropped,
        c.stale + "/" + c.samples,
      ])
        row.insertCell().textContent = v;
    }
    const times = checks.reconnect.recovery_seconds;
    $("recover").textContent =
      "별도 2채널 재연결 시험 · " +
      times.length +
      "회 복구 · 최장 " +
      Math.max(...times) +
      "초";
    $("roll").textContent = checks.restore
      .map(
        (r, i) =>
          i +
          1 +
          "차 " +
          r.sequence.join(" → ") +
          (r.corruptRejected ? " ✓" : " ?"),
      )
      .join("　");
    chart();
    results();
    $("loading").hidden = true;
    tab(location.hash.slice(1));
  }
  init().catch(() => {
    $("loading").textContent = "연구 기록 로드 실패 · 새로고침하세요.";
  });
})();
