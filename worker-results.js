// Paired observations from public loops. Reading this panel starts no model.
const WorkerResults = (() => {
  const labels = {
    jump: ["1 vs 2 workers", "워커 1개와 2개", "ワーカー数の比較"],
    recorded: ["Recorded comparison", "사전 측정 결과", "計測済みの結果"],
    heading: [
      "What changes when pose runs on its own worker?",
      "자세를 따로 분석하면 다른 채널의 처리 속도도 달라질까요?",
      "姿勢専用のワーカーで、ほかのチャンネルはどう変わる？",
    ],
    intro: [
      "One worker cycles through every active feed. With two, one handles pose alone while the other cycles through the remaining feeds. We replayed the same public clips on one Mac with the same models. Each run samples different frames.",
      "워커가 하나면 모든 채널을 차례로 처리합니다. 두 개면 하나는 자세만 분석하고 다른 하나가 나머지 영상을 순환합니다. Mac 한 대에서 같은 공개 영상과 모델을 썼습니다. 실제로 읽은 프레임은 실행마다 다릅니다.",
      "ワーカーが1つの場合は全映像を順番に処理します。2つの場合は一方が姿勢専用になり、もう一方が残りの映像を順番に処理します。1台のMacで同じ公開映像とモデルを使いました。処理したフレームは実行ごとに異なります。",
    ],
    left: [
      "Runs meeting all criteria",
      "모든 기준을 충족한 횟수",
      "全条件を満たした回数",
    ],
    note: [
      "Choose a cell to compare a pair. The four marks show the four blocks in order.",
      "칸을 선택하면 같은 묶음의 두 실행을 비교합니다. 표시 네 개는 왼쪽부터 묶음 1~4의 결과입니다.",
      "マスを選ぶと、同じ組の2回を比較できます。4つの印は左から第1〜4組の結果です。",
    ],
    poseAlways: ["Active feeds", "분석 영상", "対象の映像"],
    one: ["1 worker", "워커 1개", "ワーカー1つ"],
    two: ["2 workers", "워커 2개", "ワーカー2つ"],
    pose: ["Pose", "자세", "姿勢"],
    fire: ["Fire", "화재", "火災"],
    vehicles: ["Vehicles", "차량", "車両"],
    helmets: ["Hard hats", "안전모", "ヘルメット"],
    all: ["All four feeds", "네 채널 전체", "全4チャンネル"],
    fixed: [
      "Pose is always on channel 4. The panels compare only the selected set.",
      "자세는 항상 4번 채널입니다. 선택한 구성끼리만 비교합니다.",
      "姿勢は常にチャンネル4です。同じ映像構成の結果を比較します。",
    ],
    block: ["Block", "묶음", "組"],
    switch: ["Choose a pair of runs", "비교할 묶음 선택", "比較する組を選択"],
    select: ["Select feeds", "영상 구성 선택", "映像の組み合わせ"],
    frame: ["Input frame", "입력 프레임 시각", "入力フレーム時刻"],
    playhead: ["Playhead", "재생 위치", "再生位置"],
    basis: ["Sampling clock", "관측 시각 기준", "観測時刻の基準"],
    scores: ["Pose scores shown", "자세 점수 표시율", "姿勢スコア表示率"],
    basisHint: [
      "The clock changes the sampling bars only. All decisions use both clocks. Pose scores include new and reused scores among eligible updates.",
      "시각 기준을 바꾸면 관측 막대만 바뀝니다. 판정에는 두 시각을 모두 씁니다. 자세는 판독 가능한 갱신 중 새 점수나 이전 점수가 표시된 비율입니다.",
      "時刻の切り替えは観測の棒グラフだけに反映されます。判定には両方の時刻を使います。姿勢は判定可能な更新のうち、新規または前回のスコアが表示された割合です。",
    ],
    opportunities: [
      "Sampling in one second",
      "1초 구간의 관측 기회",
      "1秒間の観測機会",
    ],
    atOne: ["At least once", "한 번 이상", "1回以上"],
    atTwo: ["At least twice", "두 번 이상", "2回以上"],
    denominator: [
      "The bars show how often a one-second interval can include one or two distinct timestamps. We count each possible start within a continuous segment. A dash means no interval was available.",
      "1초 구간 안에 서로 다른 시각의 영상이 한 번 이상 또는 두 번 이상 들어오는 비율입니다. 연속된 영상에서 1초 구간을 시작할 수 있는 시각이 분모입니다. 구간이 없으면 ‘—’로 표시합니다.",
      "1秒間に、異なる時刻の映像を1回以上、または2回以上処理できる割合です。映像が途切れずに1秒間続く開始時刻の長さを分母とします。該当する区間がない場合は「—」です。",
    ],
    span: ["Possible starts", "시작 가능 시간", "開始できる時間"],
    conditions: ["Criteria met", "충족한 기준", "達成した条件"],
    yes: ["Met", "충족", "達成"],
    no: ["Missed", "미달", "未達"],
    poseGap: ["Pose gap P95", "자세 입력 간격 P95", "姿勢の入力間隔 P95"],
    otherGaps: [
      "Worst other gap P95",
      "다른 채널 최대 P95",
      "他の入力間隔 P95の最大値",
    ],
    visible: ["Pose scores shown", "자세 점수 표시율", "姿勢スコア表示率"],
    fresh: ["New scores per second", "초당 새 점수", "毎秒の新規スコア数"],
    actual: ["Shown / eligible", "표시 / 판독 가능", "表示 / 判定可能"],
    updates: ["Screen updates", "화면 갱신", "画面更新"],
    latency: [
      "Capture to update · P50 / P95",
      "입력부터 갱신까지 · P50 / P95",
      "入力から表示更新まで・P50 / P95",
    ],
    overlap: [
      "Time with two jobs in flight",
      "두 작업이 겹친 시간",
      "2つの処理が重なった時間",
    ],
    discarded: [
      "Loops / discarded responses",
      "반복 경계 / 폐기한 응답",
      "繰り返し境界 / 破棄した応答",
    ],
    details: [
      "See every criterion and timing cost",
      "판정 기준과 소요 시간 자세히 보기",
      "判定条件と処理時間を見る",
    ],
    rule: [
      "The pose gap P95 must stay at or below 500 ms, scores must appear on at least 85% of eligible updates and at least 1.5 new scores must appear per second. Every other feed needs a gap P95 of at most 1,500 ms. Gap criteria use the playhead.",
      "재생 위치 기준으로 자세 입력 간격의 95백분위수는 500ms 이하, 점수 표시율은 85% 이상, 새 점수는 초당 1.5회 이상이어야 합니다. 나머지 각 채널의 입력 간격도 95백분위수가 1,500ms 이하여야 합니다.",
      "再生位置で測った姿勢の入力間隔の95パーセンタイルは500ms以下、スコア表示率は85%以上、新規スコアは毎秒1.5回以上です。他の各チャンネルも入力間隔の95パーセンタイルが1,500ms以下であることを確認します。",
    ],
    loss: [
      "For each non-pose feed we check both one and two observations on each clock. The reference and the comparison must both be positive, with a loss of at most 5 percentage points from one worker in the same block. All checks use unrounded values.",
      "자세 이외의 채널마다 한 번과 두 번 이상 관측한 비율을 두 시각에서 각각 검사합니다. 두 실행 모두 0%를 넘어야 합니다. 같은 묶음의 워커 1개 결과보다 5%포인트를 초과해 낮아지면 미달입니다. 반올림 전에 판정합니다.",
      "姿勢以外の各チャンネルについて、1回以上と2回以上の割合を両方の時刻で確認します。いずれも0%を超え、同じ組のワーカー1つの場合に比べて低下幅が5ポイント以内であれば達成です。丸める前の値で判定します。",
    ],
    cost: [
      "Overlap counts time between capture and receipt for two jobs whose results were displayed. Discarded jobs are excluded. CPU load, energy use and display hardware latency were not measured.",
      "화면에 반영된 작업에 한해 입력부터 응답 수신까지 두 작업이 겹친 시간을 셌습니다. 폐기한 작업은 제외했습니다. CPU 부하·전력 사용량·디스플레이 자체의 지연은 측정하지 않았습니다.",
      "画面に反映された処理について、入力から応答の受信までの時間が重なった部分を集計しました。破棄した処理は除外しました。CPU負荷、消費電力、ディスプレイ自体の遅延は測定していません。",
    ],
    limits: [
      "One browser, repeated clips and 60-second runs. Measuring sampling opportunities cannot establish detection accuracy or long-term capacity. Two workers can use more CPU and memory. The default stays at one.",
      "한 브라우저에서 같은 영상을 반복한 60초 실험입니다. 관측 기회만으로 탐지 정확도나 장시간 처리 능력은 알 수 없습니다. 워커 두 개는 CPU와 메모리를 더 쓸 수 있어 기본값은 하나로 유지합니다.",
      "1つのブラウザで同じ映像を繰り返した各60秒の試験です。観測機会から検出精度や長時間の処理能力は判断できません。ワーカーを増やすとCPUやメモリを多く使う場合があり、既定は1つです。",
    ],
    trial: ["Run", "실행", "実行"],
    open: ["Try this setup", "이 구성으로 직접 실행", "この構成で試す"],
    share: ["Copy comparison link", "비교 링크 복사", "比較リンクをコピー"],
    copied: ["Link copied", "링크 복사됨", "コピーしました"],
    download: [
      "Download all 56 runs · CSV",
      "전체 56회 내려받기 · CSV",
      "全56回の結果・CSV",
    ],
    method: ["Methods and results", "실험 방법과 결과", "実験方法と結果"],
    traces: ["Raw timing records", "원시 시각 기록", "時刻の元データ"],
    top: ["Back to comparisons", "비교 목록으로", "比較一覧へ"],
    error: [
      "Could not verify the worker comparison. See the published measurements.",
      "워커 비교 자료를 확인할 수 없습니다. 공개된 측정 기록을 열어 보세요.",
      "ワーカーの比較データを確認できません。公開記録をご覧ください。",
    ],
  };

  const $ = (id) => document.getElementById(id);
  const lang = () =>
    ["ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (key) => labels[key][{ en: 0, ko: 1, ja: 2 }[lang()]];
  const suffix = () => (lang() === "en" ? "" : "." + lang());
  const guide = () =>
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
  const series = [1, 2],
    blocks = [1, 2, 3, 4],
    times = ["playhead", "frame"];
  const roles = ["fire", "vehicles", "helmets", "pose"];
  const sets = ["1234", "124", "134", "234", "14", "24", "34"];
  const query = new URL(location.href).searchParams;
  let feeds = sets.includes(query.get("feeds")) ? query.get("feeds") : sets[0];
  let workers = query.get("workers") === "1" ? 1 : 2;
  let block = /^[1-4]$/.test(query.get("block")) ? +query.get("block") : 1;
  let basis = query.get("basis") === "playhead" ? "playhead" : "frame";
  const pct = (n, d) => {
    if (!d) return "—";
    const v = (100 * n) / d;
    if (n > 0 && v < 0.05) return "&lt;0.1%";
    if (n < d && v >= 99.95) return "&gt;99.9%";
    return v.toFixed(1) + "%";
  };
  const ms = (us) => (us === null ? "—" : (us / 1000).toFixed(1) + " ms");
  const seconds = (us) => (us / 1e6).toFixed(2) + " s";
  const sum = (arr) => arr.reduce((a, b) => a + b, 0);
  const worker = (n) => t(n === 1 ? "one" : "two");
  const feedName = (code) =>
    code === sets[0]
      ? t("all")
      : [...code].map((n) => t(roles[+n - 1])).join(" · ");
  const name = (n) =>
    lang() === "ja" ? "第" + n + "組" : t("block") + " " + n;
  const label = (x) => t(x ? "yes" : "no");
  const show = (row) => pct(row.pose.shown, row.pose.eligible);
  const thresholdKeys = ["poseGap", "visible", "new", "otherGaps"];
  const kept = (feed, base, key) => {
    if (!feed.spanUS || !base.spanUS || !feed[key] || !base[key]) return false;
    const left = BigInt(feed.spanUS),
      right = BigInt(base.spanUS);
    return (
      100n * (BigInt(feed[key]) * right - BigInt(base[key]) * left) >=
      -5n * left * right
    );
  };
  // Do not show good-looking bars with a missing run, a mismatched reference
  // or a check that disagrees with the published integer time totals.
  function read() {
    const raw = $("workerEvidence");
    if (!raw) return null;
    const data = JSON.parse(raw.textContent);
    if (
      data.schema !== 1 ||
      data.durationMS !== 60000 ||
      data.runs.length !== 56 ||
      data.criteria.poseP95US !== 500000 ||
      data.criteria.visiblePerEligible !== 0.85 ||
      data.criteria.newPerSecond !== 1.5 ||
      data.criteria.otherP95US !== 1500000 ||
      data.criteria.windowUS !== 1000000 ||
      data.criteria.allowedLossPP !== 5 ||
      !/^[a-f0-9]{64}$/.test(data.traceSHA256) ||
      data.feeds.join("/") !== sets.join("/")
    )
      return null;
    const valid = (n) => Number.isSafeInteger(n) && n >= 0;
    const seen = new Set();
    for (const [i, r] of data.runs.entries()) {
      const k = [r.feeds, r.workers, r.block].join("-");
      if (
        seen.has(k) ||
        r.slot !== i + 1 ||
        !sets.includes(r.feeds) ||
        !series.includes(r.workers) ||
        !blocks.includes(r.block)
      )
        return null;
      seen.add(k);
      const ref = data.runs[r.baselineSlot - 1];
      if (
        !ref ||
        ref.workers !== 1 ||
        ref.feeds !== r.feeds ||
        ref.block !== r.block ||
        Math.abs(ref.slot - r.slot) > 1
      )
        return null;
      const items = [
        ...r.updates,
        ...r.cuts,
        ...r.discards,
        r.latencyUS.p50,
        r.latencyUS.p95,
        r.overlapUS,
        r.pose.new,
        r.pose.eligible,
        r.pose.shown,
      ];
      if (
        !items.every(valid) ||
        [r.updates, r.cuts, r.discards].some((arr) => arr.length !== 4) ||
        r.latencyUS.p50 > r.latencyUS.p95 ||
        r.pose.new > r.pose.shown ||
        r.pose.shown > r.pose.eligible ||
        r.pose.eligible > r.updates[3] ||
        r.overlapUS > 60000000 ||
        (r.workers === 1 && r.overlapUS)
      )
        return null;
      const pg = r.playhead[3].gapP95US;
      const checks = [
        pg !== null && pg <= 500000,
        r.pose.eligible > 0 && 100 * r.pose.shown >= 85 * r.pose.eligible,
        r.pose.new >= 90,
        r.playhead
          .slice(0, 3)
          .every((s) => !s || (s.gapP95US !== null && s.gapP95US <= 1500000)),
      ];
      if (thresholdKeys.some((k, j) => r.timing[k] !== checks[j])) return null;
      for (const clock of times) {
        if (r[clock].length !== 4) return null;
        for (const [j, feed] of r[clock].entries()) {
          const active = r.feeds.includes(String(j + 1));
          if (active !== !!feed || active !== r.updates[j] > 0) return null;
          if (!feed) {
            if (r.cuts[j] || r.discards[j]) return null;
            continue;
          }
          if (feed.gapP95US !== null && !valid(feed.gapP95US)) return null;
          if (j === 3) continue;
          if (
            ![feed.oneUS, feed.twoUS, feed.spanUS].every(valid) ||
            feed.twoUS > feed.oneUS ||
            feed.oneUS > feed.spanUS
          )
            return null;
          for (const [key, flag] of [
            ["oneUS", "keptOne"],
            ["twoUS", "keptTwo"],
          ]) {
            const ok = kept(feed, ref[clock][j], key);
            if (ok !== feed[flag]) return null;
            checks.push(ok);
          }
        }
      }
      if (
        checks.length !== r.required ||
        checks.filter(Boolean).length !== r.passed ||
        checks.every(Boolean) !== r.met
      )
        return null;
    }
    for (const n of series)
      for (const set of sets) {
        if (
          data.runs.filter((r) => r.feeds === set && r.workers === n && r.met)
            .length !== data.totals[n].met[set]
        )
          return null;
      }
    return data;
  }
  let data = null;
  try {
    data = read();
  } catch {
    /* Keep other timing studies available. */
  }
  const cell = (set, n, b) =>
    data.runs.find((r) => r.workers === n && r.feeds === set && r.block === b);
  const pick = (n) => cell(feeds, n, block);
  function params(u) {
    for (const [k, v] of Object.entries({ workers, feeds, block, basis }))
      u.searchParams.set(k, v);
    return u;
  }
  function link(live = false) {
    const u = new URL(live ? "dispatch.html" : "timing.html", location.href);
    u.searchParams.set("lang", lang());
    if (live) {
      u.searchParams.set("clip", "cadence");
      u.searchParams.set("study", "workers");
    } else u.hash = "workers";
    return params(u).href;
  }
  function matrix() {
    return `<div class="wr-sets">
      <h3 id="wr-choose">${t("left")}</h3>
      <p>${t("note")}</p>
      <div class="wr-table" role="group" aria-labelledby="wr-choose">
        <small>${t("poseAlways")}</small><b>${worker(1)}</b><b>${worker(2)}</b>
        ${sets
          .map(
            (
              set,
            ) => `<div class="wr-label" data-in="${set === feeds}"><span>${set.length}</span><b>${feedName(set)}</b></div>
          ${series
            .map((n) => {
              const rs = blocks.map((b) => cell(set, n, b)),
                count = data.totals[n].met[set];
              const text = rs
                .map((r) => name(r.block) + " " + label(r.met))
                .join(", ");
              return `<button type="button" aria-controls="wr-pair" aria-label="${feedName(set)}, ${worker(n)}, ${count}/4. ${text}" aria-pressed="${n === workers && set === feeds}" data-wr-set="${set}" data-wr-arm="${n}" data-full="${count === 4}">
              <b>${count}<span>/4</span></b><span class="wr-marks" aria-hidden="true">${rs.map((r) => `<i data-pass="${r.met}">${r.met ? "✓" : "×"}</i>`).join("")}</span>
            </button>`;
            })
            .join("")}`,
          )
          .join("")}
      </div>
      <small>${t("fixed")}</small>
    </div>`;
  }
  function controls() {
    return `<div class="wr-choice">
      <div role="group" aria-label="${t("switch")}"><span>${t("block")}</span>
        ${blocks.map((i) => `<button type="button" data-wr-group="${i}" aria-label="${name(i)}" aria-pressed="${i === block}">${i}</button>`).join("")}
      </div>
      <div role="group" aria-label="${t("basis")}">
        ${["frame", "playhead"].map((c) => `<button type="button" data-wr-clock="${c}" aria-pressed="${basis === c}">${t(c)}</button>`).join("")}
      </div></div>`;
  }
  function score(r) {
    return `<div class="wr-score" data-arm="${r.workers}">
      <div><b>${worker(r.workers)}</b><small>${t("trial")} ${r.slot}</small></div>
      <strong data-wr-score="${r.workers}">${show(r)}</strong>
      <span>${r.pose.shown} / ${r.pose.eligible}</span>
      <small data-met="${r.met}">${r.met ? "✓" : "×"} ${t("conditions")}　${r.passed}/${r.required}</small>
    </div>`;
  }
  function opportunity(r, i) {
    const f = r[basis][i];
    const w = (n) => (f.spanUS ? (100 * n) / f.spanUS : 0);
    return `<div class="wr-feed" data-arm="${r.workers}" data-feed="${i + 1}">
      <small>${worker(r.workers)}</small>
      <div class="wr-line" aria-hidden="true"><i style="width:${w(f.oneUS)}%"></i><b style="width:${w(f.twoUS)}%"></b></div>
      <span>${pct(f.oneUS, f.spanUS)}</span><b>${pct(f.twoUS, f.spanUS)}</b></div>`;
  }
  function graphs(pair) {
    return `<div class="wr-view" id="wr-pair">
      <div class="wr-name"><h3 id="wr-view-title" tabindex="-1">${feedName(feeds)}</h3><span>${name(block)}</span></div>
      <button type="button" id="wr-repick">↑ ${t("select")}</button>
      ${controls()}
      <div class="wr-scores"><b>${t("scores")}</b>${pair.map(score).join("")}</div>
      <div class="wr-measure"><b>${t("opportunities")}</b><span>${t("atOne")}</span><b>${t("atTwo")}</b></div>
      ${[...feeds.slice(0, -1)]
        .map(
          (ch) => `<div class="wr-lane">
      <b>${t(roles[+ch - 1])}</b>${pair.map((r) => opportunity(r, +ch - 1)).join("")}</div>`,
        )
        .join("")}
      <p>${t("basisHint")}</p>
    </div>`;
  }

  function detail(pair) {
    const status = (n, ok) =>
      `<span data-met="${ok}">${ok ? "✓" : "×"} ${n}</span>`;
    const row = (title, fn) =>
      `<tr><th scope="row">${title}</th>${pair.map((r) => `<td>${fn(r)}</td>`).join("")}</tr>`;
    const sub = (title) =>
      `<tr class="wr-sub"><th colspan="3" scope="colgroup">${title}</th></tr>`;
    return `<details id="wr-detail"><summary>${t("details")}</summary>
      <p>${t("rule")}</p><p>${t("loss")}</p><p>${t("denominator")}</p>
      <table><thead><tr><th scope="col">${name(block)}</th>${pair.map((r) => `<th scope="col">${worker(r.workers)} <small>· ${t("trial")} ${r.slot}</small></th>`).join("")}</tr></thead>
      <tbody>
        ${row(t("poseGap"), (r) => status(ms(r.playhead[3].gapP95US), r.timing.poseGap))}
        ${row(t("visible"), (r) => status(show(r), r.timing.visible))}
        ${row(t("actual"), (r) => r.pose.shown + " / " + r.pose.eligible)}
        ${row(t("fresh"), (r) => status((r.pose.new / 60).toFixed(2), r.timing.new))}
        ${row(t("otherGaps"), (r) => {
          const gaps = r.playhead
            .slice(0, 3)
            .filter(Boolean)
            .map((f) => f.gapP95US);
          return status(
            gaps.includes(null) ? "—" : ms(Math.max(...gaps)),
            r.timing.otherGaps,
          );
        })}
        ${[...feeds.slice(0, -1)]
          .map((ch) =>
            times
              .map((c) => {
                const get = (r) => r[c][+ch - 1];
                return (
                  sub(t(roles[+ch - 1]) + " · " + t(c)) +
                  row(t("span"), (r) =>
                    get(r).spanUS ? seconds(get(r).spanUS) : "—",
                  ) +
                  row(t("atOne"), (r) =>
                    status(pct(get(r).oneUS, get(r).spanUS), get(r).keptOne),
                  ) +
                  row(t("atTwo"), (r) =>
                    status(pct(get(r).twoUS, get(r).spanUS), get(r).keptTwo),
                  )
                );
              })
              .join(""),
          )
          .join("")}
        ${sub(t("trial") + " · 60 s")}
        ${row(t("updates"), (r) => sum(r.updates))}
        ${row(t("latency"), (r) => ms(r.latencyUS.p50) + " / " + ms(r.latencyUS.p95))}
        ${row(t("overlap"), (r) => seconds(r.overlapUS))}
        ${row(t("discarded"), (r) => sum(r.cuts) + " / " + sum(r.discards))}
      </tbody></table><p>${t("cost")}</p>
    </details>`;
  }
  const csvFields = [
    "slot",
    "block",
    "active_channels",
    "workers",
    "baseline_slot",
    "passed",
    "required",
    "met",
    "pose_gap_p95_us",
    "scores_shown",
    "eligible",
    "new_scores",
    "new_scores_per_s",
    "updates",
    "latency_p50_us",
    "latency_p95_us",
    "overlap_us",
    "loops",
    "discarded",
  ];
  function csv() {
    const headers = csvFields.slice();
    for (const c of times)
      for (const id of ["fire", "vehicle", "ppe"])
        for (const k of [
          "span_us",
          "once_us",
          "twice_us",
          "once_met",
          "twice_met",
        ])
          headers.push([id, c, k].join("_"));
    const rows = data.runs.map((r) => {
      const v = [
        r.slot,
        r.block,
        r.feeds,
        r.workers,
        r.baselineSlot,
        r.passed,
        r.required,
        +r.met,
        r.playhead[3].gapP95US,
        r.pose.shown,
        r.pose.eligible,
        r.pose.new,
        (r.pose.new / 60).toFixed(6),
        sum(r.updates),
        r.latencyUS.p50,
        r.latencyUS.p95,
        r.overlapUS,
        sum(r.cuts),
        sum(r.discards),
      ];
      for (const c of times)
        for (const f of r[c].slice(0, 3))
          v.push(
            ...(f
              ? [f.spanUS, f.oneUS, f.twoUS, +f.keptOne, +f.keptTwo]
              : Array(5).fill("")),
          );
      return v.join(",");
    });
    const blob = new Blob([[headers.join(","), ...rows, ""].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "browser-worker-comparison.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function content() {
    if (!data)
      return `<h2 id="wr-title">${t("jump")}</h2><a href="${guide()}outputs/worker-study.json">${t("error")}</a>`;
    const pair = series.map(pick);
    return `<div class="wr-intro">
        <div class="sectionTag">08　/　${t("recorded")}　·　WASM　·　56 × 60 s</div>
        <h2 id="wr-title">${t("heading")}</h2><p>${t("intro")}</p>
      </div>
      <div class="wr-comparison">${matrix()}${graphs(pair)}</div>
      <div class="wr-go">
       <a id="wr-live" href="${link(true)}">${t("open")} · ${worker(workers)} ↗</a>
       <button id="wr-copy" type="button">${t("share")}</button>
       <button id="wr-csv" type="button">${t("download")}</button>
      </div>
      <p class="wr-note">${t("limits")}</p>
      ${detail(pair)}
      <div class="wr-foot">
        <a href="${guide()}docs/browser-workers${suffix()}.md">${t("method")} ↗</a>
        <a href="${guide()}outputs/worker-study.json">JSON ↗</a>
        <a href="${guide()}research/worker-runs.json">${t("traces")} ↗</a>
        <a href="#timing">${t("top")} ↑</a>
      </div>
      <div class="wr-access" role="status" id="wr-announce"></div>`;
  }
  function section() {
    return `<section id="workers" class="timingPanel" aria-labelledby="wr-title">${content()}</section>`;
  }
  function mount() {
    if (!data) return;
    const root = $("workers");
    root.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "wr-copy") {
        const address = link();
        try {
          await navigator.clipboard.writeText(address);
          b.textContent = t("copied");
          $("wr-announce").textContent = t("copied");
        } catch {
          let field = $("wr-url");
          if (!field) {
            field = document.createElement("input");
            field.id = "wr-url";
            field.readOnly = true;
            field.setAttribute("aria-label", t("share"));
            b.after(field);
          }
          field.value = address;
          field.select();
        }
        return;
      }
      if (b.id === "wr-csv") return csv();
      if (b.id === "wr-repick") {
        const cell = root.querySelector('.wr-table [aria-pressed="true"]');
        cell.focus({ preventScroll: true });
        cell.scrollIntoView({ block: "center" });
        return;
      }
      let focus;
      const d = b.dataset;
      if (sets.includes(d.wrSet) && series.includes(+d.wrArm)) {
        feeds = d.wrSet;
        workers = +d.wrArm;
        focus = '[data-wr-set="' + feeds + '"][data-wr-arm="' + workers + '"]';
      } else if (blocks.includes(+d.wrGroup)) {
        block = +d.wrGroup;
        focus = '[data-wr-group="' + block + '"]';
      } else if (times.includes(d.wrClock)) {
        basis = d.wrClock;
        focus = '[data-wr-clock="' + basis + '"]';
      } else return;
      const opened = $("wr-detail").open;
      const u = params(new URL(location.href));
      u.hash = "workers";
      history.replaceState(history.state, "", u);
      root.innerHTML = content();
      $("wr-detail").open = opened;
      const current = pick(workers);
      if (d.wrSet && getComputedStyle($("wr-repick")).display !== "none") {
        $("wr-view-title").focus({ preventScroll: true });
        $("wr-pair").scrollIntoView({ block: "start" });
      } else root.querySelector(focus).focus({ preventScroll: true });
      $("wr-announce").textContent = [
        feedName(feeds),
        worker(workers),
        name(block),
        t(basis),
        label(current.met),
        current.passed + "/" + current.required,
      ].join(", ");
    };
  }
  return {
    section,
    mount,
    params,
    jump: () => `<a href="#workers">${t("jump")} ↓</a>`,
  };
})();
