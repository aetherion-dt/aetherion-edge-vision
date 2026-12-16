# 어떤 장면을 먼저 살펴볼까요?

[English](scene-audit.md) · [한국어](scene-audit.ko.md) · [日本語](scene-audit.ja.md)

산업현장 장면표에서 이미지 수를 기재하고 사람이 두 명 이상인 행은 **68개**였습니다. 캠퍼스 자료에서는 배포처의 예외 목록을 적용하고 남은 카메라 파일 **35개 중 19개**에서 사람 항목 두 개 이상과 자동차 항목의 시간이 겹쳤습니다. 원본 검토 순서를 정하는 데 쓰는 수치입니다. 독립 평가에 새로 등록한 영상은 **0편**입니다.

[![산업현장 장면표와 캠퍼스 시나리오 두 건의 주석에서 검토 후보를 걸러 보는 실제 화면](../docs/images/field-intake/source.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0#source-audit)

[화면에서 직접 확인](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0#source-audit) · [JSON](../outputs/scene-index.json) · [등록 절차](field-intake.ko.md)

## 장면표에서 개인의 안전모 착용 여부까지 알 수 있을까요?

| 환경 | 전체 행 | 이미지 수 기재 | 2명 이상 | 안전모 예 | 안전모 아니요 | 방해 요인 | 이미지¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [전체](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0#source-audit) | 136 | 110 | 68 | 31 | 37 | 12 | 12135 |
| [건설현장](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=site&campus=all&limited=0#source-audit) | 62 | 62 | 42 | 28 | 14 | 0 | 5835 |
| [작업장](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=workshop&campus=all&limited=0#source-audit) | 74 | 48 | 26 | 3 | 23 | 12 | 6300 |

¹ 이미지 합계는 한 명만 나온 장면까지 포함해 이미지 수가 양수인 모든 행을 더한 값입니다. 첫 시트의 6~141행 가운데 Q열이 대시인 행은 수량 집계에서 제외했습니다. 그다음 F열이 2 이상인 행에 한해 안전모 항목(N열)과 화면 방해 요인(P열)을 셌습니다. P열이 `no`가 아닌 경우에만 방해 요인이 있다고 집계했습니다. 작업장에서는 12개 행이 해당합니다. 장면의 안전모 항목만으로 개인별 착용 여부, 미착용 인원, 유효한 영상 길이, 촬영 장소 수는 알 수 없습니다.

## 두 시나리오를 담은 카메라 파일 49개

| 범위 | 파일 | 객체 행 | 분류 공란 | 사람 항목 | 자동차 항목 | 2개 겹침¹ | 자동차 포함¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [시나리오 1 · 전체](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=first&limited=1#source-audit) | 25 | 412 | 338 | 31 | 26 | 3 | 3 |
| [시나리오 2 · 전체](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=second&limited=1#source-audit) | 24 | 633 | 2 | 256 | 288 | 22 | 22 |
| [합계 · 전체](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=1#source-audit) | 49 | 1045 | 340 | 287 | 314 | 25 | 25 |
| [시나리오 1 · 예외 제외](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=first&limited=0#source-audit) | 17 | 268 | 195 | 31 | 26 | 3 | 3 |
| [시나리오 2 · 예외 제외](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=second&limited=0#source-audit) | 18 | 472 | 1 | 181 | 226 | 16 | 16 |
| [합계 · 예외 제외](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0#source-audit) | 35 | 740 | 196 | 212 | 252 | 19 | 19 |

¹ 마지막 두 열의 단위는 **카메라 파일**입니다. 파일 안에서 `visualObj`의 각 항목과 `visible_times`를 읽었습니다. 앞뒤 공백과 영문 대소문자 차이를 무시하고 `person`과 `human`을 사람, `car`만 자동차로 셌습니다. 한 항목 안에서 겹치는 구간은 합쳤습니다. 사람 항목 둘 이상의 시간이 겹친 파일, 그때 자동차 항목도 겹친 파일을 각각 한 번씩 셌습니다. 끝점이 닿기만 하면 제외했습니다. 서로 다른 사람이 몇 명인지, 함께 있었던 시간이 얼마나 긴지는 이 표에서 알 수 없습니다.

첫 시나리오는 분류명이 **412개 중 338개**, 두 번째는 **633개 중 2개**가 비어 있습니다. 옷차림, 외모, 이름, 다른 카메라, 모델 출력으로 공란을 채우지 않았습니다. 두 시나리오의 차이에는 주석 작성 방식의 영향이 섞일 수 있습니다.

두 시나리오는 같은 캠퍼스에서 촬영했습니다. 주차장, 통로, 건물과 그 밖의 장소가 포함되고 여러 카메라에 같은 행동이 담길 수 있습니다. 다른 카메라의 사람을 연결하지 않고 시나리오별로 따로 집계했습니다. 배포처가 낮은 촬영 해상도나 검은 화면 보충 이력을 밝힌 경우에는 파일 전체를 제외했습니다. 한 파일이 두 조건에 해당해도 한 번만 빼면 각각 8개, 6개가 빠집니다. 두 번째 시나리오의 1번 카메라는 애초에 배포되지 않았습니다. [제외 목록](scene-plan.json)

## 작업자 추적과 복도 자료

작업자 추적 자료는 MP4 16개에 서로 다른 MD5 값이 14개입니다. 두 체크섬이 각각 두 번 나타납니다. 독립적인 원본이 14개라는 뜻으로 해석할 수 없습니다. 복도 자료는 목록만 검토했습니다. 배포 항목에는 CC BY 4.0이 표시되며 저자는 연구 목적을 별도로 명시했습니다. 영상의 재배포 가능 여부는 유보했습니다.

## 두 카메라 후속 실험의 선정 기록

영상을 나눠 처리하면 작게 찍힌 사람의 상자와 일치한 검출 수가 두 카메라에서 같은 방향으로 달라질까요? 주차장 실험 결과와 예외 카메라 목록, 주석 분포를 확인하고 선정 규칙을 로컬에서 먼저 고정했습니다. 이어 시작 시점 316개를 비교하고 두 카메라의 영상을 읽기 전에 선택 결과를 기록했습니다. 작게 보이는 사람이 많은 구간을 의도적으로 고른 개발용 실험입니다. 한 장소의 연출 장면을 씁니다.

시나리오 2의 **F2C17**과 **F2C24**에서 180초부터 195초 직전까지 1초씩 간격을 두고 비교합니다. 960 × 540 주석 좌표에서 전신이 보이고 높이가 60 이하인 사람 상자는 각각 37개와 45개입니다. 15개 시점 중 14개에서 두 카메라 모두 해당 상자가 두 개 이상이었습니다. 같은 사람도 시각과 카메라가 바뀌면 다시 세므로 82개는 상자 수입니다.

추론 전에 두 원본의 크기, 시각, 상자 위치가 맞는지 확인합니다. 한쪽만 확인되면 비교를 보류하고 원인을 적습니다. 주석에 없는 사람도 있을 수 있어 짝을 찾지 못한 검출은 미확인으로 둡니다.

[선정 규칙](two-view-plan.json) · [시점별 상자 수](two-view-selection.json)

SHA-256　`55584a08df9d8312a33f2654c18244158de4718ad414bc980aac72b0cc4693dc`

## 집계 재현

처음 두 명령은 Python 3.10 이상에서 저장한 집계와 합성 예시를 점검합니다. 마지막 명령은 curl로 Zenodo 배포 목록 네 건과 부속 파일 세 개를 받습니다. 부속 파일 합계는 목록을 제외하고 402,089바이트입니다. 해시를 확인하고 메모리에서 표를 다시 계산합니다. 영상·음성·사진은 받지 않습니다. 자료 구조를 살펴본 뒤 정한 기술 통계이며 별도의 사전 등록 평가는 진행하지 않았습니다.

~~~sh
python3 research/scene_scan.py
python3 -m unittest -q test_scene_scan
python3 research/scene_scan.py --remote
~~~

## 출처와 가공 범위

1. Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · CC BY-SA 4.0.
2. Thierry Malon et al. (2018). [Toulouse Campus Surveillance Dataset, 2.0.0](https://zenodo.org/records/3697806) · [10.5281/zenodo.3697806](https://doi.org/10.5281/zenodo.3697806) · [ACM SIGMM](https://records.sigmm.org/2020/03/05/dataset-column-tocada-dataset-with-multi-viewpoint-synchronized-videos/) · CC BY 4.0.
3. Eirini Konstantinou, Joan Lasenby, Ioannis Brilakis (2018). [Adaptive Computer Vision-Based 2D Tracking of Workers in Complex Environments, v1](https://zenodo.org/records/1218695) · [10.5281/zenodo.1218695](https://doi.org/10.5281/zenodo.1218695) · CC BY 4.0.
4. Sepehr Honarparvar (2025). [GICEDCAM sample datasets, 1.0](https://zenodo.org/records/15817431) · [10.5281/zenodo.15817431](https://doi.org/10.5281/zenodo.15817431) · [GICEDCam, Sensors](https://doi.org/10.3390/s25175331) · CC BY 4.0.

첫 번째 자료의 장면표를 환경별로 다시 묶고 수량을 계산했습니다. 이 가공 표에는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 적용합니다. 캠퍼스 집계는 두 번째 자료의 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 주석을 사용했습니다. 코드는 [Apache-2.0](../LICENSE)입니다. 이 집계에는 원본 장면표·주석 압축 파일, 영상·음성, 개인 식별 정보, 개별 경계 상자, 모델 가중치를 싣지 않았습니다.

<!-- construction-labels -->
[작게 찍힌 사람이 둘 이상으로 표시된 사진은 몇 장일까요?](site-labels.ko.md) · [경계 조건 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=strict#source-audit)
<!-- /construction-labels -->

## 1초 구간의 추적 연속성 실험

같은 사람이 1초 간격의 두 시점에 연속으로 표시된 쌍을 셌습니다. 두 시점 모두 주석에 가려진 부분이 없다고 적혀 있고, 인물 상자의 높이가 화면 높이의 1/9 이하인 경우만 골랐습니다. **카메라 17에 32쌍, 카메라 24에 29쌍**이 있으며 한 사람이 여러 쌍에 포함될 수 있습니다. 이 개수는 사전에 확인했고 영상을 받거나 모델을 실행하기 전에 절차를 고정했습니다.

초당 5장으로 관찰하며 중간 관측을 0~4개씩 제거합니다. 동일 검출을 다섯 연결 방식에 입력하고 매초 초기화합니다. 주 질문은 0.8초 공백에서 복구 기능이 다른 주석 상자에 잘못 이어지는 경우를 늘리지 않으면서 원래 연결을 더 유지하는지입니다. 시간 순서와 역순의 연결이 일치해야 남기는 조건도 따로 봅니다. 인위적인 관측 누락을 실제 가림으로 해석하지 않습니다. 개인 식별자, 좌표, 추가 사진이나 카메라 간 연결 정보는 공개하지 않습니다.

[one-second-plan.json](one-second-plan.json) · SHA-256　`3b61803c0a0678132c3d6daeb9d0bb34231805bb5ab6e89003a629f87e7f9e8a`

<!-- field-pair -->
## 두 카메라와 산업현장 9개 장면

자료의 목록과 주석을 확인한 뒤, 미리 고른 산업현장 사진 9장과 캠퍼스 카메라 두 대를 각각 평가했습니다. 선정 목록은 그대로 유지했습니다. 탐색용 자료는 독립 현장 평가나 무사건 시간 집계에 넣지 않았습니다.

[사진을 나누면 두 카메라에서 모두 사람을 더 찾을까요?](../docs/two-views.ko.md) · [산업현장 9개 장면의 사람 검출과 안전모 신호](../docs/site-trial.ko.md) · [원본 출처와 변경 내용](../media/SOURCES.ko.md#field-pair-credits)
<!-- /field-pair -->
