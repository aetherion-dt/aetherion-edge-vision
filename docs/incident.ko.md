# 4채널 관제에서 사건이 감지된 장면 찾기

[English](incident.md)　·　**한국어**　·　[日本語](incident.ja.md)

[**4채널 사건 검토 열기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko)　·　[브라우저에서 관제 시작하기](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&view=monitor)　·　[사례별 수치](../outputs/review-moments.json)

네 영상은 촬영 장소와 시간이 다릅니다. 슬라이더 중앙은 **각 영상에서 고른 사건 시점**입니다. 앞뒤 1초를 움직여 보거나 원본으로 전환해 보세요. 채널을 열면 1프레임(50ms) 또는 0.5초씩 이동할 수 있습니다. 근거 표시는 계산한 시점에만 있습니다. 옆 프레임에서 상자가 사라져도 사건이 끝났다는 뜻은 아닙니다.

[![교량 공사, 주차장 화재, 덤프트럭, 연출한 낙상 영상을 각각의 사건 시점에 맞춘 화면](images/incident/channels.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko)

<sub>Chrome · 사전 계산 사례 · Mikael Maffei / Sounds of Changes · Marius Nilsen · Ds02006 · Alam et al. · [각 영상의 출처·이용 조건·편집 내역](../media/SOURCES.ko.md#incident)</sub>

**채널로 돌아가기**, Esc 또는 브라우저 뒤로 가기를 누르면 이전 시간 위치와 키보드 초점이 유지됩니다. 첫 화면은 가중치를 내려받지 않습니다. 네 장면은 판단 과정을 보여주려고 고른 예시입니다. 새 현장의 정확도는 별도로 평가해야 합니다.

| CH | 시점(초) | 확인할 점 |
| --- | --- | --- |
| [01 · 안전모](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&moment=bridge) | 9.00 → 6.00 | 9초에 01번을 확대한 화면에서 안전모 신호가 나옵니다. 6초에는 두 방식 모두 보류합니다. 번호는 프레임마다 새로 매기며 개인별 정답은 없습니다. |
| [02 · 불꽃](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&moment=windsor) | 4.00 → 7.00 | 4초에는 불꽃과 가장 많이 겹치는 상자가 두 기준을 모두 넘습니다. 7초에는 겹치는 비율은 커지고, 점수는 기준 아래로 내려갑니다. |
| [03 · 덤프트럭](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&moment=tipper) | 5.60 | 겹침 기준을 0.50에서 0.49로 낮춰 보세요. YOLO26n의 겹침 비율은 반올림 전 0.49982473입니다. 검출 상자는 그대로이고 일치 여부만 바뀝니다. |
| [04 · 연출한 낙상](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&moment=backward) | 3.80 → 4.20 | 같은 자세 입력에서 움직임을 함께 본 규칙이 먼저 반응합니다. 0.40초 차이는 이 한 사례에 해당합니다. 자세 분석 간격은 0.20초입니다. |

## 불꽃을 제대로 짚었는데 왜 검출에서 빠졌을까요?

**CH 02**에서 **4.00초**와 **7.00초**를 비교해 보세요. 7초에는 불꽃과 가장 많이 겹친 상자의 점수가 **0.247**로 기준 **0.25**에 못 미칩니다. 한 프레임만 앞으로 가도 저장된 상자가 사라집니다. 수치가 어느 장면에 해당하는지 직접 확인할 수 있습니다.

[![7초 장면에서 점수 0.247, 겹침 비율 0.814](images/incident/fire.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&moment=windsor)

두 상자가 겹친 면적을 두 상자가 차지하는 전체 면적으로 나눈 값이 IoU입니다. 흰 점선은 240 × 135 미리보기 위에 손으로 표시한 불꽃 영역입니다. 점수 0.10 이상인 후보 중 가장 많이 겹친 상자를 보여줍니다. **한 상자가 두 기준을 동시에** 만족해야 일치로 셉니다. 점수는 화재의 심각도나 비상 상황일 확률을 뜻하지 않습니다.

| 시점 | 점수 ≥ 0.25 | IoU ≥ 0.50 | 일치 여부 |
| --- | --- | --- | --- |
| 4.00 s | 0.494 | 0.574 | 일치 |
| 7.00 s | 0.247 | 0.814 | 불일치 |

7초에 다른 두 후보는 점수 기준을 통과했지만 겹침 비율은 각각 0.000, 0.190입니다. 서로 다른 상자의 최고 점수와 최고 겹침 비율을 합치면 잘못된 일치가 됩니다. 따라서 이 프레임에서 관제 화면에 다른 불꽃 후보가 뜰 수 있습니다.

## 같은 영상으로 내 브라우저에서 직접 실행하기

1. **실시간 관제 열기 → AI 시작**을 누르세요. 브라우저가 네 영상을 불러와 관제용 모델을 실행합니다. 초기값은 YOLO11n PPE, Fire, YOLO11n Vehicle, YOLO26n Pose입니다. 위 예시와는 모델과 설정이 다릅니다. 04번 채널의 자세 검출이 곧 낙상 알림을 뜻하지는 않습니다.

2. 공개 영상에서 생긴 이벤트를 선택하고 **이벤트 시점 열기**를 누르세요. 관제는 계속되고 해당 시점이 별도 플레이어에 열립니다. 이곳에서 추론을 다시 실행하지 않습니다. 프레임 시각을 확인할 수 없거나 재생 시계와 어긋나면 근삿값임을 표시하고 상자를 그리지 않습니다.

3. 내 파일과 웹캠에는 이 링크가 생기지 않습니다. 녹화하거나 업로드할 필요가 없습니다. 관제 목록은 탭 메모리에 최근 이벤트 40건까지 유지합니다. 메타데이터만 남기면 캡처와 저장된 상자 좌표를 지웁니다. 중지하면 목록도 지웁니다. 사건 링크로 공유할 수 있는 장면은 미리 준비한 네 사례뿐입니다.

[![선택한 사람을 확대한 화면에서 나타난 안전모 신호](images/incident/closeup.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=inspect&lang=ko&moment=bridge)

[안전모 확대 실험](focus.ko.md) · [낙상 시점 비교](fall-review.ko.md) · [휴대전화 화면](images/incident/phone.ko.jpg)

## 로컬에서 검증하기

공개 데모는 설치 없이 열립니다. 아래는 검증을 재현하는 절차입니다. 가중치의 이용 조건을 먼저 확인하고 프로젝트 루트에서 인터넷에 연결한 상태로 캐시를 준비하세요. 로컬 서버 기본 포트는 8787입니다.

```sh
python3 offline.py prepare --profile all
python3 offline.py serve --profile all
```

프로젝트 루트에서 터미널을 하나 더 열고 Python 3.12, Node, 설치된 Chrome을 사용합니다. 검증 스크립트는 고정된 입력을 대조하고 CPU로 불꽃 두 장면을 다시 계산합니다. 브라우저 검사는 같은 공개 영상을 두 경로로 불러오고 외부 요청과 쓰기 요청을 차단합니다.

```sh
python3.12 -m venv work/incident-tests
. work/incident-tests/bin/activate
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
python research/review_moments.py
python -m unittest test_review_moments
npm install --prefix work/incident-tests --ignore-scripts --no-save playwright-core@1.66.0
NODE_PATH="$PWD/work/incident-tests/node_modules" node research/check-incident.cjs
NODE_PATH="$PWD/work/incident-tests/node_modules" node research/capture-incident.cjs incident-screens
```

[Apache-2.0](../LICENSE) · [각 영상의 출처·이용 조건·편집 내역](../media/SOURCES.ko.md#incident) · [별도 모델 출처와 해시](../browser-models.json) · [프레임 확인 코드](../research/review_moments.py) · [Chrome](../research/check-incident.cjs)

**연구 공개판입니다. 실제 안전 판정에 사용하지 마세요.** 코드 라이선스는 영상과 외부 가중치에 적용되지 않습니다.
