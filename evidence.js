(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const titlePrefix = document.title.startsWith("[Offline] ")
    ? "[Offline] "
    : "";
  const t = (en, ko, ja) => ({ ko, ja })[document.documentElement.lang] || en;
  // The Korean column is in the initial, script-independent HTML.
  const text = {
    jumpInputs: ["04　Browser input", "04　ブラウザー入力"],
    jumpShape: ["05　Aspect ratio", "05　縦横比"],
    shapeTag: ["Follow-up analysis", "追加分析"],
    shapeHeading: ["What about 16:9 video?", "16:9の映像でも差が出る？"],
    shapeLead: [
      "Only 8 of the 300 photos were close to 16:9. Choose the aspect ratio of the original photos to compare the two input paths.",
      "評価用の300枚のうち、16:9に近い写真は8枚だけでした。元の写真の縦横比を選び、2通りの入力方法で結果がどう変わるか比べてください。",
    ],
    portraitShape: ["Portrait", "縦長"],
    standardShape: ["Square to landscape", "正方形から横長"],
    wideShape: ["Wide", "ワイド"],
    nearShape: ["Of those, 16:9 ±1%", "うち16:9 ±1%"],
    shapeFailure: [
      "Could not load the aspect ratio breakdown.",
      "縦横比別の集計を読み込めませんでした。",
    ],
    shapeLimit: [
      "Width divided by height defines three groups. The ratios are below 1, from 1 up to but excluding 1.6, and 1.6 or above. The last button shows a subset of the third group within 1% of 16:9. This analysis reuses the same photos. Scene content and resolution vary too, so these counts cannot isolate the effect of aspect ratio. Camera footage needs separate testing.",
      "横幅を高さで割った値が1未満、1以上1.6未満、1.6以上の3組に分けました。最後のボタンは3組目のうち、16:9との相対差が1%以内の写真だけを表示します。同じ写真を分類し直したもので、被写体や解像度も異なるため、縦横比だけの影響は判断できません。実際のカメラ映像での検証が必要です。",
    ],
    shapeJson: ["Counts by aspect ratio (JSON)", "縦横比別の集計（JSON）"],
    returnInputs: ["Back to all photos ↑", "全画像の比較に戻る ↑"],
    brief: ["Read the research note →", "実験の概要を読む →"],
    eyebrow: ["Model evaluation", "モデル評価"],
    title: ["Where the models disagree", "2つのモデルで判定が分かれる瞬間"],
    jumpFrame: ["01　Inspect a box", "01　検出枠を比較"],
    jumpQuality: ["03　Image quality", "03　入力画質"],
    sensitivity: ["Input sensitivity", "入力条件別の再評価"],
    qualityHeading: [
      "How many detections survive a loss of detail?",
      "画質が落ちると、どれだけ見逃すのか",
    ],
    qualityLead: [
      "We changed the inputs on the same 300 evaluation images. Compare each of three fixed score settings against its original result. We did not measure camera distance.",
      "先ほどの評価画像300枚を使い、入力条件だけを変えました。3通りのスコアしきい値を固定して、元の画像の結果と比べます。撮影距離の違いを測る実験ではありません。",
    ],
    half: ["Half width and height", "縦横を半分に縮小"],
    jpeg: ["JPEG compression", "JPEG圧縮"],
    both: ["Resize then compress", "縮小後に圧縮"],
    geometry: ["Swap resize methods", "リサイズ方法を入れ替え"],
    qualityError: [
      "Could not load the image quality results.",
      "画質実験の結果を読み込めません。",
    ],
    qualityFoot: [
      "Gray bars show the original, colored bars the modified input. Recall covers 697 small people. False positives include all sizes. The 95% intervals describe the change, using 5,000 paired image bootstrap draws.",
      "灰色は元の画像、色付きの棒は変更後です。再現率の対象は小さく写った人物697件、誤検出は全サイズです。変化量の95%区間は画像をペアにして5,000回再抽出した結果です。",
    ],
    qualityMethod: ["Method and limits", "再評価の方法と限界"],
    qualityLimit: [
      "We designed this exploratory check after seeing the original results. Variants reuse the same images and do not enlarge the sample. Intervals are marginal, without adjustment for multiple comparisons. The study does not cover frame rate or video codecs.",
      "元の評価結果を見た後に設計した探索的な実験です。加工前後で同じ写真を使うため、標本数は増えません。区間は条件ごとに求め、多重比較の補正はしていません。フレームレートや動画コーデックの影響は測っていません。",
    ],
    qualityData: ["Measurements by input condition", "入力条件別の測定値"],
    jumpStudy: ["02　Recall vs false positives", "02　再現率と誤検出"],
    intro: [
      "Compare two predictions for the same truck against a hand-drawn box. The footage is real. The detections were computed in advance.",
      "同じトラックを囲んだ2つの検出枠を、人が付けた正解枠と見比べます。公開映像に事前解析の結果を重ねています。",
    ],
    replay: ["Precomputed", "事前解析"],
    manual: ["Reference", "正解枠"],
    dots: [
      "Left dot · YOLO11n　 Right dot · YOLO26n　 ● Match　○ Miss",
      "左がYOLO11n、右がYOLO26nです。● 一致　○ 基準未満",
    ],
    retry: ["Try again", "再試行"],
    sampleLink: ["Back to samples", "サンプルに戻る"],
    truck: ["One truck · 10 frames", "1台のトラック、10フレーム"],
    frameTitle: ["Why didn’t it count?", "検出したのに不正解？"],
    initial: [
      "In frame 112, the YOLO26n box has an IoU of 0.4998. What changes if you lower the threshold to 0.49?",
      "フレーム112では、YOLO26nが検出した枠のIoUは0.4998です。しきい値を0.49に下げると、判定はどう変わるでしょうか。",
    ],
    reset: ["Reset", "初期化"],
    jumpDiff: ["Next disagreement →", "判定が分かれた次のコマへ →"],
    overlap: ["Overlap threshold · IoU", "重なりのしきい値 · IoU"],
    live: ["Open this frame in the demo ↗", "この場面をデモで開く ↗"],
    share: ["Copy link", "リンクをコピー"],
    method1: ["How we scored the ten frames", "10フレームの評価方法と限界"],
    scoreRule: [
      "For truck predictions with a score of at least 0.25, we show the box with the most overlap with the hand-drawn reference. IoU divides the area the boxes share by the total area they cover.",
      "検出スコアが0.25以上のトラックのうち、正解枠と最もよく重なる候補を表示します。IoUは、2つの枠の重なった面積を、両方の枠が覆う面積で割った値です。",
    ],
    sample: [
      "We inspected one vehicle every 0.8 seconds. False positives elsewhere were not scored. Moving the threshold re-scores the recorded boxes without running the models again.",
      "同じ車両を0.8秒ごとに10回確認しました。ほかの車両の誤検出は評価していません。しきい値を変えると、保存済みの検出枠を再採点します。モデルは再実行しません。",
    ],
    reference: ["Reference boxes", "正解枠データ"],
    boxes: ["Predicted boxes", "検出枠データ"],
    offline: ["Offline study", "オフライン実験"],
    holdTitle: [
      "What does finding more small people cost?",
      "小さく写った人物を多く見つけると、誤検出はどれだけ増える？",
    ],
    holdIntro: [
      "We set score thresholds on 300 photos and tested them on 300 other photos. Compare the results for the 697 small person boxes in the second set.",
      "300枚の画像でしきい値を決め、別の300枚で評価しました。評価用の画像に小さく写った人物697件のうち、それぞれのモデルが何件見つけたかを比較できます。",
    ],
    test: ["300 held-out images", "評価用の300枚"],
    people: [
      "1,353 person boxes · 697 small",
      "人物の正解枠1,353件のうち小さい枠697件",
    ],
    shared: ["Same score cutoff", "同じしきい値"],
    calibrated: ["Tune for false positives", "誤検出数に合わせて調整"],
    development: ["300 development images", "調整用の300枚"],
    cost: ["How did we set the cutoff?", "しきい値の決め方"],
    choose: [
      "At a cutoff of 0.35, YOLO26s produced 113 false positives. For RT-DETRv4-S we searched in steps of 0.01 for the lowest cutoff that stayed within this limit.",
      "YOLO26sはしきい値0.35で113件の誤検出がありました。RT-DETRv4-Sでは誤検出がこの件数を超えない最低のしきい値を0.01刻みで探しました。",
    ],
    tune: ["RT-DETRv4-S score cutoff", "RT-DETRv4-Sのしきい値"],
    restore: ["Restore chosen cutoff", "採用した値に戻す"],
    curve: [
      "Small-person recall vs false positives",
      "誤検出数と小さく写った人物の再現率",
    ],
    roll: [
      "The slider explores development images only. The test results above stay fixed.",
      "スライダーで変わるのは調整用の結果だけです。上の評価結果には影響しません。",
    ],
    method2: [
      "Image selection, models and CPU timing",
      "画像の選び方、モデル、CPU処理時間",
    ],
    studyMethod: [
      "Each set has 240 images containing small people and 60 with no people. Small means a box area under 1,024 px². Both sets come from COCO val2017. They do not measure physical distance or video event performance.",
      "各セットは小さく写った人物を含む240枚と、人物のいない60枚です。枠の面積が1,024px²未満なら小さいとします。どちらもCOCO val2017から抽出しており、物理的な距離や動画の警報性能は評価していません。",
    ],
    preprocess: [
      "Both models saw the same photos. YOLO26s preserves the aspect ratio with padding. RT-DETRv4-S resizes to a 640 × 640 square. Model scores are on different scales.",
      "両モデルに同じ画像を使いました。YOLO26sは縦横比を保って余白を付け、RT-DETRv4-Sは640×640にリサイズします。スコアの尺度はモデルごとに異なります。",
    ],
    testRaw: ["Held-out data", "評価データ"],
    devRaw: ["Development data", "調整データ"],
    reproduce: ["Reproduce the study", "実験を再現する"],
    try: ["Open model comparison →", "モデル比較を開く →"],
    pending: ["Loading frame…", "フレームを読み込み中…"],
  };
  const labels = Array.from(document.querySelectorAll("[data-t]"), (el) => [
    el,
    el.textContent,
  ]);
  const params = new URLSearchParams(location.search);
  const v = $("frameVideo"),
    seek = $("threshold");
  let frames = [],
    pos = 0,
    ref,
    test,
    dev,
    failed = false,
    studyFailed = false;
  let calibrated = params.get("policy") !== "same",
    cutoff = 50;
  const layers = [...$("layers").querySelectorAll("button")];
  const initialLayers = params.get("layers");
  const visible = (i) => layers[i].getAttribute("aria-pressed") === "true";
  function showLayers(bits) {
    layers.forEach((el, i) =>
      el.setAttribute("aria-pressed", String(bits[i] === "1")),
    );
  }
  if (/^[01]{3}$/.test(initialLayers)) showLayers(initialLayers);
  layers.forEach((button, i) => {
    button.onclick = () => {
      button.setAttribute("aria-pressed", String(!visible(i)));
      stamp();
      writeState();
    };
  });
  const variants = [...$("variants").querySelectorAll("button")];
  const condition = params.get("condition");
  let quality,
    variant = variants.some((button) => button.dataset.key === condition)
      ? condition
      : "half";
  const names = ["YOLO11n", "YOLO26n"];
  const percent = (n, d) => ((100 * n) / d).toFixed(1) + "%";
  const allowed = (v, min, max, fallback) =>
    Number.isInteger(Number(v)) && Number(v) >= min && Number(v) <= max
      ? Number(v)
      : fallback;
  cutoff = allowed(params.get("iou"), 30, 90, 50);
  seek.value = cutoff;
  const get = async (path) => {
    const res = await fetch("outputs/" + path + ".json");
    if (!res.ok) throw Error(path);
    return res.json();
  };
  function writeState() {
    if (!frames.length) return;
    const u = new URL(location.href);
    u.searchParams.set("frame", frames[pos].n);
    u.searchParams.set("iou", cutoff);
    if (variant === "half") u.searchParams.delete("condition");
    else u.searchParams.set("condition", variant);
    u.searchParams.set("policy", calibrated ? "fixed" : "same");
    const bits = layers.map((_, i) => Number(visible(i))).join("");
    if (bits !== "111") u.searchParams.set("layers", bits);
    else u.searchParams.delete("layers");
    if ($("tune").value !== "51") u.searchParams.set("tune", $("tune").value);
    else u.searchParams.delete("tune");
    history.replaceState(history.state, "", u);
  }
  function intersection(a, b) {
    const area = (r) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
    const both = area([
      Math.max(a[0], b[0]),
      Math.max(a[1], b[1]),
      Math.min(a[2], b[2]),
      Math.min(a[3], b[3]),
    ]);
    return both / Math.max(1e-9, area(a) + area(b) - both);
  }
  function framesFor(input, all) {
    const [w, h] = input.size;
    return input.boxes.map(([n, ...gt]) => {
      const pair = all[input.clip].frames[n / input.stride];
      const models = pair.map((rows) => {
        const candidates = rows
          .filter(([cls, conf]) => cls === input.class && conf >= input.cutoff)
          .map(([, score, x, y, r, d]) => {
            const box = [x * w, y * h, r * w, d * h];
            return { iou: intersection(box, gt), box, score };
          })
          .sort((a, b) => b.iou - a.iou);
        return candidates[0] || { iou: 0, score: null, box: null };
      });
      return { n, gt, models };
    });
  }
  function rectangle(r, color, dash) {
    if (!r) return "";
    const [x, y, right, bottom] = r;
    return (
      '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="' +
      (right - x) +
      '" height="' +
      (bottom - y) +
      '" stroke="' +
      color +
      '" fill="none" vector-effect="non-scaling-stroke" stroke-width="' +
      (dash ? 2 : 2.5) +
      '" ' +
      (dash ? 'stroke-dasharray="7 4"' : "") +
      "/>"
    );
  }
  function stamp() {
    if (!frames.length || failed || v.seeking || v.readyState < 2) return;
    const f = frames[pos];
    if (Math.floor(v.currentTime * ref.fps) !== f.n) return;
    $("paint").innerHTML =
      (visible(1) ? rectangle(f.models[0].box, "#50ffe1") : "") +
      (visible(2) ? rectangle(f.models[1].box, "#ffb93e") : "") +
      (visible(0) ? rectangle(f.gt, "#fff", true) : "");
    $("loading").hidden = true;
  }
  function select(i, focus = false, save = true) {
    if (!frames.length || failed) return;
    pos = (i + frames.length) % frames.length;
    const target = (frames[pos].n + 0.25) / ref.fps;
    if (!failed && v.readyState >= 1) {
      $("paint").replaceChildren();
      $("loading").hidden = false;
      if (Math.abs(v.currentTime - target) < 0.0005) stamp();
      else v.currentTime = target;
    }
    renderFrame();
    if (focus) $("slot" + pos).focus();
    if (save) writeState();
  }
  const pass = (m) => m.iou >= cutoff / 100;
  const differs = (f) => pass(f.models[0]) !== pass(f.models[1]);
  function renderFrame() {
    if (!frames.length || failed) return;
    const f = frames[pos],
      ok = f.models.map(pass),
      limit = cutoff / 100;
    $("cut").textContent = limit.toFixed(2);
    $("frameID").textContent =
      "F" +
      String(f.n).padStart(3, "0") +
      "　/　" +
      (f.n / ref.fps).toFixed(2) +
      " s";
    $("sameScene").href =
      "./?clip=tipper&frame=" + f.n + "&lang=" + document.documentElement.lang;
    $("modelStats").style.setProperty("--threshold", cutoff + "%");
    $("modelStats").innerHTML = f.models
      .map((m, i) => {
        const n = frames.filter((f) => pass(f.models[i])).length;
        const note = ok[i]
          ? t("Match", "적중", "一致")
          : t("Below cutoff", "기준 미달", "基準未満");
        return (
          '<div class="score ' +
          (i ? "gold" : "cyan") +
          '"><div><b>' +
          names[i] +
          "</b><output>" +
          m.iou.toFixed(4) +
          '</output></div><div class="meter"><i style="width:' +
          m.iou * 100 +
          '%"></i></div><div><span>' +
          (ok[i] ? "✓ " : "× ") +
          note +
          "　·　" +
          t("Score", "점수", "スコア") +
          " " +
          (m.score?.toFixed(3) ?? "—") +
          "</span><span>" +
          n +
          " / " +
          frames.length +
          "</span></div></div>"
        );
      })
      .join("");
    $("frameTitle").textContent = differs(f)
      ? t(
          "Why didn’t it count?",
          "찾았는데도 왜 집계에서 빠졌을까요?",
          "検出したのに不正解？",
        )
      : ok[0]
        ? t("Both boxes match", "두 모델 모두 트럭을 찾았습니다", "どちらの枠も一致")
        : t(
            "Both fall short",
            "두 모델 모두 겹침 기준을 충족하지 못했습니다",
            "どちらの枠も基準未満",
          );
    $("explanation").textContent =
      f.n === 112 && cutoff === 50
        ? t(
            "YOLO26n scores 0.4998 on overlap. Rounding it to 0.50 would hide the miss. Try a cutoff of 0.49.",
            "YOLO26n의 겹침 비율은 0.4998입니다. 반올림하면 0.50처럼 보입니다. 기준을 0.49로 낮춰 보세요.",
            "YOLO26nのIoUは0.4998。丸めると0.50に見えます。しきい値を0.49に下げてみましょう。",
          )
        : differs(f)
          ? t(
              "Both detected the truck. Only one box overlaps the reference enough.",
              "둘 다 트럭을 찾았지만 하나만 수동 기준과 충분히 겹칩니다.",
              "両方ともトラックを検出していますが、正解枠と十分に重なるのは一方だけです。",
            )
          : t(
              "The boxes stay put. Changing the cutoff changes how they’re scored.",
              "기준을 바꿔도 검출 상자의 위치는 같고, 적중 판정만 달라집니다.",
              "しきい値を変えると、検出枠の位置はそのままで判定だけが変わります。",
            );
    const count = frames.filter(differs).length;
    $("diffCount").textContent = t(
      "Different verdicts on " + count + " of 10 frames",
      "10개 중 판정이 갈린 프레임 " + count + "개",
      "10フレームのうち判定が分かれたのは" + count + "件",
    );
    $("jumpDiff").disabled = !frames.some(
      (row, i) => i !== pos && differs(row),
    );
    frames.forEach((row, i) => {
      const el = $("slot" + i),
        diff = differs(row);
      const status = diff
        ? t("Disagree", "차이", "差あり")
        : pass(row.models[0])
          ? t("Both match", "둘 다 적중", "両方一致")
          : t("Both miss", "둘 다 미달", "両方未満");
      el.classList.toggle("different", diff);
      el.setAttribute("aria-pressed", String(i === pos));
      el.title = el.ariaLabel =
        t("Frame ", "프레임 ", "フレーム ") + row.n + " · " + status;
      el.innerHTML =
        "<span>" +
        row.n +
        "</span><i>" +
        row.models.map((m) => (pass(m) ? "●" : "○")).join(" ") +
        "</i>";
    });
  }

  function drawStudy() {
    // The static summary describes the default thresholds in Korean. Wait for
    // both sets before showing a result in the selected language and policy.
    const ready = Boolean(test && dev && !studyFailed);
    $("interpret").hidden = !ready;
    if (!ready) return;
    const [people, small] = test.truth;
    $("shared").setAttribute("aria-pressed", String(!calibrated));
    $("calibrated").setAttribute("aria-pressed", String(calibrated));
    const column = calibrated ? 1 : 2;
    const counts = [test.counts[0], test.counts[column]];
    const limits = test.calibration.thresholds.map((v, i) =>
      i === 1 && !calibrated ? 0.35 : v,
    );
    const values = [
      [
        t(
          "Small-person recall",
          "작게 찍힌 사람의 재현율",
          "小さく写った人物の再現率",
        ),
        ([, , hits]) => percent(hits, small),
        ([, , hits]) => hits / small,
        ([, , hits]) => hits + " / " + small,
      ],
      [
        t("False positives · all sizes", "오탐 건수 (모든 크기)", "全人物の誤検出"),
        ([, fp]) => fp,
        ([, fp]) => fp / 500,
        () => t("on 300 images", "300장 합계", "300枚の合計"),
      ],
      [
        t("Precision · all sizes", "정밀도 (모든 크기)", "全人物の適合率"),
        ([tp, fp]) => percent(tp, tp + fp),
        ([tp, fp]) => tp / (tp + fp),
        ([tp, fp]) => tp + " / " + (tp + fp),
      ],
    ];
    const legend = dev.models
      .map(
        (n, i) =>
          '<b class="keyModel m' +
          i +
          '">' +
          n +
          "　" +
          limits[i].toFixed(2) +
          "</b>",
      )
      .join("");
    $("results").innerHTML =
      '<div class="modelKeys">' +
      legend +
      "</div>" +
      values
        .map(
          ([title, n, ratio, detail]) =>
            '<div class="readingCol"><h3>' +
            title +
            "</h3>" +
            counts
              .map(
                (c, i) =>
                  '<div class="studyLine m' +
                  i +
                  '"><span class="keyModel">' +
                  dev.models[i] +
                  '</span><div class="bar"><i style="width:' +
                  Math.min(100, ratio(c) * 100) +
                  '%"></i></div><b>' +
                  n(c) +
                  "</b><small>" +
                  detail(c, people) +
                  "</small></div>",
              )
              .join("") +
            "</div>",
        )
        .join("");
    const hits = counts[1][2] - counts[0][2],
      fp = counts[1][1] - counts[0][1];
    $("interpret").textContent = calibrated
      ? t(
          "After calibration, RT-DETRv4-S found " +
            Math.abs(hits) +
            " fewer small people and made " +
            fp +
            " more false detections. The development limit didn’t guarantee equal false positives on new images.",
          "점수 기준을 조정한 RT-DETRv4-S는 YOLO26s보다 작게 찍힌 사람을 찾은 횟수가 " +
            Math.abs(hits) +
            "건 적었고, 오탐은 " +
            fp +
            "건 더 많았습니다. 사진이 달라지면 같은 기준을 적용해도 오탐 건수가 달라집니다.",
          "調整後のRT-DETRv4-Sでは、小さく写った人物の正しい検出が" +
            Math.abs(hits) +
            "件少なく、誤検出が" +
            fp +
            "件多くなりました。調整用の画像で上限を決めても、別の画像での誤検出数は一致しません。",
        )
      : t(
          "With both cutoffs at 0.35, RT-DETRv4-S found " +
            hits +
            " more small people at the cost of " +
            fp +
            " additional false detections.",
          "두 모델의 기준을 0.35로 맞추면 RT-DETRv4-S가 YOLO26s보다 작게 찍힌 사람을 " +
            hits +
            "건 더 찾지만, 오탐도 " +
            fp +
            "건 더 많습니다.",
          "両方を0.35にそろえると、RT-DETRv4-Sは小さく写った人物を" +
            hits +
            "件多く検出する一方で、誤検出も" +
            fp +
            "件増えます。",
        );
    const ci = test.smallRecallDeltaCI;
    $("interval").textContent = calibrated
      ? t(
          "Small-person recall difference · 95% paired image bootstrap interval",
          "작게 찍힌 사람의 재현율 차이 · 사진별 짝을 유지한 부트스트랩 95% 구간",
          "再現率の差 · 画像ごとのペアを保ったブートストラップ95%区間",
        ) +
        "　" +
        ((100 * hits) / small).toFixed(2) +
        " pp　[" +
        ci[0] +
        ", " +
        ci[1] +
        "]　·　5,000 ×"
      : t(
          "The same numerical cutoff need not mean the same confidence for different models.",
          "같은 점수라도 모델에 따라 신뢰도의 의미가 다를 수 있습니다.",
          "同じ数値でも、モデルが違えば確信度の意味は変わります。",
        );
    $("timeNote").textContent =
      t(
        "CPU time on development images. Median / p95, three runs per image. Browser runtime is measured separately.",
        "기준 설정용 사진의 CPU 처리 시간입니다. 사진당 3회 측정한 중앙값을 모아 중앙값과 95백분위를 냈습니다. 브라우저 속도와 구분합니다.",
        "調整用画像でのCPU処理時間。各画像を3回測った中央値から、全体の中央値と95パーセンタイルを求めました。ブラウザでの実行時間は別に測定します。",
      ) +
      " " +
      dev.models
        .map(
          (name, i) => name + " " + dev.summary.latency[i].join(" / ") + " ms",
        )
        .join("　·　");
    tune();
  }
  function qualityChart() {
    $("qualityDoc").href = $("trialDoc").href;
    $("variants").ariaLabel = t(
      "Change the input",
      "입력 조건 선택",
      "入力条件を選択",
    );
    if (!quality) return;
    for (const b of variants) {
      b.disabled = false;
      b.setAttribute("aria-pressed", String(b.dataset.key === variant));
    }
    const descriptions = {
      half: t(
        "Downsample both sides to 50%, then restore the original size. The reference boxes stay fixed.",
        "가로와 세로를 50%로 줄였다가 원래 크기로 되돌렸습니다. 기준 상자는 그대로입니다.",
        "縦横を50%に縮小してから元の寸法に戻しました。正解枠は固定しています。",
      ),
      jpeg: t(
        "Encode each decoded photo once more as JPEG at quality 30, then decode it again.",
        "사진을 한 번 더 JPEG 품질 30으로 저장해 다시 읽었습니다.",
        "読み込んだ画像をJPEG品質30で再圧縮してから復号しました。",
      ),
      "half-jpeg": t(
        "Halve width and height, encode at JPEG quality 30, then restore the original size.",
        "가로와 세로를 절반으로 줄이고 JPEG 품질 30으로 압축한 뒤 원래 크기로 되돌렸습니다.",
        "縦横を半分にし、JPEG品質30で圧縮してから元の寸法に戻しました。",
      ),
      swap: t(
        "Stretch the image to 640 × 640 for YOLO26s. Keep its aspect ratio and pad to 640 × 640 for RT-DETRv4-S. This reverses the original choices.",
        "YOLO26s는 640×640으로 늘렸고, RT-DETRv4-S는 원래 비율을 유지해 여백을 채웠습니다. 원본 실험의 전처리를 서로 바꾼 조건입니다.",
        "YOLO26sでは640×640に引き伸ばし、RT-DETRv4-Sでは縦横比を保って余白を加えました。元の実験とリサイズ方法を入れ替えています。",
      ),
    };
    $("variantNote").textContent = descriptions[variant];
    const measured = quality.summary.find((r) => r.key === variant).cells;
    const original = quality.summary[0].cells;
    const signed = (n, places = 0) =>
      (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(places);
    const pp = t(" pp", "%p", "ポイント");
    const asPercent = (v) => v.toFixed(1) + "%";
    function bars(label, prev, now, scale, delta, ci, recall) {
      const format = recall ? asPercent : String;
      const unit = recall ? pp : "";
      return (
        '<div class="measure"><div><span>' +
        label +
        "</span><b>" +
        format(prev) +
        " → " +
        format(now) +
        "</b></div>" +
        '<div aria-hidden="true" class="bands"><i style="width:' +
        (100 * prev) / scale +
        '%"></i><i style="width:' +
        (100 * now) / scale +
        '%"></i></div>' +
        "<small>" +
        signed(delta, recall ? 2 : 0) +
        unit +
        "　·　95% [" +
        ci.map((v) => signed(v, recall ? 2 : 0)).join(", ") +
        "]</small></div>"
      );
    }
    const fpScale =
      100 *
      Math.ceil(
        Math.max(
          ...quality.summary.flatMap((row) =>
            row.cells.map((c) => c.counts[1]),
          ),
        ) / 100,
      );
    $("pairedChanges").innerHTML = [0, 2, 1]
      .map((j) => {
        const a = original[j],
          b = measured[j],
          [name, cut] = quality.policies[j];
        return (
          '<div class="qRow m' +
          Number(j !== 0) +
          '"><b class="keyModel">' +
          name +
          "　" +
          cut.toFixed(2) +
          "</b>" +
          bars(
            t(
              "Small-person recall",
              "작게 찍힌 사람의 재현율",
              "小さく写った人物の再現率",
            ),
            (100 * a.counts[2]) / quality.truth[1],
            (100 * b.counts[2]) / quality.truth[1],
            100,
            b.deltaPP,
            b.deltaPPCI,
            true,
          ) +
          bars(
            t("False positives", "오탐 건수", "人物の誤検出"),
            a.counts[1],
            b.counts[1],
            fpScale,
            b.deltaFP,
            b.deltaFPCI,
            false,
          ) +
          "</div>"
        );
      })
      .join("");
  }
  for (const b of variants)
    b.onclick = () => {
      variant = b.dataset.key;
      qualityChart();
      writeState();
    };
  let browserReport,
    inputPolicy = 0;
  const inputChoices = [...$("inputButtons").querySelectorAll("button")];
  for (const button of inputChoices)
    button.onclick = () => {
      inputPolicy = Number(button.dataset.input);
      inputChart();
    };
  function inputChart() {
    $("inputTag").textContent = t(
      "Recorded results",
      "사전 측정 결과",
      "測定済みの結果",
    );
    $("inputTitle").textContent = t(
      "Does fitting the frame to the screen change detections?",
      "AI 분석 전에 16:9에 맞추면 무엇이 달라질까요?",
      "16:9の画面に合わせると検出結果は変わる？",
    );
    $("inputLead").textContent = t(
      "We used Chrome to run both models on the same 300 photos. Compare a 16:9 video canvas with a direct path from the decoded image. Pick a model and cutoff to see both results.",
      "평가 사진 300장을 Chrome에서 두 모델로 분석했습니다. 16:9 화면에 한 번 맞춘 경우와 원본에서 바로 변환한 경우를 비교해 보세요. 모델과 점수 기준을 선택하면 두 결과를 함께 볼 수 있습니다.",
      "評価用の同じ300枚をChromeで解析しました。16:9の画面に収めてから渡す方法と、元画像から直接変換する方法を比較します。モデルとしきい値を選んでください。",
    );
    $("inputButtons").ariaLabel = t(
      "Model and score cutoff",
      "모델과 점수 기준",
      "モデルとスコアのしきい値",
    );
    $("inputFailure").textContent = t(
      "Could not load the browser measurements.",
      "브라우저 측정 결과를 불러오지 못했습니다.",
      "ブラウザーでの測定結果を読み込めませんでした。",
    );
    $("inputLimit").textContent = t(
      "The diagrams show how much of a 640 × 640 input a 480 × 640 portrait photo would occupy. Results cover all 300 photos. Small means under 1,024 square pixels in the source. False positives include every size. Intervals use 5,000 paired resamples of photos.",
      "그림은 세로 사진 한 장(480×640)이 모델 입력(640×640)에서 차지하는 영역입니다. 측정값은 300장 전체의 결과입니다. 정답 상자가 원본 기준 1,024px² 미만이면 작다고 분류했습니다. 오탐에는 모든 크기를 포함했습니다. 구간은 사진 단위로 짝지어 5,000회 재표집해 구했습니다.",
      "図は縦長の写真1枚（480×640）が入力画像（640×640）に占める領域の例です。集計は全300枚が対象です。元画像の正解枠が1,024平方ピクセル未満の人物を小さいとし、誤検出は全サイズを含めました。区間は画像単位の対応を保って5,000回再抽出して求めました。",
    );
    $("inputRaw").textContent = t(
      "Browser results (JSON)",
      "브라우저 측정값 (JSON)",
      "ブラウザーの測定結果（JSON）",
    );
    $("inputDoc").textContent = t("Reproduce the run", "재현 방법", "再現手順");
    $("inputDoc").href = $("trialDoc").href;
    $("clipStudy").textContent = t(
      "Inspect boxes on six clips",
      "영상 6편의 검출 상자 비교",
      "映像6本で検出枠を比較",
    );
    $("scaleStudy").textContent = t(
      "How small is a helmet?",
      "화면 속 안전모의 높이는 몇 픽셀일까요?",
      "ヘルメットは何ピクセル？",
    );
    $("clipStudy").href =
      "inputs.html?view=video&lang=" + document.documentElement.lang;
    $("scaleStudy").href =
      "inputs.html?view=scale&lang=" + document.documentElement.lang;
    for (const [id, plan] of [
      ["inputPreview", "transformer"],
      ["sourcePreview", "source"],
    ]) {
      const link = $(id);
      link.hidden = !localStudy;
      if (localStudy) {
        link.href =
          "./?clip=mdina&plan=" +
          plan +
          "&lang=" +
          document.documentElement.lang;
        link.textContent =
          plan === "source"
            ? t("Try direct input ↗", "원본 입력으로 열기 ↗", "元映像で試す ↗")
            : t(
                "Try the 16:9 canvas ↗",
                "16:9 입력으로 열기 ↗",
                "16:9で試す ↗",
              );
      }
    }
    if (!browserReport) return;
    for (const b of inputChoices) {
      b.disabled = false;
      b.setAttribute(
        "aria-pressed",
        String(Number(b.dataset.input) === inputPolicy),
      );
    }
    const report = browserReport.summary[inputPolicy];
    const isRT = inputPolicy !== 0;
    const small = t(
      "Small people found",
      "작게 찍힌 사람을 찾은 횟수",
      "小さな人物の正解数",
    );
    const fp = t("False positives", "오탐 건수", "人物の誤検出");
    const rate = t("Recall", "재현율", "再現率");
    const smallN = browserReport.truth[1];
    function row(direct) {
      const [tp, fpN, found] = direct ? report.source : report.viewport;
      const title = direct
        ? t("Direct from source", "원본에서 바로 변환", "元画像から直接変換")
        : t("Via a 16:9 canvas", "16:9 화면을 거쳐 변환", "16:9の画面を経由");
      const path = direct
        ? t("Image → model", "원본 → 모델", "元画像 → モデル")
        : t(
            "Image → 960 × 540 → model",
            "원본 → 960×540 → 모델",
            "元画像 → 960×540 → モデル",
          );
      const w = direct ? (isRT ? 640 : 480) : 270,
        h = direct || isRT ? 640 : 360;
      const pict =
        '<div class="modelSquare" aria-hidden="true"><span style="width:' +
        (100 * w) / 640 +
        "%;height:" +
        (100 * h) / 640 +
        '%"></span></div>';
      return (
        '<div class="inputRow ' +
        (direct ? "direct" : "via") +
        '"><div class="pathExample">' +
        pict +
        "<small>" +
        w +
        " × " +
        h +
        '</small></div><div class="pathName"><b>' +
        title +
        "</b><small>" +
        path +
        "</small></div><div><small>" +
        small +
        "</small><b>" +
        found +
        " / " +
        smallN +
        "</b></div><div><small>" +
        rate +
        "</small><b>" +
        ((100 * found) / smallN).toFixed(1) +
        "%</b></div><div><small>" +
        fp +
        "</small><b>" +
        fpN +
        "</b></div></div>"
      );
    }
    const change = report.source[2] - report.viewport[2];
    const sign = (n) => (n > 0 ? "+" + n : String(n).replace("-", "−"));
    const delta = t(
      "Direct minus 16:9",
      "원본 입력 시 변화",
      "元画像から直接変換した場合の差",
    );
    const ci = (a) => " [" + a.map(sign).join(", ") + "]";
    const pp = t(" pp", "%p", "ポイント");
    const changed = t(
      "Photos with different counts",
      "집계가 달라진 사진",
      "集計値が変わった画像",
    );
    const totals =
      '<div class="pathDelta"><strong>' +
      delta +
      "</strong><span>" +
      small +
      "　" +
      sign(change) +
      "</span><span>" +
      fp +
      "　" +
      sign(report.fpDelta) +
      "</span><span>" +
      changed +
      "　" +
      report.changedImages +
      " / 300</span></div>";
    const detail =
      rate +
      "　" +
      sign(report.smallDeltaPP) +
      pp +
      "　·　95%" +
      ci(report.smallCI) +
      "　 /　" +
      fp +
      "　" +
      sign(report.fpDelta) +
      "　·　95%" +
      ci(report.fpCI);
    $("inputSummary").innerHTML =
      row(false) +
      row(true) +
      totals +
      '<small class="pathStats">' +
      detail +
      "</small>";
  }
  let shapeData;
  const shapeButtons = [...$("shapeChoice").querySelectorAll("button")];
  const selectedShape = params.get("shape");
  let shape = shapeButtons.some((b) => b.dataset.shape === selectedShape)
    ? selectedShape
    : "near169";
  for (const b of shapeButtons)
    b.onclick = () => {
      shape = b.dataset.shape;
      const u = new URL(location.href);
      if (shape === "near169") u.searchParams.delete("shape");
      else u.searchParams.set("shape", shape);
      u.hash = "frame-shape";
      history.replaceState(history.state, "", u);
      drawShapes();
    };
  function drawShapes() {
    if (!shapeData) return;
    const photos = (n) => t(n + " photos", n + "장", n + "枚");
    for (const b of shapeButtons) {
      const key = b.dataset.shape;
      b.disabled = false;
      b.setAttribute("aria-pressed", String(key === shape));
      b.querySelector("small").textContent = photos(
        shapeData.groups[key].photos,
      );
    }
    const group = shapeData.groups[shape];
    const { small: n, withSmall: k } = group;
    const all = k === group.photos;
    const copy = t(
      (all
        ? "Across all " + k + " photos"
        : "In " + k + " of the " + group.photos + " photos") +
        ", annotators marked " +
        n +
        " small figures. The bars show how many each model found.",
      (all ? "사진 " + k + "장 모두에" : group.photos + "장 중 " + k + "장에") +
        " 사람이 작게 찍혔습니다. 기준 상자 " +
        n +
        "개 중 각 모델이 찾아낸 수를 막대로 비교하세요.",
      (all ? "全" + k + "枚に" : group.photos + "枚のうち" + k + "枚に") +
        "小さく写る人物の正解枠が計" +
        n +
        "件あります。棒の長さは正しく検出できた件数を示します。",
    );
    const names = ["YOLO26s　0.35", "RT-DETRv4-S　0.51", "RT-DETRv4-S　0.35"];
    function bar(value, direct) {
      const path = direct
        ? t("Direct", "원본 입력", "直接入力")
        : t("16:9 fit", "16:9 맞춤", "16:9に調整");
      return (
        '<div class="shapeBar"><span>' +
        path +
        '</span><div><i style="width:' +
        (n ? (value * 100) / n : 0) +
        '%"></i></div><b>' +
        value +
        " / " +
        n +
        "</b></div>"
      );
    }
    const fp = t(
      "All person false positives",
      "오탐 건수 (모든 크기)",
      "人物の誤検出（全体）",
    );
    const change = t(
      "Photos with more / the same / fewer correct detections of small figures",
      "적중 수가 늘어난 / 같은 / 줄어든 사진 수",
      "正解数が増えた／変わらない／減った写真の枚数",
    );
    const cells = [0, 2, 1].map((i) => {
      const entry = group.results[i];
      return (
        '<div class="shapeCell"><h3>' +
        names[i] +
        "</h3>" +
        bar(entry.smallTP[0], false) +
        bar(entry.smallTP[1], true) +
        "<p>" +
        fp +
        "　<b>" +
        entry.personFP.join(" → ") +
        "</b></p>" +
        "<small>" +
        change +
        "　<b>" +
        [entry.gained, entry.tied, entry.lost].join(" / ") +
        "</b></small></div>"
      );
    });
    $("shapeMetrics").innerHTML =
      "<p>" + copy + '</p><div class="shapeGrid">' + cells.join("") + "</div>";
  }
  // The chart labels are tied to the exact order of the recorded runs.
  function verifiedGroups(data) {
    const count = (n) => Number.isSafeInteger(n) && n >= 0;
    const pair = (xs) =>
      Array.isArray(xs) && xs.length === 2 && xs.every(count);
    if (
      data.policies.join("|") !==
        "YOLO26s at 0.35|RT-DETRv4-S at 0.51|RT-DETRv4-S at 0.35" ||
      data.paths.join("|") !== "viewport|source"
    )
      throw new Error("Input policy order");
    const { portrait, standard, wide, near169 } = data.groups;
    if (
      near169.photos !== 8 ||
      portrait.photos + standard.photos + wide.photos !== 300
    )
      throw new Error("Wrong cohort");
    for (const g of [portrait, standard, wide, near169]) {
      if (
        ![g.photos, g.withSmall, g.small].every(count) ||
        g.withSmall > g.photos ||
        g.withSmall > g.small ||
        g.results.length !== 3
      )
        throw new Error("Invalid photo counts");
      for (const r of g.results) {
        if (
          !pair(r.smallTP) ||
          !pair(r.personFP) ||
          Math.max(...r.smallTP) > g.small ||
          ![r.gained, r.tied, r.lost].every(count) ||
          r.gained + r.tied + r.lost !== g.photos
        )
          throw new Error("Invalid matched counts");
      }
    }
    return data;
  }
  async function loadShapes() {
    $("shapeFailure").hidden = true;
    try {
      shapeData = verifiedGroups(await get("browser-aspects"));
      drawShapes();
      if (location.hash === "#frame-shape")
        $("frame-shape").scrollIntoView({ behavior: "instant" });
    } catch {
      shapeData = null;
      $("shapeFailure").hidden = false;
    }
  }
  $("shapeFailure").querySelector("button").onclick = loadShapes;
  function tune() {
    if (!test || !dev) return;
    const c = test.calibration;
    const chosen = Number($("tune").value) / 100;
    const i = c.cuts.indexOf(chosen),
      [, , small] = c.counts[i];
    const fp = c.counts[i][1],
      max = dev.summary.truth[1],
      budget = c.fpLimit;
    $("modelCut").textContent = chosen.toFixed(2);
    $("calPreview").innerHTML =
      "<div><b>" +
      percent(small, max) +
      "</b> " +
      t("small-person recall", "작게 찍힌 사람의 재현율", "小さい枠の再現率") +
      "</div><div><b>" +
      fp +
      "</b> " +
      t("false positives", "오탐", "誤検出") +
      "</div>";
    $("restore").disabled = chosen === c.thresholds[1];
    const w = 375,
      h = 171,
      top = 20,
      left = 57,
      xmax = Math.ceil(Math.max(...c.counts.map((r) => r[1])) / 200) * 200;
    const X = (n) => left + (w * n) / xmax,
      Y = (n) => top + h * (1 - n / 100);
    const path = c.counts
      .map((r, j) => (j ? "L" : "M") + X(r[1]) + " " + Y((100 * r[2]) / max))
      .join(" ");
    const axis =
      [0, 25, 50, 75, 100]
        .map(
          (v) =>
            '<path class="gridRule" d="M' +
            left +
            " " +
            Y(v) +
            "h" +
            w +
            '"/><text x="46" y="' +
            (Y(v) + 4) +
            '" text-anchor="end">' +
            v +
            "%</text>",
        )
        .join("") +
      [0, 0.25, 0.5, 0.75, 1]
        .map(
          (v) =>
            '<text x="' +
            X(v * xmax) +
            '" y="210" text-anchor="middle">' +
            v * xmax +
            "</text>",
        )
        .join("");
    const base = dev.summary.thresholds.find((r) => r.threshold === 0.35)
      .counts[0];
    $("curve").innerHTML =
      axis +
      '<path class="calLine" d="M' +
      X(budget) +
      " " +
      top +
      "v" +
      h +
      '"/><path d="' +
      path +
      '" class="chartLine"/><circle cx="' +
      X(fp) +
      '" cy="' +
      Y((100 * small) / max) +
      '" r="6" class="dotB"/><rect x="' +
      (X(base[1]) - 5) +
      '" y="' +
      (Y((100 * base[2]) / max) - 5) +
      '" width="10" height="10" class="dotA"/><text x="245" y="236" text-anchor="middle">' +
      t("False positives", "전체 오탐 수", "誤検出数") +
      "</text>";
    $("plotLegend").innerHTML =
      '<span class="keyModel m0">YOLO26s · 0.35</span><span class="keyModel m1">RT-DETRv4-S · ' +
      chosen.toFixed(2) +
      "</span>";
  }
  const localStudy = !!document.querySelector(
    'meta[name="edge-study"][content="rtv4"]',
  );
  function translate() {
    const lang = document.documentElement.lang;
    for (const [el, ko] of labels) {
      const phrases = text[el.dataset.t];
      if (phrases) el.textContent = t(phrases[0], ko, phrases[1]);
    }
    document.title =
      titlePrefix +
      t("Detection evidence", "검출 근거", "検出の根拠") +
      " · Aetherion Edge Vision";
    $("brief").href = "findings" + t("", ".ko", ".ja") + ".html";
    document.querySelector('meta[name="description"]').content = t(
      "See why an IoU of 0.4998 matters. Compare YOLO26s and RT-DETRv4-S on 300 evaluation images and see what changes after JPEG compression.",
      "겹침 비율 0.4998에서 판정이 어떻게 갈리는지, 평가용 사진 300장에서 YOLO26s와 RT-DETRv4-S의 결과가 JPEG 압축 후 어떻게 달라지는지 확인하세요.",
      "IoUが0.4998のときに判定が分かれる理由と、評価用画像300枚をJPEGで再圧縮したときのYOLO26sとRT-DETRv4-Sの結果を確認できます。",
    );
    $("trialDoc").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/detector-trial" +
      t("", ".ko", ".ja") +
      ".md";
    $("shareState").textContent = "";
    $("studies").ariaLabel = t("Studies", "실험 선택", "実験を選択");
    $("layers").ariaLabel = t(
      "Show or hide boxes",
      "검출 상자 보이기 및 숨기기",
      "枠の表示・非表示",
    );
    layers.forEach((el) => {
      el.title = t(
        "Show or hide this box",
        "상자 표시 전환",
        "枠の表示を切り替える",
      );
    });
    $("prev").ariaLabel = t("Previous frame", "이전 프레임", "前のフレーム");
    $("next").ariaLabel = t("Next frame", "다음 프레임", "次のフレーム");
    $("timeline").ariaLabel = t(
      "Ten frames. Use arrow keys.",
      "10개 프레임. 좌우 화살표로 이동",
      "10フレーム。左右キーで移動",
    );
    $("frameVideo").ariaLabel = t(
      "Truck on a construction site",
      "공사 현장의 덤프트럭",
      "工事現場のダンプトラック",
    );
    $("ctaNote").textContent = localStudy
      ? t(
          "The study graphs are ready on this device. Start live comparison to run the two models.",
          "연구용 모델이 이 기기에 준비됐습니다. 비교 화면에서 두 모델을 실행하세요.",
          "研究用モデルをこの端末に用意しました。比較画面から両モデルを実行できます。",
        )
      : t(
          "The online demo runs the standard model pairs. For RT-DETRv4-S, follow the local study instructions.",
          "온라인 데모는 기본 모델 조합을 실행합니다. RT-DETRv4-S는 재현 문서에 따라 로컬 연구 모드에서 실행할 수 있습니다.",
          "オンラインデモでは標準のモデルを使います。RT-DETRv4-Sは再現手順に従ってローカル環境で実行できます。",
        );
    $("modelRun").href = localStudy
      ? "./?clip=mdina&plan=transformer"
      : $("trialDoc").href;
    $("modelRun").textContent = localStudy
      ? "YOLO26s × RT-DETRv4-S →"
      : t("Local setup →", "로컬 실행 안내 →", "ローカル実行の手順 →");
    renderFrame();
    drawStudy();
    qualityChart();
    inputChart();
    drawShapes();
    showError();
  }
  function showError() {
    $("frameError").hidden = !failed;
    $("studyError").hidden = !studyFailed;
    if (failed) {
      for (const el of document.querySelectorAll(
        "#layers button, #timeline button",
      ))
        el.disabled = true;
      for (const id of [
        "threshold",
        "next",
        "prev",
        "jumpDiff",
        "reset",
        "share",
      ])
        $(id).disabled = true;
      $("loading").hidden = true;
      $("paint").replaceChildren();
      v.hidden = true;
      $("frameID").textContent = "—";
      $("frameMessage").textContent = t(
        "Couldn’t load this clip or its annotations. Reload to try again.",
        "영상 또는 주석을 불러오지 못했습니다. 새로고침해 다시 시도하세요.",
        "映像または注釈を読み込めません。ページを再読み込みしてください。",
      );
    }
    if (studyFailed)
      for (const id of ["shared", "calibrated", "tune", "restore"])
        $(id).disabled = true;
    if (studyFailed)
      $("studyMessage").textContent = t(
        "Study data unavailable. Check the links below.",
        "연구 데이터를 열 수 없습니다. 아래 원자료 링크를 확인하세요.",
        "実験データを読み込めません。下のリンクをご確認ください。",
      );
  }
  for (const button of document.querySelectorAll(".error button"))
    button.onclick = () => location.reload();
  addEventListener("visionlanguage", translate);
  $("timeline").onkeydown = (e) => {
    if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      select(pos + (e.key === "ArrowRight" ? 1 : -1), true);
    }
  };
  $("prev").onclick = () => select(pos - 1);
  $("next").onclick = () => select(pos + 1);
  $("jumpDiff").onclick = () => {
    for (let i = 1; i < frames.length; i++)
      if (differs(frames[(pos + i) % frames.length])) {
        select(pos + i);
        return;
      }
  };
  seek.oninput = () => {
    cutoff = +seek.value;
    renderFrame();
    writeState();
  };
  $("reset").onclick = () => {
    showLayers("111");
    seek.value = cutoff = 50;
    select(frames.findIndex((f) => f.n === 112));
  };
  $("share").onclick = async () => {
    writeState();
    const url = new URL(location.pathname, location.origin);
    for (const key of [
      "frame",
      "iou",
      "policy",
      "tune",
      "layers",
      "condition",
    ]) {
      const v = new URL(location.href).searchParams.get(key);
      if (v !== null) url.searchParams.set(key, v);
    }
    url.searchParams.set("lang", document.documentElement.lang);
    url.hash = "frames";
    try {
      await navigator.clipboard.writeText(url.href);
      const local = ["127.0.0.1", "localhost"].includes(location.hostname);
      brief(
        $("shareState"),
        local
          ? t(
              "Local link copied · use on this device",
              "이 기기에서 열 수 있는 로컬 링크를 복사했습니다",
              "この端末で開けるローカルリンクをコピーしました",
            )
          : t("Link copied", "링크를 복사했습니다", "リンクをコピーしました"),
        $("share"),
      );
    } catch {
      brief($("shareState"), "");
      const x = document.createElement("input");
      x.readOnly = true;
      x.ariaLabel = t("Frame link", "현재 프레임 링크", "フレームのリンク");
      x.value = url.href;
      $("shareState").replaceChildren(x);
      x.select();
    }
  };
  for (const k of ["shared", "calibrated"])
    $(k).onclick = () => {
      calibrated = k === "calibrated";
      // The two sentences keep the height of the longer version.
      for (const id of ["interpret", "interval"])
        $(id).style.minHeight = $(id).offsetHeight + "px";
      drawStudy();
      writeState();
    };
  $("tune").value = allowed(params.get("tune"), 25, 85, 51);
  $("tune").oninput = () => {
    tune();
    writeState();
  };
  $("restore").onclick = () => {
    $("tune").value = 51;
    tune();
    writeState();
  };
  v.onloadedmetadata = () => select(pos, false, false);
  v.onseeked = stamp;
  v.onloadeddata = stamp;
  v.onerror = () => {
    failed = true;
    showError();
  };
  translate();
  loadShapes();
  // An 8 s, 3.5 MiB public extract. A blob lets plain static servers without
  // HTTP Range support seek just as precisely as the offline server.
  let clipUrl;
  fetch(v.dataset.src)
    .then((response) => {
      if (!response.ok) throw Error(response.status);
      return response.blob();
    })
    .then((blob) => {
      clipUrl = URL.createObjectURL(blob);
      v.src = clipUrl;
    })
    .catch(() => {
      failed = true;
      showError();
    });
  addEventListener("pagehide", (event) => {
    if (!event.persisted && clipUrl) URL.revokeObjectURL(clipUrl);
  });
  Promise.all([get("truck-reference"), get("home-compare")])
    .then(([input, all]) => {
      ref = input;
      frames = framesFor(input, all);
      frames.forEach((row, i) => {
        const b = document.createElement("button");
        b.id = "slot" + i;
        b.onclick = () => select(i);
        $("timeline").append(b);
      });
      if (failed) return showError();
      const n = Number(params.get("frame") ?? 112);
      select(
        frames.findIndex((f) => f.n === n) === -1
          ? 7
          : frames.findIndex((f) => f.n === n),
        false,
        false,
      );
    })
    .catch(() => {
      failed = true;
      showError();
    });
  get("browser-inputs")
    .then((v) => {
      browserReport = v;
      inputChart();
      if (["#input-path", "#frame-shape"].includes(location.hash))
        $(location.hash.slice(1)).scrollIntoView({ behavior: "instant" });
    })
    .catch(() => {
      browserReport = null;
      $("inputFailure").hidden = false;
    });
  get("detector-stress")
    .then((v) => {
      quality = v;
      qualityChart();
      if (["#quality", "#input-path", "#frame-shape"].includes(location.hash))
        $(location.hash.slice(1)).scrollIntoView({ behavior: "instant" });
    })
    .catch(() => {
      quality = null;
      $("qualityError").hidden = false;
    });
  Promise.all([get("detector-holdout"), get("detector-trial")])
    .then(([a, b]) => {
      test = a;
      dev = b;
      drawStudy();
      if (
        ["#quality", "#holdout", "#input-path", "#frame-shape"].includes(
          location.hash,
        )
      )
        $(location.hash.slice(1)).scrollIntoView({ behavior: "instant" });
    })
    .catch(() => {
      studyFailed = true;
      showError();
    });
})();
