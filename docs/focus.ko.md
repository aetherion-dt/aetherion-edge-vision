# 사람은 보이는데, 안전모도 보일까요?

[English](focus.md)　·　**한국어**　·　[日本語](focus.ja.md)

[**교량 공사 9초 지점 열기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=bridge&at=9&slot=1) · [결과 차트 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko#results) · [실행 전에 공개한 계획](https://github.com/aetherion-dt/aetherion-edge-vision/blob/d7e9597b66ab66c8d2891d070f20770a97402d06/research/focus-plan.json) · [집계 원본](../outputs/focus-study.json)

별도의 검증 이미지 200장에서 YOLO26s PPE가 맞힌 미착용 정답은 179개 중 **30개에서 56개**로 늘었습니다. 33개를 새로 찾고 7개를 놓쳤으며, 확대 후에도 123개를 놓쳤습니다. 반면 현장 사진 9장에서 작게 찍힌 사람 중 찾아낸 14명은 확대 후에도 **전원 보류**했습니다. 현장 사진에는 개인별 착용 정답이 없습니다. **연구 공개판입니다. 실제 안전 판정에 사용하지 마세요.**

이전에 살펴본 자료를 다시 사용한 탐색 실험입니다. 새 확대 실험을 실행하기 전에 네 가지 입력 범위와 신호 연결 규칙, 최대 인원 수, 주 평가 항목을 공개했습니다. 이 결과로 기존 데모의 기본 설정을 바꾸지 않았습니다.

## 내 기기에서 같은 장면 실행

교량 공사 영상 6초에서는 검출된 네 영역 모두 두 방식에서 보류입니다. 9초로 옮기면 확대 화면 두 곳에 안전모 신호가 생깁니다. 번호는 그 장면의 점수순입니다. 앞뒤 장면의 같은 번호가 같은 사람을 가리키지는 않습니다. 사전 계산은 초당 한 장을 사용합니다. 도로 포장과 이동 중인 작업자 예시는 사진입니다.

[6 s](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=bridge&at=6&slot=1) → [9 s](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=bridge&at=9&slot=1) · [04](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=road&slot=4)

**도로 포장 → 사람 04 → 브라우저에서 실행**을 선택하세요. 브라우저가 모델 파일을 검증하고 같은 장면을 두 방식으로 분석합니다. 모델 입력에서 사람의 높이가 몇 픽셀인지, 신호와 시간이 어떻게 달라지는지 확인하세요. 확대하면 원본의 작은 단서를 볼 수 있지만 가려진 머리를 복원할 수는 없습니다. 아래 어두운 화면은 Chrome에서 WebGPU와 WASM으로 직접 실행한 결과이고, 모바일 화면은 사전 계산 결과입니다.

[![Chrome에서 YOLO26s PPE를 실행한 화면. 왼쪽 끝 작업자의 안전모 신호는 확대 후에만 나타납니다.](images/focus/live.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=road&slot=4)

<sub>Chrome · WebGPU + WASM · [ITB495](https://commons.wikimedia.org/wiki/File:I-69_Construction_Indiana_-_53263467569.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) · [세 자료의 원본과 이용 조건](../media/SOURCES.ko.md#focus)</sub>

<details>
<summary>모바일 화면 보기</summary>

<img src="images/focus/phone.ko.jpg" width="350" alt="Chrome에서 YOLO26s PPE를 실행한 화면. 왼쪽 끝 작업자의 안전모 신호는 확대 후에만 나타납니다.">

Chrome에서 캡처한 사전 계산 예시 · 영역 확대와 표시 추가 · [ITB495](https://commons.wikimedia.org/wiki/File:I-69_Construction_Indiana_-_53263467569.jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)

</details>

내 파일과 웹캠 영상은 메모리에서 처리하고 업로드하지 않습니다. 음성 수집, 얼굴 대조, 영구 식별은 하지 않습니다. 공개 예시만 링크로 공유할 수 있습니다. 온라인 실행 시 필요한 실행 파일과 가중치를 내려받습니다. WebGPU 처리가 실패한 경우 WASM으로 다시 계산할 수 있고 RF의 머리 분류는 WASM에서 실행합니다. 영상 디코딩과 반올림, 가속 방식에 따라 점수와 검출 순서가 달라질 수 있습니다. 재생 중 일부 프레임을 건너뛰며 화면을 벗어나면 카메라 처리를 멈춥니다.

## 어떤 정답을 더 찾았을까요?

[![검증용 이미지 200장의 사전 계산 차트. 전체 화면 30개, 사람별 확대 56개 일치.](images/focus/study.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko#results)

| 입력 범위 | 보호구 검출 횟수 | 일치 / 179 | 불일치 | 놓침 | 보류 / 491 | 중앙값 · 95백분위(ms) |
|---|---:|---:|---:|---:|---:|---:|
| 전체 화면 | 200 | 30 | 8 | 149 | 299 | 43.8 · 45.6 |
| 두 영역으로 분할 | 400 | 38 | 7 | 141 | 262 | 87.5 · 90.8 |
| 넓게 자르기 | 491 | 47 | 9 | 132 | 225 | 89.0 · 176.1 |
| 사람별 확대 | 491 | 56 | 7 | 123 | 219 | 88.9 · 176.0 |

**검증 이미지 200장, YOLO26s PPE, 미착용 정답 기준입니다.** 정밀도는 78.9%에서 88.9%로, 재현율은 16.8%에서 31.3%로 변했습니다. 이미지 26장에서 일치 수가 늘고 6장에서 줄었으며 168장은 같았습니다. 실행 횟수를 맞춘 넓은 영역과 비교해도 좁은 영역이 15개를 더 찾고 6개를 잃었습니다. 따로 집계한 안전모 착용 정답 294개에서는 142개에서 193개로 일치 수가 늘었고, 정답과 짝을 이루지 못한 검출도 12개에서 16개로 늘었습니다.

검출 횟수는 200장 전체의 합계입니다. 보류는 남긴 사람 검출 영역을, 놓침은 사람 검출에 실패한 경우까지 포함한 정답을 기준으로 셉니다. 사람 영역 491개를 남겼고 상한을 넘은 58개는 제외했습니다. 영역 수만으로 실제 인원을 알 수는 없습니다. 시간에는 전처리, 추론, 원본 좌표 복원, 신호 연결을 포함했습니다. 공통 사람 검출은 장당 중앙값 89.4ms로 별도입니다. CPU 한 스레드에서 두 번 예열한 뒤 순서를 바꿔 가며 측정했습니다. 디코딩, 채점, 초기화, 다운로드는 제외했습니다. 중앙값을 더해 전체 지연을 추정하지 마세요.

**놓친 123개는 어디에 있었을까요?** 사후 점검에서 정답의 중심점 45개가 모든 사람 영역의 상단 40% 바깥에 있었고 18개는 두 곳 이상에 걸렸습니다. 나머지 60개는 신호 없음 40개, 신호 충돌 2개, 반대 분류 13개, 같은 분류지만 짝을 이루지 못한 경우 5개였습니다. 위치와 상태를 분류한 것이므로 실패 원인을 확정할 수 없습니다. 높이 16픽셀 미만인 정답 18개 중 확대 후에도 1개만 찾았습니다. 200장에서 같은 이미지끼리 쌍을 유지해 다시 뽑은 4,000회(시드 1729)의 순증가 수는 가운데 95%가 +12~+42개였습니다. 장소와 사람에 따른 상관관계는 알 수 없습니다.

## 같은 사람을 네 가지 범위로 비교

```mermaid
flowchart TD
    A["동일 프레임"] --> B["두 영역에서 사람 검출"] --> C["점수순 최대 네 영역"]
    C --> D["전체 화면"]
    C --> E["두 영역으로 분할"]
    C --> F["넓게 자르기"]
    C --> G["사람별 확대"]
    D --> H["신호 하나만 연결하거나 보류"]
    E --> H
    F --> H
    G --> H
    H --> I["같은 정답과 대조"]
    style G fill:#d7f5ea,color:#103b36,stroke:#008576
```

1. 가로 폭의 9/16씩 겹치게 나눠 YOLO26s를 두 번 실행합니다. 중심이 각자 맡은 절반에 있는 영역 중 점수 0.35 이상 상위 4개를 남깁니다. 전체 화면과 두 영역 분할을 기준으로 삼고, 두 확대 방식에 같은 사람 영역을 사용합니다. 정답으로 확대 위치를 정하지 않습니다.

2. 가로는 사람 영역의 중앙, 세로는 위에서 34% 지점을 중심으로 정사각형을 잡습니다. 변 길이는 96픽셀, 높이의 1.25배, 너비의 1.5배 중 최댓값을 올림해 구합니다. 넓게 자를 때는 두 배로 늘립니다. 두 경우 모두 이미지의 짧은 변을 넘지 않게 하고, 바깥에 여백을 넣지 않고 안쪽으로 옮깁니다.

3. 신호 중심이 한 사람 영역의 상단 40%에만 들어와야 합니다. 사람별 확대에서는 그 영역이 확대 대상과도 같아야 합니다. 분류별 최고 점수만 남기고, 두 신호가 동시에 있거나 모두 없으면 보류합니다. 사람 검출 실패는 따로 셉니다. 안전모 신호가 없다는 이유로 미착용을 판정하지 않습니다.

4. 분류별로 점수가 높은 순서대로 IoU 0.50 이상인 정답과 한 번씩만 연결합니다. YOLO 보호구 모델의 기준은 0.35입니다. 별도로 RF-DETR Small이 머리를 찾으면(0.30 이상) IoU 0.50 초과 중복을 제거합니다. 원본에서 머리 영역을 1.30배로 잘라 DINOv2 Small과 RBF SVM으로 분류합니다(기준 0.50). 머리와 안전모는 정답 범위가 다르므로 각 모델 안에서 입력 방식끼리 비교하세요. 차트에서는 YOLO11n PPE와 RF 방식도 선택할 수 있습니다.

## 작게 찍힌 사람은 왜 여전히 어려울까요?

현장 사진 9장에서 사람 정답 30개 중 22개를 찾았습니다. 그중 화면 높이의 1/9 이하인 정답 21개에서는 14개를 찾고 7개를 놓쳤습니다. YOLO26s PPE는 전체와 확대 모두 14개 전부 보류했습니다. RF 방식은 전체에서 신호 2개, 확대 후 신호 8개(착용 3개, 미착용 후보 5개, 보류 6개)를 냈습니다. 개인별 안전모 착용 정답이 없어 이 신호의 정확도는 산출할 수 없습니다.

기존에 따로 뽑은 6장에는 작게 찍힌 사람 15명이 있습니다. 실험 뒤 AI를 활용해 화면을 한 차례 확인한 결과, 10명은 머리 크기가 대략 8~16픽셀이었습니다. 나머지는 가림 1건, 반사광 2건, 낮은 대비 2건이었습니다. 대략적인 가시성 기록이며 독립 검토자의 확인은 남아 있습니다. 사람은 15명 중 12명을 찾았습니다. YOLO26s PPE는 12명 모두 보류했고 RF 방식은 신호 7개를 냈습니다. 이 6장은 앞의 9장에 포함됩니다.

별도 축소 실험은 같은 200장의 긴 변을 480픽셀로 줄여 1920 × 1080 회색 바탕에 놓았습니다. 미착용 일치 수는 11개에서 47개, 불일치 검출은 3개에서 13개로 늘었습니다. 크기 변화만 합성한 조건이어서 실제 새 현장의 거리, 렌즈 흐림, 움직임, 가림을 대표하지 않습니다.

<a id="camera-recovery"></a>

## 새 영상이 끊기면 마지막 판정은 얼마나 남을까요?

Mac 한 대에서 모의 카메라 연결을 **36번 중단하고 모두 복구**했습니다. 지운 판정이 다시 나타난 경우는 **0건**이었습니다. 다만 연결이 유지된 채 새 프레임만 끊기면 이전 판정을 지우는 데 **3.447~3.593초**가 걸렸습니다. 실물 카메라 분리와 컴퓨터 절전은 시험하지 않았습니다.

![카메라 중단·복귀 시험](images/focus/recovery.ko.svg)

| 중단 조건 | 횟수 | 표시를 지우기까지 (ms) | 검사 기준 (ms) |
| --- | ---: | ---: | ---: |
| 트랙 종료 | 12 | 21–23 | 1000 |
| 탭 숨김 | 6 | 1–2 | 1000 |
| 트랙 비활성화 | 6 | 21–65 | 1000 |
| 페이지 정지 | 6 | 1 | 1000 |
| 새 프레임 없음 | 6 | 3447–3593 | 4500 |

트랙을 종료하거나 비활성화했을 때, 탭을 숨기거나 페이지를 정지시키는 이벤트를 보냈을 때는 65ms 안에 지웠습니다. 반면 트랙이 살아 있는 채로 새 영상만 끊기면 재생 시계는 계속 갈 수 있습니다. 그래서 이 화면은 새 프레임이 들어오는지를 확인하고 약 3.5초를 기다립니다. **그 사이에는 마지막 판정이 화면에 남을 수 있습니다.** 실제 경보나 안전 판정에 사용하지 마세요.

도로 포장 사진 한 장을 반복해 900 × 540, 요청 속도 10 FPS의 모의 영상 트랙으로 보냈습니다. 사람과 보호구를 찾는 YOLO26s 모델은 브라우저에서 실제로 실행했습니다. Apple M4 Pro 한 대(macOS 27.2.1)에서 Chrome 159.0.8154.60의 WebGPU와 WASM, Playwright WebKit 26.4의 WASM을 동시에 실행했습니다. 첫 결과부터 30분씩 두 번 측정했습니다. 이 결과로 처리 속도의 우열, 현장 연속 가동 시간, 다른 기기의 성능을 판단할 수 없습니다.

내용을 지우고 1.7초간 확인한 뒤, 시험 스크립트가 카메라 연결과 분석 시작 버튼을 다시 눌렀습니다. 재연결 요청부터 새 판정까지 887~4,783ms가 걸렸습니다. 앞선 삭제와 대기 시간은 제외했습니다. 카메라가 자동으로 다시 켜진 것은 아닙니다. 화면 표시, 추론 시간 표시와 트랙 상태를 확인한 시험으로, 시스템 메모리의 완전한 삭제를 입증하지 않습니다.

[사전 계획](../research/focus-camera-plan.json) · [실행 기록](../research/focus-camera-runs.json) · [결과](../outputs/focus-camera.json) · [검증 코드](../research/verify_focus_camera.py)

## 직접 재현하기

웹 데모는 설치 없이 열립니다. **로컬**에서 재현하려면 저장소 최상위 폴더에서 시작합니다. 다운로드 전에 아래 모델 및 자료의 이용 조건을 확인하세요. 다음은 POSIX 셸 기준입니다. 로컬 서버는 이 기기에서만 접속할 수 있습니다.

새 영상이 오지 않아도 재생 시계는 움직일 수 있습니다. 이 화면은 프레임 도착 알림이나 디코딩된 프레임 수를 확인합니다. 3.5초 동안 새 프레임이 없으면 다음 점검 때(기본 간격 125ms) 입력을 중단하고 화면을 지웁니다. 트랙 종료, 탭 숨김, 브라우저의 정지 이벤트가 발생해도 결과를 지웁니다. 다시 보려면 직접 연결하세요. 테스트에서는 연결을 유지한 채 새 프레임만 끊고 판정이 지워진 상태로 남는지 확인합니다.

```sh
python3 offline.py prepare --profile focus
python3 offline.py check --profile focus
python3 offline.py serve --profile focus --port 8787
```

`http://127.0.0.1:8787/focus.html?lang=ko&sample=bridge&at=9&slot=1`

서버를 켜 둔 채 다른 터미널에서 Chrome 검사도 실행할 수 있습니다. Node, Playwright Core와 설치된 Google Chrome이 필요합니다. 출처를 밝힌 로컬 예시와 가상 카메라만 사용합니다. 페이지의 외부 요청을 차단하고 재생, 실제 모델 실행, 잘못된 파일, 실행 취소, 카메라 중단과 탭 숨김을 검사합니다. 실제 USB 분리와 기기 절전·복귀는 별도로 확인해야 합니다.

```sh
npm install --prefix work/focus-tests --ignore-scripts --no-save playwright-core@1.66.0
NODE_PATH="$PWD/work/focus-tests/node_modules" node research/focus_browser.cjs
```

[카메라 검사 계획](../research/focus-camera-plan.json)은 30분에 여섯 번 입력을 중단하고 브라우저와 실행 방식별로 두 번씩 시험합니다. [실행 스크립트](../research/measure-focus-camera.cjs)는 공개 도로 포장 사진을 가상 카메라로 보냅니다. 위 서버를 켠 상태에서 `NODE_PATH="$PWD/work/focus-tests/node_modules" node research/measure-focus-camera.cjs chrome-gpu pulse-check --short`로 짧게 점검하세요. 30분간 실행하려면 `--short`를 빼고 새 폴더 이름을 지정합니다. `chrome-cpu`와 `webkit-cpu`도 선택할 수 있습니다. WebKit은 Playwright 버전에 맞는 브라우저 빌드가 필요합니다. 이전 판정이 다시 나타나는지와 복구 여부만 확인합니다.

카메라나 인터넷 없이 공개 기록을 검증할 수 있습니다. 아래 세 명령은 Python 3.10 이상만 필요합니다. 전체 Git 이력이 있다면 첫 명령에 `--git`을 붙여 측정 당시 소스와 대조하세요.

```sh
python3 research/verify_focus_camera.py
python3 research/focus_camera_chart.py
python3 -m unittest test_focus_camera
```

새로 측정하려면 [실험 당시 버전](https://github.com/aetherion-dt/aetherion-edge-vision/tree/70db019d7c5cb07c6c2ebe4aca862307670a2cd9)을 별도로 받으세요. Chrome은 Playwright Core 1.66.0, WebKit은 1.59.1과 그에 맞는 브라우저 빌드를 사용했습니다. 세 조건을 동시에 실행한 뒤 모두 끝나면 한 번 더 실행합니다. 폴더 이름은 `repeat-<mode>-1`, `repeat-<mode>-2`로 정합니다. 현재 버전의 `work/`에 이 여섯 폴더를 놓고 `python3 research/verify_focus_camera.py --collect repeat`로 묶습니다. 짧은 검사, 실행 방식이 바뀐 경우, 도중에 실패한 기록은 따로 남기고 이 여섯 번의 집계에 섞지 않습니다.

**CPU 실험**에는 위에서 준비한 모델 캐시를 사용합니다. 아래 링크의 정확한 버전을 `work/v1/ppe.zip`으로 저장하세요. 같은 주소에서 파일이 교체될 수 있으므로 해시가 다르면 실행을 중단합니다. 현장 자료 준비 명령은 지정한 사진 9장과 필요한 정답을 가져옵니다. 새로운 연구 폴더 이름을 사용하세요. 원본, 개인별 점수, 검토표와 실행 기록은 로컬에 보관하고 Git에 올리지 마세요.

[Construction-PPE · November 2026](https://github.com/ultralytics/assets/releases/download/v0.0.0/construction-ppe.zip) · SHA-256 `e5817aa9c73f33e525d76ca6bc6af4e4eac9dcea9bcfef1cfd1a71c09fbc1232`

```sh
python3.12 -m venv work/focus-env
. work/focus-env/bin/activate
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88 Pillow==13.0.0 onnxruntime==1.32.0
python -m unittest test_focus
python research/site_inputs.py --prepare construction-v2
python research/site_inputs.py --check construction-v2
python research/focus_examples.py --rf work/offline
python research/focus_trial.py --rf work/offline --out my-focus
python research/focus_report.py my-focus --verify
python research/focus_report.py my-focus > work/my-focus-summary.json
```

기록한 환경에서 같은 컴퓨터로 두 번 실행했습니다. 매번 입력 409개와 모델·입력 범위 조합 4,908건을 처리했고 시간을 제외한 결과는 서로 일치했습니다. 입력은 원본 200장, 같은 이미지의 축소본 200장, 현장 사진 9장입니다. 6장 분석은 9장 중 일부를 다시 사용했습니다. `--verify`는 기기와 시간을 제외한 집계를 비교합니다. 공개 예시 검사는 계산된 결과 전체를 대조하므로 다른 환경에서 작은 수치 차이로 실패할 수 있습니다.

가시성 점검은 선택 사항입니다. `python research/focus_review.py focus-sheet` 실행 후 `work/focus-sheet/private-review.html`을 이 기기에서 열고, 표시된 분류를 순서대로 `visibility.json`에 하나씩 기록하세요. `python research/focus_review.py focus-sheet --study my-focus`로 집계합니다. 이 기록은 어느 정도 보이는지만 나타냅니다.

## 출처와 이용 조건

- [Aetherion Edge Vision](../LICENSE) — Apache-2.0
- [세 자료의 원본과 이용 조건](../media/SOURCES.ko.md#focus) · [SHA-256](../media/focus-sources.json)
- Ultralytics team, [Construction-PPE Dataset](https://github.com/ultralytics/assets/releases/download/v0.0.0/construction-ppe.zip), November 2026 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 수집·생성 이미지가 섞인 자료의 검증용 분할만 사용했습니다. 원본 압축 파일은 배포하지 않습니다.
- Construction-PPE 집계와 데모 화면에 추가한 부분 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Volker Waurich, Julian Täsch, Georg Siedel, Franziska Wolny (2025). [Person Detection on Construction Sites v2](https://zenodo.org/records/14884208) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). 현장 자료에서 파생한 집계와 차트에도 같은 조건을 적용합니다. 이 연구 사진과 개별 좌표는 공개하지 않습니다.
- [YOLO26s](https://huggingface.co/qtpose/yolo26s-detect-onnx/tree/364a200d049804c4b0f5c9e3f995fdcfc6d2f8b5) · [YOLO11n PPE](https://huggingface.co/haroonx02/construction-ppe-yolo11n/tree/ca72a12b15efcbcac31b5f4664f7bd9771914459) · [YOLO26s PPE](https://huggingface.co/mpa-17/yolo26s-construction-ppe/tree/c96a0853f101d74fee5f253b62922b0f38cf86d0) — AGPL-3.0
- [RF-DETR Small + DINOv2 Small](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/tree/9e01a6f2b8d434df6ca9c664711eb0d07e18c076) — Apache-2.0 · [NOTICE](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/NOTICE) · [ATTRIBUTION.csv](https://huggingface.co/infra-intelligence/ppe-rfdetr-small/blob/9e01a6f2b8d434df6ca9c664711eb0d07e18c076/ATTRIBUTION.csv)
- [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/blob/v1.22.0/LICENSE) — MIT

모델 파일은 별도 다운로드합니다. 머리 검출·분류 모델의 출처 목록에는 동일조건변경허락 자료도 포함돼 있습니다. 저장소에는 학습 이미지와 가중치를 넣지 않았습니다.

[JSON](../outputs/focus-study.json) · [JSON · 사후 점검](../outputs/focus-review.json) · [JSON · 공개 예시](../outputs/focus-examples.json) · [ONNX · SHA-256](../outputs/focus-assets.json) · [현장 사진 연구](site-trial.ko.md) · [독립 평가](../research/field-intake.ko.md)
