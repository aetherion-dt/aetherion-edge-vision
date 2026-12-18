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

## 자동으로 구역을 고르는 규칙은 따로 평가합니다

새 영상을 보기 전에 학습용으로 공개된 다른 합성 장면 4쌍을 이번 평가용으로 따로 정하고, 비교 방식과 추출 시각을 고정했습니다. 이미 찾은 상자 밖 움직임을 따라 한 번만 확대하면 무작위로 한 곳을 고를 때보다 두 렌더링에서 공통으로 찾는 1~47픽셀 높이의 정답이 늘어날까요? 무작위 기준은 두 화면에서 같은 위치를 쓰는 15가지 경우를 모두 평균합니다. 자동 규칙은 정답을 보지 않습니다. 정답을 보고 고르는 별도 비교 기준은 실제 탐지에 쓸 수 없습니다.

계획에는 카메라 시점 76개, 시점당 15개 시각, 시각마다 두 렌더링, 독립적인 CPU 재실행이 포함됩니다. 이 페이지의 020·021 예시와 평가 자료를 분리했습니다. 실제 현장이나 쓰러짐·안전모·화재·추적 성능을 검증하는 실험은 아닙니다. 이 갤러리에는 새 평가 장면을 싣지 않았습니다.

[사전 공개 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/20f345ea474883307eafb94b1c9dc2b92aaf33e5/research/zoom-plan.json) · [입력 목록](../research/zoom-inputs.json) · [구역 선택과 정답 연결](../research/zoom_rules.py) · [재집계 코드](../research/zoom_score.py)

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

## 출처와 사용 조건

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val) · MTMC_Tracking_2026 · Warehouse_020 / 021 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

프로젝트 코드는 Apache-2.0입니다. 합성 영상에서 장면을 골라 확대·축소하고 블록별 밝기를 구한 뒤 모델 출력을 표시했습니다. 원본과 정답 상자는 CC BY 4.0입니다. 가중치는 별도로 받습니다. RF-DETR Seg Nano와 ONNX 변환본은 Apache-2.0, YOLO26s는 AGPL-3.0입니다. 저장소에 가중치를 포함하지 않습니다.

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [출처와 편집 내역](../media/SOURCES.ko.md) · [기술 노트](warehouse.ko.md) · [저장소](../README.ko.md)
