# Aetherion Edge Vision · 실험 기록

[English](notebook.md) · [한국어](notebook.ko.md) · [日本語](notebook.ja.md)
[← Edge Vision 시작 안내](../README.ko.md)

> 이전 단계의 설명과 실험 자료를 보존한 문서입니다. 표본 수, 화면과 명령은 각 실험 당시의 버전을 기준으로 합니다. 현재 실행 방법과 평가 범위는 시작 안내를 먼저 읽어 주세요. 명령은 저장소 최상위 폴더에서 실행합니다.

**Aetherion Co., Ltd. · 에테리온**

브라우저에서 두 모델을 비교하고 네 개 영상의 이벤트를 검토하는 오픈소스 연구 도구입니다. 설치 없이 샘플 40개를 둘러볼 수 있으며 첫 화면의 6개 장면에서는 두 모델을 직접 실행할 수 있습니다. 연구와 실습에 사용하세요.

[**데모 시작**](https://aetherion-dt.github.io/aetherion-edge-vision/) · [영상 모음](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html) · [통합 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=tipper) · [연구 결과](https://aetherion-dt.github.io/aetherion-edge-vision/#trials) · [기기 측정](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html) · [설치](hardware.ko.md) · [라이선스](../media/SOURCES.ko.md)

## [내 영상과 웹캠으로 모델 비교](https://aetherion-dt.github.io/aetherion-edge-vision/)

실시간 비교 모델과 검출 대상(사람 또는 차량)을 고른 뒤 동영상을 선택하거나 웹캠을 시작하세요. 화면 비율을 유지한 같은 이미지가 두 모델에 전달됩니다. 탭을 숨기거나 비교를 종료하면 카메라가 해제됩니다. 음성 수집, 영상 업로드, 녹화는 없습니다. 모델과 실행 환경은 Hugging Face와 jsDelivr에서 받습니다. 큰 모델 조합은 가중치 약 48 MB를 받습니다. 실행 전 샘플에는 기존 모델의 사전 결과가 표시됩니다.

![내 영상과 웹캠으로 모델 비교](images/focus.png)

© Frank Vincentz · [Mdina · CC BY-SA 3.0](../media/SOURCES.ko.md#industrial) · [Playwright](../research/check-local.cjs)

## [4채널 관제와 검토 결과 저장](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=tipper)

AI를 시작한 뒤 **채널 상태**를 펼치세요. 채널별 최근 60회 분석에서 영상 시간 기준 처리 빈도와 캡처부터 결과 수신까지의 지연 P95를 표시합니다. 분석 사이가 1초를 넘으면 간격 횟수가 올라갑니다. 반복 재생이나 소스 변경 시 초기화됩니다.

![4채널 관제와 검토 결과 저장](images/health.png)

Ds02006 · Rameshng · Alexis Jazz · Antti Makkonen · Sounds of Changes · [CC BY-SA 3.0 / Credits](../media/SOURCES.ko.md) · [Playwright](../research/check-health.cjs)

이미지를 남기지 않으려면 메타데이터만 보관을 켜세요. 기존 이벤트 캡처도 삭제됩니다. 확인됨·오경보·판단 유보를 선택하고 채널과 결과로 필터링한 뒤 중지 전에 CSV 또는 JSON으로 저장하세요. 이미지, 파일명, 카메라 ID와 실제 시각은 제외합니다. JSON은 채널 지표를 포함합니다. 최대 40건을 보관하고 중지 시 삭제합니다.

## [세 가지 실험 결과 살펴보기](https://aetherion-dt.github.io/aetherion-edge-vision/#trials)

![세 가지 실험 결과 살펴보기](images/studies.png)

기존 두 평가 묶음을 제외한 COCO 2017 검증 세트에서 작은 사람이 있는 240장과 사람이 없는 60장을 골랐습니다. 점수 0.35 이상, IoU 0.50 이상으로 평가했습니다. 사람 박스 면적이 1,024픽셀 미만이면 소형으로 분류했습니다. 191장에서 추가 확대가 실행됐습니다. 처리 시간은 로컬 CPU 중앙값입니다. 이미지를 2,000번 짝지어 재표집한 결과, YOLO26n 대비 확대 방식의 소형 재현율 상승폭은 95% 구간에서 21.60~29.35%p였습니다. 이 표본에 한정한 결과입니다.

| 모델 | 소형 재현율 | 오탐 | CPU |
|---|---|---|---|
| YOLO26n | 25.0% | 73 | 15.0 ms |
| YOLO26s | 42.0% | 114 | 33.1 ms |
| YOLO26s + ROI | 50.5% | 151 | 62.5 ms |

GMDCSA-24 원본 160편 중 대상자 1~3의 48편으로 11개 동작 특징을 쓰는 정규화 선형 분류기를 학습했습니다. 대상자 4의 37편에서 쓰러짐 11건을 잡고 오탐 5건, 미탐 6건을 기록했습니다. CAUCAFall v5 외부 평가 100편에서는 쓰러짐 50건 중 44건을 잡았고 오탐은 8건이었습니다. 기존 기준선 결과를 확인한 뒤 설계한 탐색적 모델이며 영상 전체를 사용합니다. 새 현장에서의 검증과 실시간 경보 시점 평가는 남아 있습니다.

v4 기반 별도 관절 데이터는 라벨이 있는 19,939행입니다. 수평 자세 3회 연속 조건을 적용하면 첫 경보 재현율은 30%에서 40%로 올랐고 지연 중앙값은 원본 프레임 번호 기준 4에서 5로 늘었습니다. 쓰러지기 전 첫 경보는 오경보와 미탐으로 함께 기록합니다. 누락값은 보간하지 않았습니다. v4와 v5는 일부 겹칠 수 있습니다.

[ONNX](../research/scale_trial.py) · [GMDCSA-24](../research/full_cohort.py) · [CAUCAFall v5](../research/cauca5.json) · [CAUCAFall v4](../research/frame_trial.py) · [CC BY 4.0 / AGPL-3.0](../media/SOURCES.ko.md#trials)

```sh
python3 research/scale_trial.py
python3 research/full_cohort.py
python3 research/external_all.py --mirror
node research/temporal-trial.cjs
python3 research/trajectory.py
python3 research/frame_trial.py
```

## [내 기기 속도 측정과 오프라인 실행](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html)

장치 페이지에서 **측정 시작**을 누르세요. 온라인 측정에는 설치나 카메라가 필요 없습니다. 공개 이미지 3장을 정해진 순서로 사용해 모델별로 한 번 예열한 뒤 12회 측정합니다. 개별 측정값은 JSON으로 받을 수 있습니다. P50과 P95는 작업 스레드로 전송하는 시간을 포함한 브라우저 단일 스트림 결과입니다.

![내 기기 속도 측정과 오프라인 실행](images/device-bench.png)

오프라인으로 사용하려면 Python 3.9 이상을 설치하고 저장소 폴더에서 첫 명령을 인터넷에 연결된 상태로 실행하세요. 이후 두 명령은 오프라인에서 작동합니다. [로컬 데모](http://127.0.0.1:8787/)를 열고 종료할 때는 터미널에서 Ctrl+C를 누르세요.

```sh
python3 offline.py prepare
python3 offline.py check
python3 offline.py serve
```

기본 구성은 첫 화면 비교, 장치 측정과 차량 관제용으로 93 MB를 받습니다. 모델 파일 13개와 실행 환경을 모두 준비하려면 세 명령 각각에 `--profile all`을 붙이세요(총 419 MB). 파일은 `work/offline`에 저장하고 실행 전 SHA-256을 검증합니다. 배포 ZIP에는 캐시가 없습니다. 서버는 이 기기에서만 접속할 수 있습니다. 외부 문서와 출처 링크에는 인터넷이 필요합니다.

[ONNX Runtime Web 1.22.0](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) · [SHA-256](../research/ort-web.json) · [Playwright](../research/check-offline.cjs) · [Hardware](hardware.ko.md) · [Licenses](../media/SOURCES.ko.md)

## [브라우저에서 두 모델 동시 실행](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper)

여섯 영상 중 하나를 골라 **두 모델 동시 실행**을 누르세요. 처음에는 가중치 약 21 MB와 ONNX Runtime을 내려받습니다. 두 WASM 작업자가 같은 이미지를 처리하고 두 결과가 모두 준비되면 화면을 갱신합니다. 멈춘 뒤 재생 위치를 옮기면 해당 프레임을 다시 분석합니다. 막대는 전처리를 포함한 처리 시간입니다. 기기 속도에 따라 일부 프레임을 건너뜁니다. 종료하면 초당 5장으로 계산한 사전 결과로 돌아갑니다.

![브라우저에서 두 모델 동시 실행](images/dual.png)

Ds02006 · [Public domain](../media/SOURCES.ko.md) · [Playwright](../research/check-dual.cjs)

### [원거리 화재](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=fires) · [4 CH](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=windsor)

영상별로 1초 간격의 8개 프레임에 보이는 불꽃 전체를 한 영역으로 표시했습니다. 표에는 검출 중심이 영역에 들어온 프레임 수와 박스 크기·위치까지 일치한 프레임 수(IoU ≥ 0.50)를 구분했습니다. 창문마다 따로 잡힌 작은 박스는 전체 영역과 잘 겹치지 않을 수 있습니다. 두 영상 모두 불꽃이 계속 보여 평상시 오경보율을 평가할 수 없습니다.

| 원거리 화재 | 점수 ≥ | 중심 포함 | IoU ≥ 0.50 |
|---|---|---|---|
| [Windsor](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=windsor) | 0.10 / 0.25 | 8 / 8 | 5 / 3 |
| [Grozny](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=grozny) | 0.10 / 0.25 | 8 / 8 | 0 / 0 |

[python3 research/fire_distance.py](../research/fire_distance.py) · [CC BY 3.0](../media/SOURCES.ko.md#fire-distance)

## [같은 프레임에서 두 모델 비교하기](https://aetherion-dt.github.io/aetherion-edge-vision/)

경계를 끌고 재생 위치를 옮겨 여섯 장면을 비교하세요. 두 모델에 같은 프레임 260장을 초당 5장 간격으로 입력해 미리 계산했습니다. 숫자는 화면 전체의 검출 수이고 막대는 예열 후 CPU 처리 시간의 중앙값입니다. **브라우저에서 AI 실행**을 누르면 장면별 기본 모델을 직접 실행할 수 있습니다.

![같은 프레임에서 두 모델 비교하기](images/home-v2.png)

© Frank Vincentz · [Mdina · CC BY-SA 3.0](../media/SOURCES.ko.md#industrial) · [영상 40편](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html) · [도로 영상 4편](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=roads)

### [덤프트럭 한 대를 10개 프레임에서 확인](https://aetherion-dt.github.io/aetherion-edge-vision/?clip=tipper)

채운 칸은 트럭 검출 박스가 수동으로 표시한 영역과 일치한 경우입니다(점수 ≥ 0.25, IoU ≥ 0.50). 같은 차량을 반복 관찰했고 다른 위치의 오탐은 집계하지 않았습니다. 이 결과만으로 전체 정확도를 판단할 수 없습니다.

| 시각 (s) | 0 | 0.8 | 1.6 | 2.4 | 3.2 | 4 | 4.8 | 5.6 | 6.4 | 7.2 | Σ |
|---|---|---|---|---|---|---|---|---|---|---|---|
| YOLO11n | ■ | ■ | ■ | ■ | ■ | ■ | ■ | ■ | ■ | ■ | 10/10 |
| YOLO26n | ■ | ■ | ■ | □ | ■ | ■ | ■ | □ | ■ | □ | 7/10 |

[python3 test_home.py](../test_home.py) · [ONNX](../research/home_compare.py) · [JSON](../outputs/home-compare.json)

## [산업현장 영상과 실시간 TCN·SigLIP 비교](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=warehouse&compare=live)

**AI 시작**을 누르면 실제 산업현장 영상 3편과 실내에서 연출한 낙상 영상 1편이 재생됩니다. 내 영상이나 웹캠으로 시험하려면 해당 채널에서 **YOLO26n · Pose**를 선택하세요. 영상 모델은 처음 사용할 때 약 99MB를 내려받습니다. 결합 분석은 자세 채널에만 적용됩니다.

![산업현장 영상과 실시간 TCN·SigLIP 비교](images/visual.png)

© Huangdan2060 · Frank Vincentz · Acabashi · Alam et al. · [CC BY-SA 4.0 / Credits](../media/SOURCES.ko.md#industrial) · [3 / 40](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=industrial)

브라우저에서 추적 중인 한 사람의 영역을 잘라 다섯 가지 동작 설명과 비교합니다. 같은 프레임에서 TCN 48 점수가 0.50 이상이고, SigLIP이 다른 네 동작보다 바닥에 누운 모습을 더 높게 평가할 때만 두 방식이 모두 양성으로 표시됩니다. 미래 프레임은 사용하지 않습니다. 처리 중에는 새 입력을 건너뛰고 분석 중인 시점보다 1.5초 이상 뒤처진 결과는 버립니다. 점수는 검토용입니다. 사람 영역은 브라우저 밖으로 보내지 않습니다.

**초당 5장 사전 평가** · 전방 낙상은 영상 3.2초, 앉은 상태에서의 낙상은 2.8초에 두 방식이 함께 반응했습니다. 후방 낙상과 절반 크기로 줄인 합성 낙상은 놓쳤습니다. 물건 줍기와 앉기에서는 동시 양성이 없었습니다. 시간은 영상 내 위치이며 탐지 지연이 아닙니다. 브라우저는 처리 속도와 영상 크기 조절 방식에 따라 결과가 달라집니다.

### [몰타 공사장 확대 비교](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=ppe&clip=mdina)

| 선택한 관측 지점 | 전체 화면 | 전체 + 2영역 | 전체 + 6영역 |
|---|---:|---:|---:|
| 몰타 · 안전모 착용 | 0/3 | 2/3 | 3/3 |
| 옥상 · 맨머리 | 6/6 | 6/6 | 6/6 |

원거리 확대 비교를 켜고 2개 또는 6개 영역을 선택하세요. 프레임당 3회 또는 7회 추론합니다. 모델 실행 전에 각 영상의 1·4·7초에서 일부 머리 중심을 표시했습니다. 점수 0.35 이상인 같은 분류의 검출 상자 안에 해당 점이 있어야 성공으로 집계했습니다. 표시하지 않은 대상은 채점하지 않았습니다. 정밀도나 안전 규정 위반을 뜻하지 않으며 같은 사람도 여러 번 관측했습니다. 연기 기준 0.10에서는 창고 화재 3장 모두에 반응했고 대조 영상 6장에서는 반응하지 않았습니다. 양성 표본은 한 사건에서 나왔습니다.

[Media](../media/industrial.json) · [Labels](../research/industrial-truth.json) · [PPE / Smoke](../research/industrial-scores.json) · [TCN + SigLIP](../research/causal-results.json)

<details><summary>Python 3.12 · Node.js · Chrome · playwright-core</summary>

```sh
python research/industrial_eval.py
python research/scene_inputs.py
node research/causal.cjs
python research/causal.py
# quickstart.py + Chrome
node research/check-visual.cjs
```

</details>

## [브라우저에서 분석하는 새 영상 7편](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=new)

영상을 열고 **공개 영상으로 실행**을 누르세요. 화재 두 편은 같은 현장을 멀리서 촬영한 서로 다른 구간입니다. 건설 현장 두 편은 안전모를 착용한 작업자가 등장해 헬멧을 놓치거나 미착용으로 오인하는지 확인할 수 있습니다. 연출한 쓰러짐 세 편은 걷다가 앞으로 넘어지는 동작, 뒤로 넘어지는 동작, 침대에 앉아 있다가 넘어지는 동작입니다. 프레임별 정답이 없는 시연용 영상입니다.

[4채널 관제 열기](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=roof) · [건물 사이 불꽃](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=roof) · [지붕과 외벽](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fire&clip=facade) · [크레인 작업자](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=ppe&clip=crane) · [작업 발판](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=ppe&clip=platform) · [걷다가 앞으로](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fall&clip=forward) · [뒤로 넘어짐](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fall&clip=backward) · [앉은 자세에서 넘어짐](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=fall&clip=seated)

![브라우저에서 분석하는 새 영상 7편](images/scenes.ko.png)

**원거리 확대 비교** · 브라우저 데모에서 화재 또는 안전모를 선택하고 확대 비교를 켜세요. 영상마다 초당 5장씩 45장을 분석했습니다. 전체 화면에 좌우 확대 분석을 더하자 크레인 영상에서 안전모 착용 후보가 나온 프레임은 37개에서 44개로, 지붕 영상의 불꽃 후보는 39개에서 40개로 늘었습니다. 작업대의 안전모와 외벽의 불꽃은 각각 45개로 같았습니다. 크레인 영상의 미착용 후보도 24개에서 29개로 늘었습니다. 정답 대조 전이라 오탐이 포함될 수 있습니다.

`python research/strip_eval.py work/ab` · ONNX Runtime CPU · `ppe.onnx` / `fire.onnx` ([SHA-256](../browser-models.json)) · ≥ 0.35 · 960×540 + 2 × 540×540

© Local Black Biz · Acabashi · Alam et al. · [CC BY-SA 4.0 / Credits](../media/SOURCES.ko.md#scenes) · [SHA-256](../media/scenes.json)

## [위험 유형 4종 통합 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=mixed)

**AI 시작**을 누르면 불꽃, 연기, 안전모 미착용, 연출된 낙상을 서로 다른 채널에서 분석합니다. 상단 숫자를 누르면 해당 유형만 모아 볼 수 있습니다. 한 채널에는 모델 하나가 실행됩니다. WebGPU는 시작 전에 선택하세요. 기본값은 WASM입니다. TCN 비교를 켜면 16편과 48편으로 학습한 모델의 점수가 순서대로 표시됩니다. 두 점수는 경보에 사용하지 않습니다.

![위험 유형 4종 통합 관제](images/mixed.png)

© Local Black Biz · Acabashi · Alam et al. · [CC BY-SA 4.0 / Credits](../media/SOURCES.ko.md#mixed)

**사전 평가** · GMDCSA-24의 대상자 4가 등장하는 영상 24편에 세 방법을 적용했습니다. 확장 모델은 대상자 1~3으로 학습했습니다. 평가 장소와 대상자는 학습 데이터와 겹치지 않지만 이전 연구에서 이미 검토한 표본입니다. 영상별로 유효한 로짓 중 상위 세 값의 평균을 사용했습니다. 결합 방식은 자세 로짓이 0 이상인 시점의 앞뒤 0.4초 안에 SigLIP이 다른 동작보다 바닥에 누운 모습을 더 높게 평가해야 합니다. 이후 프레임도 참조하므로 사전 평가에만 사용했습니다.

| 방법 | 낙상 검출 | 일상 동작 오탐 | 정밀도 |
|---|---:|---:|---:|
| TCN 16 | 5/12 | 5/12 | 50.0% |
| TCN 48 | 6/12 | 5/12 | 54.5% |
| TCN 48 + SigLIP | 6/12 | 4/12 | 60.0% |

[TCN 16 / 48](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=paired&compare=tcn) · [JSON](../expanded-report.json) · [SigLIP](../research/visual24.json)

**추적 복구** · 선택 기능을 켜면 최대 0.95초 동안 화면 안의 추적 번호를 다시 연결합니다. 0.55초 이상 긴 공백에서는 이전 자세 기록을 이어 쓰지 않습니다. 초당 5장 중 연속 3장의 검출을 지운 실험에서 공사장 34구간에 51번, 복도 34구간에 56번 연결됐습니다. 주차장은 평가 조건을 만족하는 구간이 없었습니다. 구간은 서로 겹치고 여러 사람이 포함됩니다. 연결 횟수만으로 같은 사람을 정확히 찾았는지는 알 수 없습니다.

**외부 평가** · 합성 이미지 80장에서 YOLO26n Pose가 누운 사람 80명 중 79명, 서 있는 사람 6명 중 2명의 위치를 찾았습니다. 검출 점수 0.25 이상, IoU 0.5 이상을 기준으로 한 위치 평가입니다. 낙상 발생 여부를 채점한 결과는 아닙니다.

**연기** · 실험 기준 0.10에서는 같은 화재에서 뽑은 6장 중 4장에 반응했지만 조명 번짐이 심한 야간 주차장 3장에도 모두 반응했습니다. 공사장과 출입구의 다른 대조 영상 18장에서는 반응하지 않았습니다. 기준을 0.35로 높이면 화재 장면 6장을 모두 놓쳤습니다. 모든 후보에 사람의 검토가 필요합니다. 화재 경보기로 사용하지 마세요.

[YOLOv8n](https://huggingface.co/fiacecson20/cctv-ai-fire-smoke) · [Simuletic](https://huggingface.co/datasets/Simuletic/fall-detection-dataset) · [IoU](../research/synthetic80.json) · [ID](../research/recovery.json) · [CPU](../research/smoke-probe.json)

<details>
<summary>엣지 장비 설치와 실험 재현</summary>

CPU 실험에는 Python 3.12와 curl이 설치된 소형 컴퓨터를 사용할 수 있습니다. 저장소 최상위 폴더에서 실행하세요. 모델 해시를 확인한 뒤 27장을 분석해 실제 실행 장치와 지연 시간을 출력합니다. Apple M4 Pro의 CPU 스레드 2개에서 중앙값은 5.98ms, 95백분위수는 7.15ms였습니다. 연기 모델의 전처리와 추론을 포함하며 영상 디코딩은 제외했습니다.

```sh
python3.12 -m venv work/edge
work/edge/bin/python -m pip install numpy opencv-python-headless onnxruntime
work/edge/bin/python research/edge_probe.py
```

Jetson Orin Nano 개발자 키트는 NVIDIA 가이드에 따라 펌웨어 호환성을 확인하고 TensorRT가 포함된 JetPack을 설치하세요. 아래 첫 명령은 보드를 확인합니다. 두 번째 명령은 trtexec으로 생성 입력에 대한 TensorRT FP16 벤치마크를 20초간 실행합니다. 마지막 명령은 선택 사항입니다. JetPack과 호환되고 TensorRT 실행 공급자가 포함된 ONNX Runtime을 별도 환경에 설치한 경우에만 사용하세요. TensorRT에서 연산이 실행되지 않으면 측정을 실패로 처리합니다. Jetson 실물에서 측정한 결과는 아직 없습니다.

[NVIDIA JetPack 6.2.1](https://developer.nvidia.com/embedded/jetpack-sdk-621) · [ONNX Runtime TensorRT](https://onnxruntime.ai/docs/execution-providers/TensorRT-ExecutionProvider.html)

```sh
python3 research/jetson.py
python3 research/jetson.py --run
python3 research/edge_probe.py --provider Tensorrt
```

Python 3.12 · [lab-requirements.txt](../research/lab-requirements.txt) · Node.js · curl · [gap.onnx](../research/locked.py) · [SigLIP](../research/search.py)

```sh
python research/cohort.py --extend
python research/drop_eval.py --extract
python research/align_visual.py
python research/expanded.py
node research/test-expanded.cjs --compare
node research/recovery.cjs
python research/pose_external.py
```

</details>

## [실시간 자세 점수와 GPU 추론 비교](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=paired&compare=tcn)

시작 전에 **WebGPU 우선 사용**을 켜고 **낙상 샘플 원속도**를 선택하세요. 각 채널에 실행 방식이 표시됩니다. WebGPU를 사용할 수 없으면 WASM으로 재시도합니다. 시간 간격을 반영하는 합성곱 신경망(TCN)이 사람마다 초당 최대 5회 자세를 분석합니다. 관절이 가려지거나 추적 대상이 바뀌거나 분석 간격이 0.55초를 넘으면 점수 표시가 중단될 수 있습니다. 점수는 사고 확률을 뜻하지 않으며 경보로 사용하지 않습니다.

**사전 평가** · 대상자 1의 영상 16편으로 학습한 모델을 고정하고, 기존에 연구한 GMDCSA-24 대상자 2~4의 72편에서 같은 자세 입력을 초당 5장씩 비교했습니다. 1인 기준 규칙은 낙상 36건 중 11건을 검출했고 일상 동작 36건 중 2건을 오인했습니다. 실시간 방식의 TCN은 낙상 26건을 검출했지만 일상 동작 23건도 낙상으로 분류했습니다. 유효한 관측이 3번 이어진 뒤 점수가 한 번이라도 0.5 이상이면 영상 한 건으로 집계했습니다. 사전 평가는 프레임마다 신뢰도가 가장 높은 한 명을 선택하고 관측이 빠진 시점도 기록합니다. 관제 화면은 사람마다 별도 추적합니다. CAUCAFall v5는 원본 서버의 HTTP 403 응답으로 평가를 보류했습니다.

**처리 시간** · Apple M4 Pro와 Chrome 158에서 YOLO26n Pose를 실행했습니다. 방식별로 3회 예열한 뒤 동일한 20장을 비교했습니다. 워커 처리 시간의 중앙값과 95백분위수는 단일 스레드 WASM에서 174ms와 176ms, WebGPU에서 16ms와 18ms였습니다. 일부 연산에는 CPU가 쓰일 수 있습니다. 영상 디코딩, 모델 로딩, 추적, 화면 출력은 제외했습니다. 검출 기준 0.25에서 20장 모두 검출 수가 일치했습니다. 정확도나 전체 관제 속도를 측정한 수치는 아닙니다.

![실시간 자세 점수와 GPU 추론 비교](images/gap-desk.png)

© Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [TCN](../research/gap_results.json) · [WebGPU / WASM](../research/runtime-results.json) · [CAUCAFall v5](../research/external-four.json)

저장소에 포함한 [gap-head.json](../gap-head.json)은 대상자 1의 관절 좌표로 학습한 자체 시계열 모델 계수입니다. 원본 영상은 Alam 외 연구진이 제작했습니다. 외부 검출기 가중치는 별도로 내려받습니다. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

<details>
<summary>Chrome · playwright-core · Node.js · Python 3.12 · work/six/gap.onnx</summary>

```sh
# quickstart.py + Chrome
node research/bench-runtime.cjs
node research/test-gap.cjs
# research/locked.py → work/six/gap.onnx
python research/cohort.py --extend
python research/drop_eval.py --extract
python research/export_gap.py
python research/gap_check.py
node research/gap_eval.cjs
# CAUCAFall v5 · optional
python research/external_four.py /path/to/verified-avi-directory
```

</details>

## [4채널 낙상 검토](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=paired)

**AI 시작**을 누르세요. 공개 낙상 예제 4편은 자세 변화를 더 자주 관찰하도록 0.25배속으로 재생합니다. 로컬 파일과 카메라는 원속도를 유지합니다. 분석 간격이 0.55초를 넘으면 자세 기록을 끊습니다. 점선은 급격히 내려간 뒤 추적이 끊긴 마지막 위치입니다. 낙상 후보와 따로 검토하세요. 합성 영상은 같은 사람이 두 동작을 한 장면을 좌우로 붙였습니다.

![4채널 낙상 검토](images/pose-desk.png)

© Alam et al. · [GMDCSA-24 v2.0](https://zenodo.org/records/12921216) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [ONNX](../browser-models.json)

**프레임 정밀도 / 재현율(%)** · 영상 9편에서 27장을 한 차례 육안 검토했습니다. 맨머리 여부가 모호한 6장은 해당 항목에서 제외했습니다. 맨머리라고 해서 안전 규정 위반을 뜻하지 않습니다. 프레임 내 존재 여부를 채점하므로 위치가 틀려도 맞은 것으로 집계될 수 있습니다. 같은 장면이 반복되는 소규모 개발 표본이며 불꽃 두 영상은 같은 화재입니다.

| 방법 | 추론 횟수 | 불꽃 | 안전모 착용 | 맨머리 |
|---|---:|---:|---:|---:|
| 전체 화면 | 162 | 66.7 / 100.0 | 100.0 / 100.0 | 100.0 / 100.0 |
| 전체 + 양쪽 확대 | 486 | 42.9 / 100.0 | 81.8 / 100.0 | 100.0 / 100.0 |
| 전체 + 선택 확대 | 267 | 50.0 / 100.0 | 90.0 / 100.0 | 100.0 / 100.0 |
| 전체 + 위치 확인 | 162 | 83.3 / 83.3 | 100.0 / 77.8 | 100.0 / 83.3 |
| 선택 확대 + 위치 확인 | 267 | 50.0 / 83.3 | 100.0 / 77.8 | 100.0 / 83.3 |

오프라인 평가에서 검출 기준은 0.35입니다. 채점할 프레임마다 0.2초 간격으로 앞선 두 장도 분석합니다. 선택 확대는 신뢰도가 낮고 폭이 좁은 후보 쪽을 한 번 더 보거나 주기적으로 좌우를 번갈아 탐색합니다. 위치 확인은 2초 이내 직전 두 번 중 한 번에서 같은 종류의 상자가 겹쳐야 합니다(IoU ≥ 0.15). 전체 화면에서 위치 확인을 켜자 불꽃 오탐은 3건에서 1건으로 줄었지만 실제 불꽃 한 장을 놓쳤습니다. 추론 횟수와 처리 시간은 별개입니다.

**낙상 검토 · 초당 5장** · 영상별 첫 후보가 대략적인 낙상 구간에 드는지 채점했습니다. 전방과 후방 낙상은 각각 영상 3.6초와 4.6초에 검출했고 앉은 자세에서의 낙상과 절반 크기로 축소한 합성 장면은 놓쳤습니다. 물건 줍기와 앉기에서는 후보가 없었습니다. 정밀도 2/2, 재현율 2/4입니다. 합성 장면에서는 2.6초에 추적 끊김 검토 요청이 별도로 발생했습니다. 축소 실험만으로 실제 원거리 군중 성능을 판단할 수 없습니다. 201장 중 39장은 한 명 이상 자세가 불확실하거나 추적 대상이 없었습니다. 브라우저 처리 속도에 따라 결과가 달라집니다.

[scene_truth.json](../research/scene_truth.json) · [scene_results.json](../research/scene_results.json)

```sh
python research/scene_inputs.py
node research/scene_eval.cjs
node research/check-scene.cjs
```

## [실시간 통합 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html)

**AI 시작**을 누르면 공개 영상 4편을 분석합니다. 각 화면의 입력 메뉴에서 로컬 영상이나 카메라를 선택하세요. 사용 권한이 있는 카메라만 연결하고, 접근을 허용한 뒤 장치 이름을 서로 다르게 지정하세요. HTTPS 또는 localhost 환경에서 브라우저가 인식하는 장치를 사용합니다. 네트워크 스트림은 로컬 엣지 서비스를 이용하세요.

![실시간 통합 관제](images/dispatch.png)

© Acabashi · Government of Odisha · Sounds of Changes · [CC BY-SA 4.0 / Credits](../media/SOURCES.ko.md#dispatch)

하나의 작업 스레드가 채널을 순서대로 분석합니다. 채널마다 사람·차량·안전모 미착용·불꽃 중 하나를 선택하세요. 원본 영상으로 전환하면 연속 재생을 볼 수 있습니다. 분석 화면은 실제 분석한 프레임에 상자를 그리고 처리 시간과 최근 채널별 분석 빈도를 표시합니다. 모델은 별도 다운로드하며 처리 속도가 느리면 짧은 사건을 놓칠 수 있습니다.

기본 모드에서는 연속 두 번 기준을 충족하면 후보를 생성하고 두 번 연속 미달하면 다시 감지합니다. 영상 반복 시 규칙이 초기화됩니다. 불꽃과 안전모 미착용 기준은 1건입니다. 이벤트를 선택해 당시 화면을 보고 검토 완료로 표시하세요. 캡처는 탭 메모리에 최대 40건만 유지합니다. 종료 및 삭제를 누르면 카메라를 끄고 목록을 지웁니다. 영상 업로드와 영구 식별은 없습니다. 촬영과 분석이 허용된 환경에서 연구용으로만 사용하세요.

건설 영상은 같은 현장의 서로 다른 장면입니다. 주차장 영상은 야간 이륜차 주차장과 차량 차단기 대조군입니다. 표는 5 Hz로 추출한 45프레임 중 점수 0.35 이상으로 2개 이상 검출한 프레임 수입니다. 정답 인원과 실거리는 측정하지 않았습니다. 기존 검색 연구의 표본은 16편으로 유지했습니다.

| 9 s × 5 Hz | YOLO11n · Person | RF-DETR Nano + ROI · Person | YOLO11n · Vehicle |
|---|---:|---:|---:|
| [Deck](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=deck) | 0 | 45 | 0 |
| [Rig](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=rig) | 44 | 45 | 0 |
| [Puri](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=puri) | 0 | 12 | 0 |
| [Gate](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=gate) | 0 | 2 | 43 |

[SHA-256](../media/dispatch.json) · [JSON](../outputs/dispatch.json) · [Python](../research/dispatch.py) · `python3 research/dispatch.py`

## [21–30 · 동작과 검출 실험](https://aetherion-dt.github.io/aetherion-edge-vision/experiments.html)

[RF-DETR Nano · ONNX Runtime Web](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=rf&clip=works) · [A/B · 5 Hz](https://aetherion-dt.github.io/aetherion-edge-vision/range.html) · [JSON](../outputs/extension.json) · [CC BY 4.0](../media/SOURCES.ko.md)

공개 데모의 언어 메뉴에서 English, 한국어, 日本語를 선택하세요. 브라우저에 선택을 저장합니다. 메타데이터 검색은 원본 160편으로 연결됩니다. 내장 샘플 40편 중 1편은 합성입니다.

![동작과 검출 실험](images/experiments.png)

COCO 100장에서 확대를 추가하면 작은 사람 276명 중 정탐은 82건에서 132건, 오탐은 70건에서 96건으로 늘었습니다. 기존 평가 대상 3명의 새 영상에서 시계열 모델은 쓰러짐 12편 중 7편을 찾았고 일상 동작 12편 중 9편을 오탐했습니다. 영상 단위 결과입니다. 현장 경보 지연과 다른 시설에서의 성능은 미검증입니다. 추적 점수는 합성 입력으로만 측정했습니다.

### [쓰러짐 판정 근거 · TCN × SigLIP](https://aetherion-dt.github.io/aetherion-edge-vision/fusion.html)

영상을 선택한 뒤 GitHub에서 원본 한 편을 불러오면 SHA-256을 검증하고 5 Hz 그래프와 함께 재생합니다. 원본은 추가로 배포하지 않습니다. TCN은 유효한 시점의 상위 로짓 3개를 평균합니다. SigLIP은 바닥에 누운 자세를 서기·걷기, 앉기, 침대에 눕기, 몸을 숙여 줍기와 비교합니다. 영상 전체에서 가장 높은 점수 차이가 기준을 넘을 때만 TCN 경보 후보를 유지합니다. 같은 24편에서 기준 0은 판정을 바꾸지 않았고 1은 오탐을 줄였지만 미탐이 두 배로 늘었습니다. 실제 발생 시각 라벨이 없는 영상 단위 탐색 실험입니다.

![쓰러짐 판정 근거](images/fusion.png)

| SigLIP Δ | TP | FP | FN | TN |
|---|---:|---:|---:|---:|
| TCN | 9 | 6 | 3 | 6 |
| > 0 | 9 | 6 | 3 | 6 |
| > 0.5 | 7 | 4 | 5 | 8 |
| > 1 | 6 | 2 | 6 | 10 |

[JSON](../outputs/fusion.json) · [Python](../research/fusion.py) · [GMDCSA-24 v2.0 · CC BY 4.0](https://zenodo.org/records/12921216) · [SigLIP · Apache-2.0](https://huggingface.co/google/siglip-base-patch16-224/tree/7fd15f0689c79d79e38b1c2e2e2370a7bf2761ed)

```sh
# work/six/tcn.onnx + outputs/locked.json
python3 research/drop_eval.py --extract
python3 research/search.py --install
python3 research/fusion.py
```

### [쓰러짐 미탐과 오탐](https://aetherion-dt.github.io/aetherion-edge-vision/experiments.html#paired-eval)

GMDCSA-24 대상자 2~4의 각 동작 09~12번 영상입니다. 가림 없는 5 Hz 조건에서 쓰러짐과 일상 동작 각 12편을 평가했습니다. 기존 TCN은 미탐 3건과 오탐 6건, 몸통 길이를 기준으로 한 하강 규칙은 미탐 9건과 오탐 1건이었습니다. 실시간 기본 설정은 유지했습니다. 하단 20% 가림은 추론 후 관절점을 제거한 조건입니다. 이전 평가와 대상자와 방이 같습니다.

![쓰러짐 미탐과 오탐](images/paired-check.png)

[JSON](../outputs/drop-eval.json) · [Python](../research/drop_eval.py) · `python3 research/drop_eval.py --extract`

| COCO · score ≥ 0.35 · IoU ≥ 0.5 | TP | FP | FN | Recall · < 1024 px² |
|---|---:|---:|---:|---:|
| YOLO26n | 246 | 27 | 259 | 26.4% |
| D-FINE Nano | 350 | 272 | 155 | 48.6% |
| RF-DETR Nano · 384 | 275 | 70 | 230 | 29.7% |
| RF-DETR Nano + ROI | 333 | 96 | 172 | 47.8% |

Python 3로 로컬 서버를 점검하고 데모를 여세요. 브라우저 추론 시 외부 모델 가중치를 별도로 내려받습니다.

```sh
python3 research/preflight.py
python3 quickstart.py
```

[COCO](../research/range_eval.py) · [PPE CNN](../research/safety_train.py) · [TrackEval 1.3.0](../research/world.py) · [GMDCSA-24](../research/catalogue.py)

```sh
node research/world.cjs
python3 research/world.py
python3 research/catalogue.py
python3 research/safety_train.py
python3 research/range_eval.py
# GMDCSA-24 · locked.json + work/six/*.onnx
python3 research/cohort.py --extend
python3 research/locked.py --extend
```

## [13~20 · 영상 연구 워크스페이스](https://aetherion-dt.github.io/aetherion-edge-vision/)

[원거리 비교](https://aetherion-dt.github.io/aetherion-edge-vision/range.html) · [D-FINE Nano](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=dfine&clip=works) · [영상 라이브러리](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html) · [장치 확인](https://aetherion-dt.github.io/aetherion-edge-vision/devices.html)

![13~20 · 영상 연구 워크스페이스](images/overview.png)

© [Acabashi](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SOURCES](../media/SOURCES.ko.md)

Python 3로 공개 영상 데모를 엽니다. 브라우저 추론 시 외부 모델 가중치를 별도로 내려받습니다. 카메라나 네트워크 스트림은 자동으로 시작하지 않습니다.

```sh
python3 quickstart.py
```

| COCO · 100 | 작은 사람 재현율 | 정밀도 | F1 | CPU p50 |
|---|---:|---:|---:|---:|
| YOLO11n | 27.5% | 88.9% | 64.4% | 14.0 ms |
| YOLO26n | 26.4% | 90.1% | 63.2% | 15.0 ms |
| D-FINE Nano | 48.6% | 56.3% | 62.1% | 23.5 ms |
| YOLO26n + ROI | 34.8% | 88.3% | 67.8% | 29.9 ms |

**13~14**　기존 COCO val2017 평가 200장과 겹치지 않게 ID 역순으로 골랐습니다. 군집 주석을 제외하고 사람이 2명 이상이면서 1,024px² 미만인 사람 박스가 있는 80장과 사람이 없는 20장입니다. 작은 박스는 실제 물리적 거리의 대리 지표입니다. 총 505개 중 작은 박스 276개, 점수 0.35 이상, IoU 0.50 이상 일대일 매칭입니다. D-FINE은 640 정사각형 리사이즈와 최고 클래스, YOLO는 레터박스와 NMS를 사용해 점수 분포와 후처리가 다릅니다. 확대 방식은 75장에서 작은 후보가 모인 가로·세로 절반 크기의 영역을 한 번 더 분석했습니다. 이 표본에서 F1이 높아졌고 처리 시간은 약 두 배입니다.

![원거리 비교](images/range.png)

Slleong · [CC0](../media/SOURCES.ko.md)

**15~16**　수동 경로 5개에서 종점 직전 관측 두 개를 제거하면 번호 유지가 16/18쌍으로 떨어졌습니다. 선택형 속도 예측은 18/18쌍을 유지했습니다. HOTA·IDF1 평가는 아닙니다. 시간 필터 사용 시 미착용 기준점 일치는 5/11에서 4/11로 줄었습니다. 5 Hz에서 군중의 불꽃 후보 시점은 57개에서 23개로 줄었지만 작은 불꽃 영상에서도 36개에서 6개로 줄었습니다. 실제 사건 수와 다릅니다. 안전모·불꽃 실시간 기본값을 유지하고 쓰러짐은 기존 검증실 평가를 사용합니다.

**17~20**　라이브러리에서 초당 한 장씩 SigLIP으로 미리 계산한 질의 8개의 상위 장면을 엽니다. 자유 영문 질의는 로컬에서 실행합니다. 공간 화면은 영상 좌표를 기울여 보여 주며 실제 거리로 보정하지 않았습니다. 별도의 CPU 교차 시험에서 D-FINE INT8은 FP32보다 작지만 느렸습니다. 크기 4.81 대 15.43 MB, 중앙값 31.2 대 23.0 ms입니다. 테스트 브라우저가 ConvInteger를 지원하지 않아 웹은 FP32만 제공합니다. 독립 현장·장기 운전·별도 하드웨어 검증이 남은 연구 공개판입니다.

<details>
<summary>재현 방법 · Python 3.12 / uv / Node.js / curl</summary>

```sh
uv venv work/arena --python 3.12
uv pip install --python work/arena/bin/python -r research/lab-requirements.txt
work/arena/bin/python research/distant.py
work/arena/bin/python research/range_eval.py
work/arena/bin/python research/edge_precision.py
work/arena/bin/python research/signal_eval.py
node research/monitor.cjs
work/arena/bin/python research/search.py --install
work/arena/bin/python research/moments.py
work/arena/bin/python research/moments.py --query "people walking at a train station"
python3 -m unittest test_range
python3 research/package_demo.py --check
python3 research/package_demo.py
```

[COCO](../outputs/range.json) · [FP32 / INT8](../outputs/precision.json) · [SigLIP](../outputs/moments.json) · [JSON](../outputs/monitor.json)

</details>

## [6~12단계 · 연구 검증실](https://aetherion-dt.github.io/aetherion-edge-vision/lab.html)

[영상 검색](https://aetherion-dt.github.io/aetherion-edge-vision/lab.html#search) · [복구 시험](https://aetherion-dt.github.io/aetherion-edge-vision/lab.html#checks) · [ONNX](../outputs/locked.json) · [SigLIP](../outputs/retrieval.json) · [SmolVLM](../outputs/captions.json)

평가 영상 24편에서 시간 간격 TCN은 쓰러짐 12건 중 9건을 찾았고 일상 동작 12건 중 6건을 오탐했습니다. 자세 규칙은 6건을 찾았고 오탐은 없었습니다. 실시간 기본 모델은 유지했습니다. 검증실에서 대상자·샘플링 속도·관절 가림에 따라 네 방식을 비교할 수 있습니다.

![6~12단계 · 연구 검증실](images/validation.png)

<details>
<summary>측정 방법과 재현</summary>

**06 · 운영**　미확인 알림 최대 100건을 채널명·유형·기간으로 좁힙니다. 탭에서 알림음 예약 실패 시 갱신 때 재시도하고 같은 ID의 중복을 억제합니다. 관리자는 권한 범위 내 최근 변경 50건을 저장할 수 있습니다. 입력마다 정규화한 사각형 하나를 지정합니다. 서비스는 루프백에서만 실행하세요.

**07–08 · 평가**　GMDCSA-24 v2.0의 대상 1·방 1에서 각 클래스 앞 8편을 학습에 사용했습니다. 모델을 동결한 뒤 대상 2~4·방 2~3에서 각 대상과 클래스별 앞 4편을 평가했습니다. 폴더 기준 이진 라벨을 사용하고 대상·방·파일 해시의 중복을 검사했습니다. 같은 데이터셋 내부 평가이며 별도 데이터셋, 이벤트 시작 지연, 네 가지 행동 분류는 미평가입니다. 이번 평가군은 앞으로 개발 참고용으로만 사용합니다.

YOLO26n Pose를 5 Hz로 실행하고 0.25 이상인 최고 점수 인물에서 얼굴 좌표를 제외했습니다. 규칙은 자세와 골반 하강을 봅니다. 프레임 MLP, 인과 TCN, 직전 유효 관측과의 간격을 입력한 TCN은 영상 단위 라벨로 학습하고 상위 세 로짓 평균이 0 이상이면 양성입니다. 유효 표본 3개 미만은 보류하고 재현율 분모에 보류 양성도 포함합니다. 하단 20% 가림은 그 영역의 좌표 제거이며 2.5 Hz는 한 표본씩 건너뜁니다. 이 결과로 군중 추적 성능을 판단할 수 없습니다.

**09–10 · 검색과 근거**　공개 미리보기 16장과 수동 구성한 영문 질의 8개의 SigLIP 평균 Recall@5는 1.00입니다. 작은 예시 목록입니다. 입력창은 제목을 필터링하고 유사 장면은 같은 임베딩을 사용합니다. 정지 이미지당 한 번 실행한 로컬 SmolVLM 설명 16개 중 10개에서 근거가 불충분한 표현을 발견해 보류했습니다. 단일 검토 결과입니다. 전처리를 포함한 생성 시간 중앙값은 2,631ms, 관측한 프로세스 RSS 최댓값은 2,664MiB입니다. 설명은 선택 표시하며 알림에 영향을 주지 않습니다. 생성문이 달라지면 다시 검토하세요.

**11–12 · 로컬 시험**　세 모델의 CPU ONNX 출력과 학습 모델 출력을 두 입력 길이에서 대조했습니다. 같은 Mac의 임시 환경 두 곳에서 프레임 모델을 시간 간격 모델로 교체하고 복구한 뒤 손상 파일 거부를 확인했습니다. 운영 모델은 바꾸지 않았습니다. 4채널 60초 루프백 시험은 포즈 전용이며 별도 2채널 시험에서는 재연결 10회가 모두 3.113초 이내에 끝났습니다. 보고서 도구는 대기를 포함한 첫 검토까지의 시간을 계산합니다. 별도 장치, 24시간 부하, 현장 7일 운영, 실제 검토 작업 시간, 독립 검증은 남아 있습니다.

로컬 train.json의 라벨을 확인한 후 출력된 해시로 승인합니다. 공개 결과에 당시 승인 해시가 있습니다. 가중치와 로컬 표본은 work/에 보관합니다. 마지막 명령은 기존 엣지 환경에서 하나씩 실행합니다.

```sh
uv venv work/six/env --python 3.12
uv pip install --python work/six/env/bin/python -r research/lab-requirements.txt
work/six/env/bin/python research/cohort.py
work/six/env/bin/python research/locked.py
cat work/six/train.json
read -r APPROVED_SHA256
work/six/env/bin/python research/locked.py --approve "$APPROVED_SHA256"
work/six/env/bin/python research/shadow.py test
work/six/env/bin/python research/search.py --install
work/six/env/bin/python research/caption.py --install
work/six/env/bin/python research/audit_captions.py
```

```sh
python research/wall_check.py --seconds 60
python research/reconnect_check.py
python edge.py --region 1:0.3,0.25,0.7,0.85 media/fall.mp4
python research/pilot_report.py work/events.sqlite3 --days 7
```

[Alam et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC11416611/) · [CC BY 4.0](https://zenodo.org/records/12921216) · [ONNX / SigLIP / SmolVLM](../media/SOURCES.ko.md)

</details>

## [5단계 · 현장 다중 추적](https://aetherion-dt.github.io/aetherion-edge-vision/field.html)

[역 통로](https://aetherion-dt.github.io/aetherion-edge-vision/field.html?clip=hall) · [주차장 대조군](https://aetherion-dt.github.io/aetherion-edge-vision/field.html?clip=parking) · [합성 쓰러짐](https://aetherion-dt.github.io/aetherion-edge-vision/field.html?clip=paired) · [브라우저 실시간 추적](https://aetherion-dt.github.io/aetherion-edge-vision/browser.html?model=multi)

공통 메뉴에서 홈과 이전 화면으로 이동하고 테마를 바꿀 수 있습니다. 동기 재생은 사전 추론 결과입니다. 실시간 모드는 샘플·웹캠·로컬 파일에서 YOLO26n Pose와 추적을 실행합니다. 임시 번호는 가림 뒤에 바뀔 수 있으며 저장하지 않습니다. 여러 모델을 결합한 안전모 비교는 사전 재생 전용입니다.

![5단계 · 현장 다중 추적](images/field-tracks.png)

© Acabashi · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Building_construction_Moira_Close_Broadwater_Farm_Haringey_2025_19.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [SOURCES](../media/SOURCES.ko.md)

A는 YOLO11n Pose에 표시용 겹침 연결과 단일 인원 판정을 적용합니다. B는 YOLO26n Pose에 두 단계 겹침 연결과 개인별 자세 이력, 몸 크기 대비 낙하량과 박스 가로세로 비율을 적용합니다. 수동 선택한 5개 경로에서 1초 간격 18쌍 중 같은 번호를 유지한 구간은 A 14쌍, B 18쌍입니다. 영상 전체의 추적 정확도를 나타내지 않습니다.

연출한 쓰러짐은 모두 2.8초에 처음 표시했습니다. 같은 참가자의 쓰러짐과 물건 줍기를 합친 화면에서는 B만 표시했고, 앉기에서는 A만 오탐했습니다. B는 YOLO11n PPE의 전체 및 중첩 확대 영역과 YOLO26s PPE 전체 화면을 결합하고 상체 위치를 확인합니다. 짧은 변이 20px 미만인 미착용 후보는 보류해 실제 미착용도 놓칠 수 있습니다. 미착용 기준점 일치는 4/11에서 5/11, 착용은 모두 16/16입니다. 규칙 조정에 사용한 영상의 탐색 결과로 독립적인 안전성 검증이 필요합니다.

<details>
<summary>재현 방법 · Node.js + uv + curl</summary>

```sh
uv run --python 3.12 --with opencv-python --with onnxruntime==1.32.0 python research/field.py
node research/check-field.cjs
```

[ONNX SHA-256](../browser-models.json) · [JSON](../outputs/field.json) · [IoU](../track.js)

</details>

## [4단계 · 모델 비교 실험실](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html)

[원거리 보행](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=crossing) · [3×3](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=crowd&tile=1) · [차량](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=berlin) · [안전모 기준점](https://aetherion-dt.github.io/aetherion-edge-vision/compare.html?clip=site)

원거리 보행 장면에서 점수 기준을 바꾸거나 B를 9분할로 전환해 보세요. 초록색 버튼을 누르면 두 모델을 내려받고 예열 후 같은 프레임에서 한 번씩 순차 실행합니다. 아래 표는 항상 CPU 사전 평가값입니다. 후보 수로 실제 인원을 추정할 수 없습니다.

![4단계 · 모델 비교 실험실](images/duel.png)

Basile Morin · [CC BY-SA 4.0](../media/SOURCES.ko.md) · Shibuya

| 과제 | A · YOLO11n | B · YOLO26n / PPE 26s |
|---|---:|---:|
| 사람 F1 (191) | 70.06% | 68.36% |
| 차량 F1 (200) | 58.48% | 61.02% |
| 안전모 기준점 | 20/27 | 16/27 |

COCO val2017 이미지 ID 순서로 승용차·오토바이·버스·트럭이 있는 150장과 없는 50장을 뽑았습니다. 해당 군집 라벨은 제외하고 사람 평가에서는 군집 9장을 더 뺐습니다. 점수 ≥ 0.35, 같은 클래스 IoU ≥ 0.50 일대일 매칭, 640 px FP32, NMS 0.50의 마이크로 F1입니다. 차량 차이 +2.53%p의 95% 구간은 −0.25~+5.41%p입니다. 이미지 단위 층화 대응 부트스트랩 2,000회 결과로 우위를 단정하기 어렵습니다. B의 9분할은 전체 화면 대비 사람 오탐이 25건에서 425건으로 늘었습니다.

안전모는 수동 머리 기준점을 포함한 최고 점수 박스로 평가했습니다. 착용은 모두 16/16, 미착용은 4/11에서 0/11로 줄었습니다. 두 영상의 반복 관측이며 모델 크기와 학습 데이터도 다릅니다.

<details>
<summary>로컬 재현 · curl + uv</summary>

```sh
for step in compare_data model_duel tile_check paired_summary people test_duel; do
  uv run --python 3.12 --with opencv-python --with onnxruntime==1.32.0 python "research/$step.py" || break
done
```

[JSON](../outputs/model-duel.json) · [사람](../outputs/person-pairs.json) · [차량](../outputs/vehicle-pairs.json) · [SHA-256](../browser-models.json)

</details>

## [운영 센터](https://aetherion-dt.github.io/aetherion-edge-vision/operations.html)

관찰자·검토자·관리자 역할을 모의 알림으로 체험합니다. 공개 데모는 변경 사항을 메모리에만 보관하며 실제 채널 권한과 알림 기록은 로컬 서버에서 사용합니다.

![운영 센터](images/operations.png)

<details>
<summary>Local · 127.0.0.1 · SQLite</summary>

계정이 없으면 로컬 접속자는 전체 권한을 갖습니다. 먼저 관리자부터 만드세요. 각 명령은 임의 비밀번호를 한 번 표시하며 다시 실행하면 교체됩니다. 로컬 주소에서 브라우저 로그인 창을 사용합니다. 신뢰하는 컴퓨터의 루프백 HTTP Basic 인증용입니다. 서버와 work 폴더를 외부에 공개하지 마세요. 채널 권한은 입력 순번 기준이므로 입력을 교체하면 권한을 재확인하세요.

```sh
python operations.py lead admin 1234
python operations.py desk reviewer 12
python operations.py lobby viewer 1
```

관찰자는 허용 채널과 알림을 조회합니다. 검토자는 알림 확인·녹화 열람·검토 저장도 가능합니다. 관리자는 채널 이름과 15분·60분 음소거를 설정하고 최근 작업 이력 50건을 봅니다. 계정 중지는 `python operations.py desk revoke`입니다. 수신함에는 낙상·불꽃·안전모 미착용 후보 중 미확인 최신 100건을 표시합니다. 소리는 화면을 열고 켠 경우에만 작동하며 외부 발송은 없습니다.

[Local](http://127.0.0.1:8765/operations.html)

</details>

## 공개 영상 10편

[site](https://aetherion-dt.github.io/aetherion-edge-vision/#site) · [helmet](https://aetherion-dt.github.io/aetherion-edge-vision/#helmet) · [burn](https://aetherion-dt.github.io/aetherion-edge-vision/#burn) · [night](https://aetherion-dt.github.io/aetherion-edge-vision/#night) · [junction](https://aetherion-dt.github.io/aetherion-edge-vision/#junction) · [pickup](https://aetherion-dt.github.io/aetherion-edge-vision/#pickup) · [sit](https://aetherion-dt.github.io/aetherion-edge-vision/#sit) · [fall](https://aetherion-dt.github.io/aetherion-edge-vision/#fall) · [berlin](https://aetherion-dt.github.io/aetherion-edge-vision/#berlin) · [fire](https://aetherion-dt.github.io/aetherion-edge-vision/#fire)

건설 작업과 교육 영상에서 안전모 라벨을 비교하세요. 소방차와 배경 인물의 오탐, 원거리 차량의 누락도 확인할 수 있습니다. 기존 ppe.mp4는 앉기 대조군으로 사용합니다. 수치는 후보가 표시된 프레임 수이며 정확도는 별도 평가가 필요합니다.

![PPE · ONNX Runtime Web](images/field.png)

## [4채널 관제](https://aetherion-dt.github.io/aetherion-edge-vision/wall.html)

서로 다른 공개 영상 네 편을 시작점 기준으로 맞춰 사전 추론 결과와 함께 재생합니다. 후보 구간을 눌러 동시 이동하고, 채널 확대와 분석 표시 전환을 시험하세요.

![4채널 관제](images/wall.png)

[Local · 127.0.0.1](http://127.0.0.1:8765/wall.html) · [SQLite](http://127.0.0.1:8765/journal.html) · [Test](../outputs/wall-60s.json)

저장소 폴더에서 uv로 아래 명령을 실행합니다. 파일 대신 카메라 번호나 비공개 주소 입력용 @를 지정할 수 있습니다. 짧은 영상이 끝나기 전에 로컬 화면을 여세요. 미리보기와 녹화는 각각 기본 꺼짐이며 허용된 영상에서만 켜세요. 미리보기와 분석 표시에 시간차가 있을 수 있습니다.

```sh
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py --preview --record-events fall --retain-hours 24 media/berlin.mp4 media/burn.mp4 media/helmet.mp4 media/fall.mp4
```

아래 예시는 낙상 후보만 녹화합니다. zone, horizontal, fire, NO-Hardhat, car, truck, bus, motorcycle도 선택할 수 있고 객체 검출은 --models가 필요합니다. 기록에서 해당 사건을 선택하고 사건 전후 기록 열기를 눌러 재생합니다. 사건 시작 전 최대 2초와 이후 최대 3초를 최대 32장의 무음 JPEG로 저장합니다. 신호 단절·조기 종료·잦은 후보 발생 시 구간이 짧아질 수 있습니다. work/evidence에 암호화 없이 저장되며 기본 24시간(1~168시간 선택) 후 조회가 차단됩니다. 실행 중 30초마다 정리하고 서버 정지 중 만료된 파일은 재시작 후 정리합니다. 녹화를 꺼도 이전 기록은 만료 전까지 조회됩니다. 검토 메모는 별도로 보관합니다. work 폴더를 공유하지 마세요.

<details>
<summary>720p · 4 × 10 FPS · RTMPose-s · 60 s</summary>

macOS arm64에서 공개 영상을 720p로 확대해 로컬 MJPEG 4개 채널에 10 FPS씩 60초간 입력했습니다. 포즈만 실행했고 미리보기와 녹화는 껐습니다. 처리 p95는 0.5초마다 표본화한 수신 후 상태 갱신까지의 시간입니다. 카메라 전송과 화면 표시 시간은 제외했습니다. 별도의 2채널 시험에서 한 채널을 10회 끊고 3.043~3.158초 안에 10회 복구했으며 각 복구 시점에 다른 채널도 동작했습니다. 실물 카메라와 24시간 연속 시험은 미검증입니다. 아래 시험 전 서버를 종료하세요.

| CH | FPS | p95 (ms) | Dropped |
|---|---:|---:|---:|
| 01 | 9.8 | 138 | 12 |
| 02 | 9.6 | 154 | 24 |
| 03 | 9.8 | 124 | 11 |
| 04 | 9.8 | 113 | 11 |

```sh
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 research/wall_check.py --seconds 60
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 research/reconnect_check.py
```

</details>

[이벤트 검토실](https://aetherion-dt.github.io/aetherion-edge-vision/review.html) · [FPS 연구](../research/review.ko.md)

11개 조건을 검색하고 첫 후보로 이동해 검토 일지를 내보내세요. 민트는 후보, 주황은 관절 신뢰도 부족입니다. 키워드 검색과 정형 보고서를 사용하며 VLM은 실행하지 않습니다.

![이벤트 검토실](images/review.png)

![ONNX Runtime Web](images/browser.png)

**설치 없이 직접 실행**　위 Browser AI에서 차량·안전모 미착용·불꽃·쓰러짐 중 하나를 선택하고 공개 영상, 내 동영상, 웹캠 중 하나를 엽니다. 웹캠은 권한 허용 후 작동합니다. 종료 버튼은 카메라를 끄고 화면을 지웁니다. 모델을 바꿔도 입력이 종료됩니다.

HTTPS에서 jsDelivr의 ONNX Runtime Web을 불러오고 Hugging Face 가중치의 [SHA-256](../browser-models.json)을 확인합니다. 영상은 탭 안에서 처리합니다. 처리 FPS는 추론과 그리기 시간으로 추정하며 느린 기기에서는 프레임을 건너뜁니다. Chrome에서 공개 영상·로컬 MP4·가상 카메라로 확인했고 실물 웹캠은 미검증입니다.

쓰러짐은 YOLO11n Pose의 어깨·골반 변화와 과거 1.5초를 사용합니다. 박스 수치는 사람 검출 점수입니다. 다인·가림은 보류될 수 있고 앉기나 촬영 각도에 따라 오판할 수 있습니다. 낙상은 녹화본만 사용하고 긴급 경보용으로 사용하지 마세요.

[웹 데모](https://aetherion-dt.github.io/aetherion-edge-vision/) · [포즈 리플레이](https://aetherion-dt.github.io/aetherion-edge-vision/pose.html) · [파일럿 데이터](../outputs/gmdcsa24-pilot-results.jsonl)

**설치 없이 영상 열 편을 재생**하고, 타임라인의 색상 구간을 눌러 감지 순간을 확인하세요. 분석 표시를 끄면 같은 프레임의 원본과 대조할 수 있습니다. 객체 검출에서는 최소 점수를 올려 남는 후보를 비교할 수 있습니다.

![베를린 차량 감지 화면](images/road.png)

| Clip · 영상 · 動画 | Model · 실행 모델 · モデル | Positive / total · 양성 / 전체 · 陽性 / 全体 |
|---|---|---:|
| site · NO-Hardhat | YOLO11n | 36 / 105 |
| helmet · Hardhat | YOLO11n | 159 / 159 |
| burn | Fire ONNX | 132 / 160 |
| night | COCO | 160 / 160 |
| junction | COCO | 1 / 160 |
| pickup | RTMPose-s | 0 / 143 |
| sit | RTMPose-s | 0 / 126 |
| [불꽃](https://aetherion-dt.github.io/aetherion-edge-vision/#fire) | fire_detection ONNX | 140 / 160 |
| [차량](https://aetherion-dt.github.io/aetherion-edge-vision/#berlin) | YOLO11n COCO | 152 / 160 |
| [쓰러짐](https://aetherion-dt.github.io/aetherion-edge-vision/#fall) | RTMPose-s + 과거 1.5초 규칙 | 12 / 117 |

영상당 20 FPS로 추론했습니다. 표는 기본 점수 0.35에서 후보가 한 개 이상 표시된 프레임 수입니다. 정확도와 재현율은 측정하지 않았습니다. 웹은 저장된 박스와 포즈를 재생하며 쓰러짐 규칙은 브라우저에서 실행합니다. [영상 저작자, 라이선스와 재현 명령](../media/SOURCES.ko.md)

![통제된 불꽃의 검출 예시](images/flame.png)

**관측 한계**　안전모 예제는 건설 현장과 교육 영상을 비교합니다. 안전모 의무 구역 판단은 포함하지 않습니다. 불꽃은 근거리 및 소방 훈련 영상으로 확인합니다. 기존 네 파일에 모든 모델을 적용하면 도로와 실내에서도 불꽃 오탐이 발생했습니다. 실험용 결과를 단독 경보로 사용하지 마세요.

## 합성 물류 시뮬레이션

[물류센터 열기](https://aetherion-dt.github.io/aetherion-edge-vision/simulation.html)에서 이벤트를 찾아 해당 시점으로 이동하고 라벨을 검토한 뒤 JSON으로 내보낼 수 있습니다.

![합성 물류센터와 이벤트 검토 화면](images/console.jpg)

**데모 따라 하기**　이벤트 목록에서 00:15를 누르면 통로의 쓰러짐 장면이 멈춥니다. 전체 뷰와 구역별 뷰를 오가며 라벨을 수정하고 확정하세요. 검수 내용은 탭의 메모리에 유지됩니다. 장면과 알림은 합성이며 히트맵은 24초간의 작업자 위치를 0.1초마다 누적합니다.

## 로컬 이벤트 기록

아래 Python 서버를 실행하고 [이벤트 기록](http://127.0.0.1:8765/journal.html)을 여세요. 채널·판정 시각·유형·검토 상태·메모로 검색하고 검토 결과와 수정 이력을 확인합니다. JSON은 메모를 포함한 현재 페이지 최대 50건을 내보냅니다. GitHub Pages에서는 공개 샘플 검토만 제공합니다.

![SQLite](images/journal.png)

`work/events.sqlite3` · `GET /api/events` · `POST /api/review`

로컬 DB는 이벤트 정보와 메모의 모든 버전을 직접 삭제할 때까지 보관합니다. 원본 프레임·관절·스트림 URL은 DB에 기록하지 않습니다. 민감한 메모는 입력하지 마세요. 삭제하려면 서버 종료 후 DB와 관련 WAL/SHM 파일을 제거합니다. 동일 파일 해시·채널·유형·시작 프레임·모델·규칙의 재실행은 중복 저장하지 않습니다. 실시간 세션은 각각 구분합니다.

## 실제 카메라 연결

[구매·설치·활용 가이드](hardware.ko.md)에서 노트북, USB 카메라, IP 카메라와 연구용 보드의 차이를 확인하세요.

```sh
git clone https://github.com/aetherion-dt/aetherion-edge-vision.git
cd aetherion-edge-vision
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py 0
```

로컬 [장치 화면](http://127.0.0.1:8765/)에서 채널별 스켈레톤과 처리 FPS를 확인합니다. 기본 모드는 포즈 추정과 단일 인물의 쓰러짐 후보를 지원합니다. 세 객체 검출기를 함께 켜려면 아래 명령을 사용하세요. 기존 서버는 Ctrl+C로 종료하고, 파일 대신 0을 지정하면 USB 카메라가 연결됩니다.

```sh
uv run --python 3.12 research/models.py
uv run --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py --models work/models media/fire.mp4
```

`GET /api/state`는 최근 200개 이벤트 및 현재 박스와 좌표를 제공합니다. 로컬 다중 모델 모드는 채널별로 모든 모델을 실행해 처리 속도가 낮아질 수 있습니다. 로컬 낙상 규칙은 가변 처리 간격을 고려해 0.36초 관찰창을 사용합니다.

## Pose Replay

로컬 영상에서 추출한 2D 관절 좌표를 재생하고, 현재 프레임 규칙과 과거 1.5초를 사용하는 규칙을 비교합니다. 기본 장면은 합성입니다.

![Chrome에서 실행한 웹 데모. 합성 스켈레톤, 순간 판정과 시계열 판정, 동기화 타임라인](images/web-demo.jpg)

*Chrome에서 실행한 합성 포즈 화면입니다.*

## v0.3 실제 영상 파일럿





GMDCSA-24 v2.0의 한 대상자에서 낙상, 앉기, 물건 줍기 후 앉기 클립을 하나씩 비교했습니다. 가림이 없는 23 FPS 조건에서 순간 규칙은 두 일상동작 클립에서 총 16개 샘플을 낙상으로 표시했고, 시계열 규칙은 0개였습니다. 반면 영상 하단 20%를 가린 뒤 포즈를 다시 추출하자 시계열 규칙은 낙상 클립에서도 낙상을 표시하지 못했습니다.

![23 FPS 파일럿의 낙상 표시 샘플 수. 낙상 클립에서 순간과 시계열은 가림 없음 79 대 11, RGB 가림 8 대 0](images/pilot-results.svg)

막대는 낙상으로 판정된 샘플 수입니다. 각 클립의 분모는 낙상 135, 앉기 146, 줍기 후 앉기 165입니다. 시계열 규칙의 첫 낙상 표시는 순간 규칙보다 약 0.39초 늦었으며, 정답 시작 시각은 이 비교에 사용하지 않았습니다. 이 파일럿의 범위는 탐색용 3개 클립이며 외부 검증, 학습형 모델 점수, 현장 성능은 별도 평가가 필요합니다. CAUCAFall v5 영상 다운로드는 원본 서버의 HTTP 403으로 진행하지 못했습니다.

[파일럿 보고서와 원본 해시](../outputs/GMDCSA24-PILOT.ko.md) · [18개 조건별 집계](../outputs/gmdcsa24-pilot-results.jsonl)

## 파이프라인

```mermaid
flowchart TD
    V["로컬 영상"] --> E["RTMPose-s · YOLOX-tiny · ONNX Runtime"]
    V --> R["RGB 가림 조건"]
    R --> E
    E --> P["COCO-17 시간 순서 좌표"]
    P --> S["FPS 샘플링 · 선택적 관절 가림"]
    S --> F["순간 프레임 규칙"]
    S --> T["인과적 1.5초 시계열 규칙"]
    F --> B["웹 스켈레톤 · 동기화 타임라인 · 파일럿 집계"]
    T --> B
    P --> L["별도 학습 비교 · 프레임 MLP / Pose-TCN"]
```

포즈 추출은 로컬 Python에서 실행하고, 브라우저는 관절 좌표로 두 규칙을 계산합니다. 학습 비교는 별도 경로입니다.

## 웹 데모 실행

```sh
python3 quickstart.py --port 4173
```

[로컬 데모](http://127.0.0.1:4173/)에서 시나리오, FPS 상한, 하단 관절 가림을 변경하고 두 타임라인을 탐색합니다.

## 로컬 포즈 추출

```sh
uv venv --python 3.12 work/pose-env
uv pip install --python work/pose-env/bin/python rtmlib==0.0.16 onnxruntime==1.32.0
work/pose-env/bin/python research/extract_pose.py /path/to/clip.mp4 work/clip-pose.json
```

첫 실행에서 rtmlib이 OpenMMLab 체크포인트를 내려받습니다. 영상은 로컬 OpenCV에서 읽습니다. 브라우저에서는 원본 영상을 먼저 고르고 같은 클립에서 생성한 포즈 JSON을 선택합니다. 포즈 JSON만 열 수도 있습니다. 현재 동기화는 고정 FPS를 전제로 하므로 가변 FPS 입력은 사전에 고정 FPS로 변환합니다. 단일 인물 경로이며 검출 인원이 0명 또는 2명 이상인 프레임은 보류로 남깁니다.

## 학습 기준선 실행





```sh
uv pip install --python work/pose-env/bin/python torch==2.15.0
work/pose-env/bin/python research/compare.py work/manifest.json --epochs 15 --export-dir work/run-01
```

매니페스트는 JSON 배열이며 각 행은 예시와 같습니다. 대상자 키는 데이터셋 네임스페이스를 포함합니다. 이벤트 구간은 초 단위이며 라벨은 `fall`, `sit`, `kneel`, `pick`입니다. 구간 밖은 `other`로 학습하므로 미주석 구간을 그대로 넣지 않습니다.

```json
{"subject":"caucafall:s01","split":"train","pose":"clip-pose.json","events":[[1.3,2.8,"fall"]]}
```

`train`, `test`, `external` 간 대상자 중복을 검사합니다. 스크립트는 프레임 MLP와 인과적 Pose-TCN 각각에 대해 클래스별 이벤트 정밀도·재현율, 탐지 지연과 보류율을 JSONL로 출력합니다. 아래 실험 문서에 평가기 적용 범위와 후속 비교 조건을 기록했습니다.

- [연구 실험과 실행 검증](../research/experiment-v02.ko.md)
- [데이터 매니페스트](../research/data-manifest.ko.md)
- [검증 프로토콜](../research/validation-protocol.ko.md)

학습 결과는 새 폴더에 torch.export 모델 두 개(.pt2)로 저장하며, 다시 로드해 PyTorch 원본과 출력 일치를 검사합니다. 입력 형식은 10 Hz에서 [1, 51, 시간]이며 [전처리 코드](../research/compare.py)의 inputs 함수를 사용합니다. 실시간 서비스는 관절 기하 규칙을 실행합니다. 학습 모델을 기기에 자동 반영하는 기능은 개발 범위에 남아 있습니다.

## 데이터와 출처





프로젝트 코드는 [Apache-2.0](../LICENSE)으로 제공합니다.

- [CAUCAFall v5](https://data.mendeley.com/datasets/7w7fccy7ky/5)와 [GMDCSA-24 v2.0 보존 레코드](https://zenodo.org/records/12921216)는 CC BY 4.0입니다. 공개 데모의 클립 및 파생 자료에는 [원본별 이용 조건](../media/SOURCES.ko.md)이 적용됩니다.
- 포즈 추출은 [rtmlib](https://github.com/Tau-J/rtmlib)의 Apache-2.0 소스와 OpenMMLab 체크포인트를 사용합니다. 외부 모델 가중치는 저장소에 포함하지 않습니다.

## 문서

- [구매부터 첫 관측까지](hardware.ko.md)
- [영상과 모델 출처](../media/SOURCES.ko.md)
- [실제 클립 파일럿](../outputs/GMDCSA24-PILOT.ko.md)
- [데이터 매니페스트](../research/data-manifest.ko.md)
- [포즈 실험 기록](../research/experiment-v02.ko.md)
- [관제 흐름](../research/product-flow-notes.ko.md)
- [검증 프로토콜](../research/validation-protocol.ko.md)
