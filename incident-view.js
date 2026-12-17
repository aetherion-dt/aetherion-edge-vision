import { t, actor, seconds, channel, route } from "./incident-copy.js";
import { $, when, frameAt, localize, drawLayer } from "./incident-board.js";

const guideRow = (key, content, tone = "") =>
  `<div class="ix-stat ${tone}"><small>${key}</small><b>${content}</b></div>`;
const summary = (a, b) => `<div class="ix-stats">${a}${b}</div>`;
const player = () => `<header class="ix-head">
 <button type="button" id="ixBack" autofocus><span aria-hidden="true">←</span><span data-ix="return"></span></button>
 <h2 id="ixTitle"></h2><span id="ixMode"></span></header>
 <div class="ix-frame">
  <section>
   <div class="ix-movie">
    <video muted playsinline disablepictureinpicture preload="auto" aria-hidden="true"></video>
    <canvas width="1280" height="720" aria-hidden="true"></canvas>
    <div class="ix-cover" role="status" data-ix="loading"></div>
    <div class="ix-camera" id="ixChannel"></div><time id="ixTime"></time>
   </div>
   <div class="ix-controls">
     <div class="ix-position"><input type="range" min="0" step="1" id="ixFrame" data-ix-label="viewTime"><span class="ix-ticks"></span></div>
     <div class="ix-transport">
       <button type="button" id="ixPlay"></button>
       <button type="button" data-skip="-10" data-ix-label="earlier">−0.5 s</button>
       <button type="button" data-skip="-1" data-ix-label="prev">‹</button>
       <button type="button" data-skip="1" data-ix-label="next">›</button>
       <button type="button" data-skip="10" data-ix-label="later">+0.5 s</button>
       <button type="button" id="ixLayer" aria-pressed="true"></button>
     </div>
     <div class="ix-marks" role="group" data-ix-label="jump"></div>
   </div>
  </section>
  <aside class="ix-reason"><div class="ix-over"><span id="ixFlag"></span><span id="ixNow"></span></div>
   <h3 id="ixClaim" aria-live="polite"></h3>
   <div id="ixFigures"></div>
   <p id="ixText"></p>
   <a id="ixDeep" target="_blank" rel="noopener"></a>
  </aside>
 </div>
 <footer class="ix-foot"><a id="ixSource" target="_blank" rel="noopener"></a><span data-ix="lab"></span></footer>`;

export function createInspector(dlg, { close, media, meta, local }) {
  const find = (key) => $(dlg, "#ix" + key);
  let entry = null,
    video,
    canvas,
    frame,
    max,
    selected,
    cover,
    bounds;
  let requested = 0,
    seq = 0,
    tick = 0,
    show = true,
    cutoff = 0.5,
    rendered = "";

  function reset() {
    ++seq;
    cancelAnimationFrame(tick);
    entry = null;
    if (video) {
      video.onerror =
        video.onloadedmetadata =
        video.onseeked =
        video.onloadeddata =
        video.onended =
          null;
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    delete dlg.dataset.at;
    delete dlg.dataset.frame;
    dlg.replaceChildren();
    video = null;
    canvas = null;
    cover = null;
    bounds = null;
  }
  function figures(box) {
    const { clip, data } = entry;
    const metrics = find("Figures"),
      claim = find("Claim"),
      note = find("Text"),
      link = find("Deep");
    const set = (title, html, text) => {
      claim.textContent = title;
      metrics.innerHTML = html;
      note.textContent = text;
    };
    link.hidden = true;
    link.removeAttribute("href");
    if (!box) {
      set(
        t("around"),
        `<button type="button" id="ixResume">↺ ${t("toEvent")}</button>`,
        t("aroundDesc"),
      );
      find("Resume").onclick = () => seek(selected);
      return;
    }
    if (!entry.saved) {
      set(
        entry.net,
        summary(
          guideRow(t("count"), entry.count),
          guideRow(t("threshold"), entry.limit),
        ),
        (entry.exact ? "" : t("near") + " ") + t("liveHelp"),
      );
      return;
    }
    link.hidden = false;
    link.href = route(clip, frame);
    link.textContent = t("more_" + clip) + " ↗";
    if (clip === "bridge") {
      const row = data.examples[frame / 20];
      const groups = row.models.newppe;
      const before = groups.full.evidence[0],
        after = groups.focus.evidence[0];
      set(
        t(after[0] ? "hatYes" : "hatNo"),
        `<div class="ix-compare">${["full", "crop"].map((k, i) => `<div><small>${t(k)}</small><canvas width="300" height="300" aria-hidden="true"></canvas><b>${i === 1 && after[0] ? t("hat") + " · " + after[0][0].toFixed(2) : t("hold")}</b></div>`).join("")}</div><small>YOLO26s PPE</small>`,
        t("hatHint"),
      );
      const source = document.createElement("canvas");
      source.width = video.videoWidth;
      source.height = video.videoHeight;
      source.getContext("2d").drawImage(video, 0, 0);
      const pixels = source
        .getContext("2d")
        .getImageData(0, 0, source.width, source.height);
      metrics
        .querySelectorAll("canvas")
        .forEach((out, i) =>
          window.FocusDraw.closeup(
            out,
            pixels,
            row,
            0,
            i ? "focus" : "full",
            false,
            i ? after : before,
          ),
        );
      source.width = 1;
    } else if (clip === "windsor") {
      const evidence = data.windsor.find((x) => x.frame === frame);
      const det = [...evidence.boxes].sort((a, b) => b.iou - a.iou)[0];
      const hit = det.score >= 0.25;
      set(
        t(hit ? "fireYes" : "fireNo"),
        `<canvas class="ix-zoom" width="600" height="214" aria-hidden="true"></canvas>` +
          summary(
            guideRow(
              t("bestScore") + " ≥ 0.25",
              det.score.toFixed(3),
              hit ? "ix-pass" : "ix-miss",
            ),
            guideRow("IoU ≥ 0.50", det.iou.toFixed(3), "ix-pass"),
          ),
        t("fireNotes"),
      );
      const out = metrics.querySelector("canvas"),
        ctx = out.getContext("2d");
      const [x, y, r, b] = evidence.reference,
        dx = Math.min(0.48, (r - x) * 3.5),
        dy = (((dx * 214) / 600) * 16) / 9;
      const ox = (x + r - dx) / 2,
        oy = (y + b - dy) / 2;
      for (const from of [video, canvas]) {
        const w = from.videoWidth || from.width,
          h = from.videoHeight || from.height;
        ctx.drawImage(from, ox * w, oy * h, dx * w, dy * h, 0, 0, 600, 214);
      }
    } else if (clip === "tipper") {
      const m = data.tipper.models;
      const cells = m.map((x, i) =>
        guideRow(
          i ? "YOLO26n" : "YOLO11n",
          x.iou.toFixed(4) +
            "<small>" +
            t(x.iou >= cutoff ? "match" : "miss") +
            "</small>",
          x.iou >= cutoff ? "ix-pass" : "ix-miss",
        ),
      );
      set(
        t("truckTitle"),
        summary(...cells) +
          `<div class="ix-threshold"><small>${t("cutoff")} · IoU</small><div class="ix-buttons">${[0.5, 0.49].map((v) => `<button data-cut="${v}" aria-pressed="${v === cutoff}">${v.toFixed(2)}</button>`).join("")}</div></div>`,
        t("truckNote"),
      );
      link.href += "&iou=" + Math.round(cutoff * 100);
      for (const el of metrics.querySelectorAll("button")) {
        el.onclick = () => {
          const val = el.dataset.cut;
          cutoff = Number(val);
          figures(true);
          $(metrics, 'button[data-cut="' + val + '"]').focus({
            preventScroll: true,
          });
        };
      }
    } else {
      const starts = data.backward.startsMS;
      set(
        t("poseTitle"),
        `<div class="ix-skeleton"><canvas width="384" height="216" aria-hidden="true"></canvas></div>` +
          summary(
            ...["trend", "instant"].map((k, i) =>
              guideRow(
                t(i ? "instant" : "history"),
                seconds(starts[k] / 1000),
                frame * 50 >= starts[k] ? "ix-pass" : "",
              ),
            ),
          ),
        t("poseNote"),
      );
      const ctx = metrics.querySelector("canvas").getContext("2d");
      drawLayer(ctx, entry, frame, true);
    }
  }
  function controls() {
    const paused = video.paused;
    const known =
      paused &&
      !video.seeking &&
      bounds.includes(frame) &&
      video.readyState >= 2;
    find("Play").textContent = paused ? "▶" : "Ⅱ";
    find("Play").setAttribute("aria-label", t(paused ? "start" : "pause"));
    const slider = find("Frame");
    slider.value = frame;
    slider.setAttribute("aria-valuetext", when(frame));
    slider.style.setProperty("--fill", (frame / max) * 100 + "%");
    find("Time").textContent = when(frame);
    find("Now").textContent = when(frame);
    find("Layer").textContent = t(show ? "raw" : "show");
    find("Layer").setAttribute("aria-pressed", String(show));
    find("Layer").disabled = !known || (!entry.saved && !entry.draws.length);
    for (const el of dlg.querySelectorAll("[data-skip]"))
      el.disabled = +el.dataset.skip < 0 ? frame === 0 : frame === max;
    for (const el of dlg.querySelectorAll("[data-ms]"))
      el.setAttribute(
        "aria-pressed",
        String(known && frame === +el.dataset.ms),
      );
    find("Flag").textContent = known
      ? entry.saved
        ? t("here")
        : t(entry.exact ? "actual" : "approx")
      : t("around");
    const tag = known ? frame + "-" + show : "context";
    dlg.dataset.at = known ? "event" : "context";
    dlg.dataset.frame = frame;
    if (tag !== rendered) {
      drawLayer(canvas.getContext("2d"), entry, frame, show && known);
      figures(known);
      rendered = tag;
    }
  }
  function playerUpdate() {
    if (!entry || video.seeking || video.readyState < 2) return;
    const n = Math.min(
      max,
      Math.max(0, Math.floor(video.currentTime * 20 + 0.0001)),
    );
    if (video.paused && requested !== null && n !== requested) return;
    frame = n;
    cover.hidden = true;
    $(dlg, ".ix-controls").inert = false;
    controls();
  }
  function seek(n) {
    if (!entry || video.readyState < 1) return;
    video.pause();
    cancelAnimationFrame(tick);
    requested = frame = Math.min(max, Math.max(0, n));
    const target = frameAt(video, frame);
    drawLayer(canvas.getContext("2d"), entry, frame, false);
    if (Math.abs(video.currentTime - target) > 0.001)
      video.currentTime = target;
    if (video.seeking) {
      controls();
    } else {
      rendered = "";
      playerUpdate();
    }
  }
  function labels() {
    if (!entry) return;
    localize(dlg);
    const { saved, clip, index } = entry;
    find("Title").textContent = saved
      ? actor(clip)
      : local(clip) + " · " + local(entry.type);
    find("Mode").textContent = t(saved ? "pre" : "liveEvent");
    find("Channel").textContent = channel(index);
    const credit = find("Source");
    credit.href = meta[clip].source;
    credit.textContent = meta[clip].by + " · " + meta[clip].license + " ↗";
    const marks = $(dlg, ".ix-marks");
    marks.replaceChildren();
    marks.setAttribute("aria-label", t(saved ? "jump" : "toEvent"));
    for (const stamp of bounds) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.ms = stamp;
      btn.textContent =
        (stamp === entry.frame ? t("stamp") + " · " : "") + when(stamp);
      btn.onclick = () => {
        selected = stamp;
        seek(stamp);
      };
      marks.append(btn);
    }
    rendered = "";
    if (video.readyState >= 2) controls();
  }
  function play() {
    if (!entry) return;
    if (!video.paused) {
      seek(Math.floor(video.currentTime * 20));
      return;
    }
    if (frame === max) video.currentTime = 0;
    requested = null;
    const nonce = seq;
    const update = () => {
      if (nonce !== seq || !entry) return;
      playerUpdate();
      if (!video.paused) tick = requestAnimationFrame(update);
    };
    video.play().then(update, (reason) => {
      if (reason.name === "AbortError" && video?.paused) return;
      if (nonce === seq && entry) fail();
    });
  }
  function fail() {
    cancelAnimationFrame(tick);
    dlg.dataset.at = "error";
    delete dlg.dataset.frame;
    $(dlg, ".ix-controls").inert = true;
    cover.hidden = false;
    cover.textContent = t("unavailable");
    for (const el of dlg.querySelectorAll(
      ".ix-controls button,.ix-controls input",
    ))
      el.disabled = true;
    drawLayer(canvas.getContext("2d"), entry, frame, false);
    find("Figures").replaceChildren();
    find("Claim").textContent = t("unavailable");
    find("Text").textContent = "";
    find("Deep").hidden = true;
  }
  function open(item) {
    reset();
    entry = item;
    selected = frame = item.frame;
    max = 1;
    requested = null;
    show = true;
    cutoff = 0.5;
    bounds = item.marks || [frame];
    dlg.dataset.at = "loading";
    dlg.innerHTML = player();
    const controls = dlg.querySelector(".ix-controls");
    controls.inert = true;
    find("Layer").disabled = true;
    video = $(dlg, "video");
    canvas = $(dlg, "canvas");
    cover = $(dlg, ".ix-cover");
    find("Back").onclick = () => close();
    find("Back").focus({ preventScroll: true });
    find("Play").onclick = play;
    find("Frame").oninput = (e) => seek(+e.target.value);
    find("Layer").onclick = () => {
      show = !show;
      controls();
    };
    for (const el of dlg.querySelectorAll("[data-skip]"))
      el.onclick = () => seek(frame + Number(el.dataset.skip));
    video.muted = true;
    video.onloadedmetadata = () => {
      max = Math.max(1, Math.round(video.duration * 20) - 1);
      if (!Number.isFinite(max) || entry.frame > max) {
        fail();
        return;
      }
      find("Frame").max = max;
      $(dlg, ".ix-ticks").replaceChildren(
        ...bounds.map((n) => {
          const b = document.createElement("i");
          b.style.left = (n * 100) / max + "%";
          return b;
        }),
      );
      seek(frame);
    };
    video.onloadeddata = video.onseeked = playerUpdate;
    video.onended = () => seek(max);
    video.onerror = fail;
    labels();
    video.src = media(entry.clip);
    video.load();
    if (item.pose && !item.pose.complete) {
      const current = seq;
      item.pose.decode().then(
        () => {
          if (current === seq && entry) {
            rendered = "";
            playerUpdate();
          }
        },
        () => {},
      );
    }
  }
  return { open, close: reset, localize: labels };
}
