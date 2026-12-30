// Measured, aggregate-only data. This study loads no images and runs no inference.
(() => {
  const copy = {
    title: ["Parking from above", "상공에서 본 주차장", "上空から見た駐車場"],
    eyebrow: ["Recorded results", "사전 측정 결과", "計測済みの結果"],
    lead: [
      "Do two overlapping views help a detector find more people? Compare the same 11 stills from one parking lot, captured at 40 and 60 metres.",
      "화면을 둘로 나누고 중앙을 겹치면 사람을 더 찾을까요? 한 주차장 상공 40m와 60m에서 찍은 사진 11장으로 비교했습니다.",
      "中央が重なるように画面を2つに分けると、より多くの人を見つけられるでしょうか。同じ駐車場の上空40mと60mから撮影した11枚を比較しました。",
    ],
    noImage: [
      "Counts only · no photos or live inference",
      "집계만 표시 · 원본 사진과 실시간 추론 없음",
      "集計のみを表示 · 写真の読み込み、リアルタイム推論なし",
    ],
    compare: [
      "Compare how the image is split",
      "화면 분할 방식 비교",
      "画像の分け方を比較",
    ],
    person: ["People", "사람", "人"],
    car: ["Cars", "자동차", "車"],
    categories: ["Category", "대상", "対象"],
    models: ["Detector", "모델", "検出モデル"],
    confidence: ["Min. score", "최소 신뢰도", "スコアの下限"],
    full: ["Full image", "전체 화면", "画像全体"],
    halves: ["Two halves", "좌우 반씩", "左右に2分割"],
    squares: ["Overlap", "중앙 겹침", "中央を重ねる"],
    grid: ["Nine tiles", "9분할", "9分割"],
    fullHint: [
      "One 1920 × 1080 view. All other rows use this as their reference.",
      "1920 × 1080 전체 화면을 한 번 처리합니다. 다른 방식의 비교 기준입니다.",
      "1920 × 1080の全体を一度に処理します。他の方式はこの結果と比較します。",
    ],
    halvesHint: [
      "Two 960 × 1080 crops meet at the centre. A box that straddles the line can be cut in two.",
      "960 × 1080 두 조각을 처리합니다. 중앙선에 걸친 대상은 둘로 잘릴 수 있습니다.",
      "960 × 1080の画像を2枚使います。中央の境界にかかった対象が途切れる場合があります。",
    ],
    squaresHint: [
      "Two 1080 × 1080 views overlap by 240 px. Keep each prediction on the side that contains its centre.",
      "1080 × 1080 두 화면의 중앙 240픽셀이 겹칩니다. 상자 중심이 왼쪽이면 왼쪽 결과만, 오른쪽이면 오른쪽 결과만 씁니다.",
      "1080 × 1080の2枚を240ピクセル重ねます。検出枠の中心がある側の結果だけを使います。",
    ],
    gridHint: [
      "Nine 640 × 360 crops, no overlap. This requires nine model calls per image.",
      "겹치지 않는 640 × 360 조각 9개를 처리합니다. 사진 한 장에 모델을 아홉 번 호출합니다.",
      "640 × 360の領域を重なりなしで9枚に分割します。画像1枚につき推論を9回行います。",
    ],
    view: ["Layout", "분할 방식", "分割方法"],
    schema: ["Crop diagram", "분할 도식", "分割の模式図"],
    calls: ["calls", "회", "回"],
    matches: ["Matched / labelled", "일치 / 주석", "一致数 / 正解数"],
    recall: ["Recall", "재현율", "再現率"],
    precision: ["Precision", "정밀도", "適合率"],
    fp: ["False positives", "오탐", "誤検出"],
    fn: ["Missed", "미탐", "見逃し"],
    tp: ["Matched", "정탐", "正検出"],
    time: ["Time / image", "장당 시간", "1枚あたり"],
    relative: ["Against the full image", "전체 화면과 비교", "画像全体との差"],
    delta: ["Change in recall", "재현율 변화", "再現率の差"],
    points: ["pp", "%p", "ポイント"],
    gained: ["New matches", "추가로 찾음", "新たに検出"],
    lost: ["Lost matches", "새로 놓침", "新たに見逃し"],
    additional: ["Change in false positives", "오탐 변화", "誤検出の増減"],
    seam: [
      "Matched across the midline",
      "중앙선에 걸친 상자 중 일치",
      "中央線にかかる枠のうち一致した数",
    ],
    pick: [
      "Select a layout for its per-image changes.",
      "분할 방식을 선택하면 사진별 변화를 볼 수 있습니다.",
      "分割方法を選ぶと、画像ごとの変化が分かります。",
    ],
    equal: [
      "At equal cost in calls",
      "두 번씩 추론한 결과 비교",
      "推論回数が同じ2方式の差",
    ],
    equalHint: [
      "Overlap minus two halves. The crop shape changes too.",
      "좌우로 반씩 나눴을 때보다 중앙을 겹쳤을 때 얼마나 늘거나 줄었는지 보여줍니다. 각 조각의 가로세로 비율도 달라집니다.",
      "中央を重ねた場合から左右2分割の結果を引きます。画像の縦横比も変わります。",
    ],
    distinct: [
      "Which boxes were matched?",
      "같은 주석을 다시 찾았는지 비교",
      "正解枠ごとの検出状況",
    ],
    legend: [
      "One mark per reference box, grouped by outcome. Positions do not show where objects appeared.",
      "점 하나는 주석 상자 한 개입니다. 결과별로 묶었으며 점의 위치는 실제 좌표와 무관합니다.",
      "1つの印は正解枠1つを表します。結果別に並べており、実際の位置は示していません。",
    ],
    both: ["Both views", "두 방식 모두 일치", "両方で検出"],
    neither: ["Neither view", "두 방식 모두 놓침", "両方で見逃し"],
    shots: [
      "What changed in each still?",
      "사진마다 결과가 어떻게 달라졌나요?",
      "画像ごとに何が変わった？",
    ],
    shotHint: [
      "Each column is the first still from one recording. Choose a column to see counts. Heights refer to the drone.",
      "각 번호는 촬영분별 첫 사진입니다. 번호를 선택해 정탐·오탐·미탐을 확인하세요. 높이는 드론 비행 고도입니다.",
      "各列はそれぞれの撮影分の最初の1枚です。列を選ぶと件数を確認できます。高さはドローンの飛行高度です。",
    ],
    more: ["More matches", "더 찾음", "増えた画像"],
    same: ["Same count", "수 같음", "同数の画像"],
    fewer: ["Fewer matches", "덜 찾음", "減った画像"],
    still: ["Still", "사진", "画像"],
    dTP: ["Change in matches", "정탐 변화", "正検出の増減"],
    primaryQuestion: [
      "Two overlapping views against one full image",
      "중앙 겹침과 전체 화면의 차이",
      "中央を重ねた2枚と画像全体の比較",
    ],
    primaryNote: [
      "Main comparison for people at 0.35. The three models use different scoring scales. These rows cannot establish a model ranking.",
      "신뢰도 기준을 0.35로 정해 사람을 검출한 결과입니다. 모델마다 신뢰도를 계산하는 방식이 달라 이 표만으로 우열을 정할 수 없습니다.",
      "人を対象に、しきい値0.35で比べた主解析です。モデルごとにスコアの尺度が異なるため、ここから性能の順位は判断できません。",
    ],
    primaryLink: ["Open this comparison", "이 조건으로 보기", "この条件で見る"],
    methods: ["Read the study", "실험 방법과 한계", "手法と限界"],
    why: [
      "We matched each prediction to at most one annotation at IoU ≥ 0.50. A duplicate prediction counts as a false positive. A mark gained or lost refers to the same labelled box within a single still. No identity matching is involved.",
      "예측 상자와 주석 상자의 겹침 비율(IoU)이 0.50 이상일 때 일대일로 연결했습니다. 중복 예측은 오탐입니다. 추가로 찾거나 새로 놓친 수는 한 사진 안에서 같은 주석 상자를 기준으로 셉니다. 사람의 신원을 대조하지 않습니다.",
      "予測枠と正解枠の重なり（IoU）が0.50以上のときに1対1で対応付け、重複した予測は誤検出に数えます。検出の増減は1枚の画像内の同じ正解枠を基準にします。個人を照合する処理はありません。",
    ],
    small: [
      "These are repeated overhead views of one area. Only 3 of 177 person boxes cross the midline, along with 52 of 679 car boxes. This sample cannot establish the effect of overlap alone, video tracking quality or incident detection.",
      "한 장소를 상공에서 반복 촬영한 자료입니다. 화면 중앙선을 가로지르는 영역은 사람을 표시한 177개 중 3개, 자동차를 표시한 679개 중 52개입니다. 이 표본만으로 겹침 자체의 효과나 영상 추적·사건 탐지 성능을 판단할 수 없습니다.",
      "同じ場所を上空から繰り返し撮影しています。中央線にかかる枠は人物177件中3件、車679件中52件です。この標本から重なり単独の効果、動画追跡や事象検出の性能を判断することはできません。",
    ],
    cost: [
      "Times use one CPU inference thread. We took the median of three passes per still, then the median across 11 stills. This includes resizing, model execution and box processing. Image decoding and scoring against labels are excluded.",
      "CPU 추론 스레드 하나로 사진마다 세 번 실행해 중앙값을 구한 뒤 11장의 중앙값을 냈습니다. 크기 조절·추론·상자 처리를 포함하고 사진 디코딩과 정답 대조 시간은 제외했습니다.",
      "CPUの推論スレッドを1つ使い、各画像で3回の中央値を求めてから、11枚の中央値を取りました。リサイズ、推論、枠の処理を含み、画像のデコードと正解との照合は含みません。",
    ],
    equalCut: [
      "The same cutoff can produce very different numbers of false positives. A dash means the denominator is zero.",
      "같은 신뢰도 기준에서도 오탐 수는 크게 달라질 수 있습니다. 분모가 0이면 대시로 표시합니다.",
      "しきい値が同じでも誤検出の数は異なります。分母が0の場合はダッシュを表示します。",
    ],
    source: ["Original data", "원본 데이터", "元データ"],
    modified: [
      "First frame per sequence. We checked both annotation formats and publish derived counts without the images.",
      "촬영분별 첫 사진을 골라 두 가지 주석 형식을 대조했습니다. 공개물에는 사진을 뺀 집계값을 담았습니다.",
      "各撮影分の最初の1枚を選び、2種類のアノテーションを照合しました。写真を含めず集計値を公開しています。",
    ],
    download: [
      "Download all 96 rows",
      "96개 결과 내려받기",
      "全96件をダウンロード",
    ],
    copy: ["Copy this view", "현재 보기 링크 복사", "この表示のリンクをコピー"],
    copied: ["Link copied", "링크 복사됨", "リンクをコピーしました"],
    coverage: ["Data catalogue", "데이터 목록", "データ一覧"],
    det: [
      "Try live detection on other clips",
      "다른 영상으로 실시간 감지",
      "別の映像でリアルタイム検出",
    ],
    failed: [
      "We couldn’t verify these results. Open the source table.",
      "결과를 확인할 수 없습니다. 원본 표를 확인하세요.",
      "結果を確認できませんでした。元の表をご覧ください。",
    ],
    file: [
      "Verified counts and times",
      "검증한 개수와 처리 시간",
      "検証済みの件数と処理時間",
    ],
  };

  const root = document.getElementById("parking");
  const query = new URL(location.href).searchParams;
  const lang = () =>
    ["en", "ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (key) => copy[key][{ en: 0, ko: 1, ja: 2 }[lang()]];
  const models = { vehicle: "YOLO11n", scale: "YOLO26s", rtv4: "RT-DETRv4-S" };
  const views = { full: 1, halves: 2, squares: 2, grid: 9 };
  const kinds = ["person", "car"];
  const limits = ["0.15", "0.35", "0.51", "0.65"];
  const refs = {
    person: [15, 17, 15, 15, 15, 15, 26, 9, 15, 14, 21],
    car: [37, 42, 53, 52, 54, 50, 108, 43, 49, 55, 136],
  };
  const list = (name, choices, fallback) =>
    choices.includes(query.get(name)) ? query.get(name) : fallback;
  let model = list("model", Object.keys(models), "vehicle"),
    kind = list("target", kinds, "person"),
    threshold = list("cut", limits, "0.35"),
    view = list("view", Object.keys(views), "squares");
  let index = /^([1-9]|1[01])$/.test(query.get("still"))
    ? Number(query.get("still")) - 1
    : 0;
  const total = (values) => values.reduce((a, b) => a + b, 0);
  const signed = (n) => (n > 0 ? "+" + n : String(n).replace("-", "−"));
  const pct = (value) =>
    value === null ? "—" : (value * 100).toFixed(1) + "%";
  const diff = (value) =>
    (value > 0 ? "+" : "") +
    (value * 100).toFixed(1).replace("-", "−") +
    " " +
    t("points");
  const ms = (row) => (row.medianUS / 1000).toFixed(1) + " ms";
  const name = (id) => models[id] || t(id);
  const sumKey = (a, b, c, d) => [a, b, c, d].join("/");
  const entry = (v, m = model, k = kind, cut = threshold) =>
    data.get(sumKey(m, v, k, +cut));
  const repo =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
  const guide = () =>
    repo +
    "docs/parking-aerial" +
    (lang() === "en" ? "" : "." + lang()) +
    ".md";
  let data = null;
  function check(raw) {
    const ok = (condition) => {
      if (!condition) throw new Error("Invalid comparison");
    };
    const integer = (x) => Number.isSafeInteger(x) && x >= 0;
    const close = (num, den, actual) =>
      den
        ? typeof actual === "number" && Math.abs(actual - num / den) < 1e-8
        : actual === null;
    const result = new Map();
    ok(
      raw.schema === 1 &&
        raw.frames === 11 &&
        raw.matchIoU === 0.5 &&
        raw.primaryThreshold === 0.35 &&
        raw.doi === "10.5281/zenodo.21216709" &&
        raw.rows.length === 96,
    );
    for (const r of raw.rows) {
      const key = sumKey(r.model, r.view, r.category, r.threshold);
      ok(
        !result.has(key) &&
          Object.hasOwn(models, r.model) &&
          Object.hasOwn(views, r.view) &&
          kinds.includes(r.category),
      );
      ok(
        typeof r.threshold === "number" &&
          limits.map(Number).includes(r.threshold) &&
          r.calls === views[r.view],
      );
      ok(
        [
          r.tp,
          r.fp,
          r.fn,
          r.centerTP,
          r.gained,
          r.lost,
          r.reference,
          r.centerReference,
          r.medianUS,
        ].every(integer) && r.medianUS > 0,
      );
      ok(
        r.reference === total(refs[r.category]) &&
          r.centerReference === (r.category === "person" ? 3 : 52),
      );
      ok(
        r.tp + r.fn === r.reference &&
          r.centerTP <= Math.min(r.centerReference, r.tp) &&
          r.centerReference - r.centerTP <= r.fn,
      );
      ok(
        close(r.tp, r.reference, r.recall) &&
          close(r.tp, r.tp + r.fp, r.precision) &&
          close(r.centerTP, r.centerReference, r.centerRecall),
      );
      const seq = [
        r.frameReference,
        r.frameTP,
        r.frameFP,
        r.frameChanges,
        r.frameFPChanges,
      ];
      ok(
        seq.every(
          (arr) =>
            Array.isArray(arr) &&
            arr.length === 11 &&
            arr.every(Number.isSafeInteger),
        ),
      );
      ok(
        r.frameReference.every(
          (n, i) =>
            n === refs[r.category][i] &&
            integer(r.frameTP[i]) &&
            n >= r.frameTP[i] &&
            integer(r.frameFP[i]),
        ),
      );
      ok(
        r.tp === total(r.frameTP) &&
          r.fp === total(r.frameFP) &&
          r.deltaFP === total(r.frameFPChanges),
      );
      ok(
        r.winTieLoss.length === 3 &&
          [1, 0, -1].every(
            (n, i) =>
              r.winTieLoss[i] ===
              r.frameChanges.filter((x) => Math.sign(x) === n).length,
          ),
      );
      result.set(key, r);
    }
    for (const r of result.values()) {
      const base = result.get(sumKey(r.model, "full", r.category, r.threshold));
      const same = result.get(sumKey(r.model, r.view, "person", 0.35));
      ok(
        same.medianUS === r.medianUS &&
          r.tp - base.tp === r.gained - r.lost &&
          r.fp - base.fp === r.deltaFP,
      );
      ok(
        r.gained <= Math.min(base.fn, r.tp) &&
          r.lost <= Math.min(r.fn, base.tp),
      );
      ok(r.view !== "full" || (!r.gained && !r.lost));
      ok(
        r.frameChanges.every(
          (n, i) =>
            r.frameTP[i] - base.frameTP[i] === n &&
            r.frameFP[i] - base.frameFP[i] === r.frameFPChanges[i],
        ),
      );
    }
    return result;
  }
  function address() {
    const u = new URL("parking.html", location.href);
    for (const [key, value] of Object.entries({
      lang: lang(),
      model,
      target: kind,
      cut: threshold,
      view,
      still: index + 1,
    }))
      u.searchParams.set(key, value);
    if (location.hash === "#pk-stills") u.hash = location.hash;
    return u.href;
  }
  function dimension(v) {
    return {
      full: "1920 × 1080",
      halves: "960 × 1080",
      squares: "1080 × 1080",
      grid: "640 × 360",
    }[v];
  }
  function icon(v) {
    const overlap =
      v === "squares"
        ? '<rect x="84" y="0" width="24" height="108" fill="currentColor" opacity=".4"/><path d="M84 0v108M108 0v108"/>'
        : "";
    const divider = v === "halves" ? '<path d="M96 0v108"/>' : "";
    const grid =
      v === "grid" ? '<path d="M64 0v108M128 0v108M0 36h192M0 72h192"/>' : "";
    return `<svg aria-hidden="true" viewBox="-6 -6 204 120" fill="none" stroke="currentColor" stroke-width="5"><rect width="192" height="108" rx="6"/><rect width="192" height="108" fill="currentColor" opacity=".09"/>${overlap}${divider}${grid}</svg>`;
  }
  function control(key, text, options, current, fn) {
    return `<div role="group" class="pk-control" aria-label="${t(text)}"><small>${t(text)}</small><div>${options.map((v) => `<button type="button" data-${key}="${v}" aria-pressed="${v === current}">${fn(v)}</button>`).join("")}</div></div>`;
  }
  function row(v) {
    const r = entry(v);
    const times =
      lang() === "en" && r.calls === 1
        ? "1 call"
        : r.calls + (lang() === "en" ? " " : "") + t("calls");
    const text = [
      t(v),
      times,
      t("recall") + " " + pct(r.recall),
      t("matches") + " " + r.tp + " / " + r.reference,
      t("precision") + " " + pct(r.precision),
      t("fp") + " " + r.fp,
      t("time") + " " + ms(r),
    ].join(", ");
    return `<button type="button" aria-label="${text}" class="pk-layout" aria-controls="pk-story pk-stills" data-view="${v}" aria-pressed="${v === view}">
      <span class="pk-shape">${icon(v)}<span><b>${t(v)}</b><small>${times}</small></span></span>
      <span class="pk-gauge"><span><b>${pct(r.recall)}</b> <small>${r.tp} / ${r.reference}</small></span>
      <span aria-hidden="true" class="pk-bar"><i style="width:${(100 * r.tp) / r.reference}%"></i></span></span>
      <span class="pk-metric"><small>${t("precision")}</small><b>${pct(r.precision)}</b></span>
      <span class="pk-metric pk-fp"><small>${t("fp")}</small><b>${r.fp}</b></span>
      <span class="pk-metric"><small>${t("time")}</small><b>${ms(r)}</b></span>
    </button>`;
  }
  function matrix() {
    return `<div class="pk-list" role="group" aria-label="${t("view")}">
        <h2>${t("compare")}</h2>
        <p>${t("pick")}</p>
        <div class="pk-heads" aria-hidden="true"><span>${t("view")}</span><span>${t("recall")} · ${t("matches")}</span><span>${t("precision")}</span><span>${t("fp")}</span><span>${t("time")}</span></div>
        ${Object.keys(views).map(row).join("")}
        <div class="pk-schema"><div>${icon(view)}<b>${dimension(view)}</b><small>${t("schema")}</small></div><p>${t(view + "Hint")}</p></div>
        <p class="pk-footnote">${t("equalCut")}</p>
      </div>`;
  }
  function map(row) {
    const sections = {
      both: row.tp - row.gained,
      gained: row.gained,
      lost: row.lost,
      neither: row.fn - row.lost,
    };
    const columns = kind === "person" ? 24 : 48;
    let i = 0;
    const lines = Object.entries(sections)
      .map(([k, count]) => {
        let d = "";
        for (let j = 0; j < count; j++, i++) {
          const x = (i % columns) * 10,
            y = Math.floor(i / columns) * 10;
          d += `M${x} ${y}h7v7h-7Z`;
        }
        return d
          ? `<path data-state="${k}" d="${d}" fill="currentColor" />`
          : "";
      })
      .join("");
    return `<figure class="pk-map"><figcaption>${t("distinct")}</figcaption>
      <svg aria-hidden="true" viewBox="0 0 ${10 * columns - 3} ${Math.ceil(row.reference / columns) * 10 - 3}">${lines}</svg>
      <div class="pk-key">${Object.entries(sections)
        .map(
          ([k, n]) =>
            `<div data-pk-state="${k}"><i data-state="${k}"></i><span>${t(k)}</span><b>${n}</b></div>`,
        )
        .join("")}</div>
      <p>${t("legend")}</p></figure>`;
  }
  function metric(k, value, cls = "") {
    return `<div data-count="${k}" class="${cls}"><small>${t(k)}</small><strong>${value}</strong></div>`;
  }
  function summary() {
    const r = entry(view),
      base = entry("full");
    return `<div id="pk-story">
      <div class="pk-focus-title"><h2>${t("relative")}</h2><span>${t(view)}</span></div>
      <div class="pk-main-counts">${metric("delta", diff(r.recall - base.recall), "pk-recall")}${metric("additional", signed(r.deltaFP), "pk-err")}</div>
      ${map(r)}
      <div class="pk-edge"><span>${t("seam")}</span><b>${r.centerTP} / ${r.centerReference}</b></div>
    </div>`;
  }

  function badge(i) {
    return String(i + 1).padStart(2, "0");
  }
  function counts(x, i) {
    return `<span>${t(x.view)}</span>${["tp", "fp", "fn"].map((k, j) => `<div><small>${t(k)}</small><b>${[x.frameTP[i], x.frameFP[i], x.frameReference[i] - x.frameTP[i]][j]}</b></div>`).join("")}`;
  }
  function frames() {
    const r = entry(view),
      base = entry("full"),
      other = entry("halves"),
      overlap = entry("squares");
    return `<div class="pk-lower">
       <div id="pk-stills">
         <h2>${t("shots")}</h2><p>${t("shotHint")}</p>
         <div class="pk-rail-key"><b>${t("dTP")}</b><b>${t("additional")}</b></div>
         <div class="pk-rail" role="group" aria-label="${t("still")}">${r.frameChanges
           .map((delta, i) => {
             const err = r.frameFPChanges[i],
               altitude = i >= 5 && i < 10 ? 40 : 60;
             return `<button type="button" data-still="${i + 1}" aria-pressed="${i === index}" aria-label="${t("still")} ${i + 1} · ${altitude} m · ${t("dTP")} ${signed(delta)} · ${t("additional")} ${signed(err)}">
             <small>${badge(i)} · ${altitude}m</small>
             <strong data-up="${Math.sign(delta)}">${signed(delta)}</strong>
             <span>${signed(err)}</span></button>`;
           })
           .join("")}</div>
         <div class="pk-individual">
           <b>${t("still")} ${badge(index)}</b>
           <div class="pk-absolute">${counts(base, index)}</div>
           ${view === "full" ? "" : `<div class="pk-absolute">${counts(r, index)}</div>`}
         </div>
         <div class="pk-change">${["more", "same", "fewer"].map((k, i) => `<span>${t(k)} <b>${r.winTieLoss[i]} / 11</b></span>`).join("")}</div>
       </div>
       <div class="pk-equal">
         <h2>${t("equal")}</h2><p>${t("equalHint")}</p>
         <div class="pk-mini">${icon("squares")} <b>−</b> ${icon("halves")}</div>
         <div class="pk-main-counts">${metric("dTP", signed(overlap.tp - other.tp), "pk-recall")}${metric("additional", signed(overlap.fp - other.fp), "pk-err")}</div>
       </div>
    </div>`;
  }
  function primary() {
    return `<div class="pk-primary">
      <h2>${t("primaryQuestion")}</h2><p>${t("primaryNote")}</p>
      <div class="pk-primary-row">${Object.keys(models)
        .map((m) => {
          const a = entry("full", m, "person", "0.35"),
            b = entry("squares", m, "person", "0.35");
          return `<button type="button" data-main="${m}">
          <b>${name(m)}</b>
          <span><small>${t("recall")}</small><strong>${pct(a.recall)} → ${pct(b.recall)}</strong></span>
          <span><small>${t("fp")}</small><b>${a.fp} → ${b.fp}</b></span>
          <span><small>${t("time")}</small><b>${ms(a)} → ${ms(b)}</b></span>
          <em>${t("primaryLink")} ↑</em></button>`;
        })
        .join("")}</div>
    </div>`;
  }
  function foot() {
    return `<div class="pk-method">
      <h2>${t("methods")}</h2>
      <div><p>${t("why")}</p><p>${t("small")}</p><p>${t("cost")}</p></div>
      <p><b>${t("source")}</b> · <a href="https://zenodo.org/records/21216709">Aerial Dataset for Car and Person Detection v1 ↗</a> · Alexandros Vasileiadis, Antonis Savva, Christos Kyrkou (2026) · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
      <p>${t("modified")}</p>
      <div class="pk-links">
        <a href="${guide()}">${t("methods")} ↗</a>
        <a href="outputs/aerial-study.json">${t("file")} · JSON</a>
        <a href="catalog.html?lang=${lang()}#field-check">${t("coverage")}</a>
        <a href="browser.html?lang=${lang()}">${t("det")} →</a>
      </div>
    </div>`;
  }
  function download() {
    const fixed = [
      "model",
      "category",
      "threshold",
      "view",
      "calls",
      "reference",
      "tp",
      "fp",
      "fn",
      "precision",
      "recall",
      "centerReference",
      "centerTP",
      "centerRecall",
      "gained",
      "lost",
      "deltaFP",
      "medianUS",
    ];
    const seq = [
      "frameReference",
      "frameTP",
      "frameFP",
      "frameChanges",
      "frameFPChanges",
    ];
    const head = [
      ...fixed,
      "more",
      "same",
      "fewer",
      ...seq.flatMap((key) => refs.person.map((_, i) => key + "_" + badge(i))),
    ];
    const body = Array.from(data.values(), (row) =>
      [
        ...fixed.map((k) => row[k] ?? ""),
        ...row.winTieLoss,
        ...seq.flatMap((key) => row[key]),
      ].join(","),
    );
    const file = new Blob([[head.join(","), ...body, ""].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "parking-comparison.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function render() {
    document.title = t("title") + " · Aetherion Edge Vision";
    if (!data) {
      root.innerHTML = `<h1>${t("title")}</h1><a href="outputs/aerial-study.json">${t("failed")}</a>`;
      return;
    }
    root.innerHTML = `<div class="pk-hero">
      <div><div class="pk-kicker"><i></i> ${t("eyebrow")}　/　ONNX · CPU</div>
        <h1>${t("title")}</h1><p>${t("lead")}</p>
      </div>
      <div class="pk-tools"><div>
        <button id="pk-copy" type="button">${t("copy")}</button>
        <button id="pk-download" type="button">${t("download")} · CSV ↓</button>
      </div><small>${t("noImage")}</small></div>
    </div>
    <div id="pk-focus">
      <div class="pk-select">
        ${control("model", "models", Object.keys(models), model, name)}
        ${control("target", "categories", kinds, kind, t)}
        ${control("cut", "confidence", limits, threshold, (x) => x)}
      </div>
      <div class="pk-identity" tabindex="-1"><b>${name(model)}</b> <span>${t(kind)} · ${threshold}</span> <small>${t("matches")}　${entry(view).tp} / ${entry(view).reference}　·　IoU ≥ 0.50</small></div>
      <div class="pk-two">${matrix()}${summary()}</div>
    </div>
    ${frames()}${primary()}${foot()}`;
  }
  const note = document.createElement("div");
  note.id = "pk-note";
  note.setAttribute("role", "status");
  note.setAttribute("translate", "no");
  root.after(note);
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || !data) return;
    if (b.id === "pk-download") return download();
    if (b.id === "pk-copy") {
      try {
        await navigator.clipboard.writeText(address());
        b.textContent = t("copied");
        note.textContent = t("copied");
      } catch {
        let field = document.getElementById("pk-url");
        if (!field) {
          field = document.createElement("input");
          field.id = "pk-url";
          field.readOnly = true;
          field.setAttribute("aria-label", t("copy"));
          b.parentElement.after(field);
        }
        field.value = address();
        field.select();
      }
      return;
    }
    const [key, value] = Object.entries(b.dataset)[0] || [];
    if (key === "model" && Object.hasOwn(models, value)) model = value;
    else if (key === "view" && Object.hasOwn(views, value)) view = value;
    else if (key === "target" && kinds.includes(value)) kind = value;
    else if (key === "cut" && limits.includes(value)) threshold = value;
    else if (key === "still" && /^([1-9]|1[01])$/.test(value))
      index = Number(value) - 1;
    else if (key === "main" && Object.hasOwn(models, value)) {
      model = value;
      view = "squares";
      kind = "person";
      threshold = "0.35";
    } else return;
    history.replaceState(history.state, "", address());
    render();
    const next =
      key === "main"
        ? root.querySelector(".pk-identity")
        : root.querySelector(`[data-${key}="${value}"]`);
    next.focus({ preventScroll: true });
    if (key === "main")
      root.querySelector("#pk-focus").scrollIntoView({ block: "start" });
    const row = entry(view);
    note.textContent =
      key === "still"
        ? [
            t("still") + " " + (index + 1),
            t("tp") + " " + row.frameTP[index],
            t("fp") + " " + row.frameFP[index],
          ].join(", ")
        : [
            name(model),
            t(kind),
            threshold,
            t(view),
            t("recall") + " " + pct(row.recall),
            t("fp") + " " + row.fp,
          ].join(", ");
  });
  try {
    data = check(
      JSON.parse(document.getElementById("parking-data").textContent),
    );
  } catch {
    // The source link remains usable if the embedded table is incomplete.
  }
  // The per-still panel is inserted after parsing and may be replaced once
  // more when the requested language loads. Native fragment scrolling can
  // land on the old panel, or run before the panel exists.
  function alignStill() {
    if (location.hash !== "#pk-stills") return;
    requestAnimationFrame(() => {
      if (location.hash === "#pk-stills")
        root.querySelector("#pk-stills")?.scrollIntoView({ block: "start" });
    });
  }
  addEventListener("visionlanguage", () => {
    const here = root.querySelector("#pk-stills")?.getBoundingClientRect().top;
    render();
    if (Math.abs(here) < 90) alignStill();
  });
  addEventListener("pageshow", (event) => {
    const navigation = performance.getEntriesByType("navigation")[0];
    if (!event.persisted && navigation?.type !== "back_forward") alignStill();
  });
  addEventListener("hashchange", alignStill);
  render();
})();
