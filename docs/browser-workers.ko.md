# 자세 추론을 전용 워커로 분리하면 어떻게 달라질까요?

[English](browser-workers.md) · [한국어](browser-workers.ko.md) · [日本語](browser-workers.ja.md)

네 채널을 함께 재생했을 때 자세 점수를 표시한 횟수는 워커 1개에서 **0/348 (0.0%)**, 2개에서 **1155/1315 (87.8%)**였습니다. 분모는 점수를 표시할 수 있는 갱신 횟수입니다. 사전 기준을 모두 충족한 실행은 **0/4 → 4/4**였습니다. 한 브라우저에서 점수를 얼마나 자주 표시했는지 측정했습니다. 이 실험에서는 탐지 정확도를 평가하지 않았습니다.

[![일곱 가지 채널 조합별 워커 수 비교와 자세 점수, 화재·차량·안전모 관측 기회를 나란히 보여 주는 실제 화면](images/browser-workers/pairs.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=1&basis=frame#workers)

[28쌍 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=1&basis=frame#workers) · [내 기기에서 실행](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ko) · [측정 결과](../outputs/worker-study.json) · [갱신 시각 기록](../research/worker-runs.json)

**나머지 세 채널은 어땠을까요?** 1초 구간 안에서 서로 다른 프레임을 두 번 이상 관측할 수 있었던 비율은 워커 1개에서 47.0%–47.7%, 2개에서 95.0%–100.0%였습니다. 화재·차량·안전모 세 채널과 네 묶음에 걸친 범위입니다. 입력을 두 번 확보해도 탐지에 실패할 수 있습니다.

표 안의 숫자는 모든 기준을 충족한 실행 횟수입니다. 누르면 같은 구성의 결과가 열립니다. 같은 채널 수에서 가능한 조합이 네 묶음 모두에서 기준을 충족했을 때만 그 채널 수를 집계합니다. 워커 1개에서는 **2채널**, 워커 2개에서는 **2, 3, 4채널**이 해당했습니다.

| 사용 채널 | 워커 1개 | 워커 2개 |
| --- | ---: | ---: |
| 화재 · 차량 · 안전모 · 자세 | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=1&basis=frame#workers) |
| 화재 · 차량 · 자세 | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=124&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=124&workers=2&block=1&basis=frame#workers) |
| 화재 · 안전모 · 자세 | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=134&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=134&workers=2&block=1&basis=frame#workers) |
| 차량 · 안전모 · 자세 | [0/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=234&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=234&workers=2&block=1&basis=frame#workers) |
| 화재 · 자세 | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=14&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=14&workers=2&block=1&basis=frame#workers) |
| 차량 · 자세 | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=24&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=24&workers=2&block=1&basis=frame#workers) |
| 안전모 · 자세 | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=34&workers=1&block=1&basis=frame#workers) | [4/4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=34&workers=2&block=1&basis=frame#workers) |

## 관측 기회를 세는 방법

**워커 1개**는 켜진 모든 채널을 차례로 처리합니다. **워커 2개**는 하나를 자세 추론에 전용으로 쓰고 다른 하나가 나머지 채널을 순환합니다. 각 워커는 WASM 스레드 하나로 한 프레임씩 처리하며 작업이 끝난 뒤 다음 프레임을 고릅니다. 같은 20fps 영상을 정상 속도로 반복 재생하더라도 처리 속도에 따라 뽑힌 프레임이 달라질 수 있습니다. 기본 설정은 워커 1개입니다.

한 묶음에는 일곱 조합이 한 쌍씩 있습니다. 각 쌍은 이어서 실행했습니다. 앞 28회의 역순으로 뒤 28회를 진행해 조합별로 두 방식 모두 두 번씩 먼저 실행했습니다. 매번 1440 × 1024 Chrome 창 하나를 새로 열어 화면 앞에 두었습니다. 켜진 채널마다 3회 이상 갱신한 뒤 4초 더 기다리고, 이어지는 60초의 화면 갱신을 셌습니다. 56회 모두 입력·화면 표시·워커 배정·종료 검사를 통과해 무효로 교체한 측정은 없습니다. 설정 점검과 장애 주입 시험은 따로 했습니다.

[Chrome 159.0.8154.59 · macOS arm64 · WASM](../research/worker-plan.json) · [`1af1dd3`](https://github.com/aetherion-dt/aetherion-edge-vision/tree/1af1dd328000f43d8415f5cb1b0bb9817081a033) · [`VideoFrame`](frame-clock.ko.md)

1. 연속 구간 안에서 재생 위치로 잰 입력 간격의 95백분위수는 자세 채널 500ms 이하, 다른 활성 채널은 각각 1,500ms 이하여야 합니다. 작은 값부터 정렬해 누적 95%에 처음 도달하는 값을 씁니다.
2. 한 명 이상이 판정 보류 상태를 벗어난 갱신을 분모로 삼습니다. 그중 새 점수 또는 재사용 점수가 표시된 비율이 85% 이상이고, 새 점수만 따로 세어 초당 1.5회 이상이어야 합니다. 첫 문단은 갱신 횟수를 합산한 값입니다. 기준은 실행마다 적용합니다.
3. 나머지 활성 채널은 각 연속 구간의 첫 관측부터 마지막 관측 사이에 온전히 들어가는 1초 구간을 봅니다. 반복 경계와 시각 역행 지점에서 끊습니다. 가능한 시작 시각 중 한 번 이상 관측한 비율과 서로 다른 시각에 두 번 이상 관측한 비율을 계산합니다. 재생 위치와 입력 프레임 시각에서 각각 확인합니다. 두 실행 모두 비율이 0%를 넘어야 하며 같은 쌍의 워커 1개 결과보다 5%포인트를 초과해 낮아지면 미달입니다. 분모가 없어도 미달입니다.
4. 채널 수에 따라 한 번에 8개, 12개 또는 16개를 검사해 총 608개 항목을 반올림 전에 판정합니다. 아래 표의 화재·차량·안전모 열은 입력 프레임 시각 기준 두 번 이상 관측한 비율입니다. 상세 화면에는 재생 위치 기준 수치, 시작 가능 시간, 한 번 이상 관측한 비율도 표시합니다. CSV에는 56회 전체가 들어 있습니다.

## 4채널 전체 8회

| 묶음 | 실행 | 워커 수 | 표시 | 신규/초 | 자세 간격 P95, ms | 화재 | 차량 | 안전모 | 기준 충족 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=1&block=1&basis=frame#workers) | 1 | 0/88 | 0.00 | 671.8 | 47.7% | 47.5% | 47.5% | 13/16 |
| 1 | [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=1&basis=frame#workers) | 2 | 300/340 | 2.58 | 175.9 | 100.0% | 100.0% | 100.0% | 16/16 |
| 2 | [23](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=2&basis=frame#workers) | 2 | 280/320 | 2.47 | 196.2 | 95.0% | 95.5% | 95.3% | 16/16 |
| 2 | [24](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=1&block=2&basis=frame#workers) | 1 | 0/86 | 0.00 | 673.3 | 47.2% | 47.6% | 47.0% | 13/16 |
| 3 | [33](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=1&block=3&basis=frame#workers) | 1 | 0/88 | 0.00 | 672.9 | 47.5% | 47.0% | 47.5% | 13/16 |
| 3 | [34](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=3&basis=frame#workers) | 2 | 294/334 | 2.50 | 181.8 | 100.0% | 99.9% | 99.9% | 16/16 |
| 4 | [55](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=4&basis=frame#workers) | 2 | 281/321 | 2.42 | 189.1 | 96.9% | 97.0% | 97.2% | 16/16 |
| 4 | [56](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=1&block=4&basis=frame#workers) | 1 | 0/86 | 0.00 | 675.6 | 47.2% | 47.3% | 47.1% | 13/16 |

56회에 걸쳐 화면 갱신 **28,990건**, 영상 반복 경계 1,253건, 폐기한 응답 552건을 기록했습니다. 이전 구간의 결과가 뒤늦게 표시된 사례는 0건이었습니다. 4채널 입력부터 화면 요소 갱신까지 지연의 95백분위수는 워커 1개에서 182.5–183.4ms, 2개에서 181.2–195.1ms였습니다. 워커 두 개로 처리한 작업 중 화면에 반영된 작업이 동시에 진행 중이었던 시간은 60초 중 56.79–57.41초입니다. 전송과 대기도 포함됩니다. CPU 사용률과 소비 전력, 디스플레이 자체의 지연은 측정하지 않았습니다.

앞선 순번 예약 실험에서는 자세 점수 표시율이 올랐지만 그 방식의 화재·안전모 채널에서는 1초에 두 번 관측할 기회가 없었습니다. 이번 실험은 자세 추론 전용 워커를 추가해 동시에 쓸 수 있는 계산 자원이 달라집니다. 두 실험의 수치는 합산하지 않습니다. 기본 설정을 바꾸려면 다른 장비에서도 장시간 실행해 메모리·전력·발열·프레임 누락을 측정하고 실제 사건 주석과 대조해야 합니다. [순번 예약 실험](reserved-turns.ko.md)

## Chrome에서 직접 확인하기

직접 실행 링크에서 AI를 시작하세요. 공개 영상 네 편을 입력으로 브라우저에서 ONNX 모델을 실행합니다. 이 워커 실험은 카메라나 로컬 파일 접근을 요청하지 않습니다. 아래 화면은 별도 실행을 캡처한 것입니다. 위의 비교표는 저장된 결과를 읽습니다. 실시간 수치는 첫 1분 동안 누적하고 이후 최근 60초로 갱신합니다.

[![Chrome에서 워커 두 개로 실제 WASM 추론을 실행하면서 캡처한 화면](images/browser-workers/live.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ko)

## 모델 없이 검산하기

Python 3.10 이상 표준 라이브러리로 입력 해시 55개를 확인하고 결과와 웹 내장 데이터를 다시 계산합니다. 커밋 이력이 있는 저장소에서는 `--git-sources`를 붙이면 측정 당시 커밋의 파일을 확인할 수 있습니다.

~~~sh
python3 research/verify_workers.py
python3 -m unittest -q test_workers
~~~

## 다시 측정하기

새로 측정하려면 실험 당시의 관제 화면을 별도 폴더에 복원하고 시험 도구를 준비합니다. Python, Chrome, Node.js, npm, curl이 필요합니다. 오프라인 준비 단계에서 런타임과 모델을 각 배포처의 조건에 따라 내려받습니다. 기존 폴더는 덮어쓰지 않습니다.

~~~sh
python3 research/clock_replay.py --workers worker-replay
cd work/worker-replay
npm install --prefix work/repeat-tools --ignore-scripts playwright-core@1.66.0
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

두 번째 터미널을 저장소 루트에서 열고 실행합니다. 브라우저 창을 가리지 말고 다른 부하를 피하세요. 앞의 두 점검은 집계에서 제외합니다. 1분 검사를 56번 반복하므로 준비와 예열을 합치면 한 시간이 넘습니다. 기기에 따라 결과는 달라질 수 있습니다.

~~~sh
cd work/worker-replay
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
node research/check-worker-results.cjs http://127.0.0.1:8787/
node research/check-workers.cjs http://127.0.0.1:8787/
node research/measure-workers.cjs http://127.0.0.1:8787/ local-workers
python3 research/verify_workers.py --run local-workers
~~~

측정 기록은 채널 번호, 갱신 종류와 실행별 상대 시각을 담습니다. 사진·인물 식별자·기기명은 저장하지 않습니다. 영상, 코드, 런타임, 모델의 이용 조건은 각각 다릅니다. [Apache-2.0](../LICENSE) · [영상과 모델 이용 조건](../media/SOURCES.ko.md) · [장비 안내](hardware.ko.md)

[네 채널을 30분 동안 계속 처리할 수 있을까요?](worker-endurance.ko.md)
