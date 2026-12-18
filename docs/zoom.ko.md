[English](zoom.md) · [**한국어**](zoom.ko.md) · [日本語](zoom.ja.md)

# 전체 화면에서 놓친 사람, 어디를 확대하면 보일까요?

[예시 실행](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko) · [내 파일](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&view=local&input=file) · [카메라 연결](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&view=local&input=camera) · [데모 전체 보기](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko)

> 연구·교육용 공개판입니다. 실제 안전 판정에 쓰지 마세요. 예시로 쓰인 창고 영상은 합성입니다.

팔레트 너머를 확대해 보세요. 03번 카메라의 2.50초 장면에는 정답 상자 19개가 있습니다. RF-DETR Seg Nano가 처음에 찾은 것은 3개입니다. 04번 구역을 한 번 더 보면 4개를 추가로 찾습니다. **그래도 12개는 놓칩니다.** 민트색 윤곽은 모델이 사람으로 추정한 영역입니다. 정답 상자를 켜서 어떤 위치가 빠졌는지 확인해 보세요.

[![왼쪽 전체 장면과 오른쪽 04번 구역 확대 화면. 새로 일치한 위치 4개가 보입니다.](images/zoom/scene.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko)

이 장면은 결과를 확인한 뒤 골랐습니다. 시각을 바꾸거나 B 화면으로 전환하면 같은 방식이 잘 통하지 않는 경우도 볼 수 있습니다. 아래 숫자는 이 장면의 A 화면 하나에서 얻은 값입니다. 전체 화면 분석을 포함해 한 구역을 더 보면 2회, 15곳을 다 보면 16회 모델을 실행합니다. 실행 횟수가 같아도 걸리는 시간은 다를 수 있습니다.

| 모델 | 전체 화면 | 04번 추가 | 04번 추가 후 정답과 짝을 찾지 못한 후보 |
|:--|--:|--:|--:|
| RF-DETR Seg Nano · 0.50 | 3 | 7 | 0 |
| YOLO26s · 0.35 | 3 | 6 | 0 |

표에서 세는 것은 정답과 일치한 위치입니다. 같은 사람이 다른 프레임에도 나오면 다시 셉니다. 예측과 정답이 겹친 면적을 합친 면적으로 나눈 값(IoU)이 0.50 이상일 때 한 쌍으로 연결합니다. 한 상자는 한 번만 사용합니다. 두 모델은 점수 기준과 입력 크기, 후보를 추리는 방법이 다릅니다.

[정답 상자 19개 표시](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&refs=1) · [YOLO26s로 전환](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&model=0) · [계산에 쓴 입력 보기](../outputs/zoom-examples.json)

## 움직임이 가장 큰 곳을 확대하면 될까요?

16번 카메라의 A 화면 7.50초에서 **움직임 최대**와 **상자 밖 움직임**을 번갈아 선택해 보세요. 처음에는 07번 구역을 고릅니다. 이미 찾은 사람의 상자와 바로 주변을 제외하면 06번 구역이 선택됩니다. RF-DETR Seg Nano가 정답과 짝지은 상자는 3개에서 5개로 늘어납니다. 어느 쪽에도 정답과 맞지 않는 후보가 하나씩 남습니다. 팔레트가 움직이거나 조명이 바뀌어도 확대 위치가 달라질 수 있습니다.

[![16번 카메라에서 이미 찾은 사람 주변을 제외하고 남은 움직임과 선택한 구역을 표시한 화면](images/zoom/motion.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&cam=16&frame=225&motion=1&policy=residual)

[움직임 최대](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&cam=16&frame=225&motion=1&policy=motion) · [상자 밖 움직임](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&cam=16&frame=225&motion=1&policy=residual) · [15곳 전체 탐색](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&policy=all) · [두 렌더링 비교](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ko&cam=16&frame=225)

반대로 03번 카메라에서는 두 자동 규칙이 모두 05번을 골라 RF-DETR Seg Nano의 일치 수가 4개에 그칩니다. 사람이 고른 04번에서는 7개, 15곳 전체를 보면 8개입니다. 04번은 결과를 미리 알고 고른 위치입니다.

1. **밝기 변화 계산.** 6 × 6픽셀마다 0.50초 전과 지금의 밝기 차이를 구합니다. 절댓값에서 14를 빼고 0에서 63 사이로 제한합니다. 480 × 480픽셀 구역마다 가장자리 24픽셀은 빼고 더합니다. 구역 시작점은 가로 360픽셀, 세로 300픽셀씩 이동해 일부가 겹칩니다.
2. **한 구역 선택.** 상자 밖 움직임을 고르면 전체 화면에서 찾은 상자를 사방으로 6픽셀 넓히고 중심이 그 안에 있는 블록을 제외합니다. 남은 변화량의 합이 가장 큰 곳을 고릅니다. 동점이면 화면 중앙에 가까운 곳부터, 그래도 같으면 왼쪽 위부터 가로 순서로 고릅니다. 움직임이 없으면 08번입니다. 화면 번호는 01, 코드 번호는 0부터 시작합니다.
3. **후보 합치기.** 전체 화면에서 점수 기준을 통과한 상자는 보존합니다. 잘라낸 경계에 2픽셀 이내로 닿은 후보는 버립니다. 원본 화면의 바깥 경계는 예외입니다. 나머지는 점수가 높은 순으로 살펴보고, 이미 채택한 상자와 IoU가 0.50을 넘으면 중복으로 처리합니다.

## 브라우저에서 모델 직접 실행하기

예시는 **사전 계산** 결과로 열립니다. **AI 직접 실행**을 누르면 ONNX Runtime Web과 선택한 모델을 받아 파일을 검증하고 별도 작업 스레드에서 계산합니다. 화면에 실제 실행 방식이 표시됩니다. WebGPU와 WASM을 함께 쓸 수 있으며, 기기에 따라 WASM만 사용해 시간이 더 걸릴 수 있습니다. 예시나 모델, 구역을 바꾸면 이전 추론 결과가 지워집니다. **저장 결과로**를 누르면 처음의 계산값으로 돌아갑니다.

[![Chrome에서 WASM으로 직접 추론한 결과와 화면 처리 시간](images/zoom/live.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko)

- **내 파일.** 브라우저가 지원하는 영상이나 JPEG·PNG·WebP 이미지를 여세요. 재생을 먼저 누른 뒤 AI를 실행하면 재생 중인 화면을 연속으로 분석합니다. 정지 화면에서는 한 번만 실행합니다. 움직임을 보려면 이전 화면이 필요합니다. 재생 위치를 옮기면 이전 기록이 초기화됩니다. 정답이 없는 파일에서는 후보 수만 표시합니다.
- **카메라.** 링크를 여는 것만으로는 권한을 요청하지 않습니다. 카메라 연결을 누르면 영상 권한만 요청합니다. 탭을 떠나거나 연결이 끊기거나 신호가 멈추면 카메라와 결과를 정리합니다. 이번 검증에는 모의 영상 신호를 사용했습니다. 실물 카메라 연결은 검증 범위에 포함되지 않습니다.
- **시각.** 상자는 분석에 사용한 장면 위에 표시합니다. 화면 경과 시간은 이 탭이 영상을 읽은 시점부터 잽니다. 기기 내부 버퍼에 머문 시간은 빠집니다. 움직임 계산에 사용한 실제 화면 간격도 표시합니다. 처리 속도에 따라 0.50초와 다를 수 있습니다. 화면 비율을 유지하고 여백을 더해 1920 × 1080 안에 맞춥니다.
- **개인정보.** 파일 이름과 내용, 카메라 영상은 이 탭에서만 처리합니다. 사람을 장기간 구별하는 식별자나 얼굴 대조는 쓰지 않습니다. 윤곽을 그려도 영상 속 사람이 익명화되지는 않습니다. 공개 웹 버전은 사이트에 접속하고 필요한 실행 파일과 모델을 내려받습니다. 사용 권한이 있는 영상만 여세요. 망을 분리하려면 아래 오프라인 실행을 이용하세요.

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko"><img src="images/zoom/phone.ko.jpg" width="340" alt="일치 수, 전체 장면, 확대 구역이 위아래로 이어지는 모바일 화면"></a>

## 브라우저용 모델로 바꾸면 결과도 달라질까요?

두 가지 검증 모두 이미 살펴본 검증용 이미지 12장을 사용합니다. 한 합성 창고에서 카메라 3대의 두 시각을 각각 두 방식으로 렌더링했습니다. 구역끼리 겹치고 같은 입력을 반복해 사용합니다. 이 검사만으로 윤곽의 정확도나 새로운 카메라에서의 성능은 알 수 없습니다.

**공식 가중치와 ONNX.** 입력마다 모델의 후보 100개를 중심점과 너비·높이의 정규화 좌표 차이 합이 가장 작게 짝지었습니다. 이후 두 모델 모두 후보와 클래스의 조합 중 상위 100개에서 사람을 골라 점수 0.50을 적용했습니다. 전체 화면 12장과 확대 구역 180개에서 합치기 전 후보는 양쪽 모두 179개였고 179쌍이 모두 대응했습니다. 78 × 78 이진 윤곽에서 다른 비트는 없었습니다. 채택한 후보의 모서리 좌표 차이는 최대 0.021픽셀 미만이었습니다. 탈락한 후보까지 모두 포함하면 최대 차이가 272.91픽셀에 이릅니다. 점수가 낮은 후보는 서로 같은 물체를 가리킨다고 보기 어렵습니다.

**크기 변환의 영향.** 전체 화면 12장을 OpenCV로 축소하면 기준을 통과한 후보가 35개, PIL로 축소하면 33개였습니다. 둘 다 쌍선형 보간을 썼습니다. 같은 방식으로 축소한 입력에서는 두 모델의 후보 수가 일치했습니다. 변환본을 검사할 때는 모델에 넣는 실제 픽셀부터 맞춰야 합니다.

**CPU와 브라우저.** 한 기기에서 Chrome 159의 WASM, Chrome 159의 WebGPU와 WASM 조합, WebKit 26.4의 WASM을 확인했습니다. 환경마다 두 모델에 이미지 12장과 장당 16가지 입력을 넣어 384회 실행했습니다. 세 환경 모두 CPU와 비교해 상자 수, 정답과 일치한 위치의 집합, 상자 밖 움직임으로 고른 구역이 같았습니다. 환경별로 대응한 RF-DETR 윤곽 179쌍에서도 비트 차이는 없었습니다. 모든 실수 출력이 똑같다는 뜻은 아닙니다. 기기와 드라이버에 따라 결과는 달라질 수 있습니다.

[변환 비교 기록](../outputs/zoom-conversion.json) · [브라우저 기록](../outputs/zoom-devices.json) · [변환 검증 코드](../research/zoom_export_check.py) · [브라우저 검증 코드](../research/check-zoom-worker.cjs)

## 다른 장면 네 쌍에서 한 구역 더 보기

[**비교 화면 열기**](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1#zStudy) · [구역 선택 분포](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1&detail=maps#zStudy) · [CPU 소요 시간](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1&detail=times#zStudy) · [브라우저에서 검산](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1&detail=verify#zStudy)

**76개 시점에서 한 곳씩 더 보기.** 위 예시와 다른 합성 장면 네 쌍을 평가했습니다. YOLO26s가 이미 찾은 사람 상자 밖의 움직임을 따라갔을 때, 작은 정답 상자 2,872개 중 두 화면에서 모두 찾은 수는 **0개**였습니다. 무작위로 고르자 평균 **1.73개**였습니다. 움직임을 따라가면 양쪽에서 찾은 비율이 **0.06%p** 낮았고, 모든 크기에서 정답과 짝이 없는 예측은 이미지 100장당 **2.09개** 더 많았습니다.

[![두 화면에서 모두 찾은 상자 수와 자동 선택으로 새로 찾거나 놓친 위치](images/zoom/study.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1#zStudy)

**0개라면 사람을 전혀 찾지 못했다는 뜻일까요?** 상자 밖 움직임을 따라갔을 때 YOLO26s는 작은 상자를 A에서만 67개, B에서만 4개 찾았습니다. 양쪽에서 함께 찾은 상자가 없었습니다. 15곳을 전부 확대해도 A에서 277개, B에서 25개를 찾았고 이 중 공통으로 찾은 건 22개였습니다. 같은 움직임 규칙으로 RF-DETR Seg Nano가 양쪽에서 찾은 수는 5개였습니다. 정답 좌표가 같아도 사람의 윤곽이 다르게 보일 수 있어, 이 결과만으로 놓친 원인을 구분하기는 어렵습니다.

원본 학습 자료에서 따로 떼어 둔 합성 장면 네 쌍을 평가했습니다. 영상을 보기 전에 표본과 판정 규칙을 정했습니다. 카메라 76개 시점마다 10초부터 290초까지 20초 간격으로 15번씩 두 화면 A와 B를 비교했습니다. 같은 정답 상자를 두 화면에서 모두 찾아야 한 번으로 셉니다. 장면 1,140쌍에 정답 상자가 7,260개이고, 그중 98쌍은 정답이 없습니다. 같은 사람이 다시 등장하면 다시 셉니다.

주요 비교에는 YOLO26s 점수 0.35와 IoU 0.50을 썼습니다. 1920 × 1080 화면에서 높이가 1~47픽셀인 정답이 대상입니다. 전체 화면에서 찾은 사람의 상자 밖 움직임으로 한 구역을 고르는 방법과 15곳 중 하나를 같은 확률로 고르는 방법을 비교했습니다. 무작위 기준은 A와 B에 같은 위치를 쓰는 15가지 경우를 모두 평균해 새로 찾은 수와 놓친 수에도 소수점이 붙을 수 있습니다. 움직임 규칙은 화면별로 따로 선택합니다. 두 번째 모델은 입력 크기가 다르고 점수 기준은 0.50입니다.

| 모델 | 무작위 | 상자 밖 | 새로 일치 | 새로 놓침 | 정답 100개당 변화 | 100장당 짝 없는 예측 변화 |
| :-- | --: | --: | --: | --: | --: | --: |
| YOLO26s | 1.73 | 0 | 0 | 1.73 | −0.06 | +2.09 |
| RF-DETR Seg Nano | 2.47 | 5 | 4.6 | 2.07 | +0.09 | +1.99 |

두 변화의 분모가 다릅니다. 짝을 찾지 못한 예측은 크기와 관계없이 2,280장 전체를 기준으로 셉니다. 같은 사람에게 겹쳐 그린 상자나 위치가 부정확한 예측도 포함됩니다. 이 실험으로 실제 현장이나 사건 탐지, 낙상, 보호구, 추적 성능을 판단할 수 없습니다. 네 쌍이 시각적 특징을 공유할 수 있어 통계적 유의성을 주장하지 않습니다.

[사전 공개 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/20f345ea474883307eafb94b1c9dc2b92aaf33e5/research/zoom-plan.json) · [입력 목록](../research/zoom-inputs.json) · [구역 선택과 정답 연결](../research/zoom_rules.py) · [재집계 코드](../research/zoom_score.py)

### 한 쌍씩 빼면 결과가 달라질까요?

YOLO26s에서 상자 밖 규칙과 무작위 평균의 차이를 구했습니다. 앞의 두 변화 열은 해당 쌍만, 뒤의 두 열은 해당 쌍을 뺀 나머지 세 쌍을 합친 결과입니다. 일치 변화는 작은 정답 100개당, 짝이 없는 예측 변화는 이미지 100장당입니다.

| 장면 쌍 | 정답 | 무작위 | 상자 밖 | 일치 변화 | 짝 없는 예측 변화 | 이 쌍 제외 시 일치 변화 | 제외 시 짝 없는 예측 변화 |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| 000 / 001 | 919 | 0.6 | 0 | −0.07 | +0.65 | −0.06 | +2.57 |
| 002 / 003 | 972 | 0.47 | 0 | −0.05 | +1.13 | −0.07 | +2.43 |
| 004 / 005 | 657 | 0.67 | 0 | −0.10 | +2.07 | −0.05 | +2.09 |
| 006 / 007 | 324 | 0 | 0 | 0.00 | +4.68 | −0.07 | +1.28 |

### 같은 입력으로 비교한 여덟 가지 방식

Y는 YOLO26s, R은 RF-DETR Seg Nano입니다. AB는 양쪽, A와 B는 해당 화면에서만 일치한 작은 정답입니다. Ø는 어느 쪽에서도 찾지 못한 작은 정답입니다. U는 두 화면에서 크기와 무관하게 짝을 찾지 못한 예측 합계입니다. 정답을 보고 한 구역을 고른 경우는 사후 비교용입니다. 15곳 전체를 보면 전체 화면까지 총 16회 실행합니다. 상자를 합칠 때 전체 화면 결과를 우선합니다.

| 구역 | Y · AB | Y · A | Y · B | Y · Ø | Y · U | R · AB | R · A | R · B | R · Ø | R · U |
| :-- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| 전체 화면 | 0 | 10 | 1 | 2,861 | 248 | 0 | 3 | 0 | 2,869 | 202 |
| 중앙 | 1 | 23 | 2 | 2,846 | 275 | 1 | 16 | 1 | 2,854 | 231 |
| 무작위 평균 | 1.73 | 32.33 | 1.27 | 2,836.67 | 271.4 | 2.47 | 26.67 | 0.6 | 2,842.27 | 231.67 |
| 움직임 최대 | 0 | 55 | 3 | 2,814 | 310 | 4 | 46 | 1 | 2,821 | 274 |
| 상자 밖 움직임 | 0 | 67 | 4 | 2,801 | 319 | 5 | 59 | 0 | 2,808 | 277 |
| A·B 선택 교환 | 0 | 55 | 5 | 2,812 | 302 | 5 | 51 | 2 | 2,814 | 251 |
| 정답을 보고 선택 | 22 | 76 | 2 | 2,772 | 271 | 29 | 77 | 0 | 2,766 | 237 |
| 15곳 전체 | 22 | 255 | 3 | 2,592 | 513 | 31 | 271 | 5 | 2,565 | 577 |

이미 찾은 사람 주변을 빼자 선택 구역이 달라진 경우는 2,280장 중 YOLO26s에서 466장, RF-DETR에서 456장입니다. 이 방식에서 두 화면이 같은 구역을 고른 경우는 1,140쌍 중 각각 499쌍과 489쌍입니다.

[![전체 움직임과 상자 밖 움직임으로 15개 구역을 고른 횟수](images/zoom/tiles.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1&detail=maps#zStudy)

### 판정 기준을 바꾸면 무엇이 달라질까요?

선택한 구역을 고정하고 한 조건씩 바꿨습니다. 상자 밖 움직임으로 고른 결과에서 무작위 평균 또는 가리기 전 움직임이 가장 큰 곳의 결과를 뺐습니다. 각 칸은 작은 정답 100개당 양쪽 일치 수의 변화입니다. 가장자리 제외 조건에서는 원래의 연결을 유지하고 화면 가장자리에 닿지 않으면서 높이 12픽셀, 너비 3픽셀 이상인 상자만 셉니다.

| 조건 | 정답 | Y − 무작위 | Y − 움직임 최대 | R − 무작위 | R − 움직임 최대 |
| :-- | --: | --: | --: | --: | --: |
| 기본 | 2,872 | −0.06 | 0.00 | +0.09 | +0.03 |
| IoU 0.30 | 2,872 | −0.03 | 0.00 | +0.08 | +0.03 |
| IoU 0.70 | 2,872 | −0.04 | 0.00 | +0.02 | 0.00 |
| 점수 0.35 | 2,872 | −0.06 | 0.00 | +0.06 | +0.03 |
| 점수 0.50 | 2,872 | −0.02 | 0.00 | +0.09 | +0.03 |
| 가장자리 제외 | 1,909 | −0.09 | 0.00 | +0.13 | +0.05 |

<details>

<summary>전체 크기로 본 화면별 결과</summary>

N은 일치한 정답 수, P는 상자 정밀도, R은 상자 재현율입니다. U0은 해당 렌더링의 정답이 없는 이미지 98장에서 나온 예측 수입니다. 모델 약자는 위와 같습니다. 전체 여덟 가지 방식은 JSON에서 확인할 수 있습니다.

|  | 규칙 | A · N | A · P % | A · R % | A · U0 | B · N | B · P % | B · R % | B · U0 |
| :-- | :-- | --: | --: | --: | --: | --: | --: | --: | --: |
| Y | 전체 화면 | 2,134 | 95.52 | 29.39 | 3 | 1,685 | 91.93 | 23.21 | 43 |
| Y | 무작위 평균 | 2,254.6 | 95.11 | 31.06 | 3.4 | 1,731.47 | 91.75 | 23.85 | 43.73 |
| Y | 움직임 최대 | 2,380 | 94.44 | 32.78 | 5 | 1,778 | 91.27 | 24.49 | 48 |
| Y | 상자 밖 움직임 | 2,433 | 94.23 | 33.51 | 5 | 1,787 | 91.31 | 24.61 | 48 |
| Y | 15곳 전체 | 3,395 | 92.63 | 46.76 | 8 | 2,193 | 90.02 | 30.21 | 52 |
| R | 전체 화면 | 1,853 | 96.11 | 25.52 | 2 | 1,486 | 92.13 | 20.47 | 37 |
| R | 무작위 평균 | 2,016.07 | 95.50 | 27.77 | 2.2 | 1,566.13 | 91.97 | 21.57 | 38.2 |
| R | 움직임 최대 | 2,191 | 94.64 | 30.18 | 5 | 1,643 | 91.63 | 22.63 | 44 |
| R | 상자 밖 움직임 | 2,266 | 94.85 | 31.21 | 5 | 1,654 | 91.48 | 22.78 | 44 |
| R | 15곳 전체 | 3,555 | 91.46 | 48.97 | 5 | 2,366 | 90.62 | 32.59 | 51 |

</details>

### 한 구역을 더 보려면 얼마나 걸릴까요?

두 차례 모두 원본을 처음부터 다시 디코딩했습니다. 예열을 빼고 CPU에서 매번 72,960회 추론했습니다. 저장한 정밀도에서 기록이 달라진 화면은 **2,280장 중 0장**이었습니다. 집계에는 첫 측정을 썼습니다. 표는 밀리초 단위의 중앙값 / 95백분위수입니다. 실행 시간은 입력 변환과 추론, 상자 추출을 포함합니다. 움직임 계산과 전체 구역 선택 비용은 따로 표시합니다. 백분위수끼리 더하지 마세요. 디코딩과 입출력, 상자 합치기, 화면 그리기는 제외했습니다. 측정 장비에서 다른 작업도 함께 실행했습니다. 이 값으로 실제 카메라의 FPS를 예측할 수 없습니다.

| 실행 | 전체 | 전체 + 1 | 전체 + 15 | 움직임 | 움직임 포함 선택 |
| :-- | --: | --: | --: | --: | --: |
| YOLO26s · 1 | 33.22 / 46.44 | 69.11 / 93.33 | 571.15 / 736.63 | 3.55 / 5.11 | 3.64 / 5.19 |
| RF-DETR Seg Nano · 1 | 80.08 / 111.38 | 162.20 / 218.05 | 1,309.44 / 1,748.37 | 3.55 / 5.11 | 3.63 / 5.22 |
| YOLO26s · 2 | 32.01 / 40.07 | 66.93 / 79.24 | 554.10 / 623.00 | 3.46 / 3.99 | 3.54 / 4.10 |
| RF-DETR Seg Nano · 2 | 74.29 / 93.80 | 152.15 / 183.39 | 1,235.09 / 1,438.42 | 3.46 / 3.99 | 3.53 / 4.07 |

**집계 후 추가 점검.** 두 화면의 원본 주석을 따로 읽어 정답 상자 14,520개를 대조했습니다. OpenCV로 각 시각과 0.5초 전을 다시 찾아 디코딩한 4,560장의 해시가 순서대로 읽었을 때와 모두 같았습니다. 같은 표시 시각으로 PyAV에서 디코딩했을 때 색 채널별 차이는 255단계 기준 최대 3였습니다. 원본 파일과 시각·좌표가 맞는지 확인한 결과입니다. 모든 상자에서 사람이 뚜렷하게 보인다는 뜻은 아닙니다. 원본과 PyAV 19.1.0을 준비한 뒤 `python3 research/zoom_alignment.py work/zoom/data`로 확인할 수 있습니다.

### 영상과 모델 없이 재집계

브라우저는 파일 해시를 확인하고 모델 2종 × 선택 방식 8종 × 판정 조건 5종을 다시 계산합니다. 위치도의 점을 누르면 그 상자가 A와 B에서 어떻게 연결됐는지 알 수 있습니다. 복사한 링크에는 해당 시각 안에서만 쓰는 상자 번호가 들어갑니다. 집계 전용 링크에서는 원본 이미지를 불러오지 않습니다. 저장소 최상위에서 Python으로도 검산할 수 있습니다.

[![전체 조건 재집계와 한 시각의 합성 정답 위치도](images/zoom/recount.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1&detail=verify#zStudy)

[집계표](../outputs/zoom-results.json) · [정답과 예측 상자](../outputs/zoom-proposals.json) · [자바스크립트 검산 코드](../zoom-counts.js) · [캡처 방법](../research/capture-zoom-study.cjs)

~~~sh
python3 research/zoom_score.py --check outputs
~~~

<details>

<summary>휴대폰 화면</summary>

[![휴대폰에서 본 비교 결과](images/zoom/narrow.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1#zStudy)

</details>

측정 도중 예측값을 확인하기 전에 별도 학습 실험 계획을 고정했습니다. 이 문서의 주요 비교 기준은 그대로입니다. [후속 실험 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/679348b5d0a693cf092f12722fead82b04c90771/research/zoom-selector-plan.json)

**확대 위치를 학습하면 어떨까요?** 합성 화면에서 한 구역씩 더 봤습니다. YOLO26s가 두 화면에서 모두 찾은 작은 상자는 움직임을 따라가면 **0개**, 다른 장면에서 학습한 모델로 고르면 **2,872개 중 11개(0.38%)**였습니다. RF-DETR Seg Nano는 4개를 새로 찾고 4개를 놓쳐 합계는 **5개**로 같았습니다. [결과와 계수](selector.ko.md) · [RF-DETR이 놓친 경우](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko&detector=rf&filter=loss#slStudy) · [학습한 모델로 확대](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&policy=learned&model=1&refs=1)

## 직접 재현하기

웹 데모는 설치 없이 열립니다. 오프라인으로 쓰려면 저장소 최상위에서 Python 3.12로 다음 명령을 실행하세요. 첫 명령이 실행 파일과 모델 약 205MB를 내려받습니다. 서버는 내 기기에서만 접속할 수 있는 주소를 사용합니다.

```sh
python3 offline.py prepare --profile zoom
python3 offline.py check --profile zoom
python3 offline.py serve --profile zoom --port 8787
```

[localhost · 8787](http://127.0.0.1:8787/zoom.html?lang=ko)

선택 사항인 모델 변환 검증에는 별도 환경을 만드세요. 이전 검출기 실험과 Transformers 버전이 다릅니다. 실행할 때마다 새 결과 경로를 지정하세요. 의존성을 설치한 다음 아래 마지막 명령에서만 고정한 가중치 파일을 받습니다.

```sh
python3 -m venv work/zoom/convert-env
work/zoom/convert-env/bin/python -m pip install -r research/zoom-check-requirements.txt
work/zoom/convert-env/bin/python research/zoom_export_check.py work/zoom/conversion.json --download
```

브라우저 비교에는 별도 터미널에서 Node.js, playwright-core 1.66.0, Chrome과 호환되는 Playwright WebKit을 준비하세요. 위의 오프라인 서버를 먼저 실행해야 합니다. 비교 검사는 합성 예시로 실행합니다. 추가 조작 검사는 실제 카메라 대신 페이지 안에서 만든 영상 신호를 씁니다.

```sh
mkdir -p work/zoom
node research/check-zoom-worker.cjs > work/zoom/chrome.json
ZOOM_GPU=1 node research/check-zoom-worker.cjs > work/zoom/gpu.json
ENGINE=webkit node research/check-zoom-worker.cjs > work/zoom/webkit.json
python3 research/zoom_devices.py work/zoom/chrome.json work/zoom/gpu.json work/zoom/webkit.json work/zoom/devices.json
ZOOM_AI=1 node research/check-zoom.cjs
ENGINE=webkit ZOOM_AI=1 node research/check-zoom.cjs
```

예시를 다시 만들려면 020·021 원본 약 4.64GB와 ffprobe, 측정용 패키지가 필요합니다. 평가용 4쌍 약 20.60GB는 별도 자료이며 데모 실행에는 필요하지 않습니다. 원본 영상과 모델은 공개 사이트에 올리지 마세요.

```sh
python3 -m pip install -r research/zoom-measure-requirements.txt
python3 research/warehouse_source.py work/warehouse/data --download
python3 research/zoom_examples.py work/warehouse/data work/zoom-examples.json
```

네 쌍의 CPU 측정을 반복하려면 위의 zoom 프로필과 측정용 패키지를 준비하고 ffprobe를 설치하세요. 아래 명령은 합성 영상 등 약 20.60GB를 내려받고 두 차례 전체 측정을 수행합니다. 새 결과 폴더를 사용하세요. 장비에 따라 소요 시간과 시간 기록의 해시가 달라집니다.

~~~sh
python3 research/zoom_source.py work/zoom/data --download
python3 research/zoom_measure.py work/zoom/data work/zoom/run-a
python3 research/zoom_measure.py work/zoom/data work/zoom/run-b
python3 research/zoom_score.py --runs work/zoom/run-a work/zoom/run-b --data work/zoom/data --out work/zoom/recount
python3 research/zoom_score.py --check work/zoom/recount
~~~

## 출처와 사용 조건

[평가 자료 네 쌍과 정답 상자](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train) · Warehouse_000–007 · MTMC_Tracking_2026 · CC BY 4.0

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · Warehouse_020 / 021 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

프로젝트 코드는 Apache-2.0입니다. 합성 영상에서 장면을 골라 확대·축소하고 블록별 밝기를 구한 뒤 모델 출력을 표시했습니다. 원본과 정답 상자는 CC BY 4.0입니다. 가중치는 별도로 받습니다. RF-DETR Seg Nano와 ONNX 변환본은 Apache-2.0, YOLO26s는 AGPL-3.0입니다. 검출기 가중치는 별도입니다. 선택 기능에 사용하는 [자체 학습 계수](../outputs/zoom-weights.json)는 Apache-2.0으로 함께 제공합니다.

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [출처와 편집 내역](../media/SOURCES.ko.md) · [기술 노트](warehouse.ko.md) · [저장소](../README.ko.md)

구역 선택과 해상도 관련 연구 · [ROI-Gated SAHI](https://arxiv.org/abs/2608.23923) · [When Does Sliced Inference Pay Off?](https://arxiv.org/abs/2611.12657)
