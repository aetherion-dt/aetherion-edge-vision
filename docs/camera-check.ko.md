# 카메라 입력이 끊기면 마지막 판정은 어떻게 될까요?

[English](camera-check.md) · [한국어](camera-check.ko.md) · [日本語](camera-check.ja.md)

[**웹캠 없이 직접 점검**](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ko) · [내 영상이나 카메라로 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=ko) · [프레임 시각 실험](frame-clock.ko.md)

**영상은 합성이고, AI는 시작 버튼을 누르면 브라우저에서 실제로 실행됩니다.** 화면에 보이는 눈금과 색상표는 이 기기에서 만듭니다. 점검 화면을 여는 것만으로 카메라를 찾거나 권한을 요청하지 않습니다.

[![합성 신호를 재개한 뒤 첫 추론 결과가 들어온 한국어 화면. 아래 두 줄에서 입력과 출력의 빈 구간을 볼 수 있습니다.](images/camera-check/live.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ko)

## 직접 해 보기

1. **AI 시작**을 누릅니다. 첫 실행에는 실행 파일과 모델을 받기 위해 인터넷 연결이 필요합니다. AI 갱신 횟수가 몇 번 늘어날 때까지 기다립니다.
2. **입력 일시 중단**을 누릅니다. 첫 줄의 합성 프레임과 둘째 줄의 AI 결과가 함께 멈추는지 확인합니다. 이미 처리 중이던 응답을 버리면 ‘폐기한 지연 응답’이 늘어날 수 있습니다.
3. **입력 재개**를 누릅니다. 버튼을 누른 순간부터 재개한 입력의 첫 결과를 페이지에 쓸 때까지의 시간이 표시됩니다.
4. **연결 해제**와 **다시 연결**을 차례로 누릅니다. 이번에는 기존 영상 트랙을 종료하고 새로 만듭니다. **종료 및 삭제**를 누르면 입력과 추론이 종료되고 기록이 지워집니다.

[![입력을 중단한 밝은 테마 화면. 이전 판정은 지워지고 재개 버튼이 나타납니다.](images/camera-check/pause.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=signal&lang=ko)

## 숫자 읽는 법

| 표시 | 의미 |
|---|---|
| 생성한 프레임 | 960 × 540 시험 화면을 그린 횟수입니다. 초당 12회를 목표로 합니다. 브라우저가 재생한 프레임 번호는 조금 뒤처질 수 있습니다. |
| AI 갱신 | 추론을 끝내고 현재 입력에 반영한 횟수입니다. 탐지한 사람 수와 관계없이 셉니다. |
| 중단 중 표시된 결과 | 입력을 멈추거나 연결을 끊은 동안 새 결과로 처리된 횟수입니다. 기대값은 0입니다. |
| 폐기한 지연 응답 | 입력이 이미 바뀌었거나 일시 중단됐거나 유효 시간이 지나 표시하지 않은 응답입니다. |
| 최근 12초 | 0.25초씩 48칸입니다. 해당 구간에 한 번이라도 새 입력이나 결과가 있으면 색을 채웁니다. |
| 재개 후 첫 결과까지 | 처리 대기와 추론이 포함됩니다. 카메라 센서부터 디스플레이까지 걸리는 시간이나 사건 경보 지연은 따로 측정해야 합니다. |

세 언어의 캡처는 같은 점검을 이어 가며 다른 시점에 찍었습니다. 수치는 기기, 처리 부하, 영상 상태에 따라 달라집니다. 점검용 결과는 이벤트 목록과 현장 평가에 포함하지 않습니다.

## 내 영상을 연결할 때

[통합 관제](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?lang=ko)에서 사용할 채널의 입력과 모델을 선택합니다. **메타데이터만 보관**을 켜면 이벤트 이미지가 남지 않습니다. 카메라 접근을 허용한 뒤 **AI 시작**을 누릅니다. 사용할 권한이 있는 영상만 열고 작업이 끝나면 **종료 및 삭제**를 누르세요. 필요한 검토 결과는 종료 전에 내보내세요.

- ‘카메라 권한 없음’이 뜨면 브라우저의 사이트 권한을 확인하고 입력을 다시 선택합니다. ‘카메라 연결 끊김’이 뜨면 장치를 다시 연결한 뒤 선택합니다.
- 브라우저가 지원하면 영상 트랙에서 최신 프레임을 직접 읽습니다. 교체되거나 사용한 프레임은 해제합니다. 미리보기 영상을 사용하는 환경에서 입력이 멈추면 해당 채널을 화면 안으로 스크롤하세요.
- 입력을 읽은 지 3.5초가 지난 뒤에 도착한 응답은 폐기합니다. 페이지가 정지되거나 관제를 떠나면 입력과 검토 기록을 지웁니다. 복귀 후에는 카메라와 파일을 직접 다시 선택합니다.
- 실물 카메라의 케이블 분리, 운영체제 절전과 장시간 복귀는 아직 검증하지 않았습니다. 합성 시험만으로 현장 성능이나 탐지 정확도를 판단할 수 없습니다.

## 로컬 검증

[장비 및 설치 안내](hardware.ko.md)를 따라 Python, Node.js, Chrome과 `playwright-core`를 준비합니다. 첫 터미널에서 전체 모델을 준비하고 서버를 켭니다. 두 번째 터미널에서도 프로젝트 루트에서 시작하세요.

~~~sh
python3 offline.py prepare --profile all
python3 offline.py serve --profile all --port 8787
~~~

~~~sh
node research/check-signal.cjs http://127.0.0.1:8787/
node research/check-interruptions.cjs http://127.0.0.1:8787/
node research/check-camera-live.cjs http://127.0.0.1:8787/
~~~

- [합성 입력](../research/check-signal.cjs)에서는 실제 WASM 추론과 일시 중단, 입력 교체, 키보드, 세 언어, 카메라 요청 여부를 확인합니다.
- [장애 재현](../research/check-interruptions.cjs)은 가상 카메라와 지연시킨 모의 응답을 사용합니다. 권한 대기 중 취소, 입력 일시 중단, 오래된 첫 응답과 파일 해제를 검사합니다.
- [브라우저 복귀](../research/check-camera-live.cjs)는 공개 영상 3편과 Chrome 가상 카메라 1개에 실제 모델을 실행합니다. 화면 밖 채널을 중단했다가 재개합니다. 다른 페이지로 갔다가 뒤로 돌아왔을 때 이전 페이지가 실제로 복원됐는지, 프레임과 장치가 해제됐는지 확인합니다. 이 검사는 메인 스레드에서 영상 트랙을 읽을 수 있는 Chrome이 필요합니다.

## 출처와 이용 조건

- [프로젝트 코드와 합성 패턴](../LICENSE)은 Apache-2.0입니다. 화면 캡처에는 시험용 도형을 사용했습니다. [기존 공개 영상](../media/SOURCES.ko.md)에는 각각의 이용 조건이 적용됩니다.
- [YOLO11n 모델 카드와 가중치](https://huggingface.co/webnn/yolo11n/tree/9c5acfdd74aaff2d0f47c51b878506361039a51f)는 AGPL-3.0입니다. [파일과 해시](../browser-models.json)의 `vehicle` 항목에 있는 모델을 사람 클래스에 사용합니다. [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/blob/v1.22.0/LICENSE)은 MIT입니다.
- 웹 실행 시 jsDelivr에서 실행 파일을, Hugging Face에서 가중치를 받습니다. 가중치는 ZIP에 포함하지 않습니다. 외부 접속 없이 추론하려면 로컬 모델을 미리 준비하세요.

[Canvas captureStream()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream) · [MediaStreamTrackProcessor](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrackProcessor) · [MediaStreamTrack mute](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/mute_event) · [MediaStreamTrack ended](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/ended_event) · [Page Lifecycle API](https://developer.chrome.com/docs/web-platform/page-lifecycle-api)
