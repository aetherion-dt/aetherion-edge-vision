# 모델 실행부터 이벤트 검토까지

[English](browser.md) · **한국어** · [日本語](browser.ja.md)

[← 프로젝트 개요](../../README.ko.md)　·　[데모 찾기 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko)　·　실험 안내 2 / 7

연구용으로 공개한 예시입니다. 실제 안전 판정에 사용하지 마세요. 명령어는 저장소 최상위에서 실행합니다.

## 같은 사람을 두 화면에서 비교하기

[자세 모델 두 개 실행](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=ko)　**두 화면**을 선택하면 같은 시각의 결과를 나란히 봅니다. **뼈대만**을 누르면 원본이 가려집니다. 개인 입력을 끊으려면 사각형 종료 버튼을 누르세요.

[화면을 옮겨도 같은 자세가 나올까요?](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?study=crop&frame=101&metric=repeat&lang=ko)　멀리서 찍은 공사 현장에서 미리 계산한 결과를 둘러보세요. 숫자가 달라지는 프레임을 찾아 그 자리에서 두 모델을 실행해 볼 수 있습니다.

[사용법·집계·한계](../camera-lab.ko.md)

## 트럭 한 대에 그려진 두 상자

<picture>
  <source media="(max-width: 600px)" srcset="../images/guide/mobile.ko.jpg">
  <img src="../images/guide/frame.ko.jpg" alt="덤프트럭 112번 프레임에서 흰색 기준 상자와 두 모델의 검출 상자, 겹침 비율 0.8844와 0.4998을 함께 보여 주는 실제 데모 화면">
</picture>

*5.60초, 112번 프레임. 두 모델 모두 트럭을 찾았습니다. 주황색 상자는 트럭 뒤쪽의 설비까지 포함해 사람이 표시한 영역과 덜 겹칩니다.* [Ds02006 · 퍼블릭 도메인 · 발췌 및 주석](../../media/SOURCES.ko.md#guide-visuals)

## 어디서부터 사건으로 볼까요?

[**공개 영상에 직접 표시하기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=windsor)　·　[도로 포장 0.40초](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=paver&tick=8&reveal=1#anWorkspace)　·　[결과와 비공개 검토 방법](../annotation.ko.md)

눈에 보이는 구간을 먼저 표시한 뒤 미리 계산한 두 신호를 비교하세요. 도로 포장 장면에서 안전모 신호가 나온 횟수는 **40번 중 8번과 0번**이었습니다. 확대 화면에서 17 × 17픽셀 상자를 확인해 보세요. 이 숫자만으로 어느 모델이 맞는지는 알 수 없습니다. 현장 검토에는 예측을 숨기고 검토자의 기기에서 원본을 확인하는 별도 양식을 씁니다.

[![주차장 화재 2.80초에서 두 예측을 나란히 확대한 Chrome 실제 화면. Marius Nilsen, CC BY 3.0.](../images/annotation/scene.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=windsor&tick=56&reveal=1#anWorkspace)

## 30초 만에 판정 차이 확인하기

1. 비교 홈에서 **검출 상자는 왜 다를까?** 메뉴를 엽니다. 영상 아래 범례를 눌러 흰색 기준선과 두 모델의 상자를 하나씩 켜 보세요.
2. **겹침 기준**을 0.50에서 0.49로 내립니다. 112번 프레임의 YOLO26n 결과는 0.4998입니다. 상자는 그대로인데 판정이 바뀝니다.
3. **초기화 → 다음 차이 보기**로 48·112·144번 프레임을 살펴보세요. **링크 복사**로 공개 샘플의 시점, 기준과 상자 표시 상태를 공유할 수 있습니다.

![같은 트럭을 0.8초 간격으로 평가한 10개 프레임에서 YOLO11n은 10회, YOLO26n은 7회 적중](../images/guide/frames.ko.svg)

같은 트럭 한 대를 열 번 관찰한 사례입니다. 다른 차량의 오탐은 세지 않았습니다. 적중 여부는 반올림 전 겹침 비율(IoU)로 계산합니다. [수동 기준](../../outputs/truck-reference.json) · [검출 결과](../../outputs/home-compare.json) · [모바일 화면](../images/guide/mobile.ko.jpg)

## 내 기기에서 두 모델 실행하기

![샘플·파일·웹캠에서 같은 프레임을 두 워커에 전달해 각각 추론하고, 두 결과가 모두 도착하면 분할 화면을 갱신하는 흐름](../images/guide/pipeline.ko.svg)

| 해 보고 싶은 일 | 시작하는 곳 | 화면에서 확인할 내용 |
|---|---|---|
| 검출 상자 비교 | [비교 홈](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper&frame=112&lang=ko) | 경계선을 움직이고 **다음 차이**로 검출 수가 다른 시점을 찾습니다. 상자가 많다는 사실만으로 정답을 알 수 없습니다. |
| 내 영상·웹캠 분석 | [비교 홈](https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ko) | 모델 조합과 사람·차량 중 대상을 고른 뒤 **동영상 선택** 또는 **웹캠 시작**을 누릅니다. |
| 불꽃·안전모·자세 분석 | [브라우저 AI](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=ko) | 대상을 고르고 샘플로 시작합니다. 후보가 표시된 시점의 원본을 검토하세요. |
| 가림·프레임 저하 실험 | [자세 재생](https://aetherion-dt.github.io/aetherion-edge-vision/replay.html?lang=ko) | 같은 관절 좌표에서 순간 자세와 시계열 규칙, 판정 보류 구간을 비교합니다. |
| 속도 측정 | [내 기기 테스트](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html?lang=ko) | 카메라 없이 기기에서 처리 시간을 재고 JSON으로 저장합니다. |

홈의 **사전 계산**은 지정된 두 모델의 저장 결과입니다. **두 모델 동시 실행**을 누르면 선택한 모델이 브라우저에서 같은 프레임을 처리합니다. 첫 실행 시 모델과 실행 파일을 내려받습니다. 모델별 처리 시간과 영상 재생 속도는 다릅니다. [분할 화면 캡처](../images/guide/compare.ko.jpg)

## 네 채널에서 이벤트 검토하기

[화재 원경 예시](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor&lang=ko)에서 **AI 시작**을 누릅니다. **채널 상태**에서 마지막 갱신과 지연을 확인하고, 유형별 건수를 누르면 목록을 좁힐 수 있습니다. 이벤트를 열어 확인·오경보·판단 유보 중 하나를 기록한 뒤, 중지 전에 CSV나 JSON으로 저장하세요.

![차량 화재, 야간 건물 화재, 창고 연기, 건물 사이 불꽃을 실제 브라우저 추론으로 분석하며 이벤트 목록을 표시하는 4채널 관제 화면](../images/guide/monitor.ko.jpg)

*공개 영상 4편을 브라우저에서 순차 분석한 화면입니다. 네 채널의 시각은 서로 독립적입니다.* [Marius Nilsen · Media News · Huangdan2060 · Local Black Biz · CC BY 3.0 · 발췌 및 검출 표시](../../media/SOURCES.ko.md#guide-visuals)

화재·연기·안전모 미착용·쓰러짐 표시는 사람이 확인할 후보입니다. 연기 모델은 밝기 변화에도 반응합니다. 연구용 데모를 생명·안전 경보나 개인에 대한 조치의 근거로 사용하지 마세요.

위 화면과 별도로, Mac 한 대에서 화재·차량·작업자·쓰러짐 재연 영상 4편을 1배속으로 35분 재생했습니다. 결과가 총 11,986회 갱신됐고, 채널별로 초당 1.426–1.428회였습니다. 네 채널을 합쳐 갱신 간격이 1초를 넘긴 경우는 11번이었고 최장 간격은 1.58초였습니다. 그사이 짧은 사건은 놓칠 수 있습니다. [측정값](../../outputs/four-streams.json) · [방법과 한계](../detector-trial.ko.md)

## 웹캠 없이 카메라 입력 중단과 복구 시험하기

[![브라우저에서 만든 합성 시험 영상과 YOLO11n 실제 추론. 최근 12초 동안 프레임과 AI 결과의 갱신을 비교합니다.](../images/camera-check/live.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ko)

이 화면에서는 **영상은 합성이고 AI는 실제로 동작합니다.** 웹캠 권한이 필요 없습니다. **AI 시작 → 입력 일시 중단 → 입력 재개**를 눌러 두 줄이 함께 멈추는지 확인하세요. 재개 후 첫 결과까지 걸린 시간에는 처리 대기와 추론이 포함됩니다. 실물 장치와 탐지 정확도는 별도 시험이 필요합니다.

[**합성 입력으로 점검하기**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ko) · [실물 카메라와 파일 연결 방법](../camera-check.ko.md)

---

[← 먼 거리의 카메라에서 보이는 것](views.ko.md)　·　[낙상 판정의 시점과 구간 →](falls.ko.md)
