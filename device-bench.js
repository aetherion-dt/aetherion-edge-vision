// A repeatable single-stream latency probe. Public images only, no camera or device IDs.
function mountProbe(parent) {
  const host = document.createElement("section");
  host.className = "card2 pad";
  host.setAttribute("translate", "no");
  parent.firstElementChild.after(host);
  const t = (en, ko, ja) => ({ ko, ja })[document.documentElement.lang] || en;
  host.innerHTML =
    '<div class="flex"><h2></h2><button id="benchRun" class="primary"></button><button id="benchSave" disabled>JSON ↓</button></div><p id="benchHelp"></p><progress id="benchProgress" value="0" max="24" style="accent-color:#0fa98e;width:100%"></progress><p role="status" id="benchStatus"></p><div style="overflow:auto"><table id="benchOutput"></table></div><details><summary id="offlineLabel"></summary><p id="offlineHelp"></p><pre style="white-space:pre-wrap">python3 offline.py prepare\npython3 offline.py check\npython3 offline.py serve</pre></details>';
  const el = (id) => host.querySelector("#" + id);
  const models = [
    ["newperson", "YOLO26n"],
    ["scalePerson", "YOLO26s"],
  ];
  let rows = [],
    active = null,
    state = "idle";
  function render() {
    host.querySelector("h2").textContent = t(
      "Test this device",
      "이 기기에서 속도 측정",
      "この端末で速度を測定",
    );
    el("benchRun").textContent = active
      ? t("Cancel", "취소", "キャンセル")
      : t("Run benchmark", "측정 시작", "測定開始");
    el("benchSave").disabled = !!active || rows.length !== 2;
    el("benchHelp").textContent = t(
      "WASM · 3 public images · about 48 MB of weights. One warm-up per model, then 12 sequential measurements including image transfer. Camera access is not needed.",
      "WASM · 공개 이미지 3장 · 가중치 약 48 MB입니다. 모델별로 한 번 예열하고 이미지 전달을 포함해 12회씩 순차 측정합니다. 카메라를 사용하지 않습니다.",
      "WASM、公開画像3枚、重み約48 MB。モデルごとに1回準備運転を行い、画像転送を含む処理時間を順に12回ずつ測定します。カメラは使用しません。",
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
    el("benchOutput").innerHTML = rows.length
      ? "<tr><th>ONNX · WASM</th><th>P50</th><th>P95</th></tr>" +
        rows
          .map(
            (r) =>
              `<tr><td>${r.model}</td><td>${r.p50} ms</td><td>${r.p95} ms</td></tr>`,
          )
          .join("")
      : "";
  }
  function stop(status) {
    const r = active;
    active = null;
    if (r) {
      clearTimeout(r.timer);
      r.worker?.terminate();
      r.images.forEach((b) => b.close());
    }
    state = status;
    render();
  }
  async function start() {
    const r = (active = { images: [], i: 0, n: -1, times: [] });
    rows = [];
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
              r.times.push(Math.round((performance.now() - r.start) * 10) / 10);
              el("benchProgress").value++;
            }
            r.n++;
            if (r.n === 12) {
              const sorted = [...r.times].sort((a, b) => a - b);
              rows.push({
                model: models[r.i][1],
                ms: r.times,
                p50: sorted[5],
                p95: sorted[11],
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
