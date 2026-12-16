# 사진을 나누면 두 카메라에서 모두 사람을 더 찾을까요?

[English](two-views.md)　·　**한국어**　·　[日本語](two-views.ja.md)

한 캠퍼스에서 연출한 장면을 두 카메라가 찍었습니다. 사람이 작게 찍힌 주석이 많은 15개 시점을 골랐습니다. 작은 상자는 카메라 17에서 37개, 24에서 45개입니다. 같은 사람이 여러 번 또는 양쪽에 나타날 수 있습니다. 82개는 관측한 상자 수입니다. 카메라를 넘나들며 인물을 연결하지 않았습니다.

[비교 화면 열기](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=full-squares&t=180) · [양쪽 모두 2회 추론 · 좌우 절반 → 중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180) · [미리 공개한 선정 기준](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/two-view-plan.json) · [산업현장 9개 장면](site-trial.ko.md)

![두 조건의 사전 측정 결과와 공통 타임라인을 함께 보여주는 ToCaDa 미리보기 두 장](images/field-pair/campus.ko.jpg)

먼저 **전체 화면 / 중앙 겹침**으로 보고, **둘 다 2회 추론**을 누르세요. 처음에는 B가 한 번 더 추론합니다. 다음에는 두 방식 모두 두 번 추론합니다. 타임라인에서 시점을 고르면 두 조건에서 모두 일치한 상자와 한쪽에서만 일치한 상자를 볼 수 있습니다. 차이가 0이어도 상자가 서로 바뀌었을 수 있습니다. **다른 결과로 이동**은 어느 한 화면에서라도 한쪽만 찾은 상자가 있는 다음 초를 찾습니다. 재생은 1초 단위입니다. 분할선을 켜면 경계도 확인할 수 있습니다.

## 전체 화면 → 중앙 겹침

각 제목의 앞 조건이 A, 뒤 조건이 B입니다. 마지막 열은 B가 A보다 더 많이, 똑같이, 더 적게 일치한 시점 수입니다. 가까운 15개 시점은 서로 영향을 받습니다. 카메라별로 결과를 따로 표시했습니다.

| 카메라 · 모델 | A / 주석 | B / 주석 | 둘 다 일치 | A만 | B만 | 둘 다 놓침 | 증가 / 동일 / 감소 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=vehicle&cut=0.35&subset=small&pair=full-squares&t=180) | 0/37 | 5/37 | 0 | 0 | 5 | 32 | 5 / 10 / 0 |
| [17 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=full-squares&t=180) | 4/37 | 8/37 | 3 | 1 | 5 | 28 | 5 / 9 / 1 |
| [17 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=rtv4&cut=0.35&subset=small&pair=full-squares&t=180) | 17/37 | 19/37 | 14 | 3 | 5 | 15 | 4 / 9 / 2 |
| [24 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=vehicle&cut=0.35&subset=small&pair=full-squares&t=180) | 5/45 | 19/45 | 5 | 0 | 14 | 26 | 9 / 6 / 0 |
| [24 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=full-squares&t=180) | 17/45 | 30/45 | 17 | 0 | 13 | 15 | 9 / 6 / 0 |
| [24 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=rtv4&cut=0.35&subset=small&pair=full-squares&t=180) | 27/45 | 37/45 | 27 | 0 | 10 | 8 | 9 / 6 / 0 |

F2C17　YOLO11n **+5** · YOLO26s **+4** · RT-DETRv4-S **+2**

F2C24　YOLO11n **+14** · YOLO26s **+13** · RT-DETRv4-S **+10**

## 양쪽 모두 2회 추론 · 좌우 절반 → 중앙 겹침

아래 값은 작은 상자의 일치 수가 얼마나 변했는지를 뜻합니다. 추론 횟수를 맞춰도 두 화면의 너비와 중앙부에 포함하는 영역, 모델 입력을 위해 크기를 바꾸는 비율이 함께 달라집니다.

| 카메라 · 모델 | A / 주석 | B / 주석 | 둘 다 일치 | A만 | B만 | 둘 다 놓침 | 증가 / 동일 / 감소 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=vehicle&cut=0.35&subset=small&pair=halves-squares&t=180) | 6/37 | 5/37 | 4 | 2 | 1 | 30 | 1 / 12 / 2 |
| [17 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180) | 7/37 | 8/37 | 6 | 1 | 2 | 28 | 2 / 12 / 1 |
| [17 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=rtv4&cut=0.35&subset=small&pair=halves-squares&t=180) | 17/37 | 19/37 | 17 | 0 | 2 | 18 | 2 / 13 / 0 |
| [24 · YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=vehicle&cut=0.35&subset=small&pair=halves-squares&t=180) | 18/45 | 19/45 | 17 | 1 | 2 | 25 | 2 / 12 / 1 |
| [24 · YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180) | 31/45 | 30/45 | 30 | 1 | 0 | 14 | 0 / 14 / 1 |
| [24 · RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=rtv4&cut=0.35&subset=small&pair=halves-squares&t=180) | 37/45 | 37/45 | 34 | 3 | 3 | 5 | 3 / 9 / 3 |

F2C17　YOLO11n **−1** · YOLO26s **+1** · RT-DETRv4-S **+2**

F2C24　YOLO11n **+1** · YOLO26s **−1** · RT-DETRv4-S **0**

![한 방식에서만 일치한 상자와 각 화면의 미확인 검출 수를 집계한 결과](images/field-pair/campus-results.ko.jpg)

## 어떤 검출을 더 확인해야 할까요?

전체 크기를 보면 카메라 17에 37개, 24에 46개가 있습니다. 카메라 24의 상자 하나만 높이 기준을 넘습니다. 미확인 검출은 크기 필터와 관계없이 **전체** 주석을 기준으로 계산했습니다. 미확인이라는 이유만으로 오탐으로 셀 수 없습니다.

| 카메라 · 모델 | 전체 | 좌우 | 겹침 | 9분할 |
| --- | ---: | ---: | ---: | ---: |
| 17 · YOLO11n | 0 | 0 | 1 | 9 |
| 17 · YOLO26s | 0 | 3 | 5 | 13 |
| 17 · RT-DETRv4-S | 15 | 19 | 15 | 23 |
| 24 · YOLO11n | 7 | 49 | 48 | 96 |
| 24 · YOLO26s | 51 | 84 | 82 | 90 |
| 24 · RT-DETRv4-S | 82 | 105 | 105 | 101 |

## 브라우저에서 직접 추론하기

YOLO 모델을 고르고 실행 버튼을 누르세요. 브라우저가 WebAssembly 실행 파일과 모델을 확인한 뒤 **960 × 540 JPEG 미리보기** 두 장을 선택한 방식으로 처리합니다. 회원 가입이나 카메라 권한, 프로그램 설치는 필요 없습니다. 처음 파일을 받을 때는 인터넷 연결이 필요합니다. 어느 한 화면에서 경계선을 드래그하거나 슬라이더에서 방향키를 누르면 양쪽 경계선이 함께 움직입니다. 경계에 걸친 상자는 A, B, 나란히 보기를 이용해 확인하세요.

![축소한 두 화면에서 WASM으로 직접 추론하고 경계선으로 두 조건의 검출 상자를 비교하는 화면](images/field-pair/campus-actual.ko.jpg)

직접 실행한 화면은 크기에 관계없이 검출된 사람 상자 수를 표시합니다. 이때는 주석과 대조하지 않습니다. 아래 타임라인과 집계표는 계속 **1920 × 1080 원본**을 미리 평가한 결과입니다. JPEG 압축, 크기 조절, 브라우저 디코딩에 따라 검출값이 달라질 수 있습니다. 시점이나 추론 조건을 바꾸면 직접 실행한 결과를 지웁니다. 공유 링크는 설정과 시점만 열고 추론을 시작하지 않습니다. RT-DETRv4-S를 직접 실행하려면 로컬 연구 서버가 필요합니다.

## 사진을 보기 전에 정한 절차

주석과 압축 파일의 목록을 미리 확인했습니다. 영상을 받기 전에 선정 규칙과 선정 결과를 공개했습니다. 작은 사람이 많은 시점을 의도적으로 골랐습니다. 이번 탐색 실험만으로 다른 장소나 평가용으로 따로 둔 사건에서의 성능을 알 수 없습니다.

[미리 공개한 선정 기준 · 44de55f](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/two-view-selection.json) · [two-view-plan.json](../research/two-view-plan.json) · [two-view-selection.json](../research/two-view-selection.json) · [two-view-inputs.json](../research/two-view-inputs.json)

1. ToCaDa 시나리오 2에서 배포처가 여백이나 해상도 저하를 알린 카메라는 통째로 제외했습니다. 남은 화면 중 960 × 540 좌표에서 높이 60 이하인 person 또는 human 주석이 가장 많은 두 카메라가 17과 24였습니다.
2. 시작 시각을 정수 초 단위로 바꿔 316개 구간을 검사했습니다. 각 구간은 두 화면에 공통인 15개 시점입니다. 시점마다 양쪽 중 더 적은 작은 상자 수를 최대 4개까지 더해 합계가 가장 큰 구간을 골랐습니다. 동점이면 두 화면 모두 2개 이상인 시점이 많은 구간, 그래도 같으면 먼저 시작하는 구간을 썼습니다. 선택된 **03:00~03:14**에서 두 화면 모두 2개 이상인 시점은 14개였습니다.
3. 해당 정수 초에 직접 표시됐고 완전히 보인다고 기록된 상자 중 면적이 양수인 것만 셌습니다. 주석 좌표를 두 배로 늘려 원본에 옮겼습니다. 시점 사이를 보간하거나 빈 분류를 채우지 않았고, 사람을 연결하거나 검출 결과로 시각을 조정하지 않았습니다.
4. 영상별 첫 표시 프레임을 기준으로 목표 시각에서 가장 가까운 프레임을 골랐습니다. 거리가 같으면 앞 프레임을 씁니다. 오차의 절댓값이 50ms를 넘으면 실험을 중단합니다. 아래 값은 각 영상 안에서 프레임을 고를 때의 오차입니다. 카메라 두 대가 물리적으로 동시에 노출됐는지는 확인할 수 없습니다.

| 카메라 | 시간 단위 | 최솟값 µs | 최댓값 µs | 절댓값 최대 µs |
| --- | ---: | ---: | ---: | ---: |
| F2C17 | 1/30000 | 0 | 0 | 0 |
| F2C24 | 1/30000 | 0 | 0 | 0 |

사진 한 장당 추론 횟수는 전체 1회, 좌우 절반 2회, 중앙 겹침 2회, 바둑판 9회입니다. 겹침 조건은 각각 너비의 9/16을 쓰며 가운데 1/8을 공유합니다. 검출 상자를 잘라낸 화면 안으로 제한한 뒤, 상자 중심이 담당하는 쪽에 있을 때만 남깁니다. 정중앙은 오른쪽 몫입니다. 9분할은 겹치지 않습니다. 각 조각은 640 × 640으로 입력합니다.

점수 하한 0.15, **0.35**, 0.51, 0.65에서 점수가 높은 검출부터 주석과 일대일로 연결했습니다. 겹침 비율(IoU)이 0.50 이상이어야 합니다. 전체 사람 주석에 먼저 대응시킨 뒤 작은 상자만 골랐습니다. 주 비교는 0.35에서 작은 상자를 대상으로 합니다. 짝이 없는 검출에는 주석에 빠진 사람도 있을 수 있어 미확인으로 남겼습니다. 정밀도, 사건 재현율, 시간당 오경보 수는 이 표에서 알 수 없습니다.

## 사진 한 장의 처리 시간

CPU 스레드 하나로 모델마다 두 번 예열한 뒤, 분할 순서를 바꾸면서 사진을 세 번씩 처리했습니다. 반복할 때마다 같은 예측이 나오는지 확인했습니다. 입력 준비부터 추론, 결과 해석, 좌표 복원까지 측정했습니다. 파일 읽기와 영상 디코딩, 정답 대조 시간은 제외했습니다. 다른 기기에서는 실행 시간이 달라질 수 있습니다.

한 칸은 같은 모델·분할·카메라에서 15장씩 세 번 처리한 45회 측정의 중앙값입니다. 총 3,780번의 모델 호출을 측정했고 예열 6회는 제외했습니다.

| 모델 · ms | 전체 ×1 | 좌우 ×2 | 겹침 ×2 | 9분할 ×9 |
| --- | ---: | ---: | ---: | ---: |
| 17 · YOLO11n | 23.0 | 46.9 | 47.1 | 204.8 |
| 17 · YOLO26s | 45.0 | 89.8 | 90.6 | 402.9 |
| 17 · RT-DETRv4-S | 79.6 | 159.3 | 159.7 | 714.0 |
| 24 · YOLO11n | 23.4 | 46.8 | 47.1 | 204.4 |
| 24 · YOLO26s | 45.3 | 90.6 | 90.8 | 401.3 |
| 24 · RT-DETRv4-S | 80.2 | 159.8 | 159.3 | 715.1 |

Darwin arm64 · Python 3.12.11 · OpenCV 4.12.0 · NumPy 2.2.6 · ONNX Runtime 1.32.0 · FFmpeg 8.1.1

## 사진과 모델 없이 표 검산하기

저장소 루트에서 Python 3.10 이상으로 실행합니다. 공개한 집계로 수치를 다시 계산하고 입력 목록의 해시와 저장된 결과를 확인합니다. 이 단계에서는 모델을 실행하지 않습니다.

수치 기록은 4비트 조합별로 상자 수만 보관합니다. 하위 비트부터 전체, 좌우, 겹침, 9분할에서의 일치 여부를 뜻합니다. 개별 위치는 남기지 않습니다. 모델 3개, 카메라 2대, 신뢰도 4개, 크기 2종, 분할 조합 6개로 288가지가 됩니다. 웹 화면에서 내려받는 CSV는 각 조건을 다시 15개 시점으로 나눈 4,320행입니다. CSV의 CPU 시간 두 열에는 해당 프레임을 세 번 처리한 시간의 중앙값을 마이크로초로 기록합니다. 앞의 처리 시간 표에는 카메라별 45회 측정의 중앙값을 사용했습니다.

[two-view-runs.json](../research/two-view-runs.json) · [verify_campus.py](../research/verify_campus.py) · [two-view-study.json](../outputs/two-view-study.json)

~~~sh
python3 research/verify_campus.py
python3 -m unittest -q test_campus
~~~

## 로컬에서 추론 다시 실행하기

먼저 이용 조건을 확인하세요. [모델 변환 안내](detector-trial.ko.md)를 따라 RT-DETRv4-S를 내보낸 뒤 Python 3.12 환경에 [CPU 실행 패키지](../research/aerial-requirements.txt)를 설치합니다. study 프로필은 브라우저 실행 파일과 모델을 내려받고 로컬에서 변환한 그래프를 확인합니다. 입력은 `work/` 아래 비공개 폴더에 두고 외부에 제공하지 마세요. 시간을 다시 잴 때는 새 폴더 이름을 씁니다.

FFmpeg와 FFprobe 명령을 사용할 수 있어야 하고 배포처가 HTTP 범위 요청을 지원해야 합니다. 선택한 압축 항목 두 개가 약 960MB이며 주석과 헤더를 추가로 받습니다. 여유 공간을 2GB 이상 확보하세요. CRC32, SHA-256, 프레임 시각과 디코딩한 BGR24 사진 30장의 해시를 확인합니다. 다르면 디코더 버전과 원본부터 점검하세요. 마지막 두 명령은 선택 사항입니다. Node.js로 작업 폴더에 미리보기를 만들고 배포한 이미지와 웹페이지의 해시를 대조합니다.

~~~sh
python offline.py prepare --profile study
python research/campus_source.py --prepare campus-run
python research/campus_source.py --check campus-run
python research/campus_frames.py --decode campus-run
python research/campus_trial.py --run campus-run
python research/verify_campus.py --run campus-run
node research/campus-previews.cjs --make campus-run
node research/campus-previews.cjs --check
~~~

[campus_source.py](../research/campus_source.py) · [campus_frames.py](../research/campus_frames.py) · [campus_trial.py](../research/campus_trial.py) · [campus-previews.cjs](../research/campus-previews.cjs)

## 짧은 관측 공백을 다룰 후속 실험 두 가지

두 가지 후속 실험의 절차를 정했습니다. 첫 실험은 자체 연결 규칙 다섯 가지를 비교합니다. 두 번째는 자체 복구 방식과 [Roboflow Trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1)의 다섯 구현을 비교합니다. 합성 입력으로 확인한 결과, 일부 구현은 처음부터 번호를 내지 않았습니다. 시작 시점에 번호를 낸 경우를 따로 집계하고, 첫 관측을 한 번 더 입력하는 모의 조건을 추가합니다. 둘 다 검출 결과만 사용하고 1초마다 초기화합니다. 위 표는 각 시점에서의 검출 결과를 담고 있습니다.

[one-second-plan.json](../research/one-second-plan.json) · [association-plan.json](../research/association-plan.json)

## 데이터·코드·가중치 이용 조건

Thierry Malon, Geoffrey Roman-Jimenez, Patrice Guyot, Sylvie Chambon, Vincent Charvillat, Alain Crouzil, André Péninon, Julien Pinquier, Florence Sèdes, Christine Sénac (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

배포처는 얼굴과 번호판에 흐림 처리를 했다고 기록했습니다. [제작진의 촬영·동의 설명](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/)도 확인할 수 있습니다. CC BY 4.0으로 제공하는 발췌본은 시나리오 2의 F2C17과 F2C24에서 1초 간격으로 15장씩 골랐습니다. 음성은 제외하고 960 × 540으로 줄인 뒤 각각 3열 5행으로 묶어 JPEG로 다시 압축했습니다. 캡처에는 이 사진과 자체 그래픽이 포함됩니다. 원본 영상, 개별 좌표, 사용자 기기의 파일 이름과 모델 가중치는 제공하지 않습니다.

[F2C17](../media/campus-17.jpg) · [F2C24](../media/campus-24.jpg) · [ToCaDa / 자료 검증](../research/scene-audit.ko.md)

프로젝트 코드는 [Apache-2.0](../LICENSE)입니다. 아래 YOLO 모델 배포처는 AGPL-3.0을 명시합니다. RT-DETRv4의 소스 코드는 Apache-2.0입니다. 체크포인트와 변환본의 이용 조건은 따로 확인하세요. 저장소와 데모 압축 파일에는 가중치를 넣지 않았습니다.

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292)

<!-- scale-bands -->
## 어느 크기에서 차이가 났을까요?

첫 추론 전에 사진 30장에 주석을 겹쳐 확인했습니다. 17번 카메라에서는 `fully_visible=1`로 적혀 있어도 차량 뒤로 일부만 보이는 사람이 있었습니다. 24번 카메라에서는 눈에 보이는 사람이 평가 주석에 빠져 있기도 했습니다. 사전에 정한 주석은 모두 유지하고 시각이나 위치를 보정하지 않았습니다.

[보충 실험의 사전 공개 기준 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/scale-strata-plan.json) · [scale_strata.py](../research/scale_strata.py) · [scale-strata.json](../outputs/scale-strata.json)

사진을 확인한 뒤 모델을 실행하기 전에 높이 구간 세 개를 정했습니다. h는 960 × 540 주석 좌표의 원래 높이입니다. 이것만으로 거리나 가림 정도를 판단할 수 없습니다. 점수 하한은 0.35입니다. 각 칸은 전체 화면 → 좌우 절반 → 중앙 겹침 순서의 일치 건수입니다. 17번에서 40을 초과하고 60 이하인 상자는 단 하나입니다.

**구간 경계에 걸린 주석 한 개**　사전 계획에서는 좌표를 배정밀도 부동소수점으로 읽어 24번 카메라의 주석 수를 20·18·7개로 기록했습니다. 보충 추론 직전 검사에서 차이를 발견해 실행을 멈췄습니다. 원문의 소수 좌표를 정확히 빼면 한 상자 높이가 20.000000000000001이고, 배정밀도로 변환한 좌표끼리 빼면 20이 됩니다. 아래 표는 원문의 소수 기준인 19·19·7개입니다. 데모의 높이별 차트에서 두 계산법을 전환하거나 36행짜리 CSV를 받을 수 있습니다. 계산법마다 18행씩 담았습니다. 각각 288칸을 별도로 검산했습니다. 24번의 합계 45개, 17번의 모든 수치와 주 비교 결과는 그대로입니다.

| 카메라 | 높이 | 주석 수 | YOLO11n | YOLO26s | RT-DETRv4-S |
| --- | ---: | ---: | ---: | ---: | ---: |
| F2C17 | 0 < h ≤ 20 | 26 | 0 → 2 → 1 | 0 → 2 → 3 | 12 → 11 → 12 |
| F2C17 | 20 < h ≤ 40 | 10 | 0 → 3 → 3 | 3 → 4 → 5 | 4 → 5 → 6 |
| F2C17 | 40 < h ≤ 60 | 1 | 0 → 1 → 1 | 1 → 1 → 0 | 1 → 1 → 1 |
| F2C24 | 0 < h ≤ 20 | 19 | 0 → 1 → 0 | 0 → 5 → 4 | 3 → 12 → 12 |
| F2C24 | 20 < h ≤ 40 | 19 | 0 → 11 → 13 | 10 → 19 → 19 | 18 → 19 → 19 |
| F2C24 | 40 < h ≤ 60 | 7 | 5 → 6 → 6 | 7 → 7 → 7 | 6 → 6 → 6 |

[![두 카메라의 주석 높이를 세 구간으로 나눈 실제 데모 차트](images/field-pair/campus-height.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)

보충 실험에서는 검증된 프레임으로 1,260회 더 추론했습니다. 큰 상자도 처음 주석과 대응할 때 포함하고, 그 뒤에 작은 상자만 나눴습니다. 세 구간을 더하면 점수 0.35의 작은 상자 집계 96칸이 모두 복원됩니다. 전처리와 채점을 따로 구현해 세 구간의 288칸도 전부 일치하는지 확인했습니다. CSV에는 3 × 3 분할 결과와 한쪽 방식만 맞힌 건수도 있습니다.

마지막 명령은 앞의 로컬 실험을 마친 뒤 같은 작업 폴더에 실행합니다.

~~~sh
python3 research/scale_strata.py
python3 research/scale_strata.py --csv
python3 -m unittest -q test_scale_strata
python research/scale_strata.py --run campus-run
~~~
<!-- /scale-bands -->

<!-- one-second -->
## 1초 추적 실험

**사전 측정 결과입니다.** 연출 영상을 계속 촬영한 상태에서 추적기에 전달하는 중간 관측만 인위적으로 뺐습니다. 실제 가림에 대한 평가에는 별도 영상이 필요합니다.

[1초 추적 비교 열기](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [실험 방법과 결과 보기](one-second.ko.md)
<!-- /one-second -->
