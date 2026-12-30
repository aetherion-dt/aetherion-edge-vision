(async () => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    lang = () => document.documentElement.lang,
    L = () => ["en", "ko", "ja"].indexOf(lang()),
    t = (...a) => a[L()] || a[0],
    core = window.WatchCore,
    video = $("video"),
    canvas = $("map"),
    ctx = canvas.getContext("2d"),
    url = new URL(location.href),
    keys = ["G424", "bridge", "G423", "G340"],
    names = () => [
      t("Parking lot", "주차장", "駐車場"),
      t("Bridge", "교량 공사", "橋の工事"),
      t("Hallway", "복도", "廊下"),
      t("Far lot", "주차장 원경", "遠い駐車場"),
    ],
    solo = () => [
      t("Only A", "A만", "Aのみ"),
      t("Only B", "B만", "Bのみ"),
    ],
    inks = ["#22ffce", "#ffb561"];
  let cam = Math.max(0, keys.indexOf(url.searchParams.get("cam"))),
    layer = 3,
    zoom = false,
    aim,
    goal,
    index = Math.max(
      0,
      Math.min(49, Math.floor(Number(url.searchParams.get("f") ?? 30) || 0)),
    ),
    data,
    rows,
    pairs,
    max,
    shown;
  const el = (tag, text, style) => {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (style) e.className = style;
    return e;
  };
  const button = (text, action, pressed) => {
    let b = el("button", text);
    b.type = "button";
    b.onclick = action;
    if (pressed != null) b.setAttribute("aria-pressed", pressed);
    return b;
  };
  const link = (href, label) => {
    let a = el("a", label);
    a.href = href + "?lang=" + lang();
    return a;
  };
  const state = () => {
    let u = new URL(location.href);
    u.searchParams.set("cam", keys[cam]);
    u.searchParams.set("f", index);
    history.replaceState(null, "", u);
  };
  // Press or drag on a strip or a picture. Its hidden slider serves the keyboard.
  // A finger that moves up or down scrolls the page and changes nothing.
  function drag(area, input, at) {
    let from;
    const go = (e) => {
      const r = area.getBoundingClientRect();
      at(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
    };
    area.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      area.setPointerCapture(e.pointerId);
      input.focus({ preventScroll: true });
      from = e.pointerType === "touch" ? e.clientX : undefined;
      if (from === undefined) go(e);
      e.preventDefault();
    });
    // Keep the slider focused, so the arrow keys continue from here.
    area.addEventListener("mousedown", (e) => e.preventDefault());
    area.addEventListener("pointermove", (e) => {
      if (!area.hasPointerCapture(e.pointerId)) return;
      if (from !== undefined && Math.abs(e.clientX - from) < 5) return;
      from = undefined;
      go(e);
    });
    area.addEventListener("pointerup", (e) => {
      if (from !== undefined) go(e);
      from = undefined;
    });
  }
  const ext = {
    button,
    t,
    L,
    $,
    link,
    keys,
    names,
    seek,
    choose,
    video,
    draw,
    drag,
    play,
    controls,
  };

  // Boxes both models drew stay thin. A box only one model drew gets a heavier
  // line and its letter, at a size that stays visible on a phone.
  function draw() {
    if (!rows) return;
    // While it plays the video leads. After a jump the chosen moment does, also
    // before the video has arrived there.
    index =
      goal ?? Math.min(49, Math.floor(video.currentTime * 5 + 0.0001));
    const unit = 1280 / (canvas.clientWidth || 1280) / (zoom ? 2 : 1);
    ctx.clearRect(0, 0, 1280, 720);
    for (const m of [0, 1]) {
      if (!(layer & (1 << m))) continue;
      rows.boxes[m][index].forEach(([x, y, r, b], i) => {
        const alone = layer === 3 && pairs[index].only[m].includes(i);
        const grow = (size, least) => Math.max(0, (least * unit - size) / 2),
          pad = m && !alone ? 2 * unit : 0;
        const w = (r - x) * 1280,
          h = (b - y) * 720,
          dx = alone ? grow(w, 13) : pad,
          dy = alone ? grow(h, 20) : pad;
        ctx.strokeStyle = ctx.fillStyle = inks[m];
        ctx.lineWidth = (alone ? 2.4 : 1.4) * unit;
        ctx.setLineDash(m ? [5 * unit, 3 * unit] : []);
        const left = x * 1280 - dx,
          top = y * 720 - dy;
        ctx.strokeRect(left, top, w + 2 * dx, h + 2 * dy);
        if (!alone) return;
        ctx.setLineDash([]);
        const size = 14 * unit,
          up = top > size + 2 * unit ? top - size : top + h + 2 * dy;
        ctx.fillRect(left - 1.2 * unit, up, size, size);
        ctx.fillStyle = "#06141f";
        ctx.font = "800 " + 11 * unit + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("AB"[m], left - 1.2 * unit + size / 2, up + size * 0.54);
      });
    }
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
    ctx.setLineDash([]);
    if (shown !== index) tell();
    window.watchTools?.paint(index);
    closeUps();
    if ($("lens").open) paintLens();
  }
  // Numbers and marks for the saved result shown. The video moves between them.
  function tell() {
    shown = index;
    const now = pairs[index],
      seconds = (index / 5).toFixed(1);
    [...$("sides").children].forEach((e, m) => {
      e.textContent = solo()[m] + " " + now.only[m].length;
    });
    const count = core.apart(now);
    $("unmatched").setAttribute("aria-disabled", !count);
    $("unmatched").textContent = count
      ? t("Compare", "영역 비교", "領域比較") + " " + count + " ↗"
      : t("No gaps", "차이 없음", "差なし");
    $("maxPeak").setAttribute("aria-current", count > 0 && count === max);
    $("time").value = index;
    $("stamp").textContent = seconds + " / 10 s";
    $("cursor").style.left = index * 2 + 1 + "%";
    for (const m of [0, 1])
      $("count" + m).textContent = rows.boxes[m][index].length;
    const [both, a, b] = $("tally").querySelectorAll("dd");
    both.textContent = now.both;
    a.textContent = now.only[0].length;
    b.textContent = now.only[1].length;
    $("tally").children[1].toggleAttribute("data-on", now.only[0].length);
    $("tally").children[2].toggleAttribute("data-on", now.only[1].length);
    $("time").setAttribute(
      "aria-valuetext",
      seconds +
        " s · " +
        [
          t("Both", "둘 다", "両方") + " " + now.both,
          ...solo().map((label, m) => label + " " + now.only[m].length),
        ].join(" · "),
    );
    const people = [0, 1].flatMap((m) => now.only[m].map((i) => [m, i]));
    const box = $("only");
    box.style.setProperty("--n", people.length);
    box.replaceChildren(
      ...people.map(([m, i]) => {
        const [x, y, r, b, score] = rows.boxes[m][index][i];
        const close = button("", () => {
          aim = [(x + r) / 2, (y + b) / 2];
          zoom = true;
          controls();
          draw();
        });
        close.dataset.model = "AB"[m];
        close.box = [x, y, r, b, m];
        close.append(
          el("canvas"),
          el(
            "span",
            "AB"[m] + " · " + t("score", "점수", "スコア") + " " + score.toFixed(2),
          ),
        );
        close.setAttribute(
          "aria-label",
          solo()[m] +
            ", " +
            t("score", "점수", "スコア") +
            " " +
            score.toFixed(2) +
            ". " +
            t("Enlarge here", "이 사람 확대", "この人物を拡大"),
        );
        return close;
      }),
    );
    if (!people.length)
      box.append(
        el(
          "p",
          now.both
            ? t(
                "Both models marked the same people here.",
                "이 장면에서는 두 모델이 같은 사람을 표시했습니다.",
                "この場面では両モデルが同じ人物を検出しました。",
              )
            : t(
                "Neither model marked anyone here.",
                "이 장면에서는 두 모델 모두 아무도 표시하지 않았습니다.",
                "この場面ではどちらのモデルも検出しませんでした。",
              ),
        ),
      );
  }
  // Cut each disputed person out of the frame on screen.
  function closeUps() {
    if (video.readyState < 2 || (goal != null && !atGoal())) return;
    for (const close of $("only").querySelectorAll("button")) {
      const view = close.firstChild,
        [x, y, r, b, m] = close.box,
        ratio = window.devicePixelRatio || 1,
        w = Math.round(view.clientWidth * ratio),
        h = Math.round(view.clientHeight * ratio);
      if (!w || !h) continue;
      if (view.width !== w || view.height !== h) {
        view.width = w;
        view.height = h;
      }
      const tall = Math.max(44, (b - y) * 720 * 1.55),
        wide = (tall * w) / h,
        left = ((x + r) / 2) * 1280 - wide / 2,
        top = ((y + b) / 2) * 720 - tall / 2,
        scale = h / tall,
        c = view.getContext("2d");
      c.fillStyle = "#060c14";
      c.fillRect(0, 0, w, h);
      const fit = video.videoWidth / 1280;
      c.drawImage(
        video,
        left * fit,
        top * fit,
        wide * fit,
        tall * fit,
        0,
        0,
        w,
        h,
      );
      c.strokeStyle = inks[m];
      c.lineWidth = 2 * ratio;
      c.setLineDash(m ? [5 * ratio, 3 * ratio] : []);
      c.strokeRect(
        (x * 1280 - left) * scale,
        (y * 720 - top) * scale,
        (r - x) * 1280 * scale,
        (b - y) * 720 * scale,
      );
    }
  }
  let anchor, region;
  const totals = (frame) => frame.marks.map((list, m) => "AB"[m] + " " + list.length).join(" · ");
  function paintLens() {
    const { left, top, size, frames } = region;
    const frame = frames.find((f) => f.i === index);
    if (!frame) return;
    const ready = !failed && atGoal();
    [...$("moments").children].forEach((b, i) =>
      b.setAttribute("aria-pressed", frames[i] === frame));
    $("twins").querySelectorAll("canvas").forEach((view, m) => {
      const c = view.getContext("2d"), fit = video.videoWidth / 1280;
      c.clearRect(0, 0, 512, 512);
      if (!ready) return;
      c.drawImage(video, left * fit, top * fit, size * fit, size * fit, 0, 0, 512, 512);
      c.save();
      c.scale(512 / size, 512 / size);
      c.translate(-left, -top);
      if (m) c.setLineDash([size / 30, size / 60]);
      for (const [x, y, r, b] of frame.marks[m]) {
        for (const [color, width] of [["#031320", 9], [inks[m], 5]]) {
          c.strokeStyle = color;
          c.lineWidth = width * size / 512;
          c.strokeRect(x * 1280, y * 720, (r - x) * 1280, (b - y) * 720);
        }
      }
      c.restore();
    });
    $("lensResult").textContent = (index / 5).toFixed(1) + " s  ·  " + totals(frame) +
      (failed ? " · " + $("status").textContent : ready ? "" : " …");
  }
  function inspectBox(box, selected) {
    region = core.regionFrames(rows.boxes, anchor, box);
    [...$("regions").children].forEach((b) => b.setAttribute("aria-pressed", b === selected));
    $("moments").replaceChildren(...region.frames.map((frame) => {
      const b = button((frame.i / 5).toFixed(1) + " s", () => seek(frame.i));
      b.append(el("span", totals(frame)));
      return b;
    }));
    seek(anchor);
  }
  $("unmatched").onclick = () => {
    if (!pairs || !core.apart(pairs[index])) return;
    anchor = index;
    $("lensTitle").textContent = t("Same area, two models", "같은 영역에서 두 모델 비교", "同じ範囲で2モデルを比較");
    $("lensTitle").textContent += " · " + t("Reference", "기준", "基準") + " " + (anchor / 5).toFixed(1) + " s";
    $("lensClose").ariaLabel = t("Close and return", "닫고 돌아가기", "閉じて戻る");
    $("lensHint").textContent = t(
      "Pick a box, then a time. Counts include boxes centered in this fixed area. No identities are tracked.",
      "상자와 시각을 선택하세요. 고정된 영역 안에 중심이 있는 상자를 셉니다. 같은 사람인지 추적하지 않습니다.",
      "枠と時刻を選びます。固定範囲内に中心がある枠を数えます。同じ人物かどうかは追跡しません。",
    );
    $("regions").replaceChildren(...pairs[index].only.flatMap((indices, m) =>
      indices.map((i, n) => {
        const b = button(solo()[m] + " #" + (n + 1), () =>
          inspectBox(rows.boxes[m][anchor][i], b));
        b.dataset.model = "AB"[m];
        return b;
      })));
    $("lens").showModal();
    $("unmatched").ariaLive = "off";
    $("regions").firstChild.click();
  };
  $("lensClose").onclick = () => $("lens").close();
  $("lens").onclose = () => {
    seek(anchor);
    controls();
  };

  // Some HTTP servers return a whole clip with no usable seek range.
  // Leave normal media loading alone unless a requested seek actually stalls.
  let retry, deadline, request, objectURL, source, failed;
  const atGoal = () => !video.error && !video.seeking && video.readyState >= 2 &&
    goal != null && Math.abs(video.currentTime - goal / 5) < 0.01;
  function stopWaiting() {
    clearTimeout(retry);
    clearTimeout(deadline);
    request?.abort();
    request = undefined;
  }
  function unavailable() {
    stopWaiting();
    failed = true;
    $("status").textContent = t(
      "Frame unavailable. Reload to retry.",
      "장면을 불러올 수 없습니다. 새로고침해 주세요.",
      "映像を読み込めません。再読み込みしてください。",
    );
    if ($("lens").open) paintLens();
  }
  async function recover() {
    if (failed || request || objectURL || goal == null || atGoal() ||
        video.readyState < 2 || video.seeking || video.error) return;
    for (let i = 0; i < video.seekable.length; i++)
      if (video.seekable.end(i) > goal / 5) return;
    const controller = new AbortController();
    request = controller;
    try {
      const response = await fetch(source, {
        signal: controller.signal, mode: "same-origin", redirect: "error",
      });
      const limit = 8 * 1024 * 1024;
      if (response.status !== 200 || Number(response.headers.get("Content-Length")) > limit)
        throw new Error("Invalid clip response");
      const blob = await response.blob();
      if (controller !== request || goal == null || atGoal()) return;
      if (!blob.size || blob.size > limit) throw new Error("Invalid clip size");
      objectURL = URL.createObjectURL(blob);
      video.src = objectURL;
      video.load();
    } catch {
      if (controller === request) unavailable();
    } finally {
      if (controller === request) request = undefined;
    }
  }
  function checkFrame() {
    if (goal == null || failed) return;
    if (atGoal()) {
      stopWaiting();
      $("status").textContent = "";
    } else {
      clearTimeout(retry);
      retry = setTimeout(recover, 350);
    }
  }
  function seek(f) {
    video.pause();
    goal = f;
    if (!failed) {
      clearTimeout(deadline);
      deadline = setTimeout(unavailable, 10000);
      if (video.readyState >= 1) video.currentTime = f / 5 + 0.001;
      checkFrame();
    }
    draw();
    state();
  }
  function choose(i, f = 30) {
    cam = i;
    index = goal = f;
    aim = undefined;
    zoom = false;
    rows = data.cases[keys[i]];
    pairs = rows.boxes[0].map((a, n) => core.compare(a, rows.boxes[1][n]));
    video.pause();
    video.poster = "media/watch/" + keys[i] + ".jpg";
    stopWaiting();
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = undefined;
    failed = false;
    $("status").textContent = "";
    source = new URL("media/watch/" + keys[i] + ".mp4", location.href).href;
    video.src = source;
    deadline = setTimeout(unavailable, 10000);
    video.onloadedmetadata = () => seek(goal ?? f);
    video.load();
    state();
    render();
  }
  function controls() {
    const word = video.paused
      ? t("Play", "재생", "再生")
      : t("Pause", "정지", "停止");
    for (const b of document.querySelectorAll("#play, #pathPlay")) {
      b.ariaLabel = word;
      b.replaceChildren(
        el("span", video.paused ? "▶" : "Ⅱ"),
        el("span", word),
      );
    }
    // Read the time aloud after a jump, not five times a second.
    $("stamp").ariaLive = video.paused ? "polite" : "off";
    $("unmatched").ariaLive = video.paused && !$("lens").open ? "polite" : "off";
    $("zoom").setAttribute("aria-pressed", zoom);
    // Keep the chosen person near the middle without leaving the frame.
    const [x, y] = aim || [
      [0.62, 0.48],
      [0.48, 0.52],
      [0.51, 0.36],
      [0.72, 0.09],
    ][cam];
    const pin = (v) => Math.max(0, Math.min(1, 2 * v - 0.5));
    for (const e of [canvas, video]) {
      e.style.transformOrigin = 100 * pin(x) + "% " + 100 * pin(y) + "%";
      e.style.transform = zoom ? "scale(2)" : "";
    }
  }
  function render() {
    shown = undefined;
    $("title").textContent = t(
      "Where do two models disagree?",
      "두 모델의 판단은 어디서 갈릴까요?",
      "2つのモデルはどこで違う？",
    );
    document.title = $("title").textContent + " · Aetherion Edge Vision";
    $("lead").textContent = t(
      "Saved results of two person detectors.",
      "사람을 찾는 두 모델의 저장된 결과입니다.",
      "人物を検出する2モデルの保存済みの結果です。",
    );
    $("cams").replaceChildren(
      ...keys.map((k, i) => {
        const b = button(
          "",
          () => {
            choose(i);
            $("cams").children[i].focus({ preventScroll: true });
          },
          cam === i,
        );
        const img = new Image();
        img.alt = "";
        img.src = "media/watch/" + k + ".jpg";
        b.append(img, el("span", names()[i]));
        return b;
      }),
    );
    $("layers").setAttribute(
      "aria-label",
      t("Boxes to show", "표시할 상자", "表示する枠"),
    );
    $("layers").replaceChildren(
      ...[0, 1].map((m) => {
        const b = button(
          "",
          () => {
            layer ^= 1 << m;
            b.setAttribute("aria-pressed", !!(layer & (1 << m)));
            draw();
          },
          !!(layer & (1 << m)),
        );
        const n = el("b");
        n.id = "count" + m;
        b.dataset.model = "AB"[m];
        b.append(el("i", "AB"[m]), el("span", data.models[m]), n);
        return b;
      }),
    );
    // Above the line: people only A marked. Below: people only B marked.
    const most = Math.max(
      3,
      ...pairs.flatMap(({ only }) => only.map((v) => v.length)),
    );
    const bars = (m) =>
      pairs
        .map(({ only }, i) => {
          const h = (21 * only[m].length) / most;
          return h
            ? '<rect x="' +
                (i * 5 + 0.5) +
                '" y="' +
                (m ? 25 : 23 - h) +
                '" width="4" height="' +
                h +
                '"/>'
            : "";
        })
        .join("");
    $("track").querySelector("svg").innerHTML =
      '<rect y="23.500" width="250" height="1" fill="currentColor" opacity=".45"/><g fill="var(--a)">' +
      bars(0) +
      '</g><g fill="var(--b)">' +
      bars(1) +
      "</g>";
    max = core.peakTargets(pairs, index).max;
    $("peaks").ariaLabel = t("Review unmatched boxes", "한쪽에만 있는 상자 비교", "片方だけの検出枠を比較");
    $("prevPeak").textContent = "← " + t("Previous difference", "이전 차이", "前の違い");
    $("maxPeak").textContent = t("Largest gap", "최대 차이", "最大の差") + " " + max;
    for (const button of $("peaks").children) button.disabled = !max;
    $("compare").textContent = t(
      "People marked in this frame",
      "이 장면에서 표시한 사람",
      "この場面で検出した人物",
    );
    $("tally").replaceChildren(
      ...[t("Both", "둘 다", "両方"), ...solo()].map((label, i) => {
        const cell = el("div");
        if (i) cell.dataset.model = "AB"[i - 1];
        cell.append(el("dt", label), el("dd"));
        return cell;
      }),
    );
    const sum = core.disagreement(pairs);
    $("whole").textContent =
      t(
        `They marked different people in ${sum.frames} of the 50 frames checked over 10 s.`,
        `10초 동안 확인한 50장면 중 ${sum.frames}장면에서 표시한 사람이 달랐습니다.`,
        `10秒間に調べた50場面のうち${sum.frames}場面で、検出した人物が違いました。`,
      ) +
      (sum.equalCounts
        ? " " +
          t(
            `In ${sum.equalCounts} of those the counts were equal.`,
            `그중 ${sum.equalCounts}장면은 사람 수가 같았습니다.`,
            `うち${sum.equalCounts}場面は人数が同じでした。`,
          )
        : "");
    const peaks = core.stops(pairs).length;
    if (peaks && peaks < sum.frames)
      $("whole").textContent +=
        " " +
        t(
          `Add the boxes marked only by A and only by B. Use the arrows to review the ${peaks} peaks or Largest gap to jump to the highest total.`,
          `A와 B가 각각 단독으로 표시한 상자 수를 더합니다. 화살표로 차이가 큰 ${peaks}장면을 둘러보거나 ‘최대 차이’로 합계가 가장 큰 장면에 바로 갈 수 있습니다.`,
          `Aだけの枠とBだけの枠を合計します。矢印で差が大きい${peaks}場面を順に確認できます。「最大の差」で合計が最も多い場面に移ります。`,
        );
    $("rule").firstElementChild.textContent = t(
      "How are they compared?",
      "어떻게 비교했나요?",
      "比較の方法",
    );
    $("explain").textContent = t(
      `Each model checked one frame every 0.2 s. Boxes that overlap by at least half (IoU 0.50) count as the same person. A keeps scores from ${data.cuts[0]}, B from ${data.cuts[1]}. A box can be wrong, so this does not show which model is right.`,
      `두 모델이 0.2초마다 한 장면씩 확인했습니다. 상자가 절반 이상 겹치면(IoU 0.50) 같은 사람으로 봅니다. 점수 기준은 A ${data.cuts[0]}, B ${data.cuts[1]} 이상입니다. 상자가 틀릴 수도 있어 어느 쪽이 맞는지는 알 수 없습니다.`,
      `両モデルが0.2秒ごとに1場面を調べました。枠が半分以上重なれば（IoU 0.50）同じ人物とみなします。スコアの基準はAが${data.cuts[0]}以上、Bが${data.cuts[1]}以上です。枠が誤っている場合もあり、どちらが正しいかは判定していません。`,
    );
    $("jump").textContent =
      t("Next difference", "다음 차이", "次の違い") + " →";
    $("time").ariaLabel = t("Time", "시각", "時刻");
    $("zoom").ariaLabel = t("Double magnification", "두 배 확대", "2倍に拡大");
    $("routes").replaceChildren(
      link("dispatch.html", t("Live monitor", "실시간 관제", "ライブ監視")),
      link(
        "browser.html",
        t("Camera or file", "웹캠·영상 불러오기", "カメラ・動画入力"),
      ),
      link("transfer.html", t("Zoom experiment", "확대 실험", "拡大実験")),
      link(
        "findings" + (lang() === "en" ? "" : "." + lang()) + ".html",
        t("Research notes", "연구 노트", "研究ノート"),
      ),
      link("devices.html", t("Device guide", "장비 가이드", "機器ガイド")),
    );
    $("credit").textContent =
      (cam === 1
        ? "Mikael Maffei / Sounds of Changes · CC BY 3.0"
        : "MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · " +
          t("Staged", "연출 영상", "演出映像")) +
      " · " +
      rows.start +
      "–" +
      (rows.start + 10) +
      " s";
    $("warning").textContent = t(
      "Independent excerpts. Research only. Do not use for safety decisions.",
      "서로 다른 시점의 영상입니다. 연구용이며 실제 안전 판정에 쓰지 마세요.",
      "各映像の撮影時刻は異なります。研究用です。安全上の判断には使わないでください。",
    );
    $("sources").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/media/SOURCES" +
      (lang() === "en" ? "" : "." + lang()) +
      ".md";
    $("sources").textContent =
      t("Sources and licenses", "출처와 라이선스", "出典とライセンス") + " ↗";
    $("others").textContent = t("More experiments", "다른 실험", "ほかの実験");
    window.watchTools?.render(ext, rows);
    controls();
    draw();
  }
  for (const button of $("peaks").children) {
    button.onclick = () => {
      if (!pairs) return;
      const target = core.peakTargets(pairs, index)[button.id];
      if (target === null) return;
      aim = undefined;
      zoom = false;
      seek(target);
      controls();
    };
  }
  $("time").oninput = (e) => seek(+e.target.value);
  drag($("track"), $("time"), (v) => seek(Math.min(49, Math.floor(v * 50))));
  $("zoom").onclick = () => {
    zoom = !zoom;
    if (!zoom) aim = undefined;
    else {
      // Start from somebody only one model marked, when this frame has one.
      const { only } = pairs[index],
        m = [0, 1].find((n) => layer & (1 << n) && only[n].length);
      if (m != null) {
        const [x, y, r, b] = rows.boxes[m][index][only[m][0]];
        aim = [(x + r) / 2, (y + b) / 2];
      }
    }
    controls();
    draw();
  };
  function play() {
    if (video.paused) {
      if (video.ended || index >= 49) video.currentTime = 0;
      video.play().catch(() => {});
    } else video.pause();
  }
  $("play").onclick = play;
  function tick() {
    draw();
    if (!video.paused) requestAnimationFrame(tick);
  }
  video.onplay = () => {
    stopWaiting();
    goal = undefined;
    controls();
    tick();
  };
  video.onpause = () => {
    controls();
    state();
  };
  video.onseeked = () => { checkFrame(); draw(); };
  video.onended = draw;
  addEventListener("resize", draw);
  video.onerror = unavailable;
  video.onloadeddata = video.oncanplay = () => {
    checkFrame();
    draw();
  };
  try {
    data = await (await fetch("outputs/watch.json")).json();
    choose(cam, index);
    addEventListener("visionlanguage", render);
  } catch (e) {
    $("status").textContent = t(
      "Reload to retry",
      "새로고침해 주세요",
      "再読み込みしてください",
    );
    console.error(e);
  }
})();
