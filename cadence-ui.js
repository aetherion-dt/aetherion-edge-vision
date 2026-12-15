// Keep the status of a displayed frame distinct from motion continuity.
const CadenceUI = (() => {
  const labels = {
    orderTitle: ["Channel order", "처리 순서", "処理順"],
    roundOrder: ["Round robin", "순환", "順送り"],
    poseOrder: ["Pose first · test", "자세 우선 · 실험", "姿勢優先・実験"],
    deadlineOrder: [
      "Adaptive · test",
      "간격 자동 조정 · 실험",
      "間隔を自動調整・実験",
    ],
    returnTiming: [
      "View recorded runs ↗",
      "측정 결과 보기 ↗",
      "計測結果を見る ↗",
    ],
    compareTiming: [
      "Compare recorded timings on one Mac ↗",
      "한 대의 Mac에서 측정한 채널별 결과 비교 ↗",
      "Mac 1台で計測した更新間隔を比較 ↗",
    ],
    cadenceDesk: ["Timing lab", "입력 간격 실험", "処理間隔の実験"],
    gapOutage: [
      "Motion scores unavailable. Other models can still run.",
      "시계열 점수를 불러오지 못했습니다. 다른 모델은 사용할 수 있습니다.",
      "時系列スコアを読み込めません。他のモデルは引き続き利用できます。",
    ],
    reloadGap: ["Retry TCN", "TCN 다시 불러오기", "TCN を再読み込み"],
    cadenceIntro: [
      "Start AI and switch the channel order to compare motion updates.",
      "AI를 시작한 뒤 처리 순서를 바꿔 자세 점수의 변화를 비교하세요.",
      "AIを開始し、処理順を切り替えて姿勢スコアの更新状況を比べられます。",
    ],
    policyHint: [
      "Round robin visits each input in turn. Pose first alternates pose and other inputs. Adaptive estimates the time left for the next pose sample and limits how long other inputs wait. Changing the order starts a new measurement.",
      "순환은 각 채널을 한 번씩, 자세 우선은 자세와 나머지 채널을 번갈아 처리합니다. 자동 조정은 다음 자세 입력까지 남은 시간과 다른 채널의 대기 시간을 함께 고려합니다. 순서를 바꾸면 측정을 새로 시작합니다.",
      "順送りでは各チャンネルを順番に、姿勢優先では姿勢とその他の映像を交互に処理します。自動調整では次の姿勢解析までの余裕と他の映像の待ち時間を考慮します。処理順を変えると計測をやり直します。",
    ],
    motionHint: [
      "A frame stays current for 3.5 s. A gap over 0.55 s in the video breaks the pose sequence. Motion counts cover the last 60 updates across loops, excluding gaps at the joins. A new TCN 16 score takes precedence over reuse within an update. Scores are for review and do not trigger alerts.",
      "분석 화면은 갱신 후 3.5초까지 최신으로 표시합니다. 자세 입력 사이가 영상 기준 0.55초를 넘으면 시계열을 다시 쌓습니다. 최근 60회 집계에서 반복 재생 경계의 간격은 뺍니다. 한 번에 새 점수와 이전 점수가 함께 나오면 새 점수로 한 번 셉니다. TCN 16 점수는 검토용이며 경보를 발생시키지 않습니다.",
      "解析画面は更新から3.5秒間は最新と表示します。映像上で姿勢の入力間隔が0.55秒を超えると、時系列を最初から取り直します。直近60回の集計ではループの境目の間隔を除きます。新旧のスコアが同時に表示された場合は新規1回と数えます。TCN 16のスコアは確認用で、アラートには使いません。",
    ],
    scoreDisplay: ["Score visible", "점수 표시율", "スコア表示率"],
    forEligible: [
      "Only updates with a usable pose enter the denominator. Both new and reused scores count as visible.",
      "사용할 수 있는 자세가 한 명이라도 있는 갱신을 분모로 삼고, 새 점수와 재표시한 점수를 모두 셉니다.",
      "少なくとも1人の姿勢を解析できた更新を分母とし、新しいスコアと再表示の両方を数えます。",
    ],
    countsNew: ["New", "새 점수", "新規"],
    countsOld: ["Reused", "재표시", "再表示"],
    countsMissing: ["No score", "점수 없음", "スコアなし"],
    labSlow: [
      "Long intervals. Try fewer channels or test WebGPU.",
      "입력 간격이 깁니다. 채널 수를 줄이거나 WebGPU를 시험해 보세요.",
      "入力間隔が長くなっています。チャンネル数を減らすか、WebGPUをお試しください。",
    ],
    reduceExtras: [
      "Extra checks paused under load",
      "부하로 추가 분석 일시 중지",
      "負荷軽減のため追加解析を一時停止",
    ],
    gapP95: ["Input gap", "입력 간격", "入力間隔"],
    domP95: ["To display", "표시 지연", "表示まで"],
    updates: ["New / reused", "새 점수 / 재표시", "新規 / 再表示"],
    frameLine: ["Frame", "화면", "映像"],
    motionLine: ["Motion", "시계열", "時系列"],
    m_waiting: ["Waiting for input", "입력 대기", "入力待ち"],
    m_disabled: ["TCN off", "TCN 꺼짐", "TCN オフ"],
    m_loading: ["Loading TCN", "TCN 불러오는 중", "TCN 読み込み中"],
    m_building: ["Collecting poses", "자세 누적 중", "姿勢データを蓄積中"],
    m_occluded: ["Unclear or lost pose", "가림·자세 불확실", "遮蔽・姿勢不明"],
    m_empty: ["No person detected", "사람 미검출", "人物を検出できず"],
    m_sparse: [
      "Gap over 0.55 s",
      "입력 간격 0.55초 초과",
      "入力間隔が0.55秒超",
    ],
    m_new: ["New score", "새 점수", "新しいスコア"],
    m_reused: ["Previous score", "이전 점수 재표시", "前回のスコアを再表示"],
    m_error: ["Input unavailable", "입력 오류", "入力エラー"],
    m_stale: ["Update overdue", "화면 갱신 지연", "映像の更新が遅延"],
    m_loop: ["New loop", "반복 재생 시작", "ループの先頭"],
    m_paused: ["Input paused", "입력 일시 정지", "一時停止中"],
  };
  const symbols = {
    new: "●",
    reused: "↻",
    occluded: "?",
    sparse: "!",
    building: "…",
    disabled: "○",
    empty: "–",
    waiting: "…",
    loop: "↺",
    loading: "…",
    error: "!",
    stale: "!",
    paused: "Ⅱ",
  };
  const label = (t, kind) => symbols[kind] + " " + t("m_" + kind);
  function install(c) {
    c.motion = document.createElement("div");
    c.motion.className = "motion";
    c.motion.hidden = true;
    c.verdict = document.createElement("span");
    c.readout = document.createElement("small");
    c.readout.className = "poseScore";
    c.motion.append(c.verdict, c.readout);
    c.el.append(c.motion);
  }
  function paint(c, t, kind) {
    c.motion.hidden = kind === "other";
    c.motion.dataset.kind = kind;
    c.verdict.textContent = c.motion.hidden
      ? ""
      : t("motionLine") + "　" + label(t, kind);
    if (kind !== "new" && kind !== "reused") c.readout.textContent = "";
  }
  function visibleShare({ eligible, fresh, reused }) {
    if (!eligible) return "—";
    const visible = fresh + reused;
    return (
      ((100 * visible) / eligible).toFixed(1) +
      "% (" +
      visible +
      "/" +
      eligible +
      ")"
    );
  }
  function strip(c, t) {
    const seq = c.timing.pattern();
    if (!seq.length) return "";
    const classes = ["noScore", "oldScore", "newScore"];
    const path = ["", "", ""],
      n = [0, 0, 0];
    seq.forEach((v, i) => {
      n[v]++;
      path[v] +=
        "M" + ((60 - seq.length + i) * 4 + 1.5) + " 17v-" + [3, 9, 16][v];
    });
    const ticks = path
      .map((d, i) => '<path class="' + classes[i] + '" d="' + d + '"/>')
      .join("");
    const counts = [2, 1, 0]
      .map(
        (i) =>
          '<span class="' +
          classes[i] +
          '">' +
          t(["countsMissing", "countsOld", "countsNew"][i]) +
          " <b>" +
          n[i] +
          "</b></span>",
      )
      .join("");
    return (
      '<svg viewBox="0 0 240 18" aria-hidden="true" focusable="false">' +
      ticks +
      '</svg><span class="tickCounts">' +
      counts +
      '<span class="visibleShare" title="' +
      t("forEligible") +
      '">' +
      t("scoreDisplay") +
      " <b>" +
      visibleShare(c.timing.read()) +
      "</b></span></span>"
    );
  }
  function panel(t, c) {
    const stats = c.timing.read();
    const { gapP95, domP95, fresh, reused } = stats;
    const ms = (value) => (value === null ? "—" : value + " ms");
    const row = (item, value) =>
      "<div><span>" + item + "</span><b>" + value + "</b></div>";
    const kind = c.motion.dataset.kind;
    return (
      '<div class="cadenceStats">' +
      row(t("gapP95") + " P95", ms(gapP95)) +
      row(t("domP95") + " P95", ms(domP95)) +
      (kind === "other"
        ? ""
        : row(t("updates"), fresh + " / " + reused) +
          row(t("scoreDisplay"), visibleShare(stats)) +
          '<span class="scoreState" data-kind="' +
          kind +
          '">' +
          label(t, kind) +
          "</span>") +
      "</div>"
    );
  }
  return { labels, install, label, paint, panel, strip, visibleShare };
})();
if (typeof module !== "undefined") module.exports = CadenceUI;
