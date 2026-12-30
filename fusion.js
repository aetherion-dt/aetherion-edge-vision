(async () => {
  const $ = (id) => document.getElementById(id),
    video = document.querySelector("video");
  const messages = {
    loading: [
      "Loading clip scores and reference labels…",
      "영상별 점수와 기준 데이터를 불러오는 중입니다…",
      "各映像のスコアと参照データを読み込んでいます…",
    ],
    unavailable: [
      "The comparison data could not be loaded. Check your connection and try again.",
      "비교 데이터를 불러오지 못했습니다. 연결 상태를 확인한 뒤 다시 시도하세요.",
      "比較データを読み込めませんでした。接続を確認して再試行してください。",
    ],
    retry: ["Try again", "다시 시도", "再試行"],
    sweep: [
      "Threshold presets · orange: missed falls, purple: false alarms (out of 12 each).",
      "기준값별 결과 · 주황은 미탐, 보라는 오탐입니다. 각 12편 기준입니다.",
      "しきい値別の結果・オレンジは見逃し、紫は誤検出です。各12本が対象です。",
    ],
    title: ["Fall evidence", "왜 낙상으로 판단했을까요?", "転倒判定の根拠"],
    back: [
      "← Paired evaluation",
      "← 미탐과 오탐 비교",
      "← 見逃しと誤検出の比較",
    ],
    peak: ["Visual peak", "영상 점수 최고점", "画像スコア最大点"],
    privacy: [
      "Only this clip is fetched from GitHub. SHA-256 checked locally.",
      "선택한 영상 한 편만 GitHub에서 받아 SHA-256을 확인합니다.",
      "選択した映像のみGitHubから取得し、SHA-256を照合します。",
    ],
    axis: [
      "Precomputed every 0.2 s. Lines are scaled separately. Gaps indicate missing joints. Peaks do not mark the onset of a fall.",
      "0.2초 간격 사전 계산입니다. 두 선은 축척이 다르고 관절 누락 시 선이 끊깁니다. 최고점은 실제 쓰러짐 시작 시각과 다를 수 있습니다.",
      "0.2秒ごとに事前計算。各線の縮尺は異なり、関節欠損時は途切れます。最大点は転倒開始時刻とは限りません。",
    ],
    paired: ["24 clips · paired test", "24편 비교 실험", "24本の比較実験"],
    reset: ["Reset", "초기화", "リセット"],
    method: [
      "Keep a TCN alert only if at least one image favors “lying on the floor” over the strongest alternative by more than the threshold.",
      "TCN이 쓰러짐으로 판정하고 한 프레임 이상에서 ‘바닥에 누움’ 점수와 다른 동작 최고점의 차이가 기준을 넘으면 경보 후보를 유지합니다.",
      "TCNが転倒と判定し、1枚以上で「床に横たわる」と他の動作の最高点の差がしきい値を超えた場合に候補を残します。",
    ],
    margin: [
      "Visual threshold",
      "영상 점수 차이 기준",
      "画像スコア差のしきい値",
    ],
    key: [
      "✓ correct · × missed fall · ! false alarm. Select a cell for details.",
      "✓ 정답 · × 놓친 쓰러짐 · ! 오탐. 칸을 선택해 결과를 확인하세요.",
      "✓ 正解・× 見逃し・! 誤検出。マスを選択して詳細を確認できます。",
    ],
    next: ["Next error →", "다음 오류 →", "次の誤り →"],
    limits: [
      "12 falls and 12 daily activities from three people. Adjustments are exploratory. Scores are logits and margins, not probabilities.",
      "3명의 쓰러짐 12편과 일상 동작 12편입니다. 기준 변경은 탐색용입니다. 점수는 확률이 아닌 로짓과 로짓 차이입니다.",
      "3人の転倒12本と日常動作12本。しきい値変更は探索用です。スコアは確率ではなくロジットとその差です。",
    ],
    load: [
      "Load selected clip",
      "선택한 영상 불러오기",
      "選択した映像を読み込む",
    ],
    loading: ["Verifying…", "확인 중…", "確認中…"],
    fail: [
      "Cannot open verified video. Check the source link.",
      "영상을 확인하거나 재생할 수 없습니다. 원본 링크를 확인하세요.",
      "映像を検証または再生できません。原本のリンクをご確認ください。",
    ],
    fall: ["Fall", "쓰러짐", "転倒"],
    daily: ["Daily activity", "일상 동작", "日常動作"],
    miss: ["Misses", "미탐", "見逃し"],
    fp: ["False alarms", "오탐", "誤検出"],
    both: ["Combined", "결합", "組み合わせ"],
    truth: ["Reference", "정답", "正解"],
  };
  const t = (k) =>
    messages[k][{ en: 0, ko: 1, ja: 2 }[document.documentElement.lang] ?? 0];
  const grid = document.querySelector("main .grid");
  const retry = $("retryData");
  function showStatus() {
    for (const el of document.querySelectorAll("[data-msg]"))
      el.textContent = t(el.dataset.msg);
    $("loadMessage").textContent = t(retry.hidden ? "loading" : "unavailable");
    retry.textContent = t("retry");
  }
  showStatus();
  window.addEventListener("visionlanguage", showStatus);
  retry.onclick = () => location.reload();
  async function loadScores() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      return await Promise.all(
        ["fusion", "drop-eval"].map(async (k) => {
          const response = await fetch("outputs/" + k + ".json", {
            signal: controller.signal,
          });
          if (!response.ok) throw Error("Data unavailable");
          return response.json();
        }),
      );
    } finally {
      clearTimeout(timeout);
    }
  }
  let db, old, rows;
  try {
    [db, old] = await loadScores();
    rows = db.rows.map((r, i) => {
      const ref = old.test[i];
      if (ref.id !== r.id) throw Error("Manifest mismatch");
      return { ...r, ref, base: old.conditions[0].predictions[i][0] };
    });
    if (!rows.length) throw Error("No clips");
  } catch {
    retry.hidden = false;
    showStatus();
    return;
  }
  let current,
    frame = 0,
    controller,
    blob,
    failed = false;
  const verdict = (r) => r.base && r.rgb[r.peak] > Number($("limit").value);
  const wrong = (r) => verdict(r) !== Boolean(r.ref.label);
  const label = (flag) => t(flag ? "fall" : "daily");
  function graph() {
    const { pose, rgb } = current,
      canvas = $("chart"),
      ctx = canvas.getContext("2d"),
      css = getComputedStyle(canvas);
    const x = (i) => (i * 1196) / (rgb.length - 1) + 2;
    ctx.clearRect(0, 0, 1200, 240);
    const line = (a, b, c, d, color, width = 2) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c, d);
      ctx.stroke();
    };
    for (let i = 0; i <= 10; i++)
      line(120 * i, 0, 120 * i, 240, css.getPropertyValue("--line"));
    line(0, 120, 1200, 120, css.getPropertyValue("--dim"));
    for (const values of [pose, rgb]) {
      const color = css.getPropertyValue(
        values === pose ? "--accent" : "--violet",
      );
      const scale =
        106 /
        Math.max(
          0.1,
          ...values.map(Math.abs),
          values === rgb ? Math.abs(Number($("limit").value)) : 0,
        );
      if (values === rgb) {
        ctx.setLineDash([8, 8]);
        const y = 120 - scale * Number($("limit").value);
        line(0, y, 1200, y, color);
        ctx.setLineDash([]);
      }
      values.forEach((v, i) => {
        if (v == null) return;
        const y = 120 - v * scale;
        if (i && values[i - 1] != null)
          line(x(i - 1), 120 - scale * values[i - 1], x(i), y, color, 4);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x(i), y, i === frame ? 9 : 4, 0, 7);
        ctx.fill();
      });
    }
    line(x(frame), 0, x(frame), 240, css.getPropertyValue("--gold"), 3);
    $("clock").textContent = (frame / db.hz).toFixed(1) + " s";
    $("seek").value = frame;
    $("pose").textContent = "TCN · " + (pose[frame]?.toFixed(2) ?? "—");
    $("rgb").textContent = "SigLIP Δ · " + rgb[frame].toFixed(2);
  }
  function move(n, seek = true) {
    frame = Math.max(0, Math.min(n, current.rgb.length - 1));
    if (seek && blob && video.readyState >= 1)
      video.currentTime = frame / db.hz;
    graph();
  }
  function refresh() {
    $("cut").textContent = Number($("limit").value).toFixed(1);
    $("summary").replaceChildren(
      ...[(r) => r.base, verdict].map((fn, i) => {
        const misses = rows.filter((r) => r.ref.label && !fn(r)).length,
          fp = rows.filter((r) => !r.ref.label && fn(r)).length;
        const el = document.createElement("div");
        el.innerHTML =
          '<b class="' +
          (i ? "purple" : "mint") +
          '">' +
          (i ? t("both") : "TCN") +
          "</b><strong>" +
          misses +
          " / " +
          fp +
          "</strong>" +
          t("miss") +
          " / " +
          t("fp");
        return el;
      }),
    );
    $("sweep").replaceChildren(
      ...[0, 0.5, 1, 1.5, 2].map((k) => {
        const b = document.createElement("button");
        const yes = (r) => r.base && r.rgb[r.peak] > k;
        const fn = rows.filter((r) => r.ref.label && !yes(r)).length,
          fp = rows.filter((r) => !r.ref.label && yes(r)).length;
        b.innerHTML =
          "<b>" +
          k.toFixed(1) +
          '</b><i style="background:var(--gold);width:' +
          (fn / 12) * 100 +
          '%"></i><i style="background:var(--violet);width:' +
          (fp / 12) * 100 +
          '%"></i>' +
          fn +
          " / " +
          fp;
        b.setAttribute("aria-pressed", String(k === Number($("limit").value)));
        b.onclick = () => {
          $("limit").value = k;
          refresh();
          $("sweep")
            .querySelector("[aria-pressed=true]")
            .focus({ preventScroll: true });
        };
        return b;
      }),
    );
    $("clips").replaceChildren(
      ...rows.map((r, i) => {
        const b = document.createElement("button");
        b.className = wrong(r) ? "bad" : "correct";
        b.title = r.id;
        b.setAttribute("aria-label", r.id);
        b.setAttribute("aria-pressed", String(current === r));
        b.textContent =
          (wrong(r) ? (r.ref.label ? "×" : "!") : "✓") +
          String(i + 1).padStart(2, "0");
        b.onclick = () => choose(r);
        return b;
      }),
    );
    $("next").disabled = !rows.some(wrong);
    $("result").textContent =
      t("truth") +
      " · " +
      label(current.ref.label) +
      "　/　TCN · " +
      label(current.base) +
      "　/　" +
      t("both") +
      " · " +
      label(verdict(current));
    graph();
  }
  function prompt() {
    $("meta").textContent = current.id + "　/　" + label(current.ref.label);
    $("fetchClip").disabled = Boolean(controller);
    $("fetchClip").textContent = t(controller ? "loading" : "load");
    $("error").textContent = failed ? t("fail") : "";
  }
  function clear() {
    controller?.abort();
    controller = null;
    video.pause();
    video.hidden = true;
    video.removeAttribute("src");
    video.load();
    if (blob) URL.revokeObjectURL(blob);
    blob = null;
    failed = false;
    $("prompt").hidden = false;
  }
  function choose(r) {
    if (current !== r) {
      clear();
      current = r;
      frame = r.peak;
    }
    $("clip").value = r.id;
    $("seek").max = r.rgb.length - 1;
    $("source").href = r.ref.url;
    prompt();
    refresh();
  }
  $("fetchClip").onclick = async () => {
    const request = new AbortController();
    controller = request;
    failed = false;
    prompt();
    try {
      const url = new URL(current.ref.url);
      if (
        url.origin !== "https://raw.githubusercontent.com" ||
        !url.pathname.startsWith("/ekramalam/")
      )
        throw Error("Source");
      const response = await fetch(url, {
        signal: request.signal,
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) throw Error("Video");
      const data = await response.arrayBuffer();
      const digest = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
        (v) => v.toString(16).padStart(2, "0"),
      ).join("");
      if (request !== controller) return;
      if (digest !== current.ref.sha256) throw Error("Digest");
      blob = URL.createObjectURL(new Blob([data], { type: "video/mp4" }));
      video.src = blob;
      video.hidden = false;
      $("prompt").hidden = true;
    } catch {
      if (request === controller) failed = true;
    } finally {
      if (request === controller) {
        controller = null;
        prompt();
      }
    }
  };
  video.onerror = () => {
    if (blob && video.error) {
      clear();
      failed = true;
      prompt();
    }
  };
  video.onloadedmetadata = () => move(frame);
  function sync(time) {
    const index = Math.round(time * db.hz);
    if (blob && !video.seeking && video.readyState >= 1 && index !== frame)
      move(index, false);
  }
  video.ontimeupdate = () => sync(video.currentTime);
  if (video.requestVideoFrameCallback) {
    let id;
    const follow = (_, data) => {
      sync(data.mediaTime);
      if (!video.paused) id = video.requestVideoFrameCallback(follow);
    };
    video.onplaying = () => {
      if (id != null) video.cancelVideoFrameCallback(id);
      id = video.requestVideoFrameCallback(follow);
    };
  }
  $("clip").onchange = (e) => choose(rows[e.target.selectedIndex]);
  $("limit").oninput = refresh;
  $("reset").onclick = () => {
    $("limit").value = 0;
    refresh();
  };
  $("next").onclick = () => {
    const start = rows.indexOf(current) + 1;
    choose([...rows.slice(start), ...rows.slice(0, start)].find(wrong));
  };
  $("peak").onclick = () => move(current.peak);
  $("chart").onclick = (e) =>
    move(
      Math.round(
        (e.offsetX / $("chart").clientWidth) * (current.rgb.length - 1),
      ),
    );
  $("seek").oninput = (e) => move(+e.target.value);
  function language() {
    document
      .querySelectorAll("[data-msg]")
      .forEach((n) => (n.textContent = t(n.dataset.msg)));
    prompt();
    refresh();
  }
  $("clip").replaceChildren(...rows.map((r) => new Option(r.id, r.id)));
  $("loadState").hidden = true;
  grid.hidden = false;
  choose(
    rows.find(
      (r) => r.id === new URLSearchParams(location.search).get("clip"),
    ) ||
      rows.find(wrong) ||
      rows[0],
  );
  language();
  window.removeEventListener("visionlanguage", showStatus);
  window.addEventListener("visionlanguage", language);
  new MutationObserver(graph).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
})();
