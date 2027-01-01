// Page title and description in the language the viewer selected.
// transfer.mjs sets its own title for each task, so only its description is set here.
(() => {
  const pages = {
    body: {
      ko: [
        "한 대의 카메라로 보는 3D 동작",
        "두 사람이 겹쳐 지나갈 때 추적이 어떻게 이어지는지 영상과 3D 화면으로 비교합니다. 내 영상과 카메라도 기기 안에서 분석합니다.",
      ],
      ja: [
        "1台のカメラで見る3D動作",
        "2人が重なってすれ違うとき、追跡がどうつながるかを映像と3D画面で比べます。自分の映像やカメラも端末の中で解析します。",
      ],
    },
    hands: {
      ko: [
        "손가락 관절의 3D 움직임",
        "1인칭 영상에서 추정한 손 관절을 기록된 관절과 비교합니다. 가려진 손을 다시 찾기 전과 후, 두 카메라의 결과를 볼 수 있습니다.",
      ],
      ja: [
        "指の関節の3D動作",
        "一人称映像から推定した手の関節を、記録された関節と比べます。隠れた手を見つけ直す前と後、2つのカメラの結果を確認できます。",
      ],
    },
    transfer: {
      ko: [
        null,
        "두 손으로 당근 조각을 옮기는 입체 영상에서 집기, 들기, 도착, 손 떼기 시점을 따로 확인합니다. 한 손이 가려질 때의 결과도 시험할 수 있습니다.",
      ],
      ja: [
        null,
        "両手でニンジンを運ぶステレオ映像で、つかむ、持ち上げる、到着、手を離す時点を分けて確認します。片手が隠れたときの結果も試せます。",
      ],
    },
  };
  const file = location.pathname.split("/").pop();
  const page =
    file === "hands.html"
      ? pages.hands
      : file === "transfer.html"
        ? pages.transfer
        : pages.body;
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="description"]');
  const suffix = " · Aetherion Edge Vision";
  page.en = [
    page === pages.transfer ? null : document.title.replace(suffix, ""),
    meta.content,
  ];
  const update = () => {
    const text = page[root.lang] || page.en;
    if (text[0]) document.title = text[0] + suffix;
    meta.content = text[1];
  };
  update();
  new MutationObserver(update).observe(root, {
    attributes: true,
    attributeFilter: ["lang"],
  });
})();
