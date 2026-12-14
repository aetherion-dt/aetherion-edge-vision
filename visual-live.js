// Match visual evidence to a pose score from the exact frame sent to the worker.
// Drop work instead of queuing frames. Never modify the primary alert stream.
function makeVisualReview(channels, t) {
  let worker = null,
    ready = false,
    job = null,
    cursor = 0,
    failed = false;
  const state = document.getElementById("visualStatus");
  function paint() {
    state.textContent = failed
      ? t("visualError")
      : !worker
        ? ""
        : ready
          ? t("visualReady")
          : t("visualLoading");
  }
  function clear(c) {
    c.vtoken = (c.vtoken || 0) + 1;
    c.visual.textContent = "";
    c.visualTime = null;
    c.visualIndex = 0;
    delete c.visual.dataset.match;
  }
  function stop() {
    worker?.terminate();
    worker = null;
    job = null;
    ready = failed = false;
    channels.forEach(clear);
    paint();
  }
  function fail() {
    stop();
    failed = true;
    paint();
  }
  function start() {
    if (worker) return;
    failed = false;
    const w = (worker = new Worker("visual-worker.js"));
    paint();
    w.onerror = () => {
      if (w === worker) fail();
    };
    w.onmessage = ({ data }) => {
      if (w !== worker) return;
      if (data.error) {
        console.warn(data.error);
        fail();
        return;
      }
      if (data.ready) {
        ready = true;
        paint();
        return;
      }
      const task = job;
      job = null;
      if (!task) return;
      const { c, token, id, sec, score } = task;
      if (c.vtoken !== token || c.sample < sec || c.sample - sec > 1.5) return;
      const agreement = score >= 0.5 && data.margin > 0;
      c.visualTime = sec;
      c.visual.dataset.match = String(agreement);
      c.visual.textContent =
        "#" +
        id +
        " · " +
        sec.toFixed(2) +
        "s · TCN 48 " +
        score.toFixed(2) +
        " · SigLIP Δ " +
        data.margin.toFixed(2) +
        " · " +
        data.ms +
        " ms · " +
        t(agreement ? "agree" : "disagree");
    };
    w.postMessage({});
  }
  function offer(c, sec, people, frame) {
    if (c.visualTime != null && sec - c.visualTime > 1.5) clear(c);
    if (!ready || job) return;
    const active = channels.filter(
      (o) =>
        o.model.value === "multi" && o.key !== "off" && !o.error && !o.v.paused,
    );
    if (
      active.length > 1 &&
      active[cursor % active.length] !== c &&
      performance.now() - (offer.at || 0) < 600
    )
      return;
    const valid = people.filter(
      (b) =>
        b.fresh &&
        Number.isFinite(b.tcn) &&
        b.state !== "hold" &&
        b.r > b.x &&
        b.d > b.y,
    );
    if (!valid.length) return;
    const b = valid[(c.visualIndex || 0) % valid.length];
    c.visualIndex = (c.visualIndex || 0) + 1;
    const pad = 0.16 * Math.max(b.r - b.x, b.d - b.y);
    const x = Math.max(0, Math.floor(b.x - pad)),
      y = Math.max(0, Math.floor(b.y - pad));
    const w = Math.min(frame.width, Math.ceil(b.r + pad)) - x,
      h = Math.min(frame.height, Math.ceil(b.d + pad)) - y;
    if (w < 10 || h < 10) return;
    const task = (job = { c, token: c.vtoken, id: b.id, sec, score: b.tcn });
    cursor++;
    offer.at = performance.now();
    createImageBitmap(frame, x, y, w, h)
      .then((bitmap) => {
        if (job !== task) {
          bitmap.close();
          return;
        }
        worker.postMessage({ frame: bitmap }, [bitmap]);
      })
      .catch(() => {
        if (job === task) fail();
      });
  }
  return { clear, stop, start, offer, paint };
}
