// Local inputs never use a network URL. Frame history is bounded, anonymous
// block luma kept in this tab only. Release it when a source or timeline changes.
(() => {
  "use strict";
  const Z = ZoomCore,
    H = WarehouseCore,
    t = ZoomText,
    $ = (id) => document.getElementById("z" + id);
  function control(callbacks) {
    const video = $("Video"),
      file = $("File"),
      play = $("Play"),
      seek = $("Seek"),
      clock = $("Time");
    let active = "",
      generation = 0,
      source = null,
      blobURL,
      stream,
      queue = [],
      ticker = 0,
      firstFrame = 0,
      last = -1,
      lastBeat = -1,
      wanted = false,
      latest = -1,
      videoFrame = false;
    const isMoving = () => source === video && !video.paused && !video.ended;
    const clockText = (n) =>
      Math.floor(n / 60) +
      ":" +
      Math.floor(n % 60)
        .toString()
        .padStart(2, "0");
    function display() {
      const local = active === "file",
        film = source === video && local;
      $("Browse").hidden = !local;
      $("Connect").hidden = local || !!source;
      $("Halt").hidden = !source && !wanted;
      play.hidden = seek.hidden = clock.hidden = !film;
      play.textContent = t(isMoving() ? "pause" : "play");
      if (film) {
        const now = video.currentTime,
          lim = video.duration;
        seek.disabled = !(Number.isFinite(lim) && lim > 0);
        if (!seek.disabled) {
          seek.value = String(Math.round((now / lim) * 1000));
          clock.textContent = clockText(now) + " / " + clockText(lim);
        } else clock.textContent = clockText(now);
      }
    }
    function close() {
      ++generation;
      last = -1;
      latest = -1;
      lastBeat = -1;
      queue = [];
      wanted = false;
      source = null;
      videoFrame = false;
      cancelAnimationFrame(ticker);
      clearTimeout(firstFrame);
      for (const name of [
        "onerror",
        "onloadeddata",
        "onended",
        "onseeked",
        "onplaying",
        "onpause",
        "onwaiting",
      ])
        video[name] = null;
      video.pause();
      if (stream)
        for (const track of stream.getTracks()) {
          track.onended = null;
          track.onmute = null;
          track.stop();
        }
      stream = null;
      video.srcObject = null;
      video.removeAttribute("src");
      video.load();
      if (blobURL) URL.revokeObjectURL(blobURL);
      file.value = "";
      blobURL = null;
      display();
    }
    function lost(code = "disconnected") {
      close();
      callbacks.clear(code);
    }
    function imageOf(s) {
      const w = s.videoWidth || s.naturalWidth,
        h = s.videoHeight || s.naturalHeight;
      Z.check(w > 0 && h > 0);
      const scale = Math.min(1920 / w, 1080 / h);
      const pw = Math.max(1, Math.round(w * scale)),
        ph = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement("canvas");
      canvas.width = 1920;
      canvas.height = 1080;
      const g = canvas.getContext("2d", { willReadFrequently: true });
      g.fillStyle = "#101820";
      g.fillRect(0, 0, 1920, 1080);
      g.drawImage(
        s,
        Math.floor((1920 - pw) / 2),
        Math.floor((1080 - ph) / 2),
        pw,
        ph,
      );
      return {
        captured: performance.now(),
        image: canvas,
        rgb: H.rgb(g.getImageData(0, 0, 1920, 1080)),
      };
    }
    function external() {
      if (!source) return null;
      const frame = imageOf(source),
        at = source === video ? video.currentTime : null;
      let previous = null;
      if (at !== null) {
        for (const item of queue) {
          if (item.at > at - 0.06 || item.at < at - 2.5) continue;
          if (
            !previous ||
            Math.abs(at - item.at - 0.5) < Math.abs(at - previous.at - 0.5)
          )
            previous = item;
        }
        if (!queue.length || at - queue[queue.length - 1].at >= 0.105) {
          queue = queue.filter((v) => v.at >= at - 2.5).slice(-20);
          queue.push({ at, lum: Z.luma(frame.rgb) });
        }
      }
      last = at;
      return {
        ...frame,
        at,
        prior: previous?.lum || null,
        gap: previous ? Math.round((at - previous.at) * 1000) : null,
      };
    }
    function snapshot() {
      try {
        const frame = external();
        if (frame) callbacks.frame(frame);
      } catch {
        lost("mediaError");
      }
    }
    function heartbeat(id) {
      // A live stream can freeze while the media clock continues ticking.
      if (typeof video.requestVideoFrameCallback !== "function") return;
      videoFrame = true;
      const tick = (_, meta) => {
        if (id !== generation || !source) return;
        lastBeat = performance.now();
        latest = meta.mediaTime;
        video.requestVideoFrameCallback(tick);
      };
      video.requestVideoFrameCallback(tick);
    }
    function loop(id) {
      if (id !== generation || !source) return;
      if (
        active === "camera" &&
        lastBeat > 0 &&
        performance.now() - lastBeat > 3000
      )
        return lost();
      if (isMoving() && !video.seeking && video.readyState >= 2) {
        const now = video.currentTime;
        if (!videoFrame && now !== latest) {
          latest = now;
          lastBeat = performance.now();
        }
        if (now - last >= 0.11 || last < 0) {
          if (callbacks.ready()) snapshot();
          else if (!queue.length || now - queue[queue.length - 1].at >= 0.13) {
            try {
              external();
            } catch {
              return lost();
            }
          }
          display();
        }
      }
      if (id === generation) ticker = requestAnimationFrame(() => loop(id));
    }
    function bind(id) {
      video.onloadeddata = async () => {
        if (generation !== id) return;
        source = video;
        wanted = false;
        if (active === "camera") {
          try {
            await video.play();
          } catch {
            if (id === generation) lost("mediaError");
            return;
          }
          if (id !== generation) return;
          clearTimeout(firstFrame);
          lastBeat = performance.now();
          heartbeat(id);
        }
        display();
        snapshot();
        loop(id);
      };
      video.onpause = display;
      video.onplaying = display;
      video.onended = () => {
        if (id !== generation) return;
        if (active === "camera") lost();
        else {
          display();
          callbacks.freeze();
          snapshot();
        }
      };
      video.onseeked = () => {
        if (generation === id && !video.seeking) {
          queue = [];
          display();
          snapshot();
        }
      };
      video.onerror = () => {
        if (generation === id) lost("mediaError");
      };
    }
    async function attach(chosen) {
      if (!chosen || active !== "file") return;
      close();
      callbacks.clear("loading");
      const id = generation;
      wanted = true;
      display();
      blobURL = URL.createObjectURL(chosen);
      try {
        if (["image/png", "image/jpeg", "image/webp"].includes(chosen.type)) {
          const img = new Image();
          img.src = blobURL;
          await img.decode();
          if (id !== generation) return;
          source = img;
          wanted = false;
          display();
          snapshot();
        } else if (
          chosen.type.startsWith("video/") ||
          /\.(m4v|mov|mp4|webm|ogv)$/i.test(chosen.name)
        ) {
          bind(id);
          video.src = blobURL;
          video.load();
        } else throw Error();
      } catch {
        if (id === generation) lost("mediaError");
      }
    }
    $("Browse").onclick = () => file.click();
    file.onchange = () => attach(file.files[0]);
    $("Connect").onclick = async () => {
      if (active !== "camera" || wanted || source) return;
      const id = generation;
      wanted = true;
      display();
      callbacks.clear("askCam");
      try {
        const local = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        if (id !== generation || document.hidden) {
          local.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = local;
        const tracks = stream.getVideoTracks();
        if (
          !tracks.length ||
          tracks.some((track) => track.readyState !== "live")
        )
          return lost();
        // Permission can resolve without any decodable frames. Start only after the permission prompt.
        firstFrame = setTimeout(() => {
          if (id === generation) lost();
        }, 8000);
        for (const track of tracks) {
          track.onended = track.onmute = () => {
            if (id === generation) lost();
          };
        }
        bind(id);
        video.srcObject = stream;
      } catch {
        if (id === generation) lost("mediaError");
      }
    };
    $("Halt").onclick = () => lost(active === "file" ? "open" : "askCam");
    play.onclick = async () => {
      if (source !== video || active !== "file") return;
      const id = generation;
      if (isMoving()) {
        video.pause();
        callbacks.freeze();
        snapshot();
      } else {
        if (video.ended) {
          queue = [];
          video.currentTime = 0;
          callbacks.clear("");
        }
        try {
          await video.play();
          if (id !== generation) return;
        } catch {
          if (id === generation) lost("mediaError");
          return;
        }
      }
      display();
    };
    seek.oninput = () => {
      if (!source || !Number.isFinite(video.duration)) return;
      const at = (video.duration * Number(seek.value)) / 1000;
      video.pause();
      queue = [];
      last = -1;
      callbacks.clear("");
      video.currentTime = Math.max(0, Math.min(video.duration - 0.002, at));
    };
    function suspend() {
      if (active === "camera" && (source || wanted)) lost();
      if (active === "file" && source === video) {
        video.pause();
        callbacks.freeze();
      }
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) suspend();
    });
    addEventListener("pagehide", () => {
      if (active) lost(active === "file" ? "open" : "askCam");
    });
    return {
      mode(name) {
        close();
        active = name;
        display();
      },
      isMoving,
      display,
      has: () => !!source,
      close,
    };
  }
  window.ZoomInput = control;
})();
