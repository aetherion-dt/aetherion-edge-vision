"use strict";
// Local user media. Never persist a filename, pixels, a device ID or model
// results. No permission prompt before a click. A pending getUserMedia
// request may finish long after cancellation, so stop that stream too.
window.TilesSource = ({ $, t, set, valid, reset, accept }) => {
  const video = $("Video");
  let serial = 0,
    stream = null,
    url = null,
    timer = 0,
    frameId = 0,
    last = 0,
    clock = 0;
  let pending = false,
    mode = "",
    message = "",
    params = {};
  const live = (id) => id === serial && valid();
  const stopTracks = (feed) => {
    for (const track of feed?.getTracks() || []) track.stop();
  };
  function words() {
    set("FileState", message ? t(message, params) : "");
    set("VideoHint", t(mode === "camera" ? "cameraHelp" : "videoHelp"));
  }
  function say(key, opts = {}) {
    message = key;
    params = opts;
    words();
  }
  function release() {
    ++serial;
    clearTimeout(timer);
    clearInterval(clock);
    if (frameId && video.cancelVideoFrameCallback)
      video.cancelVideoFrameCallback(frameId);
    frameId = 0;
    last = 0;
    video.onerror =
      video.onloadeddata =
      video.onpause =
      video.onplay =
      video.onseeked =
      video.onseeking =
      video.ontimeupdate =
        null;
    stopTracks(stream);
    stream = null;
    pending = false;
    mode = "";
    video.pause();
    video.srcObject = null;
    video.removeAttribute("src");
    video.load();
    if (url) URL.revokeObjectURL(url);
    url = null;
    $("File").value = "";
    $("Source").hidden = true;
    $("Freeze").disabled = true;
    $("Clear").hidden = true;
    message = "";
    params = {};
    set("FileState", "");
  }
  function begin() {
    release();
    reset();
    $("Clear").hidden = false;
    pending = true;
    return serial;
  }
  function fail(id, key) {
    if (!live(id)) return;
    release();
    reset();
    say(key);
  }
  function surface(src, width, height) {
    if (
      !Number.isSafeInteger(width) ||
      !Number.isSafeInteger(height) ||
      width < 3 ||
      height < 3 ||
      width * height > 64000000
    )
      throw Error("Unsupported frame");
    const ratio = Math.min(
      1,
      Math.sqrt(4194304 / (width * height)),
      8189 / width,
      8189 / height,
    );
    const a = document.createElement("canvas");
    a.width = Math.floor(width * ratio);
    a.height = Math.floor(height * ratio);
    if (Math.min(a.width, a.height) < 3) throw Error("Invalid frame");
    const g = a.getContext("2d", { alpha: false, willReadFrequently: true });
    g.fillStyle = "#080f19";
    g.fillRect(0, 0, a.width, a.height);
    g.drawImage(src, 0, 0, a.width, a.height);
    return a;
  }
  function commit(pic, time = null) {
    release();
    $("Clear").hidden = false;
    say("snap", { w: pic.width, h: pic.height });
    accept(pic, time);
  }
  function preview(id, kind) {
    const cam = kind === "camera";
    mode = kind;
    $("Source").hidden = false;
    video.controls = !cam;
    video.muted = true;
    video.playsInline = true;
    video.disablePictureInPicture = true;
    video.disableRemotePlayback = true;
    const status = () => {
      if (!live(id)) return;
      const can =
        video.readyState >= 2 &&
        !video.seeking &&
        video.videoWidth > 0 &&
        (cam
          ? last > 0 && performance.now() - last < 1300 && stream?.active
          : video.paused);
      $("Freeze").disabled = !can;
    };
    video.onerror = () => fail(id, cam ? "cameraError" : "fileError");
    video.onpause = video.onplay = video.onseeked = video.onseeking = status;
    video.onloadeddata = () => {
      if (!live(id)) return;
      pending = false;
      clearTimeout(timer);
      say("");
      status();
    };
    if (cam) {
      const note = () => {
        if (live(id)) {
          last = performance.now();
          status();
        }
      };
      if (video.requestVideoFrameCallback) {
        const picture = () => {
          if (!live(id)) return;
          note();
          frameId = video.requestVideoFrameCallback(picture);
        };
        frameId = video.requestVideoFrameCallback(picture);
      } else video.ontimeupdate = note;
      const start = performance.now();
      clock = setInterval(() => {
        if (!live(id)) return;
        status();
        if (performance.now() - (last || start) > (last ? 3000 : 15000))
          fail(id, "cameraError");
      }, 280);
    }
    timer = setTimeout(
      () => fail(id, cam ? "cameraError" : "fileError"),
      25000,
    );
    words();
  }
  async function camera() {
    if (!valid() || document.hidden) return;
    const id = begin();
    say("permission");
    try {
      const feed = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      if (!live(id) || document.hidden) {
        stopTracks(feed);
        if (live(id)) fail(id, "cameraError");
        return;
      }
      stream = feed;
      const track = feed.getVideoTracks()[0];
      if (!track || !feed.active) throw Error("Missing camera");
      track.addEventListener("ended", () => fail(id, "cameraError"), {
        once: true,
      });
      preview(id, "camera");
      video.srcObject = feed;
      await video.play();
    } catch {
      fail(id, "cameraError");
    }
  }
  async function kind(file) {
    const data = new Uint8Array(await file.slice(0, 32).arrayBuffer());
    const is = (...v) => v.every((x, i) => data[i] === x);
    const code = (n) => String.fromCharCode(...data.slice(n, n + 4));
    if (is(137, 80, 78, 71, 13, 10, 26, 10)) return "image/png";
    if (is(255, 216, 255)) return "image/jpeg";
    if (code(0) === "RIFF" && code(8) === "WEBP") return "image/webp";
    if (is(26, 69, 223, 163)) return "video/webm";
    if (["ftyp", "moov", "mdat", "wide", "free"].includes(code(4)))
      return code(8) === "qt  " ? "video/quicktime" : "video/mp4";
    throw Error("Unsupported type");
  }
  async function open(file) {
    if (!file || !valid()) return;
    const id = begin();
    say("opening");
    try {
      const mime = await kind(file);
      if (!live(id)) return;
      const blob = file.slice(0, file.size, mime);
      if (mime.startsWith("image/")) {
        if (blob.size > 50 * 1024 * 1024) throw Error("Image too large");
        const bitmap = await createImageBitmap(blob);
        try {
          if (!live(id)) return;
          commit(surface(bitmap, bitmap.width, bitmap.height));
        } finally {
          bitmap.close();
        }
      } else {
        preview(id, "video");
        url = URL.createObjectURL(blob);
        video.src = url;
        video.load();
      }
    } catch {
      fail(id, "fileError");
    }
  }
  $("Camera").onclick = camera;
  $("Choose").onclick = () => {
    if (valid()) $("File").click();
  };
  $("File").onchange = (e) => open(e.target.files?.[0]);
  $("Freeze").onclick = () => {
    if (!valid() || !mode || pending) return;
    const cam = mode === "camera";
    if (
      video.readyState < 2 ||
      video.seeking ||
      (!cam && !video.paused) ||
      (cam && (!last || performance.now() - last > 1300 || !stream?.active))
    ) {
      say("waiting");
      return;
    }
    try {
      const media = surface(video, video.videoWidth, video.videoHeight);
      commit(media, cam ? null : video.currentTime);
    } catch {
      fail(serial, cam ? "cameraError" : "fileError");
    }
  };
  function clear() {
    release();
    reset();
    say("cleared");
  }
  $("Clear").onclick = clear;
  return { release, clear, words, active: () => !!mode || pending || !!stream };
};
