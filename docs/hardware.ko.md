# 구매부터 첫 관측까지

[English](hardware.md) · [한국어](hardware.ko.md) · [日本語](hardware.ja.md)

장비를 사기 전에 [브라우저에서 합성 영상으로 입력을 중단하고 재개](https://vision.atrn.ai/dispatch.html?clip=signal&lang=ko)해 보세요. 카메라 없이 모델 다운로드와 복구 동작을 확인할 수 있습니다. [실물 연결과 점검 방법](camera-check.ko.md)

## [내 기기와 비교하기](https://vision.atrn.ai/watch.html?lang=ko#results)

장치 페이지에서 측정 후 JSON을 저장하세요. 현장 영상 분석에서 내 기기와 비교를 펼치고 내 JSON 열기를 누르면 브라우저가 12개 측정값으로 두 백분위수를 다시 계산해 검증합니다. P50은 중간 수준을, 이 작은 표본의 P95는 가장 느린 응답을 보여줍니다. 파일은 외부로 전송하지 않습니다.

| Apple M4 Pro · WASM | YOLO26n P50 / P95 | YOLO26s P50 / P95 |
|---|---:|---:|
| Chrome 159 | 133.5 / 143.1 ms | 441.5 / 445.5 ms |
| WebKit 26.4 | 139 / 142 ms | 450 / 461 ms |

Apple M4 Pro 한 대에서 두 브라우저를 화면 없이 순서대로 실행했습니다. 공개 사진 세 장과 WASM을 사용했고 모델마다 한 번 예열했습니다. 이미지 전달을 포함한 시간의 6번째와 12번째 값을 표시합니다. 검출 일치 수 차트와는 입력과 모델 구성이 다릅니다. 구매 전에는 연속 부하도 별도로 확인하세요.

[![내 기기와 비교하기](images/watch-bench.ko.jpg)](https://vision.atrn.ai/watch.html?lang=ko#results)

[2026-12-19 · JSON](../outputs/watch-device.json) · [WASM ↗](https://vision.atrn.ai/devices.html?lang=ko)

## [내 기기 속도 측정과 오프라인 실행](https://vision.atrn.ai/devices.html)

장치 페이지에서 **측정 시작**을 누르세요. 온라인 측정에는 설치나 카메라가 필요 없습니다. 공개 이미지 3장을 정해진 순서로 사용해 모델별로 한 번 예열한 뒤 12회 측정합니다. 개별 측정값은 JSON으로 받을 수 있습니다. P50과 P95는 작업 스레드로 전송하는 시간을 포함한 브라우저 단일 스트림 결과입니다.

![내 기기 속도 측정과 오프라인 실행](images/device-bench.png)

오프라인으로 사용하려면 Python 3.9 이상을 설치하고 저장소 폴더에서 첫 명령을 인터넷에 연결된 상태로 실행하세요. 이후 두 명령은 오프라인에서 작동합니다. [로컬 데모](http://127.0.0.1:8787/)를 열고 종료할 때는 터미널에서 Ctrl+C를 누르세요.

```sh
python3 offline.py prepare
python3 offline.py check
python3 offline.py serve
```

기본 구성은 첫 화면 비교, 장치 측정과 차량 관제용으로 93 MB를 받습니다. 모델 파일 13개와 실행 환경을 모두 준비하려면 세 명령 각각에 `--profile all`을 붙이세요(총 419 MB). 파일은 `work/offline`에 저장하고 실행 전 SHA-256을 검증합니다. 배포 ZIP에는 캐시가 없습니다. 서버는 이 기기에서만 접속할 수 있습니다. 외부 문서와 출처 링크에는 인터넷이 필요합니다.

[ONNX Runtime Web 1.22.0](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0) · [SHA-256](../research/ort-web.json) · [Playwright](../research/check-offline.cjs) · [Licenses](../media/SOURCES.ko.md)

[브라우저 체험](https://vision.atrn.ai/browser.html)은 별도 장비 없이 실행됩니다. 직접 움직임을 측정하려면 먼저 노트북 내장 카메라를 사용하세요. 설치와 테스트는 컴퓨터 한 대에서 끝납니다.

| 사용자 | 구매 후보 | 선택 기준 |
|---|---|---|
| 일반 사용자 | 기존 노트북과 내장 카메라 | 영상 파일이나 웹캠 한 대로 시작. 저장 공간과 카메라 권한 확인 |
| 학생 | [Logitech C270](https://www.logitech.com/en-us/shop/p/c270-hd-webcam) + 책상용 거치대 | 720p 30 FPS 입력. USB-A 포트나 변환 어댑터 확인. 입력 FPS와 모델 처리량은 다릅니다 |
| 실습실 | [TP-Link Tapo RTSP 지원 기종](https://www.tp-link.com/kr/support/faq/4465/) + 기존 공유기 | 구매 전에 정확한 모델과 펌웨어의 RTSP 지원을 확인. 유선 전원형부터 비교하세요 |
| 임베디드 수업 | [Raspberry Pi 5 8GB](https://www.raspberrypi.com/products/raspberry-pi-5/) + 27 W 전원 + 쿨러 + microSD + USB 웹캠 | 64비트 Raspberry Pi OS에서 소형 장치 CPU 실험. ARM 패키지 설치 가능 여부를 먼저 검사 |
| 연구실 | [Jetson Orin Nano Super Developer Kit](https://developer.nvidia.com/blog/nvidia-jetson-orin-nano-developer-kit-gets-a-super-boost/) + 저장장치 + USB 웹캠 | JetPack 환경에서 가속 백엔드를 연구할 때 선택. 현재 배포 코드는 CPU를 사용합니다 |

검증한 구성은 Apple Silicon macOS, Python 3.12, 로컬 MP4와 ONNX Runtime CPU입니다. 위 실물 카메라와 ARM 보드에서는 설치와 처리량을 아직 측정하지 않았습니다. 구매 전 동일 아키텍처에서 패키지를 받을 수 있는지 확인하고, 장치 비용에 저장장치와 전원·냉각 비용을 포함하세요.

## 설치

1. [Git](https://git-scm.com/downloads)과 [uv](https://docs.astral.sh/uv/getting-started/installation/)를 설치하고 터미널을 새로 엽니다. Windows에서는 PowerShell, macOS와 Linux에서는 터미널을 사용합니다.
2. 다음 명령을 한 줄씩 실행합니다. 첫 실행은 Python과 패키지, 모델을 다운로드하므로 인터넷이 필요합니다.

```sh
git clone https://github.com/aetherion-dt/aetherion-edge-vision.git
cd aetherion-edge-vision
uv venv --python 3.12
uv pip install rtmlib==0.0.16 onnxruntime==1.32.0
uv run --no-project --python 3.12 --with rtmlib==0.0.16 --with onnxruntime==1.32.0 edge.py 0
```

3. 운영체제에서 카메라 사용을 허용하고 [로컬 관제 화면](http://127.0.0.1:8765/)을 엽니다. 아래 명령은 저장소 폴더에서 실행합니다. macOS/Linux에서는 `.venv/bin/python`, Windows에서는 `.venv\Scripts\python.exe`를 사용합니다.
4. 종료는 서버 터미널에서 Ctrl+C입니다. 메모리의 채널 상태와 이벤트가 사라집니다.

## 입력별 실습

- **녹화 파일**　본인이 사용 권한을 가진 짧은 MP4를 `example.mp4`로 준비해 `.venv/bin/python edge.py example.mp4`를 실행합니다. 페이지가 열리기 전에 영상이 끝났다면 브라우저를 열어 둔 채 서버를 다시 실행하세요. 얼굴 좌표 5개는 서비스 응답에서 0으로 처리합니다.
- **USB**　카메라를 고정하고 전신이 보이도록 한 뒤 `.venv/bin/python edge.py 0`을 실행합니다. 연결 장치가 여러 대라면 `edge.py 0 1`처럼 인수를 추가합니다. 최대 4개 입력을 허용하며 채널마다 모델을 로드합니다.
- **RTSP**　소유한 카메라 앱에서 로컬 카메라 계정을 만들고 같은 네트워크에서 `.venv/bin/python edge.py @`를 실행합니다. 숨김 프롬프트에 제조사 형식의 주소를 입력합니다. 예시는 `rtsp://USER:PASSWORD@HOST:554/stream2`입니다. 장치별 경로를 확인하고 연결 오류 로그는 자격증명을 가린 뒤 공유하세요. 포트 포워딩은 필요 없습니다.
- **보드**　64비트 OS 또는 JetPack을 설치하고 위 설치 순서를 따릅니다. 패키지 설치가 실패하면 OS, Python 버전, CPU 아키텍처와 해당 패키지의 wheel 지원을 확인합니다. 화면 없는 장치는 PC에서 `ssh -L 8765:127.0.0.1:8765 USER@BOARD`로 접속한 뒤 보드에서 서버를 실행하고 PC의 로컬 관제 주소를 엽니다.

## 첫 실험

한 사람이 중앙 사각형 밖에서 안으로 천천히 이동합니다. 주황색 사각형은 가로 30–70%, 세로 25–85% 구간입니다. 골반 중심이 들어오면 구역 이벤트가 기록됩니다. 반복 실험은 사각형을 완전히 벗어난 뒤 진행합니다. 낙상은 허용된 녹화 영상으로만 시험하세요. 몸통 수평 후보는 관절 기하 규칙이며 사람의 실제 상태 판단에는 추가 확인이 필요합니다.

연구 실습에서는 같은 파일로 1채널과 2채널의 평균 처리 FPS를 비교합니다. `curl http://127.0.0.1:8765/api/state`로 상태를 점검합니다. 녹화 파일은 원본 속도를 상한으로 재생합니다. 화면에 reconnecting이 보이면 다른 카메라 앱을 종료하고 입력 번호와 권한을 확인하세요. 영상이 끊기면 저해상도 스트림과 단일 채널부터 확인합니다. 각 채널에서 검출한 인물 수는 고유 방문자 수와 다릅니다.

## 수업용 라벨 검토

브라우저 데모에서 이벤트를 선택하고 라벨을 확정한 뒤 검수 기록을 내려받습니다. JSON의 synthetic, second, zone, label은 시나리오를 검토한 기록입니다. 실제 학습에는 별도로 대상자별 분리와 시작·종료 구간을 갖춘 매니페스트가 필요합니다. [학습 입력 형식](notebook.ko.md#학습-기준선-실행)을 참조하세요.
