# 낙상 판정의 시점과 구간

[English](falls.md) · **한국어** · [日本語](falls.ja.md)

[← 프로젝트 개요](../../README.ko.md)　·　[데모 찾기 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko)　·　실험 안내 3 / 7

연구용으로 공개한 예시입니다. 실제 안전 판정에 사용하지 마세요. 명령어는 저장소 최상위에서 실행합니다.

## 다른 실내 영상에서도 낙상 판정이 같을까요?

[87편의 판정 변화 보기](https://aetherion-dt.github.io/aetherion-edge-vision/fall-transfer.html?lang=ko)　·　[방법과 결과표](../fall-transfer.ko.md)

같은 자세 데이터를 두 방식에 넣고, 일상 동작과 연출한 낙상이 두 가지 가림 조건에서 어떻게 달라지는지 살펴봅니다. HARE에는 낙상 시작 시각이 없어서 아래의 시점 비교와 분리해 영상 단위로 평가했습니다.

## 두 시간축에서 낙상 신호가 나왔는데 왜 한쪽만 맞았을까요?

[직접 비교하기](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko&tick=20)　·　[두 개씩 누락](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko&run=2#study)　·　[네 가지 동작](https://aetherion-dt.github.io/aetherion-edge-vision/dropouts.html?lang=ko#actions)　·　[실험 노트](../dropouts.ko.md)

<picture>
  <source media="(max-width: 600px)" srcset="../images/dropouts/phone.ko.jpg">
  <img src="../images/dropouts/replay.ko.jpg" alt="입력은 각각 21개이고 겹침률은 70.0%와 22.9%인 두 시간축의 실제 화면" width="100%">
</picture>

**4.00초**에 두 시간축 모두 같은 연출 낙상에 신호를 냈습니다. 양쪽 모두 33개 중 21개를 썼습니다. 번갈아 빠지면 한 구간으로 이어져 주석과 **70.0%** 겹칩니다. 네 개씩 빠지면 두 구간으로 갈라지고, 입력 시각만으로 만들 수 있는 최대 겹침률도 **22.9%**에 그쳐 기준 30%에 미달합니다.

세 명의 낙상 61편을 가림 없이 시계열로 비교했습니다. 여덟 시작 위치에서 일치한 낙상은 평균 **32건에서 5.5건**으로 줄었습니다. 네 개씩 빠지면 입력 시각과 연결 규칙만으로 평균 47.375건이 기준을 넘을 수 없었습니다. 누락을 모의하고 미리 계산한 결과입니다. [Alam 외의 영상에서 추출한 스켈레톤 · GMDCSA-24 · CC BY 4.0](../../media/SOURCES.ko.md#fall-review-examples)

## 낙상 경보가 처음 울린 순간 비교하기

<picture>
  <source media="(max-width: 600px)" srcset="../images/fall-review/mobile.ko.jpg">
  <img src="../images/fall-review/player.ko.jpg" alt="한국어 데모에서 같은 76번 프레임을 보고 순간 자세는 일상 동작, 시계열은 낙상 경보로 판정한 화면">
</picture>

[뒤로 넘어지는 장면](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76)에서 **시계열은 3.80초, 순간 자세는 4.20초**에 첫 경보를 냅니다. 두 카드의 첫 경보 시각을 번갈아 눌러 보세요. 하단 35%의 관절을 가리거나 표본을 절반으로 줄이면 경보와 판정 보류 구간이 바뀝니다. 이 6편은 배포 영상에서 미리 계산한 사례입니다. [스켈레톤 전용 링크](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&clip=backward&frame=76&mode=pose)는 원본 영상을 요청하지 않습니다.

[4채널 실시간 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=forward&lang=ko)에서 **AI 시작**을 누르면 브라우저에서 AI가 실행됩니다. 공개 낙상 영상 3편에서 나온 **낙상 후보 → 이 시점의 두 방식 비교**를 선택하면 경보 전후 최대 5초를 확인할 수 있습니다. 비교 창을 닫아도 채널과 필터가 유지됩니다. 관제 경보와 두 연구용 판정은 서로 다른 규칙을 사용합니다.

[별도로 분석한 원본 영상 126편](https://aetherion-dt.github.io/aetherion-edge-vision/fall-review.html?lang=ko&method=trend&iou=0.3&tail=plus800#analysis)에서는 첫 경보를 그대로 두고 시계열 경보의 종료만 0.8초 늦춰 봤습니다. 주석과 일치한 낙상은 **34건에서 45건**으로 늘었지만, 일상 영상에서 경보가 울린 시간도 **95.8초에서 129.0초**로 늘었습니다. 첫 감지가 빨라진 사례는 없습니다. [연구 방법과 한계](../fall-review.ko.md) · [결과 차트](../images/fall-review/analysis.ko.jpg) · [모바일 화면](../images/fall-review/mobile.ko.jpg)

*실제 웹 데모 캡처. Alam 외, GMDCSA-24. CC BY 4.0 영상의 발췌·크기 조정·포즈 표시와 변경 내역은 [출처](../../media/SOURCES.ko.md#fall-review-examples)를 참고하세요.*

## 알림이 낙상 시간대에 울렸을까요?

[![재연 낙상 61건을 네 방식으로 분석한 실제 웹 화면. 시계열 방식에서 일치 34건, 시간 겹침 부족 20건, 알림 없음 7건입니다.](../images/cadence/alerts.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=trend&iou=0.3&lang=ko)

**조건 하나만 바꿔 보세요.** TCN 16을 선택한 [구간 비교 화면](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&method=tcn16&iou=0.3&lang=ko)에서 최소 시간 겹침 비율을 **0.3에서 0.1로** 낮춥니다. 같은 알림인데도 탐지 건수가 0건에서 10건으로 바뀝니다. 낙상 영상에서 나온 알림 55건 중 48건은 시간을 정확히 맞춰도 처음 기준을 채울 수 없을 만큼 짧았습니다.

| 비교 항목 | 순간 자세 | 시계열 변화 |
|---|---:|---:|
| [네 동작 구분](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=actions&lang=ko) · CAUCAFall v5 평균 재현율 | 77% | 73% |
| 같은 영상에서 화면 하단 35%에 있는 관절을 숨긴 경우 | 32.5% | 40% |
| [낙상 구간](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=alerts&lang=ko) · 시간 IoU 0.3 이상으로 탐지한 건수 | 34 / 61 | 34 / 61 |
| 일치하지 않은 알림 수 · 중복 알림 포함 | 85 | 105 |
| 일치한 알림의 추정 지연 중앙값 | 0.65초 | 0.60초 |

첫 실험은 10명 중 매번 2명을 학습에서 제외해 평가합니다. 쓰러짐·앉기·무릎 꿇기·물건 줍기에 같은 비중을 주고 보류도 분모에 넣었습니다. 두 번째는 이전에 살펴본 GMDCSA-24 영상 126편과 v2.1 시각 주석을 사용합니다. 200ms 간격의 표본으로 추정한 지연이므로 50ms 차이로 추론 속도의 우열을 판단할 수 없습니다. [설계와 한계](../pose-actions.ko.md) · [영상 단위 집계](../../outputs/action-study.json) · [구간 단위 집계](../../outputs/alert-study.json)

---

[← 모델 실행부터 이벤트 검토까지](browser.ko.md)　·　[가림과 시점 변화 속에서 사람 추적하기 →](tracking.ko.md)
