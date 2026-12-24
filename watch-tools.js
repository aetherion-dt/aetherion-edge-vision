(() => {
  "use strict";
  const core = window.WatchCore;
  let ext,
    rows,
    loss = false,
    zone = 0.55,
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
  // Closed until asked for. A choice or another language keeps it open.
  const card = (key, title, ...kids) => {
    const a = el("details"),
      head = el("summary"),
      body = el("div");
    a.id = key;
    a.open = !!document.getElementById(key)?.open;
    a.addEventListener("toggle", () => ext.draw());
    head.append(el("h3", title));
    body.append(...kids);
    a.append(head, body);
    return a;
  };
  // Picture and its time control on one side, what changes them on the other.
  const half = (...kids) => {
    const e = el("div");
    e.className = "half";
    e.append(...kids);
    return e;
  };
  function slider(key, min, max, step, value, action) {
    const input = id("input", key);
    Object.assign(input, { type: "range", min, max, step, value });
    input.oninput = () => action(+input.value);
    return input;
  }
  function measure() {
    const { t, $ } = ext;
    sets = core.series(rows.boxes[0], reconnect, loss);
    stats = core.zone(sets, zone);
    const links = $("links"),
      pairs = rows.links?.pairs;
    links.hidden = !loss || !pairs;
    if (pairs) {
      const n = rows.links.correct[+reconnect];
      links.textContent = t(
        `Of ${pairs} people labeled on both sides of a skipped frame, ${n} kept their number.`,
        `생략한 장면 양쪽에 표기된 ${pairs}쌍 중 ${n}쌍의 번호가 이어졌습니다.`,
        `除外した場面の前後にラベルがある${pairs}組のうち${n}組で番号が続きました。`,
      );
    }
    const n = stats.at(-1).events.length,
      button = $("event");
    button.disabled = !n;
    button.textContent = n
      ? t("Next 1 s stay", "다음 1초 체류", "次の1秒滞在") + " (" + n + ") →"
      : t("No 1 s stays", "1초 체류 없음", "1秒の滞在なし");
    ext.draw();
  }
  function paths() {
    const { button, t, video, seek, drag, play } = ext;
    const field = id("div", "field"),
      bar = slider("zone", 0, 76, 1, Math.round(zone * 100), (v) => {
        zone = v / 100;
        measure();
      });
    bar.ariaLabel = t("Move the zone", "구역 옮기기", "エリアを動かす");
    field.append(id("canvas", "pathView"), bar);
    drag(field, bar, (v) => {
      bar.value = 100 * (v - 0.12);
      bar.oninput();
    });
    const go = button("", play);
    go.id = "pathPlay";
    const time = slider("pathTime", 0, 49, 1, 0, seek);
    time.ariaLabel = t("Time", "시각", "時刻");
    const drop = button(
      t("Skip 1 frame in 5", "5장면 중 1장면 생략", "5場面に1場面を除外"),
      () => {
        loss = !loss;
        drop.setAttribute("aria-pressed", loss);
        measure();
      },
      loss,
    );
    drop.id = "drop";
    const join = button(
      t("Predict motion", "이동 예측", "移動を予測"),
      () => {
        reconnect = !reconnect;
        join.setAttribute("aria-pressed", reconnect);
        measure();
      },
      reconnect,
    );
    join.id = "motion";
    const event = button("", () => {
      const all = stats.at(-1).events,
        now = Math.floor(video.currentTime * 5 + 0.0001);
      seek((all.find((e) => e.i > now) || all[0]).i);
    });
    event.id = "event";
    const facts = id("dl", "pathFacts");
    facts.className = "facts";
    for (const name of [
      t("Paths", "동선 수", "軌跡数"),
      t("In the zone", "구역 안", "エリア内"),
      t("Longest stay", "최장 체류", "最長の滞在"),
    ]) {
      const cell = el("div");
      cell.append(el("dt", name), el("dd"));
      facts.append(cell);
    }
    return card(
      "paths",
      t(
        "Does a missing frame break a path?",
        "한 장면이 빠지면 동선이 끊길까요?",
        "1場面抜けると軌跡は切れる？",
      ),
      half(field, group(go, time)),
      half(
        group(drop, join),
        facts,
        event,
        id("p", "links"),
        el(
          "p",
          t(
            "Uses model A and the bottom center of each box. Drag the zone sideways. A skipped frame resets the stay. Motion prediction joins across at most two missing frames and can join two different people.",
            "A 모델 상자의 하단 중앙으로 셉니다. 구역은 좌우로 끌어 옮깁니다. 장면이 빠지면 체류 시간을 다시 잽니다. 이동 예측은 최대 두 장면을 건너 잇고, 다른 사람을 이을 수도 있습니다.",
            "モデルAの枠の下辺中央で数えます。エリアは左右に動かせます。場面が抜けると滞在時間を測り直します。移動予測は最大2場面をまたいでつなぎ、別人をつなぐ場合もあります。",
          ),
        ),
      ),
    );
  }
  function paint(i) {
    const view = document.getElementById("pathView"),
      w = view?.clientWidth;
    if (!w || !stats) return;
    const { video, $, t } = ext,
      ratio = window.devicePixelRatio || 1,
      h = (w * 9) / 16,
      c = view.getContext("2d");
    if (view.width !== Math.round(w * ratio)) {
      view.width = Math.round(w * ratio);
      view.height = Math.round(h * ratio);
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = "#060c14";
    c.fillRect(0, 0, w, h);
    if (video.readyState > 1) c.drawImage(video, 0, 0, w, h);
    // Everything outside the zone is dimmed. The grip shows it can be moved.
    const left = zone * w,
      right = (zone + 0.24) * w,
      middle = (left + right) / 2;
    c.fillStyle = "#040b139c";
    c.fillRect(0, 0, left, h);
    c.fillRect(right, 0, w - right, h);
    c.strokeStyle = c.fillStyle = "#fff";
    c.lineWidth = 2;
    c.beginPath();
    for (const x of [left, right]) {
      c.moveTo(x, 0);
      c.lineTo(x, h);
    }
    c.stroke();
    c.beginPath();
    c.roundRect(middle - 22, h - 26, 44, 20, 10);
    c.fill();
    c.fillStyle = "#06141f";
    c.beginPath();
    for (const side of [-1, 1]) {
      c.moveTo(middle + side * 15, h - 16);
      c.lineTo(middle + side * 7, h - 21);
      c.lineTo(middle + side * 7, h - 11);
    }
    c.fill();
    c.lineJoin = "round";
    c.font = "700 12px system-ui, sans-serif";
    c.textBaseline = "middle";
    const taken = [];
    for (const { path, id, b, gap } of sets[i]) {
      c.strokeStyle = gap ? "#ffe096" : "#5bffea";
      c.lineWidth = 2;
      c.beginPath();
      path.forEach(([x, y]) => c.lineTo(x * w, y * h));
      c.stroke();
      c.strokeRect(b[0] * w, b[1] * h, (b[2] - b[0]) * w, (b[3] - b[1]) * h);
      // Numbers never cover each other. A crowded one moves up a line.
      const text = "#" + id,
        wide = c.measureText(text).width + 8;
      const x = Math.max(0, Math.min(w - wide, b[0] * w - 1));
      let y = b[1] * h - 19;
      while (taken.some(([a, d, r]) => Math.abs(y - d) < 18 && x < r && a < x + wide))
        y -= 18;
      if (y < 0) y = b[3] * h + 2;
      taken.push([x, y, x + wide]);
      c.fillStyle = "#031922e6";
      c.fillRect(x, y, wide, 17);
      c.fillStyle = c.strokeStyle;
      c.fillText(text, x + 4, y + 9);
    }
    const skipped = loss && i % 5 === 2;
    if (skipped) {
      const text = t("Skipped", "생략한 장면", "除外した場面");
      c.fillStyle = "#031922e6";
      c.fillRect(8, 8, c.measureText(text).width + 16, 24);
      c.fillStyle = "#ffe096";
      c.fillText(text, 16, 21);
    }
    $("pathTime").value = i;
    const [all, count, stay] = $("pathFacts").querySelectorAll("dd");
    all.textContent = new Set(sets.flat().map((p) => p.id)).size;
    count.textContent = skipped ? "—" : stats[i].count;
    stay.textContent = skipped ? "—" : stats[i].seconds.toFixed(1) + " s";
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
            $("cams").scrollIntoView({ block: "start" });
            $("time").focus({ preventScroll: true });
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
      "search",
      t("Find a scene", "문장으로 장면 찾기", "文章から場面を探す"),
      label(t("Sentence", "문장", "文章") + " · SigLIP 2", e),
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
      "pose",
      t(
        "A fall or a bend?",
        "넘어진 걸까요, 숙인 걸까요?",
        "転倒か、前かがみか",
      ),
      half(canvas, group(play, seek)),
      half(
        group(...choices),
        group(slow, hide),
        outs,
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
      ),
    );
  }
  function modules() {
    if (!ext || !queries || !poses) return;
    stop();
    ext.$("tools").replaceChildren(paths(), search(), poseCard());
    ext.controls();
    measure();
  }
  function render(api, r) {
    ext = api;
    rows = r;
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
