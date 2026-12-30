import { measured } from "./industry-depth.js";
import { field } from "./industry-field.js";
import { review, recording } from "./industry-trace.mjs";

if (location.origin === "https://vision.atrn.ai") void import("./visits.js");
const $ = (id) => document.getElementById(id);
const t = (en, ko, ja) => ({ ko, ja })[document.documentElement.lang] || en;
const duration = (n) => n.toFixed(1) + t("\u00a0s", "초", "秒");
const write = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value;
};
const scenes = ["pick", "aisle", "stop"];
const cases = ["test", "clear", "offline"];
const group = (id) => [...$(id).querySelectorAll("button")];
function tabs(id, names, index) {
  group(id).forEach((button, i) => {
    button.hidden = !names[i];
    button.textContent = names[i] || "";
    button.setAttribute("aria-pressed", index === i);
    button.dataset.index = "0" + (i + 1);
  });
}
let scene,
  mode,
  camera,
  time = 6,
  analysis,
  record,
  playing = false,
  start,
  raf;
let graphics,
  available = false,
  events = [];
function jumpLabels() {
  if (scene === "pick")
    return [
      [0, t("Approach", "접근", "接近")],
      [6, t("Inspect", "집기 확인", "確認")],
      [12, t("Transfer", "인계", "移載")],
    ];
  if (scene === "aisle")
    return [
      [0, t("Start", "출발", "出発")],
      [6, t("At entrance", "입구 도착", "入口")],
      [12, t("Result", "통과 여부", "結果")],
    ];
  const r = review(record, 12);
  return [
    [
      r.timeout ?? 1.2,
      r.timeout !== null
        ? t("Timeout", "응답 지연", "応答遅れ")
        : t("Before", "진입 전", "進入前"),
    ],
    [
      r.first?.time ?? 2.5,
      r.first
        ? t("First stop", "첫 정지", "最初の停止")
        : t("Gate", "분기판", "ゲート"),
    ],
    [5.2, t("Upstream", "뒤쪽 확인", "上流")],
  ];
}
function labels() {
  const id = scenes.indexOf(scene),
    pick = id === 0,
    aisle = id === 1;
  $("angles").hidden = aisle;
  tabs(
    "stations",
    [
      t("Robot pick", "로봇 집기", "ロボットピッキング"),
      t("Aisle width", "통로 폭", "通路幅"),
      t("Sorting arm", "분류 로봇", "仕分けロボット"),
    ],
    id,
  );
  const title = t(
    "Factory and warehouse vision in 3D",
    pick ? "로봇은 케이블을 제대로 잡았을까요?" : aisle ? "로봇이 통로를 지날 수 있을까요?" : "케이블이 분류함에 들어갔을까요?",
    "工場・倉庫の3D映像分析",
  );
  document.title = title + " · Aetherion Edge Vision";
  $("stations").ariaLabel = title;
  const related = $("handlingLink");
  related.href = "handling.html?lang=" + document.documentElement.lang +
    (pick ? "#roll" : aisle ? "#pouch" : "#carton");
  related.textContent = pick
    ? t("When a part falls · Inspect the retry →",
        "로봇이 부품을 놓쳤다가 다시 잡는 과정 보기 →",
        "部品を落としてからつかみ直すまで →")
    : aisle
      ? t("Inside a bin · Trace the robot arm →",
          "선반에 물건을 넣을 때 로봇 팔이 움직인 경로 보기 →",
          "棚に収納するときのアームの軌跡を見る →")
      : t("Package defects · Follow a loose piece →",
          "포장이 벌어지고 일부가 떨어지는 순간 보기 →",
          "包装が開いて一部が落ちる瞬間を見る →");
  $("project").href =
    "https://labs.atrn.ai/" +
    ({ ko: "ko/", ja: "ja/" }[document.documentElement.lang] || "") +
    "vision/";
  write(
    "question",
    [
      t(
        "One order. How many cartons did the robot lift?",
        "주문은 상자 한 개인데, 로봇은 몇 개를 집었을까요?",
        "注文は1箱。ロボットが持ち上げたのは何箱？",
      ),
      t(
        "Can the robot still get through?",
        "선반을 옮겨도 로봇이 통로를 지날 수 있을까요?",
        "棚を動かしてもロボットは通れる？",
      ),
      t(
        "Where did the line stop first?",
        "상자가 쌓이기 전에 어디서 먼저 멈췄을까요?",
        "箱がたまる前、最初に止まったのはどこ？",
      ),
    ][id],
  );
  write(
    "guide",
    [
      t(
        "Compare the overhead and side views at 6 s. Count the pink marks.",
        "6초 지점에서 위와 옆을 번갈아 보며 분홍색 표식을 세어 보세요.",
        "6秒の場面を真上と横から見て、ピンクの印を数えてみましょう。",
      ),
      t(
        "Move the rack, then check the narrowest estimate against 140 cm.",
        "선반을 움직여 보세요. 측정 오차를 감안해도 통로 폭이 140 cm 이상이어야 합니다.",
        "棚をずらし、誤差を含めた最小幅が140 cm以上か確認しましょう。",
      ),
      t(
        "Rewind to the first stop. Compare the gate log with the upstream camera.",
        "처음 멈춘 순간으로 돌아가 분기판 기록과 뒤쪽 영상을 비교하세요.",
        "最初の停止まで戻り、ゲートの記録と上流の映像を比べましょう。",
      ),
    ][id],
  );
  tabs(
    "variants",
    [
      [
        t("Stacked", "겹쳐 집기", "重なり"),
        t("Shifted", "선반 이동", "棚の移動"),
        t("Jam", "정체", "滞留"),
      ][id],
      [
        t("Single", "한 개 집기", "1箱"),
        t("As drawn", "원래 위치", "図面通り"),
        t("Clear", "정상 이송", "正常"),
      ][id],
      id === 2
        ? t("No log", "기록 없음", "記録なし")
        : t("No camera", "영상 없음", "映像なし"),
    ],
    cases.indexOf(mode),
  );
  tabs(
    "angles",
    pick
      ? [t("Side", "옆에서", "側面"), t("Overhead", "위에서", "真上")]
      : aisle
        ? [
            t(
              "Overhead · 1 cm/px",
              "천장 카메라 · 1 cm/px",
              "天井カメラ · 1 cm/px",
            ),
          ]
        : [t("Gate", "분기판", "ゲート"), t("Upstream", "뒤쪽", "上流")],
    camera,
  );
  group("angles").forEach(
    (b) => (b.disabled = aisle || (mode === "offline" && pick)),
  );
  write("type", t("3D simulation", "3D 모의실험", "3Dシミュレーション"));
  document.querySelector(".transport span").textContent = t(
    "12 s",
    "12초",
    "12秒",
  );
  write("elapsed", t("Elapsed", "경과 시간", "経過時間"));
  $("seek").ariaLabel = t(
    "Replay time in seconds",
    "재생 시간(초)",
    "再生時間（秒）",
  );
  $("scene").ariaLabel = t(
    "Drag or use arrows to rotate the 3D scene",
    "드래그하거나 방향키를 눌러 3D 장면을 돌리세요.",
    "ドラッグまたは矢印キーで3Dシーンを回転",
  );
  $("camera").ariaLabel = group("angles")[camera].textContent;
  $("plus").ariaLabel = t("Zoom in", "확대", "拡大");
  $("minus").ariaLabel = t("Zoom out", "축소", "縮小");
  write("home", t("Reset view", "시점 초기화", "視点を戻す"));
  write("lost", t("No camera signal", "영상이 끊겼습니다", "映像なし"));
  $("lost").hidden = mode !== "offline" || id === 2;
  $("calibration").hidden = !aisle;
  $("tracks").hidden = id !== 2;
  write("move", t("Rack shift", "선반 이동", "棚のずれ"));
  write("tolerance", t("Error", "측정 오차", "測定誤差"));
  $("shift").nextElementSibling.textContent = $("shift").value + " cm";
  $("error").nextElementSibling.textContent = "±" + $("error").value + " cm";
  write(
    "how",
    t(
      "How to read this simulation and its limits",
      "분석 방법과 모의실험의 한계",
      "分析方法とシミュレーションの限界",
    ),
  );
  write(
    "limits",
    [
      t(
        "At 6 s the side camera counts visible marks by color, size and spacing. It cannot read product IDs or exclude a completely hidden carton.",
        "6초 지점의 옆면 영상에서 색과 크기, 간격으로 표식을 셉니다. 상품 번호는 읽지 못하며 완전히 가려진 상자는 보이지 않습니다.",
        "6秒時点の側面画像から色・大きさ・間隔で印を数えます。品番の識別や完全に隠れた箱の検出はできません。",
      ),
      t(
        "Teal lines show the original rack. The gap between pink strips is measured in a calibrated overhead image. Body 120 cm, allowance 10 cm per side. This checks straight clearance only.",
        "청록색 선은 선반의 원래 위치입니다. 보정한 천장 영상에서 분홍색 두 선 사이를 잽니다. 직선 통로에서 로봇 폭 120 cm에 좌우 여유 10 cm씩을 더해 비교합니다.",
        "青緑の線は元の棚位置です。補正済みの天井画像でピンクの線の間隔を測り、車幅120 cmに左右各10 cmを加えた直線区間のみを比較します。",
      ),
      t(
        "Four simulated tracks sampled at 10 Hz. A stop requires 0.5 s within 1 cm. A gate timeout in the preceding second is a lead only. No video tracking or confirmed failure diagnosis.",
        "가상 상자 4개의 위치를 초당 10회 기록합니다. 상자가 0.5초 동안 기준점에서 1 cm 안에 머물면 정지로 봅니다. 직전 1초의 응답 지연은 참고용입니다. 실제 영상을 추적하거나 설비 고장을 진단하지 않습니다.",
        "仮想の箱4個の位置を毎秒10回記録し、0.5秒間、基準から1 cm以内に留まると停止と判定します。直前1秒の応答遅れは手がかりです。実映像の追跡や故障の断定はできません。",
      ),
    ][id] +
      " " +
      t(
        "Synthetic data only. No equipment control.",
        "모든 장면과 입력은 합성입니다. 실제 장비를 제어하지 않습니다.",
        "すべて合成データで、実機の制御は行いません。",
      ),
  );
  events = jumpLabels();
  group("jumps").forEach((b, i) => {
    const [s, label] = events[i];
    b.textContent = label;
    const span = document.createElement("b");
    span.textContent = duration(s);
    b.append(span);
  });
  if (!available) {
    $("fault").querySelector("p").textContent = t(
      "3D unavailable. Check WebGL 2 and reload.",
      "3D 화면을 열 수 없습니다. WebGL 2 지원 여부를 확인해 주세요.",
      "3Dを表示できません。WebGL 2の対応状況をご確認ください。",
    );
    write("reload", t("Reload", "다시 불러오기", "再読み込み"));
  }
}
function reading(state, metric, finding, reason) {
  $("evidence").dataset.state = state;
  const units = (text) => text.replace(/(\d) (cm|s)\b/g, "$1\u00a0$2");
  write("metric", units(metric));
  write("finding", units(finding));
  write("reason", units(reason));
  return state;
}
function evidence() {
  const unknown = t("Inconclusive", "판정 보류", "判定保留");
  if (scene === "stop") return trace();
  if (mode === "offline")
    return reading(
      "unknown",
      $("lost").textContent,
      unknown,
      t(
        "Restore the camera to compare the scene.",
        "영상을 복구한 뒤 다시 확인하세요.",
        "映像を復旧して再確認してください。",
      ),
    );
  if (scene === "pick") {
    const metric = t(
      "Side inspection · 6.0 s",
      "측면 검사 · 6.0초",
      "側面検査 · 6.0秒",
    );
    if (camera === 1)
      return reading(
        "unknown",
        t("Overhead", "상부 카메라", "上部カメラ"),
        unknown,
        t(
          "A lower carton can be hidden. Check the side view at 6 s.",
          "아래 상자가 가려질 수 있습니다. 6초 지점에서 옆면을 보세요.",
          "下の箱は隠れます。6秒で側面を確認してください。",
        ),
      );
    if (time < 6)
      return reading(
        "wait",
        metric,
        t("Before inspection", "검사 전", "検査前"),
        t(
          "Watch what happens as the gripper rises.",
          "집게가 올라올 때 아래 상자를 보세요.",
          "持ち上げる瞬間に下の箱を見てください。",
        ),
      );
    if (analysis.status === "double")
      return reading(
        "alert",
        metric,
        t("2 marks · recheck", "표식 2개 · 재검사", "印が2つ · 再確認"),
        t(
          "One carton was requested. Check the stack before updating inventory.",
          "주문 수량은 한 개입니다. 재고에서 빼기 전에 겹친 상자를 분리해 확인하세요.",
          "注文は1箱です。在庫を更新する前に、重なった箱を分けて確認します。",
        ),
      );
    if (analysis.status === "single")
      return reading(
        "ok",
        metric,
        t("1 mark visible", "표식 1개 확인", "見える印は1つ"),
        t(
          "The visible count matches the order. Hidden items remain possible.",
          "보이는 수량은 주문과 맞습니다. 완전히 가려진 물건은 확인할 수 없습니다.",
          "見える数は注文と一致します。完全に隠れた箱は判別できません。",
        ),
      );
    return reading(
      "unknown",
      metric,
      unknown,
      t(
        "Check mark visibility.",
        "표식이 보이는지 확인하세요.",
        "印が見えるか確認してください。",
      ),
    );
  }
  const { gap, lowerCm, upperCm, requiredCm, state, shortfallCm } = analysis;
  const plan = t(
    "Plan 200 cm · required 140 cm",
    "도면 200 cm · 필요 폭 140 cm",
    "図面200 cm · 必要幅140 cm",
  );
  if (!gap)
    return reading(
      "unknown",
      plan,
      unknown,
      t(
        "Check both reference strips.",
        "기준선 두 개를 확인하세요.",
        "基準線を2本とも確認してください。",
      ),
    );
  const range = lowerCm + "–" + upperCm + " cm";
  const delta = shortfallCm + " cm";
  const msg =
    state === "fits"
      ? t(
          "The lower bound fits. Play to watch the robot pass.",
          "가장 좁은 곳도 폭이 충분합니다. 재생을 눌러 로봇이 지나가는 모습을 보세요.",
          "最小幅でも通れます。再生して確認してください。",
        )
      : state === "blocked"
        ? t(
            "Move the rack back at least " +
              delta +
              " to clear the lower bound.",
            "최소 폭을 확보하려면 선반을 " + delta + " 이상 되돌려야 합니다.",
            "最小幅の確保には棚を" + delta + "以上戻します。",
          )
        : t(
            "The interval spans " +
              requiredCm +
              " cm. Reduce measurement error or widen the gap.",
            "측정 오차에 따라 결과가 달라집니다. 오차를 줄이거나 통로를 넓혀 보세요.",
            "誤差で結果が変わります。誤差を減らすか、通路を広げてください。",
          );
  return reading(
    state === "fits" ? "ok" : state === "blocked" ? "alert" : "unknown",
    plan,
    range +
      " · " +
      (state === "fits"
        ? t("Fits", "통과", "通過")
        : state === "blocked"
          ? t("Blocked", "폭 부족", "幅不足")
          : t("Wait", "재측정", "再測定")),
    msg,
  );
}
function trace() {
  const { first, candidate, stops } = review(record, time);
  const line = record.log.filter((e) => e.time <= time).at(-1);
  const metric =
    mode === "offline"
      ? t("Equipment log unavailable", "설비 기록 없음", "設備記録なし")
      : !line
        ? t("Waiting for gate command", "분기판 명령 대기", "ゲートの指令待ち")
        : duration(line.time) +
          " · " +
          {
            request: t("Open requested", "열림 명령", "開指令"),
            open: t("Open confirmed", "열림 확인", "開確認"),
            timeout: t("No open response", "열림 응답 지연", "開応答なし"),
          }[line.type];
  const total = stops.filter(Boolean).length;
  write(
    "traceKey",
    t(
      "Distance along belt · 4 tracks · teal leads",
      "상자 4개의 이동 경로 · 맨 앞은 청록색",
      "搬送位置 · 4箱 · 青緑が先頭",
    ),
  );
  const chart = $("chart");
  const paths = [0, 1, 2, 3].map((i) => {
    const pts = record.samples
      .filter((s) => s.time <= time && s.tracks[i] != null)
      .map((s) => s.time * 25 + "," + (29 - s.tracks[i] * 6))
      .join(" ");
    return (
      '<polyline fill="none" stroke="' +
      (i ? "var(--mute)" : "var(--accent)") +
      '" stroke-width="' +
      (i ? 1.4 : 3) +
      '" points="' +
      pts +
      '"/>'
    );
  });
  chart.innerHTML =
    '<path d="M0 29h300M75 0v58M150 0v58M225 0v58" stroke="var(--edge)"/>' +
    paths.join("") +
    '<path stroke="var(--hot)" stroke-width="2" d="M' +
    time * 25 +
    ' 0v58"/>';
  if (!first) {
    const onset = events[1][0];
    if (mode !== "clear" && time === onset && !playing)
      return reading(
        "wait",
        metric,
        t("First still frame", "처음 멈춘 장면", "停止の瞬間"),
        t(
          "Play another 0.5 s to confirm the stop.",
          "0.5초 더 재생하면 정지 여부를 확인할 수 있습니다.",
          "あと0.5秒再生すると停止を確認できます。",
        ),
      );
    if (time === 12)
      return reading(
        "ok",
        metric,
        t("No sustained stop", "계속 멈춘 상자 없음", "停止なし"),
        t(
          "All four tracked cartons passed the gate.",
          "추적한 상자 네 개가 분기판을 지났습니다.",
          "追跡した4箱はゲートを通過しました。",
        ),
      );
    return reading(
      "wait",
      metric,
      t("Checking movement", "이동 확인 중", "移動を確認中"),
      t(
        "A stop needs 0.5 s of stillness. Watch the teal carton.",
        "청록색 상자를 보세요. 0.5초간 움직임이 없어야 정지로 기록합니다.",
        "青緑の箱に注目。0.5秒間動かなければ停止と記録します。",
      ),
    );
  }
  const sec = duration(first.time);
  return reading(
    "alert",
    metric,
    t(
      "First stop " + sec + " · " + total + " stopped",
      "첫 정지\u00a0" + sec + " · " + total + "개 정지",
      "最初の停止 " + sec + " · " + total + "箱停止",
    ),
    candidate
      ? t(
          "The gate did not confirm opening before the first stop. Inspect it first. Cause unconfirmed.",
          "처음 멈추기 전에 분기판이 열렸다는 응답이 없었습니다. 분기판부터 확인하세요. 원인은 아직 알 수 없습니다.",
          "最初の停止前に開応答がありません。まずゲートを点検。原因は未確定です。",
        )
      : t(
          "The lead carton stopped first. The cause is unknown without a matching log.",
          "맨 앞 상자가 먼저 멈췄습니다. 같은 시각의 설비 기록이 없어 원인을 좁히기 어렵습니다.",
          "先頭の箱が最初に停止。対応する記録がなく原因を絞れません。",
        ),
  );
}
function update() {
  if (!available || !inSim) return;
  write("time", duration(time));
  $("seek").value = time;
  write(
    "play",
    playing
      ? t("Ⅱ Pause", "Ⅱ 일시정지", "Ⅱ 一時停止")
      : time >= 12
        ? t("↻ Replay", "↻ 다시 보기", "↻ もう一度")
        : t("▶ Play", "▶ 재생", "▶ 再生"),
  );
  group("jumps").forEach((b, i) =>
    b.setAttribute(
      "aria-pressed",
      Math.abs(time - events[i][0]) < 0.001 &&
        (scene !== "stop" || camera === (i === 2 ? 1 : 0)),
    ),
  );
  graphics.draw(time, camera, evidence());
}
function pause() {
  playing = false;
  cancelAnimationFrame(raf);
}
function jump(n) {
  pause();
  time = n;
  update();
}
function tick(now) {
  time = Math.min(12, Math.max(0, (now - start) / 1000));
  if (time === 12) pause();
  update();
  if (playing) raf = requestAnimationFrame(tick);
}
function configure(next, variant, keep = false) {
  pause();
  scene = next;
  mode = variant;
  camera = 0;
  time = scene === "stop" ? 5.2 : 6;
  if (scene === "aisle" && !keep) {
    if (mode === "test") $("shift").value = 90;
    if (mode === "clear") $("shift").value = 0;
  }
  record = recording(mode);
  if (available)
    analysis = graphics.configure(
      scene,
      mode,
      +$("shift").value,
      +$("error").value,
      keep,
    );
  labels();
  update();
}
function route() {
  const target = location.hash.slice(1);
  const current = scenes.includes(target) ? target : "pick";
  field.close();
  measured.close();
  scene = current;
  inDepth = !inSim && !legacy && current !== "aisle";
  modeLabels();
  $("measured").hidden = !inDepth;
  $("field").hidden = inSim || inDepth;
  $("synthetic").hidden = !inSim;
  $("simulationNotes").hidden = !inSim;
  if (inSim) configure(current, "test");
  else {
    mode = "test";
    camera = 0;
    record = recording("test");
    labels();
    if (inDepth) measured.open(current);
    else field.open(current);
  }
}
function fail() {
  pause();
  available = false;
  $("bench").hidden = true;
  $("fault").hidden = false;
  $("variants").hidden = true;
  labels();
}
$("reload").onclick = () => location.reload();
group("stations").forEach(
  (b, i) =>
    (b.onclick = () => {
      if (location.hash !== "#" + scenes[i]) location.hash = scenes[i];
    }),
);
group("variants").forEach(
  (b, i) => (b.onclick = () => configure(scene, cases[i])),
);
group("angles").forEach(
  (b, i) =>
    (b.onclick = () => {
      camera = i;
      labels();
      if (scene === "pick") jump(6);
      else update();
    }),
);
group("jumps").forEach(
  (b, i) =>
    (b.onclick = () => {
      if (scene === "stop") camera = i === 2 ? 1 : 0;
      jump(events[i][0]);
      labels();
    }),
);
$("shift").oninput = $("error").oninput = () =>
  configure(
    "aisle",
    mode === "offline" ? mode : +$("shift").value ? "test" : "clear",
    true,
  );
$("seek").oninput = (e) => jump(+e.target.value);
$("play").onclick = () => {
  if (playing) {
    jump(time);
    return;
  }
  if (time >= 12) time = 0;
  start = performance.now() - time * 1000;
  playing = true;
  raf = requestAnimationFrame(tick);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) jump(time);
});
let inSim = false,
  inDepth = false,
  legacy = false;
function modeLabels() {
  $("rgbd").hidden = scene === "aisle";
  write("rgbd", t("RGB-D replay", "실측 3D", "実測3D"));
  write(
    "observed",
    scene === "aisle"
      ? t("Footage + 3D", "실제 영상 + 3D", "実映像＋3D")
      : t("Warehouse", "작업 기록", "倉庫映像"),
  );
  write("simulated", t("Simulation", "조건 실험", "シミュレーション"));
  $("rgbd").setAttribute("aria-pressed", inDepth);
  $("observed").setAttribute("aria-pressed", !inSim && !inDepth);
  $("simulated").setAttribute("aria-pressed", inSim);
}
async function openMode(view) {
  pause();
  const sim = view === "sim";
  legacy = view === "record";
  inSim = sim;
  route();
  if (sim && !available)
    try {
      graphics = await import("./industry-scene.js");
      if (!inSim || available) return;
      graphics.init(
        $("scene"),
        $("camera"),
        $("home"),
        $("plus"),
        $("minus"),
        fail,
      );
      available = true;
      configure(scene, mode, true);
    } catch (error) {
      console.error(error);
      fail();
    }
}
function switchMode(view) {
  const url = new URL(location.href);
  if (view === (url.searchParams.get("view") || "")) return;
  if (view) url.searchParams.set("view", view);
  else url.searchParams.delete("view");
  history.replaceState(history.state, "", url);
  openMode(view);
}
$("rgbd").onclick = () => switchMode("");
$("observed").onclick = () => switchMode(scene === "aisle" ? "" : "record");
$("simulated").onclick = () => switchMode("sim");
addEventListener("hashchange", () =>
  openMode(new URL(location.href).searchParams.get("view")),
);
addEventListener("visionlanguage", () => {
  modeLabels();
  labels();
  if (inSim) update();
  else if (inDepth) measured.translate();
  else field.translate();
});
openMode(new URL(location.href).searchParams.get("view"));
