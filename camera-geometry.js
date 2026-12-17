// One RGBA observation from the user. No frame, graph or identifier is cached.
((root, build) => {
  const api = build();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CameraGeometry = api;
})(globalThis, () => {
  "use strict";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const torso = [5, 6, 11, 12];
  const shifts = [
    [0, 0],
    [4, 0],
    [-4, 0],
    [0, 4],
    [0, -4],
  ];
  function check(test) {
    if (!test) throw Error("Unexpected input shape");
  }
  function extent(w, h) {
    check(
      [w, h].every((n) => Number.isInteger(n) && n > 0 && n <= 1920) &&
        w * h <= 1920 * 1080,
    );
  }
  function region(w, h, zoom = 1, cx = 0.5, cy = 0.5) {
    extent(w, h);
    check([1, 2, 3].includes(zoom) && [cx, cy].every(Number.isFinite));
    const width = Math.max(1, Math.round(w / zoom)),
      height = Math.max(1, Math.round(h / zoom));
    return [
      clamp(Math.round(cx * w - width / 2), 0, w - width),
      clamp(Math.round(cy * h - height / 2), 0, h - height),
      width,
      height,
    ];
  }
  function grid(w, h, kind) {
    const full = region(w, h);
    if (kind === "full") return [full];
    check(["two", "grid"].includes(kind));
    const six = kind === "grid";
    const width = six
      ? Math.ceil((w * 3) / 8)
      : Math.min(w, Math.max(h, Math.ceil(w * 0.5625)));
    const height = six
      ? Math.ceil((h * 2) / 3)
      : Math.min(h, Math.max(w, Math.ceil(h * 0.5625)));
    const last = w - width,
      base = h - height;
    const candidates = six
      ? [0, Math.floor(last / 2), last].flatMap((x) => [
          [x, 0],
          [x, base],
        ])
      : [
          [0, 0],
          [last, base],
        ];
    const views = [full];
    for (const [x, y] of candidates) {
      if (
        !views.some(
          (v) => v[0] === x && v[1] === y && v[2] === width && v[3] === height,
        )
      )
        views.push([x, y, width, height]);
    }
    return views;
  }
  function fit(view, side = 640, square = false) {
    const [left, top, w, h] = view;
    const scale = side / Math.max(w, h);
    const width = square ? side : Math.max(1, Math.round(w * scale));
    const height = square ? side : Math.max(1, Math.round(h * scale));
    return {
      left,
      top,
      w,
      h,
      side,
      scale,
      width,
      height,
      x: Math.floor((side - width) / 2),
      y: Math.floor((side - height) / 2),
    };
  }
  // An image translation is undone on the way back to camera coordinates.
  // Clamp the interpolation taps to the view first, then pad missing source
  // pixels. This also works when the selected area touches an image edge.
  function taps(n, size, offset, limit, stride) {
    const a = new Int32Array(n),
      b = new Int32Array(n),
      p = new Float64Array(n);
    const address = (q) => (q < 0 || q >= limit ? -1 : q * stride);
    for (let i = 0; i < n; i++) {
      const z = clamp(((i + 0.5) * size) / n - 0.5, 0, size - 1);
      const j = Math.floor(z);
      a[i] = address(j + offset);
      b[i] = address(Math.min(size - 1, j + 1) + offset);
      p[i] = z - j;
    }
    return { a, b, p };
  }
  function rgb(image, view, shift = [0, 0], side = 640, square = false) {
    const { w, h, pixels } = image;
    extent(w, h);
    check(
      pixels &&
        pixels.BYTES_PER_ELEMENT === 1 &&
        pixels.length === 4 * w * h &&
        [320, 384, 640].includes(side),
    );
    check(
      Array.isArray(view) && view.length === 4 && view.every(Number.isInteger),
    );
    const g = fit(view, side, square);
    check(
      g.left >= 0 &&
        g.top >= 0 &&
        g.w > 0 &&
        g.h > 0 &&
        g.left + g.w <= w &&
        g.top + g.h <= h,
    );
    check(
      shift.length === 2 &&
        shift.every((q) => Number.isInteger(q) && Math.abs(q) <= 4),
    );
    g.left -= shift[0];
    g.top -= shift[1];
    const X = taps(g.width, g.w, g.left, w, 4),
      Y = taps(g.height, g.h, g.top, h, w * 4);
    const size = side * side,
      input = new Float32Array(size * 3);
    input.fill(114 / 255);
    for (let y = 0; y < g.height; y++) {
      const row = (g.y + y) * side + g.x,
        ay = Y.a[y],
        by = Y.b[y],
        fy = Y.p[y];
      for (let x = 0; x < g.width; x++) {
        const ax = X.a[x],
          bx = X.b[x],
          fx = X.p[x];
        for (let k = 0; k < 3; k++) {
          const tl = ay < 0 || ax < 0 ? 114 : pixels[ay + ax + k],
            tr = ay < 0 || bx < 0 ? 114 : pixels[ay + bx + k];
          const bl = by < 0 || ax < 0 ? 114 : pixels[by + ax + k],
            br = by < 0 || bx < 0 ? 114 : pixels[by + bx + k];
          const a = tl + (tr - tl) * fx,
            b = bl + (br - bl) * fx;
          input[row + x + k * size] = Math.round(a + (b - a) * fy) / 255;
        }
      }
    }
    return { g, input };
  }
  function intersects(a, b) {
    const w = Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x));
    const h = Math.max(0, Math.min(a.d, b.d) - Math.max(a.y, b.y));
    const intersection = w * h;
    return (
      intersection /
      ((a.r - a.x) * (a.d - a.y) + (b.r - b.x) * (b.d - b.y) - intersection ||
        1)
    );
  }
  function finite(a) {
    return (
      [a.x, a.y, a.r, a.d, a.p].every(Number.isFinite) && a.r > a.x && a.d > a.y
    );
  }
  function visible(a) {
    return (
      !!a.points &&
      torso.every(
        (i) =>
          a.points[i]?.length === 3 &&
          a.points[i].every(Number.isFinite) &&
          a.points[i][2] >= 0.3,
      )
    );
  }
  function inArea(a, area) {
    const x = (a.x + a.r) / 2,
      y = (a.y + a.d) / 2;
    return (
      finite(a) && x >= area[0] && x < area[2] && y >= area[1] && y < area[3]
    );
  }
  // Assign each endpoint once. A matched box whose joints moved too far
  // does not get a second chance to pair with another person.
  function agree(base, test) {
    const options = [];
    for (const [i, a] of base.entries())
      for (const [j, b] of test.entries()) {
        const iou = intersects(a, b);
        if (iou >= 0.5) options.push({ i, j, iou });
      }
    options.sort((a, b) => b.iou - a.iou || a.i - b.i || a.j - b.j);
    const taken = new Set(),
      seen = new Set(),
      hit = new Set();
    for (const { i, j } of options) {
      if (seen.has(i) || taken.has(j)) continue;
      seen.add(i);
      taken.add(j);
      const a = base[i],
        b = test[j],
        scale = Math.max(a.r - a.x, a.d - a.y);
      const mse =
        torso.reduce(
          (s, k) =>
            s +
            (a.points[k][0] - b.points[k][0]) ** 2 +
            (a.points[k][1] - b.points[k][1]) ** 2,
          0,
        ) / 4;
      if (Math.sqrt(mse) <= 0.1 * scale) hit.add(i);
    }
    return hit;
  }
  function stability(views, area) {
    check(
      views.length === 5 &&
        area.length === 4 &&
        area.every(Number.isFinite) &&
        area[2] > area[0] &&
        area[3] > area[1],
    );
    const strong = views.map((boxes) =>
      boxes.filter((a) => a.p >= 0.25 && inArea(a, area)),
    );
    const torsos = strong.map((boxes) => boxes.filter(visible));
    const counts = torsos[0].map(() => 0);
    const matched = torsos.slice(1).map((group) => {
      const results = agree(torsos[0], group);
      for (const i of results) counts[i]++;
      return results.size;
    });
    const bins = [0, 0, 0, 0, 0];
    for (const m of counts) bins[m]++;
    const votes = new Map(torsos[0].map((a, i) => [a, counts[i]]));
    return {
      summary: {
        boxes: strong.map((v) => v.length),
        torsos: torsos.map((v) => v.length),
        matched,
        bins,
      },
      votes,
    };
  }
  return {
    extent,
    region,
    grid,
    fit,
    rgb,
    intersects,
    finite,
    visible,
    inArea,
    agree,
    stability,
    shifts,
    torso,
  };
});
