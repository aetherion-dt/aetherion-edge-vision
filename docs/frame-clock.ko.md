# 브라우저 AI가 읽은 프레임은 영상의 몇 초 지점일까요?

[English](frame-clock.md) · [한국어](frame-clock.ko.md) · [日本語](frame-clock.ja.md)

[프레임 시각 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#frame-time) · [스크롤 위치 비교](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#viewport-test) · [브라우저에서 직접 측정](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ko)

**한 대의 Mac에서 기록한 1,406번의 갱신 중 1,057번(75.2%)은 프레임 시각과 재생 위치가 25ms 이상 달랐습니다.** 카메라와 개인 파일은 측정 대상에서 제외했습니다. 이전에 공개한 [70회 실험](channel-cadence.ko.md)과는 별개입니다.

## 내 기기에서 확인하기

1. [입력 간격 실험](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ko)을 열고 **AI 시작**을 누릅니다. 첫 실행에서는 모델을 내려받습니다.
2. 시각 측정 패널에서 CH 04를 선택합니다. 왼쪽은 같은 입력의 프레임 시각과 플레이어 위치입니다. 오른쪽은 입력을 가져온 뒤 AI 처리를 끝내고 페이지에 결과를 쓰기까지의 경과 시간입니다.
3. 네 영상을 모두 보이게 스크롤해 본 뒤 채널을 바꿉니다. 패널을 접으면 측정값이 지워집니다. 프레임 시각을 읽지 못한 경우에는 대시(—)를 표시합니다. AI 판정의 시간 기준은 기존 재생 위치로 유지했습니다.

[![실제 Chrome의 4번 채널에서 프레임 시각과 입력 후 경과 시간을 나란히 보여 주는 화면](images/frame-clock/live.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=cadence&policy=deadline&clock=1&lang=ko)

프레임 시각은 추론용 캔버스에 복사한 바로 그 `VideoFrame`의 `timestamp`에서 읽습니다. 복사 직후 프레임을 해제합니다. 플레이어 위치는 복사 직전의 `video.currentTime`입니다. 이 두 값은 영상 속 위치입니다. 입력부터 처리 완료까지의 시간이나 모니터 자체의 표시 지연과 더하지 마세요.

[W3C WebCodecs](https://www.w3.org/TR/webcodecs/#videoframe-interface) · [MDN VideoFrame.timestamp](https://developer.mozilla.org/en-US/docs/Web/API/VideoFrame/timestamp) · [MDN VideoFrame.close()](https://developer.mozilla.org/en-US/docs/Web/API/VideoFrame/close)

## 첫 실험에서 달라진 것

Chrome 159.0.8154.59에서 ONNX Runtime Web의 WASM으로 공개 영상 4편을 1배속으로 반복 재생했습니다. 창 크기는 1440×1024입니다. 순서는 화재 후보, 차량, 안전모, 자세입니다. 각 실행은 새 브라우저에서 채널마다 최소 3번의 갱신을 기다린 뒤 60초간 측정했습니다.

[![처리 순서를 바꾼 네 번의 측정에서 채널별 갱신 횟수와 시각 차이를 비교하는 그래프](images/frame-clock/channels.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#frame-time)

| 회차 | 처리 순서 | 화재 | 차량 | 안전모 | 자세 | 새 자세 점수 | 절대 차이 중앙값 | 95백분위수 |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 순환 | 90 | 88 | 88 | 88 | 0 | 73ms | 180.3ms |
| 2 | 간격 자동 조정 | 58 | 59 | 59 | 175 | 157 | 92ms | 185.9ms |
| 3 | 간격 자동 조정 | 58 | 59 | 59 | 173 | 155 | 95.8ms | 198ms |
| 4 | 순환 | 89 | 88 | 87 | 88 | 0 | 60.2ms | 181.9ms |

간격 자동 조정에서 자세 점수가 더 자주 계산된 반면 차량 갱신은 88회에서 59회로 줄었습니다. 횟수는 분석 기회를 나타냅니다. 실제로 놓친 차량이나 낙상 수는 이 실험으로 알 수 없습니다.

- 영상의 두 시각을 대조한 절대 차이는 중앙값 91.1ms, 95백분위수 182.5ms였습니다. 20fps에서 한 프레임은 50ms입니다. 25ms는 차이를 집계하기 위한 기준입니다.
- 입력부터 작업 스레드의 응답 시각까지 중앙값은 173.6ms, 응답부터 페이지 갱신까지는 0.3ms, 입력부터 페이지 갱신까지는 174.0ms였습니다. 단계별 중앙값을 더한 값은 전체 중앙값과 다를 수 있습니다. 실제 디스플레이에 나타나는 시점은 측정하지 않았습니다.
- 영상 반복 경계는 116회였습니다. 늦게 도착한 응답 27건을 버렸습니다. 새 구간에 이전 구간의 결과가 표시된 경우는 0건이었습니다.
- **사후 탐색**으로 같은 구간의 연속 자세 입력 484쌍을 살펴봤습니다. 간격이 550ms를 넘는지 재계산했을 때 재생 위치만 넘은 경우가 4쌍, 프레임 시각만 넘은 경우가 3쌍이었습니다. 이 7쌍의 차이가 실제 경보에 영향을 미치는지 확인하려면 시계열 모델을 다시 실행해야 합니다.

[사전 계획](../research/frame-clock-plan.json) · [입력별 기록](../research/frame-clock-runs.json) · [집계](../outputs/frame-clock.json) · [실행 코드](../research/measure-frame-clock.cjs)

## 후속 실험에서 스크롤 위치만 바꾸기

첫 실험에서 아래쪽 채널의 시각 차이가 더 커 보였습니다. 별도의 실험에서 영상, 채널, 모델, 순환 처리 순서를 유지했습니다. 상단만 표시, 모두 표시, 하단만 표시의 세 조건을 가능한 6가지 순서로 배치했습니다. 화면을 옮긴 뒤 4초를 기다리고 각 조건을 30초씩 측정했습니다. 매번 네 영상 영역이 창 안 또는 밖에 있는지 확인했습니다.

모든 조건에서 측정 패널의 높이를 최소 160픽셀로 유지하고 부드러운 스크롤과 자동 스크롤 위치 보정을 껐습니다. 화면을 옮기는 동안에도 재생을 이어 갔습니다.

[![저장된 실측 결과로 화면 안의 두 채널과 화면 밖의 두 채널을 비교하는 대화형 도식. 실제 영상은 포함하지 않습니다.](images/frame-clock/viewport.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#viewport-test)

| 채널 | 한 줄만 보일 때 화면 안 | 네 채널 모두 표시 | 화면 밖 | 쌍별 차이 중앙값 |
|---|---:|---:|---:|---:|
| 화재 | 24.25ms | 18.6ms | 163.75ms | +141.5ms |
| 차량 | 23.75ms | 22.05ms | 165.7ms | +140.05ms |
| 안전모 | 22.85ms | 21.05ms | 161.85ms | +140.1ms |
| 자세 | 19.9ms | 22.65ms | 160.7ms | +139.8ms |

**측정 3,172건, 같은 채널에서 화면 밖 차이가 더 컸던 경우 24 / 24쌍.** 표의 앞 세 열은 구간마다 절대 차이의 중앙값을 구하고 다시 6회의 중앙값을 취했습니다. 마지막 열은 각 회차에서 화면 밖 값에서 화면 안 값을 먼저 뺀 뒤 그 차이들의 중앙값을 구했습니다. 네 채널이 모두 보이는 조건은 별도로 표시합니다.

한 기기와 한 브라우저에서 반복한 관찰입니다. 화면 안에 영상 영역이 있어도 다른 요소가 영상을 덮을 수 있습니다. 브라우저 내부 원인이나 타 기기의 성능, 탐지 정확도는 여기서 추론할 수 없습니다. 비교할 때 창 크기와 스크롤 위치도 함께 기록하세요.

[후속 계획](../research/viewport-plan.json) · [18구간 기록](../research/viewport-runs.json) · [쌍별 비교 결과](../outputs/viewport-study.json) · [실행 코드](../research/measure-viewport.cjs)

## 재현하기

Python 3.10 이상에서 아래 명령으로 공개한 수치와 웹 도표를 다시 계산할 수 있습니다. 모델과 네트워크가 필요 없습니다. 측정 당시의 커밋을 포함하는 Git 복제본에서는 검증 명령에 `--git-sources`를 붙여 이전 버전의 코드를 대조할 수 있습니다.

~~~sh
python3 research/verify_frame_clock.py
python3 research/verify_viewport.py
python3 -m unittest -q test_frame_clock test_viewport
~~~

새로 측정하려면 [전체 프로필 준비 방법](hardware.ko.md)을 확인하세요. Chrome, Node.js와 `playwright-core`가 필요합니다. 실행하는 동안 탭을 앞에 두고 창을 옮기거나 크기를 바꾸지 마세요. 결과는 `work/` 아래에 저장합니다. 새 측정에는 사용하지 않은 이름을 지정하세요. 공개 코드, [영상 이용 조건](../media/SOURCES.ko.md), [모델 출처와 해시](../browser-models.json)는 각각 확인해야 합니다.

현재 관제 화면은 입력이 끊긴 뒤 도착한 결과를 더 엄격하게 검사합니다. 기존 실험을 재현하려면 아래 두 명령 묶음을 각각 프로젝트 루트에서 시작하세요. [재현 도구](../research/clock_replay.py)는 소스 파일 46개의 해시를 대조하고 [당시 관제 코드](../research/clock-v1/dispatch.js.txt)를 별도 폴더에 복원합니다. 이 폴더에서는 공개 영상 4편만 사용하세요. 개인 영상과 카메라는 현재 데모에서 사용하세요. 이미 복원했다면 첫 줄은 건너뜁니다.

~~~sh
python3 research/clock_replay.py
cd work/clock-v1
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

~~~sh
cd work/clock-v1
node research/measure-frame-clock.cjs http://127.0.0.1:8787/ local-clocks
python3 research/verify_frame_clock.py --run local-clocks
node research/measure-viewport.cjs http://127.0.0.1:8787/ local-view
python3 research/verify_viewport.py --run local-view
~~~

[중단·교체 시험](../research/check-frame-clock.cjs)은 의도적으로 응답을 늦춘 모의 모델, 공개 영상을 넣은 파일 선택기, Chrome 가상 카메라를 사용합니다. 이 결과는 위 실측과 분리했습니다. 실제 카메라 분리나 장시간 절전 복귀는 추가 검증이 필요합니다.
