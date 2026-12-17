import {
  detail,
  rate,
  moments,
  masked,
  strip,
  verified,
} from "./elapsed-core.js";
const cameraDigest = {
  17: "33f059939043e4ae984780c932dc0a98c30e0dd5537588dd48d3e85b09be0b11",
  24: "c8949f9bb03a73e4d05d2b90b3143df2fdcb20deae027edafffb07cb9f572939",
};
const namespace = "http://www.w3.org/2000/svg";
function path(parent, d, code) {
  const el = document.createElementNS(namespace, "path");
  el.setAttribute("d", d);
  if (code) el.setAttribute("class", code);
  parent.append(el);
}
export function ruler(key, s, word) {
  const row = document.getElementById("et" + key);
  const list = moments(s),
    mean = key === "Mean";
  const children = list.map(({ i, estimate, time }) => {
    const fraction = mean ? estimate : time;
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.step = i;
    b.style.left = fraction * 100 + "%";
    const label = word("clockLabel", {
      row: word(mean ? "assume" : "actual"),
      i: i + 1,
      n: list.length,
      m: Math.round(fraction * 1000),
    });
    b.ariaLabel = label;
    b.title = label;
    b.innerHTML = "<span>" + (i + 1) + "</span>";
    return b;
  });
  row.replaceChildren(...children);
  if (mean) {
    const diagram = document.getElementById("etRails");
    diagram.replaceChildren();
    for (const x of list) {
      const a = x.estimate * 1000,
        b = x.time * 1000;
      path(
        diagram,
        "M" + a + " 0C" + a + " 49 " + b + " 51 " + b + " 100",
        "etJoin",
      );
    }
  }
}
export function scene({ $, word, current, move }) {
  const canvas = $("Photo"),
    ctx = canvas.getContext("2d");
  let serial = 0,
    controller,
    image = null,
    pending = "",
    playing = false,
    task = 0;
  function draw() {
    const { s, report } = current();
    const { tick, meanMs, timeMs } = detail(s);
    const fromReport = (report.start + tick / 6).toFixed(3);
    $("Stamp").textContent = "F2C" + s.cam + "  /  " + fromReport + " s";
    $("ImgState").textContent = word(
      strip(s) ? "masked" : masked(s) ? "clearEdge" : "clear",
    );
    $("ImgState").classList.toggle("on", strip(s));
    $("FieldValue").textContent =
      s.step === 0
        ? word("start")
        : word("nextGap", { index: s.step, n: rate(s) });
    $("MeanGap").textContent = meanMs === null ? "—" : meanMs + " ms";
    $("TimeGap").textContent = timeMs === null ? "—" : timeMs + " ms";
    const state = s.step === 0 ? "startPoint" : "axesHint";
    $("Hint").textContent = word(state);
    $("Prev").disabled = s.step === 0;
    $("Next").disabled = s.step === rate(s);
    $("Play").disabled = $("Zoom").disabled = !image;
    $("Zoom").setAttribute("aria-pressed", String(s.zoom));
    $("Zoom").title = $("Zoom").ariaLabel = word(s.zoom ? "fit" : "zoom");
    $("Zoom").querySelector("span").textContent = word(s.zoom ? "fit" : "zoom");
    for (const b of $("Lines").querySelectorAll("[data-step]")) {
      const selected = +b.dataset.step === s.step;
      b.setAttribute("aria-pressed", String(selected));
    }
    Array.from($("Rails").children).forEach((el, i) =>
      el.classList.toggle("current", i === s.step),
    );
    canvas.setAttribute(
      "aria-label",
      word(image ? "alt" : "placeholder", {
        cam: s.cam,
        time: fromReport,
        mask: word(strip(s) ? "masked" : masked(s) ? "clearEdge" : "clear"),
      }),
    );
    ctx.fillStyle = "#091826";
    ctx.fillRect(0, 0, 1536, 864);
    if (!image || image.dataset.cam !== s.cam) return;
    // The source atlas is a 4×4 grid. Cell 6 is the left scoring endpoint.
    const idx = tick + 6;
    ctx.save();
    if (s.zoom) {
      ctx.scale(2, 2);
      const offset = s.cam === "24" ? [270, 203] : [0, 216];
      ctx.translate(-offset[0], -offset[1]);
    }
    ctx.drawImage(
      image,
      (idx % 4) * 768,
      Math.floor(idx / 4) * 432,
      768,
      432,
      0,
      0,
      1536,
      864,
    );
    if (strip(s)) {
      ctx.fillStyle = "rgb(114 114 114)";
      for (let j = 0; j < 6; j++)
        ctx.fillRect((128 + j * 320) * 0.8, 0, 64 * 0.8, 864);
    }
    ctx.restore();
  }
  function playLabel() {
    $("Play").setAttribute("aria-pressed", String(playing));
    $("Play").ariaLabel = $("Play").title = word(playing ? "stop" : "play");
    $("Play").querySelector("span").textContent = word(
      playing ? "stop" : "play",
    );
  }
  function pause() {
    cancelAnimationFrame(task);
    playing = false;
    playLabel();
  }
  function play() {
    if (playing) return pause();
    if (!image) return;
    let { s } = current();
    if (s.step === rate(s)) {
      move("step", 0, true);
      s = current().s;
    }
    const frames = moments(s),
      initial = frames[s.step].time,
      opened = performance.now();
    playing = true;
    playLabel();
    const step = (now) => {
      if (!playing) return;
      const index = current().s.step;
      if (
        index + 1 < frames.length &&
        initial + (now - opened) / 4000 >= frames[index + 1].time
      )
        move("step", index + 1, true);
      if (current().s.step >= frames.length - 1) return pause();
      task = requestAnimationFrame(step);
    };
    task = requestAnimationFrame(step);
  }
  async function read() {
    const id = current().s.cam;
    if (image?.dataset.cam === id || pending === id) return;
    const ticket = ++serial;
    image = null;
    pending = id;
    controller?.abort();
    controller = new AbortController();
    $("Media").setAttribute("aria-busy", "true");
    $("ImageFail").hidden = true;
    draw();
    try {
      const bytes = await verified(
        "media/bands-" + id + ".jpg",
        cameraDigest[id],
        controller.signal,
      );
      if (ticket !== serial) return;
      const img = new Image();
      const object = URL.createObjectURL(
        new Blob([bytes], { type: "image/jpeg" }),
      );
      try {
        img.src = object;
        await img.decode();
      } finally {
        URL.revokeObjectURL(object);
      }
      if (img.naturalWidth !== 3072 || img.naturalHeight !== 1728)
        throw Error("Preview size changed");
      if (ticket !== serial) return;
      img.dataset.cam = id;
      image = img;
    } catch {
      if (ticket === serial) $("ImageFail").hidden = false;
    } finally {
      if (ticket === serial) {
        pending = "";
        $("Media").setAttribute("aria-busy", "false");
        draw();
      }
    }
  }
  $("MediaRetry").onclick = read;
  $("Play").onclick = play;
  $("Prev").onclick = () => move("step", current().s.step - 1);
  $("Next").onclick = () => move("step", current().s.step + 1);
  $("Zoom").onclick = () => move("zoom");
  $("Lines").addEventListener("keydown", (e) => {
    const target = e.target.closest("[data-step]");
    if (!target || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key))
      return;
    e.preventDefault();
    const n =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? rate(current().s)
          : Number(target.dataset.step) + (e.key === "ArrowRight" ? 1 : -1);
    move("step", n);
    target.parentElement.children[current().s.step].focus({
      preventScroll: true,
    });
  });
  $("Lines").addEventListener("click", (e) => {
    const target = e.target.closest("[data-step]");
    if (target) {
      target.focus({ preventScroll: true });
      move("step", Number(target.dataset.step));
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("pagehide", pause);
  return { draw, read, pause };
}
