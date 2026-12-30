import { bindOrbit } from "./industry-range.mjs";
import { clamp } from "./handling-core.mjs";
import { translate } from "./handling-cases.mjs";

const $ = (id) => document.getElementById(id);
const put = (id, v) => {
  if ($(id).textContent !== v) $(id).textContent = v;
};
const canvas = $("pathView");
const cursor = $("pathSeek");
const home = () => ({ yaw: -0.27, pitch: 0.78, zoom: 1, x: 0, y: 0 });
let pose = home(),
  recording,
  geometry,
  t,
  frame,
  controller,
  start,
  active = false;
let labels;
const speed = 25;
export function stopPath() {
  cancelAnimationFrame(frame);
  active = false;
  if (recording) updateButton();
}
function updateButton() {
  const ended = +cursor.value === +cursor.max;
  put(
    "pathPlay",
    active
      ? t("일시 정지|Pause|一時停止")
      : ended
        ? t("다시 재생|Replay|もう一度")
        : t("경로 재생|Play path|軌跡を再生"),
  );
  $("pathPlay").setAttribute("aria-pressed", String(active));
}
function reset() {
  pose = home();
  draw();
}
function fit({ blade, arm }) {
  const tracks = [blade, arm];
  const all = tracks.flat();
  const ranges = [0, 1, 2].map((k) => {
    const nums = all.map((r) => r[k]);
    return [Math.min(...nums), Math.max(...nums)];
  });
  const origin = ranges.map(([a, b]) => (a + b) / 2);
  const scale = 1 / Math.max(...ranges.map(([a, b]) => b - a));
  return tracks.map((track) =>
    track.map((row) => row.map((v, i) => (v - origin[i]) * scale)),
  );
}
function draw() {
  if (!recording) return;
  const box = canvas.getBoundingClientRect();
  const w = box.width,
    h = box.height;
  if (!h || !w) return;
  const dpi = Math.min(devicePixelRatio || 1, 2);
  const cw = Math.round(w * dpi),
    ch = Math.round(h * dpi);
  if (cw !== canvas.width || ch !== canvas.height) {
    canvas.width = cw;
    canvas.height = ch;
  }
  const g = canvas.getContext("2d");
  g.setTransform(dpi, 0, 0, dpi, 0, 0);
  const c = Math.cos(pose.yaw),
    s = Math.sin(pose.yaw),
    p = Math.cos(pose.pitch),
    q = Math.sin(pose.pitch);
  // Frame the complete path at reset, leaving a separate strip for the key.
  const neutral = home();
  const extents = geometry.flat().map(([x, y, z]) => {
    const z1 = y * Math.cos(neutral.yaw) + x * Math.sin(neutral.yaw);
    const y1 = z1 * Math.sin(neutral.pitch) + z * Math.cos(neutral.pitch);
    const f =
      2.65 /
      (2.65 + z1 * Math.cos(neutral.pitch) - z * Math.sin(neutral.pitch));
    return [
      Math.abs((x * Math.cos(neutral.yaw) - y * Math.sin(neutral.yaw)) * f),
      Math.abs(y1 * f),
    ];
  });
  const size =
    Math.min(
      (w * 0.445) / Math.max(...extents.map((r) => r[0])),
      ((h - 47) * 0.46) / Math.max(...extents.map((r) => r[1])),
    ) * pose.zoom;
  const project = ([x, y, z]) => {
    const side = x * c - y * s,
      dist = y * c + x * s;
    const vertical = dist * q + z * p;
    const z0 = dist * p - z * q;
    const f = 2.65 / (2.65 + z0);
    return [
      w * 0.5 + pose.x + side * size * f,
      h * 0.5 + 16 + pose.y - vertical * size * f,
      z0,
    ];
  };
  g.clearRect(0, 0, w, h);
  g.lineJoin = "round";
  g.lineCap = "round";
  const line = (a, b) => {
    const [x, y] = project(a),
      [x2, y2] = project(b);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x2, y2);
    g.stroke();
  };
  const base = -0.083;
  g.lineWidth = 1;
  g.strokeStyle = "rgba(170,212,240,.12)";
  for (let n = -6; n <= 6; n++)
    line([n * 0.1, -0.24, base], [n * 0.1, 0.24, base]);
  for (let n = -2; n <= 2; n++)
    line([-0.6, n * 0.1, base], [0.6, n * 0.1, base]);
  const index = Number(cursor.value);
  const colors = ["#5cebd2", "#a9bfff"];
  const segments = [];
  geometry.forEach((path, k) => {
    const pts = path.map(project);
    for (let i = 1; i < pts.length; i++)
      segments.push({
        a: pts[i - 1],
        b: pts[i],
        k,
        i,
        depth: pts[i][2] + pts[i - 1][2],
      });
  });
  segments.sort((a, b) => b.depth - a.depth);
  for (const { a, b, k, i } of segments) {
    const past = i <= index;
    g.strokeStyle = colors[k];
    g.globalAlpha = !past
      ? 0.22
      : 0.62 + 0.38 * clamp(1 - (index - i) / 18, 0, 1);
    g.lineWidth = past ? 2.8 : 1.6;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
  }
  g.globalAlpha = 1;
  geometry.forEach((path, k) => {
    const current = path[index];
    const [x, y] = project(current);
    g.strokeStyle = colors[k];
    g.setLineDash([2, 3]);
    g.lineWidth = 1;
    line(current, [current[0], current[1], base]);
    g.setLineDash([]);
    g.fillStyle = colors[k];
    g.shadowColor = colors[k];
    g.shadowBlur = 10;
    g.beginPath();
    g.arc(x, y, 5, 0, 2 * Math.PI);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = "#071827";
    g.lineWidth = 1.5;
    g.stroke();
  });
  const phase = recording.actions.findIndex(
    ([a, b]) => a <= index && index < b,
  );
  $("pathAction").value = String(phase);
  put("pathTick", String(index + 1) + " / " + String(recording.arm.length));
  cursor.setAttribute(
    "aria-valuetext",
    labels[phase + 1] + " · " + $("pathTick").textContent,
  );
}
function step(now) {
  if (!active || !recording) return;
  cursor.value = Math.floor(((now - start) * speed) / 1000);
  draw();
  if (+cursor.value >= +cursor.max) {
    stopPath();
    return;
  }
  frame = requestAnimationFrame(step);
}
export function pathView(data, lang) {
  const next = data?.trajectory;
  $("pathArea").hidden = !next;
  if (next !== recording) {
    stopPath();
    controller?.abort();
    recording = next;
    if (!recording) return;
    geometry = fit(recording);
    pose = home();
    controller = new AbortController();
    cursor.max = recording.arm.length - 1;
    cursor.value = 0;
    bindOrbit(canvas, controller.signal, {
      rotate: (x, y) => {
        pose.yaw += x * 0.007;
        pose.pitch = clamp(pose.pitch + y * 0.007, -1.45, 1.45);
        draw();
      },
      pan: (x, y) => {
        pose.x = clamp(
          pose.x + x,
          -0.3 * canvas.clientWidth,
          0.3 * canvas.clientWidth,
        );
        pose.y = clamp(pose.y + y, -65, 65);
        draw();
      },
      zoom: (f) => {
        pose.zoom = clamp(pose.zoom / f, 0.5, 3);
        draw();
      },
      reset,
    });
  }
  if (!recording) return;
  t = translate(lang);
  labels = [
    t("동작 구분 없음|Unlabeled|動作名なし"),
    recording.approach
      ? t("접근|Approach|接近")
      : t("진입 준비|Clear approach|進入の準備"),
    t("상품 밀기|Push item|商品を押す"),
    t("옆면 탐색 준비|Prepare to seek|側面を探す準備"),
    t("옆면 찾기|Seek wall|側面を探す"),
    t("옆면 따라가기|Follow wall|側面に沿う"),
    t("밀판 뻗기|Extend blade|押し板を伸ばす"),
  ];
  $("pathAction").replaceChildren(
    ...labels.map((label, i) => {
      const o = new Option(label, String(i - 1));
      o.disabled = i === 0;
      return o;
    }),
  );
  put("pathTitle", t("로봇이 움직인 경로|Recorded 3D paths|移動の軌跡"));
  put("bladeName", t("밀판 끝|Blade tip|押し板の先端"));
  put("handName", t("로봇팔 끝|Arm endpoint|アームの先端"));
  put("pathReset", t("시점 초기화|Reset view|視点を戻す"));
  put(
    "pathNote",
    t(
      "위 사진과 같은 작업입니다. 사진을 찍은 시점은 경로에 표시돼 있지 않습니다.|Same cycle as the photos. Photo times are not mapped to points on the path.|写真と同じ作業です。撮影時点と軌跡との対応は不明です。",
    ),
  );
  $("pathAction").ariaLabel = t("동작 선택|Select a motion|動作を選択");
  cursor.ariaLabel = t("위치 기록 순서|Position sample|位置の記録順");
  canvas.ariaLabel = t(
    "밀판과 로봇팔의 경로입니다. 드래그하거나 방향키로 회전하세요.|Blade and arm paths. Drag or use arrow keys to rotate.|押し板とアームの軌跡です。ドラッグか矢印キーで回転できます。",
  );
  updateButton();
  draw();
}
$("pathAction").onchange = () => {
  const i = Number($("pathAction").value);
  if (!recording || i < 0) return;
  cursor.value = recording.actions[i][0];
  stopPath();
  draw();
};
cursor.oninput = () => {
  stopPath();
  draw();
};
$("pathPlay").onclick = () => {
  if (!recording || active) {
    stopPath();
    return;
  }
  if (+cursor.value >= +cursor.max) cursor.value = 0;
  active = true;
  start = performance.now() - (cursor.value * 1000) / speed;
  updateButton();
  frame = requestAnimationFrame(step);
};
$("pathReset").onclick = reset;
new ResizeObserver(draw).observe(canvas);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopPath();
});
window.addEventListener("pagehide", stopPath);
