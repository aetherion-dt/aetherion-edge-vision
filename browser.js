// One controller owns the input. URLs describe a public sample only.
(() => {
  "use strict";
  const runtime = new URL(
    "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/",
  );
  const UI = window.CameraUI,
    R = window.CameraReview,
    D = window.CameraDraw;
  const { $, word, lang } = UI;
  const p = new URL(location.href).searchParams;
  const local = runtime.origin === location.origin;
  $("camLab").dataset.local = String(local);
  if (p.get("study") === "torso") {
    import("./torso-view.js")
      .then((api) => api.open(local))
      .catch(() => {
        $("camSplash").hidden = false;
        $("camSplash").textContent = word("noSample") + " ";
        const a = document.createElement("a");
        a.href = "browser.html?model=multi&lang=" + lang();
        a.textContent = word("title");
        $("camSplash").append(a);
      });
    return;
  }
  let onStudy = p.get("study") === "crop";
  window.addEventListener("popstate", () => {
    if (
      (new URL(location.href).searchParams.get("study") === "crop") !==
      onStudy
    )
      location.reload();
  });
  if (onStudy) {
    import("./camera-study.js")
      .then((m) =>
        m.open((url, previous) => {
          onStudy = false;
          start(url.searchParams, previous);
        }),
      )
      .catch(() => {
        $("camSplash").hidden = false;
        $("camSplash").textContent = word("noSample") + " ";
        const a = document.createElement("a");
        a.href = "browser.html?model=multi&lang=" + lang();
        a.textContent = word("title");
        $("camSplash").append(a);
      });
    return;
  }
  start(p);
  function start(params, studyLink) {
    const s = R.start(window.cameraClips, params);
    const v = {
      input: "sample",
      preview: false,
      poster: null,
      layout: s.grid === "full" ? "two" : s.grid,
      side:
        s.pair && ["both", "a", "b"].includes(params.get("panes"))
          ? params.get("panes")
          : "split",
      divider:
        s.pair && /^\d{1,2}$/.test(params.get("line"))
          ? R.clamp(+params.get("line"), 3, 97)
          : 50,
      last: null,
      markers: [],
      session: false,
      duration: 0,
      engine: "",
      phase: "",
      phaseIndex: 0,
      playing: false,
      ended: false,
      notice: "",
      error: "",
      scrub: false,
    };
    const view = UI.build(s, v);
    function translate() {
      view.localize();
      if (studyLink) {
        studyLink.searchParams.set("lang", lang());
        $("camStudy").href = studyLink.href;
      }
    }
    let generation = 0,
      controller = null,
      previewImage = null,
      linkTimer,
      noticeTimer;
    function discard() {
      generation++;
      controller?.close();
      controller = null;
      if (previewImage) {
        previewImage.onload = previewImage.onerror = null;
        previewImage.removeAttribute("src");
        previewImage = null;
      }
      clearTimeout(noticeTimer);
      $("feedback").hidden = true;
      $("feedback").textContent = "";
      $("file").value = "";
      Object.assign(v, {
        input: "sample",
        session: false,
        preview: false,
        poster: null,
        last: null,
        phase: "",
        playing: false,
        engine: "",
        duration: 0,
        markers: [],
        error: "",
        notice: "",
        ended: false,
        scrub: false,
      });
    }
    function clear(reason = "stopped") {
      discard();
      if (reason === "stopped") v.notice = reason;
      else v.error = reason;
      view.form();
      view.present();
    }
    function preview() {
      discard();
      const ticket = generation;
      v.preview = true;
      view.form();
      view.present();
      const img = new Image();
      previewImage = img;
      img.onload = () => {
        if (ticket !== generation) return;
        v.poster = img;
        view.form();
        view.present();
      };
      img.onerror = () => {
        if (ticket === generation) clear("noSample");
      };
      img.src = UI.clip(s.clip).poster;
    }
    function launch(kind, file) {
      discard();
      const ticket = generation;
      v.input = kind;
      v.session = true;
      v.phase =
        kind === "sample"
          ? "sampleLoading"
          : kind === "camera"
            ? "request"
            : "video";
      view.form();
      view.present();
      const sync =
        (fn) =>
        (...a) => {
          if (ticket === generation) fn(...a);
        };
      controller = CameraPlayer.create(
        { kind, file, clip: UI.clip(s.clip) },
        s,
        {
          phase: sync((key, index) => {
            v.phase = key;
            v.phaseIndex = index;
            view.state();
          }),
          ready: sync(({ duration, engine }) => {
            v.duration = duration;
            v.engine = engine;
            view.form();
            view.state();
          }),
          status: sync(({ key, playing, ended }) => {
            v.phase = "";
            v.notice = key;
            v.playing = playing;
            v.ended = ended;
            view.state();
          }),
          failed: sync((reason) => clear(reason)),
          reset: sync(() => {
            v.markers = [];
          }),
          draw: sync((packet) => {
            v.last = packet;
            v.phase = "";
            v.markers.push(R.markers(packet.result));
            if (v.markers.length > 40) v.markers.shift();
            view.render();
            view.board();
          }),
        },
      );
      controller.boot();
      const viewer = $("viewer");
      if (
        viewer.getBoundingClientRect().bottom < 128 ||
        viewer.getBoundingClientRect().top > innerHeight - 80
      )
        viewer.scrollIntoView({ block: "start", behavior: "instant" });
    }
    function address(t = s.at) {
      const href = new URL(R.link(s, lang(), t), location.href);
      if (s.pair && v.side !== "split") href.searchParams.set("panes", v.side);
      if (s.pair && v.divider !== 50)
        href.searchParams.set("line", String(v.divider));
      return href;
    }
    function replaceURL(t) {
      if (v.input !== "sample") return;
      try {
        const current = address(t);
        if (current.href !== location.href)
          history.replaceState(history.state, "", current);
      } catch {}
    }
    function record() {
      // A pointer or keyboard gesture can fire many events in Safari.
      clearTimeout(linkTimer);
      if (v.input === "sample") linkTimer = setTimeout(() => replaceURL(), 300);
    }
    function setup(changes) {
      Object.assign(s, changes);
      if (!R.locality(s) && s.paint === "skeleton") s.paint = "overlay";
      if (!R.canProbe(s)) s.motion = false;
      if (!R.canGrid(s)) s.grid = "full";
      const task = R.family(s.model);
      if (!UI.clip(s.clip)?.tasks.includes(task))
        s.clip = s.model === "fall" ? "backward" : R.families[task].first;
      v.side = "split";
      v.divider = 50;
      preview();
      view.populate();
      record();
    }
    function changeArea(changes, examine = false) {
      Object.assign(s, changes);
      s.inspect = examine;
      if (v.last) {
        v.phase = examine ? "checking" : "first";
        view.form();
        view.state();
        controller.redraw(examine);
      } else {
        view.form();
        view.present();
      }
      record();
    }
    function chooseCenter(x, y) {
      if (s.grid !== "full" || !view.snapshot()) return;
      const scale = Math.max(2, s.zoom);
      const edge = 0.5 / scale,
        limit = (n) => +R.clamp(n, edge, 1 - edge).toFixed(4);
      changeArea({ cx: limit(x), cy: limit(y), zoom: scale });
    }
    $("tasks").onclick = (e) => {
      const id = e.target.closest("[data-task]")?.dataset.task;
      if (!id || R.family(s.model) === id) return;
      const f = R.families[id];
      setup({
        model: f.modes[0],
        clip: f.first,
        pair: false,
        at: 0,
        cx: 0.5,
        cy: 0.5,
        zoom: 1,
        grid: "full",
        inspect: false,
        paint: "overlay",
      });
    };
    $("mode").onchange = () => {
      const model = $("mode").value;
      const changes =
        R.family(model) === R.family(s.model)
          ? {}
          : { zoom: 1, cx: 0.5, cy: 0.5, grid: "full" };
      setup({ ...changes, model, pair: false, at: 0, inspect: false });
    };
    $("example").onchange = () =>
      setup({
        clip: $("example").value,
        at: 0,
        cx: 0.5,
        cy: 0.5,
        zoom: 1,
        inspect: false,
      });
    $("pair").onchange = () =>
      setup({ pair: $("pair").checked, grid: "full", inspect: false });
    $("engine").onchange = () => setup({ engine: $("engine").value });
    $("pace").onchange = () => {
      s.fixed = $("pace").value === "five";
      if (v.last) changeArea({});
      else if (v.session) setup({ fixed: s.fixed });
      else {
        view.form();
        record();
      }
    };
    $("motion").onchange = () => changeArea({ motion: $("motion").checked });
    $("zoom").onchange = () =>
      changeArea({
        zoom: 1,
        cx: 0.5,
        cy: 0.5,
        grid: $("zoom").checked ? v.layout : "full",
      });
    $("layout").onchange = () => {
      v.layout = $("layout").value;
      changeArea({ grid: v.layout });
    };
    $("paint").onclick = (e) => {
      const paint = e.target.closest("[data-paint]")?.dataset.paint;
      if (!paint) return;
      s.paint = paint;
      view.form();
      view.render();
      view.state();
      record();
    };
    $("modelView").onclick = (e) => {
      const side = e.target.closest("[data-camera]")?.dataset.camera;
      if (!side) return;
      v.side = side;
      view.render();
      record();
    };
    $("divider").oninput = (e) => {
      v.divider = Number(e.target.value);
      view.render();
      record();
    };
    $("region").onclick = (e) => {
      const z = +e.target.closest("[data-zoom]")?.dataset.zoom;
      if (!z || s.zoom === z) return;
      const limit = (x) => R.clamp(x, 0.5 / z, 1 - 0.5 / z);
      changeArea({ zoom: z, cx: limit(s.cx), cy: limit(s.cy) });
    };
    $("resetMap").onclick = () => changeArea({ cx: 0.5, cy: 0.5 });
    $("mapPick").onclick = (e) => {
      const shot = view.snapshot();
      if (!shot) return;
      const [x, y] = e.detail ? D.coordinates($("mini"), shot, e) : [0.5, 0.5];
      chooseCenter(x, y);
    };
    $("mapPick").onkeydown = (e) => {
      const step = e.shiftKey ? 0.1 : 0.025;
      const shift = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      }[e.key];
      if (!shift) return;
      e.preventDefault();
      chooseCenter(s.cx + shift[0], s.cy + shift[1]);
    };
    $("sample").onclick = () => launch("sample");
    $("openFile").onclick = () => $("file").click();
    $("file").onchange = (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (file) launch("file", file);
    };
    $("camera").onclick = () => launch("camera");
    $("stop").onclick = () => clear();
    $("pause").onclick = () => {
      if (v.last?.result.review) {
        s.inspect = false;
        record();
      }
      controller?.resume();
    };
    $("inspect").onclick = () => changeArea({}, true);
    function chooseTime(t) {
      if (!v.last || !v.duration) return;
      v.scrub = false;
      s.inspect = false;
      controller?.move(R.clamp(t, 0, v.duration - 0.001));
    }
    $("backStep").onclick = () => chooseTime(v.last.t - 0.2);
    $("nextStep").onclick = () => chooseTime(v.last.t + 0.2);
    $("playhead").oninput = (e) => {
      const t = +e.target.value;
      const firstMove = !v.scrub;
      // pause() updates controls synchronously. Protect the user's selection first.
      v.scrub = true;
      if (firstMove) controller?.pause();
      $("timecode").textContent = UI.time(t) + " / " + UI.time(v.duration);
      $("playhead").style.setProperty("--done", (t / v.duration) * 100 + "%");
    };
    $("playhead").onchange = (e) => chooseTime(+e.target.value);
    $("playhead").onpointercancel = () => {
      v.scrub = false;
      view.state();
    };
    $("share").onclick = async () => {
      if (v.input !== "sample") return;
      clearTimeout(linkTimer);
      const ticket = generation;
      const t = v.last?.t ?? s.at;
      const target = address(t);
      replaceURL(t);
      let ok = false;
      try {
        await navigator.clipboard.writeText(target.href);
        ok = true;
      } catch {}
      if (ticket !== generation) return;
      clearTimeout(noticeTimer);
      $("feedback").textContent = word(ok ? "copied" : "copyFailed");
      $("feedback").hidden = false;
      noticeTimer = setTimeout(() => ($("feedback").hidden = true), 4200);
    };
    $("camGuide").onclick = () => {
      $("camRead").open = true;
    };
    window.addEventListener("pagehide", () => {
      clearTimeout(linkTimer);
      clear();
    });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) preview();
    });
    window.addEventListener("visionlanguage", translate);
    window.addEventListener("resize", () => view.render());
    $("camSplash").hidden = true;
    $("camReady").hidden = false;
    translate();
    if (studyLink) {
      $("viewer").setAttribute("tabindex", "-1");
      $("viewer").focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      launch("sample");
    } else preview();
    if (location.hash === "#camRead") $("camRead").open = true;
  }
})();
