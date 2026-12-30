// All labels, including failure states, use the shared navigation locale.
(() => {
  "use strict";
  const copy = {
    thresholds: ["Score cutoff", "점수 기준", "スコアしきい値"],
    standard: ["Default", "기본", "初期値"],
    singleChange: [
      "Only one location changed",
      "차이가 난 곳은 한 곳입니다",
      "変化したのはこの1か所だけです",
    ],
    matched: ["Matched", "일치", "一致"],
    below: ["Below cutoff", "기준 미달", "しきい値未満"],
    partial: ["Low overlap", "겹침 부족", "重なり不足"],
    taken: ["No one-to-one match", "다른 상자와 경합", "別の枠と競合"],
    metrics: [
      "Score {0} · IoU {1}",
      "점수 {0} · IoU {1}",
      "スコア {0} · IoU {1}",
    ],
    noCandidate: [
      "No overlapping candidate",
      "겹치는 후보 없음",
      "重なる候補なし",
    ],
    outputFloor: [
      "YOLO26s drops scores ≤ 0.25 in its graph.",
      "YOLO26s 파일은 점수 0.25 이하인 후보를 제거합니다.",
      "YOLO26sはモデル内部で0.25以下の候補を取り除きます。",
    ],
    byFrame: [
      "Compare four models at this instant",
      "이 순간의 네 모델 비교",
      "この瞬間の4モデルを比較",
    ],
    tableCaption: [
      "Saved outputs for both frames. A and B count matched references. The last column shows the selected location. Changing the cutoff reuses these scores.",
      "두 화면의 사전 계산 결과입니다. A와 B는 각각 일치한 상자 수입니다. 마지막 열은 선택한 위치의 결과입니다. 점수 기준을 바꾸면 같은 후보로 다시 계산합니다.",
      "2枚の計算済み結果です。AとBは各画像で一致した枠数、最後の列は選択した位置の結果です。しきい値を変えると保存済みの候補を再集計します。",
    ],
    spot: ["Selected", "선택 위치", "選択中の枠"],
    candidateNote: [
      "For an unmatched reference, we show the saved candidate with the largest overlap. Only candidates scoring 0.15 or more are available. A match needs IoU ≥ 0.50 and a unique assignment.",
      "일치한 상자가 없으면 가장 많이 겹치는 후보를 표시합니다. 0.15점 이상인 후보만 남겼습니다. 일치하려면 IoU가 0.50 이상이고 상자가 일대일로 연결되어야 합니다.",
      "一致しない場合は、最も重なる候補を表示します。対象はスコア0.15以上の候補です。一致にはIoU 0.50以上で1対1に対応することが必要です。",
    ],

    lab: ["Synthetic warehouse", "합성 창고 실험", "合成映像で見る倉庫"],
    warning: [
      "Research only. Never use for safety decisions.",
      "연구용입니다. 실제 안전 판정에 쓰지 마세요.",
      "研究用です。安全の判断には使用しないでください。",
    ],
    title: [
      "Same count, same boxes?",
      "개수가 같으면 위치도 같을까요?",
      "検出数が同じなら、位置も同じ？",
    ],
    equal: [
      "{0} boxes in each. How many line up?",
      "두 화면에 표시된 {0}곳, 위치도 같을까요?",
      "どちらも{0}件。場所も同じ？",
    ],
    normal: [
      "One warehouse, two renders",
      "같은 창고, 달라진 화면",
      "同じ倉庫を二つの映像で比べる",
    ],
    results: ["All 16 views ↓", "카메라 16대 결과 ↓", "全16視点の結果 ↓"],
    methods: ["Methods ↗", "실험 방법 ↗", "実験手順 ↗"],
    copy: ["Copy link", "링크 복사", "リンクをコピー"],
    copied: ["Copied", "복사 완료", "コピーしました"],
    address: [
      "Copy the address from your browser.",
      "브라우저 주소창에서 복사하세요.",
      "ブラウザのアドレスバーからコピーしてください。",
    ],
    cameras: [
      "Choose a synthetic camera",
      "합성 카메라 선택",
      "合成映像の視点を選択",
    ],
    red: ["Red glow", "붉은 조명", "赤い光"],
    blue: ["Blue cast", "푸른 조명", "青い光"],
    aisle: ["Aisle", "창고 통로", "棚の間"],
    detector: ["Detector", "모델", "モデル"],
    saved: ["Precomputed", "사전 계산", "計算済み"],
    local: ["In this browser", "이 브라우저에서 추론", "この端末で推論"],
    synthetic: ["Synthetic", "합성 영상", "合成映像"],
    a: ["Base render", "기본 장면", "元の映像"],
    b: ["Re-render", "변환 장면", "変換後"],
    wipe: [
      "Divide the image between the base and re-rendered views",
      "기본 장면과 변환 장면의 경계 이동",
      "元の映像と変換後の境界を移動",
    ],
    anchor: ["Select a measured frame", "측정 시점", "測定フレームを選択"],
    layers: ["Overlay", "표시할 상자", "枠の表示"],
    boxes: ["Detections", "검출", "検出"],
    changes: ["Changes", "바뀐 곳", "変化"],
    references: ["Reference", "기준 영역", "正解枠"],
    clear: ["Image", "영상만", "映像のみ"],
    play: ["Play 8 s", "8초 재생", "8秒再生"],
    playing: ["Back to frame", "정지 화면으로", "静止画へ戻る"],
    tip: [
      "Drag the divider or pick a location. The dashed box marks the reference. Solid boxes are predictions.",
      "가운데 선을 움직이거나 사람을 눌러 보세요. 점선은 사람이 표시한 위치, 실선은 AI가 찾은 위치입니다.",
      "境界線を動かすか、人物を選んでください。破線は正解枠、実線はモデルの検出枠です。",
    ],
    tipClean: [
      "Move the divider to inspect the two renders without overlays.",
      "가운데 선을 움직여 두 장면을 비교해 보세요.",
      "境界線を動かして、枠のない映像を見比べられます。",
    ],
    orient: [
      "Synchronized excerpt for context. Detections return when you go back to a measured frame.",
      "재생 중에는 두 영상을 맞춰서 보여줍니다. 측정 시점으로 돌아가면 검출 결과가 다시 표시됩니다.",
      "再生中は二つの映像を同期して表示します。測定フレームに戻ると検出結果が再び表示されます。",
    ],
    inspect: ["Same spot", "같은 위치 확대", "同じ位置を拡大"],
    prev: ["Previous reference", "이전 기준 영역", "前の正解枠"],
    next: ["Next reference", "다음 기준 영역", "次の正解枠"],
    pick: [
      "Choose a box in this frame",
      "현재 화면의 상자 선택",
      "このフレームの枠を選択",
    ],
    nextChange: ["Next change  →", "다음 차이 보기  →", "次の変化を見る  →"],
    noChange: [
      "No matches changed",
      "일치 위치가 같습니다",
      "一致した位置は同じです",
    ],
    bounding: [
      "{0} × {1} px visible",
      "보이는 부분 {0} × {1} px",
      "見えている範囲 {0} × {1} px",
    ],
    state0: ["Both", "양쪽 일치", "両方で一致"],
    state1: ["A only", "A만 일치", "Aのみ一致"],
    state2: ["B only", "B만 일치", "Bのみ一致"],
    state3: ["Neither", "양쪽 불일치", "両方とも不一致"],
    noHit: ["No match", "일치 없음", "一致なし"],
    hit: ["Match · {0}", "일치 · {0}", "一致 · {0}"],
    agreement: [
      "{0} of {1} references match in both. A has {2} matches and B has {3}.",
      "기준 영역 {1}개 중 양쪽에서 일치한 곳은 {0}개입니다. A는 {2}개, B는 {3}개가 일치합니다.",
      "正解枠{1}個のうち、両方で一致したのは{0}個。Aでは{2}個、Bでは{3}個が一致しました。",
    ],
    tied: [
      "Each render has {0} predictions. They match {1} of the same {2} reference boxes.",
      "두 화면 모두 {0}개를 검출했습니다. 기준 영역 {2}개 중 양쪽에서 일치한 곳은 {1}개입니다.",
      "検出はどちらも{0}件。正解枠{2}個のうち、両方で一致したのは{1}個です。",
    ],
    browser: [
      "Try these two frames in your browser",
      "두 장면을 내 브라우저에서 분석",
      "この端末で2枚を解析",
    ],
    run: ["Run both frames", "두 장면 추론", "2枚を推論"],
    reset: ["Show saved results", "사전 계산으로", "計算済みに戻す"],
    cancel: ["Cancel", "중지", "中止"],
    engine: ["Inference backend", "추론 방식", "推論方式"],
    gpu: ["Prefer WebGPU", "WebGPU 우선", "WebGPU 優先"],
    load: [
      "Downloads {0} MB of weights plus the runtime on first use. Pixels stay on this device.",
      "처음 실행하면 가중치 {0}MB와 실행 파일을 받습니다. 영상은 기기 밖으로 보내지 않습니다.",
      "初回に重み（{0} MB）と実行環境を取得します。映像は端末の外に送信しません。",
    ],
    loopback: [
      "Uses verified local weights and runtime. No upload.",
      "검증된 로컬 가중치와 실행 파일을 사용합니다. 영상을 업로드하지 않습니다.",
      "確認済みの重みと実行環境を端末から読み込みます。映像は送信しません。",
    ],
    rt: [
      "RT-DETRv4-S needs a local export. See Methods, or pick a YOLO model to run here.",
      "RT-DETRv4-S 실행에는 직접 변환한 가중치가 필요합니다. 실험 방법을 참고하거나 여기서 YOLO 모델을 선택하세요.",
      "RT-DETRv4-Sの実行にはご自身で変換した重みが必要です。実験手順を参照するか、ここでYOLOを選んでください。",
    ],
    loading: [
      "Checking both images…",
      "두 화면을 확인하고 있습니다…",
      "2枚の画像を確認しています…",
    ],
    unavailable: [
      "Could not verify this pair. Check your connection or try another view.",
      "두 화면을 확인할 수 없습니다. 연결 상태를 확인하거나 다른 시점을 선택하세요.",
      "画像を確認できませんでした。接続状況を確認するか、別の視点をお試しください。",
    ],
    reload: ["Reload", "다시 불러오기", "再読み込み"],
    filmError: [
      "This clip could not play. You can still compare the original frames.",
      "영상을 재생할 수 없습니다. 정지 화면은 계속 비교할 수 있습니다.",
      "動画を再生できませんでした。静止画の比較は引き続き使えます。",
    ],
    runtime: [
      "Loading ONNX Runtime…",
      "ONNX Runtime을 불러오는 중…",
      "ONNX Runtimeを読み込んでいます…",
    ],
    weights: [
      "Checking model weights…",
      "모델 가중치 확인 중…",
      "モデルの重みを確認しています…",
    ],
    verify: [
      "Checking input pixels…",
      "입력 픽셀 확인 중…",
      "入力画素を確認しています…",
    ],
    session: [
      "Starting the model…",
      "모델을 준비하는 중…",
      "モデルを準備しています…",
    ],
    inference: [
      "Running A and B…",
      "A와 B를 분석하는 중…",
      "AとBを解析しています…",
    ],
    fallback: [
      "Retrying both frames with WASM…",
      "WASM으로 두 화면을 다시 분석합니다…",
      "WASMで2枚とも再度解析しています…",
    ],
    stopped: [
      "Inference stopped. Showing the saved results.",
      "추론을 중지했습니다. 사전 계산 결과를 표시합니다.",
      "推論を中止しました。計算済みの結果を表示します。",
    ],
    error: [
      "Inference failed. The saved comparison is still available. Retry with WASM or check the connection.",
      "추론하지 못해 사전 계산 결과를 표시합니다. WASM을 선택하거나 연결 상태를 확인하세요.",
      "推論できなかったため計算済みの結果を表示します。WASMを選ぶか、接続状況をご確認ください。",
    ],
    mismatch: [
      "Decoded pixels differ from the study. Inference is paused to avoid mixing inputs.",
      "연구에 쓴 픽셀과 일치하지 않아 추론을 중단했습니다.",
      "研究時と画素が異なるため、推論を中止しました。",
    ],
    timing: [
      "Two model calls, including the first run. Input pixels verified. {0} reference matches changed from the saved results.",
      "첫 실행을 포함한 두 번의 모델 실행 시간입니다. 입력 픽셀을 확인했고, 사전 계산과 일치 여부가 달라진 상자는 {0}개입니다.",
      "初回を含む2回のモデル実行時間です。入力画素は確認済みです。計算済みの結果と一致状況が変わった正解枠は{0}個です。",
    ],
    credit: [
      "Synthetic footage and boxes adapted from",
      "합성 영상과 기준 영역 출처",
      "合成映像と正解枠の出典",
    ],
    derived: [
      "Frames sampled, resized, cropped and overlaid. Each view is rendered separately. The same reference may cover different visible content. No identities are inferred.",
      "시간을 골라 크기와 구도를 바꾸고 상자를 표시했습니다. 합성 변환은 시점마다 달라 같은 기준 영역 안에서도 보이는 부분이 달라질 수 있습니다. 개인을 식별하지 않습니다.",
      "フレームを抽出し、縮小と切り抜きを行い、枠を重ねました。視点ごとに別々に変換されるため、同じ正解枠の中でも見え方は変わります。個人の識別は行いません。",
    ],
    more: ["← Explore demos", "← 데모 찾기", "← デモを探す"],
    zoomLink: [
      "Pick a region to scan again →",
      "한 구역을 골라 다시 탐지하기 →",
      "1区画を選んでもう一度検出する →",
    ],
    tiles: [
      "Try a construction site →",
      "공사 현장 비교 →",
      "工事現場で比べる →",
    ],
  };
  window.WarehouseText = (key, ...args) => {
    const row = copy[key];
    if (!row) throw Error("Unknown label " + key);
    return row[
      { en: 0, ko: 1, ja: 2 }[document.documentElement.lang] ?? 0
    ].replace(/\{(\d+)\}/g, (_, n) => String(args[n]));
  };
})();
