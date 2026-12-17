[English](plume.md)　·　**한국어**　·　[日本語](plume.ja.md)

# 한 번 더 확인하면 불꽃·연기 신호는 어떻게 달라질까요?

[사전에 정한 비교 방법과 입력 자료](../research/plume-plan.json) · [로컬 가중치 판독기](../research/plume_parameters.py) · [선택 사항인 변환 도구](../research/plume_export.py) · [공개 영상으로 연습](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=warehouse&reveal=1)

## 2026년 12월 17일에 확정한 검증 방법

계획을 확정할 때 영상 49편의 파일 해시와 디코딩한 39,614개 프레임의 표시 시각을 확인했습니다. 모델 변환 시험에는 코드로 생성한 시험 화면을 사용했습니다. 이 시점에 FIRESENSE 영상에서 모델이 낸 점수는 확인하지 않았습니다. 아래는 결과를 보기 전에 정한 분석 방법입니다.

**영상 한 편을 한 건으로 셉니다.** 배포처가 제시한 정답은 불꽃이 있는 영상 11편과 없는 영상 16편, 연기가 있는 영상 13편과 없는 영상 9편입니다. 두 과제는 분리합니다. 불꽃이 없다는 표시는 연기 유무를 알려 주지 않습니다. 2017년 7월 31일에 공개된 Zenodo 기록 836749를 사용합니다. 메타데이터에 별도 버전 번호는 없습니다.

- 초당 다섯 번 관측합니다. 연속 세 번의 관측 기회 중 서로 다른 두 시점에서 점수가 0.25 이상이면 신호가 있다고 봅니다. 같은 예측을 한 번만 확인해도 되는 규칙과 비교합니다.
- 불꽃은 기존 불꽃 640, 연기는 기존 불꽃·연기 320과 Fire Viewer YOLO26s의 공개 설정인 928픽셀 입력을 비교합니다. 입력 크기의 영향은 같은 YOLO26s 가중치에 640픽셀 입력을 넣어 따로 확인합니다. D-Fire YOLOv8n은 두 과제에, 연기 전용 YOLO11n은 연기 과제에만 추가합니다.
- 사건이 포함된 영상에서 신호를 낸 횟수, 없는 영상에서 잘못 낸 횟수, 모델 간 불일치와 판정 보류를 보고합니다. 모든 기준값과 1 Hz에서의 다섯 시작 위치를 함께 제시합니다. 이 결과를 보고 기본 설정을 고르지 않습니다.
- 원본 정답에는 시작 시각과 위치 상자가 없습니다. 탐지 지연, 위치 정확도와 현장 시간당 오경보를 측정할 수 없습니다. 학습 자료나 촬영 장소, 영상 간 중복 여부도 확인하기 어렵습니다. 연구용입니다. 실제 안전 판정이나 긴급 경보에 사용하지 마세요.

## 출처와 이용 조건

이 연구에서는 원본 영상, 학습 가중치, 변환한 모델을 배포하지 않습니다. 기존 모델 2개의 배포 카드에는 MIT, 추가 모델 3개의 카드에는 AGPL-3.0이 표시돼 있습니다. 선택 사항인 로컬 변환 단계는 Ultralytics 8.4.226을 사용합니다. 실행 전에 프레임워크, 모델, 기반 가중치와 학습 자료의 이용 조건을 따로 확인하세요. [프로젝트 라이선스](../LICENSE)는 제3자 자료에 대한 권리를 부여하지 않습니다.

[FIRESENSE · Nikos Grammalidis, Kosmas Dimitropoulos, Enis Cetin](https://doi.org/10.5281/zenodo.836749) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Flame 640](https://huggingface.co/sumit96verma/fire_detection) · [Fire + smoke 320](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke) · [D-Fire YOLOv8n](https://huggingface.co/tanzfisch/fire-smoke-yolov8n-onnx) · [Lookout YOLO11n](https://huggingface.co/TianchenGuan/FireSmockDetect-models) · [Fire Viewer YOLO26s](https://huggingface.co/fireviewer/yolo26s-flame-smoke-V3-928px-v3-e30/tree/7aa537cdd47be36d628f8a9b5636caa4d98f0799) · [Ultralytics](https://www.ultralytics.com/license) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

## 내 컴퓨터에서 CPU 비교를 재현하려면

[입력 파일 확인 및 받기](../research/plume_fetch.py) · [시점별 점수 기록](../research/plume_collect.py) · [영상별 집계](../research/plume_score.py) · [합성 입력 시험](../test_plume_protocol.py) · [추론 전 공개한 계획](https://github.com/aetherion-dt/aetherion-edge-vision/tree/a788dd74fbe2466d186466d5d8d691aa5be1f683)

프로젝트 최상위 폴더에서 시작합니다. 작업 폴더는 로컬 디스크에 새로 만들고, Python 3.12.11과 FFmpeg·ffprobe 8.1.1을 준비합니다. 아래 명령은 Apple 실리콘에서 확인한 패키지 버전과 POSIX 셸을 기준으로 작성했습니다. 배포 조건을 읽고 필요한 묶음만 `--fetch`로 받으세요. 같은 파일을 이미 갖고 있다면 해당 줄은 건너뜁니다. 인자 없이 실행하면 네트워크에 연결하지 않고 파일만 검사합니다. 첫 단위 시험은 NumPy나 OpenCV가 없으면 텐서 관련 항목을 건너뜁니다.

```sh
python3.12 -m unittest test_plume_protocol
python3.12 research/plume_fetch.py --fetch archives
python3.12 research/plume_fetch.py --fetch onnx
python3.12 research/plume_fetch.py --fetch checkpoint
python3.12 -m venv work/plume/build-env
python3.12 -m venv work/plume/score-env
build=work/plume/build-env/bin/python
run=work/plume/score-env/bin/python
"$build" -m pip install ultralytics==8.4.226 torch==2.15.0 torchvision==0.29.2 \
  onnx==1.23.2 protobuf==7.37.0 numpy==2.5.5 onnxruntime==1.32.0
"$run" -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 onnxruntime==1.32.0
"$build" research/plume_export.py --size 640
"$build" research/plume_export.py --size 928
"$run" research/plume_fetch.py
"$run" -m unittest test_plume_protocol
"$run" research/plume_collect.py first
"$run" research/plume_collect.py second
cmp work/plume/first/scores.json work/plume/second/scores.json
```

선택 사항인 모델 변환 과정에서는 해시가 지정된 체크포인트 한 개에서 지수 이동 평균 가중치만 읽습니다. 설치한 모델 구조와 708개 항목을 대조한 뒤, 코드로 만든 두 시험 화면으로 변환 전의 PyTorch 출력과 비교합니다. 입력 크기별로 두 번 변환해 각각 같은 해시를 얻었습니다. 네 번의 비교에서 최대 절댓값 차이는 좌표가 0.0053픽셀 미만, 점수가 0.00000014 미만이었습니다. 변환 오차만 확인한 수치입니다. 그래프 해시가 다르면 수집을 멈춥니다. 검사를 통과시키려고 기준 해시를 바꾸지 마세요.

결과는 `work/plume/` 아래 실행 이름별로 따로 저장합니다. 직접 시작한 작업이 중단됐고 저장한 행이 온전하다고 확인한 경우에만 `--resume`을 사용하세요. 재현 여부는 빈 폴더에서 다시 실행해 확인합니다. 한 시점에는 모든 모델에 같은 화면을 줍니다. `-1`은 새로 관측한 화면이 없다는 뜻으로, 세 칸 중 한 칸을 차지합니다. 서로 다른 두 시점을 확인할 기회 자체가 없었다면 관측 점수가 전부 0이어도 판정을 보류합니다. 점수는 10,000배 한 뒤 소수점을 버린 값입니다. 서로 다른 모델의 점수를 같은 확률 척도로 해석하지 마세요.
