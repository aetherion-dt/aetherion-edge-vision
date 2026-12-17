// One outstanding inference per viewer. Stop invalidates both queued replies
// and in-flight downloads before the user can switch input or model.
window.FocusRunner = class {
  constructor(progress) {
    this.progress = progress;
    this.worker = null;
    this.ready = "";
    this.serial = 0;
  }
  stop() {
    const req = this.pending;
    this.pending = null;
    this.worker?.terminate();
    this.worker = null;
    this.ready = "";
    if (req) {
      clearTimeout(req.timer);
      req.reject(Error("interrupted"));
    }
  }
  request(msg, transfer = [], limit = 90000) {
    return new Promise((resolve, reject) => {
      if (!this.worker || this.pending) return reject(Error("unsupported"));
      const w = this.worker;
      const reset = () => {
        clearTimeout(this.pending?.timer);
        return setTimeout(() => {
          if (this.worker === w) finish(false, "timeout");
        }, limit);
      };
      const finish = (ok, v) => {
        const request = this.pending;
        if (this.worker !== w || !request) return;
        this.pending = null;
        clearTimeout(request.timer);
        if (ok) resolve(v);
        else {
          this.stop();
          reject(Error(v));
        }
      };
      const handle = ({ data }) => {
        if (this.worker !== w || !this.pending) return;
        if (data.type === "phase") {
          this.pending.timer = reset();
          this.progress(data.phase, data.name);
          return;
        }
        if (data.type === "error") {
          const error =
            data.phase === "integrity"
              ? "integrity"
              : ["inference", "compile", "busy"].includes(data.phase)
                ? "unsupported"
                : "network";
          return finish(false, error);
        }
        if (msg.type === "frame" && data.serial !== msg.serial)
          return finish(false, "unsupported");
        finish(true, data);
      };
      this.pending = { resolve, reject, timer: reset() };
      w.onmessage = handle;
      w.onerror = (e) => {
        e.preventDefault();
        finish(false, "unsupported");
      };
      w.onmessageerror = () => finish(false, "unsupported");
      try {
        w.postMessage(msg, transfer);
      } catch {
        finish(false, "unsupported");
      }
    });
  }
  async start(model, gpu) {
    const key = model + ":" + gpu;
    if (this.ready === key) return;
    this.stop();
    this.worker = new Worker("focus-worker.js");
    const w = this.worker;
    const result = await this.request({ type: "init", model, gpu }, [], 160000);
    if (this.worker !== w || result.type !== "ready" || result.model !== model)
      throw Error("interrupted");
    this.ready = key;
    this.backend = result.backend;
  }
  async frame(source, view) {
    const { data, width, height } = source;
    const result = await this.request(
      {
        type: "frame",
        width,
        height,
        data,
        serial: ++this.serial,
        views: [view, "focus"],
      },
      [data.buffer],
    );
    if (result.type !== "frame") throw Error("unsupported");
    this.backend = result.backend;
    this.fallback = result.fallback || [];
    result.row.retryMS = result.retryMS || 0;
    return result.row;
  }
};
