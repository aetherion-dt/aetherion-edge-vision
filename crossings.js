import {
  compareMinutes,
  reversals,
  sensitivity,
  explainChange,
  recoveryRanges,
  boundedChange,
  reviewMagnitude,
  reviewDifferences,
  durationStudy,
  gapTimeline,
  priorityWindow,
  recoveryPlan,
  rankGapStarts,
  compareRecoveryWindows,
  correctionQueue,
} from "./crossings-core.mjs";
const el = (id) => document.getElementById(id);
const text = (id, value) => (el(id).textContent = value);
const pick = (en, ko, ja) =>
  ({ en, ko, ja })[document.documentElement.lang] || en;
const signed = (n) => (n > 0 ? "+" + n : String(n));
const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Australia/Melbourne",
  hour: "2-digit",
  minute: "2-digit",
});
let counts,
  start,
  cases,
  offset = 9,
  masked = true;
function explain(i, clock) {
  const { pairs, largest, effect } = explainChange(
    counts,
    i,
    masked ? offset : null,
  );
  text(
    "breakdown",
    pick(
      "Minute pairs · Bias from zero filling ",
      "분별 증감 상세 · 0 대입 오차 ",
      "分ごとの内訳・ゼロ補完の誤差 ",
    ) + signed(effect),
  );
  text("minutes", pick("Time pair", "시각 쌍", "時刻"));
  text("raw", pick("Counts", "통행 횟수", "通過回数"));
  text("change", pick("Δ", "증감", "差"));
  text("afterFill", pick("Filled Δ", "0 대입 후", "補完後"));
  el("pairs").replaceChildren(
    ...pairs.map((pair, k) => {
      const tr = document.createElement("tr");
      const values = [
        clock(i - 9 + k) + " → " + clock(i - 4 + k),
        pair.before + " → " + pair.after,
        signed(pair.recorded),
        signed(pair.filled),
      ];
      values.forEach((content, col) => {
        const cell = document.createElement(col === 0 ? "th" : "td");
        if (col === 0) cell.scope = "row";
        if (col === 2 && largest > 0 && Math.abs(pair.recorded) === largest)
          cell.className = "peak";
        if (col === 3 && pair.affected) cell.className = "altered";
        cell.textContent = content;
        tr.append(cell);
      });
      return tr;
    }),
  );
  text(
    "pairNote",
    pick(
      "Each row compares counts five minutes apart. Sum the changes to reconstruct the totals. The largest absolute recorded difference is " +
        largest +
        ".",
      "5분 간격으로 짝지은 두 시각의 통행 횟수를 비교합니다. 각 열의 증감 5개를 더하면 전체 증감이 됩니다. 원본의 최대 변화 폭은 " +
        largest +
        "회입니다.",
      "5分間隔の通過回数を比較します。各列の差を足すと全体の増減になります。実測で最も大きな変化幅は" +
        largest +
        "回です。",
    ),
  );
}
let scenario;
let cachedCutoff, study, durations;
let positionFilter = "all";
function showDurations() {
  const labels = {
    all: pick("All", "전체", "すべて"),
    within: pick("One half", "한 구간 안", "片側のみ"),
    across: pick("Both halves", "경계 걸침", "境界をまたぐ"),
  };
  text(
    "outageTitle",
    pick("Consecutive gaps", "연속 결측 비교", "連続欠測の比較") +
      " · |Δ| ≥ " +
      cachedCutoff,
  );
  text("length", pick("Minutes", "분", "分"));
  text("trialCount", pick("Trials", "조합", "試行"));
  text("lost", pick("Missed", "검토 누락", "見逃し"));
  text("added", pick("Added", "추가 검토", "追加確認"));
  text(
    "outageNote",
    pick(
      "Shares of all trials in each row. A gap can fall within one five-minute period or span both. A dash means no such trial. Overlapping simulations do not measure outage frequency.",
      "각 행의 전체 조합 대비 비율입니다. 결측이 한쪽 5분 안에 있거나 두 구간에 걸친 경우를 나눠 봅니다. 해당 조합이 없으면 —로 표시합니다. 실제 장애 발생률은 아닙니다.",
      "割合の分母は各行の試行数です。欠測が片方の5分間に収まる場合と境界をまたぐ場合を比較できます。該当なしは「—」です。実際の障害発生率ではありません。",
    ),
  );
  for (const [id, label] of Object.entries(labels)) {
    text(id, label);
    el(id).setAttribute("aria-pressed", String(positionFilter === id));
    el(id).onclick = () => {
      positionFilter = id;
      showDurations();
      revealOutages();
    };
  }
  el("outageRows").replaceChildren(
    ...durations.map((row) => {
      const data = row[positionFilter];
      const tr = document.createElement("tr");
      const duration = document.createElement("th");
      duration.scope = "row";
      duration.textContent = row.duration;
      tr.append(duration);
      const trials = tr.insertCell();
      trials.textContent = data.trials;
      for (const key of ["missed", "extra"]) {
        const cell = tr.insertCell();
        if (!data.trials) {
          cell.textContent = "—";
          continue;
        }
        const share = (data[key] * 100) / data.trials;
        cell.textContent = data[key] + " (" + share.toFixed(1) + "%)";
        cell.style.setProperty("--share", share + "%");
      }
      return tr;
    }),
  );
}
function revealOutages() {
  if (el("outages").open)
    el("outages").scrollIntoView({ block: "center", behavior: "instant" });
}
el("outages").addEventListener("toggle", revealOutages);
el("arrival").addEventListener("toggle", () => {
  if (el("arrival").open)
    el("arrival").scrollIntoView({ block: "center", behavior: "instant" });
});
let delay = 5;
let ranking,
  rankGain = false;
function showDecisions(rows, clock, target) {
  const panel = el("decisions");
  panel.hidden = !rows;
  el("issued").replaceChildren();
  if (!rows) {
    panel.open = false;
    return;
  }
  const remaining = rows.filter((r) => r.after !== "same").length;
  text(
    "decisionTitle",
    pick(
      "Window decisions · still different ",
      "구간별 판정 · 남은 불일치 ",
      "区間別判定・不一致の残り ",
    ) +
      remaining +
      " / " +
      rows.length,
  );
  text(
    "decisionNote",
    pick(
      "Each cell compares the review decision at issue time with the complete record. A match can still have a different Δ.",
      "각 구간 종료 시점의 검토 여부를 원본과 대조합니다. 검토 여부가 일치해도 증감 수치는 다를 수 있습니다.",
      "各区間の終了時点で確認の要否を実測と照合します。判定が一致しても増減値が異なる場合があります。",
    ),
  );
  text("issueTime", pick("End", "종료", "終了"));
  const unit = pick(" min", "분", "分");
  text("slow", delay + unit);
  text("fast", target + unit);
  const labels = {
    same: pick("Match", "일치", "一致"),
    missed: pick("Missed", "누락", "見逃し"),
    extra: pick("Added", "추가", "追加"),
  };
  for (const r of rows) {
    const tr = el("issued").insertRow();
    const head = document.createElement("th");
    head.scope = "row";
    head.textContent = clock(r.end);
    tr.append(head);
    for (const [state, delta] of [
      [r.before, r.from],
      [r.after, r.to],
    ]) {
      const cell = tr.insertCell();
      cell.textContent = labels[state] + " " + signed(delta);
      cell.dataset.state = state;
    }
  }
}
el("decisions").addEventListener("toggle", () => {
  if (el("decisions").open)
    el("decisions").scrollIntoView({ block: "center", behavior: "instant" });
});
function showStarts(minute, cutoff, clock) {
  if (delay === 1) rankGain = false;
  const faster = delay === 10 ? 5 : 1;
  text("impactOrder", pick("Current impact", "현재 영향", "現在の影響"));
  text(
    "gainOrder",
    delay === 1
      ? pick("Shortest delay", "최단 지연", "最短の遅延")
      : pick("Avoided · ", "감소량 · ", "削減数 · ") +
          delay +
          " → " +
          faster +
          pick(" min", "분", "分"),
  );
  el("gainOrder").disabled = delay === 1;
  for (const id of ["impactOrder", "gainOrder"]) {
    el(id).setAttribute(
      "aria-pressed",
      String((id === "gainOrder") === rankGain),
    );
    el(id).onclick = () => {
      rankGain = id === "gainOrder";
      showStarts(minute, cutoff, clock);
      el("startComparison").scrollIntoView({
        block: "center",
        behavior: "instant",
      });
    };
  }
  if (
    ranking?.cutoff !== cutoff ||
    ranking.delay !== delay ||
    ranking.rankGain !== rankGain
  ) {
    ranking = {
      cutoff,
      delay,
      rankGain,
      list: rankGapStarts(counts, cutoff, delay, rankGain ? faster : null),
    };
  }
  const list = ranking.list;
  const index = list.findIndex((r) => r.minute === minute);
  text(
    "compareTitle",
    pick("Compare gap starts", "결측 시작 시각 비교", "欠測開始時刻の比較") +
      " · " +
      list.length +
      " / " +
      counts.length,
  );
  text(
    "compareRule",
    pick(
      "One simulated gap at a time. Only complete pre-recovery windows count. Sort by missed reviews, then added reviews, then earliest start. Selecting a time clears count limits.",
      "한 번에 한 시각만 가립니다. 복구 전 구간이 모두 있는 시각만 검토 누락 수, 추가 검토 수가 많은 순으로 비교합니다. 동률이면 이른 시각이 먼저입니다. 시각을 바꾸면 입력한 범위가 초기화됩니다.",
      "毎回1分だけを隠し、復旧前の全区間が揃う時刻を比較します。見逃し、追加確認の多い順で、同数なら早い時刻を優先します。時刻を変えると入力した上下限は消えます。",
    ),
  );
  const current = list[index];
  showDecisions(
    rankGain && current
      ? compareRecoveryWindows(
          gapTimeline(counts, minute, cutoff),
          delay,
          faster,
        )
      : null,
    clock,
    faster,
  );
  text("gainDetail", "");
  if (rankGain) {
    text(
      "compareRule",
      pick(
        "Same starts and cutoff. Rank by missed reviews avoided, then added reviews avoided, then earlier starts. Selecting a time clears count limits.",
        "같은 시각과 기준에서 복구를 앞당겼을 때 줄어드는 검토 누락 수, 추가 검토 수 순입니다. 동률이면 이른 시각이 먼저입니다. 시각 변경 시 범위 입력은 초기화됩니다.",
        "同じ開始時刻と基準で復旧を早めた場合に減らせる見逃し、追加確認の順に並べます。同数なら早い時刻を優先します。時刻を変えると上下限は消えます。",
      ),
    );
    if (current) {
      const { before, after } = current;
      text(
        "gainDetail",
        clock(minute) +
          " · " +
          delay +
          " → " +
          faster +
          pick(" min", "분", "分") +
          "\n" +
          pick("Missed ", "누락 ", "見逃し ") +
          before.missed +
          " → " +
          after.missed +
          " · " +
          pick("Added ", "추가 ", "追加 ") +
          before.extra +
          " → " +
          after.extra,
      );
    }
  }
  const label = (r, i) =>
    i +
    1 +
    ". " +
    clock(r.minute) +
    " · " +
    pick("Missed ", "누락 ", "見逃し ") +
    r.missed +
    " · " +
    pick("Added ", "추가 ", "追加 ") +
    r.extra;
  const select = el("startChoice");
  text("startLabel", pick("Selected start", "선택한 시각", "選択した時刻"));
  select.disabled = !list.length;
  select.replaceChildren(
    ...list.map((r, i) => new Option(label(r, i), r.minute)),
  );
  if (index < 0) {
    const excluded = new Option(
      clock(minute) +
        " · " +
        pick("Incomplete coverage", "구간 부족으로 제외", "記録不足で除外"),
      "",
    );
    excluded.disabled = true;
    select.prepend(excluded);
  }
  select.value = index < 0 ? "" : String(minute);
  function choose(m) {
    offset = 9;
    el("cursor").value = m;
    draw();
    select.focus({ preventScroll: true });
    el("startComparison").scrollIntoView({
      block: "nearest",
      behavior: "instant",
    });
  }
  select.onchange = () => {
    if (select.value) choose(Number(select.value));
  };
  el("leaders").replaceChildren(
    ...list.slice(0, 3).map((r, i) => {
      const b = document.createElement("button");
      b.textContent = label(r, i);
      b.setAttribute("aria-pressed", String(i === index));
      b.onclick = () => choose(r.minute);
      return b;
    }),
  );
}
el("startComparison").addEventListener("toggle", () => {
  if (el("startComparison").open)
    el("startComparison").scrollIntoView({
      block: "center",
      behavior: "instant",
    });
});
function showRecovery(rows, minute, cutoff, clock) {
  const stamp = clock(minute);
  showStarts(minute, cutoff, clock);
  text(
    "arrivalTitle",
    pick(
      "Wait or fill with zero?",
      "복구 대기와 0 대입 비교",
      "復旧待ちとゼロ補完の比較",
    ) +
      " · " +
      stamp +
      " · |Δ| ≥ " +
      cutoff,
  );
  for (const button of el("delays").children) {
    const minutes = Number(button.dataset.delay);
    button.textContent = minutes + pick(" min", "분", "分");
    button.setAttribute("aria-pressed", String(minutes === delay));
    button.onclick = () => {
      delay = minutes;
      showRecovery(rows, minute, cutoff, clock);
      el("arrival").scrollIntoView({ block: "center", behavior: "instant" });
    };
  }
  const { windows, missed, extra, unknown, waitMinutes } = recoveryPlan(
    rows,
    delay,
  );
  const queue = correctionQueue(rows, delay);
  const unchanged = windows - queue.length;
  el("corrections").hidden = !windows;
  text(
    "correctionTitle",
    pick(
      `After zero fill · ${queue.length} changes, ${unchanged} unchanged`,
      `0 대입 후 복구 · 정정 ${queue.length}건, 유지 ${unchanged}건`,
      `ゼロ補完後の復旧 · 訂正${queue.length}件、変更なし${unchanged}件`,
    ),
  );
  el("queueControls").hidden = queue.length < 2;
  text("earlierCase", pick("← Previous", "← 이전", "← 前へ"));
  text("laterCase", pick("Next →", "다음 →", "次へ →"));
  function showCase(index) {
    const item = queue[index];
    if (!item) {
      text(
        "correction",
        pick(
          "No review decisions to revise.",
          "검토 여부를 바꿀 구간이 없습니다.",
          "確認対象の変更はありません。",
        ),
      );
      return;
    }
    const action =
      item.state === "missed"
        ? pick("Add review", "검토 추가", "確認に追加")
        : pick("Recheck extra review", "추가 검토 재확인", "追加確認を再点検");
    text(
      "correction",
      index +
        1 +
        "/" +
        queue.length +
        " · " +
        clock(item.end) +
        " · " +
        action +
        "\nΔ " +
        signed(item.filled) +
        " → " +
        signed(item.original) +
        " · " +
        pick(
          item.ageMinutes + " min until recovery",
          "복구까지 " + item.ageMinutes + "분",
          "復旧まで" + item.ageMinutes + "分",
        ),
    );
    el("earlierCase").disabled = index === 0;
    el("laterCase").disabled = index === queue.length - 1;
    el("earlierCase").onclick = () => showCase(index - 1);
    el("laterCase").onclick = () => showCase(index + 1);
  }
  showCase(0);
  const mean = windows ? (waitMinutes / windows).toFixed(1) : null;
  text(
    "tradeoff",
    windows
      ? pick(
          `Zero fill · ${missed} missed, ${extra} added.
Wait · ${windows} windows deferred, ${mean} min on average.`,
          `즉시 0 대입 · 검토 누락 ${missed}건, 추가 ${extra}건
복구 대기 · ${windows}개 구간 보류, 평균 ${mean}분 지연`,
          `ゼロ補完 · 見逃し${missed}件、追加確認${extra}件
復旧待ち · ${windows}区間を保留、平均${mean}分の遅れ`,
        )
      : pick("No comparable windows", "비교할 구간 없음", "比較可能な区間なし"),
  );
  text(
    "arrivalNote",
    pick(
      "Simulated delay for one count. Waiting uses the restored original. Only complete recorded windows ending before recovery are compared. Excluded incomplete windows: ",
      "한 시각의 통행 횟수가 선택한 시간만큼 늦게 도착한다고 가정합니다. 대기 후 원본으로 판정합니다. 복구 전 종료된 저장 구간만 비교합니다. 원본 불완전으로 제외한 구간 수 ",
      "選択した時間だけ1分間の記録が遅れて届く想定です。待つ場合は復旧した実測値で判定します。復旧前に終了した記録区間のみを比較します。記録不足で除外した区間数 ",
    ) + unknown,
  );
}
function showTimeline(selected, minute, cutoff, clock) {
  text(
    "timelineTitle",
    pick("Follow one gap", "결측 1분 추적", "欠測した1分を追う") +
      " · " +
      clock(minute) +
      " · |Δ| ≥ " +
      cutoff,
  );
  text(
    "timelineNote",
    pick(
      "Choose an end time to keep the same simulated gap and slide the window. Only recorded windows are shown. The last row marks exit if observed.",
      "종료 시각을 누르면 같은 1분을 가린 채 비교 구간이 이동합니다. 저장 범위 안에서만 표시하며 결측이 구간을 벗어나면 마지막 행에 표시합니다.",
      "終了時刻を選ぶと、同じ1分を隠したまま比較区間が移ります。記録がある範囲で、欠測が区間から外れた時点まで表示します。",
    ),
  );
  text("endTime", pick("End", "종료", "終了"));
  text("realDelta", pick("Recorded", "원본", "実測"));
  text("zeroDelta", pick("Zero fill", "0 대입", "ゼロ補完"));
  text("stepResult", pick("Review", "검토 결과", "確認結果"));
  const labels = {
    unknown: pick("Unknown", "보류", "保留"),
    outside: pick("Gap out", "구간 이탈", "区間外"),
    missed: pick("Missed", "누락", "見逃し"),
    extra: pick("Added", "추가", "追加"),
    yes: pick("Both yes", "모두 대상", "両方対象"),
    no: pick("Both no", "모두 미달", "両方未満"),
  };
  const rows = gapTimeline(counts, minute, cutoff);
  showRecovery(rows, minute, cutoff, clock);
  const top = priorityWindow(rows);
  const jump = el("topChange");
  jump.disabled = !top;
  text(
    "rankRule",
    pick(
      "For this gap, check the largest missed |Δ| first. If none, check the largest added |Δ| after zero filling. Earliest tie wins.",
      "같은 결측에서 원본 변화 폭이 가장 큰 검토 누락을 먼저 봅니다. 누락이 없으면 0 대입 후 변화 폭이 가장 큰 추가 검토를 봅니다. 동률이면 이른 시각을 선택합니다.",
      "同じ欠測で見逃した実測の変化幅が最大の時刻を優先します。見逃しがなければ、追加確認のうちゼロ補完後の変化幅が最大の時刻を選びます。同じ幅なら早い方を優先します。",
    ),
  );
  text(
    "topChange",
    top
      ? pick("Check first", "우선 확인", "優先確認") +
          " · " +
          labels[top.state] +
          " " +
          clock(top.end) +
          " · " +
          signed(top.original) +
          " → " +
          signed(top.filled)
      : pick(
          "No review changes for this gap",
          "이 결측에서 검토 변동 없음",
          "この欠測では確認対象の変更なし",
        ),
  );
  jump.onclick = top
    ? () => {
        el("timeline").open = true;
        el("steps")
          .querySelector('[data-end="' + top.end + '"] button')
          .click();
        el("steps")
          .querySelector("[aria-current]")
          .scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    : null;
  el("steps").replaceChildren(
    ...rows.map((row) => {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      tr.append(th);
      th.scope = "row";
      tr.dataset.state = row.state;
      tr.dataset.end = row.end;
      if (row.offset >= 0 && row.original !== null) {
        const button = document.createElement("button");
        button.textContent = clock(row.end);
        if (row.end === selected) button.setAttribute("aria-current", "time");
        button.onclick = () => {
          offset = row.offset;
          el("cursor").value = row.end;
          draw();
          el("steps")
            .querySelector("[aria-current]")
            .focus({ preventScroll: true });
        };
        th.append(button);
      } else th.textContent = clock(row.end);
      for (const value of [row.original, row.filled])
        tr.insertCell().textContent = value === null ? "—" : signed(value);
      tr.insertCell().textContent =
        labels[
          row.state === "same"
            ? Math.abs(row.original) >= cutoff
              ? "yes"
              : "no"
            : row.state
        ];
      return tr;
    }),
  );
}
el("timeline").addEventListener("toggle", () => {
  if (el("timeline").open)
    el("timeline").scrollIntoView({ block: "nearest", behavior: "instant" });
  else if (el("limits").open)
    el("limitControls").scrollIntoView({
      block: "center",
      behavior: "instant",
    });
});
function showImpact(cutoff) {
  el("impact").hidden = cutoff === null;
  if (cutoff === null) return;
  if (cachedCutoff !== cutoff) {
    study = reviewDifferences(counts, cutoff);
    durations = durationStudy(counts, cutoff);
    cachedCutoff = cutoff;
  }
  showDurations();
  const end = Number(el("cursor").value);
  const labels = {
    missed: pick("Missed", "검토 누락", "見逃し"),
    extra: pick("Added", "추가 검토", "追加確認"),
  };
  const minutes = (k) => time.format(start + k * 60000);
  showTimeline(end, end - 9 + offset, cutoff, minutes);
  text(
    "impactTitle",
    pick("Zero-fill trials", "0 대입 모의 실험", "ゼロ補完試験") +
      " · " +
      study.trials +
      " · " +
      pick("Unchanged", "판정 유지", "判定維持") +
      " " +
      study.unchanged,
  );
  let selected = pick("Same decision", "판정 유지", "判定維持");
  for (const [key, label] of Object.entries(labels)) {
    const group = study[key];
    const active = group.findIndex((r) => r.end === end && r.offset === offset);
    if (active >= 0) selected = label + " " + (active + 1) + "/" + group.length;
    const next =
      group.find((r) => r.end > end || (r.end === end && r.offset > offset)) ??
      group[0];
    const button = el(key);
    button.disabled = !next || (group.length === 1 && active === 0);
    button.classList.toggle("selectedCase", active >= 0);
    text(key, label + " " + group.length + (group.length ? " →" : ""));
    button.onclick = () => {
      if (!next) return;
      el("cursor").value = next.end;
      offset = next.offset;
      draw();
      el("impact").scrollIntoView({ block: "nearest", behavior: "instant" });
    };
  }
  const original = compareMinutes(counts, end).complete;
  const filled = compareMinutes(counts, end, true, offset).filled;
  text(
    "impactResult",
    selected +
      " · " +
      minutes(end - 9 + offset) +
      " · Δ " +
      signed(original) +
      " → " +
      signed(filled),
  );
  text(
    "impactHint",
    pick(
      "Browse the next mismatch. Only the cutoff applies to these overlapping trials. Changing minutes clears count limits.",
      "버튼으로 다음 사례를 확인하세요. 겹치는 구간에 검토 기준만 적용합니다. 시점 이동 시 최소·최대 입력은 지워집니다.",
      "ボタンで次の例へ移動します。重なる区間に確認基準だけを適用します。時刻を変えると上下限の入力は消えます。",
    ),
  );
}
function updatePriority(change) {
  const raw = el("cutoff").value.trim();
  const cutoff = Number(raw);
  const valid = /^\d+$/.test(raw) && Number.isSafeInteger(cutoff) && cutoff > 0;
  const state = valid
    ? (reviewMagnitude(change, cutoff) ?? "empty")
    : "invalid";
  const messages = {
    all: pick(
      "Review · every case meets the cutoff",
      "검토 대상 · 모든 경우 기준 충족",
      "要確認・全ケースで基準以上",
    ),
    some: pick(
      "Check the source · only some cases qualify",
      "원자료 확인 · 일부만 기준 충족",
      "原記録を確認・一部のみ基準以上",
    ),
    none: pick(
      "Below cutoff in every case",
      "모든 경우 기준 미만",
      "全ケースで基準未満",
    ),
    empty: pick(
      "Enter a valid count range above.",
      "위에 유효한 횟수 범위를 입력하세요.",
      "上で有効な回数の範囲を入力してください。",
    ),
    invalid: pick(
      "Enter a positive whole number.",
      "1 이상의 정수를 입력하세요.",
      "1以上の整数を入力してください。",
    ),
  };
  showImpact(valid ? cutoff : null);
  el("priority").dataset.state = state;
  el("cutoff").setAttribute("aria-invalid", String(!valid));
  text("priority", messages[state]);
}
function bindLimits(sample, stamp, labels) {
  text(
    "cutoffLabel",
    pick("Review if |Δ| ≥", "검토 기준 · 증감 폭 ≥", "確認基準・増減幅 ≥"),
  );
  text(
    "limitTitle",
    pick("Try a count range", "누락값 범위로 판단하기", "欠測値の範囲を試す") +
      " · " +
      stamp,
  );
  text("lowLabel", pick("Minimum", "최소 횟수", "最小回数"));
  text("highLabel", pick("Maximum", "최대 횟수", "最大回数"));
  text("clearLimits", pick("Clear", "초기화", "クリア"));
  el("low").placeholder = pick("0 if blank", "기본 0", "未入力は0");
  el("high").placeholder = pick("No cap", "상한 없음", "上限なし");
  const fields = [el("low"), el("high")];
  const evaluate = () => {
    const raw = fields.map((f) => f.value.trim());
    const out = el("decision");
    out.dataset.state = "empty";
    if (raw.every((v) => !v)) {
      updatePriority(null);
      text(
        "decision",
        pick(
          "Enter one or both limits. A blank minimum means zero. A blank maximum leaves the count uncapped. Changing minutes clears both.",
          "확인된 값만 입력하세요. 최소를 비우면 0부터, 최대를 비우면 상한 없이 계산합니다. 시점을 바꾸면 초기화됩니다.",
          "片方だけでも入力できます。下限が空欄なら0から、上限が空欄なら上限なしで計算します。時刻を変えると入力値は消えます。",
        ),
      );
      return;
    }
    let answer;
    try {
      if (raw.every((v) => !v || /^\d+$/.test(v)))
        answer = boundedChange(
          sample,
          ...raw.map((v) => (v ? Number(v) : null)),
        );
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
    if (!answer) {
      updatePriority(null);
      out.dataset.state = "invalid";
      text(
        "decision",
        pick(
          "Use whole numbers with 0 ≤ minimum ≤ maximum.",
          "0 이상의 정수를 최소, 최대 순서로 입력하세요.",
          "0以上の整数を最小、最大の順に入力してください。",
        ),
      );
      return;
    }
    updatePriority(answer);
    const { min, max, direction } = answer;
    out.dataset.state = direction;
    const span =
      min === null
        ? "≤ " + signed(max)
        : max === null
          ? "≥ " + signed(min)
          : min === max
            ? signed(min)
            : signed(min) + " … " + signed(max);
    const advice =
      direction !== "hold"
        ? ""
        : !raw[1]
          ? pick("Check the maximum", "최대 횟수 확인 필요", "上限を要確認")
          : !raw[0]
            ? pick("Check the minimum", "최소 횟수 확인 필요", "下限を要確認")
            : pick("Check source", "원자료 확인 필요", "原記録を要確認");
    text(
      "decision",
      pick("Scenario Δ ", "가정한 증감 ", "仮定した差 ") +
        span +
        " · " +
        (labels[direction] ?? advice),
    );
  };
  el("cutoff").oninput = evaluate;
  fields.forEach((f) => (f.oninput = evaluate));
  el("clearLimits").onclick = () => {
    el("cutoff").value = el("cutoff").defaultValue;
    fields.forEach((f) => (f.value = ""));
    evaluate();
    fields[0].focus();
  };
  evaluate();
}
function showRanges(end, stamp) {
  const key = masked ? end + ":" + offset : null;
  if (scenario !== key) {
    el("low").value = el("high").value = "";
    scenario = key;
  }
  el("limits").hidden = !masked;
  el("bounds").hidden = !masked;
  if (!masked) return;
  const sample = counts.slice(end - 9, end + 1);
  sample[offset] = null;
  const ranges = recoveryRanges(sample);
  const labels = {
    decrease: pick("Decrease", "감소", "減少"),
    equal: pick("Tie", "동일", "同数"),
    increase: pick("Increase", "증가", "増加"),
  };
  bindLimits(sample, stamp, labels);
  const stable = Object.values(ranges).filter(Boolean).length === 1;
  text(
    "boundTitle",
    stamp +
      " · " +
      (stable
        ? pick(
            "Missing count cannot change direction",
            "누락값과 무관하게 방향 유지",
            "欠測値によらず方向は一定",
          )
        : pick(
            "Verify the missing count",
            "누락된 통행 횟수 확인 필요",
            "欠測分の通過回数を要確認",
          )),
  );
  for (const [id, range] of Object.entries(ranges)) {
    const label = !range
      ? pick("Impossible", "불가", "該当なし")
      : range[1] === null
        ? "≥ " + range[0]
        : range[0] === range[1]
          ? String(range[0])
          : range.join("–");
    text(id, labels[id] + " " + label);
    el(id).classList.toggle("impossible", !range);
  }
}
function draw() {
  const i = Number(el("cursor").value);
  const clock = (k) => time.format(start + 60000 * k);
  explain(i, clock);
  const base = compareMinutes(counts, i),
    trial = compareMinutes(counts, i, masked, offset);
  const omitted = i - 9 + offset;
  showRanges(i, clock(omitted));
  const { low, high, flips } = sensitivity(counts, i);
  const span = signed(low) + " … " + signed(high);
  text(
    "sensitivity",
    pick(
      "One zero at each position · " +
        span +
        " · " +
        flips +
        "/10 reverse direction",
      "1분씩 0 대입 · 증감 " + span + "회 · 10곳 중 " + flips + "곳에서 역전",
      "1分ずつゼロ補完 · 差 " + span + "回 · 10か所中" + flips + "か所で逆転",
    ),
  );
  text(
    "clock",
    clock(i - 9) +
      " – " +
      clock(i) +
      " · " +
      pick("Melbourne", "멜버른", "メルボルン"),
  );
  text(
    "coverage",
    trial.valid + "/10 " + pick("minutes used", "분 반영", "分を使用"),
  );
  text("left", pick("Prior", "직전", "前半") + " · " + base.prior);
  text("right", pick("Last 5 min", "최근 5분", "後半") + " · " + base.recent);
  text("reference", signed(base.complete));
  text("biased", signed(trial.filled));
  text(
    "result",
    trial.complete === null
      ? pick("Hold", "보류", "保留")
      : signed(trial.complete),
  );
  const bars = counts.slice(i - 9, i + 1);
  bars.forEach((n, k) => {
    let bar = el("plot").children[k];
    if (!bar) {
      bar = document.createElement("button");
      bar.append(document.createElement("span"));
      bar.onclick = () => {
        offset = k;
        masked = true;
        draw();
      };
      el("plot").append(bar);
    }
    const selected = masked && offset === k;
    bar.classList.toggle("gap", selected);
    bar.setAttribute("aria-pressed", String(selected));
    bar.setAttribute(
      "aria-label",
      pick("Hide ", "가리기 ", "隠す ") + clock(i - 9 + k) + " · " + n,
    );
    bar.firstChild.textContent = n;
    bar.style.setProperty("--height", (80 * n) / Math.max(...bars, 1) + "%");
  });
  el("cursor").setAttribute("aria-valuetext", clock(i));
  el("mask").setAttribute("aria-pressed", String(masked));
  text(
    "mask",
    masked
      ? pick("Restore minute", "1분 복원", "1分を戻す")
      : pick("Hide minute", "1분 가리기", "1分を隠す"),
  );
  text(
    "outcome",
    masked
      ? pick(
          "Simulated gap at " +
            clock(omitted) +
            ". Replacing " +
            counts[omitted] +
            " crossings with zero shifts the change from " +
            signed(base.complete) +
            " to " +
            signed(trial.filled) +
            ".",
          clock(omitted) +
            " 모의 결측 · 통행 " +
            counts[omitted] +
            "회를 0으로 채우면 증감이 " +
            signed(base.complete) +
            "회에서 " +
            signed(trial.filled) +
            "회로 바뀝니다.",
          clock(omitted) +
            "の模擬欠測。通過" +
            counts[omitted] +
            "回をゼロで埋めると、増減は" +
            signed(base.complete) +
            "回から" +
            signed(trial.filled) +
            "回に変わります。",
        )
      : pick(
          "All ten minutes are present. Both rules agree.",
          "10분 모두 관측되어 두 방식의 결과가 같습니다.",
          "10分間すべての観測値が揃い、両方の結果が一致します。",
        ),
  );
}
function render() {
  el("home").href = "./?lang=" + document.documentElement.lang;
  text(
    "record",
    "2026-12-21 · " + pick("Recorded counts", "실측 저장본", "実測記録"),
  );
  text(
    "question",
    pick(
      "Can one missing minute reverse the trend?",
      "기록이 1분 빠지면 늘어난 수치가 줄어든 것처럼 보일까요?",
      "1分の欠測で増加が減少に見える？",
    ),
  );
  text(
    "context",
    pick(
      "Select a bar to hide one minute. Stripes mark the simulated gap. Labels show the recorded totals.",
      "막대를 눌러 가릴 1분을 선택하세요. 빗금은 모의 결측이고 숫자는 원래 통행 횟수입니다.",
      "棒を選んで1分間の欠測を試せます。斜線は模擬欠測、数値は元の通過回数です。",
    ),
  );
  text("minuteLabel", pick("Window end", "비교 종료 시각", "比較終了時刻"));
  text("observed", pick("Recorded Δ", "원본 증감", "実測の差"));
  text("fill", pick("Zero fill Δ", "0 대입", "ゼロ補完"));
  text("strict", pick("Full data only", "완전 관측만", "全件必須"));
  text("jump", pick("Next reversal →", "다음 역전 사례 →", "次の逆転例 →"));
  text(
    "method",
    pick("How we tested the gap", "실험 방법과 한계", "実験方法と限界"),
  );
  text(
    "explain",
    pick(
      "Sensor 3 counts passages in both directions, including repeat visits. This is a fixed aggregate, with no video, model inference or occupancy estimate. Do not use for safety decisions.",
      "3번 센서의 양방향 통행 횟수로 중복 통행을 포함합니다. 영상이나 모델 추론 없이 저장된 집계를 비교합니다. 재실 인원 추정이나 안전 판단에 사용하지 마세요.",
      "センサー3の双方向の通過回数で、再通過も含みます。映像やモデル推論を使わず、保存した集計値を比較します。在室人数の推定や安全判断には使用しないでください。",
    ),
  );
  text(
    "credit",
    pick(
      "Selected site 3, sorted combined minute counts by observation time. Missing data simulated locally.",
      "3번 지점의 분당 양방향 합계를 시각순으로 정렬했습니다. 결측은 브라우저에서 모의합니다.",
      "地点3の毎分の合計を時刻順に並べました。欠測はブラウザー上で再現します。",
    ),
  );
  if (!counts) return;
  text(
    "sweep",
    pick(
      "Hiding the final minute in each of 51 overlapping windows changed an increase to a decrease in " +
        cases.length +
        " windows with zero filling. These windows are not independent events.",
      "서로 겹치는 10분 구간 51개에서 각각 마지막 1분을 0으로 대체하자 " +
        cases.length +
        "개 구간에서 증가가 감소로 바뀌었습니다. 구간별 결과는 서로 독립된 사건이 아닙니다.",
      "重なり合う10分間の区間51件で最終の1分をゼロにすると、" +
        cases.length +
        "件で増加が減少に転じました。各区間は独立した事象ではありません。",
    ),
  );
  draw();
}
el("limits").addEventListener("toggle", () => {
  if (el("limits").open)
    el("limits").scrollIntoView({ block: "nearest", behavior: "instant" });
});
el("cursor").oninput = draw;
el("mask").onclick = () => {
  masked = !masked;
  draw();
};
el("jump").onclick = () => {
  el("cursor").value =
    cases.find((n) => n > Number(el("cursor").value)) ?? cases[0];
  offset = 9;
  masked = true;
  draw();
};
addEventListener("visionlanguage", render);
render();
try {
  const r = await fetch("outputs/crossings.json");
  if (!r.ok) throw Error();
  const data = await r.json();
  if (
    data.crossings.length !== 60 ||
    !data.crossings.every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    throw Error();
  start = Date.parse(data.start);
  cases = reversals(data.crossings);
  counts = data.crossings;
  render();
  el("experiment").hidden = false;
} catch {
  text(
    "error",
    pick(
      "Recording unavailable. Reload to retry.",
      "저장본을 불러오지 못했습니다. 새로고침해 주세요.",
      "記録を読み込めません。再読み込みしてください。",
    ),
  );
}
