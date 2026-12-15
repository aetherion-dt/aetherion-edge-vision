# 안전모가 여덟 픽셀로 보인다면

[English](input-resolution.md) · [한국어](input-resolution.ko.md) · [日本語](input-resolution.ja.md)

[물체 크기 계산](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=scale&width=640&lang=ko) · [검출 상자 비교](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&lang=ko) · [프로젝트 소개](../README.ko.md)

사람의 윤곽이 선명해도 머리 부분은 몇 픽셀에 불과할 수 있습니다. 영상을 줄이면 안전모의 높이는 얼마나 남을까요? 같은 장면도 입력 처리 방식에 따라 검출 위치가 달라질까요? 두 질문은 **서로 다른 자료**로 살펴봤습니다. 두 실험 모두 실제 안전모 착용 여부를 판정하지 않습니다.

<a id="scale"></a>

## 영상을 줄이면 몇 픽셀이 남을까요?

안전모 주석의 높이 중앙값은 23입니다. 좌표계를 1920 × 1080으로 가정해 폭 640픽셀로 줄이면 **7.67픽셀**이 남습니다. 사람 주석의 중앙값 119를 같은 방법으로 줄이면 **39.67픽셀**입니다. 두 중앙값은 따로 계산했습니다. 특정 사람과 안전모를 연결하지 않았습니다.

![Chrome에서 안전모 높이의 중앙값, 영상 너비 8가지, 끝점 포함 여부에 따른 차이를 비교한 화면](images/cadence/scale.ko.jpg)

예시에서는 높이 8픽셀 미만인 안전모 주석과 24픽셀 미만인 사람 주석을 셌습니다. 분포를 살펴보기 위해 고른 기준입니다. 이 데이터에 검출 모델을 실행하지 않았습니다. 웹 화면에서 기준 높이를 바꾸거나 파일별로 확인할 수 있습니다.

| 영상 너비 | 안전모 8픽셀 미만 · 전체 2,245,512행 | 사람 24픽셀 미만 · 전체 2,004,306행 |
|---:|---:|---:|
| 320 | 2,209,373 (98.39%) | 1,330,770 (66.40%) |
| 512 | 1,645,564 (73.28%) | 455,574 (22.73%) |
| 640 | 1,143,908 (50.94%) | 205,396 (10.25%) |
| 960 | 270,969 (12.07%) | 23,910 (1.19%) |
| 1280 | 32,421 (1.44%) | 4,041 (0.20%) |

**계산 방식에 따라 얼마나 달라질까요?** `(아래 좌표 − 위 좌표) × 영상 너비 / 1920`을 반올림하기 전에 비교합니다. 정확히 8픽셀이면 ‘8픽셀 미만’에 포함하지 않습니다. 같은 행에서 아래쪽 끝 픽셀까지 세면 50.94%가 46.22%(1,037,959행)로 바뀝니다. 원래 방식으로 구한 파일별 비율을 단순 평균하면 52.61%입니다. 9개 파일의 비율은 37.67~71.01%입니다. 파일 수를 독립된 현장 수로 해석할 수는 없습니다.

너비는 종횡비를 유지한 실제 영상 영역을 기준으로 합니다. 여백을 늘려도 세부 정보가 늘지 않습니다. 960픽셀을 거쳐 최종 입력을 640픽셀로 줄이면 실제 입력 폭은 640픽셀입니다. 이 계산을 바탕으로 큰 입력이나 부분 확대를 시험할 때는 확대 범위 밖의 누락과 처리 지연도 함께 재야 합니다.

### 서로 다른 세 가지 집계

[Chengfeng Wu와 Khalid Mosalam의 SARD v1](https://zenodo.org/records/23457780)은 2026년 10월 18일 공개됐습니다. Zenodo 레코드 23457780, 메타데이터 수정 번호 6, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)입니다. 행을 선별하고 개수를 센 뒤 크기를 환산했습니다. 그래프와 캡처에는 이 집계만 담았습니다. SARD 영상, 개별 좌표, 식별자, 특징 벡터는 배포하지 않습니다.

| 출처 | 집계 단위 | 집계값 |
|---|---|---|
| 배포처의 보충 데이터 설명 | 주석이 달린 프레임과 사람 상자 | 67,098프레임, 사람 상자 1,018,232개 |
| 주석 텍스트 파일 9개 | 종류와 좌표가 있는 행 | 총 6,705,147행, 그중 사람 2,004,313행 |
| 텍스트 색인 | 파일명과 첫 번째 정수의 조합 | 서로 다른 조합 1,452,025개, 그중 사람 주석이 2행 이상인 조합 521,518개 |
| 특징 파일의 메타데이터 | 숫자 하나로 기록된 항목만 확인 | 요청한 프레임의 합계 75,965개. 완료로 표시된 7개 파일의 디코딩 합계는 60,740개. 2개 파일은 디코딩 수 미기재 |

공개 정보만으로는 차이의 원인을 확인할 수 없었습니다. 텍스트 색인을 영상 프레임이나 특징 파일에 연결하지 않았습니다. 관측된 좌표 범위를 바탕으로 마지막 네 값을 왼쪽, 위, 오른쪽, 아래 좌표로 해석했습니다. 면적이 양수이고 좌표가 범위 안에 있어야 한다는 조건으로 안전모 10행, 사람 7행을 제외했습니다. 같은 색인과 종류에서 좌표가 완전히 겹친 안전모 2행과 사람 1행은 그대로 셌습니다. 이 중복만으로 집계 차이는 설명되지 않습니다. 차이를 처음 확인한 뒤 설계한 탐색적 점검입니다.

[가정과 압축파일 해시](../research/site-scale-plan.json) · [집계 JSON](../outputs/site-scale.json) · [집계 코드](../research/site_scale.py)

<a id="video"></a>

## 같은 모델이 같은 장면에서 같은 상자를 찾을까요?

두 번째 실험에는 별도 이용 조건을 확인한 영상 6편을 썼습니다. 발췌본의 2초와 4초 지점에서 모델과 점수 기준을 고정하고 입력 과정만 바꿨습니다. 공사장 두 곳과 역 통로, 창고 주변은 **사람**, 주차장 두 곳은 **차량**을 대상으로 삼았습니다. 차량에는 승용차, 버스, 트럭, 이륜차가 포함됩니다. 연기가 보이는 두 영상에서도 화재 감지 성능은 평가하지 않았습니다. 12개 관측은 이전에 살펴본 원본 6편에서 골랐고, 이번 비교를 위한 정답 주석은 없습니다.

[![런던 공사장 2초 지점에서 원본과 공개본을 입력했을 때 검출한 상자를 대조하는 화면. 두 배경 모두 같은 공개본 프레임입니다.](images/cadence/video.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=ko)

*Chrome에서 직접 캡처했습니다. [Acabashi의 원본](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm)을 줄이고 검출 상자를 표시했습니다. 이 캡처에는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)이 적용됩니다.*

**압축하기 전에도 상자 수가 바뀝니다.** 런던 공사장 2초 지점에서 [YOLO26s, 기준 0.35](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-viewport&lang=ko)는 960 × 540 캔버스를 거치면서 사람 상자가 3개에서 1개로 줄었습니다. 그 뒤 각 단계에서도 1개씩 나왔습니다. 같은 프레임에서 [RT-DETRv4-S, 기준 0.51](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=rtv451&pair=fit-replica&lang=ko)은 축소한 뒤에도 2개가 나왔고, H.264로 압축했다가 복원했을 때 1개로 줄었습니다. 모두 한 프레임의 예측값입니다. 이 장면의 실제 인원수에는 정답 주석이 없습니다.

**개수가 같아도 같은 물체를 찾았다고 볼 수 없습니다.** [주차장 4초 지점](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=80&net=scale35&pair=direct-viewport&lang=ko)을 열어 보세요. YOLO26s의 차량 상자는 양쪽에 27개씩이지만 종류와 겹침 기준을 모두 충족한 쌍은 26개입니다. 원본 직접 입력과 공개본의 검출 수가 달라진 프레임은 12개 중 YOLO26s(0.35)에서 9개, RT-DETRv4-S(0.51)에서 8개였습니다. 창고 영상의 두 시점에서는 두 입력 방식 모두 시험한 모든 점수 기준에서 사람 상자가 없었습니다. 상자 수가 같다는 사실만으로 맞게 검출했는지는 판정할 수 없습니다.

**입력 검증** · Chrome 159.0.8154.59, ONNX Runtime Web 1.22.0, WASM, FFmpeg 8.1.1을 사용했습니다. 입력을 기록한 워커의 추론 144회(12프레임 × 6경로 × 2모델)는 수정하지 않은 워커의 대조 결과와 모두 일치했습니다. RT-DETRv4-S의 두 번째 점수 기준은 같은 예측에 적용합니다. 6편 모두 재인코딩 후 복원한 YUV 값이 모든 프레임에서 공개본과 일치했습니다. 밝기 차이가 지정한 시점에서만 가장 작았던 경우는 12개 중 11개였습니다. [주차장 2초 지점](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=parking&tick=40&net=rtv435&pair=direct-shipped&lang=ko)은 다음 프레임(+50ms)의 차이가 0.954201로 지정 시점의 0.955608보다 조금 작았습니다. 원래 시점을 유지하고 주의 표시를 붙였습니다.

### 입력 단계별 비교 결과

숫자 열의 처음 네 칸은 **프레임 수**입니다. 가로로 더하면 12가 됩니다. 그다음 칸은 12프레임에서 짝을 이룬 상자 쌍과 각 쪽에만 남은 상자 수입니다. 마지막 열은 640 × 640 RGB 입력 전체에서 채널별 값(0~255)의 절대 차이를 평균한 값입니다. 각 모델 안에서만 비교했습니다.

#### [YOLO26s · 0.35](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=scale35&pair=direct-shipped&lang=ko)

| A → B | 전부 대응 | 양쪽 없음 | 같은 수, 짝 누락 | 개수 다름 | 쌍 / A만 / B만 | RGB 평균 절대 차이 |
|---|---:|---:|---:|---:|---:|---:|
| direct → viewport | 2 | 2 | 2 | 6 | 107 / 10 / 2 | 12.279 |
| viewport → fit | 5 | 2 | 1 | 4 | 106 / 3 / 3 | 1.547 |
| fit → replica | 9 | 2 | 0 | 1 | 108 / 1 / 0 | 0.775 |
| replica → shipped | 10 | 2 | 0 | 0 | 108 / 0 / 0 | 0.000 |
| direct → shipped | 1 | 2 | 0 | 9 | 106 / 11 / 2 | 13.666 |
| direct → crop | 1 | 4 | 2 | 5 | 39 / 5 / 30 | — |

#### [RT-DETRv4-S · 0.51](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=rtv451&pair=direct-shipped&lang=ko)

| A → B | 전부 대응 | 양쪽 없음 | 같은 수, 짝 누락 | 개수 다름 | 쌍 / A만 / B만 | RGB 평균 절대 차이 |
|---|---:|---:|---:|---:|---:|---:|
| direct → viewport | 4 | 2 | 1 | 5 | 88 / 3 / 11 | 17.862 |
| viewport → fit | 7 | 2 | 0 | 3 | 98 / 1 / 3 | 2.771 |
| fit → replica | 5 | 2 | 1 | 4 | 96 / 5 / 1 | 1.398 |
| replica → shipped | 10 | 2 | 0 | 0 | 97 / 0 / 0 | 0.000 |
| direct → shipped | 2 | 2 | 0 | 8 | 85 / 6 / 12 | 20.439 |
| direct → crop | 1 | 4 | 0 | 7 | 37 / 2 / 30 | — |

#### [RT-DETRv4-S · 0.35](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=video&clip=works&tick=40&net=rtv435&pair=direct-shipped&lang=ko)

| A → B | 전부 대응 | 양쪽 없음 | 같은 수, 짝 누락 | 개수 다름 | 쌍 / A만 / B만 | RGB 평균 절대 차이 |
|---|---:|---:|---:|---:|---:|---:|
| direct → viewport | 2 | 2 | 0 | 8 | 144 / 7 / 10 | 17.862 |
| viewport → fit | 5 | 2 | 1 | 4 | 149 / 5 / 2 | 2.771 |
| fit → replica | 3 | 2 | 1 | 6 | 144 / 7 / 2 | 1.398 |
| replica → shipped | 10 | 2 | 0 | 0 | 146 / 0 / 0 | 0.000 |
| direct → shipped | 2 | 2 | 1 | 7 | 141 / 10 / 5 | 20.439 |
| direct → crop | 1 | 4 | 1 | 6 | 56 / 9 / 20 | — |

### 비교 화면을 읽는 법

기본 화면은 Chrome에서 **미리 계산한 결과**입니다. 두 화면의 배경은 공개 MP4의 같은 프레임입니다. 검출 위치와 종류, 점수만 선택한 입력 방식에서 가져옵니다. 실선 상자끼리는 같은 P 번호로 짝을 표시합니다. A 또는 B로 시작하는 점선 상자에는 짝이 없습니다. 번호를 고르면 양쪽의 같은 부분을 확대합니다. 화면 확대는 모델 입력에 영향을 주지 않습니다.

**이 프레임 직접 실행**을 누르면 YOLO26s와 ONNX Runtime Web을 필요할 때 불러옵니다. A는 공개본을 FFmpeg로 디코딩해 미리 계산한 결과입니다. B는 브라우저가 디코딩한 프레임에 같은 모델을 WebAssembly로 실행한 결과입니다. WebCodecs로 표시 시각을 확인할 수 없는 경우에는 탐색 위치만 확인했다는 안내를 띄웁니다. 색 처리와 실행 환경에 따라 차이가 날 수 있습니다. 프레임을 업로드하지 않으며 한 번 실행할 때마다 워커를 종료합니다. 로컬 연구 환경에서는 직접 변환한 RT-DETRv4-S도 실행할 수 있습니다. 12프레임 표와 CSV, 공유 링크는 항상 저장된 결과를 기준으로 합니다.

### 단계별로 달라지는 것

| A → B | 달라지는 단계 |
|---|---|
| direct → viewport | 모델 입력 크기로 바꾸기 전 960 × 540 크기의 Chrome RGB 캔버스를 거칩니다. |
| viewport → fit | 캔버스 대신 FFmpeg로 YUV420 영상을 쌍삼차 보간해 줄입니다. 보간법, 색 변환, 여백, 반올림이 함께 달라질 수 있습니다. |
| fit → replica | 크기를 줄인 발췌 영상 전체를 H.264로 인코딩한 뒤 다시 디코딩합니다. 이 조건에서 한 차례 압축과 복원을 거친 영향만 분리합니다. |
| replica → shipped | 새로 인코딩한 결과와 공개 MP4를 비교합니다. 디코딩한 모든 프레임의 YUV가 같을 때만 동일하게 재현됐다고 봅니다. |
| direct → shipped | 처음과 마지막을 비교합니다. 여러 단계의 변화가 함께 반영됩니다. |
| direct → crop | 가로와 세로의 중앙 절반만 입력합니다. 양쪽 모두 중심점이 안에 있는 상자만 남기고 경계에서 자릅니다. 바깥 75%를 제외하며 픽셀 차이는 비교하지 않습니다. |

20fps 기준으로 프레임을 고른 뒤, 색 행렬에 BT.709가 표시돼 있으면 그 값을 쓰고 정보가 없으면 BT.601을 가정했습니다. 지정한 프레임과 공개본의 −100, −50, 0, +50, +100ms 위치를 밝기 성분의 평균 절대 차이로 비교합니다. 최솟값이 겹치거나 이웃 프레임이 더 비슷하면 정렬 주의를 표시합니다. 일치율을 높이려고 시점을 옮기지 않습니다.

정규화 직전의 640 × 640 RGB 값을 비교합니다. YOLO26s는 비율을 유지하고 여백을 채웁니다. RT-DETRv4-S는 입력을 정사각형으로 늘립니다. 한 채널이라도 값이 다르면 해당 픽셀이 바뀐 것으로 셉니다. 평균 절대 차이는 채널별 절대 차이의 합을 픽셀 수의 세 배로 나눈 값입니다. 여백 제외 옵션은 960 × 540 입력에서 실제 영상 영역을 모델 입력 좌표로 옮겨 사용합니다. 세로 영상에서는 304 × 540이 실제 영상입니다. [저장된 관측값](../outputs/video-inputs.json)에 경로별 픽셀 해시와 워커 대조 결과가 있습니다.

상자 위치는 여백을 제외한 원본 좌표로 환산했습니다. 같은 종류 안에서 교집합 면적을 합집합 면적으로 나눈 비율(IoU)이 큰 순서대로 **IoU 0.50 이상**인 쌍을 고릅니다. 동률이면 A, B의 상자 순번 순으로 정하며 한 상자를 두 번 쓰지 않습니다. 전부 대응, 양쪽 모두 없음, 개수는 같지만 일부 짝 없음, 개수 다름을 구분했습니다. 양쪽에 상자가 없어도 장면에 대상이 없다고 단정할 수 없습니다.

### 원본 영상 없이 집계 재현하기

저장소 최상위에서 Python 3.12로 실행합니다. 아래 명령은 공개한 수치와 로컬 출처 장부를 읽고 코드와 영상의 해시를 검증한 뒤 216개 프레임 비교를 다시 계산합니다. 웹 데모를 보거나 이 집계를 재현하는 데에는 SARD 압축파일이 필요하지 않습니다.

~~~sh
mkdir -p work/input-lab
python3 research/video_input_report.py outputs/video-inputs.json work/input-lab/verified.json
cmp outputs/video-agreement.json work/input-lab/verified.json
python3 -m unittest test_prepare_inputs test_video_input_report
~~~

**물체 크기**를 처음부터 집계하려면 NumPy와 curl이 필요합니다. 첫 명령으로 네트워크 연결 없이 파일 목록을 봅니다. 선택 사항인 `--fetch`는 배포처 메타데이터를 확인한 뒤 ZIP 파일 2개(146,884,104바이트)만 받습니다. SHA-256을 검증하고 Git에서 제외된 `work/` 아래에 보관합니다. 디스크에 압축을 풀지 않습니다.

~~~sh
python3 research/prepare_inputs.py scale
python3 research/prepare_inputs.py scale --fetch
python3 research/prepare_inputs.py scale --check
python3 research/site_scale.py work/input-lab/scale/frame_by_frame_annotations.zip work/input-lab/scale/supplementset.zip work/input-lab/site-scale.json
cmp outputs/site-scale.json work/input-lab/site-scale.json
python3 -m unittest test_site_scale
~~~

### Chrome 워커로 다시 추론하기

검출을 다시 실행하려면 [로컬 연구 환경](detector-trial.ko.md)의 RT-DETRv4 변환 단계까지 진행하고 `study` 프로필을 준비해 서버를 실행합니다. COCO 실험은 건너뜁니다. libx264가 포함된 FFmpeg와 ffprobe, NumPy와 Pillow가 설치된 Python, Node.js, Chrome, `playwright-core`가 필요합니다. 선택 사항인 영상 다운로드는 645,620,210바이트입니다. 런던 영상은 원본의 **첫 30,000,001바이트**만 고정했습니다. 준비 도구는 이 범위만 요청하고 전체 파일이 반환되면 중단합니다. 공개 영상은 처음 8초를 발췌했습니다. 원본을 업로드하지 않습니다.

~~~sh
python offline.py prepare --profile study
python offline.py serve --profile study --port 8787
~~~

같은 환경을 연 별도 터미널에서 매번 새로운 출력 파일명을 지정합니다. 측정 중에는 선택한 포트의 루프백 요청만 허용합니다. Python이 디코딩한 프레임은 메모리로 전달합니다. 한 워커에서 모델 입력 바이트를 기록하고, 다른 워커에서 수정하지 않은 앱 코드를 실행해 검출 상자가 일치하는지 확인합니다. FFmpeg 빌드에 따라 재인코딩 결과가 달라질 수 있으므로 차이를 그대로 기록합니다.

~~~sh
python research/prepare_inputs.py video
python research/prepare_inputs.py video --fetch
python research/prepare_inputs.py video --check
PYTHON="$(command -v python)" node research/video-inputs.cjs http://127.0.0.1:8787/ work/input-lab/video work/input-lab/run-01.json
python research/video_input_report.py work/input-lab/run-01.json work/input-lab/comparison-01.json
node research/check-video-inputs.cjs http://127.0.0.1:8787/ --offline-inference
node research/check-site-scale.cjs http://127.0.0.1:8787/
~~~

### 출처와 이용 조건

직접 작성한 코드는 [프로젝트 라이선스](../LICENSE)를 따릅니다. 발췌 시간, 저자, 가공 내역과 재사용 조건은 [영상 출처](../media/SOURCES.ko.md)와 [장부](../media/provenance.json)에 있습니다. 영상과 모델 가중치에는 각각 별도 조건이 적용됩니다. [YOLO26s 변환본](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5)의 표기 조건은 AGPL-3.0입니다. RT-DETRv4 가중치를 받기 전에 [원본과 변환 안내](detector-trial.ko.md)를 확인하세요. 이 저장소에는 두 모델의 가중치가 들어 있지 않습니다.

| 발췌본 | 제작자 | 원본 이용 조건 |
|---|---|---|
| [works](../media/works.mp4) | Acabashi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [mdina](../media/mdina.mp4) | Frank Vincentz | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [hall](../media/hall.mp4) | Slleong | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [warehouse](../media/warehouse.mp4) | Huangdan2060 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| [parking](../media/parking.mp4) | Supercircuits | [Public domain](../media/SOURCES.ko.md) |
| [windsor](../media/windsor.mp4) | Marius Nilsen | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

[실험 계획](../research/video-input-plan.json) · [프레임 추출](../research/video_input_frames.py) · [Chrome 측정](../research/video-inputs.cjs) · [상자 대응 코드](../research/video_input_report.py) · [결과](../outputs/video-agreement.json) · [채널 갱신 비교](channel-cadence.ko.md)
