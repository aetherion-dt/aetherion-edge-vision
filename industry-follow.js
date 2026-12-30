// The clip provides image coordinates. Use a schematic horizontal plane
// for the tote and a vertical plane for the joint. Neither measures depth.
import * as T from "./three.module.min.js";
import {
  arm,
  belt,
  crate,
  box,
  disk,
  newgroup,
  label,
} from "./industry-scene.js";
const steel = 0x3c5969,
  orange = 0xf4ac2c,
  ocean = 0x027568,
  slate = 0x1d3346;
export function follow(canvas, overlay, scene, data) {
  const pick = scene === "pick",
    root = new T.Scene(),
    rig = newgroup(root),
    fixed = newgroup(root);
  root.background = new T.Color(0xd9e5ed);
  root.fog = new T.Fog(0xd9e5ed, 10, 18);
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 50);
  root.add(new T.HemisphereLight(0xf8ffff, 0xbcd6dc, 1.78));
  const sun = new T.DirectionalLight(0xfff4de, 2.5);
  sun.position.set(3, 9, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.021;
  root.add(sun);
  box(fixed, 0xbbced4, 0, -0.06, 0, 20, 0.117, 20);
  const grid = new T.GridHelper(18, 27, 0x7c98ae, 0x92abb7);
  fixed.add(grid);
  let tool, parcel, upper, fore, joint;
  if (pick) {
    belt(fixed, 1.1, 0, 5.85, 1.7, 0.65);
    const bin = newgroup(fixed, -1.44, 0.7, 0);
    box(bin, 0xfcce62, 0, 0, 0, 1.82, 0.102, 1.59);
    for (const i of [-1, 1]) {
      box(bin, orange, 0.9 * i, 0.18, 0, 0.06, 0.36, 1.65);
      box(bin, orange, 0, 0.18, 0.796 * i, 1.84, 0.36, 0.062);
    }
    for (const [x, z] of [
      [-0.52, -0.37],
      [0.11, -0.4],
      [0.43, 0.06],
    ])
      crate(bin, x, 0.052, z, "", 0.47, 0.2, 0.32, 0xdbbc8e);
    const tray = newgroup(fixed, 1, 0, 0);
    box(tray, 0x87969d, 0, 0.7, 0, 1.04, 0.08, 1.34);
    for (const i of [-1, 1])
      box(tray, steel, 0, 0.78, i * 0.64, 1.05, 0.134, 0.06);
    label(bin, "01", 0, 0.2, 0.831, 0.55);
    label(tray, "02", 0, 0.78, 0.682, 0.46);
    tool = arm(1.19, -1.24, rig);
    parcel = box(rig, 0xc42a43, 0, 1, 0, 0.42, 0.178, 0.42);
  } else {
    for (const z of [-1.48, 0.9]) belt(fixed, -0.12, z, 7.46, 1.03, 0.74, true);
    box(fixed, steel, 0.64, 0.161, 0, 1.5, 0.319, 1.27);
    disk(fixed, slate, 0.64, 0.41, 0, 0.56, 0.22);
    disk(fixed, orange, 0.64, 0.69, 0, 0.399, 0.39);
    for (let i = 0; i < 5; i++) {
      let x = -3.6 + i * 1.72;
      box(fixed, steel, x, 1.6, -2.3, 0.081, 3.2, 0.083);
      box(fixed, 0x96afbe, x, 1.6, -2.43, 1.68, 3.2, 0.075);
      for (const y of [1, 2, 3])
        box(fixed, orange, x, y, -2.25, 1.7, 0.035, 0.038);
    }
    for (let i = 0; i < 4; i++) {
      box(fixed, 0xc4ccd0, -2.42 + i * 1.47, 0.88, 0.9, 1.12, 0.23, 0.78);
      label(fixed, "0" + (i + 1), -2.42 + i * 1.47, 0.88, 1.3, 0.38);
    }
    upper = box(rig, orange, 0, 0, 0, 0.35, 1, 0.42);
    fore = box(rig, orange, 0, 0, 0, 0.24, 1, 0.29);
    joint = disk(rig, 0xc92b35, 0, 0, 0, 0.198, 0.45);
    joint.rotation.x = Math.PI / 2;
    const wrist = box(rig, slate, 0, 0, 0, 0.28, 0.42, 0.29);
    const bar = (mesh, a, b) => {
      mesh.position.copy(a).lerp(b, 0.5);
      mesh.scale.y = a.distanceTo(b);
      mesh.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        b.clone().sub(a).normalize(),
      );
    };
    tool = (x, y, z) => {
      let a = new T.Vector3(0.64, 0.85, 0),
        b = new T.Vector3(x, y, z),
        c = new T.Vector3(x - 1.065, y - 0.41, z + 0.24);
      bar(upper, a, b);
      bar(fore, b, c);
      joint.position.copy(b);
      wrist.position.copy(c).y -= 0.14;
    };
  }
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const pin = new T.Mesh(
    new T.TorusGeometry(0.26, 0.033, 10, 42),
    new T.MeshBasicMaterial({ color: 0x00efc8, depthTest: false }),
  );
  pin.renderOrder = 2;
  root.add(pin);
  const mat = new T.LineBasicMaterial({
    color: ocean,
    depthTest: false,
    transparent: true,
    opacity: 0.91,
  });
  const trail = new T.LineSegments(new T.BufferGeometry(), mat);
  trail.renderOrder = 1;
  root.add(trail);
  const line = new Float32Array(6 * data.frames.length);
  trail.geometry.setAttribute("position", new T.BufferAttribute(line, 3));
  trail.frustumCulled = false;
  const map = (i, refined) => {
    const [u, v] = refined || data.frames[i];
    if (u === null) return null;
    if (!pick) {
      const [dx, dy] = data.backgroundOffsets[i];
      return new T.Vector3(
        (u - dx - 413) * 0.025,
        1.75 - (v - dy - 202) * 0.025,
        0.1,
      );
    }
    // Vertical lift is illustrative. Horizontal coordinates use the source pixel.
    const x = (u - 421) * 0.00523;
    return new T.Vector3(
      x,
      0.87 +
        0.94 *
          Math.min(1, Math.max(0, (i - 21) / 22), Math.max(0, (108 - i) / 24)),
      (v - 280) * 0.006,
    );
  };
  let yaw = 0,
    pitch = 0,
    scale = 1,
    color,
    tag,
    hide = false,
    tracked;
  const reset = () => {
    yaw = pick ? 0.26 : 0.33;
    pitch = pick ? 0.68 : 0.35;
    scale = 1;
  };
  reset();
  const ctx = overlay.getContext("2d");
  overlay.width = pick ? 1280 : 854;
  overlay.height = pick ? 560 : 480;
  const mark = (x, y, r, c, text) => {
    ctx.save();
    ctx.strokeStyle = c;
    ctx.lineWidth = 4;
    ctx.shadowColor = "#142732";
    ctx.shadowBlur = 4;
    ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
    ctx.fillStyle = c;
    ctx.font = "bold " + (pick ? 27 : 19) + "px system-ui";
    const w = ctx.measureText(text).width + 22,
      h = pick ? 40 : 31;
    ctx.fillRect(x - r - 2, y - r - h, w, h);
    ctx.fillStyle = "#102531";
    ctx.shadowBlur = 0;
    ctx.fillText(text, x - r + 8, y - r - 9);
    ctx.restore();
  };
  function paint() {
    if (!color) return;
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const radius =
      (pick ? 7.85 : 6.7) * scale * Math.max(1, 1.53 / Math.max(0.5, aspect));
    const target = new T.Vector3(-0.12, pick ? 1.48 : 1.31, 0);
    camera.aspect = aspect || 1;
    camera.position
      .set(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      )
      .multiplyScalar(radius)
      .add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    pin.quaternion.copy(camera.quaternion);
    renderer.render(root, camera);
    const ctx3 = canvas.parentElement.querySelector(".pin");
    if (ctx3) {
      ctx3.hidden = !tracked || hide;
      if (tracked) {
        const q = tracked.clone().project(camera);
        ctx3.hidden = q.z > 1 || Math.abs(q.x) > 0.99 || Math.abs(q.y) > 0.98;
        ctx3.textContent = tag;
        ctx3.style.left = Math.max(19, Math.min(81, 50 + 50 * q.x)) + "%";
        ctx3.style.top = Math.max(11, Math.min(80, 50 - 50 * q.y - 17)) + "%";
        ctx3.style.background = color;
      }
    }
  }
  function draw(n, info) {
    color = info.color;
    tag = info.tag;
    hide = info.hide;
    const [u, v] = info.support || data.frames[n];
    const other = data.frames[n][3];
    const p = hide ? null : map(n, info.support);
    tracked = p;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    let count = 0;
    ctx.beginPath();
    for (let j = Math.max(1, n - data.fps); j <= n; j++) {
      const a = map(j - 1),
        b = j === n ? p : map(j);
      if (!a || !b) continue;
      a.toArray(line, count++ * 3);
      b.toArray(line, count++ * 3);
      ctx.moveTo(...data.frames[j - 1].slice(0, 2));
      ctx.lineTo(...data.frames[j].slice(0, 2));
    }
    ctx.lineWidth = pick ? 7 : 4;
    ctx.strokeStyle = color;
    ctx.stroke();
    trail.geometry.attributes.position.needsUpdate = true;
    trail.geometry.setDrawRange(0, count);
    trail.visible = !hide;
    pin.visible = !!p && !hide;
    rig.visible = !!p;
    if (p) {
      pin.position.copy(p);
      pin.material.color.set(color);
      if (pick) parcel.position.copy(p);
      tool(p.x, p.y + (pick ? 0.1 : 0), p.z);
      if (!hide) {
        mark(u, v, pick ? 47 : 17, color, tag);
        if (pick && other && Math.hypot(other[0] - u, other[1] - v) > 120)
          mark(other[0], other[1], 42, "#ffb466", info.other);
      }
    }
    if (hide) ctx.clearRect(0, 0, overlay.width, overlay.height);
    paint();
  }
  const resize = () => {
    const f = Math.min(1.8, devicePixelRatio || 1);
    renderer.setSize(
      Math.max(1, Math.round(canvas.clientWidth * f)),
      Math.max(1, Math.round(canvas.clientHeight * f)),
      false,
    );
    paint();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const pts = new Map();
  const zoom = (k) => {
    scale = Math.max(0.55, Math.min(1.6, scale / k));
    paint();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
  };
  canvas.onpointermove = (e) => {
    const old = pts.get(e.pointerId);
    if (!old) return;
    const distance = () => {
      const [[x, y], [a, b]] = [...pts.values()];
      return Math.hypot(x - a, y - b);
    };
    const d = pts.size === 2 ? distance() : 0;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (d > 0) zoom(distance() / d);
    else if (pts.size === 1) {
      yaw -= (e.clientX - old[0]) * 0.009;
      pitch = Math.min(
        1.46,
        Math.max(0.09, pitch + (e.clientY - old[1]) * 0.009),
      );
      paint();
    }
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => pts.delete(e.pointerId);
  canvas.onwheel = (e) => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.001));
  };
  canvas.onkeydown = (e) => {
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      yaw += e.key === "ArrowRight" ? -0.15 : e.key === "ArrowLeft" ? 0.15 : 0;
      pitch = Math.max(
        0.09,
        Math.min(
          1.46,
          pitch +
            (e.key === "ArrowUp" ? -0.1 : e.key === "ArrowDown" ? 0.1 : 0),
        ),
      );
      paint();
    }
  };
  return {
    draw,
    zoom,
    reset: () => {
      reset();
      paint();
    },
    dispose: () => {
      observer.disconnect();
      trail.geometry.dispose();
      pin.geometry.dispose();
      pin.material.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
