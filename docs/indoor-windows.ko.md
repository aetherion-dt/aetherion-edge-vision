[English](indoor-windows.md) · [**한국어**](indoor-windows.ko.md) · [日本語](indoor-windows.ja.md)

# 모든 실험의 처음 175초만 보면 무엇이 달라질까요?

[직접 비교하기](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&window=first35#inWindow) · [30쌍이 모두 동점인 화면](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&rank=C&precision=cut#iwChart) · [계산 결과](../outputs/indoor-windows.json)

> 연구와 교육을 위한 실험입니다. 실제 안전 판정이나 화재 경보에 쓰지 마세요.

8월 10일에 기록한 연소 실험 6회와 대조 실험 5회를 하나씩 짝지으면 30쌍이 됩니다. **녹화 길이만으로도 28쌍에서 연소 실험의 점수가 더 높았습니다.** 실험 일정이 결과에 어떤 영향을 주는지 확인하기 위해 모든 기록의 처음 175초만 남겨 다시 계산했습니다. 가장 짧은 실험에 맞춘 길이입니다.

[![첫 175초를 선택한 화면. 왼쪽은 R22의 영상 점수와 센서 기록 공백, 오른쪽은 네 가지 입력의 순위 비교입니다.](images/indoor-windows/duration.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko#inWindow)

**영상에 센서를 더했을 때의 차이는 커졌지만, 두 순위 점수는 모두 낮아졌습니다.** 영상만 사용하면 93.3%에서 68.3%로, 영상과 센서를 함께 쓰면 100.0%에서 88.3%로 내려갔습니다. 두 입력 방식의 격차가 6.7%p에서 20.0%p로 커진 건 영상만 쓴 쪽이 더 크게 떨어졌기 때문입니다.

## 같은 날의 두 실험을 어떻게 비교할까요?

연소 실험의 점수가 더 높으면 1점, 동점이면 반 점, 대조 실험의 점수가 더 높으면 0점입니다. 날짜별 득점률을 구한 뒤 두 날짜에 같은 가중치를 줍니다. 표의 세 숫자는 **연소가 높음 / 동점 / 대조가 높음** 순서입니다.

| 입력과 구간 | 8월 4일 | 8월 10일 | 날짜별 평균 |
| --- | ---: | ---: | ---: |
| 영상 · 전체 | 4 / 0 / 0 | 26 / 0 / 4 | 93.3% |
| 센서 · 전체 | 4 / 0 / 0 | 30 / 0 / 0 | 100.0% |
| 영상 + 센서 · 전체 | 4 / 0 / 0 | 30 / 0 / 0 | 100.0% |
| 길이만 사용 · 전체 | 4 / 0 / 0 | 28 / 0 / 2 | 96.7% |
| 영상 · 처음 175초 | 4 / 0 / 0 | 10 / 2 / 18 | 68.3% |
| 센서 · 처음 175초 | 4 / 0 / 0 | 22 / 0 / 8 | 86.7% |
| 영상 + 센서 · 처음 175초 | 4 / 0 / 0 | 23 / 0 / 7 | 88.3% |
| 길이만 사용 · 처음 175초 | 0 / 4 / 0 | 0 / 30 / 0 | 50.0% |

- 8월 4일은 연소 1회와 대조 4회뿐입니다. 이 4쌍의 비중이 8월 10일의 30쌍과 같습니다. 여러 쌍에 같은 실험이 들어가므로 독립된 사건 34건으로 셀 수 없습니다.
- **순위와 표시 여부는 서로 다릅니다.** 첫 175초에 영상과 센서를 함께 쓰고 0점 이상을 표시하면, 닷새의 연소 실험 24회 중 19회와 대조 실험 9회 중 0회가 표시됩니다. 목재 4회와 시야가 가려진 헵테인 1회가 빠졌습니다. 연소 실험이라고 해도 처음부터 불꽃이 화면에 보였는지는 모릅니다.
- 길이를 같게 하면 길이만 쓴 모형은 항상 동점입니다. 이 경우 50%는 두 집단을 전혀 구분할 수 없다는 뜻입니다.

## 더 구별하기 어려워졌는데 평균이 오릅니다

[영상 점수가 0.25 미만일 때 0으로 바꿔 보세요.](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&rank=C&precision=cut#iwChart) 영상만 쓴 경우 8월 10일의 11개 실험에서 불꽃과 연기 점수의 95백분위수가 모두 0이 됩니다. 높은 점수가 잠깐 있었더라도 이 요약값에 남지 않을 수 있습니다.

<img src="images/indoor-windows/phone.ko.jpg" width="316" alt="8월 10일의 30쌍이 모두 동점이 돼도 두 날짜의 영상 순위 점수는 75.0%인 모바일 화면">

- 원래는 연소 실험이 높은 10쌍과 동점 2쌍으로 30점 만점에 11점이었습니다.
- 낮은 점수를 버리니 30쌍 모두 동점이 되어 15점을 얻었습니다. 8월 4일은 그대로 4점 만점입니다. 두 날짜의 평균은 68.3%에서 75.0%로 올랐습니다.
- 이 변경은 저장된 **영상 점수**에만 적용합니다. 모델 가중치의 정밀도를 바꾼 실험도, 경보 기준을 정하는 실험도 아닙니다. [원래 점수로 복원](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&rank=C#iwChart)하면 세 칸이 어떻게 바뀌는지 보세요.

## 라벨을 바꿔 보는 이유

[브라우저에서 다시 계산](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&shuffle=1#iwControls)을 누르면 날짜별 연소·대조 실험 수를 유지하면서 라벨을 배치하는 모든 경우를 계산합니다. 8월 4일의 5가지와 8월 10일의 462가지를 조합하면 원래 배치를 포함해 2,310가지입니다. 평가할 날의 라벨은 학습에 사용하지 않습니다.

![처음 175초에서 영상에 센서를 더한 차이의 분포. 원래 차이 이상인 경우는 2,310가지 중 275가지입니다.](images/indoor-windows/shuffle.ko.jpg)

영상에 센서를 더한 차이가 실제와 같거나 더 큰 배치는 전체 기록에서 550가지, 첫 175초에서 275가지였습니다. 전체 길이만 쓴 모형도 원래 순위 점수 이상인 배치가 8가지에 불과했습니다. 촬영 일정과 연소 여부가 맞물리면 이런 결과가 나올 수 있습니다. 실험 순서를 무작위라고 가정할 근거가 없어 이 횟수로 통계적 유의성이나 화재 확률을 주장하지 않습니다.

## 무엇을 고정했나요?

[원래 실험](indoor.ko.md)을 먼저 확인한 뒤 [후속 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f0444e402d5085d548532d6509e41090c5e63622/research/indoor-window-plan.json)을 공개하고 이 분석을 진행했습니다. 같은 실험실 자료를 다시 쓴 탐색 분석입니다. 새 현장이나 사건 탐지 성능을 검증하려면 별도 자료가 필요합니다.

- 33회 각각에서 전체 기록 또는 앞·가운데·끝의 60초, 120초, 175초를 사용했습니다. 10가지 구간 선택에 원래 점수, 소수점 둘째 자리로 반올림한 점수, 0.25 미만을 0으로 바꾼 점수를 적용해 30가지 조건을 만들었습니다.
- 영상은 5초마다 한 장씩 분석한 YOLO26s 928의 불꽃·연기 점수를 따로 요약했습니다. 센서는 6개 채널 각각에서 95백분위수와 5백분위수의 차이를 썼습니다. 처음과 끝은 영상과 센서를 모두 확인할 수 있는 구간이 기준입니다. R22의 마지막 95초는 채우지 않았습니다. 전체 길이 기준에는 이 시간도 포함됩니다.
- 평가할 날짜를 통째로 빼고 나머지 날짜에서 두 집단의 총 가중치를 같게 한 릿지 회귀를 다시 맞췄습니다. 표준화도 학습 자료만 사용했습니다. 웹 화면에서 먼저 확인한 수치 3,960개는 30가지 조건 × 입력 4종 × 실험 33회의 부호 있는 점수입니다. 라벨 배치별 분포는 저장된 결과를 먼저 보여 주며, 다시 계산하면 전체와 동점을 포함한 모든 구간별 빈도를 대조합니다.
- [빈 방을 제외한 비교](https://aetherion-dt.github.io/aetherion-edge-vision/plume.html?view=indoor&lang=ko&empty=0#iwChart)는 순위를 셀 때만 해당 대조 실험을 뺍니다. 첫 175초의 영상 단독 점수는 65.6%, 센서만 쓴 점수와 두 입력을 합친 점수는 모두 89.6%입니다. 빈 방 한 건으로 두 방식의 순위 차이가 달라집니다.

## 재현 방법

Python 3.12, NumPy 2.2.6, Node 25, Chrome에서 확인했습니다.

```sh
python3.12 -m venv work/indoor-windows
py=work/indoor-windows/bin/python
"$py" -m pip install numpy==2.2.6
"$py" -W error research/indoor_windows.py
node research/check-indoor-windows.cjs
"$py" -m unittest test_indoor_windows
python3 quickstart.py --no-open --port 8787
```

```sh
npm install --prefix work/window-browser --no-save --ignore-scripts playwright-core@1.66.0
export NODE_PATH="$PWD/work/window-browser/node_modules"
node research/check-window-demo.cjs http://127.0.0.1:8787/
node research/capture-indoor-windows.cjs http://127.0.0.1:8787/
```

앞의 두 검사는 원본 영상이나 가중치를 내려받지 않습니다. 웹 검사는 로컬 서버를 켠 뒤 다른 터미널에서 실행합니다. 정지한 영상에 모델을 직접 실행하는 [실내 데모](indoor.ko.md)와 여기서 하는 통계 계산은 별개입니다.

## 출처와 이용 조건

Qixing Zhang, Yang Jia, Yihan Guo, Yetang Chen, Xinmeng Zhang, Gang Wang. [MmodalFire v1](https://doi.org/10.6084/m9.figshare.28804448.v1), figshare, 2026-03-28 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

동영상과 센서 기록에서 구한 수치를 시간대별로 다시 집계했습니다. 이 문서의 Chrome 캡처에는 집계 결과를 담았습니다. 코드에는 [Apache-2.0](../LICENSE)이 적용됩니다. 원본 데이터와 가공한 수치는 위 출처를 표시해 주세요. [모델별 이용 조건](../research/plume-plan.json)은 코드와 별도입니다.
