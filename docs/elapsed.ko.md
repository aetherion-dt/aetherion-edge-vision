[English](elapsed.md)　·　**한국어**　·　[日本語](elapsed.ja.md)

# 프레임 사이의 시간이 달라지면 같은 사람을 계속 추적할 수 있을까요?

[두 시간축 비교하기 · 24 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&study=elapsed&cam=24&pace=early&mask=1&step=3)　·　[17 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&study=elapsed&cam=17&pace=early&mask=1&step=3)　·　[실행 전에 공개한 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/bec963960b6617ed5d156b30465d2abbd18032a0/research/elapsed-plan.json)　·　[JSON](../outputs/elapsed.json)

**평균은 초당 세 번이었습니다.** 24번 카메라에서 두 번을 짧은 간격으로 관측한 뒤, 다음 프레임까지 약 0.67초를 기다렸습니다. 똑같은 검출 상자를 넣고 추적기에 전달하는 시간만 일정 간격에서 기록된 간격으로 바꾸자 정답 여부가 12쌍에서 달라졌습니다. 3쌍을 새로 맞히고 9쌍을 놓쳐, **279쌍 중 정답이 55쌍에서 49쌍**으로 줄었습니다.

두 줄 중 한 곳에서 세 번째 점을 누르고 화면을 확대한 뒤 한 칸 전진해 보세요. 선으로 이은 두 점은 같은 이미지입니다. 한쪽은 매번 333ms, 다른 쪽은 167ms·167ms·667ms씩 진행합니다. 화면의 밀리초 값은 반올림했습니다. 플레이어에는 점수를 매기기 전에 주석 수로 고른 한 구간을 예로 보여줍니다. 숫자는 해당 카메라에서 조건을 충족한 모든 구간의 집계입니다. 이 페이지는 CPU로 미리 계산한 결과를 재생합니다.

<picture>
  <source media="(max-width: 640px)" srcset="images/elapsed/phone.ko.jpg">
  <img src="images/elapsed/clock.ko.jpg" alt="주차장 장면과 두 시간축, 정답 수를 함께 보여주는 Chrome 화면. 모바일에서는 중간 프레임에 띠를 씌운 모습입니다." width="100%">
</picture>

## 같은 입력으로 무엇을 바꿨나요?

ToCaDa 2.0.0에서 앞서 살펴본 연출된 주차장 장면을 다시 썼습니다. 1920 × 1080 영상에서 1초 간격으로 같은 사람을 표시한 두 주석을 한 쌍으로 셌습니다. 양쪽 모두 사람의 키가 120픽셀 이하여야 합니다. 17번은 263구간, 24번은 192구간입니다. 한 사람이 여러 쌍에 등장할 수 있고 시간과 화각도 겹칩니다. 711쌍 모두 같은 촬영에서 나왔습니다. 카메라 간에는 사람을 연결하지 않았습니다.

2초 구간이 시작될 때마다 추적기를 초기화했습니다. 주 비교는 YOLO26s를 사용했고 앞선 1초와 평가 구간의 양끝에는 가림을 넣지 않았습니다. 중간 두 프레임만 검출 전에 회색 띠 여섯 개로 화면의 20%를 가렸습니다. 인위적으로 만든 가림입니다. Ultralytics Tracker(UT) 8.4.244에 똑같은 상자를 두 번 넣어 매번 전달하는 경과 시간만 바꿨습니다. 외모 특징과 카메라 움직임 보정은 쓰지 않았습니다. 이 실험은 추적기의 특정 입력 조건만 다룹니다.

| 카메라 | 전체 쌍 | 일정 간격 | 기록 간격 | 새로 맞힘 | 새로 놓침 | 차이 | 차이(%p) | 한 구간씩 제외 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | 432 | 46 | 35 | 2 | 13 | −11 | −2.5 | −11 … −7 |
| 24 | 279 | 55 | 49 | 3 | 9 | −6 | −2.2 | −6 … −3 |

마지막 열은 평가를 시작한 시각을 기준으로 30초씩 묶고 자료가 있는 묶음을 하나씩 제외했을 때의 차이입니다. 특정 구간을 빼면 차이가 얼마나 달라지는지 보여줍니다. 인위적인 띠를 없애면 두 화면에서 각각 2쌍을 새로 맞히고 2쌍을 놓쳤습니다. 합계가 같아도 맞힌 쌍은 달라질 수 있습니다.

## 공백의 위치와 집계 대상을 바꿔 보세요

24번에서 긴 공백이 처음이면 **57쌍과 60쌍**, 중간이면 **57쌍과 58쌍**으로 차이의 방향이 달라집니다. 공백을 옮기면 관측한 이미지도 바뀝니다. 시간 정보만의 영향을 보려면 한 행 안에서 두 열을 비교하세요. 초당 1·2·3·6회씩 일정하게 관측했을 때는 두 방식의 연결 결과가 전부 일치했습니다.

24번 화면에서 표의 ARC-SORT를 고르세요. 279쌍 중 154쌍은 양끝 중 적어도 한쪽에서 기준을 충족한 검출이 없었습니다. 남은 125쌍 중 UT는 59쌍에서 시작을 보류했고 ARC-SORT는 모두 시작했습니다. 전체에서 ARC-SORT와 기록 간격을 쓴 UT가 맞힌 수는 **88쌍과 49쌍**입니다. 두 방식이 모두 시작한 66쌍으로 좁히면 **47쌍과 49쌍**입니다. 추적 시작 여부로 대상을 거르면 질문 자체가 달라집니다. 이 결과로 전반적인 순위를 매길 수 없습니다.

[![방식별로 나눈 여섯 가지 결과와 ARC-SORT·UT를 비교할 때 달라지는 집계 대상](images/elapsed/methods.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&study=elapsed&cam=24&pace=early&mask=1&step=3&rule=arc)

양끝의 검출은 신뢰도 0.35 이상, 주석과의 겹침 비율(IoU) 0.50 이상이어야 합니다. 추적기에는 0.15부터 전달하며 UT의 새 추적 시작 기준은 0.55입니다. 검출 누락과 시작 보류를 제외하면 연결이 끊겼거나, 다른 주석에 닿았거나, 대응하는 주석이 없는 상자에 닿았거나, 올바르게 연결된 경우입니다. 주석과 짝이 없는 상자는 확인 불가로 둡니다. 다른 주석으로 연결된 수가 0이어도 사람이 바뀌었을 가능성은 남습니다.

같은 시간표에서 YOLO11n을 쓰면 두 UT 방식이 모두 추적을 시작한 쌍은 17번 4쌍, 24번 12쌍뿐입니다. 탐색 결과로만 보세요. 짧은 연결을 살펴본 실험이며 사건 주석, 독립된 다른 현장, 현장 안전 시험은 포함하지 않았습니다. 실제 안전 판정에 사용하지 마세요.

[구간 선정·검출기 설정·기존 방식](bands.ko.md)　·　[6 × 6](../research/elapsed-runs.json)　·　[verify_elapsed.py](../research/verify_elapsed.py)

## 같은 집계 재현하기

CPU로 전체 실험을 두 번 돌렸습니다. 매회 검출기와 구간마다 13개 조건, 총 11,830개 시퀀스를 처리했습니다. 검출기와 화면을 조합한 네 기록이 두 실행에서 바이트 단위로 일치했습니다. 복원한 픽셀과 검출 목록의 SHA-256도 앞선 실험과 같았습니다. 저장소 최상위에서 Python 3.9 이상으로 아래 집계 검사를 실행할 수 있습니다. 영상, 가중치, 추적기 설치는 필요 없습니다.

```sh
python3 research/verify_elapsed.py
python3 -m unittest test_elapsed
```

<details>
<summary><strong>로컬에서 추론부터 다시 실행하기</strong></summary>

고정 버전으로 확인한 환경은 macOS arm64, Python 3.12.11, Node.js 25.4.0, FFmpeg 8.1.1입니다. 다운로드 전에 아래 이용 조건을 읽으세요. 준비 단계에서 모델 묶음과 원본 두 편, 주석을 받습니다. 검증된 파일이 있으면 준비 명령 두 개를 건너뜁니다. work/는 공개하지 말고 실행 이름은 매번 새로 정하세요.

```sh
set -e
umask 077
python3.12 -m venv work/clock-parent
python3.12 -m venv work/clock-peer
. work/clock-parent/bin/activate
peer="$PWD/work/clock-peer/bin/python"
python -m pip install --only-binary=:all: --require-hashes -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt
"$peer" -m pip install --only-binary=:all: --require-hashes -r research/elapsed-macos-arm64.txt
python offline.py prepare --profile pair
python research/campus_source.py --prepare campus-v2
python research/campus_source.py --check campus-v2
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
export TRACKERS_DISABLE_TELEMETRY=1 SUPERVISION_NO_ANALYTICS=1
python research/elapsed_trial.py --peer "$peer" --smoke
for pass in clock-a clock-b; do
  for cam in 17 24; do
    for model in scale vehicle; do
      python research/elapsed_trial.py --peer "$peer" --source campus-v2 --camera "$cam" --model "$model" --run "$pass-$cam-$model"
    done
  done
done
python research/verify_elapsed.py --collect clock-a clock-b clock-audit
cmp work/clock-audit/elapsed-runs.json research/elapsed-runs.json
cmp work/clock-audit/elapsed.json outputs/elapsed.json
```

[Chrome · Playwright Core · QA](../research/check-elapsed.cjs)　·　[Chrome · JPEG](../research/capture-elapsed.cjs)

</details>

## 코드·영상·가중치 이용 조건

UT는 원본 패키지를 수정하지 않고 선택적으로 별도 로컬 프로세스에서 실행합니다. 시각과 익명 상자만 받고, 행 사이의 대응만 돌려줍니다. 브라우저에서는 이 패키지를 불러오지 않습니다. 실행 결과 중 집계와 해시만 공개합니다. 재사용 전에 외부 자료와 도구별 이용 조건을 따로 확인하세요.

- 프로젝트에서 자체 작성한 스크립트 · [Apache-2.0](../LICENSE) · [elapsed_trial.py](../research/elapsed_trial.py) · [elapsed_peer.py](../research/elapsed_peer.py)
- [Malon et al. · Toulouse Campus Surveillance Dataset 2.0.0](https://zenodo.org/records/3697806) · [CC BY 4.0](../media/SOURCES.ko.md#bands-credits) · [SHA-256](../media/bands-assets.json) · 캡처에 포함된 주차장 영상은 잘라내거나 축소했습니다. 일부 화면에는 인위적인 가림과 시간 표시를 덧붙였습니다.
- AGPL-3.0 · [Ultralytics Tracker 8.4.244](https://pypi.org/project/ultralytics/8.4.244/) · [v8.4.244](https://github.com/ultralytics/ultralytics/tree/v8.4.244) · [arXiv 2612.14102v1](https://arxiv.org/abs/2612.14102v1) · [SHA-256](../research/elapsed-macos-arm64.txt)
- AGPL-3.0 · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [SHA-256](../browser-models.json)
- [trackers 2.7.1](https://pypi.org/project/trackers/2.7.1/) · [ARC-SORT 0.1.1](https://pypi.org/project/arcsort/0.1.1/) · [SHA-256](../research/bands-macos-arm64.txt)
