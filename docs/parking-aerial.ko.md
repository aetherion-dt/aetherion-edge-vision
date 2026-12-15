# 주차장 사진을 둘로 나누면 사람을 더 찾을까요?

[English](parking-aerial.md) · [한국어](parking-aerial.ko.md) · [日本語](parking-aerial.ja.md)

세 모델에 **촬영분마다 첫 사진 한 장씩, 같은 11장**을 입력했습니다. 주차장 한 곳에서 촬영한 사진에 표시된 사람 상자 177개와 자동차 상자 679개가 기준입니다. 여러 장에 같은 사람과 차가 나올 수 있습니다. 웹에서는 사전 추론 결과만 표시합니다. 사진을 불러오거나 브라우저에서 모델을 실행하지 않습니다.

[![전체·좌우·중앙 겹침·9분할의 재현율, 정밀도, 오탐과 장당 처리 시간을 보여 주는 실제 비교 화면](images/parking-aerial/compare.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1)

[96개 조합 비교하기](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1) · [입력 매니페스트](../outputs/aerial-inputs.json) · [계획서](../research/aerial-plan.json) · [JSON](../outputs/aerial-study.json)

## 주 분석

실험에 앞서 사람을 검출하는 두 방식을 비교하기로 정했습니다. 사진 한 장을 통째로 입력하거나, 가운데가 겹치는 정사각형 두 장으로 나눠 입력했습니다. 신뢰도 기준은 0.35로 고정했습니다. 재현율과 함께 오탐과 처리 시간을 보세요. 같은 신뢰도라도 모델마다 오탐 수준은 다를 수 있습니다. 처리 시간은 분할한 조각을 모두 처리한 사진 한 장 기준입니다.

| 모델 | 정탐 / 177 | 재현율 | 오탐 | 추가 / 놓침 | 증가 / 동일 / 감소 | 장당 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 1 → 24 | 0.6% → 13.6% | 2 → 8 | 23 / 0 | 5 / 6 / 0 | 23.0 → 46.5 |
| [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=person&cut=0.35&view=squares&still=1) | 18 → 51 | 10.2% → 28.8% | 9 → 24 | 34 / 1 | 8 / 3 / 0 | 44.0 → 88.9 |
| [RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 51 → 81 | 28.8% → 45.8% | 44 → 51 | 33 / 3 | 11 / 0 / 0 | 78.3 → 157.2 |

화살표는 전체 화면에서 중앙 겹침으로 바꾼 결과입니다. 추가와 놓침은 두 방식 중 한쪽만 맞힌 주석 상자 수입니다. 증가·동일·감소는 정탐 수가 늘거나 같거나 줄어든 사진 수입니다. 사진이나 예측을 보고 고르지 않고 11장을 모두 넣었습니다.

## 두 방식 모두 두 번씩 추론하면 어떤 차이가 날까요?

표에서 양수는 중앙을 겹쳐 분할했을 때, 음수는 좌우로 반씩 나눴을 때 더 많았다는 뜻입니다. 여백과 조각의 가로세로 비율도 바뀌므로 겹침만의 효과를 분리할 수 없습니다. 중앙선을 가로지르는 사람 상자는 단 3개입니다. 선에 닿기만 한 상자는 이 부분집합에서 제외했습니다.

| 모델 | 사람 정탐 차이 | 사람 오탐 차이 | 자동차 정탐 차이 | 자동차 오탐 차이 |
| --- | ---: | ---: | ---: | ---: |
| YOLO11n | -1 | -1 | +3 | -20 |
| YOLO26s | -1 | +5 | +11 | -28 |
| RT-DETRv4-S | 0 | +3 | 0 | -26 |

신뢰도 기준을 0.35로 두고 사진마다 두 번씩 추론했습니다. 중앙을 겹치자 세 모델 모두 단순 좌우 분할과 비교해 사람 정탐 수가 같거나 1개 줄었습니다. 반면 자동차 정탐 수는 같거나 늘었고, 11장을 통틀어 오탐은 20~28개 줄었습니다. 분할한 영역의 모양도 함께 바뀌었습니다.

## 신뢰도 0.35에서의 네 가지 입력 방식

비율은 사진마다 평균을 내지 않고 상자를 모두 합산해 구합니다. 예측이 한 건도 없어 정밀도를 정의할 수 없을 때처럼 분모가 0인 값은 대시로 표시합니다. 웹과 CSV에서는 0.15, 0.51, 0.65도 확인할 수 있습니다. 0.51은 이전 COCO 사람 검출 실험의 기준입니다. 이번 자료에 맞춰 임곗값을 조정하지 않았습니다. 이 사진만으로 모델 우열, 새 현장의 신뢰도, 사건 탐지나 추적 성능을 판단할 수 없습니다.

### [사람 · 177](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1)

| 모델 | 분할 | 정탐 | 오탐 | 미탐 | 정밀도 | 재현율 | 중앙선 | 장당 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | [전체 화면](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=full&still=1) | 1 | 2 | 176 | 33.3% | 0.6% | 0/3 | 23.0 |
| YOLO11n | [좌우 반씩](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=halves&still=1) | 25 | 9 | 152 | 73.5% | 14.1% | 0/3 | 46.1 |
| YOLO11n | [중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 24 | 8 | 153 | 75.0% | 13.6% | 0/3 | 46.5 |
| YOLO11n | [9분할](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=grid&still=1) | 57 | 12 | 120 | 82.6% | 32.2% | 1/3 | 201.4 |
| YOLO26s | [전체 화면](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=person&cut=0.35&view=full&still=1) | 18 | 9 | 159 | 66.7% | 10.2% | 0/3 | 44.0 |
| YOLO26s | [좌우 반씩](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=person&cut=0.35&view=halves&still=1) | 52 | 19 | 125 | 73.2% | 29.4% | 0/3 | 88.8 |
| YOLO26s | [중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=person&cut=0.35&view=squares&still=1) | 51 | 24 | 126 | 68.0% | 28.8% | 0/3 | 88.9 |
| YOLO26s | [9분할](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=person&cut=0.35&view=grid&still=1) | 81 | 25 | 96 | 76.4% | 45.8% | 2/3 | 392.2 |
| RT-DETRv4-S | [전체 화면](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=person&cut=0.35&view=full&still=1) | 51 | 44 | 126 | 53.7% | 28.8% | 1/3 | 78.3 |
| RT-DETRv4-S | [좌우 반씩](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=person&cut=0.35&view=halves&still=1) | 81 | 48 | 96 | 62.8% | 45.8% | 1/3 | 156.8 |
| RT-DETRv4-S | [중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 81 | 51 | 96 | 61.4% | 45.8% | 2/3 | 157.2 |
| RT-DETRv4-S | [9분할](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=person&cut=0.35&view=grid&still=1) | 112 | 55 | 65 | 67.1% | 63.3% | 3/3 | 703.8 |

### [자동차 · 679](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=car&cut=0.35&view=squares&still=1)

| 모델 | 분할 | 정탐 | 오탐 | 미탐 | 정밀도 | 재현율 | 중앙선 | 장당 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | [전체 화면](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=car&cut=0.35&view=full&still=1) | 179 | 11 | 500 | 94.2% | 26.4% | 16/52 | 23.0 |
| YOLO11n | [좌우 반씩](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=car&cut=0.35&view=halves&still=1) | 325 | 44 | 354 | 88.1% | 47.9% | 15/52 | 46.1 |
| YOLO11n | [중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=car&cut=0.35&view=squares&still=1) | 328 | 24 | 351 | 93.2% | 48.3% | 27/52 | 46.5 |
| YOLO11n | [9분할](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=car&cut=0.35&view=grid&still=1) | 363 | 52 | 316 | 87.5% | 53.5% | 30/52 | 201.4 |
| YOLO26s | [전체 화면](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=car&cut=0.35&view=full&still=1) | 302 | 18 | 377 | 94.4% | 44.5% | 24/52 | 44.0 |
| YOLO26s | [좌우 반씩](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=car&cut=0.35&view=halves&still=1) | 431 | 51 | 248 | 89.4% | 63.5% | 21/52 | 88.8 |
| YOLO26s | [중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=car&cut=0.35&view=squares&still=1) | 442 | 23 | 237 | 95.1% | 65.1% | 35/52 | 88.9 |
| YOLO26s | [9분할](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=car&cut=0.35&view=grid&still=1) | 489 | 84 | 190 | 85.3% | 72.0% | 41/52 | 392.2 |
| RT-DETRv4-S | [전체 화면](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=car&cut=0.35&view=full&still=1) | 371 | 4 | 308 | 98.9% | 54.6% | 30/52 | 78.3 |
| RT-DETRv4-S | [좌우 반씩](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=car&cut=0.35&view=halves&still=1) | 469 | 48 | 210 | 90.7% | 69.1% | 23/52 | 156.8 |
| RT-DETRv4-S | [중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=car&cut=0.35&view=squares&still=1) | 469 | 22 | 210 | 95.5% | 69.1% | 34/52 | 157.2 |
| RT-DETRv4-S | [9분할](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=car&cut=0.35&view=grid&still=1) | 530 | 161 | 149 | 76.7% | 78.1% | 47/52 | 703.8 |

<details>
<summary>데스크톱 전체 화면 캡처</summary>

[![사진별 변화와 세 모델의 주 분석 결과가 포함된 실제 전체 화면](images/parking-aerial/page.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1)

</details>

## 데이터 선정과 한계

Alexandros Vasileiadis, Antonis Savva, Christos Kyrkou (2026). [Aerial Dataset for Car and Person Detection v1](https://zenodo.org/records/21216709) · [10.5281/zenodo.21216709](https://doi.org/10.5281/zenodo.21216709) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

촬영 장소는 주차장 한 곳입니다. 촬영분 01~05는 고도 60m, 06~10은 40m, 11은 60m에서 여러 명이 같은 방향으로 걷는 장면입니다. 고도는 드론이 날던 높이입니다. 지상 카메라에서 대상까지의 거리로 환산할 수 없습니다. 사람과 장소 조건이 반복될 수 있어 이 장소 전체를 개발용으로 분류했습니다.

선정 규칙을 정하기 전에 배포 정보, 압축 파일 목록, 중간 프레임을 비롯한 일부 주석 개수를 살펴봤습니다. 사진을 받기 전에 로컬에서 계획을 고정했습니다. 각 내부 압축 파일에 기록된 순서대로 첫 JPEG를 골랐고 11장 모두 000000번이었습니다. 정해진 규칙으로 뽑은 비무작위 표본이며 별도 검토자가 주석을 다시 판독하지 않았습니다.

두 주석 압축 파일에는 각각 프레임 키가 13,755개 있습니다. 그중 **선정한 11장**의 촬영분, 프레임 번호, 크기 1920 × 1080을 맞춰 PASCAL과 YOLO를 대조했습니다. XML에는 PNG로 적혀 있지만 실제 사진은 JPEG였습니다. 두 형식에서 대상별 개수가 일치했고 좌표 차이는 최대 0.00144픽셀이었습니다. 가려졌더라도 유효한 상자는 모두 포함해 PASCAL 연속 좌표를 사용했습니다. 추적 속성은 판정에 사용하지 않았습니다.

이미지 압축 파일 세 개에서 필요한 바이트 범위만 읽었습니다. 선택한 JPEG의 파일 크기와 CRC를 검사하고 SHA-256을 입력 매니페스트에 기록했습니다. 주석 압축 파일 두 개는 전체를 검증했습니다. 일부 범위만 받은 이미지 압축 파일은 파일 전체의 해시까지 확인하지 못했습니다. 웹과 공개 ZIP에는 집계값, 코드, 입력 해시만 넣었고 사진·개별 상자·식별자는 제외했습니다.

## 판정과 시간 측정

- 전체 화면, 좌우 반씩, 중앙 겹침, 9분할 순서로 사진 한 장당 1·2·2·9회 호출합니다. 좌우 분할선은 x = 960입니다. 정사각형은 x = 0과 840에서 시작해 240픽셀이 겹칩니다. 예측 상자의 중심이 위치한 쪽의 결과를 쓰고 정중앙이면 오른쪽에 배정합니다. 640 × 360의 9개 조각은 겹치지 않습니다. 새로 학습하거나 전체 화면의 결과를 추가로 합치지 않았습니다.
- 모든 모델에 640 × 640 RGB를 [0, 1] 범위로 넣습니다. YOLO는 여백을 채우고 RT-DETRv4-S는 정사각형으로 변환합니다. YOLO11n은 앵커마다 최상위 범주를 고른 뒤 조각 안에서 범주별로 IoU 0.50의 중복 상자 억제(NMS)를 적용합니다. 나머지 두 모델은 각 모델이 출력한 상자를 씁니다. 조각 가장자리로 자른 뒤 원본 좌표로 돌립니다. 서로 다른 조각 간에 NMS를 적용하지 않습니다.
- 점수가 높은 예측부터 같은 범주에서 아직 배정되지 않은 주석 중 IoU가 가장 크고 0.50 이상인 것에 연결합니다. 동점이면 출력 순서, 이어서 XML 순서를 적용합니다. 중복 검출을 포함한 모든 여분 상자를 오탐으로 집계합니다. 오류는 제공된 주석을 기준으로 합니다.
- macOS arm64 장비 한 대에서 CPUExecutionProvider를 사용했습니다. 추론과 OpenCV에 스레드 하나씩을 지정했습니다. 모델마다 빈 화면으로 두 번 예열한 후 분할 방식의 순서를 순환하며 세 번 측정했습니다. 반복마다 예측이 정확히 일치하는지 확인했습니다. 크기 조절·추론·상자 처리를 포함하고 파일 로딩·디코딩·정답 대조는 제외했습니다. 사진별 중앙값 11개의 중앙값을 보고합니다.
- 별도로 작성한 로컬 코드로 사진별 1,056개 행을 다시 실행하고 집계 96개를 대조했습니다. 공개 검증기는 집계와 출처를 확인합니다. 추론을 다시 실행하려면 아래 절차로 가중치와 사진을 따로 준비합니다. 절대 시간은 달라질 수 있습니다.

첫 준비 검사에서는 macOS GCD 빌드가 스레드 1개를 요청해도 CPU 개수를 반환해 모델을 읽기 전에 중단했습니다. `cv2.setNumThreads(0)`으로 병렬 실행을 끄고 스레드가 1개로 확인된 뒤 측정했습니다. 실험 설계와 입력 해시는 유지했습니다. [OpenCV 4.12.0](https://github.com/opencv/opencv/blob/4.12.0/modules/core/src/parallel.cpp#L595-L625)

[`aerial_metrics.py`](../research/aerial_metrics.py) · [`aerial_trial.py`](../research/aerial_trial.py) · [`aerial-runs.json`](../research/aerial-runs.json)

## 이미지 없이 검산하기

저장소 루트에서 Python 3.10 이상으로 실행합니다. 모델·다운로드·추가 패키지가 필요 없습니다.

~~~sh
python3 research/verify_aerial.py
python3 -m unittest -q test_aerial
~~~

## 원본 데이터로 다시 실행하기

데이터와 가중치 이용 조건을 먼저 확인하세요. 새로 받은 저장소라면 [RT-DETRv4-S 변환 안내](detector-trial.ko.md) 중 `python research/export_rtv4.py`까지 진행합니다. 코드 버전, 원본 체크포인트, 변환한 ONNX의 해시를 고정했습니다. 다른 파일로 바꾸면 검사가 중단됩니다. 검증 환경은 Python 3.12, NumPy 2.2.6, OpenCV 4.12, ONNX Runtime 1.32.0입니다. 검증된 그래프가 이미 있으면 [실행 의존성](../research/aerial-requirements.txt)만 새 가상환경에 설치해도 됩니다.

`pair` 프로필은 YOLO 모델과 브라우저 런타임을 준비합니다. 이 실험에서는 그중 `vehicle.onnx`와 `scale.onnx`를 씁니다. 자료 준비 명령은 배포 정보, 주석 압축 파일 2개(약 63MB), 압축 파일 목록과 촬영분별 최대 2MiB의 앞부분을 요청합니다. 배포처가 HTTP 범위 요청을 지원해야 합니다. 주석과 사진 11장은 `work/` 아래 비공개 폴더에 보관하세요. 이 폴더를 서비스하거나 공개하지 마세요. 새로 측정할 때는 다른 폴더 이름을 사용합니다. 준비된 자료는 `--check`로 네트워크 없이 검사합니다.

~~~sh
python offline.py prepare --profile pair
python research/aerial_inputs.py --prepare parking-run
python research/aerial_inputs.py --check parking-run
python research/aerial_trial.py --run parking-run
python research/verify_aerial.py --run parking-run
~~~

## 이용 조건과 관련 연구

프로젝트 코드는 Apache-2.0, 원본 이미지·주석은 위에 명시한 CC BY 4.0입니다. YOLO 가중치 배포처는 AGPL-3.0을 명시합니다. RT-DETRv4 소스 코드는 Apache-2.0입니다. 체크포인트와 변환본은 별도의 재배포 권리가 확인됐다고 가정하지 않습니다. 가중치는 동봉하지 않습니다. 아래 분할 추론 논문은 배경 자료이며 이 실험의 고정 분할은 직접 구현했습니다.

[Apache-2.0](../LICENSE) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [RT-DETRv4 · arXiv](https://arxiv.org/abs/2510.25257) · [SAHI · arXiv](https://arxiv.org/abs/2202.06934)
