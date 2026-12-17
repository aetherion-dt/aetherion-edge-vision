# 공개 영상의 출처와 평가 이력

[English](data-manifest.md) · [한국어](data-manifest.ko.md) · [日本語](data-manifest.ja.md)

[집계 방식 바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko#field-check) · [등록·분리·독립 검토 절차](field-intake.ko.md)


**2026년 12월 17일 · 개발용 추가 자료.** [안전모 확대 비교](../docs/focus.ko.md)에 교량 공사 영상 12초와 사진 2장을 추가했습니다. 기존 자료실과 합하면 영상은 41편, 원본은 37개, 연관 그룹은 31개입니다. 사진 2장과 선정 과정에서 살펴본 다른 원본 4개도 독립 평가에서 제외했습니다. 새 평가에 등록된 영상은 없습니다.

[SHA-256](../media/focus-sources.json) · [세 자료의 원본과 이용 조건](../media/SOURCES.ko.md#focus) · [JSON](../outputs/field-candidates.json)

아래 기존 자료실 기록은 당시 집계로 유지합니다.

**2026년 12월 16일 · 개발용 사진.** Alexandros Vasileiadis, Antonis Savva, Christos Kyrkou의 [Aerial Dataset for Car and Person Detection v1](https://zenodo.org/records/21216709)에서 촬영분 11개의 첫 JPEG를 한 장씩 골랐습니다. 원본은 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)입니다. [주차장 사진 11장 실험](../docs/parking-aerial.ko.md)은 프레임 번호, 해시, 개수, 비교 결과를 공개합니다. 기존 영상 40편에 추가한 영상은 없습니다. 주석 압축 파일과 사진 11장은 로컬에 보관합니다. [SHA-256](../outputs/aerial-inputs.json) · [DOI](https://doi.org/10.5281/zenodo.21216709)

2026년 12월 15일 검토 · [영상별 기록](../media/provenance.json) · [저작자 및 이용 조건](../media/SOURCES.ko.md) · [평가 계획](validation-protocol.ko.md)

**클립 40편은 모두 이미 검토한 자료입니다.** 데모와 재현 실험에 쓰며, 새 현장에서의 성능을 입증하는 평가에서는 제외합니다. [라이브러리](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko)에서 각 장면의 원본과 관련 클립을 확인할 수 있습니다.

| 항목 | 확인한 범위 |
|---|---|
| 재생 파일 | 총 312.55초, 960×540, 20fps, H.264 무음. MP4 40개와 미리보기 40개의 SHA-256을 기록했습니다. |
| 원본 36개 | Wikimedia Commons 29개, GMDCSA-24 6개, Zenodo의 UHD 데이터셋 1개입니다. 서로 다른 구간을 발췌하거나 두 영상을 합친 경우가 있습니다. |
| 관련 영상 30개 그룹 | 원본, 촬영 장소, 데이터셋의 참여자 구분, 합성 관계 가운데 하나라도 겹치면 연결했습니다. 원본 10개에는 장소를 배정하지 않았습니다. 그룹 수로 독립 현장 수를 추산할 수 없습니다. |
| 원본 검증 | 35개는 전체 파일을 확인했습니다. `works`는 [원본](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) 298,529,662바이트 중 앞 30,000,001바이트를 서버 응답과 대조했습니다. `verifiedSHA256`은 `verifiedBytes`만큼의 해시입니다. |

추가한 네 편의 이용 조건은 [원거리 영상 출처](../media/SOURCES.ko.md#distance)에 정리했습니다. 공항 통로는 이동 촬영, 주차장은 드론 촬영으로 고정 카메라와 시점이 다릅니다. 어떤 조건에서 검출이 어려운지 살펴보는 용도입니다. 기존 SigLIP 장면 검색은 처음 선정한 16편을 대상으로 합니다.

예를 들어 `deck`과 `platform`은 같은 파일의 다른 구간입니다. 두 영상은 같은 공사장에서 촬영한 `works`, `rig`, `crane`과도 한 그룹입니다. `roof`와 `facade`, `crowd`와 `crossing` 역시 각각 같은 원본에서 나왔습니다. `paired`는 한 참여자가 연기한 낙상과 물건 줍기를 나란히 배치한 **합성 영상**입니다.

[![공사장 영상 5편 중 같은 원본의 두 구간과 같은 장소에서 촬영한 다른 영상 3편을 보여 주는 실제 화면](../docs/images/cadence/origins.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=ko)

실제 브라우저 캡처입니다. 미리보기에는 Acabashi가 촬영한 영상 네 편에서 발췌한 프레임을 축소해 사용했습니다. 화면 캡처의 이용 조건은 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)입니다. [데모에서 열기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?origin=deck&lang=ko) · Acabashi [13](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_13.webm) · [19](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [21](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_21.webm) · [92](https://commons.wikimedia.org/wiki/File:Building_construction_crane_Moira_Close_Broadwater_Farm_Haringey_2025_92.webm)

## 데이터셋 버전과 공개 범위

- [CAUCAFall v5](https://data.mendeley.com/datasets/7w7fccy7ky/5) · 2025년 3월 18일 · [DOI](https://doi.org/10.17632/7w7fccy7ky.5) · Eraso 외 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 참여자 10명, 낙상 5종과 일상 동작 5종입니다. 제공자는 1080×960, 23fps 촬영으로 설명합니다. [AVI 100개 목록](cauca5.json)의 파일명, 대상자, 행동, 다운로드 주소, 해시를 Mendeley의 버전 5 기록과 대조했습니다. [기존 외부 평가](../outputs/temporal-trial.json)에 사용했으며 사람 영상은 저장소에 넣지 않았습니다.
- [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · 2024년 7월 26일 · [DOI](https://doi.org/10.5281/zenodo.12921216) · Alam 외 · 데이터 레코드는 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), 코드 저장소의 [LICENSE](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/blob/d3edb5d8d5c1d047270c11139396796469d08fbc/LICENSE)는 MIT입니다. 영상에는 데이터 레코드의 조건을 따릅니다. [고정 버전](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/tree/d3edb5d8d5c1d047270c11139396796469d08fbc)의 CSV 8개와 [파일 목록](../outputs/catalogue.json)을 대조한 결과 일상 동작 81편, 낙상 79편입니다. [논문 표 22](https://pmc.ncbi.nlm.nih.gov/articles/PMC11416611/)에 따르면 참여자 2와 3은 같은 방을 썼습니다. 원본 규격도 다릅니다. `backward`의 원본은 640×480, 평균 약 14.95fps입니다.
- [GMDCSA-24 v2.1](https://zenodo.org/records/13354453) · 2024년 8월 21일 · Alam 외 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [두 버전](https://github.com/ekramalam/GMDCSA24-A-Dataset-for-Human-Fall-Detection-in-Videos/compare/d3edb5d8d5c1d047270c11139396796469d08fbc...5abac7693229900cf80f722e878fbb119211fc1c)을 대조했습니다. MP4 160개의 경로와 Git 파일 해시가 모두 같고, README와 CSV 8개가 바뀌었습니다. 새 `Classes` 열에는 동작별 시간 구간이 들어 있습니다. 클립 분류에는 기존 v2.0 라벨을 유지하고 [이벤트 평가](alert-plan.json)에만 v2.1 시각을 씁니다. 두 버전에 같은 영상이 들어 있어 독립된 평가 자료로 중복 집계할 수 없습니다.
- GMDCSA-24 발췌본은 `fall`, `pickup`, `ppe`(실제 내용은 앉기), `forward`, `backward`, `seated` 여섯 편입니다. 합성본 한 편을 더해 일곱 편을 공개합니다. 전체 원본과 외부 검출기 가중치는 포함하지 않습니다.
- [경보 검토용 6편](alert-playback-plan.json)은 기존 40편에 포함됩니다. `pickup`에서는 바닥 쪽으로 손을 뻗은 뒤 의자에 앉습니다. v2.1 주석에는 걷기와 앉기가 기록되어 있어 낙상이 없는 대조 사례로만 씁니다. `seated`의 낙상은 시작과 끝이 명시되지 않아 구간 채점에서 제외합니다. [관절 그림과 시점별 판정](../outputs/alert-playback.json)은 배포본을 다시 분석해 만들었습니다. 126편 별도 분석은 기존 원본 포즈 기록을 그대로 씁니다.

## 학습 이력을 확인하는 이유

| 자세 시계열 모델 | 학습 | 당시 평가 |
|---|---|---|
| [TCN 16](../outputs/locked.json) | 참여자 1의 16편 | 참여자 2~4의 24편 |
| [TCN 48](../expanded-report.json) | 참여자 1~3의 48편 | 참여자 4의 24편 |

두 실험 모두 각 실험 안에서는 학습과 평가의 참여자·촬영 방·파일이 겹치지 않습니다. 다만 첫 평가의 16편을 다음 모델의 학습에 다시 사용했고, 두 평가에 공통으로 들어간 영상은 8편입니다. 평가 표본 수를 더하면 중복됩니다.

`fall` 원본은 두 모델의 학습에 들어갔고 `paired`에도 쓰였습니다. 4채널 시간 측정용 `forward`와 `backward`는 TCN 48 학습에 참여한 사람이 다른 동작을 연기한 영상입니다. 점수가 얼마나 자주 갱신되는지 확인하는 용도입니다. 얼굴이나 신체 특징으로 사람을 대조하지 않습니다.

## 재사용과 재검증

프로젝트 [코드](../LICENSE)는 Apache-2.0입니다. 제공한 [TCN 16](../gap-head.json)과 [TCN 48](../expanded-head.json) 계수에는 CC BY 4.0을 표시했습니다. [외부 모델](../browser-models.json)은 모델별 조건을 확인하세요. 발췌·음소거·크기 변경·합성·화면 표시 등 변경 내용을 원저작자와 함께 밝히고, [동일조건변경허락](https://creativecommons.org/licenses/by-sa/4.0/) 자료를 가공할 때는 해당 버전의 조건을 따르세요. 퍼블릭 도메인은 각 파일의 출처에 적힌 근거를 기록한 것입니다. 인물의 동의, 사생활, 사용 지역의 조건은 별도 검토가 필요합니다.

~~~sh
python3 research/media_audit.py
python3 -m unittest test_media_audit
python3 research/media_audit.py --remote --cauca
~~~

앞의 두 명령은 로컬에서 실행합니다. 마지막 명령은 curl로 공개 메타데이터와 CSV만 대조합니다. 이미 가지고 있는 원본은 파일명을 `<origin-key>.src`로 맞춘 뒤 `--originals`로 폴더를 지정해 검사할 수 있습니다. 자체 영상과 카메라 식별자는 공개 목록에 추가하지 않습니다.

<!-- scene-audit -->
[어떤 장면을 먼저 살펴볼까요?](scene-audit.ko.md) · [화면에서 직접 확인](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0#source-audit)
<!-- /scene-audit -->

<!-- construction-labels -->
[작게 찍힌 사람이 둘 이상으로 표시된 사진은 몇 장일까요?](site-labels.ko.md) · [경계 조건 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=strict#source-audit)
<!-- /construction-labels -->

<!-- field-pair -->
## 두 카메라와 산업현장 9개 장면

자료의 목록과 주석을 확인한 뒤, 미리 고른 산업현장 사진 9장과 캠퍼스 카메라 두 대를 각각 평가했습니다. 선정 목록은 그대로 유지했습니다. 탐색용 자료는 독립 현장 평가나 무사건 시간 집계에 넣지 않았습니다.

[사진을 나누면 두 카메라에서 모두 사람을 더 찾을까요?](../docs/two-views.ko.md) · [산업현장 9개 장면의 사람 검출과 안전모 신호](../docs/site-trial.ko.md) · [원본 출처와 변경 내용](../media/SOURCES.ko.md#field-pair-credits)
<!-- /field-pair -->

<!-- one-second -->
## 1초 추적 실험

시나리오 2에서 축소·압축한 같은 사진을 다시 씁니다. 음성과 추가 사진은 없습니다. 이번에 공개하는 결과는 건수 중심의 기록입니다. 코드와 가중치의 이용 조건은 별도로 확인해야 합니다.

[실험 방법과 결과 보기](../docs/one-second.ko.md) · [출처와 가중치](../media/SOURCES.ko.md#field-pair-credits)
<!-- /one-second -->

<!-- tracker-start -->
## 추적기 6종과 비교한 결과

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

시나리오 2의 두 카메라는 같은 연출 장면을 촬영했습니다. ToCaDa 2.0.0에서 가공한 집계는 CC BY 4.0입니다. 프로젝트 코드와 별도로 설치하는 Roboflow Trackers 2.7.1은 각각 Apache-2.0입니다. 검출기 가중치에는 배포처별 조건이 적용되며 공개 묶음에 포함하지 않습니다.

두 JSON 파일은 같은 집계의 정렬 방식이 다릅니다. 카메라 2대 × 검출 모델 3개 × 분할 3종 × 관측 간격 5개 × 추적기 6개 × 시작 조건 2개입니다. 카메라마다 14개 구간을 곱하면 15,120행입니다. 파일을 검산할 때 모델 배포 서버에 접속할 필요가 없습니다.

[실험 방법과 대조 조건](../docs/tracker-start.ko.md) · [추적 실험 전에 공개한 방법 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)
<!-- /tracker-start -->

<!-- prior-history -->
## 직전 관측 비교에 사용한 공통 13개 구간

[실험 결과와 재현 방법](../docs/prior-history.ko.md) · [측정 전에 공개한 실험 계획 · 7727a3f](https://github.com/aetherion-dt/aetherion-edge-vision/blob/7727a3ff153003a6a460c999864778125b45c065/research/prefix-plan.json)

ToCaDa 2.0.0 시나리오 2의 F2C17과 F2C24에서 181~193초에 시작하는 1초 구간만 남겼습니다. 180초 구간은 직전 1초가 없어 모든 조건에서 제외했습니다. 주석 쌍은 각각 29쌍과 27쌍입니다. 5가지 시작 조건의 집계 35,100행만 추가했습니다. 원본 영상·좌표·개인 경로·가중치를 새로 배포하지 않습니다.

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache-2.0](../LICENSE) · [trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) · [SOURCES](../media/SOURCES.ko.md#field-pair-credits)
<!-- /prior-history -->
