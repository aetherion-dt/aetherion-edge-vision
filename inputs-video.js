// Saved comparisons are immutable. One optional local prediction can
// replace the visual comparison, never the table, CSV or shared selection.
window.inputVideoStudy = (() => {
  const { clips, ticks, nets, paths, outcomeKeys, verify, sample, groups } =
    window.inputBoxes;
  const preview = window.inputPreview;
  const study = !!document.querySelector(
    'meta[name="edge-study"][content="rtv4"]',
  );
  const offline = study || document.title.startsWith("[Offline]");
  const options = nets.map(([key, cutoff]) => key + Math.round(100 * cutoff));
  const pairs = paths.map(([a, b]) => a + "-" + b);
  let dataset,
    summary,
    clip,
    tick,
    detector,
    route,
    layout,
    mask,
    split = 50;
  let status = "loading",
    frameId,
    pts,
    live = null,
    busy = false,
    failure = false,
    focus = "",
    draw = () => {};
  let ui, selected, rows;
  async function load({ choose, json }) {
    const response = await fetch("outputs/video-inputs.json");
    if (!response.ok) throw Error();
    const data = await response.arrayBuffer();
    summary = await json("video-agreement");
    if (globalThis.crypto?.subtle) {
      const digest = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
        (x) => x.toString(16).padStart(2, "0"),
      ).join("");
      if (digest !== summary.inputSHA256) throw Error();
    }
    dataset = JSON.parse(new TextDecoder().decode(data));
    verify(dataset, summary);
    clip = choose("clip", clips, clips[0]);
    tick = choose("tick", ticks, 40);
    detector = choose("net", options, options[0]);
    route = choose("pair", pairs, pairs[4]);
    layout = choose("layout", ["side", "wipe"], "side");
    mask = choose("area", ["full", "content"], "full");
    split = choose(
      "split",
      Array.from({ length: 101 }, (_, i) => i),
      50,
    );
  }
  function params() {
    return {
      clip,
      tick,
      net: detector,
      pair: route,
      layout,
      area: mask,
      ...(layout === "wipe" ? { split } : {}),
    };
  }
  function chosen() {
    const j = pairs.indexOf(route),
      m = options.indexOf(detector);
    const [key, cutoff, modelName] = nets[m];
    const scene = dataset.scenes[clips.indexOf(clip)];
    const { row, alignment } = sample(scene, tick);
    const saved = summary.comparisons[m * paths.length + j];
    const { paths: bank, diffs } = row.models[key];
    const [a, b] = live ? ["shipped", "device"] : paths[j];
    const result = groups(
      bank[a].boxes,
      live ? live.boxes : bank[b].boxes,
      cutoff,
      b === "crop",
    );
    return {
      key,
      cutoff,
      modelName,
      scene: scene.audit,
      row,
      alignment,
      saved,
      a,
      b,
      result,
      j,
      diff: live ? null : diffs[j],
    };
  }
  function stopRun() {
    preview.stop();
    busy = failure = false;
    live = null;
    focus = "";
  }
  function resetFrame() {
    stopRun();
    preview.release();
    frameId = null;
    pts = null;
    status = "loading";
  }
  function change(update, selector, scroll = false) {
    const next = update.clip ?? clip,
      time = update.tick ?? tick;
    if (next !== clip || time !== tick) resetFrame();
    if (update.net || update.pair || update.table) stopRun();
    clip = next;
    tick = time;
    detector = update.net ?? detector;
    route = update.pair ?? route;
    layout = update.layout ?? layout;
    render(ui);
    ui.body.querySelector(selector)?.focus({ preventScroll: true });
    if (scroll) ui.byId("comparison").scrollIntoView({ block: "start" });
  }
  const time = (t) => String(t / 20) + " s";
  const name = (t, m) => nets[m][2] + " · " + nets[m][1].toFixed(2);
  const pathName = (t, i) => paths[i].map(t).join(" → ");
  const task = (t, id) =>
    t(["parking", "windsor"].includes(id) ? "taskCar" : "taskPerson");
  function heading() {
    const { t, pick, buttons } = ui;
    return `<header class="labHeading videoIntro">
      <div class="kick"><strong>${t("recorded")}</strong>${t("sampleCount")}</div>
      <h1>${t("videoTitle")}</h1><p>${t("videoLead")}</p>
      <div class="labRefs"><a href="#comparison">${t("toBoxes")} ↓</a><a href="#observations">${t("observations")} ↓</a></div></header>
      <div id="film" class="film" role="group" aria-label="${t("clips")}">
        ${clips
          .map(
            (
              id,
            ) => `<button type="button" data-clip="${id}" aria-pressed="${id === clip}">
        <img src="media/${id}.jpg" width="184" height="104" alt="" /><span>${t(id)}</span><small>${task(t, id)}</small></button>`,
          )
          .join("")}
      </div>
      <div class="paper labControls videoControls">
        ${pick(
          "inputRoute",
          "routes",
          pairs.map((k, i) => [k, pathName(t, i)]),
          route,
        )}
        ${pick(
          "inputNet",
          "detector",
          options.map((k, i) => [k, name(t, i)]),
          detector,
        )}
        ${buttons(
          "tick",
          "obsTime",
          ticks.map((k) => [k, time(k)]),
          tick,
        )}
        ${buttons(
          "layout",
          "layout",
          ["side", "wipe"].map((k) => [k, t(k)]),
          layout,
        )}
      </div>`;
  }
  function comparison() {
    const { t } = ui;
    const { a, b, result, alignment } = selected;
    const title = (id, path, n) =>
      `<span class="boxCaption ${id}"><i>${id.toUpperCase()}</i>${t(path)}<b>${n}</b></span>`;
    const canvas = (side, label, count) =>
      `<canvas id="view${side}" role="img" width="960" height="540" aria-label="${side} · ${t(label)} · ${count}"></canvas>`;
    return `<section class="paper boxStage" tabindex="-1" id="comparison" aria-labelledby="chosenTitle">
      <div class="blockHead">
        <h2 id="chosenTitle" tabindex="-1">${t(clip)} · ${task(t, clip)} · ${time(tick)}</h2>
        <small class="captureTag ${live ? "onDevice" : ""}">${live ? "A · " + t("recorded") + "　/　" + t("realLabel") : t("recorded")}</small>
      </div>
      <div id="liveControls"></div>
      <div class="figureBox ${layout}">
        <div class="titles">${title("a", a, result.left)}${title("b", b, result.right)}</div>
        <div class="canvases" hidden id="visibleBoxes">${canvas("A", a, result.left)}${canvas("B", b, result.right)}
         ${layout === "wipe" ? `<label class="wipeControl"><input type="range" id="inputDivider" min="0" max="100" value="${split}" aria-label="${t("wipePoint")}"><i></i></label>` : ""}
        </div>
        <div id="stillStatus" role="status"></div>
      </div>
      <div class="pairHeadline"><strong class="${result.outcome}" aria-live="polite">${t(result.outcome)}</strong>
      <span>${t("paired")} <b id="pairsN">${result.pairs.length}</b></span><span>${t("justA")} <b id="justA">${result.leftOnly.length}</b></span><span>${t("justB")} <b id="justB">${result.rightOnly.length}</b></span></div>
      <p class="smallHint">${t("background")}</p>
      ${!alignment.uniqueMinimum && [3, 4].includes(selected.j) && !live ? `<a href="#alignment" class="alertTone">${t("ambiguous")} ↓</a>` : ""}
      <p class="smallHint alertTone" id="uncertainTime" hidden>${t("unverifiedTime")}</p>
      <div id="inspect"></div>
      <a class="backFilm" href="#film">↑ ${t("toControls")}</a>
    </section>`;
  }
  function showFrame() {
    const { byId, t } = ui;
    byId("visibleBoxes").hidden = status !== "ready";
    byId("stillStatus").hidden = status === "ready";
    byId("stillStatus").innerHTML =
      status === "missing"
        ? `<span>${t("noVideo")}</span> <button id="retryStill">${t("retry")}</button>`
        : status === "loading"
          ? t("loading")
          : "";
    if (byId("retryStill"))
      byId("retryStill").onclick = () => {
        resetFrame();
        render(ui);
      };
    byId("comparison").dataset.frame = status;
    byId("comparison").dataset.pts = pts ?? "";
    byId("uncertainTime").hidden = status !== "ready" || pts != null;
    if (status === "ready") draw();
    controls();
  }
  function displayBoxes() {
    const { byId, t, fixed } = ui;
    const chosen = rows.find((g) => g.id === focus);
    const score = (box) => (box ? fixed(box[5], 3) : "—");
    const desc = (g) =>
      `${g.id} · ${t((g.a || g.b)[0])} · A ${score(g.a)} · B ${score(g.b)}${g.iou != null ? " · IoU " + fixed(g.iou, 3) : ""}`;
    byId("inspect").innerHTML = rows.length
      ? `<div class="inspectButtons" role="group" aria-label="${t("boxPicker")}">
      <button data-focus="" aria-pressed="${!chosen}">${t("whole")}</button>
      ${rows.map((g) => `<button data-focus="${g.id}" aria-label="${desc(g)}" aria-pressed="${g === chosen}">${g.id}</button>`).join("")}
     </div>
     <div class="focusText" role="status">${chosen ? t("score") + " · " + desc(chosen) : t("boxHint")}</div>`
      : "";
    byId("inspect")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = () => {
            focus = b.dataset.focus;
            displayBoxes();
            byId("inspect")
              .querySelector(`[data-focus="${focus}"]`)
              .focus({ preventScroll: true });
          }),
      );
    const { row, b } = selected;
    draw = () => {
      for (const side of ["A", "B"])
        preview.draw(
          byId("view" + side),
          side.toLowerCase(),
          row.encodedArea,
          rows,
          chosen,
          b === "crop",
        );
    };
    if (status === "ready") draw();
  }
  function controls() {
    const { byId, t, doc } = ui;
    const { key, scene, row } = selected;
    const available = key === "scale" || study;
    const note = available
      ? offline
        ? "localRun"
        : "loadingNotice"
      : "studyOnly";
    byId("liveControls").innerHTML = `<div class="runBar">
    <div class="runNotes" role="status"><strong>${selected.modelName} · ${selected.cutoff.toFixed(2)}</strong>　${busy ? `<strong>${t("running")}</strong>` : live ? `<b>WASM · ${live.ms} ms</b> · ${t("deviceTime")}` : t(failure ? "unavailable" : note)}</div>
    ${available ? `<button type="button" id="runFrame" ${status === "ready" ? "" : "disabled"}>${t(busy ? "cancel" : live ? "backRecord" : "liveAction")}</button>` : `<a href="${doc("detector-trial")}">RT-DETRv4-S ↗</a>`}</div>`;
    if (!available) return;
    byId("runFrame").onclick = () => {
      if (busy || live) {
        stopRun();
        render(ui);
        byId("runFrame").focus({ preventScroll: true });
        return;
      }
      busy = true;
      failure = false;
      controls();
      byId("runFrame").focus({ preventScroll: true });
      preview.run(key, scene.task, row.encodedArea, (result) => {
        const restore = document.activeElement === byId("runFrame");
        busy = false;
        failure = !result;
        live = result;
        focus = "";
        if (result) render(ui);
        else controls();
        if (restore) byId("runFrame").focus({ preventScroll: true });
      });
    };
  }
  function pixelBlock() {
    const { t, fmt, fixed, pct } = ui;
    const { a, b, diff, j, row, key } = selected;
    const detail = diff?.[mask === "content" ? "viewportContent" : "full"];
    return `<div class="pipelineInfo">
      <div><h2>${t("inputStep")}</h2><p>${t(live ? "pathLive" : "path" + j)}</p></div>
      <div class="inputMetrics">${
        diff
          ? `<label class="checkBox"><input type="checkbox" id="contentOnly" ${mask === "content" ? "checked" : ""}/><span>${t("mask")}</span></label>
        <dl><div><dt>${t("pixels")}</dt><dd>${fmt(detail.pixels)}</dd></div>
        <div><dt>${t("changedRGB")}</dt><dd id="changedRGB">${pct(detail.changed, detail.pixels)}</dd></div>
        <div><dt>${t("mae")}</dt><dd id="inputMae">${fixed(detail.l1 / (3 * detail.pixels), 3)} / 255</dd></div></dl>`
          : `<p>${t(live ? "livePixels" : "noPixels")}</p>`
      }
      </div></div>
      ${
        !live
          ? `<details class="inputDigests"><summary>SHA-256 · RGB 640 × 640</summary>
      ${[a, b].map((path) => `<span>${t(path)} <code>${row.models[key].paths[path].sha256}</code></span>`).join("")}</details>`
          : ""
      }`;
  }
  function renderPixels() {
    const { byId, sync } = ui;
    byId("pixelStudy").innerHTML = pixelBlock();
    const input = byId("contentOnly");
    if (input)
      input.onchange = () => {
        mask = input.checked ? "content" : "full";
        renderPixels();
        sync();
        byId("contentOnly").focus({ preventScroll: true });
      };
  }
  function records() {
    const { t } = ui;
    const { saved, modelName, cutoff, j } = selected;
    return `<section class="paper" id="observations">
      <div class="blockHead"><div><h2>${t("observations")}</h2><p>${t("observeIntro")}</p></div>
      <button type="button" id="saveBoxes">${t("download")}</button></div>
      <div class="recHead">${modelName} · ${cutoff.toFixed(2)}　/　${pathName(t, j)}</div>
      <dl class="recSummary">${["countChanged", "shifted", "matched", "empty"].map((k) => `<div class="${k}"><dt>${t(k)}</dt><dd>${saved.outcomes[k]} <small>/ 12</small></dd></div>`).join("")}</dl>
      <div class="observations">${clips
        .map(
          (id, i) => `<div class="recRow">
        <div><strong>${t(id)}</strong><small>${task(t, id)}</small></div>
        ${saved.rows
          .slice(2 * i, 2 * i + 2)
          .map(
            (
              r,
            ) => `<button type="button" data-sample="${r.clip}-${r.tick}" aria-pressed="${clip === id && tick === r.tick && !live}">
          <span class="recTime">${time(r.tick)}</span>
          <span class="recCounts">A ${r.left}　B ${r.right}</span>
          <span class="recStatus ${r.outcome}">${t(r.outcome)}</span></button>`,
          )
          .join("")}</div>`,
        )
        .join("")}
      </div><p class="smallHint">${t("taskNotice")}</p>
    </section>`;
  }
  function exportRows() {
    const { save } = ui;
    const { model, cutoff, a, b, rows } = selected.saved;
    save("boxes-" + detector + "-" + route, [
      [
        "clip",
        "task",
        "frame_20fps",
        "model",
        "threshold",
        "a",
        "b",
        "boxes_a",
        "boxes_b",
        "pairs",
        "unmatched_a",
        "unmatched_b",
        "agreement",
        "closest_unique",
        "decoded_replica_exact",
      ],
      ...rows.map((r) => {
        const scene = dataset.scenes[clips.indexOf(r.clip)];
        return [
          r.clip,
          scene.audit.task,
          r.tick,
          model,
          cutoff,
          a,
          b,
          r.left,
          r.right,
          r.pairs.length,
          r.leftOnly.length,
          r.rightOnly.length,
          r.outcome,
          sample(scene, r.tick).alignment.uniqueMinimum,
          scene.audit.exactReplica,
        ];
      }),
    ]);
  }
  function sources() {
    const { t, doc, git, lang, fixed } = ui;
    const { scene, alignment } = selected;
    return `<section class="paper" id="alignment">
      <div class="pipelineInfo">
      <div><h2>${t("validation")}</h2><p>${t("probe")}</p>
      <p class="smallHint ${alignment.uniqueMinimum ? "" : "alertTone"}">${t(alignment.uniqueMinimum ? "unique" : "ambiguous")}</p></div>
      <div class="probeDetails"><div class="alignment">
        ${alignment.yMAE.map((v, i) => `<div ${i === 2 ? 'class="targetInstant"' : ""}><span>${i === 2 ? t("nominal") : (i > 2 ? "+" : "") + (i - 2) * 50 + " ms"}</span><b>${fixed(v, 4)}</b></div>`).join("")}</div>
        <small>${t(clip)} · Y MAE · ${time(tick)} · ${scene.source.width}×${scene.source.height} · ${scene.matrix.toUpperCase()} · CRF ${scene.crf}</small>
      </div></div>
      <p class="smallHint">${t("startTime")} ${scene.start} s · ${t(scene.exactReplica ? "sameYuv" : "otherYuv")} ${scene.partial ? t("prefixOnly") : ""}</p>
      <div class="labRefs"><a href="media/${clip}.mp4">${t("replayPublic")} ↗</a>
      <a href="browser.html?lang=${lang()}">${t("tryLocal")} →</a>
      <a href="${doc("input-resolution")}#video">${t("boxMethod")} ↗</a>
      <a href="${git}media/SOURCES${lang() === "en" ? "" : "." + lang()}.md">${t("source")} ↗</a>
      <a href="${doc("detector-trial")}">${t("weights")} ↗</a>
      <a href="outputs/video-inputs.json">${t("rawBoxes")} JSON</a>
      <a href="outputs/video-agreement.json">${t("results")} JSON</a></div>
    </section>`;
  }
  function render(tools) {
    ui = tools;
    const { body, byId, sync } = ui;
    selected = chosen();
    rows = preview.entries(selected.result);
    body.innerHTML =
      heading() +
      comparison() +
      `<section class="paper" id="pixelStudy"></section>` +
      records() +
      sources();
    body
      .querySelectorAll("[data-clip]")
      .forEach(
        (button) =>
          (button.onclick = () =>
            change(
              { clip: button.dataset.clip },
              `[data-clip="${button.dataset.clip}"]`,
            )),
      );
    body.querySelectorAll("[data-switch]").forEach(
      (button) =>
        (button.onclick = () => {
          const { switch: key, value } = button.dataset;
          change(
            { [key]: key === "tick" ? Number(value) : value },
            `[data-switch="${key}"][data-value="${value}"]`,
          );
        }),
    );
    body.querySelectorAll("[data-sample]").forEach(
      (button) =>
        (button.onclick = () => {
          const [id, n] = button.dataset.sample.split("-");
          change(
            { clip: id, tick: Number(n), table: true },
            "#chosenTitle",
            true,
          );
        }),
    );
    byId("inputNet").onchange = (e) =>
      change({ net: e.target.value }, "#inputNet");
    byId("inputRoute").onchange = (e) =>
      change({ pair: e.target.value }, "#inputRoute");
    byId("saveBoxes").onclick = exportRows;
    const divider = byId("inputDivider");
    if (divider) {
      const adjust = () =>
        byId("visibleBoxes").style.setProperty("--split", split + "%");
      adjust();
      divider.oninput = () => {
        split = divider.valueAsNumber;
        adjust();
        sync();
      };
    }
    renderPixels();
    displayBoxes();
    showFrame();
    sync();
    if (!frameId) {
      frameId = clip + "-" + tick;
      preview.seek(clip, tick, (still) => {
        pts = still?.dataset.pts;
        status = still ? "ready" : "missing";
        showFrame();
      });
    }
  }
  window.addEventListener("pagehide", () => {
    if (ui) resetFrame();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && ui) render(ui);
  });
  return {
    load,
    render,
    params,
    source: "video-inputs",
    shareLabel: () => (live ? "recordLink" : "share"),
  };
})();
