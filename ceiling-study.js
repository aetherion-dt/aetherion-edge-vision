// Only aggregate counts from the registered warehouse test are read here.
"use strict";
Object.assign(window.CeilingWords, {
  missingBefore: [
    "Before any assignment, {lost} of {n} labels had no candidate of the right class with IoU ≥ 0.50. A different region cannot recover those labels.",
    "연결 전부터 정답 {n}개 중 {lost}개에는 분류가 같고 겹침률이 0.50 이상인 후보가 없었습니다. 영역만 바꿔서는 이 정답을 찾을 수 없습니다.",
    "対応付けの前から、正解{n}件のうち{lost}件には同じ分類でIoUが0.50以上の候補がありませんでした。領域を変えるだけでは拾えない正解です。",
  ],
  missingCrop: [
    "Before assignment, {a} labels in A and {b} in B lacked a candidate of the right class with IoU ≥ 0.50.",
    "사람과 연결하기 전부터 분류와 겹침률 기준을 만족하는 후보가 없던 정답은 A에서 {a}개, B에서 {b}개입니다.",
    "対応付ける前に、分類とIoUの条件を満たす候補がなかった正解はAで{a}件、Bで{b}件です。",
  ],
  readyCandidates: [
    "Every label had at least one nearby candidate of the right class at IoU ≥ 0.50 before assignment.",
    "사람과 연결하기 전에는 모든 정답에 대해 분류와 겹침률 기준을 만족하는 후보가 적어도 하나 있었습니다.",
    "対応付けの前には、全ての正解に対して分類とIoUの条件を満たす候補が少なくとも1件ありました。",
  ],
  native: ["Original · 640²", "원본 · 640²", "元画像・640²"],
  half: ["Simulated · 320²", "모의 축소 · 320²", "縮小実験・320²"],
  roll: ["Simulated · 90°", "모의 회전 · 90°", "回転実験・90°"],
  orientation: ["Top band vs torso", "상단과 몸 방향", "上部と胴体の向き"],
  direction: ["Vertical vs torso", "수직과 몸 방향", "真上と胴体の向き"],
  permissive: ["Top band vs full box", "상단과 상자 전체", "上部と枠全体"],
  whole: [
    "Band vs torso · no crop",
    "전체 화면의 상단과 몸 방향",
    "画面全体で上部と胴体の向き",
  ],
  crop: [
    "Full frame vs tight crop",
    "전체 화면과 좁은 확대",
    "画面全体と人物の拡大",
  ],
  studyMode: [
    "Paired comparison · precomputed",
    "같은 대상끼리 비교 · 미리 계산한 결과",
    "同じ正解で比較・計算済み",
  ],
  warehouse: [
    "One chronological test sequence",
    "창고 한 곳의 연속 시험 구간",
    "1か所の倉庫で連続撮影した評価区間",
  ],
  condition: ["Image", "입력 조건", "画像の条件"],
  target: ["Label", "정답 분류", "正解の種類"],
  pair: ["Change one thing", "비교 항목", "変える条件"],
  baseline: ["Restore primary comparison", "주요 비교로 복원", "主比較に戻す"],
  mainPair: [
    "Primary comparison",
    "사전 지정한 주요 비교",
    "事前に決めた主比較",
  ],
  diagnostic: ["Diagnostic comparison", "원인 분석용 비교", "要因を調べる比較"],
  sameInput: [
    "Both rules receive exactly the same detections.",
    "두 규칙에 동일한 검출 결과를 입력했습니다.",
    "両方のルールに同じ検出結果を使いました。",
  ],
  cropInput: [
    "The top-band rule stays fixed. Changing the crop runs detection again.",
    "상단 규칙은 그대로 두고 검출 범위를 바꿔 모델을 다시 실행했습니다.",
    "上部のルールを固定し、切り出す範囲を変えて検出をやり直しました。",
  ],
  matched: ["Labels matched", "일치한 정답", "一致した正解"],
  extra: [
    "Unmatched predictions",
    "기준 영역과 일치하지 않는 검출",
    "対応する正解のない予測",
  ],
  missed: ["Labels missed", "놓친 정답", "見逃した正解"],
  held: ["Boxes withheld", "보류한 사람 상자", "判定を保留した人物枠"],
  calls: ["PPE detector calls", "장비 검출 실행 횟수", "装備検出の実行回数"],
  batches: ["Classifier batches", "분류기 배치 수", "分類のバッチ数"],
  precision: ["Precision", "정밀도", "適合率"],
  recall: ["Recall", "재현율", "再現率"],
  labelsNote: [
    "A match needs the correct class and box overlap of at least 0.50 IoU, with one match per prediction and label. Precision uses all predictions of this class. Recall uses all its labels. A dash means there were no predictions. Withholding counts person boxes across both classes.",
    "정답과 분류가 같고 상자 겹침률(IoU)이 0.50 이상일 때 한 번만 연결합니다. 정밀도의 분모는 해당 분류의 예측 수, 재현율의 분모는 정답 수입니다. 예측이 없으면 정밀도를 ‘—’로 표시합니다. 보류는 두 분류를 합친 사람 상자 기준입니다.",
    "分類が同じで枠の重なり（IoU）が0.50以上なら1対1で対応させます。適合率の分母はその分類の予測数、再現率の分母は正解数です。予測がない適合率は「—」です。保留は両分類を合わせた人物枠の数です。",
  ],
  pairing: [
    "What changed for the same labels?",
    "같은 대상을 두 방식으로 분석하면 결과가 어떻게 달라질까요?",
    "同じ正解で何が変わったか",
  ],
  both: ["Matched by both", "둘 다 일치", "両方で一致"],
  gain: ["B only", "B만 일치", "Bのみ一致"],
  loss: ["A only", "A만 일치", "Aのみ一致"],
  neither: ["Missed by both", "둘 다 놓침", "両方で見逃し"],
  equal: [
    "The totals are equal. Check the gains and losses below.",
    "합계는 같습니다. 아래에서 새로 맞힌 정답과 놓친 정답을 따로 확인하세요.",
    "合計は同じです。新たに捉えた正解と見逃した正解の内訳を確認してください。",
  ],
  net: [
    "B gained {g} and lost {l} of the {n} labels.",
    "정답 {n}개 가운데 B가 새로 맞힌 것은 {g}개, 새로 놓친 것은 {l}개입니다.",
    "正解{n}件のうち、Bで新たに捉えたのは{g}件、新たに見逃したのは{l}件です。",
  ],
  anchorSummary: [
    "A torso estimate was usable for {u} of {n} person boxes. For the other {b}, circle rules fell back to the top 40%. {e} frames had no retained person box.",
    "사람 상자 {n}개 중 {u}개에서 몸통 방향을 계산했습니다. 나머지 {b}개에는 원 대신 상단 40%를 썼습니다. 사람 상자를 하나도 남기지 못한 장면은 {e}개입니다.",
    "人物枠{n}件中{u}件で胴体の向きを推定できました。残る{b}件は円の代わりに上部40%を用いました。人物枠が残らなかった画像は{e}枚です。",
  ],
  funnel: [
    "Where did a possible match drop out?",
    "어느 단계에서 대상을 놓쳤을까요?",
    "どの段階で候補が消えたか",
  ],
  preFunnel: [
    "Follow the same {n} labels. Early rows allow a detection to overlap more than one label. Only the last row counts matches.",
    "사람이 표시한 대상 {n}개를 단계별로 살펴봅니다. 처음에는 한 후보가 여러 대상과 겹칠 수 있습니다. 마지막 줄에서 일치한 개수를 확인하세요.",
    "同じ正解{n}件を追います。途中では1件の候補が複数の正解と重なることがあります。一致数に数えるのは最終行だけです。",
  ],
  loose: [
    "Nearby · IoU ≥ 0.10",
    "근처에 같은 분류 · IoU ≥ 0.10",
    "同じ分類が近くにある・IoU ≥ 0.10",
  ],
  raw: [
    "Overlaps · IoU ≥ 0.50",
    "충분히 겹침 · IoU ≥ 0.50",
    "十分に重なる・IoU ≥ 0.50",
  ],
  passes: ["Assigned to one person", "한 사람에 연결", "1人に対応"],
  ranked: ["Highest score in class", "분류별 최고 점수", "分類ごとに最高点"],
  chosen: [
    "No conflicting signal",
    "두 신호가 충돌하지 않음",
    "信号の競合なし",
  ],
  hit: ["One-to-one match", "일대일 일치", "1対1で一致"],
  six: [
    "One sequence in six parts",
    "한 영상을 여섯 구간으로 나눈 결과",
    "同じ映像を6区間に分けた結果",
  ],
  blockNote: [
    "Each row covers 12 consecutive frames. Repeated views of the same people are correlated. These are not six separate sites.",
    "한 줄에 연속 12장씩 묶었습니다. 같은 사람이 반복해서 나타날 수 있어 여섯 구간의 결과는 서로 독립적이지 않습니다.",
    "各行は連続12フレームです。同じ人が繰り返し映る可能性があり、6区間は互いに独立ではありません。",
  ],
  frameId: ["Frames", "프레임", "フレーム"],
  compareAll: [
    "Same comparison, three inputs",
    "같은 비교를 세 조건에서 보기",
    "同じ比較を3条件で見る",
  ],
  stressNote: [
    "The two stress tests transform the same 72 images. The roll turns the entire image. It does not simulate someone falling. No field performance, identity holdout or alarm timing can be inferred.",
    "같은 72장면을 축소하거나 회전했습니다. 90도 회전은 화면 전체를 돌린 것으로 사람이 넘어지는 상황을 뜻하지 않습니다. 이 실험만으로 현장 성능이나 처음 보는 사람에 대한 성능, 경보 시점을 판단할 수 없습니다.",
    "同じ72枚を縮小または回転しました。90度回転は画像全体を回す操作で、転倒を表すものではありません。現場での性能、未知の人物への性能、警報までの時間は判断できません。",
  ],
  counts: ["Aggregate counts", "집계 파일", "集計データ"],
  prereg: [
    "Registered protocol",
    "사전 공개한 실험 조건",
    "事前公開した実験条件",
  ],
  flip: ["Swap label", "다른 정답 분류 보기", "もう一方の分類へ"],
  noStudy: [
    "Could not verify the study file. Please reload.",
    "결과 파일을 확인하지 못했습니다. 새로고침해 주세요.",
    "集計ファイルを確認できませんでした。再読み込みしてください。",
  ],
});
window.CeilingStudy = ({ $, el, s, t, select, link, anchor, lang }) => {
  const expected =
    "acb62f76f38334e07c861167f046d9c242fdcb337b5461f44ee5856461ff9eee";
  const pairs = {
    orientation: [
      ["focus", "band"],
      ["focus", "axis"],
    ],
    direction: [
      ["focus", "upright"],
      ["focus", "axis"],
    ],
    permissive: [
      ["focus", "band"],
      ["focus", "box"],
    ],
    whole: [
      ["full", "band"],
      ["full", "axis"],
    ],
    crop: [
      ["full", "band"],
      ["focus", "band"],
    ],
  };
  const bins = ["both", "loss", "gain", "neither"],
    conditions = ["native", "half", "roll"];
  let report,
    loading,
    broken = false;
  const area = $("Analysis");
  function panel(parent = area, tag = "div", cls = "") {
    const p = el(tag, undefined, { class: cls });
    parent.append(p);
    return p;
  }
  function intro() {
    area.replaceChildren();
    const top = panel(area, "div", "c-panel");
    const line = panel(top, "div", "c-line c-study-title");
    line.append(el("h2", t("warehouse")), el("span", t("studyMode")));
    const filters = panel(top, "div", "c-fields");
    for (const [key, options] of Object.entries({
      condition: conditions,
      detector: ["newppe", "ppe", "rf"],
      target: ["noHelmet", "helmet"],
      pair: Object.keys(pairs),
    })) {
      const id = "Study" + key,
        stateKey = { condition: "variant", detector: "model" }[key] || key;
      const label = panel(filters, "label");
      label.append(el("span", t(key)), el("select", "", { id: "c" + id }));
      select(id, options, s[stateKey]);
      $(id).onchange = (e) => {
        s[stateKey] = e.target.value;
        link();
        render();
        $(id).focus({ preventScroll: true });
      };
    }
    const restore = el("button", t("baseline"), {
      type: "button",
      id: "cPrimary",
    });
    restore.onclick = () => {
      Object.assign(s, {
        model: "newppe",
        target: "noHelmet",
        variant: "native",
        pair: "orientation",
      });
      link();
      render();
      $("Primary").focus({ preventScroll: true });
    };
    filters.append(restore);
  }

  const pct = (v, n) => (n ? ((100 * v) / n).toFixed(1) + "%" : "—");
  function stat(parent, title, num) {
    const box = panel(parent, "div");
    box.append(el("dt", title), el("dd", String(num)));
  }
  function bar(parent, v, n) {
    const box = panel(parent, "div", "c-bar");
    box.setAttribute("aria-hidden", "true");
    const fill = panel(box, "span");
    fill.style.width = (n ? (100 * v) / n : 0) + "%";
  }
  function card(parent, side, method, arm, totals) {
    const source = panel(parent, "section", "c-panel c-points");
    source.dataset.side = side;
    const top = panel(source, "div", "c-study-head");
    top.append(
      el("b", side, { class: "c-letter" }),
      el("h3", method.map((k) => t(k)).join(" · ")),
    );
    const rec = arm[s.target],
      n = totals.labels[s.target];
    const number = panel(source, "div", "c-hero");
    number.append(
      el("strong", String(rec.hit)),
      el("span", "/ " + n),
      el("small", t("matched")),
    );
    bar(source, rec.hit, n);
    const group = panel(source, "dl", "c-points-grid");
    stat(group, t("precision"), pct(rec.hit, rec.hit + rec.extra));
    stat(group, t("recall"), pct(rec.hit, n));
    stat(group, t("extra"), rec.extra);
    stat(group, t("missed"), rec.missed);
    stat(
      group,
      t("held"),
      arm.states.absent + arm.states.conflict + " / " + totals.slots,
    );
    stat(group, t("calls"), arm.calls);
    if (s.model === "rf") stat(group, t("batches"), arm.batches);
  }
  function distribution(p, rec, n) {
    const group = panel(p, "div", "c-stack");
    group.setAttribute("aria-hidden", "true");
    for (const key of bins) {
      const item = panel(group, "span");
      item.dataset.bin = key;
      item.style.width = (n ? (100 * rec[key]) / n : 0) + "%";
    }
    const counts = panel(p, "dl", "c-bins");
    for (const key of bins) {
      const m = panel(counts);
      m.dataset.bin = key;
      m.append(el("dt", t(key)), el("dd", rec[key]));
    }
  }
  function grid(parent, names, list) {
    const tbl = panel(parent, "table", "c-block-table");
    const top = panel(panel(tbl, "thead"), "tr");
    names.forEach((key) => top.append(el("th", t(key), { scope: "col" })));
    const body = panel(tbl, "tbody");
    for (const [title, fields, highlight] of list) {
      const r = panel(body, "tr");
      if (highlight) r.dataset.highlight = "yes";
      r.append(el("th", title, { scope: "row" }));
      for (const k of bins) r.append(el("td", fields[k], { "data-bin": k }));
    }
    return tbl;
  }
  function summary() {
    const totals = report[s.variant],
      n = totals.labels[s.target];
    const pair = totals.paired[s.model][s.pair][s.target];
    const methods = pairs[s.pair];
    const arms = methods.map(
      ([view, rule]) => totals.arms[s.model][view][rule],
    );
    const main =
      s.pair === "orientation" &&
      s.model === "newppe" &&
      s.variant === "native";
    const title = panel(area, "div", "c-commit");
    title.append(
      el("b", t(main ? "mainPair" : "diagnostic")),
      el("span", t(s.pair === "crop" ? "cropInput" : "sameInput")),
    );
    const compare = panel(area, "div", "c-study-pair");
    ["A", "B"].forEach((side, i) =>
      card(compare, side, methods[i], arms[i], totals),
    );
    const holder = panel(area, "div", "c-panel c-pairing");
    holder.append(el("h2", t("pairing")));
    distribution(holder, pair, n);
    holder.append(el("strong", t("net", { n, g: pair.gain, l: pair.loss })));
    const [a, b] = arms.map((arm) => n - arm[s.target].raw);
    const message =
      s.pair === "crop"
        ? t("missingCrop", { a, b })
        : a
          ? t("missingBefore", { lost: a, n })
          : t("readyCandidates");
    holder.append(el("p", message, { class: "c-missed", id: "cOpportunity" }));

    holder.append(
      el(
        "p",
        t("anchorSummary", {
          n: totals.slots,
          u: totals.alignment.usable,
          b: totals.slots - totals.alignment.usable,
          e: totals.empty,
        }),
      ),
      el("p", t("labelsNote")),
    );
    const gridLayout = panel(area, "div", "c-study-grid");
    const funnel = panel(gridLayout, "section", "c-panel c-funnel");
    funnel.append(el("h2", t("funnel")), el("p", t("preFunnel", { n })));
    for (const key of ["loose", "raw", "accepted", "ranked", "chosen", "hit"]) {
      const line = panel(funnel, "div", "c-f-step");
      line.append(el("b", t(key === "accepted" ? "passes" : key)));
      ["A", "B"].forEach((side, i) => {
        const part = panel(line, "div", "c-track");
        part.dataset.side = side;
        const v = arms[i][s.target][key];
        part.append(el("span", side));
        bar(part, v, n);
        part.append(el("strong", v));
      });
    }
    const split = panel(gridLayout, "section", "c-panel c-six");
    split.append(el("h2", t("six")), el("p", t("blockNote")));
    grid(
      split,
      ["frameId", ...bins],
      totals.blocks.map((b, j) => [
        744 + j * 12 + "–" + (755 + j * 12),
        b[s.model][s.pair][s.target],
      ]),
    );
    split.append(el("h3", t("compareAll")));
    grid(
      split,
      ["condition", ...bins],
      conditions.map((key) => [
        t(key),
        report[key].paired[s.model][s.pair][s.target],
        s.variant === key,
      ]),
    );
    const bottom = panel(area, "div", "c-panel c-stress");
    bottom.append(
      el("p", t("stressNote")),
      el(
        "p",
        "Álvarez Sánchez et al. (2026) · Helmet Detection Dataset for Industrial Warehouses, v1",
      ),
    );
    const links = panel(bottom, "div", "c-links");
    links.append(
      anchor("https://doi.org/10.17632/3gsccdgbjw.1", "Mendeley Data ↗"),
      anchor("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0 ↗"),
      anchor("outputs/ceiling.json", t("counts")),
      anchor(
        "https://github.com/aetherion-dt/aetherion-edge-vision/blob/e23f49bcb79cff411ef8973671f7435762ed584c/research/ceiling-plan.json",
        t("prereg") + " ↗",
      ),
    );
  }
  function render() {
    if (s.tab !== "study") return;
    if (report) {
      intro();
      summary();
      return;
    }
    area.replaceChildren(
      el("p", t(broken ? "noStudy" : "load"), { role: "status" }),
    );
    if (loading || broken) return;
    loading = PlumeCore.json("outputs/ceiling.json", expected)
      .then((raw) => {
        PlumeCore.check(
          raw.plan === CeilingCore.plan && raw.schema === 1 && raw.runs === 2,
        );
        report = raw.results;
        render();
      })
      .catch(() => {
        broken = true;
        area.replaceChildren(el("p", t("noStudy"), { role: "alert" }));
      });
  }
  return { render };
};
