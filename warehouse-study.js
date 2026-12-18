(() => {
  "use strict";
  const H = WarehouseCore;
  const labels = {
    title: [
      "What changes across 16 views?",
      "카메라 16대에서 무엇이 달라졌을까요?",
      "16台のカメラで何が変わった？",
    ],
    lead: [
      "One synthetic warehouse, 60 times per camera, five seconds apart. The same worker can appear many times. These are counts of reference boxes.",
      "한 합성 창고에서 카메라마다 5초 간격으로 60번 비교했습니다. 같은 작업자가 여러 번 보일 수 있어 정답 상자 단위로 셉니다.",
      "同じ合成倉庫で、各カメラにつき5秒おきに60回比較しました。同じ作業員が何度も映るため、正解枠を単位に集計しています。",
    ],
    setting: ["Test condition", "실험 조건", "実験条件"],
    scope: ["Reference subset", "분석 범위", "集計範囲"],
    native: ["Original protocol", "기본 설정", "基本設定"],
    gray: ["Grayscale input", "흑백 입력", "グレースケール入力"],
    swap: [
      "Swap resize methods",
      "크기 변환 방식 교체",
      "リサイズ方法を入れ替える",
    ],
    exclusive: [
      "Exclude the last pixel",
      "상자 끝 픽셀 제외",
      "右端と下端の画素を除外",
    ],
    input: [
      "Box height is measured in the source image. A small box can also be a fragment behind a shelf.",
      "상자 높이는 원본 화면에서 잰 값입니다. 선반에 가려 일부만 보인 경우에도 상자가 작아집니다.",
      "高さは元画像の画素数です。棚の陰で一部しか見えない場合も枠は小さくなります。",
    ],
    cutoff: [
      "All scores ≥ {0}",
      "공통 점수 기준 {0} 이상",
      "全モデルでスコア {0} 以上",
    ],
    ranges: ["All heights", "모든 높이", "全サイズ"],
    rig: ["Viewpoint", "시점", "視点"],
    exportFloor: [
      "The YOLO26s export discards scores at or below 0.25 before this filter. Its 0.15 and 0.25 results therefore coincide.",
      "YOLO26s 파일은 점수 0.25 이하를 먼저 제거합니다. 그래서 0.15와 0.25 설정의 결과가 같습니다.",
      "YOLO26sのモデル内で0.25以下の候補が除かれるため、0.15と0.25の結果は同じです。",
    ],
    graphCut: [
      "Graph score > 0.25",
      "모델 내부 기준 > 0.25",
      "モデル内しきい値 > 0.25",
    ],
    all: ["All 16 views", "16개 시점 전체", "全16視点"],
    interior: ["Away from frame edges", "화면 경계 제외", "画面端に触れない枠"],
    camera: ["Camera {0}", "카메라 {0}", "カメラ {0}"],
    height: ["Height {0} px", "높이 {0}px", "高さ {0} px"],
    counts: ["{0} reference boxes", "정답 상자 {0}개", "正解枠 {0}個"],
    row: [
      "Select a model for the breakdown.",
      "모델을 누르면 세부 결과가 열립니다.",
      "モデルを選ぶと内訳を確認できます。",
    ],
    share: ["Match in both", "양쪽 일치율", "両方で一致した割合"],
    denominator: [
      "The percentage is the share of references matched in both renders.",
      "백분율은 전체 정답 상자 중 양쪽에서 일치한 비율입니다.",
      "割合の分母は正解枠の総数、分子は両方で一致した枠数です。",
    ],
    detail: ["Where the counts differ", "검출 차이", "検出数の違い"],
    delta: ["B − A · match rate", "B − A · 일치율 차이", "B − A · 一致率の差"],
    unmatched: [
      "Unmatched predictions A / B",
      "일치하지 않은 검출 A / B",
      "一致しなかった検出 A / B",
    ],
    small: [
      "A box with no match may still contain a person. Appearance, compression and color range all differ.",
      "일치하지 않은 상자에도 사람이 보일 수 있습니다. 두 장면은 외관과 압축, 색 범위가 모두 다릅니다.",
      "一致しなかった枠にも人物が映っている可能性があります。見た目だけでなく、圧縮や色の範囲も異なります。",
    ],
    cameraHead: [
      "Matched in both, by camera",
      "카메라별 양쪽 일치율",
      "視点ごとに両方で一致した割合",
    ],
    cameraHelp: [
      "Each camera covers the same five minutes. Select a cell to compare all four models at that viewpoint.",
      "모든 카메라가 같은 5분을 담았습니다. 칸을 누르면 해당 시점에서 네 모델을 비교할 수 있습니다.",
      "全カメラが同じ5分間を記録しています。セルを選ぶと、その視点で4モデルを比べられます。",
    ],
    same: [
      "When counts hide a change",
      "개수가 같아도 달라진 위치",
      "件数が同じでも位置は変わる",
    ],
    after: [
      "Follow-up question",
      "예시를 보고 추가한 분석",
      "事例を見て追加した分析",
    ],
    explain: [
      "Across all 16 views, {1} pairs tied in prediction count and in positive match count. The matched locations differed in {0} of those pairs.",
      "카메라 16대에서 검출 수가 같고 정답과 일치한 상자 수도 같은 쌍은 {1}개였습니다. 양쪽 모두 한 곳 이상 일치한 경우로 좁힌 수치입니다. 그중 {0}쌍에서 위치가 달랐습니다.",
      "全16視点で、検出数が同じで一致した枠の数も同じ組が{1}組ありました。両方で1個以上一致した場合に限ります。そのうち{0}組では一致した位置が異なりました。",
    ],
    pre: [
      "One change at a time. The default score floor is 0.35 for YOLO and 0.51 for RT-DETRv4-S. IoU starts at 0.50. Scores are model-specific.",
      "한 번에 한 조건만 바꿉니다. 기본 점수 기준은 YOLO 0.35, RT-DETRv4-S 0.51이며 기본 IoU는 0.50입니다. 모델마다 점수의 의미가 다릅니다.",
      "一度に変える条件は一つです。基本のスコアしきい値はYOLOが0.35、RT-DETRv4-Sが0.51で、IoUは0.50です。スコアの尺度はモデルごとに異なります。",
    ],
    convention: [
      "Coordinates ending in the same pixel have zero width or height under this convention. Those references drop out.",
      "끝 좌표를 제외하면 너비나 높이가 0이 되는 상자는 집계에서 빠집니다.",
      "右端と下端を含めないと幅や高さが0になる枠を集計から外します。",
    ],
    changeGeom: [
      "The three YOLO models stretch to 640 × 640 here. RT-DETRv4-S keeps the aspect ratio with padding.",
      "YOLO 세 모델은 640 × 640으로 늘리고 RT-DETRv4-S는 비율을 유지한 채 여백을 넣습니다.",
      "YOLOの3モデルは640 × 640に引き伸ばし、RT-DETRv4-Sは縦横比を保って余白を加えます。",
    ],
    full: ["Full results", "전체 결과", "全結果"],
    calculations: ["Recount all 960 pairs", "960쌍 다시 집계", "960組を再集計"],
    explainRun: [
      "Your browser reads saved boxes and recomputes the matches for all 44 settings. This step uses no model.",
      "저장된 상자를 브라우저에서 다시 대조합니다. 모델 실행 없이 44개 조합의 수치를 검산합니다.",
      "保存した枠をブラウザで照合し、44通りの結果を再計算します。モデルは実行しません。",
    ],
    verified: [
      "All 44 results agree, including the 16 camera breakdowns.",
      "카메라별 내역을 포함해 44개 결과가 모두 일치합니다.",
      "カメラ別の内訳を含め、44通りの結果がすべて一致しました。",
    ],
    error: [
      "Recount failed. Check the network or download the records to verify them locally.",
      "재집계에 실패했습니다. 인터넷 연결을 확인하거나 원자료를 내려받아 검산하세요.",
      "再集計に失敗しました。接続を確認するか、記録をダウンロードして検証してください。",
    ],
    show: ["See the example ↑", "첫 장면에서 보기 ↑", "冒頭の例を見る ↑"],
    matching: [
      "Recounting {0} / 44…",
      "{0} / 44 집계 중…",
      "再集計中 {0} / 44…",
    ],
    cut: ["Score ≥ {0}", "점수 {0} 이상", "スコア {0} 以上"],
    speed: [
      "Time per image · CPU",
      "이미지당 시간 · CPU",
      "画像1枚の処理時間 · CPU",
    ],
    notes: [
      "First repeat, median / 95th percentile. Includes input preparation and box decoding. Timing is for this machine only.",
      "첫 측정의 중앙값과 95백분위수입니다. 입력 준비와 상자 변환이 포함되며 이 장비에서 측정한 시간입니다.",
      "初回測定の中央値と95パーセンタイルです。入力の準備と出力の変換を含みます。測定した機器での値です。",
    ],
  };
  const t = (key, ...args) => {
    const i = { en: 0, ko: 1, ja: 2 }[document.documentElement.lang] ?? 0;
    return labels[key]
      ? labels[key][i].replace(/\{(\d+)\}/g, (_, n) => String(args[n]))
      : WarehouseText(key, ...args);
  };
  function item(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  const labelCam = (c) => "C" + String(c).padStart(2, "0");
  const n = (v) => v.toLocaleString(document.documentElement.lang);
  const pct = (x, total) =>
    !total
      ? "—"
      : x > 0 && x * 1000 < total
        ? "<0.1%"
        : x < total && (total - x) * 1000 < total
          ? ">99.9%"
          : ((100 * x) / total).toFixed(1) + "%";
  const num = (b) => b[0] + b[1] + b[2] + b[3];
  function bar(s) {
    const chart = item("span", "ws-bar");
    chart.setAttribute("aria-hidden", "true");
    s.slice(0, 4).forEach((x, i) => {
      if (!x) return;
      const piece = item("span");
      piece.style.width = (x * 100) / num(s) + "%";
      piece.dataset.part = i;
      chart.append(piece);
    });
    return chart;
  }
  function opt(parent, rows, key) {
    parent.replaceChildren(...rows.map(([value, tx]) => new Option(tx, value)));
    parent.value = key;
  }
  const get = (id) => document.getElementById("ws" + id);
  const container = () => document.getElementById("whStudy");
  window.mountWarehouseStudy = (report, updateLink) => {
    const params = new URL(location.href).searchParams,
      scopeKeys = ["all", "low", "mid", "high", "interior"],
      points = ["all", ...H.cameras.map(labelCam)];
    let scope = scopeKeys.includes(params.get("group"))
      ? params.get("group")
      : "all";
    let camera = points.includes(params.get("viewpoint"))
      ? params.get("viewpoint")
      : "all";
    let choice = Object.keys(report.summary).includes(params.get("test"))
      ? params.get("test")
      : "native";
    let model = Math.max(0, H.keys.indexOf(params.get("chart")));
    let status = "",
      counter = 0,
      worker = null;
    const main = container();
    main.innerHTML = `
    <div class="wh-flex ws-top"><h2 id="wsTitle"></h2><span id="wsSaved" class="wh-chip"></span></div>
    <p id="wsLead"></p>
    <div class="ws-wrap">
      <div class="wh-pane ws-plot">
        <div class="ws-controls">
          <label><span id="wsSetting"></span><select id="wsTest"></select></label>
          <label><span id="wsScope"></span><select id="wsGroup"></select></label>
          <label><span id="wsRig"></span><select id="wsPoint"></select></label>
        </div>
        <div id="wsTags" class="wh-flex"></div>
        <div class="wh-flex ws-caption"><b id="wsCount"></b><span id="wsShare"></span></div>
        <div id="wsLines"></div>
        <p id="wsExplain"></p><p id="wsCondition"></p>
      </div>
      <div class="wh-pane ws-detail">
       <h3 id="wsName"></h3>
       <div id="wsBreakdown"></div>
       <div id="wsAB"></div>
       <p id="wsCaution"></p>
      </div>
    </div>
    <div class="wh-pane ws-grid">
      <div class="wh-flex"><h3 id="wsHeatTitle"></h3><button id="wsAll"></button></div>
      <p id="wsHeatText"></p>
      <div id="wsCells"></div>
    </div>
    <div class="ws-wrap ws-last">
      <div class="wh-pane ws-extra">
       <div class="wh-flex ws-top"><h3 id="wsSame"></h3><span class="wh-chip" id="wsAfter"></span></div>
       <div id="wsEqual"></div>
       <p id="wsEqualNote"></p>
       <a id="wsJump"></a>
      </div>
      <div class="wh-pane ws-extra">
       <h3 id="wsMeasure"></h3>
       <p id="wsRecalc"></p>
       <button id="wsVerify"></button>
       <p id="wsStatus" role="status"></p>
       <a id="wsJSON" href="outputs/warehouse-study.json" download="warehouse-study.json"></a>
      </div>
    </div>
    <p id="wsDefaults"></p>`;
    function store() {
      updateLink({
        test: choice,
        group: scope,
        viewpoint: camera,
        chart: H.keys[model],
      });
    }
    function caption(id, key, ...args) {
      get(id).textContent = t(key, ...args);
    }
    function condition(key) {
      const cfg = report.filters[key];
      if (cfg.iou) return "IoU ≥ " + (cfg.iou / 100).toFixed(2);
      if (cfg.score) return t("cutoff", (cfg.score / 1e6).toFixed(2));
      return t(key);
    }
    function slice(row, point = camera) {
      const j = scopeKeys.indexOf(scope),
        where = points.indexOf(point) - 1;
      if (where >= 0)
        return j > 0 ? row.subsets[where][j - 1] : row.cameras[where];
      if (j === 0 || j === 4) return row[scope];
      return row.bands[j - 1];
    }

    function chart() {
      const current = report.summary[choice],
        row = current[model],
        s = slice(row),
        total = num(s),
        name = report.models[model].name,
        rule = report.filters[choice],
        score = (
          rule.score ? rule.score / 1e6 : report.models[model].score
        ).toFixed(2);
      get("Count").textContent =
        (camera === "all" ? "" : camera + " · ") + t("counts", n(total));
      get("Lines").replaceChildren(
        ...current.map((v, j) => {
          const values = slice(v);
          const button = item("button", "ws-line");
          const part = item("span", "ws-inline");
          part.append(
            item("b", null, report.models[j].name),
            item("span", null, n(values[0]) + " / " + n(num(values))),
            item("b", null, pct(values[0], num(values))),
          );
          button.append(part, bar(values));
          button.setAttribute("aria-pressed", String(j === model));
          button.setAttribute(
            "aria-label",
            report.models[j].name +
              " · " +
              t("share") +
              " " +
              pct(values[0], num(values)),
          );
          button.onclick = () => {
            model = j;
            store();
            chart();
            get("Lines").children[j].focus({ preventScroll: true });
          };
          return button;
        }),
      );
      get("Name").textContent =
        name +
        " · " +
        (model === 2 && rule.score <= 250000
          ? t("graphCut")
          : t("cut", score)) +
        " · IoU ≥ " +
        ((rule.iou || 50) / 100).toFixed(2);
      get("Breakdown").replaceChildren(
        ...s.slice(0, 4).map((value, i) => {
          const line = item("div", "ws-stat");
          line.dataset.state = i;
          line.append(
            item("span", null, t("state" + i)),
            item("b", null, n(value)),
            item("span", null, pct(value, total)),
          );
          return line;
        }),
      );
      const ma = s[0] + s[1],
        mb = s[0] + s[2];
      const pctDelta = total
        ? (mb > ma ? "+" : "") +
          ((100 * (mb - ma)) / total).toFixed(
            mb !== ma && Math.abs(mb - ma) * 1000 < total ? 2 : 1,
          ) +
          " pp"
        : "—";
      const dual = [
        ["A", n(ma) + " / " + n(total) + " · " + pct(ma, total)],
        ["B", n(mb) + " / " + n(total) + " · " + pct(mb, total)],
        [t("delta"), pctDelta],
      ];
      if (s.length === 6)
        dual.push([t("unmatched"), n(s[4] - ma) + " / " + n(s[5] - mb)]);
      get("AB").replaceChildren(
        ...dual.map(([label, num]) => {
          const d = item("div", "ws-pair");
          d.append(item("span", null, label), item("b", null, num));
          return d;
        }),
      );
      get("HeatTitle").textContent =
        t("cameraHead") +
        " · " +
        name +
        " · " +
        condition(choice) +
        " · " +
        get("Group").selectedOptions[0].textContent;
      get("Cells").replaceChildren(
        ...row.cameras.map((_, i) => {
          const values = slice(row, labelCam(H.cameras[i]));
          const which = labelCam(H.cameras[i]);
          const button = item("button", "ws-cell");
          const cap = pct(values[0], num(values));
          button.setAttribute("aria-pressed", String(which === camera));
          button.append(
            item("span", null, which),
            item("b", null, cap),
            bar(values),
            item("span", null, n(values[0]) + " / " + n(num(values))),
          );
          button.onclick = () => {
            camera = camera === which ? "all" : which;
            get("Point").value = camera;
            store();
            chart();
            get("Cells").children[i].focus({ preventScroll: true });
            if (innerWidth <= 815)
              get("Group")
                .closest(".ws-plot")
                .scrollIntoView({ block: "start" });
          };
          return button;
        }),
      );
      const tie = row.equal;
      get("Equal").textContent =
        name +
        " · " +
        condition(choice) +
        " · " +
        n(tie.changed) +
        " / " +
        n(tie.positive);
      caption("EqualNote", "explain", n(tie.changed), n(tie.positive));
      const [med, hi] = report.timing[0][(rule.setting || 0) * 4 + model];
      get("Measure").textContent =
        name +
        " · " +
        t("speed") +
        " · " +
        med.toFixed(1) +
        " / " +
        hi.toFixed(1) +
        " ms";
      get("Recalc").textContent = t("notes") + " " + t("explainRun");
      get("Jump").href =
        "warehouse.html?lang=" +
        document.documentElement.lang +
        "&cam=16&frame=225&model=vehicle&box=2";
      get("Condition").textContent = t(
        rule.score <= 250000
          ? "exportFloor"
          : choice === "exclusive"
            ? "convention"
            : choice === "swap"
              ? "changeGeom"
              : "input",
      );
      get("Explain").textContent = t("denominator") + " " + t("row");
      get("All").disabled = camera === "all";
    }
    function updateStatus() {
      get("Status").textContent = status ? t(status, counter) : "";
      get("Verify").disabled = !!worker;
    }
    function render() {
      for (const [id, key] of Object.entries({
        Title: "title",
        Saved: "saved",
        Lead: "lead",
        Setting: "setting",
        Scope: "scope",
        Rig: "rig",
        Share: "share",
        Caution: "small",
        HeatText: "cameraHelp",
        All: "all",
        Same: "same",
        After: "after",
        Verify: "calculations",
        Jump: "show",
        Defaults: "pre",
      }))
        caption(id, key);
      get("JSON").textContent = t("full") + " · JSON ↓";
      opt(
        get("Test"),
        Object.keys(report.filters).map((k) => [k, condition(k)]),
        choice,
      );
      const labels = [
        t("ranges"),
        t("height", "1–47"),
        t("height", "48–95"),
        t("height", "96+"),
        t("interior"),
      ];
      opt(
        get("Point"),
        points.map((p) => [p, p === "all" ? t("all") : p]),
        camera,
      );
      opt(
        get("Group"),
        scopeKeys.map((k, i) => [k, labels[i]]),
        scope,
      );
      get("Tags").replaceChildren(
        ...[0, 1, 2, 3].map((i) => {
          const tag = item("span", null, t("state" + i));
          tag.dataset.state = i;
          return tag;
        }),
      );
      chart();
      updateStatus();
    }
    get("All").onclick = () => {
      camera = "all";
      get("Point").value = camera;
      store();
      chart();
    };
    get("Point").onchange = (e) => {
      camera = e.target.value;
      store();
      chart();
    };
    get("Group").onchange = (e) => {
      scope = e.target.value;
      store();
      chart();
    };
    get("Test").onchange = (e) => {
      choice = e.target.value;
      store();
      chart();
    };
    function finish(outcome) {
      if (worker) {
        worker.terminate();
        worker = null;
      }
      status = outcome;
      updateStatus();
    }
    get("Verify").onclick = () => {
      if (worker) return;
      try {
        const pending = (worker = new Worker("warehouse-rescore.js"));
        status = "matching";
        counter = 0;
        updateStatus();
        const timer = setTimeout(() => {
          if (worker === pending) finish("error");
        }, 90000);
        worker.onmessage = (e) => {
          if (pending !== worker) return;
          if (e.data.n) {
            counter = e.data.n;
            updateStatus();
            return;
          }
          clearTimeout(timer);
          finish(e.data.ok ? "verified" : "error");
        };
        worker.onerror = (e) => {
          e.preventDefault();
          clearTimeout(timer);
          if (pending === worker) finish("error");
        };
        worker.postMessage({
          digest: report.recordsSha256,
          summary: report.summary,
          filters: report.filters,
        });
      } catch {
        finish("error");
      }
    };
    addEventListener("visionlanguage", render);
    store();
    addEventListener("pagehide", () => {
      if (worker) finish("");
    });
    render();
  };
})();
