// Only fixed public names and a local clip time cross the monitor boundary.
// Never copy the monitor stream, an image, device information, or an event into history.
(() => {
  "use strict";
  const { mount, t, icon, sec, publicURL } = window.FallReview;
  const $ = (id) => document.getElementById(id);
  const dialog = $("fallReview"),
    examples = $("sampleCompare"),
    jump = $("compareEvent");
  const publicKeys = ["backward", "forward", "seated"];
  let selected = null,
    opened = null,
    player = null,
    trigger = null,
    marker = false;
  function select(key, model, time) {
    selected =
      publicKeys.includes(key) &&
      model === "multi" &&
      Number.isFinite(time) &&
      time >= 0 &&
      time < 60
        ? { key, sec: time }
        : null;
    jump.hidden = !selected;
  }
  function link(state) {
    $("fullReplay").href = publicURL(state);
  }
  function localize() {
    examples.textContent = t("title") + " · " + t("open");
    jump.textContent = t("openEvent");
    $("reviewBack").innerHTML = icon("back") + t("return");
    $("reviewHeading").textContent = t("title");
    $("fullReplay").textContent = t("toPlayer") + " ↗";
    $("reviewInfo").innerHTML = opened
      ? `<strong>${t("liveSource", { at: sec(opened.sec * 1000) })}</strong>${t("liveNote")}`
      : t("sampleNote");
    player?.localize();
    if (player) link(player.state());
  }
  function show(event) {
    if (dialog.open) return;
    trigger = event ? jump : examples;
    opened = event;
    localize();
    player = mount($("reviewPlayer"), { event, onChange: link });
    link(player.state());
    dialog.showModal();
    dialog.scrollTop = 0;
    if (!history.state?.fallReplay) {
      try {
        history.pushState({ fallReplay: true }, "", location.href);
        marker = true;
      } catch {
        marker = false;
      }
    }
  }
  function close(navigate = true) {
    if (!player) return;
    player.destroy();
    player = null;
    opened = null;
    $("fullReplay").removeAttribute("href");
    $("reviewInfo").replaceChildren();
    if (dialog.open) dialog.close();
    if (trigger?.isConnected && !trigger.hidden)
      trigger.focus({ preventScroll: true });
    trigger = null;
    if (navigate && marker && history.state?.fallReplay) history.back();
    marker = false;
  }
  window.monitorReview = {
    select,
    ready() {
      examples.hidden = false;
    },
  };
  examples.onclick = () => show(null);
  jump.onclick = () => {
    if (selected) show({ ...selected });
  };
  $("reviewBack").onclick = () => close();
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open) close();
  });
  $("stop").addEventListener("click", () => close(), true);
  window.addEventListener("visionlanguage", localize);
  window.addEventListener("popstate", () => {
    if (player) close(false);
    if (history.state?.fallReplay)
      history.replaceState(null, "", location.href);
  });
  window.addEventListener("pagehide", () => close(false));
  window.addEventListener("pageshow", () => {
    if (!dialog.open && history.state?.fallReplay)
      history.replaceState(null, "", location.href);
  });
  localize();
})();
