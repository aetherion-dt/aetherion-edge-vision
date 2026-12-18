# 입력 조건별 검출기 비교

[English](detectors.md) · **한국어** · [日本語](detectors.ja.md)

[← 프로젝트 개요](../../README.ko.md)　·　[데모 찾기 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko)　·　실험 안내 6 / 7

연구용으로 공개한 예시입니다. 실제 안전 판정에 사용하지 마세요. 명령어는 저장소 최상위에서 실행합니다.

## 어디를 확대할지 학습할 수 있을까요?

[**두 방법 비교**](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko) · [새로 찾은 경우](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko&filter=gain#slStudy) · [RF-DETR이 놓친 경우](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko&detector=rf&filter=loss#slStudy) · [검출기 바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/selector.html?lang=ko&detector=rf) · [장면에 적용](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&policy=learned&model=1&refs=1)

RF-DETR Seg Nano를 선택하고 새로 놓친 경우와 찾은 경우를 하나씩 고르세요. 위치도에서 구역을 바꾸고 A와 B를 전환해 보세요. 그런 다음 다른 장면에서 AI를 직접 실행하세요. 비교 화면은 저장한 예측으로 재집계하고, 실행 예시에서는 요청할 때 기기에서 검출기를 돌립니다.

[방법](../selector.ko.md)

## 다른 장면 네 쌍에서 한 구역 더 보기

[**비교 화면 열기**](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1#zStudy) · [구역 선택 분포](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1&detail=maps#zStudy) · [CPU 소요 시간](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1&detail=times#zStudy) · [브라우저에서 검산](https://aetherion-dt.github.io/aetherion-edge-vision/zoom.html?lang=ko&study=1&detail=verify#zStudy)

장면 한 쌍을 고르고 높이 구간을 바꿔 보세요. 자동으로 고른 결과와 15곳의 평균을 비교하세요. 두 번째 모델에서도 짝을 찾지 못한 예측이 같은 방향으로 변하는지 확인하세요. 재집계 단추를 누르면 시각별로 어떤 상자가 일치했는지 볼 수 있습니다.

[실험 안내](../zoom.ko.md)

## 새 모델은 작게 찍힌 사람을 더 잘 찾을까요?

[ECCV 2026 RT-DETRv4-S](https://arxiv.org/abs/2510.25257)와 YOLO26s를 같은 COCO val2017 사진에서 실행했습니다. 300장으로 점수 기준을 정한 뒤 ID와 파일 해시가 겹치지 않는 다른 300장으로 평가했습니다. 정답 상자의 면적이 1,024px² 미만일 때 작게 찍힌 사람으로 분류했습니다.

![평가용 사진 300장에서 작은 사람 재현율 40.7%, 58.2%, 37.2%와 전체 사람 오탐 101, 434, 112건. 아래에는 별도 CPU 실험의 처리 시간](../images/guide/costs.ko.svg)

**같은 점수 기준과 같은 오탐 목표는 서로 다른 질문입니다.** 둘 다 0.35로 설정하면 RT-DETRv4-S가 작게 찍힌 사람을 122개 더 찾고 오탐도 333건 늘어납니다. 기준 설정용 사진에서 오탐 상한을 맞춰 0.51로 고정하면 평가용 사진에서 25개 덜 찾고 오탐은 11건 더 발생합니다.

![JPEG 품질 30으로 다시 압축했을 때 두 모델의 적중 수는 284에서 145, 259에서 170으로 감소하고 오탐은 101에서 68, 112에서 80으로 감소](../images/guide/compression.ko.svg)

원본에서 앞섰던 모델이 재압축한 사진에서는 더 많은 사람을 놓쳤습니다. 같은 사진을 변형한 탐색 실험입니다. 실제 촬영 거리, 쓰러짐·화재 감지 성능, 다른 데이터셋에서의 순위까지 설명하지는 않습니다.

[실험 설계·신뢰구간·재현 방법](../detector-trial.ko.md) · [오탐과 재현율 화면](../images/guide/recall.ko.jpg) · [화질 실험 화면](../images/guide/quality.ko.jpg) · [평가 결과 JSON](../../outputs/detector-holdout.json) · [입력 조건별 JSON](../../outputs/detector-stress.json)

## 화면에 맞추는 과정에서 작은 사람이 사라질까요?

비교 화면은 영상을 960×540에 맞춥니다. 이 과정을 건너뛰고 원본 프레임을 모델에 직접 주면 어떻게 될까요? 같은 사진 300장으로 Chrome에서 두 방식을 실행했습니다. **YOLO26s는 작은 사람을 93건 더 찾고** 오탐도 9건 더 냈습니다. 점수 기준 0.51의 RT-DETRv4-S는 69건 더 찾고 오탐이 22건 늘었습니다.

![Chrome으로 측정한 YOLO26s 결과. 작은 사람 적중이 190건에서 283건으로, 오탐은 96건에서 105건으로 늘었습니다. 왼쪽 그림은 세로 사진이 모델 입력에서 차지하는 영역입니다.](../images/guide/input.ko.jpg)

[브라우저 측정값 비교](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ko#input-path) · [사진별 집계](../../outputs/browser-inputs.json) · [실험 설계](../../research/browser-input-plan.json)

**16:9 카메라에서도 그만큼 더 찾을까요?** YOLO26s의 적중 수가 총 93건 늘었고 그중 91건은 가로가 세로의 1.6배 미만인 사진에서 나왔습니다. 16:9와의 차이가 1% 이내인 사진은 8장뿐이었습니다. 이 사진에서 YOLO26s는 두 입력 방식 모두 작은 기준 상자 15개 중 5개를 찾았습니다. 가로로 넓은 영상에서의 개선 폭을 예측하기에는 표본이 적습니다. [화면 비율별 비교](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ko#frame-shape) · [집계](../../outputs/browser-aspects.json)

로컬 연구 모드에서 **원본** 또는 **16:9**를 선택하고 두 모델을 실행하세요. 사람이 나오는 장면을 멈추고 B의 점수 기준을 0.35와 0.51 사이에서 바꿔 보세요. 다시 추론하지 않고 같은 프레임에서 상자가 달라집니다. 상자 수만으로 정답 여부를 알 수는 없습니다.

**장시간 확인**　공개 영상 한 편의 40개 시점을 원본 모드에서 7시간 30분 동안 900회 확인했습니다. 재생 위치를 바꾼 뒤 두 결과가 표시될 때까지 걸린 시간의 중앙값은 685ms였습니다. [세션별 결과](../../outputs/browser-endurance.json) · [검증 방법과 한계](../detector-trial.ko.md)

## 영상을 줄이면 검출 결과도 달라질까요?

[![런던 공사장 2초 지점. YOLO26s가 원본에서 찾은 사람 상자 3개와 공개본에서 찾은 1개를 같은 공개 영상 위에 표시한 화면입니다.](../images/cadence/video.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=ko)

**런던 공사장 2초 지점**에서 YOLO26s의 사람 상자는 압축하기 전 [960 × 540 캔버스를 거칠 때](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-viewport&lang=ko) 이미 3개에서 1개로 줄었습니다. [주차장 4초 지점](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=80&net=scale35&pair=direct-viewport&lang=ko)에서는 양쪽에 차량 상자가 27개씩 있었지만 짝을 이룬 건 26쌍이었습니다. 화면을 겹쳐 보거나 상자를 선택해 두 화면을 함께 확대해 보세요.

영상 6편에서 시점을 두 곳씩 고정했습니다. 원본을 직접 입력했을 때와 공개본을 입력했을 때 상자 수가 달라진 프레임은 YOLO26s(0.35)에서 **12개 중 9개**, RT-DETRv4-S(0.51)에서 **12개 중 8개**였습니다. 어느 쪽이 맞았는지 판단할 정답 상자는 없습니다. 처음에는 저장된 결과를 보여 줍니다. **이 프레임 직접 실행**을 누르면 내 기기에서 YOLO26s를 실행하고 공개 영상의 저장된 결과와 비교합니다. RT-DETRv4-S 직접 실행은 로컬 연구 모드에서 지원합니다.

[216개 비교 결과](../../outputs/video-agreement.json) · [측정 방법과 출처](../input-resolution.ko.md#video) · [영상 이력 보기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=works&lang=ko). 캡처는 Acabashi의 원본을 가공했으며 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 따릅니다.

## 다른 실험

[**웹 데모 열기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=ko)　/　[영상 자료실](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko)　/　[4채널 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=ko)　/　[설치와 장비](../hardware.ko.md)　/　[실험 기록](../notebook.ko.md)　/　[네 처리 순서 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#reserve)

**프레임 누락**　[같은 낙상을 4.00초에서 비교](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko&clip=forward&tick=20)　·　[126편과 여덟 시작 위치](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko#study)　·　[계산 검증](../dropouts.ko.md)

**낙상 경보 비교**　[뒤로 넘어지는 3.80초 열기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76)　·　[영상 없이 스켈레톤만](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76&mode=pose)　·　[경보 종료 시점 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&method=trend&iou=0.3&tail=plus800#analysis)

[**세 실험 한눈에 보기**](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ko#researchNow)　[움직임까지 보면 쓰러짐을 더 잘 구분할까요?](https://aetherion-dt.github.io/aetherion-edge-vision/fall-study.ko.html) · [두 쪽 PDF](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Fall-Study-KO.pdf) · [낙상 알림 비교](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=ko) · [4채널 측정 결과](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko) · [원시 측정 데이터 v1](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1)

**연구 요약**　[사진을 다시 압축하면 사람 검출 결과가 어떻게 바뀔까?](https://aetherion-dt.github.io/aetherion-edge-vision/findings.ko.html)　·　[PDF 내려받기](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Edge-Vision-Study-KO.pdf)　·　[실험 방법과 데이터](../detector-trial.ko.md)

---

[← 네 채널의 갱신 간격 측정](channels.ko.md)　·　[로컬 실행과 검증, 배포 파일 만들기 →](local.ko.md)
