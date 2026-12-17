// Public practice examples only. This file is excluded from private reviews.
(() => {
  "use strict";
  Object.assign(window.AText, {
    sideBySide: [
      "Same crop, two predictions",
      "같은 영역의 두 예측",
      "同じ範囲で予測を比較",
    ],
    boxSize: [
      "Width × height in the excerpt. Zoom only changes the display.",
      "발췌본 기준 가로 × 세로입니다. 확대해도 추론을 다시 하지 않습니다.",
      "抜粋映像での幅 × 高さです。拡大しても推論はやり直しません。",
    ],
    singleModel: [
      "Region at the sampled time",
      "표본 시각의 예측 영역",
      "標本時刻の予測範囲",
    ],
    noRegion: [
      "No region reached the threshold at this sample.",
      "이 시각에 기준을 넘은 영역이 없습니다.",
      "この標本で基準を満たす領域はありません。",
    ],
    chan: ["Compare signals for", "비교할 대상", "比較する対象"],
    lesson: ["Inspect the AI timeline", "AI 신호 살펴보기", "AIの信号を確認"],
    paired: [
      "Your intervals and the AI timeline",
      "내 기록과 AI 신호 비교",
      "自分の記録とAIの信号を比較",
    ],
    mine: ["My observations", "내가 표시한 구간", "自分の記録"],
    sample: ["Sample", "표본 시각", "標本時刻"],
    snapshot: ["Jump to sample", "표본 시각으로", "標本時刻へ"],
    box: [
      "Boxes show the highest score per model at the marked sample. Between samples, outlines refer to the previous sample for at most 150 ms. Use the time button to see its exact frame.",
      "모델별 최고 점수 상자만 표시합니다. 표본 사이의 점선은 최대 150 ms 전 위치입니다. 시각 버튼을 누르면 해당 표본으로 돌아갑니다.",
      "各モデルでスコアが最も高い枠を示します。標本の間の点線は最大150 ms前の位置です。時刻ボタンでそのコマに戻れます。",
    ],
    scene: [
      "The signal means at least one region scored 0.25 or above. The boxes may refer to different objects. This comparison does not match people or measure object counts.",
      "신호는 점수 0.25 이상인 영역이 하나 이상 있다는 뜻입니다. 두 상자는 서로 다른 대상을 가리킬 수도 있습니다. 사람을 대조하거나 개체 수를 세지 않습니다.",
      "スコアが0.25以上の領域が一つでもあると信号が出ます。二つの枠が別の対象を示すこともあります。人物の照合や個数の比較は行いません。",
    ],
    motion: [
      "The two rules use the same saved pose sequence. The bars show fall candidates. A signal can continue after the descent. The gray hatch shows undecided samples.",
      "같은 자세 기록에 두 규칙을 적용했습니다. 막대는 넘어짐 후보입니다. 내려가는 동작이 끝난 뒤에도 신호가 이어질 수 있습니다. 회색 빗금은 판정 보류입니다.",
      "同じ姿勢の記録に二つの規則を適用しました。棒は転倒の候補です。下降が終わっても信号が続くことがあります。灰色の斜線は判定保留です。",
    ],
    model_fire: ["Flame 640", "불꽃 640", "炎 640"],
    model_smoke: ["Fire + smoke 320", "불꽃·연기 320", "炎・煙 320"],
    model_vehicle: ["YOLO11n", "YOLO11n", "YOLO11n"],
    model_newcar: ["YOLO26n", "YOLO26n", "YOLO26n"],
    model_ppe: ["YOLO11n PPE", "YOLO11n PPE", "YOLO11n PPE"],
    model_newppe: ["YOLO26s PPE", "YOLO26s PPE", "YOLO26s PPE"],
    model_instant: ["Single pose", "순간 자세", "一時点の姿勢"],
    model_trend: ["Pose sequence", "자세 시계열", "姿勢の時系列"],
    hit: ["Candidate", "후보", "候補"],
    quiet: ["No signal", "신호 없음", "信号なし"],
    held: ["Undecided", "판정 보류", "判定保留"],
    raw: ["Positive samples", "신호가 있는 표본", "信号のある標本"],
    jump: ["Jump to first signal", "첫 신호로 이동", "最初の信号へ"],
    episodes: ["Signal intervals", "신호 구간", "信号の区間"],
    agree: ["Matched", "일치", "一致"],
    extraAI: ["Unmatched signals", "남은 신호", "対応しない信号"],
    miss: ["Unmatched marks", "남은 기록", "対応しない記録"],
    offset: [
      "Median start offset",
      "시작 차이 중앙값",
      "開始時刻のずれの中央値",
    ],
    sampleRate: ["5 Hz · precomputed", "5 Hz · 사전 계산", "5 Hz・計算済み"],
    limits: [
      "These results use only your marks on this example. They do not measure field performance. A missing signal cannot establish safety.",
      "이 예시에서 직접 남긴 기록과 비교한 결과입니다. 현장 성능을 나타내지 않으며, 신호가 없어도 안전을 확인할 수 없습니다.",
      "この例で自分が記録した区間との比較です。現場での性能を表すものではなく、信号がなくても安全とは判断できません。",
    ],
    method: [
      "Each bar spans the next 200 ms or ends at the clip boundary. Signals separated by at most 300 ms are joined into one interval. A pair needs at least 30% time overlap relative to its union. A negative offset means the signal started earlier.",
      "막대 하나는 다음 200 ms 또는 영상 끝까지입니다. 신호 사이 공백이 300 ms 이하면 하나로 합칩니다. 두 구간을 합친 시간 중 30% 이상 겹쳐야 한 쌍으로 봅니다. 시작 차이가 음수면 신호가 먼저 나온 것입니다.",
      "棒一つは次の200 msまたは映像の終わりまでです。信号の空白が300 ms以内なら一つの区間にまとめ、重なりが和集合の30%以上であれば一対とします。負の値は信号が先に始まったことを示します。",
    ],
    noCompare: [
      "Mark an interval before comparing. You can also declare that nothing was visible. Use the compare button under your marks.",
      "먼저 구간을 표시하거나 기록할 내용이 없다고 명시하세요. 기록 아래의 비교 버튼을 누르면 결과를 볼 수 있습니다.",
      "先に区間を記録するか、該当なしと明記してください。記録の下の比較ボタンで結果を確認できます。",
    ],
    noChannel: [
      "There are no marks for this category. Try another category or mark a new interval.",
      "이 종류의 기록이 없습니다. 다른 종류를 선택하거나 새 구간을 표시하세요.",
      "この種類には記録がありません。別の種類を選ぶか新たに記録してください。",
    ],
    uncertain: [
      "Scores withheld. A boundary falls outside the clip or a judgement needs review.",
      "영상 밖에 경계가 있거나 추가 검토가 필요한 구간이 있어 비교 수치를 보류합니다.",
      "境界が映像の外にあるか、再確認が必要なため比較の数値を表示しません。",
    ],
    unsupported: [
      "Only one model here has a smoke output. A missing class is not counted as a negative signal.",
      "여기서는 한 모델만 연기 출력을 지원합니다. 이 종류가 없는 모델은 신호 없음으로 세지 않습니다.",
      "ここで煙を扱うのは一つのモデルだけです。対象外のモデルは信号なしとして数えません。",
    ],
    markNow: ["Mark an interval ↑", "구간 표시하기 ↑", "区間を記録する ↑"],
    goList: ["Review marks", "기록 확인", "記録を確認"],
    heldNote: [
      "Hatch marks indicate uncertain observations or model holds.",
      "빗금은 판독이 어려운 구간 또는 모델이 판정을 보류한 표본입니다.",
      "斜線は判別が難しい区間またはモデルの判定保留です。",
    ],
    recalc: ["Review model files ↗", "모델 파일 확인 ↗", "モデルを確認 ↗"],
    see: ["Open this frame", "해당 프레임 열기", "このコマへ"],
    of: ["of", "중", "中"],
    originLink: ["Source", "출처", "出典"],
    snapTime: [
      "Time in the original excerpt",
      "영상 발췌본 시각",
      "抜粋映像の時刻",
    ],
    align: [
      "One pair per interval. Maximize the number of pairs, then total overlap.",
      "구간당 한 번만 짝지어 쌍의 수를 우선 늘리고, 다음으로 겹침 비율의 합이 큰 조합을 택합니다.",
      "区間ごとに一度だけ対応付けます。組の数を優先し、次に重なりの割合の合計が最大になる組み合わせを使います。",
    ],
    caution: [
      "Inspect signals first or mark the scene independently.",
      "AI 신호를 먼저 살펴보거나 직접 구간을 표시해 보세요.",
      "AIの信号を先に見るか、自分で区間を記録してみてください。",
    ],
  });
  const HASH =
    "d2f065c1cb5a175fc547ed10e835402cb28d86e4bee6ed622f01d63fe767f37e";
  const preferred = {
    windsor: "flame",
    parking: "vehicle",
    paver: "helmet",
    railcrew: "helmet",
    warehouse: "smoke",
    forward: "fall",
    site: "noHelmet",
    berlin: "vehicle",
  };
  const first = (key) => preferred[key];
  const samples = Object.keys(preferred),
    base = "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/";
  const q = new URLSearchParams(location.search);
  let data,
    current,
    channels = [],
    stream = [],
    col,
    clips = [],
    active;
  const variant = (lang) => (lang === "en" ? "" : "." + lang);
  const go = (key) => new URL(key, location.href);
  function link(el, url) {
    el.href = url;
    el.target = "_blank";
    el.rel = "noreferrer noopener";
  }
  function tag(ctx) {
    const { task, t, $, node } = ctx;
    if (!task) return;
    const art = data.files[task.ticket],
      text = $("Credit");
    const ref = node("a", t("originLink") + " ↗");
    link(ref, art.source);
    text.hidden = false;
    text.replaceChildren(art.credit + " · " + art.license + " · ", ref);
  }
  function translate(ctx) {
    const { lang, t, $, signals } = ctx;
    $("Catalog").href = "catalog.html?lang=" + lang + "#source-clock";
    link($("Study"), base + "docs/annotation" + variant(lang) + ".md");
    $("Examples").setAttribute("aria-label", t("examples"));
    $("Swap").setAttribute("aria-label", t("unsaved"));
    for (const [i, el] of clips.entries())
      el.lastElementChild.textContent = t(samples[i]);
    tag(ctx);
    if (ctx.task) panel(ctx);
  }
  async function buffer(file, hash, digest) {
    const res = await fetch(file, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
    });
    if (!res.ok) throw Error("file");
    const b = await res.arrayBuffer();
    if ((await digest(b)) !== hash) throw Error("integrity");
    return b;
  }
  async function init(ctx, select, digest) {
    const { node, button, $, t } = ctx;
    const bytes = await buffer("outputs/practice-signals.json", HASH, digest);
    data = JSON.parse(new TextDecoder().decode(bytes));
    if (
      data.scope !== "practice-only" ||
      data.stepMS !== 200 ||
      data.fps !== 20 ||
      data.threshold !== 0.25 ||
      samples.some((k) => !data.predictions[k])
    )
      throw Error("schema");
    clips = samples.map((key) => {
      const box = button("", () => select(key));
      const image = node("img");
      image.alt = "";
      image.width = 160;
      image.height = 90;
      image.src = "media/" + key + ".jpg";
      image.decoding = "async";
      image.addEventListener(
        "error",
        () => {
          image.hidden = true;
        },
        { once: true },
      );
      box.dataset.scene = key;
      box.append(image, node("span", t(key)));
      return box;
    });
    $("Examples").replaceChildren(...clips);
    const code = samples.includes(q.get("clip")) ? q.get("clip") : "windsor";
    const tick =
      q.has("tick") && /^[0-9]{1,6}$/.test(q.get("tick"))
        ? Number(q.get("tick"))
        : code === "windsor"
          ? 56
          : 0;
    return [code, tick, q.get("reveal") === "1"];
  }
  function task(key) {
    const n = data.files[key].frames;
    return {
      schema: 1,
      mode: "practice",
      ticket: key,
      policy: HASH,
      begin: 0,
      end: n * 50,
      width: 960,
      height: 540,
      timeline: [[50, n]],
    };
  }
  async function load(key, digest) {
    const bytes = await buffer(
      "media/" + key + ".mp4",
      data.files[key].sha256,
      digest,
    );
    return new Blob([bytes], { type: "video/mp4" });
  }
  function url() {
    const u = new URL(location.href);
    if (u.searchParams.get("clip") !== current) {
      u.searchParams.set("clip", current);
      u.searchParams.delete("tick");
      u.searchParams.delete("reveal");
      history.replaceState(history.state, "", u);
    }
  }
  function choose(ctx) {
    current = ctx.task.ticket;
    for (const el of clips)
      el.setAttribute("aria-pressed", String(el.dataset.scene === current));
    channels = [
      ...new Set(Object.values(data.predictions[current]).flatMap(Object.keys)),
    ];
    col = first(current);
    url();
    tag(ctx);
    panel(ctx);
  }
  function selectMarked(rows, kind) {
    const available = channels.filter((label) =>
      rows.some((row) => row.kind === label),
    );
    if (available.includes(kind)) col = kind;
    else if (available.length && !available.includes(col)) col = available[0];
  }
  // Align shared links once dimensions and media are ready. Do not disturb a
  // visitor who has already started scrolling or returned with Back.
  const focus = location.hash;
  const interrupt = new AbortController();
  let firstLoad = true;
  for (const type of [
    "pointerdown",
    "keydown",
    "wheel",
    "touchstart",
    "hashchange",
  ])
    addEventListener(type, () => interrupt.abort(), {
      passive: true,
      signal: interrupt.signal,
    });
  function arrived() {
    if (!firstLoad) return;
    firstLoad = false;
    const move =
      !interrupt.signal.aborted &&
      location.hash === focus &&
      performance.getEntriesByType("navigation")[0]?.type !== "back_forward";
    interrupt.abort();
    if (
      !move ||
      !["#anWorkspace", "#marks", "#guide", "#anEdit", "#anLesson"].includes(
        focus,
      )
    )
      return;
    const section = document.querySelector(focus);
    if (section && !section.hidden)
      section.scrollIntoView({ block: "start", behavior: "instant" });
  }
  function sample(v) {
    if (v === "X" || v === "U") return "held";
    return v === "F" || Array.isArray(v) ? "hit" : "quiet";
  }
  function rowify(array, state, end) {
    const out = [];
    for (let i = 0; i < array.length; i++) {
      if (sample(array[i]) !== state) continue;
      out.push({ fromMS: i * 200, toMS: Math.min(i * 200 + 200, end) });
    }
    return out;
  }
  function combine(list, gap = 300) {
    const spans = [];
    for (const item of list) {
      const last = spans.at(-1);
      if (last && item.fromMS - last.toMS <= gap) last.toMS = item.toMS;
      else spans.push({ ...item });
    }
    return spans;
  }
  // Both tracks are disjoint and time-ordered. Crossing matches cannot have
  // positive overlap. Maximize pair count first, then the sum of temporal IoUs.
  function compare(marks, preds) {
    const score = (a, b) =>
      a.count > b.count || (a.count === b.count && a.total >= b.total) ? a : b;
    const empty = { count: 0, total: 0, offsets: [] };
    let row = Array(preds.length + 1).fill(empty);
    for (const ref of marks) {
      const next = [empty];
      for (const [j, model] of preds.entries()) {
        const overlap =
          Math.min(ref.toMS, model.toMS) - Math.max(ref.fromMS, model.fromMS);
        const union =
          Math.max(ref.toMS, model.toMS) - Math.min(ref.fromMS, model.fromMS);
        let top = score(row[j + 1], next[j]);
        if (10 * overlap >= 3 * union) {
          const prev = row[j];
          top = score(top, {
            count: prev.count + 1,
            total: prev.total + overlap / union,
            offsets: [...prev.offsets, model.fromMS - ref.fromMS],
          });
        }
        next.push(top);
      }
      row = next;
    }
    const { offsets, count, total } = row.at(-1);
    offsets.sort((a, b) => a - b);
    const m = count >> 1;
    const offset = count
      ? count % 2
        ? offsets[m]
        : (offsets[m - 1] + offsets[m]) / 2
      : null;
    return {
      count,
      total,
      more: preds.length - count,
      missing: marks.length - count,
      offset,
    };
  }
  function models() {
    const list = [];
    for (const [i, [name, tracks]] of Object.entries(
      data.predictions[current],
    ).entries()) {
      const v = tracks[col];
      if (!v) continue;
      const active = rowify(v, "hit", data.files[current].frames * 50);
      const held = rowify(v, "held", data.files[current].frames * 50);
      list.push({ i, name, v, active, held, spans: combine(active) });
    }
    return list;
  }
  function controls(ctx, cls) {
    const { t, node, button } = ctx;
    const el = node("div", "", "an-row " + cls);
    const group = node("div", "", "an-group");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", t("chan"));
    for (const key of channels) {
      const b = button(t(key), () => {
        col = key;
        const next = active;
        panel(next);
        next.changed();
        const after = document.querySelector(
          "." + cls + " [aria-pressed=true]",
        );
        after?.focus({ preventScroll: true });
      });
      b.setAttribute("aria-pressed", String(col === key));
      group.append(b);
    }
    if (channels.length === 1) el.append(node("b", t(col)));
    else el.append(group);
    return el;
  }
  function position(ctx) {
    active = ctx;
    const { t, $, now, seconds } = ctx;
    if (!ctx.signals || now == null) return;
    const j = Math.floor(now / 200);
    const sampleBtn = $("ModelBar").querySelector(".an-sample");
    if (!sampleBtn) return;
    sampleBtn.textContent = t("sample") + " " + seconds(j * 200);
    sampleBtn.title = t("snapshot");
    for (const { i, v } of stream) {
      const el = $("ModelBar").querySelector(".an-model-" + i + " b");
      const at = v[j];
      el.textContent = Array.isArray(at) ? at[0].toFixed(2) : t(sample(at));
      el.dataset.state = sample(at);
    }
    for (const p of document.querySelectorAll("#anLesson .an-strip"))
      p.style.setProperty(
        "--cursor",
        Math.max(0, Math.min(100, (now * 100) / ctx.task.end)) + "%",
      );
  }
  // Both views use the same source pixels, even when the winning boxes are
  // far apart. Never invent an exact sample from an adjacent frame.
  let lastCrop = "";
  function pair(ctx, buffer) {
    const { node, t, $, seconds, now, task, button } = ctx;
    const aside = $("Peek");
    if (!aside) return;
    const j = Math.floor(now / 200),
      ms = j * 200;
    const code = [task.ticket, col, ms].join("/");
    if (lastCrop === code || (lastCrop === code + "?" && now !== ms)) return;
    const at = button(seconds(ms), () => active.locate(ms), "an-sample");
    at.title = t("snapshot");
    const head = node("div", "", "an-bar");
    head.append(
      node("h3", t(stream.length === 2 ? "sideBySide" : "singleModel")),
      at,
    );
    aside.replaceChildren(head);
    lastCrop = code;
    if (ms !== now) {
      aside.append(button(t("snapshot"), () => active.locate(ms)));
      lastCrop += "?";
      return;
    }
    const boxes = stream.map((k) => k.v[j]).filter(Array.isArray);
    if (!boxes.length) {
      aside.append(node("p", t("noRegion")));
      return;
    }
    const left = Math.min(...boxes.map((r) => r[1])),
      top = Math.min(...boxes.map((r) => r[2]));
    const right = Math.max(...boxes.map((r) => r[3])),
      bottom = Math.max(...boxes.map((r) => r[4]));
    const width = Math.min(
      960,
      Math.ceil(
        Math.max(192, 1.55 * (right - left), (1.55 * (bottom - top) * 16) / 9),
      ),
    );
    const height = (width * 9) / 16;
    const sx = Math.max(0, Math.min(960 - width, (left + right - width) / 2));
    const sy = Math.max(0, Math.min(540 - height, (top + bottom - height) / 2));
    const both = node("div", "", "an-crops");
    for (const { i, name, v } of stream) {
      const pane = node("div", "", "an-model-" + i),
        view = node("canvas"),
        cap = node("p");
      const model = String.fromCharCode(65 + i) + " · " + t("model_" + name);
      view.width = 448;
      view.height = 252;
      const g = view.getContext("2d", { alpha: false });
      g.drawImage(buffer, sx, sy, width, height, 0, 0, view.width, view.height);
      const box = v[j];
      let label = t("quiet");
      if (box) {
        const [, x1, y1, x2, y2] = box;
        const k = view.width / width;
        const rect = [
          (x1 - sx) * k,
          (y1 - sy) * k,
          (x2 - x1) * k,
          (y2 - y1) * k,
        ];
        g.strokeStyle = "#051120aa";
        g.lineWidth = 8;
        g.strokeRect(...rect);
        g.strokeStyle = i ? "#ffd472" : "#54ffe6";
        g.lineWidth = 5;
        g.strokeRect(...rect);
        label = x2 - x1 + " × " + (y2 - y1) + " px";
      }
      view.setAttribute("role", "img");
      view.setAttribute("aria-label", model + " · " + label);
      cap.append(node("b", model), node("span", label));
      pane.append(view, cap);
      both.append(pane);
    }
    aside.append(both, node("p", t("boxSize")));
  }
  function overlay(ctx, c, rect, buffer) {
    pair(ctx, buffer);
    const j = Math.floor(ctx.now / 200),
      held = ctx.now !== j * 200;
    const thick = Math.max(
      2.6,
      (c.canvas.width / (c.canvas.clientWidth || 700)) * 2.2,
    );
    c.save();
    for (const { i, v } of stream) {
      if (!Array.isArray(v[j])) continue;
      const [, l, t, r, b] = v[j];
      const args = [
        (l - rect.x) * rect.scale,
        (t - rect.y) * rect.scale,
        (r - l) * rect.scale,
        (b - t) * rect.scale,
      ];
      c.setLineDash(
        held ? [thick * 2, thick * 1.4] : i ? [thick * 4, thick * 1.1] : [],
      );
      c.strokeStyle = "#00101ec0";
      c.lineWidth = thick + 2;
      c.strokeRect(...args);
      c.lineWidth = thick;
      c.strokeStyle = i ? "#ffd472" : "#54ffe6";
      c.strokeRect(...args);
    }
    c.restore();
  }
  function tracks(ctx, line) {
    if (!ctx.signals) return;
    const { $ } = ctx;
    for (const { i, active, held } of stream) {
      const track = line(active, "an-model-" + i);
      const blocks = line(held.map((p) => ({ ...p, certainty: "unclear" })));
      track.append(...blocks.children);
      $("Bands").append(track);
    }
  }
  function jump(ctx, ms) {
    ctx.locate(ms);
    ctx.$("Workspace").scrollIntoView({ block: "start" });
  }
  function strip(ctx, text, rows, style, holds = []) {
    const { node, button, task, seconds, t } = ctx;
    const row = node("div", "", "an-strip-row " + style);
    const line = node("div", "", "an-strip");
    for (const k of [...rows, ...holds]) {
      const el = node(
        "i",
        "",
        k.certainty === "unclear" || holds.includes(k) ? "unclear" : "",
      );
      el.style.left = (100 * k.fromMS) / task.end + "%";
      el.style.width = (100 * (k.toMS - k.fromMS)) / task.end + "%";
      line.append(el);
    }
    row.append(node("b", text));
    const b = button(
      "",
      () => jump(ctx, rows[0]?.fromMS ?? 0),
      "an-strip-button",
    );
    b.setAttribute(
      "aria-label",
      text + " · " + t("see") + " " + seconds(rows[0]?.fromMS ?? 0),
    );
    b.append(line);
    row.append(b, node("span", String(rows.length)));
    return row;
  }
  function panel(ctx) {
    active = ctx;
    const {
      t,
      node,
      button,
      $,
      signals,
      events,
      task,
      borderline,
      markedEmpty,
      comparing,
      seconds,
      lang,
    } = ctx;
    const info = t(current === "forward" ? "staged" : "public");
    $("Origin").textContent = info + (signals ? " · " + t("sampleRate") : "");
    $("Peek")?.remove();
    lastCrop = "";
    const inspect = $("Inspect"),
      jumpLink = $("Skip"),
      box = $("Lesson"),
      bar = $("ModelBar");
    stream = signals ? models() : [];
    inspect.textContent = t(signals ? "conceal" : "inspect");
    inspect.setAttribute("aria-pressed", String(signals));
    jumpLink.hidden = !signals;
    box.hidden = bar.hidden = !signals;
    box.replaceChildren();
    bar.replaceChildren();
    if (!signals) return;
    const marks = events.filter((row) => row.kind === col);
    const accessible = markedEmpty || marks.length > 0;
    const uncertain =
      borderline ||
      marks.some((r) => r.certainty === "unclear" || r.leftOpen || r.rightOpen);
    const compareHere = comparing && accessible && !uncertain;
    if (current !== "forward") {
      const aside = node("div");
      aside.id = "anPeek";
      $("Edit").append(aside);
    }
    const top = controls(ctx, "an-switch-bar");
    top.append(
      button(
        t("sample"),
        () => active.locate(Math.floor((active.now || 0) / 200) * 200),
        "an-sample",
      ),
    );
    const key = node("div", "", "an-keys");
    for (const { i, name } of stream) {
      const chip = node("span", "", "an-model-" + i);
      chip.append(
        node("span", String.fromCharCode(65 + i) + " · " + t("model_" + name)),
        node("b", "—"),
      );
      key.append(chip);
    }
    bar.append(top, key);
    const el = node("section", "", "an-box");
    const head = node("div", "", "an-bar");
    head.append(
      node("h2", t(comparing ? "paired" : "lesson")),
      node("span", t("sampleRate"), "an-pill"),
    );
    const actions = controls(ctx, "an-switch-panel");
    const anchor = node("a", t("reviewAgain"));
    anchor.href = "#anWorkspace";
    actions.append(anchor);
    const plot = node("div", "", "an-plot");
    const timeline = node("div", "", "an-strip-row an-axis");
    timeline.append(node("span", t("sample")));
    const axis = node("div");
    for (const k of [0, task.end / 2, task.end])
      axis.append(node("span", seconds(k)));
    timeline.append(axis);
    plot.append(timeline);
    if (comparing) plot.append(strip(ctx, t("mine"), marks, "an-marks"));
    for (const { name, i, active, held } of stream)
      plot.append(
        strip(
          ctx,
          String.fromCharCode(65 + i) + " · " + t("model_" + name),
          active,
          "an-model-" + i,
          held,
        ),
      );
    el.append(head, actions, plot);
    if (
      marks.some((r) => r.certainty === "unclear") ||
      stream.some((r) => r.held.length)
    )
      el.append(node("p", t("heldNote")));
    const summary = node(
      "p",
      t(
        !comparing
          ? "noCompare"
          : !accessible
            ? "noChannel"
            : uncertain
              ? "uncertain"
              : "limits",
      ),
      "an-remark",
    );
    el.append(summary);
    const grid = node("div", "", "an-results");
    for (const { name, i, v, active, spans, held } of stream) {
      const article = node("div", "", "an-stat an-model-" + i);
      article.append(
        node("h3", String.fromCharCode(65 + i) + " · " + t("model_" + name)),
      );
      const nums = node("dl");
      function metric(label, x) {
        const cell = node("div");
        cell.append(node("dt", t(label)), node("dd", String(x)));
        nums.append(cell);
      }
      metric("raw", active.length + " / " + v.length);
      metric("episodes", spans.length);
      if (current === "forward") metric("held", held.length + " / " + v.length);
      if (compareHere) {
        const { count, more, missing, offset } = compare(marks, spans);
        metric("agree", count);
        metric("extraAI", more);
        metric("miss", missing);
        metric(
          "offset",
          offset == null ? "—" : (offset > 0 ? "+" : "") + offset + " ms",
        );
      }
      article.append(nums);
      const jumps = node("div", "", "an-row");
      if (active.length > 0) {
        for (const [index, p] of spans.entries()) {
          const btn = button(
            (index === 0 ? t("jump") + " · " : "") + seconds(p.fromMS),
            () => jump(ctx, p.fromMS),
          );
          btn.setAttribute(
            "aria-label",
            t("model_" + name) + " · " + t("see") + " " + seconds(p.fromMS),
          );
          jumps.append(btn);
        }
      } else jumps.append(node("span", t("quiet")));
      article.append(jumps);
      grid.append(article);
    }
    el.append(grid);
    if (col === "smoke") el.append(node("p", t("unsupported")));
    if (current === "forward") el.append(node("p", t("motion")));
    else el.append(node("p", t("box")), node("p", t("scene")));
    el.append(node("p", t("method") + " " + t("align")));
    const foot = node("div", "", "an-row");
    const nav = node("a", t("markNow"));
    nav.href = "#anEdit";
    const hist = node("a", t("goList"));
    hist.href = "#marks";
    const file = node("a", t("recalc"));
    link(file, base + "docs/annotation" + variant(lang) + ".md");
    foot.append(nav, hist, file);
    el.append(foot);
    box.append(el);
    position(ctx);
  }
  window.annotationPractice = {
    init,
    task,
    load,
    translate,
    first,
    choose,
    tracks,
    panel,
    position,
    overlay,
    channel: () => col,
    arrived,
    selectMarked,
    compare,
    combine,
  };
})();
