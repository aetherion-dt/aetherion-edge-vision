[English](ceiling.md)　·　**한국어**　·　[日本語](ceiling.ja.md)

# 사람 상자의 위쪽에서 안전모를 찾으면 될까요?

[검증 계획](../research/ceiling-plan.json) · [추론 전 공개한 커밋](https://github.com/aetherion-dt/aetherion-edge-vision/tree/e23f49bcb79cff411ef8973671f7435762ed584c) · [앞선 확대 실험](focus.ko.md) · [원본 배포 페이지](https://data.mendeley.com/datasets/3gsccdgbjw/1)

[**교량 4초에서 비교하기**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=scene&sample=bridge&at=4) · [창고 결과 다시 보기](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=study) · [내 기기에서 실행](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=local&sample=bridge&at=4) · [픽셀을 바꾼 재현 실험](ceiling-pixels.ko.md)

**이 창고 영상에서는 사람과 안전모를 연결하는 규칙을 바꿔도 미착용 정답을 더 찾지 못했습니다.** 사전에 정한 YOLO26s PPE의 좁은 확대 조건에서 두 규칙 모두 59개 중 10개를 맞혔습니다. 왜 그런지 후보가 사라지는 단계를 따라갔습니다. 연구용이며 실제 안전 판단에 쓰지 마세요.

## 정답 59개 중 43개는 연결 전에 이미 놓쳤습니다

| 미착용 정답이 남은 단계 | 상단 40% | 몸 방향 |
|---|---:|---:|
| 같은 분류의 후보가 근처에 있음 · IoU ≥ 0.10 | 23 | 23 |
| 충분히 겹치는 후보가 있음 · IoU ≥ 0.50 | 16 | 16 |
| 한 사람의 영역에만 들어오고 확대 대상과도 일치 | 11 | 11 |
| 그 사람의 미착용 후보 중 최고 점수 | 11 | 11 |
| 착용 신호와 충돌하지 않음 | 10 | 10 |
| 일대일로 일치한 정답 | 10 | 10 |

각 줄은 **정답 수**입니다. 한 후보가 여러 정답과 겹치더라도 마지막 단계에서 한 번만 연결합니다. 정답 43개에는 분류가 같고 겹침률이 0.50 이상인 후보가 없었습니다. 위치나 분류가 어긋났을 수도 있고 신호 자체가 없을 수도 있습니다. 연결 규칙만 바꿔 이 43개를 되살릴 수는 없습니다.

두 규칙이 맞힌 정답은 전부 같았습니다. 미착용 예측 17개 중 10개가 맞아 정밀도는 58.8%, 미착용 정답 59개 중 10개를 찾아 재현율은 16.9%였습니다. 이와 별개로 사람 상자 136개 중 50개에서 판정을 보류했습니다. 근거가 없는 상자 49개와 두 신호가 충돌한 상자 1개입니다. 몸통을 쓸 수 있는 상자는 122개였고, 자세를 짝짓지 못한 11개와 관절이 불확실한 3개에는 상단 규칙을 썼습니다.

[![창고 평가의 두 규칙과 단계별 정답 수, 12장씩 나눈 결과](images/ceiling/study.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=study&target=noHelmet&pair=orientation)

## 확대와 몸 방향은 어떤 차이를 만들었을까요?

| 원본 640 × 640에서 바꾼 조건 | 미착용 일치 / 59 | 미착용 예측 중 짝 없음 | 착용 일치 / 66 | 착용 예측 중 짝 없음 | 보류 / 136 |
|---|---:|---:|---:|---:|---:|
| YOLO26s PPE · 상단 → 몸 방향 | 10 → 10 | 7 → 7 | 43 → 43 | 26 → 26 | 50 → 50 |
| YOLO26s PPE · 전체 화면 → 좁은 확대 | 2 → 10 | 1 → 7 | 51 → 43 | 17 → 26 | 65 → 50 |
| YOLO11n PPE · 상단 → 몸 방향 | 0 → 0 | 44 → 46 | 16 → 16 | 49 → 49 | 27 → 25 |
| RF-DETR + DINOv2 · 상단 → 몸 방향 | 39 → 41 | 15 → 15 | 58 → 58 | 3 → 3 | 21 → 19 |
| RF-DETR + DINOv2 · 수직 → 몸 방향 | 41 → 41 | 15 → 15 | 56 → 58 | 3 → 3 | 21 → 19 |

- [확대 범위를 바꾸면](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=study&pair=crop) 상단 규칙을 고정해도 결과가 달라집니다. YOLO26s PPE는 미착용 정답 8개를 더 맞혔지만 착용 정답 8개를 새로 놓쳤습니다. 두 분류 모두 짝이 없는 예측이 늘었습니다. 장비 검출 실행 횟수도 72회에서 136회로 늘었습니다.
- [머리 검출과 착용 분류를 나누는 방식](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=study&model=rf&pair=orientation)은 미착용 정답 두 개를 더 찾았습니다. 그런데 [같은 크기의 원을 수직으로 올려도](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=study&model=rf&pair=direction) 그 두 개를 찾았습니다. 이 차이를 몸의 기울기를 반영한 효과로만 해석할 수 없습니다.
- [화면을 90도 돌리면](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=study&model=rf&condition=roll&target=helmet) 이 조합의 착용 일치는 13개에서 25개로 늘었지만 미착용은 2개에서 1개로 줄었습니다. 사람 상자 133개 중 몸통을 쓸 수 있었던 것은 60개뿐입니다. 실제 넘어짐이나 새로운 장소를 시험한 수치로 볼 수 없습니다.

이 값은 한 영상에서 고정한 겹침률과 점수 기준에 따른 것입니다. 모델마다 학습 자료와 상자의 정의가 다를 수 있습니다. 정답에 전신 상자가 없어 누구에게 연결됐는지 직접 채점할 수도 없습니다. 현장 기본값은 유지합니다.

## 직접 확인할 세 가지 장면

1. [교량 영상의 4초](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=scene&sample=bridge&at=4)에서 1번 상자를 보세요. 사전 계산된 YOLO11n 후보의 중심은 상단 40% 안에 있지만, 몸 방향으로 옮긴 원을 약 14픽셀 벗어납니다. ‘판정이 달라지는 다음 예시’를 누르면 두 상자가 겹친 사례도 볼 수 있습니다.
2. [합성 그림](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=lab&angle=90&zoom=0)에서 화면을 90도로 돌려 보세요. 어깨 한 점을 불확실하게 바꾸면 오른쪽도 상단 규칙으로 돌아갑니다. 이 그림에는 AI 추론이 없습니다.
3. [직접 실행](ceiling-pixels.ko.md)에서 같은 시각의 영상과 무손실 기준 화면을 각각 추론하세요. 개인 파일과 카메라는 이 브라우저에서만 처리합니다.

<picture>
  <source media="(max-width: 600px)" srcset="images/ceiling/phone.ko.jpg">
  <img src="images/ceiling/scene.ko.jpg" alt="같은 교량 작업자에게 상단 규칙은 착용 후보, 몸 방향 규칙은 판정 보류를 표시한 예시">
</picture>

[영상과 사진 3건의 출처·변경 사항](../media/SOURCES.ko.md#focus) · 교량 영상 Mikael Maffei / Sounds of Changes, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). 이 예시는 정답이 없는 개발용 화면입니다. 창고 평가와 구분합니다.

![몸통 각도와 신호를 바꿔 보는 합성 그림](images/ceiling/lab.ko.jpg)

[전체 집계](../outputs/ceiling.json) · [규칙별 브라우저 검사](../research/check-ceiling.cjs) · [검증 테스트](../test_ceiling_release.py). 원본·축소·회전 조건에서 각 48가지 조합을 계산했습니다. 두 CPU 실행의 로컬 결과와 실행 정보가 바이트 단위로 일치했습니다.

## 무엇을 한 건으로 셀까요?

시험에 쓰는 사진 72장은 창고 천장 카메라가 촬영한 **한 영상**에서 연속으로 뽑은 640 × 640픽셀 화면입니다. 안전모 착용 표시 66개와 미착용 표시 59개에는 같은 사람이 반복해서 등장할 수 있습니다. 정답에는 신원이나 사람의 전신 상자가 없습니다. 사진 속 인원수나 안전 규정 위반 여부를 이 숫자로 판단할 수 없습니다. 모델 훈련 자료와 겹치는지도 알 수 없습니다. [원거리 현장 수집](../research/field-intake.ko.md) 실적에는 포함하지 않습니다. 실제 안전 판정에 사용하지 마세요.

압축 파일에 담긴 두 자료 중 스페인 살라망카대 Esalab이 제공한 창고 촬영분만 씁니다. 목록과 정답 수는 실험을 설계하면서 확인했습니다. 사진을 디코딩하거나 모델의 출력을 확인하기 전에 [검증 방법](../research/ceiling-plan.json)을 공개했습니다.

| 창고 원본 프레임 번호 | 처리 방법 |
|---|---|
| 1~570 | 학습용, 목록만 확인 |
| 571~580 | 경계에서 제외 |
| 581~733 | 검증용, 목록만 확인 |
| 734~743 | 경계에서 제외 |
| 744~815 | 공식 시험용 72장 전부 사용 |

파일에 남아 있는 `roboflow_split`은 예전 분류입니다. 지금의 시험용 72장에 학습 52장, 검증 11장, 시험 9장이 섞여 있다고 표시됩니다. `split_manifest.json`의 **시간순 배정과 COCO 시험 폴더가 모두 일치**해야 분석에 사용합니다. 다른 출처에서 온 시험 사진 706장은 제외합니다. 원본 COCO 분류에서 0은 미착용을 뜻하는 `head`, 1은 착용을 뜻하는 `helmet`입니다. 분석할 때는 이름으로 구별합니다.

## 비교 방법

1. 화면을 두 부분으로 겹쳐 나눠 YOLO26s로 사람을 찾습니다. 점수가 0.35 이상인 상자를 최대 네 개 남깁니다. 사람을 찾지 못하면 착용 여부를 추정하지 않습니다. 전체 화면, 두 분할 화면, 넓은 확대, 좁은 확대를 비교합니다. 각 화면 범위와 모델에서 얻은 후보는 고정한 채 연결 규칙만 바꿉니다.
2. **상단**은 사람 상자의 위쪽 40%, **전체**는 사람 상자 전체, **수직**은 어깨 위의 원, **몸 방향**은 골반에서 어깨를 향해 같은 거리만큼 이동한 원입니다. 두 원은 YOLO26n-pose가 찾은 양쪽 어깨와 골반 네 점으로 만듭니다. 자세를 찾지 못했거나 점이 불확실하거나 몸통이 너무 짧게 보이면 상단 규칙을 씁니다. [계산식과 조건](../research/ceiling-plan.json)을 미리 정했습니다. 얼굴 특징이나 프레임 사이의 신원 연결은 필요 없습니다.
3. 후보 상자의 중심이 한 사람의 허용 영역에만 들어와야 합니다. 특정 사람을 확대한 경우 그 사람과도 일치해야 합니다. 착용과 미착용에서 각각 가장 높은 점수를 남깁니다. 두 신호가 충돌하거나 근거가 없으면 보류합니다. 남은 상자는 분류별로 점수 순서에 따라 정답과 하나씩 짝짓습니다. 겹침률(IoU)이 0.50 이상이어야 합니다.
4. 핵심 비교는 좁은 확대 화면의 같은 YOLO26s PPE 후보에서 **상단 → 몸 방향**으로 규칙을 바꾼 결과입니다. 상단 규칙을 고정한 채 **전체 화면 → 좁은 확대**로 바꾼 효과도 따로 계산합니다. 새로 맞히거나 놓친 정답, 짝이 없는 예측, 판정을 보류한 사람 상자를 구분합니다. YOLO11n PPE와 RF-DETR Small·DINOv2 분류기 조합도 함께 검사합니다. 가로·세로를 절반으로 줄이거나 시계 방향으로 90도 회전한 조건은 인위적으로 만들었습니다. 12장씩 나눈 여섯 구간도 모두 같은 영상입니다.

추가 진단에서는 각 정답에 대해 같은 분류의 후보가 조금이라도 가까이 있었는지(IoU 0.10 이상), 0.50에 도달했는지, 사람에게 연결됐는지, 최고 점수였는지, 신호가 충돌했는지, 마지막으로 일대일 대응에 성공했는지를 차례로 봅니다. 마지막 단계 전에는 한 후보가 여러 정답과 겹칠 수 있습니다. 0.10만으로 검출을 인정하지 않습니다. 놓친 정답 수와 보류한 사람 상자 수는 분모가 다릅니다.

[자세 정보를 활용한 안전모 연구](https://doi.org/10.1038/s41598-026-66580-4)와 [산업용 CCTV의 촬영 환경 차이와 시간순 분할 연구](https://doi.org/10.3390/app162110544)를 바탕으로 질문을 정했습니다. 이 실험의 영역 계산은 자체 설계했습니다. 논문의 이미지를 사용하거나 해당 논문의 학습·평가 결과를 재현하지는 않았습니다.

## 내 컴퓨터에서 재현하기

[입력 확인](../research/ceiling_input.py) · [영역 계산](../research/ceiling_rules.py) · [CPU 추론](../research/ceiling_run.py) · [집계](../research/ceiling_report.py) · [합성 테스트](../test_ceiling.py)

먼저 아래 이용 조건을 확인하세요. 프로젝트 루트에서 Python 3.12.11과 POSIX 셸을 사용합니다. 같은 파일이 이미 있으면 `--fetch` 두 줄은 생략합니다. 첫 번째 명령은 해시 확인을 위해 배포처 ZIP 전체를 받습니다. 사진은 앞서 설명한 시험용 자료만 디코딩합니다. 두 번째 명령은 ONNX 파일 6개를 받습니다. 추론은 인터넷 없이 실행됩니다. 실행마다 빈 폴더를 사용하고 `work/` 안의 자료는 외부에 올리지 마세요.

```sh
python3.12 -S -m unittest test_ceiling
python3.12 -m venv work/ceiling/env
py=work/ceiling/env/bin/python
"$py" -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 \
  onnxruntime==1.32.0 pillow==13.0.0
"$py" -S research/ceiling_input.py --fetch dataset
"$py" -S research/ceiling_input.py --fetch graphs
"$py" -S research/ceiling_input.py
"$py" research/ceiling_run.py --run first
"$py" research/ceiling_run.py --run second
cmp work/ceiling/first/local.jsonl work/ceiling/second/local.jsonl
cmp work/ceiling/first/meta.json work/ceiling/second/meta.json
"$py" -S research/ceiling_report.py --recount
```

## 출처와 이용 조건

[프로젝트 코드](../LICENSE)와 가중치의 이용 조건은 별도입니다. 프레임워크, 학습 자료, 기반 모델에 적용되는 조건도 확인하세요. 창고 자료, 모델 파일, 사진 속 위치 좌표와 개별 판정 결과는 로컬에 둡니다.

[Arturo Álvarez Sánchez, Sergio García González, David Cruz García & Gabriel Villarrubia González (2026). *Helmet Detection Dataset for Industrial Warehouses: Hard Hat Workers Extended with Proprietary Warehouse Video Frames*, v1, Mendeley Data](https://doi.org/10.17632/3gsccdgbjw.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO26n-pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

[RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) · Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
