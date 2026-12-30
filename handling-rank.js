import { reviewBudget } from "./handling-core.mjs";
import { translate } from "./handling-cases.mjs";

const $ = (id) => document.getElementById(id);
const number = (n) => n.toLocaleString("en-US");
function put(id, v) {
  if ($(id).textContent !== v) $(id).textContent = v;
}
export function rankNotes(t) {
  return {
    lens: t("보관 칸|Bin|棚の中"),
    fixed: t("새로 넣을 상품|Incoming item|搬入商品"),
    how: t(
      "전체 작업 72,652건 중 몇 퍼센트를 점검할지 정하세요. 모델이 추천한 순서대로 살펴보면 무작위로 고를 때보다 실패한 작업을 몇 건 더 찾아낼 수 있을까요?|Choose the share of 72,652 attempts to review. Compare the observed failures in the top-ranked cases with the expected number under uniform random sampling.|全72,652件から点検する割合を決め、上位から確認した場合に見つかる失敗件数と、無作為に選んだ場合の期待値を比べます。",
    ),
    quality: t(
      "보관 칸의 크기 25종을 다섯 묶음으로 나눴습니다. 네 묶음의 기록으로 학습하고 남은 한 묶음의 작업에 점수를 매기는 과정을 다섯 번 반복했습니다. 순위가 높아도 정상일 수 있습니다.|We grouped 25 bin sizes into five folds. Each score comes from training on the other four folds. Ranking only catches a fraction of the 10,219 failures at a limited budget. High scores can be false alarms.|棚の寸法25種類を5組に分け、各組を残りの4組で学習したモデルで評価しました。点検数を絞ると失敗10,219件の一部を見落とします。高得点でも正常な場合があります。",
    ),
    caveat: t(
      "아마존 창고의 작업 전·중·후 사진과 투입 전 상품 사진입니다. 모델에는 상품 크기·무게, 칸 크기와 사용 상태 등 초기 기록만 넣었습니다. 사진은 결과를 확인할 때 씁니다. 각 값이 실제로 언제 제공되는지와 다른 창고에서의 성능은 검증하지 못했습니다.|The three bin photos and the earlier item photo come from an Amazon warehouse. Only initial fields such as item size, weight, bin geometry and utilisation enter the model. Images support review. Feature availability in production and performance at a different site remain unverified.|Amazon倉庫の作業前・中・後と搬入前の写真です。モデルの入力は商品の寸法・重量、棚の大きさや使用状況などの初期記録のみです。写真は確認用です。実機で各値が使える時点や別の倉庫での性能は未検証です。",
    ),
    origin: "ARMBench Stow",
    url: "https://huggingface.co/datasets/amazon/armbench-stow-success-prediction",
  };
}
export function rankLayout(lang, active) {
  $("allocation").hidden = !active;
  $("timeline").hidden = active;
  if (!active) return;
  const t = translate(lang);
  put("reviewLabel", t("점검 비율|Share to review|点検する割合"));
  put("detectedLabel", t("찾아낸 실패 건수|Found by rank|順位順で発見"));
  put("randomLabel", t("무작위 점검 예상치|Expected at random|無作為の期待値"));
  put(
    "passedLabel",
    t("함께 점검한 정상 작업|Successful jobs checked|点検対象の正常作業"),
  );
  put("skippedLabel", t("놓친 실패 건수|Failures missed|見逃す失敗"));
  put("riskLabel", t("모델 점수|Model score|モデルスコア"));
  put("priorityLabel", t("점검 순위|Review rank|点検順位"));
  put(
    "population",
    t(
      "전체 작업 중 실패 10,219건|10,219 failures in the full set|全作業のうち失敗は10,219件",
    ),
  );
}
export function rankDisplay(lang, data, stage) {
  const t = translate(lang);
  const { total, failed } = data.budget;
  const b = Number($("fraction").value);
  const {
    checked,
    found: predicted,
    expected,
    missed,
    passed,
  } = reviewBudget(data.budget, b);
  const included = data.rank <= checked;
  const recorded = data.failed
    ? t("결과 · 실패|Recorded failure|結果・失敗")
    : t("결과 · 성공|Recorded success|結果・成功");
  put("rate", b + "%");
  put("reviewCount", number(checked) + " / " + number(total));
  put("detected", number(predicted));
  put("random", number(expected));
  put("skipped", number(missed));
  put("passed", number(passed));
  $("gain").style.width = (predicted * 100) / failed + "%";
  $("randomBar").style.width = (expected * 100) / failed + "%";
  put(
    "inList",
    included
      ? t("점검 대상에 포함|Selected for review|点検対象")
      : t("점검 대상에서 제외|Outside review list|点検対象外"),
  );
  $("inList").dataset.checked = String(included);
  put("priority", number(data.rank) + " / " + number(total));
  put("risk", (data.risk * 100).toFixed(1) + " / 100");
  put(
    "state",
    stage === 2
      ? recorded
      : t("창고 작업 기록|Warehouse record|倉庫の作業記録"),
  );
  $("stateRow").dataset.tone = stage === 2 && data.failed ? "warn" : "normal";
  put("tick", stage + 1 + " / 3");
  put("pointInfo", t("넣기 전|Before transfer|搬入前"));
  put(
    "keyA",
    t("칸 크기|Bin|棚") + " · " + data.inputs.slice(0, 3).join(" × ") + " mm",
  );
  put(
    "keyB",
    t("상품 크기|Item|商品") +
      " · " +
      data.inputs.slice(3, 6).join(" × ") +
      " mm",
  );
}
