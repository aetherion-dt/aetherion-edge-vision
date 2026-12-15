// Kept separate from the live models. The seated control retains its legacy media filename.
const samples = [
  [
    "burn",
    "소방 훈련 · 주택",
    "fire",
    "Vandross01 · CC BY 3.0",
    "훈련 중인 건물과 소방차입니다. 불꽃이 보이기 전 차량에 뜨는 박스도 확인하세요. 모델은 연기나 화재 발생 여부를 판정하지 않습니다.",
  ],
  [
    "site",
    "건설 · 혼합 작업",
    "ppe",
    "Akum20 · CC0",
    "세로 영상입니다. 미착용 후보가 배경에 나타나거나 맨머리가 안전모로 오인될 수 있습니다. 현장 규정 위반을 판단하지 않습니다.",
  ],
  [
    "helmet",
    "건설 · 안전모 착용",
    "ppe",
    "NIOSH · Public domain (US)",
    "안전모를 쓴 건설 작업자의 교육 영상입니다. 착용과 미착용 라벨을 구분해 확인하세요.",
  ],
  [
    "night",
    "야간 · 도로 차량",
    "vehicle",
    "Maximilian Schönherr · CC BY-SA 4.0",
    "쾰른 도로에서 전조등과 저조도가 차량 검출에 주는 영향을 관찰합니다.",
  ],
  [
    "junction",
    "고가도로 · 원거리",
    "vehicle",
    "Sea Cow · CC BY-SA 4.0",
    "시카고의 원거리 차량은 매우 작습니다. 검출이 거의 없는 실패 사례입니다.",
  ],
  [
    "berlin",
    "도심 · 고속도로",
    "vehicle",
    "LarsMueller · CC0",
    "동일한 차량이 여러 프레임에 나타납니다. 박스 수는 통행량이 아닙니다.",
  ],
  [
    "fire",
    "근거리 · 불꽃",
    "fire",
    "Mostafameraji · CC0",
    "통제된 불꽃을 촬영한 영상입니다. 소방 훈련 장면과 비교하세요.",
  ],
  [
    "fall",
    "연출 · 쓰러짐",
    "fall",
    "Alam et al. · CC BY 4.0",
    "연출된 낙상입니다. 어깨와 골반의 시간 변화로 후보를 계산합니다.",
  ],
  [
    "pickup",
    "대조 · 줍고 앉기",
    "fall",
    "Alam et al. · CC BY 4.0",
    "물건을 줍고 앉는 동작입니다. 몸을 숙일 때 낙상 오탐이 발생하는지 확인하세요.",
  ],
  [
    "sit",
    "대조 · 앉기",
    "fall",
    "Alam et al. · CC BY 4.0",
    "실내 착석 영상은 낙상 대조군입니다.",
    "ppe",
  ],
].map(([id, title, mode, credit, note, file = id]) => ({
  id,
  title,
  mode,
  credit,
  note,
  file,
}));
const modelTitle = {
  ppe: "YOLO11n · PPE",
  vehicle: "YOLO11n · COCO",
  fire: "Fire · ONNX",
  fall: "RTMPose-s · 20 Hz",
};

// Live analysis only. No precomputed tracks for these scenes.
const researchScenes = [
  {
    file: "roof",
    title: "건물 사이 불꽃 · 원경",
    credit: "Local Black Biz · CC BY 3.0",
    mode: "fire",
    note: "같은 건물 화재의 다른 구간입니다. 불꽃만 검출하며 연기나 화재 여부는 판정하지 않습니다.",
  },
  {
    file: "facade",
    title: "지붕과 외벽 · 원경",
    credit: "Local Black Biz · CC BY 3.0",
    mode: "fire",
    note: "같은 건물 화재의 다른 구간입니다. 불꽃만 검출하며 연기나 화재 여부는 판정하지 않습니다.",
  },
  {
    file: "crane",
    title: "크레인 위 작업자",
    credit: "Acabashi · CC BY-SA 4.0",
    mode: "ppe",
    note: "안전모를 쓴 작업자입니다. 원거리와 가림 때문에 검출이 누락될 수 있습니다.",
  },
  {
    file: "platform",
    title: "작업 발판 · 원거리",
    credit: "Acabashi · CC BY-SA 4.0",
    mode: "ppe",
    note: "안전모를 쓴 작업자입니다. 원거리와 가림 때문에 검출이 누락될 수 있습니다.",
  },
  {
    file: "forward",
    title: "연출 · 걷다가 앞으로 넘어짐",
    credit: "Alam et al. · CC BY 4.0",
    mode: "fall",
    note: "연출된 연구 영상입니다. 관절이 가려지면 판정을 보류할 수 있습니다.",
  },
  {
    file: "backward",
    title: "연출 · 뒤로 넘어짐",
    credit: "Alam et al. · CC BY 4.0",
    mode: "fall",
    note: "연출된 연구 영상입니다. 관절이 가려지면 판정을 보류할 수 있습니다.",
  },
  {
    file: "seated",
    title: "연출 · 침대에 앉았다가 넘어짐",
    credit: "Alam et al. · CC BY 4.0",
    mode: "fall",
    note: "연출된 연구 영상입니다. 관절이 가려지면 판정을 보류할 수 있습니다.",
  },
];

// These four excerpts are for live experiments only. Modes mark compatible
// inputs for the demo menu. There are no event or compliance annotations.
const distanceScenes = [
  {
    file: "docks",
    focus: "기둥과 화물에 가린 사람",
    title: "물류센터 하역장",
    credit: "domdomegg · CC BY 4.0",
    modes: ["person", "ppe", "fall"],
    note: "작업자가 기둥과 화물 뒤로 지나갑니다. 같은 사람이 다시 나타날 때 추적이 이어지는지 확인해 보세요.",
  },
  {
    file: "railcrew",
    focus: "작게 보이는 머리",
    title: "프라하 철도 작업장",
    credit: "ŠJů, Wikimedia Commons · CC BY 4.0",
    modes: ["ppe", "person", "fall"],
    note: "머리가 작게 보입니다. 화면을 확대해도 안전모 착용 여부가 불분명할 수 있습니다.",
  },
  {
    file: "passage",
    focus: "낮은 대비",
    title: "공항 무빙워크 · 이동 촬영",
    credit: "Frank Vincentz · CC BY-SA 3.0",
    modes: ["person", "fall"],
    note: "촬영자도 이동합니다. 어두운 옷과 배경이 겹칠 때 먼 곳의 보행자가 어떻게 보이는지 살펴보세요.",
  },
  {
    file: "aerial",
    focus: "건물 그림자",
    title: "드론으로 본 주차장",
    credit: "Lukas Sevcik · CC BY 4.0",
    modes: ["vehicle", "person"],
    note: "드론이 한곳에 머물며 찍은 장면입니다. 건물 그늘과 햇빛 아래의 차량을 비교해 보세요.",
  },
];
