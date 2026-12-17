[English](bands.md)　·　**한국어**　·　[日本語](bands.ja.md)

# 1초 뒤 같은 사람을 연결한 수는 무엇을 말해 줄까요?

[17 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=17&rate=3&mask=1)　·　[24 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=24&rate=3&mask=1)　·　[고정 조건 비교](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&cam=24&rate=3&mask=1#paired)　·　[JSON](../outputs/bands-study.json)

**추적을 시작하는 조건에 따라 결과가 달라집니다.** 한 카메라에서 ARC-SORT가 OC-SORT보다 20쌍을 더 올바르게 연결했습니다. 두 방식이 모두 추적을 시작한 경우만 모으면 차이는 2쌍입니다. 정답 279쌍 중 양끝에서 사람을 검출한 것은 125쌍뿐입니다. 나머지 154쌍은 연결할 기회가 없었습니다.

중간 프레임에서 경계선을 끌어 주차된 차 주변을 확대해 보세요. 관측 빈도, 검출 모델, 두 가지 추적 방법과 분모를 바꿀 수 있습니다. 재생 화면은 점수를 보기 전에 정답 수로 고른 2초 예시입니다. 수치는 선택한 카메라의 조건에 맞는 전체 구간에서 계산했습니다. 이 페이지에서는 로컬 CPU 실험 결과를 불러오며 새로 추론하지 않습니다.

<picture>
  <source media="(max-width: 600px)" srcset="images/bands/mobile.ko.jpg">
  <img src="images/bands/compare.ko.jpg" alt="주차장 원본과 가림 효과, 연결 수를 비교한 Chrome 화면" width="100%">
</picture>

## 측정 전에 정한 비교

한 주차장에서 연출한 같은 장면을 두 카메라로 촬영했습니다. 일부가 서로 겹치는 평가 구간 455개에서 정답 711쌍을 얻었습니다. 한 쌍은 t초와 t+1초에 같은 사람을 표시한 정답 상자 두 개입니다. 두 시점 모두 1920 × 1080 화면에서 높이 120픽셀 이하입니다. 같은 사람이 여러 쌍에 포함될 수 있습니다. 카메라 사이에서는 연결하지 않습니다. 앞선 15초 예시와 그 예시에 닿는 구간은 뺐습니다. 이미 살펴본 촬영분이므로 다른 현장에서도 같은 결과가 나온다고 볼 수 없습니다.

기준 조건은 YOLO26s, 초당 3장, 인위적 가림입니다. 양끝과 직전 1초는 그대로 두고 중간 두 장에만 화면의 20%를 덮는 회색 띠 여섯 개를 그렸습니다. 마지막 열은 자료가 있는 30초 구간을 하나씩 빼면서 건수 차이가 얼마나 바뀌는지 본 범위입니다. 두 영상의 촬영 범위와 일부 프레임이 겹치므로 각 쌍을 독립 시행으로 간주할 수 없습니다.

| 카메라 | 정답 쌍 | 양끝 검출 | OC-SORT | ARC-SORT | ARC만 성공 | OC만 성공 | 순증 | 한 구간을 제외한 순증 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | 432 | 128 | 63 | 96 | 36 | 3 | +33 | +24 – +33 |
| 24 | 279 | 125 | 84 | 104 | 22 | 2 | +20 | +14 – +20 |

왼쪽부터 순서대로 한 칸에만 셉니다. 어느 한쪽이라도 검출이 안 되면 누락, 첫 시점에 추적 번호가 없으면 시작 보류, 끝에서 그 번호가 사라지면 추적 끊김입니다. 나머지는 연결된 상자를 다른 사람의 정답, 대응하는 정답 없음, 올바른 정답으로 나눕니다. **표시된** 다른 사람에게 연결된 수가 0이어도 확인할 수 없는 구간에서 사람을 바꿔 따라갔을 가능성은 남습니다.

| 카메라 | 방법 | 검출 누락 | 시작 보류 | 추적 끊김 | 다른 사람 | 확인 불가 | 올바른 연결 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | OC-SORT | 304 | 36 | 28 | 0 | 1 | 63 |
| 17 | ARC-SORT | 304 | 0 | 31 | 0 | 1 | 96 |
| 24 | OC-SORT | 154 | 28 | 9 | 0 | 4 | 84 |
| 24 | ARC-SORT | 154 | 0 | 14 | 0 | 7 | 104 |

## 차이가 줄어든 이유

**집계 후 기준을 추가한 분석입니다.** ARC-SORT만 올바르게 연결한 쌍 중 OC-SORT가 처음부터 추적을 보류한 경우는 카메라 17에서 36쌍 중 19쌍, 카메라 24에서 22쌍 중 18쌍이었습니다. 둘 다 시작한 쌍만 남기면 각각 92쌍 중 63 대 77, 97쌍 중 84 대 86입니다. 각 방법의 출력에 따라 비교 대상이 달라져 움직임 예측 자체의 효과를 분리할 수 없습니다.

![두 방법이 모두 시작한 쌍만 다시 본 결과](images/bands/starts.ko.jpg)

## 같은 상자를 사용한 다섯 방법

초당 3장, 인위적 가림 조건에서 올바르게 연결한 수입니다. ¹ ARC-SORT에서 복수 운동 모델을 결합하는 IMM과 적응형 EIoU를 모두 끈 경우입니다. ² 두 기능을 모두 켰습니다. 둘 다 움직임과 상자 정보만 사용합니다. 재식별, 카메라 움직임 보정과 외형 가중치는 끈 실험용 구성입니다. 같은 행에서는 검출 결과와 기준값을 공유합니다.

| 카메라 | 검출 모델 | 양끝 검출 | 기본 규칙 | ByteTrack | OC-SORT | ARC¹ | ARC² |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | YOLO26s | 128 | 72 | 87 | 63 | 85 | 96 |
| 17 | YOLO11n | 40 | 19 | 29 | 19 | 26 | 32 |
| 24 | YOLO26s | 125 | 85 | 107 | 84 | 98 | 104 |
| 24 | YOLO11n | 65 | 38 | 54 | 39 | 50 | 53 |

## 초당 관측한 장수를 바꾸면

YOLO26s에서 올바르게 연결한 수를 **원본 / 인위적 가림** 순서로 표시했습니다. 초당 1장이면 중간에 가릴 프레임이 없습니다. 마지막 열에서는 초당 3장만 쓰되 초당 6회 갱신하며 건너뛴 시점에 빈 상자 목록을 넣었습니다. 카메라 24에서 ARC-SORT의 가림 조건 결과가 104에서 114로 달라졌습니다. 관측한 이미지가 같아도 추적기의 내부 시간 처리에 영향을 받습니다. 자체 규칙은 실제 경과 시간을 쓰고 0.95초가 지나면 연결을 종료합니다.

| 카메라 | 방법 | 6 Hz | 3 Hz | 2 Hz | 1 Hz | 3 Hz + 빈 입력 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | OC-SORT | 94 / 86 | 65 / 63 | 53 / 52 | 24 | 64 / 62 |
| 17 | ARC-SORT | 111 / 103 | 101 / 96 | 86 / 79 | 56 | 99 / 97 |
| 24 | OC-SORT | 111 / 101 | 88 / 84 | 63 / 58 | 17 | 89 / 85 |
| 24 | ARC-SORT | 111 / 108 | 109 / 104 | 94 / 84 | 52 | 114 / 114 |

하위 그룹은 서로 겹칩니다. 시작이나 끝에서 다른 사람의 정답 상자와 면적이 겹친 경우는 카메라 17에서 31쌍, 카메라 24에서 2쌍뿐입니다. 상자의 겹침만으로 실제 가림을 알 수 없습니다. 실제 가림과 장기 추적, 새 장소에서의 결과는 독립 검증이 필요합니다. 기본값은 바꾸지 않았습니다. 연구용이며 실제 안전 판단에 쓰지 마세요.

<details>
<summary>휴대전화에서 양끝 검출로 바꾼 카메라 17 화면</summary>

<img src="images/bands/mobile.ko.jpg" width="345" alt="휴대전화에서 양끝 검출로 바꾼 카메라 17 화면">

</details>

## 재현과 검산

프레임의 표시 시각을 확인해 초당 6장을 먼저 골랐습니다. 두 검출 모델이 이미지마다 정사각형 영역 네 곳을 처리하며, 가린 이미지는 다시 추론했습니다. 신뢰도 0.15부터 추적기에 전달합니다. 양끝에서는 0.35 이상을 신뢰도 순으로 처리해 남은 정답과 겹침 비율(IoU)이 가장 높고 0.50 이상인 경우만 연결합니다. 크게 찍힌 사람도 포함해 완전히 보인다고 표시된 모든 사람이 매칭에 참여합니다. 구간마다 상태를 초기화하고 직전 1초부터 관측합니다. 같은 기기에서 두 번 실행한 결과가 일치했습니다. 한 번에 원본 2,963장, 가림 사본 2,275장을 두 검출 모델에 넣어 정사각형 영역 41,904개를 추론했습니다.

[2026-12-17 · 사전 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/a0da213ae12e24c26a8a72bc4f8765b4a69ccdca/research/bands-plan.json) · [bands-plan.json](../research/bands-plan.json) · [bands-runs.json](../research/bands-runs.json) · [verify_bands.py](../research/verify_bands.py)

모델이나 네트워크 없이 공개 집계를 검산합니다.

```sh
python3 research/verify_bands.py
python3 research/bands_preview.py
python3 -m unittest test_bands
```

추론을 다시 실행하려면 아래 라이선스를 먼저 확인하세요. macOS arm64, Python 3.12.11, FFmpeg 8.1.1과 Node.js 25.4.0을 쓰는 별도 환경 기준입니다. 준비 단계에서 모델 묶음과 원본 두 개, 정답 자료를 내려받습니다. 작업 폴더는 공개 서버에 올리지 말고 다시 실행할 때 새 이름을 쓰세요. pair 묶음에는 이 연구에 쓰지 않는 YOLO26n도 포함됩니다.

```sh
set -e
python3.12 -m venv work/bands-env
. work/bands-env/bin/activate
python -m pip install --only-binary=:all: --require-hashes -r research/association-macos-arm64.txt -r research/bands-macos-arm64.txt
python offline.py prepare --profile pair
python research/campus_source.py --prepare campus-v2
python research/campus_source.py --check campus-v2
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
python research/bands_methods.py
for pass in bands-a bands-b; do
  for cam in 17 24; do
    for model in scale vehicle; do
      python research/bands_trial.py --source campus-v2 --camera "$cam" --model "$model" --run "$pass-$cam-$model"
    done
  done
done
python research/verify_bands.py --collect bands-a bands-b bands-verify
python research/bands_preview.py --create campus-v2 bands-sheets
```

[Chrome · Playwright Core · QA](../research/check-bands.cjs) · [Chrome · JPEG](../research/capture-bands.cjs)

자체 스크립트는 Apache-2.0입니다. 발췌 영상, 외부 패키지와 모델 가중치는 각 라이선스를 따릅니다. 모델 가중치와 전체 원본은 포함하지 않습니다.

- [Apache-2.0](../LICENSE) · [trackers 2.7.1](https://pypi.org/project/trackers/2.7.1/) · [ARC-SORT 0.1.1](https://pypi.org/project/arcsort/0.1.1/) · [ARC-SORT](https://github.com/Athlitix/arcsort/tree/3f7ca1c1d112e01788efd178a4a31a6444e78263) · [arXiv:2610.22306](https://arxiv.org/abs/2610.22306)
- [Malon et al. · Toulouse Campus Surveillance Dataset 2.0.0](https://zenodo.org/records/3697806) · [CC BY 4.0](../media/SOURCES.ko.md#bands-credits) · [JPEG · SHA-256](../media/bands-assets.json)
- AGPL-3.0 · [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f) · [SHA-256](../browser-models.json)
