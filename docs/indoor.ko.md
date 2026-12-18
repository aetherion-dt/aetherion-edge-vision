[English](indoor.md) · [**한국어**](indoor.ko.md) · [日本語](indoor.ja.md)

# 불꽃은 보이는데 센서 기록이 끊겼습니다

[영상에서 직접 확인하기](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&take=R22&frame=275) · [드라이아이스로 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&take=R15&models=1) · [날짜별 결과 비교](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&sensors=0&mat=R32&ctrl=R27#inCompare)

**[30쌍이 모두 동점인데 평균이 오른 이유](indoor-windows.ko.md)** · [직접 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&rank=C&precision=cut#iwChart)

> 연구와 교육을 위한 공개판입니다. 실제 안전 판정이나 긴급 경보에 사용하지 마세요.

영상 11초 지점에는 불꽃이 여전히 보입니다. 그런데 오른쪽 그래프 여섯 개가 동시에 끊어집니다. **‘—’는 센서 기록이 부족한 구간입니다.** 영상 점수는 그대로 보여 주고, 영상과 센서를 함께 비교할 때만 이 5초 구간을 제외했습니다.

![브라우저에서 두 모델이 같은 불꽃을 표시한 화면과 센서 기록이 비어 있는 구간](images/indoor/replay.ko.jpg)

## 내 기기에서 두 모델 실행하기

1. 무음 영상 여섯 편 중 하나를 고릅니다. 눈금이 있는 세 시점으로 바로 이동하거나, 원하는 장면에서 멈춰도 됩니다. CPU 그래프는 원본에서 5초마다 한 장씩 분석한 결과입니다. 재생 중에는 세 표본 중 현재 위치와 가장 가까운 값을 보여 줍니다. 재생만으로는 AI 모델을 실행하지 않습니다.
2. **AI 비교**를 누릅니다. 브라우저가 선택한 ONNX 모델과 추론 엔진을 내려받습니다. 두 모델에 멈춘 프레임 전체(1280 × 720)와 같은 프레임에서 자른 영역(640 × 360)을 차례로 넣습니다. **1×와 2×**를 바꾸면 영상, 점수, 감지 상자가 함께 전환됩니다. 확대할 범위는 영상마다 미리 지정했습니다. 확대하면 주변 정보가 빠집니다. 원래 없던 세부 정보를 복원하는 기능은 없습니다.
3. **설정**에서 분석 대상과 모델 조합, 추론 엔진을 바꿔 보세요. 실선은 A, 점선은 B입니다. 선택한 종류에서 모델별 최고 점수가 0.25 이상일 때만 상자를 그립니다. 다른 프레임으로 옮기면 이전 결과가 사라집니다. [내 동영상이나 웹캠](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=local&task=smoke&lang=ko)으로도 실험할 수 있습니다.

<img src="images/indoor/phone.ko.jpg" width="330" alt="드라이아이스 영상에서 D-Fire와 Lookout을 실행한 휴대폰 크기의 Chrome 화면">

**흰 안개를 연기로 볼까요?** 이 영상은 드라이아이스 대조 실험입니다. 위 Chrome 화면에서는 2배로 확대하자 D-Fire와 Lookout 모두 연기 점수가 표시 기준을 넘었습니다. 전체 화면에서는 어땠는지 확인해 보세요. 모델 점수로 물질의 종류나 화재 발생 확률을 알 수는 없습니다. 발췌 영상을 다시 분석해도 원본으로 계산한 CPU 그래프는 바뀌지 않습니다.

| 장면 | 살펴볼 점 |
| --- | --- |
| [R22 · 폴리우레탄](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&take=R22&frame=275) | 센서 기록이 비어 있는 동안에도 불꽃이 보입니다. |
| [R03 · 면 로프](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&take=R03) | 작은 불꽃을 확대하면 그 주변의 어떤 정보가 사라질까요? |
| [R15 · 드라이아이스](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&take=R15&models=1&zoom=2) | 연기 점수가 한 번 오른 뒤에도 계속 높게 유지될까요? |
| [R28 · 가습기](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&take=R28) | 연소 실험 없이 가습기에서 물안개가 나오는 대조 장면입니다. |
| [R23 · 목재](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&take=R23) | 화면이 뿌옇다는 사실만으로는 발화 시점을 알 수 없습니다. |
| [R33 · 시야 가림](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&take=R33) | 화면 변화가 거의 없습니다. 적외선 기록은 어떻게 달라지는지 보세요. |

## 두 번 연속 신호가 있어야 한다면?

[실험 33회 전체 보기](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&record=R22&slot=51#inExplore)에서 모델과 점수 기준, 필요한 관측 횟수를 바꿀 수 있습니다. 영상만 보는 집계에서는 5초 구간마다 불꽃이나 연기 중 하나라도 기준에 도달하면 표시합니다. Lookout은 연기만 봅니다. 여러 번 표시해도 한 실험은 한 건으로 셉니다.

![연소 실험 24회와 대조 실험 9회의 신호, R22 센서 공백 속에서도 남아 있는 카메라 점수](images/indoor/gap.ko.jpg)

| 표시 기준 0.25 | 연소 실험 24회 중 표시한 횟수, 한 번 → 두 번 연속 | 대조 실험 9회 중 표시한 횟수, 한 번 → 두 번 연속 |
| --- | ---: | ---: |
| Flame 640과 Fire + smoke 320 | 21 → 20 | 0 → 0 |
| D-Fire YOLOv8n | 23 → 22 | 2 → 0 |
| Fire Viewer YOLO26s 640 | 22 → 21 | 1 → 0 |
| Fire Viewer YOLO26s 928 | 22 → 21 | 1 → 0 |
| Lookout YOLO11n | 7 → 5 | 1 → 1 |

YOLO26s에 928픽셀로 입력했을 때 두 번 연속 확인하면 드라이아이스 실험 R15의 표시가 사라집니다. 동시에 연소 실험 한 건도 표시 대상에서 빠집니다. **실험 일지에는 무엇을 실험했는지만 기록돼 있습니다. 어느 프레임에 불꽃이나 연기가 보이는지는 알 수 없습니다.** 이 표로 사건 정밀도, 재현율, 탐지 지연을 평가할 수 없습니다. 연속한 두 신호가 서로 다른 위치나 종류에서 나올 수도 있습니다.

## 다른 날의 실험에도 센서가 도움이 될까요?

닷새 중 하루치 기록을 전부 평가용으로 남기고 나머지 나흘로 학습했습니다. 평가 날짜를 바꿔 가며 다섯 번 반복했습니다. 연소 실험과 대조 실험을 모두 한 날은 이틀입니다. 같은 날 두 종류의 실험을 하나씩 짝지어 연소 실험의 점수가 높았던 쌍을 셌습니다. 동점은 없었습니다.

| 입력 | 8월 4일 · 1 × 4 | 8월 10일 · 6 × 5 | 두 날짜의 AUC 평균 |
| --- | ---: | ---: | ---: |
| 영상만 | 4 / 4 | 26 / 30 | 93.3% |
| 센서 여섯 채널만 | 4 / 4 | 30 / 30 | 100.0% |
| 영상과 센서 여섯 채널 | 4 / 4 | 30 / 30 | 100.0% |
| 녹화 길이만 | 4 / 4 | 28 / 30 | 96.7% |

사전에 정한 비교에서 영상에 센서를 더했을 때의 차이는 **8월 4일 0, 8월 10일 4/30**이었습니다. 두 날짜에 같은 비중을 두면 **평균 +6.7%p**입니다. 센서만 써도 같은 쌍을 구분했습니다. 학습 자료는 그대로 두고 빈 방 대조 실험만 채점에서 빼면 차이는 +8.3%p입니다. 34쌍에 같은 실험이 여러 번 들어가므로 각 비교가 서로 독립적이지 않습니다.

**8월 10일에는 녹화 길이만 써도 30쌍 중 28쌍에서 연소 실험 점수가 높았습니다.** 실험 일정과 조명, 같은 공간에서 촬영한 점 등이 결과에 영향을 줄 수 있습니다. 영상과 센서를 함께 썼을 때 모든 쌍에서 순서가 맞았지만 기준을 0으로 고정하면 연소 실험 R23과 R32는 기준에 미달했습니다. 다른 현장에서도 효과가 있을지는 추가 검증이 필요합니다.

[영상만 선택한 화면](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&sensors=0&mat=R32&ctrl=R27#inCompare)에서 순서가 뒤집힌 네 칸은 모두 시야가 가려진 R32와 R33에 있습니다. **영상과 센서**로 바꾼 다음 한 칸을 누르면 두 실험의 기록으로 이동할 수 있습니다. 브라우저가 공개된 평가 점수 132개를 다시 계산해 일치 여부를 확인한 뒤 표를 표시합니다. 개별 센서 선택은 추가 탐색용입니다.

![영상만 사용했을 때 대조 실험의 점수가 더 높았던 네 칸과 녹화 길이 대조 결과](images/indoor/pairs.ko.jpg)

## 검증 방법과 해석 범위

- **자료와 시간 구간**　[MmodalFire 1판](https://doi.org/10.6084/m9.figshare.28804448.v1)의 장시간 영상 파일 28개를 조사했습니다. 실험 일지와 센서 기록을 맞춰 33회로 묶었습니다. [데이터 논문](https://doi.org/10.1038/s41597-026-06810-6)에서 편집한 영상 단위와 다릅니다. 5초 구간 4,584개 중 4,565개에 센서 기록이 충분했습니다. R22에서 연속으로 비어 있던 19구간을 추정값으로 채우지 않았습니다.
- **시계 확인**　키프레임에 찍힌 날짜와 시각을 읽어 구간 시작 후 2초를 우선하고 다음으로 1초, 3초 순서로 골랐습니다. 기준보다 1초 이른 프레임이 2,282장, 일치한 프레임이 2,295장, 1초 늦은 프레임이 7장입니다. 실제 장비 시계가 동기화됐는지는 확인할 수 없습니다. CPU 분석 전에 시계와 실험실 표기를 가렸습니다. 실험 범위 밖에 있는 손상된 영상 뒷부분은 사전에 제외했습니다. [시점을 앞뒤로 30초씩 옮긴 결과](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko#inTiming)는 상관관계를 살펴보는 용도입니다. 이 값으로 경보 지연을 알 수 없습니다.
- **관측값**　5초 동안 매초 40행 이상의 기록이 있어야 합니다. 센서 여섯 채널 각각에서 5초간 값의 중앙값을 구했습니다. 가운데 값이 두 개면 작은 쪽을 씁니다. 단위는 기기 출력값 그대로입니다. 영상은 YOLO26s 928의 불꽃과 연기 점수별 95백분위수를, 센서는 채널별 95백분위수와 5백분위수 차이를 사용했습니다. 실험 한 회를 요약하는 과정에서 시간 순서는 사라집니다.
- **학습과 채점**　학습 자료로만 평균과 표준편차를 구했습니다. 두 집단에 같은 가중치를 두고 규제 강도 0.25로 릿지 회귀를 학습했습니다. 녹화 길이는 별도 모델에서만 사용했습니다. 날짜별 AUC에서 동점은 절반으로 세고 날짜별 결과를 같은 비중으로 평균합니다. 별도 기준값 검사에서는 점수가 0 이상일 때 표시합니다.
- **반복 실행**　같은 기기에서 원본 압축을 두 번 따로 풀어 각 27,504회씩 CPU로 추론했습니다. 구간별 수치와 입력·출력 전체의 해시가 일치했습니다. 앞선 시도는 1,068회 후 프레임 선택 과정에서 중단됐습니다. 부분 점수는 쓰지 않았습니다. 선택 코드를 고친 뒤 원본 시각을 모두 다시 확인했습니다. 예시 영상은 채점 후 골랐습니다.

[추론 전 공개한 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/3ecab2eb480c64bab5e94fd6a3e41fce27120ac5/research/indoor-plan.json) · [원본 목록](../research/indoor-sources.json) · [관측 시각](../research/indoor-grid.json) · [실행 기록](../research/indoor-runs.json) · [구간별 수치](../outputs/indoor-traces.json) · [전체 결과](../outputs/indoor-study.json)

## 직접 재현하기

저장소 최상위 폴더에서 아래 명령을 실행하면 영상과 가중치 없이도 공개된 점수를 검증할 수 있습니다. Python 3.12를 사용합니다.

```sh
python3.12 -m venv work/indoor/env
py=work/indoor/env/bin/python
"$py" -m pip install numpy==2.2.6
"$py" -W error research/indoor_score.py
"$py" -m unittest test_indoor_clock test_indoor_score test_indoor_release
```

모든 관측값을 다시 수집하려면 압축을 풀 때마다 새 폴더를 사용하세요. 기준 환경은 Apple 실리콘, Python 3.12.11, bsdtar, libx264를 지원하는 FFmpeg와 ffprobe 8.1.1입니다. [원본 배포 페이지](https://springernature.figshare.com/articles/dataset/MmodalFire_A_Multimodal_Dataset_Comprising_Video_and_Physical_Sensing_Data_for_Detecting_Indoor_Fires/28804448/1)에서 `MmodalFire.rar`를 받아 `work/indoor/`에 둡니다. 모델별 조건을 읽고 [모델 준비 절차](plume.ko.md)에서 `onnx`, `checkpoint`와 입력 크기별 변환 두 건을 진행하세요. FIRESENSE 압축 파일은 필요 없습니다. 시스템과 패키지 버전에 따라 결과가 달라질 수 있습니다. 점수 검증기는 구간별 수치에 기록된 기준 환경을 확인합니다.

```sh
"$py" -m pip install opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
for pass in a b
do
  "$py" research/indoor_clock.py --cache "work/indoor/cache-$pass" \
    --extract work/indoor/MmodalFire.rar
  "$py" research/indoor_collect.py --cache "work/indoor/cache-$pass" \
    --output "work/indoor/pass-$pass.json"
done
cmp work/indoor/pass-a.json work/indoor/pass-b.json
"$py" research/indoor_score.py --input work/indoor/pass-a.json work/indoor/pass-b.json
"$py" research/indoor_media.py --cache work/indoor/cache-a
```

웹 검사는 로컬 `plume` 프로필, 시스템에 설치한 Chrome과 `playwright-core`를 사용합니다. 검사 스크립트는 재생과 모델 실행을 확인하고 시험 브라우저에서 손상된 응답도 재현합니다. 캡처 스크립트는 세 언어의 실제 화면을 저장합니다.

```sh
python3 offline.py prepare --profile plume
python3 offline.py serve --profile plume --port 8787
```

다른 터미널에서 저장소 최상위 폴더로 이동한 뒤 아래 명령을 실행합니다.

```sh
INFER=1 node research/check-indoor.cjs http://127.0.0.1:8787/
node research/capture-indoor.cjs http://127.0.0.1:8787/
```

## 출처와 이용 조건

Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang, Gang Wang. [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1), Figshare, 2026-03-28. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

화면 가장자리의 글자를 잘라 내고 크기를 줄여 초당 25프레임의 무음 영상 6편과 미리보기를 만들었습니다. 각각 301프레임입니다. 모든 프레임을 원본 표시 시각과 대조했습니다. 재인코딩 전후 상대 시각 차이는 최대 4ms입니다. 그래프, 수치, 화면 캡처도 같은 원본에서 파생했습니다. [편집 내역과 원본 시각](../outputs/indoor-media.json) · [저작자 표시](../media/SOURCES.ko.md).

[코드](../LICENSE)는 Apache-2.0으로 공개합니다. 가중치의 조건은 별도입니다. [모델별 기록](../research/plume-plan.json)에는 기존 모델 두 개가 MIT, D-Fire와 Lookout, Fire Viewer가 AGPL-3.0으로 표시돼 있습니다. 재사용 전에 기반 모델과 도구의 조건도 확인하세요. 가중치와 원본 전체 영상은 배포하지 않습니다.
