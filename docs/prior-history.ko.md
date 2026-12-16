[English](prior-history.md) · **한국어** · [日本語](prior-history.ja.md)

# 추적에 직전 화면을 쓰면 복사본과 어떤 차이가 날까요?

[F2C24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) · [F2C17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) · [직전 1장 → 직전 5장](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3) · [측정 전에 공개한 실험 계획 · 7727a3f](https://github.com/aetherion-dt/aetherion-edge-vision/blob/7727a3ff153003a6a460c999864778125b45c065/research/prefix-plan.json)

**추적기 갱신 횟수를 맞춰도 직전 화면을 썼을 때의 효과는 카메라마다 달랐습니다.** 첫 검출 결과를 복사해 먼저 입력한 경우를 A, 0.2초 전 화면에서 검출한 결과를 먼저 입력한 경우를 B로 정했습니다. 두 조건에서 이후 1초 동안의 입력은 같습니다. 결과는 미리 계산했습니다.

[![24번 카메라의 ByteTrack 입력 시점과 전체 27쌍 중 11쌍, 12쌍이 맞은 두 조건](images/prior-history/compare.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)

YOLO26s로 화면 중앙을 겹쳐 나눠 검출하고 마지막 두 관측 사이를 800ms로 벌렸습니다. 아래는 ByteTrack의 결과입니다. 맨 오른쪽은 실제 관측을 다섯 번 준 추가 실험입니다.

| 카메라 | 전체 쌍 | 양 끝 검출 | 시작 번호 · A → B | 일치 · A → B | 일치 · 직전 5장 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 29 | 5 | 5 → 2 | 2 → 1 | [0](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 27 | 17 | 17 → 13 | 11 → 12 | [16](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) |

24번에서는 시작 번호를 받은 쌍이 17쌍에서 13쌍으로 줄었는데도 올바른 연결은 11쌍에서 12쌍으로 늘었습니다. 17번에서는 시작 번호를 받은 쌍이 5쌍에서 2쌍으로 줄고 올바른 연결도 2쌍에서 1쌍으로 줄었습니다. **일찍 번호를 받았다는 것만으로는 1초 뒤에도 연결이 맞을지 알 수 없습니다.**

## 한 구간을 빼면 결과가 어떻게 바뀔까요?

[24번의 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)에서 A가 맞힌 쌍은 2쌍 중 1쌍, B는 2쌍이었습니다. [17번의 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0)에서는 A가 1쌍을 맞혔고 B는 놓쳤습니다. 이 구간 하나씩을 제외하면 두 카메라 모두 A와 B의 총 일치 건수가 같아집니다. 같은 사람이 여러 구간에 등장할 수 있으므로 구간별 건수를 서로 독립인 사례 수로 보지 않습니다.

[![F2C24의 13개 구간, 03:08 시점의 내역과 추적기 6종 비교](images/prior-history/intervals.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)

- **달라진 구간 보기**를 누르면 일치 건수에 차이가 난 구간으로 이동합니다. 시각 버튼을 누르거나 좌우 방향키로 1초씩 이동할 수도 있습니다. 위쪽 합계는 항상 13개 구간을 기준으로 합니다.
- **양 끝 사진 보기**는 같은 시각의 사진이 있는 1초 추적 화면을 엽니다. 그 화면의 수치는 자체 복구 규칙으로 계산했습니다. 원래 비교로 돌아가려면 브라우저에서 뒤로 가기를 누르세요.
- **전체 결과 내역**을 펼치면 어느 한쪽의 검출 누락, 시작 번호 없음, 연결 일치, 다른 주석 상자에 연결, 주석과 대응하지 않는 상자에 연결, 이어진 상자 없음으로 나눠 셉니다. 한 쌍은 조건마다 한 번만 집계합니다.

## 어떤 쌍을 셌나요?

[앞선 실험](tracker-start.ko.md)에서는 카메라별로 03:00부터 시작하는 14개 구간을 사용했습니다. 이번에는 시작 직전 1초를 확보하기 위해 모든 조건에서 첫 구간을 뺐습니다. 시작 시각은 03:01부터 03:13까지, 마지막 종료 시각은 03:14입니다. 이 때문에 앞선 표와 분모가 다릅니다.

[1초 추적 실험](one-second.ko.md)과 같은 기준으로 원본 960 × 540 주석 중 양 끝에서 모두 완전히 보이고 높이가 60 이하인 사람 상자를 골랐습니다. 원본 주석에서 같은 사람으로 묶인 두 상자를 한 쌍으로 봅니다. 그 묶음은 해당 1초 안에서만 사용합니다. 중간 주석을 보간하지 않습니다. 원본 주석에도 오류가 있을 수 있습니다.

검출기는 점수가 0.15 이상인 사람 후보를 같은 순서로 모든 추적기에 줍니다. 채점할 때는 각 끝점에서 점수 0.35 이상인 검출을 높은 점수부터 살핍니다. 사람이 표시한 상자와 겹치는 정도인 IoU가 0.50 이상일 때 한 번씩 대응시킵니다. 추적기는 주석을 보지 않습니다. 검출기가 양 끝을 모두 찾은 쌍에 대해 시작 상자에 붙은 번호가 1초 뒤에 기대한 상자와 이어졌는지 봅니다. 다른 주석 상자에 연결된 건수는 별도로 표시합니다.

## 사전에 정한 비교 결과

카메라별로 6가지 방법 모두 A → B 순서입니다. 주 지표의 분모는 모든 주석 쌍입니다. 양 끝을 검출한 쌍으로 분모를 제한한 값도 함께 냈습니다. 두 분모 중 뒤쪽이 0인 조건에서는 비율을 생략합니다. 추적기 이름을 누르면 해당 조건이 열립니다.

| 카메라 · 추적기 | 시작 번호 | 일치 | 다른 상자 | 일치 / 전체 쌍 | 일치 / 양 끝 검출 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [17 · 자체 복구](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 5 → 5 | 2 → 2 | 0 → 0 | 2/29 → 2/29 | 2/5 → 2/5 |
| [17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | 5 → 2 | 1 → 0 | 0 → 0 | 1/29 → 0/29 | 1/5 → 0/5 |
| [17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 5 → 2 | 2 → 1 | 0 → 0 | 2/29 → 1/29 | 2/5 → 1/5 |
| [17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=188&pair=0) | 5 → 2 | 2 → 0 | 0 → 0 | 2/29 → 0/29 | 2/5 → 0/5 |
| [17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=188&pair=0) | 5 → 2 | 2 → 0 | 0 → 0 | 2/29 → 0/29 | 2/5 → 0/5 |
| [17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=192&pair=0) | 5 → 2 | 2 → 1 | 0 → 0 | 2/29 → 1/29 | 2/5 → 1/5 |
| [24 · 자체 복구](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 17 → 17 | 7 → 7 | 0 → 0 | 7/27 → 7/27 | 7/17 → 7/17 |
| [24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | 17 → 12 | 8 → 10 | 0 → 0 | 8/27 → 10/27 | 8/17 → 10/17 |
| [24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 17 → 13 | 11 → 12 | 0 → 0 | 11/27 → 12/27 | 11/17 → 12/17 |
| [24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=183&pair=0) | 17 → 12 | 9 → 11 | 0 → 0 | 9/27 → 11/27 | 9/17 → 11/17 |
| [24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=192&pair=0) | 17 → 12 | 6 → 7 | 0 → 0 | 6/27 → 7/27 | 6/17 → 7/17 |
| [24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=188&pair=0) | 17 → 15 | 8 → 9 | 0 → 0 | 8/27 → 9/27 | 8/17 → 9/17 |

## 변화가 특정 구간에 몰렸나요?

차이는 B에서 A를 뺀 값입니다. 증가·동일·감소는 일치 건수를 비교한 구간 수입니다. 마지막 열은 13번에 걸쳐 매번 한 구간을 빼고 나머지 12개에서 일치 건수 차이의 합을 구한 최솟값과 최댓값입니다. 표본의 영향을 보여주는 기술 통계로, 신뢰구간이나 유의성 검정으로 해석할 수 없습니다. 합계가 같아도 연결된 개별 쌍은 달라질 수 있습니다.

| 카메라 · 추적기 | Δ 시작 번호 | Δ 일치 | Δ 다른 상자 | 증가 | 동일 | 감소 | 하나씩 제외 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · 자체 복구](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 0 | 0 | 0 | 0 | 13 | 0 | 0 … 0 |
| [17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | −3 | −1 | 0 | 0 | 12 | 1 | −1 … 0 |
| [17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | −3 | −1 | 0 | 0 | 12 | 1 | −1 … 0 |
| [17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=188&pair=0) | −3 | −2 | 0 | 0 | 11 | 2 | −2 … −1 |
| [17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=188&pair=0) | −3 | −2 | 0 | 0 | 11 | 2 | −2 … −1 |
| [17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=192&pair=0) | −3 | −1 | 0 | 0 | 12 | 1 | −1 … 0 |
| [24 · 자체 복구](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=recovery&t=181&pair=0) | 0 | 0 | 0 | 0 | 13 | 0 | 0 … 0 |
| [24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=0) | −5 | +2 | 0 | 2 | 11 | 0 | +1 … +2 |
| [24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | −4 | +1 | 0 | 1 | 12 | 0 | 0 … +1 |
| [24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=183&pair=0) | −5 | +2 | 0 | 2 | 11 | 0 | +1 … +2 |
| [24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=192&pair=0) | −5 | +1 | 0 | 1 | 12 | 0 | 0 … +1 |
| [24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=188&pair=0) | −2 | +1 | 0 | 1 | 12 | 0 | 0 … +1 |

<details>
<summary>ByteTrack의 구간별 내역을 두 카메라에서 확인하기</summary>

각 행의 시각을 눌러 해당 구간을 엽니다. 복사, 직전 1장, 직전 5장 열은 각각 올바른 연결 건수입니다.

| 카메라 · 시작 시각 | 전체 쌍 | 양 끝 검출 | 복사 | 직전 1장 | 직전 5장 | Δ B − A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · 03:01](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=181&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:02](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=182&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:03](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=183&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:04](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=0) | 3 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:05](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=185&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:06](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=186&pair=0) | 1 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:07](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=187&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [17 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 2 | 1 | 1 | 1 | 0 | 0 |
| [17 · 03:09](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=189&pair=0) | 2 | 1 | 0 | 0 | 0 | 0 |
| [17 · 03:10](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=190&pair=0) | 2 | 1 | 0 | 0 | 0 | 0 |
| [17 · 03:11](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=191&pair=0) | 2 | 1 | 0 | 0 | 0 | 0 |
| [17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 2 | 1 | 1 | 0 | 0 | −1 |
| [17 · 03:13](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=193&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [24 · 03:01](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=181&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [24 · 03:02](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=182&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |
| [24 · 03:03](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=183&pair=0) | 2 | 1 | 1 | 1 | 1 | 0 |
| [24 · 03:04](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=0) | 2 | 1 | 0 | 0 | 1 | 0 |
| [24 · 03:05](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=185&pair=0) | 3 | 2 | 1 | 1 | 1 | 0 |
| [24 · 03:06](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=186&pair=0) | 2 | 2 | 1 | 1 | 2 | 0 |
| [24 · 03:07](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=187&pair=0) | 3 | 2 | 1 | 1 | 2 | 0 |
| [24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 2 | 2 | 1 | 2 | 2 | +1 |
| [24 · 03:09](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=189&pair=0) | 3 | 3 | 2 | 2 | 3 | 0 |
| [24 · 03:10](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=190&pair=0) | 1 | 1 | 1 | 1 | 1 | 0 |
| [24 · 03:11](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=191&pair=0) | 1 | 1 | 1 | 1 | 1 | 0 |
| [24 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 2 | 2 | 2 | 2 | 2 | 0 |
| [24 · 03:13](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=193&pair=0) | 2 | 0 | 0 | 0 | 0 | 0 |

</details>

## 직전 1초를 모두 사용하면 어떨까요?

각 칸은 전체 주석 쌍 중 1초 뒤에 올바르게 이어진 수입니다. 마지막 열은 직전 5장을 쓴 결과에서 직전 1장을 쓴 결과를 뺀 값입니다.

| 카메라 · 추적기 | 없음 | 복사 | 빈 입력 | 직전 1장 | 직전 5장 | Δ 5 − 1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [17 · 자체 복구](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=192&pair=3) | 2 | 2 | 2 | 2 | 2 | 0 |
| [17 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=192&pair=3) | 0 | 1 | 0 | 0 | 0 | 0 |
| [17 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) | 0 | 2 | 0 | 1 | 0 | −1 |
| [17 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=192&pair=3) | 0 | 2 | 0 | 0 | 1 | +1 |
| [17 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=192&pair=3) | 2 | 2 | 0 | 0 | 0 | 0 |
| [17 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=192&pair=3) | 2 | 2 | 0 | 1 | 0 | −1 |
| [24 · 자체 복구](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=recovery&t=188&pair=3) | 7 | 7 | 7 | 7 | 7 | 0 |
| [24 · SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=188&pair=3) | 0 | 8 | 0 | 10 | 9 | −1 |
| [24 · ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) | 0 | 11 | 0 | 12 | 16 | +4 |
| [24 · OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=188&pair=3) | 0 | 9 | 0 | 11 | 10 | −1 |
| [24 · BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=188&pair=3) | 6 | 6 | 0 | 7 | 6 | −1 |
| [24 · C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=188&pair=3) | 7 | 8 | 0 | 9 | 14 | +5 |

[24번의 추가 비교](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3)에서 ByteTrack은 12쌍에서 16쌍으로 늘었습니다. 네 구간에서 1쌍씩 늘었고, 나머지 아홉 구간은 같았습니다. 17번에서는 1쌍에서 0쌍으로 줄었습니다. 입력 횟수도 네 번 늘었으므로 이 차이를 움직임 정보만의 효과로 해석할 수 없습니다. 여러 영상에서 다시 확인할 가설입니다.

### 측정 전의 다섯 조건

- `direct`는 추가 입력 없이 측정을 시작합니다.
- `repeat`는 0초의 검출 목록을 −0.2초에 한 번 복사해 넣습니다. 새로운 움직임 정보가 없는 인위적인 대조 조건입니다.
- `empty`는 −0.2초에 빈 목록을 한 번 줍니다. 시간만 진행하는 경우를 확인합니다.
- `previous`는 −0.2초의 실제 검출 결과를 한 번 줍니다.
- `second`는 −1.0초부터 −0.2초까지 0.2초 간격으로 실제 검출 결과를 다섯 번 줍니다.

구간, 방법, 입력 조건, 누락 수가 바뀔 때마다 새로 시작합니다. 측정 구간에는 0초부터 1초까지 0.2초 간격으로 6개 시점이 있습니다. 끝점 직전의 중간 검출을 0~4회 빼 마지막 관측 간격을 200~1,000ms로 바꿨습니다. 800ms 조건에서는 0초, 0.2초, 1초만 남습니다. 외부 구현 5종은 누락 시점에 빈 목록을 받습니다. 자체 규칙은 경과 시간을 반영하며 유지 한도는 950ms입니다. 자세·외형 특징이나 카메라 간 식별 정보를 쓰지 않았습니다.

## 재현과 검산

[`prefix-plan.json`](../research/prefix-plan.json) · [`prefix_trial.py`](../research/prefix_trial.py) · [`prefix-native.cjs`](../research/prefix-native.cjs) · [`verify_prefix.py`](../research/verify_prefix.py) · [`check-prefix.cjs`](../research/check-prefix.cjs) · [`prefix-runs.json`](../research/prefix-runs.json) · [`prefix-study.json`](../outputs/prefix-study.json)

카메라 2대 × 검출기 3종 × 분할 방식 3종 × 추적 방법 6종 × 관측 간격 5개 × 시작 조건 5개로 총 2,700개 조건입니다. 조건마다 13개 구간을 평가해 35,100행이 나왔습니다. 웹 화면에서는 다섯 가지 조건 조합을 비교하고 전체 구간을 CSV로 받을 수 있습니다. 영상과 가중치를 받지 않고도 Python 3.12로 공개 집계와 CSV를 확인할 수 있습니다. Node.js나 추적 패키지가 없으면 해당 선택 테스트는 건너뜁니다.

~~~sh
python3 research/verify_prefix.py
python3 -m unittest -q test_prefix
python3 research/verify_prefix.py --csv > prior-history.csv
~~~

실제 검출과 추적을 다시 돌리려면 Apple Silicon Mac에서 [추적기 6종 실행 안내](tracker-start.ko.md)에 따라 새 `campus-run`과 고정된 환경을 준비하세요. 같은 폴더에서 다음 명령을 한 번 실행합니다. 이전 결과는 덮어쓰지 않습니다.

~~~sh
source work/association-env/bin/activate
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python -W error::RuntimeWarning -m unittest -q test_prefix
python -W error::RuntimeWarning research/prefix_trial.py --run campus-run
python research/verify_prefix.py --run campus-run
~~~

실험에 앞서 합성 조건 6,300건을 확인했습니다. 본 실험은 매 실행에서 원본 142장의 시각과 픽셀 해시를 대조하고 검출기를 2,130회 호출했습니다. 이전 실험과 겹치는 14,040행이 일치했습니다. 같은 Mac에서 패키지를 새로 설치하고 동일한 검출 절차와 추적기 라이브러리를 사용해 다시 실행했습니다. 별도로 작성한 입력 변환과 집계 코드로 35,100행과 비교 결과 2,700건을 검산했습니다. 이 검산은 같은 자료를 사용하며 외부 기관의 독립 평가로 세지 않습니다. 아래는 원본 공개 파일과 줄바꿈이 LF인 CSV의 SHA-256입니다.

~~~text
prefix-plan.json  6048a2d63cdcb0fd4a21c6db2ca5436e15882109282c24d52c1182e98c0dfbab
prefix-runs.json  1271eb18a98e2cb32fc0b4b59280f65dbad9be9e002c3bef53501f7a910b0535
prefix-study.json 74f5064ad6b7415b786ebba730b53ae8c1d36da3824d6f1035c938ba26e08264
prior-history.csv d0ecaac3d606d4152a166f96450351d3a6919e5ba9c2fd56b26e4451edbecedc
~~~

## 자료를 해석하고 다시 쓸 때

[ToCaDa 2.0.0](https://zenodo.org/records/3697806) · Thierry Malon et al. · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Apache-2.0](../LICENSE) · [trackers 2.7.1](https://github.com/roboflow/trackers/releases/tag/2.7.1) · [SOURCES](../media/SOURCES.ko.md#field-pair-credits)

두 카메라는 같은 연출 장면을 담고 있습니다. 사전 계획을 공개할 때 이전 실험의 결과와 장면을 이미 살펴본 상태였습니다. 웹의 첫 화면은 차이를 살펴보기 위해 결과를 본 뒤 24번의 03:08로 정했습니다. 원본 주석의 묶음을 다른 구간이나 카메라로 이어 붙이지 않습니다. 실제 가림과 장기 추적, 쓰러짐이나 안전모 감지 성능은 별도 검증이 필요합니다.

이번에 추가한 가공 집계는 ToCaDa 2.0.0에서 파생해 CC BY 4.0으로 제공합니다. 프로젝트 코드와 별도 설치하는 추적기 패키지는 각각 Apache-2.0입니다. 검출기 가중치에는 각 배포자의 이용 조건이 적용됩니다. 이 비교에 원본 영상, 추가 사진, 검출 좌표, 개인별 경로, 영구 식별자나 모델 가중치를 넣지 않았습니다.
