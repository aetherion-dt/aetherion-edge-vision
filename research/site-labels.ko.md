# 작게 찍힌 사람이 둘 이상으로 표시된 사진은 몇 장일까요?

[English](site-labels.md) · [한국어](site-labels.ko.md) · [日本語](site-labels.ja.md)

파일 이름을 기준으로 사진과 주석 12,135쌍을 대조했습니다. 모든 상자가 사진 안에 있고, 높이가 사진의 1/9 이하인 인물 상자가 두 개 이상인 후보는 **9개 장면의 사진 178장**이었습니다. 이 중 100장은 같은 장면입니다. 작은 좌표 오차를 허용하면 같은 9개 장면에서 201장이 남습니다. 사진을 받지 않고 주석만으로 재현할 수 있습니다.

[경계 이탈 없음](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=strict#source-audit) · [오차 허용](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=tolerant#source-audit) · [JSON](../outputs/site-labels.json) · [장면표 분석](scene-audit.ko.md)

| 조건과 환경 | 파일 쌍 | 보류 | 공란 | 사용 | 상자 2개 이상 | 작은 상자 2개 이상 | 장면 수 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [전체 · 경계 이탈 없음](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=strict#source-audit) | 12135 | 1251 | 35 | 10849 | 4288 | 178 | 9 |
| [건설현장 · 경계 이탈 없음](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=site&campus=all&limited=0&edge=strict#source-audit) | 5835 | 827 | 7 | 5001 | 1971 | 173 | 8 |
| [작업장 · 경계 이탈 없음](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=workshop&campus=all&limited=0&edge=strict#source-audit) | 6300 | 424 | 28 | 5848 | 2317 | 5 | 1 |
| [전체 · 오차 허용](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=tolerant#source-audit) | 12135 | 108 | 35 | 11992 | 4780 | 201 | 9 |
| [건설현장 · 오차 허용](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=site&campus=all&limited=0&edge=tolerant#source-audit) | 5835 | 1 | 7 | 5827 | 2295 | 196 | 8 |
| [작업장 · 오차 허용](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=workshop&campus=all&limited=0&edge=tolerant#source-audit) | 6300 | 107 | 28 | 6165 | 2485 | 5 | 1 |

장면 수를 제외한 수치는 파일 단위입니다. 마지막 열에는 작은 상자가 둘 이상인 후보 중 장면표의 서로 다른 영상 이름을 셌습니다. 영상 이름이 달라도 촬영 장소와 카메라, 참여자가 같을 수 있습니다. 독립 평가에 새로 넣은 자료는 없습니다.

## 상자 크기와 장면표 항목

| 조건과 환경 | 사람 상자 | 작은 상자 | 후보 사진 · 안전모 예 | 후보 사진 · 안전모 아니요 |
| --- | ---: | ---: | ---: | ---: |
| [전체 · 경계 이탈 없음](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=strict#source-audit) | 15766 | 999 | 6 | 172 |
| [건설현장 · 경계 이탈 없음](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=site&campus=all&limited=0&edge=strict#source-audit) | 7590 | 772 | 6 | 167 |
| [작업장 · 경계 이탈 없음](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=workshop&campus=all&limited=0&edge=strict#source-audit) | 8176 | 227 | 0 | 5 |
| [전체 · 오차 허용](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=tolerant#source-audit) | 17465 | 1091 | 8 | 193 |
| [건설현장 · 오차 허용](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=site&campus=all&limited=0&edge=tolerant#source-audit) | 8804 | 856 | 8 | 188 |
| [작업장 · 오차 허용](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=workshop&campus=all&limited=0&edge=tolerant#source-audit) | 8661 | 235 | 0 | 5 |

사람 상자와 작은 상자는 검사를 통과한 모든 비어 있지 않은 파일에서 셌습니다. 마지막 두 열만 작은 상자가 둘 이상인 사진으로 한정했습니다. 안전모 항목은 장면표의 값입니다. 특정 시점이나 개인의 착용 여부는 알 수 없으므로 위반 건수나 탐지 정밀도를 산출할 수 없습니다.

## 집계 방법

- JPEG와 주석 파일의 확장자를 제외한 이름을 맞췄습니다. 장면표 A열의 공백을 제거하고, 이미지 수가 양수인 영상명 110개를 대조했습니다. 모든 영상에서 파일 수와 Q열의 값이 같았습니다.
- 각 행을 분류 번호, 정규화된 중심 x·y, 너비와 높이로 해석했습니다. `classes.txt`에는 `person` 한 줄만 있습니다. 번호를 0부터 센다고 보았을 때 **분류 번호 1인 107행**에는 대응하는 항목이 없습니다. 뜻을 임의로 정하지 않았습니다.
- 나머지 중 16,293개는 경계 안에 있고, 1,174개는 가로나 세로 길이의 0.000001 이하만큼 경계를 넘었습니다. 두 개는 더 크게 벗어났습니다. 알 수 없는 분류나 허용 범위를 벗어난 상자가 하나라도 있으면 **그 주석 파일 전체**를 보류했습니다. 빈 파일 35개도 평가할 상자가 없어 분리했습니다.
- 기록된 높이가 사진 높이의 1/9 이하이면 작은 상자로 셌습니다. 높이 540픽셀에서 60픽셀에 해당합니다. 실제 거리와 안전모를 판독할 수 있는지는 별도 확인이 필요합니다. 두 경계 조건 모두 주석을 본 뒤 정한 탐색용 집계 기준입니다.

## 후속 실험용 사진 선정

별도 사진 실험에는 엄격한 조건을 통과한 장면 9개에서 한 장씩 고릅니다. 영상별로 파일명 끝의 숫자를 오름차순 정렬하고 가운데 항목을 선택했습니다. 짝수이면 가운데 둘 중 앞 항목을 씁니다. 상자 30개 중 작은 상자는 21개입니다. 사진과 검출 결과를 확인하기 전에 규칙을 고정했습니다. 작은 상자가 많은 사진을 의도적으로 택했으므로 원자료 전체의 분포를 대표하지 않습니다.

| 장면 | 후보 수 | 선택한 번호 | 작은 상자 | 전체 상자 |
| --- | ---: | ---: | ---: | ---: |
| Video25 | 7 | 312 | 2 | 3 |
| Video26 | 2 | 287 | 2 | 2 |
| Video27 | 57 | 285 | 3 | 4 |
| Video29 | 1 | 345 | 2 | 3 |
| Video35 | 100 | 511 | 3 | 5 |
| Video36 | 1 | 242 | 2 | 3 |
| Video38 | 1 | 592 | 3 | 4 |
| Video47 | 4 | 538 | 2 | 3 |
| Video86 | 5 | 2955 | 2 | 3 |

[고정한 실험 절차](site-trial-plan.json) · [선정 목록](site-trial-selection.json)

SHA-256　`71a4af689319c036d5cf12c377da0b3e01f7e6b0cf76d543dcb78657013ea49e`

## 주석 검산

마지막 명령은 curl로 배포 정보와 장면표를 받습니다. 대용량 압축 파일에서는 `classes.txt`부터 끝까지 주석과 목록에 해당하는 4,434,421바이트만 읽습니다. SHA-256과 주석 파일의 CRC를 확인합니다. 6,960,752,905바이트 전체의 MD5는 검증하지 않았습니다.

~~~sh
python3 research/site_labels.py
python3 -m unittest -q test_site_labels
python3 research/site_labels.py --remote
~~~

## 출처와 가공 범위

Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

파일명과 장면표를 연결하고 분류 번호를 해석한 뒤 상자를 걸러 집계했습니다. 가공한 표와 사진 선정 목록은 원본과 동일한 라이선스로 배포합니다. 집계 코드는 [Apache-2.0](../LICENSE)입니다.

## 작은 상자가 모두 멀리 있는 사람을 뜻할까요?

[선정 기준을 공개](https://github.com/aetherion-dt/aetherion-edge-vision/commit/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f)한 뒤, 고정한 사진 9장에 원본 주석을 겹쳐 로컬에서 살펴봤습니다. 다섯 모델을 사진에 적용하기 전에 해석에 주의가 필요한 세 장면을 기록했습니다.

- `Video26`　상자 하나가 빗금 무늬의 공사 표지판과 겹칩니다. 그 안에 사람이 보이는지 확인하기 어렵습니다.
- `Video29`　앞사람 뒤쪽에 작은 상자 두 개가 겹칩니다. 서로 다른 사람을 한 명씩 표시한 것인지 분명하지 않습니다.
- `Video36`　상자 하나는 카메라 가까이에 있는 사람의 머리와 상체 일부를 감쌉니다.

주 분석에는 **9장과 작은 상자 21개를 모두 유지**합니다. 위 세 장면을 통째로 빼고 **6장에 남은 작은 상자 15개**를 기준으로 사람 검출 일치 건수와 안전모 신호를 다시 셉니다. 핵심 비교는 점수 하한 0.35에서 전체 화면과 중앙이 겹치는 두 영역을 입력했을 때의 차이입니다. 9장에서 6장을 고르는 84가지 조합에서도 사람 검출 일치 건수의 변화 범위와 증가·동일·감소한 조합 수를 제시합니다.

한 차례의 육안 검토로 표시한 장면입니다. 원본 주석은 그대로 뒀고, 다른 장면에도 모호한 부분이 남아 있을 수 있습니다. 84개 조합은 서로 겹치고 주석 수도 달라집니다. 이 범위는 사진 선택에 따른 민감도를 보여줍니다. 독립 평가와 개인별 안전모 착용 검증은 별도로 필요합니다.

[site-sensitivity-plan.json](site-sensitivity-plan.json) · SHA-256　`5d408765b91f122520bc486383ae53edb29a5470690cfbfa6737f9d2c67a2a32`

<!-- field-pair -->
## 두 카메라와 산업현장 9개 장면

자료의 목록과 주석을 확인한 뒤, 미리 고른 산업현장 사진 9장과 캠퍼스 카메라 두 대를 각각 평가했습니다. 선정 목록은 그대로 유지했습니다. 탐색용 자료는 독립 현장 평가나 무사건 시간 집계에 넣지 않았습니다.

[사진을 나누면 두 카메라에서 모두 사람을 더 찾을까요?](../docs/two-views.ko.md) · [산업현장 9개 장면의 사람 검출과 안전모 신호](../docs/site-trial.ko.md) · [원본 출처와 변경 내용](../media/SOURCES.ko.md#field-pair-credits)
<!-- /field-pair -->
