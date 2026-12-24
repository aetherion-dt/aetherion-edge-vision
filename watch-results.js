(() => {
  const $ = (key) => document.getElementById(key),
    t = (en, ko, ja) => ({ ko, ja })[document.documentElement.lang] || en;
  const elem = (name, text, style) => {
    const e = document.createElement(name);
    if (text != null) e.textContent = text;
    if (style) e.className = style;
    return e;
  };
  let sample,
    study,
    local,
    selected = 0,
    tail = false;
  function valid(d) {
    return (
      d?.backend === "WASM" &&
      d.warmup === 1 &&
      JSON.stringify(d.input) === "[960,540]" &&
      Array.isArray(d.rows) &&
      d.rows.length === 2 &&
      d.rows.every((r, i) => {
        if (
          r?.model !== ["YOLO26n", "YOLO26s"][i] ||
          !Array.isArray(r.ms) ||
          ![12, 120].includes(r.ms.length) ||
          r.ms.length !== d.rows[0].ms.length ||
          !r.ms.every((v) => Number.isFinite(v) && v >= 0 && v < 90000)
        )
          return false;
        const timings = r.ms.slice().sort((x, y) => x - y);
        return (
          r.p50 === timings[timings.length / 2 - 1] &&
          r.p95 === timings[Math.ceil(timings.length * 0.95) - 1]
        );
      })
    );
  }
  function bar(text, value, max, caption, m) {
    const row = elem("div", null, "bar"),
      rail = elem("div"),
      fill = elem("i");
    fill.style.width = (100 * value) / max + "%";
    fill.style.background = ["var(--a)", "var(--b)", "var(--soft)"][m];
    rail.append(fill);
    row.append(elem("span", text), elem("b", caption), rail);
    return row;
  }
  function render() {
    if (!study || !sample) return;
    const lang = document.documentElement.lang;
    const results = $("results"),
      panel = (key, small, title) => {
        const card = elem("details"),
          head = elem("summary"),
          body = elem("div");
        // Links from the guides open the device comparison they talk about.
        card.open =
          $(key)?.open ?? (key === "device" && location.hash === "#results");
        card.id = key;
        head.append(elem("h3", title));
        body.append(elem("small", small));
        card.append(head, body);
        return [card, body];
      };
    const [chartCard, chart] = panel(
      "labels",
      "MEVA · IoU ≥ 0.50",
      t("Which boxes matched?", "표기와 일치한 상자", "ラベルと一致した枠"),
    );
    const [hardwareCard, hardware] = panel(
      "device",
      "ONNX · WASM",
      t("Compare your device", "내 기기와 비교", "手元の端末と比較"),
    );
    const link = (text, path) => {
      const a = elem("a", text + " ↗");
      a.href = path;
      return a;
    };
    // The same names and colors as the four clips and two models above.
    for (const [name, scene] of [
      ["G424", t("Parking lot", "주차장", "駐車場")],
      ["G423", t("Hallway", "복도", "廊下")],
      ["G340", t("Far lot", "주차장 원경", "遠い駐車場")],
    ]) {
      const item = study.cases[name],
        total = item.labels.reduce((a, b) => a + b);
      const group = elem("div", null, "barGroup");
      group.append(
        elem("h4", scene + " · " + name),
      );
      item.matched.forEach((a, i) => {
        const n = a.reduce((a, b) => a + b);
        group.append(bar(study.models[i], n, total, n + " / " + total, i));
      });
      chart.append(group);
    }
    chart.append(
      elem(
        "p",
        t(
          "Only annotated boxes enter the denominator. The same person can appear in many frames. See the correction for duplicate labels.",
          "표기된 상자만 분모에 포함합니다. 한 사람이 여러 번 집계될 수 있습니다. 연구 기록에서 중복 표기 정정 내용을 확인하세요.",
          "分母はラベル付きの枠のみで、同じ人を複数回含みます。ラベル重複の訂正は研究記録をご覧ください。",
        ),
      ),
      link(
        t("Methods and data", "실험 방법과 데이터", "手法とデータ"),
        "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/watch" +
          (lang === "en" ? "" : "." + lang) +
          ".md",
      ),
    );
    const names2 = Object.keys(sample.runs),
      switches = elem("div", null, "controls"),
      body = elem("div", null, "deviceBars");
    function update() {
      const a = sample.runs[names2[selected]];
      const extended = local?.n === 120;
      const visible = extended ? [null, local] : [a, local];
      const key = tail ? "p95" : "p50",
        max = Math.max(
          1,
          ...visible.filter(Boolean).flatMap((r) => r.rows.map((x) => x[key])),
        );
      body.replaceChildren();
      for (const [ix, r] of visible.entries()) {
        if (!r) continue;
        body.append(
          elem(
            "strong",
            ix
              ? t("Your JSON", "내 측정 파일", "読み込んだ結果")
              : "Apple M4 Pro · " + names2[selected],
          ),
        );
        r.rows.forEach(({ model, ...row }) =>
          body.append(bar(model, row[key], max, row[key] + " ms", 2)),
        );
      }
      body.append(
        elem(
          "p",
          extended
            ? t(
                "n = 120 · Local only. The 12-run reference is hidden.",
                "120회 측정 · 표본 수가 다른 12회 기준값은 숨겼습니다.",
                "120回の測定結果のみ表示。標本数が異なる12回の参考値は非表示です。",
              )
            : t(
                "n = 12 · P95 is the maximum. Too few samples to resolve the slowest 5%.",
                "12회 측정 · P95는 최댓값입니다. 가장 느린 5%를 구분하기에는 표본이 부족합니다.",
                "12回の測定ではP95は最大値です。遅い方の5%を区別するには標本不足です。",
              ),
        ),
      );
      [...switches.children]
        .slice(0, 2)
        .forEach((b) => (b.disabled = extended));
      [...switches.children].forEach((b, i) =>
        b.setAttribute(
          "aria-pressed",
          i < 2 ? selected === i : Number(tail) === i - 2,
        ),
      );
    }
    for (const [i, n] of ["Chrome", "WebKit", "P50", "P95"].entries()) {
      const b = elem("button", n);
      b.onclick = () => {
        if (i < 2) selected = i;
        else tail = i === 3;
        update();
      };
      switches.append(b);
    }
    const file = elem("input");
    file.type = "file";
    file.accept = ".json,application/json";
    file.hidden = true;
    const load = elem(
        "button",
        t("Open local JSON", "내 JSON 열기", "JSON を開く"),
      ),
      message = elem("p");
    message.setAttribute("role", "status");
    load.onclick = () => file.click();
    const clear = elem("button", t("Clear", "비우기", "クリア"));
    clear.hidden = !local;
    clear.onclick = () => {
      local = null;
      clear.hidden = true;
      message.textContent = "";
      update();
    };
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      file.value = "";
      try {
        if (f.size > 65536) throw Error();
        const d = JSON.parse(await f.text());
        if (!valid(d)) throw Error();
        local = {
          n: d.rows[0].ms.length,
          rows: d.rows.map(({ model, p50, p95 }) => ({ model, p50, p95 })),
        };
        message.textContent = t(
          "Processed in this tab",
          "이 탭에서 처리했습니다",
          "このタブで処理しました",
        );
      } catch {
        local = null;
        message.textContent = t(
          "Select the original device-benchmark.json export.",
          "기기 측정에서 저장한 원본 device-benchmark.json을 선택하세요.",
          "端末測定で保存した元の device-benchmark.json を選択してください。",
        );
      }
      clear.hidden = !local;
      update();
    };
    const controls = elem("div", null, "controls");
    controls.append(load, clear, file);
    const run = link(
      t("Run on your device", "내 기기에서 측정", "端末で測定"),
      "devices.html?lang=" + lang,
    );
    run.target = "_blank";
    run.rel = "noopener";
    const half = (...kids) => {
      const side = elem("div", null, "half");
      side.append(...kids);
      return side;
    };
    hardware.append(
      half(switches, body),
      half(
      elem(
        "p",
        t(
          "Reference runs use one warm-up and 12 samples per model, including image transfer. These smaller models use a separate test. Open the benchmark in a new tab, save JSON, then compare here. Files stay in this tab.",
          "기준값은 모델별 1회 예열 뒤 이미지 전달을 포함해 12번 측정했습니다. 새 탭에서 측정하고 JSON을 저장해 여기서 비교하세요. 파일은 이 탭에서만 처리합니다.",
          "参考値は各モデルで予備実行1回の後に画像転送を含め12回測定しました。新しいタブで測定して JSON を保存し、ここで比較できます。ファイルはこのタブ内で処理します。",
        ),
      ),
      run,
      controls,
      message,
      link("Apple M4 Pro · JSON", "outputs/watch-device.json"),
      ),
    );
    update();
    results.replaceChildren(chartCard, hardwareCard);
  }
  // Keep a deep link in view when fonts or the pose module load late in WebKit.
  // Release immediately on user input, including keyboard navigation.
  if (location.hash === "#results") {
    const observer = new ResizeObserver(() => {
      if (location.hash !== "#results") return release();
      if ($("results").childElementCount) $("results").scrollIntoView();
    });
    const events = ["wheel", "pointerdown", "touchstart", "keydown"];
    function release() {
      observer.disconnect();
      for (const e of events) window.removeEventListener(e, release);
    }
    for (const e of events)
      window.addEventListener(e, release, { passive: true });
    observer.observe(document.querySelector("main"));
    setTimeout(release, 12000);
  }
  Promise.all(
    ["outputs/watch-device.json", "outputs/watch.json"].map(async (p) =>
      (await fetch(p)).json(),
    ),
  )
    .then(([d, s]) => {
      if (!Object.values(d.runs).every(valid)) throw Error();
      sample = d;
      study = s;
      render();
    })
    .catch(() => {
      $("results").textContent = t(
        "Reload to view measurements.",
        "측정값을 보려면 새로고침해 주세요.",
        "再読み込みすると測定値を表示できます。",
      );
    });
  addEventListener("visionlanguage", render);
})();
