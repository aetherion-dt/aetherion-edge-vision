"use strict";
// Only a button press can load the runtime or transfer a frame into the worker.
window.OffsetsInference = ({
  $,
  set,
  t,
  el,
  pause,
  snapshot,
  draw,
  scroll,
}) => {
  const H = OffsetsCore;
  const local = !!document.querySelector('meta[name="edge-local"]');
  const modelName = (k) => (k === "scale" ? "YOLO26s" : "YOLO11n");
  let worker = null,
    ready = false,
    busy = false,
    timer,
    phase = "",
    key = "",
    issue = 0,
    cached = null,
    selected = "";
  const choices = () =>
    $("Model").value === "both" ? H.detectors : [$("Model").value];
  function canInfer(pair) {
    return (
      pair &&
      pair.images.every(
        (v) => v.width >= 3 && v.height >= 3 && v.width * v.height <= 4194304,
      )
    );
  }
  const body = () => {
    const current = snapshot();
    return cached &&
      cached.issue === issue &&
      current &&
      cached.id === current.id
      ? cached.result
      : null;
  };
  function boxes(i) {
    const item = body();
    return item && selected
      ? { rows: item.frames[selected].cameras[i], label: modelName(selected) }
      : null;
  }
  function toolbar() {
    const pair = snapshot();
    const n = choices().reduce(
      (sum, k) => sum + H.sizes[k],
      $("Backend").value === "gpu" && navigator.gpu ? 28871906 : 14927386,
    );
    set(
      "Download",
      t(local ? "offline" : "download", { n: Math.round(n / 1e6) }),
    );
    $("Run").disabled = busy || !canInfer(pair);
    $("Stop").hidden = !worker;
    $("Model").disabled = $("Backend").disabled = busy;
    const box = body();
    $("Layer").hidden = $("Results").hidden = !box;
    if (box) {
      set(
        "AIState",
        t("revealed", {
          a: H.seconds(pair.at),
          b: H.seconds(pair.at + pair.shift),
        }),
      );
    } else if (pair && !canInfer(pair)) set("AIState", t("limit"));
    else set("AIState", phase ? t(phase, { model: modelName(key) }) : "");
  }
  function render() {
    toolbar();
    const out = body(),
      node = $("Counts");
    $("Layers").replaceChildren();
    if (!out) {
      node.replaceChildren();
      return;
    }
    const buttons = [];
    function highlight(id) {
      if (!body()) return;
      selected = id;
      for (const button of [...node.children, ...$("Layers").children])
        button.setAttribute("aria-pressed", String(button.dataset.key === id));
      draw();
    }
    for (const key of ["", ...choices()]) {
      const option = el("button", key ? modelName(key) : t("hide"), {
        type: "button",
        "aria-pressed": selected === key,
        "data-key": key,
      });
      option.onclick = () => highlight(key);
      $("Layers").append(option);
    }
    for (const id of choices()) {
      const model = out.frames[id],
        isGPU = out.engines[id] === "webgpu+wasm";
      const btn = el("button", undefined, {
        type: "button",
        "aria-pressed": id === selected,
        "data-key": id,
      });
      btn.append(
        el("span", modelName(id)),
        el(
          "strong",
          `A  ${model.cameras[0].length}　/　B  ${model.cameras[1].length}`,
        ),
        el(
          "small",
          `${isGPU ? "WebGPU + WASM" : "WASM"} · ${model.ms.toFixed(1)} ms`,
        ),
      );
      btn.onclick = () => highlight(id);
      buttons.push(btn);
    }
    node.replaceChildren(...buttons);
  }
  function stop(message = "", redraw = true) {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    busy = ready = false;
    issue++;
    cached = null;
    phase = message;
    render();
    if (redraw) draw();
  }
  function invalidate() {
    if (busy) return stop("stale", false);
    if (cached) {
      issue++;
      cached = null;
      phase = "stale";
      $("Layers").replaceChildren();
      $("Counts").replaceChildren();
    }
    toolbar();
  }
  function fail() {
    stop("aiFail");
  }
  function send() {
    const pair = snapshot();
    if (!pair || !canInfer(pair) || !ready || document.hidden)
      return stop("stale");
    key = "";
    phase = "infer";
    const images = pair.images.map((source) => {
      const { width, height } = source;
      const data = source
        .getContext("2d")
        .getImageData(0, 0, width, height).data;
      return { width, height, data };
    });
    const tick = ++issue;
    worker.postMessage(
      { type: "infer", tick, images },
      images.map((x) => x.data.buffer),
    );
    toolbar();
  }
  function run() {
    pause();
    if (document.hidden || busy || !canInfer(snapshot())) return;
    const { id } = snapshot();
    if (!window.Worker || !window.isSecureContext) return fail();
    cached = null;
    busy = true;
    phase = "manifest";
    render();
    draw();
    clearTimeout(timer);
    timer = setTimeout(fail, 150000);
    try {
      if (worker && ready) {
        worker.onmessage = listener(worker, id);
        send();
        return;
      }
      const w = new Worker("offsets-worker.js");
      worker = w;
      w.onmessage = listener(w, id);
      w.onerror = (ev) => {
        ev.preventDefault();
        if (w === worker) fail();
      };
      w.onmessageerror = () => {
        if (w === worker) fail();
      };
      w.postMessage({
        type: "init",
        choice: $("Model").value,
        gpu: $("Backend").value === "gpu",
      });
    } catch {
      fail();
    }
  }
  function listener(w, id) {
    return ({ data: m }) => {
      if (worker !== w || !busy) return;
      try {
        if (document.hidden || snapshot()?.id !== id) return stop("stale");
        if (m.type === "stage") {
          phase = m.stage === "model" ? "weights" : m.stage;
          key = m.key;
          toolbar();
        } else if (m.type === "ready") {
          ready = true;
          send();
        } else if (m.type === "result") {
          H.check(m.tick === issue && ready);
          for (const k of choices()) {
            const f = m.frames[k];
            H.check(
              f?.cameras?.length === 2 &&
                Number.isFinite(f.ms) &&
                ["webgpu+wasm", "wasm"].includes(m.engines[k]),
            );
            for (const rows of f.cameras)
              H.check(
                Array.isArray(rows) &&
                  rows.length <= 8400 &&
                  rows.every(
                    (r) => r.box.length === 4 && r.box.every(Number.isFinite),
                  ),
              );
          }
          clearTimeout(timer);
          busy = false;
          phase = "";
          cached = { id, issue, result: m };
          selected = choices().at(-1);
          render();
          draw();
        } else fail();
      } catch {
        fail();
      }
    };
  }
  $("Model").onchange = $("Backend").onchange = () => stop();
  $("Run").onclick = run;
  $("Stop").onclick = () => {
    stop();
    $("Run").focus({ preventScroll: true });
  };
  $("Inspect").onclick = () => {
    scroll($("Screens"));
    $("CanvasA").focus({ preventScroll: true });
  };
  return { render, toolbar, invalidate, stop, boxes };
};
