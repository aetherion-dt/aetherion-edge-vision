import {
  assess,
  signals,
  replayReview,
  replayThreshold,
  containedPixel,
  compareLoad,
} from "./industry-evidence.mjs";
import {
  t,
  mm,
  pct,
  scenarios,
  diagnosis,
  phaseName,
  why,
  liveState,
  checkpoints,
  tour,
} from "./industry-guidance.js";
import { comparePair } from "./industry-pair.js";
import { readDepth } from "./industry-range.mjs";

const host = document.getElementById("measured");
const $ = (id) => document.getElementById(id);
const path = "media/industry/";
const views = () => [
  t("Front", "정면", "正面"),
  t("Top", "위", "上"),
  t("Left wrist", "왼손", "左手首"),
  t("Right wrist", "오른손", "右手首"),
];
const side = (i) => (i ? t("R", "오른쪽", "右") : t("L", "왼쪽", "左"));
const sec = (value) => value.toFixed(2) + t(" s", "초", "秒");
const btn = (id, title, body, add = "") =>
  `<button type="button" id="${id}" aria-label="${title}" title="${title}" ${add}>${body || title}</button>`;
const write = (id, text) => {
  const node = $(id);
  if (node.textContent !== text) node.textContent = text;
};
const group = (id, index) =>
  $(id)
    .querySelectorAll("button")
    .forEach((b, i) => b.setAttribute("aria-pressed", i === index));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const videoMessage = () =>
  t(
    "Loading camera frames…",
    "카메라 영상을 불러오는 중…",
    "カメラ映像を読み込み中…",
  );
const depthMessage = () =>
  t("Loading depth…", "깊이 기록을 불러오는 중…", "深度を読み込み中…");
function intro(pick, take) {
  if (take === "carry")
    return [
      t(
        "Did the cable clear the bin on the first try?",
        "이번에는 한 번에 케이블을 들어 올렸을까요?",
        "今回は一度で持ち上がった？",
      ),
      t(
        "Follow the left wrist, then check that the cable rose in the front view.",
        "왼쪽 손목 영상을 먼저 보고, 정면에서 케이블이 따라 올라오는지 확인하세요.",
        "左手首を確認し、正面でケーブルも上がったか見てみましょう。",
      ),
    ];
  if (take === "bin")
    return [
      t(
        "Did the cable stay in the destination bin?",
        "분류함에 케이블이 남았을까요?",
        "ケーブルは仕分け箱に残った？",
      ),
      t(
        "Watch the handoff, then compare the bin before and after release.",
        "오른쪽 집게가 케이블을 넘겨받았는지 확인하고, 집게를 벌리기 전후로 분류함에 무엇이 달라졌는지 보세요.",
        "受け渡し直後の右手首と、投入前後の箱を確認します。",
      ),
    ];
  return pick
    ? [
        t(
          "Did the robot lift the cable?",
          "로봇은 케이블을 제대로 잡았을까요?",
          "閉じたらケーブルをつかめた？",
        ),
        t(
          "Compare each closure with the upward motion and the wrist view.",
          "첫 번째 시도와 두 번째 시도에서 케이블이 따라 올라오는지 비교해 보세요.",
          "閉じた後にケーブルも一緒に上がるかを比べます。",
        ),
      ]
    : [
        t(
          "Why did the cable miss its bin?",
          "케이블은 왜 분류함에 들어가지 못했을까요?",
          "なぜケーブルが箱に届かなかった？",
        ),
        t(
          "Play the handoff slowly. Check the right wrist as the left opens.",
          "천천히 재생하면서 왼쪽 집게가 벌어질 때 오른쪽 집게 아래를 보세요.",
          "左が開く瞬間、右に何が起きるかスロー再生します。",
        ),
      ];
}

function loadPanel() {
  return `<div id="dLoad" hidden>
    <div class="dRow">
      <b>${t("Right wrist · 0.5 s median", "오른쪽 손목 토크 · 0.5초 중앙값", "右手首トルク・0.5秒の中央値")}</b>
      <b id="dTorque"></b>
    </div>
    <div class="dBand" aria-hidden="true"><i id="dSamples"></i><i id="dCurrent"></i></div>
    <p id="dReference"></p>
    <p id="dDiagnostic"></p>
  </div>`;
}
function showLoad(value) {
  const panel = $("dLoad");
  if (!panel) return;
  panel.hidden = !value;
  if (!value) return;
  const { low, high, population, median, baseline, count, outside } = value;
  const ref = low.toFixed(3) + "–" + high.toFixed(3) + " N·m";
  const scale = (x) => clamp(x / (high * 1.08), 0, 1) * 100 + "%";
  if (!$("dSamples").children.length) {
    $("dSamples").innerHTML = baseline
      .map((x) => `<i style="left:${scale(x)}"></i>`)
      .join("");
    write(
      "dReference",
      t(
        `Range of ${population} successful handoffs · ${ref}`,
        `인계에 성공한 다른 ${population}회의 범위 · ${ref}`,
        `別の受け渡し成功${population}回の範囲・${ref}`,
      ),
    );
  }
  $("dCurrent").hidden = median == null;
  if (median != null) $("dCurrent").style.left = scale(median);
  panel.dataset.zone = outside || "pending";
  write(
    "dTorque",
    median != null
      ? median.toFixed(3) + " N·m"
      : count
        ? count + "/15"
        : t("Waiting", "측정 전", "計測待ち"),
  );
  const summary =
    outside === "low"
      ? t(
          "Below every reference. Recheck contact on the receiving side. Torque alone cannot identify the cause.",
          "인계에 성공한 사례보다 토크가 낮습니다. 오른쪽 집게가 닿은 곳을 확인하세요. 토크만으로 원인을 알 수는 없습니다.",
          "成功例の範囲未満。右の接触位置を再確認します。トルクだけで原因は特定できません。",
        )
      : outside === "within"
        ? t(
            "Inside the reference range. Check visually that the cable reached the bin.",
            "토크가 인계 성공 사례의 범위 안에 있습니다. 케이블이 분류함에 들어갔는지는 영상으로 확인하세요.",
            "成功例の範囲内です。実際に箱に入ったかは映像で確認します。",
          )
        : outside === "high"
          ? t(
              "Above the reference range. Inspect the handoff.",
              "인계 성공 사례보다 토크가 높습니다. 케이블을 건네는 장면을 확인하세요.",
              "成功例の範囲を超えています。受け渡しを確認します。",
            )
          : t(
              "Compare 15 samples after the left jaw starts opening. The sensor measures wrist torque, not grip strength.",
              "왼쪽 집게가 벌어지기 시작한 뒤 측정한 값 15개를 비교합니다. 손목 토크로 케이블을 잡는 힘을 알 수는 없습니다.",
              "左が開き始めてから15点を照合。手首トルクと指の把持力は異なります。",
            );
  write("dDiagnostic", summary);
}

function retrospective(pick, timing) {
  const panel = $("dReview");
  if (!timing.every((x) => x.review)) return;
  const min = [2, 3, 4, 5];
  const base = replayReview(timing, pick);
  const label = t(
    "Required frames out of five",
    "5장 중 몇 장에서 보여야 할까요?",
    "5枚中、必要な検出枚数",
  );
  const title = pick
    ? t(
        `AI flagged ${base.counted} picks. Why do ${base.check.length} trials disagree?`,
        `AI는 케이블을 ${base.counted}번 집었다고 판단했습니다. ${base.check.length}번의 작업에서 기록과 달랐던 이유는 뭘까요?`,
        `AIの把持候補は${base.counted}件。記録と違う${base.check.length}試行の理由は？`,
      )
    : t(
        `AI held ${base.check.length} transfers for review, including ${base.missed} successful ones`,
        `AI가 판단을 보류한 ${base.check.length}건 중 ${base.missed}건은 인계에 성공했습니다`,
        `AIが保留した${base.check.length}件のうち${base.missed}件は受け渡しに成功`,
      );
  const desc = pick
    ? t(
        "After the closed tip rises 90 mm, look for cable in the left wrist view over half a second. A cable in the pile can still fill the frame.",
        "왼쪽 집게가 케이블을 잡으려 한 지점에서 90 mm 올라가면 0.5초 동안 손목 영상을 분석합니다. 아무것도 잡지 못해도 뒤쪽의 케이블이 찍힐 수 있습니다.",
        "閉じた左の先端が90 mm上がってから0.5秒、手首でケーブルを探します。つかめなくても山が映ることがあります。",
      )
    : t(
        "Look for cable at the right wrist during the half-second after the left starts opening. Check the torque separately. It does not measure jaw pressure.",
        "왼쪽 집게가 벌어지기 시작한 뒤 0.5초간 오른쪽 손목 영상에 케이블이 보이는지 확인합니다. 손목 토크는 참고값으로, 집는 힘을 뜻하지 않습니다.",
        "左が開き始めてから0.5秒、右手首にケーブルが映るか確認します。手首トルクは別の手掛かりで、把持力は測れません。",
      );
  const support = t("Frames", "감지한 장수", "検出枚数");
  const qty = pick
    ? t("Rise", "최대 높이 차", "最大上昇")
    : t("Torque", "토크", "トルク");
  panel.innerHTML = `<summary>${title}</summary>
    <div class="dReviewGrid">
      <div>
        <div class="dRuleChoices"><b>${label}</b>
        <div class="switch" id="dMinimum" role="group" aria-label="${label}">${min.map((v) => btn("dMin" + v, v + " / 5")).join("")}</div></div>
        <div id="dCompare" aria-live="polite" aria-atomic="true" class="dStats"></div>
        <p>${desc}</p>
        <p>${t(
          "The headline uses 3 of 5. A frame must score ≥0.70 and be within 25 ms. Each trial was excluded from its own wrist model. These RGB trials lack the full depth checks.",
          "제목은 5장 중 3장을 기준으로 합니다. 영상 점수가 0.70 이상이고 시차가 25 ms 이내인 장면만 셉니다. 각 작업은 해당 모델의 학습에서 제외했고, 여기서는 깊이값을 쓰지 않았습니다.",
          "見出しは5枚中3枚の条件です。スコア0.70以上、時間差25 ms以内を数えます。各試行は判定に使うモデルの学習から除外。ここでは深度の検証は行いません。",
        )}</p>
      </div>
      <div>
        <table><caption>${pick ? t("Disagreements by trial", "기록과 다른 작업", "記録との違い") : t("Transfers needing a second look", "다시 볼 인계 장면", "再確認する受け渡し")}</caption>
          <thead><tr>${[t("Trial", "작업", "試行"), qty, support, t("Review", "판단", "判定")].map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead>
          <tbody id="dCases"></tbody>
        </table>
        <p>${
          pick
            ? t(
                "Check a second angle before counting. Values separated by / show separate attempts.",
                "케이블이 더미에서 떨어져 나왔는지 정면에서도 확인한 뒤 세세요. 두 값은 첫 시도와 재시도 순서입니다.",
                "山から離れたことを正面でも確認してから数えます。2つの値は初回と再試行の順です。",
              )
            : t(
                "Review the other camera before rejecting a transfer. A missing wrist cue alone does not imply a drop.",
                "손목 영상에서 케이블이 사라져도 떨어졌다고 단정할 수 없습니다. 정면 영상도 확인하세요.",
                "失敗とする前に正面も確認します。手首に映らないだけで落下とはいえません。",
              )
        }</p>
        ${
          pick
            ? ""
            : `<p>${t(
                "The 25-trial export samples #14 about 10 ms later than the RGB-D export. Their half-second medians are 0.038 and 0.034 N·m, respectively.",
                "작업 #14는 25회 비교에 쓴 측정 시각이 3D 재생보다 약 10 ms 늦습니다. 같은 0.5초를 봐도 토크 중앙값이 표에서는 0.038 N·m, 3D 재생에서는 0.034 N·m입니다.",
                "試行 #14 の25試行版は3D版より約10 ms遅く標本化されています。0.5秒の中央値は表で0.038、3D再生で0.034 N·mです。",
              )}</p>`
        }

      </div>
    </div>`;
  const select = (v, i) => {
    group("dMinimum", i);
    const r = replayReview(timing, pick, v);
    const stats = [
      [t("AI picks", "AI 후보", "AI候補"), r.counted],
      [t("Recorded", "성공 기록", "成功記録"), r.expected],
      [t("Extra", "과다 집계", "過大計上"), r.extra],
      [t("Missed", "집계 누락", "見逃し"), r.missed],
    ];
    if (!pick) stats[0][0] = t("AI candidates", "AI 후보", "AI候補");
    $("dCompare").innerHTML = stats
      .map(
        ([name, n], i) =>
          `<div><small>${name}</small><b class="${i >= 2 && n ? "discrepancy" : ""}">${n}</b></div>`,
      )
      .join("");
    $("dCases").innerHTML = r.check
      .map((row) => {
        const kind = row.extra
          ? t("Extra", "과다 집계", "過大計上")
          : row.missed
            ? t("Missed", "집계 누락", "見逃し")
            : t("Drop held", "낙하 시 보류", "落下保留");
        const value = pick
          ? row.peak.map(Math.round).join(" / ") + " mm"
          : row.load == null
            ? "—"
            : row.load.toFixed(3) + " N·m";
        return `<tr><th scope="row">#${String(row.id).padStart(2, "0")}</th><td>${value}</td><td>${row.support.join(" / ")}</td><td>${kind}</td></tr>`;
      })
      .join("");
  };
  min.forEach((v, i) => ($("dMin" + v).onclick = () => select(v, i)));
  select(3, 1);
  panel.hidden = false;
}

function policyPanel(pick, timing, initial, jump) {
  const criteria = pick ? [4, 12, 25, 42] : [0.5, 1, 1.5, 1.8];
  const label = pick
    ? t(
        "Count a closure at or below",
        "한 번 잡았다고 볼 최대 간격",
        "この開き以下で把持と判定",
      )
    : t(
        "Accept handoff after at least",
        "양쪽 집게가 동시에 기준 간격을 유지하는 시간",
        "両方の開きが狭まった最短時間",
      );
  const a = timing.find((x) => x.id === 14),
    b = timing.find((x) => x.id === 17);
  const marks = pick ? a.closes : [a.overlap, b.overlap];
  const [x, y] = marks.map((x) => (pick ? mm(x) : sec(x / 30)));
  const title = pick
    ? t(
        "Can jaw width count picks?",
        "집게 끝의 간격만 보고 케이블을 몇 번 들어 올렸는지 알 수 있을까요?",
        "開きだけで個数を数えられる？",
      )
    : t(
        "Would waiting longer catch the drop?",
        "케이블을 놓쳤을 때와 잘 건넸을 때, 어느 쪽이 더 오래 걸렸을까요?",
        "長く閉じれば落下を見分けられる？",
      );
  const pair = pick
    ? t(
        `The first and second attempts both reached ${x}. Only the second lifted the cable.`,
        `두 번 모두 간격이 ${x}까지 좁아졌지만 두 번째에만 케이블이 올라왔습니다.`,
        `どちらも${x}まで閉じましたが、ケーブルが上がったのは2回目です。`,
      )
    : t(
        `Both jaws stayed narrow for ${x} in the drop and ${y} in the delivery. The failed handoff lasted longer.`,
        `양쪽 집게의 간격이 모두 기준보다 좁았던 시간을 쟀습니다. 케이블을 놓친 쪽이 ${x}로, 분류함에 넣은 쪽(${y})보다 길었습니다.`,
        `落下した試行は${x}、投入できた試行は${y}。落下した方が長く閉じていました。`,
      );
  const trials = timing.filter((row) => pick || row.passed != null).length;
  $("dRule").innerHTML = `<section>
    <div class="dRow"><b>${t("Rule check", "기준 바꿔 보기", "判定条件の検証")}</b><span>${t(`${trials} trials`, `실제 작업 ${trials}회`, `実測 ${trials}試行`)}</span></div>
    <h2>${title}</h2><p>${pair}</p>
    <div class="dPair">
     ${btn("dPair0", pick ? t("First closure", "첫 시도", "1回目") : t("Dropped", "낙하", "落下"), "▶ " + (pick ? t("First", "첫 시도", "1回目") : t("Drop", "낙하", "落下")) + " · " + x)}
     ${btn("dPair1", pick ? t("Second closure", "두 번째 시도", "2回目") : t("Delivered", "투입 성공", "投入成功"), "▶ " + (pick ? t("Second", "재시도", "2回目") : t("Delivery", "투입", "投入")) + " · " + y)}
    </div>
    ${btn("dTogether", t("Compare side by side", "두 영상 비교", "映像を並べて比較"), null, 'aria-haspopup="dialog"')}
  </section>
  <section>
    <div class="dRuleChoices"><b>${label}</b>
    <div class="switch" role="group" id="dThreshold" aria-label="${label}">${criteria.map((v, i) => btn("dLevel" + i, pick ? mm(v) : sec(v))).join("")}</div></div>
    <div class="dStats" id="dStats" aria-live="polite" aria-atomic="true"></div>
    <p>${
      pick
        ? t(
            "One count per closure, versus one per successful trial. Verify the lift in both views before counting.",
            "로봇이 집으려 한 횟수와 실제로 들어 올린 횟수를 비교합니다. 정면과 손목 영상에서 케이블을 따라가 보세요.",
            "閉じるたびに数えた値と、試行ごとの成功記録を比較します。正面と手首で持ち上げを確認してから数えます。",
          )
        : t(
            "Final overlap at ≤42 mm left and ≤60 mm right. This measures gap, not holding force. Check retention after release.",
            "왼쪽 간격이 42 mm 이하, 오른쪽이 60 mm 이하였던 마지막 공통 구간입니다. 간격으로 집는 힘을 알 수 없으니 왼쪽 집게가 벌어진 뒤도 확인하세요.",
            "左42 mm・右60 mm以下が続いた最後の区間。開きから力は分からないため、左が離した後も確認します。",
          )
    }</p>
  </section>
  <details id="dReview" hidden></details>`;
  retrospective(pick, timing);
  const select = (k) => {
    const r = replayThreshold(timing, pick, criteria[k]);
    group("dThreshold", k);
    const measures = [
      [t("Rule count", "기준 충족", "条件で完了"), r.counted],
      [t("Recorded", "기록상 성공", "記録上成功"), r.expected],
      [t("Extra", "과다 집계", "過大計上"), r.extra],
      [t("Missed", "집계 누락", "見逃し"), r.missed],
    ];
    $("dStats").innerHTML = measures
      .map(
        ([name, v], i) =>
          `<div><small>${name}</small><b class="${v && i >= 2 ? "discrepancy" : ""}">${v}</b></div>`,
      )
      .join("");
  };
  criteria.forEach((_, i) => ($("dLevel" + i).onclick = () => select(i)));
  select(criteria[initial] != null ? initial : pick ? 3 : 1);
  $("dPair0").onclick = () =>
    jump(pick ? "lift" : "drop", pick ? 490 : 968, pick ? 552 : 1000);
  $("dPair1").onclick = () =>
    jump(pick ? "lift" : "bin", pick ? 646 : 620, pick ? 768 : 672);
}

function template(pick, take, options) {
  const [title, guide] = intro(pick, take);
  const active = scenarios()[take];
  return `<div class="dHead">
    <div><h1>${title}</h1><p>${guide} ${pick ? "" : btn("dReceiver", t("Check bin before & after", "분류함 전후 비교", "箱の前後を比較"), null, 'aria-haspopup="dialog" disabled') + '<span id="dReceiverError" role="status"></span>'}</p></div>
    <div class="dOptions">
      ${btn("dWalk", t("Guided replay", "해설 따라보기", "解説付き再生"), null, 'aria-controls="dCoach" aria-expanded="false" disabled')}
      <div class="switch" id="takes" role="group" aria-label="${t("Recorded trials", "실험 기록", "収録記録")}">${options.map((k, i) => btn("take" + i, scenarios()[k].name)).join("")}</div>
    </div>
  </div>
  <div class="dDeck">
    <div class="dViews">
      <section class="dTile">
        <div class="dBar">
          <b class="dFilm">${t("Recorded", "실측 기록 재생", "収録映像")}</b>
          <span id="dLive" role="status" aria-atomic="true"></span>
          <div id="cameras" class="switch" role="group" aria-label="${t("Camera", "카메라", "カメラ")}">${views()
            .map((v, i) => btn("rgb" + i, v))
            .join("")}</div>
        </div>
        <div class="dFrame" id="filmFrame">
          <video muted playsinline preload="auto" id="dFilm" width="960" height="1350" aria-hidden="true"></video>
          <canvas id="dFace" width="960" height="540" tabindex="0" role="img" aria-label="${t("Video. Select a pixel to inspect depth, or use Enter for the centre.", "영상에서 깊이를 알고 싶은 곳을 누르세요. Enter를 누르면 중앙을 선택합니다.", "映像の点を選び奥行きを確認します。Enterで中央を選びます。")}"></canvas>
          <span id="filmStatus" class="dNotice">${videoMessage()}</span>
          <output id="probeDepth" hidden></output>
        </div>
      </section>
      <section class="dTile">
        <div class="dBar">
          <select id="visual" aria-label="${t("3D display", "3D 표시 방식", "3D表示")}">
            <option value="model">${t("3D replay", "3D 동작 복원", "3D動作再現")}</option>
            <option value="surface">${t("Surface", "실측 표면", "実測面")}</option>
            <option value="points">${t("Points", "실측 점군", "実測点群")}</option>
          </select>
          <div class="dTools">
          ${btn("wide", t("Full rig", "팔 전체", "全体"), t("Arms", "팔 전체", "全体"))}
          ${btn("trail", t("Paths", "궤적", "軌跡"), null, 'aria-pressed="true"')}
          ${btn("tight", t("Follow the jaws", "집게 추적", "先端追従"), t("Follow", "집게 추적", "追従"))}
          ${btn("home3d", t("Reset", "초기화", "初期化"))}</div>
        </div>
        <div id="depthFrame" class="dFrame">
          <canvas id="depthCanvas" tabindex="0" role="img" aria-label="${t("Rotate by dragging or using the arrow keys. Pinch or use + and − to zoom. Home to reset.", "드래그하거나 방향키로 돌리세요. 두 손가락이나 +/− 키로 확대·축소하고 Home 키로 처음 시점으로 돌아갑니다.", "ドラッグか矢印キーで回転、ピンチか＋と−で拡大縮小、Homeで初期化。")}"></canvas>
          <canvas id="depthLabels" aria-hidden="true"></canvas>
          <div id="depthCount"></div>
          <span id="depthStatus" class="dNotice">${depthMessage()}</span>
          <div class="dZoom">${btn("zoomIn", t("Zoom in", "확대", "拡大"), "＋")}${btn("zoomOut", t("Zoom out", "축소", "縮小"), "−")}</div>
        </div>
      </section>
    </div>
    <div class="dPlayback">
      <div class="dTimeline">
        ${btn("dPlay", t("Play", "재생", "再生"), "▶", "disabled")}
        <div class="dClock"><small>${t("Clip time", "재생 시간", "再生時間")}</small><b id="dTime">—</b></div>
        <div class="dTrack"><input id="dSeek" type="range" min="0" max="1" value="0" step="1" disabled aria-label="${t("Seek through the clip", "장면 이동", "再生位置")}"/><div id="dTicks"></div></div>
        <div id="dNudge">
          ${btn("dBack", t("Previous frame", "한 장면 전", "前のコマ"), "‹")}
          ${btn("dForward", t("Next frame", "한 장면 뒤", "次のコマ"), "›")}
        </div>
        <select id="dSpeed" aria-label="${t("Playback rate", "재생 속도", "再生速度")}"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
        ${btn("dSlow", t("Slow replay", "느리게 재생", "スロー再生"))}
      </div>
      <div id="dCoach" hidden>
        <div id="dWatch" aria-live="polite" aria-atomic="true"><b id="dPart"></b> <span id="dCaption"></span></div>
        <div class="dActions">
          ${btn("dPrevious", t("Back", "이전", "前へ"))}
          ${btn("dRepeat", t("Replay", "다시 보기", "もう一度"))}
          ${btn("dContinue", t("Next", "다음", "次へ"))}
          ${btn("dLeave", t("Close guide", "해설 닫기", "解説を閉じる"), "×")}
        </div>
      </div>
      <div class="dMilestones" id="dMarks">
        ${active.marks.map(([row, title], k) => btn("stamp" + k, title, `<small>0${k + 1}</small>${title}`)).join("")}
      </div>
    </div>
  </div>
  <div class="dEvidence">
    <section class="dResult" id="dFinding" tabindex="-1">
      <div class="dRow"><b>${t("AI review", "AI 분석", "AI分析")}</b><span id="dPhase"></span></div>
      <h2 id="dVerdict"></h2>
      <p id="dCause"></p>
      <div class="dNext"><b>${t("Next", "다음 조치", "次の対応")}</b><span id="dAdvice"></span></div>
      <div class="dProof" role="group" aria-label="${t("Review steps", "판단 근거 보기", "検証する場面")}">
        ${checkpoints(take)
          .map((item, i) =>
            btn("proof" + i, item[2], `<small>${i + 1}</small>${item[2]}`),
          )
          .join("")}
      </div>
      <a id="dFollow" href="${siblingUrl(take)}">${pick ? t("Follow this cable to sorting", "이 케이블을 건네는 장면 보기", "このケーブルの仕分けへ") : t("Review how this cable was picked", "이 케이블을 집는 장면 보기", "このケーブルの把持へ")} →</a>
    </section>
    <section class="dTrend">
      <div class="dRow"><b>${pick ? t("Grip and lift", "집게와 물체의 움직임", "開きと上昇") : t("Handoff signals", "인계 전후의 신호", "受け渡しの信号")}</b><small id="sensorStamp"></small></div>
      <div class="dMetrics"><div>${pick ? t("Left jaw", "왼쪽 간격", "左の開き") : t("Right jaw", "오른쪽 간격", "右の開き")} <b id="dGap"></b></div>
      <div>${pick ? t("Tip rise", "올라간 높이", "上昇量") : t("Near pixels", "근거리 비율", "近距離の割合")} <b id="dMeasure"></b></div>
      <div>${t("Wrist score", "손목 영상 점수", "手首映像スコア")} <b id="dScore"></b></div></div>
      <svg id="dChart" viewBox="0 0 600 82" preserveAspectRatio="none" aria-hidden="true"></svg>
      <div class="dScale"><span>0 s</span><span id="dInspect"></span><span id="dLength"></span></div>
      ${pick ? "" : loadPanel()}
    </section>
  </div>
  <div id="dRule" hidden></div>
  <div class="dMore">
    <details id="dPolicy">
      <summary>${t("What if one view is missing?", "카메라 한 대만 보면 판단이 달라질까요?", "片方の映像だけなら？")}</summary>
      <div class="dBody">
        <p>${t("Replay the same evidence with one camera excluded. The recorded action stays fixed.", "같은 순간을 정면과 손목에서 번갈아 보세요. 분석에 쓸 영상만 달라집니다.", "同じ時点で判定に使う映像だけを切り替えます。記録は変わりません。")}</p>
        <div class="switch" id="dSensor" role="group" aria-label="${t("Decision inputs", "판단에 쓸 영상", "判定に使う映像")}">
        ${btn("dBoth", t("Both", "둘 다", "両方"))}${btn("dFrontOnly", t("Front only", "정면만", "正面のみ"))}${btn("dWristOnly", t("Wrist only", "손목만", "手首のみ"))}</div>
        <div id="dAlternative"></div><p id="dWhy"></p>
        ${btn("dTest", t("Jump to the decision", "판단이 달라지는 순간 보기", "判定が分かれる場面へ"))}
      </div>
    </details>
    <details id="dAbout"><summary>${t("Measurements, models and limits", "측정 방식과 AI 검증 결과", "計測方法とモデルの検証")}</summary><div id="dMethods" class="dBody"></div></details>
  </div>
  <div class="dCredit"><span>${t("Teleoperated robot replay · 15 fps", "원격 조작 영상 재생 · 15 fps", "遠隔操作ロボットの記録 · 15 fps")}</span>
  <span>© <a href="https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full">Paddy Data</a> · <a href="https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample">RGB</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · ${t("Cropped and sampled", "일부 구간을 축소해 표시", "抜粋・縮小")}</span></div>`;
}

function methods(p, w) {
  const ba = (p.heldOut.model.balancedAccuracy * 100).toFixed(1);
  const { correct, n } = w.evaluation;
  return `<p>${t("Two xArm7 arms, two fixed cameras and two wrist cameras. This is a remote-operated experiment. No live connection or equipment commands.", "원격으로 로봇팔 두 대를 조작하며 고정 카메라 두 대와 손목 카메라 두 대로 촬영했습니다. 실제 장비와 연결하거나 제어하지 않습니다.", "ロボットアーム2台、固定カメラ2台、手首カメラ2台で記録した遠隔操作実験です。実機の接続や制御は行いません。")}</p>
    <p>${t(
      "The 3D replay uses recorded joints. Arm housings, bins and the cable curve are illustrative. The curve follows hand-marked views and the tool poses. It does not drive the analysis. Use Depth surface or Point cloud to inspect camera samples.",
      "관절 측정값으로 로봇 동작을 3D로 복원했습니다. 외장과 통은 단순화했습니다. 케이블 모양은 두 영상에 직접 표시한 점과 집게 위치로 추정했으며 판정에 쓰지 않습니다. 깊이 측정값은 실측 표면이나 실측 점군에서 확인하세요.",
      "3D動作再現には実測の関節記録を使用。外装と箱は簡略化し、ケーブル形状は2つの映像の手動対応点と先端位置から推定しています。形状は判定に使いません。実測面と実測点群で深度を確認できます。",
    )}</p>
  <p>${t(
    "Tap the video for the nearest sampled depth along the camera axis. Drag 3D to orbit, pinch to zoom, shift-drag to pan. Holes are unmeasured or filtered. Colours are sampled from the matching image. Tool paths use measured joints and forward kinematics. Rise is relative to the front camera’s Y axis after the gap reaches 42 mm.",
    "영상을 누르면 가장 가까운 측정점의 깊이가 카메라 축을 따라 표시됩니다. 3D는 드래그로 돌리고 두 손가락으로 확대하세요. 빈 곳은 깊이를 측정하지 못했거나 범위 밖입니다. 색은 영상에서 가져오고 궤적은 관절값으로 계산한 집게 끝의 경로입니다. 올라간 높이는 간격이 42 mm 이하가 된 순간부터 정면 카메라의 세로축을 따라 잽니다.",
    "映像を押すと最寄りの標本のカメラ軸方向の奥行きが分かります。ドラッグで回転、ピンチで拡大。空白は欠測や範囲外です。色は対応する映像から、軌跡は関節実測値の順運動学から得ています。開きが42mm以下になってからの上昇を正面カメラの縦軸で測ります。",
  )}</p>
  <p>${t(
    `Models trained on 21 trials. On four separate recordings, the arm-state forest scored ${ba}% balanced accuracy for task phase. The wrist image classifier matched ${correct}/${n} sampled interval labels. Its 0–100 score measures resemblance to cable contact. These results do not measure grasp success or fault accuracy.`,
    `작업 21회로 학습하고 나머지 4회로 평가했습니다. 로봇 상태로 작업 단계를 추정한 모델의 균형정확도는 ${ba}%입니다. 손목 영상 모델은 비교 표본 ${n}개 중 ${correct}개에서 구간 기록과 일치했습니다. 영상 점수는 케이블을 잡는 모습과 얼마나 비슷한지 0~100으로 나타냅니다. 집기 성공률이나 고장 탐지 정확도는 측정하지 않았습니다.`,
    `21試行で学習し、別の4試行で評価。腕の状態から段階を推定するモデルのバランス精度は${ba}%です。手首映像の判定は区間ラベル${n}件中${correct}件と一致。スコアはケーブル接触時の見た目との類似度を0〜100で示します。把持成功率や故障検知精度は評価していません。`,
  )}</p>
  <p>${t(
    "Near pixels are wrist depths between 90 and 202 mm inside the tip region, including missing pixels in the denominator. Hand-set rules compare several samples, image changes and camera timing. One operator, one recorded drop, correlated frames. No independent field validation.",
    "근거리 비율은 손목 영상에서 집게 끝 영역의 전체 픽셀 중 깊이가 90 mm 초과, 202 mm 미만인 픽셀의 비율입니다. 깊이가 빠진 픽셀도 분모에 포함합니다. 권장 조치는 영상 변화와 깊이, 시차를 비교한 실험 결과입니다. 작업자는 한 명이고 낙하는 한 번뿐입니다. 이웃한 프레임은 서로 연관되며 현장 성능은 검증하지 않았습니다.",
    "近距離の割合は手首先端付近で深度が90mm超、202mm未満の画素の割合です。欠測も分母に含みます。提案は映像変化、奥行き、時刻差を比べる試験用の規則です。操作者1人、落下1件で、連続画像には相関があります。現場での性能は未検証です。",
  )}</p>
  <p>${t(
    "Wrist torque is the magnitude of the compensated three-axis moment at the right flange. We take 15 samples at 30 Hz starting when the left jaw opens by at least 5 mm over five rows following overlap. The reference is the observed range of 20 other completed transfers. Neither a grip-force reading nor a control limit.",
    "오른쪽 손목의 연결부에서 세 축의 토크를 측정하고 하중과 오프셋을 보정해 크기를 구했습니다. 양쪽 집게의 간격이 줄어든 뒤 왼쪽 간격이 5개 표본 전보다 5 mm 이상 벌어진 순간부터 0.5초간 15개 값을 봅니다. 비교 범위는 인계에 성공한 다른 20회의 측정값입니다. 집는 힘이나 장비 제어 기준을 뜻하지 않습니다.",
    "右フランジの補正済み3軸トルクの大きさを使用。両方が閉じた後、左が5時点前より5 mm以上開いた時点から30 Hzの15点を集計します。別の成功20回の範囲で、指の把持力や制御基準ではありません。",
  )}</p>
  <p id="dOperator"></p><a href="https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/media/industry/README.md">${t("Analysis and sources", "분석 방법과 출처", "解析方法と出典")} ↗</a>`;
}

function chart(rows, review, pick) {
  const x = (i) => (i * 600) / (rows.length - 1);
  const pathFor = (values) =>
    values
      .map(
        (v, i) =>
          (i ? "L" : "M") +
          x(i).toFixed(1) +
          " " +
          (78 - 74 * clamp(v, 0, 1)).toFixed(1),
      )
      .join("");
  const lines = [
    rows.map((r) => r.gap[pick ? 0 : 1] / 84),
    rows.map((r, i) => (pick ? review[i].peak / 250 : r.rightRange[0])),
    rows.map((r) => (pick ? r.left : r.right)),
  ];
  const tracks = lines
    .map(
      (d, i) =>
        `<path class="plot${i}" d="${pathFor(d)}" stroke-width="2" vector-effect="non-scaling-stroke"/>`,
    )
    .join("");
  $("dChart").innerHTML =
    `<defs><clipPath id="dPast"><rect width="0" height="82" id="dClip"/></clipPath></defs>
    <g stroke="currentColor" opacity=".16"><path d="M0 4H600M0 41H600M0 78H600" stroke-dasharray="4 4"/></g>
    <g fill="none" opacity=".27">${tracks}</g>
    <g clip-path="url(#dPast)" fill="none">${tracks}</g>
    <path id="dCursor" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`;
  return (i) => {
    const v = x(i);
    $("dCursor").setAttribute("d", `M${v} 0V82`);
    $("dClip").setAttribute("width", v);
  };
}

// The anchor follows recorded tool positions only. A slip stays at the
// last observed transfer point, even as the arm moves away.
function cue(frames, i, decision) {
  const r = frames[i],
    d = decision,
    ok = "#7ff4ce",
    wait = "#ffd276",
    alert = "#ff9768";
  if (d.loss) {
    const e = d.loss;
    const item = frames.find((x) => x.row === e.row);
    const text =
      t("Near", "근거리 비율", "近距離") +
      " · " +
      e.before +
      " → " +
      e.after +
      "%";
    return item && { xyz: item.xyz[1], text, color: alert };
  }
  if (d.state === "retry") {
    return {
      xyz: d.releasePoint,
      text: t("Reopened", "다시 벌리기", "開き直し") + " · ↑ " + mm(d.peak),
      color: wait,
    };
  }
  if (d.rise >= 30) {
    return {
      xyz: r.xyz[0],
      text: t("Tip rise", "상승", "上昇") + " · " + mm(d.rise),
      color: d.state === "lift" ? ok : wait,
    };
  }
  if (d.state === "land") {
    return {
      xyz: d.releasePoint,
      text:
        t("Bin change", "투입 후", "投入後") +
        " · " +
        pct(d.base) +
        " → " +
        pct(r.binDark),
      color: ok,
    };
  }
  if (d.held || d.state === "uncertain") {
    return {
      xyz: r.xyz[1],
      text: t("Near pixels", "근거리", "近距離") + " · " + pct(r.rightRange[0]),
      color: d.carried ? ok : wait,
    };
  }
  return null;
}

function evidence(r, a, pick, alt, masked, annotation) {
  const [tone, headline, reason, action] = diagnosis(r, a);
  const phase = phaseName(r.phase);
  $("dFinding").dataset.tone = tone;
  $("dLive").dataset.tone = tone;
  write("dLive", "AI · " + liveState(a.state));
  write("dVerdict", headline);
  write("dCause", reason);
  write("dAdvice", action);
  write(
    "dPhase",
    t("Phase estimate · ", "단계 추정 · ", "推定段階 · ") + phase,
  );
  write("dGap", mm(r.gap[pick ? 0 : 1]));
  write("dMeasure", pick ? mm(a.peak) : pct(r.rightRange[0]));
  write("dScore", Math.round((pick ? r.left : r.right) * 100) + "");
  write("sensorStamp", t("Frame ", "원본 프레임 ", "元フレーム ") + r.row);
  const source = phaseName(annotation);
  $("dOperator").textContent = t(
    `Operator mark · ${source}. Model estimate · ${phase}. Maximum camera offset on this row: ${Math.max(...r.age.map(Math.abs)).toFixed(1)} ms.`,
    `작업자 기록 · ${source} / AI 추정 · ${phase}. 이 시점의 카메라 시차는 최대 ${Math.max(...r.age.map(Math.abs)).toFixed(1)} ms입니다.`,
    `記録者の表示 · ${source}。モデルの推定 · ${phase}。この時点の最大時刻差は${Math.max(...r.age.map(Math.abs)).toFixed(1)}msです。`,
  );
  if (a.loss && r.phase === 2) {
    write(
      "dVerdict",
      t(
        "The arms moved on without the cable",
        "팔은 분류 동작으로 넘어갔지만 케이블은 떨어졌습니다",
        "腕は仕分けの動きでもケーブルは落下",
      ),
    );
    write(
      "dCause",
      t(
        "The motion model suggests sorting. The wrist and front camera recorded a loss earlier. The operator did not mark a delivery.",
        "팔 동작을 본 모델은 분류함으로 이동하는 단계로 추정했습니다. 하지만 두 영상 모두 그 전에 케이블이 빠진 흔적을 보여줍니다. 작업 기록에도 투입 단계가 없습니다.",
        "腕の動きは仕分けと推定されましたが、その前に両カメラに落下の兆候があり、記録にも投入段階はありません。",
      ),
    );
  }
  write(
    "dAlternative",
    masked && a.loss && !alt.loss
      ? t(
          "Only one view reports a change. Keep the transfer unconfirmed.",
          "한쪽 영상에서만 이상이 보입니다. 케이블이 빠졌는지 아직 판단하기 어렵습니다.",
          "片方に異常があっても、もう一方で確認できません。落下の判定は保留します。",
        )
      : diagnosis(r, alt)[1],
  );
  write("dWhy", why(pick, r, a));
}

function paintRGB(
  atlas,
  frame,
  cam,
  pick,
  options,
  probe,
  assessment,
  previous,
  canvas = $("dFace"),
) {
  const ctx = canvas.getContext("2d");
  const grid = options.cameras[cam].grid;
  const [, , w, h, , , x, y, sw, sh] = grid;
  ctx.drawImage(atlas, x, y, sw, sh, 0, 0, 960, 540);
  ctx.save();
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const sx = 960 / w,
    sy = 540 / h;
  function box(rect, color) {
    if (!rect) return;
    const [a, b, c, d] = rect;
    ctx.fillStyle = color + "19";
    ctx.fillRect(a * sx, b * sy, c * sx, d * sy);
    ctx.strokeStyle = color;
    ctx.setLineDash([11, 6]);
    ctx.strokeRect(a * sx, b * sy, c * sx, d * sy);
    ctx.setLineDash([]);
  }
  // Put the observation on the camera that produced it. Coordinates in the
  // scene view use original source pixels, even when the canvas is scaled.
  function label(text, x, y, color, flip = false) {
    if (canvas.id !== "dFace" && canvas.clientWidth < 370 && cam >= 2) return;
    ctx.font = "670 24px system-ui,sans-serif";
    const w = ctx.measureText(text).width + 28,
      h = 42;
    const bx = clamp(flip ? x - w : x, 10, 950 - w),
      by = clamp(y, 9, 530 - h);
    ctx.fillStyle = "#071826e8";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, w, h, 10);
    else ctx.rect(bx, by, w, h);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(text, bx + 14, by + h / 2);
  }
  if (cam === 0) {
    if (pick && frame.gap[0] <= 42 && frame.patch) {
      const p = frame.patch;
      box(p, "#ffbd55");
      if (assessment.shape)
        label(
          t("Dark area ", "윤곽 비율 ", "暗部 ") + pct(p[4]),
          (p[0] + p[2]) * sx + 10,
          p[1] * sy,
          "#ffd076",
        );
    }
    if (
      !pick &&
      frame.distance < 185 &&
      frame.gap[1] < 60 &&
      frame.motion?.[4] > 2000
    ) {
      const m = frame.motion;
      box(m, "#ff8d56");
      if (assessment.down && previous?.motion) {
        const x = (m[0] + m[2]) * sx + 17,
          top = previous.motion[5] * sy,
          bot = m[5] * sy;
        ctx.strokeStyle = "#ff8146";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bot);
        ctx.lineTo(x - 9, bot - 10);
        ctx.moveTo(x, bot);
        ctx.lineTo(x + 9, bot - 10);
        ctx.stroke();
        label(
          t("Down ", "아래로 ", "下へ ") +
            Math.round(m[5] - previous.motion[5]) +
            " px",
          x + 17,
          (top + bot) / 2 - 22,
          "#ffac77",
        );
      }
    }
    if (!pick && frame.uv[0][1][0] > 930) {
      box([1032, 385, 188, 134], "#36efcd");
      label(
        t("Bin · ", "분류함 · ", "箱 · ") + pct(frame.binDark),
        1220 * sx,
        385 * sy - 48,
        "#77fce6",
        true,
      );
    }
  }
  if (cam < 2) {
    frame.uv[cam].forEach(([u, v], k) => {
      if (u < 0 || v < 0 || u > w || v > h) return;
      const col = k ? "#2ce9e0" : "#ffbd55";
      const X = u * sx,
        Y = v * sy;
      ctx.beginPath();
      ctx.arc(X, Y, 15, 0, Math.PI * 2);
      ctx.strokeStyle = "#06131de8";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.strokeStyle = col;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(X, Y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });
  } else {
    const color = cam === 2 ? "#ffd06a" : "#44f1db";
    const x = (cam === 2 ? 685 : 670) - 352 - 72,
      y = (cam === 2 ? 647 : 645) - 396 - 82;
    box([x, y, 144, 130], color);
    const [near, missing] = cam === 2 ? frame.leftRange : frame.rightRange;
    label(
      t("Near ", "근거리 ", "近距離 ") +
        pct(near) +
        t(" · Missing ", "  ·  미측정 ", "  ·  欠測 ") +
        pct(missing),
      x * sx,
      y * sy - 50,
      color,
    );
  }
  if (probe) {
    ctx.strokeStyle = "#fcfcff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(probe[0] * 960, probe[1] * 540, 15, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

const linkedTrial = { lift: "drop", drop: "lift", carry: "bin", bin: "carry" };
function siblingUrl(take) {
  const url = new URL(location.href);
  url.searchParams.set("trial", linkedTrial[take]);
  for (const key of ["view", "frame", "camera", "receiver"])
    url.searchParams.delete(key);
  url.hash = take === "lift" || take === "carry" ? "stop" : "pick";
  return url.href;
}
let live;
const load = async (name, signal) => {
  const res = await fetch(path + name + ".json", { signal });
  if (!res.ok) throw Error(name);
  return res.json();
};

function start(key, requested, keep = {}) {
  close();
  const pick = key === "pick";
  const options = pick ? ["lift", "carry"] : ["drop", "bin"];
  const params = new URLSearchParams(location.search);
  const receiverEntry =
    !pick && requested == null && /^[0-3]$/.test(params.get("receiver") || "")
      ? Number(params.get("receiver"))
      : null;
  if (requested == null && options.includes(params.get("trial"))) {
    requested = params.get("trial");
    const n = params.get("frame"),
      c = params.get("camera");
    if (n != null && /^\d{1,4}$/.test(n)) keep.row = Number(n);
    if (c != null && /^[0-3]$/.test(c)) keep.cam = Number(c);
  }
  const take = options.includes(requested)
    ? requested
    : receiverEntry === 3
      ? "bin"
      : options[0];
  const script = scenarios()[take];
  const language = document.documentElement.lang;
  const abort = new AbortController(),
    { signal } = abort;
  let torque,
    data,
    rows,
    all,
    phaseValues,
    clock,
    viewer,
    depth,
    ready = 0,
    index = -1,
    nextJump,
    frameTicket,
    stoppedAt;
  let cam = keep.cam ?? 0,
    sensor = keep.sensor ?? 0,
    probe = null;
  let viewError = false,
    depthError = false,
    prepared = false,
    broken = false;
  host.innerHTML = template(pick, take, options);
  group("takes", options.indexOf(take));
  group("cameras", cam);
  group("dSensor", sensor);
  const video = $("dFilm");
  const atlas = document.createElement("canvas");
  atlas.width = 960;
  atlas.height = 1350;
  const ctx = atlas.getContext("2d", {
    willReadFrequently: true,
    alpha: false,
  });
  const end = () => rows.length - 1;
  const thresholdIndex = () =>
    Array.from($("dThreshold")?.children || []).findIndex(
      (el) => el.getAttribute("aria-pressed") === "true",
    );
  const byRow = (row) => clamp(Math.round((row - rows[0].row) / 2), 0, end());
  const atTime = (time) =>
    clamp(Math.floor((time + 0.0001) * data.fps), 0, end());
  const playing = () => !video.paused && !video.ended;
  const source = () => t("Play", "재생", "再生");
  const setButton = () => {
    if (signal.aborted) return;
    const label = playing() ? t("Pause", "일시정지", "一時停止") : source();
    $("dPlay").title = $("dPlay").ariaLabel = label;
    write("dPlay", playing() ? "Ⅱ" : "▶");
    host.dataset.playing = String(playing());
  };
  function showDepth() {
    if (signal.aborted || broken) return;
    const active = index >= 0 && ready > index && !!viewer;
    const banner = $("depthStatus");
    const model = viewer?.mode === "model";
    banner.hidden = active || !!(model && index >= 0);
    if (!active && !banner.hidden) {
      banner.textContent =
        viewError || depthError
          ? t(
              "3D unavailable. Video and recorded signals remain available.",
              "3D를 열지 못했습니다. 영상과 측정값은 계속 볼 수 있습니다.",
              "3Dを読み込めません。映像と記録値は利用できます。",
            )
          : depthMessage();
      if (viewError || depthError) {
        const again = document.createElement("button");
        again.textContent = t("Retry", "다시 시도", "再試行");
        again.onclick = () =>
          start(key, take, {
            row: rows?.[index]?.row ?? keep.row,
            cam,
            sensor,
            mode: viewer?.mode,
          });
        banner.append(" ", again);
      }
    }
    if (index < 0) return;
    if (viewer) {
      const count = viewer.frame(
        index,
        active ? depth : null,
        all[0][index].state,
        cue(rows, index, all[0][index]),
      );
      const units = t(" pts", "점", "点");
      write(
        "depthCount",
        model
          ? t(
              "Joint data · cable estimated",
              "관절은 실측 · 케이블 모양은 추정",
              "関節記録・ケーブル形状は推定",
            )
          : count
            ? count.toLocaleString(document.documentElement.lang) + units
            : "",
      );
      $("depthCount").hidden = !model && !count;
    }
    host.dataset.measured = String(active);
  }
  function preview() {
    if (index < 0) return;
    paintRGB(
      atlas,
      rows[index],
      cam,
      pick,
      data,
      probe,
      all[0][index],
      rows[index - 1],
    );
    $("probeDepth").hidden = !probe;
  }
  function inspect(u, v) {
    if (index < 0 || broken) return;
    video.pause();
    const z = viewer?.sample(cam, u, v);
    probe = [u, v];
    preview();
    write(
      "probeDepth",
      ready <= index && !depthError
        ? depthMessage()
        : z
          ? t(`Depth · ${z} mm`, `깊이 · ${z} mm`, `奥行き · ${z} mm`)
          : t("No depth sample", "측정값 없음", "深度なし"),
    );
  }
  const steps = tour(take);
  let step = -1,
    savedRate = "1",
    arriving = false;
  function leave() {
    if (step === -1) return;
    video.pause();
    stoppedAt = null;
    step = -1;
    arriving = false;
    $("dCoach").hidden = true;
    $("dMarks").hidden = false;
    $("dWalk").setAttribute("aria-expanded", "false");
    $("dSpeed").value = savedRate;
    video.playbackRate = Number(savedRate);
  }
  function finishStep() {
    if (
      step < 0 ||
      !arriving ||
      rows[index]?.row !== steps[step][1] ||
      video.seeking ||
      playing()
    )
      return;
    arriving = false;
    setButton();
    $("dContinue").removeAttribute("aria-disabled");
    write("dCaption", steps[step][4]);
    $("dCoach").dataset.step = String(step + 1);
    $("dSpeed").value = savedRate;
    video.playbackRate = Number(savedRate);
  }
  function walk(n) {
    if (!prepared || broken || n < 0) return;
    if (n >= steps.length) {
      leave();
      $("dFinding").focus({ preventScroll: true });
      $("dFinding").scrollIntoView({ block: "nearest" });
      return;
    }
    if (step < 0) savedRate = $("dSpeed").value;
    step = n;
    const [from, to, camera, cue] = steps[n];
    arriving = true;
    delete $("dCoach").dataset.step;
    $("dCoach").hidden = false;
    $("dMarks").hidden = true;
    $("dWalk").setAttribute("aria-expanded", "true");
    $("dPrevious").disabled = n === 0;
    const action =
      n === steps.length - 1
        ? t("Review", "분석 보기", "判定へ")
        : t("Next", "다음", "次へ");
    $("dContinue").title = $("dContinue").ariaLabel = action;
    $("dContinue").setAttribute("aria-disabled", "true");
    write("dContinue", action);
    write("dPart", n + 1 + " / " + steps.length + " · " + views()[camera]);
    write("dCaption", cue);
    cam = camera;
    probe = null;
    group("cameras", cam);
    const deck = host.querySelector(".dDeck"),
      rect = deck.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight) {
      if (rect.height > innerHeight)
        $("dCoach").scrollIntoView({ block: "nearest" });
      else deck.scrollIntoView({ block: "center" });
    }
    $("dContinue").focus({ preventScroll: true });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) seek(byRow(to));
    else seek(byRow(from), byRow(to), to - from <= 30 ? ".25" : ".5");
  }
  function badges() {
    const r = rows[index],
      a = all[0][index],
      alt = all[sensor][index];
    evidence(r, a, pick, alt, sensor !== 0, phaseValues[r.row][0]);
    if (!pick) showLoad(torque(r.row));
    checkpoints(take).forEach(([row, camera], k) => {
      const b = $("proof" + k);
      if (row === r.row && camera === cam)
        b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    const mark = script.marks.reduce(
      (win, [row], k) => (row <= r.row ? k : win),
      0,
    );
    group("dMarks", mark);
    write("dTime", sec(index / data.fps));
    $("dSeek").value = index;
    $("dSeek").setAttribute("aria-valuetext", sec(index / data.fps));
    $("dSeek").style.setProperty("--progress", (index / end()) * 100 + "%");
    $("dForward").disabled = index >= end();
    $("dBack").disabled = index <= 0;
    host.dataset.frame = r.row;
    host.dataset.state = a.state;
    clock(index);
    finishStep();
  }
  function render(i, force = false) {
    if (
      !prepared ||
      signal.aborted ||
      broken ||
      video.readyState < 2 ||
      video.seeking
    )
      return;
    if (i === index && !force) return;
    if (stoppedAt != null && i >= stoppedAt) {
      const goal = stoppedAt;
      stoppedAt = null;
      video.pause();
      if (i !== goal) {
        seek(goal);
        return;
      }
    }
    index = i;
    probe = null;
    ctx.drawImage(video, 0, 0);
    $("filmStatus").hidden = true;
    preview();
    badges();
    showDepth();
    $("dWalk").disabled = $("dPlay").disabled = $("dSeek").disabled = false;
    host.dataset.ready = "true";
  }
  function tick(_, info) {
    if (signal.aborted || broken) return;
    if (playing()) render(atTime(info?.mediaTime ?? video.currentTime));
    if (playing()) watch();
  }
  function unwatch() {
    if (frameTicket == null) return;
    if (video.cancelVideoFrameCallback)
      video.cancelVideoFrameCallback(frameTicket);
    else cancelAnimationFrame(frameTicket);
    frameTicket = null;
  }
  function watch() {
    unwatch();
    if (video.requestVideoFrameCallback)
      frameTicket = video.requestVideoFrameCallback(tick);
    else frameTicket = requestAnimationFrame(tick);
  }
  function seek(target, stop, slow = false) {
    if (!prepared || broken) return;
    video.pause();
    stoppedAt = stop;
    const i = clamp(target, 0, end());
    nextJump = i;
    video.currentTime = (i + 0.18) / data.fps;
    if (slow) {
      const rate = slow === true ? ".25" : slow;
      $("dSpeed").value = rate;
      video.playbackRate = Number(rate);
      play();
    }
  }
  function play() {
    if (signal.aborted || broken) return;
    video.play().catch((err) => {
      if (err.name !== "AbortError" && !signal.aborted) {
        $("filmStatus").hidden = false;
        write(
          "filmStatus",
          t(
            "Press play to resume.",
            "재생을 눌러 계속 보세요.",
            "再生を押して続けます。",
          ),
        );
      }
    });
  }

  const hear = (target, type, fn) =>
    target.addEventListener(type, fn, { signal });
  hear(video, "play", () => {
    setButton();
    watch();
  });
  hear(video, "playing", () => {
    if (!broken) $("filmStatus").hidden = true;
    watch();
  });
  hear(video, "pause", () => {
    unwatch();
    setButton();
    if (!signal.aborted) finishStep();
  });
  // Some players throttle video frame callbacks after a seek. Never let a
  // guided interval continue into the next event if a callback is skipped.
  hear(video, "timeupdate", () => {
    if (!prepared || video.seeking || stoppedAt == null || !playing()) return;
    const now = atTime(video.currentTime);
    if (now >= stoppedAt) render(now, true);
  });
  hear(video, "ended", () => {
    setButton();
    if (!prepared || video.seeking || !video.ended) return;
    if (stoppedAt != null) seek(stoppedAt);
    else render(end(), true);
  });
  hear(video, "seeked", () => {
    if (!prepared || video.seeking) return;
    const landed = atTime(video.currentTime);
    render(landed, true);
    nextJump = null;
  });
  hear(video, "loadedmetadata", () => {
    if (Math.abs(video.duration - data.frames.length / data.fps) > 0.08) {
      failure();
      return;
    }
    prepared = true;
    seek(
      byRow(keep.row ?? script.start),
      keep.until == null ? undefined : byRow(keep.until),
      keep.until != null,
    );
  });
  hear(video, "loadeddata", () => {
    if (prepared && !video.seeking && index < 0)
      render(atTime(video.currentTime), true);
  });
  hear(document, "visibilitychange", () => {
    if (document.hidden) video.pause();
  });
  hear(window, "pagehide", () => video.pause());
  function failure() {
    if (signal.aborted || broken) return;
    leave();
    broken = true;
    video.pause();
    unwatch();
    const box = $("filmStatus");
    box.hidden = false;
    box.innerHTML = `${t("Unable to load the trial.", "기록을 불러오지 못했습니다.", "記録を読み込めません。")} ${btn("dReload", t("Retry", "다시 시도", "再試行"))}`;
    $("dReload").onclick = () =>
      start(key, take, {
        ...keep,
        row: rows?.[index]?.row ?? keep.row,
        cam,
        sensor,
      });
    $("depthStatus").hidden = true;
    $("dWalk").disabled = $("dPlay").disabled = $("dSeek").disabled = true;
    host.dataset.ready = host.dataset.playing = host.dataset.measured = "false";
    delete host.dataset.state;
    for (const name of ["dLive", "dCause", "dAdvice", "dPhase"])
      write(name, "");
    $("dVerdict").textContent = t(
      "Try the other trial.",
      "다른 작업을 선택해 보세요.",
      "別の試行に切り替えてください。",
    );
  }
  hear(video, "error", failure);
  $("dWalk").onclick = () => (step < 0 ? walk(0) : leave());
  $("dPrevious").onclick = () => walk(step - 1);
  $("dRepeat").onclick = () => walk(step);
  $("dContinue").onclick = () => {
    if (!arriving) walk(step + 1);
  };
  $("dLeave").onclick = () => {
    leave();
    $("dWalk").focus({ preventScroll: true });
  };
  hear(document, "keydown", (e) => {
    if (e.key === "Escape" && step >= 0) $("dLeave").click();
  });
  host.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("#cameras,#dChart,#dSlow,#dNudge,#dTest,.dProof"))
        leave();
    },
    { signal, capture: true },
  );
  $("dSeek").oninput = (e) => {
    leave();
    seek(+e.target.value);
  };
  $("dPlay").onclick = () => {
    if (playing()) {
      video.pause();
      return;
    }
    if (!arriving) leave();
    if (index === end()) seek(0);
    play();
  };
  $("dSlow").onclick = () => {
    if (!prepared) return;
    const row = rows[index]?.row ?? script.start;
    const [from, to] =
      take === "lift" && row >= script.to
        ? [646, 768]
        : take === "bin" && row >= script.to
          ? [790, 852]
          : [script.from, script.to];
    seek(byRow(from), byRow(to), true);
  };
  $("dSpeed").onchange = (e) => {
    if (step >= 0) savedRate = e.target.value;
    video.playbackRate = +e.target.value;
  };
  $("dBack").onclick = () => seek((nextJump ?? index) - 1);
  $("dForward").onclick = () => seek((nextJump ?? index) + 1);
  $("dFace").onclick = (e) => {
    const b = e.target.getBoundingClientRect();
    const xy = containedPixel(
      b.width,
      b.height,
      e.clientX - b.left,
      e.clientY - b.top,
    );
    if (xy) inspect(...xy);
  };
  $("dFace").onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      inspect(0.5, 0.5);
    }
  };
  $("dChart").onclick = (e) => {
    if (!prepared) return;
    const b = $("dChart").getBoundingClientRect();
    seek(Math.round(((e.clientX - b.left) / b.width) * end()));
  };
  views().forEach(
    (_, i) =>
      ($("rgb" + i).onclick = () => {
        if (cam === i) return;
        cam = i;
        group("cameras", cam);
        probe = null;
        preview();
        if (index >= 0) {
          viewer?.sample(cam, -1, -1);
          badges();
        }
      }),
  );
  checkpoints(take).forEach(
    ([row, camera], i) =>
      ($("proof" + i).onclick = () => {
        if (!prepared || broken) return;
        cam = camera;
        probe = null;
        group("cameras", cam);
        seek(byRow(row));
        const deck = host.querySelector(".dDeck");
        if (deck.getBoundingClientRect().top < 0)
          deck.scrollIntoView({ block: "start" });
      }),
  );
  options.forEach(
    (k, i) =>
      ($("take" + i).onclick = () => {
        if (k !== take) {
          start(key, k, { cam, criterion: thresholdIndex() });
          $("take" + i).focus({ preventScroll: true });
        }
      }),
  );
  for (const id of ["wide", "trail", "tight", "home3d", "zoomIn", "zoomOut"])
    $(id).onclick = () => {
      const on = $(id).getAttribute("aria-pressed") !== "true";
      if (id === "trail") $(id).setAttribute("aria-pressed", on);
      viewer?.action(id, on);
      if (viewer && id === "wide") {
        $("visual").value = viewer.mode;
        showDepth();
      }
    };
  $("visual").onchange = (e) => {
    if (!viewer) return;
    viewer.action("visual", e.target.value);
    showDepth();
  };
  script.marks.forEach(
    ([r], k) =>
      ($("stamp" + k).onclick = () => {
        if (prepared) seek(byRow(r));
      }),
  );
  ["dBoth", "dFrontOnly", "dWristOnly"].forEach(
    (id, k) =>
      ($(id).onclick = () => {
        sensor = k;
        group("dSensor", k);
        if (index >= 0) badges();
      }),
  );
  $("dTest").onclick = () => {
    if (prepared)
      seek(byRow({ lift: 760, carry: 444, drop: 982, bin: 848 }[take]));
  };
  host.dataset.take = take;
  host.dataset.playing = "false";
  host.dataset.ready = host.dataset.measured = "false";
  delete host.dataset.state;
  delete host.dataset.frame;
  live = {
    stop() {
      abort.abort();
      unwatch();
      viewer?.dispose();
      video.pause();
      video.removeAttribute("src");
      video.load();
      depth = null;
      host.replaceChildren();
    },
    translate() {
      if (document.documentElement.lang === language) return;
      const pos = rows?.[nextJump ?? index]?.row ?? keep.row;
      const opened = [$("dPolicy").open, $("dAbout").open];
      start(key, take, {
        cam,
        sensor,
        row: pos,
        criterion: thresholdIndex(),
        mode: viewer?.mode,
      });
      $("dPolicy").open = opened[0];
      $("dAbout").open = opened[1];
    },
  };
  async function init() {
    const [clip, phase, wrist, linkage] = await Promise.all([
      load(take, signal),
      load("phase", signal),
      load("wrist", signal),
      load("linkage", signal).catch(() => null),
    ]);
    if (signal.aborted) return;
    data = { ...clip, take, linkage };
    rows = signals(data, phase, wrist);
    torque = compareLoad(data, wrist.torque);
    all = ["both", "front", "wrist"].map((sensor) =>
      assess(rows, pick, { sensor }),
    );
    phaseValues = phase.episodes[data.episode].rows;
    if (rows.length < 2 || !phaseValues[rows[end()].row])
      throw Error("Missing signals");
    clock = chart(rows, all[0], pick);
    $("dMethods").innerHTML = methods(phase, wrist);
    if (wrist.timing?.length) {
      policyPanel(pick, wrist.timing, keep.criterion, (target, row, until) => {
        leave();
        const criterion = thresholdIndex();
        if (take === target) {
          cam = 0;
          probe = null;
          group("cameras", cam);
          seek(byRow(row), byRow(until), true);
        } else start(key, target, { row, until, criterion });
        host.querySelector(".dDeck").scrollIntoView({ block: "center" });
        $("dPlay").focus({ preventScroll: true });
      });
      function jump(target, row, camera) {
        if (target === take) {
          cam = camera;
          probe = null;
          group("cameras", cam);
          seek(byRow(row));
        } else
          start(key, target, {
            row,
            cam: camera,
            criterion: thresholdIndex(),
          });
        host.querySelector(".dDeck").scrollIntoView({ block: "center" });
        $("dPlay").focus({ preventScroll: true });
      }
      if (!pick) {
        const open = async (entry) => {
          video.pause();
          leave();
          const button = $("dReceiver");
          button.disabled = true;
          write("dReceiverError", "");
          try {
            const { inspectReceiver } = await import("./industry-tray.js");
            if (!signal.aborted)
              inspectReceiver({
                host,
                signal,
                media: path,
                load,
                wrist,
                cameras: clip.cameras,
                initial: entry,
                jump,
              });
          } catch {
            if (!signal.aborted)
              write(
                "dReceiverError",
                t(
                  " Reload to try again.",
                  " 새로고침 후 다시 시도하세요.",
                  " 再読み込みしてください。",
                ),
              );
          } finally {
            if (!signal.aborted) button.disabled = false;
          }
        };
        $("dReceiver").onclick = () => open(take === "bin" ? 3 : 2);
        $("dReceiver").disabled = false;
        if (receiverEntry !== null) open(receiverEntry);
      }
      $("dTogether").onclick = () => {
        video.pause();
        leave();
        comparePair({
          host,
          pick,
          signal,
          load,
          media: path,
          phase,
          wrist,
          paint: paintRGB,
          jump,
        });
      };
      $("dRule").hidden = false;
    }
    $("dSeek").max = end();
    write("dLength", sec(end() / data.fps));
    write(
      "dInspect",
      t("Tap a point in time", "그래프를 눌러 해당 시점으로 이동", "グラフを押して移動"),
    );
    $("dTicks").innerHTML = script.marks
      .map(([r]) => `<i style="left:${(byRow(r) / end()) * 100}%"></i>`)
      .join("");
    video.muted = true;
    video.src = path + take + ".mp4";
    video.load();
    import("./industry-rig.js")
      .then(({ makeRig }) => {
        if (signal.aborted || broken) return;
        const lost = () => {
          viewError = true;
          viewer?.dispose();
          viewer = null;
          showDepth();
        };
        viewer = makeRig(
          $("depthCanvas"),
          $("depthLabels"),
          atlas,
          data,
          rows,
          (k, g) => side(k) + " " + mm(g),
          lost,
        );
        $("visual").options[0].disabled = $("wide").disabled = !viewer.hasCell;
        if (keep.mode && (keep.mode !== "model" || viewer.hasCell))
          viewer.action("visual", keep.mode);
        $("visual").value = viewer.mode;
        if ($("trail").getAttribute("aria-pressed") === "false")
          viewer.action("trail", false);
        showDepth();
      })
      .catch(() => {
        viewError = true;
        showDepth();
      });
    readDepth(path + take + ".bin", data, signal, (arr, n) => {
      const first = index >= ready && index < n;
      depth = arr;
      ready = n;
      if (first) {
        showDepth();
        if (probe) inspect(...probe);
      }
    }).catch(() => {
      depthError = true;
      showDepth();
    });
  }
  init().catch(failure);
}
function close() {
  live?.stop();
  live = null;
}
export const measured = {
  open: start,
  translate: () => live?.translate(),
  close,
};
