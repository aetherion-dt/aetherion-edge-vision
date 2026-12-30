// Aligned uint16 depth in millimetres, one independently compressed second
// per block. Browsers that lack deflate can still replay the RGB and telemetry.
export async function readDepth(url, data, signal, onBlock) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("Depth stream unavailable");
  if (
    data.version !== 1 ||
    data.blocks.length !== Math.ceil(data.frames.length / 15) ||
    data.stride !== data.cameras.reduce((n, c) => n + c.grid[4] * c.grid[5], 0)
  )
    throw Error("Invalid depth layout");
  const input = response.body.getReader();
  const result = new Uint16Array(data.stride * data.frames.length);
  let k = 0,
    ready = 0,
    count = 0,
    part = new Uint8Array(data.blocks[0]);
  try {
    for (;;) {
      const { done, value } = await input.read();
      if (done) break;
      let at = 0;
      while (at < value.length) {
        if (k >= data.blocks.length) throw Error("Unexpected depth bytes");
        const size = Math.min(value.length - at, part.length - count);
        part.set(value.subarray(at, at + size), count);
        count += size;
        at += size;
        if (count !== part.length) continue;
        const stream = new Blob([part])
          .stream()
          .pipeThrough(new DecompressionStream("deflate"));
        const bytes = new DataView(await new Response(stream).arrayBuffer());
        if (signal.aborted) return;
        const frames = Math.min(15, data.frames.length - ready);
        if (bytes.byteLength !== frames * data.stride * 2)
          throw Error("Depth block size mismatch");
        for (let j = 0; j < frames; j++) {
          let v = 0;
          const b = (ready + j) * data.stride;
          for (let u = 0; u < data.stride; u++) {
            v = (v + bytes.getUint16((j * data.stride + u) * 2, true)) & 65535;
            result[b + u] = v;
          }
        }
        ready += frames;
        k++;
        count = 0;
        onBlock(result, ready);
        part = new Uint8Array(data.blocks[k] || 0);
      }
    }
    if (ready !== data.frames.length) throw Error("Incomplete depth record");
  } finally {
    input.releaseLock();
  }
}

// Invert the recorded Brown–Conrady distortion before multiplying rays by Z.
// Pixel sampling matches the Python grid, including the wrist crop origin.
export function rays({ grid, lens }) {
  const [x0, y0, w, h, nx, ny, u, v, tw, th] = grid;
  const [fx, fy, cx, cy, k1, k2, p1, p2, k3] = lens;
  const xy = new Float32Array(nx * ny * 2),
    uv = new Float32Array(nx * ny * 2);
  for (let i = 0; i < nx * ny; i++) {
    const ix = Math.floor((((i % nx) + 0.5) * w) / nx),
      iy = Math.floor(((Math.floor(i / nx) + 0.5) * h) / ny);
    const a = (x0 + ix - cx) / fx,
      b = (y0 + iy - cy) / fy;
    let x = a,
      y = b;
    for (let step = 0; step < 7; step++) {
      const r = x * x + y * y,
        scale = 1 + r * (k1 + r * (k2 + r * k3));
      const tx = 2 * p1 * x * y + p2 * (r + 2 * x * x),
        ty = p1 * (r + 2 * y * y) + 2 * p2 * x * y;
      x = (a - tx) / scale;
      y = (b - ty) / scale;
    }
    xy[2 * i] = x;
    xy[2 * i + 1] = y;
    uv[2 * i] = (u + (tw * (ix + 0.5)) / w) / 960;
    uv[2 * i + 1] = 1 - (v + (th * (iy + 0.5)) / h) / 1350;
  }
  return { xy, uv, nx, ny, n: nx * ny };
}

export function transform(ray, d, a) {
  const x = d * ray[0],
    y = d * ray[1];
  return [
    a[0] * x + a[1] * y + a[2] * d + a[3],
    -a[4] * x - a[5] * y - a[6] * d - a[7],
    -a[8] * x - a[9] * y - a[10] * d - a[11],
  ];
}

// Never close holes across zero returns, the edges of bins or distant surfaces.
export function updateGrid(grid, depth, mat, threshold) {
  const { xy, nx, ny, n, positions, valid, triangles, indices } = grid;
  let count = 0,
    points = 0;
  valid.fill(0);
  for (let i = 0; i < n; i++) {
    const z = depth[i];
    if (!z) continue;
    const x = z * xy[2 * i],
      y = z * xy[2 * i + 1];
    const X = mat[0] * x + mat[1] * y + mat[2] * z + mat[3],
      Y = mat[4] * x + mat[5] * y + mat[6] * z + mat[7],
      Z = mat[8] * x + mat[9] * y + mat[10] * z + mat[11];
    if (Math.abs(X) > 532 || Y > 288 || Y < -302 || Z < 142 || Z > 762)
      continue;
    const h = i * 3;
    positions[h] = X;
    positions[h + 1] = -Y;
    positions[h + 2] = -Z;
    valid[i] = z;
    indices[points++] = i;
  }
  function face(a, b, c) {
    const x = valid[a],
      y = valid[b],
      z = valid[c];
    if (!x || !y || !z || Math.max(x, y, z) - Math.min(x, y, z) > threshold)
      return;
    triangles[count++] = a;
    triangles[count++] = b;
    triangles[count++] = c;
  }
  for (let y = 0; y < ny - 1; y++)
    for (let x = 0; x < nx - 1; x++) {
      const i = y * nx + x,
        j = i + nx;
      if (
        valid[i] &&
        valid[j + 1] &&
        (!valid[j] ||
          !valid[i + 1] ||
          Math.abs(valid[i] - valid[j + 1]) < Math.abs(valid[i + 1] - valid[j]))
      ) {
        face(i, i + 1, j + 1);
        face(i, j + 1, j);
      } else {
        face(i, i + 1, j);
        face(j, i + 1, j + 1);
      }
    }
  return { count, points };
}
