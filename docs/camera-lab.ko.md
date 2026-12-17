# 브라우저에서 사람을 추적하고 자세 추정의 일관성 확인하기

[English](camera-lab.md) · **한국어** · [日本語](camera-lab.ja.md)

[자세 모델 비교](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=ko)　·　[저장된 250프레임 살펴보기](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=ko)　·　[같은 구역에서 직접 실행](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=slab&pair=1&zoom=3&at=4.071&inspect=1&panes=both&lang=ko)

> **연구 공개판입니다. 실제 안전 판정이나 긴급 경보에 사용하지 마세요.**

**[매번 같은 곳에 찍힌 관절도 틀릴 수 있을까요?](pose-check.ko.md)** · [세 모델 비교](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&layout=trio&detail=1&lang=ko) · [검증 차트](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=labels&lang=ko)

**먼저 역 통로로 가 보세요.** 위의 자세 모델 비교를 열고 2.80초에서 실행하세요. 비교선을 한 사람 위로 움직이다가 **두 화면**을 누르면 같은 사람에 대한 두 결과를 동시에 볼 수 있습니다. 좁은 화면에서는 위아래로 나옵니다. 추적 번호는 A와 B가 따로 매기며 실행을 끝내면 사라집니다.

<picture>
  <source media="(max-width: 640px)" srcset="images/camera-lab/phone.ko.jpg">
  <img src="images/camera-lab/pair.ko.jpg" width="76%" alt="역 통로 2.80초에서 실제로 실행한 Chrome 화면. 휴대폰에서는 뼈대만 보입니다.">
</picture>

<sub>Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · 9~17초 무음 발췌, 분석 표시 추가.</sub>

## 다른 입력으로 실행하기

**내 동영상 또는 웹캠**에서 실행하려면 먼저 분석할 대상을 선택하고 입력을 연결하세요. 처리 권한이 있는 영상만 쓰세요. 카메라에는 영상 권한만 요청하고 원본 프레임을 서버에 보내지 않습니다. 공개 사이트에서 실행할 때는 모델과 실행 파일을 받기 위해 외부 서비스에 접속할 수 있습니다. 네트워크를 끊고 쓰려면 아래 방법으로 로컬 캐시를 준비하세요.

**뼈대만**을 선택하면 영상과 작은 위치 안내 화면 모두에서 원본을 가립니다. 추론은 기기 안의 픽셀을 사용합니다. 일시정지 중에도 입력은 연결돼 있습니다. 사각형 종료 버튼을 누르면 연결이 끊기고 프레임·추적 번호·관측 기록이 지워집니다. 탭을 숨겨도 개인 영상과 웹캠 입력은 종료됩니다. 링크로 공유할 수 있는 것은 공개 영상의 설정뿐입니다.

**다른 분석도 해 보세요.** [안전모](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=newppe&clip=bridge&pair=1&lang=ko), [차량](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=newcar&clip=tipper&pair=1&lang=ko), [불꽃](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=windsor&lang=ko) 중에서 고르세요. 안전모·불꽃·연기를 한 모델로 볼 때는 작은 구역도 같은 모델로 따로 분석할 수 있습니다. 미착용 신호가 없더라도 착용했다고 단정할 수 없습니다. 불꽃과 연기 후보도 원본에서 확인하세요.

## 실시간 결과 읽기

브라우저가 한 프레임을 가져오면 워커가 같은 픽셀로 두 모델을 차례로 실행합니다. **수평 자세**는 지금 이 한 장만 봅니다. **쓰러짐 후보**는 같은 추적 구간에서 앞서 몸을 세운 자세와 골반 하강, 수평 자세가 이어진 시간까지 확인합니다. 두 모델의 추적·쓰러짐 규칙은 같지만 관절 좌표는 각각 추정합니다. 규칙만 바꿔 보려면 [고정된 관절 좌표로 비교](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?clip=forward&tick=20&lang=ko)하세요.

어깨나 골반의 점수가 낮으면 판정을 보류합니다. 아예 놓친 사람은 상자도 없을 수 있습니다. 영상 속도에 맞추면 일부 프레임을 건너뜁니다. 파일의 0.2초 간격 옵션은 결과가 나와야 다음 시각으로 갑니다. 실제로 초당 다섯 번씩 갱신된다는 뜻은 아닙니다. 직접 시각을 바꾸면 추적을 새로 시작합니다. [시간 간격 실험](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?study=elapsed&cam=24&pace=early&mask=1&step=3&lang=ko)에서 불규칙한 관측을 비교할 수 있습니다.

## 가운데를 확대하면 무엇이 달라질까요?

카메라가 새로운 정보를 찍은 것은 아닙니다. 960 × 540 전체와 중앙 320 × 180 구역을 각각 640 × 640 입력에 맞춥니다. 중앙을 확대하면 모델이 받는 화면에서 사람이 더 크게 보이고 주변 정보는 줄어듭니다. 민트색 사각형은 두 화면에서 같은 288 × 144픽셀의 평가 구역입니다.

[![미리 계산한 실험의 전체·확대 화면, 같은 평가 구역과 모델별 시간축.](images/camera-lab/study.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=ko)

**61번과 149번 프레임에서 두 모델의 결과가 뒤바뀝니다.** 중앙 확대 2.447초에서 YOLO11n은 네 방향 모두 일치했고 YOLO26n은 조건에 맞는 상자가 없었습니다. 5.976초에서는 YOLO26n이 세 방향에서 일치했고 YOLO11n은 조건에 맞는 상자가 없었습니다. 합계만 보면 알기 어려운 차이입니다.

[#61 · 2.447 s](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=61&metric=repeat&lang=ko)　·　[#101 · 4.051 s](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=ko)　·　[#149 · 5.976 s](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=149&metric=repeat&lang=ko)

저장된 실험은 모든 프레임에서 두 모델을 비교합니다. 그 아래 실행 버튼은 이 브라우저에서 다시 계산합니다. 한 프레임이 표시되는 구간의 중앙으로 이동하므로 **4.051초**에 시작하는 101번은 **4.071초**를 요청합니다. 실행 화면에는 4.07초로 표시됩니다. 브라우저의 디코더, 색 변환, 추론 방식에 따라 점수는 달라질 수 있습니다.

[![같은 중앙 3배 확대에서 Chrome으로 직접 분석했습니다. 이 프레임은 YOLO11n 4/4, YOLO26n 3/4입니다.](images/camera-lab/shift.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=slab&pair=1&zoom=3&at=4.071&inspect=1&panes=both&lang=ko)

<sub>공사 현장 화면 두 장은 [Arman Keresh, IITU v1](https://data.mendeley.com/datasets/ww7rt2rnk6/1)의 S09 영상에서 가져왔습니다. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)입니다. 374~623번 프레임을 발췌해 무음으로 자르고 다시 인코딩한 뒤 화면에 설명과 결과를 덧붙였습니다. 네 방향 이동은 인위적으로 만들었습니다.</sub>

## 전체 250프레임 중 조건별로 해당하는 프레임 수

| 모델 | 입력 | 상자 | 관절 네 점 | 세 방향 이상 | 네 방향 모두 |
| --- | --- | ---: | ---: | ---: | ---: |
| YOLO11n | 전체 화면 | 0 | 0 | 0 | 0 |
| YOLO11n | 중앙 3배 | 103 | 103 | 39 | 23 |
| YOLO26n | 전체 화면 | 0 | 0 | 0 | 0 |
| YOLO26n | 중앙 3배 | 15 | 15 | 8 | 0 |

50프레임 단위로 중앙 확대의 세 방향 이상 일치 횟수를 세면 YOLO11n은 **1, 6, 17, 15, 0**, YOLO26n은 **0, 0, 8, 0, 0**입니다. 전체 화면에서는 해당 프레임이 없어 확대로 새로 얻은 수와 합계가 같고, 잃은 수는 0입니다. 두 모델 모두 대부분의 프레임에서는 이 조건을 충족하지 못했습니다.

두 화면의 공통 구역에 중심이 있고 점수가 0.25 이상인 상자에서 양쪽 어깨와 골반 네 점이 모두 0.30 이상이어야 합니다. 원본 화면을 오른쪽·왼쪽·아래·위로 각각 4픽셀 옮깁니다. 이동량을 되돌린 뒤 두 상자의 겹침 비율인 IoU가 큰 순서로 중복 없이 짝을 짓습니다. IoU는 0.50 이상이어야 하며, 관절 네 점의 위치 오차를 제곱해 평균한 뒤 제곱근을 구한 값은 원래 상자의 긴 변의 10% 이하여야 합니다. 한 기준 자세가 세 방향 이상에서 일치해야 프레임을 셉니다.

**한계**가 있습니다. 전에 본 영상에서 장면과 구역을 눈으로 골랐습니다. 정답 관절 좌표나 사건 주석이 없고, 잘못 추정한 자세도 반복될 수 있습니다. 인접 프레임에는 같은 사람과 배경이 나옵니다. 정확도, 놓친 사람 수, 쓰러짐 재현율이나 안전을 평가할 수 없습니다. 이 실험은 프레임별 집계만 공개하며 관절 좌표나 추적 번호를 공개하지 않습니다.

## 결과 검산과 재현

이 구역에 두 모델을 실행하기 전에 [실험 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ad8977a6bc2def35f287f155ed0671d626fa7830/research/crop-stability-plan.json)을 공개했습니다. 두 번 모두 macOS arm64의 Chrome 159.0.8154.60에서 ONNX Runtime Web 1.22.0의 WASM 스레드 하나를 사용했고, FFmpeg 8.1.1로 읽은 RGBA 픽셀은 같았습니다. 250프레임에 입력 영역 2개, 모델 2개, 위치 5개를 적용해 **회당 5,000번** 추론했습니다. 입력과 출력 해시를 포함한 집계 파일이 두 번 모두 일치했습니다.

[집계 원본](../research/crop-stability-runs.json)은 프레임, 입력 영역, 모델 순서입니다. 항목마다 위치별 상자 수 5개, 몸통 수 5개, 방향별 일치 쌍 수 4개, 0~4방향에서 일치한 기준 자세의 분포가 들어 있습니다. [화면용 파일](../outputs/crop-stability.json)의 `levels`는 한 자리당 한 프레임입니다. 0은 조건에 맞는 상자가 없는 경우, 1은 관절 기준을 충족하지 못한 경우, 2~6은 한 자세가 일치한 최대 방향 수에 2를 더한 값입니다. 주된 기준은 5 이상입니다. 방향별 합계에는 서로 다른 사람이 섞일 수 있어 분포를 대신할 수 없습니다.

저장소 최상위에서 다음 명령으로 집계와 [프레임 시각](../outputs/site-excerpt.json)을 검산하세요. 저장소에 포함된 파일과 Python 3.10 이상만 사용하며 모델 가중치는 필요 없습니다.

~~~sh
python3 research/site_excerpt.py
python3 research/verify_crop_stability.py
python3 -m unittest test_site_excerpt test_crop_stability
~~~

다시 추론하려면 아래 이용 조건부터 확인하세요. `all` 프로필은 데모의 모델과 실행 파일을 로컬 캐시에 내려받습니다. 서버를 켜 둡니다.

~~~sh
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

다른 터미널에서 FFmpeg **8.1.1**, Chrome, Node.js와 `playwright-core`를 사용하세요. 측정 환경은 Node.js 25.4.0, playwright-core 1.66.0입니다. 매번 새 폴더 이름을 정하세요. 실행 환경 버전과 프레임별 집계를 함께 비교하세요. 빌드에 따라 해시는 달라질 수 있습니다.

~~~sh
node research/check-camera-review.cjs
node research/check-camera-geometry.cjs
node research/crop-stability.cjs http://127.0.0.1:8787/ crop-first
node research/crop-stability.cjs http://127.0.0.1:8787/ crop-second
python3 research/verify_crop_stability.py --collect crop-first crop-second crop-check
cmp work/crop-check/crop-stability.json outputs/crop-stability.json
~~~

[브라우저 검사](../research/check-crop-study.cjs)의 탐색 옵션은 움직이는 부분의 밝기를 앞뒤 프레임과 비교합니다. Playwright에 맞는 WebKit을 설치하고 `ENGINE=webkit`으로도 확인할 수 있습니다. [개인 입력 검사](../research/check-camera-lab.cjs)는 실제 카메라 대신 합성 입력으로 시험합니다. [캡처 스크립트](../research/capture-camera-lab.cjs)는 공개된 발췌 영상만 씁니다.

~~~sh
node research/check-camera-lab.cjs http://127.0.0.1:8787/
CAMERA_RUNS=1 node research/check-camera-routes.cjs http://127.0.0.1:8787/
CHECK_SEEKS=1 CAMERA_RUNS=1 node research/check-crop-study.cjs http://127.0.0.1:8787/
~~~

## 출처·가중치·관련 연구

자체 코드는 [Apache-2.0](../LICENSE)이고 [영상 이용 조건](../media/SOURCES.ko.md)은 별도입니다. [버전을 고정한 모델](../browser-models.json)은 따로 받습니다. [YOLO11n Pose](https://huggingface.co/mobilint/YOLO11n-pose/tree/b7515e6c4ff0d30d5b3893dd668df2b2570fb581)와 [YOLO26n Pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1)의 모델 카드는 각각 AGPL-3.0으로 표시돼 있습니다. 다른 데모 가중치의 조건은 모델마다 다릅니다. 이용과 재배포 전에 원 출처를 확인하세요.

[Manfredi와 Wang](https://arxiv.org/abs/2008.05787)은 작은 화면 이동과 검출의 관계를, [Klushyn 외](https://arxiv.org/abs/2607.26921v3)는 추론 후 관절 위치의 불확실성을 다뤘습니다. 이 실험은 고정된 규칙으로 반복성을 측정합니다. 결과가 맞을 확률을 보정한 값은 제공하지 않습니다.
