# 매번 같은 곳에 찍힌 관절도 틀릴 수 있을까요?

[English](pose-check.md) · **한국어** · [日本語](pose-check.ja.md)

[비교선 움직이기](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&detail=1&lang=ko)　·　[나란히 보기](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&layout=trio&detail=1&lang=ko)　·　[검증 차트](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=labels&lang=ko)　·　[영상으로 실험](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&clip=hall&lang=ko)

> **연구 공개판입니다. 실제 안전 판정이나 긴급 경보에 사용하지 마세요.**

[같은 사진에서 브라우저의 픽셀 읽기 설정만 바꿔 보기](pixels.ko.md)

**열차 문 옆, 뒤쪽 승객의 한쪽 어깨에 비교선을 맞춰 보세요.** 왼쪽과 오른쪽 모델을 바꾸거나 **나란히**를 눌러 셋을 한 번에 비교할 수 있습니다. **표시만 2.5배**로 확대하면 모양을 자세히 볼 수 있습니다. 모델에 넣을 영역까지 바꾸려면 실행 설정에서 **중앙 확대**를 선택하세요.

<picture>
  <source media="(max-width: 640px)" srcset="images/pose-check/phone.ko.jpg">
  <img src="images/pose-check/live.ko.jpg" alt="Chrome에서 역 통로를 확대했습니다. 넓은 화면은 직접 실행한 결과이며 휴대폰 화면은 저장된 뼈대입니다." width="100%">
</picture>

<sub>Chrome · 넓은 화면은 WebGPU + WASM 직접 실행 · 좁은 화면은 WASM 저장 결과 · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [장면 발췌·확대·결과 표시](../media/SOURCES.ko.md)</sub>

## 이 기기에서 직접 실행하기

1. **미리 계산**은 Chrome의 WASM으로 저장한 예시입니다. [건축 작업](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&photo=site&lang=ko)·[원거리 공사 현장](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&photo=slab&lang=ko)·[연출된 넘어짐](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&photo=forward&lang=ko)도 살펴보세요. 표시가 없어도 현장에 사람이 없다고 단정할 수는 없습니다.
2. 실행 설정에서 모델을 고른 뒤 **선택한 모델 실행**을 누릅니다. RF 가중치만 약 163MB입니다. 메모리가 부족하면 YOLO 하나와 WASM으로 시작하세요. 위 화면은 4픽셀 검사를 켜고 같은 사진을 세 모델에 다섯 번씩, 총 15번 넣은 결과입니다.
3. **내 동영상**이나 **웹캠**에는 처리 권한이 있는 영상만 쓰세요. 개인 입력은 뼈대 보기로 시작하며 얼굴 관절은 표시하지 않습니다. 사람별 식별자를 남기지 않고 원본은 탭 안에서만 처리합니다. 실행 파일과 모델은 Hugging Face와 jsDelivr에서 받을 수 있습니다. 종료하면 입력 연결을 끊고 결과를 지웁니다. 탭을 숨길 때도 개인 입력이 종료됩니다.

![WASM 저장 예시. 같은 역 통로를 본 세 모델.](images/pose-check/three.ko.jpg)

위 예시의 **3/4, 2/2, 7/9**에서 분모는 검사 대상 자세 수이고, 분자는 그중 세 방향 이상에서 같은 위치에 다시 잡힌 수입니다. 뒤쪽 승객을 모두 놓쳐도 2/2가 나올 수 있습니다. 이 사진에는 정답 주석이 없습니다. 같은 장면을 쓰지만 모델마다 입력 크기와 점수의 뜻이 다릅니다. 영상은 처리 속도에 따라 중간 프레임을 건너뛸 수 있고, 같은 JPEG도 브라우저에 따라 픽셀 값이 달라질 수 있습니다.

## 여러 번 잡힌 자세는 정답과 얼마나 맞았을까요?

모델 실행에 앞서 판정 기준을 공개했습니다. **COCO val2017**에서 몸통 네 곳에 주석이 있는 사진 246장과 사람 주석이 없는 사진 50장을 골랐습니다. 95장에는 측정 대상이 여러 명 있습니다. 대상 469명 중 한 관절 이상 가려진 경우는 153명, 주석 상자의 높이가 120픽셀 미만인 경우는 95명입니다. 두 조건은 겹칠 수 있고, 픽셀 높이만으로 거리를 알 수는 없습니다.

- **검사 대상**은 사람 점수 0.25 이상, 양쪽 어깨와 골반 네 점의 점수가 각각 0.30 이상인 자세입니다. 상자의 IoU가 0.50 이상인 쌍을 일대일로 연결합니다. 남은 후보 중 같은 기준으로 주석이 불완전한 사람하고만 겹치는 것은 제외합니다.
- **반복 일치**는 사진을 상하좌우로 4픽셀씩 옮겼다 좌표를 되돌렸을 때 세 방향 이상에서 위치가 맞는 경우입니다. 네 점의 거리 오차를 제곱해 평균한 뒤 제곱근을 구합니다. 이 값이 처음 예측한 상자의 긴 변의 10% 이내여야 합니다.
- **정답 일치**는 정답 좌표와 비교합니다. 허용 거리는 정답 상자 긴 변의 10%입니다. 후보를 추린 뒤에도 처음 연결한 짝을 유지합니다. 비교를 위해 모델별로 사진 전체에서 같은 수의 자세를 사람 점수가 높은 순으로 골랐습니다.

| 원본 크기 | 남긴 수 | 이동 검사로 고른 정답 | 점수순으로 고른 정답 | 차이 | 95% 부트스트랩 구간 |
|---|---:|---:|---:|---:|---:|
| YOLO11n Pose | 447 | 394 | 393 | +1 | [−3, +7] |
| YOLO26n Pose | 442 | 399 | 400 | −1 | [−6, +3] |
| RF-DETR Keypoint Preview | 586 | 411 | 410 | +1 | [−6, +8] |

![RF-DETR의 이동 검사와 점수순 선별 차이. 구간에 0이 포함됩니다.](images/pose-check/audit.ko.jpg)

**세 모델 모두 개선 여부가 분명하지 않습니다.** 사진 단위로 5,000번 복원 추출하고 매번 남길 수를 다시 정했습니다. 그래서 한 번 실행하는 방식을 기본으로 유지합니다. RF에서 네 방향 모두 일치한 예측 510건도 정답 기준을 충족한 것은 389건이었습니다. 21건은 관절 오차가 컸고 100건은 짝이 되는 정답 상자가 없었습니다. 주석 누락과 중복 검출 가능성이 있어 이 100건을 모두 오탐으로 볼 수는 없습니다.

RF의 **411건**은 정답 몸통 **469개** 중 찾은 수이자, 남긴 예측 **586건** 중 맞힌 수입니다. 무엇을 분모로 삼느냐에 따라 다른 질문에 답합니다. 차트에서 허용 오차를 5%로 좁히거나 가로와 세로를 절반으로 줄였다 복원한 결과도 살펴보세요. 이 프로젝트가 앞서 사용한 900장은 제외했지만 모델 학습에 쓰인 사진이 있을 수 있습니다. 공식 COCO AP와는 다른 지표로, 현장 성능이나 넘어짐 재현율, 모델 순위를 말해 주지 않습니다.

## 수치 재계산과 오프라인 실행

[사전 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/04c083b8d4cc64371e1f0cbb5704acc58b1b9eed/research/torso-plan.json) · [실행 검증](../research/torso-runs.json) · [순위와 건수](../research/torso-records.json) · [집계](../outputs/torso-check.json) · [화면 캡처](../research/capture-torso.cjs)

사진이나 가중치를 받기 전에 공개한 순위와 건수로 집계를 다시 계산할 수 있습니다. Python 3.12.11, NumPy 2.2.6, Node.js 25를 썼습니다. CPU에서 각각 8,880회씩 두 차례 추론했고 순위 기록과 출력 해시가 일치했습니다.

~~~sh
python research/torso_score.py
python -m unittest test_torso
node research/check-torso-core.cjs
~~~

아래 라이선스를 검토한 뒤 인터넷에 연결한 상태에서 **prepare**를 한 번 실행하세요. 다음 두 명령은 오프라인에서도 가능합니다. [127.0.0.1:8787](http://127.0.0.1:8787/browser.html?study=torso&lang=ko)에서 확인하세요. 서버는 이 컴퓨터에서만 열리며 평가용 사진 캐시는 제공하지 않습니다.

~~~sh
python research/torso_offline.py prepare
python research/torso_offline.py check
python research/torso_offline.py serve --port 8787
~~~

Chrome은 Playwright Core 1.66.0, WebKit 26.4는 Playwright 1.59.1 드라이버로 확인했습니다. 브라우저에 맞는 버전으로 다른 터미널에서 실행하세요. 가상 카메라로 파일과 영상 입력 해제, 시점 이동, 모델 간 같은 입력 사용을 확인합니다.

~~~sh
node research/check-torso.cjs http://127.0.0.1:8787/
node research/check-torso-live.cjs http://127.0.0.1:8787/
GPU=1 node research/check-torso-live.cjs http://127.0.0.1:8787/
ENGINE=webkit node research/check-torso-live.cjs http://127.0.0.1:8787/
~~~

전체 실험은 앞서 받은 가중치와 macOS arm64용 `opencv-python-headless==4.12.0.88`, ONNX Runtime 1.32.0, NumPy 2.2.6 환경에서 실행합니다. 아래 명령은 RF 변환용 환경을 따로 만들고 원본 주석과 선정 사진을 받은 뒤 두 차례의 실행 기록을 비교합니다. 임시 폴더는 비공개로 관리하세요. 장비나 라이브러리에 따라 해시가 달라질 수 있으며 하나라도 일치하지 않으면 검증을 멈춥니다.

~~~sh
set -eu
umask 077
LAB=$(mktemp -d)
python research/torso_data.py --cache "$LAB" --fetch
python -m venv "$LAB/tools"
EX="$LAB/tools/bin/python"
"$EX" -m pip install -r research/torso-export.txt
CK="$LAB/rf-detr-keypoint-preview-xlarge.pth"
curl --fail --location --proto '=https' --proto-redir '=https' \
  https://repo.roboflow.com/rfdetr/rf-detr-keypoint-preview-xlarge.pth -o "$CK"
"$EX" -I -B research/torso_export.py "$CK" "$LAB/graph"
RF="$LAB/graph/rfdetr-keypoint-preview.onnx"
"$EX" -I -B research/torso_layout.py "$RF" work/offline/torso.safetensors
node research/check-torso-core.cjs work/offline/torso.safetensors
python research/torso_parity.py "$CK" --onnx "$RF" --export-python "$EX"
for pass in a b
do
  python research/torso_collect.py "$LAB/$pass.json" --cache "$LAB" --rf "$RF"
done
python research/torso_score.py --input "$LAB/a.json" --repeat "$LAB/b.json"
~~~

## 코드·가중치·사진 이용 조건

- 이 프로젝트의 자체 코드는 [Apache-2.0](../LICENSE), [ONNX Runtime Web 1.31.1](https://github.com/microsoft/onnxruntime/blob/main/LICENSE)은 MIT입니다. [두 YOLO 모델](camera-lab.ko.md)의 가중치에는 별도로 AGPL-3.0이 적용됩니다.
- Roboflow, Inc.의 [RF-DETR Keypoint Preview](https://rfdetr.roboflow.com/latest/learn/run/keypoints/)는 [Apache-2.0](https://github.com/roboflow/rf-detr)입니다. 1.13.2에서 ONNX로 변환한 뒤 초기값 텐서 538개의 내용을 빼고 [복원 방법](../outputs/torso-layout.json)을 공개했습니다. 브라우저가 [mnmly의 FP32 변환본](https://huggingface.co/mnmly/rfdetr-keypoint-preview-mlx-fp32/tree/ce617da80eed70b765b07b0a9988ecdaeaa6b9cd)을 별도로 받아 파일과 복원한 그래프 각각의 SHA-256을 확인합니다. 모델 파일은 저장소에 넣지 않았습니다. 결과는 이 프리뷰 버전에 한정됩니다.
- 사람 관절 주석은 [COCO Consortium](https://cocodataset.org/dataset/termsofuse.htm)의 val2017 v1.0, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)입니다. 일부를 골라 분류와 집계에 사용했습니다. 사진의 권리는 별개입니다. 여기서는 라이선스 ID 4([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/))만 로컬에서 처리했고 평가 사진은 재배포하지 않습니다.
