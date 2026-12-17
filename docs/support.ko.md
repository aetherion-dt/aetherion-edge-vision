[English](support.md)　·　**한국어**　·　[日本語](support.ja.md)

# 점수를 바로잡으면 사람을 더 찾을 수 있을까?

[**8개 카메라 비교**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=audit) · [0.00893이 128.86이 된 이유](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=score) · [사전 계획](../research/support-plan.json) · [JSON](../outputs/tiles-support.json) · [Python](../research/support_report.py)

검출기를 실행한 뒤 상자에 점수를 매기는 계산식 하나만 바꿨습니다. 기존 MEVA 카메라 세 대에서 YOLO26s는 주석 **18개를 더 찾고 한 개를 놓쳤습니다.** 캠퍼스 카메라 다섯 대에서는 **새로 찾은 주석이 없고 한 개를 놓쳤습니다.** 점수가 일정 범위를 벗어나지 않게 만들 수는 있지만, 일치 수가 늘어난다는 보장은 없습니다. 데모의 기본값은 유지합니다.

[![8개 카메라 비교](images/tiles/audit.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=audit)

## 하나의 장면에서 출발한 질문

G424의 113초 장면에선 묶음 안에서 가장 높은 검출 점수가 0.00893인데 합친 점수가 **128.86**으로 1위였습니다. 보정 후에는 **37개 중 27위**로 내려갔습니다. 최대 12개, IoU 0.50 이상에서 두 방식은 **주석 7개 중 같은 5개**를 찾았습니다. 주석과 연결되지 않은 상자 안에 사람이 없는지는 알 수 없습니다.

[![0.00893이 128.86이 된 이유](images/tiles/score.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=score)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 화면 확대와 상자 표시](../media/SOURCES.ko.md#tiles-credits)

기존 MEVA 실험과 두 캠퍼스 영상은 이미 살펴본 자료입니다. 위 점수를 본 뒤 빈도와 새 순위를 계산하기 전에 [후속 계획](../research/support-plan.json)을 공개했습니다. ToCaDa 상황 1의 세 화면은 영상을 보기 전에 파일 목록과 주석 수로 골랐습니다. 결과를 해석할 때는 이런 탐색 과정을 감안해야 합니다.

## 최대 12개를 남겼을 때

한 장은 카메라 한 대에서 초당 한 번 뽑은 화면입니다. 주석이 없는 시점도 포함했습니다. 두 모델은 같은 영상을 사용했습니다. 모델 행끼리 더하거나 들여쓴 상황별 수치를 ToCaDa 합계에 다시 더하지 마세요. 주석은 한 장에 그린 사각형 하나를 뜻합니다. 같은 사람이 여러 번 나올 수 있습니다.

| 모델 | 자료 | 1 초과 장면 / 전체 | 1 초과 상자 / 남은 수 | C=0 | 둘 다 | 주석 | F3 | 보정 | 추가 / 놓침 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | MEVA | 109 / 900 | 137 / 7,605 | 146 | 136 | 3,629 | 1,927 | 1,944 | +18 / −1 |
| YOLO26s | ToCaDa | 197 / 1,467 | 215 / 14,174 | 232 | 213 | 1,056 | 635 | 634 | 0 / −1 |
| YOLO26s | ↳ 2 | 142 / 600 | 158 / 7,120 | 165 | 157 | 942 | 545 | 544 | 0 / −1 |
| YOLO26s | ↳ 1 | 55 / 867 | 57 / 7,054 | 67 | 56 | 114 | 90 | 90 | 0 / 0 |
| YOLO11n | MEVA | 45 / 900 | 45 / 8,900 | 45 | 45 | 3,629 | 1,550 | 1,561 | +11 / 0 |
| YOLO11n | ToCaDa | 56 / 1,467 | 57 / 15,823 | 59 | 55 | 1,056 | 585 | 584 | 0 / −1 |
| YOLO11n | ↳ 2 | 19 / 600 | 20 / 7,190 | 24 | 20 | 942 | 494 | 493 | 0 / −1 |
| YOLO11n | ↳ 1 | 37 / 867 | 37 / 8,633 | 35 | 35 | 114 | 91 | 91 | 0 / 0 |

1 초과는 보정 전 F3 점수로 셉니다. C=0은 크기별 응답이 정점인 위치에서 가중치 합이 0인 경우입니다. ‘둘 다’는 두 조건에 동시에 해당하는 상자 수입니다. 크기 가중치가 없는 F2에서도 1을 넘었습니다. YOLO26s에서 두 자료 각각 한 번, YOLO11n에서 ToCaDa 한 번이었으며 최고점은 1.1262였습니다. 가중치가 0인 경우만 빼서는 상한을 보장할 수 없습니다.

## 어떤 계산을 바꿨을까?

전체 한 장과 겹치는 네 조각을 따로 분석합니다. F3가 구한 정점과 묶음에 들어가는 후보, 상자 좌표는 그대로 둡니다. 각 화면에서 ‘가중치 × 사람 점수’의 최댓값을 뽑아 다섯 값을 합친 것이 A입니다. 가중치의 최댓값만 골라 합친 것이 U입니다. 비어 있으면 0으로 셉니다. 묶음에 속한 후보의 최고점을 M이라 하면 A ≤ M U이므로 아래 두 보정식은 M을 넘지 않습니다. ε은 0.000001입니다.

| 방식 | 계산식 |
| --- | --- |
| F3 | `A / (C + ε)` |
| aligned | `A / (max(C, U) + ε)` |
| floor | `A / (max(1, C, U) + ε)` |
| omit | `F3 if C > 0` |

동점이면 기존 순서를 지킵니다. 아래 표의 1위 변경과 구성 변경은 **aligned**로 보정한 뒤 첫 상자 또는 상위 12개의 구성이 바뀐 장면 수입니다. 뒤 네 열은 각 방식의 주석 일치 수입니다. IoU 기준은 0.50입니다. omit은 후보를 빼므로 남는 상자 수가 줄 수 있습니다.

| 모델 | 자료 | 1위 변경 | 구성 변경 | F3 | aligned | floor | omit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | MEVA | 139 | 116 | 1,927 | 1,944 | 1,949 | 1,937 |
| YOLO26s | ToCaDa | 235 | 146 | 635 | 634 | 635 | 636 |
| YOLO11n | MEVA | 52 | 110 | 1,550 | 1,561 | 1,568 | 1,553 |
| YOLO11n | ToCaDa | 86 | 42 | 585 | 584 | 584 | 585 |

## 상한을 바꾸면 결과도 바뀝니다

표의 각 값은 보정 후 일치 수에서 원래 F3의 일치 수를 뺀 차이입니다. 열 제목은 ‘상자 상한 / IoU 기준’입니다. 4개와 0.50을 적용하니 두 자료와 두 모델에서 모두 늘었습니다. 12개로 높이면 캠퍼스에서는 두 모델 모두 한 개씩 줄었습니다. 24개에서 캠퍼스 여섯 조건은 차이가 없었습니다. 주된 비교 기준은 처음에 정한 12개로 유지합니다.

| 모델 | 자료 | 4/0.30 | 4/0.50 | 4/0.70 | 12/0.30 | 12/0.50 | 12/0.70 | 24/0.30 | 24/0.50 | 24/0.70 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | MEVA | +82 | +68 | +9 | +20 | +17 | +2 | 0 | +1 | 0 |
| YOLO26s | ToCaDa | +14 | +12 | +9 | −3 | −1 | +1 | 0 | 0 | 0 |
| YOLO11n | MEVA | +36 | +25 | +2 | +15 | +11 | +2 | +2 | +1 | 0 |
| YOLO11n | ToCaDa | +4 | +2 | 0 | −1 | −1 | 0 | 0 | 0 | 0 |

<details>
<summary>카메라별 결과 · 상자 12개, IoU 0.50 이상</summary>

| 모델 | 화면 | 전체 | 1 초과 장면 | 1 초과 상자 | C=0 | 최고점 | 1위 변경 | 구성 변경 | 주석 | F3 | 보정 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | G340 | 300 | 32 | 39 | 42 | 5,098.33 | 36 | 16 | 879 | 370 | 372 |
| YOLO26s | G424 | 300 | 67 | 85 | 89 | 12,793.58 | 90 | 99 | 2,326 | 1,236 | 1,251 |
| YOLO26s | G423 | 300 | 10 | 13 | 15 | 161.44 | 13 | 1 | 424 | 321 | 321 |
| YOLO26s | F2C17 | 300 | 103 | 118 | 119 | 61,367.42 | 117 | 54 | 583 | 304 | 303 |
| YOLO26s | F2C24 | 300 | 39 | 40 | 46 | 17,250.08 | 53 | 62 | 359 | 241 | 241 |
| YOLO26s | F1C1 | 289 | 19 | 21 | 30 | 937.70 | 22 | 25 | 33 | 31 | 31 |
| YOLO26s | F1C2 | 289 | 17 | 17 | 16 | 1,900.41 | 20 | 5 | 46 | 44 | 44 |
| YOLO26s | F1C12 | 289 | 19 | 19 | 21 | 4,045.84 | 23 | 0 | 35 | 15 | 15 |
| YOLO11n | G340 | 300 | 0 | 0 | 0 | 0.93 | 3 | 16 | 879 | 271 | 272 |
| YOLO11n | G424 | 300 | 44 | 44 | 44 | 1,735.02 | 47 | 94 | 2,326 | 953 | 963 |
| YOLO11n | G423 | 300 | 1 | 1 | 1 | 425.08 | 2 | 0 | 424 | 326 | 326 |
| YOLO11n | F2C17 | 300 | 12 | 13 | 16 | 10,321.65 | 22 | 12 | 583 | 265 | 264 |
| YOLO11n | F2C24 | 300 | 7 | 7 | 8 | 701.43 | 13 | 25 | 359 | 229 | 229 |
| YOLO11n | F1C1 | 289 | 35 | 35 | 35 | 2,109.93 | 39 | 4 | 33 | 31 | 31 |
| YOLO11n | F1C2 | 289 | 1 | 1 | 0 | 1.13 | 9 | 1 | 46 | 43 | 43 |
| YOLO11n | F1C12 | 289 | 1 | 1 | 0 | 1.11 | 3 | 0 | 35 | 17 | 17 |

</details>

## 어떤 영상을 비교했을까?

MEVA의 세 화면은 같은 주차장을 동시에 본 두 방향과 복도입니다. ToCaDa는 캠퍼스 한 곳의 다섯 화면입니다. 이 중 두 화면은 기존 실험에도 썼습니다. 다른 상황에서는 여백이나 해상도 예외가 기록된 카메라를 빼고, 정수 초에 전신이 보인다고 표시된 사람 주석이 많은 세 대를 골랐습니다. 장소가 세 곳으로 늘어난 것은 아닙니다. 두 상황에 같은 카메라나 사람이 등장할 수 있습니다.

모델당 2,367장을 한 장에 다섯 번씩 분석했습니다. 두 모델로 원본을 두 차례씩 다시 읽어 ONNX를 총 47,340회 실행했습니다. 화면과 모델별 두 실행 기록은 프레임·후보·출력 해시를 포함해 바이트 단위로 같았습니다. 원래 순위와 주석 배정은 정해 둔 허용 오차 안에서 CPU 구현과 자바스크립트 구현이 일치했습니다. 결과 파일에 원본 영상·신원·이동 경로·가중치를 담지 않았습니다.

ToCaDa는 지정한 ZIP 항목만 읽었습니다. 목록·위치·길이·CRC32를 검사하고 각 영상의 SHA-256을 공개했습니다. 두 ZIP 전체의 검증은 하지 않았습니다. 재생 시각에 따라 정수 초의 화면을 골랐고, 전신이 보인다고 표시된 사람 주석을 영상 위에 그려 로컬에서 점검했습니다. 원본에서 일부 영역이 흐림 처리돼 있습니다. 카메라별 초당 프레임 수와 주석 밀도도 다릅니다. 예를 들어 F1C12는 289장에 주석이 35개뿐입니다.

같은 사람이 여러 장에 나오고 모든 사람에게 주석이 있지는 않습니다. 따라서 정밀도·오경보율·실인원이나 새 현장에서의 성능은 알 수 없습니다. 카메라 사이에서 같은 사람을 확인하지도 않습니다. 두 자료의 구도와 주석 기준도 다릅니다. 이 결과를 실제 안전 판정에 쓰지 마세요.

## 출처와 이용 조건

T. Malon et al. · [Toulouse Campus Surveillance Dataset 2.0.0](https://zenodo.org/records/3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Scenario 1](../research/support-plan.json) · [Scenario 2](../research/two-view-inputs.json)

S. Becker 등의 크기별 결합 구현을 기준으로 삼았습니다. 분모를 바꾸고 가중치가 0인 경우를 빼는 방식은 이 프로젝트에서 시험한 변형입니다. 수치는 명시한 구현·모델·입력에만 해당합니다.

[MEVA KF1 · CC BY 4.0](../media/SOURCES.ko.md#tiles-credits) · [SCAHI](https://arxiv.org/abs/2611.12657) · [Apache-2.0 · Fraunhofer IOSB](../research/scahi-NOTICE.txt) · [JS](../tiles-bounds.js) · [YOLO26s / YOLO11n · AGPL-3.0](tiles.ko.md) · [Apache-2.0](../LICENSE)

## 영상과 가중치 없이 집계 검증하기

SHA-256 · [tiles-support.json](../outputs/tiles-support.json) · `608679b8373b5352bac1f8b65246dc04ce1da04815f4c0963f53da2e9f5b9b89`

CSV에는 432가지 설정이 들어 있습니다. 보정 방식과 겹침 기준에 따라 같은 장면 수가 반복되므로 더하지 마세요. JSON에는 높이 두 구간과 30초 단위 집계, G424 예시, 두 실행의 해시도 있습니다.

```sh
python3.12 -S research/support_report.py
python3.12 -S -m unittest test_support
node research/support_bridge.cjs
node research/check-tiles.cjs
python3.12 -S research/support_report.py --csv > score-check.csv
```

## 원본에서 재현하기

새로 복제한 폴더에서 이용 조건부터 확인하세요. 실험 환경은 Apple Silicon 기반 macOS, Python 3.12.11, Node 25.4.0입니다. 아래 명령으로 원본과 외부 가중치를 따로 받습니다. `work/support`에는 검토용 화면도 생깁니다. 추론 전에 주석 위치를 점검하세요. 이 화면은 공개 패키지에 넣지 않습니다.

```sh
python3.12 -m venv work/score-env
. work/score-env/bin/activate
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python research/tiles_inputs.py --get core
python offline.py prepare --profile offsets
python research/tiles_inputs.py
python research/campus_source.py --prepare campus-v2
python research/campus_source.py --check campus-v2
python research/support_campus.py --get
python research/support_campus.py
for cam in F1C1 F1C2 F1C12 F2C17 F2C24; do
  python -B research/support_sample.py "$cam" --preview || exit 1
done
```

입력을 확인한 뒤 두 차례 각각 원본부터 실행합니다. 이미 있는 결과 파일은 덮어쓰지 않습니다.

먼저 각 환경에서 두 번 실행한 기록과 해시가 일치하는지 확인합니다. Python이나 Node 버전 표기가 다르면 그 차이를 따로 알리고, 버전과 이를 포함하는 실행 기록 해시만 빼고 다시 대조합니다. 원본·후보·출력 해시와 패키지 버전, 집계값은 모두 같아야 합니다.

```sh
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
export NUMEXPR_NUM_THREADS=1 TRACKERS_DISABLE_TELEMETRY=1 SUPERVISION_NO_ANALYTICS=1
python -B research/support_cases.py --replay
for run in first second; do
  for model in scale vehicle; do
    for cam in G340 G424 G423 F2C17 F2C24 F1C1 F1C2 F1C12; do
      python -B research/support_trial.py "$run" "$cam" "$model" || exit 1
    done
  done
done
python -S research/support_report.py --compare
```
