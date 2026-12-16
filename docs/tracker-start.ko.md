[English](tracker-start.md) · **한국어** · [日本語](tracker-start.ja.md)

# 첫 입력을 두 번 주면 왜 추적 결과가 달라질까요?

[추적기 6종 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [1초 추적 실험](one-second.ko.md) · [추적 실험 전에 공개한 방법 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)

**시작 조건을 바꿔 미리 측정한 실험입니다.** 일부 추적기는 새로 발견한 상자를 다음 관측에서 확인하고 번호를 붙입니다. 1초 구간마다 초기화할 때 첫 순간에 번호를 받을 수 있는지와 그 번호가 기대한 상자까지 이어지는지를 나눠 봤습니다.

**24번 카메라**에서 ByteTrack은 두 조건 모두 29쌍 중 18쌍의 양 끝에 검출이 있었습니다. 한 번만 입력했을 때는 이 18쌍에 시작 번호가 없었고, 같은 입력을 한 번 더 주면 18쌍 모두 시작 번호를 받아 12쌍이 올바르게 이어졌습니다. 자체 규칙은 두 조건 모두 8쌍이었습니다. 자체 규칙과의 일치 건수 차이는 −8에서 +4로, 17번에서는 −2에서 0으로 바뀌었습니다.

[![첫 입력을 한 번 쓴 경우와 두 번 쓴 경우의 ByteTrack 결과 및 추적기 6종 비교 화면](images/tracker-start/compare.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180)

24번에서 추적기를 바꿔 시작 번호가 붙은 쌍과 올바르게 이어진 쌍을 비교하세요. 표 아래 시작 시각 버튼으로 14개 구간을 하나씩 볼 수 있습니다. 위쪽 합계는 계속 14개 구간 전체를 나타냅니다.

## 주요 조건의 결과 살펴보기

같은 연출 장면을 찍은 두 카메라에 동일 인물이 여러 번 등장할 수 있습니다. 주요 조건은 YOLO26s, 중앙이 겹치는 두 영역, 마지막 관측 간격 800 ms입니다. 표는 17번의 32쌍과 24번의 29쌍에서 기대한 상자에 연결된 수를 보여 줍니다. 검출을 놓치거나 시작 번호를 받지 못한 쌍도 분모에 포함합니다.

첫 검출을 1회 → 2회 제공한 순서입니다. 같은 입력을 한 번 더 주는 인위적 조건이라 사진이나 움직임 정보가 늘지 않습니다. 대신 추적 시작 상태, 유지 횟수, 필터 상태가 달라질 수 있습니다. 시작 시점의 0만으로 검출 실패나 장기 추적 성능을 판단하기 어렵습니다.

| 추적기 | F2C17 · n = 32 | F2C24 · n = 29 |
| --- | ---: | ---: |
| [자체 복구 규칙](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) |
| [SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) |
| [ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) |
| [OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) |
| [BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) |
| [C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [8 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) |

주요 조건에서 SORT·ByteTrack·OC-SORT는 첫 갱신 때 평가 대상에 유효한 시작 번호를 내지 않았습니다. BoT-SORT·C-BIoU·자체 규칙은 첫 갱신부터 번호를 냈습니다. 다만 번호 발급만으로 모든 차이를 설명할 수 없습니다. 24번에서 C-BIoU는 두 조건 모두 시작 번호가 18개였는데 일치한 연결은 8건에서 9건으로 늘었습니다. 17번에서는 두 조건 모두 C-BIoU의 연결 하나가 주석과 일치하지 않은 검출에 도달했습니다. 주요 조건에서 다른 주석 상자로 이어진 건수는 모두 0건입니다. 주석과 대응하지 못한 검출은 미확인으로 둡니다.

## 검출한 다음 어디에서 연결을 놓칠까요?

1. 먼저 같은 1초 구간의 양 끝에서 점수 0.35 이상인 검출이 모두 있는 주석 쌍을 찾습니다. 작은 쌍을 추리기 전에 전체 사람 상자에 같은 IoU 0.50 이상 일대일 대응 조건을 적용합니다.
2. 양 끝을 모두 검출한 쌍 중 시작과 끝의 검출에 추적 번호가 붙었는지 따로 셉니다. 음수인 임시 번호는 제외합니다. 양 끝 번호 열은 두 번호가 서로 달라도 양쪽에 번호가 있으면 셉니다.
3. 시작 번호를 받은 쌍은 기대한 상자, 다른 주석 상자, 주석과 매칭되지 않은 상자, 이어진 상자 없음 중 하나로 집계합니다. 검출 누락과 시작 번호가 없는 경우는 따로 셉니다. 마지막 열은 카메라와 시작 조건이 같을 때 각 방식의 일치 건수에서 자체 복구 규칙의 일치 건수를 뺀 값입니다.

| 추적기 | 양 끝 검출 | 시작 번호 | 끝 번호 | 양 끝 번호 | 일치 | 다른 상자 | 주석 미대응 | 끊김 | 자체 규칙과 차이 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [F2C17 · 자체 복구 규칙](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | 5 | 5 → 5 | 5 → 5 | 5 → 5 | 2 → 2 | 0 → 0 | 0 → 0 | 3 → 3 | 0 → 0 |
| [F2C17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | 5 | 0 → 5 | 2 → 1 | 0 → 1 | 0 → 1 | 0 → 0 | 0 → 0 | 0 → 4 | −2 → −1 |
| [F2C17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | 5 | 0 → 5 | 2 → 2 | 0 → 2 | 0 → 2 | 0 → 0 | 0 → 0 | 0 → 3 | −2 → 0 |
| [F2C17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | 5 | 0 → 5 | 2 → 2 | 0 → 2 | 0 → 2 | 0 → 0 | 0 → 0 | 0 → 3 | −2 → 0 |
| [F2C17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 5 | 5 → 5 | 2 → 2 | 2 → 2 | 2 → 2 | 0 → 0 | 0 → 0 | 3 → 3 | 0 → 0 |
| [F2C17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 5 | 5 → 5 | 2 → 2 | 2 → 2 | 2 → 2 | 0 → 0 | 1 → 1 | 2 → 2 | 0 → 0 |
| [F2C24 · 자체 복구 규칙](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) | 18 | 18 → 18 | 18 → 18 | 18 → 18 | 8 → 8 | 0 → 0 | 0 → 0 | 10 → 10 | 0 → 0 |
| [F2C24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | 18 | 0 → 18 | 11 → 10 | 0 → 10 | 0 → 9 | 0 → 0 | 0 → 0 | 0 → 9 | −8 → +1 |
| [F2C24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | 18 | 0 → 18 | 13 → 13 | 0 → 13 | 0 → 12 | 0 → 0 | 0 → 0 | 0 → 6 | −8 → +4 |
| [F2C24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | 18 | 0 → 18 | 11 → 12 | 0 → 12 | 0 → 10 | 0 → 0 | 0 → 0 | 0 → 8 | −8 → +2 |
| [F2C24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 18 | 18 → 18 | 9 → 9 | 9 → 9 | 7 → 7 | 0 → 0 | 0 → 0 | 11 → 11 | −1 → −1 |
| [F2C24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 18 | 18 → 18 | 10 → 11 | 10 → 11 | 8 → 9 | 0 → 0 | 0 → 0 | 10 → 9 | 0 → +1 |

## 첫 입력을 반복해 무엇이 달라졌을까요?

첫 입력을 두 번 준 결과에서 한 번만 준 결과를 뺐습니다. 마지막 열이 양수이면 다른 주석 상자로 잘못 이어진 연결이 늘었습니다. 0은 총건수가 같다는 뜻입니다. 같은 쌍이 연결됐는지는 이 표만으로 알 수 없습니다.

| 추적기 | Δ 시작 번호 | Δ 일치 | Δ 다른 상자 |
| --- | ---: | ---: | ---: |
| [F2C17 · 자체 복구 규칙](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | 0 | 0 | 0 |
| [F2C17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | +5 | +1 | 0 |
| [F2C17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | +5 | +2 | 0 |
| [F2C17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | +5 | +2 | 0 |
| [F2C17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 0 | 0 | 0 |
| [F2C17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 0 | 0 | 0 |
| [F2C24 · 자체 복구 규칙](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) | 0 | 0 | 0 |
| [F2C24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | +18 | +9 | 0 |
| [F2C24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | +18 | +12 | 0 |
| [F2C24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | +18 | +10 | 0 |
| [F2C24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | 0 | 0 | 0 |
| [F2C24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | 0 | +1 | 0 |

## 마지막 관측 간격에 따라 결과가 달라질까요?

올바르게 연결한 수를 첫 입력 1회 → 2회 순서로 적었습니다. 간격이 200 ms이면 관측 6개를 모두 씁니다. 800 ms이면 0초, 0.2초, 1초만, 1,000 ms이면 양 끝만 남깁니다. 1,000 ms에서 연결이 끊겨야 한다는 조건은 자체 규칙에만 적용했습니다. 외부 추적기 5종은 제각기 유지 기준을 적용합니다. 숫자를 누르면 다섯 간격을 비교할 수 있습니다.

| 추적기 | 200 ms | 800 ms | 1,000 ms |
| --- | ---: | ---: | ---: |
| 17 · 자체 복구 규칙 | [3 → 3](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=0&method=recovery&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [0 → 0](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=4&method=recovery&t=180) |
| 17 · SORT | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=0&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=4&method=SORTTracker&t=180) |
| 17 · ByteTrack | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=0&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=4&method=ByteTrackTracker&t=180) |
| 17 · OC-SORT | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=0&method=OCSORTTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=4&method=OCSORTTracker&t=180) |
| 17 · BoT-SORT | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=0&method=BoTSORTTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [1 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=4&method=BoTSORTTracker&t=180) |
| 17 · C-BIoU | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=0&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=4&method=CBIoUTracker&t=180) |
| 24 · 자체 복구 규칙 | [9 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=0&method=recovery&t=180) | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) | [0 → 0](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=4&method=recovery&t=180) |
| 24 · SORT | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=0&method=SORTTracker&t=180) | [0 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=4&method=SORTTracker&t=180) |
| 24 · ByteTrack | [0 → 13](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=0&method=ByteTrackTracker&t=180) | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=4&method=ByteTrackTracker&t=180) |
| 24 · OC-SORT | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=0&method=OCSORTTracker&t=180) | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=4&method=OCSORTTracker&t=180) |
| 24 · BoT-SORT | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=0&method=BoTSORTTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [6 → 6](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=4&method=BoTSORTTracker&t=180) |
| 24 · C-BIoU | [11 → 13](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=0&method=CBIoUTracker&t=180) | [8 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=4&method=CBIoUTracker&t=180) |

## 어디까지 해석할 수 있을까요?

- 분모는 1초 간격으로 기록한 작은 사람 상자 쌍입니다. 두 상자 모두 원자료의 가시성 표시를 기준으로 골랐고, 960 × 540 주석 좌표에서 높이가 60 이하입니다. 17번에서는 주차한 차에 사람이 일부 가렸고, 24번에서는 평가 주석이 없는 사람도 보였습니다. 상자 높이만으로 거리나 실제 가림 정도를 알 수 없습니다.
- 어느 주석과도 일치하지 않은 검출이 주석이 없는 실제 사람일 수 있습니다. 시작 번호가 없다고 인물이 바뀌었다고 볼 수도 없습니다. 한 장소에서 카메라마다 14개 구간을 사용했고 이웃 구간은 양 끝 중 하나를 공유합니다. 장기 추적, HOTA, IDF1, 사건 탐지 정확도와 운영 신뢰성은 이 실험으로 알 수 없습니다.
- 각 구간은 추적 이력이 없는 상태에서 시작합니다. 입력을 반복하면 내부 이력과 처리 횟수가 바뀝니다. 실제 운영 조건을 평가하려면 구간 직전의 영상, 별도 장소의 긴 녹화, 카메라별 설정용 자료와 독립 평가 자료가 필요합니다.

후속 실험에서는 두 카메라에서 각각 13개 구간을 골라 직전의 실제 프레임을 한 번 주는 조건과 첫 입력을 복사하는 조건을 비교합니다. 모든 조건에서 직전 영상 1초를 확보하기 위해 첫 구간은 공통으로 뺍니다. 여기 보고하는 두 조건은 첫 입력 1회와 2회입니다. [prefix-plan.json](../research/prefix-plan.json)

## 여섯 추적기에 관측을 전달한 방법

같은 사진 142장을 다시 디코딩해 시각과 픽셀 해시를 하나씩 대조했습니다. 재생 실험마다 모델 3개와 화면 분할 3종을 적용해 검출 모델을 총 2,130회 호출했습니다. 카메라·모델·분할·시작 시각을 고정하고 점수 0.15 이상인 검출 목록을 같은 순서로 여섯 추적기에 전달했습니다. 양 끝에서 주석과 검출을 대응할 때는 별도로 0.35 이상인 검출만 씁니다. 추적기는 조건마다 새로 만들고 1초만 사용합니다. 카메라 간 연결, 얼굴 인식, 외관 특징 벡터, 영구 식별자는 사용하지 않습니다.

두 조건 모두 0초부터 1초까지 같은 구간을 채점합니다. 기본 조건은 첫 검출 목록을 한 번만 전달합니다. 반복 조건은 그 직전에 같은 목록을 한 번 더 줍니다. 자체 규칙에는 이 복사본에 −0.2초라는 가상 시각을 주고 외부 추적기 5종은 한 번 더 갱신합니다. 생략한 시점에 외부 추적기에는 빈 목록을 보내고 자체 규칙에는 다음 관측까지 흐른 시간을 반영합니다. 자체 규칙은 950 ms까지 연결을 유지할 수 있습니다. 외부 추적기는 각 구현이 만료 시점을 정합니다. 옵션 이름이 같아도 동작이 똑같다고 가정할 수 없습니다.

각 생성자가 지원하는 옵션만 아래와 같이 지정했습니다. 나머지는 패키지 기본값을 썼습니다. OC-SORT와 BoT-SORT에서는 카메라 움직임 보정을 껐습니다. 여기서 확인한 결과의 범위는 이 패키지 버전과 설정입니다.

~~~json
{
  "frame_rate": 5,
  "lost_track_buffer": 30,
  "minimum_consecutive_frames": 1,
  "track_activation_threshold": 0.25,
  "high_conf_det_threshold": 0.25,
  "enable_cmc": false
}
~~~

[tracker_rules.py](../research/tracker_rules.py) · [tracker-native.cjs](../research/tracker-native.cjs) · [track.js](../track.js) · [association_trial.py](../research/association_trial.py) · [verify_association.py](../research/verify_association.py)

## 영상과 가중치 없이 검산하기

1,080개 조건의 구간별 집계 15,120행을 모두 대조했습니다. 첫 입력을 한 번만 준 자체 규칙 1,260행은 직전 실험의 복구 수치와 모두 일치했습니다. 새 환경에서 추론을 다시 실행하고 입력·출력 변환과 채점은 별도로 구현해 검산했습니다. 외부 추적기 5종 자체는 두 실행에서 같은 패키지를 썼습니다. 합성 대조 2,520건도 따로 확인했습니다. 결과 파일에는 검출 좌표, 사람별 경로, 가중치, 추가 사진을 담지 않았습니다.

공개 묶음에는 건수와 해시, 브라우저 비교 화면이 있습니다. 아래 명령은 공개된 표를 사용합니다. 추적기 연동 시험은 Node.js와 외부 추적기 패키지를 사용하며 설치되지 않은 항목의 시험은 건너뜁니다. 웹 화면에서 1초 구간·카메라·분할 방식·검출기·추적기·시작 조건·관측 간격에 따라 한 행씩 총 15,120행을 내려받을 수 있습니다.

~~~sh
python3 research/verify_association.py
python3 -m unittest -q test_association
~~~

### 집계 파일 구성

두 JSON 파일은 같은 집계의 정렬 방식이 다릅니다. 카메라 2대 × 검출 모델 3개 × 분할 3종 × 관측 간격 5개 × 추적기 6개 × 시작 조건 2개입니다. 카메라마다 14개 구간을 곱하면 15,120행입니다. 파일을 검산할 때 모델 배포 서버에 접속할 필요가 없습니다.

[association-plan.json](../research/association-plan.json) · [association-runs.json](../research/association-runs.json) · [tracker-comparison.json](../outputs/tracker-comparison.json)

## Apple Silicon Mac에서 검출·추적 다시 실행하기

[카메라 두 대와 모델 준비](two-views.ko.md) · [1초 추적 실험](one-second.ko.md) · [association-macos-arm64.txt](../research/association-macos-arm64.txt)

전체 실험을 재현하려면 두 카메라 실험 문서에 따라 새 `campus-run` 작업 폴더를 준비한 뒤 1초 실험까지 실행합니다. 세 실험에서 같은 로컬 파일을 사용합니다. 이 단계는 프로젝트 최상위 폴더에서 별도 CPython 3.12 환경으로 실행하세요. 설치 파일 34개를 macOS arm64용으로 고정했고 일부 파일은 macOS 14 이상이 필요합니다. NumPy는 실험 때 쓴 OpenBLAS 빌드로 지정했습니다. 예비 대조에서 다른 선형대수 라이브러리를 사용할 때 수치 경고가 나왔습니다. 이번 실험은 RuntimeWarning이 발생하면 멈춥니다.

Darwin arm64 · Python 3.12.11 · Node.js v25.4.0 · trackers 2.7.1 · supervision 0.33.4 · NumPy 2.2.6 · SciPy 1.18.1 · OpenCV 4.12.0.88 · ONNX Runtime 1.32.0 · scipy-openblas

~~~sh
python3.12 -m venv work/association-env
source work/association-env/bin/activate
python -m pip install --only-binary=:all: --require-hashes -r research/association-macos-arm64.txt
python -m pip check
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python -W error::RuntimeWarning -m unittest -q test_association
python -W error::RuntimeWarning research/association_trial.py --run campus-run
python research/verify_association.py --run campus-run
~~~

비교 페이지는 이 패키지를 설치하지 않아도 내장된 표로 동작합니다. 재실행 스크립트는 모델 파일·원본 프레임·패키지 버전·이전 측정을 대조합니다. 결과를 덮어쓰지 않으므로 다시 실험하려면 새 작업 이름으로 준비부터 실행하세요.

## 원본 영상·코드·가중치

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

시나리오 2의 두 카메라는 같은 연출 장면을 촬영했습니다. ToCaDa 2.0.0에서 가공한 집계는 CC BY 4.0입니다. 프로젝트 코드와 별도로 설치하는 Roboflow Trackers 2.7.1은 각각 Apache-2.0입니다. 검출기 가중치에는 배포처별 조건이 적용되며 공개 묶음에 포함하지 않습니다.

[trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) · [PyPI](https://pypi.org/project/trackers/2.7.1/) · [LICENSE](../LICENSE) · [원본 영상·코드·가중치](../media/SOURCES.ko.md#field-pair-credits)
