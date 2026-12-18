(async () => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    lang = () => document.documentElement.lang,
    L = () => ["en", "ko", "ja"].indexOf(lang()),
    t = (...a) => a[L()] || a[0],
    video = $("video"),
    canvas = $("map"),
    ctx = canvas.getContext("2d"),
    url = new URL(location.href),
    keys = ["G424", "bridge", "G423", "G340"],
    names = () => [
      t("Parking lot", "주차장", "駐車場"),
      t("Bridge works", "교량 공사", "橋の工事"),
      t("Hallway", "복도", "廊下"),
      t("Far lot", "주차장 원경", "駐車場の遠景"),
    ];
  let cam = Math.max(0, keys.indexOf(url.searchParams.get("cam"))),
    layer = 3,
    zoom = false,
    index = Math.max(
      0,
      Math.min(49, Math.floor(Number(url.searchParams.get("f") ?? 30) || 0)),
    ),
    data,
    rows;
  const button = (text, action, pressed) => {
    let b = document.createElement("button");
    b.textContent = text;
    b.onclick = action;
    if (pressed != null) b.setAttribute("aria-pressed", pressed);
    return b;
  };
  const link = (href, label) => {
    let a = document.createElement("a");
    a.href = href + "?lang=" + lang();
    a.textContent = label;
    return a;
  };
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const state = () => {
    let u = new URL(location.href);
    u.searchParams.set("cam", keys[cam]);
    u.searchParams.set("f", index);
    history.replaceState(null, "", u);
  };
  const ext = { button, t, L, $, link, keys, names, seek, choose, video, draw };
  function draw() {
    if (!rows) return;
    index = Math.min(49, Math.floor(video.currentTime * 5 + 0.0001));
    $("time").value = index;
    $("stamp").textContent = video.currentTime.toFixed(1) + " / 10 s";
    ctx.clearRect(0, 0, 1280, 720);
    for (const m of [0, 1]) {
      const frame = rows.boxes[m][index];
      $("count" + m).textContent = frame.length;
      $("cursor" + m).setAttribute("x", index * 5 + 2);
      if (!(layer & (1 << m))) continue;
      for (const [x, y, r, b] of frame) {
        ctx.lineWidth = 4;
        ctx.strokeStyle = m ? "#ffb561" : "#22ffce";
        ctx.setLineDash(m ? [8, 4] : []);
        ctx.strokeRect(
          x * 1280 - m * 3,
          y * 720 - m * 3,
          (r - x) * 1280 + 6 * m,
          (b - y) * 720 + 6 * m,
        );
      }
    }
    ctx.setLineDash([]);
    window.watchTools?.paint(ctx, cam, index, layer);
  }
  function seek(f) {
    video.pause();
    index = f;
    video.currentTime = f / 5;
    draw();
    state();
  }
  function choose(i, f = 30) {
    cam = i;
    index = f;
    rows = data.cases[keys[i]];
    video.pause();
    video.poster = "media/watch/" + keys[i] + ".jpg";
    video.src = "media/watch/" + keys[i] + ".mp4";
    video.onloadedmetadata = () => seek(f);
    video.load();
    state();
    render();
  }
  function controls() {
    $("play").textContent = video.paused
      ? "▶ " + t("Play", "재생", "再生")
      : "Ⅱ " + t("Pause", "정지", "停止");
    $("zoom").setAttribute("aria-pressed", zoom);
    for (const el of [canvas, video]) {
      el.style.transformOrigin = ["62% 48%", "48% 52%", "51% 36%", "72% 9%"][
        cam
      ];
      el.style.transform = zoom ? "scale(2)" : "";
    }
  }
  function render() {
    $("title").textContent = t(
      "Field desk",
      "현장 영상 분석",
      "現場映像の分析",
    );
    $("live").textContent =
      t("Live monitor", "실시간 관제", "ライブ監視") + " ↗";
    $("cams").replaceChildren(
      ...keys.map((k, i) => {
        const b = button(
          names()[i],
          () => {
            choose(i);
            $("cams").children[i].focus({ preventScroll: true });
          },
          cam === i,
        );
        const img = new Image();
        img.alt = "";
        img.src = "media/watch/" + k + ".jpg";
        const code = document.createElement("small");
        code.textContent = "0" + (i + 1) + " / " + k.toUpperCase();
        b.prepend(img, code);
        return b;
      }),
    );
    $("label").textContent = names()[cam];
    $("layers").replaceChildren(
      ...[
        t("Video", "원본", "原画"),
        "A",
        "B",
        t("Both", "겹쳐 보기", "重ねる"),
      ].map((s, i) =>
        button(
          s,
          () => {
            layer = i;
            [...$("layers").children].forEach((b, k) =>
              b.setAttribute("aria-pressed", k === i),
            );
            draw();
          },
          i === layer,
        ),
      ),
    );
    $("replay").textContent =
      t("PRECOMPUTED", "사전 추론 재생", "推論済み映像") + "  /  5 Hz";
    $("compare").textContent = t(
      "Person detections",
      "사람 검출 수",
      "人物の検出数",
    );
    $("readout").replaceChildren();
    for (let m = 0; m < 2; m++) {
      const article = document.createElement("article");
      article.style.setProperty("--tone", m ? "var(--b)" : "var(--a)");
      const cap = Math.max(1, ...rows.boxes.flat().map((x) => x.length));
      const bars = rows.boxes[m]
        .map(
          (r, i) =>
            '<rect x="' +
            i * 5 +
            '" y="' +
            (38 - (35 * r.length) / cap) +
            '" width="4" height="' +
            (1 + (35 * r.length) / cap) +
            '"/>',
        )
        .join("");
      article.innerHTML =
        "<div>" +
        "AB"[m] +
        " · " +
        data.models[m] +
        '<b id="count' +
        m +
        '"></b></div><svg viewBox="0 0 250 40" preserveAspectRatio="none" aria-hidden="true"><g fill="currentColor" opacity=".62">' +
        bars +
        '</g><rect id="cursor' +
        m +
        '" width="2" height="40" fill="var(--ink)"/></svg><span></span>';
      article.querySelector("span").textContent =
        (rows.labels
          ? t("Matches", "일치", "一致") +
            " " +
            sum(rows.matched[m]) +
            " / " +
            sum(rows.labels)
          : t("No labels", "정답 표기 없음", "正解ラベルなし")) +
        " · ≥ " +
        data.cuts[m];
      $("readout").append(article);
    }
    $("explain").textContent = t(
      "Bars show detections every 0.2 s. Matches count distinct boxes per frame with partial labels over 10 s at IoU ≥ 0.5.",
      "막대는 0.2초마다 검출한 수입니다. 일치 수는 10초간 일부 인물의 표기와 IoU 0.5 이상으로 겹친 횟수입니다. 프레임별 중복 표기는 제외합니다.",
      "棒は0.2秒ごとの検出数です。一致数は10秒間の延べ件数で、一部の人物に付いた正解ラベルとIoU 0.5以上で照合しました。同じフレーム内の重複は除外しました。",
    );
    $("jump").textContent =
      t(
        "Next count difference",
        "검출 수가 다른 다음 장면",
        "次に検出数が異なる場面",
      ) + " →";
    $("time").ariaLabel = t("Time", "시각", "時刻");
    $("zoom").ariaLabel = t("Double magnification", "두 배 확대", "2倍に拡大");
    $("routes").replaceChildren(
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
    controls();
    window.watchTools?.render(ext, rows, cam);
    draw();
  }
  $("jump").onclick = () => {
    for (let d = 1; d <= 50; d++) {
      const i = (index + d) % 50;
      if (rows.boxes[0][i].length !== rows.boxes[1][i].length) {
        seek(i);
        break;
      }
    }
  };
  $("time").oninput = (e) => seek(+e.target.value);
  $("zoom").onclick = () => {
    zoom = !zoom;
    controls();
  };
  $("play").onclick = () => {
    if (video.paused) {
      if (video.ended) video.currentTime = 0;
      video.play().catch(() => {});
    } else video.pause();
  };
  function tick() {
    draw();
    if (!video.paused) requestAnimationFrame(tick);
  }
  video.onplay = () => {
    controls();
    tick();
  };
  video.onpause = () => {
    controls();
    state();
  };
  video.onseeked = draw;
  video.onended = draw;
  video.onerror = () => {
    $("status").textContent = t(
      "Video unavailable",
      "영상을 열 수 없습니다",
      "動画を読み込めません",
    );
  };
  video.onloadeddata = () => {
    $("status").textContent = "";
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
