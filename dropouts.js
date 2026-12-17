// One immutable input time grid. Skip before scoring, never extend a tick
// across missing input. The bound cannot use classified labels.
(() => {
  "use strict";
  const STEP = 200,
    MERGE = 300,
    RUNS = [0, 1, 2, 4],
    KEYS = ["forward", "backward", "fall", "seated", "pickup", "ppe"];
  function overlap(start, stop, ref) {
    const length = Math.max(
      0,
      Math.min(stop, ref[1]) - Math.max(start, ref[0]),
    );
    return [length, stop - start + ref[1] - ref[0] - length];
  }
  function better(a, b) {
    return a[0] * b[1] > b[0] * a[1] ? a : b;
  }
  function analyze(line, clip, limit) {
    const end = clip.frames * 50,
      ref = clip.reference,
      spans = [];
    let last = -Infinity,
      component = [],
      ceiling = [0, 1],
      best = [0, 1],
      count = 0;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === "-") continue;
      count++;
      const t = i * STEP,
        finish = Math.min(end, t + STEP);
      if (ref) {
        if (t - last > STEP + MERGE) component = [];
        last = t;
        component.push(t);
        for (const start of component)
          ceiling = better(overlap(start, finish, ref), ceiling);
      }
      if (line[i] !== "F") continue;
      const prev = spans.at(-1);
      if (prev && t <= prev[1] + MERGE) prev[1] = finish;
      else spans.push([t, finish]);
    }
    if (ref)
      for (const [a, b] of spans) best = better(overlap(a, b, ref), best);
    const pass = ([n, d]) => 10 * n >= limit * d;
    const result = ref
      ? pass(best)
        ? "yes"
        : pass(ceiling)
          ? "no"
          : "impossible"
      : clip.status === "missing"
        ? "unscored"
        : spans.length
          ? "false"
          : "quiet";
    return {
      line,
      end,
      spans,
      count,
      result,
      best: ref ? best[0] / best[1] : null,
      ceiling: ref ? ceiling[0] / ceiling[1] : null,
    };
  }
  function series(examples, clip, id, mask, rule, k, phase, q) {
    const lines = examples.clips[id][mask][k];
    const line = lines[phase % lines.length][rule];
    if (
      typeof line !== "string" ||
      !/^[DFXU-]+$/.test(line) ||
      line.length !== Math.ceil(clip.frames / 4)
    )
      throw Error("Invalid replay");
    return analyze(line, clip, q);
  }
  if (
    typeof module !== "undefined" &&
    module.exports &&
    typeof document === "undefined"
  ) {
    module.exports = { analyze, series };
    return;
  }
  const $ = (id) => document.getElementById("dl" + id),
    all = (sel) => Array.from(document.querySelectorAll("#dropLab " + sel)),
    text = (id, value) => ($(id).textContent = value);
  const SRC = {
    "outputs/loss-study.json":
      "5b41781ea473d6ad12fbcb5c55893df348cf8c73abdd86c3eea837e9c644e31f",
    "outputs/loss-examples.json":
      "cab4ff7b06f5f9036d815e2381c8dc9efed6bc7ca2b8d3ef68bbb8de3f8ee820",
    "outputs/alert-playback.json":
      "70293a2f700b07a35837912011d2e8bb2cbb11e6449ac8f2e5fdaf3dc4a188ea",
  };
  const limits = ["1", "3", "5"],
    focus = {
      forward: 20,
      backward: 19,
      fall: 12,
      seated: 14,
      pickup: 9,
      ppe: 14,
    },
    locales = ["en", "ko", "ja"];
  const defaults = {
    clip: "forward",
    mode: "pose",
    tick: 20,
    method: "trend",
    run: 4,
    phase: 0,
    threshold: "3",
    mask: "clear",
    scope: "mean",
    trail: "on",
  };
  function read() {
    const query = new URLSearchParams(location.search);
    const pick = (key, options) =>
      options.find((n) => String(n) === query.get(key)) ?? defaults[key];
    const clip = pick("clip", KEYS),
      tick = query.get("tick");
    return {
      clip,
      tick: /^(0|[1-9]\d?)$/.test(tick) ? Number(tick) : focus[clip],
      method: pick("method", ["trend", "instant"]),
      mode: pick("mode", ["pose", "video", "both"]),
      mask: pick("mask", ["lower", "clear"]),
      phase: pick("phase", [0, 1, 2, 3, 4, 5, 6, 7]),
      trail: pick("trail", ["on", "off"]),
      scope: pick("scope", ["mean", "phase"]),
      threshold: pick("threshold", limits),
      run: pick(
        "run",
        RUNS.filter((k) => k !== 1),
      ),
    };
  }
  let state = read(),
    study,
    examples,
    old,
    clip,
    rows,
    ready = false,
    playing = false,
    clock,
    lang = "en",
    syncTimer,
    toastTimer,
    failed = false;
  function locale() {
    const key = window.visionText
      ? document.documentElement.lang
      : new URLSearchParams(location.search).get("lang");
    return locales.includes(key) ? key : "en";
  }
  const t = (key, repl = {}) =>
    window.DropText[key][locales.indexOf(lang)].replace(
      /\{(\w+)\}/g,
      (_, k) => repl[k],
    );
  const sec = (n) =>
    n == null
      ? "—"
      : (n / 1000).toFixed(2) + (lang === "en" ? " " : "") + t("sec");
  const dec = (n) =>
    n == null ? "—" : n.toLocaleString(lang, { maximumFractionDigits: 2 });
  const pct = (n) => (n == null ? "—" : (n * 100).toFixed(1) + "%");
  const fraction = (x) => x * 100 + "%";

  const humanPhase = (i) => i + 1 + " / 8";
  const phases = Array.from({ length: 8 }, (_, i) => i);
  function localURL() {
    const url = new URL("dropouts.html", location.href);
    url.search = new URLSearchParams({ lang, ...state });
    if (
      [
        "#study",
        "#actions",
        "#controls",
        "#notes",
        "#example",
        "#dropLab",
      ].includes(location.hash)
    )
      url.hash = location.hash;
    return url;
  }
  function remember(now = false) {
    clearTimeout(syncTimer);
    const commit = () => {
      const u = localURL().href;
      if (location.href !== u && window.visionText)
        history.replaceState(history.state, "", u);
    };
    if (now) commit();
    else syncTimer = setTimeout(commit, 145);
    $("Back").href =
      "fall-review.html?" +
      new URLSearchParams({
        lang,
        clip: state.clip,
        frame: state.tick * 4,
        mask: state.mask === "lower" ? 35 : 0,
        mode: { pose: "pose", video: "source", both: "mix" }[state.mode],
        method: state.method,
        iou: "0." + state.threshold,
      });
  }
  function translate() {
    lang = locale();
    document.title = t("title") + " · Aetherion Edge Vision";
    all("[data-copy]").forEach(
      (node) => (node.textContent = t(node.dataset.copy)),
    );
    for (const [id, key] of [
      ["Views", "views"],
      ["Time", "seek"],
      ["Agg", "aggregation"],
    ])
      $(id).setAttribute("aria-label", t(key));
    $("Guide").href =
      "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/dropouts" +
      (lang === "en" ? "" : "." + lang) +
      ".md";
    all('[data-copy="next"]')[0].href = "bands.html?lang=" + lang;
    $("Example").innerHTML = KEYS.map(
      (k) => `<option value="${k}">${t(k)}</option>`,
    ).join("");
    $("Phase").innerHTML = phases
      .map((i) => `<option value="${i}">${humanPhase(i)}</option>`)
      .join("");
    text("Cover", t("maskedBand"));
    if (failed) $("Busy").querySelector("span").textContent = t("invalid");
    if (ready) {
      refresh();
      if (!$("NoFrame").hidden)
        frameStatus(!$("MediaRetry").hidden ? "badMedia" : "waiting");
    }
  }
  async function verified(path, expected, signal) {
    const response = await fetch(path, {
      signal,
      credentials: "omit",
      redirect: "error",
    });
    if (!response.ok) throw Error("Load failed");
    const bytes = await response.arrayBuffer();
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
    if (expected !== hash) throw Error("Unexpected input");
    return bytes;
  }
  async function json([path, hash]) {
    return JSON.parse(new TextDecoder().decode(await verified(path, hash)));
  }
  // Indexed only by known public scene keys. Pose-only never opens a video.
  const ctx = $("Image").getContext("2d", { alpha: false });
  const dots = document.createElement("canvas");
  dots.width = 960;
  dots.height = 540;
  const bg = dots.getContext("2d");
  const shade = bg.createRadialGradient(490, 280, 35, 490, 275, 570);
  shade.addColorStop(0, "#173856");
  shade.addColorStop(1, "#091827");
  bg.fillStyle = shade;
  bg.fillRect(0, 0, 960, 540);
  bg.fillStyle = "#446683";
  for (let x = 16; x < 960; x += 32)
    for (let y = 14; y < 540; y += 32) bg.fillRect(x, y, 1.8, 1.8);
  let media,
    request = 0;
  function frameStatus(key) {
    $("NoFrame").hidden = !key;
    $("MediaRetry").hidden = key !== "badMedia";
    $("NoFrame").querySelector("span").textContent = key ? t(key) : "";
    if (key === "badMedia") pause();
  }
  function dispose() {
    request++;
    if (!media) return;
    media.ctrl.abort();
    if (media.video) {
      media.video.pause();
      media.video.removeAttribute("src");
      media.video.load();
    }
    for (const url of media.urls) URL.revokeObjectURL(url);
    media = null;
  }
  function once(target, event, signal) {
    return new Promise((resolve, reject) => {
      const clear = () => {
        clearTimeout(timer);
        target.removeEventListener(event, done);
        target.removeEventListener("error", bad);
        signal.removeEventListener("abort", bad);
      };
      const done = () => {
          clear();
          resolve();
        },
        bad = () => {
          clear();
          reject(Error("Media unavailable"));
        };
      const timer = setTimeout(bad, 13000);
      if (signal.aborted) return bad();
      target.addEventListener(event, done);
      target.addEventListener("error", bad);
      signal.addEventListener("abort", bad);
    });
  }
  async function openMedia() {
    dispose();
    frameStatus("waiting");
    ctx.drawImage(dots, 0, 0);
    const { clip: id, mode } = state;
    const m = {
      id,
      mode,
      urls: [],
      ctrl: new AbortController(),
      loaded: false,
    };
    media = m;
    const { signal } = m.ctrl;
    async function source(path, hash, type) {
      const bytes = await verified(path, hash, signal);
      if (signal.aborted) throw Error("Superseded");
      const url = URL.createObjectURL(new Blob([bytes], { type }));
      m.urls.push(url);
      return url;
    }
    try {
      await Promise.all([
        mode === "video"
          ? null
          : (async () => {
              const src = await source(
                "media/alert-pose-" + id + ".png",
                clip.diagramSHA256,
                "image/png",
              );
              const im = new Image();
              m.im = im;
              im.src = src;
              await im.decode();
              if (
                im.naturalWidth !== 384 * 8 ||
                im.naturalHeight !== 432 * Math.ceil(clip.frames / 32)
              )
                throw Error("Wrong atlas size");
            })(),
        mode === "pose"
          ? null
          : (async () => {
              const src = await source(
                "media/" + id + ".mp4",
                clip.sha256,
                "video/mp4",
              );
              const v = document.createElement("video");
              m.video = v;
              v.muted = true;
              v.playsInline = true;
              v.preload = "auto";
              const wait = once(v, "loadeddata", signal);
              v.src = src;
              v.load();
              await wait;
              if (Math.abs(v.duration - clip.frames / 20) > 0.05)
                throw Error("Wrong duration");
            })(),
      ]);
      if (media !== m) return;
      m.loaded = true;
      paint();
    } catch {
      if (media === m) {
        dispose();
        frameStatus("badMedia");
      }
    }
  }
  async function paint() {
    const m = media;
    if (!m?.loaded || m.seeking) return;
    const i = state.tick,
      mask = state.mask;
    const serial = ++request;
    try {
      if (m.video) {
        const time = i * 0.2 + 0.01;
        if (Math.abs(m.video.currentTime - time) > 0.004 || m.video.seeking) {
          m.seeking = true;
          $("Image").classList.add("dl-seeking");
          const seek = once(m.video, "seeked", m.ctrl.signal);
          m.video.currentTime = time;
          await seek;
          m.seeking = false;
          if (serial !== request || media !== m) return;
          if (state.tick !== i || state.mask !== mask) {
            paint();
            return;
          }
        }
        ctx.drawImage(m.video, 0, 0, 960, 540);
      } else ctx.drawImage(dots, 0, 0);
      if (m.im) {
        const offset = mask === "lower" ? Math.ceil(clip.frames / 32) : 0;
        ctx.save();
        ctx.imageSmoothingQuality = "high";
        // Ghosts provide visual context on the complete display clock.
        // They cannot alter the precomputed decisions on either track.
        if (
          !m.video &&
          state.trail === "on" &&
          clip.conditions[mask === "lower" ? "lower" : "full"].quality[i] ===
            "ok"
        ) {
          for (const dt of [6, 4, 2]) {
            const j = i - dt;
            if (
              j < 0 ||
              clip.conditions[mask === "lower" ? "lower" : "full"].quality[
                j
              ] !== "ok"
            )
              continue;
            ctx.globalAlpha = 0.57 - 0.066 * dt;
            ctx.drawImage(
              m.im,
              (j % 8) * 384,
              (Math.floor(j / 8) + offset) * 216,
              384,
              216,
              0,
              0,
              960,
              540,
            );
          }
          ctx.globalAlpha = 1;
        }
        ctx.shadowBlur = m.video ? 4 : 12;
        ctx.shadowColor = m.video ? "#000" : "#27eec0aa";
        ctx.drawImage(
          m.im,
          (i % 8) * 384,
          (Math.floor(i / 8) + offset) * 216,
          384,
          216,
          0,
          0,
          960,
          540,
        );
        ctx.restore();
      }
      $("Image").classList.remove("dl-seeking");
      $("Image").dataset.tick = i;
      frameStatus(null);
    } catch {
      if (media === m) {
        dispose();
        frameStatus("badMedia");
      }
    }
  }
  const cap = (ms) => Math.min(clip.frames * 50, ms);
  const sty = (a, b) =>
    `left:${fraction(a / (clip.frames * 50))};width:${fraction((b - a) / (clip.frames * 50))}`;
  const interval = (a, b) => `<i style="${sty(a, b)}"></i>`;
  const title = (k) => t("run" + k),
    tag = (i) => (i ? "B" : "A"),
    run = (i) => (i ? state.run : 1);
  const marker = '<b class="dl-caret"></b>';
  function renderTracks() {
    const ref = clip.reference,
      end = clip.frames * 50,
      has = !!ref;
    text("Scene", t(state.clip));
    $("Trail").hidden = state.mode !== "pose";
    $("Trail").setAttribute("aria-pressed", state.trail === "on");
    text(
      "Preset",
      [t(state.method), t("short" + state.run), state.threshold + "0%"].join(
        " · ",
      ),
    );
    $("Mini").innerHTML = rows
      .map(
        (r, i) =>
          `<div class="dl-${tag(i)}"><span><b>${tag(i)}</b>${t(i ? "short" + state.run : "shortA")}</span><strong></strong><small>${r.best == null ? t(r.result) : t("shortBest") + " " + pct(r.best)}</small></div>`,
      )
      .join("");
    const label = has ? t("reference") : t(clip.status);
    const refText = ref ? sec(ref[0]) + " – " + sec(ref[1]) : "";
    $("Truth").innerHTML = `<div><span>${label}</span><b>${refText}</b></div>
 <div class="dl-rail dl-ref" aria-hidden="true">${has ? interval(...ref) : ""}${marker}</div>
 <div><span>${sec(0)}</span><span>${sec(end)}</span></div>`;
    const count =
      rows[0].count === rows[1].count
        ? rows[0].count
        : "A " + rows[0].count + " · B " + rows[1].count;
    text("Budget", t("received") + " " + count + " / " + rows[0].line.length);
    $("Rails").innerHTML = rows
      .map(({ line, spans, result, best, ceiling }, index) => {
        const metrics = [
          ["firstSeen", sec(spans[0]?.[0])],
          ["alertCount", spans.length],
        ];
        if (has) metrics.push(["best", pct(best)], ["bound", pct(ceiling)]);
        const cells = Array.from(
          line,
          (c, i) =>
            `<i data-mark="${c}" style="${sty(i * STEP, cap((i + 1) * STEP))}"></i>`,
        ).join("");
        const descriptions = spans.map(([a, b]) => sec(a) + " – " + sec(b));
        return `<div class="dl-track dl-${tag(index)}">
    <div class="dl-trackTitle"><b>${tag(index)}</b><h3>${title(run(index))}</h3><span class="dl-verdict" data-result="${result}">${t(result)}</span></div>
    <div class="dl-caption"><span class="dl-now"></span><span>${humanPhase(state.phase)}</span></div>
    <div class="dl-rail dl-cellbox" aria-hidden="true">${cells}<span>${spans.map((s) => interval(...s)).join("")}</span>${marker}</div>
    <span class="dl-sr">${t("alertCount")} ${spans.length} · ${descriptions.join(", ")}</span>
    <dl>${metrics.map(([k, v]) => `<div><dt>${t(k)}</dt><dd data-field="${k}">${v}</dd></div>`).join("")}</dl>
   </div>`;
      })
      .join("");
    const marks = ["F", "D", "X", "U", "-"];
    all(".dl-key")[0].innerHTML = marks
      .map((code) => `<span><i data-mark="${code}"></i>${t(code)}</span>`)
      .join("");
    const which = rows.flatMap((row, i) =>
      row.result === "impossible" ? [tag(i)] : [],
    );
    text(
      "Why",
      !ref
        ? t(clip.status === "missing" ? "exclude" : "dailyMsg")
        : (which.length
            ? t("split", {
                which: which.join("·"),
                min: state.threshold + "0%",
              }) + " "
            : "") + t("why"),
    );
    $("Start").hidden = !has;
    if (has)
      $("Start").textContent =
        t("onset") + " · " + sec(Math.ceil(ref[0] / STEP) * STEP);
    $("Cover").hidden = state.mask !== "lower";
    text(
      "Explanation",
      t(state.mode === "pose" ? "noMovie" : "movie") +
        (state.mask === "lower" ? " " + t("afterMask") : ""),
    );
    $("Time").max = rows[0].line.length - 1;
  }
  const glyph = {
    play: "M6 4v16l13-8Z",
    pause: "M6 5h4v14H6zm8 0h4v14h-4z",
    prev: "M5 5h2v14H5zm14 0v14L8 12z",
    nextTick: "M17 5h2v14h-2zM5 5v14l11-7z",
  };
  function icon(id, key) {
    const btn = $(id);
    btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="${glyph[key]}" fill="currentColor"/></svg>`;
    btn.setAttribute("aria-label", t(key));
    btn.title = t(key);
  }
  function tick() {
    const i = state.tick,
      now = sec(STEP * i);
    const quality =
      clip.conditions[state.mask === "lower" ? "lower" : "full"].quality[i];
    text("Stamp", now);
    text("Stage", t(quality));
    $("Stage").dataset.issue = quality !== "ok";
    $("Time").value = i;
    $("Prev").disabled = i === 0;
    $("Next").disabled = i >= rows[0].line.length - 1;
    let description = t(state.clip) + " · " + now + " · " + t(quality);
    $("Image").setAttribute("aria-label", description);
    $("Rails").parentNode.style.setProperty(
      "--cursor",
      fraction((STEP * i) / (50 * clip.frames)),
    );
    all(".dl-now").forEach((node, index) => {
      const label = t(rows[index].line[i]);
      node.textContent = t("at") + " · " + now + " · " + label;
      description += " · " + tag(index) + " " + label;
    });
    all("#dlMini strong").forEach(
      (node, index) => (node.textContent = t(rows[index].line[i])),
    );
    $("Time").setAttribute("aria-valuetext", description);
    paint();
    remember();
  }
  function pause() {
    playing = false;
    clearInterval(clock);
    icon("Play", "play");
  }
  function play() {
    if (playing) {
      pause();
      return;
    }
    if (!media?.loaded) return;
    if (state.tick === rows[0].line.length - 1) {
      state.tick = 0;
      tick();
    }
    playing = true;
    icon("Play", "pause");
    clock = setInterval(() => {
      if (!media?.loaded || media.seeking) return;
      if (state.tick < rows[0].line.length - 1) {
        state.tick++;
        tick();
      }
      if (state.tick >= rows[0].line.length - 1) pause();
    }, 400);
  }
  function seek(n) {
    pause();
    state.tick = Math.max(0, Math.min(rows[0].line.length - 1, n));
    tick();
  }
  // Aggregation never treats phases as independent people. Mean of phase
  // rates, not pooled events. Quantiles are only shown for one offset.
  function mean(values) {
    if (!values.length || values.some((v) => !Number.isFinite(v))) return null;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }
  const labelCompare = () =>
    [0, 1]
      .map(
        (i) =>
          `<span class="dl-${tag(i)}"><b>${tag(i)}</b>${title(run(i))}</span>`,
      )
      .join("");
  function renderStudy() {
    const { mask, method, phase, threshold: q, scope } = state,
      data = study.results[mask],
      avg = scope === "mean";
    const row = (i, j) => {
      const a = data.byRun[run(i)];
      return a[j % a.length];
    };
    const select = (i, f) =>
      avg ? mean(phases.map((j) => f(row(i, j)))) : f(row(i, phase));
    const ev = (r) => r.events.methods[method],
      score = (r) => ev(r).byThreshold[q],
      action = (r) => r.clips.methods[method];
    const values = (fn) => [0, 1].map((i) => select(i, fn));
    const picks = [
      ["tp", (r) => score(r).tp],
      ["earlyFirst", (r) => ev(r).first.withinSecond],
      ["cannot", (r) => score(r).outcome.delivery],
    ];
    const common = [
      t(method),
      t(mask === "clear" ? "clear" : "maskedBand"),
      avg ? t("means") : t("phase") + " " + humanPhase(phase),
    ];
    text("Conditions", common.join(" · ") + " · tIoU ≥ 0." + q);
    text("ScopeLabel", common.join(" · "));
    $("Stats").innerHTML = `<div class="dl-pairLegend">${labelCompare()}</div>
 <div class="dl-summary">${picks
   .map(
     ([k, f]) => `<div><h3>${t(k)} <span>/ 61</span></h3>
 <div>${values(f)
   .map(
     (v, i) =>
       `<span class="dl-${tag(i)}"><b>${tag(i)}</b><strong>${dec(v)}</strong></span>`,
   )
   .join("")}</div></div>`,
   )
   .join("")}</div>
 <p>${t(avg ? "meanCaption" : "phaseCaption")} ${t("firstDef")}</p>`;
    all(".dl-pairLegend").forEach((el) => (el.innerHTML = labelCompare()));
    const active = document.activeElement?.dataset.offset;
    $("Shifts").innerHTML = phases
      .map((j) => {
        const nums = [0, 1].map((i) => score(row(i, j)).tp);
        return `<button type="button" data-offset="${j}" aria-pressed="${!avg && j === phase}" aria-label="${t("phase")} ${j + 1} · A ${nums[0]} · B ${nums[1]}">
  <span>${j + 1}</span><div class="dl-double">${nums.map((v, i) => `<i class="dl-${tag(i)}" style="width:${fraction(v / 61)}"></i>`).join("")}</div>
  <span>${nums.join(" / ")}</span></button>`;
      })
      .join("");
    if (active != null)
      $("Shifts").children[Number(active)].focus({ preventScroll: true });
    if (state.run === 0) text("Cross", t("clean"));
    else {
      const a = data.pairedToEven[state.run][method][q].phases;
      const agg = (k) => dec(avg ? mean(a.map((d) => d[k])) : a[phase][k]);
      text(
        "Cross",
        t("cross", {
          plus: agg("gained"),
          minus: agg("lost"),
          common: agg("both"),
        }),
      );
    }
    const gates = [
      "clock",
      "delivery",
      "pose",
      "decision",
      "response",
      "matched",
    ];
    $("Stages").innerHTML =
      `<div class="dl-stack" aria-hidden="true">${[0, 1].map((i) => `<div><b>${tag(i)}</b><div>${gates.map((k) => `<i data-gate="${k}" style="width:${fraction(select(i, (r) => score(r).outcome[k]) / 61)}"></i>`).join("")}</div></div>`).join("")}</div>
 <table><thead><tr><th scope="col">${t("metric")}</th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody>
 ${gates
   .map(
     (k) =>
       `<tr><th scope="row"><i data-gate="${k}"></i>${t(k === "pose" ? "poseGate" : k)}</th>${values(
         (r) => score(r).outcome[k],
       )
         .map((v) => `<td>${dec(v)}</td>`)
         .join("")}</tr>`,
   )
   .join("")}</tbody></table>`;
    const [a, b] = values((r) => score(r).holdRate).map(pct);
    text("Holds", t("heldNote", { a, b }));
    const metrics = [
      ...["nominal", "delivered", "usable", "restarts"].map((k) => [
        k,
        (r) => r.events[k],
      ]),
      ...[
        "held",
        "holdRate",
        "noDecision",
        "tp",
        "fp",
        "fn",
        "precision",
        "recall",
      ].map((k) => [
        k,
        (r) => score(r)[k],
        ["holdRate", "precision", "recall"].includes(k) ? pct : dec,
      ]),
      ["earlyFirst", (r) => ev(r).first.withinSecond],
      ["anyInFirstSecond", (r) => ev(r).anyInFirstSecond],
      ...["median", "p90", "early"].map((k) => [
        k,
        (r) => (avg && k !== "early" ? null : score(r).delayMS[k]),
      ]),
      ...["dailyAlarms", "dailyWithAlarm", "dailyPerReplayHour"].map((k) => [
        k,
        (r) => score(r)[k],
      ]),
    ];
    $("Metrics").innerHTML =
      `<table><thead><tr><th scope="col">${t("metric")}</th><th scope="col">A · ${title(1)}</th><th scope="col">B · ${title(state.run)}</th></tr></thead><tbody>
 ${metrics
   .map(
     ([k, f, format = dec]) =>
       `<tr data-metric="${k}"><th scope="row">${t(k)}</th>${values(f)
         .map((v) => `<td>${format(v)}</td>`)
         .join("")}</tr>`,
   )
   .join("")}</tbody></table>`;
    const groups = ["classFall", "sit", "kneel", "classPickup", "other"];
    const classes = [
      ["macro", (r) => action(r).focusRecall],
      ...groups.map((k, j) => [
        k,
        (r) => action(r).metrics[j].recall,
        " · n=" + action(row(0, 0)).metrics[j].support,
      ]),
    ];
    $("Class").innerHTML =
      classes
        .map(
          ([
            k,
            fn,
            support = "",
          ]) => `<div class="dl-classRow"><h3>${t(k)}<small>${support}</small></h3>
 ${values(fn)
   .map(
     (v, i) =>
       `<div class="dl-${tag(i)}"><b>${tag(i)}</b><span><i style="width:${fraction(v)}"></i></span><strong>${pct(v)}</strong></div>`,
   )
   .join("")}</div>`,
        )
        .join("") +
      `<p>${t("clipHolds")} · A ${dec(select(0, (r) => action(r).held))} · B ${dec(select(1, (r) => action(r).held))}</p>`;
  }
  function refresh() {
    clip = old.clips[state.clip];
    state.tick = Math.min(state.tick, Math.ceil(clip.frames / 4) - 1);
    rows = [1, state.run].map((k) =>
      series(
        examples,
        clip,
        state.clip,
        state.mask,
        state.method,
        k,
        state.phase,
        state.threshold,
      ),
    );
    for (const [id, k] of Object.entries({
      Example: "clip",
      Run: "run",
      Phase: "phase",
      Limit: "threshold",
    }))
      $(id).value = state[k];
    for (const [attribute, key] of [
      ["rule", "method"],
      ["scope", "scope"],
      ["mode", "mode"],
    ])
      all("[data-" + attribute + "]").forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset[attribute] === state[key]),
      );
    $("Mask").setAttribute("aria-pressed", state.mask === "lower");
    icon("Play", playing ? "pause" : "play");
    icon("Prev", "prev");
    icon("Next", "nextTick");
    renderTracks();
    if (state.mode === "pose" && state.trail === "on")
      $("Explanation").textContent += " " + t("past");
    renderStudy();
    if (!media || media.id !== state.clip || media.mode !== state.mode)
      openMedia();
    tick();
  }
  function update(changes) {
    pause();
    Object.assign(state, changes);
    refresh();
  }
  function wire() {
    function fold(open) {
      $("Customize").setAttribute("aria-expanded", open);
    }
    fold(location.hash === "#controls");
    $("Customize").onclick = () =>
      fold($("Customize").getAttribute("aria-expanded") !== "true");
    for (const link of all('a[href="#controls"]'))
      link.addEventListener("click", () => fold(true));
    $("Trail").onclick = () =>
      update({ trail: state.trail === "on" ? "off" : "on" });
    $("Reset").onclick = () => update(defaults);
    $("Example").onchange = (e) =>
      update({ clip: e.target.value, tick: focus[e.target.value] });
    $("Run").onchange = (e) => update({ run: Number(e.target.value) });
    $("Phase").onchange = (e) =>
      update({ phase: Number(e.target.value), scope: "phase" });
    $("Limit").onchange = (e) => update({ threshold: e.target.value });
    $("Mask").onclick = () =>
      update({ mask: state.mask === "clear" ? "lower" : "clear" });
    for (const [attribute, key] of [
      ["rule", "method"],
      ["scope", "scope"],
      ["mode", "mode"],
    ])
      all("[data-" + attribute + "]").forEach(
        (b) => (b.onclick = () => update({ [key]: b.dataset[attribute] })),
      );
    $("Shifts").onclick = (e) => {
      const btn = e.target.closest("[data-offset]");
      if (btn) update({ phase: Number(btn.dataset.offset), scope: "phase" });
    };
    for (const id of ["Truth", "Rails"])
      $(id).onclick = (e) => {
        const rail = e.target.closest(".dl-rail");
        if (!rail) return;
        const box = rail.getBoundingClientRect();
        seek(
          Math.floor((((e.clientX - box.left) / box.width) * clip.frames) / 4),
        );
      };
    $("MediaRetry").onclick = openMedia;
    $("Time").oninput = (e) => seek(Number(e.target.value));
    $("Play").onclick = play;
    $("Prev").onclick = () => seek(state.tick - 1);
    $("Next").onclick = () => seek(state.tick + 1);
    $("Start").onclick = () => seek(Math.ceil(clip.reference[0] / STEP));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
    });
    addEventListener("pagehide", () => {
      pause();
      clearTimeout(syncTimer);
      dispose();
    });
    addEventListener("pageshow", (e) => {
      if (e.persisted && ready) {
        state = read();
        refresh();
      }
    });
    addEventListener("popstate", () => {
      if (ready) {
        pause();
        state = read();
        refresh();
      }
    });
  }
  const target = location.hash;
  const nav = performance.getEntriesByType("navigation")[0];
  let requested =
    ["#study", "#actions", "#notes", "#example", "#controls"].includes(
      target,
    ) && nav?.type !== "back_forward";
  function align() {
    if (!ready || !requested || target !== location.hash) return;
    requestAnimationFrame(() => {
      if (requested && target === location.hash)
        document.getElementById(target.slice(1)).scrollIntoView();
    });
  }
  for (const name of ["pointerdown", "keydown", "wheel", "touchstart"])
    addEventListener(
      name,
      () => {
        requested = false;
      },
      { once: true, passive: true },
    );
  addEventListener("visionlanguage", () => {
    translate();
    align();
  });
  $("Share").onclick = async () => {
    pause();
    remember(true);
    const url = localURL().href;
    clearTimeout(toastTimer);
    try {
      await navigator.clipboard.writeText(url);
      text("Toast", t("copied"));
      toastTimer = setTimeout(() => text("Toast", ""), 2400);
    } catch {
      const box = document.createElement("input");
      box.type = "text";
      box.readOnly = true;
      box.value = url;
      box.setAttribute("aria-label", t("share"));
      $("Toast").replaceChildren(box);
      box.focus();
      box.select();
      box.onblur = () => box.remove();
    }
  };
  async function start() {
    failed = ready = false;
    $("Busy").querySelector("span").textContent = t("loading");
    $("Retry").hidden = true;
    $("Busy").hidden = false;
    $("Contents").hidden = true;
    try {
      [study, examples, old] = await Promise.all(Object.entries(SRC).map(json));
      if (
        study.stepMS !== STEP ||
        old.stepMS !== STEP ||
        old.mergeMS !== MERGE ||
        examples.plan !== study.plan
      )
        throw Error("Protocol mismatch");
      for (const key of KEYS)
        for (const mask of ["clear", "lower"])
          for (const k of RUNS)
            for (const phase of phases)
              for (const rule of ["instant", "trend"])
                series(examples, old.clips[key], key, mask, rule, k, phase, 3);
      ready = true;
      $("Busy").hidden = true;
      $("Contents").hidden = false;
      translate();
      align();
      document.fonts?.ready.then(align);
    } catch {
      ready = false;
      failed = true;
      dispose();
      $("Contents").hidden = true;
      $("Busy").hidden = false;
      $("Busy").querySelector("span").textContent = t("invalid");
      $("Retry").hidden = false;
    }
  }
  $("Retry").onclick = start;
  translate();
  wire();
  start();
})();
