# 자세 점수와 차량 관측 기회를 함께 지킬 수 있을까요?

[English](reserved-turns.md) · [한국어](reserved-turns.ko.md) · [日本語](reserved-turns.ja.md)

[사전 측정 16회 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame#reserve) · [브라우저에서 직접 실행](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=ko) · [프레임 시각 계측 방법](frame-clock.ko.md)

Mac 한 대에서 네 가지 처리 순서를 비교했습니다. **순번 예약은 네 묶음 모두에서 여섯 기준을 충족했습니다.** 차량 영상에서 1초 안에 서로 다른 프레임을 두 번 이상 볼 기회는 순번 예약이 45.1~45.4%, 순환이 46.8~47.5%였습니다. 순번 예약에서는 매회 판독 가능한 자세 갱신 173건 중 155건(89.6%)에 점수가 표시됐습니다. 이번 순환 방식 네 차례에서는 자세 점수가 한 번도 표시되지 않았습니다.

반복 재생한 영상에는 차량 사건의 정답 구간이 없어 실제로 놓친 사건 수를 알 수 없습니다. 기본값은 순환으로 유지합니다.

[![네 처리 방식과 네 묶음의 결과, 선택한 실행의 여섯 기준 충족 여부](images/reserved-turns/matrix.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame#reserve)

## 결과를 보는 법

1. 표에서 한 칸을 고릅니다. 세로 한 열은 같은 묶음에서 네 방식을 한 번씩 실행한 결과입니다.
2. **입력 프레임 시각**과 **재생 위치**를 바꿔 보세요. AI에 복사한 프레임의 영상 시각과 복사 직전의 플레이어 위치입니다. 표의 백분율이 바뀌어도 여섯 기준은 두 시각을 모두 적용합니다.
3. 관측 내역을 열면 1초 구간을 시작할 수 있었던 시간이 나옵니다. 직접 실행 화면에서 **AI 시작**을 누르면 처음에 실행 파일과 가중치를 받습니다. 실시간 수치는 준비 구간을 포함한 최근 최대 60초를 재생 위치로 계산하므로 실험값과 달라질 수 있습니다.

[![브라우저에서 실제 추론 중인 최근 여덟 번의 갱신과 두 비율](images/reserved-turns/live.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=reserve&study=slots&lang=ko)

## 실행별 처리 간격과 관측 기회

|묶음|실행|방식|자세 P95, ms|표시율, %|새 점수/초|다른 채널 최대 P95, ms|차량 재생 위치, %|차량 프레임, %|충족|
|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
|1|1|[순환](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=round&group=1&basis=frame#reserve)|670.9|0.0|0.00|670.4|47.2|46.8|3/6|
|1|2|[자세 우선](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=pose&group=1&basis=frame#reserve)|360.9|89.3|2.50|1032.3|2.1|2.1|4/6|
|1|3|[순번 예약](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame#reserve)|361.3|89.6|2.58|1364.0|45.0|45.1|6/6|
|1|4|[간격 자동 조정](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=deadline&group=1&basis=frame#reserve)|361.7|89.7|2.60|1030.2|0.0|0.0|4/6|
|2|5|[자세 우선](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=pose&group=2&basis=frame#reserve)|362.0|89.3|2.50|1031.0|0.8|0.9|4/6|
|2|6|[간격 자동 조정](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=deadline&group=2&basis=frame#reserve)|359.6|89.5|2.57|1026.7|0.0|0.1|4/6|
|2|7|[순환](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=round&group=2&basis=frame#reserve)|675.5|0.0|0.00|676.3|46.9|47.1|3/6|
|2|8|[순번 예약](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=2&basis=frame#reserve)|359.1|89.6|2.58|1363.8|45.2|45.3|6/6|
|3|9|[간격 자동 조정](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=deadline&group=3&basis=frame#reserve)|358.4|89.6|2.58|1023.5|0.0|0.0|4/6|
|3|10|[순번 예약](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=3&basis=frame#reserve)|359.9|89.6|2.58|1360.3|45.1|45.4|6/6|
|3|11|[자세 우선](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=pose&group=3&basis=frame#reserve)|361.4|89.3|2.50|1033.4|0.4|0.4|4/6|
|3|12|[순환](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=round&group=3&basis=frame#reserve)|672.1|0.0|0.00|673.9|47.1|47.5|3/6|
|4|13|[순번 예약](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=4&basis=frame#reserve)|359.6|89.6|2.58|1356.8|45.2|45.4|6/6|
|4|14|[순환](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=round&group=4&basis=frame#reserve)|675.3|0.0|0.00|676.3|47.3|47.5|3/6|
|4|15|[간격 자동 조정](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=deadline&group=4&basis=frame#reserve)|359.3|89.6|2.58|1023.4|0.0|0.0|4/6|
|4|16|[자세 우선](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=pose&group=4&basis=frame#reserve)|360.0|89.5|2.55|1024.0|0.0|0.5|4/6|

## 화재·안전모 채널에서는 어떤 차이가 있었을까요?

**화재와 안전모 채널에서는 관측 기회가 줄었습니다.** 입력 프레임 시각으로 계산한 1초 내 두 번 관측 기회는 순환에서 화재 46.6~47.4%, 안전모 46.7~47.3%였습니다. 순번 예약에서는 두 채널 모두 0%였습니다. 60초 동안 화재는 42~43회, 안전모는 45회 분석했습니다. 두 번 관측하는 기준은 차량에만 적용했고, 화재와 안전모에는 입력 간격 기준을 적용했습니다.

## 한 번 이상 관측한 구간과 두 번 이상 관측한 구간

**사후 탐색입니다.** 채널별 차이를 확인한 뒤 같은 16회 기록을 다시 분석했습니다. 구간 길이를 바꿔도 기존 여섯 기준의 판정은 바뀌지 않으며 추론을 새로 실행하지 않습니다. 두 번 이상 본 구간은 한 번 이상 본 구간에도 포함됩니다. 한 번의 재생 안에서 첫 표본부터 마지막 표본까지 선택한 구간을 채울 수 없으면 대시를 표시합니다.

**1초에 두 번 볼 기회가 0%여도 분석은 계속됐습니다.** 순번 예약 네 차례에서 입력 프레임 시각으로 계산하니, 1초 안에 한 번 이상 관측할 기회는 화재 69.6~69.8%, 차량 100%, 안전모 69.7~70.3%였습니다. 기준이 되는 시작 가능 시간은 영상마다 다릅니다.

[0.25~2초 구간 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame&windowMs=1000#sampling) · [실시간으로 확인](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&lang=ko&study=slots&policy=reserve&windowMs=1000) · [전체 480개 조합](../outputs/slot-windows.json) · [계산 코드](../research/slot_windows.py)

[![화재·차량·안전모별로 한 번 이상과 두 번 이상 관측할 기회를 나란히 보여주는 화면](images/reserved-turns/windows.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&order=reserve&group=1&basis=frame&windowMs=1000#sampling)

아래 표는 순번 예약 첫 묶음의 3번째 실행입니다. 각 칸은 1회 이상과 2회 이상을 이 순서로 표시합니다. 실시간 관제에서는 최근 최대 60초의 재생 위치를 사용합니다. 구간 길이를 바꾸면 모델을 다시 시작하지 않고 막대만 다시 계산합니다.

|구간|화재, %|차량, %|안전모, %|
|---:|---:|---:|---:|
|250 ms|15.5 / 0.0|34.5 / 0.0|15.6 / 0.0|
|500 ms|32.2 / 0.0|71.9 / 0.0|32.3 / 0.0|
|1000 ms|69.7 / 0.0|100.0 / 45.1|69.7 / 0.0|
|1500 ms|100.0 / 8.3|100.0 / 100.0|100.0 / 8.9|
|2000 ms|100.0 / 40.9|100.0 / 100.0|100.0 / 41.8|

## 실험 절차와 판정 기준 6개

변경한 것은 처리 순서입니다. 공개 영상 네 편을 1배속으로 재생했습니다. 순번 예약은 여덟 번 중 자세에 네 번, 차량에 두 번을 배정하고 화재와 안전모를 나머지 한 번씩 처리합니다. 채널 순서는 **4 → 2 → 4 → 1 → 4 → 2 → 4 → 3**입니다. 새 프레임이 없으면 다음 순번으로 넘어갑니다. 채널별 처리량은 보장되지 않습니다. 같은 영상을 써도 처리 순서에 따라 실제로 읽는 프레임은 달라집니다.

1. 자세 입력 간격의 95백분위수가 500ms 이하여야 합니다.
2. 판독 가능한 자세 갱신 중 85% 이상에서 새 점수 또는 이전 점수가 보여야 합니다. 추적 중인 사람 중 한 명이라도 자세 판정을 보류하지 않으면 판독 가능으로 셉니다.
3. 새로 계산한 점수 수를 반복 경계를 포함한 전체 60초로 나누었을 때 초당 1.5회 이상이어야 합니다.
4. 다른 세 채널의 입력 간격 95백분위수 중 최댓값은 1,500ms 이하여야 합니다. 간격은 같은 재생 구간에서 재생 위치의 차이를 구하고 최근접 순위법으로 계산합니다.
5. 재생 위치로 구한 차량의 두 번 관측 기회가 0보다 크고, 같은 묶음의 순환보다 5%포인트 넘게 낮아지지 않아야 합니다.
6. AI 입력으로 복사한 프레임의 영상 시각에도 같은 조건을 적용합니다. 두 시각 모두 순환의 관측 기회도 0보다 커야 합니다. 네 묶음 각각에서 반올림 전 수치로 판정합니다.

한 번의 재생에서 첫 관측부터 마지막 관측 1초 전까지가 시작 가능한 범위입니다. 서로 다른 인접 관측 시각이 A와 B면 두 관측을 모두 포함하는 구간은 B에서 1초를 뺀 시점부터 A 사이에 시작합니다. 이를 가능한 범위로 자릅니다. 겹치는 부분을 한 번만 세어 길이를 합하고 전체 시작 가능 시간으로 나눕니다. 분모가 없으면 미측정으로 둡니다. 반복 경계에서 응답을 버리면 관측 가능한 범위도 바뀔 수 있습니다.

## 측정 환경

Mac arm64 · Chrome 159.0.8154.59 · WASM · 1440 × 1024 · 20 fps

각 방식은 첫 번째부터 네 번째까지 한 번씩 배치했습니다. 묶음 안에서 다른 세 방식의 바로 뒤에 한 번씩 오도록 순서를 정했습니다. 매 실행마다 브라우저를 새로 열었습니다. 각 채널의 갱신이 세 번 이상 이뤄지면 영상 네 편을 화면 안에 맞췄습니다. 4초가 지난 뒤 60초간 표시된 결과를 기록했습니다. 전체 갱신 5,553건, 반복 경계 481건, 폐기한 응답 139건, 이전 구간 결과를 새로 반영한 사례 0건입니다. 기존 기록과 분리해 분석했습니다. 다른 기기, 장시간 실행, 실제 카메라에서의 결과는 아직 알 수 없습니다.

## 결과 재계산

[사전 계획](../research/slot-plan.json) · [측정 기록](../research/slot-runs.json) · [집계 결과](../outputs/slot-study.json) · [처리 순서](../slot-order.js) · [검산 코드](../research/verify_slots.py)

Python 3.10 이상에서 모델이나 네트워크 없이 결과와 웹 도표의 원자료를 대조할 수 있습니다. 실험 당시의 커밋이 있는 Git 저장소에서는 첫 명령의 끝에 `--git-sources`를 붙이면 해당 커밋의 입력 파일까지 검사합니다.

~~~sh
python3 research/verify_slots.py
python3 research/slot_windows.py
python3 -m unittest -q test_slots test_slot_windows
~~~

## 다른 기기에서 측정하기

프로젝트 루트에서 Chrome, Node.js, npm, Python, curl을 준비합니다. [장비 안내](hardware.ko.md)와 [모델·영상 이용 조건](../media/SOURCES.ko.md)을 먼저 확인하세요. 준비 단계에서 필요한 파일을 별도로 받습니다. 이번 측정은 Node.js 25.4.0, Playwright Core 1.66.0을 사용했습니다.

~~~sh
npm install --prefix work/repeat-tools --ignore-scripts playwright-core@1.66.0
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

두 번째 터미널에서도 같은 루트에서 시작합니다. 처음 세 점검은 16회 실험에서 제외합니다. 측정 중에는 탭을 보이는 상태로 두세요. 새로 측정할 때마다 다른 작업 폴더 이름을 사용합니다. 실제 관찰 16분에 실행과 준비 시간이 추가됩니다.

~~~sh
export NODE_PATH="$PWD/work/repeat-tools/node_modules"
node research/check-slot-order.cjs
node research/check-window-counts.cjs
node research/check-slots.cjs http://127.0.0.1:8787/
node research/measure-slots.cjs http://127.0.0.1:8787/ local-slots
python3 research/verify_slots.py --run local-slots
~~~

캡처에는 조작 화면과 집계한 측정값을 담았습니다. 저장소 코드는 [Apache-2.0](../LICENSE)입니다. 모델 가중치와 원본 영상에는 각각 별도 조건이 적용됩니다. 개별 갱신에는 시간과 상태 정보만 기록했습니다.

## 실험 당시 화면으로 재측정하기

실시간 구간 선택 기능은 16회 실험 뒤에 추가했습니다. 당시 화면을 사용하려면 프로젝트 루트에서 아래 명령을 실행하세요. 입력 파일 51개를 대조하고 기존 파일을 덮어쓰지 않는 별도 폴더 work/slot-v1을 만듭니다. 그 폴더에서 오프라인 준비와 서버 실행 명령을 사용하세요. 두 번째 터미널에서는 프로젝트 루트에서 위와 같이 NODE_PATH를 설정한 뒤 work/slot-v1로 이동해 마지막 두 명령으로 측정하고 검산합니다. 새 화면용 점검은 현재 버전에서 실행하세요.

~~~sh
python3 research/clock_replay.py --slots
~~~

[자세 추론을 전용 워커에 맡기면 어떨까요?](browser-workers.ko.md) · [28쌍 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&feeds=1234&workers=2&block=1&basis=frame#workers) · [내 기기에서 실행](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&study=workers&workers=2&feeds=1234&basis=frame&block=1&lang=ko)
