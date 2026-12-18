# JPEG 한 장을 두 가지 방식으로 읽어 보면

[English](pixels.md) · **한국어** · [日本語](pixels.ja.md)

> **연구 공개판입니다. 실제 안전 판정이나 긴급 경보에 사용하지 마세요.**

**[색이 달라진 픽셀 보기](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ko) · [296장 집계](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ko#pxStudy) · [두 브라우저의 기본 설정 비교](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ko&path=cd-wd&inspectModel=rf#pxStudy)**

같은 JPEG를 읽을 때 브라우저 설정 하나만 바꿔도 자세 추정 결과가 달라질 수 있습니다. 역 사진을 Chrome에서 두 번 읽었을 때 빨강·초록·파랑 각 채널의 값은 최대 **1단계** 차이였습니다. 그런데 기준을 통과한 자세는 **9건과 11건**이었습니다. 한 사람에게 여러 상자가 생길 수 있어 이 숫자로 실제 승객 수를 알 수는 없습니다.

[![왼쪽은 역 승강장, 오른쪽은 추론 전에 RGB 값이 달라진 픽셀을 민트색으로 표시한 화면입니다.](images/pixels/map.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ko)

## 역 사진에서 직접 확인하기

1. 비교선을 끌거나 방향키로 옮겨 보세요. 오른쪽은 **입력 사진에서 색이 달라진 지점**입니다. 세 채널 중 가장 큰 차이가 1이면 민트색, 2 이상이면 주황색입니다. 짙은 남색은 세 값이 모두 같다는 뜻입니다. 여기까지는 AI를 실행하기 전입니다.
2. **RF-DETR Keypoint Preview**를 선택하고 **A와 B 분석하기**를 누르세요. 처음에는 가중치만 약 163 MB를 받습니다. 더 작은 모델을 골라도 됩니다. 한 작업 스레드에서 같은 모델로 두 입력을 차례로 분석합니다. **표시만 2.5배**는 화면만 확대합니다.
3. 한쪽에만 남은 후보가 있다면 사진 아래 **다음**으로 살펴보세요. 두 결과에서 상자가 겹치는 비율(IoU)이 0.50 이상인 쌍을 골라, 많이 겹치는 순으로 한 번씩만 짝지었습니다. 짝이 없는 상자의 위치를 양쪽 확대 화면에 금색으로 표시합니다. 상자가 조금 움직여도 짝이 끊길 수 있습니다.

<picture>
  <source media="(max-width: 640px)" srcset="images/pixels/phone.ko.jpg">
  <img src="images/pixels/live.ko.jpg" alt="Chrome에서 역 사진을 두 번 분석한 뒤 한쪽에만 나온 상자의 위치를 금색으로 표시했습니다." width="100%">
</picture>

<sub>Chrome 159 · Slleong · [Kwasa Damansara Station 2](https://commons.wikimedia.org/wiki/File:Kwasa_Damansara_Station_2.webm) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [프레임 발췌·확대 및 시각화](../media/SOURCES.md)</sub>

한 대의 Mac에서 Chrome 159.0.8154.112로 확인한 결과, 518,400픽셀 중 131,104픽셀에서 값이 달랐습니다. WebGPU와 WASM을 함께 쓸 때도, WASM만 쓸 때도 후보는 9건에서 11건으로 바뀌었습니다. WebKit 26.4와 WASM 조합에서는 픽셀 값이 전부 같고 후보도 양쪽 모두 9건이었습니다. 화면이 온통 남색이어도 정상입니다. [`willReadFrequently`](https://html.spec.whatwg.org/dev/canvas.html)는 픽셀을 자주 읽을 예정이라고 브라우저에 알려 주는 설정입니다. 브라우저마다 처리 방식이 다를 수 있습니다. 두 캔버스를 새로 만들고 각각 원본 크기로 한 번씩 읽었습니다. 디코더, 색상 프로필, 연산 장치 중 어디에서 차이가 생겼는지는 이 실험만으로 가려낼 수 없습니다.

## 사진 296장에서는 얼마나 자주 달라졌을까요?

아래 차트는 **미리 계산해 둔 결과**입니다. 역 사진은 집계에 들어가지 않습니다. [상체 관절 검증](pose-check.ko.md)에 쓴 COCO val2017 사진 296장을 다시 썼습니다. 246장에는 상체 정답 469개가 있고 50장에는 사람 주석이 없습니다. 브라우저에서 읽은 원본 크기의 RGB 값을 같은 컴퓨터의 동일한 CPU 추론 환경에 넣었습니다. 사진을 상하좌우로 옮기지 않았고, 브라우저의 AI 실행 엔진 차이가 결과에 섞이지 않도록 했습니다.

**주 비교는 Chrome의 기본 설정에서 자주 읽기로 바꾼 경우입니다.** 189장에서 총 8,434,688픽셀의 값이 달라졌습니다. 감소·동일·증가는 사진 수이고, 마지막 두 열은 전체 사진에서 집계한 후보 수와 정답에 맞은 상체 수입니다.

| 모델 | 감소 | 동일 | 증가 | 통과한 자세 후보 | 정답에 맞은 상체 |
|---|---:|---:|---:|---:|---:|
| YOLO11n Pose | 0 | 296 | 0 | 515 → 515 | 402 → 403 |
| YOLO26n Pose | 0 | 296 | 0 | 500 → 500 | 402 → 402 |
| RF-DETR Keypoint Preview | 3 | 289 | 4 | 853 → 849 | 426 → 428 |

[![RF-DETR의 후보 수가 줄어든 사진 3장, 그대로인 사진 289장, 늘어난 사진 4장을 보여 주는 집계입니다.](images/pixels/study.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ko#pxStudy)

- **후보 수만 보면 놓치는 차이가 있습니다.** [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ko&inspectModel=fall#pxStudy)의 후보 수는 모든 사진에서 그대로였지만 정답에 맞은 상체는 하나 늘었습니다. RF-DETR은 7장에서 후보 수가 바뀌었습니다. 늘어난 사진이 4장으로 줄어든 사진 3장보다 많았지만 전체 후보 수는 4건 줄었습니다.
- **다른 조합도 비교했습니다.** WebKit에서 읽기 설정을 바꾸자 55장에서 픽셀 값이, 10장에서 RF-DETR의 후보 수가 달라졌습니다. [두 브라우저의 기본 설정끼리](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=torso&panel=pixels&lang=ko&path=cd-wd&inspectModel=rf#pxStudy) 비교하면 각각 296장과 47장이었습니다. 주 비교에서 RF-DETR의 후보 수가 달라진 7장은 모두 ICC 색상 프로필이 있는 144장에 속합니다. 이 분포만으로 원인을 단정할 수 없습니다.
- **무손실 대조 실험도 했습니다.** OpenCV가 읽은 RGB 값으로 원래의 메타데이터가 없는 PNG를 만들었습니다. 두 브라우저의 두 설정 모두 296장 전체에서 원래 RGB 값을 그대로 복원했습니다. 이 PNG에는 모델을 실행하지 않았습니다.

사람 점수가 0.25 이상이고 양쪽 어깨와 양쪽 골반 네 지점이 각각 0.30 이상이면 자세 후보에 포함했습니다. 표의 후보 수는 주석에 따라 일부 결과를 제외하기 전의 값입니다. 정답 상자와 IoU 0.50 이상으로 일대일 대응하고, 네 관절 거리의 제곱평균제곱근이 정답 상자의 긴 변 길이의 10% 이내이면 정답에 맞은 것으로 셌습니다. 이미 살펴본 표본에 자체 기준을 적용한 결과입니다. 모델의 우열, 현장 정확도, 긴급 상황 대응 시간을 판단할 근거로 쓸 수 없습니다.

## 재현하기

[실험 전에 확정한 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/7c54b210cffff2bd13aab1c8a551427a6094f6f5/research/decoder-plan.json) · [두 번의 실행 기록](../research/decoder-runs.json) · [사진별 집계](../research/decoder-records.json) · [차트 데이터](../outputs/decoder-check.json) · [화면 캡처 코드](../research/capture-pixels.cjs)

아래 명령은 사진이나 가중치 없이 집계를 다시 계산합니다. 두 번의 실행 기록이 바이트 단위로 같아 한 벌만 공개했습니다. 두 실행의 일치 여부를 직접 검증하려면 아래의 전체 실행을 진행하세요.

~~~sh
python research/decoder_score.py
python -m unittest test_decoder
~~~

[환경·데이터·가중치 준비](pose-check.ko.md)에서 RF 모델 변환과 일치 검사까지 마치고 같은 터미널에서 `LAB`과 `RF`를 유지하세요. Pillow 13.0.0을 추가하고 Node 25.4.0에서 `playwright-core` 1.66.0을 불러올 수 있게 합니다. 별도로 설치한 Playwright Core 1.59.1 모듈의 절대 경로를 `PW_WEBKIT`에 지정하고 해당 버전의 WebKit을 준비합니다. 시스템 Chrome을 사용했고 데이터는 로컬 프로세스 사이에서만 주고받았습니다. 브라우저 페이지의 외부 요청은 없었습니다. 한 사진 안에서 RGB가 완전히 같을 때만 계산을 재사용해 한 차례에 2,667번 추론했습니다. OpenCV 기준선은 이전 실험과 사진별 집계가 일치했습니다.

~~~sh
for pass in a b
do
  python research/decoder_collect.py "$LAB/read-$pass.json" --cache "$LAB" --rf "$RF"
done
python research/decoder_score.py --input "$LAB/read-a.json" "$LAB/read-b.json"
~~~

[로컬 서버](pose-check.ko.md)를 띄우고 별도 터미널에서 다음 명령으로 화면을 점검하세요. WebKit 검사 때는 Node에서 해당 버전의 `playwright-core`를 불러와야 합니다. 화면 캡처에는 Chrome을 씁니다.

~~~sh
node research/check-pixels.cjs http://127.0.0.1:8787/
PIXEL_RUN=1 GPU=1 node research/check-pixels.cjs http://127.0.0.1:8787/
ENGINE=webkit PIXEL_RUN=1 node research/check-pixels.cjs http://127.0.0.1:8787/
node research/capture-pixels.cjs http://127.0.0.1:8787/
~~~

## 출처와 라이선스

[프로젝트 코드](../LICENSE)는 Apache-2.0이며 [모델 가중치와 추론 엔진](pose-check.ko.md)은 각각의 이용 조건을 따릅니다. 역 사진은 CC0입니다. [COCO Consortium](https://cocodataset.org/dataset/termsofuse.htm)의 val2017 v1.0 사람 관절 주석([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))에서 일부를 골라 집계를 만들었습니다. 평가 사진에는 별도 [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)이 적용됩니다. 평가 사진과 모델 가중치는 저장소에 넣지 않았습니다.
