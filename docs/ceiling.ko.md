[English](ceiling.md)　·　**한국어**　·　[日本語](ceiling.ja.md)

# 사람 상자의 위쪽에서 안전모를 찾으면 될까요?

[검증 계획](../research/ceiling-plan.json) · [추론 전 공개한 커밋](https://github.com/aetherion-dt/aetherion-edge-vision/tree/e23f49bcb79cff411ef8973671f7435762ed584c) · [앞선 확대 실험](focus.ko.md) · [원본 배포 페이지](https://data.mendeley.com/datasets/3gsccdgbjw/1)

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
```

## 출처와 이용 조건

[프로젝트 코드](../LICENSE)와 가중치의 이용 조건은 별도입니다. 프레임워크, 학습 자료, 기반 모델에 적용되는 조건도 확인하세요. 창고 자료, 모델 파일, 사진 속 위치 좌표와 개별 판정 결과는 로컬에 둡니다.

[Arturo Álvarez Sánchez, Sergio García González, David Cruz García & Gabriel Villarrubia González (2026). *Helmet Detection Dataset for Industrial Warehouses: Hard Hat Workers Extended with Proprietary Warehouse Video Frames*, v1, Mendeley Data](https://doi.org/10.17632/3gsccdgbjw.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO26n-pose](https://huggingface.co/Younicorn/yolo26n-pose-ONNX/tree/d4b466c1ba3b73dec92d004343a57fa5a915f2b1) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

[RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) · Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
