[English](one-second.md) · **한국어** · [日本語](one-second.ja.md)

# 0.8초 동안 관측이 끊겨도 같은 사람을 다시 찾을까요?

[1초 추적 비교 열기](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [두 카메라 비교](two-views.ko.md) · [사전 공개한 계획 · 44de55f](https://github.com/aetherion-dt/aetherion-edge-vision/blob/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/one-second-plan.json)

**사전 측정 결과입니다.** 연출 영상을 계속 촬영한 상태에서 추적기에 전달하는 중간 관측만 인위적으로 뺐습니다. 실제 가림에 대한 평가에는 별도 영상이 필요합니다.

17번의 32쌍과 24번의 29쌍에는 같은 사람이 여러 번 등장할 수 있습니다. 추적기는 1초마다 초기화합니다. 사전에 정한 주요 비교는 YOLO26s, 중앙이 겹치는 두 영역, 양 끝 점수 하한 0.35, 관측 간격 0.8초입니다. 첫 번째 수치 열은 양 끝에서 모두 검출된 쌍을, 다음 세 열은 주석과 일치한 연결을 셉니다. 네 열 모두 검출을 놓친 쌍까지 분모에 포함합니다.

| 카메라 | 양 끝 검출 | 속도 예측 | 공백 후 복구 | 양방향 확인 |
| --- | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5/32 | 0/32 | 2/32 | 1/32 |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18/29 | 0/29 | 8/29 | 5/29 |

**사선 칸을 먼저 보세요.** 속도 예측은 마지막 관측 뒤 610 ms가 지나면 연결을 끊습니다. 공백이 800 ms이면 이 열의 값은 항상 0입니다. 복구 방식은 한도를 950 ms로 늘리고 연결 기준도 함께 바꿉니다. 유지 시간을 늘린 효과만 따로 측정할 수는 없습니다.

- F2C17 · 속도 예측에 복구 기능을 더했을 때 일치한 연결 수의 변화는 **+2**, 다른 주석 상자로 이어진 건수의 변화는 **0**입니다. 역순으로도 확인하면 일치한 연결 1건이 남고, 제안했던 연결 1건을 보류합니다.
- F2C24 · 속도 예측에 복구 기능을 더했을 때 일치한 연결 수의 변화는 **+8**, 다른 주석 상자로 이어진 건수의 변화는 **0**입니다. 역순으로도 확인하면 일치한 연결 5건이 남고, 제안했던 연결 3건을 보류합니다.

[![17번 카메라의 0.8초 공백 시험. 생략한 관측 세 개와 다섯 가지 연결 방식의 결과를 보여 주는 실제 화면](images/continuity/compare.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180)

## 브라우저에서 확인하는 방법

마지막 관측 간격을 800 ms로 두면 0.0초, 0.2초, 1.0초의 검출 상자를 사용합니다. 0.4초, 0.6초, 0.8초는 건너뜁니다. 초당 5회 관측하는 중에 긴 공백이 한 번 생긴 셈입니다. 200 ms로 두면 6개 시점을 모두 쓰고, 1,000 ms로 두면 가장 오래 버티는 규칙의 유지 시간 950 ms도 넘습니다.

450개 조건 중 180개는 마지막 관측 간격이 유지 한도를 넘습니다. 데모의 격자에서는 연결 방식을 행으로 표시합니다. 사선이 없는 칸이 0이면 양 끝에서 모두 검출된 주석 쌍이 몇 개인지 먼저 확인하세요.

표에서 칸을 고르면 결과가 바뀝니다. 방향키로 간격과 연결 방식을 바꿔 보세요. 아래 14개 시작 시점 중 하나를 누르면 구간의 양 끝 사진을 볼 수 있습니다. Home과 End로 처음과 마지막 구간에 이동합니다. 링크로 선택 상태를 공유하거나 6,300행 전체를 CSV로 저장할 수 있습니다.

[F2C17 · 200 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=0&policy=recovery&t=180) · [F2C17 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [F2C24 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [F2C24 · 1,000 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=4&policy=recovery&t=180)

## 어떤 연결을 성공으로 셌을까요?

- 각 1초 구간에서 같은 주석 항목의 시작과 끝에 fully_visible=1로 기록된 사람 상자가 있는지 확인했습니다. 이 표시가 있어도 몸 일부가 주차 차량에 가려진 경우가 있습니다. 양 끝의 높이가 모두 960 × 540 주석 좌표에서 60픽셀 이하여야 합니다. 중간 상자를 보간하지 않았습니다. 원자료의 주석에도 오류가 있을 수 있습니다.
- 양 끝에서 먼저 평가 대상인 **전체** 사람 상자와 검출을 연결하고, 그 다음 작은 쌍만 집계했습니다. 점수가 0.35 이상인 검출부터 높은 순서로 남은 주석 중 IoU가 가장 큰 하나를 택합니다. IoU는 0.50 이상이어야 합니다. 양 끝의 일치 건수를 두 카메라 실험 결과와 대조했습니다.
- 미검출은 양 끝 중 하나 이상을 놓친 경우입니다. 양 끝에서 검출했으면 기대한 상자에 연결, 다른 주석 상자에 연결, 연결 미확인 중 하나로 집계했습니다. 연결 미확인에는 중간에 끊긴 경우와 주석에 대응하지 않는 상자에 이어진 경우가 포함됩니다. 양방향 확인에서 보류한 수도 미확인에 포함됩니다. 분모가 0이면 줄표로 표시했습니다.
- 구간과 카메라를 넘어서 사람을 연결하지 않았습니다. 화면에는 집계와 시간 정보만 씁니다. 결과 자료에는 개인 식별자, 외형 특징, 자세, 검출 상자 좌표를 넣지 않았습니다.

| 카메라 · 방식 | 양 끝 검출 | 일치 / 전체 | 일치 / 양 끝 검출 | 다른 상자 | 미확인 | 미검출 | 보류 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · 1회 연결](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=single&t=180) | 5 | 0/32 · 0.0% | 0/5 · 0.0% | 0 | 5 | 27 | 0 |
| [17 · 2단계 연결](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=bands&t=180) | 5 | 0/32 · 0.0% | 0/5 · 0.0% | 0 | 5 | 27 | 0 |
| [17 · 속도 예측](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=motion&t=180) | 5 | 0/32 · 0.0% | 0/5 · 0.0% | 0 | 5 | 27 | 0 |
| [17 · 공백 후 복구](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5 | 2/32 · 6.3% | 2/5 · 40.0% | 0 | 3 | 27 | 0 |
| [17 · 양방향 확인](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=mutual&t=180) | 5 | 1/32 · 3.1% | 1/5 · 20.0% | 0 | 4 | 27 | 1 |
| [24 · 1회 연결](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=single&t=180) | 18 | 0/29 · 0.0% | 0/18 · 0.0% | 0 | 18 | 11 | 0 |
| [24 · 2단계 연결](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=bands&t=180) | 18 | 0/29 · 0.0% | 0/18 · 0.0% | 0 | 18 | 11 | 0 |
| [24 · 속도 예측](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=motion&t=180) | 18 | 0/29 · 0.0% | 0/18 · 0.0% | 0 | 18 | 11 | 0 |
| [24 · 공백 후 복구](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18 | 8/29 · 27.6% | 8/18 · 44.4% | 0 | 10 | 11 | 0 |
| [24 · 양방향 확인](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=mutual&t=180) | 18 | 5/29 · 17.2% | 5/18 · 27.8% | 0 | 13 | 11 | 3 |

- **1회 연결**　0.35 이상에서 시작해 IoU가 0.30을 초과하면 연결하고, 250 ms를 넘기면 끊습니다.
- **2단계 연결**　0.25 이상에서 시작합니다. 0.15 이상 0.25 미만의 검출은 기존 연결만 연장할 수 있습니다. 유지 시간은 610 ms입니다.
- **속도 예측**　간격이 250 ms보다 길면 직전 중심점 속도로 상자의 이동을 예측하고 이 상자의 겹침에도 0.9를 곱해 비교합니다.
- **공백 후 복구**　최대 950 ms까지 유지합니다. 610 ms를 넘기면 점수 0.35 이상, 유사도 0.42 이상이어야 하며, 겹침이 0.15를 넘는 경쟁 상자가 없어야 합니다.
- **양방향 확인**　복구 규칙을 역순으로도 적용해 처음 상자까지 돌아오지 못하는 연결을 보류합니다. 양 끝을 본 뒤 적용하는 사후 검사입니다.

## 관측 간격이 길어지면 무엇이 달라질까요?

YOLO26s와 중앙 겹침 조건에서 주석대로 이어진 연결 수입니다. 17번은 32쌍, 24번은 29쌍을 기준으로 합니다. 숫자를 누르면 구간별 결과와 나머지 판정을 확인할 수 있습니다.

| 카메라 · 방식 | 200 ms | 400 ms | 600 ms | 800 ms | 1000 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 17 · 1회 연결 | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=0&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=1&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=2&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=4&policy=single&t=180) |
| 17 · 2단계 연결 | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=0&policy=bands&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=1&policy=bands&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=2&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=4&policy=bands&t=180) |
| 17 · 속도 예측 | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=0&policy=motion&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=1&policy=motion&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=2&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=4&policy=motion&t=180) |
| 17 · 공백 후 복구 | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=0&policy=recovery&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=1&policy=recovery&t=180) | [3](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=2&policy=recovery&t=180) | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=4&policy=recovery&t=180) |
| 17 · 양방향 확인 | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=0&policy=mutual&t=180) | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=1&policy=mutual&t=180) | [2](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=2&policy=mutual&t=180) | [1](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=mutual&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=4&policy=mutual&t=180) |
| 24 · 1회 연결 | [7](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=0&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=1&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=2&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=single&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=4&policy=single&t=180) |
| 24 · 2단계 연결 | [8](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=0&policy=bands&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=1&policy=bands&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=2&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=bands&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=4&policy=bands&t=180) |
| 24 · 속도 예측 | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=0&policy=motion&t=180) | [12](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=1&policy=motion&t=180) | [11](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=2&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=motion&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=4&policy=motion&t=180) |
| 24 · 공백 후 복구 | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=0&policy=recovery&t=180) | [12](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=1&policy=recovery&t=180) | [12](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=2&policy=recovery&t=180) | [8](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=4&policy=recovery&t=180) |
| 24 · 양방향 확인 | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=0&policy=mutual&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=1&policy=mutual&t=180) | [9](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=2&policy=mutual&t=180) | [5](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=mutual&t=180) | [0](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=4&policy=mutual&t=180) |

24번에서 중앙 겹침과 공백 800 ms를 적용했습니다. RT-DETRv4-S는 주석 29쌍 중 20쌍의 양 끝을 검출했고 복구 후 2쌍을 올바르게 연결했습니다. YOLO26s는 18쌍의 양 끝을 검출하고 8쌍을 올바르게 연결했습니다. 두 모델이 검출한 주석 쌍의 구성이 다를 수 있어 이 수치만으로 원인을 설명하기는 어렵습니다.

[F2C24 · RT-DETRv4-S · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=rtv4&layout=squares&omit=3&policy=recovery&t=180) · [F2C24 · YOLO26s · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180)

같은 24번의 YOLO26s 복구 실험에서 간격을 200 ms부터 1,000 ms까지 늘리자 일치한 연결은 9·12·12·8·0건이었습니다. 9건에서 12건으로 늘어난 차이는 두 구간에서만 나왔습니다. 중간에 거치는 관측에 따라 연결할 상자가 달라질 수 있습니다. 카메라의 프레임 속도를 낮추는 근거로 삼기는 어렵습니다.

[03:00 · 200 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=0&policy=recovery&t=180) · [03:00 · 400 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=1&policy=recovery&t=180) · [03:08 · 200 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=0&policy=recovery&t=188) · [03:08 · 400 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=1&policy=recovery&t=188)

두 카메라는 같은 연출 장면을 담았습니다. 검출 상자와 사람, 인접한 시점이 반복됩니다. 6,300행은 1초 구간 28개를 여러 조건으로 반복한 기록입니다. 이 결과로 순위나 독립 사건 6,300건, HOTA, IDF1, 장기 추적 성능, 경보 신뢰도를 주장할 수 없습니다. 실제 가림은 사람의 일부만 가리거나 검출 점수를 바꾸거나 두 상자를 합칠 수도 있습니다.

## 재현과 검산

두 화면에서 각각 03:00.0부터 03:14.0까지 초당 5회씩 71개 시점을 골랐습니다. 목표 시각과 표시 시각의 최대 차이는 0 μs입니다. 정수 초 사진 30장의 바이트는 두 카메라 실험과 일치해야 합니다. 매 시점에 모델마다 전체 화면 1회, 좌우 절반 2회, 중앙 겹침 2회를 처리해 총 142 × 3 × (1 + 2 + 2) = 2,130회 추론했습니다. 각 입력에서 얻은 상자를 다섯 가지 연결 방식과 다섯 간격에 그대로 사용했습니다.

Darwin arm64 · Python 3.12.11 · OpenCV 4.12.0 · NumPy 2.2.6 · ONNX Runtime 1.32.0 · Node.js v25.4.0 · FFmpeg 8.1.1

Python 표준 라이브러리로 저장된 건수를 검산할 수 있습니다. 연결 규칙의 추가 시험은 Node.js로 실행합니다. 이 확인 과정에서는 영상을 받지 않습니다. 공개 전에 연결 규칙을 별도로 구현해 6,300행도 모두 대조했습니다.

```sh
python3 research/verify_seconds.py
python3 -m unittest -q test_seconds
node research/check-second-links.cjs
```

추론을 다시 하려면 먼저 두 카메라 실험에서 안내하는 환경 준비부터 로컬 검산까지 진행합니다. 아래 명령은 그때 만든 작업 폴더와 로컬 모델 파일을 그대로 씁니다. 기존 결과는 덮어쓰지 않습니다. 원본은 기기에만 둡니다. 원본 준비에 1 GB 이상의 공간이 필요할 수 있습니다. 다른 디코더가 픽셀 값을 바꾸면 프레임 일치 검사에서 중단됩니다.

[두 카메라 비교](two-views.ko.md)

```sh
python research/second_trial.py --run campus-run
python research/verify_seconds.py --run campus-run
```

[one-second-plan.json](../research/one-second-plan.json) · [one-second-runs.json](../research/one-second-runs.json) · [one-second.json](../outputs/one-second.json) · [second_trial.py](../research/second_trial.py) · [second-links.cjs](../research/second-links.cjs) · [verify_seconds.py](../research/verify_seconds.py) · [track.js](../track.js)

## 출처와 가중치

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

시나리오 2에서 축소·압축한 같은 사진을 다시 씁니다. 음성과 추가 사진은 없습니다. 이번에 공개하는 결과는 건수 중심의 기록입니다. 코드와 가중치의 이용 조건은 별도로 확인해야 합니다.

[출처와 가중치](../media/SOURCES.ko.md#field-pair-credits) · [두 카메라 비교](two-views.ko.md) · [LICENSE](../LICENSE)

<!-- tracker-start -->
## 추적기 6종과 비교한 결과

**시작 조건을 바꿔 미리 측정한 실험입니다.** 일부 추적기는 새로 발견한 상자를 다음 관측에서 확인하고 번호를 붙입니다. 1초 구간마다 초기화할 때 첫 순간에 번호를 받을 수 있는지와 그 번호가 기대한 상자까지 이어지는지를 나눠 봤습니다.

[추적기 6종 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [실험 방법과 대조 조건](tracker-start.ko.md) · [추적 실험 전에 공개한 방법 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)
<!-- /tracker-start -->
