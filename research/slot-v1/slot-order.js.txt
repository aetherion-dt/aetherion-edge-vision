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
      "Vehicle sampling and pose scores",
      "차량 관측 기회와 자세 점수",
      "車両の観測機会と姿勢スコア",
    ],
    reserveSource: [
      "On this browser · last 60 s or less",
      "이 브라우저에서 측정 · 최근 최대 60초",
      "このブラウザで計測・直近の最大60秒間",
    ],
    reserveOff: [
      "Choose the original four public clips and models to compare. The reserved order reverts to round robin when this set changes.",
      "처음의 공개 영상 네 편과 모델을 선택해야 비교할 수 있습니다. 구성이 달라지면 순번 예약은 순환 방식으로 돌아갑니다.",
      "最初の公開映像4本とモデルの組み合わせで比較できます。構成を変えると、処理枠の予約は順送りに戻ります。",
    ],
    reserveVehicle: [
      "CH 2 · Two samples in 1 s",
      "CH 2 · 1초에 차량 두 번 이상 관측",
      "CH 2・1秒間に車両を2回以上観測",
    ],
    reservePose: [
      "CH 4 · Pose score shown",
      "CH 4 · 자세 점수 표시율",
      "CH 4・姿勢スコアの表示率",
    ],
    reserveSub: [
      "The first share counts possible start times on the playback clock. The second counts eligible pose updates with a new or reused score. Neither measures detection accuracy.",
      "첫 비율은 재생 위치를 기준으로 1초 구간을 시작할 수 있는 시점 중 두 번 이상 관측한 비중입니다. 둘째는 판독 가능한 자세 갱신 중 새 점수나 이전 점수가 표시된 비중입니다. 탐지 정확도와는 다릅니다.",
      "前者は再生位置を基準に、1秒間の開始時点のうち2回以上観測できた割合です。後者は姿勢を判定できた更新のうち、新規または前回のスコアを表示した割合です。検出精度を示す値ではありません。",
    ],
    reserveKeys: [
      "1 Fire · 2 Vehicle · 3 Hard hat · 4 Pose",
      "1 화재 · 2 차량 · 3 안전모 · 4 자세",
      "1 火災・2 車両・3 ヘルメット・4 姿勢",
    ],
    reserveStarts: [
      "Available start times",
      "시작 가능한 시간",
      "開始できる時間幅",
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

  // Measure the union of admissible start intervals. Rewinds start new segments.
  function vehicle(rows) {
    const parts = [];
    for (const r of rows) {
      if (r.channel !== 2) continue;
      let part = parts.at(-1);
      if (!part || part.segment !== r.segment || part.times.at(-1) > r.media) {
        part = { segment: r.segment, times: [] };
        parts.push(part);
      }
      if (part.times.at(-1) !== r.media) part.times.push(r.media);
    }
    let span = 0,
      hit = 0;
    for (const { times: v } of parts) {
      const first = v[0],
        end = v.at(-1) - 1;
      if (end <= first) continue;
      span += end - first;
      let stop = first;
      for (let j = 1; j < v.length; j++) {
        const a = Math.max(first, v[j] - 1, stop);
        const b = Math.min(end, v[j - 1]);
        if (b > a) {
          hit += b - a;
          stop = b;
        }
      }
    }
    return { span, hit };
  }
  function statistics(rows) {
    const { span, hit } = vehicle(rows);
    const eligible = rows.filter((r) => r.channel === 4 && r.eligible);
    const shown = eligible.filter(
      (r) => r.kind === "new" || r.kind === "reused",
    );
    return { span, hit, eligible: eligible.length, shown: shown.length };
  }
  function mount(root, t, initial) {
    let active = initial,
      valid = false,
      rows = [],
      last = null;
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
        rows.length,
        rows.at(-1)?.at,
      ].join("/");
      if (state === last) return;
      last = state;
      const { span, hit, eligible, shown } = statistics(rows);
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
      for (const [key, label, a, b, caption] of [
        [
          "vehicle",
          "reserveVehicle",
          hit,
          span,
          t("reserveStarts") + " " + span.toFixed(1) + " s",
        ],
        [
          "pose",
          "reservePose",
          shown,
          eligible,
          t("reserveEligible") + " " + eligible,
        ],
      ]) {
        el(key + "Label").textContent = t(label);
        el(key + "Value").textContent = pct(a, b);
        el(key + "Fill").style.width = width(a, b) + "%";
        el(key + "Hint").textContent = caption;
      }
    }
    root.innerHTML = `<header><strong data-sl="title"></strong><small data-sl="source"></small></header>
       <div class="sl-grid"><div><b data-sl="sequence"></b><div class="sl-stream" data-sl="row">${"<span></span>".repeat(8)}</div><small data-sl="keys"></small></div>
       ${["vehicle", "pose"].map((k) => `<div><b data-sl="${k}Label"></b><strong data-sl="${k}Value"></strong><div class="sl-track"><i data-sl="${k}Fill"></i></div><small data-sl="${k}Hint"></small></div>`).join("")}</div>
       <p data-sl="guide"></p><p data-sl="explain"></p>`;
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
  return { scheduler, cycle: cycle.slice(), labels, statistics, mount };
})();
if (typeof module !== "undefined") module.exports = SlotOrder;
