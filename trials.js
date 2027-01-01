(async () => {
  if (document.documentElement.hasAttribute("data-vision-start")) return;
  const panel = document.createElement("div");
  panel.id = "trials";
  panel.setAttribute("translate", "no");
  document.querySelector("footer").before(panel);
  const t = (en, ko, ja) => ({ ko, ja })[document.documentElement.lang] || en;
  const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "—");
  const options = (values, idx) =>
    values
      .map(
        (v, i) =>
          `<option value="${i}" ${idx === i ? "selected" : ""}>${v}</option>`,
      )
      .join("");
  let metric = 0,
    condition = 0,
    group = 2,
    scale,
    pose;
  let variant = 0,
    events;
  function eventCard() {
    const entry = events[variant],
      names = ["instant", "persistent"];
    const labels = [
      t("One frame", "순간 자세", "単一フレーム"),
      t("Three consecutive", "3회 연속", "3回連続"),
    ];
    const actions = [
      ["Fall backwards", t("Fall backward", "뒤로 넘어짐", "後方へ転倒")],
      ["Fall forward", t("Fall forward", "앞으로 넘어짐", "前方へ転倒")],
      ["Fall left", t("Fall left", "왼쪽 넘어짐", "左へ転倒")],
      ["Fall right", t("Fall right", "오른쪽 넘어짐", "右へ転倒")],
      [
        "Fall sitting",
        t("Fall while seated", "앉은 상태에서 넘어짐", "座位から転倒"),
      ],
      ["Sit down", t("Sit down", "앉기", "着席")],
      ["Kneel", t("Kneel", "무릎 꿇기", "ひざをつく")],
      ["Pick up object", t("Pick up an object", "물건 줍기", "物を拾う")],
      ["Hop", t("Hop", "뛰어오르기", "ジャンプ")],
      ["Walk", t("Walk", "걷기", "歩行")],
    ];
    const values = [
      t("Precision", "정밀도", "適合率"),
      t("Recall", "재현율", "再現率"),
      t("False alarms", "오경보", "誤報"),
      t("Misses", "미탐", "見逃し"),
      t("Median lag¹", "지연 중앙값¹", "遅れの中央値¹"),
      t("Held frames", "보류 프레임", "保留フレーム"),
    ];
    const title = t(
      "First alarm per clip",
      "영상별 첫 경보",
      "各映像の最初のアラート",
    );
    return `<section id="eventPanel"><strong>03　/　 CAUCAFall v4 · 19,939 ${t("labeled rows", "라벨 행", "ラベル付きデータ")}</strong><div class="intro"><h2>${title}</h2>
<select id="eventPick" aria-label="${title}">${options(["1×", "4×", "1× + 35%", "4× + 35%"], variant)}</select></div>
<div class="trialGrid"><div><div class="resultTable"><b>${t("Event", "이벤트", "イベント")}</b><b>${labels[0]}</b><b>${labels[1]}</b>
${values
  .map(
    (v, i) =>
      `<span>${v}</span>` +
      names
        .map((method) => {
          const {
            eventTP: tp = 0,
            eventFP: fp = 0,
            eventFN: fn = 0,
            held = 0,
            frames,
            medianIndexLag,
          } = entry.metrics[method];
          return `<b>${[pct(tp, tp + fp), pct(tp, tp + fn), fp, fn, medianIndexLag ?? "—", pct(held, frames)][i]}</b>`;
        })
        .join(""),
  )
  .join("")}</div>
<p>${t("Only the first alert counts. An early alert is false and consumes the opportunity to detect a later fall. ¹Lag is measured in source frame indices for matched events. 4× samples every fourth index. 35% masks lower keypoints.", "첫 경보만 평가합니다. 넘어지기 전 경보가 울리면 오경보와 이후 쓰러짐 미탐을 함께 기록합니다. ¹지연은 일치한 사건의 원본 프레임 번호 차이입니다. 4×는 4프레임마다 분석하고 35%는 화면 아래쪽 관절을 가립니다.", "各映像の最初の通知だけを評価します。転倒前に通知すると誤報となり、その後の転倒も見逃しとなります。¹遅れは検出できた事例のフレーム番号の差です。4×は4フレームごとに評価し、35%は画面下部の関節を隠します。")}</p><a href="outputs/frame-trial.json">JSON ↗</a></div>
<div><b>${t("Clips with any alert out of ten", "행동별 경보 발생 영상 수 · 각 10편", "アラートが出た映像数（各10本）")}</b><p>${labels[0]} / ${labels[1]}</p>
${actions
  .map(([k, label]) => {
    const a = entry.actions[k];
    return `<div class="actionRow"><span>${label}</span>${names.map((name, i) => `<div><i style="width:${a["alerts_" + name] * 10}%"></i></div><b>${a["alerts_" + name]}</b>`).join("")}</div>`;
  })
  .join("")}</div></div></section>`;
  }
  let unavailable = false;
  function draw() {
    if (!scale || !pose) {
      panel.textContent = unavailable
        ? t(
            "Results unavailable",
            "평가 결과를 불러올 수 없습니다",
            "評価結果を読み込めません",
          )
        : t(
            "Loading recorded results…",
            "측정 결과를 불러오는 중…",
            "計測結果を読み込んでいます…",
          );
      return;
    }
    const names = ["YOLO26n", "YOLO26s", "YOLO26s + ROI"];
    const metrics = [
      t("Small-person recall", "작게 찍힌 사람의 재현율", "小さな人物の再現率"),
      t("Precision", "정밀도", "適合率"),
      t("Recall", "재현율", "再現率"),
      t("False positives", "오탐 수", "誤検出数"),
      t("CPU median", "CPU 처리 시간 중앙값", "CPU処理時間の中央値"),
    ];
    const groups = Object.keys(pose.results);
    const row = pose.results[groups[group]][condition];
    const labels = [
      t("Instant", "순간 자세", "単一フレーム"),
      "TCN",
      t("Trajectory", "궤적", "軌跡"),
    ];
    const count = (a) => Object.values(a).reduce((x, y) => x + y, 0);
    const n = count(row.instant);
    const cards = scale.summary.map(
      ({ tp, fp, fn, small, miss, ms }) =>
        [
          pct(small, small + miss),
          pct(tp, tp + fp),
          pct(tp, tp + fn),
          String(fp),
          ms + " ms",
        ][metric],
    );
    const max = metric < 3 ? 100 : Math.max(...cards.map(parseFloat));
    const scope = t("Subject 4", "대상자 4", "被験者4");
    const sources = [
      scope + " · 37",
      scope + " · " + t("13 additional clips", "추가 13편", "追加13本"),
      "CAUCAFall · 100",
      "CAUCAFall · " +
        t(
          "Backward fall + 3 daily actions · 40",
          "뒤로 넘어짐과 일상 행동 3종 · 40",
          "後方転倒と日常動作3種 · 40",
        ),
    ];
    const filters = ["5 Hz", "2.5 Hz", "5 Hz + 35%", "2.5 Hz + 35%"];
    const title = t("Research results", "연구 결과", "研究結果");
    panel.innerHTML = `<div class="intro"><h2>${title}</h2><strong>${t("OFFLINE EVALUATION", "사전 평가", "事前評価")}</strong></div>
<div class="trialGrid"><section><strong>01　/　 COCO 2017</strong>
<h2>${t("Small people in the distance", "원거리 소형 인물 검출", "小さく写る人物の検出")}</h2>
<select id="metricPick" aria-label="${title}">${options(metrics, metric)}</select>
${cards.map((value, i) => `<div class="resultRow"><b>${names[i]}</b><output>${value}</output><div><i style="width:${(parseFloat(value) / max) * 100}%"></i></div></div>`).join("")}
<p>${t("300 images · 764 person boxes smaller than 32² px. ROI adds one crop when the model finds uncertain small objects. Inspect the cost in false positives and CPU time.", "300장 중 면적이 1,024픽셀 미만인 사람 박스 764개를 평가했습니다. ROI는 불확실한 작은 후보가 있을 때 한 구역을 확대합니다. 오탐 수와 CPU 시간도 함께 확인하세요.", "300枚の画像で面積が1,024ピクセル未満の人物枠764個を評価しました。ROIは小さく不確かな候補があるときに1か所を拡大します。誤検出数と処理時間も比較できます。")}</p>
<a href="outputs/scale-trial.json">JSON ↗</a></section>
<section><strong>02　/　 GMDCSA-24 + CAUCAFall v5</strong><h2>${t("Fall detection by clip", "영상별 쓰러짐 판정", "映像ごとの転倒判定")}</h2>
<select id="studyPick" aria-label="${t("Dataset", "데이터셋", "データセット")}">${options(sources.slice(0, groups.length), group)}</select>
<select id="maskPick" aria-label="${t("Condition", "실험 조건", "評価条件")}">${options(filters, condition)}</select>
<div class="resultTable methods"><b>${n} ${t("clips", "편", "本")}</b><b>${labels[0]}</b><b>${labels[1]}</b><b>${labels[2]}</b>
${[metrics[1], metrics[2], metrics[3], t("Hold rate", "보류율", "保留率")].map((m, i) => `<span>${m}</span>` + [row.instant, row.temporal, row.trajectory].map((a) => `<b>${[pct(a.tp, a.tp + a.fp), pct(a.tp, a.tp + a.fn + a.holdPos), a.fp, pct(a.holdPos + a.holdNeg, n)][i]}</b>`).join("")).join("")}</div>
<p>${t("Trajectory uses the whole clip. 35% hides keypoints in the lower part of the frame. Recall includes held positives. These are clip labels, with no event timestamps.", "궤적 모델은 영상 전체를 사용합니다. 35% 조건은 화면 아래쪽 35%의 관절 좌표를 가립니다. 재현율 분모에는 보류한 양성도 포함합니다. 영상 단위 판정이며 사건 시각 정보는 없습니다.", "軌跡モデルは映像全体を使います。35%の条件では画面下部35%の関節を隠します。再現率の分母には保留した陽性例も含みます。映像単位の評価で、発生時刻の情報はありません。")}</p>
<a href="outputs/temporal-trial.json">JSON ↗</a></section></div>${eventCard()}`;
    for (const id of ["metricPick", "studyPick", "maskPick", "eventPick"])
      document.getElementById(id).onchange = (e) => {
        const v = +e.target.value;
        if (id === "eventPick") variant = v;
        if (id === "metricPick") metric = v;
        if (id === "studyPick") group = v;
        if (id === "maskPick") condition = v;
        draw();
        document.getElementById(id).focus({ preventScroll: true });
      };
  }
  addEventListener("visionlanguage", draw);
  panel.setAttribute("aria-busy", "true");
  draw();
  try {
    [scale, pose, events] = await Promise.all(
      ["scale", "temporal", "frame"].map((k) =>
        fetch("outputs/" + k + "-trial.json").then((r) => r.json()),
      ),
    );
    draw();
  } catch {
    unavailable = true;
    scale = undefined;
    draw();
  } finally {
    panel.setAttribute("aria-busy", "false");
  }
})();
