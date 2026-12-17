// The worker only receives a copy of one frame after a user action.
// A stopped worker can never replace a newer sample or a different model.
"use strict";
window.TilesInference = ({ $, el, t, set, fmt, ready, apply }) => {
  const offline = !!document.querySelector('meta[name="edge-local"]');
  const H = TilesCore,
    C = PlumeCore;
  let active = null,
    timer = 0,
    stage = "",
    step = 0;
  const name = (key) => (key === "webgpu+wasm" ? "WebGPU + WASM" : "WASM");
  function dispose() {
    clearTimeout(timer);
    if (active) {
      active.onmessage = active.onmessageerror = active.onerror = null;
      active.terminate();
    }
    active = null;
    step = 0;
  }
  function stop(message = "") {
    dispose();
    stage = message;
    words();
  }
  function words() {
    const { model, pic, direct, local, change } = ready();
    const modelName = H.detectors[model],
      size = model === "scale" ? "38.3" : "10.7";
    set(
      "Download",
      t(offline ? "offline" : "online", { model: modelName, size }),
    );
    $("Run").disabled = !pic || !!active;
    $("BackResult").hidden = !direct || !!active;
    $("GPU").disabled = !!active;
    $("Cancel").hidden = !active;
    $("Again").hidden = local || !direct || !!active;
    $("Progress").hidden = !stage;
    const progress = stage
      ? t(stage, {
          n: Math.min(5, step + 1),
          model: modelName,
          time: direct ? fmt(Math.round(direct.ms)) : "",
          engine: name(direct?.engine),
        })
      : "";
    set("Progress", progress);
    const visible = direct && !active;
    $("WorkSteps").hidden = !visible && !active;
    $("WorkSteps").replaceChildren(
      ...(!visible && !active
        ? []
        : Array.from({ length: 5 }, (_, i) => {
            const box = el("div");
            box.dataset.ok = String(!!visible || step > i);
            box.append(el("b", t("pass" + i)));
            if (visible)
              box.append(
                el("strong", direct.calls[i].toFixed(1) + " ms"),
                el("span", t("passCount", { n: direct.counts[i] })),
              );
            else box.append(el("strong", step > i ? "✓" : "…"));
            return box;
          })),
    );
    const lines = [];
    if (visible) {
      lines.push(
        t("poolCount", {
          n: fmt(direct.counts.reduce((a, b) => a + b)),
          ms: direct.merge.toFixed(1),
        }),
      );
      if (direct.verified !== null)
        lines.push(t("checked", { n: fmt(direct.verified) }));
      if (!local) lines.push(t("deviceCheck", { n: fmt(change) }));
      if (direct.retried) lines.push(t("retryCPU"));
    }
    $("Perf").replaceChildren(...lines.map((x) => el("p", x)));
    $("Perf").hidden = !visible;
  }
  function run() {
    const { model, pic } = ready();
    if (active || !pic || document.hidden) return;
    let job;
    const fail = () => {
      if (job === active) stop("aiFailed");
    };
    try {
      job = active = new Worker("tiles-worker.js");
      stage = "manifest";
      step = 0;
      words();
      timer = setTimeout(fail, 240000);
      job.onerror = job.onmessageerror = fail;
      job.onmessage = ({ data: r }) => {
        if (job !== active) return;
        try {
          C.check(pic === ready().pic && model === ready().model);
          if (r.type === "stage") {
            C.check(["runtime", "model", "setup"].includes(r.stage));
            stage = r.stage === "model" ? "download" : r.stage;
          } else if (r.type === "ready") {
            stage = "infer";
            const { width, height } = pic;
            const { data } = pic
              .getContext("2d")
              .getImageData(0, 0, width, height);
            job.postMessage(
              { type: "infer", tick: 1, image: { width, height, data } },
              [data.buffer],
            );
          } else if (r.type === "progress") {
            C.check(
              r.tick === 1 &&
                Number.isInteger(r.done) &&
                r.done >= 1 &&
                r.done <= 5,
            );
            step = r.done;
          } else if (r.type === "result") {
            C.check(
              r.tick === 1 &&
                r.key === model &&
                r.calls.length === 5 &&
                r.counts.length === 5 &&
                ["wasm", "webgpu+wasm"].includes(r.engine),
            );
            const boxes = H.extra(r.rankings, r.proof);
            dispose();
            stage = "finished";
            apply(r, boxes);
          } else throw Error("Unavailable detector");
          words();
        } catch {
          if (active === job || !active) stop("aiFailed");
        }
      };
      job.postMessage({ type: "init", choice: model, gpu: $("GPU").checked });
    } catch {
      stop("aiFailed");
    }
  }
  $("Run").onclick = run;
  $("Cancel").onclick = () => stop("stopped");
  return { stop, words, name, busy: () => !!active };
};
