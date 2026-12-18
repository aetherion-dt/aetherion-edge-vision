# 새 현장 영상을 독립 평가에 넣기 전에

[English](field-intake.md) · [한국어](field-intake.ko.md) · [日本語](field-intake.ja.md)

<!-- clocks -->
**독립 평가에 등록한 현장 영상은 0편이고 검토를 마친 무사건 구간은 0시간입니다.** 최초 후보 조사 당시 파일 전체의 SHA-256은 348개였습니다. 현재 등록 도구는 **파일 전체 SHA-256 2,012개**, 이전 SHA-1 값 36개와 파일 앞부분 해시 3개를 대조합니다. 사진과 발췌본, 같은 장면의 원본이 함께 들어가 있어 독립 영상 수와는 다릅니다.

[추가 제외 목록](field-exposure.json) · [검사 코드](field_exposure.py) · [공사 현장 시각 점검](../docs/clocks.ko.md). 중복을 빼고 전체 해시 1,664개를 추가했습니다. FIRESENSE 영상 49편, MEVA와 캠퍼스 원본, IITU 11편, 사진 실험과 공개 발췌본 등이 포함됩니다. 과거 조사 파일 두 개는 원본 전체인지 확정할 수 없어 앞부분 해시만 추가했습니다. [자세 검증](torso-plan.json)에 사용한 [COCO 사진 296장](torso-exclusions.json)도 제외했습니다. 원본 사진은 배포하지 않고 해시만 공개합니다.

[S09 발췌 영상과 미리보기](../outputs/site-excerpt.json)에서 파일 해시 두 개를 추가했습니다. 이미 살펴본 카메라라 원본과 두 발췌 파일 모두 독립 평가에서 제외합니다.

`history` 명령과 비공개 등록 절차는 확장 목록을 씁니다. 과거 후보 보고서는 당시 기준을 유지합니다. 예전 등록 기록은 고정 당시 코드로 확인하고 고정 파일을 덮어쓰지 마세요. 로컬에 원본 압축 파일 4개와 원래의 사진 900장이 있을 때만 `python3.12 -S research/field_exposure.py --archives --coco`로 대조합니다. 인터넷에 연결하지 않습니다. 재인코딩본과 발췌본, 같은 장소나 참여자가 등장하는지는 별도 검토가 필요합니다.
<!-- /clocks -->

[**오프라인 검토 양식 만들기**](../docs/annotation.ko.md) · [공개 영상 8편으로 연습](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko) · [사건 기록 기준](annotation-policy.json). 연습 파일은 현장 검토에 넣을 수 없습니다. 오프라인 양식은 배정한 파일만 기기에서 열며 예측은 포함하지 않습니다.

[![한국어 데이터 목록을 Chrome에서 캡처한 화면. 고유 해시 544개와 123개 중 공통 9개를 빼면 658개가 됩니다.](../docs/images/field-intake/candidates.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko#field-check)

[직접 집계 방식 바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko#field-check) · [집계 결과](../outputs/field-candidates.json) · [기존 자료의 사용 이력](data-manifest.ko.md) · [수집 계획](field-intake-plan.json)

## 실험실 기록과 현장 평가는 구분합니다

[MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1)의 [카메라 파일 28개](indoor-sources.json)를 독립 평가 제외 목록에 등록했습니다. 원본은 긴 녹화 파일과 실험표, 물리 센서 여섯 채널로 구성됩니다. 센서 기록 기준으로 묶으면 **실험 33회**입니다. 한 실험이 두 영상 파일에 나뉘기도 하고, 연소 실험 중에도 불꽃이나 연기가 보이지 않는 시간이 있습니다. 따라서 영상 파일 수나 후보가 표시된 프레임 수로 실제 사건 수를 계산할 수 없습니다.

[검증 계획](indoor-plan.json) · [시간 구간표](indoor-grid.json) · [시각 대조 코드](indoor_clock.py)

5초씩 나눈 4,584구간 중 19구간은 센서 기록이 부족했습니다. 공백을 남겨 두고 나머지 4,565구간에서 두 입력을 비교합니다. 한 번에 하루치 전체를 평가용으로 떼어 둡니다. 연소 실험과 대조 실험이 모두 있는 날은 이틀입니다. 이 계획은 모델을 실행하기 전에 정했습니다. 실험실 자료는 현장 실증 집계에 포함하지 않습니다. [발췌 영상 6편과 미리보기 6장](../outputs/indoor-media.json)도 제외합니다. [검증 결과와 한계](../docs/indoor.ko.md)를 확인하세요.

## 같은 영상이 두 폴더에 있으면 어떻게 셀까요?

생산시설 자료 1판의 MP4 항목을 배포처에서 제공한 SHA-256 값으로 묶었습니다.

| 집계 단위 | 학습 폴더 | 시험 폴더 | 양쪽에서 한 번 빼는 수 | 합계 |
|---|---:|---:|---:|---:|
| 파일 항목 | 566 | 125 | 0 | 691 |
| 고유 SHA-256 | 544 | 123 | 9 | 658 |

해시 32개가 여러 행동 분류에 나타납니다. 한 장면에 여러 행동을 표시했을 수 있습니다. 같은 파일을 개발용과 평가용에 나누어 넣지 않으려면 공통 해시 9개를 먼저 확인해야 합니다. 해시가 달라도 같은 영상의 재인코딩본이거나 같은 장소·참여자를 담았을 수 있습니다.

굴착 공사 자료 2판에는 RAR 21개와 TXT 1개가 있습니다. 영상 압축 파일 4개에서 MP4 파일 42개를 하나씩 검사했습니다. 38편이 기술 검사를 통과했고 3편만 비공개 검토용으로 남겼습니다. 촬영 거리와 인원수, 같은 촬영에서 파생된 영상의 중복 여부는 아직 알 수 없습니다. [패킷 검사와 제외 기준](../docs/field-streams.ko.md) · [합성 예시로 표시 순서 확인 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&archive=0&frame=4#field-streams)

[시간 검증 · 원본 9개, 영상 비공개](../docs/source-clock.ko.md) · [**시각표 비교하기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=walkway&using=avg#source-clock)　·　[간격이 길어진 순간](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=factory4&using=avg&packet=21#source-clock)　·　[제외한 타임랩스](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=park&using=avg#source-clock)

### 원본과 이용 조건

- Oğuzhan Önal, Emre Dandıl (2024). [Video Dataset for Safe and Unsafe Behaviours, v1](https://data.mendeley.com/datasets/xjmtb22pff/1). Mendeley Data. [10.17632/xjmtb22pff.1](https://doi.org/10.17632/xjmtb22pff.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Cheng Zhao, Weiwei Ye, Jinquan Xing, Xingyu Zhang, Jialun Niu, Huiguan Chen (2025). [A Comprehensive Image and Video Dataset for Computer Vision-Based Safety Monitoring in Foundation Pit Construction, v2](https://data.mendeley.com/datasets/xjm2czccx9/2). Mendeley Data. [10.17632/xjm2czccx9.2](https://doi.org/10.17632/xjm2czccx9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

두 배포 페이지에 표시된 라이선스입니다. 이 저장소에는 목록에서 계산한 통계와 검사 코드만 추가했습니다. 사람을 담은 영상의 연구 이용, 공개, 철회 절차는 자료별로 따로 검토하세요. [프로젝트 코드](../LICENSE)와 [기존 데모 영상·모델](../media/SOURCES.ko.md)의 이용 조건도 구분합니다.

### 주차장과 복도 자료는 어떻게 처리했나요?

[주차장 사진 11장 실험](../docs/parking-aerial.ko.md)은 한 장소에서 촬영분마다 한 장을 뽑아 개발용으로만 사용했습니다. 사진과 그 출처인 촬영분은 독립 평가용 영상 수에 넣지 않았습니다. 같은 장소 전체를 평가용 분할에서 제외합니다.

[CITIC-MTMC v2025-11-03_lfs](https://zenodo.org/records/17512043)은 배포처 정보와 [제작진의 설명](https://github.com/GTEC-UDC/citic-mtmc-dataset/blob/v2025-11-03_lfs/Readme.md)만 확인했습니다. 복도 카메라 PF와 PC의 촬영 사양은 1920 × 1080, 최대 12.5fps입니다. 배포 영상은 고정 25fps로 변환됐습니다. 매초 서로 다른 장면을 25번 관측한 것으로 해석하면 안 됩니다. 데이터에는 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), 동봉 코드에는 MIT 라이선스가 명시돼 있습니다. 기업 공개 데모 후보에서 제외했고 영상을 내려받거나 판정하지 않았습니다.

## 집계 재현

저장소 루트에서 Python 3.10 이상으로 실행합니다. 다음 명령은 인터넷, 추가 패키지, 비공개 영상이 필요 없습니다.

~~~sh
python3 research/field_intake.py history
python3 research/field_candidates.py
python3 -m unittest -q test_field_candidates test_field_intake
~~~

[목록 대조 도구](field_candidates.py)의 다음 옵션은 `curl`로 두 판의 폴더와 파일 목록을 다시 읽습니다. 미디어 다운로드 링크는 열지 않습니다. 값이 달라지면 저장된 집계를 덮어쓰지 않고 중단합니다. 웹 패널도 집계 파일의 해시를 확인한 뒤에만 수치를 표시합니다.

~~~sh
python3 research/field_candidates.py --remote
~~~

## 현장 자료를 로컬에서 등록하기

수집 목표는 산업현장·주차장·복도 **각각 원본 계열 8개 이상, 장소 3곳 이상**입니다. 각 유형에서 최소 1곳은 평가용으로 남겨 둡니다. 별도로, 사건이 없다고 검토한 미열람 영상 6시간을 목표로 합니다. 목표를 채워도 성능이나 공개 가능 여부가 자동으로 입증되지는 않습니다.

1. 새 연구 코드를 정합니다. 아래 명령은 빈 등록부를 만들고 부족한 항목을 보여 줍니다. 같은 이름의 폴더를 덮어쓰지 않습니다.

~~~sh
python3 research/field_intake.py init pilot-a
python3 research/field_intake.py preview pilot-a
~~~

2. 자료 담당자가 이용 근거와 철회 방법을 확인합니다. `work/field/pilot-a/` 아래에 원본은 `media/`, 근거 문서는 `rights/`에 보관합니다. 각각 파일 바이트의 소문자 SHA-256 64자만 파일명으로 씁니다. 확장자와 심볼릭 링크는 쓰지 않습니다. 실제 영상에는 `ffprobe`가 필요합니다. 짧은 변 1080픽셀, 긴 변 1920픽셀 이상이어야 합니다. 영상 스트림 길이를 확인할 수 없으면 등록하지 않습니다. 이전 주차장 영상 원본 두 개와 미리보기 네 장도 제외합니다. 길이가 표시되지 않은 WebM·Matroska는 [패킷 검사](packet_clock.py)를 통과한 경우에만 첫 영상 시각과 마지막 영상 시각의 차이를 상한으로 씁니다. 컨테이너가 먼저 끝나면 그 시각에서 자릅니다. 남은 오디오와 마지막 프레임의 추정 길이는 더하지 않습니다. 타임랩스는 재생 간격이 일정해도 실제 경과 시간을 알 수 없습니다.
3. `row-template.json`을 복사해 `register.json`의 `records` 배열에 구간마다 한 줄씩 채웁니다. 코드는 이 연구에서만 사용하는 무작위 소문자 16진수 16자리입니다. 이름, 얼굴 특징, 개인 식별자나 원래 경로를 넣지 마세요.

| 항목 | 기록할 내용 |
|---|---|
| `sha256`, `receipt` | 각각 원본과 근거 문서의 파일명 |
| `scene`, `split` | `industrial`, `parking`, `corridor` 중 하나와 `development` 또는 `reserved` |
| `purpose`, `exposure` | `sample` 또는 `quiet`, `seen` 또는 `unseen`. 모델 개발자가 본 자료는 개발용으로만 씁니다. `quiet`는 별도의 미열람 평가 세션으로 둡니다. |
| `site`, `session`, `family`, `pools` | 장소, 동시 촬영 세션, 원본과 파생본을 묶은 계열, 참여자가 겹칠 수 있는 집단 코드 목록입니다. 해당하는 집단을 빠짐없이 적고 같은 집단은 같은 쪽에 둡니다. |
| `inMS`, `outMS`, `sessionMS` | 원본에서 시작 시각을 포함하고 종료 시각은 제외합니다. `sessionMS`는 구간 시작에 대응하는 공통 세션 시각입니다. 모두 0 이상의 정수 밀리초입니다. |
| `farView`, `multiplePeople`, `borderline` | 원거리 여부, 여러 사람이 보이는지, 판단이 모호한지를 참·거짓으로 적습니다. 원거리는 필수이며 `sample`에는 여러 사람이 보여야 합니다. |
| `checks` | 출처, 연구 이용, 철회, 중복, 집단 구분, 시각 정렬을 확인한 뒤에만 양식의 6개 항목에 각각 `true`를 적습니다. |

4. 아래 명령으로 [등록부 검사 도구](field_intake.py)를 실행합니다. 등록부가 비어 있으면 고정할 수 없습니다. 일부만 모았을 때도 `freeze`는 가능하므로 `belowTarget`을 함께 읽어야 합니다.

~~~sh
python3 research/field_intake.py preview pilot-a
python3 research/field_intake.py freeze pilot-a
python3 research/field_intake.py verify pilot-a
~~~

`freeze.json`은 등록 내용, 계획, 검사 코드와 검토 배정을 기록합니다. `verify`는 이를 다시 계산합니다. 기존 전체 해시와 부분 해시, 신고된 집단의 분리, 파일 내부의 구간 중복과 범위를 검사합니다. 같은 세션의 카메라 두 대가 각각 0~10초와 6~14초를 담았다면 무사건 시간은 14초만 셉니다. `proposedQuietMS`는 검토 전의 합계입니다.

## 예측을 가리고 독립적으로 검토하기

모든 구간을 한 명이 검토하고, 장면·분할·용도별로 구간 수의 20%를 올림해 뽑은 표본과 모호한 구간은 다른 한 명이 독립적으로 검토합니다. 두 사람에게 모델 예측과 상대방 판정을 보여 주지 마세요. 각자 판정을 마친 뒤 자료 담당자가 `reviews.json`에 합칩니다.

- `primary`와 필요한 `second`에 임시 검토자 코드 `reviewer`, 예측을 보지 않았다는 확인 `blinded`, 사건 없음 `eventFree`, 판단의 모호함 `borderline`을 기록합니다. `labels`는 검토자 정보가 없는 동일 형식의 주석 파일에서 계산한 SHA-256입니다. 1차 검토에서 새로 모호해진 경우도 두 번째 검토가 필요합니다.
- 주석 해시나 사건 유무가 다르면 원판정을 보존하고 `resolution`에 최종 `labels`, `eventFree`, 조정 사유 문서의 SHA-256인 `reason`을 남깁니다. 무사건 구간에서 사건이 확인되면 등록을 다시 설계해야 합니다.
- 검토를 완료한 뒤에만 다음을 실행합니다.

~~~sh
python3 research/field_intake.py finalize pilot-a
python3 research/field_intake.py audit pilot-a
~~~

`finalize`는 `final.json`을 한 번 기록합니다. `audit`은 등록 내용과 검토 기록의 변경을 검사합니다. `exactLabelAgreement`는 조정 전 두 검토의 주석 해시와 사건 유무가 모두 같았던 **건수**입니다. `reviewedQuietMS`는 검토를 마친 시간입니다.

이 절차만으로 이용 허락, 검토자의 독립성, 변형 영상의 중복이나 주석의 정확성을 보증할 수 없습니다. 평가를 시작하기 전 모델과 가중치, 코드, 임계값, 채점 규칙을 별도로 고정합니다. `work/`와 검토 자료는 외부에 올리지 마세요. 로컬 데모는 `quickstart.py`로 실행하고 저장소 전체를 파일 서버로 열지 마세요.

<!-- scene-audit -->
[어떤 장면을 먼저 살펴볼까요?](scene-audit.ko.md) · [화면에서 직접 확인](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0#source-audit)
<!-- /scene-audit -->

<!-- construction-labels -->
[작게 찍힌 사람이 둘 이상으로 표시된 사진은 몇 장일까요?](site-labels.ko.md) · [경계 조건 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=strict#source-audit)
<!-- /construction-labels -->
