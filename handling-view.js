import { bindOrbit } from "./industry-range.mjs";
import { clamp, cellAt, moveCell } from "./handling-core.mjs";

const amber = "#ffd076",
  cyan = "#64ffdc",
  violet = "#b0c6ff";
const W = 640,
  H = 480;
function marker(g, x, y, rad, color) {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = 5;
  g.shadowColor = "#000";
  g.shadowBlur = 5;
  g.beginPath();
  g.arc(x, y, rad, 0, Math.PI * 2);
  g.save();
  g.strokeStyle = "#041b2d";
  g.lineWidth = 10;
  g.stroke();
  g.restore();
  g.stroke();
  g.beginPath();
  g.arc(x, y, 3, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
  g.restore();
}
function edges(g, box, color) {
  const [x, y, w, h] = box;
  g.save();
  g.strokeStyle = color;
  g.lineWidth = 4;
  g.lineCap = "round";
  g.shadowColor = "#061724";
  g.shadowBlur = 4;
  for (const [u, v] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]) {
    const a = x + u * w,
      b = y + v * h;
    g.beginPath();
    g.moveTo(a + (1 - 2 * u) * 22, b);
    g.lineTo(a, b);
    g.lineTo(a, b + (1 - 2 * v) * 22);
    g.stroke();
  }
  g.restore();
}
function vectors(g, tracks, color) {
  g.lineWidth = 2.3;
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineCap = "round";
  for (const [x, y, u, v] of tracks) {
    const distance = Math.hypot(u - x, v - y);
    if (distance < 2) continue;
    const a = Math.atan2(v - y, u - x),
      k = Math.min(7, distance * 0.44);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    for (const b of [a - 0.52, a + 0.52]) {
      g.moveTo(u, v);
      g.lineTo(u - k * Math.cos(b), v - k * Math.sin(b));
    }
    g.stroke();
    g.beginPath();
    g.arc(u, v, 2, 0, Math.PI * 2);
    g.fill();
  }
}
function fill(g, img) {
  const w = img.width,
    h = img.height,
    s = Math.min(W / w, H / h);
  g.fillStyle = "#0b1a2a";
  g.fillRect(0, 0, W, H);
  g.drawImage(img, (W - w * s) / 2, (H - h * s) / 2, w * s, h * s);
}

// A software depth buffer keeps the same projection with and without WebGL.
// Draw only measured samples. A gap in the sensor stays empty when rotated.
export class PointView {
  constructor(rgb, cloud, change, onSelect) {
    this.rgb = rgb;
    this.cloud = cloud;
    this.changed = change;
    this.onSelect = onSelect;
    this.cam = document.createElement("canvas");
    this.cam.width = W;
    this.cam.height = H;
    this.sample = this.cam.getContext("2d", { willReadFrequently: true });
    this.left = rgb.getContext("2d");
    this.right = cloud.getContext("2d");
    this.zBuf = new Float32Array(W * H);
    this.idBuf = new Int32Array(W * H);
    this.canvas = this.right.createImageData(W, H);
    this.back = this.right.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4,
          t = clamp(1 - Math.hypot((x - 296) / 410, (y - 208) / 375), 0, 1);
        this.back.data.set([7 + 14 * t, 18 + 25 * t, 32 + 30 * t, 255], i);
      }
    this.clear();
  }
  clear() {
    this.bind?.abort();
    this.bind = new AbortController();
    this.mode = 0;
    this.overview = false;
    this.overlay = true;
    this.sampleIndex = -1;
    this.data = null;
    this.observation = null;
    this.points = null;
    this.home(false);
  }
  home(update = true) {
    this.pose = { yaw: -0.205, pitch: 0.12, x: 0, y: 0, dist: 1.12 };
    this.sampleIndex = -1;
    this.emptyHit = false;
    if (update) this.draw();
  }
  select(index) {
    if (!this.observation?.grid) return;
    if (!this.observation.grid[index]) this.home(false);
    this.sampleIndex = index;
    this.emptyHit = index < 0;
    this.pose.x = this.pose.y = 0;
    this.onSelect(index);
    this.draw();
  }
  zoom(factor) {
    this.pose.dist = clamp(this.pose.dist * factor, 0.64, 2.55);
    this.draw();
  }
  init(data) {
    this.clear();
    this.data = data;
    const signal = this.bind.signal;
    const pos = (e, canvas) => {
      const rect = canvas.getBoundingClientRect(),
        s = Math.min(rect.width / W, rect.height / H);
      return [
        (e.clientX - rect.left - rect.width / 2) / s + W / 2,
        (e.clientY - rect.top - rect.height / 2) / s + H / 2,
      ];
    };
    if (!data.shape[2]) return;
    const selectKey = (e) => {
      if (e.currentTarget === this.cloud && this.mode !== 2) return;
      if (!this.observation || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Home") {
        e.preventDefault();
        this.home();
        return;
      }
      if (!["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.select(moveCell(this.sampleIndex, e.key, data.shape[2], data.shape[3]));
    };
    this.rgb.addEventListener("keydown", selectKey, { signal });
    this.cloud.addEventListener("keydown", selectKey, { signal });
    const selection = (e, canvas) => {
      if (!this.observation || (this.overview && canvas === this.rgb)) return;
      const [x, y] = pos(e, canvas);
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const [, , w, h] = this.data.shape;
      this.select(canvas === this.cloud && this.mode !== 2
        ? this.idBuf[Math.floor(y) * W + Math.floor(x)]
        : cellAt(Math.floor(x), Math.floor(y), w, h));
    };
    let origin;
    this.cloud.addEventListener("pointermove", (e) => {
      if (origin && Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) >= 5) origin = null;
    }, { signal });
    this.cloud.addEventListener(
      "pointerdown",
      (e) => {
        if (e.isPrimary && e.button === 0)
          origin = [e.clientX, e.clientY, e.pointerId];
        else origin = null;
      },
      { signal },
    );
    this.cloud.addEventListener(
      "pointerup",
      (e) => {
        if (
          origin &&
          origin[2] === e.pointerId &&
          Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) < 5
        )
          selection(e, this.cloud);
        origin = null;
      },
      { signal },
    );
    this.rgb.addEventListener("click", (e) => selection(e, this.rgb), {
      signal,
    });
    bindOrbit(this.cloud, signal, {
      rotate: (x, y) => {
        if (this.mode === 2) return;
        this.pose.yaw += x * 0.008;
        this.pose.pitch = clamp(this.pose.pitch + y * 0.008, -1.26, 1.26);
        this.draw();
      },
      pan: (x, y) => {
        if (this.mode === 2) return;
        const scale = W / Math.max(1, this.cloud.clientWidth);
        this.pose.x = clamp(this.pose.x + x * scale, -290, 290);
        this.pose.y = clamp(this.pose.y + y * scale, -210, 210);
        this.draw();
      },
      zoom: (f) => {
        if (this.mode !== 2) this.zoom(f);
      },
      reset: () => this.home(),
    });
  }
  prepare(observation) {
    if (this.observation !== observation && (this.sampleIndex >= 0 || this.emptyHit)) this.home(false);
    this.observation = observation;
    if (observation.grid) {
      fill(this.sample, observation.rgb);
      const pixels = this.sample.getImageData(0, 0, W, H).data;
      const [, , w, h] = this.data.shape,
        [min, max] = this.data.zRange;
      const [fx, fy, cx, cy] = observation.row.intrinsic ||
        this.data.intrinsic || [535, 535, 320, 240];
      const n = observation.grid.length;
      const points =
        this.points?.length === n * 9 ? this.points : new Float32Array(n * 9);
      const pivot = this.data.pivot || 1420;
      for (let k = 0; k < n; k++) {
        const z = observation.grid[k];
        if (!z) continue;
        const col = k % w,
          row = Math.floor(k / w);
        // The USB excerpt samples pixels 1, 4, … of the source image.
        // A 213-column crop omits one column at the right edge.
        const step = this.data.pixelStride;
        const u = step ? (col + 0.5) * step : ((col + 0.5) * W) / w,
          v = step ? (row + 0.5) * step : ((row + 0.5) * H) / h;
        const id = 4 * (Math.floor(v) * W + Math.floor(u)),
          p = k * 9;
        points[p] = ((u - cx) * z) / (fx * pivot) - (W / 2 - cx) / fx;
        points[p + 1] = ((v - cy) * z) / (fy * pivot) - (H / 2 - cy) / fy;
        points[p + 2] = z / pivot - 1;
        const t = clamp((z - min) / (max - min), 0, 1);
        const edge = Math.min(
          1,
          (Math.abs((observation.grid[k + 1] || z) - z) / pivot) * 5,
        );
        const tint = 0.88 + 0.12 * (1 - edge);
        for (let c = 0; c < 3; c++)
          points[p + 3 + c] = Math.min(
            255,
            (pixels[id + c] * 1.04 + 17) * tint,
          );
        const a = Math.min(1, t * 2.8),
          b = Math.max(0, (t - 0.34) / 0.66);
        points[p + 6] = (255 - 200 * a + 41 * b) * tint;
        points[p + 7] = (205 + 21 * a - 130 * b) * tint;
        points[p + 8] = (108 + 102 * a + 40 * b) * tint;
        if (this.data.shade) {
          // Estimate a local surface direction only from adjacent valid
          // samples. Never interpolate across a hole or depth discontinuity.
          const raw=observation.grid;
          const neighbor=(i)=>raw[i] && Math.abs(raw[i]-z)<0.06*z ? raw[i] : z;
          const dzx=(neighbor(col+1<w?k+1:k)-neighbor(col?k-1:k))*fx*w/(2*W*z);
          const dzy=(neighbor(row+1<h?k+w:k)-neighbor(row?k-w:k))*fy*h/(2*H*z);
          const light=clamp((.4*dzx+.5*dzy+.76)/Math.hypot(dzx,dzy,1),0,1);
          const shade=(.55+.45*light) * (1-edge*.25);
          const value=clamp((z-min)/(max-min),0,1);
          const near=1-clamp(value/.36,0,1);
          const far=clamp((value-.36)/.64,0,1);
          const mid=1-near-far;
          points[p+6]=shade*(255*near+63*mid+95*far);
          points[p+7]=shade*(205*near+212*mid+125*far);
          points[p+8]=shade*(107*near+215*mid+255*far);
        }
      }
      this.points = points;
    }
    this.draw();
  }
  depth() {
    const { right: g, zBuf, idBuf, points: pts } = this;
    const raw = this.observation.grid,
      pic = this.canvas.data;
    const { yaw, pitch, x, y, dist } = this.pose;
    const [, , width, height] = this.data.shape;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      u = Math.cos(pitch),
      v = Math.sin(pitch);
    const intrinsics = this.observation.row.intrinsic || this.data.intrinsic;
    const fx = intrinsics?.[0] || 535,
      fy = intrinsics?.[1] || 535;
    const flat = this.mode === 2;
    pic.set(this.back.data);
    zBuf.fill(Infinity);
    idBuf.fill(-1);
    // Pivot on the measured cell. Its image projection stays centred even
    // when another surface rotates in front of it. Do not synthesize gaps.
    const anchor = raw[this.sampleIndex] ? this.sampleIndex * 9 : -1;
    const ax = anchor < 0 ? 0 : pts[anchor];
    const ay = anchor < 0 ? 0 : pts[anchor + 1];
    const az = anchor < 0 ? 0 : pts[anchor + 2];
    const cameraDistance = Math.max(0.14, dist * (1 + az));
    let selectedPoint;
    for (let k = 0; k < raw.length; k++) {
      if (!raw[k]) continue;
      const p = 9 * k;
      const dx = pts[p] - ax, dy = pts[p + 1] - ay, dz = pts[p + 2] - az;
      const rx = c * dx - s * dz, rz = s * dx + c * dz;
      const ry = u * dy - v * rz,
        depth = v * dy + u * rz + cameraDistance;
      if (!flat && depth < 0.13) continue;
      const sx = flat
        ? Math.floor((((k % width) + 0.5) * W) / width)
        : Math.round(W / 2 + x + (rx * fx) / depth);
      const sy = flat
        ? Math.floor(((Math.floor(k / width) + 0.5) * H) / height)
        : Math.round(H / 2 + y + (ry * fy) / depth);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      if (k === this.sampleIndex) selectedPoint = [sx, sy];
      const q = p + (this.mode === 1 ? 3 : 6);
      // A 140-column grid does not divide 640 evenly. Map each flat pixel
      // to exactly one cell, including at gaps and neighbouring edges.
      if (flat) {
        const col = k % width, row = Math.floor(k / width);
        const x1 = Math.ceil((col + 1) * W / width);
        const y1 = Math.ceil((row + 1) * H / height);
        for (let j = Math.ceil(row * H / height); j < y1; j++) {
          for (let i = Math.ceil(col * W / width); i < x1; i++) {
            const at = 4 * (j * W + i);
            pic[at] = pts[q];
            pic[at + 1] = pts[q + 1];
            pic[at + 2] = pts[q + 2];
          }
        }
        continue;
      }
      const size = clamp(
        Math.round(((W / width) * 0.72 * (pts[p + 2] + 1)) / depth),
        1,
        5,
      );
      for (let dy = -size; dy <= size; dy++) {
        if (sy + dy < 0 || sy + dy >= H) continue;
        const at = (sy + dy) * W + sx;
        for (let dx = -size; dx <= size; dx++) {
          if (sx + dx < 0 || sx + dx >= W) continue;
          if (dx * dx + dy * dy > size * size + 0.25 * size) continue;
          const j = at + dx;
          if (zBuf[j] < depth) continue;
          zBuf[j] = depth;
          idBuf[j] = k;
          pic[4 * j] = pts[q];
          pic[4 * j + 1] = pts[q + 1];
          pic[4 * j + 2] = pts[q + 2];
        }
      }
    }
    g.putImageData(this.canvas, 0, 0);
    this.occluded = false;
    if (selectedPoint) {
      const [px, py] = selectedPoint;
      this.occluded = !flat && zBuf[py * W + px] < cameraDistance - 0.005;
      g.save();
      if (this.occluded) g.setLineDash([7, 6]);
      marker(g, px, py, 19, this.occluded ? amber : cyan);
      g.restore();
    }
    if (this.sampleIndex >= 0 && !this.overview) {
      const k = this.sampleIndex;
      marker(
        this.left,
        (((k % width) + 0.5) * W) / width,
        ((Math.floor(k / width) + 0.5) * H) / height,
        19,
        raw[k] ? cyan : amber,
      );
    }
    const grad = g.createLinearGradient(18, 0, 174, 0);
    grad.addColorStop(0, "#ffd074");
    grad.addColorStop(0.34, "#37e2d2");
    grad.addColorStop(1, "#6060fa");
    if (this.mode !== 1) {
      g.fillStyle = grad;
      g.fillRect(16, 14, 158, 7);
    }
  }
  flow() {
    const g = this.right,
      row = this.observation.row;
    g.fillStyle = "#061122";
    g.fillRect(0, 0, W, H);
    g.globalAlpha = this.mode === 1 ? 0.79 : 0.36;
    fill(g, this.observation.rgb);
    g.globalAlpha = 1;
    this.data.windows.forEach((box, i) => {
      const color = i ? violet : cyan;
      if (!this.overview && this.overlay) edges(this.left, box, color);
      edges(g, box, color);
      vectors(g, row.tracks[i], color);
      const [x, y] = box;
      g.fillStyle = color;
      g.fillRect(x - 2, y - 33, 34, 33);
      g.font = "bold 23px system-ui";
      g.fillStyle = "#10243b";
      g.fillText(i ? "B" : "A", x + 6, y - 8);
    });
  }
  draw() {
    if (!this.observation) return;
    const { rgb, overview, grid } = this.observation;
    fill(this.left, this.overview && overview ? overview : rgb);
    const box = this.observation.row.focus || this.data.roi;
    if (!this.overview && box && this.overlay) edges(this.left, box, amber);
    if (grid) this.depth();
    else if (this.data.source === "Stow") fill(this.right, overview);
    else this.flow();
    this.changed();
  }
}

export function chart(
  canvas,
  lines,
  index,
  marks,
  colors,
  flags = [],
  marked = [],
) {
  const box = canvas.getBoundingClientRect(),
    ratio = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(box.width),
    h = Math.round(box.height);
  if (!w || !h) return;
  if (
    canvas.width !== Math.round(w * ratio) ||
    canvas.height !== Math.round(h * ratio)
  ) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const g = canvas.getContext("2d");
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.clearRect(0, 0, w, h);
  const sx = (n) => 5 + ((w - 10) * n) / (lines[0].length - 1);
  g.lineWidth = 1;
  g.strokeStyle = colors.grid;
  g.beginPath();
  for (let k = 0; k <= 6; k++) {
    g.moveTo(5 + ((w - 10) * k) / 6, 2);
    g.lineTo(5 + ((w - 10) * k) / 6, h - 3);
  }
  g.moveTo(5, h - 6);
  g.lineTo(w - 5, h - 6);
  g.stroke();
  for (const j of marks) {
    g.fillStyle = colors.c;
    g.globalAlpha = 0.15;
    g.fillRect(sx(j) - 2, 0, 4, h);
    g.globalAlpha = 1;
  }
  g.fillStyle = colors.c;
  for (let i = 0; i < flags.length; i++) {
    if (flags[i]) g.fillRect(sx(i), 0, Math.max(2, sx(1) - sx(0) + 0.4), 3);
  }
  g.fillStyle = colors.ink;
  for (let i = 0; i < marked.length; i++) {
    if (marked[i])
      g.fillRect(sx(i), h - 3, Math.max(1, sx(1) - sx(0) + 0.4), 3);
  }
  for (let c = 1; c >= 0; c--) {
    g.strokeStyle = colors[c];
    g.lineWidth = 1.8;
    g.lineJoin = "round";
    g.beginPath();
    let start = true;
    lines[c].forEach((d, n) => {
      if (d == null) {
        start = true;
        return;
      }
      const y = h - 6 - clamp(d, 0, 1) * (h - 12);
      if (start) g.moveTo(sx(n), y);
      else g.lineTo(sx(n), y);
      start = false;
    });
    g.stroke();
  }
  g.fillStyle = colors.ink;
  g.fillRect(sx(index) - 0.9, 1, 1.8, h - 2);
  for (let c = 0; c < 2; c++) {
    const val = lines[c][index];
    if (val == null) continue;
    const y = h - 6 - clamp(val, 0, 1) * (h - 12);
    g.fillStyle = colors[c];
    g.beginPath();
    g.arc(sx(index), y, 3.8, 0, Math.PI * 2);
    g.fill();
  }
}
