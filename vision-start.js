// A saved comparison keeps its clip, frame and slider. Only a fresh visit
// starts here. All demo destinations come from the same list as Explore.
(() => {
  "use strict";
  const root = document.documentElement;
  if (!root.hasAttribute("data-vision-start")) return;
  const $ = id => document.getElementById(id);
  const tasks = new Map(window.demoTasks.map(row => [row.key, row]));
  const tours = [
    {
      id: "motion",
      title: ["3D motion", "사람과 손동작 3D", "人と手の動き・3D"],
      icon: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10",
      keys: ["boardReturn", "handTransfer", "bodyStage", "handStage"],
      category: ["First-person video & 3D", "1인칭 영상과 3D 동작", "一人称映像と3Dの動き"],
      action: ["Lower the board", "도마 내려놓기", "まな板を下ろす"],
      poster: "previews/board-preview.jpg", movie: "previews/board-preview.mp4",
      story: [
        "Rotate the scene and pause as the board reaches the worktop. Check the position of each hand against the original video.",
        "도마가 작업대에 닿을 때 멈춰 보세요. 3D 화면을 돌려 두 손의 위치를 원본 영상과 비교할 수 있습니다.",
        "まな板が作業台に着くところで一時停止。3Dの視点を変えて、両手の位置を元の映像と見比べてみましょう。",
      ],
    },
    {
      id: "coverage",
      title: ["Camera blind spots", "카메라 사각지대", "カメラの死角"],
      icon: "M3 5h13v14H3zM16 10l5-3v10l-5-3zM7 12h5M9.5 9v6",
      keys: ["fieldCoverage", "tallinnRobot", "streetSurround", "streetStyles", "warehouseFlight", "dronePlaza", "droneLenses", "busShelter", "canopySight", "sionMast", "dronePair", "rampGap", "streetDepth", "lobbyCrossing", "indoorSight", "streetRobot", "ringTracks", "lotFlight"],
      category: ["Two recordings & a 3D map", "동시 촬영 영상 두 편과 3D 지도", "2つの実写映像と3D地図"],
      action: ["Compare views", "두 시야 비교하기", "視野を比べる"],
      poster: "previews/field-corner.jpg", movie: "previews/field-corner.mp4",
      story: [
        "A wall blocks the robot’s view. Pause as a foot appears, then check the fixed camera at the same time. Move the camera in 3D to test a different angle.",
        "벽 뒤에서 발이 보일 때 멈춰 보세요. 고정 카메라에는 언제부터 사람이 보였을까요? 3D에서 카메라를 옮겨 사각지대가 어떻게 달라지는지도 확인할 수 있습니다.",
        "壁の奥から足が見えたら一時停止。固定カメラにはいつから映っていたでしょうか。3Dでカメラを移動して死角の変化も確認できます。",
      ],
    },
    {
      id: "robot",
      title: ["Robots & logistics", "로봇·물류", "ロボット・物流"],
      icon: "M3 21h10v-3H3zM6 18V9l7-5 3 4-6 4v6M15 7l4 4m-5 5 3-5h4l1 5M7 10h.1",
      keys: ["industry", "retry", "handling", "handoff"],
      category: ["Robot vision & depth", "로봇 카메라와 깊이 데이터", "ロボットの映像と深度データ"],
      action: ["Inspect the pick", "케이블 집기 분석", "つかむ瞬間を見る"],
      poster: "previews/cable-preview.jpg", movie: "previews/cable-preview.mp4",
      story: [
        "The gripper closed twice. Compare both attempts in the camera views and 3D depth data to see which one lifted the cable.",
        "로봇이 두 번 시도했습니다. 어느 쪽에서 케이블이 들렸는지 카메라 영상과 3D 깊이 데이터로 확인하세요.",
        "2回の試行のうち、ケーブルが持ち上がったのはどちらでしょう。カメラ映像と3Dの深度データで確かめます。",
      ],
    },
    {
      id: "compare",
      title: ["Model comparison", "영상·모델 비교", "映像とモデルの比較"],
      icon: "M3 5h18v14H3zM12 3v18M6 10h3v5H6zM15 8h3v7h-3z",
      keys: ["compare", "signs", "watch", "truck"],
      category: ["Detection · YOLO11 / YOLO26", "사람 검출 · YOLO11 / YOLO26", "人物検出 · YOLO11 / YOLO26"],
      question: ["Did both models see the same workers?", "두 모델은 같은 작업자를 찾았을까요?", "2つのモデルは同じ作業員を見つけた？"],
      action: ["Compare two models", "한 장면, 두 모델", "2モデルを比較"],
      poster: "previews/model-preview.jpg",
      story: [
        "Slide the divider across the job site. Jump to the next frame where the counts differ and inspect the boxes.",
        "공사장 영상의 경계선을 좌우로 밀어 보세요. 두 모델이 찾은 사람 수가 다른 장면으로 바로 이동할 수 있습니다.",
        "工事現場の映像で境界線を左右に動かします。検出した人数に差が出た場面へ移動して枠を見比べましょう。",
      ],
    },
    {
      id: "channels",
      title: ["Monitoring", "관제·사건 검토", "監視と事象の確認"],
      icon: "M3 4h18v14H3zM12 4v14M3 11h18M8 21h8",
      keys: ["desk", "field", "monitor", "cameras"],
      category: ["Incident review · 4 channels", "사건 재생 · 4채널", "事象の再生 · 4チャンネル"],
      question: ["What happened just before the alert?", "알림 직전, 무슨 일이 있었을까요?", "通知の直前に何が起きた？"],
      action: ["Review four channels", "4채널 관제 보기", "4画面で確認"],
      poster: "previews/channels-preview.jpg",
      story: [
        "Pick an event and step back through the evidence. Each of the four recordings has its own timeline.",
        "네 영상 중 하나를 골라 알림 전후를 살펴보세요. 영상마다 촬영 시각이 달라 각 사건을 기준으로 재생합니다.",
        "4つの映像から1つを選んで通知の前後を確認します。撮影時刻が異なるため、それぞれの発生時点に合わせて再生します。",
      ],
    },
    {
      id: "safety",
      title: ["Site safety", "현장 안전·화재", "現場の安全・火災"],
      icon: "M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5zM9 12l2 2 4-5",
      keys: ["hat", "pose", "flame", "helmet"],
      category: ["Worksite · Full frame & crop", "작업 현장 · 원본과 확대 화면", "作業現場 · 全体と拡大"],
      question: ["Is the hard hat visible up close?", "확대하면 안전모가 보일까요?", "拡大すればヘルメットが見える？"],
      action: ["Inspect a worker", "안전모 확대 비교", "ヘルメットを拡大"],
      poster: "previews/helmet-preview.jpg",
      story: [
        "Select a worker on the bridge. Compare the full frame with a close-up and see when there is too little detail to decide.",
        "다리 위의 작업자를 선택하세요. 전체 화면과 확대 화면을 비교하면 어떤 경우에 판단을 보류해야 하는지 알 수 있습니다.",
        "橋の上の作業員を選び、全体と拡大画像を比較します。どんなときに判断を保留すべきか確かめましょう。",
      ],
    },
  ];
  // Each card opens the depicted task, including its initial clip or chapter.
  const cards = {
    busShelter: ["previews/field-depot.jpg", ["Bus stop", "버스 정류장", "バス停"], ["Three recordings", "세 방향의 실제 영상", "3方向の実写"]],
    sionMast: ["previews/field-sion.jpg", ["Sion rooftop", "시옹 옥상", "シオンの屋上"], ["PTZ and 3D survey", "회전형 카메라와 실측 지형", "PTZと測量データ"]],
    streetSurround: ["previews/field-drive.jpg", ["Eight cameras", "카메라 8대", "カメラ8台"], ["Around the car", "차량 주변 3D", "車両周辺の3D表示"]],
    streetStyles: ["previews/field-styles-drive.jpg", ["Street in motion", "자유 시점", "自由視点"], ["Nine renderings", "9가지 화풍 비교", "9つの画風を比較"]],
    warehouseFlight: ["previews/field-warehouse.jpg", ["Warehouse", "물류창고", "物流倉庫"], ["Indoor flight", "실내 비행", "屋内飛行"]],
    droneLenses: ["previews/field-lenses.jpg", ["Drone lenses", "드론 카메라", "ドローン"], ["Wide, zoom, thermal", "광각·줌·열화상", "広角・ズーム・熱画像"]],
    dronePlaza: ["previews/field-plaza.jpg", ["Dortmund", "도르트문트", "ドルトムント"], ["Moving drone", "이동 중인 드론", "飛行中のドローン"]],
    tallinnRobot: ["previews/field-tallinn.jpg", ["Tallinn", "탈린", "タリン"], ["Delivery robot", "배송 로봇", "配送ロボット"]],
    canopySight: ["previews/field-songdo.jpg", ["Songdo junction", "송도 교차로", "松島交差点"], ["View under the trees", "가로수 아래 시야", "街路樹の下の視野"]],
    dronePair: ["previews/field-flight.jpg", ["Indoor drones", "실내 드론", "屋内ドローン"], ["Four cameras", "카메라 네 대 비교", "4台のカメラを比較"]],
    lobbyCrossing: ["previews/field-atrium.jpg", ["Atrium crossing", "로비 횡단", "ロビー横断"], ["Delay departure", "로봇 출발 시각 비교", "出発時刻を比較"]],
    streetDepth: ["previews/field-market.jpg", ["Lausanne market", "로잔 거리", "ローザンヌの市場"], ["Measure depth", "영상에서 거리 측정", "奥行きを測る"]],
    ringTracks: ["previews/field-frick.jpg", ["Frick roundabout", "프리크 회전교차로", "環状交差点"], ["Track a bus", "버스가 지나간 경로", "バスの走行経路"]],
    lotFlight: ["previews/field-parking.jpg", ["Parking lot", "주차장 상공", "駐車場の上空"], ["Compare views", "두 시야 비교", "視野を比較"]],
    rampGap: ["previews/field-chicago.jpg", ["Chicago overpass", "시카고 고가도로", "シカゴの高架"], ["Follow the car", "차량이 가려지는 순간", "車が隠れる瞬間"]],
    indoorSight: ["previews/field-campus.jpg", ["Campus corridor", "대학 건물 복도", "大学の廊下"], ["Move a PTZ camera", "회전 카메라 배치", "PTZカメラを配置"]],
    streetRobot: ["previews/field-tokyo.jpg", ["Shibuya crossing", "시부야 횡단보도", "渋谷交差点"], ["Add a simulated robot", "가상 로봇 동선", "仮想ロボットの経路"]],
    handTransfer: ["previews/pieces-preview.jpg", ["Move the carrot pieces", "당근 조각 옮기기", "にんじんを移す"], ["Check three landings", "세 번의 동작과 안착 시점", "3回の着地を確認"]],
    bodyStage: ["previews/crossing-preview.jpg", ["Two people crossing", "두 사람 교차 추적", "すれ違う2人を追跡"], ["Follow a track through overlap", "가려진 뒤에도 같은 번호일까요?", "重なった後の番号を比較"]],
    handStage: ["previews/fingers-preview.jpg", ["Hidden fingers", "손가락 관절 비교", "指の関節を比較"], ["Compare both camera views", "두 렌즈로 가려진 손 찾기", "2つのレンズで手を探す"]],
    retry: ["industry/usb-pair.jpg", ["Two USB pickups", "USB 집기 비교", "USBのつかみ直し"], ["Compare wrist and depth views", "손목 영상과 깊이 비교", "手元の映像と奥行きを比較"]],
    signs: ["previews/signs-preview.jpg", ["Street displays", "옥외광고판", "屋外広告"], ["Track the outer frame", "광고판 테두리 추적", "外枠を追跡"]],
    handoff: ["previews/handoff-preview.jpg", ["Cable handoff", "케이블 넘겨주기", "ケーブルの受け渡し"], ["Check the receiving arm", "받는 쪽에서 놓친 순간", "受け取る側の映像を確認"]],
    handling: ["previews/part-preview.jpg", ["Dropped part", "떨어진 부품 다시 잡기", "部品のつかみ直し"], ["Review the retry", "두 카메라로 본 재시도", "再試行を2つの視点から"]],
    warehouse: ["warehouse/c16.jpg", ["Synthetic warehouse", "가상 창고 비교", "合成倉庫で比較"], ["Compare 16 viewpoints", "16개 시점의 검출 결과", "16視点の検出結果"]],
    watch: ["watch/G424.jpg", ["Missed detections", "놓친 사람 찾기", "見逃した人を探す"], ["Four field recordings", "현장 영상 네 편 비교", "現場の映像4本で比較"]],
    truck: ["tipper.jpg", ["One truck, two boxes", "같은 트럭, 다른 검출 영역", "同じトラック、違う枠"], ["Change the overlap threshold", "겹침 기준 바꾸기", "重なりの基準を変更"]],
    zoom: ["zoom-preview.jpg", ["Warehouse close-up", "창고 확대 분석", "倉庫を拡大"], ["Run AI on one region", "한 구역만 골라 AI 실행", "1区画を選んでAIを実行"]],
    field: ["hall.jpg", ["Pedestrian paths", "보행자 동선 추적", "歩行者の軌跡"], ["Inspect crossing paths", "경로가 겹치는 순간", "軌跡が交わる瞬間"]],
    monitor: ["focus/bridge-thumb.jpg", ["Four live channels", "4채널 실시간 분석", "4画面でライブ解析"], ["Check each detection", "검출 당시의 화면 확인", "検出時の映像を確認"]],
    cameras: ["previews/parking-preview.jpg", ["Two parking views", "주차장 카메라 두 대", "駐車場の2台のカメラ"], ["Align their clocks", "두 영상의 시각 맞추기", "時刻のずれを調整"]],
    pose: ["backward.jpg", ["Fall replay", "낙상 경보 비교", "転倒通知の比較"], ["Staged fall · Alert timing", "재연 영상으로 본 알림 시점", "再現映像で通知時刻を比較"]],
    flame: ["windsor.jpg", ["Vehicle fire", "차량 화재", "車両火災"], ["Compare smoke scores", "연기 감지 기준 바꾸기", "煙の検出基準を変更"]],
    helmet: ["focus/road-thumb.jpg", ["Road crew", "도로 작업자 확대", "道路作業員を拡大"], ["Run the helmet model", "직접 안전모 검출하기", "ヘルメットを検出"]],
  };
  const icons = {
    open: "M4 12h16m-6-6 6 6-6 6",
    video: "M3 5h13v14H3zM16 10l5-3v10l-5-3z",
    play: "M7 4v16l13-8z", pause: "M7 5h3v14H7zM15 5h3v14h-3z",
  };
  function icon(path) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg"), line = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    line.setAttribute("d", path);
    svg.append(line);
    return svg;
  }
  const text = alternatives => alternatives[["en", "ko", "ja"].indexOf(root.lang)] || alternatives[0];
  const tr = (...choices) => text(choices);
  const route = path => {
    const u = new URL(path, document.baseURI);
    u.searchParams.set("lang", root.lang);
    if (path.startsWith("motion-stage/") || path.startsWith("street/") || path.startsWith("field-view/"))
      u.searchParams.set("theme", root.classList.contains("day") ? "light" : "dark");
    return path.split(/[?#]/)[0] + u.search + u.hash;
  };
  const current = () => tours.find(tour => tour.id === new URL(location.href).searchParams.get("area")) || tours[0];
  let selected = current();
  const tabs = tours.map(tour => {
    const b = document.createElement("button");
    b.type = "button";
    b.id = "vs-" + tour.id;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", "vsPanel");
    b.onclick = () => choose(tour);
    b.onkeydown = event => {
      const i = tours.indexOf(tour), n = tours.length;
      const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[event.key];
      if (Number.isInteger(next)) {
        event.preventDefault();
        tabs[next].focus({ preventScroll: true });
        choose(tours[next]);
      }
    };
    $("vsAreas").append(b);
    return b;
  });
  const player = $("vsPlayer"), control = $("vsPlay"), preview = $("vsPreview");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let movie, automatic = !reduce.matches && !navigator.connection?.saveData;
  let visible = false;
  function state() {
    if (!movie) return;
    const start = movie.paused || movie.ended;
    control.replaceChildren(icon(start ? icons.play : icons.pause));
    const title = start ? tr("Play preview", "미리보기 재생", "プレビューを再生") :
      tr("Pause preview", "미리보기 일시 정지", "プレビューを一時停止");
    control.setAttribute("aria-label", title);
    control.title = title;
  }
  function progress() {
    if (!movie || !Number.isFinite(movie.duration)) return;
    player.querySelector("i").style.transform = "scaleX(" + movie.currentTime / movie.duration + ")";
    const clock = n => "0:" + String(Math.floor(n)).padStart(2, "0");
    $("vsTime").textContent = clock(movie.currentTime) + " / " + clock(movie.duration);
  }
  function playback() {
    if (!movie) return;
    if (visible && !document.hidden && automatic) movie.play().catch(state);
    else movie.pause();
  }
  function mount() {
    if (movie) {
      movie.pause();
      movie.removeAttribute("src");
      movie.load();
      movie.remove();
      movie = null;
    }
    $("vsPoster").src = "media/" + selected.poster;
    player.hidden = !selected.movie;
    if (!selected.movie) return;
    $("vsTime").textContent = "";
    player.querySelector("i").style.transform = "scaleX(0)";
    movie = document.createElement("video");
    movie.playsInline = movie.muted = movie.defaultMuted = movie.loop = true;
    movie.preload = automatic ? "metadata" : "none";
    movie.src = "media/" + selected.movie;
    movie.onplaying = event => {
      if (movie !== event.currentTarget) return;
      movie.classList.add("vs-ready");
      state();
    };
    movie.onpause = state;
    movie.onseeked = progress;
    movie.ontimeupdate = movie.onloadedmetadata = progress;
    movie.onerror = event => {
      if (movie !== event.currentTarget) return;
      player.hidden = true;
      movie.remove();
      movie = null;
    };
    preview.before(movie);
    state();
    playback();
  }
  control.onclick = () => {
    if (!movie) return;
    automatic = movie.paused;
    if (automatic) movie.play().catch(state);
    else movie.pause();
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .2;
    playback();
  }, {threshold: [0, .2]}).observe(preview);
  document.addEventListener("visibilitychange", playback);
  reduce.addEventListener("change", () => {
    if (reduce.matches) {
      automatic = false;
      playback();
    }
  });
  function links() {
    const path = tasks.get(selected.keys[0]).to;
    $("vsOpen").href = preview.href = route(path);
    $("vsAll").href = route("explore.html?topic=" + selected.id);
    $("vsOwn").href = route("explore.html?topic=own");
    $("vsStreet").href = route("street/");
    $("vsSurvey").href = route("explore.html?topic=all");
    $("vsStudy").href = route("./?view=compare#researchNow");
    for (const a of $("vsCards").children) a.href = route(tasks.get(a.dataset.key).to);
  }
  function render() {
    document.title = "Aetherion Edge Vision · " + tr("3D motion, robotics and video analysis", "3D 동작, 로봇과 현장 영상 분석", "3D動作・ロボット・映像解析");
    $("visionTitle").textContent = tr("Explore the demos", "어떤 장면을 살펴볼까요?", "どの場面を見ますか？");
    $("vsOwn").replaceChildren(icon(icons.video), tr("My video", "내 영상 분석", "自分の映像"));
    $("vsAreas").setAttribute("aria-label", tr("Topics", "주제 선택", "テーマを選択"));
    tabs.forEach((b, i) => {
      const active = tours[i] === selected;
      b.tabIndex = active ? 0 : -1;
      b.setAttribute("aria-selected", String(active));
      const small = document.createElement("span"), full = document.createElement("span");
      small.className = "vs-short";
      full.className = "vs-long";
      full.textContent = text(tours[i].title);
      small.textContent = text([
        ["3D motion", "3D 동작", "3D動作"],
        ["Blind spots", "사각지대", "死角"],
        ["Robots", "로봇·물류", "ロボット"],
        ["Models", "모델 비교", "モデル比較"],
        ["Monitoring", "관제·사건", "監視・記録"],
        ["Safety", "현장 안전", "現場の安全"],
      ][i]);
      b.replaceChildren(icon(tours[i].icon), full, small);
      if (active) $("vsPanel").setAttribute("aria-labelledby", b.id);
    });
    const lead = tasks.get(selected.keys[0]);
    $("visionStart").querySelector(".vs-kind").textContent = text(selected.category);
    $("vsQuestion").textContent = selected.question ? text(selected.question) : text(lead.text)[0];
    $("vsStory").textContent = text(selected.story);
    $("vsOpen").replaceChildren(text(selected.action), icon(icons.open));
    $("vsRelated").textContent = tr("Related demos", "이어서 볼 데모", "関連デモ");
    $("vsAll").replaceChildren(tr("View topic", "주제 전체 보기", "テーマ一覧"), icon(icons.open));
    $("vsCards").replaceChildren(...selected.keys.slice(1).map(key => {
      const [file, heading, detail] = cards[key];
      const link = document.createElement("a");
      link.dataset.key = key;
      const image = document.createElement("img");
      image.alt = "";
      image.src = "media/" + file;
      const info = document.createElement("span"), title = document.createElement("strong");
      title.textContent = text(heading);
      const line = document.createElement("small");
      line.textContent = text(detail);
      info.append(title, line);
      link.append(image, info, icon(icons.open));
      return link;
    }));
    $("vsStreet").textContent = tr("Around the car in 3D", "차량 주변 3D", "車の周囲を3Dで見る");
    $("vsSurvey").textContent = tr("Browse all demos", "전체 데모 보기", "すべてのデモ");
    $("vsStudy").textContent = tr("Studies & measurements", "실험 결과와 측정 자료", "実験結果と測定データ");
    $("vsSources").textContent = tr("Preview credits ↗", "미리보기 출처 ↗", "プレビューの出典 ↗");
    links();
    state();
  }
  function choose(tour) {
    if (selected === tour) return;
    selected = tour;
    const url = new URL(location.href);
    url.searchParams.set("area", selected.id);
    dispatchEvent(new CustomEvent("visiontopic", {detail: selected.id}));
    history.replaceState(history.state, "", url);
    render();
    mount();
  }
  render();
  $("visionStart").hidden = false;
  mount();
  new MutationObserver(links).observe(root, { attributes: true, attributeFilter: ["class"] });
  addEventListener("visionlanguage", render);
})();
