[English](tiles.md)　·　**한국어**　·　[日本語](tiles.ja.md)

# 화면을 나눠 찾은 사람, 어느 상자를 남길까?

[사전에 정한 비교 기준](../research/tiles-plan.json) · [주차장 두 화면의 시간차](offsets.ko.md) · [기존 추적 실험](bands.ko.md)

한 사람이 두 조각의 경계에 서면 여러 상자가 생길 수 있습니다. 점수가 가장 높은 상자부터 남기고 겹친 상자를 지우는 NMS와 여러 조각에서 나온 단서를 합치는 SCAHI를 비교합니다. **두 방식에 같은 상자를 넣고, 화면마다 최대 12개만 남깁니다.** 사람을 한 명 더 찾았더라도 다른 사람을 놓쳤다면 두 건을 따로 셉니다.

## 비교 방법

1. 주차장 두 방향과 통로 한 곳에서 각 5분을 사용합니다. 1초마다 원본 전체를 한 번, 네 모서리에서 약 20%씩 겹치게 자른 영상을 네 번 분석합니다. 한 번에 모델에 들어가는 크기는 640 × 640입니다.
2. YOLO26s의 출력 개수를 제한하기 직전 값을 메모리에서 읽습니다. 전체와 네 조각에서 얻은 사람 후보를 한데 모아 NMS와 SCAHI F2를 적용합니다. F2는 각 조각의 가장자리에서 나온 단서에 낮은 가중치를 줍니다. 주 지표는 주석 상자와 겹친 비율(IoU)이 0.50 이상인 일대일 연결 수입니다.
3. 전체만 본 경우와 네 조각만 본 경우, 크기까지 반영하는 F3, YOLO11n도 확인합니다. 출력 제한을 4개와 24개로 바꾸고 사람 크기와 화면 경계에 따라 나눠 봅니다. 탐지와 별도로, 같은 NMS 결과에서 OC-SORT와 ARC-SORT가 1초 뒤까지 연결을 유지했는지 봅니다. 초당 3회와 1회, 입력을 일부러 비운 조건을 구분합니다.

## 이 수치로 알 수 있는 범위

이미 화면과 주석 분포를 살펴본 뒤 고른 개발 자료입니다. 주차장 두 화면은 같은 시간대이고 통로까지 모두 같은 훈련 시설입니다. 통로의 세로 해상도 1,072픽셀은 현장 평가 기준에 못 미칩니다. 카메라 사이에서 사람을 연결하지 않습니다.

900개 시점에서 사람 기록 3,866개 중 시점과 위치가 같은 상자를 합치면 3,629개가 남습니다. 반복된 인물도 포함됩니다. 이 자료는 특정 동작을 중심으로 주석을 달아 화면에 나온 다른 사람의 상자가 없을 수 있습니다. **연결되지 않은 후보를 오검출로 세거나 현장 정확도를 추정하지 않습니다.** 실제 안전 판정에는 사용하지 마세요.

## 자료와 이용 조건

공개 논문의 CPU 코드 중 아래 한 파일만 씁니다. 나머지 저장소 전체에 같은 라이선스가 적용되지는 않습니다. 논문의 실험을 그대로 재현한 결과나 최고 성능을 입증하는 비교로 해석할 수 없습니다. [이 프로젝트 코드](../LICENSE)와 모델 가중치의 조건도 구분합니다.

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · Kitware Inc. / Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt) · [KPF](https://gitlab.kitware.com/meva/meva-data-repo/-/tree/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware)

[YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

S. Becker, J. Bayer, D. Münch, W. Hübner. [When Does Sliced Inference Pay Off? Resolution, Tiling and Dense Fusion for Small Object Detection](https://arxiv.org/abs/2611.12657) (2026). [scalespace.py](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/scahi/fusion/scalespace.py) · © 2026 Fraunhofer IOSB · [NOTICE](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/NOTICE) · [Apache-2.0](https://github.com/beckerio/scahi/blob/e30796121b7b0fc8ee736c7c6632a2427c8ee098/LICENSES/Apache-2.0.txt)

SHA-256 · [tiles-plan.json](../research/tiles-plan.json) · `35b134fd3d92298324353d4e892aeadc57e352676e9e3794bf27955448f6b10c`

## 원거리 사람 검출 재현

별도 Python 3.12 환경에서 실행하세요. 해시로 고정한 패키지 목록은 macOS의 Apple Silicon용입니다. 원본·주석과 외부 코드의 이용 조건을 먼저 확인하세요. 명령을 실행하면 `work/tiles/raw`에 주석과 원본 세 편, `work/tiles/vendor`에 공개 CPU 파일과 저작권 문서, `work/offline`에 두 모델과 브라우저 런타임을 받습니다. 조회한 파일 13개의 고정 주소와 크기는 [검증 계획](../research/tiles-plan.json)에 있습니다.

```sh
python -m pip install --only-binary=:all: --require-hashes \
  -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt \
  -r research/tiles-macos-arm64.txt
python research/tiles_inputs.py --get sources
python research/tiles_inputs.py --get core
python offline.py prepare --profile offsets
python research/tiles_inputs.py
python -m unittest test_tiles
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
export NUMEXPR_NUM_THREADS=1 SUPERVISION_NO_ANALYTICS=1
for pass in first second; do
  for model in scale vehicle; do
    for camera in G340 G424 G423; do
      python -B research/tiles_trial.py "$pass" "$camera" "$model" || exit 1
    done
  done
done
```

`scale`은 YOLO26s, `vehicle`은 YOLO11n입니다. 두 번째 실행에서는 각 카메라별로 픽셀, 후보 상자, 최종 정렬 결과의 해시와 전체 집계를 대조합니다. 시간은 별도로 기록합니다. 중간에 실패하면 원인을 확인한 뒤 아직 없는 실행만 다시 시작하세요. 원본과 개별 궤적은 공개하지 않습니다.
