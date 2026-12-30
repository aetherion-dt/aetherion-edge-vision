// Kept separate from the live models. The seated control retains its legacy media filename.
const samples = [
  [
    "burn",
    "소방 훈련 · 주택",
    "fire",
    "Vandross01 · CC BY 3.0",
    "소방 훈련 영상입니다. 불꽃이 보이기도 전에 소방차에 감지 표시가 뜨는지 살펴보세요. 이 모델은 불꽃만 찾습니다. 연기를 구분하거나 화재 여부를 판단할 수는 없습니다.",
  ],
  [
    "site",
    "건설 · 혼합 작업",
    "ppe",
    "Akum20 · CC0",
    "세로 영상입니다. 배경을 보고 안전모를 쓰지 않은 사람이 있다고 판단하거나, 맨머리를 안전모로 잘못 볼 수 있습니다. 이 결과만으로 현장 규정을 어겼는지 판단할 수 없습니다.",
  ],
  [
    "helmet",
    "건설 · 안전모 착용",
    "ppe",
    "NIOSH · Public domain (US)",
    "건설 현장 교육 영상에 안전모를 쓴 작업자가 나옵니다. 안전모를 쓴 사람을 잘못 표시하는지 확인하세요.",
  ],
  [
    "night",
    "야간 · 도로 차량",
    "vehicle",
    "Maximilian Schönherr · CC BY-SA 4.0",
    "쾰른의 밤거리입니다. 어두운 곳과 전조등이 밝게 비치는 곳에서 차량을 얼마나 잘 찾는지 비교해 보세요.",
  ],
  [
    "junction",
    "고가도로 · 원거리",
    "vehicle",
    "Sea Cow · CC BY-SA 4.0",
    "시카고 도로를 멀리서 찍어 차들이 아주 작게 보입니다. 모델이 차를 거의 찾지 못합니다.",
  ],
  [
    "berlin",
    "도심 · 고속도로",
    "vehicle",
    "LarsMueller · CC0",
    "같은 차가 여러 장면에 걸쳐 표시됩니다. 표시된 사각형을 모두 더하면 같은 차를 여러 번 세게 됩니다.",
  ],
  [
    "fire",
    "근거리 · 불꽃",
    "fire",
    "Mostafameraji · CC0",
    "실험을 위해 불꽃을 일으켜 촬영했습니다. 소방 훈련 장면과 비교하세요.",
  ],
  [
    "fall",
    "연출 · 쓰러짐",
    "fall",
    "Alam et al. · CC BY 4.0",
    "넘어지는 동작을 연출한 영상입니다. 어깨와 골반이 움직이는 모습을 보고 넘어졌을 가능성이 있는 순간을 찾습니다.",
  ],
  [
    "pickup",
    "비교 영상 · 물건을 줍고 앉기",
    "fall",
    "Alam et al. · CC BY 4.0",
    "물건을 줍고 앉는 동작입니다. 몸을 숙일 때 넘어졌다고 잘못 판단하는지 확인하세요.",
  ],
  [
    "sit",
    "대조 · 앉기",
    "fall",
    "Alam et al. · CC BY 4.0",
    "실내에서 앉는 동작을 넘어지는 동작과 비교해 보세요.",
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
    note: "같은 건물을 다른 시점에 촬영했습니다. 불꽃만 찾는 모델이므로 연기를 구분하거나 화재 여부를 판단할 수는 없습니다.",
  },
  {
    file: "facade",
    title: "지붕과 외벽 · 원경",
    credit: "Local Black Biz · CC BY 3.0",
    mode: "fire",
    note: "같은 건물을 다른 시점에 촬영했습니다. 불꽃만 찾는 모델이므로 연기를 구분하거나 화재 여부를 판단할 수는 없습니다.",
  },
  {
    file: "crane",
    title: "크레인 위 작업자",
    credit: "Acabashi · CC BY-SA 4.0",
    mode: "ppe",
    note: "작업자는 안전모를 쓰고 있습니다. 멀리 있거나 다른 물체에 가려지면 모델이 안전모를 놓칠 수 있습니다.",
  },
  {
    file: "platform",
    title: "작업 발판 · 원거리",
    credit: "Acabashi · CC BY-SA 4.0",
    mode: "ppe",
    note: "작업자는 안전모를 쓰고 있습니다. 멀리 있거나 다른 물체에 가려지면 모델이 안전모를 놓칠 수 있습니다.",
  },
  {
    file: "forward",
    title: "연출 · 걷다가 앞으로 넘어짐",
    credit: "Alam et al. · CC BY 4.0",
    mode: "fall",
    note: "연구를 위해 연출한 영상입니다. 관절이 잘 보이지 않으면 판정을 보류할 수 있습니다.",
  },
  {
    file: "backward",
    title: "연출 · 뒤로 넘어짐",
    credit: "Alam et al. · CC BY 4.0",
    mode: "fall",
    note: "연구를 위해 연출한 영상입니다. 관절이 잘 보이지 않으면 판정을 보류할 수 있습니다.",
  },
  {
    file: "seated",
    title: "연출 · 침대에 앉았다가 넘어짐",
    credit: "Alam et al. · CC BY 4.0",
    mode: "fall",
    note: "연구를 위해 연출한 영상입니다. 관절이 잘 보이지 않으면 판정을 보류할 수 있습니다.",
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
