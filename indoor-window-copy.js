// Each label corresponds to a visible control, caption or accessible name.
import { lang } from "./indoor-copy.js";
const text = {
  feature: ["95th percentile", "95백분위수", "95パーセンタイル"],
  tiedNote: [
    "All {0} camera pairs on Aug 10 now tie. Turning a loss into a tie earns half a point, even if the model can no longer distinguish the trials.",
    "8월 10일 영상 점수는 {0}쌍 모두 동점입니다. 대조 실험이 더 높았던 쌍도 동점이 되면 반 점을 얻습니다. 구별하지 못해도 평균은 오를 수 있습니다.",
    "8月10日の映像スコアは{0}組すべて同点です。対照実験の方が高かった組でも、同点になると0.5点が加わります。区別できなくても平均が上がる場合があります。",
  ],
  tryCut: [
    "Set values below 0.25 to zero",
    "0.25 미만을 0으로 바꿔 보기",
    "0.25未満を0にしてみる",
  ],
  undoCut: [
    "Restore the original camera scores",
    "원래 영상 점수로 복원",
    "元の映像スコアに戻す",
  ],
  adjust: ["Change the time", "시간 다시 선택", "時間を変更"],
  more: ["See all four inputs", "네 가지 입력 비교", "4通りの入力を比較"],
  chartNote: [
    "Both rankings fell. The gap widened because the camera score fell further.",
    "두 순위 점수 모두 낮아졌습니다. 영상만 쓴 경우 더 크게 낮아져 두 점수의 차이가 벌어졌습니다.",
    "どちらの順位スコアも下がりました。映像だけのときの低下が大きいため、差が広がっています。",
  ],
  numeric: [
    "The score is not event accuracy. Check how many pairs switched order by date.",
    "사건 탐지 정확도와는 다른 지표입니다. 날짜별로 두 실험의 순서를 비교해 보세요.",
    "イベントの検出精度を示す指標ではありません。日ごとにペアの順位をご覧ください。",
  ],
  verified: [
    "Recalculated here",
    "이 기기에서 다시 계산",
    "端末内で再計算済み",
  ],
  experimenting: [
    "Exploratory · refitted here",
    "탐색 실험 · 이 기기에서 다시 계산",
    "探索的な検証・端末内で再計算",
  ],
  heading: [
    "What changes if every experiment gets the same time?",
    "같은 시간만 보면 결과가 어떻게 달라질까요?",
    "観測時間をそろえると、結果はどう変わる？",
  ],
  intro: [
    "Choose a section of each recording. The browser refits four models from stored readings, holding out one day at a time. The camera scores come from an earlier run.",
    "각 실험에서 볼 구간을 골라 보세요. 브라우저가 미리 계산한 영상 점수와 센서 기록으로 네 가지 모형을 다시 맞춥니다. 평가할 날짜의 기록은 학습에서 제외합니다.",
    "各実験から同じ長さの区間を選べます。ブラウザが事前計算した映像スコアとセンサーの記録から4つのモデルを再学習します。評価する日の記録は学習に使いません。",
  ],
  error: [
    "The time comparison could not be verified. The other sections are separate.",
    "시간 비교 결과를 검증하지 못했습니다. 다른 실험은 위에서 볼 수 있습니다.",
    "時間別の比較結果を検証できませんでした。ほかの実験は上の欄で確認できます。",
  ],
  fresh: ["Reload", "새로고침", "再読み込み"],
  lengths: ["Time per recording", "실험당 관측 시간", "1回あたりの観測時間"],
  anchor: ["Where to start", "구간 위치", "区間の位置"],
  first: ["Start", "앞", "冒頭"],
  middle: ["Middle", "가운데", "中央"],
  last: ["End", "끝", "末尾"],
  whole: ["Full", "전체", "全編"],
  seconds: ["{0} s", "{0}초", "{0}秒"],
  camera: ["Camera scores", "영상 점수 처리", "映像スコアの扱い"],
  exact: [
    "Keep four decimals",
    "소수점 넷째 자리까지 사용",
    "小数第4位まで使用",
  ],
  hundredth: [
    "Round to two decimals",
    "소수점 둘째 자리로 반올림",
    "小数第2位に丸める",
  ],
  cut: [
    "Set scores below 0.25 to zero",
    "0.25 미만은 0으로 처리",
    "0.25未満を0に置換",
  ],
  trace: ["Inspect a recording", "한 실험의 기록 보기", "記録を選んで確認"],
  picked: ["{0}–{1} s selected", "{0}~{1}초 선택", "{0}～{1}秒を選択"],
  full: ["{0} s total", "전체 {0}초", "全{0}秒"],
  source: [
    "Open the selected time in the log",
    "선택한 시점의 기록 열기",
    "選択した時点の記録を開く",
  ],
  band: ["Selected interval", "선택한 구간", "選択区間"],
  gap: ["No sensor reading", "센서 공백", "センサー欠測"],
  smoke: [
    "The trace shows the higher of the two camera scores every 5 s. The model uses both scores separately.",
    "5초마다 불꽃·연기 점수 중 큰 값을 그렸습니다. 계산에는 두 점수를 따로 넣습니다.",
    "5秒ごとに炎と煙のうち高いスコアを示します。モデルにはそれぞれの値を別々に入力します。",
  ],
  timelineNote: [
    "Time runs from the first recorded block. A window may miss the fire entirely.",
    "첫 기록부터 잰 시간입니다. 선택 구간에 연소 장면이 없을 수도 있습니다.",
    "最初の記録からの経過時間です。選んだ区間に燃焼の様子が映っていない場合もあります。",
  ],
  endNote: [
    "R22 lacks the final 95 s of sensor data. Short windows end at or before the gap. The full recording retains the gap.",
    "R22의 마지막 95초는 센서 기록이 비었습니다. 짧은 구간은 공백 전에 끝나고 전체 기록에서는 공백을 남깁니다.",
    "R22では末尾の95秒間にセンサーの記録がありません。短い区間は欠測の手前までとし、全編では欠測を残します。",
  ],
  score: [
    "Within-day ranking",
    "같은 날의 순위 점수",
    "同じ日に行った実験の順位スコア",
  ],
  reference: ["Original full run", "전체 기록 기준", "全編・元のスコア"],
  selected: ["Your selection", "선택한 조건", "選択した条件"],
  C: ["Camera", "영상", "映像"],
  S: ["Sensors", "센서", "センサー"],
  "C+S": ["Camera + sensors", "영상 + 센서", "映像＋センサー"],
  duration: ["Duration only", "길이만 사용", "長さのみ"],
  choose: [
    "Select an input to see the pair counts",
    "입력을 고르면 아래에 비교 쌍이 표시됩니다",
    "入力を選ぶと下にペアの内訳が表示されます",
  ],
  row: [
    "{0}, original {1}, selected {2}",
    "{0}, 전체 기록 {1}, 선택한 조건 {2}",
    "{0}、全編 {1}、選択した条件 {2}",
  ],
  extra: [
    "Change from adding sensors to the camera",
    "영상에 센서를 더했을 때의 차이",
    "映像にセンサーを加えたときの差",
  ],
  points: ["{0} pp", "{0}%p", "{0}ポイント"],
  rule: [
    "Each pair compares a fire experiment with a control on the same date. A higher score for the fire counts as 1, a tie as ½. Each date counts equally.",
    "같은 날 연소 실험과 대조 실험을 하나씩 짝지었습니다. 연소 실험 점수가 높으면 1점, 같으면 반 점입니다. 날짜별 득점률을 구해 두 날의 평균을 냅니다.",
    "同じ日に行った燃焼実験と対照実験を1件ずつ組にします。燃焼実験のスコアが高ければ1点、同点なら0.5点です。日ごとの得点率を同じ重みで平均します。",
  ],
  omit: [
    "Exclude the empty-room control when counting pairs",
    "비교할 때 빈 방 실험 제외",
    "ペアを数えるときに空室での対照実験を除く",
  ],
  compare: [
    "{0} · selected pairs",
    "{0} · 선택 조건의 비교 쌍",
    "{0}・選択条件での内訳",
  ],
  higher: ["Higher", "연소가 높음", "燃焼が上"],
  tie: ["Tied", "동점", "同点"],
  lower: ["Lower", "대조가 높음", "対照が上"],
  date: ["Aug {0}", "8월 {0}일", "8月{0}日"],
  arialabel: [
    "{0}. Fire higher in {1}, tied in {2}, control higher in {3}.",
    "{0}. 연소 점수가 높은 경우 {1}쌍, 동점 {2}쌍, 대조 점수가 높은 경우 {3}쌍.",
    "{0}。燃焼が上は{1}組、同点は{2}組、対照が上は{3}組。",
  ],
  fixed: [
    "All recordings have the same length here, so duration alone gives every pair a tie.",
    "모든 구간의 길이가 같아 길이만으로 비교하면 전부 동점입니다.",
    "全区間が同じ長さなので、長さだけで比べるとすべて同点になります。",
  ],
  marked: [
    "At a cutoff of zero, {0} of 24 fire experiments and {1} of 9 controls are marked. Counts cover all five days.",
    "닷새 전체에서 0점 이상은 연소 실험 24회 중 {0}회, 대조 실험 9회 중 {1}회입니다.",
    "全5日間でスコアが0以上となったのは、燃焼実験24回中{0}回、対照実験9回中{1}回です。",
  ],
  held: [
    "Only the ranking excludes the empty room. The zero-cutoff count still covers all 33 experiments.",
    "빈 방 실험은 순위에서만 뺍니다. 0점 기준 집계에는 33회 모두 포함합니다.",
    "空室の実験はペアの集計からのみ除外します。0点を基準とする集計は全33回が対象です。",
  ],
  limit: [
    "A recording can appear in several pairs. These comparisons cannot tell us whether a particular frame shows fire.",
    "한 실험이 여러 쌍에 들어갑니다. 특정 시점에 불이 보였는지는 이 결과로 알 수 없습니다.",
    "1回の実験が複数のペアに含まれます。特定の時点で火が映っていたかどうかは判断できません。",
  ],
  question: [
    "What if the experiment labels moved?",
    "연소 실험과 대조 실험의 이름표를 섞으면 결과가 달라질까요?",
    "実験のラベルを入れ替えたら？",
  ],
  method: [
    "Keep the number of fire and control trials on each date. Reassign the labels in all 2,310 possible ways and refit. Short and long trials stay on their original dates.",
    "날짜별 연소·대조 실험 수는 그대로 두고 어떤 실험에 연소 라벨을 붙일지만 바꿉니다. 가능한 2,310가지 모두에서 다시 학습합니다.",
    "日ごとの燃焼実験と対照実験の件数を保ち、どの記録を燃焼実験とするかを変えます。全2,310通りについて学習をやり直します。",
  ],
  fixedCase: [
    "This check uses the original camera scores and all controls, independently of the selections above.",
    "이 검사는 위 선택과 별도로 원래 영상 점수와 대조 실험 전체를 씁니다.",
    "この検証では上の設定とは別に、元の映像スコアとすべての対照実験を使います。",
  ],
  trial: [
    "Recording length for the label check",
    "라벨 검사용 관측 시간",
    "ラベル検証の観測時間",
  ],
  first35: ["First 175 s", "처음 175초", "冒頭175秒"],
  diagMetric: ["Comparison to check", "확인할 값", "確認する指標"],
  delta: [
    "Camera + sensors minus camera",
    "센서를 추가한 차이",
    "センサーを加えたときの差",
  ],
  obs: ["Recorded labels", "원래 라벨", "元のラベル"],
  histogram: [
    "Label assignments grouped by score",
    "점수별 라벨 조합 수",
    "スコアごとのラベルの組み合わせ数",
  ],
  above: ["{0} of 2,310", "2,310가지 중 {0}가지", "2,310通りのうち{0}通り"],
  aboveText: [
    "Scored at least as high as the recorded labels, including {0} exact ties.",
    "원래 라벨와 같거나 더 높은 값이 나온 경우입니다. 같은 값은 {0}가지입니다.",
    "元のラベルと同じ値か、それを上回った組み合わせです。同じ値は{0}通りです。",
  ],
  warning: [
    "The order of trials may reflect the experiment schedule. These counts are a check on the recording schedule. They do not give a p-value or a probability of fire.",
    "실험 순서는 무작위라고 가정할 수 없습니다. 일정의 영향을 살펴보는 집계이며, 이 수치로 유의확률이나 화재 확률을 구할 수 없습니다.",
    "実験の順番が無作為だったとは限りません。日程の影響を調べるための集計で、p値や火災の確率を示すものではありません。",
  ],
  stored: ["Precomputed distribution", "미리 계산한 분포", "事前計算した分布"],
  run: [
    "Recompute in this browser",
    "브라우저에서 다시 계산",
    "ブラウザで再計算",
  ],
  stop: ["Stop", "중지", "停止"],
  running: [
    "Refitting · {0} / 2,310",
    "다시 계산 중 · {0} / 2,310",
    "再計算中・{0} / 2,310",
  ],
  done: [
    "All five distributions match the saved results.",
    "분포 다섯 개가 저장된 결과와 일치합니다.",
    "5つの分布が保存結果と一致しました。",
  ],
  failed: [
    "The local check failed. Showing the saved distribution.",
    "재계산을 검증할 수 없어 저장된 분포를 표시합니다.",
    "再計算を検証できないため、保存済みの分布を表示します。",
  ],
  link: ["How the controls work", "대조 실험 해설", "検証方法を読む"],
  plan: ["Follow-up plan", "후속 실험 계획", "追加検証の計画"],
  results: [
    "All 30 conditions · JSON",
    "30개 조건 전체 · JSON",
    "全30条件・JSON",
  ],
  checked: [
    "3,960 scores verified here",
    "이 기기에서 점수 3,960개 확인",
    "端末内で3,960件を照合",
  ],
};
export function w(key, ...args) {
  const entry = text[key]?.[["en", "ko", "ja"].indexOf(lang())];
  if (!entry) throw Error("Missing window label: " + key);
  return entry.replace(/\{(\d+)\}/g, (_, i) => String(args[+i]));
}
