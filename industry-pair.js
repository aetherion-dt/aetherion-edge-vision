import { assess, signals, compareLoad } from "./industry-evidence.mjs";
import { t, mm, pct } from "./industry-guidance.js";

// Two original decoders, one event-relative display clock. Both sides
// commit together, including when a seek is slow or the slider is scrubbed.
const action = (id, value) =>
  `<button type="button" id="${id}">${value}</button>`;
function layout(pick) {
  const title = pick
    ? t(
        "Same gap. Did both lift?",
        "두 번 모두 집게 끝의 간격은 4 mm였습니다. 케이블도 두 번 다 올라왔을까요?",
        "同じ開き。どちらも持ち上がった？",
      )
    : t(
        "Did the right jaw keep the cable?",
        "오른쪽 로봇팔이 케이블을 잘 넘겨받았을까요?",
        "左が離した後、右に何が残った？",
      );
  const event = pick
    ? t(
        "Zero is the first frame at 42 mm or less. Watch the left tip rise.",
        "왼쪽 집게의 두 끝이 처음으로 42 mm 이내로 가까워진 순간에 두 영상을 맞췄습니다. 집게 끝이 얼마나 올라가는지 비교하세요.",
        "左の開きが42 mm以下になった瞬間をそろえました。どこまで上がるか見てください。",
      )
    : t(
        "Zero is the first displayed frame after the left starts opening. Alignment tolerance is one source frame (33 ms).",
        "왼쪽 집게의 두 끝이 벌어지기 시작한 순간을 기준으로 두 영상을 맞췄습니다. 두 영상의 시차는 최대 한 프레임(33 ms)입니다.",
        "左が開き始めた最初の表示フレームが基準です。時刻のずれは最大1コマ（33 ms）です。",
      );
  const names = pick
    ? [t("First try", "첫 시도", "初回"), t("Retry", "재시도", "再試行")]
    : [
        t("Drop", "인계 중 낙하", "受け渡しで落下"),
        t("Delivery", "분류함 투입", "投入成功"),
      ];
  const open = t("Inspect in 3D", "3D로 확인", "3Dで確認");
  return `<header><h2 id="pairTitle">${title}</h2><button type="button" id="pairClose" aria-label="${t("Close", "닫기", "閉じる")}" autofocus>×</button></header>
    <div id="pairBody" hidden>
      <div class="pairHead"><div class="switch">${action("pairFront", t("Front", "정면", "正面"))}${action("pairWrist", t("Wrist", "손목", "手首"))}</div>
        <b id="pairTime"></b>
      </div>
      <div id="pairMovies">${names
        .map(
          (name, i) => `<section>
        <div><strong>${name}</strong><button type="button" id="pairOpen${i}" aria-label="${name} · ${open}">${open} →</button></div>
        <canvas width="960" height="540" id="pairCanvas${i}" role="img" aria-label="${name}"></canvas>
        <div class="pairValues"><span id="pairStat${i}"></span><b id="pairMeasure${i}"></b></div>
      </section>`,
        )
        .join("")}</div>
      <div class="pairSeek">
        ${action("pairPlay", t("Compare", "비교 재생", "比較再生"))}
        <input type="range" id="pairSlider" min="-5" step="1" aria-label="${t("Time relative to the event", "기준 동작 전후 시간", "基準動作からの時間")}"/>
      </div>
      <div class="pairStops">
        ${action("pairZero", pick ? t("Closure", "잡는 순간", "閉じた時") : t("Release", "왼쪽 집게 벌리기", "左が開く時"))}
        ${action("pairSplit", pick ? t("Reopening", "다시 벌어진 순간", "開き直し") : t("Slip", "이탈 순간", "落下した時"))}
        ${action("pairResult", t("Compare results", "결과 비교", "結果を比較"))}
      </div>
      <p id="pairHint"></p>
      <small>${event}</small>
    </div>
    <p id="pairMessage" role="status">${t("Aligning two camera clips…", "두 영상의 시점을 맞추는 중…", "2つの映像を同期中…")}</p>
    <small>© Paddy Data · CC BY 4.0 · ${t("Excerpts", "영상 발췌", "映像抜粋")}</small>`;
}

function until(v, type, signal, fn) {
  return new Promise((resolve, reject) => {
    const cancel = new AbortController();
    const on = (el, k, f) =>
      el.addEventListener(k, f, { once: true, signal: cancel.signal });
    const timer = setTimeout(() => finish(false), 18000);
    function finish(ok) {
      cancel.abort();
      clearTimeout(timer);
      if (ok) resolve();
      else reject(Error("Decoder unavailable"));
    }
    on(v, type, () => finish(true));
    on(v, "error", () => finish(false));
    on(signal, "abort", () => finish(false));
    if (signal.aborted) finish(false);
    else fn();
  });
}

function pivot(clip, pick, side, wrist) {
  // Use measured events rather than the edit points of the two recordings.
  if (pick) {
    const start = clip.frames
      .map((r, i) =>
        r.gap[0] <= 42 && clip.frames[i - 1]?.gap[0] > 42 ? i : -1,
      )
      .filter((i) => i >= 0);
    return start[side];
  }
  const row = wrist.torque.held[clip.episode]?.start;
  return clip.frames.findIndex((r) => r.row >= row);
}

function advise(pick, first, second) {
  if (pick) {
    if (second.check.state === "lift")
      return t(
        "Only the retry has sustained lift evidence. Count one pick and check the original contact before changing jaw settings.",
        "두 번째 시도에서만 케이블이 따라 올라옵니다. 한 번으로 세고, 집게 설정을 바꾸기 전에 처음 닿은 곳을 확인하세요.",
        "持ち上げの根拠が続くのは再試行のみ。1回と数え、設定を変える前に初回の接触位置を確認します。",
      );
    if (first.check.state === "retry")
      return t(
        "The left jaw reopened on the first try. Compare how far the second attempt rises before logging a pick.",
        "첫 번째 시도는 여기서 끝났습니다. 두 번째 영상에서는 케이블이 얼마나 올라가는지 보세요.",
        "初回はすでに開き直しました。再試行でどこまで上がるか確認してから記録します。",
      );
    return t(
      "Both attempts close on the pile. The gap cannot tell whether the cable follows.",
      "두 영상 모두 집게 끝이 케이블 더미에 가려 있습니다. 집게 사이의 간격만으로는 두 시도를 구별하기 어렵습니다.",
      "どちらも山の中で閉じます。開きだけではケーブルが持ち上がるか分かりません。",
    );
  }
  if (first.load?.median != null && second.load?.median != null)
    return t(
      "Wrist loads diverge. Hold the first transfer for review. Check the receiving contact in both views before counting. Torque alone cannot identify the cause.",
      "오른쪽 집게가 케이블의 어느 부분을 잡았는지 비교해 보세요. 손목 토크도 달랐지만, 이 값만으로 원인을 알 수는 없습니다.",
      "手首トルクにも差があります。最初の受け渡しは判定を保留し、両方の映像で右の接触位置を比較します。トルクだけでは原因を断定できません。",
    );
  if (first.check.loss)
    return t(
      "Near coverage collapses in the first view. Switch to Front and check for downward motion before reporting a drop.",
      "떨어뜨린 장면에서만 근거리 픽셀 비율이 크게 줄었습니다. 깊이값이 빠졌을 수 있으니 정면에서도 케이블이 떨어지는지 보세요.",
      "落下例だけ近距離の割合が急減します。欠測もあるため、正面でも下向きの動きを確認します。",
    );
  return t(
    "Watch the patch in the right wrist camera as the left opens. A closed jaw alone cannot confirm a transfer.",
    "왼쪽에서 케이블을 놓는 순간, 오른쪽 손목 영상에 표시한 부분을 보세요. 케이블이 계속 보이나요?",
    "左が開くとき右手首の枠内を見ます。閉じていても受け渡し完了とは限りません。",
  );
}

export function comparePair({
  host,
  pick,
  signal,
  load,
  media,
  phase,
  wrist,
  paint,
  jump,
}) {
  if (host.querySelector("#pairDialog")) return;
  const modal = document.createElement("dialog");
  modal.id = "pairDialog";
  modal.setAttribute("aria-labelledby", "pairTitle");
  modal.innerHTML = layout(pick);
  host.append(modal);
  const $ = (key) => modal.querySelector("#" + key);
  const group = new AbortController(),
    scope = group.signal;
  let sides,
    playing = false,
    timer,
    decoding = false,
    current,
    queued,
    cam = pick ? 0 : 3;
  const split = pick ? 24 : 2,
    end = pick ? 52 : 12;
  const movies = [0, 1].map(() => {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.setAttribute("aria-hidden", "true");
    modal.appendChild(v);
    return v;
  });
  function stop() {
    clearTimeout(timer);
    playing = false;
    $("pairPlay").textContent = t("Compare", "비교 재생", "比較再生");
  }
  function dismiss() {
    if (scope.aborted) return;
    group.abort();
    stop();
    for (const video of movies) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    modal.close();
    modal.remove();
  }
  modal.addEventListener("cancel", (e) => {
    e.preventDefault();
    dismiss();
  });
  signal.addEventListener("abort", dismiss, { once: true, signal: scope });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) stop();
    },
    { signal: scope },
  );
  $("pairClose").onclick = dismiss;
  modal.showModal();
  const setup = async (name, side) => {
    const video = movies[side];
    const [clip] = await Promise.all([
      load(name, scope),
      until(video, "loadedmetadata", scope, () => {
        video.src = media + name + ".mp4";
        video.load();
      }),
    ]);
    const at = pivot(clip, pick, side, wrist);
    if (
      !Number.isInteger(at) ||
      at < 5 ||
      at + end >= clip.frames.length ||
      Math.abs(video.duration * clip.fps - clip.frames.length) > 1
    )
      throw Error("Unaligned edit");
    const rows = signals(clip, phase, wrist);
    return {
      clip,
      rows,
      video,
      name,
      at,
      report: assess(rows, pick),
      torque: compareLoad(clip, wrist.torque),
    };
  };
  function draw() {
    const shown = sides.map(({ clip, rows, video, at, report, torque }, k) => {
      const i = at + current,
        row = rows[i],
        check = report[i],
        load = torque(row.row);
      paint(
        video,
        row,
        cam,
        pick,
        clip,
        null,
        check,
        rows[i - 1],
        $("pairCanvas" + k),
      );
      $("pairCanvas" + k).dataset.frame = row.row;
      $("pairStat" + k).textContent = pick
        ? t("Gap ", "간격 ", "開き ") + mm(row.gap[0])
        : t("Near ", "근거리 ", "近距離 ") + pct(row.rightRange[0]);
      $("pairMeasure" + k).textContent = pick
        ? t("Peak ", "올라간 높이", "上昇 ") + mm(check.peak)
        : load?.median != null
          ? load.median.toFixed(3) + " N·m"
          : t("R gap ", "오른쪽 ", "右 ") + mm(row.gap[1]);
      return { check, load };
    });
    $("pairTime").textContent =
      t("Offset ", "기준 시점 ", "基準から ") +
      (current > 0 ? "+" : "") +
      (current / 15).toFixed(2) +
      t(" s", "초", "秒");
    $("pairHint").textContent = advise(pick, ...shown);
    $("pairSlider").value = current;
    $("pairSlider").setAttribute("aria-valuetext", $("pairTime").textContent);
    $("pairFront").setAttribute("aria-pressed", cam === 0);
    $("pairWrist").setAttribute("aria-pressed", cam !== 0);
    for (const [name, i] of [
      ["pairZero", 0],
      ["pairSplit", split],
      ["pairResult", end],
    ])
      $(name).setAttribute("aria-pressed", i === current);
    $("pairBody").hidden = false;
    $("pairMessage").hidden = true;
    modal.dataset.offset = current;
  }
  function failed() {
    if (scope.aborted) return;
    stop();
    $("pairBody").hidden = true;
    $("pairMessage").hidden = false;
    $("pairMessage").textContent = t(
      "Unable to align the clips. Close and retry.",
      "두 영상의 시점을 맞추지 못했습니다. 비교창을 닫고 다시 시도하세요.",
      "映像を同期できません。閉じてから再度お試しください。",
    );
  }
  async function request(offset) {
    if (scope.aborted) return;
    queued = offset;
    if (decoding) return;
    decoding = true;
    try {
      while (queued != null && !scope.aborted) {
        const n = queued;
        queued = null;
        const t0 = performance.now();
        await Promise.all(
          sides.map(({ video, at, clip }) => {
            const frame = at + n;
            if (
              video.readyState >= 2 &&
              !video.seeking &&
              Math.floor(video.currentTime * clip.fps) === frame
            )
              return;
            return until(video, "seeked", scope, () => {
              video.currentTime = (frame + 0.18) / clip.fps;
            });
          }),
        );
        if (scope.aborted) return;
        if (queued != null) continue;
        if (
          sides.some(
            ({ video, clip, at }) =>
              video.seeking ||
              video.readyState < 2 ||
              Math.floor(video.currentTime * clip.fps) !== at + n,
          )
        )
          throw Error("Unaligned video");
        current = n;
        draw();
        if (playing) {
          if (n === end) stop();
          else
            timer = setTimeout(
              () => request(n + 1),
              Math.max(4, 134 - (performance.now() - t0)),
            );
        }
      }
    } catch {
      failed();
    } finally {
      decoding = false;
    }
  }
  function select(frame) {
    stop();
    request(frame);
  }
  $("pairPlay").onclick = () => {
    if (playing) {
      stop();
      return;
    }
    playing = true;
    $("pairPlay").textContent = t("Pause", "일시정지", "一時停止");
    request(current >= end || current === split ? -5 : current);
  };
  $("pairZero").onclick = () => select(0);
  $("pairSplit").onclick = () => select(split);
  $("pairResult").onclick = () => select(end);
  $("pairSlider").max = end;
  $("pairSlider").oninput = (e) => select(+e.target.value);
  $("pairFront").onclick = () => {
    cam = 0;
    select(current);
  };
  $("pairWrist").onclick = () => {
    cam = pick ? 2 : 3;
    select(current);
  };
  for (let k = 0; k < 2; k++)
    $("pairOpen" + k).onclick = () => {
      const side = sides[k];
      const row = side.rows[side.at + current].row;
      dismiss();
      jump(side.name, row, cam);
    };
  Promise.all((pick ? ["lift", "lift"] : ["drop", "bin"]).map(setup))
    .then((pair) => {
      sides = pair;
      request(split);
    })
    .catch(failed);
}
