// No queues, identities or frame data. Only the next ready input is chosen.
const SlotOrder = (() => {
  const cycle = [4, 2, 4, 1, 4, 2, 4, 3];
  const labels = {
    reserveOrder: [
      "Reserve turns · test",
      "순번 예약 · 실험",
      "処理枠を予約・実験",
    ],
    reserveNote: [
      "In the four-clip test, pose gets four of eight turns and vehicles get two. Fire and hard hats get one each. A turn can be skipped if a frame is unavailable.",
      "공개 영상 네 편을 쓸 때 여덟 차례 중 자세에 네 번, 차량에 두 번, 화재와 안전모에 한 번씩 배정합니다. 새 프레임이 없으면 다음 순번으로 넘어갑니다.",
      "公開映像4本の実験では、8回のうち姿勢に4回、車両に2回、火災とヘルメットに各1回を割り当てます。新しいフレームがなければ次の順番に進みます。",
    ],
    reserveRecent: ["Latest updates", "최근 갱신 순서", "直近の更新順"],
    reservePreset: ["Planned turns", "예정 순서", "処理順の予定"],
    reserveTitle: [
      "Sampling across four channels",
      "네 채널의 관측 기회와 자세 점수",
      "4チャンネルの観測機会と姿勢スコア",
    ],
    reserveSource: [
      "On this browser · playhead · up to 60 s",
      "이 브라우저에서 측정 · 재생 위치 · 최근 최대 60초",
      "ブラウザで計測・再生位置・直近の最大60秒間",
    ],
    reserveOff: [
      "Choose the original four public clips and models to compare. The reserved order reverts to round robin when this set changes.",
      "처음의 공개 영상 네 편과 모델을 선택해야 비교할 수 있습니다. 구성이 달라지면 순번 예약은 순환 방식으로 돌아갑니다.",
      "最初の公開映像4本とモデルの組み合わせで比較できます。構成を変えると、処理枠の予約は順送りに戻ります。",
    ],
    reservePose: [
      "CH 4 · Pose score shown",
      "CH 4 · 자세 점수 표시율",
      "CH 4・姿勢スコアの表示率",
    ],
    reserveSub: [
      "Changing the window length only recomputes the bars. The pose share counts new and reused scores among eligible updates. This panel does not measure accuracy.",
      "구간 길이를 바꾸면 막대만 다시 계산합니다. 자세 점수 표시율은 판독 가능한 갱신 중 새 점수나 이전 점수가 보인 비율입니다. 탐지 정확도를 측정한 값은 아닙니다.",
      "区間の長さを変えると棒グラフだけを再計算します。姿勢スコア表示率は、判定できた更新のうち、新規または前回のスコアを表示した割合です。検出精度は測っていません。",
    ],
    reserveKeys: [
      "1 Fire · 2 Vehicle · 3 Hard hat · 4 Pose",
      "1 화재 · 2 차량 · 3 안전모 · 4 자세",
      "1 火災・2 車両・3 ヘルメット・4 姿勢",
    ],
    reserveEligible: ["Eligible updates", "판독 가능 횟수", "判定できた更新数"],
    reserveRead: [
      "Compare all four orders ↗",
      "네 방식의 측정 결과 비교 ↗",
      "4通りの計測結果を比較 ↗",
    ],
    reserveLive: [
      "Try reserved turns ↗",
      "순번 예약 실험 열기 ↗",
      "処理枠の予約を試す ↗",
    ],
  };
  function scheduler() {
    let at = 0;
    return {
      pick(slots) {
        for (let n = 0; n < cycle.length; n++) {
          const channel = cycle[(at + n) % cycle.length];
          const slot = slots[channel - 1];
          if (!slot?.ready) continue;
          at = (at + n + 1) % cycle.length;
          return { i: slot.i, pressure: false };
        }
        return null;
      },
    };
  }

  const sizes = [250, 500, 1000, 1500, 2000];
  const samplingLabels = {
    time: ["Window length", "관측 구간", "区間の長さ"],
    fire: ["Fire", "화재", "火災"],
    vehicle: ["Vehicle", "차량", "車両"],
    ppe: ["Hard hat", "안전모", "ヘルメット"],
    single: ["At least one", "1회 이상", "1回以上"],
    double: ["At least two", "2회 이상", "2回以上"],
    span: ["Available starts", "시작 가능 시간", "開始できる時間幅"],
    need: [
      "Waiting for a full window",
      "구간을 채우는 중",
      "計測に必要な時間を待っています",
    ],
    empty: [
      "No complete window",
      "측정 가능한 구간 없음",
      "計測できる区間なし",
    ],
    tip: [
      "Shares describe possible window starts. Two samples also count toward the first row. A dash means no complete window. Updates from different loops are never joined.",
      "막대는 구간 시작 시점 중 해당 횟수만큼 관측할 수 있는 비율입니다. 두 번 본 구간은 1회 이상에도 포함합니다. 한 구간을 채우지 못하면 —로 표시하고, 다른 반복의 결과를 이어 세지 않습니다.",
      "棒は各回数の観測ができる開始時点の割合です。2回以上は1回以上にも含まれます。区間の長さに満たない場合は — で示し、ループをまたいで数えることはありません。",
    ],
  };
  const sliceSize = (ms) => (sizes.includes(+ms) ? +ms : 1000);

  // The length of admissible starts is summed separately for each segment.
  // Use integer microseconds so that adjacent windows agree with the exported trace.
  function counts(rows, channel, durationMS) {
    if (!sizes.includes(durationMS)) throw new RangeError("Unknown duration");
    const windowUS = durationMS * 1000;
    const totals = [0, 0, 0];
    let prev = null,
      times = [];
    function add() {
      const left = times[0],
        right = times.at(-1) - windowUS;
      if (!(right > left)) return;
      totals[0] += right - left;
      for (const required of [1, 2]) {
        let stop = left;
        for (let j = required - 1; j < times.length; j++) {
          const a = Math.max(stop, times[j] - windowUS);
          const b = Math.min(right, times[j - required + 1]);
          if (b > a) {
            totals[required] += b - a;
            stop = b;
          }
        }
      }
    }
    for (const row of rows) {
      if (row.channel !== channel) continue;
      const stamp = Math.round(row.media * 1e6);
      if (prev !== row.segment || times.at(-1) > stamp) {
        add();
        times = [];
        prev = row.segment;
      }
      if (times.at(-1) !== stamp) times.push(stamp);
    }
    add();
    return totals;
  }

  function statistics(rows) {
    const [span, , hit] = counts(rows, 2, 1000);
    const eligible = rows.filter((r) => r.channel === 4 && r.eligible);
    const shown = eligible.filter(
      (r) => r.kind === "new" || r.kind === "reused",
    );
    return {
      span: span / 1e6,
      hit: hit / 1e6,
      eligible: eligible.length,
      shown: shown.length,
    };
  }

  function windowPanel(root, size, onChange, live = false) {
    const names = ["fire", "vehicle", "ppe"];
    const t = (k) =>
      samplingLabels[k][
        { en: 0, ko: 1, ja: 2 }[document.documentElement.lang] ?? 0
      ];
    let selected = sliceSize(size);
    root.classList.add("sw-panel");
    const head = document.createElement("div");
    head.className = "sw-size";
    head.setAttribute("role", "group");
    const title = document.createElement("b");
    head.append(title);
    const buttons = sizes.map((ms) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.swLength = String(ms);
      b.textContent = ms / 1000 + " s";
      b.addEventListener("click", () => {
        if (selected === ms) return;
        selected = ms;
        onChange(ms);
      });
      head.append(b);
      return b;
    });
    const cards = document.createElement("div");
    cards.className = "sw-cards";
    const help = document.createElement("p");
    help.className = "sw-tip";
    const groups = names.map((key, index) => {
      const card = document.createElement("div");
      card.className = "sw-card";
      card.dataset.swFeed = String(index + 1);
      const label = document.createElement("b"),
        note = document.createElement("small");
      card.append(label);
      const bars = ["single", "double"].map((k, i) => {
        const line = document.createElement("div");
        line.className = "sw-row";
        line.dataset.swKind = k;
        const name = document.createElement("span"),
          track = document.createElement("span"),
          fill = document.createElement("i"),
          value = document.createElement("strong");
        track.className = "sw-track";
        track.setAttribute("aria-hidden", "true");
        track.append(fill);
        if (live && i === 1) value.dataset.sl = key + "Value";
        line.append(name, track, value);
        card.append(line);
        return { name, fill, value, k };
      });
      card.append(note);
      cards.append(card);
      return { key, note, label, bars };
    });
    root.replaceChildren(head, cards, help);
    function update(values) {
      title.textContent = t("time");
      head.setAttribute("aria-label", t("time"));
      buttons.forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(+b.dataset.swLength === selected),
        ),
      );
      help.textContent = t("tip");
      groups.forEach(({ key, note, label, bars }, i) => {
        const [span, ...hits] = values[i];
        label.textContent = "CH " + (i + 1) + " · " + t(key);
        note.textContent = span
          ? t("span") + " " + (span / 1e6).toFixed(2) + " s"
          : t(live ? "need" : "empty");
        bars.forEach(({ name, fill, value, k }, j) => {
          name.textContent = t(k);
          const n = span ? (100 * hits[j]) / span : 0;
          // Keep genuine zeros distinct from small positive shares.
          value.textContent = !span
            ? "—"
            : n > 0 && n < 0.05
              ? "<0.1%"
              : n < 100 && n >= 99.95
                ? ">99.9%"
                : n.toFixed(1) + "%";
          fill.style.width = n + "%";
        });
      });
    }
    return { update };
  }

  function mount(root, t, initial) {
    let active = initial,
      valid = false,
      rows = [],
      last = null;
    let durationMS = sliceSize(
      new URL(location.href).searchParams.get("windowMs"),
    );
    function el(id) {
      return root.querySelector("[data-sl=" + id + "]");
    }
    function clear() {
      rows = [];
      last = null;
    }
    function record(r, segment) {
      if (!active) return;
      rows.push({
        channel: r.channel,
        segment,
        media: r.media,
        at: r.shown,
        eligible: r.eligible,
        kind: r.kind,
      });
      // Retain transient timings for this panel only, even on a high-refresh display.
      if (rows.length > 32768) rows.shift();
    }
    function draw(running, configured, policy, now) {
      root.hidden = !active;
      if (!active) return;
      if (!configured || !running) clear();
      while (rows.length && rows[0].at <= now - 60000) rows.shift();
      const state = [
        document.documentElement.lang,
        configured,
        running,
        policy,
        durationMS,
        rows.length,
        rows.at(-1)?.at,
      ].join("/");
      if (state === last) return;
      last = state;
      const { eligible, shown } = statistics(rows);
      paintWindows();
      valid = configured;
      const template = valid && !running && policy === "reserve";
      const channels = template ? cycle : rows.slice(-8).map((r) => r.channel);
      const width = (a, b) => (b ? Math.min(100, (100 * a) / b) : 0);
      const pct = (a, b) => (b ? width(a, b).toFixed(1) + "%" : "—");
      el("title").textContent = t("reserveTitle");
      el("source").textContent = t("reserveSource");
      el("explain").textContent = valid ? t("reserveSub") : t("reserveOff");
      el("guide").textContent =
        policy === "reserve" && valid ? t("reserveNote") : "";
      el("guide").hidden = !el("guide").textContent;
      el("sequence").textContent = t(
        template ? "reservePreset" : "reserveRecent",
      );
      el("keys").textContent = t("reserveKeys");
      Array.from(el("row").children).forEach((child, i) => {
        const c = channels[i];
        child.dataset.channel = c || "";
        child.textContent = c || "·";
      });
      el("poseLabel").textContent = t("reservePose");
      el("poseValue").textContent = pct(shown, eligible);
      el("poseHint").textContent = t("reserveEligible") + " " + eligible;
      el("poseFill").style.width = width(shown, eligible) + "%";
    }
    function paintWindows() {
      panel.update([1, 2, 3].map((ch) => counts(rows, ch, durationMS)));
    }
    root.innerHTML = `<header><strong data-sl="title"></strong><small data-sl="source"></small></header>
       <div class="sl-grid"><div><b data-sl="sequence"></b><div class="sl-stream" data-sl="row">${"<span></span>".repeat(8)}</div><small data-sl="keys"></small></div>
       <div><b data-sl="poseLabel"></b><strong data-sl="poseValue"></strong><div class="sl-track"><i data-sl="poseFill"></i></div><small data-sl="poseHint"></small></div></div>
       <div data-sl="windows"></div><p data-sl="guide"></p><p data-sl="explain"></p>`;
    const panel = windowPanel(
      el("windows"),
      durationMS,
      (ms) => {
        durationMS = ms;
        paintWindows();
        const url = new URL(location.href);
        url.searchParams.set("windowMs", ms);
        history.replaceState(history.state, "", url);
      },
      true,
    );
    return {
      clear,
      record,
      draw,
      get active() {
        return active;
      },
      enable() {
        active = true;
        clear();
      },
    };
  }
  return {
    scheduler,
    cycle: cycle.slice(),
    labels,
    statistics,
    mount,
    counts,
    sliceSize,
    sizes: sizes.slice(),
    windowPanel,
  };
})();
if (typeof module !== "undefined") module.exports = SlotOrder;
