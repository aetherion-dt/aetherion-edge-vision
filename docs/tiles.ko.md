[English](tiles.md)　·　**한국어**　·　[日本語](tiles.ja.md)

# 화면을 나눠 찾은 사람, 어느 상자를 남길까?

[사전에 정한 비교 기준](../research/tiles-plan.json) · [주차장 두 화면의 시간차](offsets.ko.md) · [기존 추적 실험](bands.ko.md)

한 사람이 두 조각의 경계에 서면 여러 상자가 생길 수 있습니다. 점수가 가장 높은 상자부터 남기고 겹친 상자를 지우는 NMS와 여러 조각에서 나온 단서를 합치는 SCAHI를 비교합니다. **두 방식에 같은 상자를 넣고, 화면마다 최대 12개만 남깁니다.** 사람을 한 명 더 찾았더라도 다른 사람을 놓쳤다면 두 건을 따로 셉니다.

<!-- clocks -->
[**정답 주석이 없는 공사 현장 사진으로 실험하기**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local&still=s09-3) · [세 가지 시각과 누락 구간 확인](clocks.ko.md). 실행 버튼을 눌러야 모델을 불러옵니다. 이 예시의 IoU는 두 후보가 겹치는 정도입니다.
<!-- /clocks -->

## 검출 상자를 직접 비교하기

[**주황색 고깔 옆 보기**](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G424&box=4) · [내 파일·카메라](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local) · [900장 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=study) · [초당 한 장씩 추적](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=motion&rate=sparse) · [점수가 왜 128.86일까?](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=score&condition=aligned)

허리를 숙인 작업자의 주석 높이는 **52픽셀**입니다. 흰 점선을 기준으로 보세요. 이 장면에서는 오른쪽 초록색 F2 상자만 겹침 기준을 넘습니다. [차량 너머](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G340&box=5)에서는 반대입니다. **이 장면 분석**을 누르면 미리 계산한 결과 대신 내 브라우저에서 실행한 결과가 표시됩니다.

[![멀리 있는 작업자를 같은 배율로 확대한 두 화면. 흰 점선 4번과 겹침 기준을 충족한 것은 오른쪽 F2 상자입니다.](images/tiles/frame.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G424&box=4)

[MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · 정지 화면 발췌·확대 및 상자 표시](../media/SOURCES.ko.md#tiles-credits) · [모바일 화면](images/tiles/phone.ko.jpg) · [복도](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G423&box=1)

사진 아래의 번호를 고르세요. 흰 점선은 공개 자료의 주석입니다. 실선은 주석과 일치한 후보입니다. 일치한 후보가 없으면 가장 많이 겹친 상자를 표시합니다. 다른 주석에 먼저 배정된 상자는 두 번 세지 않습니다. 방향키로도 썸네일을 옮겨 다닐 수 있습니다. 복사한 링크를 열면 같은 예시와 조건으로 CPU 사전 계산 결과가 표시됩니다.

<details>
<summary>내 기기에서 추론하고 전체와 네 조각을 각각 확인하기</summary>

**이 장면 분석**을 누르면 선택한 검출기가 전체 한 장과 네 조각을 차례로 분석합니다. 실행 환경은 WebGPU + WASM 또는 WASM으로 표시됩니다. 시간은 모델 준비가 끝난 뒤부터 잽니다. 주석 대조는 공개 예시에서만 가능합니다. 900장 집계와 1초 추적 결과는 CPU로 미리 계산했습니다.

[![차량 너머 장면에서 Chrome으로 다섯 번 추론한 결과](images/tiles/live.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=frame&cam=G340&box=5)

사용 권한이 있는 파일이나 촬영에 동의한 사람의 영상만 쓰세요. 동영상을 일시 정지한 뒤 한 장을 선택합니다. 카메라는 한 장을 고르면 꺼집니다. 분석 버튼을 따로 눌러야 추론합니다. 내 파일에서는 A와 B의 번호가 해당 장면의 순위입니다. 두 후보끼리 겹치는 정도를 IoU로 보여 주며 정답 자료는 없습니다. 0.005부터 후보로 넣어 배경에도 상자가 생길 수 있습니다. 끝나면 장면을 지우세요.

이 페이지는 원본이나 파일명, 기기 ID를 전송하거나 저장하지 않습니다. 온라인 추론을 선택하면 jsDelivr에서 실행 파일을, Hugging Face에서 선택한 모델을 받습니다. 오프라인 패키지는 이 요청도 기기 안에서 처리합니다. 모델 가중치에는 코드의 Apache-2.0과 별도 조건이 적용됩니다. 아래 이용 조건을 확인하세요. 연구용이며 실제 안전 판정에 쓰지 마세요.

</details>

## 화면당 상자 수를 제한하면 결과가 어떻게 달라질까?

YOLO26s에서 SCAHI F2는 NMS가 놓친 주석 **171개를 새로 찾고, NMS가 찾은 141개를 놓쳤습니다.** 차이는 30개입니다. 주차장 한 방향(G424)을 빼면 오히려 31개 적습니다. 카메라를 한 대씩 빼고 계산한 차이는 −31개에서 +47개까지입니다. 한 시설에서 나온 탐색 결과라 기본 설정은 유지합니다.

| 카메라 | 주석 | 전체만 | 네 조각만 | NMS | F2 | F3 | F2만¹ | NMS만¹ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G340 | 879 | 212 | 379 | 389 | 372 | 370 | 23 | 40 |
| G424 | 2,326 | 969 | 1,247 | 1,192 | 1,253 | 1,236 | 140 | 79 |
| G423 | 424 | 296 | 333 | 335 | 321 | 321 | 8 | 22 |
| YOLO26s | 3,629 | 1,477 | 1,959 | 1,916 | 1,946 | 1,927 | 171 | 141 |
| YOLO11n | 3,629 | 1,068 | 1,598 | 1,572 | 1,580 | 1,550 | 168 | 160 |

¹ 마지막 두 열은 F2와 NMS만 대조한 값입니다. 모델 행은 세 화면의 합계입니다. 화면당 최대 12개, IoU 0.50 이상으로 비교했습니다. 전체만 볼 때는 1회, 네 조각은 4회, 나머지는 5회 추론합니다. YOLO26s에서 높이 64픽셀 미만인 주석 3,012개 중 F2는 1,566개, NMS는 1,524개를 찾았습니다. 키프레임 주석 357개만 보면 각각 189개와 188개입니다.

| 모델 | 상한 | NMS 출력 | F2 출력 | NMS 일치 | F2 일치 | 차이 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YOLO26s | 4 | 3,279 | 3,217 | 1,241 | 1,316 | +75 |
| YOLO26s | 12 | 8,534 | 7,696 | 1,916 | 1,946 | +30 |
| YOLO26s | 24 | 13,229 | 11,682 | 2,100 | 2,056 | −44 |
| YOLO11n | 4 | 3,416 | 3,334 | 1,019 | 1,071 | +52 |
| YOLO11n | 12 | 9,465 | 8,783 | 1,572 | 1,580 | +8 |
| YOLO11n | 24 | 15,624 | 13,798 | 1,816 | 1,748 | −68 |

상한이 같아도 실제로 내놓는 상자 수는 다릅니다. 최대 24개로 늘리면 두 모델 모두 NMS가 더 많이 찾습니다. 12개를 유지해도 IoU 기준을 0.30으로 낮추면 YOLO26s에서 F2가 24개 적습니다. 주석이 불완전하므로 출력이 적다는 사실만으로 오경보가 줄었다고 할 수 없습니다.

<details>
<summary>30초씩 나눠 보면 어느 구간에서 차이가 날까?</summary>

| YOLO26s | 0 s | 30 s | 60 s | 90 s | 120 s | 150 s | 180 s | 210 s | 240 s | 270 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| G340 | -1 | 2 | -2 | 0 | 0 | -1 | -2 | -5 | -9 | 1 |
| G424 | 0 | 12 | 11 | 14 | 8 | 2 | 3 | 4 | 1 | 6 |
| G423 | 0 | -1 | 0 | -5 | 0 | -8 | 2 | -4 | 1 | 1 |

열 제목은 시작 시각입니다. 각 칸은 상한 12개, IoU 0.50에서 F2가 찾은 수에서 NMS가 찾은 수를 뺀 값입니다. 같은 사람이 여러 구간에 나옵니다.

</details>

[![화면당 상자 수를 바꾸면 F2와 NMS의 우위가 바뀌는 집계 화면](images/tiles/study.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=study)

## 원본 세 장에서 어떤 상자가 남았을까?

실험을 마친 뒤 차이가 잘 보이는 장면을 **카메라마다 한 장씩** 골랐습니다. 평균 성능을 대표하는 표본은 아닙니다. G424의 주황색 고깔 옆, 높이 52픽셀인 주석 상자는 NMS와 F2 중 F2에서만 연결됐습니다. G340 주차장과 G423 통로에서 고른 주석은 NMS에서만 연결됐습니다. 화면 속 번호는 해당 장면에만 쓰입니다.

같은 후보를 넣어 CPU 연구 코드와 웹 코드를 대조했습니다. 모델과 시점 1,800가지 조합, 다섯 방식의 출력 120,919개를 비교했습니다. 모서리 좌표에는 0.000001픽셀, 점수에는 0.000000001의 오차를 허용했습니다. 출력 상한과 IoU를 바꾼 아홉 조건에서 주석 연결이 모두 일치했습니다.

그다음 PNG 세 장을 브라우저에서 읽어 두 모델을 각각 두 번 실행했습니다. Chrome의 WASM, WebGPU와 WASM을 함께 허용한 Chrome, WebKit의 WASM 모두 입력 텐서 15개의 해시가 CPU와 같았습니다. Apple M4 Pro 한 대에서 총 180회 추론했습니다. CPU 결과와 같은 순위의 상자를 비교하니 좌표 차이는 0.001픽셀 미만이었고, 주석에 대응한 상자와 그 순위는 같았습니다. 점수 차이는 최대 약 0.00674였습니다. WebGPU를 켜도 일부 연산은 CPU에서 실행될 수 있습니다.

**점수가 1을 넘는 이유**　G424의 113초 장면에서 F3의 첫 상자 점수는 128.86이었습니다. 해당 크기 구간에서는 가중치가 0이지만 이웃 후보들이 0.00012886만큼 기여했습니다. 0으로 나누지 않으려고 더한 0.000001이 그대로 분모가 되면서 값이 커졌습니다. 이 숫자는 순서를 정하는 데만 쓰며 확률로 읽을 수 없습니다. [점수를 바로잡으면 사람을 더 찾을 수 있을까?](support.ko.md) · [8개 카메라 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=audit)

[정지 화면 출처](../media/SOURCES.ko.md#tiles-credits) · [비교 기록](../outputs/tiles-parity.json) · [점수 검증 계획](../research/support-plan.json) · [JS](../tiles-fusion.js) · [NOTICE](../research/scahi-NOTICE.txt)

[![점수 계산식만 바꾸자 1위가 27위가 된 사례](images/tiles/score.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=score&condition=aligned)

## 1초 뒤에도 같은 주석으로 이어졌을까?

625개 구간에 걸친 주석 3,132쌍을 비교했습니다. 초당 1회 처리할 때 움직임만 쓰는 ARC-SORT가 OC-SORT보다 같은 주석으로 97쌍 더 연결했지만, 다른 주석으로 연결한 수도 6쌍에서 23쌍으로 늘었습니다. 2,285쌍에서는 시작이나 끝 중 한 곳 이상에서 기준을 통과한 검출이 없었습니다. 서로 다른 주석도 같은 사람을 가리킬 수 있습니다. 미확인은 연결한 상자에 대응하는 주석을 찾지 못한 경우입니다.

| 입력 | 추적기 | 같은 주석 | 미확인 | 다른 주석 | 끊김 | 시작 보류 | 검출 누락 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 3 Hz | OC-SORT | 778 | 10 | 5 | 20 | 34 | 2,285 |
| 3 Hz | ARC-SORT | 809 | 13 | 4 | 21 | 0 | 2,285 |
| 1 Hz | OC-SORT | 593 | 8 | 6 | 48 | 192 | 2,285 |
| 1 Hz | ARC-SORT | 690 | 27 | 23 | 107 | 0 | 2,285 |
| 1 Hz + 빈 갱신 | OC-SORT | 596 | 6 | 7 | 46 | 192 | 2,285 |
| 1 Hz + 빈 갱신 | ARC-SORT | 702 | 26 | 26 | 93 | 0 | 2,285 |
| 3 Hz 중간 누락 | OC-SORT | 764 | 7 | 8 | 34 | 34 | 2,285 |
| 3 Hz 중간 누락 | ARC-SORT | 778 | 13 | 8 | 48 | 0 | 2,285 |

두 추적기에 전체와 네 조각을 함께 처리한 YOLO26s NMS 상자 중 점수가 0.15 이상인 최대 24개를 똑같이 넣었습니다. 양 끝의 대응은 점수 0.35 이상, IoU 0.50 이상으로 정했습니다. 매 구간 상태를 초기화하고 직전 1초의 움직임을 먼저 보여 줍니다. 빈 갱신은 초당 1번만 영상을 주고 나머지 두 번은 빈 입력으로 처리합니다. 중간 누락은 직전 1초를 온전히 보여 주고 두 시점 사이의 입력 두 번만 비웁니다. 인위적인 누락이며, 주석 상자가 겹쳤다고 실제 가림으로 단정할 수도 없습니다.

원본부터 두 번 실행했을 때 픽셀·후보·정렬 결과·집계의 해시가 일치했습니다. 두 모델을 합쳐 **54,000회 추론**했습니다. Apple M4 Pro 한 대에서 YOLO26s의 전체 화면 처리 시간은 회차별 평균 34.1 ms와 34.7 ms였습니다. 조각당 33.6 ms와 34.4 ms가 추가됩니다. 다섯 화면의 후보 처리에는 NMS가 평균 0.20 ms와 0.21 ms, F2가 입력 구성 이후 3.10 ms와 3.23 ms 걸렸습니다. NMS는 초당 3회, F2는 1회 측정했습니다. 연구용 검사도 포함한 CPU 측정이므로 브라우저의 실시간 지연은 따로 확인해야 합니다.

[조건별 집계](../outputs/tiles.json) · [검증 코드](../research/tiles_report.py) · [실행 전 공개한 기준](https://github.com/aetherion-dt/aetherion-edge-vision/blob/f8de7310b9fb7ddc35ed4b45481ab84ef108f9a1/research/tiles-plan.json)

[![초당 한 번만 관측할 때 1초 뒤에 이어진 주석 수](images/tiles/motion.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=motion&rate=sparse)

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
python research/tiles_report.py --compare
```

`scale`은 YOLO26s, `vehicle`은 YOLO11n입니다. 두 번째 실행에서는 각 카메라별로 픽셀, 후보 상자, 최종 정렬 결과의 해시와 전체 집계를 대조합니다. 시간은 별도로 기록합니다. 중간에 실패하면 원인을 확인한 뒤 아직 없는 실행만 다시 시작하세요. 원본과 개별 궤적은 공개하지 않습니다.

내려받을 파일 없이 공개 집계를 확인하려면 `python -S research/tiles_report.py`와 `python -S -m unittest test_tiles_report`를 실행하세요. 위의 전체 재현 명령은 시간 측정값을 제외하고 로컬 결과 두 번과 공개 결과를 대조합니다.

## 브라우저 직접 추론 검증

위의 CPU 실험 환경과 Node.js로 순위 계산을 비교하세요. 브라우저 추론은 Playwright와 앞에서 준비한 로컬 모델 두 개로 따로 확인합니다. 다른 터미널에서 로컬 서버를 먼저 실행하세요. 브라우저마다 새 페이지에서 공개 이미지 세 장만 읽습니다.

Chrome과 Playwright용 WebKit이 설치된 환경이 필요합니다. 아래 예시는 두 실행 환경을 한 컴퓨터에 준비하는 경우입니다. 이 검증에서는 Chrome 159와 WebKit 26.4를 사용했습니다. 기기와 런타임에 따라 수치가 달라질 수 있습니다. GPU 세션을 만들 수 없을 때 검사는 차이를 보고합니다.

```sh
python offline.py serve --profile offsets --port 8849
```

```sh
python -S research/tiles_frames.py
python -S research/tiles_parity.py
node research/check-tiles-device.cjs
python research/tiles_frames.py --replay
mkdir -p work/tiles/qa
for model in scale vehicle; do
  for camera in G340 G424 G423; do
    python research/tiles_crosscheck.py "$camera" "$model" \
      > "work/tiles/qa/port-$model-$camera.json" || exit 1
  done
done
export NODE_PATH="$PWD/work/tiles/qa/node_modules"
npm install --prefix work/tiles/qa playwright-core@1.66.0
base=http://127.0.0.1:8849/
testfile=research/check-tiles-device.cjs
node "$testfile" "$base" > work/tiles/qa/tl-browser-chrome.json
GPU=1 node "$testfile" "$base" > work/tiles/qa/tl-browser-gpu.json
npm install --prefix work/tiles/qa/wk playwright-core@1.59.1
node work/tiles/qa/wk/node_modules/playwright-core/cli.js install webkit
NODE_PATH="$PWD/work/tiles/qa/wk/node_modules" ENGINE=webkit node "$testfile" "$base" > work/tiles/qa/tl-browser-webkit.json
python research/tiles_parity.py --from-dir work/tiles/qa
```

화면 검사는 세 언어와 두 테마, 뒤로 가기, 좁은 화면, 손상된 데이터 처리, 로컬 영상과 공개 사진에서 만든 가상 카메라를 다룹니다. 실제 카메라를 열지 않습니다. 직접 추론 옵션은 오프라인 모델도 실행합니다. 캡처 스크립트는 새 폴더 `work/tiles-captures`에 저장합니다. 사용 전에 결과를 확인하세요.

```sh
python -S research/support_cases.py
node research/check-tiles.cjs
TILES_LIVE=1 node research/check-tiles.cjs "$base"
NODE_PATH="$PWD/work/tiles/qa/wk/node_modules" ENGINE=webkit TILES_LIVE=1 node research/check-tiles.cjs "$base"
node research/capture-tiles.cjs "$base"
```
