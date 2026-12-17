# 산업현장 9개 장면의 사람 검출과 안전모 신호

[English](site-trial.md)　·　**한국어**　·　[日本語](site-trial.ja.md)


[사람은 보이는데, 안전모도 보일까요?](focus.ko.md) · [교량 공사 9초 지점 열기](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=bridge&at=9&slot=1)

산업현장 사진에 사람이 작게 찍히면 어디까지 알 수 있을까요? 건설 현장 장면 8개와 작업장 장면 1개에서 사진을 한 장씩 골랐습니다. 사람 주석은 30개입니다. 안전모 항목은 장면 전체에 대해 적혀 있어 **개인별 착용 여부는 확인할 수 없습니다.**

[비교 화면 열기](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0) · [양쪽 모두 2회 추론 · 좌우 절반 → 중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0&baseline=halves) · [미리 공개한 선정 기준](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/site-trial-plan.json) · [두 카메라 비교](two-views.ko.md)

![산업현장 9개 장면의 사람 검출과 네 가지 안전모 신호 상태를 사전 측정 결과로 비교하는 화면](images/field-pair/worksite.ko.jpg)

이 화면은 **사전 측정한 수치**를 보여 줍니다. 원본 사진, 개인별 좌표, 주석 원본과 가중치는 포함하지 않습니다. 중앙 겹침과 장면을 고르고 비교 기준을 **좌우 절반**으로 바꾸면 두 방식 모두 두 번씩 추론한 결과가 보입니다. 크기를 전체로 바꾸면 주석 30개를 모두 봅니다. 사진 높이의 1/9 이하인 작은 상자는 21개입니다.

## 점수 하한 0.35에서 작은 인물 주석과 일치한 검출은 몇 개일까요?

| 사람 검출 모델 | 전체 | 좌우 | 겹침 | 9분할 | 전체 대비 추가 / 놓침 | 좌우 대비 추가 / 놓침 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | 6/21 | 12/21 | 12/21 | 13/21 | 6 / 0 | 1 / 1 |
| YOLO26s | 8/21 | 14/21 | 14/21 | 15/21 | 6 / 0 | 1 / 1 |
| RT-DETRv4-S | 13/21 | 14/21 | 14/21 | 16/21 | 2 / 1 | 1 / 1 |

마지막 두 열은 같은 주석을 기준으로 비교합니다. 추가는 중앙 겹침에서만 일치한 상자, 놓침은 비교 기준에서만 일치한 상자입니다. 안전모 신호와 무관하게 사람 검출만 대조한 수치입니다.

![동일 주석에서 사진당 추론 횟수 1회·2회·9회의 결과를 비교한 표](images/field-pair/worksite-grid.ko.jpg)

### 한 장면이 전체 결과를 바꿀까요?

실험을 설계한 뒤 장면 구성에 얼마나 영향을 받는지 보는 보조 분석을 추가했습니다. 전체 화면에서 중앙 겹침으로 바꿀 때 일치 수가 늘거나 같거나 줄어든 장면을 셌습니다. 이어 장면을 하나씩 제외하고 남은 8개 장면의 합계가 얼마나 변했는지 다시 계산했습니다. 이 범위로 신뢰구간이나 다른 장소에서의 성능을 추정할 수는 없습니다.

| 모델 | 증가 | 동일 | 감소 | 9개 합계 변화 | 8개 합계 변화 범위 |
| --- | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | 6 | 3 | 0 | +6 | +5 … +6 |
| YOLO26s | 5 | 4 | 0 | +6 | +4 … +6 |
| RT-DETRv4-S | 2 | 6 | 1 | +1 | 0 … +2 |

## 안전모 모델은 어떤 신호를 냈을까요?

각 행은 0.35에서 **작은 인물 주석 21개**를 네 범주로 나눕니다. 두 안전모 모델을 같은 사진에 따로 실행했습니다. 사람 검출 모델이 놓친 사람도 주석의 윗부분을 사용해 안전모 신호와 연결합니다. 미착용 신호가 늘어난 이유는 더 잘 보이기 때문일 수도, 오인식이 늘었기 때문일 수도 있습니다. 신호가 없다는 사실만으로 미착용을 뜻하지 않습니다. 반대 신호가 겹치면 사람이 확인해야 합니다. 이 자료와 절차로 개인의 위반 여부나 오경보율을 판단할 수 없습니다.

| 모델 | 분할 | 착용 신호만 | 미착용 신호만 | 신호 충돌 | 신호 없음 |
| --- | ---: | ---: | ---: | ---: | ---: |
| YOLO11n PPE | [전체 화면](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=full&cut=0.35&scope=small&scene=0) | 0 | 0 | 0 | 21 |
| YOLO11n PPE | [좌우 절반](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=halves&cut=0.35&scope=small&scene=0) | 3 | 0 | 0 | 18 |
| YOLO11n PPE | [중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0) | 3 | 0 | 0 | 18 |
| YOLO11n PPE | [9분할](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=grid&cut=0.35&scope=small&scene=0) | 2 | 0 | 0 | 19 |
| YOLO26s PPE | [전체 화면](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=full&cut=0.35&scope=small&scene=0) | 0 | 0 | 0 | 21 |
| YOLO26s PPE | [좌우 절반](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=halves&cut=0.35&scope=small&scene=0) | 1 | 0 | 0 | 20 |
| YOLO26s PPE | [중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0) | 1 | 0 | 0 | 20 |
| YOLO26s PPE | [9분할](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=grid&cut=0.35&scope=small&scene=0) | 1 | 0 | 0 | 20 |

### 주석이 모호한 세 장면을 빼면 무엇이 달라질까요?

표본을 정한 뒤 원본 주석을 한 차례 검토했습니다. Video26에는 공사 표지판과 겹친 상자, Video29에는 앞사람 뒤쪽에서 겹친 두 상자, Video36에는 가까이 있는 사람의 머리와 상체 일부만 둘러싼 작은 상자가 있습니다. 원본 주석은 그대로 뒀습니다. 추론 전 추가 비교 방법을 공개했고, 나머지 여섯 장의 주석에도 모호한 부분이 남아 있을 수 있습니다.

[추론 전 검토 기록](https://github.com/aetherion-dt/aetherion-edge-vision/blob/bdcfb04616addfa72eea9be2bb914bcd7f1ac50e/research/site-labels.ko.md) · [84개 조합 살펴보기](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0#ws-recheck) · [site-sensitivity-plan.json](../research/site-sensitivity-plan.json) · [site_sensitivity.py](../research/site_sensitivity.py)

**안전모 신호는 추론 전에 표시한 장면에만 나왔습니다.** 점수 하한 0.35에서 중앙을 겹쳐 나누면 작은 상자 21개 중 착용 신호만 나온 상자는 YOLO11n PPE가 3개, YOLO26s PPE가 1개였습니다. 표시한 세 장면을 빼면 전체 화면과 중앙 겹침 모두에서 두 모델이 남은 15개 상자에 연결한 착용·미착용 신호는 0건이었습니다. 신호가 없을 때는 착용 여부를 판단할 수 없습니다.

[![여섯 장을 고르는 84가지 조합의 일치 건수 변화와 주석 검토 후 남은 여섯 장의 안전모 신호](images/field-pair/worksite-review.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0#ws-recheck)

앞의 두 수치는 남긴 사진 6장의 작은 상자 15개를 기준으로 합니다. 뒤의 네 열에는 9장 중 6장을 고르는 84가지 조합의 결과를 담았습니다. 매번 같은 사진으로 전체 화면과 중앙 겹침을 비교합니다. 일치 건수가 증가·유지·감소한 조합 수와 변화량의 최솟값·최댓값을 표시합니다. 조합마다 주석 수가 다르고 같은 사진이 반복되므로 표본 선택의 영향만 살펴볼 수 있습니다.

| 모델 | 전체 화면 | 중앙 겹침 | 증가 | 동일 | 감소 | 조합별 변화 범위 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n | 5/15 | 10/15 | 84 | 0 | 0 | +3 … +6 |
| YOLO26s | 8/15 | 12/15 | 84 | 0 | 0 | +2 … +6 |
| RT-DETRv4-S | 10/15 | 12/15 | 47 | 31 | 6 | −1 … +2 |

두 번째 CSV는 160개 조건을 두 가지 비교 기준과 조합한 320행입니다. 해당하지 않는 칸은 비워 뒀습니다.

~~~sh
python3 research/site_sensitivity.py
python3 research/site_sensitivity.py --csv
python3 -m unittest -q test_site_sensitivity
~~~

직접 실행하려면 아래 공사장 영상 링크에서 브라우저 AI를 시작해 두 모델을 차례로 살펴보세요. 내 동영상을 고르거나 카메라 사용을 허용할 수도 있습니다. 연구용 사진과 **다른 영상**이므로 위 집계를 검증하는 용도로 쓸 수는 없습니다.

[YOLO11n PPE](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=ko&model=ppe&clip=works) · [YOLO26s PPE](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?lang=ko&model=newppe&clip=works)

## 사진을 보기 전에 정한 절차

[주석 검증](../research/site-labels.ko.md)에서 사진과 주석 12,135쌍을 검사했습니다. 한 파일의 모든 상자가 클래스 0, 양수 면적, 경계 초과 없음이라는 조건을 만족해야 합니다. 그중 작은 인물 상자가 2개 이상인 사진은 178장이고 100장이 한 장면에서 나왔습니다. 장면별로 파일명 끝 숫자를 기준으로 정렬해 가운데 사진을 골랐습니다. 짝수면 가운데 둘 중 앞 사진을 택했습니다. 사진이나 예측을 확인한 뒤 교체한 자료 없이 9장 모두 사용했습니다. 장면 이름이 다르다고 별개 장소인 것은 아닙니다.

[미리 공개한 선정 기준 · 44de55f](https://github.com/aetherion-dt/aetherion-edge-vision/tree/44de55ffe5743698a5ca0de88e8ba4a010e7ca7f/research/site-trial-selection.json) · [site-trial-plan.json](../research/site-trial-plan.json) · [site-trial-selection.json](../research/site-trial-selection.json) · [site-trial-inputs.json](../research/site-trial-inputs.json)

| 장면 | 원본 번호 | 원본 크기 | 후보 | 상자 | 작은 상자 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Video25](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=1) | 312 | 1920 × 1080 | 7 | 3 | 2 |
| [Video26](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=2) | 287 | 1920 × 1080 | 2 | 2 | 2 |
| [Video27](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=3) | 285 | 1920 × 1080 | 57 | 4 | 3 |
| [Video29](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=4) | 345 | 1920 × 1080 | 1 | 3 | 2 |
| [Video35](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=5) | 511 | 1920 × 1080 | 100 | 5 | 3 |
| [Video36](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=6) | 242 | 1920 × 1080 | 1 | 3 | 2 |
| [Video38](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=7) | 592 | 1920 × 1080 | 1 | 4 | 3 |
| [Video47](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=8) | 538 | 1920 × 1080 | 4 | 3 | 2 |
| [Video86](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=9) | 2955 | 1920 × 1080 | 5 | 3 | 2 |

사진 한 장당 추론 횟수는 전체 1회, 좌우 절반 2회, 중앙 겹침 2회, 바둑판 9회입니다. 겹침 조건은 각각 너비의 9/16을 쓰며 가운데 1/8을 공유합니다. 검출 상자를 잘라낸 화면 안으로 제한한 뒤, 상자 중심이 담당하는 쪽에 있을 때만 남깁니다. 정중앙은 오른쪽 몫입니다. 9분할은 겹치지 않습니다. 각 조각은 640 × 640으로 입력합니다.

점수 하한 0.15, **0.35**, 0.51, 0.65에서 점수가 높은 검출부터 주석과 일대일로 연결했습니다. 겹침 비율(IoU)이 0.50 이상이어야 합니다. 전체 사람 주석에 먼저 대응시킨 뒤 작은 상자만 골랐습니다. 주 비교는 0.35에서 작은 상자를 대상으로 합니다. 짝이 없는 검출에는 주석에 빠진 사람도 있을 수 있어 미확인으로 남겼습니다. 정밀도, 사건 재현율, 시간당 오경보 수는 이 표에서 알 수 없습니다.

각 앵커에서 점수가 가장 높은 클래스를 사용합니다. YOLO11n PPE는 클래스 0과 2를 사용하고 클래스별 중복 제거 기준을 IoU 0.50으로 둡니다. YOLO26s PPE는 클래스 0과 1, IoU 0.70입니다. 종류별로 점수가 높은 검출부터 중심이 주석 상자의 위쪽 40%에 들어오면 한 번만 연결합니다. 왼쪽·위쪽 경계는 포함하고 오른쪽·아래쪽은 제외합니다. 여러 상자와 겹치면 각 상자의 왼쪽에서 50%, 위에서 18%인 점에 가장 가까운 상자를 택합니다. 거리는 상자 너비와 높이로 각각 나누고, 동점이면 주석 순서를 따릅니다. 사람이 몸을 숙이거나 겹쳐 있으면 엉뚱한 사람에게 신호가 연결될 수 있습니다.

## 사진 한 장의 처리 시간

CPU 스레드 하나로 모델마다 두 번 예열한 뒤, 분할 순서를 바꾸면서 사진을 세 번씩 처리했습니다. 반복할 때마다 같은 예측이 나오는지 확인했습니다. 입력 준비부터 추론, 결과 해석, 좌표 복원까지 측정했습니다. 파일 읽기와 영상 디코딩, 정답 대조 시간은 제외했습니다. 다른 기기에서는 실행 시간이 달라질 수 있습니다.

각 칸은 사진 9장을 세 번씩 처리한 27회 측정의 중앙값입니다. 모델 호출은 총 1,890회이며 예열 10회는 제외했습니다.

| 모델 · ms | 전체 ×1 | 좌우 ×2 | 겹침 ×2 | 9분할 ×9 |
| --- | ---: | ---: | ---: | ---: |
| YOLO11n | 23.2 | 46.5 | 47.1 | 204.4 |
| YOLO26s | 45.4 | 90.5 | 90.9 | 404.8 |
| RT-DETRv4-S | 79.7 | 160.3 | 159.5 | 719.2 |
| YOLO11n PPE | 22.2 | 44.4 | 44.9 | 193.8 |
| YOLO26s PPE | 44.8 | 90.2 | 89.7 | 395.4 |

Darwin arm64 · Python 3.12.11 · OpenCV 4.12.0 · NumPy 2.2.6 · ONNX Runtime 1.32.0

## 사진과 모델 없이 표 검산하기

저장소 루트에서 Python 3.10 이상으로 실행합니다. 공개한 집계로 수치를 다시 계산하고 입력 목록의 해시와 저장된 결과를 확인합니다. 이 단계에서는 모델을 실행하지 않습니다.

웹에서 160개 조건을 장면별로 나눈 1,440행 CSV를 내려받을 수 있습니다. 해당 모델의 역할에 맞는 열만 채웁니다. 빈 칸은 적용 대상이 아닙니다.

[site-trial-runs.json](../research/site-trial-runs.json) · [verify_site_trial.py](../research/verify_site_trial.py) · [site-trial.json](../outputs/site-trial.json)

~~~sh
python3 research/verify_site_trial.py
python3 -m unittest -q test_site_trial
~~~

## 로컬에서 추론 다시 실행하기

먼저 이용 조건을 확인하세요. [모델 변환 안내](detector-trial.ko.md)를 따라 RT-DETRv4-S를 내보낸 뒤 Python 3.12 환경에 [CPU 실행 패키지](../research/aerial-requirements.txt)를 설치합니다. study 프로필은 브라우저 실행 파일과 모델을 내려받고 로컬에서 변환한 그래프를 확인합니다. 입력은 `work/` 아래 비공개 폴더에 두고 외부에 제공하지 마세요. 시간을 다시 잴 때는 새 폴더 이름을 씁니다.

선정 검사는 장면표, 압축 목록, 주석 구간만 요청합니다. 입력 준비 단계에서 사진 약 6MB에 해당하는 JPEG 9개를 추가로 요청합니다. 서버가 HTTP 범위 요청을 지원해야 합니다.

~~~sh
python offline.py prepare --profile study
python research/site_inputs.py --selection
python research/site_inputs.py --prepare site-run
python research/site_inputs.py --check site-run
python research/site_trial.py --run site-run
python research/verify_site_trial.py --run site-run
~~~

[site_labels.py](../research/site_labels.py) · [site_inputs.py](../research/site_inputs.py) · [site_trial.py](../research/site_trial.py)

## 데이터·코드·가중치 이용 조건

Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites, v2](https://zenodo.org/records/14884208) · [10.5281/zenodo.14884208](https://doi.org/10.5281/zenodo.14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

장면 목록과 집계, 결과 표, 차트, 해당 화면 캡처는 장면표와 사람 주석에서 가공한 자료로 CC BY-SA 4.0으로 공유합니다. 원본 사진, 장면표 파일, 개인별 주석 좌표, 모델 가중치는 공개 묶음에서 제외했습니다. 장면표를 개인별 정답으로 사용하지 않습니다.

프로젝트 코드는 [Apache-2.0](../LICENSE)입니다. 아래 YOLO 모델 배포처는 AGPL-3.0을 명시합니다. RT-DETRv4의 소스 코드는 Apache-2.0입니다. 체크포인트와 변환본의 이용 조건은 따로 확인하세요. 저장소와 데모 압축 파일에는 가중치를 넣지 않았습니다.

[YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [RT-DETRv4](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/blob/ca72a12b15efcbcac31b5f4664f7bd9771914459/README.md) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/blob/c96a0853f101d74fee5f253b62922b0f38cf86d0/README.md)
