[English](transfer.md) · [**한국어**](transfer.ko.md) · [日本語](transfer.ja.md)

# 한 곳만 확대할 수 있다면 어디를 볼까요?

[**주차장 사진에서 실험하기 ↗**](https://vision.atrn.ai/transfer.html?lang=ko&camera=G340&choice=tap&region=01) · [두 모델 직접 실행](https://vision.atrn.ai/transfer.html?lang=ko&camera=G423&choice=tap&region=08&pair=1#tfPair) · [사진 없이 897장 검산](https://vision.atrn.ai/transfer.html?lang=ko&study=1#tfStudy)

> 연구·교육용입니다. 실제 안전 판정에 쓰지 마세요. 연출한 상황을 실제 카메라로 촬영한 영상입니다.

**이 영상에서는 움직임을 따라 확대하는 편이 나았습니다.** 세 카메라의 작은 기준 영역 1,074개 중, YOLO26s가 이미 찾은 영역을 빼고 움직임이 가장 큰 곳을 확대하면 151개가 일치했습니다. 가상 창고에서 확대할 곳을 학습한 모델이 고르면 80개가 일치했습니다. 학습 모델은 움직임 규칙이 놓친 17개를 새로 찾았지만, 규칙이 찾았던 88개를 놓쳤습니다.

[![주차장 G340의 10초 장면. 01번 구역을 확대하자 기준 영역 다섯 개와 일치합니다.](images/transfer/camera.ko.jpg)](https://vision.atrn.ai/transfer.html?lang=ko&camera=G340&choice=tap&region=01)

## 같은 장면에서 직접 비교하기

1. 주차장 G340의 10초 장면을 여세요. 사람의 위치를 미리 표시해 둔 여덟 곳을 전체 화면에서는 모두 놓칩니다. **움직임 규칙**을 고르면 01번 구역을 확대해 다섯 곳을 찾습니다. 그중 세 곳은 사람이 작게 찍힌 여섯 곳에 해당합니다. 기준과 다른 곳에도 두 곳이 표시됩니다.
2. [학습 모델을 선택하세요](https://vision.atrn.ai/transfer.html?lang=ko&camera=G340&choice=full). 같은 검출기가 04번 구역을 살펴보지만 일치하는 상자는 없습니다. 격자의 밝기는 모델이 어느 구역을 먼저 고를지 나타냅니다. 사람 검출 확률과는 별개입니다.
3. 사진을 눌러 직접 구역을 고르세요. **크게 보기**에서 화살표 키로 이동하고 **원본**을 누르면 표시를 걷어 낼 수 있습니다. 전체 사진과 확대 구역에서 찾은 곳을 합산합니다. 이때는 크기에 상관없이 모든 기준 영역을 포함합니다.

<details>
<summary>휴대폰 화면</summary>

[![모바일 확대 화면과 15개 구역 버튼](images/transfer/phone.ko.jpg)](https://vision.atrn.ai/transfer.html?lang=ko&camera=G340&choice=tap&region=01)

</details>

처음에는 CPU에서 미리 계산한 결과가 뜹니다. **AI 직접 실행**을 누르면 선택한 모델을 내려받아 브라우저에서 추론합니다. [통로의 207초 장면](https://vision.atrn.ai/transfer.html?lang=ko&camera=G423&choice=tap&region=08&pair=1#tfPair)에서 **두 모델 직접 실행**을 누르세요. 두 모델이 동일한 전체 화면과 08번 구역을 차례로 분석합니다. 링크를 공유하면 상대방은 저장된 결과부터 보게 됩니다. 브라우저 결과를 얻으려면 다시 실행해야 합니다.

[![같은 통로 사진에서 두 모델을 WASM으로 실행한 화면](images/transfer/run.ko.jpg)](https://vision.atrn.ai/transfer.html?lang=ko&camera=G423&choice=tap&region=08&pair=1#tfPair)

통로 사진에 미리 표시해 둔 여섯 곳 중 두 모델은 각각 세 곳과 네 곳을 찾습니다. 이 장면에는 **높이가 1~47픽셀인 기준 영역이 없습니다.** 브라우저 추론을 보여 주는 예시이며 주요 비교에서 작은 기준 영역 일치 수에는 영향을 주지 않습니다. 예시 사진 세 장은 실험 전부터 공개돼 있었습니다.

## 작게 찍힌 사람은 어느 방법으로 더 많이 찾았을까요?

집계 화면에서는 저장된 수치만 불러와 브라우저에서 합계를 다시 계산합니다. 원본에서 높이가 **1~47픽셀**인 상자를 작은 기준 영역으로 정했습니다. 같은 사람이 여러 장면에 나오면 장면마다 다시 셉니다. 시간이나 카메라를 넘나들며 인물을 연결하지 않습니다.

[주요 비교](https://vision.atrn.ai/transfer.html?lang=ko&study=1#tfStudy) · [두 번째 검출기](https://vision.atrn.ai/transfer.html?lang=ko&study=1&studyModel=rf#tfStudy) · [실행 전 확정한 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/5223c228f8ad49dcd62b43330a41c3abafb6f6df/research/zoom-transfer-plan.json)

[![사진 897장에서 새로 찾은 곳과 놓친 곳, 두 방법 모두 찾아낸 곳을 카메라별로 집계한 결과](images/transfer/study.ko.jpg)](https://vision.atrn.ai/transfer.html?lang=ko&study=1#tfStudy)

| 검출기 | 움직임 규칙 | 학습 모델 | 새로 찾음 | 놓침 | 공통 | 둘 다 놓침 | 순변화 |
| :-- | --: | --: | --: | --: | --: | --: | --: |
| YOLO26s | 151 | 80 | 17 | 88 | 63 | 906 | −71 |
| RF-DETR Seg Nano | 127 | 58 | 14 | 83 | 44 | 933 | −69 |

움직임 규칙을 학습 모델로 바꾸면 작은 기준 영역 100개당 YOLO26s는 **6.61개**, RF-DETR Seg Nano는 **6.42개** 덜 찾았습니다. 한편 크기에 상관없이 정답과 짝을 짓지 못한 예측은 **사진 100장당** 각각 **20.85개**, **30.21개** 줄었습니다. 두 지표의 분모가 다릅니다.

**기준에 없는 위치를 찾은 경우는 왜 따로 셀까요?** 원본 자료에는 특정 활동을 하는 사람의 위치만 표시돼 있습니다. 기준 표시가 없는 사진 221장에서도 움직임 규칙과 학습 모델은 각각 YOLO26s에서 197개와 143개, RF-DETR Seg Nano에서 220개와 190개를 예측했습니다. 표시되지 않은 사람이 실제로 있을 수 있어 이 수치가 줄었다고 오경보가 감소했다고 볼 수 없습니다.

### 특정 카메라가 결과를 좌우했을까요?

화살표는 움직임 규칙에서 학습 모델로 바꾼 결과입니다. 마지막 두 열은 해당 카메라를 뺀 뒤의 일치 수 변화와 남은 작은 기준 영역 수입니다. G340과 G424는 같은 주차장, G423은 통로를 비춥니다.

| 카메라 | 작은 기준 영역 | YOLO26s | RF-DETR Seg Nano | 제외 후 · YOLO | 제외 후 · RF |
| :-- | --: | --: | --: | --: | --: |
| G340 | 494 | 40 → 4 | 34 → 24 | −35 / 580 | −59 / 580 |
| G424 | 551 | 101 → 69 | 88 → 30 | −39 / 523 | −11 / 523 |
| G423 | 29 | 10 → 7 | 5 → 4 | −68 / 1,045 | −68 / 1,045 |

[![G424의 113초 지점과 두 규칙의 구역별 선택 빈도](images/transfer/detail.ko.jpg)](https://vision.atrn.ai/transfer.html?lang=ko&study=1&trace=G424&sec=113#tfLine)

G424의 113초 장면에서 두 방법은 서로 다른 곳을 골랐지만 작은 기준 영역 3개를 모두 놓쳤습니다. **더 찾은 사례 보기**와 **놓친 사례 보기**를 번갈아 눌러 어느 시점에 검출 결과가 달라졌는지 확인하세요. 작은 기준 영역이 없는 구간의 비율은 줄표로 표시합니다. 1~59초, 60~119초, 120~179초, 180~239초, 240~299초로 나눴습니다. 원본 사진은 카메라마다 한 시점만 제공합니다.

[![작은 기준 영역 1,074개 중 움직임 규칙은 151개, 학습 모델은 80개가 일치했습니다. 두 격자는 897장에서 구역을 고른 횟수입니다.](images/transfer/card.ko.jpg)](https://vision.atrn.ai/transfer.html?lang=ko&study=1#tfStudy)

두 격자에는 같은 색 눈금을 적용했습니다. 각 칸은 그 구역을 선택한 횟수입니다. 그곳에서 사람을 찾지 못한 경우도 셉니다. [공개 수치로 차트 만들기](../research/render-transfer-card.cjs)

학습 모델은 897번 중 YOLO26s에서 **847번**, RF-DETR Seg Nano에서 **891번** 맨 윗줄을 선택했습니다. 움직임 규칙은 각각 566번과 574번을 골랐습니다. 두 방법의 선택이 같은 경우는 174번과 240번이었습니다. 카메라별로 1초 간격의 연속 장면 894쌍을 비교하면 구역을 바꾼 횟수는 각각 206→193회, 211→255회였습니다. 맨 윗줄에 선택이 몰린 이유는 다음 실험에서 확인할 과제입니다. 이 집계만으로 화면 배치가 손실의 원인인지는 알 수 없습니다.

## 한 위치를 외운 것만으로도 충분했을까요?

위치만 학습한 모델은 매번 04번 구역을 골랐습니다. 영상 단서까지 쓰면 YOLO26s는 68개를 더 찾고 16개를 놓쳐 28개에서 80개로 늘었습니다. RF-DETR Seg Nano도 46개를 더 찾고 6개를 놓쳐 18개에서 58개가 됐습니다. 두 모델 모두 한 곳만 확대할 때보다 많이 찾았지만, 이 영상에서는 움직임 규칙에 미치지 못했습니다.

검출기마다 왼쪽 열은 사진 897장에서 작은 기준 영역을 찾은 횟수입니다. 오른쪽 열은 크기와 관계없이 짝이 없는 예측을 **사진 100장당** 몇 개 냈는지 나타냅니다. IoU 기준은 0.50 이상입니다. 검출기별로 고정한 설정이 다르므로 같은 검출기 안에서 행끼리 비교하세요.

| 선택 방식 | YOLO · 일치 | YOLO · 짝 없는 예측 / 100 | RF · 일치 | RF · 짝 없는 예측 / 100 |
| :-- | --: | --: | --: | --: |
| 전체 화면만 | 3 | 71.91 | 2 | 35.90 |
| 가운데 | 14 | 83.72 | 7 | 52.51 |
| 같은 확률로 고른 기댓값 | 25.67 | 83.92 | 20 | 49.42 |
| 전체 움직임 최대 | 138 | 137.90 | 114 | 113.82 |
| **검출 영역 밖 움직임 최대** | **151** | **141.47** | **127** | **118.06** |
| 위치만 학습 | 28 | 89.86 | 18 | 56.19 |
| 영상 단서만 학습 | 73 | 118.06 | 112 | 114.83 |
| 학습 정답을 옮긴 대조군 | 3 | 73.47 | 2 | 37.12 |
| **학습 모델** | **80** | **120.62** | **58** | **87.85** |
| 정답을 보고 고른 한 곳 | 276 | 138.91 | 226 | 106.91 |
| 전체 화면과 15곳 모두 | 290 | 218.17 | 239 | 201.11 |

무작위 선택의 기댓값은 15가지 결과를 모두 계산해 평균했습니다. 마지막 두 행은 비교의 한계를 보여 줍니다. 하나는 정답과 결과를 본 뒤 한 곳을 고릅니다. 다른 하나는 16번을 모두 실행합니다. 예측을 합칠 때 남는 상자가 달라질 수 있어 모든 구역을 쓴다고 언제나 더 많이 찾는 것은 아닙니다.

### 상자를 얼마나 정확히 맞춰야 할까요?

| 최소 겹침 | 작은 기준 영역 | YOLO26s | RF-DETR Seg Nano |
| :-- | --: | --: | --: |
| IoU 0.30 | 1,074 | 214 → 114 | 204 → 108 |
| IoU 0.50 | 1,074 | 151 → 80 | 127 → 58 |
| IoU 0.70 | 1,074 | 44 → 23 | 24 → 11 |
| IoU 0.50 · 키프레임 | 149 | 19 → 7 | 21 → 6 |

화살표는 앞과 같이 움직임 규칙에서 학습 모델로 바꾼 결과입니다. IoU는 두 상자가 겹친 넓이를 두 상자가 덮는 전체 넓이로 나눈 값입니다. 선택 구역과 검출 점수를 고정한 채 정답과 예측을 일대일로 다시 짝지었습니다. 마지막 행은 짝을 지은 결과 중 주석에 키프레임으로 표시된 정답만 셌습니다.

## 실험 방법

**합성 장면 학습.** 검출기별로 [기존 선형 모델](selector.ko.md)을 합성 창고 네 쌍 전체에 다시 맞췄습니다. 실제 영상과 그 정답, 시각, 카메라 번호는 학습에 쓰지 않았습니다. 이전 실험에서는 합성 화면 두 장에서 모두 찾아야 했습니다. 이번에는 각 카메라의 한 장씩을 평가하므로 두 실험의 수치를 합치지 않습니다.

**확대 전 선택.** 전체 영상 한 장과 그 검출 결과, 직전 0.5초 동안의 밝기 변화만 이용합니다. 확대 결과나 미래 영상, 정답은 보지 않습니다. 주요 비교에서는 겹치는 15곳 가운데 한 곳만 480 × 480픽셀로 확대합니다. 각 대안을 재현하기 위해 실험에서는 모든 위치를 계산했습니다. 사람 검출 점수의 하한은 YOLO26s가 0.35, 보조 검증용 RF-DETR Seg Nano가 0.50입니다. 전체 화면에서 이미 일치한 정답은 유지합니다.

**시점과 정답 검산.** 초당 30프레임 영상을 표시 순서대로 읽었습니다. 1~299초의 각 시점 s마다 30 × s번째 프레임과 그보다 15프레임 앞선 영상을 사용했습니다. G423은 마지막 행을 아래로 8줄 복제했습니다. FFmpeg로 따로 읽은 1,794장의 픽셀 해시가 모두 같았습니다. 상자 3,848개에서 완전히 겹친 중복 237개를 합쳐 3,611개가 남았습니다. 높이 1~47, 48~95, 96픽셀 이상이 각각 1,074개, 2,234개, 303개입니다. 99장에 있는 IoU 0.80 이상의 서로 다른 상자 116쌍은 그대로 뒀습니다. 한 사람에게 여러 정답이 겹칠 수 있습니다.

**해석 범위.** 이 세 영상은 앞선 연구에서도 살펴봤습니다. 두 카메라는 같은 장소를 비추고 연속된 화면에 같은 사람이 나타날 수 있습니다. 결과는 이 세 영상에 한정됩니다. 다른 현장이나 경보 시스템의 성능은 이 실험으로 판단할 수 없습니다.

## 결과 재현하기

[집계표](../outputs/zoom-transfer.json) · [초별 기록](../outputs/zoom-transfer-seconds.json) · [사진 세 장의 예측](../outputs/zoom-transfer-examples.json) · [디코딩·주석 검증](../outputs/zoom-transfer-alignment.json) · [브라우저 대조](../outputs/zoom-transfer-browsers.json)

CPU에서 두 번 독립적으로 실행했습니다. 매번 검출기별로 다섯 번 예열한 후 28,704회(897 × 16 × 2) 추론했습니다. 입력 픽셀과 시간 정보를 제외한 검출 기록, 최종 집계가 모두 일치했습니다. 표에는 첫 번째 실행을 썼습니다. 집계표의 `values` 행은 15로 나누면 됩니다. 초별 파일과 정답 수, 구역 선택 횟수는 그대로 읽습니다.

**저장소 최상위 폴더에서 검산하기.** 파이썬 3.12를 준비하세요. 앞의 두 명령은 표준 라이브러리만 사용합니다. 단위 테스트에는 Node.js도 필요합니다. 영상이나 검출기 파일은 내려받지 않아도 됩니다.

~~~sh
python3.12 -S research/zoom_transfer.py --check outputs
python3.12 -S research/zoom_transfer_browsers.py
python3.12 -m unittest test_zoom_transfer
~~~

**로컬 추론.** 파이썬 3.12로 두 모델과 브라우저 실행 파일을 받아 `http://127.0.0.1:8787/transfer.html?lang=ko`를 여세요. 브라우저 검증이 끝날 때까지 서버를 켜 두세요.

~~~sh
python3.12 offline.py prepare --profile zoom
python3.12 offline.py check --profile zoom
python3.12 offline.py serve --profile zoom --port 8787
~~~

<details>
<summary>원본 영상으로 CPU 실험 두 번 재현하기</summary>

Apple Silicon이 탑재된 Mac의 새 파이썬 3.12 환경에서 실행합니다. 설치 파일의 해시는 이 환경을 기준으로 고정했습니다. FFmpeg를 설치하고 [촬영본 목록](../research/tiles-plan.json)을 확인한 뒤 새 결과 폴더를 쓰세요. 원본 영상 세 편을 모두 내려받습니다. 실행이 중단된 경우에만 측정 명령에 `--resume`을 추가하세요. 원본과 중간 결과는 로컬에만 보관하세요.

~~~sh
python3.12 -m venv work/transfer/venv
. work/transfer/venv/bin/activate
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python offline.py prepare --profile zoom
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
python research/zoom_transfer_measure.py work/transfer/a
python research/zoom_transfer_measure.py work/transfer/b
python research/zoom_transfer.py --runs work/transfer/a work/transfer/b --out work/transfer/out
python research/zoom_transfer_examples.py --first work/transfer/a --folder work/transfer/out
python research/zoom_transfer_alignment.py --run work/transfer/a \
  --save work/transfer/out/zoom-transfer-alignment.json
python research/zoom_transfer.py --check work/transfer/out
~~~

</details>

### 브라우저와 CPU 결과가 같을까요?

사진 세 장에 대해 Chrome WASM, Chrome WebGPU + WASM, WebKit WASM에서 324회 추론했습니다. 전체 화면과 15곳을 각각 CPU 결과와 대조한 288건 중 **65건의 후보 목록에서 수치 차이**가 있었습니다. 후보 수, 일치한 정답, 짝 없는 예측 수, 학습 모델의 구역 선택은 같았습니다. 학습 모델이 고른 경로도 36회 별도로 실행했습니다. 사진 세 장으로 호환성을 살펴본 범위이므로 897장 전부나 다른 기기에서도 같다고 단정할 수 없습니다.

<details>
<summary>브라우저 검증과 화면 캡처</summary>

별도 터미널에서 Node.js와 설치된 Chrome을 사용합니다. GPU 검증에는 WebGPU가 필요합니다. 새 결과 폴더에서 한 번 실행하세요. 마지막 두 명령은 `work/transfer/screens`에 화면 캡처와 세 언어의 차트를 저장합니다.

~~~sh
mkdir -p work/transfer/qa
npm install --prefix work/transfer/qa playwright-core@1.66.0
export NODE_PATH="$PWD/work/transfer/qa/node_modules"
TRANSFER_AI=1 node research/check-transfer.cjs
node research/check-transfer-worker.cjs > work/transfer/ch.json
ZOOM_GPU=1 node research/check-transfer-worker.cjs > work/transfer/gpu.json
npm install --prefix work/transfer/qa/wk playwright-core@1.59.1
node work/transfer/qa/wk/node_modules/playwright-core/cli.js install webkit
NODE_PATH="$PWD/work/transfer/qa/wk/node_modules" ENGINE=webkit \
  node research/check-transfer-worker.cjs > work/transfer/wk.json
python3.12 research/zoom_transfer_browsers.py work/transfer/ch.json work/transfer/gpu.json \
  work/transfer/wk.json --save work/transfer/qa/zoom-transfer-browsers.json
node research/capture-transfer.cjs
node research/render-transfer-card.cjs
~~~

</details>

## 데이터·코드·가중치

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · drops-123-r13 · Kitware Inc. / Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [출처와 변경 사항](../media/SOURCES.ko.md)

기존에 공개한 사진 세 장을 잘라 크기를 조정하고 밝기 변화를 요약한 뒤 예측과 정답 표시를 얹었습니다. 전체 영상에 대해서는 집계와 해시만 공개합니다. 원본 영상이나 원시 주석 파일, 인물별 궤적과 개인 식별자는 포함하지 않습니다.

직접 작성한 코드와 [구역 선택 모델 계수](../outputs/zoom-weights.json)는 Apache-2.0입니다. 검출기 가중치는 별도로 내려받습니다. RF-DETR Seg Nano와 ONNX 변환본에는 Apache-2.0, YOLO26s에는 AGPL-3.0이 명시돼 있습니다.

[RF-DETR Seg Nano](https://huggingface.co/Roboflow/rf-detr-seg-nano/tree/472badbc863609789ce1f69311244c670bdfd2b9) · [ONNX](https://huggingface.co/imagingforgood/rfdetr-seg-nano-coco-onnx/tree/df998cd462307c9c7f70440db272896e7a845703) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [연구 코드](../research/zoom_transfer.py) · [프로젝트 소개](../README.ko.md)
