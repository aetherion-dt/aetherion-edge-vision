[English](plume.md)　·　**한국어**　·　[日本語](plume.ja.md)

# 한 번 더 확인하면 불꽃·연기 신호는 어떻게 달라질까요?

[사전에 정한 비교 방법과 입력 자료](../research/plume-plan.json) · [로컬 가중치 판독기](../research/plume_parameters.py) · [선택 사항인 변환 도구](../research/plume_export.py) · [공개 영상으로 연습](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=warehouse&reveal=1)

**[실내 실험 영상 6편과 센서 기록 보기](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko)** · [날짜를 나눠 평가한 별도 연구](indoor.ko.md). 아래 FIRESENSE 검증 49편과는 별도로 집계했습니다.

## 49편에서 무엇이 달라졌을까요?

[**불꽃 감지 결과 나란히 보기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=study&task=flame) · [연기](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=study&task=smoke) · [입력 크기만 변경](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=study&task=flame&a=viewer640&b=viewer) · [판정 규칙만 변경](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=study&task=flame&a=viewer&b=viewer&rule=pair)

가장 큰 차이는 **찾는 대상이 없는 영상**에서 나왔습니다. 불꽃이 없는 16편 중 두 모델이 모두 반응한 영상은 2편이었습니다. 기존 640 모델만 반응한 영상은 13편, 둘 다 반응하지 않은 영상은 1편이었습니다. 연기가 없는 9편 중에서는 기존 320 모델만 3편에 반응했고 나머지 6편에서는 두 모델 모두 신호를 내지 않았습니다.

![불꽃 영상 27편에서 두 모델이 언제 함께 또는 따로 신호를 냈는지 보여 주는 실제 비교 화면](images/plume/study.ko.jpg)

표의 숫자는 **신호를 낸 영상 수 / 해당 조건의 전체 영상 수**입니다. 대상이 있는 열은 앞 숫자가 클수록, 없는 열은 작을수록 좋습니다. 초당 5회, 두 모델에 같은 프레임을 입력했습니다. 연속한 세 시점 안에 서로 다른 두 프레임의 점수가 0.25 이상이면 신호로 세기로 미리 정했습니다. 이 조건에서는 영상 전체의 판정을 보류한 사례가 없었습니다.

| 모델과 입력 크기 | 불꽃 있음 | 불꽃 없음 | 연기 있음 | 연기 없음 |
|---|---:|---:|---:|---:|
| Flame 640 | 11/11 | 15/16 | — | — |
| Flame + smoke 320 | 11/11 | 10/16 | 13/13 | 3/9 |
| D-Fire YOLOv8n 640 | 11/11 | 7/16 | 13/13 | 3/9 |
| Lookout YOLO11n 1280 | — | — | 13/13 | 2/9 |
| Fire Viewer YOLO26s 640 | 11/11 | 3/16 | 13/13 | 0/9 |
| Fire Viewer YOLO26s 928 | 11/11 | 2/16 | 13/13 | 0/9 |

**입력 크기만으로 차이가 설명될까요?** 가중치가 같은 YOLO26s에 640픽셀과 928픽셀 입력을 넣었습니다. 불꽃이 없는 영상에서 3/16편과 2/16편으로 한 편만 달랐습니다. 연기가 없는 영상은 모두 0/9편이었습니다. 928픽셀에서 한 번만 반응해도 인정하면 불꽃이 없는 4편에 신호가 나왔고, 두 번 확인하면 2편으로 줄었습니다. 불꽃이 있는 11편에는 두 규칙 모두 신호를 냈습니다. 두 번 확인하는 동안 상자의 위치가 달라도 신호로 셉니다. 같은 물체를 추적한 결과로 해석할 수 없습니다.

**초당 한 번만 관찰하면 어떨까요?** [첫 관찰 시점을 0.2초씩 옮겨 보세요.](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=study&task=smoke&hz=1&phase=2) 시작 위치 다섯 곳에 따라 기존 연기 모델이 반응한 영상은 연기가 있는 13편 중 12~13편, 연기가 없는 9편 중 0~1편이었습니다. 불꽃이 없는 16편에서는 기존 불꽃 모델이 12~15편, YOLO26s 928이 1~2편에 반응했습니다. 두 번의 신호 사이에 허용되는 간격은 5 Hz에서 최대 0.4초, 1 Hz에서 최대 2초입니다. 관찰 빈도와 확인 시간이 함께 달라집니다. 다섯 번 모두 같은 영상을 씁니다.

**해석할 때 주의할 점**　원본 정답은 영상 한 편에 하나씩 붙어 있습니다. 불꽃이 있는 영상에서 다른 물체나 다른 시점에 반응해도 맞힌 것으로 집계될 수 있습니다. 훈련 자료와의 중복 여부와 촬영 장면 간 관계도 모두 알 수 없습니다. 이 소규모 결과만으로 새 현장의 성능 순위, 탐지 지연, 시간당 오경보 수를 판단할 수 없습니다. 실제 안전 판정이나 긴급 경보에 사용하지 마세요.

## 궁금한 부분을 직접 확인하는 세 가지 방법

1. [**예시 영상 8편**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=scene&clip=windsor&tick=15)에서 주차장 3.00초의 연기 신호를 비교해 보세요. **다음 차이**를 누르면 판정이 갈린 시점으로 이동합니다. 한쪽 화면을 누르면 양쪽이 같이 확대됩니다. 휴대폰에서는 **세로로 보기**를 눌러 보세요. 막대는 미리 계산한 점수, 점은 선택한 규칙에서 신호가 난 시점입니다. 최고 점수가 기준값 이상일 때 해당 상자를 보여 줍니다. 확대해도 추론을 다시 하지는 않습니다.
2. [**49편 검증**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=study&task=smoke&filter=gaps&row=S%2B02)에서는 브라우저가 익명화된 점수를 읽어 다시 집계합니다. 영상 한 줄을 선택하면 시간에 따른 점수 변화를 볼 수 있습니다. 새 프레임이 없는 시점도 한 칸을 차지하며, 반복된 화면은 두 번째 증거로 쓸 수 없습니다. 이 화면에서 FIRESENSE 원본 영상은 불러오지 않습니다.
3. [**브라우저 추론**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=local&task=smoke)에서 공개 영상, 내 영상 또는 카메라를 선택하고 **두 모델 실행**을 누르세요. 두 모델이 같은 화면을 한 장씩 분석합니다. 공개 예시를 일시 정지하면 해당 시점에 CPU로 미리 계산한 점수와 브라우저 점수를 함께 보여 줍니다. 영상 디코딩이나 수치 연산에 따라 점수는 달라질 수 있습니다.

<picture>
  <source media="(max-width: 600px)" srcset="images/plume/phone.ko.jpg">
  <img src="images/plume/scene.ko.jpg" alt="공개 주차장 영상 3.00초를 사전 계산한 화면. 오른쪽에만 연기 신호가 표시됩니다.">
</picture>

예시 8편은 원본 7개에서 발췌했습니다. 주택 지붕과 주택 정면은 같은 원본입니다. 이 실습에는 정답이 없고, 예시 8편은 위의 49편 집계에 포함되지 않습니다. 고속도로처럼 예상 밖의 신호를 살펴볼 수 있는 장면도 담았습니다.

![Chrome에서 같은 공개 프레임으로 ONNX 모델 두 개를 실제 실행하고 CPU 사전 계산값과 비교한 화면](images/plume/live.ko.jpg)

<sub>Chrome 캡처 · 영상 발췌, 미리보기 및 상자 추가 · [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm), Huangdan2060, Media News, Local Black Biz, Vandross01 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · LarsMueller, Mostafameraji · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [영상 출처와 제작자](../media/SOURCES.ko.md)</sub>

브라우저 추론 탭은 바로 내려받을 수 있는 두 모델로 시작합니다. 예시에서 **이 영상으로 직접 추론**을 누르면 선택한 두 모델을 그대로 가져옵니다. YOLO26s의 경우 아래 절차로 만든 `work/plume/viewer640.onnx` 또는 `work/plume/viewer.onnx`를 기기에서 직접 선택해야 합니다. 파일 해시가 다르면 실행을 중단합니다. 별도 변환이 필요 없는 공개 ONNX 파일 4개 중에서 고를 수도 있습니다. 모델과 실행 파일은 표시된 출처에서 받습니다. 입력 영상, 카메라 화면, 로컬 파일 이름과 사용자가 선택한 모델은 업로드하지 않습니다. **정지하고 지우기**를 누르거나 다른 화면으로 이동하거나 탭을 숨기면 카메라 연결이 끊깁니다. 영구 식별자를 만들지 않습니다.

[ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1)은 MIT 라이선스입니다. [검증 목록](../outputs/plume-assets.json)에 실행 파일과 모델의 해시를 기록했습니다. WebGPU를 선택해도 WASM을 사용할 수 있습니다. 실행 방식 표시만으로 어떤 연산을 GPU에서 수행했는지 알 수 없습니다. 각 화면 아래의 밀리초 값은 모델 한 번의 실행과 출력 해석에 걸린 시간입니다. 영상 디코딩과 초기 준비 시간은 제외합니다. 두 모델은 차례로 실행합니다.

## 결과를 다시 계산하고 실행을 검증하려면

파일에 기재된 프레임 수는 총 40,184개, 실제로 읽은 수는 39,614개였습니다. 5편에서 두 수가 달랐습니다. [S−09](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=study&task=smoke&row=S-09)는 748개로 기재됐지만 182개가 읽혔습니다. 관찰 예정 시점 8,783개 중 S+02의 34개 시점에는 새 프레임이 없었습니다. CPU로 두 차례, 회당 43,745번 추론했습니다. 두 [점수 파일](../outputs/plume.json)은 바이트 단위로 일치했습니다. 파일에 49편의 원본 화면이나 위치 상자는 들어 있지 않습니다.

[독립 집계 코드](../research/verify_plume.py) · [예시 점수](../outputs/plume-scenes.json) · [회귀 검사](../test_plume_release.py) · [브라우저 검사](../research/check-plume.cjs) · [화면 시점 대조](../research/check-plume-sync.cjs) · [실시간 검사](../research/check-plume-live.cjs)

```sh
python3 -S research/verify_plume.py
python3 -S research/verify_plume.py --table
python3 -S research/plume_scenes.py
python3 -S -m unittest test_plume_release
```

```sh
python3 offline.py prepare --profile plume
python3 offline.py check --profile plume
python3 offline.py serve --profile plume --port 8846
```

점수 집계에는 Python 표준 라이브러리만 필요합니다. 조건 360개와 순서를 구분한 비교 3,600개를 검사합니다. 오프라인 실행을 원하면 서버 준비 명령으로 모델 파일 4개와 실행 파일 6개를 한 번 받아 두세요. 서버를 켜 둔 채 `http://127.0.0.1:8846/plume.html?lang=ko`를 엽니다. 준비가 끝나면 이 데모는 기기 안에서 실행됩니다. 외부 참고 링크를 열 때는 인터넷이 필요합니다.

브라우저 검사는 선택 사항입니다. Node.js, Playwright Core, 설치된 Chrome 또는 Playwright WebKit이 필요하고, 시점 대조에는 FFmpeg가 필요합니다. 다른 터미널에서 프로젝트 루트로 이동해 실행합니다. WebKit 실행 파일을 설치한 환경에서는 `ENGINE=webkit`으로 반복합니다. 직접 변환한 두 모델이 준비된 경우에만 실시간 검사에 `TEST_CONVERTED=yes`를 설정합니다.

```sh
node research/check-plume.cjs http://127.0.0.1:8846/
node research/check-plume-sync.cjs http://127.0.0.1:8846/
node research/check-plume-live.cjs http://127.0.0.1:8846/
```

[영상을 처음부터 열어 보세요](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=scene&clip=windsor&tick=0). WebKit이 첫 장면을 한 번만 알리면 같은 프레임 안으로 다시 이동할 때 대기 시간이 초과되는 문제가 있었습니다. 재생 화면과 직접 실행 화면에서 모두 다른 시점에 들렀다가 돌아와 첫 장면의 시각을 확인합니다. 중간 화면은 표시하거나 모델에 넣지 않습니다. 이 동작을 공개 영상 8편 모두에서 확인했습니다. 시각이 같아도 [색상 값은 조금 다를 수 있습니다](ceiling-pixels.ko.md).

Mac 한 대의 Chrome과 WebKit에서 각각 표시된 점수 3,300개가 모두 일치했습니다. 브라우저마다 330개 시점의 표시 시각과 픽셀을 확인했습니다. 화면을 96 × 54픽셀로 줄인 뒤 RGB 각 채널의 윤곽을 정규화해 FFmpeg로 읽은 원본과 대조했습니다. 각 시점에서 앞뒤 최대 네 프레임을 포함해 비교하자 요청한 프레임이 항상 가장 가까웠습니다. 디코더 간 모든 픽셀이 같다는 뜻은 아닙니다. 실제 모델과 합성 카메라로 권한 거부, 화면 정지, 뒤늦은 연결 등 13개 조건도 검사했습니다. 물리 카메라의 현장 신뢰성은 이 검사로 확인할 수 없습니다.

아래 검증 방법은 첫 추론 전에 공개했습니다. 빈 작업 폴더에서 CPU 비교를 끝낸 후 다음 명령으로 두 실행과 실습용 점수를 다시 확인할 수 있습니다.

```sh
"$run" -S research/verify_plume.py --run first --other second
cmp work/plume/first/scores.json outputs/plume.json
"$run" research/plume_scenes.py --compute one
"$run" research/plume_scenes.py --compute two
cmp work/plume/scenes-one.json work/plume/scenes-two.json
cmp work/plume/scenes-one.json outputs/plume-scenes.json
```

## 2026년 12월 17일에 확정한 검증 방법

계획을 확정할 때 영상 49편의 파일 해시와 디코딩한 39,614개 프레임의 표시 시각을 확인했습니다. 모델 변환 시험에는 코드로 생성한 시험 화면을 사용했습니다. 이 시점에 FIRESENSE 영상에서 모델이 낸 점수는 확인하지 않았습니다. 아래는 결과를 보기 전에 정한 분석 방법입니다.

**영상 한 편을 한 건으로 셉니다.** 배포처가 제시한 정답은 불꽃이 있는 영상 11편과 없는 영상 16편, 연기가 있는 영상 13편과 없는 영상 9편입니다. 두 과제는 분리합니다. 불꽃이 없다는 표시는 연기 유무를 알려 주지 않습니다. 2017년 7월 31일에 공개된 Zenodo 기록 836749를 사용합니다. 메타데이터에 별도 버전 번호는 없습니다.

- 초당 다섯 번 관측합니다. 연속 세 번의 관측 기회 중 서로 다른 두 시점에서 점수가 0.25 이상이면 신호가 있다고 봅니다. 같은 예측을 한 번만 확인해도 되는 규칙과 비교합니다.
- 불꽃은 기존 불꽃 640, 연기는 기존 불꽃·연기 320과 Fire Viewer YOLO26s의 공개 설정인 928픽셀 입력을 비교합니다. 입력 크기의 영향은 같은 YOLO26s 가중치에 640픽셀 입력을 넣어 따로 확인합니다. D-Fire YOLOv8n은 두 과제에, 연기 전용 YOLO11n은 연기 과제에만 추가합니다.
- 사건이 포함된 영상에서 신호를 낸 횟수, 없는 영상에서 잘못 낸 횟수, 모델 간 불일치와 판정 보류를 보고합니다. 모든 기준값과 1 Hz에서의 다섯 시작 위치를 함께 제시합니다. 이 결과를 보고 기본 설정을 고르지 않습니다.
- 원본 정답에는 시작 시각과 위치 상자가 없습니다. 탐지 지연, 위치 정확도와 현장 시간당 오경보를 측정할 수 없습니다. 학습 자료나 촬영 장소, 영상 간 중복 여부도 확인하기 어렵습니다. 연구용입니다. 실제 안전 판정이나 긴급 경보에 사용하지 마세요.

## 출처와 이용 조건

FIRESENSE 원본 영상, 학습 가중치, 변환한 모델은 배포하지 않습니다. 실습용 영상의 출처와 조건은 위에 따로 표시했습니다. 기존 모델 2개의 배포 카드에는 MIT, 추가 모델 3개의 카드에는 AGPL-3.0이 표시돼 있습니다. 선택 사항인 로컬 변환 단계는 Ultralytics 8.4.226을 사용합니다. 실행 전에 프레임워크, 모델, 기반 가중치와 학습 자료의 이용 조건을 따로 확인하세요. [프로젝트 라이선스](../LICENSE)는 제3자 자료에 대한 권리를 부여하지 않습니다.

[FIRESENSE · Nikos Grammalidis, Kosmas Dimitropoulos, Enis Cetin](https://doi.org/10.5281/zenodo.836749) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Flame 640](https://huggingface.co/sumit96verma/fire_detection) · [Fire + smoke 320](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke) · [D-Fire YOLOv8n](https://huggingface.co/tanzfisch/fire-smoke-yolov8n-onnx) · [Lookout YOLO11n](https://huggingface.co/TianchenGuan/FireSmockDetect-models) · [Fire Viewer YOLO26s](https://huggingface.co/fireviewer/yolo26s-flame-smoke-V3-928px-v3-e30/tree/7aa537cdd47be36d628f8a9b5636caa4d98f0799) · [Ultralytics](https://www.ultralytics.com/license) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

## 내 컴퓨터에서 CPU 비교를 재현하려면

[입력 파일 확인 및 받기](../research/plume_fetch.py) · [시점별 점수 기록](../research/plume_collect.py) · [영상별 집계](../research/plume_score.py) · [합성 입력 시험](../test_plume_protocol.py) · [추론 전 공개한 계획](https://github.com/aetherion-dt/aetherion-edge-vision/tree/a788dd74fbe2466d186466d5d8d691aa5be1f683)

프로젝트 최상위 폴더에서 시작합니다. 작업 폴더는 로컬 디스크에 새로 만들고, Python 3.12.11과 FFmpeg·ffprobe 8.1.1을 준비합니다. 아래 명령은 Apple 실리콘에서 확인한 패키지 버전과 POSIX 셸을 기준으로 작성했습니다. 배포 조건을 읽고 필요한 묶음만 `--fetch`로 받으세요. 같은 파일을 이미 갖고 있다면 해당 줄은 건너뜁니다. 인자 없이 실행하면 네트워크에 연결하지 않고 파일만 검사합니다. 첫 단위 시험은 NumPy나 OpenCV가 없으면 텐서 관련 항목을 건너뜁니다.

```sh
python3.12 -m unittest test_plume_protocol
python3.12 research/plume_fetch.py --fetch archives
python3.12 research/plume_fetch.py --fetch onnx
python3.12 research/plume_fetch.py --fetch checkpoint
python3.12 -m venv work/plume/build-env
python3.12 -m venv work/plume/score-env
build=work/plume/build-env/bin/python
run=work/plume/score-env/bin/python
"$build" -m pip install ultralytics==8.4.226 torch==2.15.0 torchvision==0.29.2 \
  onnx==1.23.2 protobuf==7.37.0 numpy==2.5.5 onnxruntime==1.32.0
"$run" -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
"$build" research/plume_export.py --size 640
"$build" research/plume_export.py --size 928
"$run" research/plume_fetch.py
"$run" -m unittest test_plume_protocol
"$run" research/plume_collect.py first
"$run" research/plume_collect.py second
cmp work/plume/first/scores.json work/plume/second/scores.json
```

선택 사항인 모델 변환 과정에서는 해시가 지정된 체크포인트 한 개에서 지수 이동 평균 가중치만 읽습니다. 설치한 모델 구조와 708개 항목을 대조한 뒤, 코드로 만든 두 시험 화면으로 변환 전의 PyTorch 출력과 비교합니다. 입력 크기별로 두 번 변환해 각각 같은 해시를 얻었습니다. 네 번의 비교에서 최대 절댓값 차이는 좌표가 0.0053픽셀 미만, 점수가 0.00000014 미만이었습니다. 변환 오차만 확인한 수치입니다. 그래프 해시가 다르면 수집을 멈춥니다. 검사를 통과시키려고 기준 해시를 바꾸지 마세요.

결과는 `work/plume/` 아래 실행 이름별로 따로 저장합니다. 직접 시작한 작업이 중단됐고 저장한 행이 온전하다고 확인한 경우에만 `--resume`을 사용하세요. 재현 여부는 빈 폴더에서 다시 실행해 확인합니다. 한 시점에는 모든 모델에 같은 화면을 줍니다. `-1`은 새로 관측한 화면이 없다는 뜻으로, 세 칸 중 한 칸을 차지합니다. 서로 다른 두 시점을 확인할 기회 자체가 없었다면 관측 점수가 전부 0이어도 판정을 보류합니다. 점수는 10,000배 한 뒤 소수점을 버린 값입니다. 서로 다른 모델의 점수를 같은 확률 척도로 해석하지 마세요.
