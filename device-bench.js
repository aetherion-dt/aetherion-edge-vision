// A repeatable single-stream latency probe. Public images only, no camera or device IDs.
function summarizeProbe(ms) {
  if (
    !Array.isArray(ms) ||
    ![12, 120].includes(ms.length) ||
    !Array.from(ms).every((v) => Number.isFinite(v) && v >= 0 && v < 90000)
  )
    throw new RangeError("Invalid latency sample");
  const sorted = [...ms].sort((a, b) => a - b);
  const n = sorted.length;
  const tail = sorted.slice(Math.ceil(n * 0.95));
  return {
    n,
    p50: sorted[Math.ceil(n * 0.5) - 1],
    p95: sorted[Math.ceil(n * 0.95) - 1],
    max: sorted[n - 1],
    tailCount: tail.length,
    tailMean: tail.length
      ? Math.round((tail.reduce((a, b) => a + b, 0) * 10) / tail.length) / 10
      : null,
  };
}
function mountProbe(parent) {
  const host = document.createElement("section");
  host.className = "card2 pad deviceProbe";
  host.setAttribute("translate", "no");
  parent.firstElementChild.after(host);
  const t = (en, ko, ja) => ({ ko, ja })[document.documentElement.lang] || en;
  host.innerHTML =
    '<div class="flex"><h2></h2><button id="benchRun" class="primary"></button><button id="benchSave" disabled>JSON ↓</button></div><label><input id="benchLong" type="checkbox" style="min-height:24px;vertical-align:middle"> <span id="benchMode"></span></label><p id="benchHelp"></p><div id="benchCount"></div><progress id="benchProgress" value="0" max="24" style="accent-color:#0fa98e;width:100%"></progress><p role="status" id="benchStatus"></p><div style="overflow:auto"><table id="benchOutput"></table></div><p id="benchTail"></p><details><summary id="offlineLabel"></summary><p id="offlineHelp"></p><pre style="white-space:pre-wrap">python3 offline.py prepare\npython3 offline.py check\npython3 offline.py serve</pre></details>';
  const el = (id) => host.querySelector("#" + id);
  const models = [
    ["newperson", "YOLO26n"],
    ["scalePerson", "YOLO26s"],
  ];
  let rows = [],
    active = null,
    state = "idle";
  function updateProgress() {
    const progress = el("benchProgress");
    const label = active ? models[active.i][1] + " · " : "";
    el("benchCount").textContent =
      state === "idle" ? "" : label + progress.value + " / " + progress.max;
  }
  function render() {
    updateProgress();
    host.querySelector("h2").textContent = t(
      "Test this device",
      "이 기기에서 속도 측정",
      "この端末で速度を測定",
    );
    el("benchRun").textContent = active
      ? t("Cancel", "취소", "キャンセル")
      : t("Run benchmark", "측정 시작", "測定開始");
    el("benchSave").disabled = !!active || rows.length !== 2;
    const extended = el("benchLong").checked;
    el("benchLong").disabled = !!active;
    el("benchMode").textContent = t(
      "Extended · 120 runs per model",
      "확장 측정 · 모델당 120회",
      "詳細測定・各モデル120回",
    );
    el("benchHelp").textContent =
      t(
        "WASM · 3 public images · about 48 MB. One warm-up per model. Includes image transfer. No camera. ",
        "WASM · 공개 이미지 3장 · 약 48 MB. 모델별 1회 예열 후 이미지 전달을 포함해 측정합니다. 카메라는 사용하지 않습니다. ",
        "WASM・公開画像3枚・約48 MB。各モデルで予備実行1回の後、画像転送を含めて測定します。カメラは使用しません。 ",
      ) +
      (extended
        ? t(
            "P95 is observation 114 in sorted order. The slowest 5% mean uses ranks 115–120.",
            "오름차순 114번째가 P95입니다. 가장 느린 5%의 평균은 115~120번째 6회로 계산합니다.",
            "昇順の114番目がP95です。遅い方の5%の平均は115〜120番目の6回から求めます。",
          )
        : t(
            "12 runs per model. Too few for the slowest 5% mean. Nearest-rank P95 equals the maximum.",
            "모델당 12회로는 가장 느린 5%의 평균을 계산할 표본이 부족합니다. 순위 방식의 P95는 최댓값과 같습니다.",
            "各モデル12回では遅い方の5%の平均を求めるには標本不足です。順位法のP95は最大値と一致します。",
          ));
    el("benchProgress").setAttribute(
      "aria-label",
      t("Measured runs", "측정 횟수", "測定回数"),
    );
    el("offlineLabel").textContent = t(
      "Prepare for offline use",
      "오프라인 실행 준비",
      "オフライン実行の準備",
    );
    el("offlineHelp").textContent = t(
      "In a local checkout, run prepare while online. The pair profile requires 93 MB and serves this benchmark and the home comparisons. Add --profile all to every command for all models (419 MB).",
      "저장소를 내려받은 폴더에서 인터넷에 연결된 상태로 prepare를 실행하세요. 기본 구성은 93 MB로, 이 측정과 첫 화면의 모델 비교를 지원합니다. 전체 모델은 각 명령에 --profile all을 붙이세요(419 MB).",
      "リポジトリのフォルダーで、接続中にprepareを実行します。標準構成は93 MBで、この測定とホームの比較に対応します。全モデルを使う場合は各コマンドに --profile all を追加してください（419 MB）。",
    );
    el("benchStatus").textContent = {
      idle: "",
      running: t("Running locally…", "기기에서 측정 중…", "端末上で測定中…"),
      done: t(
        "Complete · single stream",
        "측정 완료 · 단일 스트림",
        "測定完了・単一ストリーム",
      ),
      failed: t(
        "Could not finish. Check connectivity or your offline profile.",
        "측정 실패 · 네트워크나 오프라인 구성을 확인하세요.",
        "測定できませんでした。接続またはオフライン構成をご確認ください。",
      ),
      cancelled: t("Cancelled", "취소됨", "キャンセル済み"),
    }[state];
    // A shared zero baseline keeps both model rows comparable.
    const maxMS = Math.max(1, ...rows.map((row) => row.p95));
    const cell = (ms) =>
      `<td class="duration" style="--share:${(100 * ms) / maxMS}%">${ms} ms</td>`;
    el("benchOutput").innerHTML = rows.length
      ? "<caption>" +
        t(
          "Time in ms · shared scale, shorter is faster",
          "처리 시간(ms) · 같은 눈금에서 짧을수록 빠름",
          "処理時間（ms）・同じ目盛りで短いほど高速",
        ) +
        "</caption><tr><th>WASM</th><th>n</th><th>P50</th><th>" +
        (extended ? "P95" : "Max") +
        "</th></tr>" +
        rows
          .map(
            (r) =>
              `<tr><td>${r.model}</td><td>${r.n}</td>${cell(r.p50)}${cell(r.p95)}</tr>`,
          )
          .join("")
      : "";
    el("benchTail").textContent =
      extended && rows.length
        ? t(
            "Slowest 5% mean (6 runs)",
            "가장 느린 5% 평균 (6회)",
            "遅い方の5%の平均（6回）",
          ) +
          " · " +
          rows.map((r) => r.model + " " + r.tailMean + " ms").join(" / ")
        : "";
  }
  el("benchLong").onchange = () => {
    rows = [];
    state = "idle";
    el("benchProgress").value = 0;
    el("benchProgress").max = el("benchLong").checked ? 240 : 24;
    render();
  };
  function stop(status) {
    const r = active;
    active = null;
    if (r) {
      clearTimeout(r.timer);
      r.worker?.terminate();
      r.images.forEach((b) => b.close());
    }
    if (status !== "done") rows = [];
    state = status;
    render();
  }
  async function start() {
    const r = (active = {
      limit: el("benchLong").checked ? 120 : 12,
      images: [],
      i: 0,
      n: -1,
      times: [],
    });
    rows = [];
    el("benchProgress").max = r.limit * models.length;
    el("benchProgress").value = 0;
    state = "running";
    render();
    function fail() {
      if (active === r) stop("failed");
    }
    function timeout() {
      clearTimeout(r.timer);
      r.timer = setTimeout(fail, 90000);
    }
    async function next() {
      if (active !== r) return;
      try {
        timeout();
        if (r.n === -1) {
          r.worker?.terminate();
          const w = (r.worker = new Worker("dispatch-worker.js"));
          w.onerror = fail;
          w.onmessage = ({ data }) => {
            if (active !== r || w !== r.worker) return;
            if (data.error) {
              fail();
              return;
            }
            if (r.n >= 0) {
              const elapsed =
                Math.round((performance.now() - r.start) * 10) / 10;
              if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= 90000)
                return fail();
              r.times.push(elapsed);
              el("benchProgress").value++;
              updateProgress();
            }
            r.n++;
            if (r.n === r.limit) {
              rows.push({
                model: models[r.i][1],
                ms: r.times,
                ...summarizeProbe(r.times),
              });
              r.i++;
              r.n = -1;
              r.times = [];
              if (r.i === models.length) {
                stop("done");
                return;
              }
              render();
            }
            next();
          };
        }
        r.start = performance.now();
        const frame = await createImageBitmap(r.images[Math.max(0, r.n) % 3]);
        if (active !== r) {
          frame.close();
          return;
        }
        r.worker.postMessage({ key: models[r.i][0], frame, paired: "scale" }, [
          frame,
        ]);
      } catch {
        fail();
      }
    }
    try {
      timeout();
      for (const file of ["mdina", "crowd", "tipper"]) {
        const img = await createImageBitmap(
          await (await fetch("media/" + file + ".jpg")).blob(),
          { resizeWidth: 960, resizeHeight: 540 },
        );
        if (active !== r) {
          img.close();
          return;
        }
        r.images.push(img);
      }
      next();
    } catch {
      fail();
    }
  }
  el("benchRun").onclick = () => (active ? stop("cancelled") : start());
  el("benchSave").onclick = () => {
    const a = document.createElement("a");
    a.download = "device-benchmark.json";
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { backend: "WASM", input: [960, 540], warmup: 1, rows },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  addEventListener("pagehide", () => {
    if (active) stop("cancelled");
  });
  addEventListener("visionlanguage", render);
  render();
}
