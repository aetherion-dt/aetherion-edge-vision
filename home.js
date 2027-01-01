(async () => {
  if (document.documentElement.hasAttribute("data-vision-start")) return;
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
  const titlePrefix = document.title.startsWith("[Offline] ")
    ? "[Offline] "
    : "";
  const t = (en, ko, ja) => ({ ko, ja })[document.documentElement.lang] || en;
  root.hidden = true;
  root.innerHTML = `<div class="intro hero"><div><div class="brandLine"><strong>EDGE VISION　 /　 <span id="modeBadge"></span></strong><a id="researchJump" href="#researchNow"></a></div><h1 id="headline"></h1></div><div class="heroActions"><a id="tour" href="evidence.html?frame=112"></a><a id="launchAI"></a></div></div>
<div class="pair"><section><div id="view"><video id="film" muted playsinline preload="auto"></video><canvas id="marks" width="960" height="540"></canvas><b>A　YOLO11n</b><b>B　YOLO26n</b><input id="split" type="range" value="50"></div>
<div id="lostClip" role="alert" hidden><span></span> <button id="reloadClip"></button></div><div id="difference" hidden><div class="gapHead"><div class="gapRead"><span id="gapText"></span><div id="gapKey"><span id="countA"></span><span id="countB"></span><span id="tieKey"></span></div></div><div class="gapActions"><button id="gapPrev" type="button">←</button><button id="gapNext" type="button"></button></div></div><div id="gapMap" aria-hidden="true"></div></div>
<div id="transport"><button id="play"></button><input type="range" id="seek" min="0" value="5"><output id="clock"></output></div><div id="own"><b id="localTitle"></b><select id="target"><option value="person"></option><option value="vehicle"></option></select><button id="openLocal"></button><button id="openCam"></button><input type="file" accept="video/*" id="localFile" hidden><small id="privacy"></small><span id="issue" role="alert"></span></div></section>
<aside id="details"><label id="planLabel" for="plan"></label><select id="plan"><option value="base">YOLO11n / YOLO26n</option><option value="scale">YOLO26n / YOLO26s</option><option value="focus">YOLO26n / YOLO26s + ROI</option></select><button id="dual"></button><small id="progressPair" role="status"></small><strong id="method"></strong><h2 id="name"></h2><div id="scope"></div><div id="metrics"></div><p id="note"></p><a id="desk"></a></aside></div>
<a id="trialSpot" href="evidence.html#holdout"><span class="runTag">ECCV 2026</span><span><b id="trialText"></b><small id="trialDesc"></small></span><span aria-hidden="true">→</span></a>
<div class="intro"><h2 id="pick"></h2><a id="gallery" href="catalog.html"></a></div><div id="strip"></div><p><a id="studyLink" href="#trials"></a>　 <a id="scoresLink" href="compare.html"></a>　 <a id="legacy" href="range.html?overview=1"></a></p>`;
  if (document.querySelector('meta[name="edge-study"][content="rtv4"]')) {
    $("plan").add(new Option("YOLO26s / RT-DETRv4-S", "transformer"));
    $("plan").add(new Option("YOLO26s / RT-DETRv4-S", "source"));
    const info = document.createElement("a");
    info.id = "sourceStudy";
    info.hidden = true;
    $("progressPair").after(info);
    $("metrics").insertAdjacentHTML(
      "beforebegin",
      '<div id="scoreToggle" role="group" hidden><span></span><button aria-pressed="true">0.35</button><button aria-pressed="false">0.51</button></div>',
    );
    for (const [i, button] of [
      ...$("scoreToggle").querySelectorAll("button"),
    ].entries()) {
      button.onclick = () => {
        if (!run || !persons() || !["source", "transformer"].includes(run.plan))
          return;
        run.strict = !!i;
        liveLabels();
        paint();
      };
    }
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
  const initial = new URLSearchParams(location.search);
  const bounded = (value, low, high, fallback) => {
    const n = Number(value);
    return value !== null && Number.isInteger(n) && n >= low && n <= high
      ? n
      : fallback;
  };
  split.value = bounded(initial.get("split"), 0, 100, 50);
  let publicIndex = 5,
    publicKey;
  let gaps = [];
  function savePosition() {
    if (!key || local || !data?.[key]) return;
    publicIndex = idx;
    publicKey = key;
    const u = new URL(location.href);
    u.searchParams.set("clip", key);
    u.searchParams.set("frame", idx * 4);
    if (+split.value !== 50) u.searchParams.set("split", split.value);
    else u.searchParams.delete("split");
    if ($("plan").value !== "base") u.searchParams.set("plan", $("plan").value);
    else u.searchParams.delete("plan");
    if (location.href !== u.href) history.replaceState(history.state, "", u);
  }
  function gapLabel() {
    const el = $("difference");
    el.hidden = !!run || !!local;
    if (el.hidden) return;
    const signal = data[key].frames.map(([a, b]) => a.length - b.length);
    gaps = signal.flatMap((delta, i) => (delta !== 0 ? [i] : []));
    const max = Math.max(1, ...signal.map(Math.abs));
    $("gapText").textContent = t(
      "Different box counts · " + gaps.length + " / " + signal.length,
      "표시한 개수가 다른 장면 " + gaps.length + " / " + signal.length + "개",
      "検出数が異なる時点 " + gaps.length + " / " + signal.length + "件",
    );
    $("gapNext").textContent = t(
      "Next difference →",
      "다음 차이 →",
      "次の差分へ →",
    );
    $("gapPrev").ariaLabel = $("gapPrev").title = t("Previous difference","이전 차이","前の差分へ");

    $("gapPrev").disabled = $("gapNext").disabled = !gaps.length;
    $("gapMap").innerHTML = signal
      .map(
        (delta) =>
          '<i class="' +
          (delta === 0 ? "tie" : delta > 0 ? "first" : "second") +
          '" style="height:' +
          (delta === 0 ? 3 : 6 + (Math.abs(delta) * 13) / max) +
          'px"></i>',
      )
      .join("");
  }
  $("gapPrev").onclick = () => {
    if (run || local || !gaps.length) return;
    seek.value = gaps.slice().reverse().find(n=>n<idx) ?? gaps.at(-1);
    seek.oninput();
  };
  $("gapNext").onclick = () => {
    if (run || local || !gaps.length) return;
    seek.value = gaps.find((n) => n > idx) ?? gaps[0];
    seek.oninput();
  };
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
  function clipState(missing) {
    $("lostClip").hidden = !missing;
    $("lostClip").querySelector("span").textContent = t(
      "Clip unavailable. Retry or choose a different scene.",
      "영상을 읽지 못했습니다. 다시 시도하거나 다른 장면을 선택하세요.",
      "映像を読み込めません。再試行するか、別の映像を選んでください。",
    );
    $("reloadClip").textContent = t(
      "Reload clip",
      "영상 다시 열기",
      "映像を再読み込み",
    );
    $("view").hidden = missing;
    $("play").disabled = missing;
    $("dual").disabled = missing;
    if (!local) seek.disabled = missing;
    if (missing) {
      $("difference").hidden = true;
      $("metrics").replaceChildren();
      $("clock").value = "";
    }
  }
  $("reloadClip").onclick = () => choose(key, idx);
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
    savePosition();
    const id = ++epoch;
    issue = "";
    clipState(false);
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
    if (["source", "transformer"].includes(run?.plan))
      return ["A　YOLO26s", "B　RT-DETRv4-S"];
    return run && run.plan !== "base"
      ? ["A　YOLO26n", "B　YOLO26s" + (run.plan === "focus" ? " + ROI" : "")]
      : ["A　YOLO11n", "B　YOLO26n"];
  }
  $("plan").onchange = () => {
    liveLabels();
    savePosition();
  };
  function liveLabels() {
    $("plan").disabled = !!run || !!local;
    const selected = $("plan").value;
    if ($("sourceStudy")) {
      const control = $("scoreToggle");
      control.hidden = !(
        run?.out &&
        persons() &&
        ["source", "transformer"].includes(run.plan)
      );
      if (!control.hidden) {
        const title = t("B · Score cutoff", "B · 점수 기준", "B · しきい値");
        control.ariaLabel = title;
        control.querySelector("span").textContent = title;
        control
          .querySelectorAll("button")
          .forEach((b, i) =>
            b.setAttribute("aria-pressed", String(Boolean(run.strict) === !!i)),
          );
        $("scope").textContent =
          t("Person boxes", "사람 감지 박스 수", "人物の検出枠数") +
          "　A ≥ 0.35　B ≥ " +
          (run.strict ? "0.51" : "0.35");
      }
      const pair = "YOLO26s / RT-DETRv4-S";
      $("plan").querySelector('[value="transformer"]').textContent =
        "16:9 · " + pair;
      $("plan").querySelector('[value="source"]').textContent =
        t("Source", "원본", "元映像") + " · " + pair;
      const link = $("sourceStudy");
      link.hidden =
        !!local || !!run || !["source", "transformer"].includes(selected);
      link.textContent = t(
        "How input size changes results ↗",
        "입력 방식에 따른 결과 차이 ↗",
        "入力方法による結果の違い ↗",
      );
      link.href =
        "evidence.html?lang=" + document.documentElement.lang + "#input-path";
    }
    $("modeBadge").textContent = run
      ? t("LIVE ON DEVICE", "브라우저 추론", "ブラウザで推論中")
      : local
        ? t("LOCAL INPUT", "로컬 입력", "端末内の映像")
        : t("PRECOMPUTED", "사전 계산", "事前解析");
    $("modeBadge").classList.toggle("isRunning", !!run);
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
    if (!run && !failed && ["transformer", "source"].includes(selected))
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
      if (selected === "source")
        $("note").textContent = t(
          "Both workers receive the same source frame before it is fitted to this view. Times include model preprocessing.",
          "두 모델이 같은 원본 프레임을 직접 받습니다. 처리 시간에는 각 모델의 전처리가 포함됩니다.",
          "元映像の同じフレームを両モデルに直接渡します。処理時間には各モデルの前処理を含みます。",
        );
      if (selected === "transformer")
        $("note").textContent = t(
          "Both models use the same frame fitted to a 960 × 540 canvas. Times include model preprocessing.",
          "두 모델 모두 960×540 화면에 맞춘 프레임을 사용합니다. 처리 시간에는 각 모델의 전처리가 포함됩니다.",
          "両モデルに960×540の画面に収めたフレームを渡します。処理時間には各モデルの前処理を含みます。",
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
      choose(key, publicKey === key ? publicIndex : 5);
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
    const keys = ["transformer", "source"].includes(r.plan)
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
      function display(src, width, height) {
        const ctx = r.buf.getContext("2d"),
          scale = Math.min(960 / width, 540 / height),
          w = width * scale,
          h = height * scale;
        ctx.fillStyle = "#111";
        ctx.fillRect(0, 0, 960, 540);
        ctx.drawImage(src, (960 - w) / 2, (540 - h) / 2, w, h);
      }
      r.pending = [];
      r.timer = setTimeout(fail, 15000);
      // Freeze one video frame before giving either worker a transferable bitmap.
      if (r.plan === "source") {
        createImageBitmap(v)
          .then(async (frame) => {
            let copy;
            try {
              if (run !== r) return;
              display(frame, frame.width, frame.height);
              copy = await createImageBitmap(frame);
              if (run !== r) return;
              for (const [i, image] of [frame, copy].entries())
                r.workers[i].postMessage(
                  { frame: image, key: keys[i], paired: r.plan },
                  [image],
                );
            } finally {
              frame.close();
              copy?.close();
            }
          })
          .catch(fail);
        return;
      }
      display(v, v.videoWidth, v.videoHeight);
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
  document.addEventListener(
    "click",
    (e) => {
      if (e.composedPath().some((el) => el.nodeName === "A")) savePosition();
    },
    true,
  );
  addEventListener("pagehide", () => {
    savePosition();
    stopDual();
  });
  function paint() {
    if (!data || !key) return;
    if (!$("lostClip").hidden) return;
    if (!local && !run) {
      const [left,right]=data[key].frames[idx];
      $("countA").textContent="A "+left.length;
      $("countB").textContent="B "+right.length;
      const delta=left.length-right.length;
      $("tieKey").textContent=delta===0?t("Same count","동수","同数"):"A−B "+(delta>0?"+":"")+delta;
      $("tieKey").className=delta===0?"equal":"";

      const selected = $("gapMap").children[idx];
      const old = $("gapMap").querySelector(".current");
      if (old !== selected) {
        old?.classList.remove("current");
        selected?.classList.add("current");
      }
    }
    const { frames } = data[key],
      median = run ? run.ms : data[key].median,
      pair =
        run?.strict && run.out
          ? [run.out[0], run.out[1].filter((b) => b[1] >= 0.51)]
          : run
            ? run.out
            : frames[idx],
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
          `<div><b>${models()[i]}</b><em>${boxes.length}</em><span>${run ? "WASM" : "CPU p50"}　${median[i]} ms</span><div><i style="width:${(median[i] / Math.max(1, ...median)) * 100}%"></i></div></div>`,
      )
      .join("");
  }
  // Small excerpts of the published measurements. check-trials.cjs compares
  // every mark with the reports, so the home page needs no extra data fetch.
  function highlights() {
    if (!$("studyLinks")) return;
    const lang = t("en", "ko", "ja");
    const visibility = [
      431, 632, 893, 883, 894, 789, 822, 871, 882, 631, 413, 704, 884, 894, 800,
      500, 870, 859, 893, 897, 896, 882, 847, 813, 808, 773, 793, 876, 895, 892,
    ];
    const lowest = visibility.indexOf(Math.min(...visibility));
    const graph = visibility.map((n, i) => [4 + i * 10, 50 - n * 0.046]);
    const line = graph.map(([x, y]) => x + "," + y.toFixed(2)).join(" ");
    const [cx, cy] = graph[lowest];
    const study = "fall-study" + t("", ".ko", ".ja") + ".html";
    const replay = $("fallReplayLink");
    if (replay) {
      replay.textContent = t(
        "Compare fall alerts · 6 public replays and a separate 126-clip analysis →",
        "낙상 경보 비교 · 공개 사례 6편과 원본 126편 분석 →",
        "転倒アラートの比較 · 再生例6本と元映像126本の分析 →",
      );
      replay.href = "fall-review.html?lang=" + lang;
    }
    const workerStudy = $("workerStudyLink");
    if (workerStudy) {
      workerStudy.href =
        "timing.html?lang=" + lang + "&feeds=1234&workers=2&basis=frame&block=1#workers";
      workerStudy.textContent = t(
        "One worker or two? 56 runs across seven channel setups →",
        "워커 1개와 2개 비교 · 영상 조합 7개로 56회 측정 →",
        "ワーカー1つと2つの比較 · 7通りの構成で56回計測 →",
      );
    }
    const longWorkers = $("longWorkerLink");
    if (longWorkers) {
      longWorkers.href =
        "timing.html?lang=" + lang + "&longRun=2&longMinute=1&longMeasure=shown#worker-minutes";
      longWorkers.textContent = t(
        "Four 30-minute runs · Compare one minute at a time →",
        "4채널을 30분씩 4회 실행 · 1분 단위 비교 →",
        "4画面を30分ずつ4回計測 · 1分ごとに比較 →",
      );
    }
    const campusStudy = $("campusStudyLink");
    if (campusStudy) {
      campusStudy.href = "campus.html?lang=" + lang;
      campusStudy.textContent = t(
        "Two cameras, one timeline · Try detection on 15 paired frames →",
        "두 카메라, 같은 15초 · 분할 방식을 바꿔 직접 검출 →",
        "2台のカメラで同じ15秒を比較 · 分割方法を変えて人物検出 →",
      );
    }
    const transfer = $("transferLink");
    if (transfer) {
      transfer.href = "motion-stage/transfer.html?lang=" + lang;
      transfer.textContent = t(
        "Did the hands release the object? Inspect the 3D path →",
        "손이 가려져도 집고 놓는 동작을 알 수 있을까요? →",
        "手が隠れても、つかんで離す動作を判別できる？ →",
      );
    }
    const overlap = $("occlusionLink");
    if (overlap) {
      overlap.href = "motion-stage/?clip=exchange&lang=" + lang;
      overlap.textContent = t(
        "Do track numbers persist when two people cross? →",
        "두 사람이 겹쳤다가 다시 나타나면 추적 번호는 어떻게 될까요? →",
        "二人が重なっても追跡番号は続く？ →",
      );
    }
    const incidents = $("handlingLink");
    if (incidents) {
      incidents.href = "handling.html?lang=" + lang + "#roll";
      incidents.textContent = t(
        "Can the robot pick up a dropped part again? →",
        "로봇이 놓친 부품, 다시 잡을 수 있을까요? →",
        "落とした部品をもう一度つかめる？ →",
      );
    }
    const factory = $("industryLink");
    if (factory) {
      factory.href = "industry.html?lang=" + lang;
      factory.textContent = t(
        "Robot pick and handoff · Compare video, depth and wrist signals →",
        "로봇은 케이블을 제대로 잡았을까요? →",
        "ロボットの把持と受け渡し・実映像と3D計測、手首の信号を比較 →",
      );
    }
    const motionStudy = $("motionStudyLink");
    if (motionStudy) {
      motionStudy.href = "motion.html?lang=" + lang;
      motionStudy.textContent = t(
        "One pedestrian, five IDs · Compare tracking with and without motion prediction →",
        "한 사람, 번호 다섯 개 · 이동 예측 전후를 비교하세요 →",
        "1人に5つの番号 · 移動予測の有無で追跡結果を比較 →",
      );
    }
    const startStudy = $("startStudyLink");
    if (startStudy) {
      startStudy.href = "tracker.html?lang=" + lang;
      startStudy.textContent = t(
        "Six trackers · What changes with a second look at the first frame? →",
        "추적기 6종 비교 · 첫 장면을 두 번 분석하면 달라질까요? →",
        "6通りの追跡 · 最初の1枚を2回渡すとどう変わるか →",
      );
    }
    const continuityStudy = $("continuityStudyLink");
    if (continuityStudy) {
      continuityStudy.href = "continuity.html?lang=" + lang;
      continuityStudy.textContent = t(
        "One-second tracking · Drop observations and compare five rules →",
        "1초 추적 · 중간 관측을 빼고 다섯 가지 연결 방식 비교 →",
        "1秒間の追跡 · 途中の観測を除いて5通りの方法を比較 →",
      );
    }
    const reviewStudy = $("incidentStudyLink");
    if (reviewStudy) {
      reviewStudy.href = "dispatch.html?clip=inspect&lang=" + lang;
      reviewStudy.querySelector("strong").textContent = t(
        "Review events across four channels",
        "4개 채널에서 사건 장면 다시 보기",
        "4つの映像から気になる場面を確認",
      );
      reviewStudy.querySelector("small").textContent = t(
        "Inspect a frame, then run the monitor in your browser with the same clips.",
        "장면을 선택해 감지 근거를 확인하고, 같은 영상으로 관제를 시작해 보세요.",
        "検出の根拠を確認したら、同じ映像でブラウザのリアルタイム解析を試せます。",
      );
    }
    const focusStudy = $("focusStudyLink");
    if (focusStudy) {
      focusStudy.href = "focus.html?sample=road&slot=3&lang=" + lang;
      focusStudy.querySelector("strong").textContent = t(
        "Can a crop reveal a hard hat?",
        "확대하면 안전모가 보일까요?",
        "拡大すると、ヘルメットは見える？",
      );
      focusStudy.querySelector("small").textContent = t(
        "Pick a person. Compare the full frame and a crop, then run the models in your browser.",
        "한 사람을 선택해 전체 화면과 확대 결과를 비교하고 브라우저에서 모델을 실행해 보세요.",
        "人物を選んで全体画像と拡大画像の検出結果を比較。ブラウザでも実行できます。",
      );
    }
    const worksiteStudy = $("worksiteStudyLink");
    if (worksiteStudy) {
      worksiteStudy.href = "worksite.html?lang=" + lang;
      worksiteStudy.textContent = t(
        "Nine worksite scenes · Compare person and helmet detections →",
        "산업현장 9개 장면 · 사람 검출과 안전모 신호 확인 →",
        "作業現場の9シーン · 人物とヘルメットの検出結果を確認 →",
      );
    }
    const parkingStudy = $("parkingStudyLink");
    if (parkingStudy) {
      parkingStudy.href = "parking.html?lang=" + lang;
      parkingStudy.textContent = t(
        "11 overhead parking photos · Three detectors and four crop layouts →",
        "주차장 상공 사진 11장 · 모델 3종과 분할 방식 4가지 비교 →",
        "駐車場の空撮画像11枚 · 3モデルと4通りの分割方法を比較 →",
      );
    }
    const jump = $("researchJump");
    if (jump) jump.textContent = t("3 studies ↓", "실험 3건 ↓", "実験3件 ↓");
    $("researchTitle").textContent = t(
      "Three experiments to explore",
      "세 가지 실험 살펴보기",
      "3つの実験を試す",
    );
    $("researchMode").textContent = t(
      "Recorded results",
      "사전 측정 결과",
      "計測済みの結果",
    );
    const items = [
      [
        "boxes",
        "inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=" +
          lang,
        t(
          "Do both versions give the same count?",
          "원본과 공개본에서 찾은 개수가 같을까요?",
          "元動画と公開版で検出数は同じ？",
        ),
        t("YOLO26s · 0.35", "YOLO26s · 기준 0.35", "YOLO26s・しきい値0.35"),
        "9 / 12",
        t(
          "Frames with a different count on the original and public video",
          "원본과 공개본의 상자 수가 달라진 프레임",
          "元動画と公開版で枠の数が変わったフレーム",
        ),
        `<div class="sampleCells" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i class="${i < 9 ? "lit" : ""}"></i>`).join("")}</div>`,
        t("Compare the boxes", "상자 비교하기", "検出枠を比較"),
      ],
      [
        "timing",
        "timing.html?provider=WASM&repeat=1&metric=coverage&minute=" +
          (lowest + 1) +
          "&lang=" +
          lang +
          "#long",
        t(
          "When does the motion score drop out?",
          "자세 점수가 언제 끊길까요?",
          "姿勢スコアが途切れるのはいつ？",
        ),
        t(
          "Four feeds · WASM · Run 1",
          "4채널 · WASM · 1회차",
          "4映像・WASM・1回目",
        ),
        (visibility[lowest] / 10).toFixed(1) + "%",
        t(
          "Lowest one-minute score visibility in a 30-minute run",
          "30분을 1분씩 나눴을 때 가장 낮았던 점수 표시율",
          "30分間で最も低かった1分ごとのスコア表示率",
        ),
        `<svg class="sampleTrend" viewBox="0 0 298 54" aria-hidden="true" data-values="${visibility.join(",")}"><path d="M4 50 L ${line} L294 50 Z" fill="currentColor" opacity=".12"/><polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy.toFixed(2)}" r="4.4"/></svg>`,
        t("See the minute chart", "분별 추이 보기", "1分ごとの推移を見る"),
      ],
      [
        "alerts",
        study,
        t(
          "Which falls did the alerts cover?",
          "낙상 구간과 알림이 얼마나 겹칠까요?",
          "転倒とアラートの時間帯は重なった？",
        ),
        t(
          "Motion trend · Time IoU ≥ 0.3",
          "시계열 변화 · 시간 IoU ≥ 0.3",
          "動きの傾向・時間IoU 0.3以上",
        ),
        "34 / 61",
        t(
          "Staged falls with a matching alert",
          "알림과 시간대가 일치한 재연 낙상",
          "アラートと時間帯が一致した転倒の再現例",
        ),
        `<div class="sampleDots" aria-hidden="true">${Array.from({ length: 61 }, (_, i) => `<i class="${i < 34 ? "lit" : ""}"></i>`).join("")}</div>`,
        t(
          "Read the two-page study",
          "두 쪽 연구 요약 읽기",
          "2ページの概要を読む",
        ),
      ],
    ];
    $("studyLinks").innerHTML = items
      .map(
        ([id, url, title, label, value, meaning, chart, cta]) =>
          `<a data-study="${id}" href="${url}"><small>${label}</small><b>${title}</b><div class="sampleKey"><strong>${value}</strong>${chart}</div><span>${meaning}</span><span class="sampleGo">${cta}<i aria-hidden="true">→</i></span></a>`,
      )
      .join("");
  }
  function localMeta() {
    highlights();
    const more = $("moreDemos");
    if (more) {
      more.setAttribute("aria-label", t("Other demos", "다른 데모 찾기", "ほかのデモ"));
      const names = [
        t("Explore all demos →", "모든 데모 찾기 →", "すべてのデモを見る →"),
        t("People at a distance", "멀리 있는 사람", "遠くの人物"),
        t("Falls", "낙상", "転倒"),
        t("Fire and smoke", "화재와 연기", "火災と煙"),
        t("Hard hats", "안전모", "ヘルメット"),
        t("Use a webcam", "웹캠으로 실행", "ウェブカメラで試す"),
      ];
      more.querySelectorAll("a").forEach((a, i) => {
        const url = new URL(a.href);
        url.searchParams.set("lang", document.documentElement.lang);
        a.href = "explore.html" + url.search;
        a.textContent = names[i];
      });
    }
    const brief = $("brief");
    brief.href = "findings" + t("", ".ko", ".ja") + ".html";
    brief.textContent = t("Research note", "연구 요약", "実験の概要");
    document.title =
      titlePrefix +
      t(
        "CCTV video AI in your browser: compare two models",
        "CCTV 영상 AI, 브라우저에서 두 모델 비교",
        "防犯カメラの映像AIをブラウザーで比較",
      ) +
      " · Aetherion Edge Vision";
    document.querySelector('meta[name="description"]').content = t(
      "Compare predictions on the same frame. Explore 40 sample clips, review events on four channels and run models on your device.",
      "같은 장면을 두 모델이 어떻게 다르게 보는지 비교해 보세요. 공개 영상 40편을 살펴보고, 네 화면을 동시에 확인하거나 내 기기에서 직접 모델을 실행할 수 있습니다.",
      "同じフレームの検出結果を比較できます。公開映像40本と4チャンネルの監視画面を試し、手元の端末でモデルを実行できます。",
    );
  }
  localMeta();
  addEventListener("visionlanguage", localMeta);
  function label() {
    if (!data || !key) return;
    $("headline").textContent = t(
      "One scene, two models",
      "한 장면, 두 모델",
      "同じ映像で2つのモデルを比較",
    );
    gapLabel();
    $("tour").textContent = t(
      "Why do the boxes differ?",
      "두 모델은 어디를 다르게 봤을까요?",
      "検出枠がずれる理由を見る",
    );
    $("trialText").textContent = t(
      "What happens when we limit false positives?",
      "오탐에 상한을 두면 결과가 달라질까요?",
      "誤検出数に上限を設けるとどうなる？",
    );
    $("trialDesc").textContent = t(
      "YOLO26s vs RT-DETRv4-S · 300 development images + 300 held out",
      "YOLO26s와 RT-DETRv4-S · 기준 설정 300장과 별도 평가 300장",
      "YOLO26s と RT-DETRv4-S · 調整用300枚、評価用300枚",
    );
    $("launchAI").textContent =
      t(
        "Run AI in your browser",
        "브라우저에서 AI 실행",
        "ブラウザでAIを試す",
      ) + " ↗";
    $("method").textContent =
      t("PRECOMPUTED", "미리 분석한 결과", "事前解析結果") + "　·　5 Hz";
    $("name").textContent = t(...scenes[key]);
    $("scope").textContent =
      (persons()
        ? t("Person boxes", "사람 감지 박스 수", "人物の検出枠数")
        : t("Vehicle boxes", "차량 감지 박스 수", "車両の検出枠数")) +
      (run && run.plan !== "base" ? "　≥ 0.35" : "　≥ 0.25");
    $("note").textContent = t(
      "Drag the divider to compare both overlays. The timeline highlights differences in counts across the full frame. More boxes can include false positives.",
      "가운데 선을 움직여 두 모델이 표시한 위치를 비교하세요. 시간 막대에는 두 모델이 서로 다른 개수를 표시한 순간이 나옵니다. 잘못 짚은 곳이 있는지도 살펴보세요.",
      "境界線を動かして検出枠を見比べます。タイムラインは画面全体の検出数が異なる時点を示します。枠が多いほど誤検出が増える場合もあります。",
    );
    $("desk").textContent =
      t("Open monitor", "통합 관제로 이동", "監視画面を開く") + " →";
    $("pick").textContent = t("Choose a scene", "장면 선택", "映像を選ぶ");
    $("gallery").textContent =
      t("All 40 clips", "전체 영상 40개", "全40本を見る") + " →";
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
    if (!$("lostClip").hidden) clipState(true);
    state();
    paint();
  }
  function state() {
    $("play").textContent = v.paused ? "▶" : "Ⅱ";
    $("play").ariaLabel = v.paused
      ? t("Play", "재생", "再生")
      : t("Pause", "정지", "一時停止");
  }
  function choose(k, start = 5) {
    stopDual();
    v.pause();
    key = k;
    seek.max = data[k].frames.length - 1;
    idx = bounded(start, 0, +seek.max, 5);
    publicIndex = idx;
    publicKey = k;
    seek.value = idx;
    $("launchAI").href =
      "browser.html?model=" +
      ({ mdina: "ppe", crowd: "person" }[k] || "vehicle") +
      "&clip=" +
      k;
    $("desk").href =
      k === "crowd" ? "dispatch.html" : "dispatch.html?clip=" + k;
    clipState(false);
    v.onerror = () => {
      if (key !== k || local) return;
      stopDual();
      clipState(true);
    };
    v.src = "media/" + k + ".mp4";
    v.currentTime = idx / 5;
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
    savePosition();
  };
  $("play").onclick = () => {
    if (!v.paused) return v.pause();
    // From the last mark the clip starts over.
    if (v.duration - v.currentTime < 0.25) v.currentTime = 0;
    v.play().catch(() => state());
  };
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
    savePosition();
  };
  const moveDivider = () => $("view").style.setProperty("--divider", split.value + "%");
  moveDivider();
  split.oninput = () => {
    moveDivider();
    paint();
  };
  split.onchange = savePosition;
  $("strip").onclick = (e) => {
    const k = e.target.closest("button")?.dataset.key;
    if (k) {
      choose(k);
      savePosition();
      $("strip")
        .querySelector("[aria-pressed=true]")
        .focus({ preventScroll: true });
      window.showResult?.($("view"));
    }
  };
  addEventListener("visionlanguage", label);
  try {
    data = await fetch("outputs/home-compare.json").then((r) => r.json());
    const q = initial.get("clip");
    const requested = initial.get("plan");
    if ([...$("plan").options].some((x) => x.value === requested))
      $("plan").value = requested;
    const desired = Object.hasOwn(scenes, q) ? q : "mdina";
    const n = bounded(
      initial.get("frame"),
      0,
      data[desired].frames.length * 4 - 1,
      20,
    );
    choose(desired, Math.floor(n / 4));
  } catch {
    data = null;
    const help = document.createElement("div");
    help.setAttribute("role", "alert");
    help.id = "loadHelp";
    const text = document.createElement("p");
    const retry = document.createElement("button");
    const alt = document.createElement("a");
    retry.onclick = () => location.reload();
    alt.href = "catalog.html";
    const translateError = () => {
      text.textContent = t(
        "The replay data could not be loaded. Check your connection or open the sample library.",
        "사전 계산 결과를 읽지 못했습니다. 연결을 확인하거나 샘플 목록을 열어 보세요.",
        "事前解析の結果を読み込めません。接続を確認するか、サンプル一覧を開いてください。",
      );
      retry.textContent = t("Try again", "다시 시도", "再試行");
      alt.textContent = t("Browse samples →", "샘플 목록 →", "サンプル一覧 →");
    };
    translateError();
    addEventListener("visionlanguage", translateError);
    help.append(text, retry, alt);
    root.replaceChildren(help);
  } finally {
    root.hidden = false;
    const jump = location.hash.slice(1);
    if (jump === "researchNow" || jump === "trials") {
      const restore = () => {
        if (location.hash === "#" + jump) $(jump)?.scrollIntoView();
      };
      if (window.visionText || document.readyState === "complete") restore();
      else addEventListener("visionlanguage", restore, { once: true });
    }
  }
})();

(() => {
  if (document.documentElement.hasAttribute("data-vision-start")) return;
  const entry = document.querySelector("#fieldDesk strong");
  if (!entry) return;
  function label() {
    entry.textContent = {
      en: "Four scenes. Where do the two models disagree?",
      ko: "네 현장에서 두 모델이 다르게 본 순간 찾기",
      ja: "4つの現場で、2つのモデルの検出が分かれる瞬間を探す",
    }[document.documentElement.lang];
  }
  label();
  addEventListener("visionlanguage", label);
})();
