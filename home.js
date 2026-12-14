(async () => {
  const scenes = {
    mdina: ["Construction site", "공사장 원경", "建設現場の遠景"],
    tipper: ["Dump truck", "덤프트럭", "ダンプトラック"],
    asphalt: ["Traffic in haze", "시야가 흐린 도로", "かすむ道路"],
    garage: ["Stacked parking", "기계식 주차장", "機械式駐車場"],
    paver: ["Road paving", "도로 포장 작업", "道路の舗装作業"],
    crowd: ["Shibuya crossing", "시부야 교차로", "渋谷スクランブル交差点"],
  };
  const $ = (id) => document.getElementById(id),
    root = $("studio");
  const t = (en, ko, ja) => ({ ko, ja })[document.documentElement.lang] || en;
  root.innerHTML = `<div class="intro"><div><strong>EDGE VISION　 /　 A + B</strong><h1 id="headline"></h1></div><a id="launchAI"></a></div>
<div class="pair"><section><div id="view"><video id="film" muted playsinline preload="auto"></video><canvas id="marks" width="960" height="540"></canvas><b>A　YOLO11n</b><b>B　YOLO26n</b><input id="split" type="range" value="50"></div>
<div id="transport"><button id="play"></button><input type="range" id="seek" min="0" value="5"><output id="clock"></output></div></section>
<aside id="details"><strong id="method"></strong><h2 id="name"></h2><div id="scope"></div><div id="metrics"></div><p id="note"></p><a id="desk"></a></aside></div>
<div class="intro"><h2 id="pick"></h2><a id="gallery" href="catalog.html"></a></div><div id="strip"></div><p><a id="scoresLink" href="compare.html"></a>　 <a id="legacy" href="range.html?overview=1"></a></p>`;
  const v = $("film"),
    c = $("marks").getContext("2d"),
    seek = $("seek"),
    split = $("split");
  let data, key, idx, raf;
  function paint() {
    if (!data) return;
    const { frames, median } = data[key],
      pair = frames[idx],
      x = split.value * 9.6;
    c.clearRect(0, 0, 960, 540);
    c.fillStyle = "white";
    c.fillRect(x - 1.5, 0, 3, 540);
    pair.forEach((boxes, i) => {
      c.save();
      c.beginPath();
      c.rect(i ? x : 0, 0, i ? 960 - x : x, 540);
      c.clip();
      c.strokeStyle = i ? "#ffbc43" : "#3dffdd";
      c.lineWidth = 3;
      c.shadowColor = "#000";
      c.shadowBlur = 3;
      for (const [, , l, u, r, d] of boxes)
        c.strokeRect(l * 960, u * 540, (r - l) * 960, (d - u) * 540);
      c.restore();
    });
    $("clock").value = (idx / 5).toFixed(1) + " / " + frames.length / 5 + " s";
    $("metrics").innerHTML = pair
      .map(
        (boxes, i) =>
          `<div><b>${i ? "B　YOLO26n" : "A　YOLO11n"}</b><em>${boxes.length}</em><div><i style="width:${(median[i] / Math.max(...median)) * 100}%"></i></div>CPU p50　${median[i]} ms</div>`,
      )
      .join("");
  }
  function label() {
    if (!data) return;
    $("headline").textContent = t(
      "One scene, two models",
      "한 장면, 두 모델",
      "同じ映像で2つのモデルを比較",
    );
    $("launchAI").textContent =
      t(
        "Run AI in your browser",
        "브라우저에서 AI 실행",
        "ブラウザでAIを試す",
      ) + " ↗";
    $("method").textContent =
      t("PRECOMPUTED", "사전 추론 결과", "事前解析結果") + "　·　5 Hz";
    $("name").textContent = t(...scenes[key]);
    $("scope").textContent =
      (["mdina", "crowd"].includes(key)
        ? t("Person boxes", "사람 감지 박스 수", "人物の検出枠数")
        : t("Vehicle boxes", "차량 감지 박스 수", "車両の検出枠数")) +
      "　≥ 0.25";
    $("note").textContent = t(
      "Drag to reveal either overlay. Counts cover the full frame. Bars show median CPU time per sample on one machine. Accuracy is unscored.",
      "경계를 끌어 두 결과를 살펴보세요. 숫자는 전체 화면의 박스 수, 막대는 한 기기에서 측정한 CPU 처리 시간 중앙값입니다. 정확도는 평가하지 않았습니다.",
      "境界線を動かして検出枠を見比べます。数字は画面全体の枠数、棒は同一端末でのCPU処理時間の中央値です。精度は未評価です。",
    );
    $("desk").textContent =
      t("Open monitor", "통합 관제로 이동", "監視画面を開く") + " →";
    $("pick").textContent = t("Choose a scene", "장면 선택", "映像を選ぶ");
    $("gallery").textContent =
      t("All 34 clips", "전체 영상 34개", "全34本を見る") + " →";
    $("scoresLink").textContent =
      t("Model benchmarks", "모델 평가 결과", "モデル評価") + " ↗";
    $("legacy").textContent =
      t("Research overview", "연구 개요", "研究概要") + " ↗";
    split.ariaLabel = t("Compare overlays", "모델 비교 경계", "比較の境界線");
    seek.ariaLabel = t("Time", "재생 위치", "再生位置");
    $("strip").innerHTML = Object.entries(scenes)
      .map(
        ([k, a]) =>
          `<button data-key="${k}" aria-pressed="${key === k}"><img alt="" src="media/${k}.jpg">${t(...a)}</button>`,
      )
      .join("");
    state();
    paint();
  }
  function state() {
    $("play").textContent = v.paused ? "▶" : "Ⅱ";
    $("play").ariaLabel = v.paused
      ? t("Play", "재생", "再生")
      : t("Pause", "정지", "一時停止");
  }
  function choose(k) {
    v.pause();
    key = k;
    idx = 5;
    seek.max = data[k].frames.length - 1;
    seek.value = idx;
    $("launchAI").href =
      "browser.html?model=" +
      ({ mdina: "ppe", crowd: "person" }[k] || "vehicle") +
      "&clip=" +
      k;
    $("desk").href =
      k === "crowd" ? "dispatch.html" : "dispatch.html?clip=" + k;
    v.src = "media/" + k + ".mp4";
    v.currentTime = 1;
    label();
  }
  function tick() {
    const n = Math.min(+seek.max, Math.floor(v.currentTime * 5));
    if (idx !== n) {
      idx = n;
      seek.value = n;
      paint();
    }
    if (!v.paused) raf = requestAnimationFrame(tick);
  }
  v.onplay = () => {
    state();
    tick();
  };
  v.onpause = () => {
    cancelAnimationFrame(raf);
    state();
  };
  $("play").onclick = () => (v.paused ? v.play() : v.pause());
  seek.oninput = () => {
    v.pause();
    idx = +seek.value;
    v.currentTime = idx / 5;
    paint();
  };
  split.oninput = paint;
  $("strip").onclick = (e) => {
    const k = e.target.closest("button")?.dataset.key;
    if (k) {
      history.replaceState(null, "", "?clip=" + k);
      choose(k);
      $("strip")
        .querySelector("[aria-pressed=true]")
        .focus({ preventScroll: true });
    }
  };
  addEventListener("visionlanguage", label);
  try {
    data = await fetch("outputs/home-compare.json").then((r) => r.json());
    const q = new URLSearchParams(location.search).get("clip");
    choose(Object.hasOwn(scenes, q) ? q : "mdina");
  } catch (e) {
    root.textContent = t(
      "Cannot load results",
      "결과를 불러올 수 없습니다",
      "結果を読み込めません",
    );
    console.error(e);
  }
})();
