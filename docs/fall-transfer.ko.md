[English](fall-transfer.md) · [**한국어**](fall-transfer.ko.md) · [日本語](fall-transfer.ja.md)

# 시계열 판정으로 오탐이 줄었을 때 놓친 낙상은 몇 편일까요?

[판정 변화 보기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko) · [낙상만 보기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&activity=Fall) · [사전 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f85bf6bf8e7579071ff2afc9f9a30f36cbad9f10/research/hare-plan.json) · [집계 자료](../outputs/hare-results.json)

> 연구용입니다. 실제 안전 판정에 사용하지 마세요. 화면은 사전 계산한 집계만 읽고 사람 영상은 불러오지 않습니다.

**일상 동작 69편 중 오탐은 40편에서 11편으로 줄었습니다. 연출한 낙상 18편 중 검출한 수도 13편에서 5편으로 줄었습니다.** 시계열은 낙상 10편을 놓쳤고 3편은 판정을 보류했습니다. 전체 87편에서 보류는 1편에서 6편으로 늘었습니다. 이번 소규모 외부 평가에서 오탐만 보면 낙상 누락이 늘었다는 사실을 놓치게 됩니다.

<picture>
  <source media="(max-width: 640px)" srcset="images/fall-transfer/phone.ko.jpg">
  <img src="images/fall-transfer/paths.ko.jpg" alt="일상 동작 69편에서 순간 자세와 시계열의 판정 변화를 연결선과 3행 3열 표로 나타낸 화면" width="100%">
</picture>

사전에 정한 기본 비교는 YOLO11n-pose로 가림 없이 초당 5번 자세를 추정하는 조건입니다. 여섯 명의 낙상 연출 18편과 일상 동작 69편을 사용했습니다. 첫 두 행이 주 비교이고, 마지막은 전체 영상이 필요한 참고 방식입니다.

| 판정 방식 | 낙상 검출 / 18 | 일상 오탐 / 69 | 보류된 낙상 + 일상 | 정밀도 | 재현율 | 보류율 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 순간 자세 | 13 | 40 | 0 + 1 | 24.5% | 72.2% | 1.1% |
| 시계열 | 5 | 11 | 3 + 3 | 31.3% | 27.8% | 6.9% |
| 전체 궤적 | 7 | 13 | 0 + 3 | 35.0% | 38.9% | 3.4% |

## 일상 동작 판정이 어떻게 달라졌을까요?

각 칸은 영상 편수입니다. 가로로 읽으면 순간 자세에서 같은 판정을 받은 영상들이 시계열에서 어떻게 나뉘는지 알 수 있습니다. 이어지는 표는 방식별로 후보가 된 영상 수입니다.

| 순간 자세 ↓ / 시계열 → | 후보 | 후보 없음 | 판정 보류 |
| --- | ---: | ---: | ---: |
| 후보 | 6 | 33 | 1 |
| 후보 없음 | 5 | 22 | 1 |
| 판정 보류 | 0 | 0 | 1 |

순간 자세가 낙상으로 잘못 본 일상 동작 40편 중 시계열에서도 후보로 남은 영상은 6편입니다. 33편은 후보에서 빠졌고 1편은 보류됐습니다. 다른 일상 동작 5편에는 새로 후보 표시가 붙었습니다. 순간 자세가 검출한 낙상 13편 중 두 방식이 모두 검출한 것은 3편입니다. 시계열은 8편을 놓치고 2편을 보류한 대신, 순간 자세가 놓친 낙상 2편을 찾았습니다.

| 동작 | 영상 수 | 순간 자세 | 시계열 | 전체 궤적 |
| --- | ---: | ---: | ---: | ---: |
| [몸 낮추기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&activity=NGD) | 18 | 13 | 0 | 5 |
| [일어나기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&activity=NGU) | 18 | 16 | 2 | 2 |
| [앉기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&activity=SIT) | 15 | 2 | 3 | 0 |
| [걷기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&activity=WALK) | 18 | 9 | 6 | 6 |

## 누가 표본에 포함되는지에 따라 결과가 달라질까요?

화살표는 순간 자세에서 시계열로 바꿨을 때의 건수입니다. 앞의 두 집단은 서로 겹치지 않고, 세 번째 표본은 두 집단에서 다섯 명을 고른 것입니다. 여섯 명 중 한 명을 차례로 뺀 범위는 표본에 따라 차이가 얼마나 달라지는지 보여줍니다. 신뢰구간으로 해석할 수 없습니다.

| 표본 | 낙상 검출 | 일상 오탐 | 판정 보류 |
| --- | ---: | ---: | ---: |
| [밝은 환경](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&cohort=DAY) | 6 → 2 / 9 | 22 → 5 / 36 | 1 → 3 / 45 |
| [어두운 환경](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&cohort=NIGHT) | 7 → 3 / 9 | 18 → 6 / 33 | 0 → 3 / 42 |
| [다섯 동작 모두](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&cohort=complete) | 10 → 5 / 15 | 32 → 9 / 60 | 1 → 6 / 75 |

| 시계열 − 순간 자세 (%p) | 6명 전체 | 한 명 제외 최솟값 | 한 명 제외 최댓값 |
| --- | ---: | ---: | ---: |
| 낙상 재현율 | -44.44 | -60.00 | -33.33 |
| 일상 오탐률 | -42.03 | -47.37 | -35.09 |
| 보류율 | +5.75 | +4.17 | +6.94 |

## 자세 추정 모델·관측 빈도·가림 조건을 바꾸면

11n은 YOLO11n-pose, 26n은 YOLO26n-pose입니다. 사용 가능한 자세는 표본 프레임 수로 셉니다. 마지막 세 열은 영상 편수로, 순간 자세가 왼쪽이고 시계열이 오른쪽입니다.

| 입력 | Hz | 사용 가능한 자세 | 낙상 검출 / 18 | 일상 오탐 / 69 | 판정 보류 / 87 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [11n · 가림 없음](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=fall&input=intact&step=1#hRecord) | 5 | 2525 / 3290 | 13 → 5 | 40 → 11 | 1 → 6 |
| [11n · 영상 가림](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=fall&input=blackout&step=1#hRecord) | 5 | 2129 / 3290 | 11 → 6 | 35 → 23 | 2 → 7 |
| [11n · 관절 제외](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=fall&input=censor&step=1#hRecord) | 5 | 2253 / 3290 | 13 → 6 | 37 → 26 | 4 → 11 |
| [11n · 가림 없음](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=fall&input=intact&step=2#hRecord) | 2.5 | 1268 / 1662 | 12 → 5 | 37 → 11 | 1 → 9 |
| [11n · 영상 가림](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=fall&input=blackout&step=2#hRecord) | 2.5 | 1071 / 1662 | 10 → 5 | 31 → 13 | 2 → 13 |
| [11n · 관절 제외](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=fall&input=censor&step=2#hRecord) | 2.5 | 1131 / 1662 | 11 → 5 | 34 → 17 | 4 → 14 |
| [26n · 가림 없음](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=multi&input=intact&step=1#hRecord) | 5 | 2660 / 3290 | 14 → 5 | 45 → 15 | 2 → 5 |
| [26n · 영상 가림](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=multi&input=blackout&step=1#hRecord) | 5 | 2237 / 3290 | 10 → 5 | 38 → 23 | 2 → 8 |
| [26n · 관절 제외](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=multi&input=censor&step=1#hRecord) | 5 | 2391 / 3290 | 14 → 5 | 42 → 20 | 5 → 8 |
| [26n · 가림 없음](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=multi&input=intact&step=2#hRecord) | 2.5 | 1336 / 1662 | 11 → 2 | 41 → 11 | 3 → 8 |
| [26n · 영상 가림](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=multi&input=blackout&step=2#hRecord) | 2.5 | 1127 / 1662 | 10 → 5 | 35 → 17 | 3 → 15 |
| [26n · 관절 제외](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&model=multi&input=censor&step=2#hRecord) | 2.5 | 1198 / 1662 | 11 → 4 | 37 → 16 | 6 → 13 |

**판정에 쓸 수 있는 자세가 늘어도 낙상을 더 찾지는 못했습니다.** 가림 없는 5Hz 조건에서 YOLO26n-pose가 제공한 유효 자세는 2,660개로 YOLO11n-pose의 2,525개보다 많았습니다. 시계열로 찾은 낙상은 두 모델 모두 5편입니다. YOLO11n-pose에 넣기 전 화면 하단을 가리자 사람을 찾지 못한 관측은 430회에서 752회로 늘었습니다. 자세를 추정한 뒤 하단 관절만 지우면 430회 그대로입니다.

## 이 실험으로 알 수 있는 것

실내 모서리에 고정한 카메라로 한 번에 한 사람이 한 가지 동작을 하는 모습을 촬영했습니다. 낙상은 감독하에 매트 위에서 연출했습니다. 카메라를 구분하는 번호와 낙상 시작 시각은 제공되지 않습니다. 여기서 세는 단위는 **동작 이름이 붙은 영상 한 편**입니다. 영상 중 한 번이라도 낙상 후보로 표시하면 검출로 셉니다. 넘어지기 전에 반응했을 가능성도 있습니다. 이 결과로 탐지 지연, 시간당 오탐, 사람이 붐비는 곳에서의 성능을 판단할 수 없습니다.

[HARE](https://doi.org/10.5281/zenodo.24432867)에서 시험용으로 지정한 영상 중 참여자가 겹치지 않는 자료만 골랐습니다. 어두운 환경의 시험군에 밝은 환경의 학습군과 검증군 참여자가 각각 한 명씩 포함돼 있었습니다. 이들과 참여자 정보가 불분명한 영상을 제외하니 밝은 환경 782편, 어두운 환경 646편이 남았습니다. 두 집단은 참여자와 녹화 모드가 달라서 결과 차이를 조명 탓으로만 볼 수 없습니다.

| 표본 선정 | 밝은 환경 · 컬러 | 어두운 환경 · 흑백 |
|---|---:|---:|
| 원본 분할표의 시험용 영상 | 864 | 1,439 |
| 참여자 정보가 불분명한 영상 | 82 | 26 |
| 다른 촬영 조건에도 참여한 사람의 영상 | 0 | 767 |
| 참여자를 구분할 수 있고 두 집단이 겹치지 않는 영상 | 782 | 646 |
| 최종 표본 참여자 수 | 3 | 3 |
| 연출한 낙상 / 일상 동작 | 9 / 36 | 9 / 33 |

[표본 선정 코드](../research/hare_sample.py)는 전체 경로를 사용합니다. 어두운 환경의 자료에는 같은 이름을 다른 폴더에서 쓴 파일이 133쌍 있습니다. 압축 파일에는 있지만 분할표에 없는 영상 한 편은 분석에서 제외했습니다. 영상 내용이 같은 중복 파일과 이전 실험 자료는 해시로 걸러냈습니다. 같은 동작을 여러 각도에서 찍었는지는 해시만으로 알 수 없습니다.

참여자마다 각 동작을 세 번 이상 촬영한 경우를 골랐습니다. 앉기만 빠진 경우도 포함했습니다. 같은 사람이 같은 동작을 한 영상은 미리 정한 문자열과 경로로 SHA-256 값을 계산한 뒤 오름차순으로 세 편씩 뽑았습니다. 한 명은 앉기가 없어 다섯 동작을 모두 촬영한 다섯 명의 결과를 75편 표본으로 따로 제공합니다. 동작별 편수를 맞추려고 만든 표본이어서 정밀도도 이 구성에 영향을 받습니다.

## 세 가지 판정 방식

- **순간 자세**는 상체 기울기와 가로 폭이 기준을 한 번이라도 넘으면 낙상 후보로 표시합니다. 판정 가능한 자세가 최소 한 번 필요합니다.
- **시계열**은 현재와 그 이전의 자세만 처리하는 시간 합성곱 신경망(TCN)을 씁니다. 자세를 세 번 연속 관측한 시점부터 모델 출력값이 0 이상이면 후보로 표시합니다.
- **전체 궤적**은 상체 기울기, 위아래 이동 등 영상 전체의 특징을 이용하는 선형 모델입니다. 자체 크기 기준을 통과한 자세가 세 번 이상 필요합니다. 영상이 끝나야 결과가 나오므로 실시간 탐지 시각을 제시할 수 없습니다.

학습이 필요한 두 방식은 GMDCSA-24 v2.0의 첫 세 참여자 영상 48편으로 학습했습니다. HARE로 재학습하거나 임계값을 조정하지 않았습니다. 자세 추정 모델별로 비교하며, 한 비교 안에서는 세 방식에 똑같은 관절값을 넣습니다. [기존 결과 재검사](../research/hare_regression.py)에서도 GMDCSA-24의 37편과 CAUCAFall v5의 100편으로 앞서 공개한 결과표 48개를 모두 재현했습니다.

점수를 반올림한 뒤 0.25 이상인 사람 상자가 하나만 남아야 합니다. 없거나 둘 이상이면 관측 누락으로 기록합니다. 순간 자세와 시계열에는 양쪽 어깨와 골반 네 지점의 신뢰도가 각각 0.30 이상이어야 합니다. 얼굴 좌표는 버리고, 영상 간에 사람을 추적하거나 얼굴을 대조하지 않습니다.

### 무엇을 가리는지가 중요한 이유

[영상 하단 가리기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&input=blackout#hLayers)는 원본 비율을 유지해 여백을 넣은 960 × 540 화면의 아래 35%를 검게 칠한 뒤 자세를 다시 추정합니다. [하단 관절 제외](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko&input=censor#hLayers)는 원본에서 추정한 관절 중 그 영역의 좌표만 지웁니다. 전자는 사람 자체를 못 찾게 될 수도 있고 후자는 원래의 사람 검출 결과를 유지합니다. 2.5Hz에서는 5Hz로 뽑은 관측값을 하나씩 건너뜁니다. 실제로 다른 사람이 앞을 가리거나 통신이 끊긴 상황을 측정한 것은 아닙니다.

![세 방식의 판정 결과 아래에는 가림 조건별로 판정에 사용할 수 있는 자세 수가 나옵니다. Chrome 다크 모드.](images/fall-transfer/coverage.ko.jpg)

판정 조합표의 백분율은 선택한 동작의 전체 편수를 기준으로 계산합니다. 강조 문장의 비율은 선택한 **행**만 기준으로 삼습니다. 방식별 요약에서 낙상 재현율은 낙상 영상 중 후보로 표시된 비율이고, 일상 동작 오탐률은 일상 영상 중 후보로 표시된 비율입니다. 두 지표의 분모에는 보류된 영상도 포함합니다. 정밀도는 전체 후보 중 낙상의 비율이며 후보가 없으면 계산하지 않습니다. 보류율은 전체 영상 중 보류된 비율입니다.

## 직접 확인하기

저장소 최상위에서 다음 명령을 실행하면 네트워크나 모델, 영상 없이 공개 표의 합계와 체크섬을 확인할 수 있습니다. 이 검사만으로 실제 추론 과정을 재현할 수는 없습니다.

```sh
python3 research/hare_report.py
python3 research/hare_verify.py
python3 -m unittest test_hare
```

추론까지 반복하려면 먼저 [자료 제공자의 사용 안내](https://zenodo.org/records/24432867/files/README.md?download=1)와 [모델 이용 조건](https://www.ultralytics.com/license)을 읽고 저장소 밖에 개인용 폴더를 준비하세요. 아래 예시는 POSIX 셸, Python 3.12, Node.js, FFprobe를 사용합니다. [두 번의 측정 기록](../outputs/hare-repeats.json)에 남은 환경은 Python 3.12.11, NumPy 2.2.6, OpenCV 4.12.0, ONNX Runtime 1.32.0 (CPU), FFprobe 8.1.1, Node.js v25.4.0입니다. 전처리와 스레드 설정은 [측정 코드](../research/hare_measure.py)에서 확인할 수 있습니다.

```sh
set -eu
umask 077
d=$(mktemp -d)
python3.12 -m venv "$d/env"
. "$d/env/bin/activate"
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
python research/hare_fetch.py --metadata "$d/tables" --fetch-tables
python research/hare_fetch.py --metadata "$d/tables" --pose-weights "$d/models" --clips "$d/clips"
for run in a b; do
  python research/hare_measure.py --metadata "$d/tables" --clips "$d/clips" \
    --models "$d/models" --output "$d/$run.json"
done
python research/hare_verify.py --runs "$d/a.json" "$d/b.json"
python research/hare_report.py "$d/a.json"
```

첫 다운로드는 안내문과 표만 받습니다. 두 번째는 두 모델과 선정된 영상에 해당하는 구간만 받습니다. 서버가 부분 다운로드를 지원하지 않으면 원본 압축 파일을 검증해 `$d/clips/HARE/` 아래에 풀고 [표본 검증 도구](../research/hare_sample.py)에 `--metadata`와 `--clips`를 지정하세요. 기존 파일의 해시가 다르면 실행을 중단합니다. 다른 환경에서 해시가 달라지면 공개 건수와 따로 대조하세요. 검증이 끝나면 더 이상 필요 없는 원본은 정리하세요.

## 출처와 이용 조건

R. Rabbi, F. M. Siraj, U. M. Chaman, A. Noor, Z. Ahmed & A. N. Zereen (2026). [HARE. An Indoor CCTV Video Dataset for Fall Detection under Bright and Dark Lighting Sessions](https://doi.org/10.5281/zenodo.24432867).

원본은 2026년 12월 8일에 갱신된 기록으로 수정 번호는 7입니다. 영상의 라이선스는 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)입니다. 제공자가 요청한 연구용 사용, 출처 표기, 참여자 신원 확인 금지를 따릅니다. 일부 영상을 선별해 입력 조건을 바꾸고 자세를 추정한 뒤 집계만 공개했습니다. HARE 원본·화면·관절 좌표·영상별 결과·참여자 표기는 저장소에 싣지 않습니다.

자체 작성한 코드는 [Apache-2.0](../LICENSE)입니다. 두 ONNX 가중치는 별도 AGPL-3.0 조건을 따르며 저장소에 포함하지 않습니다. [YOLO11n-pose](https://huggingface.co/mobilint/YOLO11n-pose/tree/b7515e6c4ff0d30d5b3893dd668df2b2570fb581) · [YOLO26n-pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1). [시계열 모델의 가중치](../expanded-head.json)는 [Alam et al. · GMDCSA-24 v2.0](https://zenodo.org/records/12921216)를 출처로 명시하고 CC BY 4.0을 표시합니다.
