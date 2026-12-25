(() => {
  "use strict";
  const words = {
    focus: [
      "Choose a person and run the crop comparison →",
      "사람을 선택해 안전모 확대 비교 직접 실행 →",
      "人物を選び、拡大前後の検出結果を比べる →",
    ],
    title: [
      "Can the model pick out a helmet at this scale?",
      "멀리서도 안전모가 보일까요?",
      "この大きさでヘルメットは見分けられるか",
    ],
    chapter: [
      "Construction & workshop",
      "건설 현장과 작업장",
      "建設現場と作業場",
    ],
    attention: [
      "Start with the person boxes. See how often a model produces one helmet signal, both signals or none. The source has no helmet label for each person.",
      "사진을 나눠 보면 작게 찍힌 사람을 더 찾을 수 있을까요? 안전모 모델이 낸 신호도 함께 비교해 보세요. 이 자료에는 사람별 착용 여부가 기록돼 있지 않습니다.",
      "まず人の枠を確認し、ヘルメットのモデルがどちらか一方を示したか、両方を示したか、どちらも示さなかったかを見比べてください。個人別の着用状況を確認できる正解データはありません。",
    ],
    pre: ["Recorded results", "사전 측정 결과", "事前計算の結果"],
    share: ["Copy link", "링크 복사", "リンクをコピー"],
    shared: ["Link copied", "링크를 복사했습니다", "リンクをコピーしました"],
    manual: ["Copy this address", "주소 직접 복사", "このリンクをコピー"],
    csv: ["All scenes", "전체 장면", "全シーン"],
    saved: [
      "Saved 1,440 rows with reference counts and signals.",
      "상자와 신호를 비교한 1,440행을 저장했습니다.",
      "枠と検出の記録1,440行を保存しました。",
    ],
    layout: ["How to split an image", "사진을 나누는 방법", "画像の分け方"],
    full: ["Full frame", "전체 화면", "画面全体"],
    halves: ["Two halves", "좌우 절반", "左右に2分割"],
    squares: ["Overlap", "중앙 겹침", "中央を重ねる"],
    grid: ["Nine tiles", "9분할", "9分割"],
    times: ["calls per image", "회 추론", "回の推論"],
    once: ["call per image", "회 추론", "回の推論"],
    range: ["Person boxes", "인물 주석 크기", "人物枠の範囲"],
    small: ["Small", "작은 상자", "小さな枠"],
    all: ["All sizes", "전체", "全サイズ"],
    cut: ["Minimum score", "점수 하한", "スコアの下限"],
    sample: ["Scene", "장면", "シーン"],
    site: ["Construction site", "건설 현장", "建設現場"],
    workshop: ["Workshop", "작업장", "作業場"],
    allScenes: ["All 9 scenes", "9개 장면 전체", "全9シーン"],
    order: [
      "The number below each scene ID is its box count. An exclamation mark flags a scene identified before inference.",
      "번호 아래는 주석 상자 수입니다. 느낌표는 추론 전에 표시한 장면입니다.",
      "番号の下は注釈の枠数です。推論前に注意が必要と判断したシーンには「!」を付けました。",
    ],
    selected: ["Reference boxes", "주석 상자", "注釈の枠"],
    outcome: [
      "Person boxes matched",
      "인물 주석과 일치한 검출",
      "人物検出と一致した枠",
    ],
    humanNote: [
      "Matches use IoU ≥ 0.50. The lower bar shows the reference layout. Gains and losses count separate reference boxes.",
      "IoU 0.50 이상을 일치로 셌습니다. 두 막대 중 아래쪽이 비교 기준의 결과입니다. 새로 찾은 상자와 놓치게 된 상자를 각각 셌습니다.",
      "IoU 0.50 以上で一致としました。2本の棒のうち、下が比較対象の結果です。新たに一致した枠と、一致しなくなった枠を別々に集計しました。",
    ],
    relative: ["Compare with", "비교 기준", "比較対象"],
    pairCall: [
      "Two calls on both sides",
      "두 조건 모두 2회 추론",
      "どちらも推論2回",
    ],
    same: ["Same layout", "같은 분할 방식", "同じ分割方法"],
    gains: ["New matches", "새로 일치", "新たに一致"],
    losses: ["Lost matches", "일치에서 제외", "一致しなくなった枠"],
    signals: [
      "Helmet signals near the top of a person box",
      "인물 주석 상단의 안전모 신호",
      "人物枠の上部で得られたヘルメットの検出",
    ],
    note: [
      "Each tile represents a reference box. Tiles are grouped by signal, so positions across rows do not identify the same person. Both and neither need further review.",
      "칸 하나가 주석 상자 하나입니다. 신호별로 묶어 표시하므로 두 줄의 같은 위치가 같은 사람을 뜻하지 않습니다. 두 신호가 겹치거나 모두 없으면 추가 확인이 필요합니다.",
      "1マスが注釈の枠1個に対応します。検出の種類で並べているため、別の行の同じ位置は同一人物を意味しません。両方が出た場合も、どちらも出ない場合も確認が必要です。",
    ],
    helmetOnly: ["Helmet only", "착용 신호만", "着用の検出のみ"],
    noHelmetOnly: ["No-helmet only", "미착용 신호만", "未着用の検出のみ"],
    both: ["Conflicting", "신호 충돌", "両方を検出"],
    neither: ["Neither", "신호 없음", "どちらもなし"],
    precaution: [
      "These signals are unverified. The workbook describes an entire scene. It cannot confirm a violation. A missing signal does not mean a helmet is missing.",
      "신호는 모두 미확인 상태입니다. 장면 전체를 설명하는 표만으로는 개인의 위반 여부를 판단할 수 없습니다. 신호가 없다고 안전모를 쓰지 않은 것으로 볼 수도 없습니다.",
      "いずれの検出も未確認です。シーン全体の記載から個人の違反を判定することはできません。検出がない場合も、ヘルメットを着用していないとは限りません。",
    ],
    spread: [
      "Does the change depend on the scene?",
      "장면에 따라 차이가 날까요?",
      "シーンによって差が出るか",
    ],
    directions: [
      "Each number is the change in person matches from the reference layout. Select a column to see that scene. The cells count boxes, so a zero can include a gain and a loss.",
      "칸마다 비교 기준보다 몇 개 더 일치했는지 표시합니다. 열 제목을 누르면 해당 장면으로 이동합니다. 차이가 0이어도 새로 찾은 상자와 놓친 상자가 있을 수 있습니다.",
      "各マスは、比較対象に対して人物の一致数がどれだけ増減したかを示します。列見出しからシーンを選べます。差が0でも、一致した枠が入れ替わっていることがあります。",
    ],
    omit: [
      "Range after leaving out one scene at a time",
      "한 장면씩 제외했을 때 전체 변화의 범위",
      "1シーンずつ除いた場合の全体の変化幅",
    ],
    sensitivity: [
      "Nine recalculations, each with eight scenes. This describes how much one scene can affect the total. It is not a confidence interval.",
      "장면을 하나씩 빼고 남은 8개 장면의 합을 아홉 번 구했습니다. 한 장면이 합계에 미치는 영향을 보여 줍니다. 신뢰구간으로 해석할 수는 없습니다.",
      "1シーンずつ除き、残り8シーンの合計を9通り計算しました。1シーンが全体に及ぼす影響を示しています。信頼区間ではありません。",
    ],
    comparison: [
      "Compare all four layouts",
      "네 가지 분할 방식 비교",
      "4つの分割方法を比較",
    ],
    detectors: ["Models", "비교 모델", "モデル"],
    proof: ["Assigned signal counts", "신호별 상자 수", "検出別の枠数"],
    matches: ["Matches", "일치 수", "一致した枠"],
    observe: [
      "Choose a column to inspect its results above.",
      "열의 제목을 누르면 해당 결과를 위에서 자세히 볼 수 있습니다.",
      "列の見出しを選ぶと上の表示が切り替わります。",
    ],
    cpu: [
      "CPU time per image",
      "사진 한 장당 CPU 시간",
      "画像1枚あたりの CPU 時間",
    ],
    timing: [
      "Medians over all nine images and three passes, in milliseconds. Changing the scene or score filter does not change these times.",
      "사진 9장을 세 번씩 처리한 27회 측정의 중앙값입니다. 단위는 ms입니다. 장면이나 신뢰도를 바꿔도 이 값은 같습니다.",
      "画像9枚を各3回ずつ処理した計27回の中央値です。単位は ms です。シーンやスコアを変えてもこの数値は変わりません。",
    ],
    method: [
      "How to interpret the data",
      "선정 기준과 신호를 읽는 법",
      "選定方法と検出の読み方",
    ],
    facts: [
      "An image qualifies if it has at least two boxes no taller than 1/9 of the image height, and all boxes pass the strict boundary test. We found 178 such images. One scene supplied 100, so we took the middle candidate in each of nine scenes, choosing the earlier one for even counts.",
      "모든 상자가 경계 안에 있고 사진 높이의 1/9 이하인 상자가 두 개 이상인 후보는 178장이었습니다. 한 장면에서 100장이 나와 장면 9개에서 하나씩 골랐습니다. 파일명 끝 숫자 순으로 가운데 사진을 고르고, 짝수일 때는 가운데 둘 중 앞 사진을 썼습니다.",
      "すべての枠が画像内に収まり、画像の高さの9分の1以下の枠が2個以上ある候補は178枚でした。100枚が同じシーンに集中していたため、9シーンから各1枚を選びました。ファイル名末尾の数値順で中央、偶数なら中央の2件のうち先の画像を用いています。",
    ],
    assign: [
      "We kept detections centered in the upper 40% of a manual person box. Each signal class can occupy a box once. This can place a signal on the wrong person when people bend over or overlap. We make no links across images. The source images and individual coordinates are not distributed here.",
      "검출 중심이 수동으로 그린 사람 상자의 위쪽 40% 안에 들어온 신호를 종류별로 최대 하나씩 연결했습니다. 몸을 숙이거나 서로 겹치면 다른 사람에게 연결될 수 있습니다. 사진 간 인물 연결은 하지 않습니다. 원본과 개별 좌표도 배포하지 않습니다.",
      "検出の中心が手作業で付けた人物枠の上部40%に入る場合に、種類ごとに最大1件を対応付けました。姿勢をかがめたり人が重なったりすると、別の人に対応付けられることがあります。画像をまたいだ人物の照合は行いません。原画像と個別座標は配布しません。",
    ],
    strength: [
      "The person and helmet detectors are separate. Both are run on the same inputs. Their scores need not have the same meaning. We did not measure helmet precision, false alarms or individual compliance.",
      "사람 검출 모델과 안전모 모델에 같은 사진을 따로 입력했습니다. 모델마다 점수의 의미가 다를 수 있습니다. 안전모 탐지 정밀도, 오경보율, 개인별 착용 여부는 평가하지 않았습니다.",
      "人物検出モデルとヘルメット検出モデルには同じ画像を別々に入力しました。スコアの意味はモデルごとに異なる場合があります。ヘルメット検出の適合率、誤報率、個人別の着用状況は評価していません。",
    ],
    try: [
      "Try both helmet models on a different public clip",
      "다른 공개 영상으로 두 안전모 모델 실행",
      "別の公開映像で2つのモデルを試す",
    ],
    running: [
      "These links open a separate clip. Start AI in the next screen to run locally, or choose a video or webcam. Model files download on first use.",
      "아래 링크는 별도의 공사장 영상으로 열립니다. 다음 화면에서 AI를 시작하거나 내 영상과 웹캠을 선택할 수 있습니다. 처음에는 모델 파일을 내려받습니다.",
      "リンク先では別の工事現場の映像が開きます。次の画面で AI を開始するか、手元の動画やウェブカメラを選べます。初回はモデルファイルを取得します。",
    ],
    credits: ["Adapted counts", "가공 집계", "集計・加工"],
    report: ["Methods and results", "실험 방법과 전체 결과", "方法と全結果"],
    paired: ["Two cameras", "두 카메라 비교", "2台のカメラを比較"],
    labels: ["Label audit", "산업현장 주석 검증", "注釈の検証"],
    failed: [
      "The stored results could not be verified. No counts were displayed.",
      "저장된 결과를 확인할 수 없어 수치를 표시하지 않았습니다.",
      "保存した結果を検証できなかったため、件数を表示していません。",
    ],
    loading: ["Checking counts…", "측정 파일 확인 중…", "集計データを確認中…"],
    retry: ["Retry", "다시 시도", "再試行"],
  };
  const root = document.querySelector("#worksite");
  const target =
    "75d720335230268a01af85a604990aafe43f6212a83ad32bc0d9bb1c735fd94f";
  const query = new URL(location.href).searchParams;
  const layouts = ["full", "halves", "squares", "grid"],
    thresholds = [0.15, 0.35, 0.51, 0.65],
    groups = ["small", "all"];
  const codes = ["vehicle", "scale", "rtv4", "ppe", "newppe"];
  const states = ["helmetOnly", "noHelmetOnly", "both", "neither"];
  const pick = (key, items, fallback) =>
    items.find((x) => String(x) === query.get(key)) ?? fallback;
  let view = pick("view", layouts, "squares"),
    cut = pick("cut", thresholds, 0.35),
    scope = pick("scope", groups, "small");
  let baseline = pick("baseline", ["full", "halves"], "full");
  let frame = pick(
      "scene",
      Array.from({ length: 10 }, (_, i) => i),
      0,
    ),
    data,
    failed = false;
  const lang = () =>
    ["ko", "ja"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "en";
  const t = (k) => words[k][{ en: 0, ko: 1, ja: 2 }[lang()]];
  const $ = (id) => document.getElementById("ws-" + id);
  const doc = (key) =>
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/" +
    key +
    (lang() === "en" ? "" : "." + lang()) +
    ".md";
  const sum = (arr) => arr.reduce((a, b) => a + b, 0);
  const name = (key) => data.models.find((m) => m.id === key).name;
  const reference = (j = frame, k = scope) =>
    j
      ? k === "small"
        ? data.scenes[j - 1].small
        : data.scenes[j - 1].references
      : k === "small"
        ? 21
        : 30;
  function url() {
    const next = new URL("worksite.html", location.href);
    next.search = new URLSearchParams({
      lang: lang(),
      view,
      cut: String(cut),
      scope,
      scene: String(frame),
    });
    if (baseline !== "full") next.searchParams.set("baseline", baseline);
    return next;
  }
  function row(key, layout = view) {
    const fields = codes.indexOf(key) < 3 ? data.person : data.signals;
    const r = data.rows.find(
      (s) =>
        s.model === key &&
        s.cut === cut &&
        s.subset === scope &&
        s.layout === layout,
    );
    return {
      median: r.medianUS / 1000,
      ...Object.fromEntries(
        fields.map((k, i) => [k, frame ? r.perScene[frame - 1][i] : r[k]]),
      ),
    };
  }
  function validate(obj) {
    const ok = (value) => {
      if (!value) throw Error("Unverified study");
    };
    const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    ok(
      obj.doi === "10.5281/zenodo.14884208" &&
        obj.license === "CC BY-SA 4.0" &&
        obj.version === "v2" &&
        obj.schema === 1,
    );
    ok(
      obj.rows.length === 160 &&
        obj.scenes.length === 9 &&
        obj.measurements === 1890 &&
        obj.warmups === 10,
    );
    ok(
      equal(
        obj.models.map((v) => v.id),
        codes,
      ) &&
        equal(obj.views, layouts) &&
        equal(obj.thresholds, thresholds) &&
        equal(obj.signals, states),
    );
    ok(equal(obj.costs, [1, 2, 2, 9]));
    ok(
      sum(obj.scenes.map((r) => r.small)) === 21 &&
        sum(obj.scenes.map((r) => r.references)) === 30,
    );
    const seen = new Set();
    for (const r of obj.rows) {
      const key = [r.model, r.layout, r.cut, r.subset].join("|");
      ok(
        !seen.has(key) &&
          codes.includes(r.model) &&
          layouts.includes(r.layout) &&
          thresholds.includes(r.cut) &&
          groups.includes(r.subset),
      );
      seen.add(key);
      const gear = codes.indexOf(r.model) > 2,
        fields = gear ? states : obj.person;
      ok(
        r.perScene.length === 9 &&
          r.references === (r.subset === "small" ? 21 : 30),
      );
      for (let j = 0; j < 9; j++) {
        const info = obj.scenes[j],
          n = r.subset === "small" ? info.small : info.references,
          a = r.perScene[j];
        ok(
          a.length === fields.length &&
            a.every((v) => Number.isInteger(v) && v >= 0 && v <= n),
        );
        if (gear) ok(sum(a) === n);
      }
      fields.forEach((k, i) => ok(r[k] === sum(r.perScene.map((a) => a[i]))));
      ok(Number.isInteger(r.medianUS) && r.medianUS > 0);
    }
    return obj;
  }

  const icon = (v) => {
    const rects = {
      full: [[0, 0, 32, 18]],
      halves: [
        [0, 0, 16, 18],
        [16, 0, 16, 18],
      ],
      squares: [
        [0, 0, 18, 18],
        [14, 0, 18, 18],
      ],
      grid: Array.from({ length: 9 }, (_, i) => [
        ((i % 3) * 32) / 3,
        Math.floor(i / 3) * 6,
        32 / 3,
        6,
      ]),
    };
    return `<svg aria-hidden="true" viewBox="-1 -1 34 20" width="54" height="32">${rects[v].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="currentColor" stroke-width=".8" fill="currentColor" fill-opacity=".13"/>`).join("")}</svg>`;
  };
  function layoutButtons() {
    return `<div class="ws-options" id="ws-params" tabindex="-1"><div class="ws-layout" role="group" aria-label="${t("layout")}">
    ${data.views
      .map(
        (
          v,
          i,
        ) => `<button type="button" id="ws-v-${v}" data-layout="${v}" aria-pressed="${view === v}">${icon(v)}
        <span>${t(v)}<small>${data.costs[i]}${lang() === "en" ? " " : ""}${t(i === 0 ? "once" : "times")}</small></span></button>`,
      )
      .join("")}</div>
    <div class="ws-config"><label>${t("range")}<select id="ws-scope">${groups.map((v) => `<option value="${v}" ${scope === v ? "selected" : ""}>${t(v)}</option>`).join("")}</select></label>
    <label>${t("cut")}<select id="ws-cut">${thresholds.map((v) => `<option value="${v}" ${cut === v ? "selected" : ""}>${v.toFixed(2)}</option>`).join("")}</select></label></div></div>`;
  }
  function caseName(j) {
    return j
      ? `${t(data.scenes[j - 1].place)} · ${data.scenes[j - 1].scene}`
      : t("allScenes");
  }
  function samples() {
    return `<div class="ws-sheet" id="ws-strip">
      <div class="ws-top"><strong>${caseName(frame)}　<span>${t("selected")} ${reference()}</span></strong><small>${t("order")}</small></div>
      <div class="ws-samples" role="group" aria-label="${t("sample")}">
      ${[null, ...data.scenes]
        .map(
          (
            e,
            j,
          ) => `<button type="button" id="ws-s-${j}" data-alert="${flagged.has(e?.scene)}" data-sample="${j}" aria-label="${flagged.has(e?.scene) ? t("mark") + " · " : ""}${caseName(j)} · ${t("selected")} ${reference(j)}" aria-pressed="${j === frame}">
      <small>${j ? e.scene.slice(5) : t("allScenes")}</small>
      <b>${reference(j)}</b></button>`,
        )
        .join("")}</div>
    </div>`;
  }
  function people() {
    return `<div class="ws-sheet ws-people"><div class="ws-top"><h2>${t("outcome")}</h2><span>IoU ≥ 0.50</span></div>
      <p>${t("humanNote")}</p>
      <div class="ws-top ws-choice">
       <div class="ws-legend"><span>${t(view)}</span><span>${t(baseline)}</span></div>
       <label>${t("relative")}<select id="ws-baseline">${["full", "halves"].map((v) => `<option value="${v}" ${v === baseline ? "selected" : ""}>${t(v)}</option>`).join("")}</select></label>
      </div>
      ${view === baseline || (view === "squares" && baseline === "halves") ? `<small class="ws-same">${t(view === baseline ? "same" : "pairCall")}</small>` : ""}
      ${codes
        .slice(0, 3)
        .map((k) => {
          const current = row(k),
            base = row(k, baseline);
          const [gain, lost] =
            baseline === "full"
              ? [current.addedFull, current.missingFull]
              : [current.addedHalf, current.missingHalf];
          const n = reference();
          return `<div class="ws-model" data-people="${k}"><div class="ws-top">
        <b>${name(k)}</b><span>${t("gains")} <strong>+${gain}</strong>　${t("losses")} <strong>${lost ? "−" : ""}${lost}</strong></span></div>
        ${[current, base].map((r, i) => `<div class="ws-meter"><div aria-hidden="true"><i style="width:${(100 * r.matched) / n}%"></i></div><span><span class="ws-sr">${t(i ? baseline : view)}</span><b>${r.matched}</b> / ${n}</span></div>`).join("")}</div>`;
        })
        .join("")}
    </div>`;
  }
  function signals() {
    return `<div class="ws-sheet ws-signals"><h2>${t("signals")}</h2><p>${t("note")}</p>
    ${codes
      .slice(3)
      .map((k) => {
        const r = row(k);
        return `<div class="ws-model" data-gear="${k}">
      <div class="ws-top"><b>${name(k)}</b><small>${t(view)}</small></div>
      <div class="ws-dots" aria-hidden="true" style="--ws-count:${reference()}">
      ${states.map((st) => `<i class="ws-${st}"></i>`.repeat(r[st])).join("")}</div>
      <div class="ws-keys">${states.map((st) => `<span><i class="ws-${st}"></i>${t(st)} <b data-state="${st}">${r[st]}</b></span>`).join("")}</div>
      </div>`;
      })
      .join("")}
    <div class="ws-caveat">${t("precaution")}</div></div>`;
  }
  function spread() {
    const delta = (k) => {
      const parts = (v) =>
        data.rows.find(
          (r) =>
            r.model === k &&
            r.cut === cut &&
            r.subset === scope &&
            r.layout === v,
        ).perScene;
      const base = parts(baseline);
      return parts(view).map((arr, i) => arr[0] - base[i][0]);
    };
    const sign = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0");
    const span = (k) => {
      const cells = delta(k);
      const trials = cells.map((n) => sum(cells) - n);
      return sign(Math.min(...trials)) + " … " + sign(Math.max(...trials));
    };
    return `<div class="ws-sheet ws-spread"><div class="ws-top">
    <h2>${t("spread")}</h2><span>${t("allScenes")} · ${t(baseline)} → ${t(view)} · ${t(scope)} · ${cut.toFixed(2)}</span></div>
    <p>${t("directions")}</p>
    <table id="ws-lattice"><thead><tr><th scope="col">${t("detectors")}</th>
     ${data.scenes.map((s, i) => `<th scope="col"><button aria-label="${caseName(i + 1)}" aria-pressed="${i + 1 === frame}" data-explore="${i + 1}">${s.scene.slice(5)}</button></th>`).join("")}</tr></thead>
    <tbody>${codes
      .slice(0, 3)
      .map(
        (k) => `<tr data-series="${k}"><th scope="row">${name(k)}</th>
      ${delta(k)
        .map(
          (n, i) =>
            `<td class="${i + 1 === frame ? "ws-outline" : ""}"><b class="${n > 0 ? "ws-plus" : n < 0 ? "ws-minus" : "ws-zero"}">${sign(n)}</b></td>`,
        )
        .join("")}</tr>`,
      )
      .join("")}</tbody></table>
    <div class="ws-resample"><strong>${t("omit")}</strong>
     ${codes
       .slice(0, 3)
       .map(
         (k) => `<div>${name(k)} <b data-without="${k}">${span(k)}</b></div>`,
       )
       .join("")}</div>
    <p>${t("sensitivity")}</p></div>`;
  }
  function table(timing = false) {
    return `<div class="ws-sheet ws-table"><div class="ws-top"><h2>${t(timing ? "cpu" : "comparison")}</h2><span>${timing ? "CPU · ms" : caseName(frame)}</span></div>
    <p>${t(timing ? "timing" : "observe")}</p>
    <table id="ws-${timing ? "cost" : "compare"}"><thead><tr><th scope="col">${t("detectors")}</th>
    ${layouts.map((v) => `<th scope="col">${timing ? t(v) : `<button type="button" id="ws-column-${v}" data-jump="${v}" aria-pressed="${v === view}">${t(v)}</button>`}</th>`).join("")}</tr></thead>
    <tbody>${codes
      .map(
        (k, i) => `<tr data-model="${k}"><th scope="row">${name(k)}
    ${timing ? "" : `<small>${t(i < 3 ? "matches" : "proof")}</small>`}</th>
    ${layouts
      .map((v) => {
        const r = row(k, v);
        const val = timing
          ? r.median.toFixed(1)
          : i < 3
            ? `<b>${r.matched}</b> / ${reference()}`
            : `<span class="ws-sequence">${states.map((st) => `<span><i class="ws-${st}"></i><span class="ws-sr">${t(st)}</span>${r[st]}</span>`).join("")}</span>`;
        return `<td class="${v === view ? "ws-current" : ""}">${val}</td>`;
      })
      .join("")}</tr>`,
      )
      .join("")}</tbody></table>
    ${timing ? "" : `<div class="ws-keys ws-keyline">${states.map((st) => `<span><i class="ws-${st}"></i>${t(st)}</span>`).join("")}</div>`}
    </div>`;
  }

  const flagged = new Set(["Video26", "Video29", "Video36"]);
  Object.assign(words, {
    reviewTitle: [
      "What changes if we set three scenes aside?",
      "세 장면을 빼면 결과가 달라질까요?",
      "3シーンを除くと結果はどう変わるか",
    ],
    important: [
      "Why check three scenes?",
      "세 장면을 따로 보는 이유",
      "3シーンを別に見る理由",
    ],
    compareSet: [
      "All nine → remaining six",
      "전체 9장 → 남은 6장",
      "全9枚 → 残り6枚",
    ],
    inspectSet: [
      "Select a scene to view its original results. The three marked with ! are omitted below.",
      "번호를 누르면 해당 장면의 원래 결과를 볼 수 있습니다. 아래 집계에서는 느낌표를 붙인 세 장면을 제외했습니다.",
      "番号を選ぶと、その画像での元の結果を確認できます。以下の集計では「!」の付いた3シーンを除いています。",
    ],
    concern: [
      "One box overlaps a road marker, two overlap behind someone, and one frames part of a person near the camera. Height alone cannot establish distance.",
      "공사 표지판과 겹친 상자, 다른 사람 뒤에서 겹친 상자, 가까운 사람의 머리 주변만 감싼 상자가 있습니다. 상자 높이만으로 거리를 알 수 없습니다.",
      "工事標識と重なる枠、手前の人物の後ろで重なり合う枠、カメラに近い人の頭部付近だけを囲む枠があります。枠の高さだけでは距離は分かりません。",
    ],
    mark: ["Check the annotation", "주석 해석에 주의", "注釈の解釈に注意"],
    observed: [
      "Any helmet-related signal",
      "착용·미착용 중 하나라도 검출",
      "着用・未着用のいずれかを検出",
    ],
    reduced: ["Six scenes", "6개 장면", "6シーン"],
    fixed: [
      "All nine remain in the main result. Before inference we flagged three entire images during a single visual review. This section uses the other six. Changing the layout, minimum score or size filter updates the counts here for the same six images.",
      "주 분석은 9장을 그대로 사용합니다. 추론 전에 육안으로 한 차례 확인하고 해석이 모호한 세 장면을 표시했습니다. 여기서는 해당 사진을 통째로 뺀 6장을 비교합니다. 분할 방식이나 점수 하한, 상자 크기를 바꾸면 같은 6장의 수치가 바뀝니다.",
      "主分析には9枚すべてを使います。推論前に1回目視し、解釈が難しい3シーンに印を付けました。ここでは該当する画像を丸ごと除いた6枚を比較します。分割方法、スコアの下限、枠の大きさを切り替えると、同じ6枚について再集計します。",
    ],
    counts: [
      "Matches in the six scenes",
      "6개 장면에서 일치한 상자",
      "6シーンで一致した枠",
    ],
    groupRange: [
      "Range across 84 choices",
      "84개 조합의 변화 범위",
      "84通りの変化幅",
    ],
    subsets: [
      "How often did the number of matches change?",
      "일치 건수가 달라진 조합은 몇 개일까요?",
      "一致数が変わるのは何通りか",
    ],
    up: ["Higher", "증가", "増加"],
    flat: ["Tied", "동일", "同数"],
    down: ["Lower", "감소", "減少"],
    detail: [
      "We also tried every way to choose six of nine images. The bars count subsets where matches rose, stayed level or fell. They overlap and can contain different numbers of boxes. The range is the smallest and largest change in matched boxes.",
      "9장 중 6장을 고르는 방법은 84가지입니다. 막대는 일치 건수가 증가·유지·감소한 조합 수를, 범위는 일치 건수 변화의 최솟값과 최댓값을 보여 줍니다. 조합마다 주석 수가 다를 수 있고 같은 사진이 여러 번 포함됩니다.",
      "9枚から6枚を選ぶ組み合わせは84通りです。棒は一致数が増加・維持・減少した組み合わせの数、幅は一致数の変化の最小値と最大値です。同じ画像が繰り返し現れ、組み合わせによって枠の数も変わります。",
    ],
    downloadReview: ["All 320 comparisons", "비교 320건 전체", "全320件の比較"],
    sixSaved: [
      "Saved 320 comparisons.",
      "비교 320건을 저장했습니다.",
      "320件の比較を保存しました。",
    ],
    allRows: [
      "Six images, four signal states",
      "6장의 안전모 신호 네 가지",
      "6枚の画像で見る4種類の検出結果",
    ],
    upTo: [
      "Return to input settings",
      "분할 설정으로 돌아가기",
      "分割設定に戻る",
    ],
  });
  const allSix = [];
  for (let i = 0; i < 9; i++)
    for (let j = i + 1; j < 9; j++)
      for (let k = j + 1; k < 9; k++) allSix.push([i, j, k]);
  const entries = new Map();
  const six = () =>
    data.scenes.flatMap((s, i) => (flagged.has(s.scene) ? [] : [i]));
  const keptTotal = (subset = scope) =>
    sum(six().map((i) => reference(i + 1, subset)));
  function sensitivity(
    code,
    threshold = cut,
    subset = scope,
    from = baseline,
    to = view,
  ) {
    const key = [code, threshold, subset, from, to].join("|");
    if (entries.has(key)) return entries.get(key);
    const find = (v) =>
      data.rows.find(
        (r) =>
          r.model === code &&
          r.cut === threshold &&
          r.subset === subset &&
          r.layout === v,
      ).perScene;
    const [before, after] = [find(from), find(to)];
    const keep = six(),
      total = keptTotal(subset);
    const values = {
      model: code,
      cut: threshold,
      subset,
      baseline: from,
      layout: to,
      references: total,
    };
    const count = (rows, i = 0) => sum(keep.map((j) => rows[j][i]));
    if (codes.indexOf(code) < 3) {
      const delta = after.map((r, i) => r[0] - before[i][0]),
        all = sum(delta);
      const changes = allSix.map(
        ([i, j, k]) => all - delta[i] - delta[j] - delta[k],
      );
      Object.assign(values, {
        matchedBase: count(before),
        matchedView: count(after),
        minChange: Math.min(...changes),
        maxChange: Math.max(...changes),
        up: changes.filter((n) => n > 0).length,
        same: changes.filter((n) => n === 0).length,
        down: changes.filter((n) => n < 0).length,
      });
    } else {
      for (const [suffix, rows] of [
        ["Base", before],
        ["View", after],
      ])
        states.forEach((state, i) => {
          values[state + suffix] = count(rows, i);
        });
    }
    entries.set(key, values);
    return values;
  }
  function reviewSummary() {
    const marked = frame && flagged.has(data.scenes[frame - 1].scene);
    return `<div id="ws-highlight">
    <div><b>${t(marked ? "mark" : "important")}</b><p>${t("concern")}</p>
    <a href="#ws-recheck">${t("reviewTitle")} ↓</a></div>
    <div><small>${t("observed")} · ${t(view)} · ${t(scope)} · ${cut.toFixed(2)}</small><small class="ws-allkeep">${t("compareSet")}</small>
      ${codes
        .slice(3)
        .map((k) => {
          const r = sensitivity(k),
            n = reference(0),
            s = data.rows.find(
              (m) =>
                m.cut === cut &&
                m.subset === scope &&
                m.model === k &&
                m.layout === view,
            );
          return `<div>${name(k)} <b data-summary="${k}"><span>${n - s.neither} / ${n}</span> → ${r.references - r.neitherView} / ${r.references}</b></div>`;
        })
        .join("")}
    </div></div>`;
  }
  function review() {
    const sign = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + -n : "0");
    return `<div id="ws-recheck" class="ws-sheet" tabindex="-1">
    <div class="ws-top"><h2>${t("reviewTitle")}</h2>
      <span>${t(baseline)} → ${t(view)} · ${t(scope)} · ${cut.toFixed(2)}</span></div>
    <p>${t("fixed")}</p>
    <small>${t("inspectSet")}</small><div class="ws-flags">
      ${data.scenes
        .map(
          (
            s,
            i,
          ) => `<button type="button" data-explore="${i + 1}" data-flag="${flagged.has(s.scene)}" aria-label="${s.scene} · ${t(flagged.has(s.scene) ? "mark" : "reduced")}">
      <span aria-hidden="true">${flagged.has(s.scene) ? "!" : "✓"}</span> ${s.scene}</button>`,
        )
        .join("")}
    </div>
    <a href="${doc("research/site-labels")}">${t("important")} ↗</a>
    <div class="ws-checkgroup"><h3>${t("subsets")}</h3>
    <p>${t("detail")}</p>
    <div class="ws-choices">
    ${codes
      .slice(0, 3)
      .map((k) => {
        const r = sensitivity(k);
        return `<div data-scan="${k}"><b>${name(k)}</b>
       <small>${t("counts")}</small>
       <div><strong>${r.matchedBase} → ${r.matchedView}</strong> / ${r.references}</div>
       <div class="ws-band" aria-hidden="true">${["up", "same", "down"].map((s) => (r[s] ? `<i class="ws-band-${s}" style="flex:${r[s]}"></i>` : "")).join("")}</div>
       <div class="ws-counts">${["up", "same", "down"].map((s) => `<span><i class="ws-band-${s}"></i>${t(s === "same" ? "flat" : s)} <b>${r[s]}</b></span>`).join("")}</div>
       <small>${t("groupRange")} <b>${sign(r.minChange)} … ${sign(r.maxChange)}</b></small></div>`;
      })
      .join("")}
    </div></div>
    <div class="ws-checkgroup"><h3>${t("allRows")} · ${t("selected")} ${keptTotal()}</h3>
    <div class="ws-review-signals">${codes
      .slice(3)
      .map((k) => {
        const r = sensitivity(k);
        return `<div data-review="${k}"><b>${name(k)}</b>${["Base", "View"]
          .map(
            (suffix, i) => `<div class="ws-two">
         <small>${t(i ? view : baseline)}</small><div class="ws-keys">${states.map((s) => `<span><i class="ws-${s}"></i>${t(s)} <b>${r[s + suffix]}</b></span>`).join("")}</div></div>`,
          )
          .join("")}</div>`;
      })
      .join("")}</div></div>
    <div class="ws-top"><button id="ws-reviewcsv">${t("downloadReview")} · CSV ↓</button><span id="ws-reviewstatus" role="status"></span><a href="#ws-params">${t("upTo")} ↑</a></div>
    </div>`;
  }
  function reviewCSV() {
    const keys = [
      "model",
      "cut",
      "subset",
      "baseline",
      "layout",
      "references",
      "matchedBase",
      "matchedView",
      "minChange",
      "maxChange",
      "up",
      "same",
      "down",
      ...["Base", "View"].flatMap((s) => states.map((v) => v + s)),
    ];
    const lines = [keys.join(",")];
    for (const { model, cut, subset, layout } of data.rows)
      for (const reference of ["full", "halves"]) {
        const r = sensitivity(model, cut, subset, reference, layout);
        lines.push(keys.map((k) => r[k] ?? "").join(","));
      }
    const uri = URL.createObjectURL(
      new Blob([lines.join("\r\n") + "\r\n"], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const anchor = document.createElement("a");
    anchor.download = "construction-sensitivity-320.csv";
    anchor.href = uri;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(uri), 1200);
    $("reviewstatus").textContent = t("sixSaved");
  }

  function render(id) {
    document.title = t("title") + " · Aetherion Edge Vision";
    if (!data) {
      root.innerHTML = `<h1>${t("title")}</h1><p role="status">${t(failed ? "failed" : "loading")}</p>
      ${failed ? `<button id="ws-retry">${t("retry")}</button>` : ""}
      <a href="${doc("docs/site-trial")}">${t("report")} ↗</a>`;
      return;
    }
    const open = $("method")?.open || false;
    root.innerHTML = `<div id="ws-focus">
      <div class="ws-top ws-head"><div><small>${t("chapter")}　/　${t("pre")}</small>
       <h1>${t("title")}</h1><p>${t("attention")}</p>
       <a class="ws-crop-link" href="focus.html?lang=${lang()}&amp;sample=bridge&amp;at=9">${t("focus")}</a></div>
       <div class="ws-tools"><button id="ws-share">${t("share")}</button><button id="ws-csv">${t("csv")} · CSV ↓</button></div>
      </div>
      <div id="ws-output" role="status"></div>
      ${layoutButtons()}${samples()}
      <div class="ws-pair">${people()}${signals()}</div>
      ${reviewSummary()}
      <div class="ws-credit">${t("credits")} · <a href="https://zenodo.org/records/14884208">Waurich et al. (2025) · v2</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></div>
    </div>
    ${spread()}${review()}${table()}${table(true)}
    <div class="ws-sheet ws-try">
      <div><h2>${t("try")}</h2><p>${t("running")}</p></div>
      <div>${codes
        .slice(3)
        .map(
          (k) =>
            `<a href="browser.html?lang=${lang()}&amp;model=${k}&amp;clip=works" data-site-run="${k}">${name(k)} →</a>`,
        )
        .join("")}</div>
    </div>
    <details id="ws-method" class="ws-sheet" ${open ? "open" : ""}><summary>${t("method")}</summary>
      ${["facts", "assign", "strength"].map((k) => `<p>${t(k)}</p>`).join("")}</details>
    <div class="ws-end"><a href="${doc("docs/site-trial")}">${t("report")} ↗</a>
    <a href="${doc("research/site-labels")}">${t("labels")} ↗</a>
    <a href="campus.html?lang=${lang()}">${t("paired")} →</a><a href="outputs/site-trial.json">JSON ↓</a></div>
    <span id="ws-announce" role="status" class="ws-sr"></span>`;
    if (id && document.getElementById(id))
      document.getElementById(id).focus({ preventScroll: true });
  }
  function apply(id) {
    history.replaceState(history.state, "", url());
    render(id);
    $("announce").textContent = [
      t(view),
      t("relative") + " " + t(baseline),
      caseName(frame),
      t(scope),
      t("selected") + " " + reference(),
      t("cut") + " " + cut,
    ].join(", ");
  }
  function showMatches(id) {
    window.showResult?.(root.querySelector("[data-people]"), $(id));
  }
  async function copy() {
    const text = url().href;
    try {
      await navigator.clipboard.writeText(text);
      brief($("output"), t("shared"), $("share"));
    } catch {
      const el = document.createElement("input");
      brief($("output"), "");
      $("output").textContent = t("manual");
      el.readOnly = true;
      el.value = text;
      el.setAttribute("aria-label", t("manual"));
      $("output").append(el);
      el.select();
    }
  }
  function download() {
    const labels = [
      "model",
      "scene",
      "layout",
      "cut",
      "subset",
      "reference",
      ...data.person,
      ...states,
    ];
    const csv = [labels.join(",")];
    for (const r of data.rows)
      r.perScene.forEach((values, i) => {
        const fields = codes.indexOf(r.model) < 3 ? data.person : states;
        const entry = {
          ...r,
          scene: data.scenes[i].scene,
          reference: reference(i + 1, r.subset),
        };
        const idx = (key) => fields.indexOf(key);
        csv.push(
          labels
            .map((key, j) =>
              j < 6 ? entry[key] : idx(key) < 0 ? "" : values[idx(key)],
            )
            .join(","),
        );
      });
    const path = URL.createObjectURL(
      new Blob([csv.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.download = "construction-pairs-1440.csv";
    a.href = path;
    a.click();
    setTimeout(() => URL.revokeObjectURL(path), 1200);
    brief($("output"), t("saved"), $("csv"));
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const v = b.dataset;
    if (layouts.includes(v.layout) || layouts.includes(v.jump)) {
      view = v.layout || v.jump;
      apply("ws-v-" + view);
      if (v.jump)
        root.querySelector(".ws-options").scrollIntoView({ block: "start" });
      else showMatches("v-" + view);
    } else if (v.explore && /^[1-9]$/.test(v.explore)) {
      frame = Number(v.explore);
      apply("ws-s-" + frame);
      $("strip").scrollIntoView({ block: "start" });
    } else if (v.sample && /^[0-9]$/.test(v.sample)) {
      frame = Number(v.sample);
      apply(b.id);
    } else if (b.id === "ws-share") copy();
    else if (b.id === "ws-csv") download();
    else if (b.id === "ws-reviewcsv") reviewCSV();
    else if (b.id === "ws-retry") load();
  });
  root.addEventListener("keydown", (e) => {
    const btn = e.target.closest("[data-sample]");
    if (!btn) return;
    const p = {
      Home: 0,
      End: 9,
      ArrowRight: Math.min(9, Number(btn.dataset.sample) + 1),
      ArrowLeft: Math.max(0, Number(btn.dataset.sample) - 1),
    }[e.key];
    if (typeof p === "number") {
      e.preventDefault();
      frame = p;
      apply("ws-s-" + p);
      document.getElementById("ws-s-" + p).scrollIntoView({ block: "nearest" });
    }
  });
  root.addEventListener("change", (e) => {
    if (e.target.id === "ws-cut" && thresholds.includes(+e.target.value))
      cut = +e.target.value;
    else if (
      e.target.id === "ws-baseline" &&
      ["full", "halves"].includes(e.target.value)
    )
      baseline = e.target.value;
    else if (e.target.id === "ws-scope" && groups.includes(e.target.value))
      scope = e.target.value;
    else return;
    apply(e.target.id);
    if (e.target.id !== "ws-baseline") showMatches(e.target.id.slice(3));
  });
  async function load() {
    failed = false;
    render();
    try {
      const response = await fetch("outputs/site-trial.json", {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-cache",
      });
      if (!response.ok) throw Error();
      const bytes = await response.arrayBuffer();
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
      if (
        Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("") !==
        target
      )
        throw Error();
      data = validate(JSON.parse(new TextDecoder().decode(bytes)));
    } catch {
      failed = true;
    }
    render();
  }
  addEventListener("visionlanguage", () => render());
  load();
})();
