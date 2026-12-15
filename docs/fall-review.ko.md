# 낙상 경보가 시작되는 시점과 끝나는 시점을 나눠 보면

[English](fall-review.md) · [한국어](fall-review.ko.md) · [日本語](fall-review.ja.md)

[3.80초에서 비교하기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76) · [원본 126편 분석](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&method=trend&iou=0.3&tail=plus800#analysis) · [재현성 검증](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko#repro) · [4채널 실시간 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=ko)

**같은 낙상 34건을 찾아도 사용자가 받는 경보는 달랐습니다.** 일상 동작 65편 중 순간 자세 방식은 18편, 시계열 방식은 28편에서 경보를 냈습니다. 경보를 오래 유지하면 주석과 더 많이 겹칠 수 있지만, 첫 감지가 빨라지지는 않습니다. 현장에 적용하기 전에 어떤 경보가 얼마나 오래 이어지는지도 확인해야 합니다.

## 먼저 한 장면을 살펴보세요

[![한국어 데모에서 같은 76번 프레임을 보고 순간 자세는 일상 동작, 시계열은 낙상 경보로 판정한 화면](images/fall-review/player.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76)

1. 두 카드의 첫 경보 시각을 눌러 3.80초와 4.20초를 오가세요. [뒤로 넘어지는 사례](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76)의 시계열 판정은 0.40초 먼저 바뀝니다. 이 차이는 이 영상에서 관찰한 값입니다.
2. 표본을 **2.5 Hz · A**로 바꾸면 0초부터, **B**로 바꾸면 0.20초부터 0.40초 간격으로 자세를 봅니다. 첫 표본 전에는 미래 값을 당겨 쓰지 않습니다. 영상 자체는 초당 20프레임입니다. 포즈 시각에는 마지막으로 관측한 시점을 표시합니다.
3. **화면 하단 35% 관절 가림**을 켜세요. 이미 추출한 관절 중 화면 아래쪽에 있는 점을 빼는 실험입니다. 실제 장애물 뒤에서 검출기를 다시 실행하는 실험과 구분합니다. 회색 사선은 입력 부족, 보라색 사선은 점수 차이가 작아 판정을 보류한 구간입니다.
4. 색 띠는 각 시점의 판정입니다. 아래의 가는 선은 0.30초 이하의 간격을 한 번 합친 경보입니다. 파란색은 작성자가 공개한 낙상 구간입니다. [앉았다가 넘어지는 영상](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=seated)은 구간 경계가 없어 채점에서 제외합니다. 일상 장면에는 낙상 주석이 없습니다.

**재생과 실제 추론을 구분합니다.** 공개 예시 6편은 기존 무음 배포본을 다시 분석한 결과입니다. [스켈레톤만 보기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76&mode=pose)로 직접 열면 MP4를 요청하지 않습니다. 얼굴 관절을 제외한 도식, 시각, 판정만 읽습니다. 모드를 바꾸기 전에 이미 읽은 영상이 브라우저 캐시에 남을 수 있습니다. [모바일 화면](images/fall-review/mobile.ko.jpg) · [출처와 변경 내역](../media/SOURCES.ko.md#fall-review-examples)

[관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=ko)에서 **AI 시작**을 누르면 브라우저가 실제로 추론합니다. 공개 영상에서 앞으로 넘어짐, 뒤로 넘어짐, 앉았다가 넘어짐 중 한 장면에 낙상 후보가 생기면 해당 이벤트와 **이 시점의 두 방식 비교**를 차례로 선택하세요. 비교 창은 경보 전후 최대 5초를 재생합니다. 영상 끝에서는 멈춥니다. 보라색 표시는 관제 시각입니다. **관제 경보**를 누르면 그 프레임으로 돌아갑니다. 두 카드의 판정은 별도 실험의 사전 계산값입니다. 채널은 계속 실행됩니다. 비교 창에서 뒤로 가거나 **관제로 복귀**를 눌러 원래 필터로 돌아갈 수 있습니다. 개인 파일, 웹캠, 합성 장면에는 이 비교를 붙이지 않습니다.

## 원본 126편에서 확인한 결과

학습에는 [CAUCAFall v5](https://data.mendeley.com/datasets/7w7fccy7ky/5) 100편을 썼습니다. 평가는 이전에 살펴본 [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) 참가자 2~4의 영상을 [v2.1 구간 주석](https://zenodo.org/records/13354453)과 대조했습니다. 낙상 경계가 불확실한 2편은 제외했습니다. 기존 원본의 포즈를 쓴 **사후 분석**입니다. 재생용 6편을 더해 표본 수를 늘리지 않았습니다. 독립 현장 성능을 추정하기에는 참가자 수가 적습니다.

| 기본 조건에서 비교한 항목 | 순간 자세 | 시계열 |
|---|---:|---:|
| 낙상 61건과 일치한 경보 | 34 | 34 |
| 일치하지 않은 경보 전체 | 85 | 105 |
| 이벤트 정밀도 / 재현율 | 28.6% / 55.7% | 24.5% / 55.7% |
| 일치한 경보의 지연 중앙값 | 0.65초 | 0.60초 |
| 전체 표본의 판정 보류 | 1,124 / 5,411 | 1,470 / 5,411 |
| 경보가 울린 일상 영상 | 18 / 65 | 28 / 65 |
| 일상 영상의 경보 수 / 누적 시간 | 33건 / 71.8초 | 55건 / 95.8초 |

기본 조건은 5 Hz, 추가 가림 없음, 시간 교집합을 합집합으로 나눈 tIoU가 0.3 이상입니다. 영상마다 가장 많이 겹친 경보 하나만 일치로 셉니다. 나머지 단편과 중복도 오경보에 포함합니다. 두 방식은 같은 시점의 포즈를 받습니다. 시계열 방식은 직전 최대 1.5초의 변화도 사용합니다. 일상 영상 16편에서 둘 다 경보를 냈고, 순간 자세만 2편, 시계열만 12편, 둘 다 조용한 영상은 35편이었습니다.

**첫 경보와 일치한 경보의 시각이 다를 수 있습니다.** 주석 시작보다 먼저 첫 경보가 난 영상은 각각 9편과 11편이었습니다. 주석 시작부터 1초 미만이면서 주석 종료 전인 구간에서 첫 경보가 난 영상은 29편과 30편입니다. 두 방식이 함께 찾은 34건 중 순간 자세가 먼저인 경우는 10건, 시계열이 먼저인 경우는 5건, 동시인 경우는 19건입니다. 사건별 시작 시각 차이의 중앙값은 0초입니다. 이 연구의 영상 시각은 0.20초 간격의 추정값입니다. 브라우저 처리 속도는 [따로 측정합니다](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko).

**함께 놓친 27건** 중 시계열 기준 17건은 모든 경보가 주석 길이의 30%보다 짧았습니다. 위치를 정확히 맞춰도 최소 겹침에 도달할 수 없습니다. 7건은 경보가 없었고 3건은 그 밖의 불일치였습니다. 순간 자세의 같은 분류는 17건, 6건, 4건입니다.

| 표본 조건 | 순간 자세 일치 | 시계열 일치 | 둘 다 일치 | 시계열 판정 보류율 |
|---|---:|---:|---:|---:|
| 5 Hz | 34 | 34 | 34 | 27.2% |
| 2.5 Hz A | 31 | 32 | 30 | 27.1% |
| 2.5 Hz B | 32 | 32 | 32 | 26.9% |
| 하단 가림, 5 Hz | 4 | 4 | 3 | 33.7% |
| 하단 가림, 2.5 Hz A | 4 | 4 | 2 | 33.5% |
| 하단 가림, 2.5 Hz B | 3 | 4 | 3 | 33.9% |

## 경보를 더 오래 유지하면

[![경보 종료를 0.8초 늦추면 일치한 낙상은 34건에서 45건으로, 일상 경보 시간은 95.8초에서 129.0초로 바뀌는 실제 화면](images/fall-review/analysis.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&method=trend&iou=0.3&tail=plus800#analysis)

기존 결과와 미탐 분류는 이미 알고 있었습니다. [종료 규칙 5개](../research/paired-alert-plan.json)는 이 비교를 계산하기 전에 정했습니다. 기본 병합 후 종료만 0.20초, 0.40초, 0.80초씩 연장하거나, 0.40초 이내에 첫 보류가 나오면 거기서 멈춥니다. 영상 끝에서 자르고 맞닿거나 겹친 구간을 합칩니다. 0.30초 간격 병합을 다시 적용하지 않습니다.

시계열 방식에서 0.80초 연장하니 주석과 일치한 낙상은 **34건에서 45건**으로 늘었습니다. 일상 영상은 같은 28편에서 경보가 울렸습니다. 여러 경보가 합쳐져 횟수는 55건에서 40건으로 줄었지만 누적 시간은 95.8초에서 129.0초로 늘었습니다. 전체 영상에서 판정 보류와 겹친 경보 시간도 54.0초 늘었습니다. 첫 경보 시각은 그대로였습니다. 기본값은 변경하지 않았습니다.

## 같은 파일에서 판정이 달라진 이유

재생용 6편에서 201프레임을 따로 뽑아 같은 컴퓨터의 두 Python 환경에서 비교했습니다. 5 Hz와 절반 표본 두 종류, 가림 유무, 두 판정 방식을 합치면 시점별 비교 1,608개와 경보 시간축 72개입니다. 값은 **두 환경이 서로 달랐던 횟수**입니다.

| 전처리 | 디코딩 후 픽셀 | 축소 후 픽셀 | 시점별 판정 | 경보 시간축 |
|---|---:|---:|---:|---:|
| 각 환경 기본값 | 201 | 201 | 27 | 4 |
| 디코딩 통일 | 0 | 201 | 4 | 1 |
| 디코딩과 축소 통일 | 0 | 0 | 0 | 0 |

20 fps 영상의 프레임 시각을 확인했습니다. 색 변환 행렬이 명시되지 않아 FFmpeg 8.1.1에서 전체 범위 BT.601을 사용하고 OpenCV의 `INTER_LINEAR_EXACT`로 640×360까지 줄였습니다. 이 사후 검사는 한 장비의 두 환경에 한정합니다. 다른 기기나 브라우저의 정확도를 보장하지 않습니다.

## 검산과 재현

**공개 파일만 확인하기.** 저장소 루트에서 Python 3.12와 NumPy로 실행합니다. 포즈 캐시, 가중치, 영상 디코딩 없이 10개 테스트로 시간축, 파일 해시와 집계 관계를 검사합니다. 패키지 설치 이후에는 네트워크가 필요 없습니다. 서버를 띄운 뒤 [로컬 화면](http://127.0.0.1:8787/fall-review.html?lang=ko)을 엽니다.

~~~sh
python3.12 -m venv work/verify-alerts
. work/verify-alerts/bin/activate
python -m pip install numpy==2.2.6
python -m unittest test_alert_review
python quickstart.py --no-open --port 8787
~~~

**원본부터 다시 계산하기.** 새 터미널에서 [기존 연구의 재현 절차](pose-actions.ko.md)에 따라 `work/pose-env`를 준비하고 활성화하세요. 학습용 포즈와 평가용 포즈, 원본 주석, 검증된 `work/ab/multi.onnx`가 필요합니다. FFmpeg와 ffprobe를 준비합니다. 출력은 매번 새로운 경로에 저장합니다. 원본 캐시 지문이 다르면 계산을 중단합니다. 그 경우 기존 연구의 `--reproduction`으로 입력 차이를 먼저 기록하세요. 재생용 JSON에는 환경 버전도 들어갑니다.

~~~sh
python research/paired_alerts.py work/paired-check.json
cmp work/paired-check.json outputs/paired-alerts.json
python3.12 -m venv work/render-env
work/render-env/bin/python -m pip install numpy==2.5.5 opencv-python==5.1.0.95 onnxruntime==1.32.0
work/render-env/bin/python research/alert_playback.py work/replay-check --fetch
cmp work/replay-check/alert-playback.json outputs/alert-playback.json
work/render-env/bin/python research/playback_inputs.py work/pose-env/bin/python work/input-check.json
cmp work/input-check.json outputs/playback-inputs.json
~~~

**실제 화면 확인하기.** Chrome과 Node.js의 `playwright-core`를 사용합니다. 처음 두 명령은 8787의 로컬 서버를 사용합니다. 마지막 명령은 검증된 모델을 로컬에서 불러와 실제 브라우저 추론으로 4채널 복귀를 검사합니다. [오프라인 실행 안내](../offline.py)에 따라 별도 터미널에서 `python offline.py prepare --profile all`로 준비하고 `python offline.py serve --profile all --port 8788`을 실행합니다. 모의 카메라 장치와 공개 영상을 사용합니다.

~~~sh
node research/check-fall-review.cjs http://127.0.0.1:8787/
node research/capture-fall-review.cjs http://127.0.0.1:8787/ work/replay-screens
node research/check-fall-monitor.cjs http://127.0.0.1:8788/
~~~

[시점별 판정](../outputs/alert-playback.json)에서 F는 낙상, D는 일상, X는 입력 부족, U는 점수 차이 부족입니다. [종료 규칙 집계](../outputs/paired-alerts.json)는 6조건 × 기준 3개 × 판정 2개 × 종료 규칙 5개입니다. [입력 검증](../outputs/playback-inputs.json) · [기본 경보와 보류](../outputs/alert-study.json) · [검증 절차](../research/validation-protocol.ko.md) · [데이터 목록](../research/data-manifest.ko.md)

**출처와 이용 조건.** [프로젝트 코드](../LICENSE)는 Apache-2.0입니다. Eraso 외의 CAUCAFall과 Alam 외의 GMDCSA-24에는 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)을 적용합니다. [영상과 캡처 출처](../media/SOURCES.ko.md#fall-review-examples)를 유지하세요. [YOLO26n Pose ONNX](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) 가중치는 별도 AGPL-3.0으로 제공되며 저장소에 포함하지 않습니다. 이 데모는 연구와 교육용입니다.
