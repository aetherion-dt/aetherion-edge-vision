// Scrolls just far enough to show a result. A control that is passed along
// stays on the screen, so it can be pressed again at once.
window.showResult = (result, control) => {
  if (!result) return;
  const gap = 8,
    r = result.getBoundingClientRect(),
    c = control?.getBoundingClientRect();
  if (r.top >= 0 && r.bottom <= innerHeight) return;
  let by = Math.min(r.top - gap, Math.max(0, r.bottom + gap - innerHeight));
  if (c && by > 0) by = Math.min(by, Math.max(0, c.top - gap));
  if (c && by < 0) by = Math.max(by, Math.min(0, c.bottom + gap - innerHeight));
  scrollBy({ top: by, behavior: "instant" });
};
// A button that says "Copied" for a moment keeps its width, and its row its height.
window.relabel = (button, text) => {
  button.style.minWidth = button.offsetWidth + "px";
  button.textContent = text;
};
// Shows a short message right under the pressed control and takes it away again.
// It lies over the page, so nothing moves. Without a text it only clears.
const passing = new WeakMap();
window.brief = (node, text, control) => {
  clearTimeout(passing.get(node));
  node.style.translate = "";
  node.textContent = text;
  node.toggleAttribute("data-brief", Boolean(text));
  if (!text) return;
  // Where the window or a card that cuts its content ends, there is room above.
  let floor = innerHeight;
  for (let p = node.parentElement; p !== document.body; p = p.parentElement)
    if (getComputedStyle(p).overflowY !== "visible")
      floor = Math.min(floor, p.getBoundingClientRect().bottom);
  const c = control.getBoundingClientRect(),
    r = node.getBoundingClientRect(),
    left = Math.max(12, Math.min(c.left, innerWidth - r.width - 12)),
    under = c.bottom + 8 + r.height <= floor,
    top = under ? c.bottom + 8 : c.top - 8 - r.height;
  node.style.translate = `${left - r.left}px ${top - r.top}px`;
  passing.set(
    node,
    setTimeout(() => window.brief(node, ""), 4500),
  );
};
(() => {
  if (document.documentElement.hasAttribute("data-edge")) return;
  const brand = "Aetherion",
    repo = "aetherion-dt/aetherion-edge-vision";
  // Labels in English, Korean and Japanese. The first group stays visible.
  const pages = [
    [
      ["Start", "바로 시작", "はじめに"],
      [
        "index",
        ["Vision home", "Vision 홈", "Vision ホーム"],
        "M3 11 12 3l9 8v9H3z M9 20v-7h6v7",
      ],
      [
        "field-view",
        ["Camera blind spots", "카메라 사각지대", "カメラの死角"],
        "M3 5h13v14H3zM16 10l5-3v10l-5-3zM7 12h5M9.5 9v6",
      ],
      [
        "street",
        ["360° street view", "차량 주변 3D", "車両周辺の3D表示"],
        "M4 13l2-6h12l2 6v5H4z M4 13h16 M7 16h1 M16 16h1 M6 18v2 M18 18v2",
      ],
      [
        "explore",
        ["Explore demos", "데모 찾기", "デモを探す"],
        "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6",
      ],
    ],
    [
      ["Human motion in 3D", "사람과 손동작 3D", "人と手の動き・3D"],
      [
        "motion-stage/transfer",
        ["Hands and objects in 3D", "손과 물체의 3D 이동", "手と物体の3D追跡"],
        "M4 13v-2a2 2 0 0 1 4 0v1-8a1.5 1.5 0 0 1 3 0v6-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6a8 8 0 0 1-16 0z",
      ],
      [
        "motion-board",
        ["Lower the board", "도마 내려놓기", "まな板を下ろす"],
        "M3 14h18v5H3z M12 3v8m-4-4 4 4 4-4",
      ],
      [
        "motion-stage",
        ["Multi-person tracking", "전신·다인 추적", "複数人の全身追跡"],
        "M9 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM3 12l4-3 3 3m-3-3v6l-3 6m3-6 3 6M19 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm-5 7 3-3 4 3m-4-3v6l-3 6m3-6 3 6",
      ],
      [
        "motion-stage/hands",
        ["Finger joints", "손가락 관절 비교", "指の関節の比較"],
        "M4 7h6l4 5-4 5H4M14 12h6M10 7l2-4m-2 14 2 4 M3 7a1 1 0 1 0 2 0 1 1 0 1 0-2 0M3 17a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
      ],
    ],
    [
      ["Robots & logistics", "로봇·물류", "ロボット・物流"],
      [
        "industry",
        ["Factory vision in 3D", "로봇과 창고 3D 분석", "3D工場ビジョン"],
        "M2 20V9l6-4v5l6-4v5h3V3h4v17H2zM6 15h2m3 0h2m3 0h2",
      ],
      [
        "handling",
        ["Robot incident review", "로봇 작업 분석", "ロボット作業の分析"],
        "M3 17h9v4H3zM7 17V9l7-5 3 4-6 5v4M16 7l3 4m-3 3 2-3h3l1 3M9 10h.01",
      ],
      [
        "retry",
        ["Two USB pickups", "USB 집기 비교", "USBのつかみ直し"],
        "M3 5h7v14H3zM14 5h7v14h-7zM5 12h3m8 0h3",
      ],
      [
        "warehouse",
        ["Synthetic warehouse", "합성 창고 비교", "合成倉庫で比較"],
        "M2 20V8l10-5 10 5v12H2zM12 4v15M5 17v-4h4v4zM15 12V9h4v3z",
      ],
    ],
    [
      ["Video & model comparison", "영상·모델 비교", "映像とモデルの比較"],
      [
        "signs",
        ["Billboard tracking", "옥외광고판 추적", "屋外広告の追跡"],
        "M3 4h18v13H3zM9 17v4m6-4v4M6 8h7m-7 4h12",
      ],
      [
        "scene",
        ["Compare two models", "한 장면, 두 모델", "2モデルを比較"],
        "M3 4h18v16H3z M12 4v16 M6 9h3v6H6z M15 8h3v6h-3z",
      ],
      [
        "watch",
        ["Field desk", "현장 영상 분석", "現場映像の分析"],
        "M3 4h18v12H3z M8 20h8 M12 16v4 M7 8h3 M7 8v3 M17 12h-3 M17 12V9",
      ],
      [
        "browser",
        ["Run on this device", "실시간 AI", "端末で推論"],
        "M3 6h12v12H3z M15 10l6-4v12l-6-4z",
      ],
      [
        "catalog",
        ["Sample library", "공개 영상", "映像一覧"],
        "M3 7l9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4",
      ],
      [
        "devices",
        ["Setup & hardware", "설치와 장치", "導入と機器"],
        "M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3",
      ],
    ],
    [
      ["Monitoring & events", "관제·사건 검토", "監視と事象の確認"],
      [
        "dispatch",
        ["Live monitor", "실시간 통합 관제", "リアルタイム監視"],
        "M3 4h18v16H3z M12 4v16 M3 12h18",
      ],
      [
        "wall",
        ["Four-channel replay", "4채널 재생", "4画面で再生"],
        "M3 4h18v13H3z M8 21h8 M12 17v4 M3 10h18 M12 4v13",
      ],
      [
        "operations",
        ["Operations", "운영 센터", "監視パネル"],
        "M3 12h4l3-8 4 16 3-8h4",
      ],
      [
        "review",
        ["Event journal", "알림 검토", "イベントの確認"],
        "M5 3h14v18H5z M8 8h8 M8 12h5 M8 16h7",
      ],
      [
        "annotation",
        ["Mark an event", "사건 구간 기록", "区間に印を付ける"],
        "M3 3h18v12H3zM4 20h4m3 0h9M8 6v6m6-6v6",
      ],
      [
        "replay",
        ["Video playback", "공개 영상 재생", "公開映像を再生"],
        "M3 4h18v16H3z M10 9l5 3-5 3z",
      ],
    ],
    [
      ["Safety & hazards", "현장 안전·화재", "安全対策・火災"],
      [
        "worksite",
        ["Worksite signals", "산업현장 안전모", "作業現場の検出"],
        "M2 17h20v3H2zM4 17v-3a8 8 0 0 1 5-7M20 17v-3a8 8 0 0 0-5-7M9 12V5h6v7",
      ],
      [
        "focus",
        ["Hard hat close-up", "안전모 확대 비교", "ヘルメットを拡大"],
        "M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0",
      ],
      [
        "ceiling",
        ["Posture & hard hats", "자세와 안전모", "姿勢とヘルメット"],
        "M3 20h18M5 17v-3a7 7 0 0 1 14 0v3M4 17h16M9 10V5h6v5M8 3l8 0",
      ],
      [
        "plume",
        ["Flames & smoke", "불꽃과 연기", "炎と煙"],
        "M12 2c0 5-6 7-6 12a6 6 0 0 0 12 0c0-3-1-5-3-7 0 2-1 3-2 3 1-4 0-6-1-8z",
      ],
    ],
    [
      ["Tracking people", "사람 추적", "人物追跡"],
      [
        "field",
        ["Follow a group", "여러 사람 추적", "人の流れを追う"],
        "M4 17l4-6 5 3 6-9 M16 5h3v3 M4 20h16",
      ],
      [
        "bands",
        ["Occlusion & gaps", "가림과 추적", "遮蔽と追跡"],
        "M3 5h18v14H3z M7 9v6 M12 5v14 M17 9v6",
      ],
      [
        "continuity",
        ["One-second gaps", "1초 추적 비교", "1秒間の追跡"],
        "M2 12h4m3 0h2m3 0h1m4 0h3M4 7v10M20 7v10",
      ],
      [
        "motion",
        ["Motion prediction", "이동 예측", "移動予測"],
        "M3 15h5v6H3zM16 3h5v6h-5zM8 11l5-5m-4 0h4v4",
      ],
      [
        "tracker",
        ["Six trackers", "추적기 6종", "追跡器6種"],
        "M4 7h4m4 0h1m4 0h3M4 17h4m4 0h1m4 0h3M4 4v6M4 14v6M20 4v6M20 14v6",
      ],
      [
        "prefix",
        ["Earlier observations", "직전 관측 비교", "直前の観測を比較"],
        "M20 12a8 8 0 1 1-2.2-5.5M18 2v5h-5M12 8v5l3 2",
      ],
    ],
    [
      ["Distant subjects", "원거리 탐지", "遠距離の検出"],
      [
        "transfer",
        ["Parking and passage", "주차장·통로에서 확대", "駐車場と通路で拡大"],
        "M3 5h18v14H3zM15 5v14M7 9h4v6H7zM18 8v8",
      ],
      [
        "zoom",
        ["Choose where to zoom", "한 곳 더 확대", "拡大する場所を選ぶ"],
        "M16 16l5 5M18 10A8 8 0 1 1 2 10a8 8 0 1 1 16 0M6 10h8M10 6v8",
      ],
      [
        "selector",
        ["Learning where to zoom", "확대 위치 학습", "拡大位置の学習"],
        "M3 4h18v16H3zM3 12h18M9 4v16M15 4v16M10.5 7.5h3M12 6v3",
      ],
      [
        "tiles",
        ["Small people", "멀리 있는 사람 찾기", "遠くの人物検出"],
        "M3 8V3h5M16 3h5v5M3 16v5h5M16 21h5v-5M9 17v-2a3 3 0 0 1 6 0v2M10 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
      ],
      [
        "range",
        ["Long-range views", "원거리 비교", "遠景で比較"],
        "M8 3H3v5 M16 3h5v5 M3 16v5h5 M21 16v5h-5 M8 8h8v8H8z",
      ],
      [
        "parking",
        ["Parking from above", "주차장 항공 촬영", "上空から見た駐車場"],
        "M3 4h18v16H3z M12 4v16 M7 8h1m8 0h1 M7 16h1m8 0h1",
      ],
      [
        "campus",
        ["Paired views", "두 카메라 비교", "2台のカメラを比較"],
        "M2 5h20v14H2zM12 5v14M5 9h3M16 15h3",
      ],
    ],
    [
      ["Falls & posture", "낙상과 자세", "転倒と姿勢"],
      [
        "fall-review",
        ["Fall alert replay", "낙상 경보 비교", "転倒の検出時刻"],
        "M2 12h4l3-8 4 16 4-12 2 4h3",
      ],
      [
        "fall-transfer",
        ["Paired fall decisions", "낙상 판정의 변화", "転倒の判定の違い"],
        "M3 6h4c4 0 6 12 10 12h4M3 12h18M3 18h4c4 0 6-12 10-12h4",
      ],
      [
        "dropouts",
        ["Missing frames", "프레임 누락과 낙상", "フレーム欠落と転倒"],
        "M3 6h18M3 18h18M4 10v4m4-4v4m8-4v4m4-4v4",
      ],
      [
        "pose",
        ["Two pose rules", "자세 판정 규칙", "姿勢の判定ルール"],
        "M10 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M12 7v7 M5 9l7 2 7-2 M7 21l5-7 5 7",
      ],
      [
        "fusion",
        ["Motion & images", "동작과 영상 결합", "動きと画像"],
        "M3 12h4l3-8 4 16 3-8h4",
      ],
    ],
    [
      ["Clocks & inputs", "촬영 시각과 영상 조건", "時刻と入力条件"],
      [
        "crossings",
        ["Pedestrian counts", "보행량과 결측", "通過回数と欠測"],
        "M4 20V9h3v11z M11 20V4h3v16z M18 20V12h3v8z",
      ],
      [
        "clocks",
        ["Three clocks", "세 가지 시각", "三つの時刻"],
        "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2",
      ],
      [
        "offsets",
        ["Camera offsets", "카메라 시간차", "カメラの時間差"],
        "M3 5v14M21 5v14M7 8h9l-2-2m3 10H8l2 2M12 4v16",
      ],
      [
        "inputs",
        ["Input conditions", "영상 입력 실험", "入力条件を変更"],
        "M4 3h4M16 3h4M3 4v4M3 16v4M21 4v4M21 16v4M4 21h4M16 21h4M7 7h10v10H7zM12 7v10M7 12h10",
      ],
      [
        "timing",
        ["Channel timing", "채널 갱신 비교", "各映像の更新間隔"],
        "M3 12h3l2-7 4 14 3-10 2 3h4 M3 3v18h18",
      ],
    ],
    [
      ["Methods & data", "실험과 연구 자료", "実験と研究資料"],
      [
        "evidence",
        ["Box overlap", "검출 근거", "検出枠の重なり"],
        "M3 4h18v16H3z M12 4v16 M6 8h3v6H6z M15 9h3v6h-3z",
      ],
      [
        "compare",
        ["Compare models", "모델 비교", "モデル比較"],
        "M3 5h18v14H3z M12 2v20 M6 9h3 M15 14h3",
      ],
      [
        "lab",
        ["Validation studies", "실험 결과", "検証結果"],
        "M9 3h6 M10 3v7L4 20h16L14 10V3 M8 14h8",
      ],
      [
        "experiments",
        ["More experiments", "추가 실험", "その他の実験"],
        "M4 19h16M5 16l4-6 4 3 6-9",
      ],
      [
        "simulation",
        ["Synthetic scenes", "공간 시뮬레이션", "合成シーン"],
        "M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10",
      ],
    ],
  ];
  const links = Object.fromEntries(
    pages.flatMap((group) => group.slice(1).map((item) => [item[0], item])),
  );
  const firstSteps = {
    "signs": [
      "Compare the frame and the poster. Then move the post in 3D.",
      "광고판 테두리와 포스터의 움직임을 비교하고 3D에서 기둥을 옮겨 보세요.",
      "外枠とポスターの動きを比べて、3Dで柱を動かします。"
    ],
    "index": [
      "Pick a scene and inspect the evidence.",
      "장면을 골라 영상과 분석 근거를 함께 보세요.",
      "場面を選んで映像と分析の根拠を確認します。"
    ],
    "scene": [
      "Play a scene → compare detection boxes",
      "영상을 재생하고 두 모델이 어디에 상자를 그리는지 비교하세요.",
      "再生 → 2モデルの検出枠を比較"
    ],
    "field": [
      "Pick a clip and play → compare tracks in A and B",
      "영상을 재생해 두 방식이 같은 사람을 어떻게 따라가는지 비교하세요.",
      "映像を選んで再生 → A・Bの人物追跡を比較"
    ],
    "browser": [
      "Pick a task and load a clip → inspect detections",
      "분석할 대상과 영상을 고르고 무엇을 찾았는지 확인하세요.",
      "分析項目と動画を選択 → 検出結果を確認"
    ],
    "dispatch": [
      "Start monitoring → compare channel updates",
      "관제를 시작하고 채널마다 화면이 얼마나 자주 바뀌는지 비교하세요.",
      "監視開始 → 各映像の更新間隔を比較"
    ],
    "catalog": [
      "Search for a scene → open a matching clip",
      "검색 조건에 맞는 장면을 찾아보세요.",
      "場面を検索 → 該当する映像を確認"
    ],
    "devices": [
      "Run benchmark → compare model latency in ms",
      "측정을 시작하고 모델별 처리 시간을 비교하세요.",
      "測定開始 → モデル別の処理時間を比較"
    ],
    "transfer": [
      "Switch cameras → compare zoom regions",
      "카메라를 바꿔 어떤 부분이 확대되는지 보세요.",
      "カメラを切り替え → 拡大範囲を比較"
    ],
    "zoom": [
      "Pick a sample → inspect the suggested crop",
      "예시를 고르고 모델이 어느 부분을 확대하라고 권하는지 보세요.",
      "例を選択 → 推奨拡大位置を確認"
    ],
    "selector": [
      "Switch models → compare selected regions",
      "모델을 바꾸면 확대할 위치도 달라지는지 보세요.",
      "モデルを切り替え → 選択領域を比較"
    ],
    "parking": [
      "Pick people or cars → compare counts by image split",
      "사람이나 차량을 고르고 화면을 나눌 때 더 많이 찾는지 보세요.",
      "人か車両を選択 → 分割方式ごとの検出数を比較"
    ],
    "campus": [
      "Pick a model → compare both camera views",
      "모델을 고르고 두 카메라가 각각 무엇을 찾았는지 보세요.",
      "モデル選択 → 2台のカメラで検出結果を比較"
    ],
    "tiles": [
      "Choose detection or tracking → inspect distant people",
      "멀리 있는 사람을 찾은 뒤 계속 따라갈 수 있는지 보세요.",
      "検出か追跡を選択 → 遠くの人物を確認"
    ],
    "field-view": [
      "Replay both views and compare coverage in 3D",
      "두 카메라를 재생하고 3D에서 시야가 달라지는 곳을 찾아보세요.",
      "2つの映像を再生し、3Dで視野を比べてください。"
    ],
    "motion-stage/transfer": [
      "Follow both hands, hide one track and compare a pickup with a release.",
      "한 손을 가려 보고, 물체를 든 순간과 놓은 순간을 비교하세요.",
      "片手を隠して、物体を持ち上げた時と離した時を比べます。"
    ],
    "retry": [
      "Play both attempts, then rotate the depth views together.",
      "두 시도를 함께 재생한 뒤 3D에서 시점을 돌려 보세요.",
      "2回の動作を再生し、3Dで角度を変えて比べます。"
    ],
    "handling": [
      "Choose a task and review the evidence.",
      "작업을 고르고 장면별로 어떤 문제가 생겼는지 살펴보세요.",
      "作業を選び、各場面の記録から次に確認する点を探します。"
    ],
    "industry": [
      "Follow the scene → check evidence → choose an action",
      "영상을 보고 측정값을 비교한 뒤 조치를 고르세요.",
      "場面を確認 → 根拠を分析 → 対応を選択"
    ],
    "warehouse": [
      "Pick a scene → check where boxes disagree",
      "장면을 고르고 두 모델이 서로 다른 곳에 표시한 상자를 찾으세요.",
      "場面を選択 → 検出位置のずれを確認"
    ],
    "bands": [
      "Switch views → check tracks after occlusion",
      "사람이 잠시 가려졌다가 다시 나타났을 때 같은 번호인지 보세요.",
      "視点を切り替え → 遮蔽後の追跡を確認"
    ],
    "continuity": [
      "Change the view → check which tracks reconnect",
      "시각을 바꿔 놓쳤던 사람을 다시 찾아내는지 확인하세요.",
      "視点を変更 → 途切れた追跡の再接続を確認"
    ],
    "motion": [
      "Play the sequence → compare local IDs",
      "재생한 뒤 같은 사람의 번호가 바뀌는 순간을 찾으세요.",
      "再生 → 番号が変わる瞬間を確認"
    ],
    "tracker": [
      "Select a view → compare tracker results",
      "같은 장면에서 추적 방식에 따라 번호가 어떻게 이어지는지 비교하세요.",
      "視点選択 → 追跡器ごとの結果を比較"
    ],
    "prefix": [
      "Select a view → compare with the earlier frame",
      "바로 앞 장면을 함께 보여 주면 결과가 달라지는지 보세요.",
      "視点選択 → 前のフレームの有無で結果を比較"
    ],
    "focus": [
      "Pick a scene → compare helmet visibility",
      "장면을 골라 확대하기 전후의 안전모 표시를 비교하세요.",
      "場面選択 → 拡大前後のヘルメット表示を比較"
    ],
    "ceiling": [
      "Open a scene → check helmet assignments",
      "표시된 안전모를 실제로 누가 쓰고 있는지 확인하세요.",
      "場面を開く → 人物とヘルメットの対応を確認"
    ],
    "worksite": [
      "Change the split → compare worker detections",
      "화면을 나누는 방식을 바꾸면 작업자를 더 잘 찾는지 보세요.",
      "分割を変更 → 作業者の検出を比較"
    ],
    "plume": [
      "Open a clip → inspect flame and smoke candidates",
      "예시 영상에서 불꽃이나 연기로 의심되는 곳을 찾으세요.",
      "映像を選択 → 炎と煙の候補を確認"
    ],
    "fall-review": [
      "Pick a clip → compare alert timing",
      "영상을 골라 모델마다 언제 낙상을 의심했는지 비교하세요.",
      "映像選択 → 転倒の検出時刻を比較"
    ],
    "fall-transfer": [
      "Choose a result → compare fall decisions",
      "같은 영상을 두 모델이 모두 낙상으로 판단했는지 보세요.",
      "結果を選択 → 同じ映像で転倒判定を比較"
    ],
    "dropouts": [
      "Change frame loss → check missed falls",
      "영상이 중간에 끊기면 어떤 낙상을 놓치는지 보세요.",
      "欠落条件を変更 → 転倒の見逃しを確認"
    ],
    "pose": [
      "Pick a scenario → compare pose rules",
      "상황을 고른 뒤 두 방식이 사람의 자세를 어떻게 판단했는지 보세요.",
      "シナリオを選択 → 2種類の姿勢判定を比較"
    ],
    "fusion": [
      "Choose a clip → compare motion and image signals",
      "영상 속 동작과 센서 기록이 같은 순간을 가리키는지 보세요.",
      "映像を選択 → 動作と画像の信号を比較"
    ],
    "wall": [
      "Select a channel → inspect its overlay",
      "채널을 고르고 화면에 표시된 분석 결과를 살펴보세요.",
      "チャンネル選択 → 分析表示を確認"
    ],
    "operations": [
      "Filter event types → inspect matching alerts",
      "알림 종류를 고르고 어떤 상황에서 울렸는지 확인하세요.",
      "種類で絞り込み → 該当通知を確認"
    ],
    "review": [
      "Choose an event → inspect the candidate frame",
      "영상을 고르고 처음 감지한 장면을 확인하세요.",
      "イベント選択 → 候補フレームを確認"
    ],
    "annotation": [
      "Select a scene → mark the event interval",
      "장면을 고르고 사건이 시작되고 끝나는 시점을 확인하세요.",
      "場面を選択 → イベント区間に印を付ける"
    ],
    "replay": [
      "Jump to first detection → inspect the frame",
      "처음 감지한 시점으로 이동해 그때의 화면을 보세요.",
      "最初の検出へ移動 → 該当場面を確認"
    ],
    "crossings": [
      "Select a bar → compare changes after zero fill",
      "막대를 누르고 빠진 값을 0으로 채우면 추세가 바뀌는지 보세요.",
      "棒を選択 → ゼロ補完前後の増減を比較"
    ],
    "clocks": [
      "Select a clip → compare frame timestamps",
      "영상을 골라 각 장면의 시각이 얼마나 어긋났는지 확인하세요.",
      "映像を選択 → フレームの時刻差を確認"
    ],
    "offsets": [
      "Open the replay → check camera time offsets",
      "같은 순간을 찍은 두 카메라의 시각이 얼마나 다른지 보세요.",
      "再生画面を選択 → カメラ間の時刻差を確認"
    ],
    "inputs": [
      "Select a target → compare detection boxes",
      "찾을 대상을 고르고 입력 영상에 따라 표시 위치가 어떻게 달라지는지 보세요.",
      "対象を選択 → 入力ごとの検出枠を比較"
    ],
    "timing": [
      "Switch backend → compare channel update gaps",
      "실행 방식을 바꾸면 채널마다 결과가 얼마나 자주 갱신되는지 보세요.",
      "実行方式を変更 → 更新間隔を比較"
    ],
    "evidence": [
      "Pick two results → inspect box overlap",
      "결과 두 개를 골라 표시된 영역이 얼마나 겹치는지 보세요.",
      "2つの結果を選択 → 検出枠の重なりを確認"
    ],
    "compare": [
      "Adjust the score → compare detections",
      "점수 기준을 바꿔 두 모델이 각각 무엇을 찾는지 비교하세요.",
      "スコア基準を変更 → 検出の違いを確認"
    ],
    "lab": [
      "Select a condition → compare evaluation results",
      "실험 조건을 골라 평가 결과를 비교하세요.",
      "条件を選択 → 評価結果を比較"
    ],
    "experiments": [
      "Choose a test → inspect the measured changes",
      "실험을 골라 측정값이 어떻게 바뀌는지 보세요.",
      "実験を選択 → 測定値の変化を確認"
    ],
    "simulation": [
      "Move through time → inspect simulated events",
      "시간을 바꿔 가며 모의 상황이 발생한 곳을 찾으세요.",
      "時刻を変更 → 模擬イベントの位置を確認"
    ],
    "range": [
      "Choose people or flames → compare detections",
      "사람이나 불꽃을 골라 멀리서도 잘 찾는지 확인하세요.",
      "人物か炎を選択 → 遠距離の検出を比較"
    ]
  };
  const stage = document.body.dataset.visionSection;
  const prefix = stage ? "../" : "";
  const dir = new URL(prefix || "./", location.href).href;
  const query = new URLSearchParams(location.search);
  const file = location.pathname.split("/").pop().split(".")[0] || "index";
  const comparison = file === "index" && (query.get("view") === "compare" ||
    ["clip","frame","plan","split"].some(key => query.has(key)) ||
    ["#researchNow","#trials","#sceneCompare"].includes(location.hash));
  if (!stage && file === "index" && !comparison && document.getElementById("visionStart") && window.demoTasks) {
    document.documentElement.setAttribute("data-vision-start", "");
    document.documentElement.setAttribute("data-own-colors", "");
  }
  const routes = {
    index: "./",
    scene: "./?view=compare",
    "field-view": "field-view/",
    street: "street/",
    "motion-stage": "motion-stage/?clip=exchange",
    "motion-board": "motion-stage/transfer.html?task=return",
    "motion-stage/hands": "motion-stage/hands.html?case=2"
  };
  const route = id => prefix + (routes[id] || id + ".html");
  const selectedPage = () => stage === "motion-stage/transfer" &&
    new URL(location.href).searchParams.get("task") === "return"
    ? "motion-board" : stage || (comparison ? "scene" : file);
  const current = selectedPage();
  // Other scripts can paint a loading message before the dictionaries arrive.
  // Use the same precedence as i18n.js, including a no-storage browser.
  const requested = new URL(location.href).searchParams.get("lang");
  let initial = navigator.language.split("-")[0];
  try {
    initial = localStorage.getItem(dir + "language") || initial;
  } catch {}
  const supported = ["ko", "en", "ja"];
  document.documentElement.lang = supported.includes(requested)
    ? requested
    : supported.includes(initial)
      ? initial
      : "en";
  const all = pages.flatMap((g) => g.slice(1)),
    name = all.find((a) => a[0] === current)?.[1];
  const original = document.querySelector(
    current === "compare" ? "body>nav" : "body>header",
  );
  if (original && !stage) original.style.display = "none";
  const area = document.createElement("div");
  if (stage) area.setAttribute("compact", "");
  if (document.documentElement.hasAttribute("data-vision-start")) area.setAttribute("start", "");
  if (current === "explore") area.setAttribute("finder", "");
  area.id = "demo-menu";
  if (current === "retry") area.setAttribute("paired", "");
  const root = area.attachShadow({ mode: "open" });
  const icon = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
  root.innerHTML = `<style>
 :host{--bg:#0d1521;--fg:#e6edf8;--muted:#a0aec2;--line:#223043;--brand:#66e3c5;--hover:#152538;--sel:#153833;display:block;font:14px/1.4 system-ui,sans-serif;color:var(--fg);text-align:left}
 :host([light]){--bg:#fff;--fg:#172941;--muted:#51617a;--line:#d6deea;--brand:#046d5d;--hover:#edf2f8;--sel:#d8f5eb}
 *{box-sizing:border-box}svg{width:18px;height:18px;flex:none}a,button{font:inherit;cursor:pointer;color:var(--muted);text-decoration:none;display:flex;gap:11px;align-items:center;padding:8px 12px;border:0;background:none;border-radius:8px;white-space:nowrap}
 button:hover,a:hover{background:var(--hover);color:var(--fg)}nav [aria-current]{color:var(--brand);background:var(--sel);font-weight:650}
 nav{position:fixed;z-index:1001;inset:0 auto 0 0;background:var(--bg);width:216px;border-right:1px solid var(--line);padding:16px 13px;overflow:auto;display:flex;flex-direction:column;gap:2px}
 h3{font-size:10px;margin:18px 12px 6px;letter-spacing:1.6px;color:var(--muted)}.brand{font-size:17px;font-weight:700;color:var(--fg);letter-spacing:-.4px;margin-bottom:3px}.brand svg{width:26px;height:26px;color:var(--brand)}
 .brand small{display:block;font:10px/1.4 system-ui;letter-spacing:2px;color:var(--muted)}
 .git{margin-top:auto;padding-top:18px;font-size:13px}.git+.git{margin-top:0;padding-top:8px}#veil{display:none}
 @media(max-width:1100px){nav{display:none}:host([open]) nav{display:flex}:host([open]) #veil{display:block;background:#050c18a6;position:fixed;inset:0;z-index:1000;border-radius:0}}
  nav{gap:3px;scrollbar-width:thin;overscroll-behavior:contain;padding:13px 11px calc(16px + env(safe-area-inset-bottom))}
  nav a,nav summary{white-space:normal;overflow-wrap:anywhere;min-height:38px;flex-shrink:0}
  nav a{padding:8px 10px;gap:9px}
  nav .brand{padding:11px 9px 15px}
  .nav-intro{display:flex;align-items:center;justify-content:space-between;gap:8px}
  #closeMenu{display:none}
  @media(max-width:1100px){
    #closeMenu{display:flex;width:42px;height:42px;align-items:center;justify-content:center;border:1px solid var(--line);color:var(--fg)}
    .nav-intro{position:sticky;top:-13px;background:var(--bg);z-index:1}
    nav{scroll-padding-top:72px}
  }
  nav #explore-link{margin-bottom:6px;min-height:43px;border:1px solid var(--line);color:var(--brand);font-weight:680;background:var(--hover)}
  nav #explore-link:hover,nav #explore-link[aria-current]{background:var(--sel);border-color:var(--brand)}
  details{border-top:1px solid var(--line);margin-top:2px;padding-top:2px}
  summary{padding:10px;list-style:none;display:flex;gap:6px;align-items:center;justify-content:space-between;cursor:pointer;font-size:13px;font-weight:640;border-radius:8px;color:var(--fg)}
  summary::-webkit-details-marker{display:none}
  summary::after{content:"";width:6px;height:6px;border-bottom:1.6px solid;border-right:1.6px solid;transform:rotate(45deg);margin:0 2px 3px;color:var(--muted);flex-shrink:0}
  details[open] summary::after{transform:rotate(225deg);margin-top:6px}
  summary:hover{background:var(--hover)}
  summary:focus-visible,select:focus-visible{outline:3px solid #3586fa;outline-offset:1px}
  @media(max-width:1100px){nav{width:min(288px,87vw)}nav a,nav summary{min-height:43px}}
  :is(.top,nav) :is(a,button):focus-visible{outline:3px solid #3586fa;outline-offset:1px}
  .top{display:flex;align-items:center;gap:0 8px;padding:6px 0;margin-bottom:8px;border-bottom:1px solid var(--line)}
  .top :is(a,button,select){min-height:40px}
  .top :is(button,select,.discover){border:1px solid var(--line);color:var(--fg);flex:none}
  .top #more{display:none;width:40px;padding:0;justify-content:center}
  .top .discover{color:var(--brand);font-weight:680;gap:6px;padding:8px 13px 8px 9px}
  .top .discover:hover{background:var(--sel)}
  .crumbs{display:flex;align-items:center;flex:none;max-width:100%;font-size:13px;color:var(--muted);white-space:nowrap}
  .crumbs :is(a,b){padding:8px 6px;font-weight:600}
  .crumbs b{color:var(--fg)}
  .crumbs i{font-style:normal}
  #firstStep{flex:1 1 0;min-width:0;padding:3px 0 3px 12px;border-left:1px solid var(--line);font-size:13px;line-height:1.4;color:var(--muted);overflow-wrap:anywhere}
  #firstStep:empty{border:0}
  :host(:lang(ko)) #firstStep{word-break:keep-all}
  .top #locale{-webkit-appearance:none;appearance:none;width:94px;padding:6px 22px 6px 10px;border-radius:8px;font:inherit;cursor:pointer;background-color:var(--bg);background-image:linear-gradient(45deg,transparent 50%,var(--muted) 51%),linear-gradient(135deg,var(--muted) 51%,transparent 50%);background-position:calc(100% - 13px) 52%,calc(100% - 9px) 52%;background-size:4px 4px;background-repeat:no-repeat}
  .top #theme{gap:6px;padding:8px 11px}
  @media(min-width:1101px) and (max-width:1330px){.crumbs .here{display:none}}
  @media(max-width:1100px){.top{flex-wrap:wrap}.top #more{display:flex}.top :is(#locale,#theme){order:1}.top #locale{margin-left:auto}#firstStep{order:3;flex:1 0 100%;padding:0 6px 5px;border:0}}
  @media(max-width:700px){.top{gap:0 6px;margin-bottom:6px;padding-block:4px}.crumbs{order:2;flex:1 0 100%;margin-left:-6px}.top .crumbs a{min-height:32px;padding-block:4px}.crumbs .here{display:none}#firstStep{padding:0;font-size:13px;line-height:1.3}.top #theme{width:40px;padding:0;justify-content:center}.top #theme .word{display:none}.top #locale{width:92px;font-size:16px;padding:4px 18px 4px 8px}}
  @media(max-width:350px){.top{column-gap:4px}.top .discover{padding-inline:4px 6px;gap:2px;font-size:13px}.top .discover svg{width:16px}.top #locale{width:74px;padding:4px 12px 4px 6px;background-position:calc(100% - 7px) 52%,calc(100% - 3px) 52%}}
  :host([start]) #firstStep{display:none}
  :host([start]) .top #locale{margin-left:auto}
  :host([start]) .discover svg{display:none}
  @media(min-width:1101px){:host([start]) .discover{display:none}}
  @media(max-width:700px){:host([start]) .crumbs{display:none}:host([start]) .discover{padding-inline:6px}}
  @media(max-width:700px) {
    :host([finder]) #firstStep,:host([finder]) :is(#labs,.crumbs i,.crumbs b){display:none}
    :host([finder]) .crumbs{order:0;margin:0;flex:0 0 auto}
    :host([finder]) #parent{color:var(--brand);font-weight:700}
    :host([finder]) #parent::before{content:"← ";white-space:pre}
  }
  :host([compact]){flex:0 0 auto}
  :host([compact]) .top{padding:0;border:0;margin:0;gap:0}
  :host([compact]) .top #more{min-height:38px;width:38px}
  @media(min-width:1101px){:host([compact]) .top{display:none}}
  @media(max-width:365px){:host([compact]) .top #more{min-height:34px;width:34px}}
  details a{font-size:13px;padding-inline-start:13px}
  details[open]{padding-bottom:5px}
  summary:has(~ [aria-current]){color:var(--brand)}
  @media(max-width:700px),(max-height:510px) and (min-width:651px){
    :host([paired]) #firstStep{display:none}
    :host([paired]) .top{padding-block:4px;margin-bottom:0}
  }
  @media(max-width:368px) and (max-height:705px){
    :host([paired]) .crumbs{display:none}
  }
  </style><div class="top" translate="no">
    <button id="more" type="button" aria-controls="demo-nav" aria-expanded="false">${icon("M3 6h18 M3 12h18 M3 18h18")}</button>
    ${current === "explore" ? "" : '<a class="discover" href="explore.html">' + icon("M19 12H5m6-6-6 6 6 6") + "<span></span></a>"}
    <div class="crumbs">
      <a id="labs" href="https://labs.atrn.ai/"></a><i aria-hidden="true">›</i>
      ${current === "index" ? '<b aria-current="page">Vision</b>' : '<a id="parent" href="./">Vision</a><i class="here" aria-hidden="true">›</i><b class="here" aria-current="page"></b>'}
    </div>
    <div id="firstStep"></div>
    <select id="locale" disabled aria-label="Language" translate="no"><option value="en">English</option><option value="ko">한국어</option><option value="ja">日本語</option></select>
    <button type="button" id="theme"><span aria-hidden="true"></span><span class="word"></span></button></div>
    <button id="veil" type="button" tabindex="-1" translate="no"></button>
    <nav id="demo-nav" translate="no">
      <div class="nav-intro"><a class="brand" href="./">${icon("M12 2l10 10-10 10L2 12z M12 7l5 5-5 5-5-5z M10 12h4")}<div>${brand}<small>EDGE VISION</small></div></a>
        <button id="closeMenu" type="button">${icon("M6 6l12 12M6 18 18 6")}</button>
      </div>
      ${pages
        .map(([group, ...items], i) => {
          const list = items
            .map(
              ([file, title, d]) =>
                `<a id="${file}-link" href="${route(file)}" data-destination="${file}" ${file === current ? 'aria-current="page"' : ""}>${icon(d)}<span></span></a>`,
            )
            .join("");
          return i
            ? `<details ${items.some(([id]) => id === current) || (i === 1 && ["index","explore"].includes(current)) ? "open" : ""}><summary></summary>${list}</details>`
            : list;
        })
        .join("")}
      <a class="git" href="https://github.com/${repo}">${icon("M13 5h6v6 M19 5L9 15 M9 5H4v15h15v-5")} GitHub</a>
      <a class="git" href="https://atrn.ai/">${icon("M13 5h6v6 M19 5L9 15 M9 5H4v15h15v-5")} atrn.ai</a>
    </nav>`;
  if (stage || area.hasAttribute("finder") || area.hasAttribute("start")) {
    const home = root.getElementById("labs").cloneNode();
    home.className = "git";
    home.id = "openSource";
    root.querySelector("nav .git").before(home);
  }
  if (stage) {
    const top = root.querySelector(".top");
    top.replaceChildren(top.querySelector("#more"));
    original.firstElementChild.prepend(area);
  } else document.body.prepend(area);
  const get = (id) => root.getElementById(id);
  // Do not offer a selection before the dictionary's change handler exists.
  const languageSelect = get("locale");
  if (languageSelect) languageSelect.value = document.documentElement.lang;
  const nav = get("demo-nav");
  const language = () => ({ ko: 1, ja: 2 })[document.documentElement.lang] || 0;
  // The list leaves the address of its own filters and card for this tab.
  // Typed searches are not part of it; they stay in the list's history entry.
  const list = root.querySelector(".discover");
  const finder = dir + "explore.html", openedAt = history.length;
  const fromFinder = stage && document.referrer &&
    new URL(document.referrer).origin + new URL(document.referrer).pathname === finder;
  function listAddress(locale) {
    const target = new URL("explore.html", dir);
    try {
      const left = new URL(sessionStorage.getItem(dir + "list"), dir);
      if (left.origin + left.pathname === target.href) {
        for (const key of ["topic", "input", "mode"])
          if (left.searchParams.has(key))
            target.searchParams.set(key, left.searchParams.get(key));
        target.hash = left.hash;
      }
    } catch {}
    target.searchParams.set("lang", locale);
    return prefix + "explore.html" + target.search + target.hash;
  }
  const t = (en, ko, ja) => [en, ko, ja][language()];
  function themeLabel(light) {
    const [sign, word] = get("theme").children;
    sign.textContent = light ? "☾" : "☀";
    word.textContent = light
      ? t("Dark", "다크", "ダーク")
      : t("Light", "라이트", "ライト");
    get("theme").ariaLabel = light
      ? t("Dark theme", "어두운 화면", "ダークテーマ")
      : t("Light theme", "밝은 화면", "ライトテーマ");
  }
  function label() {
    const locale = ["en", "ko", "ja"][language()];
    if (!stage) {
      const example = query.get("source") === "local-edge" && ["wall", "review"].includes(current);
      get("firstStep").textContent = example
        ? t("Recorded examples. Live monitoring and event logs require the local server.",
          "공개 예시를 재생합니다. 실시간 관제와 기기별 이벤트 기록은 로컬 서버에서 볼 수 있습니다.",
          "サンプルを再生します。ライブ監視と機器の履歴にはローカルサーバーが必要です。")
        : firstSteps[current]?.[language()] || "";
    }
    const projectTitle = t(
      "← Aetherion Open Source",
      "← 에테리온 오픈소스",
      "← エテリオンのオープンソース",
    );
    if (!stage) get("labs").textContent = projectTitle;
    if (get("openSource")) get("openSource").textContent = projectTitle;
    get("more").ariaLabel = t("All demos", "전체 메뉴", "メニューを開く");
    get("veil").ariaLabel = t("Close menu", "메뉴 닫기", "メニューを閉じる");
    get("closeMenu").ariaLabel = get("veil").ariaLabel;
    nav.ariaLabel = t("Demo navigation", "데모 이동", "デモの移動");
    if (!stage) get("locale").ariaLabel = t("Language", "언어", "言語");
    if (!stage && current !== "index")
      root.querySelector(".top b").textContent = name?.[language()] || brand;
    if (list) {
      list.lastElementChild.textContent = links.explore[1][language()];
      list.setAttribute("href", listAddress(locale));
    }
    const groups = nav.querySelectorAll("summary");
    pages.forEach(([group, ...items], i) => {
      if (i) groups[i - 1].textContent = group[language()];
      for (const [file, labels] of items)
        get(file + "-link").lastElementChild.textContent = labels[language()];
    });
    for (const a of root.querySelectorAll('a:not(.git,.discover):not([href^="https:"])')) {
      const path = a.dataset.destination ? route(a.dataset.destination) :
        prefix || a.getAttribute("href").split("?")[0];
      const [url, search] = path.split("?");
      const params = new URLSearchParams(search);
      params.set("lang", locale);
      if (stage || url.includes("motion-stage/") || url.includes("field-view/") || url.includes("street/"))
        params.set("theme", area.hasAttribute("light") ? "light" : "dark");
      const target = url + "?" + params;
      if (a.getAttribute("href") !== target) a.setAttribute("href", target);
    }
    if (fromFinder) get("explore-link").setAttribute("href", listAddress(locale));
    if (!stage) themeLabel(area.hasAttribute("light"));
  }
  label();
  addEventListener("visionlanguage", label);
  let active = nav.querySelector("[aria-current]");
  if (current === "index" || current === "explore") {
    // Match the open group to the current topic while preserving any other
    // groups the visitor has opened independently.
    const leads = new Map([
      ["motion","motion-board"], ["robot","industry"], ["compare","scene"],
      ["coverage","field-view"], ["channels","dispatch"], ["safety","focus"], ["ppe","focus"],
      ["fire","plume"], ["people","zoom"], ["tracking","field"], ["fall","pose"],
    ]);
    let previous = get("motion-board-link").closest("details");
    function expand(topic) {
      const group = get(leads.get(topic) + "-link")?.closest("details");
      if (!group || group === previous && group.open) return;
      previous.open = false;
      group.open = true;
      previous = group;
    }
    expand(query.get("area") || query.get("topic"));
    addEventListener("visiontopic", e => expand(e.detail));
  }
  function reveal() {
    const rect = active?.getBoundingClientRect();
    if (rect?.height && (rect.top < (small.matches ? 74 : 10) || rect.bottom > nav.clientHeight - 12))
      nav.scrollTop += rect.top - nav.clientHeight * 0.4;
  }
  function menu(open) {
    area.toggleAttribute("open", open);
    document.documentElement.classList.toggle("menuShown", open);
    get("more").setAttribute("aria-expanded", open);
    if (open) {
      const group = active?.closest("details");
      if (group) group.open = true;
      (active || nav.querySelector("a")).focus({ preventScroll: true });
      reveal();
    } else get("more").focus({ preventScroll: true });
  }
  const small = matchMedia("(max-width:1100px)");
  small.addEventListener("change", () => {
    if (!small.matches && area.hasAttribute("open")) menu(false);
    if (!small.matches) reveal();
  });
  addEventListener("pageshow", event => {
    if (event.persisted && area.hasAttribute("open")) menu(false);
    if (!small.matches) reveal();
  });
  get("more").onclick = () => menu(!area.hasAttribute("open"));
  get("veil").onclick = get("closeMenu").onclick = () => menu(false);
  document.addEventListener("keydown", (e) => {
    if (!area.hasAttribute("open")) return;
    if (e.key === "Escape") menu(false);
    if (e.key === "Tab") {
      const items = Array.from(nav.querySelectorAll("a,summary,button")).filter(
        (x) => x.getClientRects().length,
      );
      const first = items[0],
        last = items[items.length - 1];
      if (e.shiftKey && root.activeElement === first) {
        last.focus();
        e.preventDefault();
      } else if (!e.shiftKey && root.activeElement === last) {
        first.focus();
        e.preventDefault();
      }
    }
  });
  if (stage) {
    const doc = document.documentElement;
    const shell = document.createElement("style");
    shell.textContent = `
      html.menuShown { overflow:hidden; overscroll-behavior:none }
      [data-vision-section] header :is(.top,.mast) {justify-content:flex-start}
      [data-vision-section] header .tools {margin-inline-start:auto}
      [data-vision-section] :is(main,header) select {
        appearance:none; -webkit-appearance:none; box-sizing:border-box;
        height:38px; min-height:38px; padding:4px 22px 4px 8px;
        background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),
          linear-gradient(135deg,currentColor 50%,transparent 50%);
        background-repeat:no-repeat; background-size:4px 4px;
        background-position:calc(100% - 12px) 52%, calc(100% - 8px) 52%;
      }
      [data-vision-section] #subjectBar select {padding-inline-end:23px}
      @media(max-width:480px) {
        [data-vision-section] header :is(#locale,#lang,#language) {
          font-size:12px; width:74px; padding-inline:5px 18px;
          background-position:calc(100% - 9px) 52%, calc(100% - 5px) 52%;
        }
      }
      @media(min-width:1101px) {
        html { padding-inline-start:216px; box-sizing:border-box }
        [data-vision-section] :is(.wrap,.width) {width:min(1440px,calc(100% - 52px));margin-inline:auto}
        [data-vision-section] header .brand {display:none}
        [data-vision-section] header .mast {gap:16px}
        [data-vision-section] header .mast #demo-menu {margin-right:-16px}
        [data-vision-section] .top .tools {width:100%}
        [data-vision-section] .top .tools .handsLink:nth-child(2) {margin-right:auto}
      }
      @media(max-width:1100px) {
        [data-vision-section] header :is(.top,.mast) {gap:10px}
      }
      @media(max-width:680px) {
        [data-vision-section] header .brand {display:none}
        [data-vision-section] header :is(.top,.mast) {gap:5px}
        [data-vision-section] header .tools {min-width:0}
      }
      @media(max-width:398px) {
        [data-vision-section] header :is(.handsLink,.mast a) {font-size:11px;padding-inline:4px}
      }`;
    if (stage !== "field-view") document.head.append(shell);
    const host = document.body, nativeBrand = original.querySelector(".brand");
    const sync = () => {
      const light = stage === "street"
        ? getComputedStyle(doc).colorScheme !== "dark"
        : !host.classList.contains("dark") && host.dataset.theme !== "dark";
      area.toggleAttribute("light",light);
      const next = get(selectedPage() + "-link");
      if (next && next !== active) {
        active?.removeAttribute("aria-current");
        next.setAttribute("aria-current","page");
        active = next;
      }
      if (nativeBrand) nativeBrand.href = prefix + "?lang=" + doc.lang + "&theme=" + (light ? "light" : "dark");
      label();
    };
    // The 3D viewers own their language and theme controls.
    const observer = new MutationObserver(sync);
    observer.observe(doc,{attributes:true,attributeFilter:["lang","data-theme"]});
    observer.observe(host,{attributes:true,attributeFilter:["data-theme","class","data-motion-task"]});
    original.addEventListener("change", event => {
      if (event.target.tagName === "SELECT") {
        try {localStorage.setItem(dir+"language", event.target.value)} catch {}
      }
    });
    original.addEventListener("click", event => {
      if (event.target.closest("#theme,#scheme")) {
        const dark = host.classList.contains("dark") || host.dataset.theme === "dark";
        try {localStorage.setItem(dir+"theme", dark ? "dark":"day")} catch {}
      }
    });
    if (fromFinder) get("explore-link").addEventListener("click", returnToList);
    sync();
    return;
  }
  // Go back to the list entry this visitor came from, with its search, filters
  // and scroll position. The plain link still works without that entry.
  function returnToList(event) {
    if (
      event.defaultPrevented ||
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const lang = document.documentElement.lang;
    const same = (address) => {
      const url = new URL(address);
      return (
        url.origin + url.pathname === finder &&
        (url.searchParams.get("lang") || lang) === lang
      );
    };
    event.preventDefault();
    // Some engines hide the address of an earlier page. Do not look past it.
    const now = window.navigation?.currentEntry?.index;
    const entry = (window.navigation?.entries?.() || [])
      .slice(0, now)
      .reverse()
      .find((item) => !item.url || same(item.url));
    const steps = entry?.url
      ? entry.index - now
      : document.referrer &&
          same(document.referrer) &&
          history.length > 1 &&
          history.length === openedAt
        ? -1
        : 0;
    const open = () => location.assign(listAddress(lang));
    if (!steps) return open();
    const timer = setTimeout(open, 2500);
    addEventListener("pagehide", () => clearTimeout(timer), { once: true });
    history.go(steps);
  }
  list?.addEventListener("click", returnToList);
  // Links to the whole list inside a demo return the same way.
  if (list && current !== "index")
    document.addEventListener("click", (event) => {
      const link = event.target.closest?.("a[href]");
      if (!link || link.target === "_blank" || link.hash) return;
      const url = new URL(link.href);
      if (
        url.origin + url.pathname === finder &&
        !["topic", "input", "mode"].some((key) => url.searchParams.has(key))
      )
        returnToList(event);
    });
  const style = document.createElement("style");
  style.textContent = `
[data-brief]{position:absolute!important;z-index:40;display:block!important;box-sizing:border-box;width:max-content!important;max-width:min(420px,calc(100vw - 24px))!important;margin:0!important;padding:9px 13px!important;border:1px solid #2f5a55!important;border-radius:9px;background:#13242f!important;color:#7df0d0!important;font-size:14px!important;font-weight:600;line-height:1.45;box-shadow:0 8px 24px #0006}
html.day [data-brief]{border-color:#9cc7bd!important;background:#fff!important;color:#096c58!important;box-shadow:0 8px 24px #0f2b4026}
html.menuShown{overflow:hidden;overscroll-behavior:none}body{min-width:0;box-sizing:border-box}
html:lang(ko) body{word-break:keep-all;overflow-wrap:break-word}
@media(max-width:345px){select{font-size:12px!important;letter-spacing:-.045em!important}}
@media(min-width:1101px){html{padding-left:216px;box-sizing:border-box}}
@media(min-width:1101px) and (max-width:1240px){main,.layout,.lab{min-width:0}main{max-width:100%}}

html.day{background:#edf3fa;color-scheme:light}
html.day body{background:#edf3fa!important;color:#152840!important}
`;
  // Pages with complete theme variables own the colors of their controls and media.
  if (!document.documentElement.hasAttribute("data-own-colors")) style.textContent += `
html.day :is(main,article,section,aside,fieldset,footer,.panel,.card,.top,.toolbar,.row,.line,.grid,.controls,.wrap,.head,.box,.summary,.metric,.tile,.tabs,.rail,.bar,.stats,.sidebar){color:#172a43;background-color:transparent}
html.day :is(section,article,aside,.card,.panel,.box,.metric,.tile,.stats){border-color:#cbd7e5!important;background:#fff!important}
html.day :is(button,select,input,textarea){color:#17314d!important;background:#f7faff!important;border-color:#adbfd3!important}
html.day :is(a,small,p,label,footer,output,summary,h1,h2,h3,em,strong){color:#33506d}
html.day :is(button:hover,button.selected,button.active,button.now,#run,#play){background:#006b5d!important;color:white!important}
html.day :is(button:hover,button.selected,button.active,button.now) :is(small,p,span,time,b,strong,em){color:inherit!important}
html.day :is(#status,#state,#a,#b,#heading,#table b){color:#106458!important}
html.day #table .bar{background:#e8edf8}
html.day #table .bar i{filter:brightness(.72)}
html.day :is(.screen,.stage,.video,.frame,.monitor,.player,.viewport){color:#eef5ff;background:#0c1420}
html.day :is(.screen,.stage,.video,.frame,.monitor,.player,.viewport) :is(small,p,strong){color:#eee}
`;
  document.head.append(style);
  function theme(light) {
    area.toggleAttribute("light", light);
    document.documentElement.classList.toggle("day", light);
    label();
  }
  // Use one default throughout a visit, including when storage is blocked.
  // Moving to another experiment should not invert the entire interface.
  const preference = matchMedia("(prefers-color-scheme: dark)");
  let manual;
  function restore() {
    try {
      const saved = localStorage.getItem(dir + "theme");
      manual = ["day", "dark", "night"].includes(saved)
        ? saved === "day"
        : undefined;
    } catch {}
    const intent = { light: true, dark: false }[query.get("theme")];
    theme(typeof intent === "boolean" ? intent : (manual ?? !preference.matches));
  }
  restore();
  preference.addEventListener("change", restore);
  addEventListener("pageshow", restore);
  get("theme").onclick = () => {
    manual = !area.hasAttribute("light");
    if (query.has("theme")) {
      query.set("theme", manual ? "light" : "dark");
      const here = new URL(location.href);
      here.searchParams.set("theme", query.get("theme"));
      history.replaceState(history.state, "", here);
    }
    theme(manual);
    try {
      localStorage.setItem(dir + "theme", manual ? "day" : "dark");
    } catch {}
  };
  function loadScript(src, done) {
    const script = document.createElement("script");
    script.src = src;
    script.onload = done;
    document.head.append(script);
  }
  loadScript("translations.js", () =>
    loadScript("i18n.js", () => {
      window.localizeVision(root, dir);
      languageSelect.disabled = false;
    }),
  );
})();
