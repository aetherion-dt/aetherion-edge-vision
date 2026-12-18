[English](selector.md) · [**한국어**](selector.ko.md) · [日本語](selector.ja.md)

# 어디를 확대할지 학습할 수 있을까요?

[**두 방법 비교**](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko) · [새로 찾은 경우](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko&filter=gain#slStudy) · [RF-DETR이 놓친 경우](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko&detector=rf&filter=loss#slStudy) · [검출기 바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko&detector=rf) · [장면에 적용](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&policy=learned&model=1&refs=1)

> 연구·교육용입니다. 실험에 쓴 이미지는 모두 합성입니다. 실제 안전 판정에 쓰지 마세요.

**한 곳만 확대할 수 있다면 어디를 봐야 할까요?** 합성 영상의 작은 정답 상자 2,872개 중 YOLO26s가 양쪽 화면에서 모두 찾은 수는 움직임을 따라가면 **0개**, 다른 장면에서 학습한 모델로 고르면 **11개(0.38%)**였습니다. 여전히 **2,861개**는 한쪽 이상에서 놓쳤습니다. 모든 크기를 합치면 정답과 짝이 없는 예측은 이미지 100장당 **0.75개** 줄었습니다. RF-DETR Seg Nano의 합계는 **5개**로 같았습니다. 학습 모델이 고른 위치에서 4개를 새로 찾는 대신 앞서 찾았던 4개를 놓쳤습니다.

[![추가로 찾은 상자와 놓친 상자, 같은 시각의 카메라 위치도](images/selector/compare.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko)

**상자 높이에 따라 결과가 달랐습니다.** YOLO26s가 양쪽에서 찾은 수는 1~47픽셀에서 11개, 48~95픽셀에서 30개 늘고 96픽셀 이상에서는 27개 줄었습니다. 전체 7,260개를 기준으로 보면 **14개 더 찾았습니다**. RF-DETR Seg Nano의 변화는 같은 순서로 0개, 67개 증가, 36개 감소였습니다. 사전에 정한 주요 평가 대상은 작은 상자였습니다. 다른 크기에서는 무엇을 놓치는지도 확인했습니다.

YOLO26s가 새로 찾은 경우나 RF-DETR이 새로 놓친 경우를 열어 보세요. 카메라와 시각을 고르고 위치도에서 작은 정답 상자를 누르세요. 위치도는 기록된 좌표로 그렸습니다. A와 B를 오가며 확대할 곳을 바꾸면 다른 상자에 미치는 영향도 보입니다. 이 화면은 저장한 CPU 예측을 이용해 구역 선택과 집계를 브라우저에서 다시 계산합니다. 영상이나 검출기 가중치를 받지 않습니다. 선택한 시각의 링크를 복사하거나 표를 CSV로 저장할 수 있습니다.

<details>

<summary>휴대폰 화면</summary>

[![휴대폰에서 15곳 중 한 곳 선택](images/selector/mobile.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko#slStudy)

</details>

합성 창고 장면마다 A와 B 두 가지 화면을 만들었습니다. 같은 정답 상자에 두 화면 모두에서 사람 예측이 대응해야 일치로 셉니다. 다른 시각에 다시 등장하면 새로 셉니다. 크기는 원본 이미지에서 실제로 보이는 사람의 높이로 정의했습니다. 주요 비교 대상은 높이 1~47픽셀입니다. 정답과 예측이 겹친 면적을 합친 면적으로 나눈 값(IoU)이 0.50 이상일 때 한 쌍으로 연결하고 각 상자는 한 번만 씁니다.

| 검출기 | 움직임 | 학습 | 새로 일치 | 새로 놓침 | 순변화 | 정답 100개당 차이 | 이미지 100장당 잔여 예측 차이 |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 0 | 11 | 11 | 0 | +11 | +0.38 | −0.75 |
| RF-DETR Seg Nano | 5 | 5 | 4 | 4 | 0 | 0.00 | −0.83 |

주요 비교는 YOLO26s의 점수 기준을 0.35로 고정했습니다. 입력 크기와 점수 기준이 다른 RF-DETR Seg Nano는 0.50에서 따로 확인했습니다. 한 행 안에서 선택 방식이 달라졌을 때의 변화를 보세요. 새로 찾거나 놓친 수는 같은 정답을 대조한 값입니다. 마지막 열이 양수이면 크기를 가리지 않고 정답과 짝을 찾지 못한 예측이 늘었습니다. 중복 상자나 주석의 한계도 이 수치에 영향을 줄 수 있습니다.

## 나머지 세 쌍으로만 학습

원본 학습 자료에 속한 카메라 76개 시점에서 각각 15개 시각을 뽑고 두 가지 화면을 사용했습니다. 매번 장면 한 쌍의 전체 카메라와 이전 프레임까지 평가용으로 분리한 뒤 나머지 세 쌍으로만 모델을 학습했습니다. 모든 이미지는 평가에 한 번씩 들어갑니다. 총 1,140쌍 중 98쌍에는 보이는 사람이 없습니다. 네 쌍은 비슷한 환경의 합성 장면입니다. 다른 구조의 창고에서 같은 결과가 나올지는 알 수 없고 실제 카메라에서의 성능도 확인하지 않았습니다.

| 검출기 | 평가 장면 | 작은 정답 상자 | 움직임 | 학습 | 새로 일치 | 새로 놓침 | 순변화 | 정답 100개당 차이 | 이미지 100장당 잔여 예측 차이 |
| :-- | :-- | --: | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 000 / 001 | 919 | 0 | 6 | 6 | 0 | +6 | +0.65 | −0.53 |
| YOLO26s | 002 / 003 | 972 | 0 | 2 | 2 | 0 | +2 | +0.21 | +0.67 |
| YOLO26s | 004 / 005 | 657 | 0 | 3 | 3 | 0 | +3 | +0.46 | −1.23 |
| YOLO26s | 006 / 007 | 324 | 0 | 0 | 0 | 0 | 0 | 0.00 | −2.04 |
| RF-DETR Seg Nano | 000 / 001 | 919 | 4 | 5 | 4 | 3 | +1 | +0.11 | +1.23 |
| RF-DETR Seg Nano | 002 / 003 | 972 | 0 | 0 | 0 | 0 | 0 | 0.00 | −0.17 |
| RF-DETR Seg Nano | 004 / 005 | 657 | 0 | 0 | 0 | 0 | 0 | 0.00 | −1.40 |
| RF-DETR Seg Nano | 006 / 007 | 324 | 1 | 0 | 0 | 1 | −1 | −0.31 | −3.15 |

## 위치만 알아도 같은 결과가 나올까요?

YOLO26s에서 위치만 학습하면 작은 정답 상자 **2개**, 움직임과 상자 수만 학습하면 **8개**가 양쪽에서 일치했습니다. 전체 단서를 쓴 모델은 **2,280장 중 2,066장**에서 움직임 규칙과 다른 구역을 골랐습니다. A와 B에서 같은 구역을 고른 경우는 **1,140쌍 중 769쌍**이었습니다. 비슷한 카메라 구도가 반복되면 한 곳만 골라도 유리할 수 있습니다. 움직임의 효과를 판단할 때는 각 장면의 결과도 살펴보세요.

| 검출기 | 선택 | 1–47 px | 48–95 px | 96+ px | 남은 예측 | 빈 화면에서 | 양쪽 같은 구역 | 바뀐 선택 |
| :-- | :-- | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 전체 화면만 | 0 | 140 | 1,457 | 248 | 46 | — | — |
| YOLO26s | 무작위 평균 | 1.73 | 165.93 | 1,482.2 | 271.4 | 47.13 | — | — |
| YOLO26s | 움직임 규칙 | 0 | 185 | 1,521 | 319 | 53 | 499 | — |
| YOLO26s | 위치만 | 2 | 182 | 1,492 | 292 | 47 | 1,140 | 2,102 |
| YOLO26s | 움직임과 상자만 | 8 | 212 | 1,501 | 311 | 49 | 405 | 1,898 |
| YOLO26s | 학습 정답 이동 | 0 | 140 | 1,459 | 252 | 46 | 1,031 | 2,204 |
| YOLO26s | 학습 모델 | 11 | 215 | 1,494 | 302 | 47 | 769 | 2,066 |
| RF-DETR Seg Nano | 전체 화면만 | 0 | 84 | 1,282 | 202 | 39 | — | — |
| RF-DETR Seg Nano | 무작위 평균 | 2.47 | 122.13 | 1,329.53 | 231.67 | 40.4 | — | — |
| RF-DETR Seg Nano | 움직임 규칙 | 5 | 130 | 1,393 | 277 | 49 | 489 | — |
| RF-DETR Seg Nano | 위치만 | 2 | 148 | 1,355 | 251 | 39 | 1,140 | 2,105 |
| RF-DETR Seg Nano | 움직임과 상자만 | 8 | 174 | 1,364 | 264 | 45 | 378 | 1,569 |
| RF-DETR Seg Nano | 학습 정답 이동 | 0 | 85 | 1,287 | 208 | 39 | 952 | 2,174 |
| RF-DETR Seg Nano | 학습 모델 | 5 | 197 | 1,357 | 258 | 39 | 850 | 2,039 |

처음 세 수치는 각 높이 구간에서 양쪽 화면 모두 일치한 수입니다. 전체 정답은 순서대로 2,872개, 1,998개, 2,390개입니다. 남은 예측은 2,280장 전체에서 정답과 짝이 없는 예측 수이고, 다음 열은 그중 빈 화면 196장에 해당하는 값입니다. 마지막 두 열은 양쪽 화면에서 같은 위치를 고른 횟수와 움직임 규칙에서 바뀐 횟수입니다. 무작위 선택은 양쪽이 함께 고른 15가지 위치의 평균입니다. 학습 정답 이동은 15개 위치를 순환하며 일곱 칸씩 어긋나게 학습한 대조 조건입니다.

[![구역 선택 분포와 놓친 이유, 대조군 수치](images/selector/folds.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko)

## 확대 위치를 바꾸면 찾을 수 있었을까요?

학습 모델로 구역을 고른 YOLO26s가 한쪽 이상에서 놓친 작은 정답 상자는 **2,861개**입니다. 그중 **11개**는 양쪽에서 같은 구역을 골라 찾을 수 있는 위치가 하나 이상 있었습니다. **2,592개**는 어느 구역을 골라도 양쪽에서 모두 놓쳤습니다. 각 정답을 하나씩 따로 확인한 결과입니다. 두 사람을 각각 찾으려면 서로 다른 위치를 확대해야 할 수 있어, 한 번에 되찾을 수 있는 수로 합산할 수 없습니다.

| 검출기 | 놓친 수 | 같은 구역 가능 | 서로 다른 구역 필요 | A에서만 | B에서만 | 둘 다 불가 |
| :-- | --: | --: | --: | --: | --: | --: |
| YOLO26s | 2,861 | 11 | 0 | 255 | 3 | 2,592 |
| RF-DETR Seg Nano | 2,867 | 25 | 1 | 271 | 5 | 2,565 |

## 구역을 고를 때 쓰는 정보

두 방법 모두 전체 이미지를 먼저 보고, 겹치는 5 × 3개 구역 중 한 곳을 480 × 480픽셀로 잘라 추가 분석합니다. 움직임 규칙은 전체 화면에서 검출한 사람 상자와 주위 6픽셀을 제외하고 0.5초 전과 밝기 차이가 가장 큰 곳을 고릅니다. 학습 모델은 구역을 분석하기 전에 A와 B를 한 화면씩 따로 봅니다. 정답, 반대편 화면, 이후 프레임, 확대 후 예측은 선택에 사용하지 않습니다.

구역마다 정수 67개를 씁니다. 위치 표시 15개에 영상에서 구한 값 13개를 더합니다. 이 13개는 전체·남은 부분·제외한 부분의 움직임을 각 세 값으로 요약한 9개와 높이별로 예측 상자의 중심을 센 4개입니다. 여기에 세 행 각각에 해당하는 13개씩의 조합 항 39개를 더합니다. 점수는 순위에만 쓰며 동점이면 화면 중앙에 가까운 곳, 그다음으로 번호가 작은 곳을 고릅니다.

학습할 때만 양쪽 화면에서 같은 구역을 하나씩 시험합니다. 전체 화면만 썼을 때보다 양쪽에서 더 찾은 작은 상자 수를 두 입력의 학습 목표로 둡니다. 이미지마다 15개 구역의 평균을 빼고 15를 곱해 정수로 만듭니다. 학습 행 수를 N으로 두고 λ = 14,400 × N인 릿지 회귀를 풉니다. 정규방정식을 정확한 유리수로 풀어 계수에 10⁹을 곱한 뒤 가장 가까운 정수로 반올림합니다. 가운데 값이면 짝수를 고릅니다. 정수 내적 15개로 순위를 정합니다. 선택 가능한 모든 경우를 비교하기 위해 오프라인에서는 전 구역을 계산했습니다. 2회는 선택한 방식의 검출기 호출 수이며 지연 시간은 별도로 측정해야 합니다.

## 다른 장면에서 직접 실행하기

[RF-DETR Seg Nano · WASM / WebGPU](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&policy=learned&model=1&refs=1) · [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&policy=learned&model=0&refs=1) · [내 동영상](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&view=local&input=file&start=learned&model=0) · [카메라](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&view=local&input=camera&start=learned&model=0) · [기존 실험](zoom.ko.md)

평가를 마친 뒤 네 쌍을 모두 써서 검출기별로 구역 선택 모델을 새로 학습했습니다. 이 계수는 별도 확대 데모에서만 사용합니다. 처음에는 020·021 예시에 저장해 둔 검출 결과를 보여줍니다. **AI 직접 실행**을 누르면 현재 기기에서 검출기를 돌립니다. 아래 캡처는 브라우저에서 WASM으로 실행한 화면입니다. 예시의 예측값은 위 표에 들어가지 않습니다.

[![다른 합성 이미지에서 브라우저가 WASM으로 실행한 RF-DETR Seg Nano와 구역 선택 결과](images/selector/run.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&policy=learned&model=1&refs=1)

로컬로 시험하려면 사용 권한이 있는 영상을 고르거나 직접 카메라 연결을 허용하세요. 이전 화면과 비교할 수 있도록 영상을 먼저 재생하세요. 이 선택 방식에는 움직임 값과 전체 화면 검출 결과가 필요합니다. 영상은 브라우저 안에서 처리합니다. 실행 파일과 모델 가중치를 받기 위해 네트워크에 연결할 수 있습니다. **사용 종료**를 누르면 카메라 연결을 끊습니다.

### 브라우저에서도 같은 곳을 골랐을까요?

한 컴퓨터에서 아래 환경별로 예시 12장에 두 검출기를 실제로 실행했습니다. 전체 화면과 고른 한 구역의 검출 결과를 받아 총 144개 출력을 확인했습니다. 오른쪽 네 열은 저장한 CPU 결과와 다른 이미지 수입니다. 구역별 순위 점수 15개 중 하나라도 다른지, 선택 구역이 다른지, 일치한 정답의 구성이 다른지, 짝을 찾지 못한 예측 수가 다른지를 각각 셉니다. 0이면 그 항목이 일치했다는 뜻입니다. 상자의 세부 좌표는 달라질 수 있습니다. WebGPU는 WASM과 함께 동작할 수 있습니다.

| 브라우저 | 검출기 | 실행 환경(장) | 순위 점수 | 선택 구역 | 일치한 정답 집합 | 남은 예측 수 |
| :-- | :-- | :-- | --: | --: | --: | --: |
| Chrome 159.0.8154.112 | YOLO26s | WASM (12) | 0 | 0 | 0 | 0 |
| Chrome 159.0.8154.112 | RF-DETR Seg Nano | WASM (12) | 0 | 0 | 0 | 0 |
| Chrome 159.0.8154.112 · GPU 요청 | YOLO26s | WebGPU + WASM (12) | 0 | 0 | 0 | 0 |
| Chrome 159.0.8154.112 · GPU 요청 | RF-DETR Seg Nano | WebGPU + WASM (12) | 0 | 0 | 0 | 0 |
| WebKit 26.4 | YOLO26s | WASM (12) | 0 | 0 | 0 | 0 |
| WebKit 26.4 | RF-DETR Seg Nano | WASM (12) | 0 | 0 | 0 | 0 |

[실행 결과와 순위 점수](../outputs/zoom-choice-devices.json) · [선택별 검증 코드](../research/zoom_choice_devices.py)

## 재현과 검산

입력 수를 확인한 뒤 측정 도중에 추가 실험 계획을 고정했습니다. 이때 검출 결과는 아직 확인하지 않았습니다. 두 번 반복한 앞 실험의 첫 번째 실행을 사용합니다. 브라우저에서는 파일 해시를 확인한 다음 검출기 2종과 양쪽 화면에서 학습 방식 4종의 선택을 독립적으로 다시 계산합니다. 정수 점수 273,600개를 순서대로 SHA-256 해시로 대조합니다. 평가용으로 분리한 쌍을 학습에서 제외한 계수만 사용합니다.

[고정 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/679348b5d0a693cf092f12722fead82b04c90771/research/zoom-selector-plan.json) · [검출 상자와 움직임](../outputs/zoom-proposals.json) · [평가별 계수와 결과](../outputs/zoom-selector.json) · [데모용 계수](../outputs/zoom-weights.json)

[학습 코드](../research/zoom_selector.py) · [브라우저 순위 계산](../zoom-route.js) · [독립 재계산](../selector-counts.js) · [검사 코드](../test_zoom_selector.py) · [화면 캡처](../research/capture-selector.cjs)

`outcomes`는 각 값을 15로 나누면 됩니다. 세 높이 구간마다 양쪽 일치, A만, B만, 양쪽 불일치, 새로 일치, 새로 놓침 순서입니다. 새로 찾거나 놓친 수는 각 행을 `residual`과 비교한 값입니다. 마지막 네 값은 A·B에서 짝을 찾지 못한 예측 수와 그중 빈 화면에 해당하는 수입니다. 다른 집계 배열은 그대로 읽습니다. 구역은 왼쪽 위부터 오른쪽 아래까지 행 순서입니다.

저장소 최상위에서 Python 3.12로 실행하세요. 첫 명령에는 검출기나 추가 패키지가 필요 없습니다. 다시 학습할 때는 새 환경에 NumPy를 설치합니다. 마지막 명령은 두 파일을 새 폴더에만 기록하므로 기존 결과를 덮어쓰지 않습니다.

~~~sh
python3 research/zoom_selector.py --check
python3 -m venv work/selector/fit
work/selector/fit/bin/python -m pip install numpy==2.2.6
work/selector/fit/bin/python research/zoom_selector.py --refit
work/selector/fit/bin/python research/zoom_selector.py --out work/selector/rebuilt
~~~

확대 실험 안내에 따라 오프라인 서버를 시작하고 Node.js와 호환 브라우저를 준비한 뒤 다른 터미널에서 검사하세요. 캡처 명령도 합성 예시에서 브라우저 추론을 직접 실행합니다.

~~~sh
node research/check-selector.cjs
ENGINE=webkit node research/check-selector.cjs
ZOOM_AI=1 node research/check-zoom.cjs
ENGINE=webkit ZOOM_AI=1 node research/check-zoom.cjs
node research/capture-selector.cjs http://127.0.0.1:8787/
~~~

~~~sh
mkdir -p work/selector
ZOOM_ROUTE=1 node research/check-zoom-worker.cjs > work/selector/chrome.json
ZOOM_ROUTE=1 ZOOM_GPU=1 node research/check-zoom-worker.cjs > work/selector/gpu.json
ZOOM_ROUTE=1 ENGINE=webkit node research/check-zoom-worker.cjs > work/selector/webkit.json
python3 research/zoom_choice_devices.py --records work/selector/chrome.json work/selector/gpu.json work/selector/webkit.json --out work/selector/local-check.json
python3 research/zoom_choice_devices.py --check
~~~

## 코드·계수·원본 출처

프로젝트 코드와 자체 학습한 선형 선택 모델의 계수는 Apache-2.0으로 공개합니다. 평가용과 데모용 계수를 구분해 제공합니다. 외부 검출기 가중치는 포함하지 않습니다. RF-DETR Seg Nano와 ONNX 변환본에는 Apache-2.0, YOLO26s에는 AGPL-3.0이 명시돼 있습니다. 합성 영상과 정답 상자는 CC BY 4.0 저작자 표시를 유지합니다. 움직임을 요약하고 상자 좌표를 변환했으며 식별자를 제거하고 위치도를 다시 그렸습니다. 실행 예시는 별도의 합성 장면 일부에 예측 윤곽을 겹쳐 표시했습니다.

[NVIDIA Physical AI Smart Spaces · 000–007](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/train) · [020/021](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [출처와 편집 내역](../media/SOURCES.ko.md) · [Apache-2.0](../LICENSE)

한 번 더 검출할 때 어디를 볼지 다룬 연구입니다. 여기서는 별도의 선형 모델을 설계했습니다. 아래 논문의 시스템을 재현하거나 논문에 보고된 수치와 비교하지 않았습니다.

[DenseScout](https://arxiv.org/abs/2604.25300) · [ROI-Gated SAHI](https://arxiv.org/abs/2608.23923) · [When Does Sliced Inference Pay Off?](https://arxiv.org/abs/2611.12657)

[전체 데모](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko) · [저장소](../README.ko.md)
