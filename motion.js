// The illustration contains cardinalities only. These imply the equality
// pattern at all five samples only for the two extreme cases below.
function motionStudy(data, model) {
  const { seconds, distinct_local_numbers: numbers } = data.illustration;
  if (numbers.length !== 1 || numbers[0].bands !== seconds.length ||
      numbers[0].motion !== 1) throw Error("Ambiguous sample");
  const rows = Object.entries(data.windows)
    .filter(([, [start]]) => [140, 210, 320].includes(start))
    .map(([key, [start, end]]) => {
      const prefix = key + "-" + model + "-";
      const old = data.results[prefix + "bands"], next = data.results[prefix + "motion"];
      const [a, n] = old.vs_bands_common, [b, m] = next.vs_bands_common;
      if (m !== n || old.totals.reference !== next.totals.reference)
        throw Error("Incompatible pairs");
      return { view: key.split("@")[0], start, end, a, b, n, total: old.totals.reference };
    });
  const sum = (key) => rows.reduce((v, r) => v + r[key], 0);
  const {trace} = data.illustration;
  if (trace.fps !== 5 || trace.boxes.length !== 21 || trace.bands.length !== seconds.length ||
      new Set(trace.bands).size !== numbers[0].bands || !Number.isInteger(trace.motion) ||
      trace.boxes.some(b => b.length !== 4 || !b.every(Number.isFinite) || b[2]<=b[0] || b[3]<=b[1]))
    throw Error("Incomplete replay");
  return { steps: seconds.map((time, i) => [time, trace.bands[i], trace.motion]), rows,
    a: sum("a"), b: sum("b"), n: sum("n"), total: sum("total") };
}
// The prediction for a sample uses only observations before that sample.
// F2C24 starts this local track at 183 s. Centers are smoothed as in motion_link.cjs.
function inspectPair(boxes, index) {
  if (!Number.isInteger(index) || index < 2 || index >= boxes.length) throw RangeError("sample");
  const previous = boxes[index-1], next = boxes[index], speed = [0,0];
  for (let i=1; i<index; i++) for (const k of [0,1]) {
    const change = (boxes[i][k] - boxes[i-1][k] + boxes[i][k+2] - boxes[i-1][k+2])/2;
    speed[k] = i === 1 ? change : .65*speed[k] + .35*change;
  }
  const predicted = previous.map((v,k) => v + speed[k%2]);
  const area = b => Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);
  function iou(b) {
    const overlap=area(b.map((v,k) => k<2 ? Math.max(v,next[k]) : Math.min(v,next[k])));
    return overlap/(area(b)+area(next)-overlap);
  }
  const a=iou(previous), b=iou(predicted);
  return {previous, predicted, next, a, b, score:.2*a+.8*b};
}
if (typeof module !== "undefined") {
  module.exports = motionStudy;
  module.exports.inspectPair = inspectPair;
}
else (() => {
  const $ = (id) => document.getElementById(id);
  const lang = () => document.documentElement.lang;
  const t = (en, ko, ja) => ({ ko, ja })[lang()] || en;
  let data, steps, timer, at = 0, model = "RT-DETRv4-S";
  const center = ([l,u,r,d]) => [(l+r)/2,(u+d)/2];
  const rect = ([l,u,r,d], cls) =>
    '<rect class="'+cls+'" x="'+l+'" y="'+u+'" width="'+(r-l)+'" height="'+(d-u)+'" rx="2"/>';
  function drawWalk(frame) {
    const boxes = data.illustration.trace.boxes.map(b => b.map(v => v*600+40));
    const line = boxes.map(center);
    const anchors = steps.map(([sec],i) => {
      const b=boxes[5*i], [x]=center(b);
      return '<g class="anchor'+(frame===i*5?' active':'')+'">'+rect(b,"sample")+
        '<text x="'+x+'" y="'+(b[1]-10)+'" text-anchor="middle">'+sec+'</text></g>';
    }).join("");
    const points = count => line.slice(0,count).map(p=>p.join(",")).join(" ");
    $("walkPlot").querySelector("svg").innerHTML =
      '<polyline class="future" points="'+points(21)+'"/><polyline class="past" points="'+points(frame+1)+'"/>'+
      anchors+rect(boxes[frame],"observed");
  }
  function lens(){
    const i = +$("pairTime").value;
    const pair = inspectPair(data.illustration.trace.boxes,i);
    const {previous, predicted, next, a, b, score}=pair;
    // Draw both alternatives in exactly the same coordinate system.
    const both=[previous,predicted,next], middle=center(next);
    const extent = k => Math.max(...both.flatMap(box=>[k,k+2].map(j=>Math.abs(box[j]-middle[k]))));
    const scale = Math.min(103/extent(0),54/extent(1));
    const box = b => b.map((v,k)=>(v-middle[k%2])*scale + (k%2?60:110));
    const number = x => x.toFixed(2);
    const start=steps[0][0], time=k=>(start+k/5).toFixed(1);
    const label=time(i-1)+' → '+time(i)+' s';
    $("frameLabel").textContent=label;
    $("pairTime").setAttribute("aria-valuetext",label);
    $("pairs").innerHTML=[previous,predicted].map((before,k)=>
      '<div><b>'+$(k?"prediction":"previous").textContent+'</b><svg viewBox="0 0 220 120" aria-hidden="true">'+
      rect(box(next),"observed")+rect(box(before),"expected")+'</svg>IoU '+number(k?b:a)+'</div>').join("");
    $("gate").textContent=t("Link score","연결 점수","接続スコア")+"　"+number(a)+" → "+number(score)+"　·　"+
      t("Threshold > 0.16","통과 기준 > 0.16","通過条件 > 0.16");
  }
  function paint() {
    const [time, a, b] = steps[at];
    drawWalk(at*5);
    $("clock").textContent = time + " s";
    $("left").textContent = "#" + a;
    $("right").textContent = "#" + b;
    Array.from($("steps").children).forEach((button, i) =>
      button.setAttribute("aria-pressed", i === at));
    $("prev").disabled = at === 0;
    $("next").disabled = at === steps.length - 1;
    $("play").textContent = timer ? t("Pause", "일시정지", "一時停止")
      : at === steps.length - 1 ? t("Replay", "다시 재생", "もう一度再生") : t("Play", "재생", "再生");
    $("reading").textContent = !at
      ? t("Both start at #14.", "두 방식 모두 #14로 시작합니다.", "どちらも #14 から始まります。")
      : t("Last box", "직전 상자", "直前の枠") + " #" + steps[at-1][1] + " → #" + a +
        " · " + t("Prediction keeps #14", "이동 예측은 #14 유지", "移動予測は #14 を維持");
  }
  function stop() {
    clearInterval(timer);
    timer = null;
  }
  function select(i) {
    stop();
    at = i;
    paint();
  }
  $("pairTime").oninput = lens;
  $("detail").ontoggle = () => {
    if (!$("detail").open) return;
    if (timer) select(at);
    window.showResult($("lens"), $("detail").querySelector("summary"));
  };
  $("prev").onclick = () => select(at - 1);
  $("next").onclick = () => select(at + 1);
  $("play").onclick = () => {
    if (timer) return select(at);
    if (at === steps.length - 1) at = 0;
    let frame=at*5;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer = setInterval(() => {
      frame+=reduce?5:1;
      if (frame%5) {
        $("clock").textContent = (steps[0][0]+frame/5).toFixed(1)+" s";
        return drawWalk(frame);
      }
      at=frame/5;
      if (at === steps.length - 1) stop();
      paint();
    }, reduce?1000:200);
    paint();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && timer) select(at);
  });
  function table() {
    const result = motionStudy(data, model);
    const {a, b, n, total} = result;
    for (const button of $("models").children) {
      button.setAttribute("aria-pressed", button.textContent === model);
      button.onclick = () => { model = button.textContent; table(); };
    }
    $("summary").textContent = model + " · " + a + "/" + n + " → " + b + "/" + n +
      " · " + t("Comparable", "비교 가능", "比較可能") + " " + n + "/" + total;
    const titles = [t("View · s", "카메라 · 초", "カメラ · 秒"), $("previous").textContent,
      $("prediction").textContent, t("Pairs / all", "비교 / 전체", "比較 / 全体")];
    $("motion").querySelector("thead").innerHTML =
      "<tr>" + titles.map((v) => '<th scope="col">' + v + "</th>").join("") + "</tr>";
    $("motion").querySelector("tbody").innerHTML = result.rows.map((r) => {
      const score = (v) => r.n
        ? v + "/" + r.n + '<span class="score" aria-hidden="true"><i style="width:'+100*v/r.n+'%"></i></span>'
        : "—";
      return `<tr${r.a > r.b ? " data-loss" : ""}><th scope="row">F2C${r.view} · ${r.start}–${r.end}</th>
        <td>${score(r.a)}</td><td>${score(r.b)} ${r.a > r.b ? "↓" : r.a < r.b ? "↑" : ""}</td>
        <td>${r.n}/${r.total}</td></tr>`;
    }).join("");
  }
  function render() {
    $("back").href = "tracker.html?lang=" + lang();
    $("back").textContent = "← " + t("Six trackers", "추적기 6종", "追跡器6種");
    const title = t("Why did one pedestrian get five numbers?", "한 사람에게 번호가 다섯 개 붙은 이유", "なぜ1人の歩行者に5つの番号が付いたのか");
    document.title = title + " · Aetherion Edge Vision";
    document.querySelector("#motion h1").textContent = title;
    $("intro").textContent = t(
      "Offline example. Play or choose a second. Both methods use the same detections at 5 Hz. The live demo still uses the previous method.",
      "오프라인 실험입니다. 재생하거나 시각을 선택하세요. 두 방식은 초당 5회 같은 검출 결과를 사용했습니다. 실시간 데모는 기존 방식을 유지합니다.",
      "オフライン実験です。再生するか、時刻を選んでください。両方式とも毎秒5回、同じ検出結果を使いました。ライブデモは従来方式のままです。");
    if (!data) return;
    $("context").textContent = "F2C" + data.illustration.view + " · " + data.illustration.model;
    $("previous").textContent = t("Last box", "직전 상자", "直前の枠");
    $("prediction").textContent = t("Motion prediction", "이동 예측", "移動予測");
    $("prev").ariaLabel = t("Previous second", "1초 전", "1秒前");
    $("next").ariaLabel = t("Next second", "1초 후", "1秒後");
    $("steps").ariaLabel = t("Sample time", "관측 시각", "観測時刻");
    $("steps").replaceChildren(...steps.map(([s, a, b], i) => {
      const step = document.createElement("button");
      step.innerHTML = s + " s<span>#" + a + "</span><b>#" + b + "</b>";
      step.ariaLabel = s + " s · " + $("previous").textContent + " " + a + " · " + $("prediction").textContent + " " + b;
      step.onclick = () => select(i);
      return step;
    }));
    $("walkCaption").textContent=t("Detection boxes · IDs sampled every second","검출 상자 · 1초 간격의 임시 번호","検出枠・1秒ごとの一時番号");
    $("detail").querySelector("summary").textContent=t("Why did the boxes separate in 0.2 seconds?","0.2초 사이, 왜 연결이 끊겼을까요?","0.2秒でなぜ枠が離れた？");
    $("pairTime").ariaLabel=t("Compare successive samples","0.2초 간격 비교","0.2秒ごとに比較");
    $("note").textContent = t(
      "The solid box is the new detection. The dashed box shows the last or projected position. IoU measures overlap. Prediction scores use 80% projected and 20% previous overlap. Passing the threshold makes a pair eligible. Other boxes can still compete.",
      "실선은 새로 검출한 상자, 점선은 직전 위치 또는 예상 위치입니다. IoU는 두 상자가 겹치는 정도입니다. 예측 점수는 예상 위치의 겹침 80%와 직전 위치의 겹침 20%를 더합니다. 기준을 넘으면 연결 후보가 되며 다른 상자와도 경쟁합니다.",
      "実線は新しい検出枠、破線は直前または予測した位置です。IoUは重なりの度合いです。予測スコアは予測位置の重なりを80%、直前の位置を20%として計算します。基準を超えると候補になりますが、他の枠とも競合します。");
    lens();
    $("heading").textContent = t("Six additional windows", "추가 6구간 비교", "追加6区間の比較");
    $("models").ariaLabel = t("Detector", "검출 모델", "検出モデル");
    $("metric").textContent = t(
      "Among one-second pairs matched by both methods at both ends, how often did the number stay the same? A dash means there were no comparable pairs.",
      "두 방식 모두 1초 간격의 양 끝에서 대조할 수 있었던 쌍 중 번호가 유지된 비율입니다. — 표시는 비교 가능한 쌍이 없다는 뜻입니다.",
      "1秒間隔の両時点で両方式とも照合できた組のうち、同じ番号を保った割合です。— は比較できる組がないことを示します。");
    $("limits").textContent = t(
      "The example was selected after review. These windows share one staged scenario and repeated participants. Equal numbers at the endpoints do not prove continuous tracking or identity.",
      "위 예시는 결과를 살펴본 뒤 선정했습니다. 같은 연출 상황에서 참가자가 반복 등장합니다. 양 끝의 번호가 같아도 연속 추적이나 신원을 입증하지 않습니다.",
      "上の例は結果を確認してから選びました。同じ演出場面で参加者が繰り返し登場します。両端の番号が同じでも、追跡の連続性や本人であることは証明できません。");
    paint();
    table();
    $("study").hidden = false;
  }
  addEventListener("visionlanguage", render);
  render();
  fetch("research/motion-counts.json").then((r) => r.json()).then((json) => {
    steps = motionStudy(json, model).steps;
    data = json;
    render();
  }).catch(() => {
    $("error").textContent = t("Could not load results. Reload to retry.", "결과를 불러오지 못했습니다. 새로고침해 주세요.", "結果を読み込めません。再読み込みしてください。");
  });
})();
