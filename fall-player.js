// A public sample player shared by the research page and the live monitor.
// No caller can pass a path, a video element, a stream or arbitrary pose data.
window.FallReview = (() => {
  "use strict";
  const clips = ["backward", "forward", "fall", "seated", "pickup", "ppe"];
  const focus = {
    backward: 76,
    forward: 64,
    fall: 48,
    seated: 56,
    pickup: 36,
    ppe: 55,
  };
  const methods = ["instant", "trend"],
    modes = ["source", "mix", "pose"];
  const rates = ["full", "even", "odd"],
    langs = ["en", "ko", "ja"];
  const tables = {
    "alert-playback":
      "70293a2f700b07a35837912011d2e8bb2cbb11e6449ac8f2e5fdaf3dc4a188ea",
    "paired-alerts":
      "a70a054c9f650d0a44dd938897e7603eca6a5d79f3495637580deb94996e0a5c",
    "playback-inputs":
      "10521f9026f73397271fb705dea8c4aa626f69efc497452b216b64651a52d62f",
  };
  const pending = new Map();
  const initial = new URLSearchParams(location.search).get("lang");
  function language() {
    if (!window.visionText && langs.includes(initial)) return initial;
    const value = document.documentElement.lang;
    return langs.includes(value) ? value : "en";
  }
  function t(key, values = {}) {
    const label = window.fallReviewText[key][langs.indexOf(language())];
    return label.replace(/\{(\w+)\}/g, (_, k) => values[k]);
  }
  const localizedFile = () => (language() === "en" ? "" : "." + language());
  const git =
    "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
  const sec = (ms) => (ms == null ? "—" : (ms / 1000).toFixed(2) + t("unit"));
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const choose = (key, list, defaultKey) =>
    list.includes(key) ? key : defaultKey;
  const condition = (rate, mask) =>
    mask ? ["lower", "lowerEven", "lowerOdd"][rates.indexOf(rate)] : rate;
  const frameText = (n) => String(n).padStart(3, "0");
  const icons = {
    play: "M7 4 20 12 7 20Z",
    pause: "M8 5v14M16 5v14",
    next: "M17 5v14M6 6l8 6-8 6Z",
    prev: "M7 5v14M18 6l-8 6 8 6Z",
    link: "m10 13 4-4m-3-2 2-2a4 4 0 0 1 6 6l-2 2M7 11l-2 2a4 4 0 1 0 6 6l2-2",
    reset: "M4 10a8 8 0 1 1 1 7M4 4v6h6",
    jump: "M3 12h18m-6-6 6 6-6 6",
    download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
    clock: "M12 7v5l4 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
    view: "M4 7V4h4M16 4h4v3m0 10v3h-4M8 20H4v-3M3 12h18",
    back: "m10 5-7 7 7 7m-7-7h18",
    wave: "M2 12h4l3-8 4 16 4-12 2 4h3",
  };
  const icon = (k) =>
    `<svg class="fr-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
  async function verified(file, expected, signal) {
    const response = await fetch(file, {
      signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw Error("Replay file unavailable");
    const buffer = await response.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", buffer));
    if (
      Array.from(hash, (n) => n.toString(16).padStart(2, "0")).join("") !==
      expected
    )
      throw Error("Replay file digest changed");
    return buffer;
  }
  function load(name) {
    if (!Object.hasOwn(tables, name)) throw Error("Unknown table");
    if (!pending.has(name)) {
      pending.set(
        name,
        verified("outputs/" + name + ".json", tables[name])
          .then((bytes) => JSON.parse(new TextDecoder().decode(bytes)))
          .catch((err) => {
            pending.delete(name);
            throw err;
          }),
      );
    }
    return pending.get(name);
  }
  function saveCSV(filename, rows) {
    const data =
      rows
        .map((row) =>
          row
            .map(
              (value) => '"' + String(value ?? "").replaceAll('"', '""') + '"',
            )
            .join(","),
        )
        .join("\r\n") + "\r\n";
    const a = document.createElement("a");
    a.download = filename + ".csv";
    a.href = URL.createObjectURL(
      new Blob([data], { type: "text/csv;charset=utf-8" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  function best(alerts, ref) {
    if (!ref) return null;
    let iou = 0;
    for (const [a, b] of alerts) {
      const shared = Math.max(0, Math.min(b, ref[1]) - Math.max(a, ref[0]));
      iou = Math.max(iou, shared / (b - a + ref[1] - ref[0] - shared));
    }
    return iou;
  }
  function defaults(params) {
    const key = choose(params.get("clip"), clips, clips[0]);
    const frame = params.get("frame");
    return {
      key,
      frame: /^\d{1,3}$/.test(frame) ? Number(frame) : focus[key],
      rate: choose(params.get("rate"), rates, "full"),
      mask: params.get("mask") === "35",
      mode: choose(params.get("mode"), modes, "mix"),
    };
  }
  function publicURL(state, params = {}) {
    const out = new URL("fall-review.html", location.href);
    out.search = new URLSearchParams({
      lang: language(),
      clip: state.key,
      frame: state.frame,
      rate: state.rate,
      mask: state.mask ? 35 : 0,
      mode: state.mode,
      ...params,
    });
    return out;
  }
  const button = (type, k, label) =>
    `<button type="button" data-${type}="${k}">${t(label || k)}</button>`;
  function rateControls(rate, mask) {
    return `<div class="fr-rate" role="group" aria-label="${t("sampled")}">${rates.map((k, i) => button("rate", k, ["rate5", "rateA", "rateB"][i]).replace("type=", 'aria-pressed="' + (rate === k) + '" type=')).join("")}</div>
      <button type="button" data-mask aria-pressed="${mask}"><i aria-hidden="true"></i>${t("maskLabel")}</button>`;
  }
  function mount(host, options = {}) {
    const live = options.event;
    const initialState = live
      ? {
          key: live.key,
          frame: Math.max(0, Math.floor(live.sec * 20 + 1e-6)),
          rate: "full",
          mask: false,
          mode: "mix",
        }
      : defaults(options.params || new URLSearchParams());
    if (
      !clips.includes(initialState.key) ||
      !Number.isSafeInteger(initialState.frame)
    )
      throw Error("Expected a public clip");
    const state = { ...initialState };
    const $ = (s) => host.querySelector(s);
    const onChange = () => options.onChange?.({ ...state });
    let db,
      clip,
      spec,
      sample,
      firstFrame,
      lastFrame,
      cursor = -2,
      rendered = -2;
    let video = null,
      sprite = null,
      mediaURL = null,
      diagramURL = null,
      controller = null,
      alive = true;
    let loaded = false,
      failed = false,
      playing = false,
      readyVideo = false,
      readySprite = false;
    let cycle = 0,
      timer = null,
      vfc = null,
      clock = 0,
      start = 0,
      speed = 1,
      loadTimer;
    function html() {
      const cases = live
        ? ""
        : `<div class="fr-cases" role="group" aria-label="${t("clipChoice")}">
        ${clips.map((key, i) => `<button type="button" data-case="${key}"><span>0${i + 1}</span>${t(key)}</button>`).join("")}
        <label><span>${t("clipChoice")}</span><select data-choose>${clips.map((key, i) => `<option value="${key}">0${i + 1}　${t(key)}</option>`).join("")}</select></label></div>`;
      return `${cases}<div class="fr-console">
        <div class="fr-config">
          <div class="fr-modes" role="group" aria-label="${t("view")}">${modes.map((m) => button("mode", m)).join("")}</div>
          <div class="fr-group fr-settings">${rateControls(state.rate, state.mask)}</div>
        </div>
        <div class="fr-deck">
          <div class="fr-left">
            <div class="fr-screen">
              <div class="fr-video"></div><canvas width="960" height="540" aria-hidden="true"></canvas>
              <div class="fr-shade" hidden><span>${t("shade")}</span></div>
              <div class="fr-screen-top"><span class="fr-stamp">${t("replay")}</span><span class="fr-clock"></span></div>
              <div class="fr-screen-caption"><span class="fr-clip"></span><span class="fr-pose-time"></span></div>
              <div class="fr-loading" role="status"></div>
            </div>
            <div class="fr-transport">
              <button type="button" data-play></button>
              <button type="button" data-step="-1" aria-label="${t("stepPrev")}" title="${t("stepPrev")}">${icon("prev")}</button>
              <button type="button" data-step="1" aria-label="${t("stepNext")}" title="${t("stepNext")}">${icon("next")}</button>
              <span class="fr-pos"></span>
              <select data-speed aria-label="${t("speed")}">${[0.25, 0.5, 1].map((n) => `<option value="${n}">${n}×</option>`).join("")}</select>
              <button type="button" data-reset title="${t("reset")}" aria-label="${t("reset")}">${icon("reset")}</button>
            </div>
          </div>
          <div class="fr-inspector">
            <div class="fr-kicker">${icon("clock")}${t("diff")}</div>
            <h2 class="fr-headline"></h2>
            <div class="fr-methods">${methods
              .map(
                (
                  method,
                  i,
                ) => `<div class="fr-method fr-m${i}" data-read="${method}">
              <div class="fr-pair"><b>${t(method)}</b><span class="fr-result"></span></div>
              <div class="fr-pair fr-metrics">
                <button type="button" data-first="${method}"><span>${t("first")}</span><strong></strong></button>
                <span class="fr-iou"><span>tIoU</span><b></b></span>
              </div>
            </div>`,
              )
              .join("")}</div>
            <div class="fr-ref"><span>${t("reference")}</span><button type="button" data-reference></button></div>
            ${live ? '<button type="button" data-origin>' + icon("clock") + t("browserTime") + " · " + sec(live.sec * 1000) + "</button>" : ""}
            <p class="fr-context"></p>
          </div>
        </div>
        <div class="fr-timeline">
          <div class="fr-charttitle"><b>${icon("wave")}${t("compared")}</b>
            <div class="fr-key" role="group" aria-label="${t("legend")}">${["F", "D", "gap", "uncertain"].map((k, i) => `<span><i class="fr-state-${["F", "D", "X", "U"][i]}"></i>${t(k)}</span>`).join("")}</div>
          </div>
          <div class="fr-graph">
            <div class="fr-tracks"></div>
            <div class="fr-timearea"><span class="fr-zero"></span><span class="fr-end"></span><input data-time aria-label="${t("time")}" type="range" step="1">${live ? '<div class="fr-origin" aria-hidden="true"></div>' : ""}<div class="fr-cursor" aria-hidden="true"></div></div>
          </div>
        </div>
        <details class="fr-details"><summary>${t("how")}</summary>
          <p>${t("help")}</p><p>${t("samplingNote")}</p><p>${t("sampleNote")}</p>
          <p>${t("poseNote")}</p>
          <div class="fr-actions">
            <a href="${git}media/SOURCES${localizedFile()}.md" target="_blank" rel="noreferrer">${t("credits")} ↗</a>
            <button type="button" data-save>${icon("download")}${t("export")}</button>
          </div>
        </details></div>`;
    }
    function range() {
      return { lo: firstFrame * 50, hi: (lastFrame + 1) * 50 };
    }
    function drawGraph() {
      const { lo, hi } = range(),
        step = spec.stride * 200,
        offset = spec.phase * 200;
      const band = (a, b, cls) => {
        const left = Math.max(lo, a),
          right = Math.min(hi, b);
        return right > left
          ? `<i class="${cls}" style="left:${(100 * (left - lo)) / (hi - lo)}%;width:${(100 * (right - left)) / (hi - lo)}%"></i>`
          : "";
      };
      const track = (k, marks, note = "") =>
        `<div class="fr-lane"><b>${t(k)}</b><div class="fr-strip">${marks}${note ? `<span class="fr-hint">${note}</span>` : ""}</div></div>`;
      const reference = clip.reference;
      if (live)
        $(".fr-origin").style.left =
          (100 * (clamp(live.sec * 1000, lo, hi) - lo)) / (hi - lo) + "%";
      const bars = methods
        .map((method) => {
          const stream = sample[method];
          const slots = Array.from(stream.decisions, (v, i) =>
            band(offset + step * i, offset + step * (i + 1), "fr-state-" + v),
          );
          const line = stream.alerts
            .map(([a, b]) => band(a, b, "fr-merged"))
            .join("");
          return track(method, slots.join("") + line);
        })
        .join("");
      const text = reference
        ? ""
        : t(clip.status === "missing" ? "unknownRef" : "dailyRef");
      $(".fr-tracks").innerHTML =
        bars +
        track(
          "reference",
          reference ? band(...reference, "fr-truth") : "",
          text,
        );
      $(".fr-zero").textContent = sec(lo);
      $(".fr-end").textContent = sec(hi);
      const slider = $("[data-time]");
      slider.min = firstFrame;
      slider.max = lastFrame;
    }
    function refresh() {
      cursor = -2;
      rendered = -2;
      clip = db.clips[state.key];
      const id = condition(state.rate, state.mask);
      spec = db.settings.find((r) => r.name === id);
      sample = clip.conditions[id];
      const center = clamp(initialState.frame, 0, clip.frames - 1);
      firstFrame = live ? Math.max(center - 100, 0) : 0;
      lastFrame = live
        ? Math.min(center + 99, clip.frames - 1)
        : clip.frames - 1;
      state.frame = clamp(state.frame, firstFrame, lastFrame);
      const set = (attr, val) =>
        host
          .querySelectorAll("[data-" + attr + "]")
          .forEach((n) =>
            n.setAttribute("aria-pressed", String(n.dataset[attr] === val)),
          );
      set("mode", state.mode);
      set("rate", state.rate);
      set("case", state.key);
      $("[data-mask]").setAttribute("aria-pressed", String(state.mask));
      if (!live) $("[data-choose]").value = state.key;
      $("[data-speed]").value = String(speed);
      $(".fr-shade").hidden = !state.mask;
      $(".fr-clip").textContent = t(state.key);
      $(".fr-video").hidden = state.mode === "pose";
      $(".fr-screen").classList.toggle("fr-bones", state.mode === "pose");
      $(".fr-screen canvas").hidden = state.mode === "source";
      const first = methods.map((k) => sample[k].alerts[0]?.[0] ?? null);
      let msg;
      if (first.every((v) => v == null)) msg = t("quiet");
      else if (first.some((v) => v == null))
        msg = t("only", {
          method: t(methods[first.findIndex((v) => v != null)]).toLowerCase(),
        });
      else if (first[0] === first[1]) msg = t("same", { at: sec(first[0]) });
      else
        msg = t("early", {
          method: t(first[0] < first[1] ? "instant" : "trend"),
          gap: sec(Math.abs(first[0] - first[1])),
        });
      $(".fr-headline").textContent = msg;
      const { lo, hi } = range();
      for (const [i, m] of methods.entries()) {
        const el = $("[data-read=" + m + "]");
        const jump = el.querySelector("[data-first]");
        jump.querySelector("strong").textContent = sec(first[i]);
        jump.disabled = first[i] == null || first[i] < lo || first[i] >= hi;
        jump.title = jump.disabled ? "" : t("locate");
        jump.setAttribute(
          "aria-label",
          t(m) + " · " + t("first") + " · " + sec(first[i]),
        );
        const v = best(sample[m].alerts, clip.reference);
        el.querySelector(".fr-iou b").textContent =
          v == null ? "—" : v.toFixed(2);
      }
      const button = $("[data-reference]");
      button.disabled =
        !clip.reference || clip.reference[0] < lo || clip.reference[0] >= hi;
      button.textContent = clip.reference
        ? clip.reference.map(sec).join(" – ")
        : t(clip.status === "missing" ? "unknownRef" : "dailyRef");
      button.title = button.disabled ? "" : t("referenceJump");
      drawGraph();
      transport();
      draw();
      onChange();
    }
    function transport() {
      const b = $("[data-play]"),
        label = t(playing ? "pause" : "play");
      b.innerHTML = icon(playing ? "pause" : "play");
      b.title = label;
      b.setAttribute("aria-label", label);
    }
    function draw() {
      const frame = state.frame,
        ms = frame * 50;
      const idx = Math.floor((frame - 4 * spec.phase) / (4 * spec.stride));
      const source = spec.phase + idx * spec.stride;
      const slider = $("[data-time]");
      slider.value = frame;
      slider.setAttribute(
        "aria-valuetext",
        sec(ms) + " · " + t("frameNo", { n: frame }),
      );
      $(".fr-pos").innerHTML =
        `<b>${sec(ms)}</b> <span>/ ${sec((lastFrame + 1) * 50)}</span>`;
      $(".fr-clock").textContent = t("frameNo", { n: frameText(frame) });
      $(".fr-timearea").style.setProperty(
        "--at",
        ((frame - firstFrame) / (lastFrame + 1 - firstFrame)) * 100 + "%",
      );
      if (cursor !== idx) {
        cursor = idx;
        const gap = idx < 0 ? "noSample" : sample.quality[idx];
        const margin = methods.some((k) => sample[k].decisions[idx] === "U");
        $(".fr-pose-time").textContent =
          idx < 0 ? t("noSample") : t("sample") + "　" + sec(source * 200);
        for (const m of methods) {
          const read = $("[data-read=" + m + "] .fr-result"),
            v = sample[m].decisions[idx];
          read.dataset.state = v || "X";
          read.textContent = !v
            ? "—"
            : v === "X" || v === "U"
              ? t("defer")
              : t(v);
        }
        $(".fr-context").textContent =
          gap !== "ok"
            ? t(gap)
            : margin
              ? t("margin")
              : live
                ? t("window")
                : state.mode === "pose"
                  ? t("poseNote")
                  : t("history");
        host.dataset.sample = idx < 0 ? "" : String(source * 200);
      }
      if (rendered !== idx && state.mode !== "source") {
        const ctx = $("canvas").getContext("2d");
        ctx.clearRect(0, 0, 960, 540);
        if (readySprite && idx >= 0) {
          const [w, h, n] = db.tile;
          const row =
            Math.floor(source / n) +
            (state.mask ? Math.ceil(clip.frames / 4 / n) : 0);
          ctx.drawImage(
            sprite,
            (source % n) * w,
            row * h,
            w,
            h,
            0,
            0,
            960,
            540,
          );
          rendered = idx;
        }
      }
      host.dataset.frame = String(frame);
      $("[data-step='-1']").disabled = frame === firstFrame;
      $("[data-step='1']").disabled = frame === lastFrame;
    }

    const eventController = new AbortController();
    const watch = (el, name, fn) =>
      el.addEventListener(name, fn, { signal: eventController.signal });
    function clearTimer() {
      if (timer != null) cancelAnimationFrame(timer);
      if (vfc != null) video?.cancelVideoFrameCallback(vfc);
      timer = null;
      vfc = null;
    }
    function pause(save = true) {
      clearTimer();
      playing = false;
      video?.pause();
      if (loaded) {
        transport();
        if (save) onChange();
      }
    }
    function release() {
      ++cycle;
      clearTimeout(loadTimer);
      loaded = false;
      pause(false);
      controller?.abort();
      if (video) {
        video.onended = video.onerror = video.onseeked = null;
        video.removeAttribute("src");
        video.load();
        video.remove();
        video = null;
      }
      if (mediaURL) URL.revokeObjectURL(mediaURL);
      if (diagramURL) URL.revokeObjectURL(diagramURL);
      readySprite = readyVideo = false;
      sprite = mediaURL = diagramURL = null;
    }
    function position() {
      if (!video || !readyVideo) return;
      // Seek just inside the requested frame. Safari and Chrome can round
      // a seek at an exact sample boundary to different adjacent frames.
      const time = state.frame / 20 + 0.001;
      if (Math.abs(time - video.currentTime) > 0.0003) video.currentTime = time;
    }
    function seek(frame) {
      if (!loaded) return;
      pause(false);
      state.frame = clamp(frame, firstFrame, lastFrame);
      position();
      draw();
      onChange();
    }
    function finish() {
      if (!playing) return;
      seek(lastFrame);
    }
    function advance(now, meta) {
      if (!playing || !loaded) return;
      const s =
        meta?.mediaTime ??
        video?.currentTime ??
        start / 20 + ((now - clock) * speed) / 1000;
      const n = clamp(Math.floor(s * 20 + 0.0001), firstFrame, lastFrame);
      if (n !== state.frame) {
        state.frame = n;
        draw();
      }
      if (n === lastFrame) {
        finish();
        return;
      }
      schedule();
    }
    function schedule() {
      if (video?.requestVideoFrameCallback)
        vfc = video.requestVideoFrameCallback(advance);
      else timer = requestAnimationFrame(advance);
    }
    async function play() {
      if (!loaded) return;
      if (playing) {
        pause();
        return;
      }
      if (state.frame === lastFrame) seek(firstFrame);
      clock = performance.now();
      start = state.frame;
      playing = true;
      transport();
      if (video) {
        video.playbackRate = speed;
        const ticket = cycle;
        try {
          schedule();
          await video.play();
        } catch (err) {
          if (ticket === cycle && err.name !== "AbortError") pause();
        }
      } else schedule();
    }
    function busy() {
      host.dataset.ready = failed ? "error" : loaded ? "yes" : "loading";
      const overlay = $(".fr-loading");
      overlay.hidden = loaded;
      overlay.innerHTML = failed
        ? `<span>${t("unavailable")}</span><button type="button" data-retry>${t("retry")}</button>`
        : t("loading");
      host
        .querySelectorAll(
          "[data-step],[data-play],[data-time],[data-speed],[data-save]",
        )
        .forEach((el) => (el.disabled = !loaded));
      $(".fr-inspector").setAttribute("aria-busy", String(!loaded));
    }
    function error(ticket) {
      if (!alive || ticket !== cycle) return;
      release();
      failed = true;
      busy();
    }
    async function setup() {
      release();
      const ticket = cycle;
      failed = false;
      busy();
      controller = new AbortController();
      loadTimer = setTimeout(() => error(ticket), 45000);
      const { signal } = controller;
      try {
        const table = await load("alert-playback");
        if (!alive || ticket !== cycle) return;
        db = table;
        refresh();
        const wait = [];
        if (state.mode !== "source") {
          wait.push(
            verified(
              "media/alert-pose-" + state.key + ".png",
              clip.diagramSHA256,
              signal,
            ).then(async (bytes) => {
              if (ticket !== cycle) return;
              sprite = new Image();
              diagramURL = URL.createObjectURL(
                new Blob([bytes], { type: "image/png" }),
              );
              sprite.src = diagramURL;
              await sprite.decode();
              if (ticket === cycle) readySprite = true;
            }),
          );
        }
        if (state.mode !== "pose") {
          wait.push(
            verified("media/" + state.key + ".mp4", clip.sha256, signal).then(
              (bytes) => {
                if (ticket !== cycle) return;
                const v = document.createElement("video");
                v.muted = true;
                v.playsInline = true;
                v.preload = "auto";
                v.setAttribute("aria-label", t(state.key));
                v.disablePictureInPicture = true;
                video = v;
                $(".fr-video").append(v);
                mediaURL = URL.createObjectURL(
                  new Blob([bytes], { type: "video/mp4" }),
                );
                return new Promise((resolve, reject) => {
                  signal.addEventListener(
                    "abort",
                    () => reject(new DOMException("Cancelled", "AbortError")),
                    { once: true },
                  );
                  v.onerror = () => {
                    reject(Error("Could not decode video"));
                    error(ticket);
                  };
                  v.onended = finish;
                  v.onloadedmetadata = () => {
                    if (ticket !== cycle) return;
                    readyVideo = true;
                    v.onseeked = () => {
                      v.onseeked = null;
                      resolve();
                    };
                    position();
                  };
                  v.src = mediaURL;
                });
              },
            ),
          );
        }
        await Promise.all(wait);
        if (!alive || ticket !== cycle) return;
        clearTimeout(loadTimer);
        loaded = true;
        busy();
        rendered = -2;
        draw();
        transport();
      } catch {
        error(ticket);
      }
    }

    function exportRows() {
      const rows = [
        [
          "source",
          "clip",
          "sha256",
          "setting",
          "sample_ms",
          "source_quality",
          "instant",
          "trend",
          "annotation",
          "reference_start_ms",
          "reference_end_ms",
        ],
      ];
      sample.quality.forEach((q, i) => {
        const at = (spec.phase + spec.stride * i) * 200;
        if (at < firstFrame * 50 || at >= 50 * (lastFrame + 1)) return;
        rows.push([
          "precomputed",
          state.key,
          clip.sha256,
          spec.name,
          at,
          q,
          sample.instant.decisions[i],
          sample.trend.decisions[i],
          clip.status,
          ...(clip.reference || ["", ""]),
        ]);
      });
      saveCSV("fall-replay-" + state.key + "-" + spec.name, rows);
    }
    function updateMedia(next) {
      pause(false);
      Object.assign(state, next);
      if (db) refresh();
      setup();
    }
    function changeCase(key) {
      if (live || !clips.includes(key) || key === state.key) return;
      updateMedia({ key, frame: focus[key] });
    }
    watch(host, "click", (e) => {
      const el = e.target.closest("button");
      if (!el || el.disabled) return;
      const d = el.dataset;
      if ("retry" in d) setup();
      else if ("case" in d) changeCase(d.case);
      else if (modes.includes(d.mode) && d.mode !== state.mode)
        updateMedia({ mode: d.mode });
      else if ("reset" in d) {
        speed = 1;
        updateMedia({
          ...state,
          frame: live ? initialState.frame : focus[state.key],
          rate: "full",
          mask: false,
        });
      } else if (rates.includes(d.rate) || "mask" in d) {
        if (d.rate) state.rate = d.rate;
        else state.mask = !state.mask;
        if (db) refresh();
      } else if (loaded) {
        if ("play" in d) play();
        else if ("step" in d) seek(state.frame + Number(d.step));
        else if ("origin" in d && live) seek(initialState.frame);
        else if ("first" in d)
          seek(Math.floor(sample[d.first].alerts[0][0] / 50));
        else if ("reference" in d) seek(Math.floor(clip.reference[0] / 50));
        else if ("save" in d) exportRows();
      }
    });
    watch(host, "input", (e) => {
      if (e.target.matches("[data-time]")) seek(e.target.valueAsNumber);
    });
    watch(host, "change", (e) => {
      if (e.target.matches("[data-choose]")) changeCase(e.target.value);
      if (e.target.matches("[data-speed]")) {
        clock = performance.now();
        start = state.frame;
        speed = Number(e.target.value);
        if (video) video.playbackRate = speed;
      }
    });
    watch(document, "visibilitychange", () => {
      if (document.hidden && playing) pause();
    });
    let lang = language();
    function localize() {
      if (lang === language()) return;
      lang = language();
      const expanded = $("details").open;
      pause(false);
      if (video) video.remove();
      host.innerHTML = html();
      $("details").open = expanded;
      if (video) {
        video.setAttribute("aria-label", t(state.key));
        $(".fr-video").append(video);
      }
      busy();
      if (db) refresh();
    }
    function destroy() {
      alive = false;
      eventController.abort();
      release();
      host.replaceChildren();
      for (const k of ["ready", "frame", "sample"]) delete host.dataset[k];
    }
    host.innerHTML = html();
    transport();
    setup();
    function setCondition(rate, mask) {
      if (!rates.includes(rate) || typeof mask !== "boolean") return;
      state.rate = rate;
      state.mask = mask;
      if (db) refresh();
      else onChange();
    }
    return {
      localize,
      destroy,
      pause,
      setCondition,
      state: () => ({ ...state }),
    };
  }
  return {
    mount,
    clips,
    language,
    t,
    sec,
    git,
    localizedFile,
    load,
    saveCSV,
    defaults,
    publicURL,
    condition,
    icon,
    rateControls,
  };
})();
