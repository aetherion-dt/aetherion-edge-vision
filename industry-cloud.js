// MPLog recorded scans. Width is the symmetric envelope around x, not wall spacing.
// A 5 cm sensitivity band is illustrative, not a sensor spec or safety guarantee.
const eps = 5;
const gold = "#ffdb43",
  cyan = "#58f6fb",
  red = "#ff705b";
const triple = (lang) => (ko, en, ja) =>
  lang === "ko" ? ko : lang === "ja" ? ja : en;
const supported = (hit) =>
  hit && hit.hits >= 3 && hit.spread != null && hit.spread <= eps;
const names = {
  2: ["벽", "Wall", "壁"],
  3: ["기둥", "Column", "柱"],
  4: ["팔레트", "Pallet", "パレット"],
  9: ["카트", "Trolley", "台車"],
  10: ["선반 카트", "Shelf cart", "棚台車"],
  11: ["지게차", "Forklift", "フォークリフト"],
  12: ["스태커", "Stacker", "スタッカー"],
  13: ["랙", "Rack", "ラック"],
  14: ["볼라드", "Bollard", "ボラード"],
  15: ["방호벽", "Barrier", "防護柵"],
  16: ["방호벽", "Barrier", "防護柵"],
  19: ["사람", "Person", "人"],
};
function objectName(label, t) {
  return label >= 5 && label <= 8
    ? t("케이지", "Cage", "かご")
    : t(...(names[label] || ["분류되지 않은 점", "Unclassified", "未分類点"]));
}

export function assessCloud(frame, bodyCm, marginCm, lang = "en") {
  const t = triple(lang);
  const requiredCm = bodyCm + 2 * marginCm,
    half = requiredCm / 2;
  const missing = t("측정값 부족", "Insufficient data", "観測不足");
  const verify = t(
    "사각지대와 통로 양쪽 경계를 다시 측정하세요.",
    "Rescan blind areas and boundaries.",
    "死角と境界を再計測してください。",
  );
  if (
    !frame ||
    ![bodyCm, marginCm, requiredCm].every(Number.isFinite) ||
    bodyCm <= 0 ||
    marginCm < 0
  )
    return {
      state: "unknown",
      widthCm: null,
      requiredCm: null,
      detail: missing,
      action: verify,
    };
  const hits = [],
    bands = frame.bands.map((row, i) => {
      for (const side of ["left", "right"])
        if (row[side]) hits.push({ ...row[side], side, i });
      const sides = [row.left, row.right];
      const state = sides.some((h) => supported(h) && h.cm + eps < half)
        ? "blocked"
        : sides.some((h) => !h)
          ? "unknown"
          : sides.every(
                (h) =>
                  supported(h) && h.cm - eps >= half && frame.floorRmsCm <= eps,
              )
            ? "fits"
            : "uncertain";
      return {
        state,
        fromM: i + 1,
        toM: i + 2,
        leftCm: row.left?.cm ?? null,
        rightCm: row.right?.cm ?? null,
        leftFreeCm: row.left ? row.left.cm - half : null,
        rightFreeCm: row.right ? row.right.cm - half : null,
        floorHits: row.floorHits,
      };
    });
  hits.sort((a, b) => a.cm - b.cm);
  const nearest = hits[0],
    complete = hits.length === 8;
  const blocker = hits.find((h) => supported(h) && h.cm + eps < half);
  const target = blocker || nearest;
  const stable = complete && hits.every(supported) && frame.floorRmsCm <= eps;
  const state = ["blocked", "unknown", "uncertain", "fits"].find((s) =>
    bands.some((b) => b.state === s),
  );
  const widthCm = complete ? Math.floor(nearest.cm * 2) : null;
  // A constant lateral offset must satisfy all four slabs, not just the worst one.
  // Do not propose a manoeuvre through a missing side or a dynamic obstacle.
  let offsetCm = null;
  if (blocker && stable && hits.every((h) => ![11, 12, 19].includes(h.label))) {
    const min = Math.ceil(
      Math.max(...bands.map((b) => half + eps - b.rightCm)),
    );
    const max = Math.floor(
      Math.min(...bands.map((b) => b.leftCm - half - eps)),
    );
    if (min <= max) offsetCm = Math.max(min, Math.min(0, max));
  }
  const deficitCm = blocker ? Math.ceil(half - blocker.cm) : 0;
  const side =
    target?.side === "left" ? t("좌", "Left", "左") : t("우", "Right", "右");
  const object = target ? objectName(target.label, t) : missing;
  const point = target
    ? target.i +
      1 +
      "–" +
      (target.i + 2) +
      " m · " +
      side +
      " " +
      target.cm.toFixed(1) +
      " cm · " +
      object
    : "";
  const detail =
    state === "unknown"
      ? t("양쪽 경계 확인 불가", "Missing boundaries", "両側の観測不足") +
        " · " +
        hits.length +
        "/8"
      : point +
        (blocker
          ? " · " +
            t("이쪽에 부족한 폭 ", "Side deficit ", "片側不足 ") +
            deficitCm +
            " cm"
          : "");
  const shift =
    offsetCm > 0 ? t("왼쪽", "left", "左") : t("오른쪽", "right", "右");
  const action =
    offsetCm != null
      ? t(
          shift + " " + Math.abs(offsetCm) + " cm 이동 검토 · 입구 확인 필요",
          "Review " +
            Math.abs(offsetCm) +
            " cm " +
            shift +
            " offset; check entry.",
          shift +
            "へ" +
            Math.abs(offsetCm) +
            " cmの平行案を検討。進入部を再確認",
        )
      : blocker
        ? t(
            "진입 보류 · 장애물과 우회 경로 확인",
            "Hold. Check obstacle and alternate route.",
            "進行保留。障害物と別経路を確認",
          )
        : state === "fits"
          ? t(
              "측정한 곳은 폭이 충분합니다. 가까운 사각지대도 확인하세요.",
              "Sampled envelope fits. Check near blind zone.",
              "観測点では収まります。近距離の死角を確認",
            )
          : verify;
  return {
    state,
    widthCm,
    requiredCm,
    detail,
    action,
    bands,
    target,
    object,
    offsetCm,
    deficitCm,
    blindBands: bands.filter((b) => !b.floorHits).map((b) => b.fromM),
    sensitivityCm: eps,
  };
}

function unpack(frame) {
  const raw = atob(frame.cloud);
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const points = [];
  for (let i = 0; i < bytes.length; i += 7)
    points.push([
      view.getInt16(i, true) / 100,
      view.getInt16(i + 2, true) / 100,
      view.getInt16(i + 4, true) / 100,
      bytes[i + 6],
    ]);
  return points;
}

function camera(matrix, plane) {
  return ([x, y, h]) => {
    const z = h + x * plane[0] + y * plane[1] + plane[2];
    const [u, v, w] = matrix.map((r) => r[0] * x + r[1] * y + r[2] * z + r[3]);
    return w > 0.05 ? [u / w, v / w, w] : null;
  };
}

function ink(ctx, W, H, scale) {
  function line(points, color, width, dash = [], fill = null) {
    if (points.some((p) => !p)) return;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.setLineDash(dash.map((x) => x * scale));
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width * scale;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function tag(text, x, y, color = gold) {
    ctx.font = "bold " + 12 * scale + "px system-ui,sans-serif";
    const w = ctx.measureText(text).width + 12 * scale,
      h = 21 * scale;
    x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
    y = Math.max(h / 2 + 2, Math.min(H - h / 2 - 2, y));
    ctx.fillStyle = "rgba(5,19,34,.92)";
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 4 * scale);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  return { line, tag };
}

function annotate(ctx, W, H, project, result, lang, photo) {
  const t = triple(lang),
    k = photo ? 3.6 : Math.max(0.9, Math.min(1.4, W / 470));
  const { line, tag } = ink(ctx, W, H, k);
  const { requiredCm, target, state, offsetCm, deficitCm, object } = result;
  const half = requiredCm / 200;
  const pt = (x, y, z = 0.025) => project([x, y, z]);
  const path = (a, b) => [pt(a, half), pt(b, half), pt(b, -half), pt(a, -half)];
  line(path(1, 5), gold, 1.7, [], "#ffe45c24");
  line([pt(1, 0), pt(5, 0)], "#ffffffbb", 1.2, [3, 4]);
  for (let i = 1; i <= 5; i++) {
    const q = pt(i, -half);
    line([pt(i, half), q], "#ffdf6b99", 1);
    if (
      q &&
      q[1] > 0 &&
      q[1] < H - 14 * k &&
      (i === 1 || (i === 3 && offsetCm == null) || i === 5)
    )
      tag(i + " m", q[0] + 20 * k, q[1], gold);
  }
  if (offsetCm != null) {
    const y = offsetCm / 100;
    if (result.preview) {
      line(
        [pt(1, y + half), pt(5, y + half), pt(5, y - half), pt(1, y - half)],
        cyan,
        2.4,
        [],
        "#00e8c529",
      );
    }
    line([pt(1, y), pt(5, y)], cyan, 2.3, [6, 3]);
    const q = pt(4, y);
    if (q)
      tag(
        (offsetCm > 0 ? t("좌 ", "L ", "左 ") : t("우 ", "R ", "右 ")) +
          Math.abs(offsetCm) +
          " cm",
        q[0] + 48 * k,
        q[1] + 23 * k,
        cyan,
      );
  }
  if (target && (state !== "unknown" || target.label === 11)) {
    const [x, y, h] = target.point,
      p = pt(x, y, h),
      base = pt(x, y);
    const hue = result.preview ? cyan : state === "blocked" ? red : gold;
    if (p && base && p[0] >= 0 && p[0] <= W && p[1] >= 0 && p[1] <= H) {
      line([base, p], hue, 1.6, [3, 2]);
      line([pt(x, 0), base], hue, 3);
      ctx.beginPath();
      ctx.arc(p[0], p[1], 8 * k, 0, Math.PI * 2);
      ctx.fillStyle = "#031023aa";
      ctx.fill();
      ctx.strokeStyle = hue;
      ctx.lineWidth = 2 * k;
      ctx.stroke();
      const dx = (p[0] < W / 2 ? 1 : -1) * 54 * k,
        dy = p[1] < 55 * k ? 28 * k : -24 * k;
      line([p, [p[0] + dx, p[1] + dy]], hue, 1.5);
      tag(
        object +
          " · " +
          (result.preview
            ? "+" + result.minimum.toFixed(1)
            : deficitCm
              ? "−" + deficitCm
              : Math.floor(target.cm)) +
          " cm",
        p[0] + dx,
        p[1] + dy,
        hue,
      );
    }
  }
}

export async function createCloud(canvas, overlay, lang = "en") {
  const files = await Promise.all(
    [1, 5].map(async (site) => {
      const response = await fetch(
        new URL("./media/industry/cloud" + site + ".json", import.meta.url),
      );
      if (!response.ok) throw Error("Scan data unavailable");
      return response.json();
    }),
  );
  const ctx = canvas.getContext("2d"),
    rgb = overlay.getContext("2d");
  overlay.width = 1440;
  overlay.height = 1080;
  let yaw = 0.52,
    pitch = 0.52,
    magnify = 1,
    sample,
    points,
    result,
    currentLang = lang;
  const cache = new WeakMap(),
    touches = new Map();
  let pending = 0,
    dead = false;
  const stop = new AbortController();
  const original = [
    canvas.style.touchAction,
    canvas.getAttribute("tabindex"),
    canvas.getAttribute("aria-label"),
  ];
  canvas.style.touchAction = "none";
  canvas.tabIndex = 0;
  function render() {
    pending = 0;
    if (dead) return;
    const W = canvas.clientWidth || 550,
      H = canvas.clientHeight || W * 0.625;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (
      canvas.width !== Math.round(W * dpr) ||
      canvas.height !== Math.round(H * dpr)
    ) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#071427");
    sky.addColorStop(1, "#152e44");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    if (!sample) return;
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const scale = Math.min(W / 8.1, H / 5.7) * magnify;
    function project([x, y, z]) {
      const f = (x - 3.4) * cy + y * sy;
      const depth = 10 + f * cp - (z - 0.9) * sp;
      if (depth < 0.4) return null;
      const s = (10 * scale) / depth;
      return [
        W * 0.5 + ((x - 3.4) * sy - y * cy) * s,
        H * 0.5 - (f * sp + (z - 0.9) * cp) * s,
        depth,
      ];
    }
    const { line } = ink(ctx, W, H, 1);
    for (let j = -6; j <= 6; j++)
      line([project([0, j, 0]), project([10, j, 0])], "#7298b62f", 1);
    for (let i = 0; i <= 10; i++)
      line([project([i, -6, 0]), project([i, 6, 0])], "#7298b62f", 1);
    const stacks = Array.from({ length: 40 }, () => []);
    for (const p of points) {
      const q = project(p);
      if (!q || q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) continue;
      const [x, y, z, label] = p;
      const hit =
        x >= 1 &&
        x < 5 &&
        z >= 0.12 &&
        z <= 1.8 &&
        Math.abs(y) < result.requiredCm / 200;
      const color = hit
        ? red
        : label === 1
          ? "#6b96ab"
          : label === 11 || label === 19
            ? "#ffa568"
            : label === 4 || (label >= 5 && label <= 8)
              ? "#70dce8"
              : z > 2
                ? "#a0b9de"
                : "#a5c8e1";
      stacks[Math.min(39, Math.floor(q[2] * 2))].push([q, color, label === 1]);
    }
    for (let i = 39; i >= 0; i--) {
      ctx.globalAlpha = Math.max(0.25, Math.min(0.96, 1.38 - i * 0.033));
      const r = Math.max(1, Math.min(4, (scale * 0.034 * 20) / Math.max(1, i)));
      for (const [[x, y], color, floor] of stacks[i]) {
        ctx.fillStyle = color;
        const side = floor ? r * 0.7 : r;
        ctx.fillRect(x - side / 2, y - side / 2, side, side);
      }
    }
    ctx.globalAlpha = 1;
    annotate(ctx, W, H, project, result, currentLang, false);
  }
  function request() {
    if (!dead && !pending) pending = requestAnimationFrame(render);
  }
  function draw(args) {
    const file = files.find((f) => f.warehouse === args.warehouse);
    sample = Number.isInteger(args.index) ? file?.frames[args.index] : null;
    currentLang = args.lang || lang;
    const t = triple(currentLang);
    result = assessCloud(sample, args.bodyCm, args.marginCm, currentLang);
    if (result.offsetCm != null && args.preview) {
      // Positive offset moves left. Apply the same shift across all slabs.
      const d = result.offsetCm;
      result.preview = true;
      result.adjusted = result.bands.map((b) => ({
        ...b,
        leftFreeCm: b.leftFreeCm - d,
        rightFreeCm: b.rightFreeCm + d,
      }));
      result.minimum = Math.min(
        ...result.adjusted.flatMap((b) => [b.leftFreeCm, b.rightFreeCm]),
      );
    }
    rgb.clearRect(0, 0, 1440, 1080);
    if (!result.bands) sample = null;
    if (sample) {
      if (!cache.has(sample)) cache.set(sample, unpack(sample));
      points = cache.get(sample);
      annotate(
        rgb,
        1440,
        1080,
        camera(file.camera, sample.plane),
        result,
        currentLang,
        true,
      );
    }
    canvas.setAttribute(
      "aria-label",
      result.detail +
        " · " +
        t(
          "방향키로 돌리고 +/−로 확대하거나 축소하세요. Home 키로 처음 시점으로 돌아갑니다.",
          "Arrow keys rotate, +/− zoom, Home resets",
          "矢印で回転、+/−で拡大縮小、Homeでリセット",
        ),
    );
    if (pending) cancelAnimationFrame(pending);
    render();
    return result;
  }
  function reset() {
    yaw = 0.52;
    pitch = 0.52;
    magnify = 1;
    request();
  }
  function zoom(factor) {
    if (Number.isFinite(factor) && factor > 0)
      magnify = Math.max(0.55, Math.min(3, magnify * factor));
    request();
  }
  function rotate(dx, dy) {
    yaw += dx;
    pitch = Math.max(0.08, Math.min(1.48, pitch + dy));
    request();
  }
  const on = (event, fn) =>
    canvas.addEventListener(event, fn, { signal: stop.signal });
  on("keydown", (e) => {
    const act = {
      ArrowLeft: () => rotate(-0.14, 0),
      ArrowRight: () => rotate(0.14, 0),
      ArrowUp: () => rotate(0, 0.1),
      ArrowDown: () => rotate(0, -0.1),
      "+": () => zoom(1.2),
      "=": () => zoom(1.2),
      "-": () => zoom(1 / 1.2),
      Home: reset,
    };
    if (Object.hasOwn(act, e.key)) {
      e.preventDefault();
      act[e.key]();
    }
  });
  on("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, [e.clientX, e.clientY]);
  });
  on("pointermove", (e) => {
    const old = touches.get(e.pointerId);
    if (!old) return;
    const x = e.clientX,
      y = e.clientY;
    touches.set(e.pointerId, [x, y]);
    if (touches.size === 1) rotate((x - old[0]) * 0.009, (y - old[1]) * 0.008);
    if (touches.size === 2) {
      const [, other] = [...touches].find(([id]) => id !== e.pointerId);
      const dist = (a, b) => Math.hypot(a - other[0], b - other[1]);
      if (dist(...old) > 4) zoom(dist(x, y) / dist(...old));
    }
  });
  for (const type of ["pointercancel", "pointerup", "lostpointercapture"])
    on(type, (e) => touches.delete(e.pointerId));
  const observer = new ResizeObserver(request);
  observer.observe(canvas);
  function dispose() {
    dead = true;
    observer.disconnect();
    stop.abort();
    cancelAnimationFrame(pending);
    touches.clear();
    canvas.style.touchAction = original[0];
    if (original[1] == null) canvas.removeAttribute("tabindex");
    else canvas.setAttribute("tabindex", original[1]);
    if (original[2] == null) canvas.removeAttribute("aria-label");
    else canvas.setAttribute("aria-label", original[2]);
    rgb.clearRect(0, 0, 1440, 1080);
  }
  return { draw, reset, zoom, dispose };
}
