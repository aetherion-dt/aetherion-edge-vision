# Aetherion Edge Vision

[English](README.md)　·　**한국어**　·　[日本語](README.ja.md)

**한 장면을 두 모델이 다르게 판단한 이유를 직접 확인해 보세요.** 여러 현장의 공개 영상을 재생하거나, 내 기기에서 동영상과 웹캠에 AI를 실행하고, 최대 4개 채널의 이벤트를 검토할 수 있습니다. 에테리온이 연구와 교육을 위해 공개하는 컴퓨터 비전 프로젝트입니다.

[**웹 데모 열기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=ko)　/　[영상 자료실](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko)　/　[4채널 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=ko)　/　[설치와 장비](docs/hardware.ko.md)　/　[실험 기록](docs/notebook.ko.md)　/　[네 처리 순서 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#reserve)

**프레임 누락**　[같은 낙상을 4.00초에서 비교](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko&clip=forward&tick=20)　·　[126편과 여덟 시작 위치](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko#study)　·　[계산 검증](docs/dropouts.ko.md)

**낙상 경보 비교**　[뒤로 넘어지는 3.80초 열기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76)　·　[영상 없이 스켈레톤만](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76&mode=pose)　·　[경보 종료 시점 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&method=trend&iou=0.3&tail=plus800#analysis)

[**세 실험 한눈에 보기**](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ko#researchNow)　[움직임까지 보면 쓰러짐을 더 잘 구분할까요?](https://aetherion-dt.github.io/aetherion-edge-vision/fall-study.ko.html) · [두 쪽 PDF](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Fall-Study-KO.pdf) · [낙상 알림 비교](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=ko) · [4채널 측정 결과](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko) · [원시 측정 데이터 v1](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1)

**연구 요약**　[사진을 다시 압축하면 사람 검출 결과가 어떻게 바뀔까?](https://aetherion-dt.github.io/aetherion-edge-vision/findings.ko.html)　·　[PDF 내려받기](https://aetherion-dt.github.io/aetherion-edge-vision/docs/research/Edge-Vision-Study-KO.pdf)　·　[실험 방법과 데이터](docs/detector-trial.ko.md)

<!-- clocks -->
## 같은 장면을 다시 보려면 몇 초로 가야 할까요?

[**세 가지 시각 비교**](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ko&view=read&sample=S04&step=4) · [누락 구간 찾기](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ko&view=trace&sample=S04&packet=1081) · [공사 현장에서 사람 검출](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local&still=s09-3) · [계산 방법](docs/clocks.ko.md)

한 장면이 평균 FPS로는 **33.598초**, 파일의 재생 시각으로는 **43.315초**에 해당합니다. 화면 속 시계는 **170초**가 지났다고 표시합니다. 다시 재생할 때는 파일의 표시 시각을 씁니다. 현장에서 실제로 지난 시간은 확인할 수 없습니다.

[![공사 현장 사진에서 Chrome으로 사람을 검출하고 두 방식으로 상자를 합친 결과](docs/images/clocks/inference.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local&still=s09-3)

[Arman Keresh · IITU v1 · CC BY 4.0 · 일부 영역 발췌 및 검출 표시](media/SOURCES.ko.md#clock-credits) · [시각 대조 캡처](docs/images/clocks/read.ko.jpg) · [모바일](docs/images/clocks/phone.ko.jpg)
<!-- /clocks -->

## 주황색 고깔 옆 작업자, 어느 상자가 맞을까요?

[**주황색 고깔 옆 보기**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G424&box=4) · [내 파일·카메라](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local) · [900장 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=study) · [초당 한 장씩 추적](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=motion&rate=sparse) · [점수가 왜 128.86일까?](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=score&condition=aligned)

허리를 숙인 작업자의 주석 높이는 **52픽셀**입니다. 흰 점선을 기준으로 보세요. 이 장면에서는 오른쪽 초록색 F2 상자만 겹침 기준을 넘습니다. [차량 너머](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G340&box=5)에서는 반대입니다. **이 장면 분석**을 누르면 미리 계산한 결과 대신 내 브라우저에서 실행한 결과가 표시됩니다.

[![멀리 있는 작업자를 같은 배율로 확대한 두 화면. 흰 점선 4번과 겹침 기준을 충족한 것은 오른쪽 F2 상자입니다.](docs/images/tiles/frame.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G424&box=4)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 정지 화면 발췌·확대 및 상자 표시](media/SOURCES.ko.md#tiles-credits) · [모바일 화면](docs/images/tiles/phone.ko.jpg) · [방법과 한계](docs/tiles.ko.md) · [8개 카메라 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=audit) · [점수를 바로잡으면 사람을 더 찾을 수 있을까?](docs/support.ko.md)

**900장 전체를 보면** YOLO26s에서 한 화면에 최대 12개, IoU 0.50 이상일 때 F2는 NMS가 놓친 주석 171개를 찾고 NMS가 찾은 141개를 놓쳤습니다. 상한을 24개로 높이면 차이가 +30개에서 −44개로 뒤집힙니다. 한 시설에서 연출한 장면이며 모든 사람에게 주석이 달려 있지는 않습니다.

## 두 카메라, 같은 순간일까요?

[흰색 SUV가 회전하는 장면](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=pair&at=36.0&clock=filename) · [80쌍의 동작 기록](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=study) · [내 영상 두 편](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=local) · [이용 방법과 근거](docs/offsets.ko.md)

A를 36초에 두고 **문서 보정식**과 **파일명 시각**을 번갈아 누르세요. B가 42초와 30초 사이를 오갑니다. 이 12초는 두 계산의 차이입니다. 실제 시계 오차는 알 수 없습니다. **차량 AI 체험**에서 두 모델을 직접 실행한 뒤 화면 위의 버튼으로 상자를 바꿔 보세요.

[![Chrome에서 실제로 실행한 YOLO26s가 두 방향에서 찍은 주차장 차량을 표시한 화면](docs/images/offsets/direct.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=pair&at=36.0&clock=filename)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 원본에서 잘라낸 두 장면과 검출 표시](media/SOURCES.ko.md#offsets-credits) · [모바일 화면](docs/images/offsets/phone.ko.jpg) · [원거리 사람 검출 실험](docs/tiles.ko.md)

## 같은 영상의 4초인데 왜 판정이 바뀔까요?

[**내 브라우저에서 모델 실행**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=local&sample=bridge&at=4&model=ppe) · [첫 장면과 근거](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=scene&sample=bridge&at=4&slot=1) · [그림으로 각도 실험](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=lab&angle=90&zoom=0) · [창고 평가](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=study)

교량 공사 장면에서 **모델 불러와 실행**을 누른 뒤 **기준 픽셀로 다시 실행**을 선택하세요. 같은 사람의 안전모를 살펴봐도 영상에서 직접 읽은 화면과 무손실 기준 이미지에서 판정이 달라질 수 있습니다. 아래 예시에서 보류는 미착용을 뜻하지 않습니다.

[![브라우저에서 직접 실행한 두 판정과 사전 계산을 비교하고 RGB 차이를 확대해 표시한 화면](docs/images/ceiling/pixels.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=local&sample=bridge&at=4&model=ppe)

[교량 영상·편집 정보](media/SOURCES.ko.md#focus) · Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [브라우저별 재현 결과](docs/ceiling-pixels.ko.md)

별도의 [창고 영상 72장](docs/ceiling.ko.md)에서는 사람별로 확대해 YOLO26s PPE를 실행했습니다. 안전모 후보를 사람과 연결할 때 상단 40%를 쓰든 몸 방향을 쓰든 미착용 정답 59개 중 같은 10개를 찾았습니다. 43개는 연결 전에 이미 충분히 겹치는 미착용 후보가 없었습니다. 한 영상에서 나온 연구 결과이며 실제 안전 판단에 쓰지 마세요.

## 주차장 3.00초, 한쪽만 연기를 표시한 이유는?

[**같은 화면 비교 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=scene&clip=windsor&tick=15)　·　[49편 다시 집계](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=study&task=flame)　·　[두 모델 직접 실행](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=local)　·　[검증 방법과 결과](docs/plume.ko.md)

같은 순간에 한 모델은 연기를 표시했고, 다른 모델은 기준값에 미치지 못했습니다. 상자를 끄거나 화면을 눌러 확대해 보세요. 예시 8편의 점수는 미리 계산했습니다. **브라우저 추론**에서는 직접 실행할 때만 모델을 불러옵니다.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/plume/phone.ko.jpg">
  <img src="docs/images/plume/scene.ko.jpg" alt="공개 주차장 영상 3.00초를 사전 계산한 화면. 오른쪽에만 연기 신호가 표시됩니다.">
</picture>

<sub>Chrome 캡처 · 영상 발췌, 미리보기 및 상자 추가 · [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm), Huangdan2060, Media News, Local Black Biz, Vandross01 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · LarsMueller, Mostafameraji · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [영상 출처와 제작자](media/SOURCES.ko.md)</sub>

별도 자료인 FIRESENSE에서 불꽃이 있는 11편에는 두 모델이 모두 반응했습니다. 불꽃이 없는 16편에서는 기존 640 모델이 15편, YOLO26s 928이 2편에 반응했습니다. 연기가 없는 9편에는 기존 320 모델이 3편, YOLO26s 928이 0편에 반응했습니다. 초당 5회 관찰해 두 번 확인한 영상 단위 결과입니다. 이 정답으로 시점이나 상자 위치의 정확도는 알 수 없습니다. 연구용이므로 실제 안전 판정에 사용하지 마세요.

## 중간에 화면이 가려져도 1초 뒤 같은 사람을 찾을까요?

[**경계선을 움직여 보기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=24&rate=3&mask=1)　·　[두 방법이 모두 추적을 시작한 경우](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=24&rate=3&mask=1#paired)　·　[실험 방법과 데이터](docs/bands.ko.md)

주차장 화면의 경계선을 움직여 보세요. 같은 검출 결과를 다섯 가지 추적 방법에 넣었습니다. 2초 재생 화면은 인위적 가림의 예시이고, 옆에 표시한 수치는 해당 카메라의 평가 구간 전체를 미리 계산한 결과입니다.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/bands/mobile.ko.jpg">
  <img src="docs/images/bands/compare.ko.jpg" alt="주차장 원본과 가림 효과, 연결 수를 비교한 Chrome 화면" width="100%">
</picture>

YOLO26s로 초당 3장을 관측하고 중간 화면을 가렸을 때 올바르게 연결한 수입니다. 한 쌍은 한 사람을 1초 간격으로 표시한 정답 두 개입니다. 오른쪽 열은 결과를 본 뒤 두 방법 모두 처음부터 추적한 쌍만 다시 센 값입니다.

| 카메라 | 전체 · OC-SORT → ARC-SORT¹ | 모두 시작 · 같은 순서 |
| --- | ---: | ---: |
| [17](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=17&rate=3&mask=1) | 63/432 → 96/432 | 63/92 → 77/92 |
| [24](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=24&rate=3&mask=1) | 84/279 → 104/279 | 84/97 → 86/97 |

카메라 24에서 차이가 **20건에서 2건**으로 줄었습니다. 추적을 언제 시작하는지도 결과에 영향을 줍니다. 같은 연출 장면을 두 방향에서 촬영했으므로 실제 가림이나 다른 현장에서의 성능은 알 수 없습니다.

¹ 움직임 정보만 사용했습니다. 미리보기 출처 — [ToCaDa 2.0.0 · CC BY 4.0](media/SOURCES.ko.md#bands-credits).

## 불꽃을 제대로 짚었는데 왜 검출에서 빠졌을까요?

[**4채널 사건 검토 열기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko)　·　[주차장 장면으로 바로 가기](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&moment=windsor)　·　[브라우저에서 관제 시작하기](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&view=monitor)　·　[해석과 재현 방법](docs/incident.ko.md)

**CH 02**에서 **4.00초**와 **7.00초**를 비교해 보세요. 7초에는 불꽃과 가장 많이 겹친 상자의 점수가 **0.247**로 기준 **0.25**에 못 미칩니다. 한 프레임만 앞으로 가도 저장된 상자가 사라집니다. 수치가 어느 장면에 해당하는지 직접 확인할 수 있습니다.

[![교량 공사, 주차장 화재, 덤프트럭, 연출한 낙상 영상을 각각의 사건 시점에 맞춘 화면](docs/images/incident/channels.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko)

<sub>Chrome · 사전 계산 사례 · Mikael Maffei / Sounds of Changes · Marius Nilsen · Ds02006 · Alam et al. · [각 영상의 출처·이용 조건·편집 내역](media/SOURCES.ko.md#incident)</sub>

서로 다른 공개 영상 네 편을 사건 시점에 맞췄습니다. **실시간 관제 열기 → AI 시작**을 누르면 같은 영상을 관제용 모델로 직접 분석합니다. 사전 계산 예시와는 모델과 설정이 다릅니다. **연구용입니다. 실제 안전 판정에 사용하지 마세요.**

## 사람은 보이는데, 안전모도 보일까요?

[**교량 공사 9초 지점 열기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=bridge&at=9&slot=1)　·　[결과 차트 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko#results)　·　[실험 방법·한계·재현 절차](docs/focus.ko.md)

9초에서 01번을 보세요. 전체 화면에서는 판정을 보류했지만 같은 장면에서 이 사람을 확대하니 안전모 신호가 나옵니다. 앞 장면으로 옮겨 보류되는 구간을 확인하고 **브라우저에서 실행**을 눌러 직접 비교해 보세요.

[![교량 공사 9초 장면. 같은 사람의 전체 화면 판정 보류와 확대 후 안전모 신호](docs/images/focus/bridge.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=bridge&at=9&slot=1)

<sub>Chrome에서 캡처한 사전 계산 예시 · 영역 확대와 표시 추가 · [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [세 자료의 원본과 이용 조건](media/SOURCES.ko.md#focus)</sub>

별도의 검증 이미지 200장에서 YOLO26s PPE가 맞힌 미착용 정답은 179개 중 **30개에서 56개**로 늘었습니다. 33개를 새로 찾고 7개를 놓쳤으며, 확대 후에도 123개를 놓쳤습니다. 반면 현장 사진 9장에서 작게 찍힌 사람 중 찾아낸 14명은 확대 후에도 **전원 보류**했습니다. 현장 사진에는 개인별 착용 정답이 없습니다. **연구 공개판입니다. 실제 안전 판정에 사용하지 마세요.**

[**카메라 중단·복귀 시험 ↗**](docs/focus.ko.md#camera-recovery)　Mac 한 대에서 모의 카메라 연결을 **36번 중단하고 모두 복구**했습니다. 지운 판정이 다시 나타난 경우는 **0건**이었습니다. 다만 연결이 유지된 채 새 프레임만 끊기면 이전 판정을 지우는 데 **3.447~3.593초**가 걸렸습니다. 실물 카메라 분리와 컴퓨터 절전은 시험하지 않았습니다.

## 트럭 한 대에 그려진 두 상자

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/guide/mobile.ko.jpg">
  <img src="docs/images/guide/frame.ko.jpg" alt="덤프트럭 112번 프레임에서 흰색 기준 상자와 두 모델의 검출 상자, 겹침 비율 0.8844와 0.4998을 함께 보여 주는 실제 데모 화면">
</picture>

*5.60초, 112번 프레임. 두 모델 모두 트럭을 찾았습니다. 주황색 상자는 트럭 뒤쪽의 설비까지 포함해 사람이 표시한 영역과 덜 겹칩니다.* [Ds02006 · 퍼블릭 도메인 · 발췌 및 주석](media/SOURCES.ko.md#guide-visuals)

## 어디서부터 사건으로 볼까요?

[**공개 영상에 직접 표시하기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=windsor)　·　[도로 포장 0.40초](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=paver&tick=8&reveal=1#anWorkspace)　·　[결과와 비공개 검토 방법](docs/annotation.ko.md)

눈에 보이는 구간을 먼저 표시한 뒤 미리 계산한 두 신호를 비교하세요. 도로 포장 장면에서 안전모 신호가 나온 횟수는 **40번 중 8번과 0번**이었습니다. 확대 화면에서 17 × 17픽셀 상자를 확인해 보세요. 이 숫자만으로 어느 모델이 맞는지는 알 수 없습니다. 현장 검토에는 예측을 숨기고 검토자의 기기에서 원본을 확인하는 별도 양식을 씁니다.

[![주차장 화재 2.80초에서 두 예측을 나란히 확대한 Chrome 실제 화면. Marius Nilsen, CC BY 3.0.](docs/images/annotation/scene.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=windsor&tick=56&reveal=1#anWorkspace)

## 30초 만에 판정 차이 확인하기

1. 비교 홈에서 **검출 상자는 왜 다를까?** 메뉴를 엽니다. 영상 아래 범례를 눌러 흰색 기준선과 두 모델의 상자를 하나씩 켜 보세요.
2. **겹침 기준**을 0.50에서 0.49로 내립니다. 112번 프레임의 YOLO26n 결과는 0.4998입니다. 상자는 그대로인데 판정이 바뀝니다.
3. **초기화 → 다음 차이 보기**로 48·112·144번 프레임을 살펴보세요. **링크 복사**로 공개 샘플의 시점, 기준과 상자 표시 상태를 공유할 수 있습니다.

![같은 트럭을 0.8초 간격으로 평가한 10개 프레임에서 YOLO11n은 10회, YOLO26n은 7회 적중](docs/images/guide/frames.ko.svg)

같은 트럭 한 대를 열 번 관찰한 사례입니다. 다른 차량의 오탐은 세지 않았습니다. 적중 여부는 반올림 전 겹침 비율(IoU)로 계산합니다. [수동 기준](outputs/truck-reference.json) · [검출 결과](outputs/home-compare.json) · [모바일 화면](docs/images/guide/mobile.ko.jpg)

## 내 기기에서 두 모델 실행하기

![샘플·파일·웹캠에서 같은 프레임을 두 워커에 전달해 각각 추론하고, 두 결과가 모두 도착하면 분할 화면을 갱신하는 흐름](docs/images/guide/pipeline.ko.svg)

| 해 보고 싶은 일 | 시작하는 곳 | 화면에서 확인할 내용 |
|---|---|---|
| 검출 상자 비교 | [비교 홈](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=ko) | 경계선을 움직이고 **다음 차이**로 검출 수가 다른 시점을 찾습니다. 상자가 많다는 사실만으로 정답을 알 수 없습니다. |
| 내 영상·웹캠 분석 | [비교 홈](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ko) | 모델 조합과 사람·차량 중 대상을 고른 뒤 **동영상 선택** 또는 **웹캠 시작**을 누릅니다. |
| 불꽃·안전모·자세 분석 | [브라우저 AI](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=ko) | 대상을 고르고 샘플로 시작합니다. 후보가 표시된 시점의 원본을 검토하세요. |
| 가림·프레임 저하 실험 | [자세 재생](https://aetherion-dt.github.io/aetherion-edge-vision/replay.html?lang=ko) | 같은 관절 좌표에서 순간 자세와 시계열 규칙, 판정 보류 구간을 비교합니다. |
| 속도 측정 | [내 기기 테스트](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html?lang=ko) | 카메라 없이 기기에서 처리 시간을 재고 JSON으로 저장합니다. |

홈의 **사전 계산**은 지정된 두 모델의 저장 결과입니다. **두 모델 동시 실행**을 누르면 선택한 모델이 브라우저에서 같은 프레임을 처리합니다. 첫 실행 시 모델과 실행 파일을 내려받습니다. 모델별 처리 시간과 영상 재생 속도는 다릅니다. [분할 화면 캡처](docs/images/guide/compare.ko.jpg)

## 네 채널에서 이벤트 검토하기

[화재 원경 예시](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=ko)에서 **AI 시작**을 누릅니다. **채널 상태**에서 마지막 갱신과 지연을 확인하고, 유형별 건수를 누르면 목록을 좁힐 수 있습니다. 이벤트를 열어 확인·오경보·판단 유보 중 하나를 기록한 뒤, 중지 전에 CSV나 JSON으로 저장하세요.

![차량 화재, 야간 건물 화재, 창고 연기, 건물 사이 불꽃을 실제 브라우저 추론으로 분석하며 이벤트 목록을 표시하는 4채널 관제 화면](docs/images/guide/monitor.ko.jpg)

*공개 영상 4편을 브라우저에서 순차 분석한 화면입니다. 네 채널의 시각은 서로 독립적입니다.* [Marius Nilsen · Media News · Huangdan2060 · Local Black Biz · CC BY 3.0 · 발췌 및 검출 표시](media/SOURCES.ko.md#guide-visuals)

화재·연기·안전모 미착용·쓰러짐 표시는 사람이 확인할 후보입니다. 연기 모델은 밝기 변화에도 반응합니다. 연구용 데모를 생명·안전 경보나 개인에 대한 조치의 근거로 사용하지 마세요.

위 화면과 별도로, Mac 한 대에서 화재·차량·작업자·쓰러짐 재연 영상 4편을 1배속으로 35분 재생했습니다. 결과가 총 11,986회 갱신됐고, 채널별로 초당 1.426–1.428회였습니다. 네 채널을 합쳐 갱신 간격이 1초를 넘긴 경우는 11번이었고 최장 간격은 1.58초였습니다. 그사이 짧은 사건은 놓칠 수 있습니다. [측정값](outputs/four-streams.json) · [방법과 한계](docs/detector-trial.ko.md)

## 웹캠 없이 카메라 입력 중단과 복구 시험하기

[![브라우저에서 만든 합성 시험 영상과 YOLO11n 실제 추론. 최근 12초 동안 프레임과 AI 결과의 갱신을 비교합니다.](docs/images/camera-check/live.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ko)

이 화면에서는 **영상은 합성이고 AI는 실제로 동작합니다.** 웹캠 권한이 필요 없습니다. **AI 시작 → 입력 일시 중단 → 입력 재개**를 눌러 두 줄이 함께 멈추는지 확인하세요. 재개 후 첫 결과까지 걸린 시간에는 처리 대기와 추론이 포함됩니다. 실물 장치와 탐지 정확도는 별도 시험이 필요합니다.

[**합성 입력으로 점검하기**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ko) · [실물 카메라와 파일 연결 방법](docs/camera-check.ko.md)

## 두 시간축에서 낙상 신호가 나왔는데 왜 한쪽만 맞았을까요?

[직접 비교하기](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko&tick=20)　·　[두 개씩 누락](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko&run=2#study)　·　[네 가지 동작](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko#actions)　·　[실험 노트](docs/dropouts.ko.md)

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/dropouts/phone.ko.jpg">
  <img src="docs/images/dropouts/replay.ko.jpg" alt="입력은 각각 21개이고 겹침률은 70.0%와 22.9%인 두 시간축의 실제 화면" width="100%">
</picture>

**4.00초**에 두 시간축 모두 같은 연출 낙상에 신호를 냈습니다. 양쪽 모두 33개 중 21개를 썼습니다. 번갈아 빠지면 한 구간으로 이어져 주석과 **70.0%** 겹칩니다. 네 개씩 빠지면 두 구간으로 갈라지고, 입력 시각만으로 만들 수 있는 최대 겹침률도 **22.9%**에 그쳐 기준 30%에 미달합니다.

세 명의 낙상 61편을 가림 없이 시계열로 비교했습니다. 여덟 시작 위치에서 일치한 낙상은 평균 **32건에서 5.5건**으로 줄었습니다. 네 개씩 빠지면 입력 시각과 연결 규칙만으로 평균 47.375건이 기준을 넘을 수 없었습니다. 누락을 모의하고 미리 계산한 결과입니다. [Alam 외의 영상에서 추출한 스켈레톤 · GMDCSA-24 · CC BY 4.0](media/SOURCES.ko.md#fall-review-examples)

## 낙상 경보가 처음 울린 순간 비교하기

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/fall-review/mobile.ko.jpg">
  <img src="docs/images/fall-review/player.ko.jpg" alt="한국어 데모에서 같은 76번 프레임을 보고 순간 자세는 일상 동작, 시계열은 낙상 경보로 판정한 화면">
</picture>

[뒤로 넘어지는 장면](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76)에서 **시계열은 3.80초, 순간 자세는 4.20초**에 첫 경보를 냅니다. 두 카드의 첫 경보 시각을 번갈아 눌러 보세요. 하단 35%의 관절을 가리거나 표본을 절반으로 줄이면 경보와 판정 보류 구간이 바뀝니다. 이 6편은 배포 영상에서 미리 계산한 사례입니다. [스켈레톤 전용 링크](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76&mode=pose)는 원본 영상을 요청하지 않습니다.

[4채널 실시간 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=ko)에서 **AI 시작**을 누르면 브라우저에서 AI가 실행됩니다. 공개 낙상 영상 3편에서 나온 **낙상 후보 → 이 시점의 두 방식 비교**를 선택하면 경보 전후 최대 5초를 확인할 수 있습니다. 비교 창을 닫아도 채널과 필터가 유지됩니다. 관제 경보와 두 연구용 판정은 서로 다른 규칙을 사용합니다.

[별도로 분석한 원본 영상 126편](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&method=trend&iou=0.3&tail=plus800#analysis)에서는 첫 경보를 그대로 두고 시계열 경보의 종료만 0.8초 늦춰 봤습니다. 주석과 일치한 낙상은 **34건에서 45건**으로 늘었지만, 일상 영상에서 경보가 울린 시간도 **95.8초에서 129.0초**로 늘었습니다. 첫 감지가 빨라진 사례는 없습니다. [연구 방법과 한계](docs/fall-review.ko.md) · [결과 차트](docs/images/fall-review/analysis.ko.jpg) · [모바일 화면](docs/images/fall-review/mobile.ko.jpg)

*실제 웹 데모 캡처. Alam 외, GMDCSA-24. CC BY 4.0 영상의 발췌·크기 조정·포즈 표시와 변경 내역은 [출처](media/SOURCES.ko.md#fall-review-examples)를 참고하세요.*

## 알림이 낙상 시간대에 울렸을까요?

[![재연 낙상 61건을 네 방식으로 분석한 실제 웹 화면. 시계열 방식에서 일치 34건, 시간 겹침 부족 20건, 알림 없음 7건입니다.](docs/images/cadence/alerts.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=trend&iou=0.3&lang=ko)

**조건 하나만 바꿔 보세요.** TCN 16을 선택한 [구간 비교 화면](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=tcn16&iou=0.3&lang=ko)에서 최소 시간 겹침 비율을 **0.3에서 0.1로** 낮춥니다. 같은 알림인데도 탐지 건수가 0건에서 10건으로 바뀝니다. 낙상 영상에서 나온 알림 55건 중 48건은 시간을 정확히 맞춰도 처음 기준을 채울 수 없을 만큼 짧았습니다.

| 비교 항목 | 순간 자세 | 시계열 변화 |
|---|---:|---:|
| [네 동작 구분](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=actions&lang=ko) · CAUCAFall v5 평균 재현율 | 77% | 73% |
| 같은 영상에서 화면 하단 35%에 있는 관절을 숨긴 경우 | 32.5% | 40% |
| [낙상 구간](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=ko) · 시간 IoU 0.3 이상으로 탐지한 건수 | 34 / 61 | 34 / 61 |
| 일치하지 않은 알림 수 · 중복 알림 포함 | 85 | 105 |
| 일치한 알림의 추정 지연 중앙값 | 0.65초 | 0.60초 |

첫 실험은 10명 중 매번 2명을 학습에서 제외해 평가합니다. 쓰러짐·앉기·무릎 꿇기·물건 줍기에 같은 비중을 주고 보류도 분모에 넣었습니다. 두 번째는 이전에 살펴본 GMDCSA-24 영상 126편과 v2.1 시각 주석을 사용합니다. 200ms 간격의 표본으로 추정한 지연이므로 50ms 차이로 추론 속도의 우열을 판단할 수 없습니다. [설계와 한계](docs/pose-actions.ko.md) · [영상 단위 집계](outputs/action-study.json) · [구간 단위 집계](outputs/alert-study.json)

## 원거리에서 무엇이 잘 보이지 않을까요?

[물류센터·철도 작업장·공항 통로·주차장을 함께 열고](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=distance&lang=ko) **AI 시작**을 누르세요. 기둥 뒤에서 다시 나타나는 작업자를 찾아보세요. 주차장에서는 그늘과 햇빛 아래의 차를 비교해 보세요. 공항은 이동하면서, 주차장은 드론이 한곳에 머물며 촬영했습니다. 네 영상은 각각 8초마다 처음부터 재생됩니다. [영상 한 편씩 살펴보기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ko)

[![물류센터에서 일부 가려진 작업자, 철도 작업장, 공항 무빙워크, 상공에서 본 주차장을 담은 라이브러리 화면](docs/images/cadence/distance.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ko)

*원본 4편에서 발췌한 프레임을 축소한 실제 라이브러리 화면.* [domdomegg · ŠJů, Wikimedia Commons · Frank Vincentz · Lukas Sevcik · CC BY-SA 4.0](media/SOURCES.ko.md#distance)

**줄여 보면 안전모는 몇 픽셀일까요?** SARD v1의 주석을 너비 640픽셀로 환산하면 안전모 높이 중앙값이 **7.67픽셀**입니다. 주석 2,245,512개 중 8픽셀 미만인 비율은 50.94%입니다. 아래쪽 끝 픽셀까지 세면 46.22%로 달라집니다. 같은 대상을 여러 프레임에 걸쳐 표시한 주석도 포함합니다. [너비와 집계 기준 바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=scale&width=640&limit=8&lang=ko) · [계산 가정과 자료](docs/input-resolution.ko.md)

<details>
<summary><strong>무엇을 새 평가에 쓸 수 있을까요?</strong></summary>

[생산시설 자료의 MP4 항목 691개](https://data.mendeley.com/datasets/xjmtb22pff/1)를 배포처의 SHA-256으로 묶으면 658개입니다. 이 중 9개는 학습·시험 폴더 양쪽에 있습니다. 같은 장면이나 참여자가 겹치는지 별도로 확인해야 합니다. **이번에 독립 평가용으로 등록한 영상은 0편**입니다.

[![고유 해시 658개와 두 폴더에 공통인 해시 9개를 보여 주는 데이터 목록 화면](docs/images/field-intake/candidates.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko#field-check)

[집계 방식 바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko#field-check) · [등록·분리·독립 검토 절차](research/field-intake.ko.md)

**20초짜리 영상이 0.02초로 계산된 이유는?** 평균 프레임률로 계산한 시간과 영상에 기록된 시각을 비교해 보세요. 타임랩스를 포함한 원본 9개의 시간을 검증했습니다. 원본 이미지를 공개하거나 AI 분석을 하지는 않았습니다.

[![원본 9개 시간 정보 비교](docs/images/source-clock/airport.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=walkway&using=avg#source-clock)

[**시각표 비교하기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=walkway&using=avg#source-clock)　·　[간격이 길어진 순간](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=factory4&using=avg&packet=21#source-clock)　·　[제외한 타임랩스](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=park&using=avg#source-clock)　·　[검증 방법과 출처](docs/source-clock.ko.md)

**표시 시각이 뒤섞이면 영상이 손상된 걸까요?** 굴착 공사 영상 42편 중 40편에서 파일 순서와 표시 순서가 달랐지만, 모두 표시 시각 검사를 통과했습니다. 패킷이 손상된 영상은 나머지 2편이었습니다. 그중 한 편은 시각 정보도 정상이었습니다.

[![패킷 검사와 제외 기준](docs/images/streams/order.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&archive=0&frame=4#field-streams)

[합성 예시로 표시 순서 확인 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&archive=0&frame=4#field-streams) · [패킷 검사와 제외 기준](docs/field-streams.ko.md)

<!-- scene-audit -->
산업현장 장면표에서 이미지 수를 기재하고 사람이 두 명 이상인 행은 **68개**였습니다. 캠퍼스 자료에서는 배포처의 예외 목록을 적용하고 남은 카메라 파일 **35개 중 19개**에서 사람 항목 두 개 이상과 자동차 항목의 시간이 겹쳤습니다. 원본 검토 순서를 정하는 데 쓰는 수치입니다. 독립 평가에 새로 등록한 영상은 **0편**입니다.

[화면에서 직접 확인](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0#source-audit) · [집계 방법과 출처](research/scene-audit.ko.md)
<!-- /scene-audit -->

<!-- construction-labels -->
사진과 주석 12,135쌍을 대조했습니다. 모든 상자가 화면 안에 있고, 높이가 사진의 1/9 이하인 인물 상자가 두 개 이상인 사진은 9개 장면에서 178장이었습니다. 이 중 100장이 한 장면에 몰려 있었습니다. [경계 조건 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=strict#source-audit) · [작게 찍힌 사람이 둘 이상으로 표시된 사진은 몇 장일까요?](research/site-labels.ko.md)
<!-- /construction-labels -->

</details>

<!-- field-pair -->
## 두 카메라와 산업현장 9개 장면

[**두 카메라 비교 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)　·　[**산업현장 9개 장면 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0)　·　[양쪽 모두 2회 추론 · 좌우 절반 → 중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180)

공통 타임라인에서 15초 동안의 두 화면을 나란히 봅니다. 분할선을 켜거나 브라우저에서 모델을 실행하고 경계선을 밀어 두 방식의 검출을 비교해 보세요. 미리보기는 초당 1장입니다. 아래 사전 측정은 원본을 사용했습니다.

[![축소한 두 화면에서 WASM으로 직접 추론하고 경계선으로 두 조건의 검출 상자를 비교하는 화면](docs/images/field-pair/campus-actual.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)

표에는 전체 화면 → 중앙 겹침 순으로 작은 상자 일치 수를 표시했습니다. 빗금 뒤는 작은 주석 상자 수입니다. 점수 하한은 0.35이고 중앙 겹침은 사진당 한 번 더 추론합니다.

| 모델 | 캠퍼스 · 17 | 캠퍼스 · 24 | 산업현장 |
| --- | ---: | ---: | ---: |
| YOLO11n | 0 → 5 / 37 | 5 → 19 / 45 | 6 → 12 / 21 |
| YOLO26s | 4 → 8 / 37 | 17 → 30 / 45 | 8 → 14 / 21 |
| RT-DETRv4-S | 17 → 19 / 37 | 27 → 37 / 45 | 13 → 14 / 21 |

두 방식 모두 두 번씩 추론하면 어떨까요? YOLO26s에서 좌우 절반을 중앙이 겹치게 바꾸자 일치 건수가 17번에서는 7건에서 8건으로 늘고, 24번에서는 31건에서 30건으로 줄었습니다. 24번의 RT-DETRv4-S는 두 방식 모두 37건이었지만 한쪽에서만 찾은 상자가 서로 3개씩 있었습니다.

두 카메라는 한 장소에서 연출한 장면을 찍었습니다. 같은 사람이 여러 번 등장할 수 있습니다. 산업현장 열은 장면별 사진 한 장을 사용하고 사진 자체는 공개하지 않습니다. 개인별 안전모 정답이 없어 착용 여부나 현장 성능을 판단할 수 없습니다.

**안전모 신호는 추론 전에 표시한 장면에만 나왔습니다.** 점수 하한 0.35에서 중앙을 겹쳐 나누면 작은 상자 21개 중 착용 신호만 나온 상자는 YOLO11n PPE가 3개, YOLO26s PPE가 1개였습니다. 표시한 세 장면을 빼면 전체 화면과 중앙 겹침 모두에서 두 모델이 남은 15개 상자에 연결한 착용·미착용 신호는 0건이었습니다. 신호가 없을 때는 착용 여부를 판단할 수 없습니다.

[84개 조합 살펴보기](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0#ws-recheck) · [두 카메라 비교 · 실험 방법과 결과](docs/two-views.ko.md) · [산업현장 9개 장면 · 실험 방법과 결과](docs/site-trial.ko.md) · [원본 출처와 변경 내용](media/SOURCES.ko.md#field-pair-credits)
<!-- /field-pair -->

<!-- prior-history -->
## 직전 화면을 쓰면 추적이 얼마나 달라질까요?

[F2C24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) · [F2C17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) · [직전 1장 → 직전 5장](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3) · [실험 방법과 전체 표](docs/prior-history.ko.md)

**사전 측정** · A는 첫 검출 결과의 복사본을, B는 0.2초 전의 실제 검출 결과를 한 번 더 받습니다. YOLO26s와 ByteTrack을 사용했고 화면 중앙을 겹쳐 나눴습니다. 마지막 관측 간격이 800ms가 되도록 중간 검출을 뺐습니다.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/prior-history/phone.ko.jpg">
  <img src="docs/images/prior-history/compare.ko.jpg" alt="24번 카메라의 ByteTrack 입력 시점과 전체 27쌍 중 11쌍, 12쌍이 맞은 두 조건">
</picture>

| 카메라 | 전체 쌍 | 양 끝 검출 | 시작 번호 · A → B | 일치 · A → B | 일치 · 직전 5장 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 29 | 5 | 5 → 2 | 2 → 1 | [0](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 27 | 17 | 17 → 13 | 11 → 12 | [16](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) |

한 카메라에서 1쌍이 늘고 다른 카메라에서 1쌍이 줄었습니다. 카메라별로 차이가 난 한 구간을 빼면 나머지 12개에서 총 차이는 0입니다. 이 장면에서 관측을 인위적으로 뺀 결과입니다. [추적기 6종과 시작 조건 5개 비교](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)에서 35,100행을 확인할 수 있습니다.
<!-- /prior-history -->

<!-- tracker-start -->
## 첫 입력을 두 번 주면 왜 추적 결과가 달라질까요?

[추적기 6종 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [실험 방법과 대조 조건](docs/tracker-start.ko.md) · [추적 실험 전에 공개한 방법 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)

**시작 조건을 바꿔 미리 측정한 실험입니다.** 일부 추적기는 새로 발견한 상자를 다음 관측에서 확인하고 번호를 붙입니다. 1초 구간마다 초기화할 때 첫 순간에 번호를 받을 수 있는지와 그 번호가 기대한 상자까지 이어지는지를 나눠 봤습니다.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/tracker-start/phone.ko.jpg">
  <img src="docs/images/tracker-start/compare.ko.jpg" alt="첫 입력을 한 번 쓴 경우와 두 번 쓴 경우의 ByteTrack 결과 및 추적기 6종 비교 화면">
</picture>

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

**24번 카메라**에서 ByteTrack은 두 조건 모두 29쌍 중 18쌍의 양 끝에 검출이 있었습니다. 한 번만 입력했을 때는 이 18쌍에 시작 번호가 없었고, 같은 입력을 한 번 더 주면 18쌍 모두 시작 번호를 받아 12쌍이 올바르게 이어졌습니다. 자체 규칙은 두 조건 모두 8쌍이었습니다. 자체 규칙과의 일치 건수 차이는 −8에서 +4로, 17번에서는 −2에서 0으로 바뀌었습니다.
<!-- /tracker-start -->

<!-- one-second -->
## 0.8초 동안 관측이 끊겨도 같은 사람을 다시 찾을까요?

[1초 추적 비교 열기](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [실험 방법과 결과 보기](docs/one-second.ko.md) · [F2C24 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180)

**사전 측정 결과입니다.** 연출 영상을 계속 촬영한 상태에서 추적기에 전달하는 중간 관측만 인위적으로 뺐습니다. 실제 가림에 대한 평가에는 별도 영상이 필요합니다.

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/continuity/phone.ko.jpg">
  <img src="docs/images/continuity/compare.ko.jpg" alt="17번 카메라의 0.8초 공백 시험. 생략한 관측 세 개와 다섯 가지 연결 방식의 결과를 보여 주는 실제 화면">
</picture>

17번의 32쌍과 24번의 29쌍에는 같은 사람이 여러 번 등장할 수 있습니다. 추적기는 1초마다 초기화합니다. 사전에 정한 주요 비교는 YOLO26s, 중앙이 겹치는 두 영역, 양 끝 점수 하한 0.35, 관측 간격 0.8초입니다. 첫 번째 수치 열은 양 끝에서 모두 검출된 쌍을, 다음 세 열은 주석과 일치한 연결을 셉니다. 네 열 모두 검출을 놓친 쌍까지 분모에 포함합니다.

| 카메라 | 양 끝 검출 | 속도 예측 | 공백 후 복구 | 양방향 확인 |
| --- | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5/32 | 0/32 | 2/32 | 1/32 |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18/29 | 0/29 | 8/29 | 5/29 |

**사선 칸을 먼저 보세요.** 속도 예측은 마지막 관측 뒤 610 ms가 지나면 연결을 끊습니다. 공백이 800 ms이면 이 열의 값은 항상 0입니다. 복구 방식은 한도를 950 ms로 늘리고 연결 기준도 함께 바꿉니다. 유지 시간을 늘린 효과만 따로 측정할 수는 없습니다.

- F2C17 · 속도 예측에 복구 기능을 더했을 때 일치한 연결 수의 변화는 **+2**, 다른 주석 상자로 이어진 건수의 변화는 **0**입니다. 역순으로도 확인하면 일치한 연결 1건이 남고, 제안했던 연결 1건을 보류합니다.
- F2C24 · 속도 예측에 복구 기능을 더했을 때 일치한 연결 수의 변화는 **+8**, 다른 주석 상자로 이어진 건수의 변화는 **0**입니다. 역순으로도 확인하면 일치한 연결 5건이 남고, 제안했던 연결 3건을 보류합니다.
<!-- /one-second -->

<!-- parking-aerial -->
## 주차장 사진을 둘로 나누면 사람을 더 찾을까요?

세 모델에 **촬영분마다 첫 사진 한 장씩, 같은 11장**을 입력했습니다. 주차장 한 곳에서 촬영한 사진에 표시된 사람 상자 177개와 자동차 상자 679개가 기준입니다. 여러 장에 같은 사람과 차가 나올 수 있습니다. 웹에서는 사전 추론 결과만 표시합니다. 사진을 불러오거나 브라우저에서 모델을 실행하지 않습니다.

[![전체·좌우·중앙 겹침·9분할의 재현율, 정밀도, 오탐과 장당 처리 시간을 보여 주는 실제 비교 화면](docs/images/parking-aerial/compare.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1)

| 모델 | 정탐 / 177 | 재현율 | 오탐 | 추가 / 놓침 | 증가 / 동일 / 감소 | 장당 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 1 → 24 | 0.6% → 13.6% | 2 → 8 | 23 / 0 | 5 / 6 / 0 | 23.0 → 46.5 |
| [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=person&cut=0.35&view=squares&still=1) | 18 → 51 | 10.2% → 28.8% | 9 → 24 | 34 / 1 | 8 / 3 / 0 | 44.0 → 88.9 |
| [RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 51 → 81 | 28.8% → 45.8% | 44 → 51 | 33 / 3 | 11 / 0 / 0 | 78.3 → 157.2 |

화살표는 전체 화면에서 중앙 겹침으로 바꾼 결과입니다. 추가와 놓침은 두 방식 중 한쪽만 맞힌 주석 상자 수입니다. 증가·동일·감소는 정탐 수가 늘거나 같거나 줄어든 사진 수입니다. 사진이나 예측을 보고 고르지 않고 11장을 모두 넣었습니다.

신뢰도 기준을 0.35로 두고 사진마다 두 번씩 추론했습니다. 중앙을 겹치자 세 모델 모두 단순 좌우 분할과 비교해 사람 정탐 수가 같거나 1개 줄었습니다. 반면 자동차 정탐 수는 같거나 늘었고, 11장을 통틀어 오탐은 20~28개 줄었습니다. 분할한 영역의 모양도 함께 바뀌었습니다.

[96개 조합 비교하기](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1) · [연구 방법과 전체 표](docs/parking-aerial.ko.md) · [입력 매니페스트](outputs/aerial-inputs.json) · [JSON](outputs/aerial-study.json)
<!-- /parking-aerial -->

## 영상은 나오는데 자세 점수는 왜 사라질까요?

[입력 간격 실험](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=ko)에서 **AI 시작**을 누르세요. 4번 채널을 보면서 **처리 순서**를 **순환**에서 **자세 우선** 또는 **간격 자동 조정**으로 바꿔 보세요. 분석한 화면은 3.5초까지 최신으로 표시하지만, 자세 입력 사이가 영상 기준 0.55초를 넘으면 시계열을 다시 쌓습니다. 최근 60회 기록은 TCN 16이 새로 계산한 점수와 이전 점수의 재표시를 구분합니다. 순서를 바꾸면 집계가 초기화됩니다.

[![같은 영상 네 편을 세 가지 순서로 분석한 실제 화면. 아래 시간축은 새 점수와 이전 점수를 구분합니다.](docs/images/cadence/timing.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&layout=four&repeat=1&lang=ko)

**자세 점수를 유지하는 동안 다른 채널에서는 어떤 일이 생길까요?** M4 Pro 한 대에서 WASM으로 75초씩 두 번 측정했습니다. 유효한 자세 갱신 중 점수가 보인 비율은 순환 방식에서 두 번 모두 **0%**, 간격 자동 조정에서 **87.1%, 89.6%였습니다.** 대신 차량을 두 번 이상 관측할 수 있는 1초 구간의 비율이 **37.5%, 43.4%에서 모두 0%로 줄었습니다.** 기본값은 순환으로 유지했습니다.

[30분 연속 측정 결과](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&metric=coverage&minute=11&lang=ko#long)에서 WebGPU는 두 번, WASM은 한 번 네 가지 목표를 충족했습니다. 모델이 연속된 입력을 얼마나 자주 확보했는지 보여 주는 측정입니다. 낙상 탐지 결과는 위의 구간 평가에서 확인하세요. [두 자세 영상의 채널 맞바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WebGPU&lang=ko#swap) · [결과·방법·캡처 출처](docs/channel-cadence.ko.md) · [본 실험 62회](outputs/cadence.json) · [추가 실험 8회](outputs/crossover.json)

### [측정 기록 70건으로 검산하기](data/browser-timing-v1/README.ko.md)

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ko#researchNow">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/images/study-index/mobile.ko.jpg">
    <img src="docs/images/study-index/desktop.ko.jpg" alt="데모 첫 화면의 실험 세 가지. 가운데 그래프에서 1분 단위 동작 점수 표시율의 최솟값은 41.3%입니다.">
  </picture>
</a>

가운데 그래프를 보면 **점수 표시율이 41.3%까지 내려갑니다.** 첫 WASM 측정의 11분째에 유효한 자세가 121번 잡혔고 그중 50번 점수가 표시됐습니다. 한 대의 Mac에서 본 실험 62회와 후속 실험 8회를 진행하며 기록한 **화면 갱신 385,193회**를 공개합니다. Python 3.10 이상으로 두 보고서를 검산할 수 있습니다.

[**데이터와 검증 도구 받기 · ZIP**](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [채널별 표 · CSV](data/browser-timing-v1/all-channels.csv) · [분별 표 · CSV](data/browser-timing-v1/minute-totals.csv) · [소프트웨어 검사 48개 그룹](data/browser-timing-v1/quality-checks.csv)

~~~sh
python3 -B research/verify_browser_timing.py
~~~

**이 장면은 어디서 왔을까요?** [공사장 영상의 출처](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=ko)를 열어 보세요. 같은 원본에서 잘라낸 두 구간과 같은 현장에서 찍은 다른 세 장면을 한 그룹으로 묶었습니다. [기존 자료실과 안전모 확대 비교](research/data-manifest.ko.md)에 사용한 영상은 합계 41편입니다. 원본은 37개, 연관 그룹은 31개입니다. 확대 비교용 사진 2장을 포함해 모두 새 현장 평가에서 제외합니다.

## 화면 밖으로 스크롤한 채널에서 어떤 차이가 날까요?

공개 영상 4편으로 화재·차량·안전모·자세 모델을 실행했습니다. 같은 채널이 화면 안에 있을 때와 밖에 있을 때, **AI가 읽은 프레임의 시각과 플레이어 재생 위치**가 얼마나 다른지 비교했습니다. 아래 화면에서 위쪽 두 채널, 전체, 아래쪽 두 채널을 번갈아 선택해 보세요.

[![위 두 채널만 보이는 관제 화면에서 네 채널의 프레임 시각과 재생 위치가 얼마나 다른지 비교한 실측 결과](docs/images/frame-clock/viewport.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#viewport-test)

한 대의 Mac에서 Chrome과 WASM으로 **3,172회** 갱신을 기록했습니다. 6회 × 4채널 **24쌍 모두** 화면 밖에서 두 시각의 절대 차이가 더 컸습니다. 채널별로 계산한 증가분의 중앙값은 **139.8~141.5ms**였습니다. 이 수치로 탐지 정확도나 경보 지연을 판단할 수는 없습니다.

[스크롤 위치별 결과](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#viewport-test) · [별도 실험 4회의 채널별 그래프](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#frame-time) · [내 브라우저에서 측정](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ko) · [실험 방법과 검증 명령](docs/frame-clock.ko.md)

## 자세 점수와 차량 관측 기회를 함께 지킬 수 있을까요?

Mac 한 대에서 네 가지 처리 순서를 비교했습니다. **순번 예약은 네 묶음 모두에서 여섯 기준을 충족했습니다.** 차량 영상에서 1초 안에 서로 다른 프레임을 두 번 이상 볼 기회는 순번 예약이 45.1~45.4%, 순환이 46.8~47.5%였습니다. 순번 예약에서는 매회 판독 가능한 자세 갱신 173건 중 155건(89.6%)에 점수가 표시됐습니다. 이번 순환 방식 네 차례에서는 자세 점수가 한 번도 표시되지 않았습니다.

**화재와 안전모 채널에서는 관측 기회가 줄었습니다.** 입력 프레임 시각으로 계산한 1초 내 두 번 관측 기회는 순환에서 화재 46.6~47.4%, 안전모 46.7~47.3%였습니다. 순번 예약에서는 두 채널 모두 0%였습니다. 60초 동안 화재는 42~43회, 안전모는 45회 분석했습니다. 두 번 관측하는 기준은 차량에만 적용했고, 화재와 안전모에는 입력 간격 기준을 적용했습니다.

**1초에 두 번 볼 기회가 0%여도 분석은 계속됐습니다.** 순번 예약 네 차례에서 입력 프레임 시각으로 계산하니, 1초 안에 한 번 이상 관측할 기회는 화재 69.6~69.8%, 차량 100%, 안전모 69.7~70.3%였습니다. 기준이 되는 시작 가능 시간은 영상마다 다릅니다. [0.25~2초 구간 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame&windowMs=1000#sampling)

반복 재생한 영상에는 차량 사건의 정답 구간이 없어 실제로 놓친 사건 수를 알 수 없습니다. 기본값은 순환으로 유지합니다.

[![네 처리 방식과 네 묶음의 결과, 선택한 실행의 여섯 기준 충족 여부](docs/images/reserved-turns/matrix.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame#reserve)

[사전 측정 16회 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame#reserve) · [브라우저에서 직접 실행](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=ko) · [실험 방법과 채널별 차이](docs/reserved-turns.ko.md)

<!-- worker-pairs -->
## 자세 추론을 전용 워커로 분리하면 어떻게 달라질까요?

네 채널을 함께 재생했을 때 자세 점수를 표시한 횟수는 워커 1개에서 **0/348 (0.0%)**, 2개에서 **1155/1315 (87.8%)**였습니다. 분모는 점수를 표시할 수 있는 갱신 횟수입니다. 사전 기준을 모두 충족한 실행은 **0/4 → 4/4**였습니다. 한 브라우저에서 점수를 얼마나 자주 표시했는지 측정했습니다. 이 실험에서는 탐지 정확도를 평가하지 않았습니다.

[![일곱 가지 채널 조합별 워커 수 비교와 자세 점수, 화재·차량·안전모 관측 기회를 나란히 보여 주는 실제 화면](docs/images/browser-workers/pairs.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=1&basis=frame#workers)

[28쌍 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=1&basis=frame#workers) · [내 기기에서 실행](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ko) · [관측 기회를 세는 방법](docs/browser-workers.ko.md) · [JSON](outputs/worker-study.json)
<!-- /worker-pairs -->

<!-- half-hour-workers -->
## 네 채널을 30분 동안 계속 처리할 수 있을까요?

16개 조건을 모두 충족한 구간은 워커 1개에서 **60분 중 0분**, 2개에서 **60분 중 60분**이었습니다. 30분 내내 충족한 실행은 각각 **0/2회**, **2/2회**입니다. 두 번 모두 통과해야 지속 기준을 만족합니다. Mac 한 대에서 같은 공개 영상 네 편을 반복 재생했습니다.

[![네 번의 30분 연속 측정을 1분 단위로 비교한 화면](docs/images/browser-workers/bars.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=shown#worker-minutes)

기본값은 워커 1개로 유지합니다. 이 결과는 Mac 한 대에서 측정한 브라우저의 처리 간격과 점수 표시를 설명합니다. 탐지 정확도와 다른 기기에서의 성능은 별도로 확인해야 합니다.

[120개 구간 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) · [실험 방법과 전체 결과](docs/worker-endurance.ko.md) · [JSON](outputs/worker-endurance.json)
<!-- /half-hour-workers -->

## 새 모델은 작게 찍힌 사람을 더 잘 찾을까요?

[ECCV 2026 RT-DETRv4-S](https://arxiv.org/abs/2510.25257)와 YOLO26s를 같은 COCO val2017 사진에서 실행했습니다. 300장으로 점수 기준을 정한 뒤 ID와 파일 해시가 겹치지 않는 다른 300장으로 평가했습니다. 정답 상자의 면적이 1,024px² 미만일 때 작게 찍힌 사람으로 분류했습니다.

![평가용 사진 300장에서 작은 사람 재현율 40.7%, 58.2%, 37.2%와 전체 사람 오탐 101, 434, 112건. 아래에는 별도 CPU 실험의 처리 시간](docs/images/guide/costs.ko.svg)

**같은 점수 기준과 같은 오탐 목표는 서로 다른 질문입니다.** 둘 다 0.35로 설정하면 RT-DETRv4-S가 작게 찍힌 사람을 122개 더 찾고 오탐도 333건 늘어납니다. 기준 설정용 사진에서 오탐 상한을 맞춰 0.51로 고정하면 평가용 사진에서 25개 덜 찾고 오탐은 11건 더 발생합니다.

![JPEG 품질 30으로 다시 압축했을 때 두 모델의 적중 수는 284에서 145, 259에서 170으로 감소하고 오탐은 101에서 68, 112에서 80으로 감소](docs/images/guide/compression.ko.svg)

원본에서 앞섰던 모델이 재압축한 사진에서는 더 많은 사람을 놓쳤습니다. 같은 사진을 변형한 탐색 실험입니다. 실제 촬영 거리, 쓰러짐·화재 감지 성능, 다른 데이터셋에서의 순위까지 설명하지는 않습니다.

[실험 설계·신뢰구간·재현 방법](docs/detector-trial.ko.md) · [오탐과 재현율 화면](docs/images/guide/recall.ko.jpg) · [화질 실험 화면](docs/images/guide/quality.ko.jpg) · [평가 결과 JSON](outputs/detector-holdout.json) · [입력 조건별 JSON](outputs/detector-stress.json)

## 화면에 맞추는 과정에서 작은 사람이 사라질까요?

비교 화면은 영상을 960×540에 맞춥니다. 이 과정을 건너뛰고 원본 프레임을 모델에 직접 주면 어떻게 될까요? 같은 사진 300장으로 Chrome에서 두 방식을 실행했습니다. **YOLO26s는 작은 사람을 93건 더 찾고** 오탐도 9건 더 냈습니다. 점수 기준 0.51의 RT-DETRv4-S는 69건 더 찾고 오탐이 22건 늘었습니다.

![Chrome으로 측정한 YOLO26s 결과. 작은 사람 적중이 190건에서 283건으로, 오탐은 96건에서 105건으로 늘었습니다. 왼쪽 그림은 세로 사진이 모델 입력에서 차지하는 영역입니다.](docs/images/guide/input.ko.jpg)

[브라우저 측정값 비교](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ko#input-path) · [사진별 집계](outputs/browser-inputs.json) · [실험 설계](research/browser-input-plan.json)

**16:9 카메라에서도 그만큼 더 찾을까요?** YOLO26s의 적중 수가 총 93건 늘었고 그중 91건은 가로가 세로의 1.6배 미만인 사진에서 나왔습니다. 16:9와의 차이가 1% 이내인 사진은 8장뿐이었습니다. 이 사진에서 YOLO26s는 두 입력 방식 모두 작은 기준 상자 15개 중 5개를 찾았습니다. 가로로 넓은 영상에서의 개선 폭을 예측하기에는 표본이 적습니다. [화면 비율별 비교](https://aetherion-dt.github.io/aetherion-edge-vision/evidence.html?lang=ko#frame-shape) · [집계](outputs/browser-aspects.json)

로컬 연구 모드에서 **원본** 또는 **16:9**를 선택하고 두 모델을 실행하세요. 사람이 나오는 장면을 멈추고 B의 점수 기준을 0.35와 0.51 사이에서 바꿔 보세요. 다시 추론하지 않고 같은 프레임에서 상자가 달라집니다. 상자 수만으로 정답 여부를 알 수는 없습니다.

**장시간 확인**　공개 영상 한 편의 40개 시점을 원본 모드에서 7시간 30분 동안 900회 확인했습니다. 재생 위치를 바꾼 뒤 두 결과가 표시될 때까지 걸린 시간의 중앙값은 685ms였습니다. [세션별 결과](outputs/browser-endurance.json) · [검증 방법과 한계](docs/detector-trial.ko.md)

## 영상을 줄이면 검출 결과도 달라질까요?

[![런던 공사장 2초 지점. YOLO26s가 원본에서 찾은 사람 상자 3개와 공개본에서 찾은 1개를 같은 공개 영상 위에 표시한 화면입니다.](docs/images/cadence/video.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=ko)

**런던 공사장 2초 지점**에서 YOLO26s의 사람 상자는 압축하기 전 [960 × 540 캔버스를 거칠 때](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-viewport&lang=ko) 이미 3개에서 1개로 줄었습니다. [주차장 4초 지점](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=80&net=scale35&pair=direct-viewport&lang=ko)에서는 양쪽에 차량 상자가 27개씩 있었지만 짝을 이룬 건 26쌍이었습니다. 화면을 겹쳐 보거나 상자를 선택해 두 화면을 함께 확대해 보세요.

영상 6편에서 시점을 두 곳씩 고정했습니다. 원본을 직접 입력했을 때와 공개본을 입력했을 때 상자 수가 달라진 프레임은 YOLO26s(0.35)에서 **12개 중 9개**, RT-DETRv4-S(0.51)에서 **12개 중 8개**였습니다. 어느 쪽이 맞았는지 판단할 정답 상자는 없습니다. 처음에는 저장된 결과를 보여 줍니다. **이 프레임 직접 실행**을 누르면 내 기기에서 YOLO26s를 실행하고 공개 영상의 저장된 결과와 비교합니다. RT-DETRv4-S 직접 실행은 로컬 연구 모드에서 지원합니다.

[216개 비교 결과](outputs/video-agreement.json) · [측정 방법과 출처](docs/input-resolution.ko.md#video) · [영상 이력 보기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=works&lang=ko). 캡처는 Acabashi의 원본을 가공했으며 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 따릅니다.

## 로컬 실행과 재현

저장소를 내려받아 최상위 폴더에서 Python 3.9 이상으로 실행합니다. 공개 사이트와 내려받은 코드의 버전이 다르면 아래 로컬 주소에서 같은 화면을 확인할 수 있습니다.

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[112번 프레임](http://127.0.0.1:8787/evidence.html?frame=112&lang=ko) · [평가 결과](http://127.0.0.1:8787/evidence.html?lang=ko#holdout) · [JPEG 재압축](http://127.0.0.1:8787/evidence.html?lang=ko&condition=jpeg#quality)

- **오프라인 실행**　[장비와 설치 안내](docs/hardware.ko.md)에서 기본 모델과 전체 모델의 캐시 준비 방법을 확인하세요. 외부 접속 없이 실행하려면 먼저 해당 프로필의 다운로드와 검증을 마쳐야 합니다.
- **RT-DETRv4-S 실추론**　기본 실행 화면에서는 이 연구의 집계값을 살펴볼 수 있습니다. 직접 추론하려면 [연구 환경](docs/detector-trial.ko.md)에서 공식 체크포인트를 변환하고 `study` 프로필을 실행하세요. 공개 배포물에는 가중치가 없습니다.
- **검증**　`python3 -m unittest test_home test_detector_evidence test_offline`과 `python3 research/render_guide.py --check`로 기준 상자, 집계값, 로컬 제공 범위와 도표를 확인합니다. [브라우저 검사](research/check-evidence.cjs) · [화면 재촬영](research/capture-guide.cjs)
- **검증용 ZIP 만들기**　Python 3.10 이상에서 `python3 research/package_demo.py --check`로 파일과 문서 링크를 검사합니다. `--check`를 빼고 실행하면 `work/release/`에 데모와 [공개 측정 자료](data/browser-timing-v1/README.ko.md)를 담은 ZIP이 생성됩니다. 압축을 푼 뒤 `python3 research/verify_browser_timing.py`로 검산하세요. 개인 자료와 모델 가중치는 포함하지 않습니다.

[동작·낙상 구간 분석](docs/pose-actions.ko.md)은 Python 3.12와 NumPy, Node를 사용합니다. `python -m unittest test_action_study test_alert_study test_cadence`로 오프라인 검사를 실행하고 `python3 research/render_fall_brief.py`로 웹 연구 요약을 다시 만듭니다. [PDF·공유용 미리보기](research/print-fall-brief.cjs)와 [실제 브라우저 캡처](research/capture-studies.cjs)에는 Chrome과 `playwright-core`가 필요합니다.

## 개인정보와 이용 조건

비교 홈은 영상과 소리를 녹화하지 않으며 영상 프레임을 서버로 전송하지 않습니다. 탭을 숨기면 홈의 카메라 입력이 종료됩니다. 관제 화면은 이벤트 캡처를 메모리에 최대 40장 보관합니다. **메타데이터만 보관**을 켜면 기존 캡처도 지웁니다. 개인 영상을 다룰 때는 권한을 먼저 확인하세요. 합성하거나 서로 다른 영상을 이어 붙인 장면은 독립적인 현장 관측으로 집계하지 않습니다.

- [프로젝트 코드와 자체 도표 · Apache-2.0](LICENSE) · [영상별 원본·라이선스·변경 사항](media/SOURCES.ko.md) · [브라우저 모델의 출처와 해시](browser-models.json). 외부 모델 가중치와 영상에는 각각의 이용 조건이 적용됩니다.
- [데이터 매니페스트](research/data-manifest.ko.md) · [대상자별 분할과 이벤트 평가 계획](research/validation-protocol.ko.md) · [쓰러짐 파일럿](outputs/GMDCSA24-PILOT.ko.md) · [연구 기록 전체](docs/notebook.ko.md)

**Aetherion Co., Ltd. · 에테리온**　[공식 사이트](https://atrn.ai/) · [YouTube](https://www.youtube.com/@aetherion-dt)
