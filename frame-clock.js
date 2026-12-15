// Optional measurements for the included public clips. No media, source names
// or device clocks are retained. The default path still draws the video directly.
const FrameClock = (() => {
  function capture(video, draw, enabled, Frame = globalThis.VideoFrame) {
    if (enabled && typeof Frame === "function") {
      let frame;
      try {
        frame = new Frame(video);
        const us = frame.timestamp;
        if (Number.isSafeInteger(us) && us >= 0) {
          draw(frame);
          return us;
        }
      } catch {
        // An unsupported constructor or drawing surface must not disable inference.
      } finally {
        frame?.close();
      }
    }
    draw(video);
    return null;
  }

  function current(task) {
    const { c, rev, segment, sec } = task;
    return (
      rev === c.rev &&
      segment === c.segment &&
      !c.error &&
      !c.v.ended &&
      !c.v.seeking &&
      !c.v.paused &&
      c.v.currentTime >= sec
    );
  }

  function points(row) {
    return {
      delta:
        row.frameUS === null ? null : row.frameUS / 1000 - row.media * 1000,
      toWorker: row.completed - row.captured,
      toDom: row.shown - row.completed,
      total: row.shown - row.captured,
    };
  }

  const words = {
    title: [
      "Which frame did the AI see?",
      "AI가 읽은 프레임은 영상의 몇 초 지점일까요?",
      "AIが読み取ったのは何秒のフレーム？",
    ],
    action: ["Measure public clips", "공개 영상 시각 측정", "公開映像で計測"],
    chip: [
      "Live in this browser",
      "이 브라우저에서 실측",
      "このブラウザで実測",
    ],
    group: ["Select a channel", "측정 채널 선택", "計測チャンネルの選択"],
    intro: [
      "Choose a channel to inspect its latest input. Close this panel to clear the readings.",
      "채널을 고르면 마지막으로 분석한 입력을 보여 줍니다. 접으면 측정값을 지웁니다.",
      "チャンネルを選ぶと直近の入力を確認できます。閉じると計測値は消去されます。",
    ],
    waiting: [
      "Start AI to measure the selected channel.",
      "AI를 시작하면 선택한 채널의 시각을 측정합니다.",
      "AIを開始すると選択したチャンネルの時刻を計測します。",
    ],
    pending: [
      "Waiting for the next analyzed frame.",
      "다음 프레임 분석을 기다리고 있습니다.",
      "次のフレームの解析を待っています。",
    ],
    private: [
      "Only the included public videos are measured. Camera and file input are excluded.",
      "샘플로 제공한 공개 영상만 측정합니다. 카메라와 로컬 파일은 제외합니다.",
      "計測は付属の公開映像に限ります。カメラと手元のファイルは対象外です。",
    ],
    off: [
      "This channel is off.",
      "꺼진 채널입니다.",
      "このチャンネルは停止中です。",
    ],
    unavailable: [
      "Frame time unavailable. The player clock is shown separately.",
      "프레임 시각을 읽지 못했습니다. 플레이어 위치만 표시합니다.",
      "フレーム時刻を取得できません。再生位置のみ表示します。",
    ],
    error: [
      "This input is unavailable.",
      "입력을 확인할 수 없습니다.",
      "入力を利用できません。",
    ],
    paused: [
      "Paused. The previous reading has been cleared.",
      "재생이 멈춰 이전 측정값을 지웠습니다.",
      "再生が一時停止したため前の計測値を消去しました。",
    ],
    stale: [
      "No recent frame. Previous reading cleared.",
      "최근 프레임이 없어 이전 측정값을 지웠습니다.",
      "フレームが更新されないため前の計測値を消去しました。",
    ],
    source: ["Video time", "영상 속 시각", "映像内の時刻"],
    result: ["Time from capture", "입력 후 경과 시간", "取得からの経過時間"],
    actual: ["Frame PTS", "프레임 시각", "フレーム時刻"],
    playhead: ["Playhead", "재생 위치", "再生位置"],
    difference: [
      "Frame − playhead",
      "프레임 − 재생 위치",
      "フレーム − 再生位置",
    ],
    complete: ["Worker finished", "AI 처리 완료", "AI処理完了"],
    draw: ["UI updated", "화면 갱신", "画面更新"],
    tail: ["After worker", "완료 후 갱신까지", "完了から更新まで"],
    note: [
      "Frame PTS comes from the exact image used for inference. The model still uses the playhead. UI time ends when the page writes the result. Physical display latency is unknown.",
      "AI에 입력한 프레임에서 시각을 읽습니다. 모델의 시간 기준은 기존 재생 위치입니다. 화면 갱신은 페이지에 결과를 쓴 시점입니다. 모니터 자체의 표시 지연은 측정하지 않습니다.",
      "推論に使ったフレームから時刻を読み取ります。モデルの時間基準は再生位置のままです。画面更新はページへの書き込み時点です。モニター自体の表示遅延は計測していません。",
    ],
  };
  const labels = ["en", "ko", "ja"];
  const t = (key) =>
    words[key][Math.max(0, labels.indexOf(document.documentElement.lang))];

  function mount(root, available, open, state) {
    const readings = [null, null, null, null];
    let selected = 3,
      generation = 0,
      previous = "";
    const q = (sel) => root.querySelector(sel);
    root.hidden = !available;
    root.open = available && open;
    root.innerHTML = `<summary><strong data-fc="title"></strong><span data-fc="action"></span></summary>
      <div class="fc-body">
        <div class="fc-pick"><span data-fc="intro"></span>
        <div class="fc-choices" role="group">${readings.map((_, i) => `<button type="button" data-clock-channel="${i}">CH ${i + 1}</button>`).join("")}</div></div>
        <div class="fc-display"></div>
        <p data-fc="note"></p>
      </div>`;
    const buttons = [...root.querySelectorAll("[data-clock-channel]")];
    function localize() {
      for (const el of root.querySelectorAll("[data-fc]"))
        el.textContent = t(el.dataset.fc);
      q(".fc-choices").setAttribute("aria-label", t("group"));
      previous = "";
      render();
    }
    function render() {
      if (!root.open || root.hidden) return;
      const status = state(selected),
        row = readings[selected];
      const id = [selected, status, row?.shown].join("-");
      if (id === previous) return;
      previous = id;
      for (const [i, b] of buttons.entries())
        b.setAttribute("aria-pressed", String(i === selected));
      const target = q(".fc-display");
      if (status !== "active" || !row) {
        target.innerHTML = `<p class="fc-empty">CH ${selected + 1}　·　${t(status === "active" ? "pending" : status)}</p>`;
        return;
      }
      const { delta, toWorker, total, toDom } = points(row);
      const secs = (s) => (s === null ? "—" : s.toFixed(3) + " s");
      const ms = (s, sign = false) =>
        s === null
          ? "—"
          : (sign && s >= 0.05 ? "+" : "") +
            (Math.abs(s) < 0.05 ? 0 : s).toFixed(1) +
            " ms";
      const cell = (k, v) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`;
      const completed =
        total > 0 ? Math.max(0, Math.min(100, (100 * toWorker) / total)) : 0;
      target.innerHTML = `<div class="fc-time"><div class="fc-top"><b>${t("source")} · CH ${selected + 1}</b><small>${row.provider}</small></div>
        <dl>${cell("actual", secs(row.frameUS === null ? null : row.frameUS / 1e6))}${cell("playhead", secs(row.media))}${cell("difference", ms(delta, true))}</dl>
        ${delta === null ? `<p>${t("unavailable")}</p>` : ""}</div>
        <div class="fc-time"><div class="fc-top"><b>${t("result")}</b><small>${t("chip")}</small></div>
        <dl>${cell("complete", ms(toWorker))}${cell("tail", ms(toDom))}${cell("draw", ms(total))}</dl>
        <div class="fc-split" aria-hidden="true"><i style="width:${completed}%"></i></div></div>`;
    }
    function clear(i) {
      readings[i] = null;
      if (i === selected && root.open) {
        previous = "";
        q(".fc-display").replaceChildren();
      }
    }
    function token(allowed) {
      return root.open && !root.hidden && allowed ? generation : null;
    }
    function record(i, stamp, row) {
      if (stamp === null || stamp !== token(true)) return false;
      readings[i] = row;
      return true;
    }
    root.addEventListener("toggle", () => {
      generation++;
      readings.fill(null);
      previous = "";
      q(".fc-display").replaceChildren();
      render();
    });
    buttons.forEach((button, i) =>
      button.addEventListener("click", () => {
        selected = i;
        render();
      }),
    );
    window.addEventListener("visionlanguage", localize);
    localize();
    return { token, record, clear, render };
  }

  return { capture, current, points, mount };
})();
if (typeof module !== "undefined") module.exports = FrameClock;
