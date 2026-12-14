# 오탐 허용량을 맞추면 재현율은 어떻게 달라질까?

[English](detector-trial.md) · [한국어](detector-trial.ko.md) · [日本語](detector-trial.ja.md)

YOLO26s와 ECCV 2026 채택 모델 RT-DETRv4-S를 비교했습니다. 별도 평가 표본에서 RT-DETRv4-S의 점수 기준을 0.35에서 0.51로 올리자 오탐이 322건 줄고, 올바르게 찾은 작은 사람도 147건 줄었습니다. 모델을 평가할 때는 기준을 정할 자료부터 분리하는 편이 좋습니다.

## 처음 평가한 사진 300장의 결과

| 모델 | 점수 기준 | 작은 사람 적중 | 전체 사람 오탐 | 전체 정밀도 | 전체 재현율 |
|---|---:|---:|---:|---:|---:|
| YOLO26s | 0.35 | 284 / 697 (40.7%) | 101 | 89.1% | 61.3% |
| RT-DETRv4-S | 0.35 | 406 / 697 (58.2%) | 434 | 69.6% | 73.4% |
| RT-DETRv4-S | 0.51 | 259 / 697 (37.2%) | 112 | 87.7% | 58.9% |

사람을 표시한 상자의 면적이 1,024px² 미만이면 작은 사람으로 분류했습니다. 전체 1,353개 중 697개입니다. 오탐에는 모든 크기가 포함됩니다. 점수가 높은 예측부터 남은 정답 중 가장 많이 겹치는 한 개와 짝지었습니다. 겹침 비율(IoU)이 0.50 이상이면 적중입니다. 군중 주석이 있는 사진은 제외했습니다.

YOLO26s의 점수 기준을 0.35로 고정했을 때 [기준 설정용 사진](../outputs/detector-trial.json)에서 오탐 113건이 나왔습니다. RT-DETRv4-S는 0.25부터 0.85까지 0.01씩 올려 이 수를 넘지 않는 가장 낮은 값을 골랐습니다. 0.50에서 117건, 0.51에서 107건이었습니다. 0.51을 고정한 뒤 [별도 사진](../outputs/detector-holdout.json)에 적용했습니다. 새 사진에서도 오탐 수가 같아진다는 보장은 없습니다.

별도 평가에서 RT-DETRv4-S의 작은 사람 재현율은 기준 모델보다 3.59%p 낮았습니다. 95% 구간은 −6.58~−0.61%p입니다. 오탐은 11건 많았고 구간은 −9~+31건이었습니다. 두 모델이 분석한 같은 사진을 한 쌍으로 묶어 5,000회 복원 추출했습니다(시드 2601). 기준 설정용 결과를 살펴본 뒤 설계한 탐색적 비교입니다.

두 표본 모두 COCO val2017입니다. 각각 작은 사람이 있는 사진 240장과 사람이 없는 사진 60장입니다. 이전 실험의 사진 ID를 제외하고 ev-holdout-1/ 뒤에 십진수 ID를 붙여 SHA-256 순으로 뽑았습니다. 기준 설정 표본과 파일 해시도 대조했습니다. 같은 데이터셋 안에서 선정한 사진이므로 실제 거리, 동영상의 시간당 경보 수, COCO 공식 AP를 뜻하지 않습니다.

## 입력 화질이 바뀌면 어느 쪽이 더 많이 놓칠까요?

앞서 평가한 300장에 입력 조건만 바꿔 다시 적용했습니다. 원본에서 정한 크기 분류와 겹침 기준, 두 모델의 점수 기준을 모두 유지했습니다. 표의 각 칸은 **작게 찍힌 사람 697개 중 적중 수 / 모든 크기의 사람 오탐 수**입니다. 오탐이 줄어도 함께 놓치는 사람이 훨씬 많을 수 있습니다.

| 입력 조건 | YOLO26s · 0.35 | RT-DETRv4-S · 0.35 | RT-DETRv4-S · 0.51 |
|---|---:|---:|---:|
| 원본 | 284 / 101 | 406 / 434 | 259 / 112 |
| 가로·세로 절반 | 196 / 76 | 306 / 310 | 178 / 85 |
| JPEG 품질 30 | 145 / 68 | 290 / 308 | 170 / 80 |
| 절반으로 축소 후 JPEG 30 | 44 / 52 | 125 / 231 | 59 / 50 |
| 입력 비율 처리 교환 | 265 / 97 | 368 / 406 | 241 / 98 |

축소할 때는 가로와 세로를 절반으로 줄여 소수점 아래를 버리고 면적 보간을 사용했습니다. 다시 원래 크기로 확대할 때는 이중선형 보간을 썼습니다. JPEG 조건에서는 해독한 사진을 한 번 더 압축한 뒤 다시 읽었습니다. 축소와 압축을 함께 적용할 때는 작은 사진을 먼저 압축한 뒤 확대했습니다. 마지막 행은 YOLO26s의 입력을 정사각형으로 늘리고, RT-DETRv4-S는 원래 비율을 유지한 채 여백을 채운 결과입니다. 이 경우 두 모델의 적중 수가 모두 줄었습니다.

**재압축한 사진에서는 두 모델의 순서가 달라졌습니다.** 점수 기준을 각각 0.35와 0.51로 유지했을 때, RT-DETRv4-S는 원본에서 25개 덜 찾았지만 JPEG 품질 30에서는 25개 더 찾았습니다. 다만 재압축한 사진에서 오탐도 12건 더 많았습니다. 두 모델의 재현율 격차는 7.17%p 변했습니다. 95% 부트스트랩 구간은 +2.96~+11.58%p입니다. 이 차이는 결과를 확인한 뒤 추가로 계산했습니다. 사진을 복원추출할 때마다 같은 사진의 원본과 변형본, 두 모델의 결과를 함께 뽑았습니다.

원본 결과를 본 뒤 재평가 조건을 먼저 기록하고 실험했습니다. 모든 변형이 같은 사진에 기반하므로 독립적인 표본 수는 그대로입니다. 난수 시드 261214로 5,000회 재추출했고 다중 비교 보정은 하지 않았습니다. 실제 촬영 거리, 영상 코덱, 프레임 저하 및 이벤트 감지에 관한 결론을 내릴 수 없습니다.

[실험 계획](../research/stress-plan.json) · [측정값과 구간](../outputs/detector-stress.json) · [재현 스크립트](../research/detector_stress.py)

## 처리 시간과 재현 절차

두 모델은 같은 사진을 읽어 RGB 640×640, FP32, ONNX Runtime CPU 내부 스레드 4개로 실행했습니다. YOLO26s는 화면 비율을 유지하고 여백을 채우며, 내보낸 그래프 안에서 중복 상자를 줄입니다. RT-DETRv4-S는 정사각형으로 크기를 바꾸고 상위 300개 후보를 씁니다. 모델별 점수 눈금이 다르고 그래프 안에서 낮은 점수가 사라질 수 있습니다. 판정 전에는 점수를 반올림하지 않습니다.

기준 설정용 사진 5장으로 각 모델을 예열하고 300장에서 실행 순서를 바꿔 가며 사진당 3번 측정했습니다. 사진별 중앙값을 모은 중앙값과 95백분위는 각각 36.26 / 44.82ms, 54.78 / 70.14ms였습니다. 전처리와 출력 변환이 포함되며, 파일 읽기와 JPEG 해독은 제외합니다. 브라우저 처리 시간은 따로 측정합니다. [기존 실험](../outputs/scale-trial.json)의 오탐은 114건입니다. 사진 260106의 후보 한 개가 OpenCV 4.12와 5.1 환경에서 각각 0.3492와 0.3582로 기준을 넘나드는 것을 확인했습니다.

저장소 루트에서 새 환경을 만듭니다. 변환에 사용한 환경은 macOS arm64와 Python 3.12입니다. 외부 코드의 커밋을 고정한 뒤 변경하지 마세요. 파일 해시를 확인하고 재계산 결과는 work/evidence/rtv4에 별도로 남깁니다. 연구 서버는 전체 오프라인 캐시도 사용합니다. 두 모델을 직접 실행하기 전에는 기존 두 모델의 사전 계산 결과가 표시됩니다.

~~~sh
python3.12 -m venv work/evidence/.venv
. work/evidence/.venv/bin/activate
python -m pip install -r research/detector-requirements.txt
mkdir -p work/evidence/rtv4
git clone https://github.com/AIMIA-PKU/RT-DETRv4.git work/evidence/rtv4/upstream
git -C work/evidence/rtv4/upstream checkout --detach 55fefaaed7efe2a5f72d0a18fd4e05965e35c292
curl -fL 'https://drive.usercontent.google.com/download?id=1jDAVxblqRPEWed7Hxm6GwcEl7zn72U6z&export=download&confirm=t' -o work/evidence/rtv4/rtv4_s.pth
python research/export_rtv4.py
python research/detector_trial.py
python research/detector_holdout.py --development work/evidence/rtv4/recomputed.json
python research/detector_stress.py
python -m unittest test_detector_evidence
~~~

~~~sh
python offline.py prepare --profile study
python offline.py serve --profile study --port 8787
~~~

[YOLO26s × RT-DETRv4-S · localhost](http://127.0.0.1:8787/?clip=mdina&plan=transformer)

[export](../research/export_rtv4.py) · [trial](../research/detector_trial.py) · [holdout](../research/detector_holdout.py) · [Chrome](../research/check-transformer.cjs)

## 브라우저에 원본 프레임을 직접 전달하면 달라질까요?

기존 비교 화면에서는 모델에 영상을 보내기 전에 960×540 화면에 맞춥니다. **원본** 모드는 그 전의 같은 프레임을 두 워커에 전달합니다. YOLO26s는 가로세로 비율을 유지하고 여백을 넣습니다. RT-DETRv4-S는 640×640으로 늘립니다. 검출 좌표는 같은 화면에 맞춰 되돌립니다. Chrome에서 JPEG 한 장을 한 번만 읽고 두 입력 방식의 실행 순서를 번갈아 바꿨습니다. 같은 정답과 점수 기준으로 채점했습니다. ONNX Runtime Web 1.22.0을 사용했고 두 워커가 각각 WASM 스레드 하나로 실행됐습니다.

| 모델과 점수 기준 | 작은 사람 적중 / 697, 16:9 → 원본 | 재현율 변화, %p [95% 구간] | 전체 사람 오탐 | 집계가 달라진 사진 / 300 |
|---|---:|---:|---:|---:|
| YOLO26s · 0.35 | 190 → 283 | +13.34 [10.51, 16.19] | 96 → 105 | 137 |
| RT-DETRv4-S · 0.35 | 328 → 410 | +11.76 [8.77, 14.93] | 355 → 427 | 163 |
| RT-DETRv4-S · 0.51 | 187 → 256 | +9.90 [6.91, 12.97] | 89 → 111 | 115 |

한 번에 1,200회 추론했고 두 번째 실행에서도 모든 사진의 집계가 일치했습니다. 적중, 오탐, 작은 사람 적중 중 하나라도 달라진 사진을 한 번씩 셌습니다. 구간은 300장을 사진 단위로 짝지어 5,000회 재표집한 결과입니다. YOLO26s 오탐 변화의 95% 구간에는 0이 들어갑니다(−11~+29.02건). 앞에서 살펴본 사진을 재사용한 탐색 실험입니다. 실시간 영상에서는 양상이 달라질 수 있습니다. 원본 입력을 사용해도 브라우저와 오프라인 CPU 결과가 표 순서대로 8장, 40장, 19장에서 달랐습니다. 디코더와 크기 변환, 추론 환경이 모두 다릅니다.

평가 실험으로 사진을 준비하고 로컬 연구 서버를 켜 둔 상태에서 별도 터미널로 실행하세요. Node, Chrome, playwright-core가 필요합니다. 테스트 스크립트는 이 컴퓨터의 서버에서 필요한 파일만 읽고 워커에 영상을 메모리로 전달합니다. 사진 캐시를 웹에 제공하지 않습니다. 다음 실행에는 새 파일 이름을 사용하세요.

~~~sh
node research/browser-inputs.cjs http://127.0.0.1:8787/ work/evidence/inputs-1.json
node research/browser-inputs.cjs http://127.0.0.1:8787/ work/evidence/inputs-2.json
python research/browser_inputs.py work/evidence/inputs-1.json work/evidence/inputs-2.json
~~~

세로 화면과 카메라 검사는 FFmpeg로 만든 합성 패턴과 Chrome의 가상 카메라를 씁니다. 실제 개인 영상은 필요하지 않습니다.

~~~sh
node research/check-transformer.cjs http://127.0.0.1:8787/
node research/check-source-local.cjs http://127.0.0.1:8787/
~~~

[Chrome · 16:9](http://127.0.0.1:8787/?clip=mdina&plan=transformer&lang=ko) · [Chrome · SOURCE](http://127.0.0.1:8787/?clip=mdina&plan=source&lang=ko) · [JSON](../outputs/browser-inputs.json) · [WASM](../research/browser-inputs.cjs) · [Python](../research/browser_inputs.py)

## 데이터와 권리

측정값과 스크립트만 제공합니다. 체크포인트, 변환한 ONNX, COCO 사진과 정답 주석은 배포하지 않습니다. 외부 코드의 라이선스와 가중치의 조건은 각각 확인하세요. 실제 안전 판정에는 사용할 수 없습니다.

[RT-DETRv4 · paper](https://arxiv.org/abs/2510.25257) · [AIMIA-PKU · checkpoint and source](https://github.com/AIMIA-PKU/RT-DETRv4/tree/55fefaaed7efe2a5f72d0a18fd4e05965e35c292) · [Apache-2.0 · upstream code](https://github.com/AIMIA-PKU/RT-DETRv4/blob/55fefaaed7efe2a5f72d0a18fd4e05965e35c292/LICENSE) · [YOLO26s ONNX · AGPL-3.0](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [COCO](https://cocodataset.org/#termsofuse)
