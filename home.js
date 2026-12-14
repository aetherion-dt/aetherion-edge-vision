(async () => {
  const scenes = {
    mdina: ["Construction site", "공사장 원경", "建設現場の遠景"],
    tipper: ["Dump truck", "덤프트럭", "ダンプトラック"],
    asphalt: ["Traffic in haze", "시야가 흐린 도로", "かすむ道路"],
    garage: ["Stacked parking", "기계식 주차장", "機械式駐車場"],
    paver: ["Road paving", "도로 포장 작업", "道路の舗装作業"],
    crowd: ["Shibuya crossing", "시부야 교차로", "渋谷スクランブル交差点"],
  };
  const $ = (id) => document.getElementById(id),
    root = $("studio");
  const t = (en, ko, ja) => ({ ko, ja })[document.documentElement.lang] || en;
  root.hidden = true;
  root.innerHTML = `<div class="intro"><div><strong>EDGE VISION　 /　 A + B</strong><h1 id="headline"></h1></div><a id="launchAI"></a></div>
<div class="pair"><section><div id="view"><video id="film" muted playsinline preload="auto"></video><canvas id="marks" width="960" height="540"></canvas><b>A　YOLO11n</b><b>B　YOLO26n</b><input id="split" type="range" value="50"></div>
<div id="transport"><button id="play"></button><input type="range" id="seek" min="0" value="5"><output id="clock"></output></div><div id="own"><b id="localTitle"></b><select id="target"><option value="person"></option><option value="vehicle"></option></select><button id="openLocal"></button><button id="openCam"></button><input type="file" accept="video/*" id="localFile" hidden><small id="privacy"></small><span id="issue" role="alert"></span></div></section>
<aside id="details"><label id="planLabel" for="plan"></label><select id="plan"><option value="base">YOLO11n / YOLO26n</option><option value="scale">YOLO26n / YOLO26s</option><option value="focus">YOLO26n / YOLO26s + ROI</option></select><button id="dual"></button><small id="progressPair" role="status"></small><strong id="method"></strong><h2 id="name"></h2><div id="scope"></div><div id="metrics"></div><p id="note"></p><a id="desk"></a></aside></div>
<div class="intro"><h2 id="pick"></h2><a id="gallery" href="catalog.html"></a></div><div id="strip"></div><p><a id="studyLink" href="#trials"></a>　 <a id="scoresLink" href="compare.html"></a>　 <a id="legacy" href="range.html?overview=1"></a></p>`;
  if (document.querySelector('meta[name="edge-study"][content="rtv4"]')) {
    $("plan").add(new Option("YOLO26s / RT-DETRv4-S", "transformer"));
    if (new URLSearchParams(location.search).get("plan") === "transformer")
      $("plan").value = "transformer";
  }
  const v = $("film"),
    c = $("marks").getContext("2d"),
    seek = $("seek"),
    split = $("split");
  let data, key, idx, raf;
  let run = null,
    failed = false;
  let local = null,
    epoch = 0,
    issue = "";
  function persons() {
    return local ? local.people : ["mdina", "crowd"].includes(key);
  }
  function release() {
    ++epoch;
    if (!local) return;
    const old = local;
    local = null;
    v.onerror = null;
    v.onloadedmetadata = null;
    v.pause();
    old.stream?.getTracks().forEach((track) => track.stop());
    v.srcObject = null;
    v.removeAttribute("src");
    v.load();
    if (old.url) URL.revokeObjectURL(old.url);
    $("localFile").value = "";
    seek.disabled = false;
    seek.hidden = false;
    $("play").hidden = false;
    $("target").disabled = false;
    c.clearRect(0, 0, 960, 540);
  }
  function localLabels() {
    $("localTitle").textContent = t(
      "Compare your video",
      "내 영상 비교",
      "手元の映像で比較",
    );
    $("openLocal").textContent = t("Choose video", "동영상 선택", "動画を選択");
    $("openCam").textContent = t("Start webcam", "웹캠 시작", "カメラを起動");
    $("target").ariaLabel = t("Detect", "검출 대상", "検出対象");
    $("target").options[0].textContent = t("People", "사람", "人物");
    $("target").options[1].textContent = t("Vehicles", "차량", "車両");
    $("privacy").textContent = t(
      "Frames stay in this tab. No audio or recording.",
      "영상은 이 탭에서만 처리하며 녹음·녹화하지 않습니다.",
      "映像はこのタブ内で処理します。録音・録画はしません。",
    );
    $("issue").textContent =
      issue === "cam"
        ? t(
            "Camera unavailable. Check permissions.",
            "카메라 권한과 연결을 확인하세요.",
            "カメラの接続と権限を確認してください。",
          )
        : issue === "file"
          ? t(
              "Cannot decode this video. Try MP4/H.264.",
              "영상을 읽지 못했습니다. MP4/H.264를 사용해 보세요.",
              "動画を再生できません。MP4/H.264をお試しください。",
            )
          : "";
    if (local) {
      $("name").textContent = local.cam
        ? t("Webcam", "웹캠", "カメラ")
        : t("Local video", "내 동영상", "ローカル動画");
      $("dual").textContent = t(
        "Stop and return to samples",
        "종료하고 샘플로 돌아가기",
        "終了してサンプルに戻る",
      );
      $("progressPair").textContent = run
        ? $("progressPair").textContent
        : t("Waiting for video…", "영상 준비 중…", "映像を準備中…");
      if (!run) $("method").textContent = "ONNX · WASM";
      if (!run) $("note").textContent = "";
    }
  }
  async function openLocal(file) {
    const cam = !file;
    stopDual();
    const id = ++epoch;
    issue = "";
    const src = (local = { cam, people: $("target").value === "person" });
    $("target").disabled = true;
    v.pause();
    v.removeAttribute("src");
    v.load();
    seek.value = 0;
    seek.disabled = true;
    seek.hidden = cam;
    $("play").hidden = cam;
    label();
    const fail = () => {
      if (id === epoch) {
        stopDual();
        issue = cam ? "cam" : "file";
        localLabels();
      }
    };
    try {
      if (cam) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 960 }, height: { ideal: 540 } },
          audio: false,
        });
        if (id !== epoch) {
          stream.getTracks().forEach((x) => x.stop());
          return;
        }
        src.stream = stream;
        stream.getVideoTracks()[0].onended = fail;
      }
      v.onerror = fail;
      v.onloadedmetadata = () => {
        if (id !== epoch || run) return;
        if (!cam) {
          if (!Number.isFinite(v.duration) || !v.videoWidth) {
            fail();
            return;
          }
          seek.max = Math.max(0, Math.ceil(v.duration * 5) - 1);
          seek.disabled = false;
        }
        begin();
      };
      if (cam) {
        v.srcObject = src.stream;
        await v.play();
      } else {
        src.url = URL.createObjectURL(file);
        v.src = src.url;
      }
    } catch {
      fail();
    }
  }
  $("openLocal").onclick = () => $("localFile").click();
  $("localFile").onchange = (e) => {
    const f = e.target.files[0];
    if (f) openLocal(f);
  };
  $("openCam").onclick = () => openLocal(null);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && local?.cam) stopDual();
  });
  function models() {
    if (run?.plan === "transformer") return ["A　YOLO26s", "B　RT-DETRv4-S"];
    return run && run.plan !== "base"
      ? ["A　YOLO26n", "B　YOLO26s" + (run.plan === "focus" ? " + ROI" : "")]
      : ["A　YOLO11n", "B　YOLO26n"];
  }
  $("plan").onchange = liveLabels;
  function liveLabels() {
    $("plan").disabled = !!run || !!local;
    $("planLabel").textContent = t(
      "Live model pair",
      "실시간 비교 모델",
      "リアルタイム比較のモデル",
    );
    document
      .querySelectorAll("#view b")
      .forEach((el, i) => (el.textContent = models()[i]));

    $("dual").textContent = run
      ? t("End live comparison", "실시간 비교 종료", "リアルタイム比較を終了")
      : t("Run both models", "두 모델 동시 실행", "両モデルを実行");
    $("dual").setAttribute("aria-pressed", String(!!run));
    $("progressPair").textContent = failed
      ? t(
          "Could not run both models. Showing replay. Check the network and retry.",
          "두 모델 실행 실패로 사전 결과를 표시합니다. 네트워크를 확인하고 다시 시도하세요.",
          "両モデルを実行できないため、事前解析に戻りました。接続を確認して再試行してください。",
        )
      : run
        ? run.out
          ? run.count + " × A/B · " + run.time.toFixed(2) + " s"
          : t("Loading both models…", "두 모델 준비 중…", "モデルを読み込み中…")
        : t(
            "On device · initial model download ≈ 21 MB",
            "기기 내 실행 · 최초 모델 다운로드 약 21 MB",
            "端末上で実行 · 初回モデル取得 約21 MB",
          );
    if (!run && $("plan").value !== "base" && !failed)
      $("progressPair").textContent = $("progressPair").textContent.replace(
        "21 MB",
        "48 MB",
      );
    if (!run && !failed && $("plan").value === "transformer")
      $("progressPair").textContent = t(
        "Local study · 80 MB of verified graphs. Replay still shows YOLO11n and YOLO26n.",
        "로컬 연구 · 검증한 모델 80MB. 실행 전에는 YOLO11n과 YOLO26n 결과가 보입니다.",
        "ローカル実験 · 検証済みのモデル計80 MB。実行前はYOLO11nとYOLO26nの結果を表示します。",
      );
    if (run) {
      $("method").textContent =
        "ONNX · WASM　" + t("BROWSER", "브라우저 추론", "ブラウザ推論");
      $("note").textContent = t(
        "Each update waits for both models on the same image. Bars show current worker time, including preprocessing. Pause to inspect a frame.",
        "같은 화면의 두 결과가 모두 도착하면 갱신합니다. 막대는 전처리를 포함한 이번 프레임의 처리 시간입니다. 멈추면 한 장씩 확인할 수 있습니다.",
        "同じ画像の両モデルの結果がそろうと表示を更新します。棒は前処理を含む今回の処理時間です。一時停止して各フレームを確認できます。",
      );
    }
  }
  function stopDual(error = false) {
    const r = run;
    run = null;
    failed = error;
    issue = "";
    const restore = !!local;
    if (restore) release();
    if (!r && !restore) return;
    if (r) {
      clearTimeout(r.timer);
      cancelAnimationFrame(r.loop);
      r.workers.forEach((w) => w.terminate());
    }
    v.pause();
    if (restore) {
      choose(key);
      failed = error;
    }
    label();
  }
  function begin() {
    if (!local?.cam) v.pause();
    const r = (run = {
      plan: $("plan").value,
      workers: [],
      ready: 0,
      count: 0,
      last: -1,
      buf: document.createElement("canvas"),
    });
    r.buf.width = 960;
    r.buf.height = 540;
    failed = false;
    label();
    const fail = () => {
      if (run === r) stopDual(true);
    };
    const keys =
      r.plan === "transformer"
        ? persons()
          ? ["scalePerson", "rtv4Person"]
          : ["scaleCar", "rtv4Car"]
        : r.plan !== "base"
          ? persons()
            ? ["newperson", "scalePerson"]
            : ["newcar", "scaleCar"]
          : persons()
            ? ["person", "newperson"]
            : ["vehicle", "newcar"];
    function pump() {
      if (run !== r) return;
      const time = v.currentTime;
      if (v.seeking || v.readyState < 2 || r.last === time) {
        r.loop = requestAnimationFrame(pump);
        return;
      }
      r.last = time;
      const ctx = r.buf.getContext("2d"),
        scale = Math.min(960 / v.videoWidth, 540 / v.videoHeight),
        w = v.videoWidth * scale,
        h = v.videoHeight * scale;
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, 960, 540);
      ctx.drawImage(v, (960 - w) / 2, (540 - h) / 2, w, h);
      r.pending = [];
      r.timer = setTimeout(fail, 15000);
      for (const [i, w] of r.workers.entries()) {
        createImageBitmap(r.buf)
          .then((image) => {
            if (run !== r) {
              image.close();
              return;
            }
            w.postMessage(
              {
                frame: image,
                key: keys[i],
                paired: r.plan === "base" ? true : r.plan,
              },
              [image],
            );
          })
          .catch(fail);
      }
    }
    try {
      r.timer = setTimeout(fail, 90000);
      keys.forEach((model, i) => {
        const w = new Worker("dispatch-worker.js");
        r.workers.push(w);
        w.onerror = fail;
        w.onmessage = ({ data: d }) => {
          if (run !== r) return;
          if (d.error) {
            console.warn(d.error);
            fail();
            return;
          }
          if (d.ready) {
            if (++r.ready === 2) {
              clearTimeout(r.timer);
              pump();
            }
            return;
          }
          r.pending[i] = d;
          if (!r.pending[0] || !r.pending[1]) return;
          clearTimeout(r.timer);
          if (
            !v.seeking &&
            (!v.paused || Math.abs(r.last - v.currentTime) < 0.001)
          ) {
            r.out = r.pending.map((m) =>
              m.boxes.map((b) => [
                b.label,
                b.p,
                b.x / 960,
                b.y / 540,
                b.r / 960,
                b.d / 540,
              ]),
            );
            r.ms = r.pending.map((m) => m.ms);
            r.time = r.last;
            r.count++;
            r.snapshot ??= document.createElement("canvas");
            r.snapshot.width = 960;
            r.snapshot.height = 540;
            r.snapshot.getContext("2d").drawImage(r.buf, 0, 0);
            liveLabels();
            paint();
            if (r.count === 1 && !v.ended && !r.manual)
              v.play().catch(() => {});
          }
          r.loop = requestAnimationFrame(pump);
        };
        w.postMessage({ key: model });
      });
    } catch {
      fail();
    }
  }
  $("dual").onclick = () => (run || local ? stopDual() : begin());
  addEventListener("pagehide", () => stopDual());
  function paint() {
    if (!data || !key) return;
    const { frames } = data[key],
      median = run ? run.ms : data[key].median,
      pair = run ? run.out : frames[idx],
      x = split.value * 9.6;
    c.clearRect(0, 0, 960, 540);
    if ((run && !pair) || (local && !run)) {
      $("clock").value = "";
      $("metrics").textContent = "";
      return;
    }
    if (run) c.drawImage(run.snapshot, 0, 0);
    c.fillStyle = "white";
    c.fillRect(x - 1.5, 0, 3, 540);
    pair.forEach((boxes, i) => {
      c.save();
      c.beginPath();
      c.rect(i ? x : 0, 0, i ? 960 - x : x, 540);
      c.clip();
      c.strokeStyle = i ? "#ffbc43" : "#3dffdd";
      c.lineWidth = 3;
      c.shadowColor = "#000";
      c.shadowBlur = 3;
      for (const [, , l, u, r, d] of boxes)
        c.strokeRect(l * 960, u * 540, (r - l) * 960, (d - u) * 540);
      c.restore();
    });
    $("clock").value =
      (run ? run.time.toFixed(2) : (idx / 5).toFixed(1)) +
      (local?.cam
        ? " s"
        : " / " + (local ? v.duration.toFixed(1) : frames.length / 5) + " s");
    $("metrics").innerHTML = pair
      .map(
        (boxes, i) =>
          `<div><b>${models()[i]}</b><em>${boxes.length}</em><div><i style="width:${(median[i] / Math.max(1, ...median)) * 100}%"></i></div>${run ? "WASM" : "CPU p50"}　${median[i]} ms</div>`,
      )
      .join("");
  }
  function label() {
    if (!data || !key) return;
    $("headline").textContent = t(
      "One scene, two models",
      "한 장면, 두 모델",
      "同じ映像で2つのモデルを比較",
    );
    $("launchAI").textContent =
      t(
        "Run AI in your browser",
        "브라우저에서 AI 실행",
        "ブラウザでAIを試す",
      ) + " ↗";
    $("method").textContent =
      t("PRECOMPUTED", "사전 추론 결과", "事前解析結果") + "　·　5 Hz";
    $("name").textContent = t(...scenes[key]);
    $("scope").textContent =
      (persons()
        ? t("Person boxes", "사람 감지 박스 수", "人物の検出枠数")
        : t("Vehicle boxes", "차량 감지 박스 수", "車両の検出枠数")) +
      (run && run.plan !== "base" ? "　≥ 0.35" : "　≥ 0.25");
    $("note").textContent = t(
      "Drag to reveal either overlay. Counts cover the full frame. Bars show median CPU time per sample on one machine. Accuracy is unscored.",
      "경계를 끌어 두 결과를 살펴보세요. 숫자는 전체 화면의 박스 수, 막대는 한 기기에서 측정한 CPU 처리 시간 중앙값입니다. 정확도는 평가하지 않았습니다.",
      "境界線を動かして検出枠を見比べます。数字は画面全体の枠数、棒は同一端末でのCPU処理時間の中央値です。精度は未評価です。",
    );
    $("desk").textContent =
      t("Open monitor", "통합 관제로 이동", "監視画面を開く") + " →";
    $("pick").textContent = t("Choose a scene", "장면 선택", "映像を選ぶ");
    $("gallery").textContent =
      t("All 36 clips", "전체 영상 36개", "全36本を見る") + " →";
    $("studyLink").textContent =
      t("Research results", "연구 결과", "研究結果") + " ↓";
    $("scoresLink").textContent =
      t("Model benchmarks", "모델 평가 결과", "モデル評価") + " ↗";
    $("legacy").textContent =
      t("Research overview", "연구 개요", "研究概要") + " ↗";
    split.ariaLabel = t("Compare overlays", "모델 비교 경계", "比較の境界線");
    seek.ariaLabel = t("Time", "재생 위치", "再生位置");
    $("strip").innerHTML = Object.entries(scenes)
      .map(
        ([k, a]) =>
          `<button data-key="${k}" aria-pressed="${!local && key === k}"><img alt="" src="media/${k}.jpg">${t(...a)}</button>`,
      )
      .join("");
    liveLabels();
    localLabels();
    state();
    paint();
  }
  function state() {
    $("play").textContent = v.paused ? "▶" : "Ⅱ";
    $("play").ariaLabel = v.paused
      ? t("Play", "재생", "再生")
      : t("Pause", "정지", "一時停止");
  }
  function choose(k) {
    stopDual();
    v.pause();
    key = k;
    idx = 5;
    seek.max = data[k].frames.length - 1;
    seek.value = idx;
    $("launchAI").href =
      "browser.html?model=" +
      ({ mdina: "ppe", crowd: "person" }[k] || "vehicle") +
      "&clip=" +
      k;
    $("desk").href =
      k === "crowd" ? "dispatch.html" : "dispatch.html?clip=" + k;
    v.src = "media/" + k + ".mp4";
    v.currentTime = 1;
    label();
  }
  function tick() {
    const n = Math.min(+seek.max, Math.floor(v.currentTime * 5));
    if (local) {
      if (!local.cam) seek.value = n;
      if (!v.paused) raf = requestAnimationFrame(tick);
      return;
    }
    if (idx !== n) {
      idx = n;
      seek.value = n;
      paint();
    }
    if (!v.paused) raf = requestAnimationFrame(tick);
  }
  v.onplay = () => {
    state();
    tick();
  };
  v.onpause = () => {
    cancelAnimationFrame(raf);
    state();
  };
  $("play").onclick = () => (v.paused ? v.play() : v.pause());
  seek.oninput = () => {
    if (run) run.manual = true;
    v.pause();
    if (local) {
      v.currentTime = +seek.value / 5;
      return;
    }
    idx = +seek.value;
    v.currentTime = idx / 5;
    paint();
  };
  split.oninput = paint;
  $("strip").onclick = (e) => {
    const k = e.target.closest("button")?.dataset.key;
    if (k) {
      history.replaceState(null, "", "?clip=" + k);
      choose(k);
      $("strip")
        .querySelector("[aria-pressed=true]")
        .focus({ preventScroll: true });
    }
  };
  addEventListener("visionlanguage", label);
  try {
    data = await fetch("outputs/home-compare.json").then((r) => r.json());
    const q = new URLSearchParams(location.search).get("clip");
    choose(Object.hasOwn(scenes, q) ? q : "mdina");
  } catch (e) {
    root.textContent = t(
      "Cannot load results",
      "결과를 불러올 수 없습니다",
      "結果を読み込めません",
    );
    console.error(e);
  } finally {
    root.hidden = false;
  }
})();
