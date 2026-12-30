# Aetherion Edge Vision

[English](README.md)　·　**한국어**　·　[日本語](README.ja.md)

**[네 현장 비교하기 ↗](https://vision.atrn.ai/watch.html?lang=ko)**　주차장 영상 6초 지점에서 YOLO26s는 2개, RT-DETRv4-S는 4개의 사람 후보를 표시합니다. 다음 차이를 누르면 한쪽 모델만 표시한 사람을 확대해서 보여줍니다. 모두 예측값입니다. 7.4초에는 YOLO26s가 소화전을 사람으로 표시합니다. 기존에 연구한 원본 네 편에서 10초씩 새로 잘랐습니다.

**최대 차이**를 누르면 주차장 영상 2.2초로 이동합니다. 짝이 없는 상자는 A에 1개, B에 3개로 총 4개입니다. **다음 차이**를 누르면 3.4초에 두 모델의 검출 수가 같아도 한쪽에만 있는 상자가 각각 1개씩 보입니다. **이전 차이**로 돌아갈 수 있습니다. 최대 차이가 같은 장면이 여럿이면 **최대 차이**를 누를 때마다 순서대로 이동합니다.

2.2초에서 **영역 비교 4 ↗** 를 누르면 같은 영역이 두 화면에 확대됩니다. **A만 #1** 을 선택한 채 2.0초, 2.2초, 2.4초를 차례로 누르면 검출 수(A/B)가 0/0 → 1/0 → 1/1로 바뀝니다. 중심점이 고정 영역 안에 있는 상자를 세며, 같은 사람인지 판정하지 않습니다. 닫으면 2.2초로 돌아갑니다.

로컬 서버에서 원하는 시각으로 이동할 수 없으면 선택한 영상 한 편만 메모리에 다시 불러옵니다(최대 8 MiB). 카메라를 바꾸면 재시도를 취소하고 임시 URL을 해제합니다. 장면을 불러올 수 없다는 안내가 뜨면 페이지를 새로고침하세요.

[![주차장 영상 6초 지점에서 두 모델이 같은 두 사람을 표시했고, RT-DETRv4-S만 두 사람을 더 표시했습니다. 두 사람을 확대해 보여줍니다.](docs/images/watch.ko.jpg)](https://vision.atrn.ai/watch.html?lang=ko)

<sub>MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · [Mikael Maffei / Sounds of Changes · CC BY 3.0](media/SOURCES.ko.md) · [JSON](outputs/watch.json)</sub>

**[한 프레임이 빠지면 무엇이 달라질까요?](docs/watch.ko.md)** 매초 한 번씩 추적 표본을 빼고 구역을 옮겨 1초 체류 장면을 찾아보세요. SigLIP 2로 영상 네 편을 검색하거나 세 동작의 자세 표본을 가려 볼 수 있습니다.

[내 기기와 비교하기 ↗](https://vision.atrn.ai/watch.html?lang=ko#results)　[WASM 측정 결과를 JSON으로 저장하면 Apple M4 Pro 측정값과 로컬에서 비교할 수 있습니다.](docs/hardware.ko.md)

**이 주차장에서 한 곳만 확대한다면 어디를 고르시겠어요?** 에테리온 엣지 비전은 브라우저와 엣지 기기에서 영상 AI를 실험하는 오픈소스 연구 프로젝트입니다. 15개 구역 중 하나를 골라 검출기가 놓친 곳을 확인하고, 같은 구역에 두 모델을 직접 실행해 보세요.

[**구역 선택하기 ↗**](https://vision.atrn.ai/transfer.html?lang=ko&camera=G340&choice=tap&region=01)　·　[두 모델 비교](https://vision.atrn.ai/transfer.html?lang=ko&camera=G423&choice=tap&region=08&pair=1#tfPair)　·　[897장 결과 살펴보기](https://vision.atrn.ai/transfer.html?lang=ko&study=1#tfStudy)　·　[데모 전체 보기](https://vision.atrn.ai/explore.html?lang=ko)

<a href="https://vision.atrn.ai/transfer.html?lang=ko&amp;camera=G340&amp;choice=tap&amp;region=01">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/transfer/phone.ko.jpg">
    <img src="docs/images/transfer/camera.ko.jpg" alt="G340의 10초 장면입니다. YOLO26s가 전체 화면에서 놓친 정답 8개 중 01번 구역을 확대해 5개를 찾았습니다. 오른쪽은 확대 화면입니다." width="100%">
  </picture>
</a>

**01번 구역을 골라 보세요.** 이 사진에서 YOLO26s는 전체 화면의 정답 8개를 모두 놓치지만 한 번 더 확대하면 **8개 중 5개**를 찾습니다. 합성 창고에서 확대할 위치를 배운 모델은 04번을 골라 하나도 찾지 못했습니다. 처음에는 저장된 CPU 결과가 보이고, **AI 직접 실행**을 누르면 브라우저에서 새로 계산합니다.

**다른 장면에서는 어땠을까요?** 카메라 세 대로 찍은 897장에서는 작은 정답 1,074개 중 움직임 규칙이 **151개**, 학습 모델이 **80개**를 찾았습니다. 같은 검출기에서 학습 모델로 바꾸자 17개를 더 찾고 88개를 놓쳤습니다. 연출된 장면에서 같은 사람을 여러 번 셀 수 있고, 정답 표시가 없는 사람도 있습니다. [실험 방법과 한계](docs/transfer.ko.md) · [집계표](outputs/zoom-transfer.json)

<sub>연구용입니다. 실제 안전 판정에 쓰지 마세요. · MEVA KF1 1.0 · Kitware Inc. / IARPA · CC BY 4.0 · [출처와 변경 사항](media/SOURCES.ko.md)</sub>

<details>
<summary>두 방법이 고른 구역 비교</summary>

[![작은 정답 1,074개 중 움직임 규칙은 151개, 학습 모델은 80개가 일치했습니다. 두 격자는 897장에서 구역을 고른 횟수입니다.](docs/images/transfer/card.ko.jpg)](https://vision.atrn.ai/transfer.html?lang=ko&study=1#tfStudy)

</details>

## 로봇은 케이블을 제대로 잡았을까요?

[![두 집게 사이에서 케이블이 떨어지는 순간을 실제 영상과 3D로 나란히 재생한 화면](docs/images/industry.ko.jpg)](https://vision.atrn.ai/industry.html?lang=ko&trial=drop&frame=982#stop)

* [로봇 집기](https://vision.atrn.ai/industry.html?lang=ko#pick) — 두 번 모두 집게 끝의 간격은 4 mm였습니다. 케이블을 들어 올린 건 두 번째뿐입니다. **다시 열림**과 **들어 올림**을 번갈아 보세요.
* [분류 로봇](https://vision.atrn.ai/industry.html?lang=ko#stop) — 6.00초에 오른쪽 집게는 20 mm 간격을 유지했지만 케이블은 떨어졌습니다. **오른손**과 **정면**에서 같은 순간을 보고 **분류함 투입**을 눌러 성공한 사례와 비교하세요.
* [분류함 전후 비교](https://vision.atrn.ai/industry.html?lang=ko&receiver=0#stop) — 케이블을 하나 더 넣었는데 검은 면적은 3.1%p 줄었습니다. **3 겹침**에서 색과 깊이가 함께 바뀐 지점을 찾고 **영상 + 3D**로 집게가 열린 순간을 확인하세요. **4 가림**에서는 팔이 통을 가려 집계를 보류합니다.
* [통로 폭](https://vision.atrn.ai/industry.html?lang=ko#aisle) — 첫 라이다 기록에서 중심선을 따라 이동할 수 있는 폭은 115 cm입니다. 로봇 폭을 바꿔 경로를 옮기면 네 구간 모두 여유가 있는지 확인하세요. 입구와 회전 구간은 분석 범위 밖입니다.

왼쪽 로봇팔이 케이블을 집어 오른쪽 로봇팔에 건네는 과정을 따라가 보세요. 영상의 한 점을 누르면 깊이가 mm로 표시됩니다. 3D에서 실측 표면과 점군도 볼 수 있습니다. 카메라 4대와 양팔 관절, 오른쪽 손목 센서의 시각을 맞췄습니다. 로봇 외장과 케이블 모양은 추정했습니다.

**해설 따라보기**를 누르면 각 장면의 근거가 잘 보이는 카메라로 전환합니다. **두 영상 비교**에서는 같은 동작을 기준으로 영상을 맞춘 뒤 원하는 시점을 3D로 열 수 있습니다. [25회 작업 기록](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample)에서 손목 영상으로 고른 집기 후보와 실제 성공은 각각 24건이었지만, 작업별로는 3건을 더 세고 3건을 놓쳤습니다.

작업 21회로 팔의 동작 단계를 학습하고, 나머지 4회에서 작업자가 단계를 표시한 4,024개 시점으로 평가했습니다. 집기·인계·분류 이동을 구분한 균형정확도는 93.6%입니다. 낙하 기록이 한 건이라 이탈 감지 정확도는 평가할 수 없습니다. 실제 장비에는 명령을 보내지 않습니다.

[창고에서 여러 개를 함께 집은 사례](https://vision.atrn.ai/industry.html?lang=ko&view=record#pick) · [분류 로봇이 잠시 멈춘 장면](https://vision.atrn.ai/industry.html?lang=ko&view=record#stop) · [조건 실험(합성)](https://vision.atrn.ai/industry.html?lang=ko&view=sim#pick) · [자료 출처와 재현 방법](media/industry/README.md)

<sub>[Paddy Data](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · 영상 발췌·축소 · [three.js r180 · MIT](three-LICENSE.txt)</sub>

## 한 사람에게 번호가 다섯 개 붙은 이유

선별한 4초 구간에서 한 보행자의 추적 번호가 1초마다 바뀌었습니다. 같은 검출 상자로 다음 위치를 예측하자 다섯 시점에 모두 같은 번호가 붙었습니다. 오프라인 연구 결과이며 실시간 데모에는 기존 방식을 유지했습니다.

| 추가 6개 구간 | 직전 상자 기준 | 이동 예측 적용 | 비교 가능한 쌍 / 전체 대상 쌍 |
|---|---:|---:|---:|
| RT-DETRv4-S | 27/39 | **32/39** | 39/110 |
| YOLO26s | 17/19 | **18/19** | 19/110 |

같은 보행자에게 1초 뒤에도 같은 임시 번호가 붙은 횟수입니다. 양쪽 시점에서 모두 대조할 수 있었던 쌍은 전체의 일부입니다. RT-DETRv4-S 한 구간에서는 3/5에서 2/5로 줄었습니다. 한 연출 상황에서 같은 사람이 반복해 등장하므로 중간에 추적이 끊기지 않았는지, 다른 사람에게도 효과가 있는지는 알 수 없습니다.

[비교 실험](research/overlap_trial.py) 실행 명령은 `python -m research.overlap_trial --motion`입니다. [연결 코드](research/motion_link.cjs) · [구간별 집계](research/motion-counts.json)

[다섯 시점의 번호 변화 재생](https://vision.atrn.ai/motion.html?lang=ko)

0.2초 비교를 열어 184.4초와 184.6초를 살펴보세요. 직전 상자는 새 검출 상자와 겹치지 않습니다. 예상 위치에서는 겹침 비율이 0.85이고 가중 점수는 0.68로 연결 기준 0.16을 넘습니다. 슬라이더를 움직여 앞뒤 구간과 비교할 수 있습니다. 이 그림은 상자의 상대 위치와 영상 안에서만 쓰는 임시 번호를 보여 줍니다.

[![185초에 직전 상자 방식은 27번을 부여하고 이동 예측은 14번을 유지합니다.](docs/images/motion.ko.jpg)](https://vision.atrn.ai/motion.html?lang=ko)

<sub>Malon et al. · [ToCaDa 2.0.0](https://doi.org/10.5281/zenodo.3697806) · CC BY 4.0 · Scenario 2 · F2C24 · 183–187 s · YOLO26s</sub>

## [1분이 빠지면 증가가 감소로 보일까요?](https://vision.atrn.ai/crossings.html?lang=ko)

멜버른 현지 시각 17시 14분에 끝나는 두 5분 구간에서 통행 횟수는 **157회에서 170회**로 늘었습니다. 마지막 1분의 55회를 가리고 빈칸에 0을 넣으면 **13회 증가가 42회 감소**로 바뀝니다. 가린 값을 복원하거나 다음 역전 사례로 이동해 보세요.

실외 센서의 한 시간 기록을 1분씩 옮겨 가며 같은 실험을 반복했습니다. 10분 구간 51개 중 25개에서 증가가 감소로 바뀌었습니다. 각 구간은 서로 겹칩니다. 영상 추론과 별개인 집계 실험으로, 같은 사람의 반복 통행이 포함될 수 있습니다. 재실 인원이나 검출 정확도를 판단할 수 없습니다.

**막대를 선택하면 결측 위치가 바뀝니다.** 첫 화면의 원본은 13회 증가입니다. 첫 1분을 0으로 채우면 54회 증가, 마지막 1분을 0으로 채우면 42회 감소로 나타납니다. 구간마다 열 위치를 한 번씩 가려 본 **510개 조합 중 210개**에서 증감 방향이 뒤집혔습니다. 변화량이 0인 경우는 역전에서 제외했습니다. 이 수치는 결측 위치에 따른 민감도를 보여줍니다. 실제 장애 발생률을 추정한 값은 아닙니다.

**분별 증감 상세**를 열면 전체 증감에 영향을 준 시점을 찾을 수 있습니다. 17시 9분과 17시 14분의 통행 횟수는 25회와 55회로, 이 두 시각의 차이는 +30회입니다. 55회를 0으로 바꾸면 차이는 −25회가 됩니다. 나머지 네 쌍은 그대로여서 전체 오차는 −55회입니다. 이 분석으로 실제 거리의 통행량이 변한 이유까지 알 수는 없습니다.

**누락된 1분을 복구해야 방향을 알 수 있을까요?** 나머지 9분만 사용해 판단 기준을 계산합니다. 17시 14분의 통행 횟수가 0~41회면 감소, 42회면 동일, 43회 이상이면 증가입니다. 510개 조합 중 41개는 누락값이 0 이상인 한 방향이 바뀌지 않았습니다. 나머지 469개는 결과를 확정하려면 원자료를 확인해야 합니다. 표시한 범위는 누락값의 추정치가 아닙니다.

**누락값 범위로 판단하기**에서 확인한 값만 입력하세요. 17시 14분의 통행 횟수가 최소 43회라면 5분 합계는 적어도 1회 증가합니다. 최대 41회라면 감소합니다. 최소 42회라는 정보만으로는 두 구간이 같을 수도 있어 추가 확인이 필요합니다. 최소를 비우면 0부터, 최대를 비우면 상한 없이 계산합니다. 43~55회를 입력하면 1~13회 증가로 범위가 좁아집니다. 시점을 바꾸면 입력이 초기화되고 원본 집계는 그대로 유지됩니다.

**검토 기준**에는 두 5분 구간 사이의 증감 폭을 입력합니다. 누락값을 43~55회로 가정하면 1~13회 증가합니다. 기준이 1회면 모든 경우가 검토 대상이고, 10회면 일부만 해당해 원자료 확인이 필요합니다. 14회면 모두 기준 미만입니다. 기준과 같은 값은 포함하고 감소도 같은 방식으로 판단합니다. 기본값 10회는 연구용 예시이며 안전 판단에는 사용할 수 없습니다.

**검토 누락**과 **추가 검토**를 누르면 원본과 0 대입 결과가 다른 다음 사례로 이동합니다. 검토 기준 10회에서 결측을 모의한 510개 조합 중 66개는 검토 대상에서 빠졌고 138개는 새로 포함됐습니다. 306개는 판정이 같았습니다. 예를 들어 31회 증가가 4회 감소로 바뀌면 검토 기준에 미달합니다. 이 수치는 서로 겹치는 구간의 판정 비교이며 실제 사건 건수가 아닙니다. 전체 비교에는 가정한 최소·최대 횟수를 사용하지 않고 검토 기준만 적용합니다.

**결측 1분 추적**에서 첫 화면의 17시 14분을 가린 채 검토 기준을 30회로 바꿔 보세요. 종료 시각이 17시 15분이면 +31회가 −24회로 바뀌어 검토가 누락됩니다. 17시 16분에는 +12회가 −43회가 되어 검토가 추가됩니다. 17시 24분에는 결측이 비교 구간에서 빠져 두 결과 모두 +39회입니다.

**우선 확인**은 같은 결측으로 검토에서 빠진 구간 중 원본 변화 폭이 가장 큰 곳으로 이동합니다. 기준 30회에서는 17시 15분(+31 → −24)보다 17시 18분(+42 → −13)을 먼저 보여 줍니다. 누락이 없으면 추가 검토 중 0 대입 후 변화 폭이 가장 큰 구간을 선택합니다. 변화 폭이 같으면 이른 시각을 우선합니다.

**복구 대기와 0 대입 비교**에서 17시 14분 기록이 5분 늦게 도착한다고 가정하고 검토 기준을 30회로 설정하세요. 즉시 0을 넣으면 검토 2건이 누락되고 3건이 추가됩니다. 원본을 기다리면 5개 구간의 판정이 각각 5·4·3·2·1분씩 평균 3분 늦어집니다. 17시 19분부터는 원본이 도착한 것으로 봅니다.

**0 대입 후 복구**에서는 원본이 도착하면 검토 여부가 바뀌는 구간만 살펴봅니다. 우선 확인과 같은 순서로 검토 누락부터 보고 추가 검토를 재확인합니다. 위 5분 지연 사례에서는 복구 1분 전인 17시 18분(−13 → +42)이 첫 정정 대상입니다. 서로 겹치는 구간을 이용한 모의 실험입니다.

**결측 시작 시각 비교**에서는 한 번에 한 시각만 가립니다. 지연 5분, 기준 30회에서 60개 시각 중 47개에 비교할 구간 5개가 모두 있습니다. 17시 18분을 0으로 채우면 검토 누락 3건과 추가 2건, 17시 14분이면 누락 2건과 추가 3건입니다. 누락 수, 추가 수가 많은 순으로 정렬하고 동률이면 이른 시각부터 표시합니다. 시각을 선택하면 정정 대상을 확인할 수 있습니다. 실제 장애 확률을 추정하지 않습니다.

**감소량**은 같은 시작 시각에서 지연을 10분에서 5분 또는 5분에서 1분으로 줄였을 때의 효과를 비교합니다. 검토 기준 30회에서 5분 지연의 영향은 17시 18분이 가장 큽니다. 하지만 1분으로 단축하면 17시 20분의 누락이 3건에서 0건으로 줄어 17시 18분(3건 → 1건)보다 개선 폭이 큽니다. 복구 단축은 모의 조건입니다.

**구간별 판정**에서는 각 종료 시각의 검토 여부를 원본과 대조합니다. 위 17시 18분 결측 사례에서 복구를 1분으로 단축해도 17시 18분은 원본 +42회가 −3회로 보여 검토가 누락됩니다. 17시 21분과 22분의 누락은 해소됩니다. 검토 여부가 같아도 증감 수치는 다를 수 있습니다.

**연속 결측 비교**에서 1~5분 연속으로 가린 값을 0으로 채웠을 때 검토 대상이 어떻게 달라지는지 확인하세요. 기준 10회에서 2분 결측이 한쪽 5분 구간 안에 있으면 408개 조합 중 5개(1.2%), 경계에 걸치면 51개 중 9개(17.6%)가 검토 대상에서 빠졌습니다. 비율의 분모는 원래 검토 대상이 아니었던 경우도 포함한 각 행의 전체 조합 수입니다. 한 시간의 기록에서 구간을 겹쳐 계산한 모의 결과입니다.

[![2분 결측이 경계에 걸친 51개 조합에서 검토 누락 9개, 추가 검토 7개](docs/images/crossings.ko.jpg)](https://vision.atrn.ai/crossings.html?lang=ko)

<sub>[City of Melbourne · Pedestrian Counting System – Past Hour (counts per minute)](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-past-hour-counts-per-minute/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · 2026-12-21 · 3번 지점 · 분당 양방향 합계를 시각순으로 정렬 · 결측 모의 · [JSON](outputs/crossings.json) · [`node --test crossings.test.mjs`](crossings.test.mjs)</sub>

## 합성 창고에서도 실험하기

**팔레트 너머 작업자 네 명이 보이시나요?** 합성 창고에서 한 구역을 골라 전체 화면과 확대 화면에 같은 모델을 실행해 보세요.

[**이 장면 살펴보기 ↗**](https://vision.atrn.ai/zoom.html?lang=ko)　·　[내 파일로 실행](https://vision.atrn.ai/zoom.html?lang=ko&view=local&input=file)　·　[데모 전체 보기](https://vision.atrn.ai/explore.html?lang=ko)

<a href="https://vision.atrn.ai/zoom.html?lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/zoom/phone.ko.jpg">
    <img src="docs/images/zoom/scene.ko.jpg" alt="합성 창고에서 RF-DETR Seg Nano가 정답 상자 3개를 찾고 04번 구역을 확대한 뒤 7개를 찾았습니다. 새로 찾은 네 명의 윤곽을 표시한 화면입니다." width="100%">
  </picture>
</a>

03번 카메라의 2.50초 장면에서 정답 상자 19개 중 **전체 화면에서는 3개, 04번 구역을 한 번 더 보면 7개**가 일치합니다. 결과를 보고 고른 예시입니다. 다른 구역을 고르거나 놓친 위치를 표시해 보세요. **AI 직접 실행**을 누르면 저장된 결과 대신 지금 브라우저에서 계산한 결과가 표시됩니다.

<sub>RF-DETR Seg Nano · NVIDIA Physical AI Smart Spaces · 020/021 · CC BY 4.0 · [실험 방법·출처·모델 검증](docs/zoom.ko.md) · [움직임으로 구역 고르기](https://vision.atrn.ai/zoom.html?lang=ko&cam=16&frame=225&policy=residual&motion=1)</sub>

**76개 시점에서 한 곳씩 더 보기.** 위 예시와 다른 합성 장면 네 쌍을 평가했습니다. YOLO26s가 이미 찾은 사람 상자 밖의 움직임을 따라갔을 때, 작은 정답 상자 2,872개 중 두 화면에서 모두 찾은 수는 **0개**였습니다. 무작위로 고르자 평균 **1.73개**였습니다. 움직임을 따라가면 양쪽에서 찾은 비율이 **0.06%p** 낮았고, 모든 크기에서 정답과 짝이 없는 예측은 이미지 100장당 **2.09개** 더 많았습니다. [**여덟 가지 방식 비교**](https://vision.atrn.ai/zoom.html?lang=ko&study=1#zStudy) · [80가지 조건 검산](https://vision.atrn.ai/zoom.html?lang=ko&study=1&detail=verify#zStudy) · [원본 집계표](outputs/zoom-results.json)

<details>
<summary>장면별 결과와 실행 시간 살펴보기</summary>

[![두 화면에서 모두 찾은 상자 수와 자동 선택으로 새로 찾거나 놓친 위치](docs/images/zoom/study.ko.jpg)](https://vision.atrn.ai/zoom.html?lang=ko&study=1#zStudy)

[CPU 2회 측정과 실험 방법](docs/zoom.ko.md)

</details>

**확대 위치를 학습하면 어떨까요?** 합성 화면에서 한 구역씩 더 봤습니다. YOLO26s가 두 화면에서 모두 찾은 작은 상자는 움직임을 따라가면 **0개**, 다른 장면에서 학습한 모델로 고르면 **2,872개 중 11개(0.38%)**였습니다. RF-DETR Seg Nano는 4개를 새로 찾고 4개를 놓쳐 합계는 **5개**로 같았습니다. YOLO26s는 48~95픽셀에서 30개를 더 찾고 96픽셀 이상에서 27개를 덜 찾았습니다.

[**학습 모델로 구역 선택**](https://vision.atrn.ai/selector.html?lang=ko) · [RF-DETR이 놓친 예](https://vision.atrn.ai/selector.html?lang=ko&detector=rf&filter=loss#slStudy) · [내 기기에서 실행](https://vision.atrn.ai/zoom.html?lang=ko&policy=learned&model=1&refs=1) · [실험 방법과 계수](docs/selector.ko.md)

<details>

<summary>고른 위치와 놓친 상자 살펴보기</summary>

<a href="https://vision.atrn.ai/selector.html?lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/selector/mobile.ko.jpg">
    <img src="docs/images/selector/compare.ko.jpg" alt="합성 창고에서 학습 모델과 움직임 규칙으로 찾거나 놓친 작은 정답 상자" width="100%">
  </picture>
</a>

YOLO26s에서 위치만 학습하면 작은 정답 상자 **2개**, 움직임과 상자 수만 학습하면 **8개**가 양쪽에서 일치했습니다. 전체 단서를 쓴 모델은 **2,280장 중 2,066장**에서 움직임 규칙과 다른 구역을 골랐습니다. A와 B에서 같은 구역을 고른 경우는 **1,140쌍 중 769쌍**이었습니다. 비슷한 카메라 구도가 반복되면 한 곳만 골라도 유리할 수 있습니다. 움직임의 효과를 판단할 때는 각 장면의 결과도 살펴보세요.

[결과와 계수](outputs/zoom-selector.json)

</details>

> **연구·교육용 공개판입니다. 실제 안전 판정이나 긴급 경보에 사용하지 마세요.**

<details>
<summary>실제 공사 현장 사진에서도 확대해 보기</summary>

**빨간 옷을 입은 작업자가 보이시나요?** 공사 현장 사진에 검출 모델을 실행하고 같은 작업자를 확대해, 상자를 합치는 두 방식의 차이를 살펴보세요. 에테리온 엣지 비전은 브라우저와 엣지 기기에서 영상 AI를 실험하는 오픈소스 연구 프로젝트입니다.

[**이 장면으로 직접 실행 ↗**](https://vision.atrn.ai/tiles.html?view=local&still=s09-3&lang=ko)　·　[데모 찾기](https://vision.atrn.ai/explore.html?lang=ko)

<a href="https://vision.atrn.ai/tiles.html?view=local&amp;still=s09-3&amp;lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/clocks/worker-phone.ko.jpg">
    <img src="docs/images/clocks/inference.ko.jpg" alt="Chrome에서 YOLO26s를 실행한 실제 화면. 현장 전경과 같은 작업자를 확대한 NMS 및 SCAHI F2 결과입니다." width="100%">
  </picture>
</a>

**이 장면 분석**을 누르세요. 같은 모델이 사진 전체와 서로 겹치는 네 조각을 분석합니다. 상자를 하나 고르면 반대편에서 가장 많이 겹치는 후보를 보여줍니다. 이 사진에는 정답 주석이 없어 **상자 수로 실제 인원수를 알 수 없습니다.**

<sub>Chrome · YOLO26s · WebGPU + WASM · Arman Keresh · IITU v1 · CC BY 4.0 · [발췌·확대·표시 추가](docs/clocks.ko.md) · [촬영 화면의 시각 비교](https://vision.atrn.ai/clocks.html?view=read&sample=S09&step=4&lang=ko)</sub>

</details>

**화면을 4픽셀 옮겨도 같은 자세가 나올까요?** 멀리서 찍은 공사 현장 한 장면에서 한 자세가 세 방향 이상 일치한 프레임을 셌습니다. 250프레임 중 전체 화면의 평가 구역에서는 두 모델 모두 0개, 중앙을 3배로 확대하면 **YOLO11n은 39개, YOLO26n은 8개**였습니다. 여러 번 일치한 자세도 틀릴 수 있습니다. [저장된 결과 탐색](https://vision.atrn.ai/browser.html?study=crop&frame=101&metric=repeat&lang=ko) · [확대해 직접 실행](https://vision.atrn.ai/browser.html?model=multi&clip=slab&pair=1&panes=both&zoom=3&at=4.071&inspect=1&lang=ko) · [방법과 집계](docs/camera-lab.ko.md)

## 양쪽 모두 3개, 같은 위치일까요?

합성 창고의 같은 시각을 두 가지로 렌더링했습니다. YOLO11n이 양쪽에서 세 개씩 찾았지만 **같은 정답 위치에 겹친 상자는 두 개**입니다. 선반 옆 작업자를 확대하고 점수 기준을 0.35에서 0.15로 낮춰 보세요. 같은 위치에서 결과가 달라지는 이유를 확인할 수 있습니다.

<a href="https://vision.atrn.ai/warehouse.html?lang=ko&amp;cam=16&amp;frame=225&amp;model=vehicle&amp;box=2">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/warehouse/phone.ko.jpg">
    <img src="docs/images/warehouse/pair.ko.jpg" alt="합성 창고 16번 카메라. 선택한 위치의 점수가 한쪽은 0.206, 다른 쪽은 0.500입니다." width="100%">
  </picture>
</a>

[**브라우저에서 비교 ↗**](https://vision.atrn.ai/warehouse.html?lang=ko&cam=16&frame=225&model=vehicle&box=2)　·　[카메라 16대 결과](https://vision.atrn.ai/warehouse.html?lang=ko&chart=scale#whStudy)　·　[방법과 한계](docs/warehouse.ko.md)

합성 창고 한 곳에서 얻은 정답 상자 7,754개에는 같은 작업자가 여러 번 나옵니다. 사전 계산 결과를 보거나 YOLO 세 모델을 직접 실행할 수 있습니다. RT-DETRv4-S를 실행하려면 로컬에서 별도로 변환해야 합니다.

<sub>Chrome · NVIDIA Physical AI Smart Spaces · MTMC_Tracking_2026 · CC BY 4.0 · [020 / 021](media/SOURCES.ko.md)</sub>

## 공개 장면과 내 영상으로 실험하기

설치 없이 바로 열 수 있습니다. [내 파일](https://vision.atrn.ai/explore.html?lang=ko&input=file&mode=run)이나 [웹캠](https://vision.atrn.ai/explore.html?lang=ko&input=camera&mode=run)으로 가능한 실험을 찾은 뒤 입력을 고르고 모델을 실행하세요. 처음에는 가중치와 추론 엔진을 내려받을 수 있습니다. 화면과 검색은 한국어·영어·일본어를 지원합니다.

**[매번 같은 곳에 찍힌 관절도 틀릴 수 있을까요?](https://vision.atrn.ai/browser.html?study=torso&detail=1&lang=ko)** · 자세 모델 3종<br>
비교선을 뒤쪽 승객 위로 옮겨 RF-DETR Keypoint Preview와 YOLO 두 모델을 비교하세요. 296장으로 확인해 보니 같은 수의 자세를 고를 때 다섯 번 실행하는 방법이 점수순으로 고르는 방법보다 낫다는 뚜렷한 근거는 없었습니다. [검증 차트](https://vision.atrn.ai/browser.html?study=torso&panel=labels&lang=ko) · [실행 방법과 판정 기준](docs/pose-check.ko.md) · [결과 파일](outputs/torso-check.json)

**[같은 역 사진에서 왜 한 번은 9건, 한 번은 11건일까요?](https://vision.atrn.ai/browser.html?study=torso&panel=pixels&lang=ko)** · 브라우저 추론<br>
비교선을 움직이면 눈으로 구별하기 어려운 색상 차이가 드러납니다. 두 입력에 RF-DETR을 실행해 한쪽에만 남은 자세 후보를 살펴보세요. 같은 기기에서 Chrome은 9건과 11건, WebKit은 둘 다 9건이었습니다. [296장 집계](https://vision.atrn.ai/browser.html?study=torso&panel=pixels&lang=ko#pxStudy) · [실험 재현 방법](docs/pixels.ko.md)

**[역에서 같은 사람의 자세 비교](https://vision.atrn.ai/browser.html?model=multi&clip=hall&at=2.8&pair=1&line=59&lang=ko)** · 브라우저 추론<br>
YOLO11n과 YOLO26n을 함께 실행하세요. 비교선을 옮기거나 **두 화면**을 선택하세요. 내 영상의 원본을 감추려면 **뼈대만**을 선택하세요.

**[드라이아이스도 연기로 보일까요?](https://vision.atrn.ai/plume.html?view=indoor&lang=ko&take=R15&models=1)** · 브라우저 추론과 센서 기록<br>
**AI 비교**를 누르고 1×와 2×를 바꾸며 같은 프레임을 확인하세요. [불꽃이 보이는데 센서 기록이 끊긴 장면](https://vision.atrn.ai/plume.html?view=indoor&lang=ko&take=R22&frame=275)도 있습니다. [실험 33회의 결과와 한계](docs/indoor.ko.md)

**[주차장 차량 화재](https://vision.atrn.ai/plume.html?view=local&task=smoke&lang=ko)** · 브라우저 추론<br>
연기 모델 두 개를 실행해 같은 프레임에서 점수를 비교합니다.

**[먼 거리의 안전모](https://vision.atrn.ai/focus.html?sample=bridge&at=9&slot=1&lang=ko)** · 결과 재생<br>
교량 위 작업자를 골라 전체 화면과 확대 화면을 비교합니다. [직접 실행](https://vision.atrn.ai/focus.html?lang=ko&sample=road&slot=4)

**[연출한 낙상](https://vision.atrn.ai/fall-review.html?clip=backward&frame=76&mode=pose&lang=ko)** · 결과 재생<br>
원본 영상 없이 관절 그림으로 첫 경보 시점을 비교합니다. [프레임을 일부 빼고 보기](https://vision.atrn.ai/dropouts.html?lang=ko&clip=forward&tick=20)

**[교차하는 보행자](https://vision.atrn.ai/field.html?clip=hall&lang=ko)** · 결과 재생<br>
통로에서 사람이 스쳐 갈 때의 추적 결과를 봅니다. [가림 조건으로 비교](https://vision.atrn.ai/bands.html?lang=ko&cam=24&rate=3&mask=1#paired) · [긴 공백 옮기기](https://vision.atrn.ai/bands.html?lang=ko&study=elapsed&cam=24&pace=early&mask=1&step=3) ([연구 노트](docs/elapsed.ko.md))

**[두 카메라에 찍힌 차량](https://vision.atrn.ai/offsets.html?view=pair&at=36.0&clock=filename&lang=ko)** · 브라우저 추론<br>
두 영상의 재생 시점을 맞추고 양쪽에서 차량을 검출합니다.

**[4채널 관제](https://vision.atrn.ai/dispatch.html?clip=inspect&view=monitor&lang=ko)** · 브라우저 추론<br>
AI를 시작하고 이벤트를 눌러 해당 장면을 다시 봅니다. [사례 네 편 재생](https://vision.atrn.ai/dispatch.html?lang=ko&clip=inspect)은 가중치가 필요 없습니다.

<a href="https://vision.atrn.ai/browser.html?study=torso&amp;detail=1&amp;lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/pose-check/phone.ko.jpg">
    <img src="docs/images/pose-check/live.ko.jpg" alt="Chrome에서 역 통로를 확대했습니다. 넓은 화면은 직접 실행한 결과이며 휴대폰 화면은 저장된 뼈대입니다." width="100%">
  </picture>
</a>

<sub>Chrome · 넓은 화면은 WebGPU + WASM 직접 실행 · 좁은 화면은 WASM 저장 결과 · Slleong · Kwasa Damansara Station 2 · CC0 · [무음 발췌·결과 표시](media/SOURCES.ko.md) · [화면 사용법](docs/explore.ko.md)</sub>

## 브라우저가 두 모델을 비교하는 과정

[비교 화면](https://vision.atrn.ai/?lang=ko&clip=mdina&frame=20)에서 **두 모델 동시 실행**을 누르세요. 같은 프레임을 두 웹 워커에 전달하고 두 결과가 모두 도착하면 화면을 갱신합니다. 기본 조합은 ONNX Runtime Web과 WASM을 사용합니다. 일부 실험에서는 WebGPU를 먼저 시도하고, 지원되지 않으면 WASM으로 실행합니다.

<a href="https://vision.atrn.ai/?clip=mdina&amp;frame=20&amp;lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/pipeline-narrow.ko.svg">
    <img src="docs/images/guide/pipeline.ko.svg" alt="같은 프레임을 별도 워커의 YOLO11n과 YOLO26n으로 보내 두 결과가 도착하면 비교 화면을 갱신합니다." width="100%">
  </picture>
</a>

선택한 파일과 웹캠의 프레임은 서버로 보내지 않고 탭 안에서 처리합니다. 4채널 관제 화면은 이벤트 이미지 최대 40장을 메모리에 둘 수 있습니다. **메타데이터만 보관**을 켜면 기존 이미지를 지우고 새 이미지도 남기지 않습니다. 사용 권한이 있는 영상으로만 실험하세요.

## 트럭 한 대를 열 시점에서 비교하면

5.60초의 [112번 프레임](https://vision.atrn.ai/evidence.html?lang=ko&frame=112)을 열어 보세요. 두 모델 모두 트럭을 찾았습니다. YOLO26n이 그린 상자와 사람이 표시한 기준 상자의 겹침 비율(IoU)은 소수점 넷째 자리까지 **0.4998**입니다. 기준을 **0.50에서 0.49로** 낮추면 상자는 그대로인데도 정답으로 인정됩니다.

<a href="https://vision.atrn.ai/evidence.html?frame=112&amp;lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/frames-narrow.ko.svg">
    <img src="docs/images/guide/frames.ko.svg" alt="IoU 0.50 이상을 만족한 프레임은 YOLO11n 10개, YOLO26n 7개입니다. 두 판정은 48, 112, 144번 프레임에서 다릅니다." width="100%">
  </picture>
</a>

IoU 0.50 이상으로 집계하면 YOLO11n은 **10/10**, YOLO26n은 **7/10**입니다. 한 차량을 반복해서 관찰했으므로 다른 도로에서의 우열을 판단할 근거는 부족합니다.

[**실제 검출 상자 ↗**](https://vision.atrn.ai/evidence.html?frame=112&lang=ko)　·　[수동 기준 상자](outputs/truck-reference.json)　·　Ds02006 · NewAsphaltToleBi · [Public domain](media/SOURCES.ko.md)

## 어떤 조건에서 결과가 달라질까요?

<a href="https://vision.atrn.ai/evidence.html?condition=jpeg&amp;lang=ko#quality">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/compression-narrow.ko.svg">
    <img src="docs/images/guide/compression.ko.svg" alt="JPEG 품질 30으로 다시 압축하자 작은 사람 검출이 YOLO26s는 284건에서 145건, RT-DETRv4-S는 259건에서 170건으로 줄면서 두 모델의 순서가 바뀌었습니다." width="100%">
  </picture>
</a>

**[작게 보이는 사람](docs/detector-trial.ko.md)**<br>
원본에서 YOLO26s와 RT-DETRv4-S는 작은 사람을 각각 **284건, 259건** 찾았습니다. JPEG 품질 30으로 다시 압축하자 각각 **145건, 170건**을 찾았습니다. COCO 사진 300장으로 기준을 각각 0.35, 0.51로 정하고 별도 300장으로 평가했습니다. 압축본은 평가 사진을 변환한 것입니다.

**[안전모 미착용](docs/focus.ko.md)**<br>
사진 200장에서 미착용으로 표시된 179건 중 YOLO26s PPE가 전체 화면에서 **30건**, 사람별 확대에서 **56건**을 맞혔습니다. 확대 후에도 **123건**을 놓쳤습니다. 이전에 본 자료를 재사용한 예비 실험입니다. 안전모 상자가 없다는 이유만으로 미착용을 판정할 수 없습니다.

**[불꽃 신호](docs/plume.ko.md)**<br>
FIRESENSE에서 Flame 640과 Fire Viewer YOLO26s 928 모두 불꽃이 있는 **11편 전부**에 반응했습니다. 불꽃이 없는 16편 중에서는 각각 **15편과 2편**에 반응했습니다. 초당 5회 관찰하고 최대 세 시점 중 두 번 점수가 0.25 이상이면 영상 한 편을 한 건으로 셌습니다. 이 주석으로는 탐지 지연을 알 수 없습니다.

**[30쌍이 모두 동점인데 평균이 오른 이유](docs/indoor-windows.ko.md)**<br>
모든 실험에서 처음 175초를 남기고 영상 점수 0.25 미만을 0으로 바꾸자 8월 10일의 30쌍이 모두 동점이 됐습니다. 동점에 반 점씩 주기 때문에 두 날짜의 평균 순위 점수는 **68.3%에서 75.0%**로 올랐습니다. [직접 바꿔 보기](https://vision.atrn.ai/plume.html?view=indoor&lang=ko&rank=C&precision=cut#iwChart)

**[연출한 낙상](docs/fall-review.ko.md)**<br>
같은 관절 좌표를 쓴 두 규칙 중 시계열 규칙은 **3.80초**, 순간 자세 규칙은 **4.20초**에 처음 반응했습니다. 뒤로 넘어지는 연출 한 사례입니다. 두 숫자는 영상 속 시각입니다. 지연을 재려면 낙상 시작점부터 정해야 합니다.

**[오탐은 줄고, 놓친 낙상은 늘었습니다](docs/fall-transfer.ko.md)**<br>
실내 영상 87편에서 같은 YOLO11n-pose 자세를 초당 5번씩 사용했습니다. 순간 자세에서 시계열로 바꾸자 일상 동작 69편 중 오탐은 **40편에서 11편**으로, 연출한 낙상 18편 중 검출은 **13편에서 5편**으로 줄었습니다. 보류는 1편에서 6편으로 늘었습니다. 영상 단위로 비교한 소규모 외부 평가입니다. [같은 영상의 판정 변화 보기](https://vision.atrn.ai/fall-transfer.html?lang=ko)

**실험 결과 파일**　[JPEG](outputs/detector-stress.json)　·　[PPE](outputs/focus-study.json)　·　[FIRESENSE](outputs/plume.json)　·　[자세 신호](outputs/alert-playback.json)

[연구 노트](https://vision.atrn.ai/findings.ko.html)　·　[PDF](docs/research/Edge-Vision-Study-KO.pdf)　·　[낙상 연구](https://vision.atrn.ai/fall-study.ko.html)　·　[PDF](docs/research/Fall-Study-KO.pdf)

## 주제별 실험 안내

| 실험 안내 | 브라우저에서 열기 |
| --- | --- |
| [먼 거리의 카메라에서 보이는 것](docs/walkthrough/views.ko.md) | [카메라 시간차 확인](https://vision.atrn.ai/offsets.html?view=pair&clock=filename&at=36.0&lang=ko) |
| [모델 실행부터 이벤트 검토까지](docs/walkthrough/browser.ko.md) | [사건 구간 기록](https://vision.atrn.ai/annotation.html?clip=paver&tick=8&lang=ko#anWorkspace) |
| [낙상 판정의 시점과 구간](docs/walkthrough/falls.ko.md) | [프레임 저하 실험](https://vision.atrn.ai/dropouts.html?clip=forward&tick=20&lang=ko) |
| [가림과 시점 변화 속에서 사람 추적하기](docs/walkthrough/tracking.ko.md) | [추적기 6종 비교](https://vision.atrn.ai/tracker.html?view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180&lang=ko) |
| [네 채널의 갱신 간격 측정](docs/walkthrough/channels.ko.md) | [30분 실행 기록 확인](https://vision.atrn.ai/timing.html?longRun=2&longMinute=1&longMeasure=shown&lang=ko#worker-minutes) |
| [입력 조건별 검출기 비교](docs/walkthrough/detectors.ko.md) | [압축 조건 전환](https://vision.atrn.ai/evidence.html?condition=jpeg&lang=ko#quality) |
| [로컬 실행과 검증, 배포 파일 만들기](docs/walkthrough/local.ko.md) | [내 기기에서 측정](https://vision.atrn.ai/devices.html?lang=ko) |

**기기 지연 측정**에는 공개 이미지 3장을 반복 사용합니다. 모델당 12회에서는 순위 방식의 P95가 최댓값과 같습니다. 120회를 선택하면 P95(오름차순 114번째)와 가장 느린 6회의 평균을 따로 표시합니다. 비교 화면에서 120회 측정 파일을 열면 12회 기준값은 숨깁니다.

[화면 이동과 단축키](docs/explore.ko.md)　·　[여러 사람을 직접 추적](https://vision.atrn.ai/browser.html?model=multi&lang=ko)　·　[대상자 분할과 사건 단위 평가](research/validation-protocol.ko.md)　·　[실험 기록](docs/notebook.ko.md)

## 내 컴퓨터에서 실행하기

[장치와 설치 안내](docs/hardware.ko.md)

저장소를 내려받고 Python 3.9 이상으로 최상위 폴더에서 실행하세요.

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[로컬 데모 찾기](http://127.0.0.1:8787/explore.html?lang=ko)를 여세요. 오프라인에서 사용하려면 연결을 끊기 전에 [모델 캐시를 준비하고 검증](docs/hardware.ko.md)하세요. 웹의 JPEG 실험은 저장된 결과를 보여줍니다. RT-DETRv4-S를 직접 실행하려면 [가중치를 로컬에서 변환](docs/detector-trial.ko.md)하세요.

## 코드·영상·가중치 이용 조건

- **자체 코드와 도표**에는 [Apache-2.0](LICENSE)을 적용합니다.
- **영상과 주석**의 이용 조건은 자료마다 다릅니다. 재사용 전 [출처와 편집 내역](media/SOURCES.ko.md), [데이터 매니페스트](research/data-manifest.ko.md)를 확인하세요. 연출·합성·편집으로 만든 예시는 따로 표시합니다.
- **외부 모델**은 각 배포처의 라이선스를 따릅니다. 외부 모델의 가중치는 포함하지 않습니다. 자체 학습한 [구역 선택 계수](outputs/zoom-weights.json)는 Apache-2.0으로 함께 공개합니다. [브라우저 모델 출처와 해시](browser-models.json), [불꽃·연기 모델 목록](outputs/plume-assets.json)을 참고해 사용과 재배포 조건을 원본에서 확인하세요.

**Aetherion Co., Ltd.**　[홈페이지](https://atrn.ai/)　·　[YouTube](https://www.youtube.com/@aetherion-dt)
