# 네 채널의 갱신 간격 측정

[English](channels.md) · **한국어** · [日本語](channels.ja.md)

[← 프로젝트 개요](../../README.ko.md)　·　[데모 찾기 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko)　·　실험 안내 5 / 7

연구용으로 공개한 예시입니다. 실제 안전 판정에 사용하지 마세요. 명령어는 저장소 최상위에서 실행합니다.

## 영상은 나오는데 자세 점수는 왜 사라질까요?

[입력 간격 실험](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=ko)에서 **AI 시작**을 누르세요. 4번 채널을 보면서 **처리 순서**를 **순환**에서 **자세 우선** 또는 **간격 자동 조정**으로 바꿔 보세요. 분석한 화면은 3.5초까지 최신으로 표시하지만, 자세 입력 사이가 영상 기준 0.55초를 넘으면 시계열을 다시 쌓습니다. 최근 60회 기록은 TCN 16이 새로 계산한 점수와 이전 점수의 재표시를 구분합니다. 순서를 바꾸면 집계가 초기화됩니다.

[![같은 영상 네 편을 세 가지 순서로 분석한 실제 화면. 아래 시간축은 새 점수와 이전 점수를 구분합니다.](../images/cadence/timing.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&layout=four&repeat=1&lang=ko)

**자세 점수를 유지하는 동안 다른 채널에서는 어떤 일이 생길까요?** M4 Pro 한 대에서 WASM으로 75초씩 두 번 측정했습니다. 유효한 자세 갱신 중 점수가 보인 비율은 순환 방식에서 두 번 모두 **0%**, 간격 자동 조정에서 **87.1%, 89.6%였습니다.** 대신 차량을 두 번 이상 관측할 수 있는 1초 구간의 비율이 **37.5%, 43.4%에서 모두 0%로 줄었습니다.** 기본값은 순환으로 유지했습니다.

[30분 연속 측정 결과](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&metric=coverage&minute=11&lang=ko#long)에서 WebGPU는 두 번, WASM은 한 번 네 가지 목표를 충족했습니다. 모델이 연속된 입력을 얼마나 자주 확보했는지 보여 주는 측정입니다. 낙상 탐지 결과는 위의 구간 평가에서 확인하세요. [두 자세 영상의 채널 맞바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WebGPU&lang=ko#swap) · [결과·방법·캡처 출처](../channel-cadence.ko.md) · [본 실험 62회](../../outputs/cadence.json) · [추가 실험 8회](../../outputs/crossover.json)

### [측정 기록 70건으로 검산하기](../../data/browser-timing-v1/README.ko.md)

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/?lang=ko#researchNow">
  <picture>
    <source media="(max-width: 600px)" srcset="../images/study-index/mobile.ko.jpg">
    <img src="../images/study-index/desktop.ko.jpg" alt="데모 첫 화면의 실험 세 가지. 가운데 그래프에서 1분 단위 동작 점수 표시율의 최솟값은 41.3%입니다.">
  </picture>
</a>

가운데 그래프를 보면 **점수 표시율이 41.3%까지 내려갑니다.** 첫 WASM 측정의 11분째에 유효한 자세가 121번 잡혔고 그중 50번 점수가 표시됐습니다. 한 대의 Mac에서 본 실험 62회와 후속 실험 8회를 진행하며 기록한 **화면 갱신 385,193회**를 공개합니다. Python 3.10 이상으로 두 보고서를 검산할 수 있습니다.

[**데이터와 검증 도구 받기 · ZIP**](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [채널별 표 · CSV](../../data/browser-timing-v1/all-channels.csv) · [분별 표 · CSV](../../data/browser-timing-v1/minute-totals.csv) · [소프트웨어 검사 48개 그룹](../../data/browser-timing-v1/quality-checks.csv)

~~~sh
python3 -B research/verify_browser_timing.py
~~~

**이 장면은 어디서 왔을까요?** [공사장 영상의 출처](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=ko)를 열어 보세요. 같은 원본에서 잘라낸 두 구간과 같은 현장에서 찍은 다른 세 장면을 한 그룹으로 묶었습니다. [기존 자료실과 안전모 확대 비교](../../research/data-manifest.ko.md)에 사용한 영상은 합계 41편입니다. 원본은 37개, 연관 그룹은 31개입니다. 확대 비교용 사진 2장을 포함해 모두 새 현장 평가에서 제외합니다.

## 화면 밖으로 스크롤한 채널에서 어떤 차이가 날까요?

공개 영상 4편으로 화재·차량·안전모·자세 모델을 실행했습니다. 같은 채널이 화면 안에 있을 때와 밖에 있을 때, **AI가 읽은 프레임의 시각과 플레이어 재생 위치**가 얼마나 다른지 비교했습니다. 아래 화면에서 위쪽 두 채널, 전체, 아래쪽 두 채널을 번갈아 선택해 보세요.

[![위 두 채널만 보이는 관제 화면에서 네 채널의 프레임 시각과 재생 위치가 얼마나 다른지 비교한 실측 결과](../images/frame-clock/viewport.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#viewport-test)

한 대의 Mac에서 Chrome과 WASM으로 **3,172회** 갱신을 기록했습니다. 6회 × 4채널 **24쌍 모두** 화면 밖에서 두 시각의 절대 차이가 더 컸습니다. 채널별로 계산한 증가분의 중앙값은 **139.8~141.5ms**였습니다. 이 수치로 탐지 정확도나 경보 지연을 판단할 수는 없습니다.

[스크롤 위치별 결과](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#viewport-test) · [별도 실험 4회의 채널별 그래프](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#frame-time) · [내 브라우저에서 측정](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ko) · [실험 방법과 검증 명령](../frame-clock.ko.md)

## 자세 점수와 차량 관측 기회를 함께 지킬 수 있을까요?

Mac 한 대에서 네 가지 처리 순서를 비교했습니다. **순번 예약은 네 묶음 모두에서 여섯 기준을 충족했습니다.** 차량 영상에서 1초 안에 서로 다른 프레임을 두 번 이상 볼 기회는 순번 예약이 45.1~45.4%, 순환이 46.8~47.5%였습니다. 순번 예약에서는 매회 판독 가능한 자세 갱신 173건 중 155건(89.6%)에 점수가 표시됐습니다. 이번 순환 방식 네 차례에서는 자세 점수가 한 번도 표시되지 않았습니다.

**화재와 안전모 채널에서는 관측 기회가 줄었습니다.** 입력 프레임 시각으로 계산한 1초 내 두 번 관측 기회는 순환에서 화재 46.6~47.4%, 안전모 46.7~47.3%였습니다. 순번 예약에서는 두 채널 모두 0%였습니다. 60초 동안 화재는 42~43회, 안전모는 45회 분석했습니다. 두 번 관측하는 기준은 차량에만 적용했고, 화재와 안전모에는 입력 간격 기준을 적용했습니다.

**1초에 두 번 볼 기회가 0%여도 분석은 계속됐습니다.** 순번 예약 네 차례에서 입력 프레임 시각으로 계산하니, 1초 안에 한 번 이상 관측할 기회는 화재 69.6~69.8%, 차량 100%, 안전모 69.7~70.3%였습니다. 기준이 되는 시작 가능 시간은 영상마다 다릅니다. [0.25~2초 구간 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame&windowMs=1000#sampling)

반복 재생한 영상에는 차량 사건의 정답 구간이 없어 실제로 놓친 사건 수를 알 수 없습니다. 기본값은 순환으로 유지합니다.

[![네 처리 방식과 네 묶음의 결과, 선택한 실행의 여섯 기준 충족 여부](../images/reserved-turns/matrix.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame#reserve)

[사전 측정 16회 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame#reserve) · [브라우저에서 직접 실행](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=ko) · [실험 방법과 채널별 차이](../reserved-turns.ko.md)

<!-- worker-pairs -->
## 자세 추론을 전용 워커로 분리하면 어떻게 달라질까요?

네 채널을 함께 재생했을 때 자세 점수를 표시한 횟수는 워커 1개에서 **0/348 (0.0%)**, 2개에서 **1155/1315 (87.8%)**였습니다. 분모는 점수를 표시할 수 있는 갱신 횟수입니다. 사전 기준을 모두 충족한 실행은 **0/4 → 4/4**였습니다. 한 브라우저에서 점수를 얼마나 자주 표시했는지 측정했습니다. 이 실험에서는 탐지 정확도를 평가하지 않았습니다.

[![일곱 가지 채널 조합별 워커 수 비교와 자세 점수, 화재·차량·안전모 관측 기회를 나란히 보여 주는 실제 화면](../images/browser-workers/pairs.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=1&basis=frame#workers)

[28쌍 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=1&basis=frame#workers) · [내 기기에서 실행](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ko) · [관측 기회를 세는 방법](../browser-workers.ko.md) · [JSON](../../outputs/worker-study.json)
<!-- /worker-pairs -->

<!-- half-hour-workers -->
## 네 채널을 30분 동안 계속 처리할 수 있을까요?

16개 조건을 모두 충족한 구간은 워커 1개에서 **60분 중 0분**, 2개에서 **60분 중 60분**이었습니다. 30분 내내 충족한 실행은 각각 **0/2회**, **2/2회**입니다. 두 번 모두 통과해야 지속 기준을 만족합니다. Mac 한 대에서 같은 공개 영상 네 편을 반복 재생했습니다.

[![네 번의 30분 연속 측정을 1분 단위로 비교한 화면](../images/browser-workers/bars.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=shown#worker-minutes)

기본값은 워커 1개로 유지합니다. 이 결과는 Mac 한 대에서 측정한 브라우저의 처리 간격과 점수 표시를 설명합니다. 탐지 정확도와 다른 기기에서의 성능은 별도로 확인해야 합니다.

[120개 구간 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) · [실험 방법과 전체 결과](../worker-endurance.ko.md) · [JSON](../../outputs/worker-endurance.json)
<!-- /half-hour-workers -->

---

[← 가림과 시점 변화 속에서 사람 추적하기](tracking.ko.md)　·　[입력 조건별 검출기 비교 →](detectors.ko.md)
