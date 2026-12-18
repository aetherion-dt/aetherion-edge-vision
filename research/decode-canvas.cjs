// JPEG and lossless control only. No navigation or model fetches.
// The parent verifies the dataset and sends unmodified bytes over stdin.
"use strict";
const assert = require("node:assert/strict");
const lines = require("node:readline");
const { once } = require("node:events");
const pw = require("playwright-core");
const wk = process.env.PW_WEBKIT ? require(process.env.PW_WEBKIT) : pw;

async function context(browser) {
  const c = await browser.newContext({
    // WebKit 26.4 treats a local blob read as a network fetch in offline mode.
    // Intercept everything except blob URLs. The CSP independently forbids remote sources.
    offline: browser.browserType().name() !== "webkit",
    serviceWorkers: "block",
  });
  const requests = [];
  c.on("request", (q) => {
    if (!q.url().startsWith("blob:")) requests.push("unexpected");
  });
  await c.route("**/*", (route) =>
    route.request().url().startsWith("blob:")
      ? route.continue()
      : route.abort(),
  );
  const page = await c.newPage();
  await page.setContent(
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src blob:"><title>Local canvas comparison</title>`,
  );
  async function read(jpeg, png, w, h) {
    assert.equal(page.url(), "about:blank");
    const results = await page.evaluate(
      async ([jpeg, png, w, h]) => {
        function input(text) {
          const chars = atob(text),
            buf = new Uint8Array(chars.length);
          for (let i = 0; i < buf.length; i++) buf[i] = chars.charCodeAt(i);
          return buf;
        }
        function encode(rgba) {
          const a = new Uint8Array(w * h * 3);
          for (let i = 0, j = 0; i < rgba.length; i += 4) {
            if (rgba[i + 3] !== 255) throw Error("Nonopaque source");
            a[j++] = rgba[i];
            a[j++] = rgba[i + 1];
            a[j++] = rgba[i + 2];
          }
          let s = "";
          for (let i = 0; i < a.length; i += 8192)
            s += String.fromCharCode(...a.subarray(i, i + 8192));
          return btoa(s);
        }
        async function decode(source, type) {
          const image = new Image(),
            url = URL.createObjectURL(new Blob([input(source)], { type }));
          try {
            image.src = url;
            await image.decode();
            if (w !== image.naturalWidth || h !== image.naturalHeight)
              throw Error("Dimension mismatch");
            function read(hint) {
              const surface = document.createElement("canvas");
              surface.width = w;
              surface.height = h;
              const ctx = hint
                ? surface.getContext("2d", { willReadFrequently: true })
                : surface.getContext("2d");
              ctx.drawImage(image, 0, 0, w, h);
              const bytes = ctx.getImageData(0, 0, w, h).data;
              surface.width = surface.height = 1;
              return encode(bytes);
            }
            return [read(false), read(true)];
          } finally {
            URL.revokeObjectURL(url);
          }
        }
        return [
          ...(await decode(jpeg, "image/jpeg")),
          ...(await decode(png, "image/png")),
        ];
      },
      [jpeg, png, w, h],
    );
    assert.equal(requests.length, 0, "External requests blocked");
    assert.equal(results.length, 4);
    return results.map((s) => {
      const b = Buffer.from(s, "base64");
      assert.equal(b.length, w * h * 3);
      return b;
    });
  }
  return { read, requests };
}

async function write(data) {
  if (!process.stdout.write(data)) await once(process.stdout, "drain");
}
async function main() {
  const browsers = [];
  try {
    const chrome = await pw.chromium.launch({
      channel: "chrome",
      headless: true,
    });
    browsers.push(chrome);
    const webkit = await wk.webkit.launch({ headless: true });
    browsers.push(webkit);
    const paths = await Promise.all(browsers.map(context));
    const chan = lines.createInterface({
      input: process.stdin,
      terminal: false,
      crlfDelay: Infinity,
    });
    const info = {
      node: process.versions.node,
      chrome: chrome.version(),
      webkit: webkit.version(),
    };
    await write(JSON.stringify(info) + "\n");
    let count = 0;
    for await (const line of chan) {
      if (line === "end") break;
      assert(line.length < 6000000);
      const [n, w, h, jpeg, png] = JSON.parse(line);
      assert.equal(n, count++);
      for (const v of [w, h]) assert(Number.isInteger(v) && v > 0 && v <= 1024);
      assert(jpeg.startsWith("/9j/") && png.startsWith("iVBORw0"));
      const pairs = await Promise.all(
        paths.map((b) => b.read(jpeg, png, w, h)),
      );
      for (const bytes of pairs.flat()) await write(bytes);
    }
    assert(paths.every((o) => o.requests.length === 0));
    await write(JSON.stringify({ photos: count, requests: 0 }) + "\n");
  } finally {
    process.stdin.destroy();
    await Promise.allSettled(browsers.map((b) => b.close()));
  }
}

main().catch((err) => {
  // Keep errors free of arguments, buffers and user-specific paths.
  console.error(
    "Canvas replay stopped",
    err.name,
    err.message.includes("Dimension mismatch")
      ? "dimensions"
      : err.message.includes("Nonopaque")
        ? "alpha"
        : err.message.includes("External requests")
          ? "network"
          : "check local browser dependencies and input",
  );
  process.exitCode = 1;
});
