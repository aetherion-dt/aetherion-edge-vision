import { translate } from "./handling-cases.mjs";
import { markedReview } from "./handling-core.mjs";

const $ = (id) => document.getElementById(id);
const put = (id, s) => {
  if ($(id).textContent !== s) $(id).textContent = s;
};

export function threshold() {
  return Number($("sensitivity").value);
}

// All counts refer to the same evaluation set. Ground truth is only used
// in this summary and in the original annotation indicator under the views.
export function updateAlerts(data, locale) {
  const show = data?.source === "HSR";
  $("shelfCheck").hidden = !show;
  if (!show) return { flags: [], marked: [] };
  const t = translate(locale);
  const i = threshold(),
    level = data.levels[i];
  put("sensitivityName", t("움직임 감지|Motion alerts|動きの検出"));
  [
    t("민감하게|Sensitive|高感度"),
    t("기본|Standard|標準"),
    t("큰 변화만|Strict|大きな変化のみ"),
  ].forEach((s, i) => {
    $("sensitivity").options[i].textContent = s;
  });
  const review = markedReview(data, i);
  const flags = review.flags.map((flag) => flag === "alert");
  // Each published excerpt contains zero or one annotated interval.
  const entry = review.windows[0];
  $("annotated").hidden = !entry || entry.peak < 0;
  if (entry && entry.peak >= 0) {
    const { a, b, peak, first, unknown, seen } = entry;
    const at = data.frames[peak],
      top = at.extra.toFixed(2),
      limit = level.limit.toFixed(2);
    const detected = first !== -1;
    const status = detected
      ? t(
          `원본의 이상 구간에서 경보가 울렸습니다. 최고 점수는 ${top}점으로 기준인 ${limit}점을 넘었습니다.|An alert overlapped the marked interval. Its peak score was ${top}, above the limit of ${limit}.|記録された異常区間で警報が出ました。最高点は${top}で基準の${limit}を上回りました。`,
        )
      : t(
          `이 구간을 놓쳤습니다. 가장 높은 점수도 ${top}점으로 감지 기준인 ${limit}점에 못 미쳤습니다.|The alert missed this interval. The highest score was ${top}, below the limit of ${limit}.|この区間を見逃しました。最高点は${top}で基準の${limit}を下回りました。`,
        );
    const caveat = unknown
      ? t(
          ` ${seen}장 중 ${unknown}장은 판정할 수 없었습니다.| ${unknown} of ${seen} frames could not be scored.|${seen}コマのうち${unknown}コマは判定できません。`,
        )
      : "";
    put("markResult", status + caveat);
    $("annotated").dataset.detected = String(detected);
    $("markJump").dataset.index = String(peak);
    put(
      "markJump",
      t(
        `이상 구간 ${a}~${b}번 중 최고점 ${at.f}번 →|Marked ${a}–${b} · View peak #${at.f} →|異常区間 ${a}–${b}・最高点 #${at.f} →`,
      ),
    );
  }
  const first = flags.indexOf(true);
  const peak = data.frames.reduce(
    (best, r, j) =>
      r.valid && (best < 0 || r.extra > data.frames[best].extra) ? j : best,
    -1,
  );
  const jump = first === -1 ? peak : first;
  const label =
    first === -1
      ? t("가장 큰 변화|Largest change|最大の変化")
      : t("첫 감지|First alert|最初の検出");
  $("reviewJump").disabled = jump === -1;
  $("reviewJump").dataset.index = String(jump);
  put(
    "reviewJump",
    label + (jump === -1 ? "" : " · #" + data.frames[jump].f) + " →",
  );
  const { hits, events, normal, false_alarms: fp } = level;
  put(
    "hitSummary",
    t(
      `이상 징후 ${events}건 중 ${hits}건 감지|${hits} of ${events} events found|異常${events}区間中${hits}区間を検出`,
    ),
  );
  put(
    "fpSummary",
    t(
      `정상 작업 ${normal}건 중 ${fp}건에 오경보|False alarms in ${fp} of ${normal} normal runs|正常${normal}件中${fp}件で誤検出`,
    ),
  );
  put(
    "reviewBand",
    first === -1
      ? t(
          "이 영상에서는 경보가 울리지 않았습니다.|No alert in this excerpt.|この区間では検出なし。",
        )
      : t(
          "그래프의 주황색 선은 경보가 울린 구간입니다.|Orange bars mark alerts.|オレンジの線が検出区間です。",
        ),
  );
  put(
    "totalStudy",
    t("전체 67건을 비교한 결과|Across all 67 trials|全67件の検証結果"),
  );
  if (entry) {
    const key = t(
      "아래쪽 선은 원본에 표시된 이상 구간입니다.|The lower bar marks the source interval.|下の線は原記録の異常区間です。",
    );
    put("reviewBand", $("reviewBand").textContent + " " + key);
  }
  return { flags, marked: review.marked };
}
export function displayScore(data, i, locale) {
  const t = translate(locale);
  const r = data.frames[i],
    limit = data.levels[threshold()].limit;
  put(
    "motionScore",
    r.valid
      ? t(
          `변화 점수 ${r.extra.toFixed(2)} · 기준 ${limit.toFixed(2)}|Score ${r.extra.toFixed(2)} · Limit ${limit.toFixed(2)}|変化スコア ${r.extra.toFixed(2)}・基準 ${limit.toFixed(2)}`,
        )
      : t(
          "판단할 자료가 부족합니다.|Insufficient data|判定に必要なデータが不足",
        ),
  );
  $("motionScore").dataset.alert = String(r.valid && r.extra > limit);
}
