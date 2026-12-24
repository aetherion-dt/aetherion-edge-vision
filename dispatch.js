(async () => {
  const $ = (s) => document.getElementById(s);
  const labels = {
    raw: ["Raw video", "원본 영상", "元の映像"],
    signalDesk: ["Camera check", "카메라 점검", "カメラの動作確認"],
    distanceDesk: ["Distant views", "원거리 현장", "遠景"],
    distanceNote: [
      "Four real eight-second excerpts. The walkway camera moves and the drone hovers. Start AI to inspect small objects. Helmet use and incidents have no verified labels.",
      "실제 영상에서 8초씩 발췌했습니다. 공항에서는 이동하며, 주차장에서는 드론이 한곳에 머물며 촬영했습니다. AI 시작을 눌러 작은 물체를 살펴보세요. 보호구 착용과 사고 여부는 확인되지 않았습니다.",
      "各8秒の実写映像です。空港では移動しながら、駐車場ではドローンを上空に静止させて撮影しています。「AI 開始」で小さな被写体の検出を試せます。保護具の着用や事故の有無は未確認です。",
    ],
    docks: [
      "Warehouse loading docks",
      "물류센터 하역장",
      "物流倉庫の荷さばき場",
    ],
    railcrew: [
      "Rail crew in Prague",
      "프라하 철도 작업장",
      "プラハの鉄道作業現場",
    ],
    passage: [
      "Airport walkway · moving camera",
      "공항 무빙워크 · 이동 촬영",
      "空港の動く歩道・移動撮影",
    ],
    aerial: [
      "Parking lot from a drone",
      "드론으로 본 주차장",
      "ドローンで撮影した駐車場",
    ],
    roadDesk: ["Roads", "도로·주차장", "道路・駐車場"],
    fireDesk: ["Fire", "화재 원경", "遠方の火災"],
    originalDesk: [
      "Construction & parking",
      "건설 현장·주차장",
      "建設現場・駐車場",
    ],
    presets: [
      "Choose a four-channel example",
      "4채널 예시 선택",
      "4チャンネルのサンプルを選択",
    ],
    options: ["Analysis settings", "분석 설정", "解析設定"],
    jumpEvents: ["Events ↓", "이벤트 ↓", "イベントへ ↓"],
    jumpVideo: ["Videos ↑", "영상 ↑", "映像へ ↑"],
    source: ["Source", "영상 입력", "入力映像"],
    upload: ["Open local video", "로컬 영상 열기", "端末の動画を開く"],
    net: ["Model", "분석 모델", "モデル"],
    title: ["Live camera desk", "실시간 통합 관제", "リアルタイム統合監視"],
    wall: ["Replay wall", "사전 분석 관제", "事前解析画面"],
    start: ["▶ Start AI", "▶ AI 시작", "▶ AI 開始"],
    stop: ["Stop & erase", "종료 및 삭제", "終了して消去"],
    notice: [
      "Boxes are shown on the last analyzed frame. Standard mode requires two consecutive hits. Camera access starts only on selection. Frames stay in this tab. Up to 40 snapshots are kept in memory until cleared. Model files download on demand. Research only.",
      "상자는 최근 분석 프레임에 표시합니다. 기본 모드에서는 연속 두 번 기준을 충족하면 이벤트를 생성합니다. 카메라는 선택 시에만 연결합니다. 영상은 탭 안에서 처리하며 캡처 최대 40건을 지우기 전까지 메모리에 보관합니다. 모델은 필요할 때 내려받습니다. 연구용입니다.",
      "枠は直近の解析フレームに表示します。標準モードでは2回連続で条件を満たすとイベントを作成します。カメラは選択時のみ接続。映像はタブ内で処理し、最大40枚を消去までメモリに保持します。モデルは必要時に取得。研究用です。",
    ],
    events: ["Events", "이벤트 분석", "イベント分析"],
    clear: ["Clear", "비우기", "消去"],
    people: ["People", "사람", "人物"],
    vehicles: ["Vehicles", "차량", "車両"],
    pending: ["Pending", "미검토", "未確認"],
    focus: ["Enlarge channel", "채널 확대", "チャンネル拡大"],
    close: ["Close", "닫기", "閉じる"],
    all: ["All channels", "전체 채널", "全チャンネル"],
    allEvents: ["All events", "전체 이벤트", "全イベント"],
    baseline: [
      "Field samples · offline results",
      "원거리 샘플 · 사전 측정 결과",
      "遠距離サンプル・事前測定結果",
    ],
    pilot: [
      "5 Hz · 45 frames per clip. Cells show frames with at least two detections. No reference counts or distance measurements. Browser results can differ.",
      "영상당 5 Hz로 추출한 45프레임 중 2개 이상 검출된 프레임 수입니다. 정답 인원과 물리적 거리는 미측정이며 브라우저 결과와 다를 수 있습니다.",
      "各映像5 Hzの45フレーム中、2件以上検出したフレーム数です。実人数と物理距離は未測定で、ブラウザ結果と異なる場合があります。",
    ],
    deck: ["Construction · wide", "건설 현장 · 원경", "建設現場・遠景"],
    rig: [
      "Construction · foliage",
      "건설 현장 · 나뭇잎 가림",
      "建設現場・樹木の遮蔽",
    ],
    puri: [
      "Two-wheeler parking · night",
      "이륜차 주차장 · 야간",
      "二輪車駐車場・夜間",
    ],
    gate: [
      "Parking gate · control",
      "주차 차단기 · 대조군",
      "駐車ゲート・対照",
    ],
    file: ["Local file", "내 영상", "動画ファイル"],
    cam: ["Connect camera", "카메라 연결", "カメラ接続"],
    off: ["Disconnect", "연결 해제", "切断"],
    timeout: [
      "The worker timed out. Start AI to retry.",
      "추론 응답이 없습니다. AI 시작을 눌러 다시 시도하세요.",
      "推論がタイムアウトしました。AI 開始で再試行できます。",
    ],
    ready: ["Preview · AI off", "미리보기 · 추론 꺼짐", "プレビュー・推論停止"],
    preparing: [
      "Preparing the four channels…",
      "4개 채널을 준비하고 있습니다…",
      "4チャンネルを準備しています…",
    ],
    loading: [
      "Loading and verifying models",
      "모델 다운로드 및 검증 중",
      "モデル取得・検証中",
    ],
    live: [
      "Running in this browser",
      "브라우저 실제 추론 중",
      "ブラウザで推論中",
    ],
    error: ["Input unavailable", "입력 연결 실패", "入力接続失敗"],
    cameraPending: ["Connecting to camera", "카메라 연결 중", "カメラに接続中"],
    cameraDenied: [
      "Camera access blocked",
      "카메라 권한 없음",
      "カメラの使用が許可されていません",
    ],
    cameraLost: [
      "Camera disconnected",
      "카메라 연결 끊김",
      "カメラの接続が切れました",
    ],
    cameraMuted: [
      "Camera feed paused",
      "카메라 입력 일시 중단",
      "カメラ映像が一時停止中",
    ],
    cameraScroll: [
      "Scroll to the camera preview",
      "카메라 미리보기를 화면에 표시하세요",
      "カメラの映像を画面内に表示してください",
    ],
    suspended: [
      "Page suspended. Inputs and events cleared. Select your sources again.",
      "페이지가 정지되어 입력과 이벤트를 지웠습니다. 사용할 영상을 다시 선택하세요.",
      "ページの休止に伴い、入力とイベントを消去しました。映像を選び直してください。",
    ],
    failed: [
      "Model error · retry",
      "모델 오류 · 재시도",
      "モデルエラー・再試行",
    ],
    empty: ["No matching events", "해당 이벤트 없음", "該当イベントなし"],
    unlooked: [
      "Not analysed. Choose a model for this on a channel and start AI.",
      "분석하지 않은 항목입니다. 채널에서 해당 모델을 고르고 AI를 시작하세요.",
      "未解析の項目です。チャンネルで対応するモデルを選び、AIを開始してください。",
    ],
    done: ["Reviewed", "검토 완료", "確認済み"],
    mark: ["Mark reviewed", "검토 완료 처리", "確認済みにする"],
    undo: ["Reopen", "다시 열기", "再確認"],
    stale: ["Waiting for frames", "프레임 대기", "フレーム待ち"],
    ppe: ["Possible bare head", "안전모 미착용 후보", "未着用の可能性"],
    fire: ["Flame", "불꽃", "炎"],
    none: ["Select a source", "입력을 선택하세요", "入力を選択してください"],
    reset: ["Grid", "전체 보기", "一覧"],
    current: ["Inference", "실제 추론", "推論中"],
    retry: ["Refresh cameras", "카메라 목록 갱신", "カメラ更新"],
  };
  Object.assign(labels, CadenceUI.labels, SlotOrder.labels);
  const t = (k) =>
    labels[k]?.[{ en: 0, ko: 1, ja: 2 }[document.documentElement.lang] ?? 0] ||
    k;
  const preparing = () => {
    $("state").textContent = t("preparing");
    $("start").textContent = t("start");
  };
  preparing();
  window.addEventListener("visionlanguage", preparing);
  const optional = (file) =>
    fetch(file)
      .then((r) => r.json())
      .catch(() => null);
  const [meta, pilot, extra, industrial, roads, fires, distant, report, more] =
    await Promise.all([
      ...[
        "media/dispatch.json",
        "outputs/dispatch.json",
        "media/scenes.json",
        "media/industrial.json",
        "media/roads.json",
        "media/fire-distance.json",
        "media/distance.json",
      ].map(async (u) => (await fetch(u)).json()),
      optional("gap-summary.json"),
      optional("expanded-report.json"),
    ]).finally(() => window.removeEventListener("visionlanguage", preparing));
  let head = null,
    expanded = null;
  function comparison() {
    if (more) {
      $("extraRows").replaceChildren();
      for (const [id, name] of [
        ["old", "TCN 16"],
        ["expanded", "TCN 48"],
        ["aligned", "TCN 48 + SigLIP"],
      ]) {
        const { tp, fp } = more.summary.paired24[id];
        const row = document.createElement("tr");
        for (const value of [
          name,
          t("detected") + " " + tp + "/12",
          t("falseAlarm") + " " + fp + "/12",
          t("precision") + " " + ((100 * tp) / (tp + fp)).toFixed(1) + "%",
        ]) {
          const td = document.createElement("td");
          td.textContent = value;
          row.append(td);
        }
        $("extraRows").append(row);
      }
    }
    if (!report) {
      $("gapRows").textContent = t("gapFail");
      return;
    }
    $("gapRows").replaceChildren();
    for (const [key, name] of [
      ["rule", t("rule")],
      ["gapStream", "TCN"],
    ]) {
      const { tp, fp, fn, tn } = report[key],
        tr = document.createElement("tr");
      for (const v of [
        name,
        tp + " / " + (tp + fn),
        fp + " / " + (fp + tn),
        ((100 * tp) / (tp + fp)).toFixed(1) + "%",
      ]) {
        const cell = document.createElement("td");
        cell.textContent = v;
        tr.append(cell);
      }
      $("gapRows").append(tr);
    }
  }
  const initial = Object.keys(meta);
  const safety = Object.keys(extra).filter((k) => extra[k].mode !== "fall");
  Object.assign(labels, {
    tipper: ["Dump truck", "덤프트럭", "ダンプトラック"],
    garage: ["Stacked parking", "기계식 주차장", "機械式駐車場"],
    paver: ["Road paving", "도로 포장 작업", "道路の舗装作業"],
    asphalt: ["Traffic in haze", "시야가 흐린 도로", "かすむ道路"],
  });
  Object.assign(labels, {
    windsor: [
      "Parking lot fire · Windsor",
      "윈저 주차장 차량 화재",
      "ウィンザーの駐車場火災",
    ],
    grozny: [
      "Night fire · Grozny",
      "그로즈니 야간 건물 화재",
      "グロズヌイの夜間建物火災",
    ],
    industrial: ["Industrial footage", "산업현장 영상", "作業現場の映像"],
    warehouse: [
      "Warehouse fire · Changsha",
      "창사 창고 화재 연기",
      "長沙の倉庫火災・煙",
    ],
    mdina: [
      "Construction · Mdina",
      "몰타 공사장 원경",
      "マルタの工事現場・遠景",
    ],
    antenna: [
      "Rooftop antenna work",
      "옥상 안테나 작업",
      "屋上でのアンテナ工事",
    ],
    visual: [
      "Live TCN + SigLIP · 99 MB",
      "실시간 TCN + SigLIP · 99 MB",
      "リアルタイム TCN + SigLIP・99 MB",
    ],
    visualLoading: [
      "Loading vision model…",
      "영상 모델 로딩 중…",
      "画像モデルを読み込み中…",
    ],
    visualReady: [
      "Ready · Pose channels only",
      "준비 완료 · 자세 채널 전용",
      "準備完了・姿勢解析の画面のみ",
    ],
    visualError: [
      "Vision unavailable. Pose continues.",
      "영상 모델 오류 · 자세 분석은 계속됩니다.",
      "画像モデルを利用できません。姿勢解析は続行します。",
    ],
    visualNote: [
      "On pose feeds, the latest scored crop is paired with the same person's pose at the timestamp shown. Agreement requires TCN 48 ≥ 0.50 and a positive floor-lying margin (Δ). For review only. No image upload.",
      "자세 채널에서 표시된 시점의 사람 영역과 같은 사람의 자세를 함께 분석합니다. TCN 48이 0.50 이상이고 바닥에 누운 모습의 점수 차이(Δ)가 양수일 때만 두 방식이 일치합니다. 검토용이며 영상을 업로드하지 않습니다.",
      "姿勢解析の画面では、表示時刻の人物画像と同じ人の姿勢を照合します。TCN 48が0.50以上で、床に横たわる姿のスコア差（Δ）が正の場合に限り両方が反応したと表示します。確認用です。映像は送信しません。",
    ],
    agree: ["Both positive", "두 방식 모두 양성", "両方が反応"],
    disagree: ["No joint signal", "동시 양성 아님", "両方の条件は満たさず"],
    mixed: ["Four hazards", "위험 유형 4종", "4種類のリスク"],
    smoke: ["Smoke candidate", "연기 후보", "煙の候補"],
    smokeNote: [
      "Select a count to filter saved events. Smoke threshold 0.10. Glare may trigger false alerts. Never use as a fire alarm.",
      "보관 중인 이벤트 수입니다. 항목을 누르면 필터링합니다. 연기 실험 기준은 0.10이며 빛 번짐에도 반응할 수 있습니다. 화재 경보기로 사용하지 마세요.",
      "保存中のイベント数です。項目を選ぶと絞り込めます。煙の検出は試験用のしきい値0.10で、光のにじみにも反応します。火災警報器としては使用できません。",
    ],
    helpdesk: [
      "How candidates are counted",
      "후보 판정 기준",
      "候補の判定方法",
    ],
    batch: [
      "Offline · subject 4 only · 24 clips. Training clips 16 vs 48. SigLIP uses up to 0.4 s of future video. Live scores below use pose only, in order 16 / 48.",
      "사전 평가 · 대상자 4의 24편. 학습 16편과 48편을 비교합니다. SigLIP은 이후 최대 0.4초의 영상도 봅니다. 실시간 점수는 자세만 사용하며 16편 / 48편 순입니다.",
      "事前評価・被験者4の24本。学習用動画16本と48本を比較します。SigLIPは最大0.4秒先も参照します。ライブのスコアは姿勢のみで、16本 / 48本の順です。",
    ],
    recover: [
      "Reconnect short gaps (≤0.95 s)",
      "짧은 추적 끊김 복구 (최대 0.95초)",
      "短い追跡中断から復帰（最大0.95秒）",
    ],
    normal: [
      "Fall samples at 1×",
      "낙상 샘플 원속도",
      "転倒サンプルを等速再生",
    ],
    gpu: ["Try before WASM", "우선 사용", "優先して使用"],
    gap: [
      "Compare pose rules with TCN",
      "자세 규칙과 TCN 비교",
      "姿勢ルールとTCNを比較",
    ],
    report: [
      "Offline · GMDCSA-24 · 72 clips · 5 Hz",
      "사전 평가 · GMDCSA-24 · 72편 · 5 Hz",
      "事前評価・GMDCSA-24・72本・5 Hz",
    ],
    gapNote: [
      "Live TCN scores appear below each pose feed after three valid samples. They do not trigger alerts. The table uses one person per clip and a separate baseline rule. Scores are not calibrated probabilities.",
      "자세 채널에서 유효한 관측이 세 번 이어지면 TCN 점수가 표시됩니다. 경보에는 사용하지 않습니다. 표는 한 명씩 나온 영상과 별도 기준 규칙으로 산출했습니다. 점수는 실제 사고 확률이 아닙니다.",
      "姿勢を3回連続で取得すると各映像の下にTCNスコアを表示します。通知には使いません。表は1人ずつ映る動画と比較用のルールで集計しました。スコアは事故の発生確率ではありません。",
    ],
    method: ["Method", "방법", "手法"],
    detected: ["Falls found", "낙상 검출", "転倒検出"],
    falseAlarm: ["False alarms", "오탐", "誤検出"],
    precision: ["Precision", "정밀도", "適合率"],
    rule: ["Pose rule", "자세 규칙", "姿勢ルール"],
    gapFail: ["Comparison unavailable", "비교 불가", "比較できません"],
    poseDesk: ["Fall samples", "낙상 예제", "転倒サンプル"],
    safetyDesk: ["Fire & PPE", "화재·보호구", "火災・保護具"],
    paired: [
      "Composite · fall and pickup (same actor)",
      "합성 · 낙상과 물건 줍기 (동일인)",
      "合成映像・転倒と拾い上げ（同一人物）",
    ],
    multi: ["Possible fall", "낙상 후보", "転倒の疑い"],
    lost: [
      "Track lost after drop",
      "급강하 후 추적 끊김",
      "急な姿勢変化後に追跡中断",
    ],
    hold: ["Uncertain", "판정 보류", "判定保留"],
    adaptive: [
      "Fire/PPE · adaptive crop",
      "화재·보호구 · 선택 확대",
      "火災・保護具の部分拡大",
    ],
    evidence: [
      "Fire/PPE · spatial confirmation",
      "화재·보호구 · 위치 일치 확인",
      "火災・保護具の位置照合",
    ],
    guide: [
      "Blue boxes come from crops. Spatial confirmation requires a match in one of the previous two samples within 2 s. Fall samples default to 0.25×. Each person is tracked separately. Gaps over 0.55 s interrupt fall analysis. A dashed box marks the last known position, not a confirmed fall.",
      "하늘색은 확대 검출입니다. 위치 확인을 켜면 2초 이내 직전 두 번 중 한 번과 위치가 겹쳐야 합니다. 낙상 샘플 기본 속도는 0.25배입니다. 사람별로 분석하며 간격이 0.55초를 넘으면 판정을 보류합니다. 점선은 추적이 끊긴 마지막 위치이며 낙상을 확정하지 않습니다.",
      "水色は拡大時の検出です。位置照合では直前2回のうち2秒以内のいずれかと位置が重なる必要があります。転倒サンプルの初期設定は0.25倍速です。人物ごとに解析し、間隔が0.55秒を超えると判定を保留します。破線は追跡が途切れる前の位置で、転倒が確定したわけではありません。",
    ],
    roof: [
      "Flames between buildings",
      "건물 사이 불꽃 · 원경",
      "建物の間の炎・遠景",
    ],
    facade: [
      "Roof and exterior wall · wide view",
      "지붕과 외벽 · 원경",
      "屋根と外壁の遠景",
    ],
    crane: ["Workers on a crane", "크레인 위 작업자", "クレーン上の作業員"],
    platform: [
      "Workers on a distant platform",
      "작업 발판 · 원거리",
      "遠方の作業床にいる作業員",
    ],
    forward: [
      "Staged fall · forward while walking",
      "연출 · 걷다가 앞으로 넘어짐",
      "転倒の実演・歩行中に前方へ",
    ],
    backward: [
      "Staged fall · backward",
      "연출 · 뒤로 넘어짐",
      "転倒の実演・後方へ",
    ],
    seated: [
      "Staged fall · from a seated position",
      "연출 · 침대에 앉았다가 넘어짐",
      "転倒の実演・ベッドに座った状態から",
    ],
  });
  const poseKeys = ["paired", "forward", "backward", "seated"];
  extra.paired = {
    mode: "fall",
    source: "https://zenodo.org/records/12921216",
    by: "Alam et al.",
    license: "CC BY 4.0",
  };
  for (const k of [...safety, ...poseKeys]) meta[k] = extra[k];
  Object.assign(extra, industrial, roads, fires, distant);
  Object.assign(meta, industrial, roads, fires, distant);
  const clips = Object.keys(meta),
    inputs = [],
    events = [],
    looked = new Set(), // event types that a model has searched for
    models = {
      rf: "RF-DETR + ROI",
      person: "YOLO11n · Person",
      vehicle: "YOLO11n · Vehicle",
      ppe: "PPE · YOLO11n",
      fire: "Fire",
      smoke: "Smoke · YOLOv8n",
      multi: "YOLO26n · Pose",
    };
  // Each lane owns its canvas, in-flight job, scheduler and Worker. The
  // default monitor uses one. A second is opt-in for fixed public clips only.
  let lanes = [],
    mode = "ready",
    detail = "",
    devices = [],
    selected = null,
    zoom = null,
    ai = false;
  const ch = (i) => "CH 0" + (i + 1);
  function options(el, items, value) {
    el.replaceChildren(...items.map(([k, v]) => new Option(v, k)));
    el.value = value;
  }
  function sources(c) {
    const list = clips.map((k) => [k, t(k)]);
    list.push(
      ["file", t("file")],
      ["cam", t("cam")],
      ...devices.map((v, i) => [
        v.deviceId,
        "CAM " + (i + 1) + " · " + (v.label || "USB"),
      ]),
      ["off", t("off")],
    );
    if (!list.some(([k]) => k === c.key)) list.push([c.key, t("cam")]);
    options(c.source, list, c.key);
  }
  async function cameras() {
    try {
      devices = (await navigator.mediaDevices.enumerateDevices()).filter(
        (d) => d.kind === "videoinput" && d.deviceId,
      );
      inputs.forEach(sources);
    } catch {}
  }
  const visual = makeVisualReview(inputs, t);
  const query = new URLSearchParams(location.search);
  const requested = query.get("clip");
  const inspection = requested === "inspect";
  const fileFor = (key) => key === "bridge" ? "media/focus/bridge.mp4" : "media/" + key + ".mp4";
  if (inspection) {
    labels.bridge = ["Bridge works", "교량 공사", "橋の改修工事"];
    meta.bridge = extra.bridge = {
      mode: "ppe",
      source: "https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm",
      license: "CC BY 3.0",
      by: "Mikael Maffei / Sounds of Changes",
    };
    clips.push("bridge");
  }
  const synthetic = requested === "signal";
  let cameraCheck = null;
  const distanceLab =
    requested === "distance" || Object.hasOwn(distant, requested);
  $("distanceNote").hidden = !distanceLab;
  const timingLab = requested === "cadence";
  const publicVideo = (c) =>
    clips.includes(c.key) &&
    !c.url &&
    !c.v.srcObject &&
    c.v.currentSrc === new URL(fileFor(c.key), location.href).href;
  const frameClock = FrameClock.mount(
    $("frameClock"),
    timingLab,
    query.get("clock") === "1",
    (i) => {
      const c = inputs[i];
      if (!c) return "waiting";
      if (c.error) return "error";
      if (c.key === "off") return "off";
      if (!clips.includes(c.key) || c.url || c.v.srcObject) return "private";
      if (!ai) return "waiting";
      if (c.v.paused || c.v.ended) return "paused";
      if (c.stale) return "stale";
      return "active";
    },
  );
  const timingInputs = {
    one: ["off", "off", "off", "forward"],
    two: ["roof", "off", "off", "forward"],
    four: ["roof", "tipper", "crane", "forward"],
    dual: ["roof", "tipper", "backward", "forward"],
    swapped: ["roof", "tipper", "forward", "backward"],
  };
  const timingLayout = Object.hasOwn(timingInputs, query.get("layout"))
    ? query.get("layout")
    : "four";
  const workerTest =
    timingLab && query.get("study") === "workers"
      ? await (
          await import("./worker-test.js")
        ).install(query, timingInputs.four)
      : null;
  const canReserve = !workerTest && timingLab && timingLayout === "four";
  if (canReserve) {
    const option = new Option(t("reserveOrder"), "reserve");
    option.dataset.t = "reserveOrder";
    $("policy").add(option);
  }
  const slotModels = ["fire", "vehicle", "ppe", "multi"];
  const slotSet = () =>
    canReserve &&
    inputs.length === 4 &&
    inputs.every(
      (c, i) =>
        c.key === timingInputs.four[i] &&
        c.model.value === slotModels[i] &&
        !c.url &&
        !c.v.srcObject,
    );
  const reserved = () => canReserve && $("policy").value === "reserve";
  const orderName = () =>
    reserved() && slotSet() ? "reserve" : Cadence.policy($("policy").value);
  $("policy").value = workerTest
    ? "round"
    : canReserve && query.get("policy") === "reserve"
      ? "reserve"
      : Cadence.policy(query.get("policy"));
  const slotPanel = canReserve
    ? SlotOrder.mount(
        $("slotPanel"),
        t,
        reserved() || query.get("study") === "slots",
      )
    : null;
  let turns = SlotOrder.scheduler();
  if (timingLab) {
    $("normal").checked = $("metadata").checked = true;
    $("gpu").checked = !workerTest && query.get("provider") === "WebGPU";
  }
  $("policy").onchange = () => {
    if (workerTest) {
      $("policy").value = "round";
      return;
    }
    lanes.forEach((lane) => {
      lane.scheduler = Cadence.scheduler();
    });
    if (reserved()) slotPanel.enable();
    inputs.forEach(reset);
    const url = new URL(location.href);
    url.searchParams.set("policy", $("policy").value);
    if (slotPanel?.active) url.searchParams.set("study", "slots");
    history.replaceState(null, "", url);
    syncTimingLink();
    status();
    next();
  };
  $("visual").onchange = () => {
    if (!$("visual").checked) {
      visual.stop();
      return;
    }
    if (!$("gap").checked) $("gap").click();
    if (ai) visual.start();
  };
  function clearSequence(c) {
    c.segment++;
    dropCameraFrame(c.reader);
    frameClock.clear(c.i);
    c.motionKind = "waiting";
    c.stale = false;
    visual.clear(c);
    c.gap = c.expanded = null;
    c.readout.textContent = "";
    c.provider = "";
    c.pose = createPoseReview($("recover").checked);
    c.confirm = createEvidence();
    c.step = 0;
    c.alerts = new Map();
    c.hit = 0;
    c.miss = 0;
    c.latched = false;
    c.sample = -1;
    c.frameCount = 0;
    c.reviewTime = -1;
    c.inputClock = null;
    c.at = 0;
    c.count.textContent = "—";
    c.ctx.clearRect(0, 0, 960, 540);
    paintMotion(c);
  }
  function boundary(c) {
    clearSequence(c);
    c.quality = qualityWindow();
    signal("boundary", { channel: c.i + 1, reason: "loop" });
    c.loop = true;
    c.motionKind = "loop";
    c.badge.textContent = t("waiting");
    paintMotion(c);
  }
  function reset(c) {
    if (slotPanel) {
      turns = SlotOrder.scheduler();
      slotPanel.clear();
    }
    c.rev++;
    c.timing = Cadence.counters();
    c.quality = qualityWindow();
    c.last = c.cost = 0;
    c.loop = c.limited = false;
    clearSequence(c);
    c.history = [];
    c.rate = 0;
    c.badge.textContent = "—";
    c.trace.clearRect(0, 0, 400, 25);
  }
  function decodedFrames(video) {
    const q = video.getVideoPlaybackQuality?.();
    return q ? q.totalVideoFrames - q.droppedVideoFrames : 0;
  }
  // A preview outside the viewport may stop presenting video even though its
  // track is live. While AI is on, keep at most the newest decoded camera frame.
  // Never put a camera timestamp or frame into the public measurement panel.
  function dropCameraFrame(slot) {
    if (!slot?.frame) return;
    slot.frame.close();
    slot.frame = null;
  }
  function stopCameraReader(c) {
    const slot = c.reader;
    if (!slot) return;
    c.reader = null;
    dropCameraFrame(slot);
    slot.stream.cancel().catch(() => {});
  }
  async function startCameraReader(c) {
    const track = c.v.srcObject?.getVideoTracks()[0];
    if (
      !ai ||
      !track ||
      c.reader ||
      cameraUnavailable(c) ||
      typeof MediaStreamTrackProcessor !== "function"
    )
      return;
    let slot;
    try {
      const source = new MediaStreamTrackProcessor({ track, maxBufferSize: 1 });
      slot = c.reader = { stream: source.readable.getReader(), frame: null };
      while (c.reader === slot) {
        const { done, value } = await slot.stream.read();
        if (done) break;
        if (c.reader !== slot || !ai || c.v.paused || cameraUnavailable(c)) {
          value.close();
          continue;
        }
        dropCameraFrame(slot);
        slot.frame = value;
        slot.captured = performance.now();
        slot.wall = Date.now();
      }
    } catch {
      // Some browsers expose this API only to dedicated workers or reject a
      // particular source. Continue using the video element when it advances.
    } finally {
      if (slot && c.reader === slot) {
        c.reader = null;
        dropCameraFrame(slot);
        c.sample = c.v.currentTime;
        c.frameCount = decodedFrames(c.v);
      }
      slot?.stream.releaseLock();
    }
  }
  function cameraUnavailable(c) {
    const track = c.v.srcObject?.getVideoTracks()[0];
    return (
      c.cameraPending ||
      c.cameraMuted ||
      (c.v.srcObject &&
        (!track ||
          track.readyState !== "live" ||
          track.muted ||
          !track.enabled))
    );
  }
  function cameraOutOfView(c) {
    if (!c.v.srcObject || c.reader || !ai) return false;
    const rect = c.v.getBoundingClientRect();
    return (
      rect.bottom <= 0 ||
      rect.top >= innerHeight ||
      rect.right <= 0 ||
      rect.left >= innerWidth
    );
  }
  function inputError(c, reason) {
    disconnect(c);
    sources(c);
    c.error = true;
    c.failure = reason;
    c.badge.textContent = t(reason);
  }
  function setCameraMuted(c, muted) {
    if (muted === c.cameraMuted) return;
    stopCameraReader(c);
    c.cameraMuted = muted;
    reset(c);
    if (ai)
      signal("boundary", {
        channel: c.i + 1,
        reason: muted ? "mute" : "unmute",
      });
    if (muted) {
      c.motionKind = "stale";
      c.stale = true;
      c.badge.textContent = t("cameraMuted");
    } else {
      // Wait for a new decoded frame even if the stream still holds the old image.
      c.sample = c.v.currentTime;
      c.frameCount = decodedFrames(c.v);
      c.badge.textContent = t("waiting");
      startCameraReader(c);
    }
    paintMotion(c);
  }
  function disconnect(c) {
    stopCameraReader(c);
    c.inputId++;
    c.cameraPending = c.cameraMuted = false;
    c.failure = "";
    reset(c);
    c.v.pause();
    c.v.srcObject?.getTracks().forEach((tr) => {
      tr.onended = tr.onmute = tr.onunmute = null;
      tr.stop();
    });
    c.v.defaultPlaybackRate = c.v.playbackRate = 1;
    c.v.srcObject = null;
    c.v.removeAttribute("src");
    c.v.removeAttribute("poster");
    c.v.load();
    if (c.url) URL.revokeObjectURL(c.url);
    c.url = null;
    c.key = "off";
    c.error = false;
    paintMotion(c);
  }
  async function attach(c, key, file) {
    if (workerTest && key !== workerTest.order[c.i]) return;
    if (synthetic && key !== "off" && (key !== "signal" || c.i !== 0)) return;
    if (ai) signal("boundary", { channel: c.i + 1, reason: "input" });
    disconnect(c);
    c.key = key;
    sources(c);
    const rev = c.inputId;
    if (key === "off") return;
    if (mode === "suspended") mode = "ready";
    try {
      if (clips.includes(key)) {
        if (extra[key])
          c.model.value = poseKeys.includes(key)
            ? "multi"
            : requested === "mixed" && key === "facade"
              ? "smoke"
              : extra[key].mode;
        else if (["ppe", "fire", "multi", "smoke"].includes(c.model.value))
          c.model.value = key === "gate" ? "vehicle" : "rf";
        c.v.poster = key === "bridge" ? "media/focus/bridge-thumb.jpg" : "media/" + key + ".jpg";
        c.v.src = fileFor(key);
      } else if (key === "file") {
        c.url = URL.createObjectURL(file);
        c.v.src = c.url;
      } else {
        c.cameraPending = true;
        c.badge.textContent = t("cameraPending");
        const stream = synthetic
          ? cameraCheck.createSource()
          : await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: key === "cam" ? true : { deviceId: { exact: key } },
            });
        if (rev !== c.inputId) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        c.cameraPending = false;
        c.v.srcObject = stream;
        const track = stream.getVideoTracks()[0];
        if (!track || track.readyState === "ended") {
          inputError(c, "cameraLost");
          return;
        }
        track.onended = () => {
          if (c.v.srcObject === stream) inputError(c, "cameraLost");
        };
        track.onmute = () => {
          if (c.v.srcObject === stream) setCameraMuted(c, true);
        };
        track.onunmute = () => {
          if (c.v.srcObject === stream) setCameraMuted(c, false);
        };
        setCameraMuted(c, track.muted);
        if (!synthetic) cameras();
      }
      c.v.defaultPlaybackRate = c.v.playbackRate =
        !$("normal").checked && poseKeys.includes(key) ? 0.25 : 1;
      paintMotion(c);
      if (ai || !clips.includes(key)) await c.v.play();
      if (rev === c.inputId) startCameraReader(c);
    } catch (e) {
      if (rev === c.inputId) {
        const denied =
          c.cameraPending &&
          ["NotAllowedError", "SecurityError"].includes(e?.name);
        inputError(c, denied ? "cameraDenied" : "error");
      }
    }
  }
  function enlarge(i) {
    zoom = i;
    inputs.forEach((c) => {
      c.el.hidden = i !== null && c.i !== i;
      c.expand.textContent = i === null ? "⛶" : t("reset");
      c.expand.ariaLabel = c.expand.title =
        ch(c.i) + " · " + t(i === null ? "focus" : "reset");
    });
    $("screens").classList.toggle("single", i !== null);
  }
  for (const id of ["adaptive", "evidence"])
    $(id).onchange = () =>
      inputs
        .filter((c) => ["fire", "ppe"].includes(c.model.value))
        .forEach(reset);
  $("recover").onchange = () =>
    inputs.filter((c) => c.model.value === "multi").forEach(reset);
  $("normal").onchange = () => {
    for (const c of inputs)
      if (poseKeys.includes(c.key)) {
        c.v.defaultPlaybackRate = c.v.playbackRate = $("normal").checked
          ? 1
          : 0.25;
        reset(c);
      }
  };
  let gapRevision = 0;
  $("reloadGap").onclick = () => {
    if (!workerTest) return $("gap").click();
    // The study keeps this setting locked, including during a file retry.
    $("gap").checked = true;
    $("gap").onchange();
  };
  $("gap").onchange = async () => {
    const request = ++gapRevision;
    $("gapOutage").hidden = true;
    if (!$("gap").checked && $("visual").checked) {
      $("visual").checked = false;
      visual.stop();
    }
    $("compareGap").hidden = !$("gap").checked;
    $("compareGap").open = !$("visual").checked;
    inputs.filter((c) => c.model.value === "multi").forEach(reset);
    if ($("gap").checked && !head) {
      try {
        const weights = await Promise.all(
          ["gap-head.json", "expanded-head.json"].map(async (file) =>
            (await fetch(file)).json(),
          ),
        );
        if (request !== gapRevision) return;
        if (weights.some((w) => w.layers?.length !== 4)) throw Error();
        [head, expanded] = weights;
      } catch {
        if (request !== gapRevision) return;
        head = expanded = null;
        $("gap").checked = false;
        $("visual").checked = false;
        visual.stop();
        $("compareGap").hidden = true;
        $("gapOutage").hidden = false;
        syncOptions();
      }
    }
  };
  let incident = null;
  if (!timingLab && !synthetic) {
    try {
      const mod = await import("./incident.js");
      incident = mod.mount({
        inspection, local: t, ch, meta, models,
        media: (key) => clips.includes(key) ? fileFor(key) : null,
        active: () => ai,
      });
    } catch {
      // Keep the monitor usable if the optional review module is unavailable.
      if (inspection) $("notice").textContent = t("error");
    }
  }
  const presets = $("presets").querySelectorAll("a");
  const advanced = $("analysisOptions");
  $("scenePicker").onchange = () => {
    const target = Array.from(presets).find(
      (a) =>
        new URL(a.href).searchParams.get("clip") === $("scenePicker").value,
    );
    location.assign(
      target?.href || "dispatch.html?lang=" + document.documentElement.lang,
    );
  };
  function showSettings(open) {
    $("settings").setAttribute("aria-expanded", String(open));
    advanced.hidden = !open;
  }
  function syncTimingLink() {
    const compareTiming = new URL("timing.html", location.href);
    compareTiming.searchParams.set("lang", document.documentElement.lang);
    if (timingLab) {
      const swap = query.get("swapTrial");
      const exchange = timingLayout === "swapped" || timingLayout === "dual";
      compareTiming.searchParams.set(
        "layout",
        exchange ? "dual" : timingLayout,
      );
      if (exchange && /^[1-8]$/.test(swap)) {
        compareTiming.hash = "swap-" + swap;
      } else {
        if (query.get("repeat") === "2")
          compareTiming.searchParams.set("repeat", "2");
        if (exchange && query.get("focus") === "3")
          compareTiming.searchParams.set("focus", "3");
        if (timingLayout === "swapped") compareTiming.hash = "swap";
      }
      compareTiming.searchParams.set(
        "provider",
        $("gpu").checked ? "WebGPU" : "WASM",
      );
    }
    $("compareTiming").href = compareTiming.href;
    $("openReserve").hidden = !canReserve || slotPanel.active;
    $("openReserve").href =
      "?clip=cadence&policy=reserve&study=slots&lang=" +
      document.documentElement.lang;
    if (slotPanel?.active) {
      compareTiming.hash = "reserve";
      compareTiming.searchParams.set("order", $("policy").value);
    }
    $("returnTiming").href = compareTiming.href;
    $("returnTiming").hidden = !timingLab || !!workerTest;
    if (workerTest) $("compareTiming").href = workerTest.results();
  }
  function syncOptions() {
    syncTimingLink();
    const count = advanced.querySelectorAll("input:checked").length;
    $("optionCount").textContent = count ? " · " + count : "";
  }
  $("settings").onclick = () => showSettings(advanced.hidden);
  advanced.addEventListener("change", syncOptions);
  advanced.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      showSettings(false);
      $("settings").focus();
    }
  });
  function jump(target) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }
  $("toEvents").onclick = () => jump($("eventDesk"));
  $("toVideo").onclick = () => {
    $("screens")
      .querySelector(
        workerTest
          ? "article:not([hidden]):not(.wk-off) .expand"
          : "article:not([hidden]) .src",
      )
      ?.focus({ preventScroll: true });
    $("screens").scrollIntoView({ block: "start" });
  };
  const pool = inspection ? ["bridge", "windsor", "tipper", "backward"] : distanceLab
    ? Object.keys(distant)
    : Object.hasOwn(fires, requested)
      ? ["windsor", "grozny", "warehouse", "roof"]
      : Object.hasOwn(roads, requested)
        ? Object.keys(roads)
        : Object.hasOwn(industrial, requested)
          ? ["warehouse", "mdina", "antenna", "forward"]
          : requested === "mixed"
            ? ["roof", "facade", "crane", "forward"]
            : timingLab
              ? timingInputs[timingLayout]
              : poseKeys.includes(requested)
                ? poseKeys
                : safety.includes(requested)
                  ? safety
                  : initial;
  const order = workerTest
    ? workerTest.order
    : synthetic
      ? ["off", "off", "off", "off"]
      : pool.includes(requested)
        ? [requested, ...pool.filter((k) => k !== requested)]
        : pool;
  order.forEach((key, i) => {
    const el = document.createElement("article");
    el.className = "card2";
    el.innerHTML =
      '<div class="bar"><strong class="mono">' +
      ch(i) +
      '</strong><select class="src" aria-label="' +
      ch(i) +
      ' source"></select><button class="file" aria-label="File">＋</button><input type="file" accept="video/*" hidden><button class="expand" aria-label="Zoom">⛶</button></div><div class="view"><video playsinline muted loop preload="metadata"></video><canvas width="960" height="540"></canvas><small class="badgeLive"></small></div><canvas class="meter" width="400" height="25"></canvas><footer><select class="model" aria-label="' +
      ch(i) +
      ' model"></select><output>—</output></footer>';
    $("screens").append(el);
    const q = (s) => el.querySelector(s),
      c = {
        el,
        i,
        key: "off",
        rev: 0,
        segment: 0,
        inputId: 0,
        v: q("video"),
        source: q(".src"),
        model: q(".model"),
        expand: q(".expand"),
        badge: q("small"),
        count: q("output"),
        ctx: q("canvas").getContext("2d"),
        trace: q(".meter").getContext("2d"),
      };
    CadenceUI.install(c);
    c.visual = document.createElement("small");
    c.visual.className = "visionResult";
    el.append(c.visual);
    inputs.push(c);
    options(
      c.model,
      Object.entries(models),
      key === "gate" ? "vehicle" : key === "rig" ? "person" : "rf",
    );
    c.expand.onclick = () => enlarge(zoom === null ? i : null);
    c.model.onchange = () => reset(c);
    c.v.addEventListener("pause", () => {
      if (ai && c.v.paused && c.key !== "off") {
        reset(c);
        c.motionKind = "paused";
        paintMotion(c);
      }
    });
    c.v.addEventListener("seeking", () => {
      if (ai && c.sample >= 0) boundary(c);
    });
    c.v.onerror = () => {
      if (c.v.error && c.key !== "off") {
        reset(c);
        c.error = true;
      }
    };
    const pick = () => q("input").click();
    if (workerTest) {
      c.source.disabled = c.model.disabled = true;
      q(".file").hidden = q("input").disabled = true;
    } else q(".file").onclick = pick;
    q("input").onchange = (e) => {
      const f = e.target.files[0];
      if (f) attach(c, "file", f);
      e.target.value = "";
    };
    c.source.onchange = () => {
      const k = c.source.value;
      if (k === "file") {
        c.source.value = c.key;
        pick();
      } else attach(c, k);
    };
    attach(c, key);
  });
  let category = "";
  Object.assign(labels, {
    perf: ["Channel health", "채널 상태", "チャンネルの状態"],
    perfHint: [
      "Last 60 samples per channel. Hz uses video time. P95 spans capture to result. Gaps count intervals over 1 s, not lost frames. Resets at loop or source change.",
      "채널별 최근 60개 표본입니다. Hz는 영상 시간 기준이며 P95는 프레임 캡처부터 결과 수신까지의 지연입니다. 간격은 분석 사이가 1초를 넘은 횟수입니다. 반복 재생이나 소스 변경 시 초기화됩니다.",
      "各チャンネルの直近60件です。Hzは映像上の時間、P95は画像取得から結果受信までの時間です。間隔は分析が1秒を超えて空いた回数です。ループや入力変更時にリセットします。",
    ],
    gaps: ["Gaps > 1 s", "1초 초과 간격", "1秒超の間隔"],
    latency: ["Latency", "지연", "遅延"],
    fresh: ["Updated", "갱신", "更新"],
    waiting: ["Waiting", "대기 중", "待機中"],
    samplesN: ["Samples", "분석 수", "解析数"],
    verdict: ["Review decision", "검토 결과", "確認結果"],
    confirmAlert: ["Confirmed", "확인됨", "確認済み"],
    falseAlert: ["False alarm", "오경보", "誤報"],
    uncertain: ["Uncertain", "판단 유보", "判断保留"],
    allReviews: ["All decisions", "전체 검토 결과", "すべての結果"],
    exportNote: [
      "Export filtered events before stopping. No images, filenames, camera IDs or wall-clock times. JSON includes channel metrics.",
      "중지 전에 필터링된 이벤트를 저장하세요. 이미지, 파일명, 카메라 ID, 실제 시각은 제외합니다. JSON에는 채널 지표가 포함됩니다.",
      "停止前に絞り込んだイベントを保存してください。画像、ファイル名、カメラID、実時刻は含みません。JSONにはチャンネル指標も含まれます。",
    ],
    metadata: [
      "Keep metadata only · discard snapshots",
      "메타데이터만 보관 · 캡처 삭제",
      "メタデータのみ保持・画像を破棄",
    ],
    saveList: ["Save filtered events", "검색 결과 저장", "絞り込み結果を保存"],
  });
  const decisions = [
    ["", "allReviews"],
    ["pending", "pending"],
    ["reviewed", "done"],
    ["confirmed", "confirmAlert"],
    ["false_alarm", "falseAlert"],
    ["uncertain", "uncertain"],
  ];
  const verdict = (e) => e.verdict || (e.done ? "reviewed" : "pending");
  function signal(kind, detail) {
    if (query.get("measure") === "1")
      window.dispatchEvent(
        new CustomEvent("vision:" + kind, { detail: Object.freeze(detail) }),
      );
  }

  function paintMotion(c) {
    const kind =
      c.model.value !== "multi" || c.key === "off"
        ? "other"
        : c.error
          ? "error"
          : !$("gap").checked
            ? "disabled"
            : !ai
              ? "waiting"
              : !head
                ? "loading"
                : c.motionKind;
    CadenceUI.paint(c, t, kind);
    const chip = $("posePulse").querySelector('[data-slot="' + c.i + '"]');
    if (chip && chip.dataset.kind !== kind) {
      chip.dataset.kind = kind;
      chip.textContent = kind === "other" ? "" : CadenceUI.label(t, kind);
    }
  }

  function motionSummary() {
    slotPanel?.draw(ai, slotSet(), orderName(), performance.now());
    const active = inputs.filter((c) => !c.motion.hidden);
    const limited = inputs.some((c) => c.limited);
    $("cadenceBar").hidden =
      !timingLab && !limited && !(active.length && $("gap").checked && ai);
    $("reduceExtras").hidden = !limited;
    $("cadenceIntro").hidden = !timingLab || ai;
    $("labSlow").hidden =
      !ai ||
      !$("gap").checked ||
      !active.length ||
      !inputs.some((c) => {
        const m = c.timing.read();
        return m.n >= 12 && m.gapP95 > (c.model.value === "multi" ? 500 : 1500);
      });
    const chips = active
      .map((c) => {
        const kind = c.motion.dataset.kind;
        return (
          '<span class="motionFeed"><span class="now"><b>' +
          ch(c.i) +
          ' · TCN 16</b><span data-slot="' +
          c.i +
          '" data-kind="' +
          kind +
          '">' +
          CadenceUI.label(t, kind) +
          "</span></span>" +
          (ai && $("gap").checked ? CadenceUI.strip(c, t) : "") +
          "</span>"
        );
      })
      .join("");
    if (motionSummary.previous !== chips) {
      motionSummary.previous = chips;
      $("posePulse").innerHTML = chips;
    }
  }

  // Wall time is used only in memory to catch a system sleep on platforms
  // where the monotonic clock pauses. Never include it in samples or exports.
  function expired(clock, now) {
    return (
      now - clock.captured > Cadence.screenMS ||
      Date.now() - clock.wall > Cadence.screenMS
    );
  }
  function inputLabel(c, state) {
    if (c.error) return t(c.failure || "error");
    if (c.cameraPending) return t("cameraPending");
    if (c.cameraMuted) return t("cameraMuted");
    if (state !== "fresh" && cameraOutOfView(c)) return t("cameraScroll");
    return state === "off" ? "OFF" : t(state);
  }
  function health() {
    return inputs.map((c) => ({
      channel: c.i + 1,
      ...c.quality.read(),
      timing: {
        ...c.timing.read(),
        policy: orderName(),
        motion: c.motion.dataset.kind,
      },
      state: c.error
        ? "error"
        : c.key === "off"
          ? "off"
          : c.stale
            ? "stale"
            : !ai || !c.at
              ? "waiting"
              : expired(c.inputClock, performance.now())
                ? "stale"
                : "fresh",
    }));
  }
  function healthView() {
    motionSummary();
    frameClock.render();
    const snapshot = health();
    const signals = snapshot
      .map(({ channel, state }) => {
        const label =
          "CH " + channel + " · " + inputLabel(inputs[channel - 1], state);
        return (
          '<i data-signal="' +
          state +
          '" title="' +
          label +
          '" aria-label="' +
          label +
          '">CH ' +
          channel +
          "</i>"
        );
      })
      .join("");
    if ($("pulse").dataset.values !== signals) {
      $("pulse").dataset.values = signals;
      $("pulse").innerHTML = signals;
    }
    $("healthCards").innerHTML = snapshot
      .map(
        ({ channel, n, hz, p95, median, gaps, state }) =>
          `<div data-health="${state}"><b>CH ${channel}</b> · ${t("frameLine")} ${inputLabel(inputs[channel - 1], state)}<br><strong>${hz ?? "—"} Hz</strong>　${t("samplesN")} ${n}<br>${t("latency")} P95　${p95 ?? "—"} ms<br>ONNX P50　${median ?? "—"} ms<br>${t("gaps")}　${gaps}${CadenceUI.panel(t, inputs[channel - 1])}</div>`,
      )
      .join("");
  }
  function exportList(list, format) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([reviewExport(list, health(), format)], {
        type: format === "json" ? "application/json" : "text/csv;charset=utf-8",
      }),
    );
    a.download = "events." + format;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  $("verdictFilter").onchange = review;
  $("decision").onchange = () => {
    if (!selected) return;
    selected.verdict = $("decision").value;
    selected.done = selected.verdict !== "pending";
    review();
  };
  $("metadata").onchange = () => {
    if ($("metadata").checked) {
      snapshot.getContext("2d").clearRect(0, 0, 480, 270);
      events.forEach((e) => (e.image = null));
      incident?.dropBoxes(events.filter((e) => clips.includes(e.source)));
    }
    review();
  };

  function review() {
    const activeRisk = $("riskGrid").contains(document.activeElement)
      ? document.activeElement.dataset.type
      : null;
    $("riskGrid").replaceChildren(
      ...[
        ["", "#7dcebd"],
        ["fire", "#ff9965"],
        ["smoke", "#9eaeea"],
        ["ppe", "#e6bd5d"],
        ["multi", "#ed8498"],
        ["lost", "#99c8e6"],
      ].map(([id, color]) => {
        const button = document.createElement("button"),
          n = document.createElement("b");
        button.style.setProperty("--tone", color);
        button.textContent = t(id || "allEvents");
        button.dataset.type = id;
        button.setAttribute("aria-pressed", String(id === category));
        // Zero is a result. A type no model has searched for has none.
        const known = id ? looked.has(id) : looked.size;
        n.textContent = known
          ? events.filter((e) => !id || id === e.type).length
          : "—";
        if (!known) {
          button.title = t("unlooked");
          button.ariaLabel = t(id || "allEvents") + ". " + t("unlooked");
        }
        button.append(n);
        button.onclick = () => {
          category = id === category ? "" : id;
          selected = null;
          review();
        };
        return button;
      }),
    );
    if (activeRisk != null) {
      Array.from($("riskGrid").children)
        .find((el) => el.dataset.type === activeRisk)
        ?.focus({ preventScroll: true });
    }
    const visible = events.filter(
      (e) =>
        (!category || e.type === category) &&
        (!$("verdictFilter").value ||
          verdict(e) === $("verdictFilter").value) &&
        (!$("filter").value || String(e.i) === $("filter").value) &&
        (!$("openOnly").checked || !e.done),
    );
    for (const [id, fmt] of [
      ["asJson", "json"],
      ["asCsv", "csv"],
    ]) {
      $(id).disabled = !visible.length;
      $(id).onclick = () => exportList(visible, fmt);
    }
    $("stats").textContent =
      visible.length +
      " / " +
      events.length +
      "　·　" +
      t("pending") +
      " " +
      events.filter((e) => !e.done).length;
    const title = (e) => ch(e.i) + " · " + t(e.type) + " × " + e.n;
    $("events").replaceChildren(
      ...visible.map((e) => {
        const b = document.createElement("button"),
          h = document.createElement("b"),
          s = document.createElement("small");
        h.textContent = title(e);
        s.textContent =
          e.time + " · " + t(decisions.find(([k]) => k === verdict(e))[1]);
        b.append(h, s);
        b.className = e.done ? "done" : "";
        b.onclick = () => {
          selected = e;
          review();
          if (selected) $("decision").focus();
        };
        return b;
      }),
    );
    if (!visible.length)
      $("events").textContent = t(
        category && !looked.has(category) ? "unlooked" : "empty",
      );
    if (!visible.includes(selected)) selected = null;
    $("reviewPanel").hidden = !selected;
    incident?.select(selected && clips.includes(selected.source) ? selected : null);
    window.monitorReview?.select(
      selected?.type === "multi" ? selected.source : null,
      selected?.model,
      selected?.sec,
    );
    if (selected) {
      $("decision").value = verdict(selected);
      $("shot").hidden = !selected.image;
      if (selected.image) $("shot").src = selected.image;
      else $("shot").removeAttribute("src");
      $("description").textContent =
        title(selected) +
        " · " +
        t(selected.source) +
        " · " +
        selected.time +
        " · " +
        selected.sec.toFixed(1) +
        " s · " +
        models[selected.model] +
        " · ≥ " +
        selected.limit;
      $("mark").textContent = t(selected.done ? "undo" : "mark");
      $("focus").disabled = inputs[selected.i].rev !== selected.rev;
    } else $("shot").removeAttribute("src");
  }
  $("filter").onchange = $("openOnly").onchange = review;
  $("mark").onclick = () => {
    selected.done = !selected.done;
    selected.verdict = null;
    review();
  };
  $("focus").onclick = () => {
    if (inputs[selected.i].rev !== selected.rev) return;
    enlarge(selected.i);
    $("screens").scrollIntoView();
  };
  $("close").onclick = () => {
    selected = null;
    review();
  };
  $("wipe").onclick = () => {
    snapshot.getContext("2d").clearRect(0, 0, 480, 270);
    incident?.clear();
    events.length = 0;
    review();
  };
  function cutoff(key) {
    return Math.max(1, Math.min(100, Math.round(+$(key).value || 1)));
  }
  for (const k of ["people", "cars"])
    $(k).onchange = () => {
      $(k).value = cutoff(k);
      inputs.forEach(reset);
    };
  const snapshot = document.createElement("canvas");
  snapshot.width = 480;
  snapshot.height = 270;
  function processFrame(task, boxes, ms, completed, provider) {
    const {
      c,
      rev,
      segment,
      key,
      sec,
      captured,
      pressure,
      loop,
      policy,
      frame,
    } = task;
    const received = performance.now();
    if (
      !FrameClock.current(task) ||
      cameraUnavailable(c) ||
      expired(task, received)
    ) {
      cameraCheck?.discard();
      signal("discard", {
        channel: c.i + 1,
        reason:
          rev !== c.rev
            ? "reset"
            : expired(task, received)
              ? "expired"
              : "boundary",
      });
      status();
      return;
    }
    c.provider = provider;
    c.quality.add(sec, received - captured, ms);
    c.cost = Cadence.estimate(c.cost, received - captured);
    c.limited =
      pressure &&
      ((["fire", "ppe"].includes(key) && $("adaptive").checked) ||
        (key === "multi" && $("visual").checked));
    const pose = key === "multi" ? c.pose(boxes, sec) : null;
    c.readout.textContent = "";
    if (pose && $("gap").checked && head) {
      if (pose.sparse) {
        c.gap = c.expanded = null;
        visual.clear(c);
      }
      c.gap ??= gapTracks(head);
      c.gap(pose.people, sec);
      c.expanded ??= gapTracks(expanded);
      const copies = pose.people.map(({ id, points, state, x, y, r, d }) => ({
        x,
        y,
        r,
        d,
        id,
        points,
        state,
      }));
      c.expanded(copies, sec);
      if (pressure) visual.clear(c);
      else if ($("visual").checked) visual.offer(c, sec, copies, frame);
      c.readout.textContent =
        "TCN 16 / 48 · " +
        (pose.people
          .map(
            (b, i) =>
              "#" +
              b.id +
              " " +
              (b.tcn == null ? "—" : b.tcn.toFixed(2)) +
              " / " +
              (copies[i].tcn?.toFixed(2) ?? "—"),
          )
          .join("   ") || "—");
    }
    const motion = Cadence.classify(pose, $("gap").checked, !!head);
    c.stale = false;
    c.motionKind = motion.kind;
    c.reviewTime = sec;
    paintMotion(c);
    const spatial = ["fire", "ppe"].includes(key) && $("evidence").checked;
    const draw = pose ? [...pose.people, ...pose.lost] : boxes;
    if (pose) boxes = draw.filter((b) => ["fall", "lost"].includes(b.state));
    if (spatial) boxes = c.confirm(boxes, sec);
    let type = ["rf", "person"].includes(key)
      ? "people"
      : key === "vehicle"
        ? "vehicles"
        : key;
    const covers = pose ? ["multi", "lost"] : [type];
    if (!covers.every((k) => looked.has(k))) {
      covers.forEach((k) => looked.add(k));
      review();
    }
    const limit = ["rf", "person"].includes(key)
      ? cutoff("people")
      : key === "vehicle"
        ? cutoff("cars")
        : 1;
    const hit = boxes.length >= limit;
    if (
      pose &&
      pose.lost.length &&
      !pose.people.some((b) => b.state === "fall")
    )
      type = "lost";
    c.hit = hit ? c.hit + 1 : 0;
    c.miss = hit ? 0 : c.miss + 1;
    if (c.miss >= 2) c.latched = false;
    const now = performance.now();
    c.rate = c.at ? 1000 / (now - c.at) : 0;
    c.inputClock = { captured, wall: task.wall };
    c.at = now;
    c.count.textContent =
      (pose &&
      (pose.sparse || !draw.length || draw.some((b) => b.state === "hold")) &&
      !hit
        ? t("hold")
        : t(type)) +
      " " +
      boxes.length +
      " · " +
      ms +
      " ms" +
      (c.rate ? " · " + c.rate.toFixed(1) + " Hz" : "");
    c.badge.textContent =
      "● " + t("current") + " · " + c.provider + "　" + sec.toFixed(1) + "s";
    c.ctx.drawImage(frame, 0, 0);
    c.ctx.strokeStyle = hit ? "#ffc176" : "#5fffd9";
    c.ctx.lineWidth = 3;
    for (const b of draw) {
      const g = c.ctx;
      g.strokeStyle =
        b.state === "fall"
          ? "#ff6262"
          : b.state === "hold" || b.state === "lost"
            ? "#ffc176"
            : b.extra
              ? "#53bfff"
              : boxes.includes(b)
                ? "#ffc176"
                : "#5fffd9";
      g.setLineDash(b.state === "lost" ? [8, 6] : []);
      g.strokeRect(b.x, b.y, b.r - b.x, b.d - b.y);
      if (pose) {
        g.font = "bold 20px monospace";
        g.fillStyle = g.strokeStyle;
        g.fillText(
          "#" +
            b.id +
            (b.restored ? " ↻" : "") +
            " " +
            (b.state === "observe"
              ? ""
              : t(b.state === "fall" ? "multi" : b.state)),
          b.x,
          Math.max(22, b.y - 4),
        );
      }
      g.setLineDash([]);
    }
    c.history.push(boxes.length);
    if (c.history.length > 50) c.history.shift();
    c.trace.clearRect(0, 0, 400, 25);
    c.history.forEach((n, i) => {
      c.trace.fillStyle = n >= limit ? "#eb995a" : "#389f96";
      c.trace.fillRect(
        400 - (c.history.length - i) * 8,
        25,
        6,
        -Math.min(24, 2 + n * 3),
      );
    });
    // "shown" is the synchronous DOM/canvas update, not a compositor timestamp.
    const row = {
      channel: c.i + 1,
      policy,
      provider: c.provider,
      media: sec,
      captured,
      completed: completed - performance.timeOrigin,
      received,
      shown: performance.now(),
      compute: ms,
      loop,
      pressure,
      limited: c.limited,
      ...motion,
    };
    c.timing.add(row);
    if (slotPanel?.active && slotSet() && publicVideo(c))
      slotPanel.record(row, segment);
    if (workerTest && publicVideo(c)) {
      row.worker = task.worker;
      workerTest.record(row, segment, task.frameUS);
    }
    signal("sample", row);
    if (cameraCheck) {
      cameraCheck.result(row);
      return;
    }
    if (task.stamp !== null && publicVideo(c)) {
      const reading = { ...row, segment, frameUS: task.frameUS };
      if (frameClock.record(c.i, task.stamp, reading))
        signal("frameclock", reading);
    }
    if (pose) {
      for (const [k, v] of c.alerts) if (sec - v > 2) c.alerts.delete(k);
      boxes = boxes.filter((b) => !c.alerts.has(b.id + ":" + b.state));
      for (const b of boxes) c.alerts.set(b.id + ":" + b.state, sec);
    }
    const groups = pose
      ? ["lost", "fall"]
          .map((state) => boxes.filter((b) => b.state === state))
          .filter((g) => g.length)
      : hit && (spatial || c.hit >= 2) && !c.latched
        ? [boxes]
        : [];
    for (const group of groups) {
      if (pose) type = group[0].state === "lost" ? "lost" : "multi";
      c.latched = true;
      if (!$("metadata").checked) {
        const g = snapshot.getContext("2d");
        g.drawImage(frame, 0, 0, 480, 270);
        g.drawImage(c.ctx.canvas, 0, 0, 480, 270);
      }
      events.unshift({
        i: c.i,
        rev,
        source: clips.includes(c.key) || c.key === "file" ? c.key : "cam",
        time: new Date().toLocaleTimeString("en-GB"),
        sec,
        type,
        limit,
        model: key,
        n: group.length,
        image: $("metadata").checked
          ? null
          : snapshot.toDataURL("image/jpeg", 0.8),
        done: false,
      });
      if (incident && publicVideo(c))
        incident.record(events[0], task.frameUS, group, $("metadata").checked);
      if (events.length > 40) events.pop();
      review();
    }
  }
  function next() {
    if (!ai) return;
    for (const lane of lanes) offer(lane);
  }
  function offer(lane) {
    if (!ai || !lane.worker || lane.job) return;
    const { frame, ctx } = lane;
    // Keep only the latest available input. No frame queue during model loads.
    const now = performance.now(),
      policy = orderName();
    const slots = inputs.map((c) => {
      const v = c.v;
      const frames = decodedFrames(v);
      if (c.reader?.frame && expired(c.reader, now)) dropCameraFrame(c.reader);
      return {
        i: c.i,
        pose: c.model.value === "multi",
        cost: c.cost,
        last: c.last,
        rate: v.playbackRate || 1,
        frames,
        ready:
          (!workerTest || workerTest.assigned(c.i) === lane.number) &&
          !c.error &&
          c.key !== "off" &&
          !cameraUnavailable(c) &&
          v.readyState >= 2 &&
          !v.paused &&
          !v.seeking &&
          c.sample !== v.currentTime &&
          (c.reader
            ? !!c.reader.frame
            : frames
              ? frames !== c.frameCount
              : !cameraOutOfView(c)),
      };
    });
    const selected =
      policy === "reserve"
        ? turns.pick(slots)
        : lane.scheduler.pick(slots, policy, now);
    if (!selected) {
      if (!lane.retry)
        lane.retry = requestAnimationFrame(() => {
          lane.retry = null;
          offer(lane);
        });
      return;
    }
    const c = inputs[selected.i],
      v = c.v,
      key = c.model.value;
    const loading = !lane.loaded.has(key);
    lane.timeout = setTimeout(
      () => {
        if (lane.worker) fail(t("timeout"));
      },
      loading ? 120000 : 45000,
    );
    if (loading) {
      mode = "loading";
      detail = models[key];
      lane.job = { c, key };
      lane.worker.postMessage({ key, gpu: $("gpu").checked });
      return;
    }
    mode = "live";
    detail = "";
    if (v.currentTime < c.sample) {
      boundary(c);
      if (c.reader) {
        clearTimeout(lane.timeout);
        offer(lane);
        return;
      }
    }
    const captured = performance.now();
    c.last = captured;
    c.sample = v.currentTime;
    c.frameCount = slots[c.i].frames;
    const task = (lane.job = {
      frame,
      worker: lane.number,
      c,
      key,
      rev: c.rev,
      segment: c.segment,
      sec: c.sample,
      loop: c.loop,
      captured,
      wall: c.reader?.wall ?? Date.now(),
      policy,
      pressure: selected.pressure,
    });
    c.loop = false;
    const direct = c.reader?.frame;
    const width = direct?.displayWidth || v.videoWidth,
      height = direct?.displayHeight || v.videoHeight,
      s = Math.min(960 / width, 540 / height),
      w = width * s,
      h = height * s;
    ctx.fillStyle = "#0a101a";
    ctx.fillRect(0, 0, 960, 540);
    task.stamp = frameClock.token(timingLab && publicVideo(c));
    try {
      task.frameUS = FrameClock.capture(
        direct || v,
        (input) => ctx.drawImage(input, (960 - w) / 2, (540 - h) / 2, w, h),
        task.stamp !== null || !!workerTest || (!!incident && publicVideo(c)),
      );
    } catch (error) {
      fail(error.message);
      return;
    } finally {
      dropCameraFrame(c.reader);
    }
    createImageBitmap(frame)
      .then((bitmap) => {
        if (lane.job !== task) {
          bitmap.close();
          return;
        }
        lane.worker.postMessage(
          {
            key,
            step: $("adaptive").checked && !task.pressure ? c.step++ : null,
            frame: bitmap,
          },
          [bitmap],
        );
      })
      .catch((e) => {
        if (lane.job === task) fail(e.message);
      });
  }
  function halt() {
    ai = false;
    for (const lane of lanes) {
      clearTimeout(lane.timeout);
      cancelAnimationFrame(lane.retry);
      lane.job = null;
      lane.worker.terminate();
      lane.worker = null;
      lane.ctx.clearRect(0, 0, 960, 540);
    }
    lanes = [];
    workerTest?.clear();
    visual.stop();
    $("gpu").disabled = !!workerTest;
    $("start").disabled = false;
    inputs.forEach((c) => {
      stopCameraReader(c);
      c.v.pause();
      reset(c);
    });
    snapshot.getContext("2d").clearRect(0, 0, 480, 270);
  }
  function fail(s) {
    halt();
    mode = "failed";
    detail = s;
    signal("boundary", { channel: 0, reason: "worker" });
    inputs.forEach((c) => {
      if (c.v.srcObject || c.cameraPending || c.url) {
        disconnect(c);
        sources(c);
      }
    });
    review();
    status();
  }
  function createLane(number) {
    const frame = document.createElement("canvas");
    frame.width = 960;
    frame.height = 540;
    const lane = {
      frame,
      number,
      ctx: frame.getContext("2d"),
      loaded: new Set(),
      job: null,
      timeout: null,
      retry: null,
      scheduler: Cadence.scheduler(),
      worker: new Worker("dispatch-worker.js"),
    };
    lane.worker.onerror = (e) => {
      if (e.currentTarget === lane.worker) fail(e.message);
    };
    lane.worker.onmessage = ({ currentTarget, data }) => {
      if (currentTarget !== lane.worker || !lane.job) return;
      clearTimeout(lane.timeout);
      if (data.error) {
        fail(data.error);
        return;
      }
      if (data.ready) lane.loaded.add(lane.job.key);
      else
        processFrame(
          lane.job,
          data.boxes,
          data.ms,
          data.completed,
          data.provider,
        );
      lane.job = null;
      offer(lane);
    };
    return lane;
  }
  $("start").onclick = () => {
    if (ai) return;
    if (synthetic && !inputs[0].v.srcObject?.active) return;
    if (inputs.every((c) => c.key === "off"))
      inputs.forEach((c) => attach(c, order[c.i]));
    incident?.toMonitor();
    ai = true;
    signal("boundary", { channel: 0, reason: "start" });
    if ($("visual").checked) visual.start();
    mode = "live";
    detail = "";
    $("gpu").disabled = true;
    $("start").disabled = true;
    try {
      for (let i = 1; i <= (workerTest?.count || 1); i++)
        lanes.push(createLane(i));
    } catch (error) {
      fail(error.message);
      return;
    }
    inputs.forEach((c) => {
      if (c.key !== "off" && (c.v.src || c.v.srcObject)) {
        const r = c.rev;
        startCameraReader(c);
        c.v.play().catch(() => {
          if (r === c.rev) c.error = true;
        });
      }
    });
  };
  function stop() {
    if (ai) signal("boundary", { channel: 0, reason: "stop" });
    $("raw").checked = false;
    $("screens").classList.remove("raw");
    halt();
    inputs.forEach((c) => {
      disconnect(c);
      sources(c);
    });
    category = "";
    looked.clear();
    $("wipe").click();
    mode = "ready";
    detail = "";
    cameraCheck?.stop();
    status();
    enlarge(null);
  }
  $("raw").onchange = () =>
    $("screens").classList.toggle("raw", $("raw").checked);
  $("stop").onclick = stop;
  window.addEventListener("pagehide", stop);
  document.addEventListener("freeze", () => {
    if (!ai && !inputs.some((c) => c.v.srcObject || c.cameraPending || c.url))
      return;
    stop();
    mode = "suspended";
    status();
  });
  function status() {
    cameraCheck?.refresh(inputs[0], ai, mode);
    workerTest?.paint(ai);
    const state = t(mode) + (detail ? " " + detail : "");
    if ($("state").textContent !== state) $("state").textContent = state;
    let count = 0;
    for (const c of inputs) {
      const track = c.v.srcObject?.getVideoTracks()[0];
      if (c.v.srcObject && (!track || track.readyState === "ended"))
        inputError(c, "cameraLost");
      if (c.error || c.cameraPending || c.cameraMuted)
        c.badge.textContent = inputLabel(c, "waiting");
      else if (c.key === "off") c.badge.textContent = "OFF";
      else if (!ai) c.badge.textContent = t("ready");
      else if (!c.at || expired(c.inputClock, performance.now())) {
        if (c.at) {
          clearSequence(c);
          c.motionKind = "stale";
          c.stale = true;
        }
        c.readout.textContent = "";
        visual.clear(c);
        c.badge.textContent = inputLabel(c, "stale");
        c.ctx.clearRect(0, 0, 960, 540);
        c.count.textContent = "—";
      } else {
        count++;
        if (
          c.model.value === "multi" &&
          (c.v.paused || c.v.currentTime - c.reviewTime > Cadence.continuity)
        ) {
          c.motionKind = c.v.paused ? "paused" : "sparse";
          visual.clear(c);
        }
      }
      paintMotion(c);
    }
    healthView();
    $("state").dataset.on = ai && count > 0 ? "yes" : "no";
    if ($("speed").dataset.count !== String(count)) {
      $("speed").dataset.count = String(count);
      $("speed").innerHTML = count + " / 4<span>　·　ONNX Runtime Web</span>";
    }
    if (selected) $("focus").disabled = inputs[selected.i].rev !== selected.rev;
  }
  function language() {
    workerTest?.language();
    const all = decisions.map(([k, v]) => [k, t(v)]);
    options($("verdictFilter"), all, $("verdictFilter").value);
    $("verdictFilter").ariaLabel = t("verdict");
    options($("decision"), all.slice(1), $("decision").value);

    comparison();
    visual.paint();
    inputs.forEach((c) => visual.clear(c));
    document
      .querySelectorAll("[data-t]")
      .forEach((n) => (n.textContent = t(n.dataset.t)));
    options(
      $("filter"),
      [["", t("all")], ...inputs.map((c) => [String(c.i), ch(c.i)])],
      $("filter").value,
    );
    inputs.forEach(sources);
    syncTimingLink();
    $("presets").ariaLabel = t("presets");
    const preset = distanceLab
      ? "distance"
      : Object.hasOwn(roads, requested)
        ? "tipper"
        : Object.hasOwn(fires, requested)
          ? "windsor"
          : Object.hasOwn(industrial, requested)
            ? "warehouse"
            : poseKeys.includes(requested)
              ? "paired"
              : safety.includes(requested)
                ? "roof"
                : requested;
    for (const link of presets) {
      const u = new URL(link.href);
      u.searchParams.set("lang", document.documentElement.lang);
      link.href = u.href;
      if (u.searchParams.get("clip") === preset)
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    $("scenePicker").ariaLabel = t("presets");
    const choices = [
      ["", t("originalDesk")],
      ...Array.from(presets, (a) => [
        new URL(a.href).searchParams.get("clip"),
        a.textContent,
      ]),
    ];
    options(
      $("scenePicker"),
      choices,
      choices.some(([k]) => k === preset) ? preset : "",
    );
    for (const c of inputs) {
      const prefix = ch(c.i) + " · ";
      c.source.ariaLabel = prefix + t("source");
      c.model.ariaLabel = prefix + t("net");
      const file = c.el.querySelector(".file");
      file.ariaLabel = file.title = prefix + t("upload");
    }
    $("filter").ariaLabel = t("all");
    review();
    status();
    enlarge(zoom);
    $("baseline").innerHTML =
      "<table><tr><th>CH</th><th>YOLO11n · " +
      t("people") +
      "</th><th>YOLO11n · " +
      t("vehicles") +
      "</th><th>RF-DETR + ROI · " +
      t("people") +
      "</th></tr>" +
      initial
        .map(
          (k) =>
            "<tr><td>" +
            t(k) +
            "</td>" +
            [0, 1, 2]
              .map(
                (i) =>
                  "<td>" +
                  pilot.rows[k].filter((a) => a[i] >= 2).length +
                  " / 45</td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</table>";
    $("credits").innerHTML =
      clips
        .map(
          (k) =>
            '<a href="' +
            meta[k].source +
            '">' +
            t(k) +
            " · " +
            meta[k].by +
            " · " +
            meta[k].license +
            " ↗</a>",
        )
        .join(" ") + '<a href="outputs/dispatch.json">JSON</a>';
  }
  if (!synthetic && (timingLab || query.get("compare") === "tcn"))
    $("gap").click();
  if (!synthetic && !workerTest && query.get("compare") === "live")
    $("visual").click();
  if (workerTest) workerTest.lock();
  syncOptions();
  showSettings(!timingLab && !!advanced.querySelector("input:checked"));
  language();
  $("start").disabled = false;
  window.monitorReview?.ready?.();
  incident?.ready();
  window.addEventListener("visionlanguage", language);
  if (synthetic) {
    const c = inputs[0];
    c.model.value = "person";
    $("metadata").checked = $("normal").checked = true;
    $("gpu").checked = false;
    $("start").disabled = true;
    const module = await import("./camera-check.js");
    cameraCheck = await module.install({
      root: $("cameraCheck"),
      video: c.v,
      connect: () => attach(c, "signal"),
      disconnect: () => attach(c, "off"),
      mute: (value) => setCameraMuted(c, value),
      sync: status,
    });
    await cameraCheck.begin();
  } else if (!workerTest && !slotPanel?.active) {
    cameras();
    navigator.mediaDevices?.addEventListener("devicechange", cameras);
  }
  setInterval(() => {
    status();
    next();
  }, 300);
})().catch((e) => (document.getElementById("state").textContent = e.message));
