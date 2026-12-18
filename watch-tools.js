(() => {
  "use strict";
  const core = window.WatchCore;
  let ext,
    rows,
    cam,
    track = false,
    loss = false,
    zone = 55,
    sets,
    stats,
    reconnect = true,
    queries,
    poses,
    selected = 0,
    mask = false,
    hz = 20,
    frame = 2.5,
    query = 0,
    playing = 0;
  const el = (tag, text) => {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    return e;
  };
  const id = (tag, key) => {
    const e = el(tag);
    e.id = key;
    return e;
  };
  const label = (text, child) => {
    const l = el("label", text);
    l.append(child);
    return l;
  };
  const group = (...kids) => {
    const e = el("div");
    e.className = "controls";
    e.append(...kids);
    return e;
  };
  const card = (title, ...kids) => {
    const a = el("section");
    a.className = "card module";
    a.append(el("h2", title), ...kids);
    return a;
  };
  function slider(key, min, max, step, value, action) {
    const input = id("input", key);
    Object.assign(input, { type: "range", min, max, step, value });
    input.oninput = () => action(+input.value);
    return input;
  }
  function updateTrack() {
    const { $, t, video } = ext;
    sets = core.series(rows.boxes[0], reconnect, loss);
    const count = (samples) => new Set(samples.flat().map((p) => p.id)).size;
    $("segments").textContent =
      t(
        "Paths · adjacent / motion",
        "동선 수 · 인접 / 이동 예측",
        "軌跡数 · 隣接 / 移動予測",
      ) +
      "  " +
      [false, true]
        .map((m) => count(core.series(rows.boxes[0], m, loss)))
        .join(" / ");
    stats = core.zone(sets, zone / 100);
    $("links").textContent = rows.links?.pairs
      ? t(
          "Links across a skipped tick · adjacent / motion",
          "한 표본 누락 전후 일치 · 인접 / 이동 예측",
          "1回欠測時の一致 · 隣接 / 移動予測",
        ) +
        " " +
        rows.links.correct.map((n) => n + "／" + rows.links.pairs).join(" · ")
      : t(
          "No labeled pairs across the test gaps",
          "누락 구간 양쪽에 대응하는 표기 없음",
          "欠測の前後で照合できるペアなし",
        );
    $("links").hidden = !loss;
    const events = stats.at(-1).events;
    const button = $("event");
    button.disabled = !events.length;
    button.textContent = events.length
      ? t("Next 1 s stay", "다음 1초 체류", "次の1秒滞在") +
        " (" +
        events.length +
        ") →"
      : t("No 1 s stays", "1초 체류 없음", "1秒の滞在なし");
    button.onclick = () => {
      const found =
        events.find((e) => e.i > Math.floor(video.currentTime * 5 + 0.0001)) ||
        events[0];
      ext.seek(found.i);
      $("stage").scrollIntoView({ block: "center" });
    };
    $("trackOptions").hidden = !track;
    ext.draw();
  }
  function tracking() {
    const { button, t, $ } = ext;
    const toggle = button(
      t("Paths & zone", "동선·구역", "軌跡とエリア"),
      () => {
        track = !track;
        toggle.setAttribute("aria-pressed", track);
        updateTrack();
      },
      track,
    );
    toggle.id = "paths";
    const drop = button(
      t("Skip 1 in 5", "5회 중 1회 생략", "5回に1回除外"),
      () => {
        loss = !loss;
        drop.setAttribute("aria-pressed", loss);
        updateTrack();
      },
      loss,
    );
    const options = id("div", "trackOptions"),
      event = id("button", "event");
    const sliderEl = slider("zone", 0, 76, 1, zone, (v) => {
      zone = v;
      updateTrack();
    });
    const join = button(
      t("Predict motion", "이동 예측", "移動予測"),
      () => {
        reconnect = !reconnect;
        join.setAttribute("aria-pressed", reconnect);
        updateTrack();
      },
      reconnect,
    );
    join.id = "motion";
    drop.id = "drop";
    options.append(
      label(t("Move zone", "구역 이동", "エリアを移動"), sliderEl),
      group(join, drop, event),
      id("p", "segments"),
      id("p", "links"),
      id("p", "occupancy"),
      el(
        "p",
        t(
          "A only. Counts use box bottom centers. Gaps reset dwell time. Motion can bridge two missing samples. Fewer paths may also mean false joins.",
          "A 모델의 상자 하단 중앙을 셉니다. 누락 시 체류 시간은 초기화합니다. 최대 두 표본을 건너 연결할 수 있지만 다른 사람을 잘못 이을 수도 있습니다.",
          "A の枠の底辺中央を数えます。欠測時は滞在時間をリセットし、最大2回の欠測までつなぎます。別人をつなぐ場合もあります。",
        ),
      ),
    );
    $("extra").replaceChildren(toggle, options);
    updateTrack();
  }
  function paint(ctx, c, i, layer) {
    if (!track || !stats || c !== cam) return;
    const { $, t } = ext;
    const out = $("occupancy");
    if (!(layer & 1)) {
      out.textContent = t(
        "Select A or Both",
        "A 또는 겹쳐 보기를 선택하세요",
        "A または重ねるを選択",
      );
      return;
    }
    const x = zone * 12.8;
    ctx.save();
    ctx.fillStyle = "#71ffdb26";
    ctx.fillRect(x, 0, 307.2, 720);
    ctx.strokeStyle = "#a5ffe9";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 0, 307.2, 720);
    for (const { path, id, b, gap } of sets[i]) {
      ctx.beginPath();
      ctx.strokeStyle = gap ? "#ffe096" : "#5bffea";
      ctx.lineWidth = 4;
      path.forEach(([x, y]) => ctx.lineTo(x * 1280, y * 720));
      ctx.stroke();
      const left = Math.min(b[0] * 1280, 1210),
        top = Math.max(0, b[1] * 720 - 30);
      ctx.fillStyle = "#031922";
      ctx.fillRect(left, top, 66, 29);
      ctx.fillStyle = "#c7fff6";
      ctx.font = "bold 21px monospace";
      ctx.fillText("#" + id, left + 3, top + 22);
    }
    ctx.restore();
    const s = stats[i];
    out.textContent =
      loss && i % 5 === 2
        ? t("Skipped for tracking", "추적 표본 생략", "追跡対象外")
        : t("In zone", "구역 내", "エリア内") +
          " " +
          s.count +
          " · " +
          t("Longest current stay", "현재 최장 체류", "現在の最長滞在") +
          " " +
          s.seconds.toFixed(1) +
          " s";
  }
  function search() {
    const { t, L, button, keys, names, $, choose } = ext;
    const e = id("select", "prompts"),
      results = id("div", "matches");
    const render = () => {
      const row = queries.rows[query * 3 + L()];
      const ranked = keys
        .map((k, i) => {
          const a = row.clips[k],
            score = Math.max(...a);
          return { i, s: a.indexOf(score), score };
        })
        .sort((a, b) => b.score - a.score);
      results.replaceChildren(
        ...ranked.map(({ i, s, score }, rank) => {
          const b = button("", () => {
            choose(i, s * 5);
            $("stage").scrollIntoView({ block: "center" });
          });
          const img = new Image();
          img.alt = "";
          img.src = "media/watch/" + keys[i] + ".jpg";
          b.append(
            img,
            el("span", rank + 1 + " · " + names()[i]),
            el("small", s + " s  /  " + score.toFixed(2)),
          );
          return b;
        }),
      );
    };
    for (let n = 0; n < 4; n++)
      e.add(new Option(queries.rows[n * 3 + L()].query, n));
    e.selectedIndex = query;
    e.onchange = () => {
      query = +e.value;
      render();
    };
    render();
    return card(
      t("Find a scene", "문장으로 장면 찾기", "文章から場面を探す"),
      label("SigLIP 2", e),
      results,
      el(
        "p",
        t(
          "Saved scores for four prompts per language. Higher logits mean a closer match. Choose a clip to open its highest-scoring second. Posters show 6 s.",
          "언어별 네 문장을 미리 계산했습니다. 점수가 높을수록 더 가깝습니다. 누르면 가장 높은 점수를 받은 시점으로 이동합니다. 표지는 6초 장면입니다.",
          "各言語4文の計算済みスコアです。値が高いほど文に近く、選択すると最高得点の時点に移動します。画像は6秒時点です。",
        ),
      ),
    );
  }
  function stop() {
    cancelAnimationFrame(playing);
    playing = 0;
  }
  function poseCard() {
    const { t, button, $ } = ext;
    const canvas = id("canvas", "poseView");
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext("2d"),
      outs = id("div", "rules"),
      summary = el("p"),
      source = el("p", "GMDCSA-24 v2.0 · Alam et al. · CC BY 4.0");
    let samples;
    const seek = slider("poseTime", 0, 5, 0.05, frame, (v) => {
      stop();
      frame = v;
      draw();
    });
    const play = button("", () => {
      if (playing) {
        stop();
        draw();
        return;
      }
      if (frame >= samples.at(-1).time) frame = 0;
      const start = performance.now() - frame * 1000;
      function step(now) {
        frame = Math.min(samples.at(-1).time, (now - start) / 1000);
        playing = frame < samples.at(-1).time ? requestAnimationFrame(step) : 0;
        draw();
      }
      playing = requestAnimationFrame(step);
    });
    const choices = [
      t("Fall", "넘어짐", "転倒"),
      t("Sit", "앉기", "着座"),
      t("Pick up", "줍기", "拾う"),
    ].map((n, i) =>
      button(
        n,
        () => {
          selected = i;
          frame = [2.7, 3.2, 2][i];
          update();
        },
        i === selected,
      ),
    );
    const slow = button(
      "5 Hz",
      () => {
        hz = hz === 20 ? 5 : 20;
        update();
      },
      hz === 5,
    );
    const hide = button(
      t("Mask 1.8–2.8 s", "1.8~2.8초 가리기", "1.8〜2.8秒を隠す"),
      () => {
        mask = !mask;
        update();
      },
      mask,
    );
    function draw() {
      const r =
        samples[
          Math.max(
            0,
            Math.min(samples.length - 1, Math.floor(frame * hz + 0.0001)),
          )
        ];
      seek.value = r.time;
      play.textContent = (playing ? "Ⅱ " : "▶ ") + r.time.toFixed(2) + " s";
      play.ariaLabel = playing
        ? t("Pause", "정지", "停止")
        : t("Play pose", "자세 재생", "姿勢を再生");
      ctx.fillStyle = "#0a1b2c";
      ctx.fillRect(0, 0, 640, 360);
      ctx.strokeStyle = "#15334a";
      ctx.lineWidth = 1;
      for (let i = 0; i < 640; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 360);
        ctx.stroke();
      }
      for (let i = 0; i < 360; i += 40) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(640, i);
        ctx.stroke();
      }
      const hold = t("Uncertain", "보류", "保留");
      ctx.fillStyle = "#e2fff9";
      ctx.font = "600 20px monospace";
      ctx.fillText(
        hz + " Hz   /   " + (r.hold ? hold : Math.round(r.angle) + "°"),
        20,
        35,
      );
      if (!r.hold) {
        for (const [a, b] of [
          [0, 1],
          [0, 2],
          [2, 4],
          [1, 3],
          [3, 5],
          [0, 6],
          [1, 7],
          [6, 7],
          [6, 8],
          [8, 10],
          [7, 9],
          [9, 11],
        ]) {
          let p = r.k[a],
            q = r.k[b];
          if (Math.min(p[2], q[2]) < 0.4) continue;
          ctx.lineWidth = 6;
          ctx.strokeStyle = "#6df8d6";
          ctx.beginPath();
          ctx.moveTo(p[0] * 640, p[1] * 360);
          ctx.lineTo(q[0] * 640, q[1] * 360);
          ctx.stroke();
        }
        for (const [x, y, c] of r.k) {
          if (c < 0.4) continue;
          ctx.beginPath();
          ctx.arc(x * 640, y * 360, 6, 0, 7);
          ctx.fill();
        }
      }
      const verdict = (x) =>
        x
          ? t("Candidate", "후보", "候補")
          : t("No trigger", "미검출", "反応なし");
      outs.replaceChildren(
        ...[t("Frame", "순간", "瞬間"), t("Sequence", "시계열", "時系列")].map(
          (n, i) => {
            const b = el(
              "b",
              n +
                " · " +
                (r.hold || (i && !r.enough)
                  ? hold
                  : verdict(i ? r.temporal : r.instant)),
            );
            b.className = (i ? r.temporal : r.instant) ? "hit" : "";
            return b;
          },
        ),
      );
    }
    function update() {
      stop();
      samples = core.pose(poses[selected], hz, mask);
      seek.step = 1 / hz;
      seek.max = samples.at(-1).time;
      frame = Math.min(frame, +seek.max);
      choices.forEach((b, i) => b.setAttribute("aria-pressed", i === selected));
      slow.setAttribute("aria-pressed", hz === 5);
      hide.setAttribute("aria-pressed", mask);
      summary.textContent =
        t(
          "First trigger · frame / sequence",
          "최초 후보 · 순간 / 시계열",
          "初回の候補 · 瞬間 / 時系列",
        ) +
        "  " +
        ["instant", "temporal"]
          .map((k) => {
            let x = samples.find((r) => r[k]);
            return x ? x.time.toFixed(2) + " s" : "—";
          })
          .join(" / ");
      draw();
    }
    update();
    seek.ariaLabel = t("Pose time", "자세 시각", "姿勢の時刻");
    return card(
      t(
        "A fall or a bend?",
        "넘어진 걸까요, 숙인 걸까요?",
        "転倒か、前かがみか",
      ),
      group(...choices),
      canvas,
      group(play, seek),
      outs,
      group(slow, hide),
      summary,
      el(
        "p",
        t(
          "One staged subject. Saved poses, local rules. The sequence requires a sustained tilt and hip drop. Masking removes pose samples only.",
          "한 명이 연출한 동작입니다. 저장된 자세로 브라우저에서 판정합니다. 시계열은 기울기 지속과 골반 하강을 확인합니다. 가림은 자세 표본만 제거합니다.",
          "1人が演じた動作です。保存済みの姿勢から端末で判定します。時系列では傾きの持続と腰の下降を確認します。遮蔽は姿勢データのみを除きます。",
        ),
      ),
      source,
    );
  }
  function modules() {
    if (!ext || !queries || !poses) return;
    stop();
    ext.$("tools").replaceChildren(search(), poseCard());
  }
  function render(api, r, c) {
    ext = api;
    rows = r;
    cam = c;
    tracking();
    modules();
  }
  Promise.all(
    [
      "outputs/watch-search.json",
      "media/fall.json",
      "media/sit.json",
      "media/pickup.json",
    ].map(async (p) => (await fetch(p)).json()),
  )
    .then(([q, ...p]) => {
      queries = q;
      poses = p;
      modules();
    })
    .catch(() => {
      document.querySelector("#tools").textContent =
        "SigLIP 2 / GMDCSA-24 · " +
        (ext?.t(
          "Reload to retry",
          "새로고침해 주세요",
          "再読み込みしてください",
        ) || "↻");
    });
  window.watchTools = { render, paint };
})();
