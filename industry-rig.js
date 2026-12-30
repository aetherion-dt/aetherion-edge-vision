import { buildCell } from "./industry-cell.js";
import * as T from "./three.module.min.js";
import { rays, updateGrid, transform } from "./industry-range.mjs";

const cap = (v, a, b) => Math.min(b, Math.max(a, v));
const colors = ["#ffbd55", "#2ce9e0"];
const toWorld = ([x, y, z]) => new T.Vector3(x, -y, -z);

function makeGrid(c, index) {
  const grid = rays(c);
  grid.positions = new Float32Array(grid.n * 3);
  grid.indices = new Uint16Array(grid.n);
  grid.triangles = new Uint16Array(grid.n * 6);
  grid.valid = new Uint16Array(grid.n);
  grid.index = index;
  return grid;
}

function gpu(canvas, atlas, grids, camera, record) {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const render = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene();
  const cell = record.linkage && buildCell(scene, record.linkage, record.take);
  render.shadowMap.enabled = !!cell;
  render.shadowMap.type = T.PCFShadowMap;
  const texture = new T.CanvasTexture(atlas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  const surface = new T.MeshBasicMaterial({
    map: texture,
    side: T.DoubleSide,
    toneMapped: false,
  });
  const dots = new T.ShaderMaterial({
    uniforms: { image: { value: texture }, radius: { value: 2 } },
    vertexShader: `varying vec2 coord; uniform float radius;
    void main(){
      coord=uv;
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(radius*980./max(10.,-p.z),1.2,12.);
    }`,
    fragmentShader: `uniform sampler2D image; varying vec2 coord;
    void main(){
      if(length(gl_PointCoord-0.5)>0.5) discard;
      gl_FragColor=texture2D(image,coord);
      #include <colorspace_fragment>
    }`,
  });
  for (const g of grids) {
    const a = new T.BufferGeometry(),
      b = new T.BufferGeometry();
    const vertex = new T.BufferAttribute(g.positions, 3).setUsage(
      T.DynamicDrawUsage,
    );
    const uv = new T.BufferAttribute(g.uv, 2);
    for (const shape of [a, b]) {
      shape.setAttribute("position", vertex);
      shape.setAttribute("uv", uv);
    }
    a.setIndex(
      new T.BufferAttribute(g.triangles, 1).setUsage(T.DynamicDrawUsage),
    );
    b.setIndex(
      new T.BufferAttribute(g.indices, 1).setUsage(T.DynamicDrawUsage),
    );
    g.mesh = new T.Mesh(a, surface);
    g.cloud = new T.Points(b, dots);
    g.mesh.frustumCulled = g.cloud.frustumCulled = false;
    scene.add(g.mesh, g.cloud);
  }
  return {
    cell,
    resize(w, h) {
      render.setSize(w, h, false);
    },
    update() {
      texture.needsUpdate = true;
      for (const g of grids) {
        if (!g.stats) continue;
        const a = g.mesh.geometry,
          b = g.cloud.geometry;
        a.setDrawRange(0, g.stats.count);
        b.setDrawRange(0, g.stats.points);
        a.attributes.position.needsUpdate =
          a.index.needsUpdate =
          b.index.needsUpdate =
            true;
      }
    },
    draw(mode, visible, ratio, width) {
      const cloud = mode === "points";
      if (cell) cell.root.visible = mode === "model";
      for (const g of grids) {
        g.mesh.visible = mode === "surface" && visible(g);
        g.cloud.visible = mode !== "model" && visible(g);
      }
      dots.uniforms.radius.value =
        ratio * Math.max(1.7, width / (cloud ? 253 : 226));
      render.render(scene, camera);
    },
    dispose() {
      for (const g of grids) {
        g.mesh.geometry.dispose();
        g.cloud.geometry.dispose();
      }
      cell?.dispose();
      dots.dispose();
      surface.dispose();
      texture.dispose();
      render.dispose();
      if (!gl.isContextLost()) render.forceContextLoss();
    },
  };
}

// The fallback uses the same projected samples and a pixel depth buffer.
function software(canvas, atlas, grids, camera) {
  const ctx = canvas.getContext("2d"),
    source = atlas.getContext("2d");
  let color, z, frame;
  const vp = new T.Matrix4();
  for (const g of grids) {
    g.pixels = new Int32Array(g.n);
    for (let i = 0; i < g.n; i++) {
      g.pixels[i] =
        Math.floor(960 * g.uv[2 * i]) +
        Math.floor((1 - g.uv[2 * i + 1]) * 1350) * 960;
    }
  }
  return {
    resize(w, h) {
      canvas.width = w;
      canvas.height = h;
      z = new Float32Array(w * h);
      frame = ctx.createImageData(w, h);
    },
    update() {
      color = new Uint32Array(source.getImageData(0, 0, 960, 1350).data.buffer);
    },
    draw(mode, visible, ratio, width) {
      const cloud = mode === "points";
      if (!frame || !color) return;
      const { width: w, height: h } = canvas;
      const out = new Uint32Array(frame.data.buffer);
      out.fill(0);
      z.fill(Infinity);
      const m = vp.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ).elements;
      for (const g of grids) {
        if (!visible(g)) continue;
        for (let k = 0; k < g.stats.points; k++) {
          const i = g.indices[k],
            p = g.positions,
            a = p[3 * i],
            b = p[3 * i + 1],
            c = p[3 * i + 2];
          const d = m[3] * a + m[7] * b + m[11] * c + m[15];
          if (d <= 5) continue;
          const x = Math.round(
            ((1 + (m[0] * a + m[4] * b + m[8] * c + m[12]) / d) * w) / 2,
          );
          const y = Math.round(
            ((1 - (m[1] * a + m[5] * b + m[9] * c + m[13]) / d) * h) / 2,
          );
          const size = cap(
            Math.round(
              ((((cloud ? 1.0 : 2.1) * ratio * width) / 580) * 960) / d,
            ),
            1,
            7,
          );
          for (
            let py = Math.max(0, y - size);
            py <= Math.min(h - 1, y + size);
            py++
          )
            for (
              let px = Math.max(0, x - size);
              px <= Math.min(w - 1, x + size);
              px++
            ) {
              const j = py * w + px;
              if (z[j] <= d) continue;
              z[j] = d;
              out[j] = color[g.pixels[i]];
            }
        }
      }
      ctx.putImageData(frame, 0, 0);
    },
    dispose() {},
  };
}

export function makeRig(canvas, overlay, atlas, record, rows, labels, onLost) {
  const grids = record.cameras.map(makeGrid);
  const ctx = overlay.getContext("2d");
  const camera = new T.PerspectiveCamera(36, 1, 8, 4000),
    target = new T.Vector3();
  const renderer =
    gpu(canvas, atlas, grids, camera, record) ||
    software(canvas, atlas, grids, camera);
  let yaw,
    pitch,
    distance,
    width = 1,
    height = 1,
    ratio = 1,
    mode = renderer.cell ? "model" : "surface",
    trail = true,
    whole = false;
  let note = null,
    condition = null,
    focus = null,
    t = 0,
    shown = -1,
    probe = null,
    destroyed = false;
  const visible = (g) => shown === t && g.stats?.points > 0;
  const touches = new Map();
  const abort = new AbortController();
  const listen = (kind, fn, opts = {}) =>
    canvas.addEventListener(kind, fn, { ...opts, signal: abort.signal });
  function preset(near = false) {
    yaw = near ? -0.26 : whole ? 0.56 : -0.35;
    pitch = near ? 0.24 : whole ? 0.24 : 0.48;
    distance = near ? 530 : whole ? 1910 : 1260;
    focus = near ? "tools" : null;
    if (whole) target.set(-10, 151, -260);
    else target.set(-50, 0, -429);
  }
  preset();
  function project(p) {
    const a = p.clone().project(camera);
    return [(a.x + 1) * 0.5 * width, (1 - a.y) * 0.5 * height, a.z];
  }
  function line(a, b, color, stroke = 1) {
    if (a[2] > 1 || b[2] > 1) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = stroke;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  // Keep the two jaw labels and the depth probe apart, even after orbiting.
  const occupied = [];
  function available(x, y, w, h) {
    return !occupied.some(
      ([u, v, a, b]) =>
        x + w + 3 > u && x < u + a + 3 && y + h + 3 > v && y < v + b + 3,
    );
  }
  function labelBox(x, y, w, sign) {
    const a = x + 17,
      b = x - w - 17;
    const spots = sign
      ? [
          [a, y + 12],
          [a, y - 35],
          [b, y + 12],
          [b, y - 35],
        ]
      : [
          [b, y - 35],
          [b, y + 12],
          [a, y - 35],
          [a, y + 12],
        ];
    for (const yy of [6, height - 65, height / 2 - 12]) {
      spots.push([a, yy], [b, yy], [width - w - 7, yy], [6, yy]);
    }
    for (const [x0, y0] of spots) {
      const l = cap(x0, 4, width - w - 4),
        t = cap(y0, 5, Math.max(6, height - 60));
      if (!available(l, t, w, 22)) continue;
      if (l < x + 8 && l + w > x - 8 && t < y + 8 && t + 22 > y - 8) continue;
      occupied.push([l, t, w, 22]);
      return [l, t];
    }
    return null;
  }
  function statusMark(hud) {
    if (!hud || height < 120) return;
    const { xyz, text, color } = hud;
    const [x, y, z] = project(toWorld(xyz));
    if (z < -1 || z > 1 || x < 0 || x >= width || y < 0 || y >= height) return;
    ctx.save();
    ctx.font = "650 " + (width < 430 ? 11 : 12) + "px system-ui,sans-serif";
    const w = ctx.measureText(text).width + 22;
    const right = width - w - 8;
    const sides = x < width / 2 ? [right, 8] : [8, right];
    const spot = sides.find(
      (l) =>
        available(l, 8, w, 23) && !(x > l - 10 && x < l + w + 10 && y < 45),
    );
    if (spot != null && right > 0) {
      const left = spot === 8;
      const to = left ? spot + w - 8 : spot + 8;
      ctx.globalAlpha = 0.83;
      ctx.setLineDash([3, 4]);
      line([to, 30, 0], [x, y, 0], color, 1.3);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#061521f5";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(spot, 8, w, 23, 6);
      else ctx.rect(spot, 8, w, 23);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(spot + 8, 19.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, spot + 15, 19.5);
    }
    ctx.restore();
  }

  function marker(p, color, text, sign) {
    const [x, y, z] = p;
    if (z < -1 || z > 1 || x < 0 || x > width || y < 0 || y > height) return;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, 2 * Math.PI);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#05151ec9";
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "650 " + (width < 430 ? 11 : 12) + "px system-ui,sans-serif";
    const w = ctx.measureText(text).width + 15;
    const spot = labelBox(x, y, w, sign);
    if (!spot) return;
    const [bx, by] = spot;
    line([x, y, 0], [cap(x, bx, bx + w), cap(y, by, by + 22), 0], color, 1.5);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, w, 22, 6);
    else ctx.rect(bx, by, w, 22);
    ctx.fillStyle = "#081922ed";
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + w / 2, by + 11);
  }
  function draw() {
    if (destroyed || width <= 1 || height <= 1) return;
    const r = rows[t];
    if (focus === "tools") {
      const p = r.xyz[0],
        q = r.xyz[1];
      // A timed crossfade keeps the focal point continuous at handoff.
      const handoff = record.take === "drop" || record.take === "bin";
      const mix = handoff
        ? cap(
            (r.row - (record.take === "drop" ? 904 : 550)) /
              (record.take === "drop" ? 135 : 133),
            0,
            1,
          )
        : 0;
      target.copy(toWorld(p)).lerp(toWorld(q), mix * mix * (3 - 2 * mix));
    }
    camera.position
      .set(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      )
      .multiplyScalar(distance)
      .add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    renderer.cell?.overview(whole);
    renderer.draw(mode, visible, ratio, width);
    ctx.clearRect(0, 0, width, height);
    occupied.length = 0;
    if (trail) {
      for (const k of [0, 1]) {
        let prev;
        for (let i = 0; i <= t; i++) {
          const a = project(toWorld(rows[i].xyz[k]));
          if (prev) {
            ctx.globalAlpha = 0.36 + (0.64 * i) / Math.max(1, t);
            line(prev, a, "#061727a6", 4.7);
            line(prev, a, colors[k], 2.4);
          }
          prev = a;
        }
        ctx.globalAlpha = 1;
        marker(prev, colors[k], labels(k, r.gap[k]), k);
      }
    }
    if (trail && mode === "model" && renderer.cell) {
      const color = {
        loss: "#ff8654",
        retry: "#ffbb56",
        lift: "#7ff4ce",
        carry: "#7ff4ce",
        above: "#7ff4ce",
        land: "#7ff4ce",
      }[condition];
      if (color) {
        const [x, y, z] = project(renderer.cell.cable.position);
        if (z < 1 && z > -1) {
          const rad = cap((52 * height) / distance, 11, 30);
          ctx.save();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = color;
          ctx.shadowColor = "#031016";
          ctx.shadowBlur = 2;
          // Open brackets identify the estimated bundle without painting over it.
          for (let i = 0; i < 4; i++) {
            const angle = (i * Math.PI) / 2;
            ctx.beginPath();
            ctx.arc(x, y, rad, angle + 0.23, angle + 1.34);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
    if (trail && !probe) statusMark(note);
    if (probe && probe.frame === t)
      marker(project(new T.Vector3(...probe.pos)), "#fff", probe.z + " mm", 1);
  }
  function zoom(factor) {
    distance = cap(distance * factor, 355, 2050);
    draw();
  }
  function rotate(x, y) {
    yaw -= x * 0.008;
    pitch = cap(pitch + y * 0.007, -0.64, 1.5);
    draw();
  }
  function pan(x, y) {
    focus = null;
    const k = (distance * 0.65) / height,
      axis = new T.Vector3();
    target.addScaledVector(
      axis.setFromMatrixColumn(camera.matrixWorld, 0),
      -k * x,
    );
    target.addScaledVector(
      axis.setFromMatrixColumn(camera.matrixWorld, 1),
      k * y,
    );
    target.clamp(
      new T.Vector3(-525, -295, -745),
      new T.Vector3(525, 285, -160),
    );
    draw();
  }
  listen("pointerdown", (e) => {
    if (e.button > 2) return;
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, [e.clientX, e.clientY]);
  });
  listen("pointermove", (e) => {
    const old = touches.get(e.pointerId);
    if (!old) return;
    const dist = () => {
      const [a, b] = touches.values();
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    const d = touches.size === 2 ? dist() : 0;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    const x = e.clientX - old[0],
      y = e.clientY - old[1];
    if (d > 0) {
      distance = cap((distance * d) / Math.max(1, dist()), 355, 2050);
      pan(x / 2, y / 2);
    } else if (touches.size === 1) {
      if (e.shiftKey || e.buttons === 2 || e.buttons === 4) pan(x, y);
      else rotate(x, y);
    }
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    listen(event, (e) => touches.delete(e.pointerId));
  listen("contextmenu", (e) => e.preventDefault());
  listen(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom(
        Math.exp(
          cap(e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0017), -0.35, 0.35),
        ),
      );
    },
    { passive: false },
  );
  listen("dblclick", () => {
    whole = false;
    preset();
    draw();
  });
  listen("keydown", (e) => {
    const x = { ArrowLeft: -15, ArrowRight: 15 }[e.key] || 0;
    const y = { ArrowUp: -14, ArrowDown: 14 }[e.key] || 0;
    if (x || y) e.shiftKey ? pan(x, y) : rotate(x, y);
    else if (e.key === "+" || e.key === "=") zoom(0.82);
    else if (e.key === "-") zoom(1 / 0.82);
    else if (e.key === "Home") {
      whole = false;
      preset();
      draw();
    } else return;
    e.preventDefault();
  });
  listen("webglcontextlost", (e) => {
    e.preventDefault();
    if (!destroyed) onLost();
  });
  function resize() {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    if (width < 1 || height < 1) return;
    ratio = Math.min(devicePixelRatio || 1, 1.8);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const w = Math.round(width * ratio),
      h = Math.round(height * ratio);
    renderer.resize(w, h);
    overlay.width = w;
    overlay.height = h;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    get mode() {
      return mode;
    },
    hasCell: !!renderer.cell,
    frame(index, data, state, annotation) {
      note = annotation;
      condition = state;
      if (index !== t) {
        probe = null;
        shown = -1;
      }
      t = index;
      renderer.cell?.update(index, rows[index]);
      let points = 0;
      if (data) {
        const row = rows[t];
        let at = t * record.stride;
        for (const g of grids) {
          g.stats = updateGrid(
            g,
            data.subarray(at, at + g.n),
            record.cameras[g.index].fixed || row.wrists[g.index - 2],
            g.index > 1 ? 13 : 32,
          );
          points += g.stats.points;
          at += g.n;
        }
        shown = t;
        renderer.update();
      }
      draw();
      return points;
    },
    sample(view, u, v) {
      if (u < 0 || v < 0) {
        probe = null;
        draw();
        return null;
      }
      if (shown !== t) return null;
      const g = grids[view];
      const j =
        cap(Math.floor(v * g.ny), 0, g.ny - 1) * g.nx +
        cap(Math.floor(u * g.nx), 0, g.nx - 1);
      const z = g.valid[j];
      probe = z
        ? {
            frame: t,
            z,
            pos: transform(
              g.xy.subarray(j * 2, j * 2 + 2),
              z,
              record.cameras[view].fixed || rows[t].wrists[view - 2],
            ),
          }
        : null;
      draw();
      return z || null;
    },
    action(key, enabled) {
      if (key === "zoomIn") zoom(0.82);
      if (key === "zoomOut") zoom(1 / 0.82);
      if (key === "home3d") {
        whole = false;
        preset();
      }
      if (key === "wide") {
        whole = true;
        mode = "model";
        preset();
      }
      if (key === "visual") {
        mode = enabled;
        if (whole) {
          whole = false;
          preset();
        }
      }
      if (key === "tight") {
        whole = false;
        preset(true);
      }

      if (key === "trail") trail = enabled;
      draw();
    },
    dispose() {
      destroyed = true;
      abort.abort();
      observer.disconnect();
      renderer.dispose();
    },
  };
}
