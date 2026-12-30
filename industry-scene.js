import * as T from "./three.module.min.js";
import { position, readGap } from "./industry-trace.mjs";
import { readPick } from "./industry-pick.mjs";
import { compareAisle } from "./industry-aisle.mjs";
const cl = (t) => Math.max(0, Math.min(1, t)),
  ease = (x) => cl(x) ** 2 * (3 - 2 * cl(x)),
  ramp = (v, a, b) => ease((v - a) / (b - a));
const blue = 0x284e75,
  paint = 0xdce6e8,
  hi = 0xff8d28,
  ink = 0x162b40,
  rubber = 0x263946,
  steel = 0x829ba8,
  teal = 0x008775,
  red = 0xe84622,
  cyan = 0x0bc8be,
  paper = 0xfff9e4,
  pack = 0xc88c4e,
  slate = 0x4a6573;
const cube = new T.BoxGeometry(1, 1, 1),
  round = new T.CylinderGeometry(1, 1, 1, 28),
  plane = new T.PlaneGeometry(1, 1),
  mats = new Map(),
  up = new T.Vector3(0, 1, 0);
function material(c) {
  if (c?.isMaterial) return c;
  if (!mats.has(c))
    mats.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.69,
        metalness: [steel, slate].includes(c) ? 0.36 : 0.02,
      }),
    );
  return mats.get(c);
}
let s,
  fixed,
  dyn,
  pulse,
  dim,
  camTarget,
  camOrigin,
  cam,
  pan = 0,
  tilt,
  scale = 1,
  angle,
  plan,
  homeDist,
  pt;
let lens,
  render,
  main,
  eye,
  view,
  selected,
  mode,
  at = 0,
  defaults,
  result,
  offset,
  uncertainty;
const marker = new T.MeshBasicMaterial({ color: 0xe51b82, fog: false });
const tmp = new T.Vector3();
function newgroup(p, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
function shape(p, geom, c, x, y, z, w, h, d) {
  let m = new T.Mesh(geom, material(c));
  p.add(m);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  return m;
}
function box(p, c, ...v) {
  return shape(p, cube, c, ...v);
}
function disk(p, c, x, y, z, r, h) {
  return shape(p, round, c, x, y, z, r, h, r);
}

function label(
  p,
  t,
  x,
  y,
  z,
  width,
  bg = "#203b4a",
  fg = "#fff",
  flat = false,
) {
  const key = t + bg + fg;
  if (!mats.has(key)) {
    let el = document.createElement("canvas");
    el.width = 512;
    el.height = 146;
    let ctx = el.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 146);
    ctx.font = "bold 86px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fg;
    ctx.fillText(t, 256, 78, 470);
    const tex = new T.CanvasTexture(el);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    mats.set(key, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }));
  }
  let ob = shape(
    p,
    plane,
    mats.get(key),
    x,
    y,
    z,
    width,
    (width * 146) / 512,
    1,
  );
  if (flat) ob.rotation.x = -Math.PI / 2;
  return ob;
}
function link(ob, v1, v2) {
  ob.position.copy(v1).lerp(v2, 0.5);
  tmp.subVectors(v2, v1);
  ob.scale.y = tmp.length();
  ob.quaternion.setFromUnitVectors(up, tmp.normalize());
}
function rod(p, a, b, c, r) {
  const ob = disk(p, c, 0, 0, 0, r, 1);
  link(ob, new T.Vector3(...a), new T.Vector3(...b));
  return ob;
}
function crate(p, x, y, z, id = "A-17", w = 1, h = 0.38, d = 0.84, c = pack) {
  let g = newgroup(p, x, y, z);
  box(g, c, 0, h * 0.5, 0, w, h, d);
  box(g, 0xe5b675, 0, h + 0.005, 0, w * 0.16, 0.011, d + 0.008);
  box(g, 0xe5b675, 0, h / 2, d / 2 + 0.005, w * 0.16, h, 0.012);
  label(
    g,
    id,
    -w * 0.207,
    h / 2,
    d / 2 + 0.015,
    Math.min(w * 0.37, h * 2),
    "#fdf4d9",
    "#263d54",
  );
  for (let i = 0; i < 8; i++)
    box(
      g,
      ink,
      w * (0.2 + i * 0.026),
      h / 2,
      d / 2 + 0.009,
      w * (i % 3 ? 0.011 : 0.019),
      h * 0.44,
      0.01,
    );
  box(g, 0xe4b479, -w * 0.225, h + 0.01, 0.08, w * 0.28, 0.012, d * 0.52);
  label(
    g,
    id,
    -w * 0.224,
    h + 0.018,
    0.08,
    w * 0.35,
    "#fff8de",
    "#132e46",
    true,
  );
  return g;
}
function belt(p, x, z, length = 8, width = 1.48, y = 0.86, rollers = false) {
  let g = newgroup(p, x, y, z);
  box(g, slate, 0, -0.126, 0, length, 0.173, width);
  box(g, rubber, 0, -0.032, 0, length, 0.06, width - 0.12);
  for (let a of [-1, 1]) {
    box(g, steel, 0, -0.068, (width / 2) * a, length, 0.19, 0.078);
    box(g, blue, 0, -0.138, (width / 2) * a, length, 0.089, 0.088);
    for (let j = -length / 2 + 0.28; j < length / 2; j += 1.44) {
      box(
        g,
        slate,
        j,
        -y * 0.56,
        a * (width * 0.5 - 0.14),
        0.089,
        y * 0.86,
        0.09,
      );
      box(g, ink, j, -y + 0.045, a * (width * 0.5 - 0.14), 0.224, 0.09, 0.2);
    }
  }
  for (
    let j = -length / 2 + 0.125;
    j < length / 2;
    j += rollers ? 0.175 : 0.41
  ) {
    if (rollers) {
      const b = disk(g, steel, j, -0.055, 0, 0.069, width - 0.086);
      b.rotation.x = Math.PI / 2;
    } else box(g, slate, j, 0.001, 0, 0.016, 0.008, width - 0.116);
  }
  return g;
}
function shelf(p, x, z, n, m = 3) {
  let g = newgroup(p, x, 0, z);
  for (let i = 0; i <= n; i++)
    for (let u of [-0.47, 0.47]) {
      const ax = (i - n * 0.5) * 1.84;
      box(g, blue, ax, 1.96, u, 0.076, 3.91, 0.078);
      box(g, hi, ax, 0.24, u, 0.128, 0.48, 0.125);
      if (u > 0)
        for (let k = 0; k < 3; k++)
          rod(
            g,
            [ax, 0.36 + k * 1.22, -0.42],
            [ax, 1.55 + k * 1.22, 0.44],
            steel,
            0.024,
          );
    }
  for (let j = 0; j < m; j++) {
    const y = 0.28 + j * 1.23;
    box(g, hi, 0, y, 0, n * 1.84, 0.1, 1.034);
    for (let i = 0; i < n; i++) {
      let a = (i - n * 0.5 + 0.5) * 1.84;
      if ((i * 7 + j + 1) % 5 === 0) continue;
      box(g, 0xb98a54, a, y + 0.1, 0, 1.46, 0.09, 0.94);
      for (let t of [-0.346, 0.346]) {
        let h = 0.5 + ((i * 3 + j * 5) % 4) * 0.077;
        box(
          g,
          (i + j) % 3 ? 0xcca470 : 0x73a3b2,
          a + t,
          y + 0.15 + h / 2,
          0,
          0.667,
          h,
          0.78,
        );
        box(g, paper, a + t - 0.09, y + 0.37, 0.402, 0.21, 0.125, 0.017);
      }
    }
  }
  return g;
}
function environment() {
  s = new T.Scene();
  s.background = new T.Color(0xc9d6df);
  s.fog = new T.FogExp2(0xdbebf3, 0.04);
  fixed = newgroup(s);
  dyn = newgroup(s);
  s.add(new T.HemisphereLight(0xfffffc, 0xadc0d4, 1.77));
  let sun = new T.DirectionalLight(0xfff9ef, 2.42);
  sun.position.set(3, 10, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -6,
    right: 6,
    top: 5,
    bottom: -5,
    near: 0.2,
    far: 22,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00014;
  sun.shadow.radius = 2.2;
  const ambient = new T.DirectionalLight(0xb9d6ff, 1.08);
  ambient.position.set(-3, 4, -4);
  s.add(sun, ambient);
  box(fixed, 0xb4c4ca, 0, -0.11, 0, 34, 0.21, 31);
  for (let j = -14; j <= 14; j += 1.5) {
    box(fixed, 0x9db1b9, 0, -0.002, j, 32, 0.005, 0.017);
    box(fixed, 0x9db1b9, j, -0.002, 0, 0.017, 0.005, 32);
  }
  for (let i of [-1, 1]) {
    box(fixed, 0x849fa9, 0, 0.003, i * 3.21, 23, 0.009, 1.28);
    for (let j of [-1, 1])
      box(fixed, paper, 0, 0.014, i * 3.21 + j * 0.59, 23, 0.01, 0.032);
    for (let x = -11; x <= 11; x += 1.5)
      for (let l of [-1, 1])
        box(
          fixed,
          0xc6dadb,
          x,
          0.016,
          i * 3.21 + l * 0.1,
          0.26,
          0.012,
          0.053,
        ).rotation.y = l * 0.88 * i;
  }
  for (let x = -14; x < 15; x += 3.5) {
    box(fixed, 0xaac0cc, x, 3.9, -9, 3.46, 7.8, 0.17);
    box(fixed, 0xeaf6ff, x, 5, -8.8, 3.25, 2.08, 0.14);
    box(fixed, slate, x - 1.72, 3.61, -8.5, 0.18, 7.27, 0.29);
  }
  shelf(fixed, 0, -5.33, 8);
  shelf(fixed, 9.5, -2, 2);
  shelf(fixed, -9, 1, 2);
  box(fixed, 0x9baeb7, 0, 0.01, 0, 7, 0.021, 3.74);
  for (let z of [-1.84, 1.84])
    box(fixed, 0xf5d471, 0, 0.025, z, 7, 0.014, 0.047);
  for (let i of [-1, 1]) {
    box(fixed, ink, i * 2.98, 0.052, 1.48, 0.67, 0.1, 0.41);
    label(
      fixed,
      i < 0 ? "IN" : "OUT",
      i * 2.98,
      0.106,
      1.48,
      0.53,
      "#142e42",
      "#ffffff",
      true,
    );
  }
  label(
    fixed,
    "ZONE 0" + { pick: 1, aisle: 2, stop: 3 }[selected],
    -2.7,
    0.033,
    -2.14,
    1.14,
    "#47677e",
    "#f1fbfc",
    true,
  );
}
function stacklight(x, z) {
  let y = 1.58;
  box(fixed, ink, x, 0.79, z, 0.08, y, 0.08);
  disk(fixed, ink, x, y, z, 0.09, 0.12);
  pulse = disk(dyn, cyan, x, y + 0.16, z, 0.084, 0.25);
  disk(fixed, ink, x, y + 0.305, z, 0.092, 0.06);
}
function arch(x, w, y, z = 0) {
  for (let i of [-1, 1]) {
    box(fixed, steel, x, y / 2, z + w * i, 0.122, y, 0.14);
    box(fixed, hi, x, 0.24, z + w * i, 0.169, 0.45, 0.19);
  }
  box(fixed, paint, x, y, z, 0.33, 0.172, w * 2 + 0.17);
  box(fixed, ink, x, y - 0.156, z, 0.239, 0.18, 0.252);
  disk(fixed, cyan, x, y - 0.256, z, 0.073, 0.04);
}
function arm(x, z, parent = dyn) {
  let g = newgroup(parent, x, 0, z);
  disk(g, ink, 0, 0.116, 0, 0.468, 0.23);
  disk(g, hi, 0, 0.542, 0, 0.31, 0.688);
  disk(g, ink, 0, 0.87, 0, 0.335, 0.077);
  let support = newgroup(g);
  const a = new T.Vector3(0, 1.04, 0),
    b = new T.Vector3(),
    c = new T.Vector3();
  let l1 = box(support, hi, 0, 0, 0, 0.32, 1, 0.35),
    l2 = box(support, hi, 0, 0, 0, 0.25, 1, 0.26);
  let joints = [0, 1, 2].map((i) => {
    let j = newgroup(support);
    let o = disk(
      j,
      ink,
      0,
      0,
      0,
      i === 2 ? 0.161 : 0.226,
      i === 2 ? 0.294 : 0.423,
    );
    o.rotation.z = Math.PI / 2;
    disk(
      j,
      steel,
      0,
      0,
      0,
      i === 2 ? 0.094 : 0.128,
      i === 2 ? 0.32 : 0.45,
    ).rotation.z = Math.PI / 2;
    return j;
  });
  let tip = newgroup(g);
  disk(tip, steel, 0, 0.23, 0, 0.091, 0.36);
  box(tip, ink, 0, 0.123, 0, 0.826, 0.088, 0.575);
  for (let i of [-1, 1])
    for (let h of [-1, 1]) {
      disk(tip, 0x354d59, i * 0.29, 0.055, h * 0.19, 0.065, 0.122);
      disk(tip, cyan, i * 0.29, 0.014, h * 0.19, 0.076, 0.023);
    }
  return (tx, ty, tz) => {
    const dx = tx - x,
      dz = tz - z;
    support.rotation.y = Math.atan2(dx, dz);
    let r = Math.hypot(dx, dz),
      dy = ty + 0.415 - 1.04;
    let L = Math.hypot(r, dy),
      q = Math.sqrt(Math.max(0, 1.81 ** 2 - (L / 2) ** 2));
    b.set(0, 1.04 + dy / 2 + (r / L) * q, r / 2 - (dy / L) * q);
    c.set(0, 1.04 + dy, r);
    link(l1, a, b);
    link(l2, b, c);
    [a, b, c].forEach((v, i) => joints[i].position.copy(v));
    tip.position.set(dx, ty, dz);
  };
}
function band(p, x, y, z, w, d) {
  const g = newgroup(p, x, y, z);
  for (let j of [-1, 1]) {
    box(g, cyan, (j * w) / 2, 0, 0, 0.021, 0.015, d);
    box(g, cyan, 0, 0, (j * d) / 2, w, 0.015, 0.019);
  }
  return g;
}
function groupMeshes() {
  const buckets = new Map();
  fixed.updateMatrixWorld();
  fixed.traverse((o) => {
    if (!o.isMesh) return;
    let k = o.geometry.uuid + "/" + o.material.uuid;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  });
  s.remove(fixed);
  for (let arr of buckets.values()) {
    let m = new T.InstancedMesh(arr[0].geometry, arr[0].material, arr.length);
    arr.forEach((o, i) => m.setMatrixAt(i, o.matrixWorld));
    s.add(m);
  }
}
function release() {
  if (s)
    s.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.isDirectionalLight) o.shadow?.dispose();
    });
}
const v = (x, y, z) => new T.Vector3(x, y, z);
function inspect(eye, target, span) {
  camTarget = v(...target);
  camOrigin = v(...eye);
  dim = span;
}
function build() {
  release();
  environment();
  homeDist = 8.12;
  pt = v(0, 1.52, 0);
  angle = 0.52;
  pan = 0;
  tilt = 0.43;
  scale = 1;
  let fault = mode !== "clear";
  if (selected === "pick") {
    belt(fixed, 0, 0, 8, 1.58);
    stacklight(-2.16, -0.9);
    let top = crate(dyn, 0, 0, 0, "B17", 1.165, 0.32, 1),
      second = crate(dyn, -0.92, 0.87, 0, "C08", 1.165, 0.32, 1, 0xb68150);
    for (const carton of [top, second])
      box(carton, marker, 0.01, 0.16, 0.528, 0.18, 0.078, 0.014);
    let a = arm(0.22, -1.62);
    crate(fixed, -2.65, 0.866, 0, "A12", 1.05, 0.5, 0.89);
    for (let i = 0; i < 3; i++)
      box(
        fixed,
        0xf4c355,
        1.77 + i * 0.18,
        0.015,
        1.25,
        0.08,
        0.03,
        0.76,
      ).rotation.y = -0.4;
    let bin = newgroup(fixed, 1.85, 0.92, 0);
    for (let j of [-1, 1]) {
      box(bin, blue, 0, 0, j * 0.635, 1.62, 0.2, 0.09);
      box(bin, blue, j * 0.785, 0, 0, 0.09, 0.2, 1.34);
    }
    label(bin, "QC", 0, 0.014, 0.683, 0.55);
    let mark = band(dyn, -0.92, 0.878, 0, 1.29, 1.16);
    plan = (t) => {
      const lift = ramp(t, 2.8, 5.4),
        travel = ramp(t, 7.1, 9.5),
        land = ramp(t, 9.45, 11.1),
        x = -0.92 + 2.77 * travel;
      let y = 1.19 + lift * 1.05 - land * (fault ? 0.98 : 1.3);
      top.position.set(x, y, 0);
      second.position.set(fault ? x : -0.92, fault ? y - 0.32 : 0.87, 0);
      mark.position.x = x;
      a(
        x,
        y + 0.33 + (1 - ramp(t, 0, 2.7)) * 0.86 + 0.62 * ramp(t, 11.2, 12),
        0,
      );
      if (view === 1) inspect([x, 6, 0], [x, 0, 0], 2.7);
      else inspect([x, y, 6], [x, y, 0], 2.12);
    };
  } else if (selected === "stop") {
    belt(fixed, 0, 0, 9.6, 1.25, 0.9, true);
    belt(fixed, 0, -1.68, 9.6, 1.25, 0.9, true);
    arch(2.88, 0.82, 1.96);
    stacklight(2.11, 1.08);
    for (let x of [-2.24, 0, 2.24])
      label(
        fixed,
        "0" + (Math.round(x / 2.24) + 2),
        x,
        0.057,
        1.312,
        0.607,
        "#355564",
        "#fff",
        true,
      );
    let flap = box(dyn, hi, 1.1, 1.15, 0, 0.128, 0.438, 1.14);
    const boxes = Array.from({ length: 8 }, (_, i) =>
      crate(
        dyn,
        0,
        0.929,
        0,
        "K" + (21 + i),
        0.77,
        0.55,
        0.8,
        i === 0 ? 0x449e9f : pack,
      ),
    );
    for (let j = 0; j < 4; j++)
      crate(
        fixed,
        -3.44 + 1.53 * j,
        0.923,
        -1.68,
        "P0" + j,
        0.76,
        0.35,
        0.72,
        0x668db9,
      );
    plan = (t) => {
      flap.position.y = 1.152 - (fault ? 0 : 0.61 * ramp(t, 1.2, 1.6));
      boxes.forEach((b, i) => {
        const k = position(t, i, fault);
        b.position.x = k;
        b.visible = k > -4.21 && k < 4.3;
      });
      if (view === 1) inspect([-2, 5, 1.6], [-2, 0.94, 0], 4.95);
      else inspect([0.92, 5, 0], [0.92, 0, 0], 3.78);
    };
    pt.y = 0.94;
    homeDist = 8.14;
    tilt = 0.63;
    angle = 0.31;
  } else {
    const shift = offset / 100;
    const cart = newgroup(dyn);
    box(cart, ink, 0, 0.207, 0, 1.33, 0.31, 1.14);
    box(cart, hi, 0, 0.393, 0, 1.42, 0.168, 1.2);
    box(cart, paint, 0, 0.524, 0, 1.33, 0.134, 1.13);
    label(cart, "AMR 03", 0, 0.399, 0.609, 0.53);
    for (let i of [-1, 1]) {
      disk(cart, ink, 0.54, 0.61, 0.442 * i, 0.107, 0.14);
      disk(cart, cyan, 0.54, 0.674, 0.442 * i, 0.087, 0.05);
      for (let j of [-1, 1])
        disk(cart, rubber, i * 0.43, 0.16, j * 0.536, 0.15, 0.127).rotation.z =
          Math.PI / 2;
    }
    crate(cart, -0.084, 0.601, 0, "T08", 0.86, 0.48, 0.78, 0x5d829a);
    for (let i of [-1, 1]) {
      let z = i < 0 ? -1.5 + shift : 1.5,
        stand = newgroup(fixed, 0, 0, z);
      box(stand, marker, 0, 2.08, -i * 0.5, 1.82, 0.025, 0.04);
      for (let x of [-1.04, 1.04])
        for (let k of [-1, 1])
          box(stand, blue, x, 1.008, k * 0.455, 0.088, 2, 0.09);
      for (let j = 0; j < 2; j++) {
        let y = 0.34 + j * 0.85;
        box(stand, i < 0 ? hi : steel, 0, y, 0, 2.17, 0.097, 1);
        for (let k = 0; k < 3; k++) {
          let x = (k - 1) * 0.668;
          box(stand, 0x307075, x, y + 0.29, 0, 0.613, 0.47, 0.82);
          box(stand, paper, x, y + 0.34, 0.412, 0.206, 0.1, 0.013);
        }
      }
    }
    for (let x of [-1.09, 1.09])
      for (let z of [-2, -1]) box(fixed, cyan, x, 1.02, z, 0.026, 2.04, 0.026);
    for (let y of [0.048, 2.04]) {
      for (let x of [-1.09, 1.09])
        box(fixed, cyan, x, y, -1.5, 0.026, 0.027, 1);
      for (let z of [-1, -2]) box(fixed, cyan, 0, y, z, 2.199, 0.029, 0.03);
    }
    for (let n = -12; n <= 12; n++)
      box(
        fixed,
        teal,
        n * 0.32,
        0.044,
        (shift / 2) * cl((3.45 - Math.abs(0.32 * n)) / 1.51),
        0.21,
        0.021,
        0.061,
      );
    stacklight(1.35, -1.72);
    plan = (t) => {
      const x =
        -3.75 +
        1.65 * ramp(t, 0, 5) +
        (result?.state === "fits" ? 5.85 * ramp(t, 6, 12) : 0);
      cart.position.set(x, 0, (shift / 2) * cl((3.45 - Math.abs(x)) / 1.51));
      inspect([0, 7, 0], [0, 0, 0], 8);
    };
    homeDist = 8.8;
    pt.y = 0.77;
    tilt = 0.86;
    angle = -0.33;
  }
  defaults = { angle, tilt };
  groupMeshes();
  s.traverse((o) => {
    if (o.isMesh && o.material.isMeshStandardMaterial) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
}
// One WebGL context, two canvases. Capture the unannotated orthographic
// inspection view separately from the freely orbiting perspective camera.
function display(c, camera) {
  render.setViewport(0, 0, c.width, c.height);
  render.setScissor(0, 0, c.width, c.height);
  render.setScissorTest(true);
  render.render(s, camera);
  c.getContext("2d").drawImage(
    render.domElement,
    0,
    render.domElement.height - c.height,
    c.width,
    c.height,
    0,
    0,
    c.width,
    c.height,
  );
}
function scope() {
  lens.far = selected === "pick" ? 6.78 : 48;
  lens.position.copy(camOrigin);
  lens.up.set(0, camOrigin.z === 0 ? 0 : 1, camOrigin.z === 0 ? -1 : 0);
  lens.lookAt(camTarget);
  lens.right = dim / 2;
  lens.left = -lens.right;
  lens.top = (lens.right * eye.height) / eye.width;
  lens.bottom = -lens.top;
  lens.updateProjectionMatrix();
  display(eye, lens);
}
function frame() {
  scope();
  return eye.getContext("2d").getImageData(0, 0, eye.width, eye.height);
}
function survey() {
  const gap = mode === "offline" ? null : readGap(frame());
  const assessment = compareAisle({
    plannedCm: 200,
    observedCm: gap?.cm,
    bodyCm: 120,
    marginCm: 10,
    uncertaintyCm: uncertainty,
  });
  return { ...assessment, gap };
}
function overlay() {
  const ctx = eye.getContext("2d");
  ctx.save();
  ctx.strokeStyle = "white";
  ctx.lineWidth = 3;
  ctx.shadowColor = "#111f31";
  ctx.shadowBlur = 3;
  if (selected === "pick" && view === 0 && Math.abs(at - 6) < 0.001) {
    for (const m of result.marks)
      ctx.strokeRect(m.x - 5, m.y - 5, m.w + 10, m.h + 10);
  }
  if (selected === "aisle" && result.gap) {
    const { a, b, cm } = result.gap;
    ctx.strokeStyle = "#172b41";
    ctx.lineWidth = 5;
    ctx.shadowColor = "#fff";
    ctx.beginPath();
    ctx.moveTo(400, a);
    ctx.lineTo(400, b);
    for (const y of [a, b]) {
      ctx.moveTo(376, y);
      ctx.lineTo(424, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#162a40";
    ctx.fillRect(328, (a + b) / 2 - 23, 144, 46);
    ctx.font = "bold 31px system-ui";
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.fillText(cm + " cm", 400, (a + b) / 2 + 11);
  }
  ctx.restore();
}
function paintScene() {
  if (!plan) return;
  plan(at);
  render.shadowMap.needsUpdate = true;
  const a = main.width / main.height,
    dx = angle + pan,
    r = homeDist * scale * Math.max(1, 1.42 / a);
  cam.aspect = a;
  cam.position.set(
    pt.x + r * Math.cos(tilt) * Math.sin(dx),
    pt.y + r * Math.sin(tilt),
    pt.z + r * Math.cos(tilt) * Math.cos(dx),
  );
  cam.lookAt(pt);
  cam.updateProjectionMatrix();
  display(main, cam);
  if (mode === "offline" && selected !== "stop") {
    const ctx = eye.getContext("2d");
    ctx.fillStyle = "#19303d";
    ctx.fillRect(0, 0, eye.width, eye.height);
  } else {
    scope();
    overlay();
  }
}
function resize() {
  const rect = main.getBoundingClientRect(),
    ratio = Math.min(window.devicePixelRatio || 1, 1.7);
  main.width = Math.max(1, Math.round(rect.width * ratio));
  main.height = Math.max(1, Math.round(rect.height * ratio));
  render.setSize(Math.max(main.width, 800), Math.max(main.height, 450), false);
  paintScene();
}
export function configure(scene, variant, shift, error, keep) {
  const saved = { angle, pan, tilt, scale };
  selected = scene;
  mode = variant;
  view = 0;
  offset = shift;
  uncertainty = error;
  result = null;
  eye.width = scene === "aisle" ? 800 : 480;
  eye.height = scene === "aisle" ? 450 : 288;
  build();
  if (keep && saved.angle != null) ({ angle, pan, tilt, scale } = saved);
  plan(6);
  render.shadowMap.needsUpdate = true;
  if (selected === "pick")
    result = readPick(mode === "offline" ? null : frame());
  if (selected === "aisle") result = survey();
  return result;
}
export function draw(time, camera, state) {
  at = time;
  view = camera;
  pulse.material = material(
    state === "ok"
      ? cyan
      : state === "alert"
        ? red
        : state === "wait"
          ? hi
          : steel,
  );
  paintScene();
}
export function init(canvas, inspection, reset, plus, minus, onLost) {
  main = canvas;
  eye = inspection;
  render = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFSoftShadowMap;
  render.shadowMap.autoUpdate = false;
  render.domElement.addEventListener("webglcontextlost", onLost);
  cam = new T.PerspectiveCamera(37, 1, 0.05, 75);
  lens = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 48);
  reset.onclick = () => {
    if (!defaults) return;
    tilt = defaults.tilt;
    pan = 0;
    scale = 1;
    paintScene();
  };
  function zoomBy(x) {
    scale = Math.max(0.5, Math.min(1.45, scale * x));
    paintScene();
  }
  plus.onclick = () => zoomBy(0.85);
  minus.onclick = () => zoomBy(1 / 0.85);
  const orbit = (x, y) => {
    pan -= x * 0.009;
    tilt = Math.max(0.14, Math.min(1.43, tilt + y * 0.008));
    paintScene();
  };
  const pointers = new Map();
  main.onpointerdown = (e) => {
    if (e.button === 0) {
      main.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
    }
  };
  main.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const distance = () => {
      const [[x, y], [a, b]] = [...pointers.values()];
      return Math.hypot(x - a, y - b);
    };
    const d = pointers.size === 2 ? distance() : 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 1) orbit(e.clientX - prev[0], e.clientY - prev[1]);
    else if (d > 0 && distance() > 0) zoomBy(d / distance());
  };
  main.onlostpointercapture =
    main.onpointerup =
    main.onpointercancel =
      (e) => pointers.delete(e.pointerId);
  main.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      zoomBy(Math.exp(Math.max(-0.25, Math.min(0.25, e.deltaY * 0.0015))));
    },
    { passive: false },
  );
  main.onkeydown = (e) => {
    const p = {
      ArrowLeft: [-16, 0],
      ArrowRight: [16, 0],
      ArrowUp: [0, -16],
      ArrowDown: [0, 16],
    }[e.key];
    if (p) {
      e.preventDefault();
      orbit(...p);
    }
  };
  resize();
  new ResizeObserver(resize).observe(main);
}

export { arm, belt, crate, box, disk, newgroup, label };
