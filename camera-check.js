// Opt-in synthetic loopback for dispatch. No getUserMedia, video files,
// stored identifiers or generated detections. Results come from the worker.
const words = {
  title: [
    "Does analysis stop when a feed pauses?",
    "영상이 끊기면 분석도 멈출까요?",
    "映像が途切れると、解析も止まる？",
  ],
  back: ["Back to the monitor", "관제로 돌아가기", "モニターに戻る"],
  intro: [
    "Try a simulated camera interruption. No webcam or camera permission is needed.",
    "합성 영상으로 카메라 중단과 복구를 시험하세요. 웹캠이나 카메라 권한은 필요 없습니다.",
    "合成映像で、入力が途切れた後の動作を確認できます。カメラの接続やアクセス許可は不要です。",
  ],
  source: ["Synthetic input", "합성 입력", "合成入力"],
  check: ["Camera check", "카메라 점검", "カメラの動作確認"],
  generated: ["Generated frames", "생성한 프레임", "生成フレーム数"],
  results: ["AI updates", "AI 갱신", "AIの更新回数"],
  pause: ["Pause input", "입력 일시 중단", "入力を一時停止"],
  resume: ["Resume input", "입력 재개", "入力を再開"],
  disconnect: ["Disconnect", "연결 해제", "接続を切る"],
  connect: ["Reconnect", "다시 연결", "再接続"],
  connectFirst: ["Connect", "연결하기", "接続する"],
  unsupported: [
    "This browser cannot create a video stream from the test pattern. Try a current desktop browser.",
    "이 브라우저는 시험 영상을 스트림으로 만들 수 없습니다. 최신 데스크톱 브라우저에서 열어 주세요.",
    "このブラウザーではテスト映像をストリームに変換できません。新しいデスクトップブラウザーでお試しください。",
  ],
  start: ["Start AI", "AI 시작", "AIを開始"],
  on: ["AI on", "AI 켜짐", "AI稼働中"],
  inactive: ["AI waiting", "AI 대기 중", "AI待機中"],
  modelWait: [
    "Verifying the model and preparing the first result.",
    "모델을 검증하고 첫 결과를 준비하고 있습니다.",
    "モデルを検証し、最初の結果を準備しています。",
  ],
  signalFailure: ["No video signal", "영상 입력 없음", "映像が届いていません"],
  signalRetry: [
    "Try reconnecting the test pattern.",
    "시험 영상을 다시 연결해 주세요.",
    "テスト映像をつなぎ直してください。",
  ],
  end: ["Stop and clear", "종료 및 삭제", "終了して消去"],
  now: ["Now", "현재", "現在"],
  window: ["Last 12 seconds", "최근 12초", "直近12秒"],
  input: ["Video input", "영상 입력", "映像入力"],
  output: ["AI result", "AI 결과", "AIの結果"],
  interrupted: ["Input paused", "입력 일시 중단", "入力が一時停止しました"],
  detached: ["Disconnected", "연결 해제됨", "接続が切れました"],
  ready: ["Preview only", "미리보기 중", "プレビュー中"],
  loading: ["Preparing the model", "모델 준비 중", "モデルを準備中"],
  waiting: [
    "Waiting for a new result",
    "새 결과 대기 중",
    "新しい結果を待機中",
  ],
  running: ["Live inference", "실제 추론 중", "ブラウザーで推論中"],
  recovered: [
    "First result received",
    "복구 후 첫 결과 확인",
    "復帰後の最初の結果を受信",
  ],
  cleared: [
    "Session cleared",
    "입력과 기록 삭제됨",
    "入力と記録を消去しました",
  ],
  failed: ["Model unavailable", "모델 실행 실패", "モデルを起動できません"],
  suspended: [
    "Page suspended",
    "페이지 정지로 종료됨",
    "ページの休止により終了しました",
  ],
  beginHint: [
    "Start AI to run YOLO11n locally. The first run downloads the model.",
    "AI 시작을 누르면 이 기기에서 YOLO11n을 실행합니다. 처음에는 모델을 내려받습니다.",
    "「AIを開始」を押すと端末上でYOLO11nが動きます。初回はモデルをダウンロードします。",
  ],
  runHint: [
    "Pause the input. Check that the AI update count stops as well.",
    "입력을 잠시 중단해 보세요. AI 갱신 횟수도 멈추는지 확인할 수 있습니다.",
    "入力を一時停止し、AIの更新回数も止まることを確認してください。",
  ],
  pauseHint: [
    "The last result was cleared. Resume the input to measure the time to a new one.",
    "이전 판정을 지웠습니다. 입력을 재개하면 새 결과가 나올 때까지의 시간을 잽니다.",
    "直前の判定を消去しました。入力を再開すると、次の結果が出るまでの時間を測ります。",
  ],
  previewPauseHint: [
    "Resume the preview, then start AI to test recovery.",
    "미리보기를 재개한 다음 AI를 시작하면 복구를 시험할 수 있습니다.",
    "プレビューを再開してからAIを起動すると、復帰を試せます。",
  ],
  disconnectHint: [
    "The synthetic track is closed. Reconnect to create a new one.",
    "합성 입력을 해제했습니다. 다시 연결하면 새 영상 스트림을 만듭니다.",
    "合成映像の入力を終了しました。再接続すると新しいストリームを作ります。",
  ],
  awaitHint: [
    "Timing begins when you resume or reconnect. Only a new result ends the wait.",
    "재개 또는 재연결을 누른 뒤 처음으로 새 결과를 받을 때까지 기다립니다.",
    "再開または再接続を押してから、最初の新しい結果が届くまで待ちます。",
  ],
  doneHint: [
    "Try disconnecting next. The next connection starts a new video track.",
    "이번에는 연결을 해제해 보세요. 다시 연결하면 새 영상 스트림이 열립니다.",
    "次は接続を切ってみてください。再接続すると新しいストリームが開きます。",
  ],
  failHint: [
    "Reconnect, check your network and start AI again.",
    "다시 연결하고 네트워크 상태를 확인한 뒤 AI 시작을 누르세요.",
    "再接続して通信環境を確認し、もう一度AIを起動してください。",
  ],
  runs: ["Updates while paused", "중단 중 표시된 결과", "停止中の更新"],
  skipped: ["Late results discarded", "폐기한 지연 응답", "破棄した遅延応答"],
  recovery: [
    "Resume to first result",
    "재개 후 첫 결과까지",
    "再開から最初の結果まで",
  ],
  path: ["Current input", "현재 입력 경로", "現在の入力経路"],
  track: [
    "Direct from track",
    "영상 트랙 직접 읽기",
    "映像トラックから直接取得",
  ],
  preview: ["Video element", "미리보기 영상", "プレビュー映像"],
  timeNote: [
    "Each column covers 0.25 s. A mark means at least one new frame or AI result arrived.",
    "한 칸은 0.25초입니다. 새 프레임이나 AI 결과가 한 번 이상 들어오면 색이 채워집니다.",
    "1マスは0.25秒です。新しいフレームやAIの結果が1回以上届くと色が付きます。",
  ],
  limit: [
    "The test pattern is synthetic. AI runs on this device. The timer includes scheduling and inference. It cannot measure camera hardware, detection accuracy or alert delay.",
    "영상은 합성이며 AI는 이 기기에서 실행됩니다. 복구 시간에는 처리 대기와 추론이 포함됩니다. 실물 카메라 성능, 탐지 정확도, 경보 지연은 측정하지 않습니다.",
    "映像は合成で、AIはこの端末で実行します。復帰時間には処理待ちと推論を含みます。実機の性能、検出精度、通知の遅れは測定しません。",
  ],
  test: ["Test sequence", "점검 순서", "確認の手順"],
  interruptedStep: ["Interrupt", "입력 중단", "入力を停止"],
  recoveryStep: ["Recover", "복구 확인", "復帰を確認"],
  guide: ["Method and checks", "실험 방법과 검증 내역", "実験方法と検証内容"],
  overview: ["Compare frame timing", "프레임 시각 비교", "フレーム時刻を比較"],
};
const lang = () =>
  ["en", "ko", "ja"].includes(document.documentElement.lang)
    ? document.documentElement.lang
    : "en";
const t = (k) => words[k][["en", "ko", "ja"].indexOf(lang())];
const icon = (d) =>
  `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`;
const symbols = {
  back: "M20 12H4m7-7-7 7 7 7",
  pause: "M8 5h2v14H8zM14 5h2v14h-2z",
  play: "m6 4 13 8-13 8z",
  remove:
    "m4 4 16 16M9 15l-4 4m2-9-4 4 7 7 4-4M18 8l3-3m-8 0 3-3m-5 6 2-2 5 5-2 2",
  plug: "m8 16-5 5m10-16 6 6m-9-3 6 6m-8-4-3 3 6 6 3-3m1-11 3-3m0 6 3-3",
  stop: "M5 5h14v14H5z",
  arrow: "M6 18 18 6M6 6h12v12",
  tick: "m5 13 4 4L19 7",
};

// A vector test pattern drawn on this device. It contains no reference image.
function drawPattern(canvas, index, reduce) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const bg = ctx.createRadialGradient(476, 241, 4, 476, 241, 582);
  bg.addColorStop(0, "#164554");
  bg.addColorStop(0.54, "#0b2637");
  bg.addColorStop(1, "#071423");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 540);
  const line = (x, y, X, Y, color = "#265365", w = 1) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(X, Y);
    ctx.stroke();
  };
  for (let x = 0; x <= 960; x += 40) line(x, 0, x, 540, "#28495680");
  for (let y = 0; y < 540; y += 40) line(0, y, 960, y, "#28495680");
  for (const x of [36, 924])
    for (const y of [40, 500]) {
      const dx = (x < 480 ? 1 : -1) * 26,
        dy = (y < 270 ? 1 : -1) * 26;
      line(x, y, x + dx, y, "#83bcce", 3);
      line(x, y, x, y + dy, "#83bcce", 3);
    }
  ctx.save();
  ctx.translate(480, 254);
  const angle = reduce
    ? -1.1
    : (2 * Math.PI * (index % 144)) / 144 - Math.PI / 2;
  const arc = (r, a, b, color, w = 2) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(0, 0, r, a, b);
    ctx.stroke();
  };
  for (const r of [58, 90, 125, 159, 184])
    arc(r, 0, Math.PI * 2, "#44869485", 1.4);
  for (let n = 0; n < 120; n++) {
    const a = (Math.PI * n) / 60,
      cos = Math.cos(a),
      sin = Math.sin(a),
      major = n % 10 === 0;
    const r = major ? 168 : n % 5 === 0 ? 174 : 180;
    line(
      cos * r,
      sin * r,
      cos * 188,
      sin * 188,
      major ? "#91d2d9" : "#6898aa",
      major ? 3 : 1.6,
    );
  }
  for (const [r, start, len, color, w] of [
    [159, angle - 1.56, 1.56, "#66ecd0", 6],
    [125, -angle, 1.24, "#9597f6", 7],
    [90, angle + 1.05, 2.9, "#b9c2ff", 3],
    [159, angle + 1.8, 1.26, "#4885f7", 3],
  ])
    arc(r, start, start + len, color, w);
  line(-232, 0, 232, 0, "#7ca7bc", 1.3);
  line(0, -207, 0, 206, "#7ca7bc", 1.3);
  for (const sign of [-1, 1])
    for (const s of [-1, 1]) {
      const x = sign * 58,
        y = s * 58;
      line(x, y, x - 16 * sign, y, "#89f9df", 3);
      line(x, y, x, y - 16 * s, "#89f9df", 3);
    }
  ctx.fillStyle = "#163a45";
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#7df1d6";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const [r, a, color] of [
    [159, angle, "#63efd0"],
    [125, -angle, "#bebcfd"],
    [0, 0, "#94ffe4"],
  ]) {
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 13;
    ctx.beginPath();
    ctx.arc(x, y, r ? 8 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  for (const [start, colors] of [
    [85, ["#edf9ff", "#9ab5cc", "#618ca8", "#436077", "#2e475f", "#122c42"]],
    [812, ["#64ecd0", "#55cdeb", "#6d9cf7", "#ad9cf9", "#ffac93", "#ffd27c"]],
  ]) {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(start, 140 + i * 39, 63, 33);
    }
    for (let i = 0; i < 10; i++)
      line(start + i * 7, 388, start + i * 7, 406, "#7ca8bb", 2);
  }
  ctx.fillStyle = "#a7d6e3";
  ctx.font = "600 19px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillText("960 × 540", 68, 482);
  ctx.textAlign = "right";
  ctx.fillText("# " + String(index).padStart(6, "0"), 892, 482);
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = (reduce ? 23 : index % 48) >= i ? "#68dbca" : "#285367";
    ctx.fillRect(288 + i * 8, 476, 5, 10);
  }
}
const template = `
  <header class="sc-header">
    <div><div class="sc-eyebrow"><span class="sc-dot"></span><span data-word="check"></span>　/　CH 01</div>
      <h1 id="sc-heading" data-word="title"></h1>
      <p data-word="intro"></p>
    </div>
    <a id="sc-back">${icon(symbols.back)} <span data-word="back"></span></a>
  </header>
  <div class="sc-content">
    <div class="sc-left">
      <div class="sc-stage">
        <canvas width="960" height="540" id="sc-pattern" aria-hidden="true"></canvas>
        <div class="sc-tags"><b data-word="source"></b><span id="sc-signal"></span></div>
        <div id="sc-cover" hidden></div>
      </div>
      <div class="sc-inputs"><button type="button" id="sc-pause"></button><button type="button" id="sc-connect"></button></div>
    </div>
    <div class="sc-panel">
      <div class="sc-eyebrow sc-meta"><span data-word="test"></span><span>YOLO11n · WASM</span></div>
      <ol id="sc-steps">${["start", "interruptedStep", "recoveryStep"].map((name, i) => `<li><i>0${i + 1}</i><span data-word="${name}"></span></li>`).join("")}</ol>
      <div class="sc-notice" role="status" aria-atomic="true"><h2 id="sc-status"></h2><p id="sc-note"></p></div>
      <div id="sc-actions"></div>
      <dl class="sc-values">
        ${["generated", "results", "runs", "skipped", "recovery", "path"].map((k) => `<div><dt data-word="${k}"></dt><dd id="sc-${k}">—</dd></div>`).join("")}
      </dl>
    </div>
  </div>
  <section class="sc-trace" aria-labelledby="sc-window">
    <div class="sc-trace-head"><h2 id="sc-window" data-word="window"></h2><div aria-hidden="true"><span>−12 s</span><span>−6 s</span><span data-word="now"></span></div></div>
    <div class="sc-rows">${["input", "output"].map((k) => `<div class="sc-lane"><span data-word="${k}"></span><div aria-hidden="true" id="sc-${k}">${"<i></i>".repeat(48)}</div></div>`).join("")}</div>
    <p data-word="timeNote"></p>
  </section>
  <footer class="sc-footer"><p data-word="limit"></p><div><a id="sc-doc"><span data-word="guide"></span> ${icon(symbols.arrow)}</a><a id="sc-clock"><span data-word="overview"></span> ${icon(symbols.arrow)}</a></div></footer>
`;

export async function install({
  root,
  video,
  connect,
  disconnect,
  mute,
  sync,
}) {
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.href = new URL("./camera-check.css", import.meta.url);
  await new Promise((resolve, reject) => {
    sheet.onload = resolve;
    sheet.onerror = () => reject(Error("camera-check.css"));
    document.head.append(sheet);
  });
  const $ = (id) => root.querySelector("#sc-" + id);
  const buttons = ["start", "stop"].map((id) => document.getElementById(id));
  const [start, stop] = buttons;
  root.innerHTML = template;
  root.querySelector(".sc-stage").insertBefore(video, $("pattern").nextSibling);
  video.setAttribute("aria-hidden", "true");
  buttons.forEach((b) => {
    b.removeAttribute("data-t");
    b.classList.remove("primary");
    $("actions").append(b);
  });
  const canvas = $("pattern"),
    pause = $("pause"),
    link = $("connect");
  const lanes = ["input", "output"].map((k) => Array.from($(k).children));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const brief = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };
  function action(el, label, image) {
    const token = lang() + label;
    if (el.dataset.wordKey === token) return;
    el.dataset.wordKey = token;
    el.innerHTML = icon(symbols[image]) + `<span>${t(label)}</span>`;
  }
  const supported = typeof canvas.captureStream === "function";
  let connected = false,
    paused = false,
    running = false,
    stopped = false,
    failed = false;
  let waiting = false,
    timer = 0,
    refreshAt = 0,
    pending = 0,
    ready = false;
  let generated = 0,
    results = 0,
    dropped = 0,
    whilePaused = 0,
    recovery = null;
  const marks = [new Set(), new Set()];
  const slot = () => Math.floor(performance.now() / 250);
  function localize() {
    for (const el of root.querySelectorAll("[data-word]"))
      brief(el, t(el.dataset.word));
    $("back").href = "dispatch.html?lang=" + lang();
    $("doc").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/camera-check" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md";
    $("clock").href = "timing.html?lang=" + lang() + "#viewport-test";
    document.title = t("check") + " · Aetherion Edge Vision";
    action(start, "start", "play");
    action(stop, "end", "stop");
    sync();
  }
  function paint() {
    if (!connected || paused) return;
    drawPattern(canvas, ++generated, motion.matches);
    brief($("generated"), String(generated));
    marks[0].add(slot());
  }
  function closeSource() {
    connected = paused = false;
    window.clearInterval(timer);
    timer = 0;
    pending = 0;
    recovery = null;
  }
  function createSource() {
    closeSource();
    connected = true;
    paint();
    const stream = canvas.captureStream(12);
    timer = window.setInterval(paint, 1000 / 12);
    return stream;
  }
  async function begin() {
    if (!supported || waiting) return;
    waiting = true;
    stopped = failed = false;
    const time = performance.now();
    try {
      await connect();
      if (!video.srcObject?.active) {
        closeSource();
        if (!stopped) failed = true;
      } else if (running) pending = time;
    } finally {
      waiting = false;
      sync();
    }
  }
  pause.onclick = () => {
    if (!connected || waiting) return;
    paused = !paused;
    const time = performance.now();
    // A real track is disabled here, with the same state transition as
    // dispatch uses for a real mute. No OS device or permission is touched.
    video.srcObject.getVideoTracks()[0].enabled = !paused;
    mute(paused);
    if (!paused) paint();
    pending = !paused && running ? time : 0;
    recovery = null;
    sync();
  };
  link.onclick = async () => {
    if (!connected) {
      await begin();
      return;
    }
    closeSource();
    await disconnect();
    sync();
  };
  function clear() {
    closeSource();
    stopped = true;
    running = failed = false;
    generated = results = dropped = whilePaused = 0;
    marks.forEach((set) => set.clear());
    refreshAt = 0;
    drawPattern(canvas, 0, true);
  }
  function result(r) {
    if (!connected || paused) {
      whilePaused++;
      return;
    }
    results++;
    brief($("results"), String(results));
    marks[1].add(slot());
    if (pending) {
      recovery = Math.max(0, Math.round(r.shown - pending));
      pending = 0;
    }
  }
  function timeline() {
    const last = slot();
    if (refreshAt === last) return;
    refreshAt = last;
    lanes.forEach((lane, i) => {
      const start = last - lane.length + 1;
      for (const key of marks[i]) if (key < start) marks[i].delete(key);
      lane.forEach((el, n) =>
        el.classList.toggle("sc-filled", marks[i].has(n + start)),
      );
    });
  }
  function refresh(c, ai, mode) {
    running = ai;
    if (!ready) return;
    if (c.error || (connected && !waiting && !video.srcObject?.active)) {
      closeSource();
      failed = true;
    }
    const error = (mode === "failed" && !connected) || failed;
    const suspended = mode === "suspended" && !connected;
    const interrupted = paused || !connected;
    let state, hint;
    if (!supported) [state, hint] = ["signalFailure", "unsupported"];
    else if (suspended) [state, hint] = ["suspended", "disconnectHint"];
    else if (error)
      [state, hint] =
        mode === "failed"
          ? ["failed", "failHint"]
          : ["signalFailure", "signalRetry"];
    else if (stopped) [state, hint] = ["cleared", "disconnectHint"];
    else if (!connected) [state, hint] = ["detached", "disconnectHint"];
    else if (paused)
      [state, hint] = ["interrupted", ai ? "pauseHint" : "previewPauseHint"];
    else if (!ai) [state, hint] = ["ready", "beginHint"];
    else if (mode === "loading") [state, hint] = ["loading", "modelWait"];
    else if (pending || !results || c.stale)
      [state, hint] = ["waiting", pending ? "awaitHint" : "modelWait"];
    else if (recovery !== null) [state, hint] = ["recovered", "doneHint"];
    else [state, hint] = ["running", "runHint"];
    action(
      start,
      ai ? (interrupted ? "inactive" : "on") : "start",
      ai ? "tick" : "play",
    );
    root.dataset.phase = state;
    const current =
      !ai || !results ? 0 : interrupted || pending || recovery !== null ? 2 : 1;
    root.querySelectorAll("#sc-steps li").forEach((el, i) => {
      const done = i < current || recovery !== null;
      el.classList.toggle("sc-done", done);
      if (i === current && !done) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
      brief(el.querySelector("i"), done ? "✓" : "0" + (i + 1));
    });
    brief($("status"), t(state));
    brief($("note"), t(hint));
    $("cover").hidden = connected && !paused;
    if (!$("cover").hidden) brief($("cover"), t(state));
    brief($("signal"), connected && !paused ? "CH 01　●" : "CH 01　○");
    brief($("generated"), String(generated));
    brief($("results"), String(results));
    brief($("runs"), String(whilePaused));
    brief($("skipped"), String(dropped));
    brief($("recovery"), recovery === null ? "—" : recovery + " ms");
    brief(
      $("path"),
      !ai || interrupted ? "—" : t(c.reader ? "track" : "preview"),
    );
    action(pause, paused ? "resume" : "pause", paused ? "play" : "pause");
    action(
      link,
      connected ? "disconnect" : stopped ? "connectFirst" : "connect",
      connected ? "remove" : "plug",
    );
    pause.disabled = !connected || waiting || !supported;
    link.disabled = waiting || !supported;
    start.disabled = ai || !connected || paused || waiting || !supported;
    stop.disabled = !supported || stopped;
    timeline();
  }
  drawPattern(canvas, 0, true);
  root.closest("main").classList.add("sc-mode");
  root.hidden = false;
  ready = true;
  localize();
  window.addEventListener("visionlanguage", localize);
  return {
    begin,
    createSource,
    result,
    refresh,
    discard() {
      dropped++;
    },
    stop: clear,
  };
}
