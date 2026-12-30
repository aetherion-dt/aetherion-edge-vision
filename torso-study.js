// The audit uses aggregate counts only. The live demo scenes are separate.
import { locale, names, words } from "./torso-copy.js";
const pin = "02131b79441f96f22000878084bb5b5226369a840522d51a76e4095531b26865";
const glossary = {
  title: [
    "Can a repeatable pose still be wrong?",
    "매번 같은 자세로 인식하면 정확한 걸까요?",
    "何度も同じ位置に出れば正確？",
  ],
  subtitle: [
    "We checked both shoulders and hips against annotations for 469 people in 246 photos, plus 50 control photos.",
    "사진 246장의 사람 주석 469건에서 양쪽 어깨와 골반 위치를 확인했습니다. 사람 주석이 없는 사진 50장도 포함했습니다.",
    "246枚の写真で延べ469人分の肩と腰の位置を照合しました。人物の注釈がない50枚も加えています。",
  ],
  saved: [
    "Precomputed · COCO 2017 val",
    "미리 계산 · COCO 2017 검증용 사진",
    "計算済み · COCO 2017 検証用画像",
  ],
  quality: ["Resolution", "해상도", "解像度"],
  native: ["Original", "원본", "元の解像度"],
  half: ["Half on each axis", "가로·세로 절반", "縦横を半分に縮小"],
  limit: ["Error limit", "허용 오차", "許容誤差"],
  key: ["Model", "모델", "モデル"],
  difference: [
    "Extra correct poses at the same count",
    "같은 수를 골랐을 때 맞힌 건수 차이",
    "同じ件数を選んだときの正解数の差",
  ],
  keep: ["Keep poses that repeat", "세 방향 이상 유지", "3方向以上で再現"],
  all: ["All eligible", "관절 기준 통과 전체", "関節の基準を満たす全件"],
  score: ["Highest person score", "사람 점수 높은 순", "人物スコアの高い順"],
  minimum: [
    "Highest weakest joint score",
    "가장 약한 관절 점수순",
    "4点の最低スコアが高い順",
  ],
  precision: [
    "Lowest predicted uncertainty",
    "예측 불확실성이 낮은 순",
    "予測の不確かさが小さい順",
  ],
  compare: [
    "Compare shifts with",
    "이동 검사와 비교할 기준",
    "ずらす方法との比較対象",
  ],
  scoreLabel: ["Correct", "위치 일치", "位置が一致"],
  bad: ["Joints outside limit", "허용 오차 초과", "許容誤差を超過"],
  extra: ["No matching label", "짝이 없는 후보", "対応する正解なし"],
  count: ["Accepted", "선택", "採用"],
  kept: [
    "Kept {0} poses in each method",
    "두 방법 모두 {0}건 선택",
    "どちらも{0}件を採用",
  ],
  more: [
    "{0} more correct after the shift test",
    "이동 검사로 {0}건 더 일치",
    "ずらす方法で正解が{0}件増加",
  ],
  less: [
    "{0} fewer correct after the shift test",
    "이동 검사로 {0}건 덜 일치",
    "ずらす方法で正解が{0}件減少",
  ],
  equal: ["Same number correct", "일치한 건수가 같습니다", "正解数は同じです"],
  chartTitle: [
    "Where the predictions landed",
    "선택한 자세를 주석과 대조한 결과",
    "推定した姿勢と正解の照合結果",
  ],
  interval: [
    "95% range across 5,000 photo resamples",
    "사진을 5,000회 재표집한 95% 구간",
    "写真単位で5,000回復元抽出した95%区間",
  ],
  contains: [
    "The range includes zero. Neither method has a clear edge in this sample.",
    "구간에 0이 포함됩니다. 이 표본에서는 두 방법의 차이가 뚜렷하지 않습니다.",
    "区間に0を含むため、この標本ではどちらが有利か判断できません。",
  ],
  away: [
    "The range excludes zero in this sample. This comparison is descriptive and excludes other sites.",
    "이 표본에서는 구간에 0이 들어가지 않습니다. 다른 현장에도 적용되는지는 따로 확인해야 합니다.",
    "この標本では区間が0をまたぎません。他の現場でも同じ傾向かどうかは未検証です。",
  ],
  baseline: [
    "Difference from the selected scoring rule. Positive values favor the shift test.",
    "이동 검사로 맞힌 건수에서 비교 기준으로 맞힌 건수를 뺐습니다. 양수면 이동 검사가 더 많이 맞혔습니다.",
    "ずらす方法の正解数から、比較対象の正解数を引いた値です。正なら、ずらす方法で正解が多くなります。",
  ],
  spent: [
    "The repeat test uses five model passes per photo. Ranking by score needs one. The count is fixed within each model only.",
    "이동 검사는 사진마다 다섯 번, 점수순 선택은 한 번 추론합니다. 선택 건수는 같은 모델 안에서만 맞췄습니다.",
    "写真1枚につき、ずらす方法は推論5回、スコア順は1回です。採用件数はモデルごとにそろえています。",
  ],
  benchmark: [
    "What did the shift test miss?",
    "사진을 옮겨 보는 검사에서도 놓친 자세는 무엇일까요?",
    "ずらす方法で見落とした姿勢",
  ],
  labelHit: [
    "Correct out of 469 labels",
    "사람 주석 469건 중 일치",
    "延べ469人分の正解のうち一致",
  ],
  recall: ["Of all labels", "전체 주석 기준", "全正解のうち"],
  precisionLabel: [
    "Of retained poses",
    "선택한 자세 기준",
    "採用した姿勢のうち",
  ],
  reject: [
    "Eligible poses set aside",
    "관절 기준 통과 후 보류",
    "関節の基準通過後に保留",
  ],
  control: [
    "Control photos with a retained prediction",
    "후보가 남은 대조 사진",
    "候補が残った対照写真",
  ],
  misses: [
    "{0} labels missed, including {1} that had been correct before filtering.",
    "주석 {0}건을 놓쳤습니다. 이 중 {1}건은 이동 검사 전에 맞게 잡혔습니다.",
    "一致しなかった正解は{0}件です。このうち{1}件は、絞り込む前には正しく推定できていました。",
  ],
  strata: ["Size and visibility", "사람 크기와 가림", "人物の大きさと見え方"],
  tall: ["120 px or taller", "높이 120px 이상", "高さ120画素以上"],
  tiny: ["Below 120 px", "높이 120px 미만", "高さ120画素未満"],
  clear: ["All four visible", "네 곳 모두 보임", "4点とも見える"],
  hidden: ["At least one hidden", "한 곳 이상 가려짐", "1点以上隠れている"],
  one: ["Selected score rule", "비교 점수순", "比較対象のスコア順"],
  locations: [
    "Correct / all reference torsos in each group. Misses stay in the denominator. Height is measured in the original photo and does not indicate distance.",
    "그룹별 일치 건수를 전체 주석 수로 나눴습니다. 놓친 주석도 분모에 포함합니다. 원본 사진 속 높이로 나눴으며 실제 거리는 알 수 없습니다.",
    "各グループで正しく推定できた人数を、見落としを含む正解の人数で割りました。元画像での高さから実際の距離は分かりません。",
  ],
  repeatability: [
    "When all four shifts agree",
    "네 방향 모두 일치했을 때",
    "4方向すべてで再現した場合",
  ],
  remain: [
    "{0} of {1} did not meet the reference criterion.",
    "{1}건 중 {0}건은 정답 기준을 충족하지 못했습니다.",
    "{1}件のうち{0}件は正解の条件を満たしませんでした。",
  ],
  bins: [
    "Shift matches · correct / eligible",
    "일치한 방향 수별 정답 / 관절 기준 통과",
    "一致した方向数ごとの正解数 / 候補数",
  ],
  sample: ["Read the protocol", "평가 기준과 한계", "評価条件と限界"],
  matching: [
    "Match each eligible pose and annotated box at most once, in descending IoU order starting at 0.50. A correct pose places four joints within the selected RMS limit relative to the longer side of the labeled box. Shifts always use 10% of the predicted side, even when the label limit is 5%.",
    "상자 겹침 비율(IoU) 0.50 이상에서 큰 순서대로 한 번만 짝을 정합니다. 어깨와 골반 네 곳의 평균제곱근 거리가 기준 영역의 긴 변에 선택 비율을 곱한 값 이내여야 맞힌 것으로 봅니다. 이동 검사의 허용 거리는 정답 설정과 무관하게 예측 상자 긴 변의 10%입니다.",
    "枠の重なりがIoU 0.50以上の組を、大きい順に一度だけ対応付けます。左右の肩と腰の4点の二乗平均平方根距離が正解枠の長辺に対して指定した割合以内なら正解です。移動前後の照合には常に推定枠の長辺の10%を使います。",
  ],
  method: [
    "The comparison pools the photos and accepts as many poses as the shift test. Each resample includes all observations for each selected photo. The main comparison uses original photos, a 10% limit and the person score. Other comparisons are exploratory.",
    "모든 사진의 후보를 모아 이동 검사가 남긴 건수만큼 점수순으로 고릅니다. 재표집할 때도 한 사진의 결과는 모두 함께 뽑습니다. 주 비교는 원본·10% 허용 오차·사람 점수순입니다. 나머지는 보조 분석입니다.",
    "写真全体で、ずらす方法が採用した件数と同数をスコア順に選びます。再抽出では写真ごとにすべての結果をまとめて扱います。主な比較は元画像、許容誤差10%、人物スコア順の条件で、他は補足分析です。",
  ],
  ignored: [
    "{0} predictions were excluded where labels were incomplete. Unmatched predictions include duplicates and possible missing annotations. Some hidden points were estimated by annotators. Neither controls nor unmatched poses are confirmed false alarms.",
    "관절 주석이 불완전한 사람과 겹치는 후보 {0}건은 제외했습니다. 짝이 없는 후보에는 중복이나 주석 누락이 있을 수 있습니다. 가려진 위치는 주석 작성자도 추정했습니다. 대조 사진이나 짝이 없는 후보만으로 오경보를 확정할 수 없습니다.",
    "関節の注釈が不完全な人物と重なる候補を{0}件除外しました。対応する正解がない候補には重複や注釈漏れの可能性があります。隠れた位置は注釈者も推定しています。これだけで誤報とは断定できません。",
  ],
  reason: [
    "These photos are separate from the station and worksite examples. They may have been seen during model development. There is no event timing or safety evaluation. The reduced-resolution copy is resized back to the original dimensions before inference.",
    "이 사진들은 역과 공사 현장의 예시와 별개이며 모델 개발 단계에서 쓰였을 수 있습니다. 사건 발생 시점이나 안전 성능은 평가하지 않았습니다. 축소 조건에서는 줄인 사진을 원래 크기로 되돌린 뒤 추론했습니다.",
    "駅や工事現場の例とは別の写真です。モデル開発時に使われた可能性があります。事象の時刻や安全性は評価していません。縮小条件では元の大きさに戻してから推論しました。",
  ],
  provenance: [
    "Annotations by the COCO Consortium, CC BY 4.0. Counts and error groups were derived for this study. No COCO photos are supplied.",
    "주석은 COCO Consortium의 CC BY 4.0 자료입니다. 여기서는 주석을 이용해 집계와 오차 구간을 만들었습니다. COCO 사진은 제공하지 않습니다.",
    "COCO Consortiumの注釈（CC BY 4.0）を基に集計と誤差の分類を行いました。COCOの写真は配布していません。",
  ],
  raw: ["Download counts", "집계 파일", "集計データ"],
  inspect: ["Read the frozen plan", "사전 공개한 계획", "事前に公開した計画"],
  fixed: ["Main settings", "주 비교로 돌아가기", "主な比較条件に戻す"],
};

const tr = (key, ...args) => {
  const l = { ko: 1, ja: 2 }[locale()] || 0;
  return (glossary[key] || words[key])[l].replace(
    /\{(\d+)\}/g,
    (_, i) => args[+i],
  );
};
const rate = (a, n) => (n ? ((100 * a) / n).toFixed(1) + "%" : "—");
const sign = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + -n : "0");
const models = ["fall", "multi", "rf"];
const methods = ["score", "minimum", "precision"];
export function audit(el) {
  const qs = new URL(location.href).searchParams;
  const from = (k, set, defaultValue) =>
    set.includes(qs.get(k)) ? qs.get(k) : defaultValue;
  const s = {
    m: from("m", models, "rf"),
    res: from("res", ["native", "half"], "native"),
    rule: from("pick", methods, "score"),
    level: qs.get("rms") === "5" ? 1 : 0,
  };
  let data = null,
    err = false;
  const active = () => (s.m === "rf" ? methods : methods.slice(0, 2));
  function options(k, key, items) {
    return `<div class="ptControl"><span>${tr(key)}</span><div class="ptSegments" role="group" aria-label="${tr(key)}">${items.map(([value, label]) => `<button type="button" data-param="${k}" data-choice="${value}" aria-pressed="${String(s[k]) === String(value)}">${label}</button>`).join("")}</div></div>`;
  }
  function selector(k, key, items) {
    return `<label class="ptControl"><span>${tr(key)}</span><select data-param="${k}">${items.map((v) => `<option value="${v}" ${s[k] === v ? "selected" : ""}>${tr(v)}</option>`).join("")}</select></label>`;
  }
  function record() {
    const url = new URL(location.href);
    for (const [key, value] of [
      ["m", s.m],
      ["res", s.res],
      ["pick", s.rule],
      ["rms", s.level ? "5" : "10"],
    ])
      url.searchParams.set(key, value);
    history.replaceState(history.state, "", url);
  }
  function set(k, v) {
    if (k === "reset")
      Object.assign(s, { res: "native", rule: "score", level: 0 });
    else s[k] = k === "level" ? Number(v) : v;
    if (!active().includes(s.rule)) s.rule = "score";
    record();
    render();
    const restore =
      k === "reset"
        ? "[data-restore]"
        : `[data-param="${k}"]${k === "rule" ? "" : '[data-choice="' + v + '"]'}`;
    el.querySelector(restore)?.focus({ preventScroll: true });
  }
  async function load() {
    try {
      data = await PlumeCore.json("outputs/torso-check.json", pin);
      PlumeCore.check(
        data.schema === 1 && data.photos === 296 && data.labels === 469,
      );
    } catch {
      err = true;
    }
  }
  const metrics = (a, b, label) =>
    `<div><span>${tr(label)}</span><b>${rate(a, b)}</b><small>${a} / ${b}</small></div>`;
  function render() {
    if (err) {
      el.textContent = tr("errData");
      return;
    }
    if (!data) return;
    if (!active().includes(s.rule)) s.rule = "score";
    const open = el.querySelector("details")?.open;
    const title = document.querySelector("#poseLab .ptHeading");
    title.querySelector("h1").textContent = tr("title");
    title.querySelector("p").textContent = tr("subtitle");
    document.title = tr("title") + " · Aetherion Edge Vision";
    const row = data.results[s.res][s.m],
      limit = s.level ? "strict" : "good";
    const { repeat, all } = row.methods,
      ref = row.methods[s.rule],
      perfect = row.byVotes[4];
    const success = repeat[limit],
      paired = row.paired[s.rule],
      diff = paired.delta[s.level],
      [lo, hi] = paired.interval[s.level];
    const max = Math.max(
      5,
      Math.ceil(Math.max(Math.abs(lo), Math.abs(hi), Math.abs(diff)) / 5) * 5,
    );
    const left = (x) => 50 + (45 * x) / max;
    const stage = (label, item) => {
      const nums = [
        item[limit],
        item.n - item[limit] - item.unmatched,
        item.unmatched,
      ];
      const colors = ["good", "bad", "extra"];
      return `<div class="ptHist">
       <div><b>${tr(label)}</b><span>${tr("count")} ${item.n}</span></div>
       <div class="ptScale" aria-hidden="true">${nums.map((v, i) => `<i data-type="${colors[i]}" style="width:${(100 * v) / all.n}%"></i>`).join("")}</div>
       <div class="ptList">${nums.map((v, i) => `<span><i data-type="${colors[i]}"></i>${tr(i ? colors[i] : "scoreLabel")} <b>${v}</b></span>`).join("")}</div>
      </div>`;
    };
    const group = (entry, i, cls) => {
      const correct = entry.byTarget[i][s.level + 1],
        n = data.counts[i];
      return `<div class="ptMark"><div class="ptMini"><i style="width:${(100 * correct) / n}%" data-type="${cls}"></i></div>
      <b>${correct} / ${n}</b></div>`;
    };
    const miss = data.labels - success,
      removed = all[limit] - success;
    el.innerHTML = `<div class="ptAuditTop">
    ${options(
      "m",
      "key",
      models.map((k) => [k, names[k]]),
    )}
    ${options("res", "quality", [
      ["native", tr("native")],
      ["half", tr("half")],
    ])}
    ${options("level", "limit", [
      [0, "10%"],
      [1, "5%"],
    ])}
    ${selector("rule", "compare", active())}
    </div>
    <div class="ptAuditLine"><span>${tr("saved")}</span><button type="button" data-restore>${tr("fixed")}</button></div>
    <div class="ptAuditMain">
     <div class="ptCard ptChart">
      <h2>${tr("chartTitle")}</h2>
      <p>${tr("kept", repeat.n)}</p>
      ${stage("all", all)}${stage("keep", repeat)}${stage(s.rule, ref)}
      <p>${tr("spent")}</p>
     </div>
     <div class="ptCard ptEffect">
       <h2>${tr("difference")}</h2>
       <div class="ptEffectMain"><b>${sign(diff)}</b><strong>${tr(diff > 0 ? "more" : diff < 0 ? "less" : "equal", Math.abs(diff))}</strong></div>
       <p>${tr("interval")}</p>
       <div class="ptCi" role="img" aria-label="${tr("interval")} · ${sign(lo)} … ${sign(hi)}">
        <div class="ptAxis"></div>
        <div class="ptNull"></div>
        <div class="ptExtent" style="left:${left(lo)}%;width:${left(hi) - left(lo)}%"></div>
        <div class="ptValue" style="left:${left(diff)}%"></div>
        <span style="left:${left(lo)}%">${sign(lo)}</span>
        <span style="left:${left(hi)}%">${sign(hi)}</span>
        <b>0</b>
       </div>
       <p class="ptKey">${tr(lo <= 0 && hi >= 0 ? "contains" : "away")}</p>
       <p>${tr("baseline")}</p>
     </div>
    </div>
    <div class="ptCard ptCoverage">
     <h2>${tr("benchmark")}</h2><p>${tr("misses", miss, removed)}</p>
     <div class="ptFractions">
      ${metrics(success, data.labels, "recall")}
      ${metrics(success, repeat.n, "precisionLabel")}
      ${metrics(all.n - repeat.n, all.n, "reject")}
      ${metrics(repeat.controlPhotos, data.controls, "control")}
     </div>
    </div>
    <div class="ptAuditMain">
     <div class="ptCard ptChart">
       <h2>${tr("strata")}</h2>
       <div class="ptGroups">
         <span></span><strong>${tr("keep")}</strong><strong>${tr("one")}</strong>
         ${data.counts.map((n, i) => `<div><b>${tr(i < 2 ? "tall" : "tiny")}</b><small>${tr(i % 2 ? "hidden" : "clear")}</small></div>${group(repeat, i, "good")}${group(ref, i, "source")}`).join("")}
       </div>
       <p>${tr("locations")}</p>
     </div>
     <div class="ptCard ptEffect">
       <h2>${tr("repeatability")}</h2><p class="ptKey">${tr("remain", perfect.n - perfect[limit], perfect.n)}</p>
       <p>${tr("bins")}</p>
       <div class="ptBins">${row.byVotes
         .map(
           (a, i) => `<div>
       <span>${i}/4</span><div class="ptMini"><i data-type="good" style="width:${a.n ? (100 * a[limit]) / a.n : 0}%"></i></div><small>${a[limit]} / ${a.n}</small></div>`,
         )
         .join("")}</div>
     </div>
    </div>
    <details class="ptNotes" ${open ? "open" : ""}><summary>${tr("sample")}</summary>
      <div class="ptExplanations"><p>${tr("matching")}</p><p>${tr("method")}</p><p>${tr("ignored", row.ignored)}</p></div>
      <p>${tr("reason")}</p>
    </details>
    <div class="ptFootnote"><p>${tr("provenance")}</p>
    <div><a href="outputs/torso-check.json" download>${tr("raw")}</a>
    <a href="https://github.com/aetherion-dt/aetherion-edge-vision/blob/${data.revision}/research/torso-plan.json">${tr("inspect")}</a>
    <a href="https://cocodataset.org/dataset/termsofuse.htm">COCO</a>
    <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></div></div>`;
  }
  el.addEventListener("click", (event) => {
    if (event.target.closest("[data-restore]")) return set("reset");
    const b = event.target.closest("button[data-param]");
    if (b) set(b.dataset.param, b.dataset.choice);
  });
  el.addEventListener("change", (e) => {
    if (e.target.matches("select[data-param]"))
      set(e.target.dataset.param, e.target.value);
  });
  return { load, render };
}
