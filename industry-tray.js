import { receivingMovie } from "./industry-receiving.js";
import { t } from "./industry-guidance.js";
import { receiverTrace, receiverCheck } from "./industry-evidence.mjs";
import { bindOrbit, rays } from "./industry-range.mjs";

const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
const pct = (x) => (x > 0 && x < 0.0005 ? "<0.1%" : (100 * x).toFixed(1) + "%");
const delta = (x) => (x > 0 ? "+" : "") + (100 * x).toFixed(1) + "%p";
const tile = 480;
const steps = [10, 15, 30];
const button = (id, label, props = "") =>
  `<button type="button" id="${id}" ${props}>${label}</button>`;
function layout() {
  const group = (id, label, names) =>
    `<div class="switch" id="${id}" role="group" aria-label="${label}">${names.map((n, i) => button(id + i, n)).join("")}</div>`;
  const question = t(
    "Did a new cable reach the bin?",
    "분류함에 케이블이 하나 더 들어갔을까요?",
    "箱にケーブルがもう1本入った？",
  );
  const before = t("Before", "작업 전", "作業前"),
    after = t("After", "작업 후", "作業後");
  return `<div class="trayHeader"><h2 id="trayTitle">${question}</h2>${button("trayClose", "×", 'autofocus aria-label="' + t("Close", "닫기", "閉じる") + '"')}</div>
 <div id="trayIntro" role="status">${t("Loading overhead evidence…", "상단 카메라 기록을 불러오는 중…", "俯瞰映像を読み込み中…")}</div>
 <div id="trayBody" hidden>
 ${group("trayCase", t("Recording", "작업 선택", "作業を選択"), [t("1 · Handoff", "1 인계", "1 受け渡し"), t("2 · Deposit", "2 투입", "2 投入"), t("3 · Overlap", "3 겹침", "3 重なり"), t("4 · Blocked", "4 가림", "4 遮り")])}
 <div class="trayGrid">
 <section class="trayMedia">
 ${group("trayView", t("View", "보기 방식", "表示"), [t("Compare", "전후 사진", "前後の写真"), t("3D points", "실측 3D", "実測3D"), t("Replay + 3D", "영상 + 3D", "映像＋3D")])}
 <div id="trayStill">
 <div id="trayPair">${[before, after].map((caption, i) => `<figure><figcaption>${caption} <b id="trayDark${i}"></b></figcaption><canvas width="480" height="480" id="trayPhoto${i}" role="img" aria-label="${caption}"></canvas></figure>`).join("")}</div>
 <div id="trayOrbit" hidden><span>${t("Drag to rotate both", "끌어 두 장면 함께 회전", "ドラッグで同時に回転")}</span>${button("trayMinus", "−", 'aria-label="' + t("Zoom out", "축소", "縮小") + '"')}${button("trayPlus", "＋", 'aria-label="' + t("Zoom in", "확대", "拡大") + '"')}${button("trayHome", t("Reset", "초기화", "リセット"))}</div>
 ${group("trayLayer", t("Overlay", "작업 후 표시", "作業後の表示"), [t("Both", "겹친 곳", "両方"), t("Darker", "색상", "色"), t("Closer", "깊이", "深度"), t("Gaps", "결측", "欠測"), t("Off", "원본", "元画像")])}
 <p id="trayLegend"></p>
 </div>
 <div id="trayMovie" hidden></div>
 </section>
 <section class="trayFinding">
 <div class="trayLine"><strong>${t("AI handoff & bin review · full trial", "작업 전체 분석 · 인계와 투입", "全体の分析 · 受け渡しと投入")}</strong><span id="trayRef"></span></div>
 <div aria-live="polite" aria-atomic="true"><h3 id="trayState"></h3><p id="trayWhy"></p></div>
 <div class="trayValues">
 <div>${t("Dark area change", "검은 면적 변화", "黒い面積の変化")}<strong id="trayChange"></strong></div>
 <div>${t("Both cues", "동시 변화", "両方の変化")}<strong id="trayMatch"></strong></div>
 <div>${t("Paired depth", "깊이 비교 가능", "前後の有効深度")}<strong id="trayCoverage"></strong></div></div>
 <div class="trayRule"><label for="trayLevel">${t("Closer by at least", "가까워진 거리 기준", "近づいた距離の下限")}</label>
 <select id="trayLevel">${steps.map((n) => `<option value="${n}" ${n === 15 ? "selected" : ""}>${n} mm</option>`).join("")}</select></div>
 <div id="trayAdvice"></div>
 <div id="trayAnswer"></div>
 ${button("trayReturn", t("Inspect this moment in 3D →", "이 장면을 로봇 3D로 보기 →", "この瞬間をロボット3Dで確認 →"))}
 </section></div>
 <details id="trayNotes"><summary>${t("How the comparison works", "전후 비교 방법과 한계", "比較方法と限界")}</summary>
 <p id="traySamples"></p><p>${t(
   "The dashed line marks the comparison area. The handoff check uses the wrist appearance model, jaw positions, depth and front motion. The bin check uses separate rules on one fixed patch per layout. The operator’s result is only a reference.",
   "영상의 점선은 분류함 비교 영역입니다. 손목 영상 모델과 집게 위치, 깊이, 정면 움직임으로 인계를 먼저 확인합니다. 분류함은 배치별로 고정한 영역에서 별도 규칙으로 확인합니다. 원본 성공 여부는 대조할 때만 사용합니다.",
   "映像の破線は比較範囲です。手首の映像モデル、グリッパー位置、深度、正面の動きで受け渡しを確認。箱は配置別の固定領域で別の条件を使い、記録上の成否は照合だけに使います。",
 )}</p>
 <p>${t(
   "Each window uses the median of seven views. A depth median needs four valid samples (140–970 mm). Shown in 3D at two-pixel intervals, without filling gaps. A dark pixel crosses below 55/255. Distance is measured along the camera axis, not as cable thickness.",
   "각 구간 7장의 중앙값을 씁니다. 깊이 140~970 mm가 4장 이상인 점만 인정합니다. 3D는 두 픽셀 간격으로 표시하고 빈 곳은 채우지 않습니다. 밝기가 55/255 미만으로 바뀌면 검게 변한 것으로 봅니다. 깊이 차이는 카메라 축 방향 거리로 케이블 두께와 다릅니다.",
   "各区間は7枚の中央値。140〜970 mmが4枚以上ある点のみ有効です。3Dは2画素おきで穴を埋めません。明るさが55/255未満に変わった場所と、カメラの奥行き方向の変化を見ます。ケーブルの太さではありません。",
 )}</p>
 <p>${t(
   "Hold if more than 10% lies within 550 mm, or less than half has paired depth. Require overlap on at least 2% of the patch, above three times the earlier control. These settings illustrate four recordings. Cable identity and production accuracy remain unknown.",
   "550 mm 안쪽이 10%를 넘거나 두 시점 모두 깊이가 있는 곳이 절반 미만이면 보류합니다. 두 변화가 겹친 영역이 2% 이상이고 작업 전 대조 구간의 3배를 넘어야 투입 근거로 봅니다. 네 작업을 설명하는 예시 기준입니다. 케이블의 동일성이나 현장 정확도는 확인할 수 없습니다.",
   "550 mm未満が10%を超えるか、前後で深度が有効な範囲が半分未満なら保留です。両方の変化が2%以上かつ事前の変動の3倍超で投入の手掛かりとします。4試行の例で、個体の同一性や実用精度は保証できません。",
 )}</p>
 </details>
 <small>© <a href="https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full">Paddy Data</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · ${t("Crops, depth and overlays", "영상 발췌·깊이 분석·표시 추가", "映像の抜粋・深度分析・表示追加")}</small>
 </div>`;
}

// Both panes use the same camera, metric scale and z-buffer. Back-project
// median Z, not luminance. Do not draw a point at an invalid return.
function samples(item, lens, photo, ep) {
  const [x, y, w, h] = item.roi,
    [u, v] = item.crop;
  if (
    w * h !== item.area ||
    w % 2 ||
    h % 2 ||
    x < u ||
    y < v ||
    x + w > u + tile ||
    y + h > v + tile
  )
    throw Error("Invalid compartment crop");
  const { xy, n } = rays({
    grid: [x, y, w, h, w / 2, h / 2, 0, 0, w, h],
    lens,
  });
  const planes = item.masks.map((m) => {
    const b = atob(m);
    if (b.length !== Math.ceil(item.area / 8)) throw Error("Invalid mask");
    return (i) => (b.charCodeAt(i >> 3) & (128 >> (i & 7))) !== 0;
  });
  const colors = ["#24edcf", "#ffc455", "#64b7ff", "#ff9576"];
  const rgb = [
    [36, 237, 207],
    [255, 196, 85],
    [100, 183, 255],
    [255, 149, 118],
  ];
  const clouds = [0, 1].map((side) => {
    const src = document.createElement("canvas");
    src.width = src.height = tile;
    const cx = src.getContext("2d", { willReadFrequently: true });
    cx.drawImage(photo, side * tile, ep * tile, tile, tile, 0, 0, tile, tile);
    const raw = cx.getImageData(x - u, y - v, w, h);
    const z = atob(item.surface[side]);
    if (z.length !== 2 * n) throw Error("Missing measured surface");
    const pts = [],
      depths = [];
    for (let i = 0; i < n; i++) {
      const mm = (z.charCodeAt(2 * i) + 256 * z.charCodeAt(2 * i + 1)) / 2;
      if (!mm) continue;
      if (mm < 140 || mm > 970) throw Error("Depth out of range");
      pts.push(
        mm * xy[2 * i],
        -mm * xy[2 * i + 1],
        -mm,
        (i % (w / 2)) * 2 + 1 + (Math.floor(i / (w / 2)) * 2 + 1) * w,
      );
      depths.push(mm);
    }
    return {
      src,
      pts: new Float32Array(pts),
      depths,
      raw,
      zbuf: new Float32Array(tile * tile),
      texture: cx.createImageData(w, h),
      result: cx.createImageData(tile, tile),
    };
  });
  const sorted = clouds.flatMap((c) => c.depths).sort((a, b) => a - b);
  if (!sorted.length) throw Error("No depth");
  const d =
    (sorted[Math.floor(sorted.length * 0.06)] +
      sorted[Math.floor(sorted.length * 0.94)]) /
    2;
  const mid = 2 * Math.floor(n / 2),
    centreX = xy[mid],
    centreY = xy[mid + 1];
  const centre = [centreX * d, -centreY * d, -d];
  const baseYaw = Math.atan2(-centreX, 1),
    basePitch = Math.atan2(centreY, Math.hypot(centreX, 1));
  const radius = Math.max(
    104,
    0.57 *
      Math.hypot(
        (w * d) / lens[0],
        (h * d) / lens[1],
        sorted[Math.floor(sorted.length * 0.94)] -
          sorted[Math.floor(sorted.length * 0.06)],
      ),
  );
  let yaw, pitch, dist, panX, panY;
  function reset() {
    yaw = baseYaw + 0.27;
    pitch = basePitch + 0.4;
    dist = radius * 3.1;
    panX = panY = 0;
  }
  reset();
  function paint(layer, mm) {
    const near = planes[steps.indexOf(mm) + 3],
      fresh = planes[0];
    const mask = [
      (i) => near(i) && fresh(i),
      fresh,
      near,
      planes[1],
      () => false,
    ][layer];
    for (const [side, c] of clouds.entries()) {
      const px = c.texture.data;
      px.set(c.raw.data);
      if (side === 0 || layer === 4) continue;
      const col = rgb[layer];
      for (let i = 0; i < item.area; i++) {
        if (!mask(i)) continue;
        for (let k = 0; k < 3; k++)
          px[4 * i + k] = 0.18 * px[4 * i + k] + 0.82 * col[k];
      }
    }
  }
  function show(ctx, i, in3d, layer) {
    const c = clouds[i];
    if (!in3d) {
      ctx.drawImage(c.src, 0, 0);
      ctx.putImageData(c.texture, x - u, y - v);
      if (layer !== 4) {
        ctx.strokeStyle = "#001925bd";
        ctx.lineWidth = 7;
        ctx.strokeRect(x - u - 3, y - v - 3, w + 6, h + 6);
        ctx.strokeStyle = i ? colors[layer] : "#f6f9ff";
        ctx.lineWidth = 3;
        ctx.strokeRect(x - u - 3, y - v - 3, w + 6, h + 6);
      }
      return;
    }
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const { pts, result, zbuf } = c,
      pixels = result.data,
      texture = c.texture.data;
    pixels.fill(0);
    zbuf.fill(Infinity);
    for (let k = 0; k < pts.length; k += 4) {
      const dx = pts[k] - centre[0],
        dy = pts[k + 1] - centre[1],
        dz = pts[k + 2] - centre[2];
      const l = sy * dx + cy * dz;
      const zc = dist - l * cp - dy * sp;
      if (zc <= 20) continue;
      const f = (tile * 1.54) / zc;
      const xx = Math.round(tile / 2 + panX + f * (dx * cy - dz * sy)),
        yy = Math.round(tile / 2 + panY - f * (dy * cp - l * sp));
      if (xx < 0 || yy < 0 || xx >= tile || yy >= tile) continue;
      const size = clamp(Math.round((f * -pts[k + 2]) / lens[0]), 1, 3);
      const j = pts[k + 3] * 4;
      for (
        let oy = Math.max(0, yy - size);
        oy <= Math.min(yy + size, tile - 1);
        oy++
      ) {
        for (
          let ox = Math.max(0, xx - size);
          ox <= Math.min(xx + size, tile - 1);
          ox++
        ) {
          const p = oy * tile + ox;
          if (zbuf[p] <= zc) continue;
          zbuf[p] = zc;
          for (let a = 0; a < 3; a++)
            pixels[4 * p + a] = texture[j + a] * 0.88 + 18;
          pixels[4 * p + 3] = 255;
        }
      }
    }
    ctx.putImageData(result, 0, 0);
  }
  return {
    paint,
    show,
    reset,
    rotate(x, y) {
      yaw -= x * 0.008;
      pitch = clamp(pitch + y * 0.007, -1.3, 1.3);
    },
    pan(x, y) {
      panX = clamp(panX + x, -380, 380);
      panY = clamp(panY + y, -380, 380);
    },
    zoom(factor) {
      dist = clamp(dist * factor, radius * 1.35, radius * 7);
    },
  };
}

function finding(report, trace) {
  const { state, obstruction, areaDelta } = report;
  if (state === "lost")
    return [
      t(
        "Handoff interrupted",
        "인계 중 케이블이 떨어졌습니다",
        "受け渡し中に落下",
      ),
      t(
        "The wrist lost its near signal as the front camera saw a downward movement. Arm travel cannot prove delivery.",
        "오른손의 근거리 신호가 줄 때 정면에서도 물체가 아래로 이동했습니다. 이후 팔만 움직여도 투입한 것처럼 보일 수 있습니다.",
        "右手首の近距離信号が減り、正面でも物体が下に移動しました。その後の腕の動きだけでは投入を確認できません。",
      ),
      t(
        "Hold the count. Check the receiving contact and locate the loose cable in the source bin.",
        "집계를 보류하세요. 오른손이 케이블에 닿은 위치와 원래 통에 남은 케이블을 먼저 확인하세요.",
        "集計は保留。右手が触れた位置と元の箱に残ったケーブルを確認してください。",
      ),
    ];
  if (state === "blocked")
    return [
      t(
        "The arm obscures the bin",
        "팔이 통을 가려 확인을 보류합니다",
        "腕が箱を遮っています",
      ),
      t(
        `The wrist shows a carry. In ${pct(obstruction)} of the patch a surface is closer than 550 mm. Moving the arm reveals cables already inside.`,
        `손목에서는 옮기는 동작이 보입니다. 비교 영역의 ${pct(obstruction)}에 550 mm보다 가까운 물체가 잡힙니다. 팔이 빠지면서 원래 있던 케이블까지 드러납니다.`,
        `手首には搬送の手掛かりがあります。範囲の${pct(obstruction)}に550 mm未満の物体があり、腕が離れると元からあるケーブルも現れます。`,
      ),
      t(
        "Leave this uncounted. Capture a clear reference before the next approach or check a second angle.",
        "지금은 세지 마세요. 다음 작업에서는 팔이 접근하기 전 기준 화면을 확보하거나 다른 각도로 대조하세요.",
        "集計を保留し、次は腕が近づく前に基準画像を撮るか、別角度で照合してください。",
      ),
    ];
  if (state === "supported")
    return [
      t(
        "Evidence of a deposit",
        "새로 들어온 케이블의 단서가 있습니다",
        "投入を示す変化があります",
      ),
      areaDelta < 0
        ? t(
            "The right jaw carried and released. Less black is visible overall, yet some newly dark points moved closer to the camera.",
            "오른손이 케이블을 옮긴 뒤 열렸습니다. 검은 면적은 줄었지만 새로 검게 변한 곳 중 일부가 카메라에 가까워졌습니다.",
            "右手が運んでから開きました。全体の黒い面積は減っても、新たに黒くなりカメラにも近づいた部分があります。",
          )
        : t(
            "The right jaw carried and opened. Part of the bin turned darker and closer in the same place.",
            "오른손이 옮긴 뒤 열렸고, 통 안의 같은 위치에서 색이 검게 변하고 깊이도 가까워졌습니다.",
            "右手が運んで開いた後、箱の同じ場所が新たに黒くなり、カメラにも近づきました。",
          ),
      t(
        "Keep one deposit candidate. Check the video for overlap before reconciling the count.",
        "투입 후보 한 건으로 남기세요. 수량을 확정하기 전에 영상에서 기존 케이블과 겹치는 부분을 확인하세요.",
        "投入候補は1件です。個数の確定前に、動画で既存のケーブルとの重なりを確認してください。",
      ),
    ];
  return [
    t("Needs another view", "추가 확인이 필요합니다", "追加確認が必要です"),
    state === "sparse"
      ? t(
          "Too few locations have valid depth in both views.",
          "두 시점에 모두 깊이가 있는 곳이 절반 미만입니다.",
          "前後で深度が有効な場所が半分未満です。",
        )
      : trace.open == null
        ? t(
            "A carry followed by a release was not confirmed.",
            "옮긴 뒤 집게를 열었다는 근거가 부족합니다.",
            "運んでから開いたことを確認できません。",
          )
        : t(
            "The two signals overlap too little.",
            "색상과 거리 변화가 겹친 곳이 적습니다.",
            "色と距離の変化が重なる部分が少なすぎます。",
          ),
    t(
      "Review a clear second angle before counting.",
      "다른 각도의 영상에서 투입 여부를 먼저 확인하세요.",
      "集計前に別角度の映像で投入を確認してください。",
    ),
  ];
}

function layerKey(layer, mm, in3d) {
  return [
    t(
      `Mint · Newly dark and at least ${mm} mm closer.`,
      `민트색 · 새로 검게 변하면서 ${mm} mm 이상 가까워진 곳`,
      `緑 · 新たに黒くなり${mm} mm以上近づいた場所`,
    ),
    t(
      "Yellow · Newly dark, regardless of distance.",
      "노란색 · 거리와 관계없이 새로 검게 변한 곳",
      "黄 · 距離にかかわらず新たに黒くなった場所",
    ),
    t(
      `Blue · At least ${mm} mm closer, regardless of colour.`,
      `파란색 · 색과 관계없이 ${mm} mm 이상 가까워진 곳`,
      `青 · 色にかかわらず${mm} mm以上近づいた場所`,
    ),
    in3d
      ? t(
          "Coral · No prior depth. Missing points in the current scan stay empty.",
          "주황색 · 작업 전에만 깊이가 없던 곳. 작업 후 깊이가 없는 곳은 비어 있습니다.",
          "橙 · 作業前に深度がなかった点。作業後の欠測は空白です。",
        )
      : t(
          "Coral · Missing depth in either window.",
          "주황색 · 작업 전이나 후에 깊이를 비교할 수 없는 곳",
          "橙 · 前後のどちらかで深度を比較できない場所",
        ),
    in3d
      ? t(
          "Measured points only. No filling of missing surfaces.",
          "실측 지점만 표시합니다. 깊이가 없는 부분은 채우지 않습니다.",
          "実測点のみ。欠測部分は埋めていません。",
        )
      : t(
          "Overhead camera · centre frame of each window.",
          "상단 카메라의 각 비교 구간 가운데 장면입니다.",
          "俯瞰カメラの各比較区間の中央フレームです。",
        ),
  ][layer];
}

// This panel reads the complete trial only after a user opens a comparison.
// No recorded outcome, final mask or future observation is sent to the live timeline.
export function inspectReceiver({
  host,
  signal,
  media,
  load,
  wrist,
  cameras,
  initial,
  jump,
}) {
  if (signal.aborted || host.querySelector("#trayPanel")) return;
  const modal = document.createElement("dialog"),
    scope = new AbortController(),
    local = scope.signal;
  modal.id = "trayPanel";
  modal.setAttribute("aria-labelledby", "trayTitle");
  modal.innerHTML = layout();
  host.append(modal);
  const $ = (id) => modal.querySelector("#" + id);
  let stopMovie = null;
  let ep = initial,
    mode = 0,
    layer = 0,
    mm = 15,
    g,
    model,
    session,
    trace,
    plot;
  const order = [2, 3, 0, 1];
  const canvases = [$("trayPhoto0"), $("trayPhoto1")];
  const contexts = canvases.map((c) =>
    c.getContext("2d", { willReadFrequently: true }),
  );
  function stop() {
    stopMovie?.();
    stopMovie = null;
  }
  function close() {
    if (local.aborted) return;
    scope.abort();
    stop();
    modal.close();
    modal.remove();
  }
  modal.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  modal.addEventListener("click", (e) => {
    if (e.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      close();
  });
  signal.addEventListener("abort", close, { once: true, signal: local });
  $("trayClose").onclick = close;
  modal.showModal();
  function group(id, index) {
    Array.from($(id).children).forEach((b, i) =>
      b.setAttribute("aria-pressed", String(index === i)),
    );
  }
  function render() {
    if (!g || mode === 2 || local.aborted) return;
    for (let i = 0; i < 2; i++) g.show(contexts[i], i, mode === 1, layer);
  }
  function control(fn, ...args) {
    if (mode !== 1 || !g) return;
    g[fn](...args);
    render();
  }
  for (const c of canvases) {
    bindOrbit(c, local, {
      rotate: (x, y) => control("rotate", x, y),
      pan: (x, y) =>
        control("pan", (x * tile) / c.clientWidth, (y * tile) / c.clientHeight),
      zoom: (f) => control("zoom", f),
      reset: () => control("reset"),
    });
  }
  $("trayMinus").onclick = () => control("zoom", 1 / 0.82);
  $("trayPlus").onclick = () => control("zoom", 0.82);
  $("trayHome").onclick = () => control("reset");
  const text = (id, value) => ($(id).textContent = value);
  function showKey() {
    group("trayLayer", layer);
    text("trayLegend", layerKey(layer, mm, mode === 1));
    g.paint(layer, mm);
    render();
  }
  function view(n, play = false) {
    mode = n;
    group("trayView", n);
    modal.dataset.view = String(n);
    $("trayMovie").hidden = n !== 2;
    $("trayStill").hidden = n === 2;
    $("trayOrbit").hidden = n !== 1;
    for (const c of canvases) {
      c.tabIndex = n === 1 ? 0 : -1;
      c.style.touchAction = n === 1 ? "none" : "pan-y";
    }
    stop();
    if (n === 2) {
      stopMovie = receivingMovie({
        root: $("trayMovie"),
        trial: session,
        ep,
        trace,
        media,
        cameras,
        play,
      });
    } else showKey();
  }
  function judge() {
    const evidence = receiverCheck(session, trace, mm);
    const [title, why, advice] = finding(evidence, trace);
    modal.dataset.decision = evidence.state;
    text("trayState", title);
    text("trayWhy", why);
    text("trayAdvice", advice);
    text("trayChange", delta(evidence.areaDelta));
    text("trayMatch", pct(evidence.joint));
    text("trayCoverage", pct(evidence.coverage));
    text("trayRef", t("Source", "원본", "元記録") + " #" + ep);
    for (let i = 0; i < 2; i++)
      text(
        "trayDark" + i,
        t("Dark ", "검은 면적 ", "黒色 ") +
          pct(session.dark[i + 1] / session.area),
      );
    const actual =
      model.outcomes[ep] === "success"
        ? t("success", "성공", "成功")
        : t("failed", "실패", "失敗");
    const simple =
      evidence.areaDelta > 0.08
        ? t("count", "투입", "投入")
        : t("no count", "미확인", "未確認");
    text(
      "trayAnswer",
      t(
        `Dark gain over 8 pp → ${simple}. Operator label → ${actual}.`,
        `면적만 본 판정(8%p 초과) · ${simple}　원본 기록 · ${actual}`,
        `黒い面積の増加が8ポイントを超えたかで見ると「${simple}」。元の記録は「${actual}」です。`,
      ),
    );
    const [pre, a, b] = session.starts;
    const detail = `${a}–${a + 12} / ${b}–${b + 12}`;
    const ctrl = `${pre}–${pre + 12}`;
    const count = session.levels
      .find((f) => f.mm === mm)
      .both.toLocaleString(document.documentElement.lang);
    const dc = session.area.toLocaleString(document.documentElement.lang);
    text(
      "traySamples",
      t(
        `RGB-D episode ${ep}, frames ${detail} at 30 Hz, taking every second frame. Overlap ${count} / ${dc} pixels. Earlier control ${ctrl}, ${pct(evidence.noise)}.`,
        `RGB-D 원본 #${ep}의 ${detail}에서 30 Hz 기준 두 장마다 한 장씩 사용했습니다. ${dc}픽셀 중 ${count}픽셀에서 두 변화가 겹칩니다. 대조 구간 ${ctrl}에서는 ${pct(evidence.noise)}입니다.`,
        `RGB-D #${ep}の${detail}を30 Hzで1コマおきに使用。${dc}画素中${count}画素に両方の変化。事前の対照区間${ctrl}では${pct(evidence.noise)}です。`,
      ),
    );
    if (mode !== 2) showKey();
  }
  function select(n) {
    ep = n;
    session = model.trials[n];
    trace = receiverTrace(session.frames, wrist);
    g = samples(session, cameras[1].lens, plot, ep);

    modal.dataset.episode = String(ep);
    group("trayCase", order.indexOf(n));
    $("trayReturn").hidden = ep < 2;
    $("trayReturn").onclick = () => {
      const target = ep === 2 ? "drop" : "bin";
      const row = ep === 2 ? (trace.loss ?? 982) : session.starts[2] + 6;
      close();
      jump(target, row, ep === 2 ? 0 : 1);
    };
    judge();
    view(mode, mode === 2);
  }
  async function init() {
    plot = new Image();
    plot.src = media + "tray.jpg";
    try {
      const [doc] = await Promise.all([load("tray", local), plot.decode()]);
      if (local.aborted) return;
      if (
        doc.version !== 1 ||
        doc.trials?.length !== 4 ||
        doc.outcomes?.length !== 4 ||
        plot.naturalWidth !== 960 ||
        plot.naturalHeight !== 1920
      )
        throw Error("Invalid tray data");
      for (const s of doc.trials) {
        const r = receiverTrace(s.frames, wrist);
        for (const level of steps) receiverCheck(s, r, level);
      }
      model = doc;
      for (const [i, n] of order.entries())
        $("trayCase" + i).onclick = () => select(n);
      for (let i = 0; i < 3; i++)
        $("trayView" + i).onclick = () => view(i, true);
      for (let i = 0; i < 5; i++)
        $("trayLayer" + i).onclick = () => {
          layer = i;
          showKey();
        };
      $("trayLevel").onchange = (e) => {
        mm = Number(e.target.value);
        judge();
      };
      select(initial);
      $("trayBody").hidden = false;
      $("trayIntro").hidden = true;
    } catch {
      if (local.aborted) return;
      $("trayIntro").innerHTML =
        t(
          "Could not verify the bin recording.",
          "분류함 기록을 확인할 수 없습니다.",
          "箱の記録を確認できません。",
        ) +
        " " +
        button("trayRetry", t("Retry", "다시 시도", "再試行"));
      $("trayRetry").onclick = () => {
        $("trayRetry").disabled = true;
        init();
      };
    }
  }
  init();
}
