# 네 채널을 30분 동안 계속 처리할 수 있을까요?

[English](worker-endurance.md) · [한국어](worker-endurance.ko.md) · [日本語](worker-endurance.ja.md)

<!-- half-hour-workers -->
## 실행별 결과

16개 조건을 모두 충족한 구간은 워커 1개에서 **60분 중 0분**, 2개에서 **60분 중 60분**이었습니다. 30분 내내 충족한 실행은 각각 **0/2회**, **2/2회**입니다. 두 번 모두 통과해야 지속 기준을 만족합니다. Mac 한 대에서 같은 공개 영상 네 편을 반복 재생했습니다.

[![30분씩 네 번의 실행과 같은 구간의 워커별 점수 및 기준을 비교하는 실제 브라우저 화면](images/browser-workers/long.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=shown#worker-minutes)

[120개 구간 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) · [마지막 1분의 처리 시간](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=4&longMinute=30&longMeasure=delay#worker-minutes)

점수를 표시할 수 있는 자세 갱신 중 실제로 표시한 비율은 워커 1개에서 0/5,251 (0.0%), 2개에서 17,582/19,798 (88.8%)였습니다. 처리 속도에 따라 갱신 횟수와 분모가 달라집니다. 전체 표시율이 높더라도 미달한 1분의 판정은 그대로 유지합니다. 탐지 정확도는 별도로 검증해야 합니다.

| 실행 | 워커 수 | 모두 충족한 분 | 최장 연속 충족(분) | 최저 표시율 | 표시율 중앙값 | 화면 갱신 | 입력부터 갱신 P95(ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=1&longMinute=1&longMeasure=shown#worker-minutes) | 1 | 0/30 | 0 | 0.0% | 0.0% | 10,577 | 182.8 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=shown#worker-minutes) | 2 | 30/30 | 30 | 87.7% | 89.1% | 20,559 | 187.2 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=3&longMinute=1&longMeasure=shown#worker-minutes) | 2 | 30/30 | 30 | 87.8% | 89.1% | 20,586 | 186.4 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=4&longMinute=1&longMeasure=shown#worker-minutes) | 1 | 0/30 | 0 | 0.0% | 0.0% | 10,533 | 183.5 |

실행 번호를 누르면 처음 미달한 구간이 열립니다. 전부 충족했을 때는 첫 1분이 열립니다. 최저 표시율과 중앙값은 각 실행의 1분별 표시율 30개로 계산했습니다. 입력부터 갱신까지는 브라우저가 화면 요소를 바꿀 때까지의 시간입니다.

### 어디서 기준을 놓쳤을까요?

기준을 놓친 분을 조건별로 셌습니다. 워커 수 다음의 네 열은 처리 간격과 점수에 관한 조건입니다. 관측 기회 12개 조건 중 하나 이상을 놓치면 그 분을 관측 열에 한 번만 셉니다. 한 구간이 여러 열에 포함될 수 있습니다.

| 실행 | 워커 수 | 자세 간격 | 점수 표시율 | 새 점수 | 다른 채널 간격 | 관측 조건 한 개 이상 | 비교 불가 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=1&longMinute=1&longMeasure=fresh#worker-minutes) | 1 | 30 | 30 | 30 | 0 | 0 | 0 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=fresh#worker-minutes) | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=3&longMinute=1&longMeasure=fresh#worker-minutes) | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=4&longMinute=1&longMeasure=fresh#worker-minutes) | 1 | 30 | 30 | 30 | 0 | 0 | 0 |

### 처음과 마지막 5분

각 분에 같은 가중치를 주었습니다. 표시율은 분별 비율의 평균이고, 갱신은 네 채널을 합친 분당 평균 횟수입니다. 차이는 반올림 전 마지막 5분 값에서 처음 5분 값을 빼서 구했습니다. 발열과 소비 전력은 측정하지 않았습니다.

| 실행 | 워커 수 | 초반 표시율 | 후반 표시율 | 차이(%p) | 초반 갱신 | 후반 갱신 | 차이 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=1&longMinute=1&longMeasure=update#worker-minutes) | 1 | 0.0% | 0.0% | 0.00 | 353.0 | 353.0 | 0.00 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=update#worker-minutes) | 2 | 88.7% | 88.8% | +0.11 | 682.4 | 685.6 | +3.20 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=3&longMinute=1&longMeasure=update#worker-minutes) | 2 | 88.8% | 88.9% | +0.09 | 685.2 | 687.4 | +2.20 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=4&longMinute=1&longMeasure=update#worker-minutes) | 1 | 0.0% | 0.0% | 0.00 | 350.2 | 352.8 | +2.60 |

### 실제 화면 갱신 사이의 간격

아래 표는 브라우저에서 화면 표시를 바꾼 시각으로 계산했습니다. 30분 동안 분이나 영상 반복 구간이 바뀐 곳도 포함합니다. 시작부터 첫 갱신까지, 마지막 갱신부터 종료까지는 따로 표시했습니다. 폐기한 응답은 화면에 반영되지 않습니다. 이 수치는 16개 판정 조건에 포함하지 않습니다.

| 실행 | 채널 | 시작 여백(ms) | 종료 여백(ms) | 간격 P95(ms) | 최장 간격(ms) | 반복 경계 | 폐기 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | 화재 | 193.1 | 385.4 | 673.6 | 1345.3 | 200 | 53 |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | 차량 | 348.7 | 230.9 | 673.6 | 1350.7 | 225 | 60 |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | 안전모 | 500.2 | 78.4 | 673.7 | 1343.1 | 200 | 47 |
| [1](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=1&longMinute=1&longMeasure=delay#worker-minutes) | 자세 | 673.0 | 568.0 | 674.9 | 1344.9 | 276 | 78 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | 화재 | 43.9 | 204.4 | 518.4 | 1051.0 | 200 | 80 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | 차량 | 197.8 | 45.9 | 518.5 | 1039.8 | 225 | 65 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | 안전모 | 346.9 | 391.1 | 520.2 | 1033.0 | 200 | 70 |
| [2](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=2&longMinute=1&longMeasure=delay#worker-minutes) | 자세 | 45.3 | 103.3 | 189.2 | 391.3 | 277 | 189 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | 화재 | 159.6 | 5.9 | 516.7 | 1061.9 | 200 | 74 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | 차량 | 317.5 | 340.0 | 515.3 | 1042.4 | 225 | 67 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | 안전모 | 469.8 | 187.3 | 516.8 | 1028.7 | 200 | 64 |
| [3](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=3&longMinute=1&longMeasure=delay#worker-minutes) | 자세 | 152.5 | 91.0 | 188.5 | 380.0 | 277 | 193 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | 화재 | 167.6 | 595.6 | 678.3 | 1371.6 | 200 | 63 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | 차량 | 324.8 | 439.1 | 678.5 | 1350.4 | 225 | 62 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | 안전모 | 478.7 | 287.2 | 678.1 | 1353.5 | 200 | 59 |
| [4](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko&longRun=4&longMinute=1&longMeasure=delay#worker-minutes) | 자세 | 658.1 | 112.3 | 678.5 | 1375.0 | 276 | 70 |

### 공개 기록으로 검산하기

macOS · Apple silicon · Chrome 159.0.8154.59 · WASM

네 번 모두 중단이나 재시작 없이 끝났습니다. 화면 갱신 62,255회, 반복 경계 3,606회, 응답 폐기 1,294건을 기록했습니다. 측정 내내 탭이 보였고, 이전 구간의 결과나 다른 입력의 결과가 화면에 잘못 표시된 경우는 없었습니다. 120개 구간 모두 비교할 수 있었고, 독립적으로 다시 계산한 1,920개 항목의 판정이 일치했습니다. 측정 중 다른 브라우저 시험이나 모델 추론은 실행하지 않았습니다. 일반적인 시스템 부하는 통제하지 않았습니다.

[측정 커밋](https://github.com/aetherion-dt/aetherion-edge-vision/tree/f5524b428e872ccb7eadb8e6e91d9f6ca9bbcb99) · [시각 기록](../research/worker-endurance-runs.json) · [집계 결과](../outputs/worker-endurance.json) · [검산 코드](../research/verify_endurance.py)

측정 후 데모 메뉴가 바뀌었습니다. 검증기는 이 측정에 한해 [당시 메뉴 코드](../research/worker-v1/navigation.js.txt)의 SHA-256을 기록과 대조합니다. 측정 시각과 계산 결과는 그대로입니다.

Python 3.10 이상에서 저장된 브라우저 시각만으로 결과를 다시 계산합니다. 영상이나 모델을 불러올 필요가 없습니다. Git 전체 이력이 있으면 `--git-sources`를 붙여 측정 커밋의 파일까지 확인할 수 있습니다. 시각 기록에는 영상 프레임이 들어 있지 않습니다.

~~~sh
python3 research/verify_endurance.py
python3 -m unittest -q test_worker_endurance
~~~

- 시각 기록 SHA-256　`f29a60ca813e285b6461106fd3c94d2b823885f2ee90cc82aa223751a086fbca`
- 집계 결과 SHA-256　`cc504734bfda088fd246b62ab48983b75002763f15f2f386b1500802a9e0e227`

## 측정 전에 확정한 실험 방법
<!-- /half-hour-workers -->

[1분씩 56회 실시한 실험](browser-workers.ko.md)에서 자세 추론을 전용 워커로 분리하자 공개 영상 네 편을 함께 재생할 때도 기준을 충족했습니다. 30분 내내 같은 결과가 나올지 알아보기 위해 후속 실험을 설계했습니다. 실행 순서와 판정 기준을 먼저 정하고, 앞선 실험은 따로 집계합니다.

## 실행 순서

매번 새 Chrome을 열고 화재·차량·안전모·자세 영상을 원래 속도로 재생합니다. 탭을 활성 상태로 유지하고 네 화면이 모두 보이게 합니다. 각 채널에서 세 번 이상 갱신된 뒤 4초를 더 기다립니다. 워커가 하나일 때는 네 채널을 순서대로 처리합니다. 두 개일 때는 두 번째 워커가 자세 추론만 맡습니다. 워커마다 WebAssembly 스레드를 하나씩 씁니다.

| 묶음 | 먼저 30분 | 이어서 30분 |
| --- | --- | --- |
| 1 | 실행 1 · 워커 1개 | 실행 2 · 워커 2개 |
| 2 | 실행 3 · 워커 2개 | 실행 4 · 워커 1개 |

## 어떤 경우에 지속 기준을 충족할까요?

같은 구성으로 두 번 실행해 **매번 30분 내내 1분마다 16개 조건**을 모두 충족해야 합니다. 한 번이라도 미달한 분이 있으면 통과하지 못합니다. 화면에 결과를 반영한 시각으로 1분씩 나눕니다. 입력을 조금 앞서 읽었더라도 정확히 60초에 표시한 결과는 2분째에 넣습니다. 분이 바뀌어도 재생과 모델 상태를 유지합니다. 같은 묶음에서 첫 1분끼리, 그다음 1분끼리 비교합니다. 120개 구간은 네 번의 실행을 잘라 얻은 관측치입니다.

- **처리 시간과 점수 표시 4개 조건**　영상의 같은 재생 구간에서 관측한 재생 시각 간격의 95백분위수가 자세 채널은 500ms, 나머지 세 채널은 각각 1,500ms 이하여야 합니다. 자세 점수를 표시할 수 있는 갱신 중 85% 이상에서 점수가 보여야 합니다. 새로 계산한 점수는 분당 90개 이상이어야 합니다.
- **관측 기회 12개 조건**　자세를 제외한 세 채널에서 1초 동안 서로 다른 시각을 최소 한 번 또는 두 번 관측할 수 있는 시작 시점의 비율을 구합니다. 재생 시각과 실제 입력 프레임 시각을 따로 계산합니다. 영상 반복, 시각 역행, 분 경계를 넘겨 구간을 채우지 않습니다. 워커 1개 기준값과 상대 비교할 값이 모두 양수여야 하며, 기준보다 5%p를 초과해 낮으면 미달입니다. 반올림 전 분수로 판정합니다.
- **누락 처리**　한쪽에 채널이나 1분 전체가 빠졌다면 해당 분은 양쪽 모두 통과할 수 없습니다. 분모가 없으면 해당 조건을 충족하지 못한 것으로 처리합니다. 무효 실행과 중단은 별도로 기록합니다. 유효한 실행은 결과와 관계없이 모두 남깁니다.
- **추가 기록**　가장 낮은 분과 중앙값, 첫 5분과 마지막 5분을 비교합니다. 분 경계를 포함한 채널별 최장 화면 갱신 간격과 입력부터 화면 반영까지의 시간도 구합니다. 반복 경계와 폐기한 응답은 분별로 기록합니다.

사건 탐지 정확도나 발열·전력은 측정하지 않습니다. 다른 시스템 작업의 영향은 통제할 수 없으며, 다른 장비에서도 같은 결과가 나올지는 별도 시험이 필요합니다. 기본값은 워커 1개입니다.

## 로컬에서 실행하기

Python 3.10 이상, Node.js, npm, Chrome과 curl이 필요합니다. 수정하지 않은 프로젝트의 최상위 폴더에서 시작하세요. 첫 번째 터미널에서는 각 배포처의 조건에 따라 파일을 받아 로컬 서버를 엽니다. 예전 1분 실험용으로 복원한 폴더에는 이 실험 도구가 없습니다.

~~~sh
python3 -m unittest -q test_worker_endurance test_workers
npm install --prefix work/endurance-tools --ignore-scripts playwright-core@1.66.0
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

두 번째 터미널도 프로젝트 최상위 폴더에서 열고 새 실행 이름을 사용하세요. 준비를 포함해 두 시간이 조금 넘게 걸립니다. 측정하는 동안 다른 추론이나 브라우저 시험은 피하세요. 검산에는 Python 표준 라이브러리만 씁니다. 카메라나 개인 영상은 요청하지 않습니다.

~~~sh
export NODE_PATH="$PWD/work/endurance-tools/node_modules"
node research/measure-workers.cjs http://127.0.0.1:8787/ local-30m --endurance
python3 research/verify_endurance.py --run local-30m
~~~

[계획서 JSON](../research/worker-endurance-plan.json) · [판정 기준](../research/worker-plan.json) · [모델·영상 이용 조건](../media/SOURCES.ko.md)
