// Launch quickstart.py first. Dependencies: Chrome and playwright-core.
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] || "http://127.0.0.1:8787/");
    const records = await page.evaluate(async () => {
      const v = document.createElement("video");
      v.muted = true;
      await new Promise((ok, no) => {
        v.onloadeddata = ok;
        v.onerror = no;
        v.src = "media/paired.mp4";
      });
      const rows = [];
      for (const gpu of [false, true]) {
        const worker = new Worker("dispatch-worker.js");
        function ask(payload, transfer = []) {
          return new Promise((ok, no) => {
            const timer = setTimeout(() => no(Error("Timeout")), 60000);
            worker.onmessage = ({ data }) => {
              clearTimeout(timer);
              data.error ? no(Error(data.error)) : ok(data);
            };
            worker.onerror = (e) => {
              clearTimeout(timer);
              no(Error(e.message));
            };
            worker.postMessage({ key: "multi", gpu, ...payload }, transfer);
          });
        }
        try {
          await ask({});
          for (let i = -3; i < 20; i++) {
            const t = i < 0 ? 4.5 + i * 0.1 : 0.1 + i * 0.2;
            await new Promise((ok, no) => {
              v.onseeked = ok;
              v.onerror = no;
              v.currentTime = t;
            });
            const frame = await createImageBitmap(v);
            const { ms, provider, boxes } = await ask({ frame }, [frame]);
            if (i >= 0)
              rows.push({
                gpu,
                provider,
                t: +t.toFixed(2),
                ms,
                count: boxes.filter((b) => b.p >= 0.25).length,
              });
          }
        } finally {
          worker.terminate();
        }
      }
      return rows;
    });
    const summary = [false, true].map((gpu) => {
      const samples = records.filter((r) => r.gpu === gpu);
      const times = samples.map((r) => r.ms).sort((a, b) => a - b);
      return {
        gpu,
        providers: [...new Set(samples.map((r) => r.provider))],
        median: (times[9] + times[10]) / 2,
        p95: times[18],
      };
    });
    console.log(
      JSON.stringify({ version: browser.version(), summary, records }, null, 2),
    );
  } finally {
    await browser.close();
  }
})();
