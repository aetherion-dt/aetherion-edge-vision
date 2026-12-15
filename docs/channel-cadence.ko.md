# 한 브라우저에서 네 채널을 처리하면

[English](channel-cadence.md) · [한국어](channel-cadence.ko.md) · [日本語](channel-cadence.ja.md)

[측정 결과 탐색](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=four&provider=WASM&repeat=1&lang=ko) · [내 기기에서 실행](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&lang=ko) · [낙상 탐지 결과 별도 확인](pose-actions.ko.md#intervals)

추가 실험에서 [AI가 읽은 프레임 시각](frame-clock.ko.md)을 4회 측정하고, 별도 6회에 걸쳐 [스크롤 위치를 바꿔 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#viewport-test)했습니다. 두 실험은 이 문서의 기존 70회 집계와 분리했습니다.

[후속 실험에서 네 처리 순서 비교](reserved-turns.ko.md) · [순번 예약](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame#reserve)

**화면에 최근 분석 결과가 보여도 시계열 모델은 이전 자세를 잃을 수 있습니다.** 화면에서는 3.5초까지 최근 결과로 취급합니다. 하지만 영상 속 시간 기준으로 550ms 넘게 자세 입력이 끊기면 해당 경로의 시계열을 초기화합니다. 4채널 WASM 단기 실험 두 번 모두 기본 순환 방식에서는 자세 화면이 갱신돼도 TCN 점수가 한 번도 뜨지 않았습니다. 간격을 자동 조정하자 유효한 자세 갱신 중 87.1%, 89.6%에서 점수가 보였습니다. 다른 채널을 관측하는 빈도는 낮아졌습니다. 기본값은 순환으로 유지했습니다.

[![같은 4채널에서 처리 순서 세 가지의 75초 측정값과 첫 8초 타임라인을 비교한 화면](images/cadence/timing.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=four&provider=WASM&repeat=1&lang=ko)

## 네 채널을 1배속으로 재생했을 때

채널 순서대로 화재(`roof`), 차량(`tipper`), 공사 현장(`crane`), 재연 낙상(`forward`)을 표시합니다. 각 칸은 같은 추론 환경에서 75초씩 측정한 1차와 2차 값입니다. 마지막 열은 자세 외 세 채널의 P95 중 가장 큰 값입니다. 서로 다른 회차의 표본을 섞지 않았습니다.

| 환경과 처리 순서 | 자세 P95, ms | 표시율 | 새 점수 / 초 | 다른 채널 최대 P95, ms |
|---|---:|---:|---:|---:|
| WASM · 순환 | 861.3 / 821.8 | 0.0% / 0.0% | 0.00 / 0.00 | 878.1 / 827.7 |
| WASM · 자세 우선 | 468.1 / 365.4 | 85.8% / 89.4% | 1.93 / 2.48 | 1349.6 / 1040.0 |
| WASM · 간격 자동 조정 | 404.4 / 365.6 | 87.1% / 89.6% | 2.35 / 2.52 | 1198.8 / 1039.4 |
| WebGPU · 순환 | 63.1 / 64.0 | 93.0% / 93.2% | 3.99 / 4.01 | 98.9 / 100.3 |
| WebGPU · 자세 우선 | 80.1 / 72.2 | 93.2% / 92.7% | 4.00 / 4.01 | 117.0 / 104.8 |
| WebGPU · 간격 자동 조정 | 73.1 / 63.4 | 92.8% / 92.9% | 3.83 / 3.99 | 75.6 / 71.7 |

**다른 채널에서 무엇을 놓칠 수 있는지도 확인하세요.** 차량 채널에서 임의의 1초 구간 안에 두 번 이상 관측할 수 있는 시작 시각의 비율을 계산했습니다. WASM 순환에서는 37.5%, 43.4%였고, 자세 우선과 간격 자동 조정에서는 두 번 모두 0%였습니다. WebGPU는 여섯 번 모두 100%였습니다. 이 비율은 영상을 관측할 기회를 뜻합니다. 이 실험에는 차량 이벤트 정답 구간이 없습니다.

초기 결과를 본 뒤 [관측 기회 계산](../research/opportunity-plan.json)을 추가했습니다. 한 번의 재생에서 첫 표본과 마지막 표본 사이에 구간 전체가 들어갈 수 있는 시작 시각에 같은 가중치를 둡니다. 길이가 `L`이고 관측이 `k`번 필요할 때 `[tᵢ₊ₖ₋₁ − L, tᵢ]`를 가능한 범위로 자른 후 합집합의 길이를 구합니다. 전체 반복에서 가능한 시작 범위 길이의 합으로 나눕니다. 가능한 시작점이 없으면 값이 없다고 표시합니다. [화면에서 구간 길이와 관측 횟수를 바꿔 보세요.](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#window)

## 추론 환경별 30분 연속 측정 두 차례

장시간 측정은 [실험 계획](../research/cadence-plan.json)에 따라 간격 자동 조정으로만 진행했습니다. 자세 입력 간격 P95가 500ms 이하, 유효 자세 중 점수 표시율 85% 이상, 새 점수 초당 1.5회 이상, 다른 채널은 각각 입력 간격 P95가 1,500ms 이하여야 합니다. 두 회차 모두 네 가지를 충족해야 합니다. 이 기준은 해당 처리 부하를 점검하기 위한 것으로 안전성 인증과 무관합니다.

| 회차 | 자세 P95, ms | 표시 / 유효 | 표시율 | 새 점수 / 초 | 다른 채널 최대 P95, ms | 기준 |
|---|---:|---:|---:|---:|---:|---|
| 1 · WASM | 475.0 | 3,707 / 4,575 | 81.0% | 2.06 | 1265.8 | 미달 |
| 2 · WebGPU | 65.3 | 30,080 / 32,353 | 93.0% | 4.00 | 71.3 | 충족 |
| 3 · WebGPU | 68.4 | 29,176 / 31,425 | 92.8% | 3.99 | 71.6 | 충족 |
| 4 · WASM | 370.2 | 4,544 / 5,096 | 89.2% | 2.52 | 1107.1 | 충족 |

**이 기기에서 두 번 모두 네 가지 기준을 충족한 환경은 WebGPU였습니다.** WASM 첫 회차는 표시율이 기준에 미달했습니다. 1분씩 나눠 보니 30개 구간 중 14개에서 표시율이 85%를 밑돌았습니다. 특히 [10~11분 구간](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&repeat=1&metric=coverage&minute=11&lang=ko#long)에는 121번 중 50번(41.3%)만 점수가 보였습니다. WASM 두 번째 회차의 분당 표시율은 87.7~89.7%였습니다. 충족 여부는 30분 전체로 판정하고, 분별 그래프에서 변동 시점을 확인할 수 있습니다.

WebGPU 첫 회차에서 점수가 표시된 30,080회 중 새로 계산한 횟수는 7,201회였습니다. 이전 점수가 다시 보일 수 있어 표시율과 초당 새 점수 수를 나란히 표시했습니다. 본 실험 62회에서 화면이 갱신된 365,517번 모두 표시 상태와 내부 기록이 일치했습니다. 이는 표시 로직을 검증한 결과이며 실제로 낙상이 일어났는지는 별도로 평가합니다.

[![30분간 분 단위 추이와 기준별 충족 여부를 표시하는 실제 화면](images/cadence/sustained.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&repeat=1&metric=coverage&minute=11&lang=ko#long)

## 두 자세 영상의 채널을 바꾸면

자세를 두 채널에서 분석할 때는 화재와 차량을 유지하고 공사 현장 대신 `backward`를 넣었습니다. 초기 WebGPU 측정에서 두 자세 채널의 표시율이 달랐습니다. 단기 실험 48회 중 36회까지 확인한 뒤 [추가 계획](../research/crossover-plan.json)을 세웠습니다. 간격 자동 조정을 유지하고 `forward`와 `backward`를 3·4번 채널에 번갈아 배치했습니다. 두 영상은 같은 참여자가 다른 동작을 한 장면으로, 원본의 촬영 빈도와 반복 길이도 다릅니다. 차이가 유지돼도 한 가지 원인으로 설명할 수 없습니다.

| 회차 | 앞으로 · 채널 | 뒤로 · 채널 | 앞 − 뒤, %p | 새 점수 / 초, 앞 · 뒤 |
|---|---:|---:|---:|---:|
| 1 · WASM | 55.4% · CH4 | 38.6% · CH3 | +16.8 | 0.96 · 0.43 |
| 2 · WASM | 0.0% · CH3 | 1.3% · CH4 | -1.3 | 0.00 · 0.01 |
| 3 · WebGPU | 93.3% · CH3 | 78.5% · CH4 | +14.8 | 4.03 · 2.28 |
| 4 · WebGPU | 92.4% · CH4 | 79.5% · CH3 | +12.9 | 3.76 · 2.19 |
| 5 · WebGPU | 92.8% · CH4 | 77.7% · CH3 | +15.1 | 3.87 · 2.23 |
| 6 · WebGPU | 92.8% · CH3 | 78.8% · CH4 | +13.9 | 3.81 · 2.20 |
| 7 · WASM | 0.0% · CH3 | 0.0% · CH4 | 0.0 | 0.00 · 0.00 |
| 8 · WASM | 57.8% · CH4 | 58.9% · CH3 | -1.1 | 1.04 · 0.71 |

**WebGPU에서는 채널을 바꿔도 차이의 방향이 같았습니다.** 네 번 모두 앞으로 넘어지는 영상의 점수 표시율이 12.9~15.1%p 높았습니다. 두 자세 채널 모두 550ms가 넘는 입력 간격은 없었습니다. 자세를 더 모으느라 점수가 나오지 않은 갱신은 회차당 뒤로 넘어지는 영상에서 151~162회, 앞으로 넘어지는 영상에서 74~88회였습니다. 온전히 재생된 구간마다 두 영상 모두 새 점수가 한 번 이상 나왔습니다.

**WASM은 편차가 컸습니다.** 채널을 바꾼 [2회차](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=dual&provider=WASM&lang=ko#swap-2)와 [7회차](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?layout=dual&provider=WASM&lang=ko#swap-7)를 통틀어 두 영상에서 새 점수가 나온 건 한 번뿐이었습니다. 그마저도 온전히 재생된 구간 밖에서 나왔습니다. 네 회차 모두 두 자세 채널의 입력 간격 P95가 550ms를 넘었고, 표시율 차이는 방향이 달라지거나 사라졌습니다. 추가 실험에서 기록한 갱신 19,676회는 본 실험과 따로 집계했습니다. 이 결과만으로 처리 순서, 기기 부하, 영상 자체의 영향을 분리할 수 없습니다.

[![추론 환경과 채널 배치를 바꾼 추가 측정 8회의 실제 결과 화면](images/cadence/swap.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WebGPU&lang=ko#swap)

각 행을 열면 자세 채널별 세부 수치를 볼 수 있습니다. 완전한 재생 반복마다 첫 화면 갱신에서 첫 새 점수가 나오기까지 영상 속 시간으로 얼마나 걸렸는지 계산했습니다. 처음과 끝의 불완전한 반복은 제외합니다. 중앙값은 새 점수가 나온 반복에 한해서 계산하고, 새 점수가 한 번도 나오지 않은 반복 수는 따로 셉니다.

행을 열고 **실시간 관제에서 실행**을 누르면 같은 순서로 공개 영상 네 편을 불러옵니다. **AI 시작**을 누르면 내 기기에서 추론이 시작됩니다. **측정 결과 보기**를 누르면 열어 뒀던 행으로 돌아옵니다. 현재 웹 앱과 기기에서 실행하므로 시간 수치는 달라질 수 있습니다.

## 측정 방법

- **처리 순서** · [순환](../cadence.js)은 준비된 채널을 차례로 방문합니다. 자세 우선은 자세와 나머지 그룹을 번갈아 선택하고 그룹 안에서 순환합니다. 간격 자동 조정은 처리 시간 이동평균을 이용합니다. 1배속에서 자세는 465ms, 다른 입력은 1,300ms 이내에 다시 처리하는 것이 목표입니다. 처리 보장은 없습니다. 활성 채널이 하나라면 세 방식이 하는 일은 같습니다.
- **유효한 자세 갱신** · 추적 중인 사람 중 한 명이라도 보류 상태가 아니면 집계합니다. 표시된 점수에는 새 계산과 이전 값 재표시가 모두 들어갑니다. 둘이 함께 있으면 새 계산 한 번으로 셉니다. 새 계산 횟수는 반복 경계를 포함한 전체 초로 나눕니다. 빈 화면·점수 미표시·긴 간격·보류도 따로 셉니다. 실시간 화면은 최근 60번의 갱신을, 실험은 한 회차 전체를 집계합니다.
- **입력 간격** · 끊김 없이 재생된 구간에서 화면을 가져올 때 기록한 영상 재생 시각의 양수 차이를 사용합니다. 값을 정렬하고 개수의 95%를 올림한 순번을 택합니다. 반복 경계는 제외합니다. 분별 그래프는 두 갱신이 모두 같은 분 안에 있을 때만 셉니다. 전체 P95는 분 경계를 넘는 유효한 쌍도 포함합니다. 표시는 DOM과 캔버스에 결과를 전달한 시점까지 측정합니다. 실제 패널의 표시 지연은 포함하지 않습니다.
- **조건** · 회귀 검사는 75초씩 `ABCCBALRRL` 순으로 진행했습니다. 네 채널·단일 채널·자세 0.25배속·자세 우선·순환을 다시 확인합니다. 본 비교는 배치 네 가지와 순서 세 가지를 네 묶음에서 총 48번 실행합니다. WASM, WebGPU, WebGPU, WASM 순이며 두 번째와 네 번째 묶음에서는 실험 순서를 뒤집었습니다. 장시간 측정도 같은 추론 환경 순서를 씁니다. 매번 Chrome을 새로 열고 모든 입력이 응답한 뒤 4번 채널이 최소 세 번 갱신되면 측정을 시작합니다.

**기기와 한계** · Apple M4 Pro, 64GB, macOS 27.2.1, Chrome 159.0.8154.59, ONNX Runtime Web 1.22.0, WASM 스레드 1개, 화면 영역 1440 × 1024입니다. 개발에 쓰는 기기 한 대를 사용했고 측정 중 일부 구간에 코드 작성·로컬 검사·화면 캡처가 함께 진행됐습니다. 실행할 때마다 처리 순서와 모델 준비 상태, 영상 디코딩, 기기 부하가 달라질 수 있습니다. 추론 환경 표시는 세션에서 선택한 방식입니다. 개별 연산을 실행한 하드웨어까지 확인한 것은 아닙니다. 반복 재생으로 독립된 사람·장소·관측 시간이 늘지 않습니다. 실물 카메라 입력은 측정하지 않았습니다.

## 공개된 측정 기록 검산하기

아래 ZIP에는 원시 측정 기록 70건과 분석 코드가 들어 있습니다. 압축을 푼 폴더에서 아래 명령을 실행하면 두 보고서와 CSV 표를 다시 계산합니다. Python 3.10 이상만 있으면 되며 영상이나 모델을 불러오지 않습니다.

[**데이터와 검증 도구 받기 · ZIP**](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [측정 기록 70건으로 검산하기](../data/browser-timing-v1/README.ko.md) · [채널별 표 · CSV](../data/browser-timing-v1/all-channels.csv) · [분별 표 · CSV](../data/browser-timing-v1/minute-totals.csv)

~~~sh
python3 -B research/verify_browser_timing.py
~~~

## 같은 조건으로 다시 측정하기

전체 이력을 받은 Git 저장소에서 Python 3.12, Node, Chrome, npm, curl을 사용합니다. 내려받기는 초기 준비에 필요합니다. 먼저 [영상과 모델별 이용 조건](../media/SOURCES.ko.md)을 확인하세요. 측정 코드를 이후 화면 변경과 분리하려고 [기본 실험 버전](https://github.com/aetherion-dt/aetherion-edge-vision/tree/5f9615f4e0dd97e635c13fe7e95b68976cddc0cb)과 [채널 교환 버전](https://github.com/aetherion-dt/aetherion-edge-vision/tree/21d11f33bdd869bce4465a59370b73632f38bd14)을 고정했습니다. 아래는 Git에서 제외한 `work` 아래 빈 디렉터리 두 개를 쓰는 예입니다. 다시 측정하면 시간 값은 달라집니다.

~~~sh
set -e
mkdir -p work
mkdir work/repeat-main work/repeat-swap
git archive 5f9615f4e0dd97e635c13fe7e95b68976cddc0cb | tar -xf - -C work/repeat-main
git archive 21d11f33bdd869bce4465a59370b73632f38bd14 | tar -xf - -C work/repeat-swap
npm install --prefix work/repeat-tools --ignore-scripts playwright-core@1.66.0
(cd work/repeat-main && python3 offline.py prepare --profile all)
mkdir -p work/repeat-swap/work
cp -R work/repeat-main/work/offline work/repeat-swap/work/
(cd work/repeat-swap && python3 offline.py check --profile all)
cd work/repeat-main
python3 offline.py serve --profile all --port 8787
~~~

두 번째 터미널을 현재 저장소의 최상위에서 엽니다. 회귀 검사 10회, 단기 비교 48회, 30분 측정 4회를 합치면 순수 측정에 3시간 12분 30초가 걸리며 모델 준비 시간이 더 필요합니다. 매번 Chrome이 새로 실행됩니다. 절전 모드를 피하고 기기 사용 상황을 기록하며 측정 페이지가 숨겨지지 않도록 합니다.

~~~sh
set -e
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
(
  cd work/repeat-main
  export CADENCE_REVISION=5f9615f4e0dd97e635c13fe7e95b68976cddc0cb
  for suite in regression matrix soak
  do
    node research/check-cadence.cjs http://127.0.0.1:8787/ "$suite" "work/recorded/$suite"
  done
)
python3 research/summarize_cadence.py work/repeat-main/work/recorded work/repeat-main.json --measured work/repeat-main
~~~

첫 서버를 Ctrl+C로 종료합니다. 저장소 최상위에서 `cd work/repeat-swap && python3 offline.py serve --profile all --port 8787`을 실행합니다. 별도 채널 교환 실험 8회는 10분 이상 걸립니다. 두 번째 터미널에서 아래 명령을 실행하세요.

~~~sh
set -e
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
(
  cd work/repeat-swap
  export CADENCE_REVISION=21d11f33bdd869bce4465a59370b73632f38bd14
  node research/check-cadence.cjs http://127.0.0.1:8787/ crossover work/recorded/crossover
)
python3 research/summarize_cadence.py work/repeat-swap/work/recorded work/repeat-swap.json --suite crossover --measured work/repeat-swap
python3 -m unittest test_cadence
node research/check-cadence-unit.cjs
~~~

[본 측정값](../outputs/cadence.json) · [채널 교환](../outputs/crossover.json) · [검증·집계 코드](../research/summarize_cadence.py) · [브라우저 검사](../research/check-timing.cjs). 보고서에는 집계값과 SHA-256, 단기 비교의 첫 8초 미리보기가 있습니다. 별도로 공개한 전체 기록에는 갱신 시각과 채널 상태가 들어 있습니다. 영상 프레임·관절 좌표·개인 추적 번호는 포함하지 않습니다.

그림은 브라우저에서 직접 캡처했습니다. 첫 그림의 축소 영상은 Local Black Biz(`roof`, CC BY 3.0), Ds02006(`tipper`, 퍼블릭 도메인), Acabashi(`crane`, CC BY-SA 4.0), Alam 외(`forward`, CC BY 4.0) 자료입니다. [출처와 변경 사항](../media/SOURCES.ko.md) 및 [영상 목록](../media/provenance.json)을 참고하세요. 결합한 첫 캡처는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)입니다. [프로젝트 코드](../LICENSE)는 Apache-2.0이며 모델 가중치는 별도 조건을 따릅니다.
