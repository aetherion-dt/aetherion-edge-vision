// Read-only view of the paired channel study. No video, model or device access.
const SlotResults = (() => {
  const node = document.getElementById("slotEvidence");
  const data = node ? JSON.parse(node.textContent) : null;
  const more = document.getElementById("windowEvidence");
  const windows =
    more && typeof SlotOrder.windowPanel === "function"
      ? JSON.parse(more.textContent)
      : null;
  const labels = {
    look: [
      "Compare shorter and longer windows",
      "구간 길이를 바꿔 보기",
      "区間の長さを変えて比較",
    ],
    post: [
      "Follow-up analysis · saved observations",
      "사후 탐색 · 저장된 관측 기록",
      "事後分析・保存済みの観測記録",
    ],
    lookTitle: [
      "One sample or two in a short interval?",
      "짧은 구간에 한 번 볼까요, 두 번 볼까요?",
      "短い区間で1回、2回と観測できる割合は？",
    ],
    lookNote: [
      "Change the window to reanalyse the same 16 recordings. This does not change the six original checks, which always use a one-second vehicle window. The bars count opportunities to sample the feed, regardless of what the model found.",
      "앞의 16회 기록을 구간 길이만 바꿔 다시 계산합니다. 기존 여섯 기준의 차량 관측 구간은 1초로 고정돼 있습니다. 막대는 모델이 무엇을 찾았는지와 관계없이 영상을 분석할 기회를 나타냅니다.",
      "先ほどの16回の記録を、区間の長さだけ変えて再集計します。元の6項目の判定では車両の観測区間を1秒に固定しています。棒はモデルの検出結果に関係なく、映像を解析する機会を表します。",
    ],
    lookLive: [
      "Try this window live",
      "같은 길이로 직접 실행",
      "同じ長さでブラウザから試す",
    ],
    lookClock: [
      "Live results use the playhead.",
      "실시간 값은 재생 위치를 사용합니다.",
      "ライブの集計には再生位置を使います。",
    ],
    jump: ["Pose and vehicles", "자세와 차량", "姿勢と車両"],
    title: [
      "Can we keep motion scores and sample the vehicle feed twice in a second?",
      "자세 점수를 유지하면서 차량 영상을 1초에 두 번 볼 수 있을까요?",
      "姿勢スコアを保ちながら、車両映像を1秒間に2回取得できるか",
    ],
    tag: ["Recorded · one Mac", "사전 측정 · Mac 한 대", "計測済み・Mac 1台"],
    intro: [
      "We ran four processing orders on the same public clips, with all four videos in view. Each group contains one run per order. Only the order changed. Your browser is displaying the saved results.",
      "공개 영상 네 편을 모두 화면에 띄우고 처리 순서만 바꿨습니다. 한 묶음에서 네 방식을 한 번씩 실행했습니다. 아래 수치는 저장된 측정 결과입니다.",
      "公開映像4本をすべて画面内に収め、処理順だけを変えました。各組で4通りを1回ずつ試しています。ここでは保存済みの計測結果を表示します。",
    ],
    order: ["Processing order", "처리 순서", "処理順"],
    round: ["Round robin", "순환", "順送り"],
    pose: ["Pose first", "자세 우선", "姿勢優先"],
    deadline: ["Adaptive", "간격 자동 조정", "間隔を自動調整"],
    reserve: ["Reserved turns", "순번 예약", "処理枠を予約"],
    others: [
      "Other feeds · two samples in 1 s",
      "다른 영상도 1초에 두 번 볼 수 있었나요?",
      "他の映像も1秒間に2回取得できたか",
    ],
    zero: [
      "0% means no qualifying one-second window. The feed still received updates.",
      "0%는 1초 안에 두 번 관측할 구간이 없었다는 뜻입니다. 영상은 계속 분석했습니다.",
      "0%は1秒以内に2回取得できる区間がなかったという意味です。映像の解析は続いています。",
    ],
    orderGuide: [
      "The reserved order gives four turns to pose, two to vehicles, one to fire and one to hard hats. A channel without a new frame skips its turn.",
      "순번 예약은 여덟 차례 중 자세에 네 번, 차량에 두 번, 화재와 안전모에 한 번씩 배정합니다. 새 프레임이 없으면 다음 순번으로 넘어갑니다.",
      "処理枠を予約すると、8回のうち姿勢に4回、車両に2回、火災とヘルメットに各1回を割り当てます。新しいフレームがなければ次に進みます。",
    ],
    matrix: [
      "Vehicle sampling opportunities",
      "차량 영상을 두 번 관측할 기회",
      "車両映像を2回取得できる割合",
    ],
    matrixGuide: [
      "Select any cell. Each percentage is the share of one-second windows with at least two distinct samples. ✓ means all six criteria were met on that run, regardless of the clock shown.",
      "칸을 선택해 보세요. 1초 동안 서로 다른 시점의 차량 영상 표본을 두 번 이상 얻을 수 있었던 비율입니다. ✓는 선택한 시각과 관계없이 여섯 기준을 모두 충족했다는 뜻입니다.",
      "各マスを選ぶと詳細が表示されます。数値は、1秒間に異なる時点の車両映像を2回以上取得できた割合です。✓は表示中の時刻にかかわらず、6項目すべてを満たしたことを示します。",
    ],
    basis: [
      "Time basis for sampling opportunities",
      "관측 기회를 계산할 시각",
      "観測機会の計算に使う時刻",
    ],
    frame: ["Frame timestamp", "입력 프레임 시각", "入力フレームの時刻"],
    playhead: ["Playhead", "재생 위치", "再生位置"],
    frameHint: [
      "Time on the exact frame read by AI",
      "AI가 읽은 프레임의 영상 시각",
      "AIが読み取ったフレームの映像内時刻",
    ],
    playheadHint: [
      "Player time just before the frame was copied",
      "프레임을 복사하기 직전 플레이어의 시각",
      "フレームをコピーする直前の再生位置",
    ],
    group: ["Group", "묶음", "組"],
    run: ["Run", "실행", "実行"],
    full: ["All criteria met", "전부 충족", "全項目を達成"],
    miss: ["Some criteria missed", "일부 미달", "未達の項目あり"],
    met: ["Met", "충족", "達成"],
    missed: ["Missed", "미달", "未達"],
    vs: ["vs. round robin", "순환 대비", "順送りとの差"],
    points: [" pp", "%p", "ポイント"],
    gates: [
      "Four timing checks",
      "처리 간격과 점수 기준 4개",
      "処理間隔とスコアの4項目",
    ],
    poseGap: ["Pose gap · P95", "자세 간격 · P95", "姿勢の間隔・P95"],
    visible: ["Scores shown", "자세 점수 표시율", "姿勢スコア表示率"],
    new: ["New scores per second", "초당 새 점수", "1秒あたりの新規スコア"],
    otherGaps: [
      "Slowest other feed · P95",
      "다른 채널 최대 간격 · P95",
      "他の3本で最長の間隔・P95",
    ],
    twoClocks: [
      "Vehicle checks on both clocks",
      "두 시각의 차량 관측 기준",
      "2つの時刻で見た車両の観測機会",
    ],
    rule: [
      "For both clocks, the vehicle share must be positive and no more than 5 percentage points below round robin in the same group. Timing checks use within-loop playhead gaps. Thresholds are applied before rounding.",
      "두 시각 모두 차량 관측 기회가 0보다 커야 하며, 같은 묶음의 순환보다 5%포인트 넘게 낮아지면 미달입니다. 처리 간격은 같은 재생 구간의 재생 위치로 계산합니다. 충족 여부는 반올림 전에 판정합니다.",
      "どちらの時刻でも車両を2回観測できる割合が0を超え、同じ組の順送りからの低下が5ポイント以内であることが条件です。間隔は同じループ内の再生位置で計算し、数値を丸める前に判定します。",
    ],
    limits: [
      "These repeated clips have no vehicle incident labels. A sampling opportunity does not establish that a vehicle was detected. The default remains round robin.",
      "반복한 영상에는 차량 사건의 정답 구간이 없습니다. 관측할 기회가 있어도 차량을 정확히 검출했는지는 알 수 없습니다. 기본값은 순환입니다.",
      "繰り返し再生した映像に車両イベントの正解区間はありません。観測の機会があっても、車両を正しく検出できたかは分かりません。初期設定は順送りです。",
    ],
    detail: [
      "See fire, hard hat and vehicle counts",
      "화재·안전모·차량의 관측 내역 보기",
      "火災・ヘルメット・車両の観測内訳を見る",
    ],
    fire: ["Fire", "화재", "火災"],
    vehicle: ["Vehicle", "차량", "車両"],
    ppe: ["Hard hat", "안전모", "ヘルメット"],
    motion: ["Pose", "자세", "姿勢"],
    channel: ["Channel", "채널", "チャンネル"],
    updates: ["Updates", "갱신 횟수", "更新回数"],
    valid: ["Available starts", "시작 가능 시간", "開始できる時間幅"],
    hit: ["Two or more", "두 번 이상", "2回以上"],
    cut: ["Loop boundaries", "반복 경계", "ループ境界"],
    discard: ["Discarded jobs", "폐기한 응답", "破棄した応答"],
    basisNotes: [
      "Times are the combined lengths of possible window starts, from each loop’s first sample to one second before its last. Score coverage counts new and reused scores among eligible pose updates. New scores per second include the gaps at loop boundaries.",
      "시작 가능 시간은 각 반복에서 첫 표본부터 마지막 표본 1초 전까지의 길이를 합한 값입니다. 자세 점수 표시율은 판독 가능한 갱신 중 새 점수나 이전 점수가 보인 비율입니다. 초당 새 점수는 반복 경계를 포함한 60초로 나눕니다.",
      "開始できる時間幅は、ループごとに最初の標本から最後の標本の1秒前までを合計した値です。姿勢スコア表示率には、判定可能な更新で前回値を再表示した場合も含みます。新規スコア数はループの切り替えを含む60秒で割ります。",
    ],
    eligible: ["Eligible", "판독 가능", "判定可能"],
    shown: ["Displayed", "점수 표시", "スコア表示"],
    fresh: ["New", "새 점수", "新規"],
    live: [
      "Run this order in my browser",
      "이 순서로 내 브라우저에서 실행",
      "この順番でブラウザから試す",
    ],
    clickStart: [
      "Press Start AI on the next screen.",
      "다음 화면에서 AI 시작을 누르세요.",
      "次の画面で「AI 開始」を押してください。",
    ],
    method: ["Methods and trace", "측정 방법과 기록", "計測方法と記録"],
    back: ["Back to the matrix", "비교표로 돌아가기", "比較表に戻る"],
    inspect: [
      "View the six checks",
      "선택한 실행의 기준 6개 보기",
      "選んだ実行の6項目を見る",
    ],
    share: [
      "Copy this view",
      "선택한 화면 링크 복사",
      "この表示のリンクをコピー",
    ],
    copied: ["Link copied", "링크 복사됨", "リンクをコピーしました"],
    time: ["Time", "시각", "時刻"],
    recorded: [
      "Recorded measurements only",
      "사전 측정 결과",
      "計測済みの結果",
    ],
    blocks: [
      "Groups meeting all six criteria",
      "여섯 기준을 함께 충족한 묶음",
      "6項目すべてを達成した組",
    ],
  };
  const lang = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (k) => labels[k][{ en: 0, ko: 1, ja: 2 }[lang()]];
  const $ = (id) => document.getElementById(id);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const decimal = (n, digits = 1) =>
    Number.isFinite(n) ? n.toFixed(digits) : "—";
  const seconds = (t) => decimal(t / 1e6, 2) + " s";
  const share = (a, b) => (b ? (a * 100) / b : null);
  const ratio = (feed) => share(feed.hitUS, feed.spanUS);
  const pct = (n) => (n == null ? "—" : decimal(n) + "%");
  const diff = (n) =>
    n == null
      ? "—"
      : (n > 0 ? "+" : n < 0 ? "−" : "") + decimal(Math.abs(n)) + t("points");
  const ms = (n) => (Number.isFinite(n) ? decimal(n / 1000) + " ms" : "—");
  const mark = (ok) =>
    `<span class="sr-flag" data-ok="${ok}"><span aria-hidden="true">${ok ? "✓" : "×"}</span> <span class="sr-hide">${t(ok ? "met" : "missed")}</span></span>`;
  const q = new URLSearchParams(location.search);
  // On a normal same-origin return, recover only the display preferences.
  // Never forward a referring URL or persist anything about the input.
  if (
    data &&
    document.referrer &&
    location.hash === "#reserve" &&
    q.has("order")
  ) {
    const from = new URL(document.referrer);
    if (
      from.origin === location.origin &&
      from.pathname === new URL("dispatch.html", location.href).pathname &&
      from.searchParams.get("study") === "slots"
    ) {
      for (const k of ["group", "basis", "windowMs"])
        if (!q.has(k) && from.searchParams.has(k))
          q.set(k, from.searchParams.get(k));
    }
  }
  let block = [1, 2, 3, 4].includes(+q.get("group")) ? +q.get("group") : 1;
  let order = data?.policies.includes(q.get("order"))
    ? q.get("order")
    : "reserve";
  let basis = q.get("basis") === "playhead" ? "playhead" : "frame";
  let windowMs = windows ? SlotOrder.sliceSize(q.get("windowMs")) : 1000;
  const clocks = ["frame", "playhead"];
  const pick = (key, n) =>
    data.runs.find((r) => r.policy === key && r.block === n);
  function params(url) {
    if (windows) url.searchParams.set("windowMs", windowMs);
    for (const [key, val] of Object.entries({ order, group: block, basis }))
      url.searchParams.set(key, val);
  }
  if (
    location.hash === "#reserve" &&
    q.has("group") &&
    !new URLSearchParams(location.search).has("group")
  ) {
    const u = new URL(location.href);
    params(u);
    history.replaceState(history.state, "", u);
  }
  function selectedLink() {
    const u = new URL(location.pathname, location.href);
    u.searchParams.set("lang", lang());
    params(u);
    u.hash = "reserve";
    return u;
  }
  function matrix() {
    const current = pick(order, block),
      ref = pick("round", block);
    const reduced = [0, 2].some((i) => current[basis][i].hitUS === 0);
    const costs = [0, 2]
      .map((i) => {
        const old = ratio(ref[basis][i]),
          recent = ratio(current[basis][i]);
        return `<div data-secondary="${i + 1}">
        <span>${t(i ? "ppe" : "fire")}</span>
        <span class="sr-pair">${pct(old)} → <b>${pct(recent)}</b></span>
        <small>${t("updates")} ${current.updates[i]}</small>
        </div>`;
      })
      .join("");
    return `<div id="sr-grid">
      <div class="sr-grid-title"><h3>${t("matrix")}</h3>
        <div role="group" aria-label="${t("basis")}" class="sr-switch">${clocks
          .map(
            (k) =>
              `<button type="button" data-sbasis="${k}" aria-pressed="${basis === k}">${t(k)}</button>`,
          )
          .join("")}</div>
      </div>
      <p id="sr-basis">${t(basis + "Hint")}</p>
      <table class="sr-table" aria-label="${t("matrix")}" aria-describedby="sr-help">
      <thead><tr><th scope="col">${t("order")}</th>${[1, 2, 3, 4].map((g) => `<th scope="col">${t("group")} ${g}</th>`).join("")}</tr></thead>
      <tbody>${data.policies
        .map(
          (
            key,
          ) => `<tr><th scope="row">${t(key)}<small title="${t("blocks")}"><span aria-hidden="true">✓</span><span class="sr-hide">${t("blocks")}</span> ${data.totals.met[key]}/4</small></th>
        ${[1, 2, 3, 4]
          .map((g) => {
            const r = pick(key, g),
              value = ratio(r[basis][1]);
            return `<td><button type="button" data-srun="${r.slot}" data-ok="${r.met}" aria-controls="sr-selected" aria-pressed="${key === order && g === block}" aria-label="${t(key)}, ${t("group")} ${g}, ${pct(value)}, ${t(r.met ? "full" : "miss")}">
            <span>${pct(value)}</span><span class="sr-icon" aria-hidden="true">${r.met ? "✓" : "×"}</span><i style="width:${value || 0}%"></i>
            </button></td>`;
          })
          .join("")}</tr>`,
        )
        .join("")}
       </tbody></table>
       <p id="sr-help">${t("matrixGuide")}</p>
       <button type="button" class="sr-travel" id="sr-skip" aria-controls="sr-selected">${t("inspect")} ↓</button>
       <div class="sr-cost"><h4>${t("others")}</h4>
       <small>${t(basis)} · ${t("round")} → ${t(order)}</small>
       <div class="sr-costs">${costs}</div>
       ${reduced ? `<p>${t("zero")}</p>` : ""}
       ${windows ? `<a class="sr-look" href="#sampling">${t("look")} ↓</a>` : ""}</div>
       <div class="sr-turns" aria-label="${t("reserve")}" role="group">${data.reserve.map((n) => `<span data-role="${n}">${t(["", "fire", "vehicle", "ppe", "motion"][n])}</span>`).join("")}</div>
       <p class="sr-short">${t("orderGuide")}</p>
       </div>`;
  }
  function checks(r) {
    const { poseP95US, visiblePerEligible, newPerSecond, otherP95US } =
      data.thresholds;
    const specs = [
      ["poseGap", ms(r.playhead[3].gapP95US), "≤ " + poseP95US / 1000 + " ms"],
      [
        "visible",
        pct(share(r.pose.shown, r.pose.eligible)),
        "≥ " + visiblePerEligible * 100 + "%",
      ],
      [
        "new",
        decimal((r.pose.new * 1000) / data.durationMS, 2),
        "≥ " + newPerSecond,
      ],
      [
        "otherGaps",
        ms(Math.max(...r.playhead.slice(0, 3).map((x) => x.gapP95US))),
        "≤ " + otherP95US / 1000 + " ms",
      ],
    ];
    return specs
      .map(
        ([key, value, rule]) =>
          `<div data-gate="${key}" data-ok="${r.timing[key]}"><span>${t(key)}</span><b>${value}</b>
      <small>${mark(r.timing[key])} ${rule}</small></div>`,
      )
      .join("");
  }
  function contrast(r, base, key) {
    const v = r.vehicle[key],
      a = ratio(r[key][1]),
      b = ratio(base[key][1]);
    return `<div class="sr-clock" data-sclock="${key}" data-ok="${v.retained}">
      <div>${mark(v.retained)} <span>${t(key)}</span></div><b>${pct(a)}</b>
      <small>${t("round")} ${pct(b)}</small><strong>${diff(v.deltaPP)}</strong>
      </div>`;
  }
  function detail() {
    const r = pick(order, block),
      base = pick("round", block);
    const sections = [
      ["fire", 0],
      ["vehicle", 1],
      ["ppe", 2],
    ]
      .map(([name, i]) => {
        const f = r[basis][i],
          other = base[basis][i],
          s = ratio(f),
          b = ratio(other);
        return `<div class="sr-feed" data-feed="${i + 1}">
        <h4><span>CH ${i + 1} · ${t(name)}</span><b>${pct(s)}</b></h4>
        <div class="sr-rail"><i style="width:${s || 0}%"></i><em style="left:${b || 0}%"></em></div>
        <div><span>${t("vs")}</span><b>${diff(s === null || b === null ? null : s - b)}</b></div>
        <div><span>${t("updates")}</span><b>${r.updates[i]}</b></div>
        <div><span>${t("hit")}</span><b>${seconds(f.hitUS)}</b></div>
        <div><span>${t("valid")}</span><b>${seconds(f.spanUS)}</b></div>
      </div>`;
      })
      .join("");
    const methods =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/reserved-turns" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md";
    const link =
      "dispatch.html?clip=cadence&amp;study=slots&amp;policy=" +
      order +
      "&amp;lang=" +
      lang() +
      "&amp;layout=four&amp;provider=WASM&amp;group=" +
      block +
      "&amp;basis=" +
      basis +
      "&amp;windowMs=" +
      windowMs;
    return `<div id="sr-selected" tabindex="-1" role="group" aria-label="${t(order)} · ${t("group")} ${block}" data-selected="${r.slot}">
      <div class="sr-chosen">
         <div><small>${t("group")} ${r.block}　/　${t("run")} ${String(r.slot).padStart(2, "0")}</small><h3>${t(order)}</h3></div>
         <strong class="sr-verdict" data-ok="${r.met}">${r.met ? "✓" : "×"} ${t(r.met ? "full" : "miss")}</strong>
      </div>
      <h4>${t("gates")}</h4>
      <div class="sr-gates">${checks(r)}</div>
      <h4>${t("twoClocks")}</h4>
      <div class="sr-clocks">${clocks.map((k) => contrast(r, base, k)).join("")}</div>
      <p class="sr-rule">${t("rule")}</p>
      <details id="sr-details">
       <summary>${t("detail")}</summary>
       <div class="sr-raw"><b>${t(basis)}</b>
        <div class="sr-streams">${sections}</div>
        <p>CH 4 · ${t("eligible")} ${r.pose.eligible}　${t("shown")} ${r.pose.shown}　${t("fresh")} ${r.pose.new}</p>
        <p>${t("cut")} ${sum(r.cuts)}　${t("discard")} ${sum(r.discards)}</p>
        <p>${t("basisNotes")}</p>
       </div>
      </details>
      <div class="sr-go"><a id="sr-live" href="${link}">${t("live")} ↗</a><small>${t("clickStart")}</small></div>
      <button type="button" class="sr-travel" id="sr-back" aria-controls="sr-grid">↑ ${t("back")}</button>
      <div class="sr-bottom"><a id="sr-method" href="${methods}">${t("method")} ↗</a><a href="outputs/slot-study.json" download="slot-study.json">JSON ↓</a>
       <button id="sr-share" type="button" aria-live="polite">${t("share")}</button></div>
    </div>`;
  }

  function windowSection() {
    if (
      !windows ||
      windows.traceSHA256 !== data.traceSHA256 ||
      windows.durationsMS.join(",") !== SlotOrder.sizes.join(",")
    )
      return "";
    const control = (name, id, keys, caption) => `<label><span>${t(name)}</span>
      <select id="${id}">${keys.map((k) => `<option value="${k}">${caption(k)}</option>`).join("")}</select></label>`;
    return `<section id="sampling" class="timingPanel" aria-labelledby="sw-title">
        <div class="sectionTag">07　/　${t("post")}</div>
        <h2 id="sw-title">${t("lookTitle")}</h2>
        <p>${t("lookNote")}</p>
        <div class="sw-choose">
        ${control("order", "sw-order", data.policies, t)}
        ${control("group", "sw-group", [1, 2, 3, 4], (x) => x)}
        ${control("time", "sw-basis", clocks, t)}
        <b id="sw-read" role="status"></b>
        </div>
        <div id="sw-bars"></div>
        <div class="sw-actions">
          <a id="sw-launch">${t("lookLive")} ↗</a>
          <small>${t("lookClock")}</small>
          <a href="#reserve">↑ ${t("back")}</a>
        </div>
      </section>`;
  }
  function mountWindows(root) {
    const area = $("sampling");
    if (!area) return () => {};
    const panel = SlotOrder.windowPanel($("sw-bars"), windowMs, (ms) => {
      windowMs = ms;
      syncSelection();
    });
    function syncSelection() {
      const u = new URL(location.href);
      params(u);
      u.hash = "sampling";
      history.replaceState(history.state, "", u);
      const details = $("sr-details").open;
      root.innerHTML = content();
      $("sr-details").open = details;
      paint();
    }
    area.addEventListener("change", (e) => {
      const { id, value } = e.target;
      if (id === "sw-order" && data.policies.includes(value)) order = value;
      else if (id === "sw-group" && [1, 2, 3, 4].includes(+value))
        block = +value;
      else if (id === "sw-basis" && clocks.includes(value)) basis = value;
      else return;
      syncSelection();
    });
    function paint() {
      $("sw-order").value = order;
      $("sw-group").value = String(block);
      $("sw-basis").value = basis;
      const r = pick(order, block);
      const ix = windows.durationsMS.indexOf(windowMs);
      const series = windows.runs[r.slot - 1];
      if (series.slot !== r.slot || ix < 0) return;
      panel.update(series[basis].map((channel) => channel[ix]));
      $("sw-read").textContent =
        t("run") +
        " " +
        String(r.slot).padStart(2, "0") +
        "　·　" +
        windowMs / 1000 +
        " s";
      $("sw-launch").href = $("sr-live").href;
    }
    paint();
    return paint;
  }
  function content() {
    return `<div class="sr-top"><div class="sectionTag">06　/　${t("tag")}　·　WASM　·　16 × 60 s</div>
      <h2 id="sr-title">${t("title")}</h2>
      <p>${t("intro")}</p>
      </div>
      <div class="sr-split">${matrix()}${detail()}</div>
      <p class="sr-caution">${t("limits")}</p>
      <div class="sr-hide" id="sr-notice" role="status"></div>`;
  }
  function section() {
    return data
      ? `<section id="reserve" class="timingPanel" aria-labelledby="sr-title">${content()}</section>${windowSection()}`
      : "";
  }
  function mount() {
    if (!data) return;
    const root = $("reserve");
    if (!root) return;
    const paint = mountWindows(root);
    root.addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "sr-skip" || b.id === "sr-back") {
        const down = b.id === "sr-skip";
        const target = down
          ? $("sr-selected")
          : root.querySelector('[data-srun][aria-pressed="true"]');
        (down ? target : $("sr-grid")).scrollIntoView({ block: "start" });
        target.focus({ preventScroll: true });
        return;
      }
      if (b.id === "sr-share") {
        const value = selectedLink().href;
        try {
          await navigator.clipboard.writeText(value);
          b.textContent = t("copied");
        } catch {
          let f = $("sr-url");
          if (!f) {
            f = document.createElement("input");
            f.id = "sr-url";
            f.readOnly = true;
            f.setAttribute("aria-label", t("share"));
            b.after(f);
          }
          f.value = value;
          f.select();
        }
        return;
      }
      let next;
      if (b.dataset.srun) {
        const r = data.runs.find((r) => r.slot === Number(b.dataset.srun));
        order = r.policy;
        block = r.block;
        next = '[data-srun="' + r.slot + '"]';
      } else if (b.dataset.sbasis) {
        basis = b.dataset.sbasis;
        next = '[data-sbasis="' + basis + '"]';
      } else return;
      const wasOpen = $("sr-details").open;
      const url = new URL(location.href);
      params(url);
      url.hash = "reserve";
      history.replaceState(history.state, "", url);
      root.innerHTML = content();
      $("sr-details").open = wasOpen;
      paint();
      root.querySelector(next).focus({ preventScroll: true });
      const r = pick(order, block);
      $("sr-notice").textContent = [
        t(order),
        t("group") + " " + block,
        t(basis),
        pct(ratio(r[basis][1])),
        t(r.met ? "full" : "miss"),
      ].join(". ");
    });
  }
  return {
    section,
    mount,
    params,
    jump: () => (data ? `<a href="#reserve">${t("jump")} ↓</a>` : ""),
  };
})();
