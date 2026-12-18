[English](warehouse.md) · [**한국어**](warehouse.ko.md) · [日本語](warehouse.ja.md)

# 세 개씩 찾았어도 같은 곳을 찾았을까요?

[경계선 움직여 보기](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ko&cam=16&frame=225&model=vehicle&box=2) · [카메라 16대 비교](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ko&chart=scale#whStudy) · [작은 상자만 보기](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ko&group=low&chart=scale#whStudy) · [집계 파일](../outputs/warehouse-study.json)

> 연구·교육용 합성 영상입니다. 실제 안전 판정에 사용하지 마세요.

16번 카메라의 7.50초 장면에서 YOLO11n은 양쪽 모두 사람 상자 세 개를 찾았습니다. 그런데 **같은 정답 위치에 겹친 것은 두 개**입니다. 한 곳을 놓치는 사이 다른 곳이 새로 잡혔습니다. 총개수만 보면 알아채기 어려운 차이입니다.

[![같은 합성 창고의 두 장면. 선택한 위치의 점수가 0.206에서 0.500으로 바뀝니다.](images/warehouse/pair.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ko&cam=16&frame=225&model=vehicle&box=2)

1. 위 화면을 열면 **B만 일치**한 위치가 확대됩니다. 왼쪽 후보는 정답과 꽤 많이 겹치지만(IoU 0.864) 점수는 0.206입니다. 오른쪽은 IoU 0.847에 점수 0.500입니다. 기본 점수 기준은 0.35입니다.
2. [점수 기준을 0.15로 낮춰 보세요](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ko&cam=16&frame=225&model=vehicle&box=2&cut=15). 같은 화면, 같은 검출 후보를 두고 기준만 바꿔도 왼쪽 후보가 포함됩니다. 화면의 수치는 반올림해 표시합니다.
3. 기본 설정에서 **다음 차이 보기**를 누르거나 영상 속 사람을 눌러 다른 위치를 살펴보세요. 번호는 해당 프레임 안에서 상자를 고를 때만 씁니다. 개인을 식별하지 않습니다.
4. 앞뒤 상황은 **8초 재생**으로 볼 수 있습니다. 좌우 영상을 무음 파일 하나에 담아 시점을 맞췄습니다. 재생 중에는 검출 결과를 숨기고, 재생이 끝나면 선택한 측정 시점으로 돌아옵니다. 모델에 넣는 자료는 2.50초와 7.50초의 무손실 정지 화면입니다.

## 브라우저에서 직접 바뀌는 부분

처음에는 사전 계산 결과를 보여줍니다. **두 장면 추론**을 누르면 모델과 ONNX Runtime Web을 불러옵니다. 모델 파일, 복원한 RGB 화면, 크기를 바꾼 입력의 해시를 확인한 뒤 별도 작업 스레드에서 두 장면을 분석합니다. 실행 창에는 시도한 실행 방식과 첫 호출을 포함한 두 번의 처리 시간이 표시됩니다. WebGPU를 선택해도 일부 연산에 WASM을 쓸 수 있습니다. WebGPU 실행에 실패하면 두 장면 모두 WASM으로 다시 처리합니다. 네 모델 비교표와 카메라 16대 연구 결과는 계속 사전 계산 값입니다.

[![Chrome에서 WASM으로 YOLO11n을 실행한 화면. 양쪽의 흰 점선은 같은 정답 위치입니다.](images/warehouse/local.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ko&cam=16&frame=225&model=vehicle&box=2)

공개 웹에서는 YOLO 세 모델을 직접 실행할 수 있습니다. RT-DETRv4-S는 사전 계산 결과를 공개하며, 별도로 변환한 모델이 있는 로컬 환경에서 실행할 수 있습니다. 웹캠이나 로그인, 파일 업로드는 필요 없습니다. 입력 픽셀이 같아도 브라우저의 연산 방식에 따라 점수가 달라질 수 있습니다.

## 무엇을 한 쌍으로 묶었나요?

모델을 실행하기 전에 [실험 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/73d96a513b5acfdf4f388449f9c14e7c87165822/research/warehouse-plan.json)을 공개했습니다. 이때 자료 설명과 정답 상자 수, 영상 시각, 소개할 카메라 세 대의 첫 표본은 이미 확인한 상태였습니다. [2026년 검증 자료](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val)의 **합성 창고 한 곳**을 두 가지 방식으로 렌더링했습니다. A는 Warehouse_020, B는 Cosmos Transfer 2.5로 만든 Warehouse_021입니다. 정답 파일과 카메라 설정 파일은 각각 바이트 단위로 같았습니다. [원본 목록](../research/warehouse-sources.json)에 자료 버전과 파일 36개의 해시를 고정했습니다. 이 두 합성 자료만 사용했습니다. 실제 촬영 시험 영상은 내려받거나 평가하지 않았습니다.

카메라 16대가 각각 초당 30프레임으로 9,000프레임을 담았습니다. 각 영상에서 75, 225, …, 8925번 프레임을 골랐습니다. 사람이 표시되지 않은 47쌍을 포함해 총 960쌍입니다. 조건별 입력 화면은 1,920장, 비교할 정답 상자는 7,754개입니다. 같은 작업자가 다른 시각과 카메라에 반복해서 등장할 수 있습니다. 관찰 시간은 5분이며 실제 현장 검증 시간에는 포함하지 않습니다.

각 모델에 1920 × 1080 장면 두 버전을 넣습니다. 기본 설정에서 YOLO는 비율을 유지한 채 여백을 넣고 RT-DETRv4-S는 바로 크기를 바꿔 640 × 640으로 맞춥니다. [이전 검출 실험의 설정](detector-trial.ko.md)을 가져왔습니다. 모델마다 점수와 중복 제거 방식이 달라 이 창고에서 점수 기준을 새로 맞추지 않았습니다. YOLO26s 파일은 0.25 이하의 후보를 내부에서 제거합니다. 화면에서 0.15를 골라도 이미 제거된 후보는 돌아오지 않습니다.

## 양쪽 모두 찾은 위치는 얼마나 되나요?

검출 점수가 높은 순서대로 아직 연결되지 않은 정답 상자 중 가장 많이 겹치는 하나를 찾습니다. IoU가 0.50 이상일 때만 인정합니다. 각 정답 상자는 네 칸 중 하나에만 들어갑니다. 양쪽 일치율의 분모는 정답 상자 7,754개입니다. A만 일치한 수와 B만 일치한 수를 더하면 어느 한쪽에서만 찾은 위치가 몇 개인지 알 수 있습니다. 두 값을 빼면 서로 상쇄되는 변화가 있습니다.

| 모델 · 점수 기준 | 양쪽 일치 | A만 일치 | B만 일치 | 양쪽 불일치 | 양쪽 일치율 | 차이 B − A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO11n · 0.35 | 1,295 | 425 | 122 | 5,912 | 16.7% | −3.91 %p |
| YOLO26n · 0.35 | 1,286 | 345 | 117 | 6,006 | 16.6% | −2.94 %p |
| YOLO26s · 0.35 | 1,779 | 619 | 84 | 5,272 | 22.9% | −6.90 %p |
| RT-DETRv4-S · 0.51 | 1,415 | 757 | 79 | 5,503 | 18.2% | −8.74 %p |

같은 결과를 검출 상자 기준으로도 볼 수 있습니다. 눈에 보이는 내용이 바뀌거나 정답 상자에 일부만 담겨서, 검출이 정답과 연결되지 않는 경우도 있습니다. 모델이 제시한 상자가 대부분 정답에 맞더라도 전체 정답 중 상당수를 놓칠 수 있습니다.

| 모델 · 점수 기준 | A · 일치 / 검출 | B · 일치 / 검출 |
| --- | ---: | ---: |
| YOLO11n · 0.35 | 1,720 / 1,745 (98.6%) | 1,417 / 1,469 (96.5%) |
| YOLO26n · 0.35 | 1,631 / 1,654 (98.6%) | 1,403 / 1,450 (96.8%) |
| YOLO26s · 0.35 | 2,398 / 2,484 (96.5%) | 1,863 / 1,960 (95.1%) |
| RT-DETRv4-S · 0.51 | 2,172 / 2,212 (98.2%) | 1,494 / 1,546 (96.6%) |

[![네 모델의 양쪽 일치율, 한쪽에서만 찾은 상자 수와 카메라별 차이](images/warehouse/grid.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ko&chart=scale#whStudy)

## 화면에 사람의 어느 부분까지 보이나요?

원본 화면에서 **보이는 부분을 감싼 상자의 높이**로 나눴습니다. 선반에 가려 몸의 일부만 보일 때도 상자가 작아지므로, 높이만으로 실제 거리까지 알 수는 없습니다. 가로나 세로가 1픽셀인 상자 193개도 포함했습니다. 첫 열의 0은 **양쪽에서 모두** 일치한 곳이 없었다는 뜻입니다. 한쪽만 일치한 경우는 있었습니다.

| 양쪽 일치 | 1–47 px | 48–95 px | ≥ 96 px |
| --- | ---: | ---: | ---: |
| YOLO11n · 0.35 | 0 / 2,757 (0.0%) | 28 / 2,519 (1.1%) | 1,267 / 2,478 (51.1%) |
| YOLO26n · 0.35 | 0 / 2,757 (0.0%) | 32 / 2,519 (1.3%) | 1,254 / 2,478 (50.6%) |
| YOLO26s · 0.35 | 0 / 2,757 (0.0%) | 136 / 2,519 (5.4%) | 1,643 / 2,478 (66.3%) |
| RT-DETRv4-S · 0.51 | 0 / 2,757 (0.0%) | 72 / 2,519 (2.9%) | 1,343 / 2,478 (54.2%) |

[![3번 카메라의 푸른 변환 장면. 화면 오른쪽에 있던 작업자를 확대해 두 결과를 비교합니다.](images/warehouse/blue.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/warehouse.html?lang=ko&cam=3&frame=75&model=scale&box=18)

## 기준을 하나씩 바꿔 보면

- 공통 점수 기준, IoU, 흑백 변환, 크기 변환 방식 중 하나씩 바꿉니다. YOLO26s가 양쪽에서 모두 찾은 상자는 기본 설정 1,779개, 흑백 1,786개, 여백 없이 정사각형으로 늘린 경우 1,284개였습니다. 같은 모델도 영상 준비 방식에 따라 결과가 달라집니다.
- 끝 픽셀을 제외하는 좌표 해석에서는 면적이 0이 되는 상자 193개가 빠집니다. YOLO26s는 분모가 7,561개로 줄고 양쪽 일치는 1,780개입니다. 별도의 화면 경계 제외 조건에서는 모든 상자를 먼저 대조한 뒤 테두리에 닿은 345개를 빼고 집계합니다.
- 카메라를 한 대씩 빼면서 YOLO26s의 일치율 차이(B − A)를 계산하니 −7.85~−6.13%p였습니다. 시점 구성의 영향만 보여줍니다. 같은 창고를 여러 번 본 자료로 다른 현장의 불확실성까지 추정할 수는 없습니다.
- B는 카메라별로 따로 변환한 영상입니다. 질감, 조명, 압축, 색 범위 표기가 다르고 일부 형상이 변하거나 사라질 수도 있습니다. 정답 파일이 같아도 화면에 실제로 남은 내용까지 같다는 보장은 없습니다. 따라서 이 실험으로 조명만의 영향을 분리할 수는 없습니다.

**예시를 보고 추가한 질문**도 있습니다. 검출 수가 같고, 정답과 일치한 상자도 양쪽에 같은 수만큼 한 개 이상 있을 때, 실제로 일치한 위치가 바뀐 경우를 셌습니다. YOLO11n은 조건을 만족한 390쌍 중 22쌍, YOLO26n은 438쌍 중 24쌍, YOLO26s는 385쌍 중 12쌍, RT-DETRv4-S는 333쌍 중 17쌍입니다. 첫 장면은 이 현상을 관찰한 뒤 골랐습니다. 이 분석과 카메라·높이를 함께 선택한 집계는 탐색용입니다. 00·03·16번 카메라의 2.50초 장면은 실험 전에 정했습니다.

## 결과를 다시 계산하려면

웹에서 **960쌍 다시 집계**를 누르면 [저장된 후보](../outputs/warehouse-records.json)를 브라우저에서 대조합니다. 모델을 다시 실행하지 않고 별도 자바스크립트 구현으로 카메라와 높이별 결과까지 44개 조합을 검산합니다. 아래 명령은 저장소와 Python 3.12만 있으면 됩니다.

```sh
python3 research/warehouse_score.py --check outputs
```

전체 실험을 반복하려면 [지정 버전의 패키지](../research/detector-requirements.txt)와 ffprobe가 포함된 FFmpeg를 설치하고 [RT-DETRv4-S를 로컬에서 변환](detector-trial.ko.md)합니다. 원본 내려받기는 별도로 실행합니다. 약 4.64GB이며 결과는 새 폴더에 저장합니다. 전체 원본과 가중치는 웹 공개 경로 밖에 보관하세요.

```sh
python3 offline.py prepare --profile warehouse
python3 research/warehouse_source.py work/warehouse/data --download
python3 research/warehouse_measure.py work/warehouse/data work/warehouse/run1
python3 research/warehouse_measure.py work/warehouse/data work/warehouse/run2
python3 research/warehouse_media.py work/warehouse/data work/warehouse/gallery
python3 research/warehouse_score.py --source work/warehouse/data \
  --runs work/warehouse/run1 work/warehouse/run2 \
  --media work/warehouse/gallery --out work/warehouse/report
python3 offline.py serve --profile warehouse-rt --port 8787
```

[localhost · 8787](http://127.0.0.1:8787/warehouse.html?lang=ko)

한 번에 모델별 준비 실행 5회와 본 측정 23,040회를 수행합니다. CPU에서 두 번 실행한 결과, 입력 화면 해시와 기록한 좌표(0.001픽셀 단위), 점수(0.000001 단위)가 모두 일치했습니다. 실행 시간은 달라집니다. 집계 파일에는 입력 준비부터 출력 상자 변환까지의 중앙값과 95백분위수가 두 번 모두 들어 있습니다. 웹 연구 화면에는 첫 번째 측정값이 나옵니다. 실제 카메라 처리량으로 환산할 수 없습니다.

[수집과 시각 확인](../research/warehouse_source.py) · [모델 실행](../research/warehouse_measure.py) · [집계](../research/warehouse_score.py) · [미디어 준비](../research/warehouse_media.py) · [브라우저 검사](../research/check-warehouse.cjs)

## 출처와 이용 조건

[NVIDIA Physical AI Smart Spaces](https://huggingface.co/datasets/nvidia/PhysicalAI-SmartSpaces/tree/d38193be60906679124732a4be9a6516821e2bed/MTMC_Tracking_2026/val), MTMC_Tracking_2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)을 사용했습니다. [자료 논문](https://arxiv.org/abs/2610.02580) · [출처, 편집 내역, 모델 정보](../media/SOURCES.ko.md). 원본에서 시점을 골라 크기를 바꾸고 잘라낸 뒤 비교 표시를 더했습니다. 프로젝트 코드는 Apache-2.0입니다. YOLO 세 모델은 별도 AGPL-3.0 자료입니다. RT-DETRv4의 원본 코드는 Apache-2.0이며 체크포인트 조건은 따로 확인해야 합니다. 이 저장소에는 가중치를 포함하지 않습니다.
