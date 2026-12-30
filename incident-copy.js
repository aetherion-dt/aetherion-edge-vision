// Language follows the monitor and is switched in place.
const lines = {
  preset: ["Review four scenes", "4채널 사건 검토", "4映像の検証"],
  pre: ["Precomputed", "사전 계산", "計算済み"],
  live: ["Open live monitoring", "실시간 관제 열기", "リアルタイム監視へ"],
  board: ["Event review", "사건별 근거 보기", "事象ごとの検証"],
  boardNote: [
    "Four recordings aligned to their own event times. Choose a channel to inspect the evidence.",
    "서로 다른 영상 네 편을 각 사건 시점에 맞췄습니다. 채널을 선택하면 판단 근거를 볼 수 있습니다.",
    "別々に撮影した4本を、それぞれの事象が起きた時点にそろえました。チャンネルを選ぶと根拠を確認できます。",
  ],
  desk: ["Incident review", "4채널 사건 검토", "4映像の検証"],
  lab: [
    "Research only. Never use for safety decisions.",
    "연구 공개판입니다. 실제 안전 판정에 사용하지 마세요.",
    "研究用です。実際の安全判断には使わないでください。",
  ],
  realNote: [
    "Live monitoring starts with these four feeds. Choose Start AI to run the monitor models. Their settings differ from these examples.",
    "실시간 관제에는 같은 영상 네 편을 불러옵니다. AI 시작을 누르면 관제용 모델이 실행됩니다. 이 예시와 모델·설정이 다릅니다.",
    "リアルタイム監視には同じ4本を読み込みます。AIを開始すると監視用モデルが動きます。この例とはモデルや設定が異なります。",
  ],
  timeline: [
    "Time from each event",
    "각 사건 기준 시각",
    "各事象からの経過時間",
  ],
  reset: ["Event time", "사건 시점", "事象の時点"],
  marked: ["Model output", "모델 결과", "モデルの出力"],
  original: ["Original", "원본", "元映像"],
  source: ["Source", "원본 출처", "出典"],
  method: ["How to read these examples", "사례와 검토 방법", "例の見方"],
  title_bridge: ["Bridge works", "교량 공사", "橋の改修工事"],
  title_windsor: ["Parking lot fire", "주차장 차량 화재", "駐車場の車両火災"],
  title_tipper: ["Dump truck", "덤프트럭", "ダンプトラック"],
  title_backward: ["Staged fall", "연출한 낙상", "転倒の実演"],
  topic_bridge: ["Hard hat", "안전모", "ヘルメット"],
  topic_windsor: ["Flame", "불꽃", "炎"],
  topic_tipper: ["Vehicle", "차량", "車両"],
  topic_backward: ["Pose", "자세", "姿勢"],
  cue_bridge: [
    "A signal after cropping",
    "확대 후 안전모 신호",
    "拡大すると候補あり",
  ],
  cue_windsor: ["Flame location matched", "불꽃 위치 일치", "炎の位置が一致"],
  cue_tipper: [
    "Just below the cutoff",
    "기준에 못 미친 검출",
    "わずかに基準未満",
  ],
  cue_backward: [
    "Motion flagged it first",
    "시계열에서 먼저 포착",
    "動きを見ると先に検出",
  ],
  stamp: ["Event", "사건", "事象"],
  timelineNote: [
    "Only the marked moments have saved results. Other frames show the original video.",
    "표시한 시점에만 사전 계산 결과가 있습니다. 다른 시점에는 원본 영상만 보여줍니다.",
    "計算結果があるのは印を付けた時点だけです。ほかのコマには元映像を表示します。",
  ],
  return: ["Back to channels", "채널로 돌아가기", "チャンネル一覧に戻る"],
  toEvent: ["Return to event", "사건 시점으로", "事象の時点に戻る"],
  start: ["Play", "재생", "再生"],
  pause: ["Pause", "일시 정지", "一時停止"],
  prev: ["Previous frame", "이전 프레임", "1コマ戻る"],
  next: ["Next frame", "다음 프레임", "1コマ進む"],
  earlier: ["Half a second earlier", "0.5초 전", "0.5秒前"],
  later: ["Half a second later", "0.5초 후", "0.5秒後"],
  viewTime: ["Source time", "원본 재생 위치", "元映像の再生位置"],
  jump: [
    "Review a saved moment",
    "사전 계산 시점 선택",
    "計算済みの時点を選ぶ",
  ],
  unavailable: [
    "The clip could not be read. Check the connection or try again.",
    "영상을 읽지 못했습니다. 연결을 확인하고 다시 시도하세요.",
    "映像を読み込めません。接続を確認してからやり直してください。",
  ],
  loading: ["Loading frame…", "장면을 불러오는 중…", "映像を読み込み中…"],
  here: ["Evidence at this frame", "이 프레임의 근거", "このコマの根拠"],
  around: ["Context only", "앞뒤 장면 · 원본만", "前後の映像のみ"],
  aroundDesc: [
    "There is no result attached to this frame. Choose a marked time to see its evidence.",
    "이 장면에 연결된 판정은 없습니다. 표시된 시각을 누르면 그 시점의 근거를 볼 수 있습니다.",
    "このコマには判定結果がありません。印の付いた時刻を選ぶと、その時点の根拠に戻れます。",
  ],
  hatYes: [
    "A closer look revealed a hard hat signal.",
    "같은 장면을 확대하니 안전모 신호가 나타났습니다.",
    "同じ場面を拡大するとヘルメットの候補が見つかりました。",
  ],
  hatNo: [
    "No clear signal in either view.",
    "두 방식 모두 판정을 보류했습니다.",
    "どちらの見方でも判定は保留です。",
  ],
  hatHint: [
    "Person 01 in this frame only. The numbers restart each frame. No individual hard hat labels are available here.",
    "이 프레임의 01번을 비교합니다. 번호는 장면마다 달라집니다. 개인별 착용 정답이 없어 신호가 맞는지는 알 수 없습니다.",
    "このコマの人物01を比較します。番号はコマごとに変わります。個人別の着用ラベルがないため正否は分かりません。",
  ],
  full: ["Full frame", "전체 화면", "全体画像"],
  crop: ["Person crop", "사람별 확대", "人物を拡大"],
  hold: ["Hold", "보류", "保留"],
  hat: ["Hard hat signal", "안전모 신호", "候補あり"],
  fireYes: [
    "The box overlaps the labelled flames.",
    "검출 영역이 불꽃 정답과 겹칩니다.",
    "検出枠が炎の正解枠と重なります。",
  ],
  fireNo: [
    "The best overlap fell below the score cutoff.",
    "위치가 가장 잘 맞는 후보가 점수 기준을 넘지 못했습니다.",
    "位置が最も近い候補はスコアが基準に届きませんでした。",
  ],
  bestScore: ["Score", "검출 점수", "検出スコア"],
  fireNotes: [
    "The dashed box outlines the labelled flames. We show the candidate with the most overlap, including scores below 0.25. A location match requires IoU ≥ 0.50.",
    "점선은 불꽃 정답입니다. 점수 0.25 미만도 포함해 위치가 가장 잘 맞는 후보를 표시했습니다. 겹침 비율(IoU)이 0.50 이상이어야 위치가 일치합니다.",
    "破線は炎の正解枠です。スコアが0.25未満のものも含め、重なりが最大の候補を表示します。位置の一致にはIoU 0.50以上が必要です。",
  ],
  zoom: ["Detail", "확대 영역", "拡大表示"],
  above: ["Above cutoff", "기준 통과", "基準以上"],
  below: ["Below cutoff", "기준 미달", "基準未満"],
  match: ["Match", "일치", "一致"],
  miss: ["Miss", "놓침", "見逃し"],
  truckTitle: [
    "Two detections. One borderline overlap.",
    "같은 트럭을 찾았는데 왜 한쪽만 기준을 넘었을까요?",
    "同じトラックでも枠の重なりは異なります。",
  ],
  cutoff: ["Overlap cutoff", "겹침 기준", "重なりの基準"],
  truckNote: [
    "White dashes show the reference. Changing the threshold changes the evaluation, never the boxes. We compare before rounding.",
    "흰 점선은 정답입니다. 기준을 바꿔도 상자는 그대로이고 평가 결과만 바뀝니다. 반올림 전 값으로 비교합니다.",
    "白い破線は正解枠です。基準を変えても枠は動かず、評価結果だけが変わります。丸める前の値で判定します。",
  ],
  poseTitle: [
    "The motion rule flagged this fall 0.40 s earlier.",
    "이 사례에서는 시계열 규칙이 0.40초 먼저 반응했습니다.",
    "この例では動きを使った判定が0.40秒早く反応しました。",
  ],
  poseNote: [
    "Two rules use the same pose sequence. Each time is the first alert in this staged example.",
    "같은 자세 입력에 두 규칙을 적용했습니다. 시각은 이 연출 영상에서 각 규칙이 처음 반응한 때입니다.",
    "同じ姿勢データに2通りの規則を適用しました。時刻はこの実演で各規則が最初に反応した時点です。",
  ],
  history: ["Motion", "시계열", "時系列"],
  instant: ["Single pose", "순간 자세", "瞬間姿勢"],
  pose: ["Skeleton", "스켈레톤", "骨格"],
  raw: ["No overlay", "표시 끄기", "枠を隠す"],
  show: ["Show evidence", "근거 표시", "根拠を表示"],
  more_bridge: [
    "Compare the crops",
    "사람별 확대 비교",
    "人物ごとに拡大して比べる",
  ],
  more_tipper: ["Compare both models", "두 모델 비교", "2モデルの比較へ"],
  more_backward: ["Compare both rules", "낙상 규칙 비교", "転倒の判定を比べる"],
  more_windsor: ["Review the measurement", "측정 기록 보기", "計測記録を見る"],
  liveAction: ["Review event time", "이벤트 시점 열기", "発生時点を開く"],
  liveEvent: ["Browser event", "브라우저 추론 이벤트", "ブラウザ推論の事象"],
  liveModel: [
    "Original monitor model",
    "관제에서 사용한 모델",
    "監視時のモデル",
  ],
  actual: ["Recorded time", "검출 당시 시점", "検出時点"],
  approx: [
    "Approximate time",
    "재생 시각 기준 · 근삿값",
    "再生時刻に基づく目安",
  ],
  liveHelp: [
    "Reviewing a public clip in a separate player. Live channels keep running. No inference is rerun in this player.",
    "공개 영상의 해당 시점을 별도 플레이어로 불러왔습니다. 관제는 계속되며 여기서는 추론을 다시 실행하지 않습니다.",
    "公開映像の該当箇所を別のプレーヤーで表示しています。監視は続きます。ここでは推論をやり直しません。",
  ],
  near: [
    "Frame time was unavailable. This view uses the playhead and shows no detection boxes.",
    "프레임 시각을 확인하지 못해 재생 위치 근처를 엽니다. 검출 상자는 표시하지 않습니다.",
    "コマの時刻を確認できないため再生位置の近くを開きます。検出枠は表示しません。",
  ],
  count: ["Trigger count", "반응한 영역 수", "検出枠数"],
  threshold: ["Trigger level", "알림 기준", "通知基準"],
  open: ["Inspect", "근거 열기", "根拠を見る"],
  home: ["Scenes", "사건 목록", "場面一覧"],
};
export const clips = ["bridge", "windsor", "tipper", "backward"];
export const language = () =>
  ["en", "ko", "ja"].includes(document.documentElement.lang)
    ? document.documentElement.lang
    : "en";
export function t(key) {
  const row = lines[key];
  if (!row) throw Error("Missing text " + key);
  return row[{ en: 0, ko: 1, ja: 2 }[language()]];
}
export const actor = (clip) => t("title_" + clip);
export const seconds = (value) => value.toFixed(2) + " s";
export const channel = (index) => "CH " + String(index + 1).padStart(2, "0");
export const guide = () =>
  "https://github.com/aetherion-dt/aetherion-edge-vision/blob/main/docs/incident" +
  (language() === "en" ? "" : "." + language()) +
  ".md";
export function route(clip, frame = 0) {
  const lang = language();
  return {
    bridge:
      "focus.html?lang=" +
      lang +
      "&sample=bridge&at=" +
      Math.floor(frame / 20) +
      "&slot=1",
    windsor: guide(),
    tipper: "evidence.html?lang=" + lang + "&frame=112",
    backward: "fall-review.html?lang=" + lang + "&clip=backward&frame=" + frame,
  }[clip];
}
