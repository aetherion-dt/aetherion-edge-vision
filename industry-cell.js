// Visual reconstruction only. The analysis runs independently on sensor rows.
// Metric joint centres come from the calibrated URDF. The housings, tray
// surfaces and cable curves are approximations, not scanned CAD geometry.
import * as T from "./three.module.min.js";

const V = (...v) => new T.Vector3(...v);
const Y = V(0, 1, 0);
const vec = ([x, y, z]) => V(x, -y, -z);
const ink = 0x142632,
  ceramic = 0xf3f8fb,
  slate = 0x516777,
  aqua = 0x1ccfbb,
  gold = 0xffae37;
const clamp = (t) => Math.max(0, Math.min(1, t));
const blend = (time, a, b) => {
  const t = clamp((time - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function group(parent) {
  const g = new T.Group();
  parent.add(g);
  return g;
}
function span(mesh, a, b) {
  const v = V().subVectors(b, a);
  mesh.position.lerpVectors(a, b, 0.5);
  mesh.scale.y = Math.max(0.001, v.length());
  mesh.quaternion.setFromUnitVectors(Y, v.normalize());
}
function rounded(w, h, d, r) {
  const a = w / 2 - r,
    b = h / 2 - r;
  const shape = new T.Shape();
  shape.moveTo(-a, -b);
  shape.lineTo(a, -b);
  shape.lineTo(a, b);
  shape.lineTo(-a, b);
  shape.closePath();
  const g = new T.ExtrudeGeometry(shape, {
    depth: d - 2 * r,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 3,
    curveSegments: 4,
  });
  g.center();
  return g;
}

export function buildCell(scene, recording, take) {
  const root = group(scene),
    cell = group(root),
    outside = group(root);
  const link = recording[take],
    path = link.anchors,
    marks = recording.marks;
  const isFirst = take === "lift" || take === "drop";
  const mats = new Map(),
    geos = new Map();
  function material(c) {
    if (c.isMaterial) return c;
    if (!mats.has(c))
      mats.set(
        c,
        new T.MeshStandardMaterial({
          color: c,
          metalness: 0.13,
          roughness: 0.5,
        }),
      );
    return mats.get(c);
  }
  function geo(key, create) {
    if (!geos.has(key)) geos.set(key, create());
    return geos.get(key);
  }
  function obj(parent, g, c, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(g, material(c));
    parent.add(m);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = !m.material.transparent;
    return m;
  }
  const block = (p, c, w, h, d, x = 0, y = 0, z = 0, r = 0) =>
    obj(
      p,
      geo([w, h, d, r].join("/"), () =>
        r ? rounded(w, h, d, r) : new T.BoxGeometry(w, h, d),
      ),
      c,
      x,
      y,
      z,
    );
  const rod = (p, c, r, top = r) =>
    obj(
      p,
      geo("c" + r + "/" + top, () => new T.CylinderGeometry(top, r, 1, 24)),
      c,
    );
  const ball = (p, c, r) =>
    obj(
      p,
      geo("b" + r, () => new T.SphereGeometry(r, 24, 14)),
      c,
    );
  function axle(p, color, r, start, end) {
    const m = rod(p, color, r);
    span(m, V(0, 0, start), V(0, 0, end));
    return m;
  }
  const glass = new T.MeshPhysicalMaterial({
    color: 0xb4e2ee,
    transparent: true,
    opacity: 0.21,
    roughness: 0.2,
    metalness: 0.05,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const light = new T.HemisphereLight(0xffffff, 0x9fc3e0, 1.85);
  const key = new T.DirectionalLight(0xfffbf0, 2.15);
  key.position.set(-490, 1200, 360);
  key.target.position.set(0, 0, -400);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -810,
    right: 810,
    top: 840,
    bottom: -780,
    near: 10,
    far: 2440,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 1.4;
  key.shadow.bias = -0.00045;
  const edge = new T.DirectionalLight(0x95d6ff, 1.1);
  edge.position.set(540, 860, -1160);
  root.add(light, key, key.target, edge);
  // Bench and fixture. The front is cut away for visibility.
  block(cell, 0x324857, 1060, 36, 575, -20, -318, -440, 9);
  block(cell, 0x708c9a, 1056, 8, 562, -20, -296, -440, 3);
  block(cell, 0x172f42, 994, 628, 23, -12, 12, -696, 7);
  const rails = new T.InstancedMesh(
    new T.BoxGeometry(34, 5, 8),
    material(0x375065),
    15 * 14,
  );
  let id = 0;
  for (let y = 0; y < 14; y++)
    for (let x = 0; x < 15; x++)
      rails.setMatrixAt(
        id++,
        new T.Matrix4().makeTranslation(x * 61 - 438, y * 40 - 243, -682),
      );
  cell.add(rails);
  const grid = new T.GridHelper(2200, 22, 0x6d8896, 0x496679);
  grid.material.transparent = true;
  grid.material.opacity = 0.28;
  grid.position.set(0, -345, -410);
  cell.add(grid);

  function bin(left) {
    const bounds = left
      ? [marks.leftBack.xyz[0], marks.leftInner.xyz[0]]
      : [marks.rightBack.xyz[0], 394];
    const w = bounds[1] - bounds[0],
      cx = (bounds[0] + bounds[1]) / 2;
    const front = left ? marks.leftRim.xyz[2] : marks.rightRim.xyz[2];
    const back = left ? marks.leftInner.xyz[2] : marks.rightBack.xyz[2];
    const d = front - back,
      z = (front + back) / 2,
      y = left ? -263 : -166;
    const top = left ? -81 : 7,
      face = left ? -103 : -89;
    const color = left ? gold : aqua,
      edgeColor = 0xabc7d5;
    const tray = group(cell);
    block(tray, 0x243b49, w - 42, y + 292, d - 22, cx, (y - 292) / 2, z);
    block(tray, 0xa9c1ce, w, 15, d, cx, y, z, 5);
    block(tray, 0x7394a4, w - 12, top - y, 8, cx, (y + top) / 2, back);
    block(tray, edgeColor, w, 9, 11, cx, top, back, 3);
    for (const sign of [-1, 1]) {
      const x = cx + sign * (w / 2 - 4);
      block(tray, glass, 6, face - y, d, x, (y + face) / 2, z);
      block(tray, edgeColor, 9, face - y, 9, x, (y + face) / 2, front, 2);
      block(tray, edgeColor, 9, top - y, 9, x, (y + top) / 2, back, 2);
      const tube = rod(tray, edgeColor, 4);
      span(tube, V(x, top, back), V(x, face, front));
    }
    block(tray, glass, w - 5, face - y, 7, cx, (y + face) / 2, front);
    block(tray, edgeColor, w, 8, 9, cx, face, front, 3);
    block(tray, color, w - 26, 7, 6, cx, y - 5, front + 5, 2);
    if (!left) {
      const x = marks.divider.xyz[0];
      block(
        tray,
        0x334856,
        11,
        top - y - 28,
        d - 9,
        x,
        (y + top) / 2 - 12,
        z,
        3,
      );
      block(tray, 0x40a995, 168, 6, 8, 77, y + 9, front + 5);
      block(tray, ink, 177, 6, 8, 294, y + 9, front + 5);
    }
  }
  bin(true);
  bin(false);
  // A compact clevis with two independently spaced pads.
  function manipulator(k) {
    const tint = k ? aqua : gold;
    const housing = group(cell),
      mount = group(outside);
    const links = [
      [0, 1, 43],
      [2, 3, 38],
      [3, 4, 42],
      [4, 5, 39],
      [6, 7, 34],
    ].map(([a, b, r]) => ({
      a,
      b,
      shaft: rod(a < 4 ? outside : cell, ceramic, r, r - 4),
    }));
    const hubs = [0, 1, 3, 4, 5, 7].map((p, i) => [
      p,
      ball(
        p < 4 ? outside : cell,
        i === 5 ? slate : ceramic,
        [45, 51, 45, 47, 44, 41][i],
      ),
    ]);
    const jointCaps = [2, 4, 6].map((p, i) => [
      p,
      rod(p < 4 ? outside : cell, 0x829aaa, 43 - i * 3),
    ]);
    block(mount, slate, 100, 122, 107, 0, 0, 0, 13);
    const ext = k ? 239.3 : 181;
    if (k) {
      axle(housing, slate, 37, 12, 55);
      axle(housing, 0x8ca1af, 39, 33, 45);
      axle(housing, ink, 38, 52, 67);
    }
    axle(housing, ink, 34, ext - 172, ext - 155);
    block(housing, ceramic, 74, 98, 81, 0, 0, ext - 123, 14);
    block(housing, slate, 63, 88, 11, 0, 0, ext - 82, 4);
    for (const sign of [-1, 1]) {
      block(housing, tint, 3.5, 56, 9, sign * 37, 0, ext - 112, 1);
    }
    block(housing, slate, 24, 72, 29, 51, 0, ext - 142, 5);
    for (const s of [-1, 1]) {
      const lens = rod(housing, ink, 8);
      span(lens, V(52, s * 22, ext - 129), V(52, s * 22, ext - 122));
    }
    const fingers = [-1, 1].map((sign) => {
      const pad = block(housing, ink, 24, 10, 57, 0, 0, ext - 15, 3);
      const liner = block(housing, 0x718d99, 22, 4, 30, 0, 0, ext - 1, 1);
      const rods = [-1, 1].map((x) => [x, rod(housing, 0x2a3a44, 6)]);
      return (gap) => {
        const offset = sign * (gap / 2 + 9);
        pad.position.y = offset;
        liner.position.y = sign * (gap / 2 + 2);
        for (const [x, shaft] of rods)
          span(
            shaft,
            V(x * 7, sign * 29, ext - 82),
            V(x * 7, offset, ext - 33),
          );
      };
    });
    return (pose, gap) => {
      const pts = [];
      for (let j = 0; j < 8; j++) pts.push(V(...pose.slice(j * 3, j * 3 + 3)));
      for (const { a, b, shaft } of links) span(shaft, pts[a], pts[b]);
      for (const [j, hub] of hubs) hub.position.copy(pts[j]);
      for (const [j, band] of jointCaps) {
        const axis = V()
          .subVectors(pts[j + 1], pts[j])
          .normalize();
        span(
          band,
          pts[j].clone().addScaledVector(axis, 24),
          pts[j].clone().addScaledVector(axis, 37),
        );
      }
      mount.position.copy(pts[0]);
      housing.position.copy(pts[7]);
      const a = pose.slice(24);
      housing.quaternion.setFromRotationMatrix(
        new T.Matrix4().set(
          ...a.slice(0, 3),
          0,
          ...a.slice(3, 6),
          0,
          ...a.slice(6),
          0,
          0,
          0,
          0,
          1,
        ),
      );
      fingers.forEach((move) => move(gap));
    };
  }
  const arms = [manipulator(0), manipulator(1)];
  // A reusable loop mesh, oriented by the two observed ends. The visible
  // cable length and profile are for context, not engineering measurements.
  function bundle(parent, color, highlight = false) {
    const cord = group(parent);
    const curve = geo("coil", () => {
      const pts = [
        [-0.5, 0, 0],
        [-0.46, 0.3, 0],
        [-0.27, 0.48, 0.02],
        [-0.09, 0.26, 0],
        [0.1, 0.29, 0],
        [0.34, 0.48, 0.02],
        [0.49, 0.28, 0],
        [0.5, 0, 0],
        [0.44, -0.36, 0],
        [0.24, -0.43, 0],
        [0.02, -0.25, 0],
        [-0.24, -0.42, -0.04],
        [-0.45, -0.32, 0],
      ];
      const path = new T.CatmullRomCurve3(
        pts.map(([x, y, z]) => V(x * 160, y * 44, z * 35)),
        true,
      );
      return new T.TubeGeometry(path, 64, 4.1, 8, true);
    });
    for (const off of [-1, 0, 1]) {
      const wire = obj(cord, curve, color, off * 1.5, 0, off * 6);
      wire.rotation.x = off * 0.17;
    }
    block(cord, highlight ? 0xf3af33 : 0x668090, 10, 34, 23, 0, 0, 0, 4);
    block(cord, ink, 22, 13, 22, -54, 9, 0, 3);
    block(cord, 0xb1b7b6, 9, 8, 12, -68, 9, 0);
    if (highlight) {
      const trace = geo(
        "trace",
        () => new T.TubeGeometry(curve.parameters.path, 64, 1.5, 5, true),
      );
      const band = obj(
        cord,
        trace,
        new T.MeshBasicMaterial({ color: 0xffc556 }),
      );
      band.position.z = 10;
    }
    return cord;
  }
  const cargo = group(cell);
  const piles = [
    [-286, -232, -436, 2.1, 0x0d8453],
    [-147, -227, -400, 0.48, ink],
    [-353, -219, -393, -1.08, ink],
    [-243, -219, -532, 0.2, ink],
    [-145, -201, -507, 0.91, 0x158751],
    [-331, -201, -462, 1.23, ink],
    [-201, -190, -430, 0.77, ink],
    [-122, -190, -528, 0.65, ink],
  ];
  if (!isFirst) piles.push([258, -136, -420, -0.76, ink]);
  for (const [x, y, z, angle, color] of piles) {
    const loop = bundle(cargo, color);
    loop.rotation.order = "YXZ";
    loop.rotation.x = Math.PI * 0.47;
    loop.rotation.y = angle;
    loop.position.set(x, y, z);
  }
  const cable = bundle(cell, 0x111a22, true);
  function mark(n) {
    return V(...path[n].xyz);
  }
  function mix(x, keys) {
    let i = 0;
    while (i + 1 < keys.length && x > keys[i + 1][0]) i++;
    const [a, first] = keys[i];
    if (i === keys.length - 1) return first.clone();
    const [b, second] = keys[i + 1];
    return first.clone().lerp(second, clamp((x - a) / (b - a)));
  }
  function drawCable(frame) {
    const t = frame.row,
      [left, right] = frame.xyz.map(vec);
    let a, b;
    if (isFirst && t < 980) {
      a = mix(t, [
        [462, V(-248, -164, -435)],
        [510, V(-236, -159, -408)],
        [551, V(-218, -190, -356)],
        [650, V(-211, -192, -352)],
        [684, left.clone().add(V(-47, -8, 5))],
      ]);
      // Use the measured tip for translations through a pick, and the
      // triangulated free-end direction for the other side of the loop.
      if (t >= 684) a = left.clone().add(V(-47, -11, 8));
      b = mix(t, [
        [510, mark(510)],
        [580, mark(580)],
        [650, V(-80, -190, -364)],
        [710, mark(710)],
        [760, mark(760)],
        [816, mark(816)],
        [866, mark(866)],
        [916, mark(916)],
        [970, mark(970)],
      ]);
      if (t >= 895) b.lerp(right, blend(t, 895, 932) * 0.88);
      if (t > 976) a.y -= 18 * (t - 976);
    } else if (isFirst) {
      const center = mix(
        t,
        [980, 982, 984, 988].map((n) => [n, mark(n)]),
      );
      const dir = mix(t, [
        [980, V(53, 38, -11)],
        [982, V(32, 63, -15)],
        [984, V(18, 60, -36)],
        [988, V(-60, 5, -34)],
      ]);
      a = center.clone().sub(dir);
      b = center.clone().add(dir);
    } else if (t < 622) {
      a = left.clone().add(V(-55, -8, 10));
      if (t < 365) a.lerp(V(-341, -181, -478), 1 - blend(t, 334, 365));
      b = mix(t, [
        [350, V(-193, -209, -509)],
        [440, mark(440)],
        [528, mark(528)],
        [590, mark(590)],
      ]);
      if (t > 570) b.lerp(right, blend(t, 570, 608) * 0.96);
    } else if (t < 818) {
      const far = mix(t, [
        [622, left.clone().add(V(-55, -8, 10))],
        [662, mark(662)],
        [734, mark(734)],
        [758, mark(758)],
        [778, mark(778)],
        [804, mark(804)],
        [816, mark(816)],
      ]);
      a = far;
      b = right.clone().add(V(15, 4, 0));
      if (t > 814) b.y -= 10 * (t - 814);
    } else {
      const center = mix(t, [
        [818, mark(818)],
        [820, mark(820)],
        [824, mark(824)],
      ]);
      const direction = mix(t, [
        [818, V(44, 48, 0)],
        [820, V(18, 69, -14)],
        [824, V(43, 12, -60)],
      ]);
      a = center.clone().sub(direction);
      b = center.clone().add(direction);
    }
    const dir = b.clone().sub(a);
    const cross = V().crossVectors(dir, Y);
    if (cross.lengthSq() < 0.01) cross.set(0, 0, 1);
    cross.normalize();
    dir.normalize();
    const up = cross.clone().cross(dir).normalize();
    cable.position.lerpVectors(a, b, 0.5);
    cable.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(dir, up, cross),
    );
    cable.rotateX(0.58);
    cable.scale.x = Math.max(0.6, Math.min(1.22, a.distanceTo(b) / 160));
  }
  return {
    root,
    cable,
    overview(active) {
      outside.visible = active;
    },
    update(t, frame) {
      const joints = link.poses[t];
      for (const k of [0, 1]) arms[k](joints[k], frame.gap[k]);
      drawCable(frame);
    },
    dispose() {
      const geometries = new Set(),
        materials = new Set();
      root.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        if (o.material) materials.add(o.material);
      });
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      key.shadow.dispose();
      rails.dispose();
    },
  };
}
