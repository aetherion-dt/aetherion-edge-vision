import { t, actor, seconds, channel, clips, guide } from "./incident-copy.js";
export const $ = (root, selector) => root.querySelector(selector);
export const when = (n) => seconds(n / 20);
export const frameAt = (video, n) =>
  Math.min((n + 0.25) / 20, Math.max(0, video.duration - 0.008));
export const fmt = (n) =>
  n > 0 ? "+" + when(n) : n < 0 ? "−" + when(-n) : when(0);
export function localize(root) {
  for (const node of root.querySelectorAll("[data-ix]"))
    node.textContent = t(node.dataset.ix);
  for (const node of root.querySelectorAll("[data-ix-label]"))
    node.setAttribute("aria-label", t(node.dataset.ixLabel));
}
export function drawLayer(ctx, target, frame, show = true) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  if (!show) return;
  const { clip, data: d, pose } = target;
  const mark = (box, color, ref = false) => {
    const [x, y, r, b] = box;
    ctx.save();
    ctx.lineWidth = Math.max(2, w / 365);
    ctx.strokeStyle = color;
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 4;
    if (ref) ctx.setLineDash([w / 90, w / 165]);
    ctx.strokeRect(w * x, h * y, w * (r - x), h * (b - y));
    ctx.restore();
  };
  const green = "#43ffcf",
    gold = "#ffb449";
  if (!target.saved) {
    if (frame === target.frame && target.exact)
      target.draws.forEach((b) => mark(b, gold));
  } else if (clip === "bridge") {
    if (!d.bridge.some((x) => x.frame === frame)) return;
    const pic = d.examples[frame / 20];
    pic.slots.forEach(([, b], i) => {
      if (i > 0) return;
      const norm = (a) => a.map((p, j) => p / (j % 2 ? pic.height : pic.width));
      mark(norm(b), green);
      const head = pic.models.newppe.focus.evidence[i][0]?.[1];
      if (head) mark(norm(head), gold);
    });
  } else if (clip === "windsor") {
    const sample = d.windsor.find((s) => s.frame === frame);
    if (sample) {
      const best = [...sample.boxes].sort((a, b) => b.iou - a.iou)[0];
      mark(sample.reference, "white", true);
      mark(best.box, best.score >= 0.25 ? green : gold);
    }
  } else if (clip === "tipper" && frame === target.frame) {
    const { models, reference } = d.tipper;
    mark(models[0].box, green);
    mark(models[1].box, gold);
    mark(reference, "white", true);
  } else if (
    clip === "backward" &&
    target.marks.includes(frame) &&
    pose?.naturalWidth
  ) {
    const [a, b, c] = d.backward.tile,
      idx = frame / 4;
    ctx.drawImage(
      pose,
      (idx % c) * a,
      Math.floor(idx / c) * b,
      a,
      b,
      0,
      0,
      w,
      h,
    );
  }
}
function createTile(el, entry, media, show, issue) {
  const video = $(el, "video"),
    canvas = $(el, "canvas"),
    time = $(el, "time");
  let current = entry.frame;
  const stamp = () => {
    drawLayer(
      canvas.getContext("2d"),
      entry,
      current,
      show() && video.readyState >= 2 && !video.seeking,
    );
    time.textContent = when(current);
    el.dataset.frame = current;
  };
  const update = (offset = 0) => {
    current = entry.frame + offset;
    video.pause();
    if (video.readyState >= 1) {
      const time = frameAt(video, current);
      if (Math.abs(video.currentTime - time) > 0.001) video.currentTime = time;
    }
    stamp();
  };
  video.onloadedmetadata = () => update(current - entry.frame);
  video.onloadeddata = video.onseeked = stamp;
  video.onerror = () => {
    if (video.hasAttribute("src")) issue();
  };
  function load() {
    video.muted = true;
    video.playsInline = true;
    video.src = media(entry.clip);
    video.load();
  }
  function release() {
    video.pause();
    video.removeAttribute("src");
    video.load();
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  }
  return { load, update, release, stamp };
}
export function createBoard(host, { data, media, meta, present, toMonitor }) {
  const pose = new Image();
  const entries = clips.map((clip, index) => {
    const rows = data[clip],
      frame = Array.isArray(rows) ? rows[0].frame : rows.frame;
    const marks = Array.isArray(rows)
      ? rows.map((x) => x.frame)
      : clip === "backward"
        ? [frame, rows.startsMS.instant / 50]
        : [frame];
    return { clip, index, frame, marks, saved: true, data, pose };
  });
  const caseFor = (key) => entries.find((e) => e.clip === key);
  let offset = 0,
    show = true;
  const template = (entry) =>
    `<button type="button" data-clip="${entry.clip}" aria-haspopup="dialog" class="ix-tile"><video muted playsinline preload="auto" aria-hidden="true" disablepictureinpicture></video><canvas width="960" height="540" aria-hidden="true"></canvas><span class="ix-camera">${channel(entry.index)}</span><time></time><span class="ix-bottom"><span data-ix="title_${entry.clip}"></span><span aria-hidden="true">↗</span></span></button>`;
  const item = (entry) =>
    `<button type="button" class="ix-list-item" data-clip="${entry.clip}" aria-haspopup="dialog"><span class="ix-list-top"><span class="ix-dot"></span>${channel(entry.index)}<time>${when(entry.frame)}</time></span><b data-ix="topic_${entry.clip}"></b><span class="ix-caption" data-ix="cue_${entry.clip}"></span></button>`;
  host.innerHTML = `
 <header class="ix-top">
 <div><div class="ix-kicker"><span class="ix-presaved" data-ix="pre"></span> 04 CHANNELS</div>
 <h1 data-ix="desk"></h1><p data-ix="boardNote"></p></div>
 <div class="ix-switch"><button type="button" class="ix-accent" id="ixMonitor"><span data-ix="live"></span> <span aria-hidden="true">→</span></button></div>
 </header>
 <div class="ix-board-wrap">
 <section class="ix-views"><div class="ix-matrix">${entries.map(template).join("")}</div>
 <div class="ix-sync">
  <div class="ix-line"><b data-ix="timeline"></b><output for="ixOffset" id="ixValue"></output>
  <button type="button" id="ixReset"><i aria-hidden="true">↺</i> <span data-ix="reset"></span></button></div>
  <div class="ix-range"><span>−1 s</span><span class="ix-track"><input type="range" id="ixOffset" min="-20" max="20" step="1" value="0" data-ix-label="timeline"></span><span>+1 s</span></div>
  <small data-ix="timelineNote"></small>
 </div>
 </section>
 <aside class="ix-list">
 <div class="ix-line"><h2 data-ix="board"></h2><b class="ix-mini">04</b></div>
 <div class="ix-picks">${entries.map(item).join("")}</div>
 <div class="ix-buttons" role="group" data-ix-label="show"><button id="ixLayers" type="button" data-ix="marked" aria-pressed="true"></button><button id="ixOriginal" type="button" data-ix="original" aria-pressed="false"></button></div>
 <p data-ix="realNote"></p>
 </aside>
 </div>
 <p class="ix-fail" hidden role="status"></p>
 <footer class="ix-foot"><span data-ix="lab"></span><a id="ixGuide" rel="noopener" target="_blank" data-ix="method"></a></footer>
 <div class="ix-credits"></div>`;
  const fail = () => {
    const m = $(host, ".ix-fail");
    m.hidden = false;
    m.textContent = t("unavailable");
  };
  for (const entry of entries) {
    const metaItem = meta[entry.clip];
    const a = document.createElement("a");
    a.href = metaItem.source;
    a.rel = "noopener";
    a.target = "_blank";
    a.textContent =
      channel(entry.index) + " · " + metaItem.by + " · " + metaItem.license;
    $(host, ".ix-credits").append(a);
  }
  const tiles = [...host.querySelectorAll(".ix-tile")].map((el, i) =>
    createTile(el, entries[i], media, () => show, fail),
  );
  const trigger = (clip) => $(host, '.ix-tile[data-clip="' + clip + '"]');
  const setTime = (value) => {
    offset = value;
    $(host, "#ixOffset").value = offset;
    $(host, "#ixOffset").setAttribute("aria-valuetext", fmt(value));
    $(host, "#ixValue").textContent = fmt(value);
    tiles.forEach((x) => x.update(value));
  };
  function layer(v) {
    show = v;
    $(host, "#ixLayers").setAttribute("aria-pressed", String(v));
    $(host, "#ixOriginal").setAttribute("aria-pressed", String(!v));
    tiles.forEach((x) => x.stamp());
  }
  for (const el of host.querySelectorAll("[data-clip]")) {
    const item = caseFor(el.dataset.clip);
    el.onclick = () => present(item, el);
    const mark = (on) =>
      host
        .querySelectorAll("[data-clip]")
        .forEach((n) =>
          n.classList.toggle("ix-hot", on && n.dataset.clip === item.clip),
        );
    el.onpointerenter = el.onfocus = () => mark(true);
    el.onpointerleave = el.onblur = () => mark(false);
  }
  $(host, "#ixMonitor").onclick = toMonitor;
  $(host, "#ixOffset").oninput = (ev) => setTime(+ev.currentTarget.value);
  $(host, "#ixReset").onclick = () => setTime(0);
  $(host, "#ixLayers").onclick = () => layer(true);
  $(host, "#ixOriginal").onclick = () => layer(false);
  function labels() {
    localize(host);
    host.setAttribute("aria-label", t("desk"));
    $(host, "#ixGuide").href = guide();
    for (const item of entries) {
      trigger(item.clip).setAttribute(
        "aria-label",
        channel(item.index) + " · " + actor(item.clip) + " · " + t("open"),
      );
    }
  }
  function release() {
    tiles.forEach((t) => t.release());
  }
  function refresh() {
    tiles.forEach((t) => t.load());
    setTime(offset);
  }
  pose.onload = () => tiles[3].stamp();
  pose.onerror = fail;
  pose.src = "media/alert-pose-backward.png";
  labels();
  refresh();
  return {
    caseFor,
    trigger,
    visible: () => !host.hidden,
    hide() {
      host.hidden = true;
      release();
    },
    refresh,
    release,
    localize: labels,
  };
}
