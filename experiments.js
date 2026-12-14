(async () => {
  const $ = (id) => document.getElementById(id);
  const [world, action, ppe, db] = await Promise.all(
    ["world", "extension", "safety", "catalogue"].map(async (name) => {
      const r = await fetch("outputs/" + name + ".json");
      if (!r.ok) throw Error(name);
      return r.json();
    }),
  );
  const t = (en, ko, ja) =>
    ({ en, ko, ja })[document.documentElement.lang] || en;
  const pct = (n) => (n * 100).toFixed(1) + "%";
  const table = (header, rows) =>
    '<div class="scroll"><table><tr>' +
    header.map((h) => "<th>" + h + "</th>").join("") +
    "</tr>" +
    rows
      .map(
        (row) =>
          "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</table></div>";
  const results = [0, 1].map((i) =>
    ["tp", "fp", "fn"].map((k) =>
      ppe.rows.reduce((s, r) => s + (r.detectors[i][k] || 0), 0),
    ),
  );
  let tick = 30,
    playing = false;
  function render() {
    const saved = ["tracker", "condition", "angle", "query"].map(
      (id) => $(id)?.value,
    );
    $("studio").innerHTML =
      `<div><div class="readout">RESEARCH　 /　 21—30</div><h1>${t("Motion and detection", "동작과 검출 실험", "動作と検出の実験")}</h1><a href="range.html">${t("Compare six detection methods", "검출 방식 6종 비교", "6種類の検出手法を比較")} ↗</a>　<a href="browser.html?model=rf&clip=works">RF-DETR Nano · Browser ↗</a></div>
<section class="card2 pad"><div class="flex"><h2>${t("Crossing paths", "교차 보행 추적", "交差する歩行者")}</h2><span class="readout">${t("Synthetic · precomputed", "합성 · 사전 계산", "合成・事前計算")} · 10 Hz</span></div>
<canvas id="world" width="1200" height="360"></canvas>
<div class="flex"><button class="primary" id="run" aria-label="Play / Pause"></button><input id="clock" type="range" min="0" max="119" aria-label="Time"><output id="time"></output>
<select id="tracker" aria-label="Tracker"><option>IoU</option><option selected>IoU + velocity</option></select>
<label>${t("View angle", "시점 회전", "視点の回転")} <input id="angle" type="range" min="-65" max="65" value="28"></label></div>
<p>${t("Left: 3D ground truth. Right: tracked boxes after simulated misses. Rotation changes only the left view.", "왼쪽은 3D 정답, 오른쪽은 검출 누락을 모사한 추적 결과입니다. 회전은 왼쪽에만 적용됩니다.", "左は3D正解、右は検出漏れを模擬した追跡結果です。回転は左側のみに反映します。")}</p>
${table(
  ["TrackEval", "HOTA", "IDF1"],
  world.scores.map((s, i) => [
    i ? "IoU + velocity" : "IoU",
    pct(s.HOTA),
    pct(s.IDF1),
  ]),
)}</section>
<div class="two"><section class="card2 pad"><h2>${t("Falls · 24 additional clips", "쓰러짐 · 추가 영상 24편", "転倒・追加映像24本")}</h2>
<select id="condition" aria-label="Condition">${action.scores
        .filter((r) => r.model === "rule")
        .map(
          (r) =>
            "<option>" +
            r.hz +
            " Hz · " +
            pct(r.mask) +
            " " +
            t("mask", "가림", "遮蔽") +
            "</option>",
        )
        .join("")}</select><div id="scores"></div>
<p>${t("12 falls and 12 daily activities. Same three test participants, new clips. Clip labels only.", "쓰러짐과 일상 동작 각 12편. 기존 평가 대상자 3명의 다른 영상입니다. 영상 단위 판정입니다.", "転倒と日常動作各12本。同じ評価対象者3人の別映像です。映像単位の判定です。")}</p><a href="outputs/extension.json">GMDCSA-24 · JSON ↗</a></section>
<section class="card2 pad"><h2>${t("Missing helmets · 200 images", "안전모 미착용 · 200장", "ヘルメット未着用・200枚")}</h2>
${table(
  ["PPE", "TP", "FP", "FN", "F1"],
  results.map(([a, b, c], i) => [
    i ? "YOLO26s" : "YOLO11n",
    a,
    b,
    c,
    pct((2 * a) / (2 * a + b + c)),
  ]),
)}
<p>${t("Separate CNN on annotated crops only. 438 of 473 correct. Detector training overlap is unknown.", "정답 영역만 분류한 별도 CNN은 473개 중 438개 정답입니다. 탐지기 학습 자료와의 중복 여부는 미확인입니다.", "正解領域のみを分類した別のCNNは473件中438件正解。検出器の学習データとの重複は未確認です。")}</p><a href="outputs/safety.json">Construction-PPE · JSON ↗</a></section></div>
<section class="card2 pad"><h2>GMDCSA-24　/　160</h2><p>${t("Source links only. Search metadata by action or object. Opening a result contacts GitHub.", "원본 링크 목록입니다. 행동·물체 태그를 검색하세요. 선택 시 GitHub로 이동합니다.", "原本へのリンク集です。動作・物体タグで検索できます。選択時にGitHubに移動します。")}</p>
<input id="query" type="search" placeholder="${t("fall, sit, bed…", "쓰러짐, 앉기, 침대…", "転倒、着座、ベッド…")}"> <output id="total"></output><div id="clips"></div><p><a href="https://zenodo.org/records/12921216">Alam et al. · v2.0 · CC BY 4.0 ↗</a></p></section>`;
    ["tracker", "condition", "angle", "query"].forEach((id, i) => {
      if (saved[i] != null) $(id).value = saved[i];
    });
    $("clock").value = tick;
    $("condition").onchange = () => {
      const i = $("condition").selectedIndex * 4;
      $("scores").innerHTML = table(
        ["5 / 2.5 Hz", "TP", "FP", "FN", t("Hold", "보류", "保留")],
        action.scores
          .slice(i, i + 4)
          .map((r) => [r.model, r.tp, r.fp, r.fn, r.hold]),
      );
    };
    $("condition").onchange();
    $("query").oninput = () => {
      const tags = {
        fall: "쓰러짐 낙상 전도 転倒",
        adl: "일상 日常",
        sit: "앉기 着座 座る",
        bed: "침대 ベッド",
        stand: "서기 立つ",
        walk: "보행 걷기 歩行",
        chair: "의자 椅子",
        pick: "줍기 拾う",
        side: "옆 側面",
        forward: "앞 前方",
        back: "뒤 後方",
      };
      const terms = $("query").value.toLowerCase().trim().split(/\s+/);
      const rows = db.items.filter((r) =>
        terms.every((q) =>
          [
            r.path,
            ...r.tags,
            ...[...r.tags, r.path.includes("/Fall/") ? "fall" : "adl"].map(
              (k) => tags[k],
            ),
          ]
            .join(" ")
            .toLowerCase()
            .includes(q),
        ),
      );
      $("total").textContent = rows.length + " / 160";
      $("clips").replaceChildren(
        ...rows.map((r) => {
          const a = document.createElement("a");
          a.href =
            "https://github.com/" +
            db.repo +
            "/blob/" +
            db.rev +
            "/" +
            encodeURI(r.path);
          a.textContent = r.path + " ↗";
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          return a;
        }),
      );
    };
    $("query").oninput();
    $("run").onclick = () => {
      playing = !playing;
      draw();
    };
    $("clock").oninput = () => {
      tick = +$("clock").value;
      draw();
    };
    $("angle").oninput = $("tracker").onchange = draw;
    draw();
  }
  function draw() {
    const f = world.frames[tick],
      c = $("world").getContext("2d"),
      angle = ($("angle").value * Math.PI) / 180;
    c.clearRect(0, 0, 1200, 360);
    const project = (x, z, y = 0) => [
      300 + 28 * (x * Math.cos(angle) + (z - 13) * Math.sin(angle)),
      200 + 16 * ((z - 13) * Math.cos(angle) - x * Math.sin(angle)) - 27 * y,
    ];
    const line = (p, q, color = "#243c52", w = 1) => {
      c.beginPath();
      c.moveTo(...p);
      c.lineTo(...q);
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    };
    for (let i = -7; i <= 7; i++) line(project(i, 9), project(i, 18));
    for (let i = 9; i <= 18; i++) line(project(-7, i), project(7, i));
    const tint = (i) => "hsl(" + ((i * 137) % 360) + " 85% 70%)";
    f.world.forEach(([x, z], i) => {
      const color = tint(i + 1);
      line(project(x, z, 0.4), project(x, z, 1.2), color, 14);
      c.fillStyle = color;
      c.beginPath();
      c.arc(...project(x, z, 1.7), 6, 0, 7);
      c.fill();
      for (const s of [-1, 1])
        line(
          project(x, z, 0.6),
          project(x + s * 0.24 * Math.sin(tick * 0.5), z),
          color,
          4,
        );
    });
    line([600, 0], [600, 360]);
    c.font = "16px monospace";
    c.fillStyle = "#96afc5";
    c.fillText("01   WORLD   /   8", 18, 27);
    c.fillText("02   TRACKS   /   " + $("tracker").value, 620, 27);
    c.translate(600, 12);
    c.scale(0.625, 0.625);
    for (const [id, x, y, r, b] of f.tracks[$("tracker").selectedIndex]) {
      c.strokeStyle = c.fillStyle = tint(id);
      c.lineWidth = 3;
      c.strokeRect(x, y, r - x, b - y);
      c.font = "22px monospace";
      c.fillText("#" + id, x, y - 7);
    }
    c.resetTransform();
    $("clock").value = tick;
    $("time").textContent = (tick / 10).toFixed(1) + " s";
    $("run").textContent = playing ? "Ⅱ" : "▶";
  }
  render();
  window.addEventListener("visionlanguage", render);
  setInterval(() => {
    if (playing) {
      tick = (tick + 1) % 120;
      draw();
    }
  }, 100);
})().catch((e) => {
  document.getElementById("studio").textContent =
    "Data unavailable · " + e.message;
});
