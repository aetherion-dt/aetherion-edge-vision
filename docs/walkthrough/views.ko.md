# 먼 거리의 카메라에서 보이는 것

[English](views.md) · **한국어** · [日本語](views.ja.md)

[← 프로젝트 개요](../../README.ko.md)　·　[데모 찾기 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko)　·　실험 안내 1 / 7

연구용으로 공개한 예시입니다. 실제 안전 판정에 사용하지 마세요. 명령어는 저장소 최상위에서 실행합니다.

<!-- clocks -->
## 같은 장면을 다시 보려면 몇 초로 가야 할까요?

[**세 가지 시각 비교**](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ko&view=read&sample=S04&step=4) · [누락 구간 찾기](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ko&view=trace&sample=S04&packet=1081) · [공사 현장에서 사람 검출](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local&still=s09-3) · [계산 방법](../clocks.ko.md)

한 장면이 평균 FPS로는 **33.598초**, 파일의 재생 시각으로는 **43.315초**에 해당합니다. 화면 속 시계는 **170초**가 지났다고 표시합니다. 다시 재생할 때는 파일의 표시 시각을 씁니다. 현장에서 실제로 지난 시간은 확인할 수 없습니다.

[![공사 현장 사진에서 Chrome으로 사람을 검출하고 두 방식으로 상자를 합친 결과](../images/clocks/inference.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local&still=s09-3)

[Arman Keresh · IITU v1 · CC BY 4.0 · 일부 영역 발췌 및 검출 표시](../../media/SOURCES.ko.md#clock-credits) · [시각 대조 캡처](../images/clocks/read.ko.jpg) · [모바일](../images/clocks/phone.ko.jpg)
<!-- /clocks -->

## 주황색 고깔 옆 작업자, 어느 상자가 맞을까요?

[**주황색 고깔 옆 보기**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G424&box=4) · [내 파일·카메라](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local) · [900장 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=study) · [초당 한 장씩 추적](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=motion&rate=sparse) · [점수가 왜 128.86일까?](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=score&condition=aligned)

허리를 숙인 작업자의 주석 높이는 **52픽셀**입니다. 흰 점선을 기준으로 보세요. 이 장면에서는 오른쪽 초록색 F2 상자만 겹침 기준을 넘습니다. [차량 너머](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G340&box=5)에서는 반대입니다. **이 장면 분석**을 누르면 미리 계산한 결과 대신 내 브라우저에서 실행한 결과가 표시됩니다.

[![멀리 있는 작업자를 같은 배율로 확대한 두 화면. 흰 점선 4번과 겹침 기준을 충족한 것은 오른쪽 F2 상자입니다.](../images/tiles/frame.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G424&box=4)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 정지 화면 발췌·확대 및 상자 표시](../../media/SOURCES.ko.md#tiles-credits) · [모바일 화면](../images/tiles/phone.ko.jpg) · [방법과 한계](../tiles.ko.md) · [8개 카메라 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=audit) · [점수를 바로잡으면 사람을 더 찾을 수 있을까?](../support.ko.md)

**900장 전체를 보면** YOLO26s에서 한 화면에 최대 12개, IoU 0.50 이상일 때 F2는 NMS가 놓친 주석 171개를 찾고 NMS가 찾은 141개를 놓쳤습니다. 상한을 24개로 높이면 차이가 +30개에서 −44개로 뒤집힙니다. 한 시설에서 연출한 장면이며 모든 사람에게 주석이 달려 있지는 않습니다.

## 두 카메라, 같은 순간일까요?

[흰색 SUV가 회전하는 장면](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=pair&at=36.0&clock=filename) · [80쌍의 동작 기록](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=study) · [내 영상 두 편](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=local) · [이용 방법과 근거](../offsets.ko.md)

A를 36초에 두고 **문서 보정식**과 **파일명 시각**을 번갈아 누르세요. B가 42초와 30초 사이를 오갑니다. 이 12초는 두 계산의 차이입니다. 실제 시계 오차는 알 수 없습니다. **차량 AI 체험**에서 두 모델을 직접 실행한 뒤 화면 위의 버튼으로 상자를 바꿔 보세요.

[![Chrome에서 실제로 실행한 YOLO26s가 두 방향에서 찍은 주차장 차량을 표시한 화면](../images/offsets/direct.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=pair&at=36.0&clock=filename)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 원본에서 잘라낸 두 장면과 검출 표시](../../media/SOURCES.ko.md#offsets-credits) · [모바일 화면](../images/offsets/phone.ko.jpg) · [원거리 사람 검출 실험](../tiles.ko.md)

## 같은 영상의 4초인데 왜 판정이 바뀔까요?

[**내 브라우저에서 모델 실행**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=local&sample=bridge&at=4&model=ppe) · [첫 장면과 근거](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=scene&sample=bridge&at=4&slot=1) · [그림으로 각도 실험](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=lab&angle=90&zoom=0) · [창고 평가](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=study)

교량 공사 장면에서 **모델 불러와 실행**을 누른 뒤 **기준 픽셀로 다시 실행**을 선택하세요. 같은 사람의 안전모를 살펴봐도 영상에서 직접 읽은 화면과 무손실 기준 이미지에서 판정이 달라질 수 있습니다. 아래 예시에서 보류는 미착용을 뜻하지 않습니다.

[![브라우저에서 직접 실행한 두 판정과 사전 계산을 비교하고 RGB 차이를 확대해 표시한 화면](../images/ceiling/pixels.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=local&sample=bridge&at=4&model=ppe)

[교량 영상·편집 정보](../../media/SOURCES.ko.md#focus) · Mikael Maffei / Sounds of Changes · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [브라우저별 재현 결과](../ceiling-pixels.ko.md)

별도의 [창고 영상 72장](../ceiling.ko.md)에서는 사람별로 확대해 YOLO26s PPE를 실행했습니다. 안전모 후보를 사람과 연결할 때 상단 40%를 쓰든 몸 방향을 쓰든 미착용 정답 59개 중 같은 10개를 찾았습니다. 43개는 연결 전에 이미 충분히 겹치는 미착용 후보가 없었습니다. 한 영상에서 나온 연구 결과이며 실제 안전 판단에 쓰지 마세요.

## 주차장 3.00초, 한쪽만 연기를 표시한 이유는?

[**같은 화면 비교 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=scene&clip=windsor&tick=15)　·　[49편 다시 집계](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=study&task=flame)　·　[두 모델 직접 실행](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?lang=ko&view=local)　·　[검증 방법과 결과](../plume.ko.md)

같은 순간에 한 모델은 연기를 표시했고, 다른 모델은 기준값에 미치지 못했습니다. 상자를 끄거나 화면을 눌러 확대해 보세요. 예시 8편의 점수는 미리 계산했습니다. **브라우저 추론**에서는 직접 실행할 때만 모델을 불러옵니다.

<picture>
  <source media="(max-width: 600px)" srcset="../images/plume/phone.ko.jpg">
  <img src="../images/plume/scene.ko.jpg" alt="공개 주차장 영상 3.00초를 사전 계산한 화면. 오른쪽에만 연기 신호가 표시됩니다.">
</picture>

<sub>Chrome 캡처 · 영상 발췌, 미리보기 및 상자 추가 · [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm), Huangdan2060, Media News, Local Black Biz, Vandross01 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · LarsMueller, Mostafameraji · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [영상 출처와 제작자](../../media/SOURCES.ko.md)</sub>

별도 자료인 FIRESENSE에서 불꽃이 있는 11편에는 두 모델이 모두 반응했습니다. 불꽃이 없는 16편에서는 기존 640 모델이 15편, YOLO26s 928이 2편에 반응했습니다. 연기가 없는 9편에는 기존 320 모델이 3편, YOLO26s 928이 0편에 반응했습니다. 초당 5회 관찰해 두 번 확인한 영상 단위 결과입니다. 이 정답으로 시점이나 상자 위치의 정확도는 알 수 없습니다. 연구용이므로 실제 안전 판정에 사용하지 마세요.

## 중간에 화면이 가려져도 1초 뒤 같은 사람을 찾을까요?

[**경계선을 움직여 보기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=24&rate=3&mask=1)　·　[두 방법이 모두 추적을 시작한 경우](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=24&rate=3&mask=1#paired)　·　[실험 방법과 데이터](../bands.ko.md)

주차장 화면의 경계선을 움직여 보세요. 같은 검출 결과를 다섯 가지 추적 방법에 넣었습니다. 2초 재생 화면은 인위적 가림의 예시이고, 옆에 표시한 수치는 해당 카메라의 평가 구간 전체를 미리 계산한 결과입니다.

<picture>
  <source media="(max-width: 600px)" srcset="../images/bands/mobile.ko.jpg">
  <img src="../images/bands/compare.ko.jpg" alt="주차장 원본과 가림 효과, 연결 수를 비교한 Chrome 화면" width="100%">
</picture>

YOLO26s로 초당 3장을 관측하고 중간 화면을 가렸을 때 올바르게 연결한 수입니다. 한 쌍은 한 사람을 1초 간격으로 표시한 정답 두 개입니다. 오른쪽 열은 결과를 본 뒤 두 방법 모두 처음부터 추적한 쌍만 다시 센 값입니다.

| 카메라 | 전체 · OC-SORT → ARC-SORT¹ | 모두 시작 · 같은 순서 |
| --- | ---: | ---: |
| [17](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=17&rate=3&mask=1) | 63/432 → 96/432 | 63/92 → 77/92 |
| [24](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=24&rate=3&mask=1) | 84/279 → 104/279 | 84/97 → 86/97 |

카메라 24에서 차이가 **20건에서 2건**으로 줄었습니다. 추적을 언제 시작하는지도 결과에 영향을 줍니다. 같은 연출 장면을 두 방향에서 촬영했으므로 실제 가림이나 다른 현장에서의 성능은 알 수 없습니다.

¹ 움직임 정보만 사용했습니다. 미리보기 출처 — [ToCaDa 2.0.0 · CC BY 4.0](../../media/SOURCES.ko.md#bands-credits).

## 불꽃을 제대로 짚었는데 왜 검출에서 빠졌을까요?

[**4채널 사건 검토 열기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko)　·　[주차장 장면으로 바로 가기](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&moment=windsor)　·　[브라우저에서 관제 시작하기](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&view=monitor)　·　[해석과 재현 방법](../incident.ko.md)

**CH 02**에서 **4.00초**와 **7.00초**를 비교해 보세요. 7초에는 불꽃과 가장 많이 겹친 상자의 점수가 **0.247**로 기준 **0.25**에 못 미칩니다. 한 프레임만 앞으로 가도 저장된 상자가 사라집니다. 수치가 어느 장면에 해당하는지 직접 확인할 수 있습니다.

[![교량 공사, 주차장 화재, 덤프트럭, 연출한 낙상 영상을 각각의 사건 시점에 맞춘 화면](../images/incident/channels.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko)

<sub>Chrome · 사전 계산 사례 · Mikael Maffei / Sounds of Changes · Marius Nilsen · Ds02006 · Alam et al. · [각 영상의 출처·이용 조건·편집 내역](../../media/SOURCES.ko.md#incident)</sub>

서로 다른 공개 영상 네 편을 사건 시점에 맞췄습니다. **실시간 관제 열기 → AI 시작**을 누르면 같은 영상을 관제용 모델로 직접 분석합니다. 사전 계산 예시와는 모델과 설정이 다릅니다. **연구용입니다. 실제 안전 판정에 사용하지 마세요.**

## 사람은 보이는데, 안전모도 보일까요?

[**교량 공사 9초 지점 열기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=bridge&at=9&slot=1)　·　[결과 차트 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko#results)　·　[실험 방법·한계·재현 절차](../focus.ko.md)

9초에서 01번을 보세요. 전체 화면에서는 판정을 보류했지만 같은 장면에서 이 사람을 확대하니 안전모 신호가 나옵니다. 앞 장면으로 옮겨 보류되는 구간을 확인하고 **브라우저에서 실행**을 눌러 직접 비교해 보세요.

[![교량 공사 9초 장면. 같은 사람의 전체 화면 판정 보류와 확대 후 안전모 신호](../images/focus/bridge.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=bridge&at=9&slot=1)

<sub>Chrome에서 캡처한 사전 계산 예시 · 영역 확대와 표시 추가 · [Mikael Maffei / Sounds of Changes](https://commons.wikimedia.org/wiki/File:H%C3%A4meensilta_Bridge_Construction_Site_26th_of_March_2018.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [세 자료의 원본과 이용 조건](../../media/SOURCES.ko.md#focus)</sub>

별도의 검증 이미지 200장에서 YOLO26s PPE가 맞힌 미착용 정답은 179개 중 **30개에서 56개**로 늘었습니다. 33개를 새로 찾고 7개를 놓쳤으며, 확대 후에도 123개를 놓쳤습니다. 반면 현장 사진 9장에서 작게 찍힌 사람 중 찾아낸 14명은 확대 후에도 **전원 보류**했습니다. 현장 사진에는 개인별 착용 정답이 없습니다. **연구 공개판입니다. 실제 안전 판정에 사용하지 마세요.**

[**카메라 중단·복귀 시험 ↗**](../focus.ko.md#camera-recovery)　Mac 한 대에서 모의 카메라 연결을 **36번 중단하고 모두 복구**했습니다. 지운 판정이 다시 나타난 경우는 **0건**이었습니다. 다만 연결이 유지된 채 새 프레임만 끊기면 이전 판정을 지우는 데 **3.447~3.593초**가 걸렸습니다. 실물 카메라 분리와 컴퓨터 절전은 시험하지 않았습니다.

---

[← 프로젝트 개요](../../README.ko.md)　·　[모델 실행부터 이벤트 검토까지 →](browser.ko.md)
