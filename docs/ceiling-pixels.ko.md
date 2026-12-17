[English](ceiling-pixels.md)　·　**한국어**　·　[日本語](ceiling-pixels.ja.md)

# 두 번 다 교량 영상의 4초를 골랐는데 왜 판정이 달라졌을까요?

[**내 브라우저에서 같은 장면 실행**](https://aetherion-dt.github.io/aetherion-edge-vision/ceiling.html?lang=ko&view=local&sample=bridge&at=4&model=ppe) · [창고 평가와 연결 규칙](ceiling.ko.md) · [측정값](../outputs/ceiling-agreement.json) · [비교 방법](../research/ceiling-decode-plan.json)

1. **모델 불러와 실행**을 누릅니다. 브라우저가 영상을 읽고 사람과 자세, 안전모를 차례로 찾습니다. 첫 실행에는 모델을 내려받는 시간이 걸립니다.
2. 1번 상자에서 **기준 픽셀로 다시 실행**을 누릅니다. 이번에는 CPU 사전 계산에 쓴 장면을 PNG에서 읽습니다. [파일과 RGBA 값](../outputs/ceiling-reference.json)을 모두 검증한 뒤 같은 모델을 돌립니다. 이 기능은 공개 교량 영상의 4초에만 있습니다.
3. 표에서 두 번의 직접 실행과 사전 계산을 비교합니다. 세 그림은 같은 위치를 잘라 보여 줍니다. 맨 끝 그림에서만 색상 채널별 절대 차이를 12배로 키웠습니다. 모델에는 차이를 키운 그림을 넣지 않습니다.

![교량 공사 4초의 안전모 후보. 브라우저가 읽은 영상과 무손실 기준 이미지에서 상단 규칙의 판정이 다르다](images/ceiling/pixels.ko.jpg)

교량 영상 및 파생 이미지 출처는 Mikael Maffei / Sounds of Changes입니다. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [원본과 편집 내역](../media/SOURCES.ko.md#focus) · [기준 이미지 추출 코드](../research/ceiling_reference.py)

## 한 장면에서 시작한 조사

해당 시각은 초당 20프레임인 공개 발췌본의 80번 프레임입니다. 첫 프레임을 0번으로 셉니다. YOLO11n PPE에서 상단 40% 규칙은 사전 계산과 기준 이미지에서 착용 후보를 냈지만, 브라우저가 영상에서 읽은 화면에서는 근거가 없어 판정을 보류했습니다. 몸 방향 규칙은 세 경우 모두 보류했습니다. **보류는 미착용을 뜻하지 않습니다.**

이 차이를 먼저 발견한 뒤 이미 살펴본 예제 전부로 확인 범위를 넓혔습니다. 영상 12개 시점과 사진 2장입니다. 정답이 없는 탐색 실험이므로 어느 쪽이 맞는지 알 수 없습니다. 이 예제는 창고 평가와 분리했습니다. 실제 안전 판단에 쓰지 마세요.

## 입력을 하나씩 맞추면 무엇이 남을까요?

- **전처리**　같은 OpenCV 픽셀과 고정한 영역에서 Python과 JavaScript가 만든 FP32 입력의 해시가 88개 모두 일치했습니다. 사람 검출용 28개, 자세 추정용 14개, 사람별 확대 46개입니다.
- **CPU와 브라우저**　같은 RGBA 바이트를 브라우저 워커에 직접 넣자 세 실행 환경에서 두 모델 모두 사람 상자 46개가 전부 짝을 이뤘습니다. 확대 범위와 두 규칙의 판정도 같았습니다. 모든 부동소수점 수치가 같다는 뜻은 아닙니다.
- **브라우저 안에서 입력만 교체**　같은 워커에 브라우저가 읽은 화면을 넣었습니다. 아래는 기준 픽셀로 실행한 결과와 비교한 수치입니다. 사람 검출부터 다시 실행하므로 확대할 범위도 바뀔 수 있습니다.

| 실행 환경 | 일치한 화면 / 14 | RGB 평균 절대 차이 / 255 | 최댓값 / 255 | 짝을 이룬 상자 / 각 46 | 양쪽에 남은 상자 수 | 확대 범위가 바뀐 쌍 | YOLO11n 판정 변화 A / B | YOLO26s 판정 변화 A / B |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Chrome · WASM | 2 | 1.607 | 24 | 45 | 각 1 | 15 | 1 / 0 | 2 / 2 |
| Chrome · WebGPU + WASM | 2 | 1.607 | 24 | 45 | 각 1 | 15 | 1 / 0 | 2 / 2 |
| Playwright WebKit · WASM | 0 | 7.540 | 44 | 44 | 각 2 | 18 | 3 / 2 | 3 / 3 |

A는 상단 40%, B는 몸 방향 규칙입니다. 기준 쪽에서 점수가 높은 순서대로 아직 쓰지 않은 상자 중 IoU가 0.50 이상이고 가장 큰 것과 짝지었습니다. 동점은 배열 순서로 풉니다. 짝이 있는 경우에만 착용 후보·미착용 후보·근거 없음·신호 충돌 중 상태가 달라진 횟수를 셌습니다. 짝이 없는 상자는 따로 표시했습니다. 상자 수는 고유 인원 수가 아닙니다.

RGB 차이는 알파를 빼고 전체 화면의 모든 픽셀과 채널에 걸쳐 계산했습니다. 교량 4초만 보면 Chrome은 평균 1.85, 최대 18이고 WebKit은 평균 8.49, 최대 34입니다. 특정 코덱이나 하드웨어가 원인이라고 단정할 수 없습니다.

Apple M4 Pro 한 대에서 Chrome 159.0.8154.60과 Playwright WebKit 26.4를 사용했습니다. WebKit 첫 장면에서는 다음 프레임으로 이동한 후 다시 돌아와 실제 표시 시간이 0인지 확인했습니다. 초기 점검을 마친 뒤 14장 × 2개 모델 × 2종 입력 × 3개 환경을 두 차례 실행했습니다. 같은 환경에서 두 번 읽은 화면과 판정은 모두 일치했습니다. WebGPU를 요청한 실행에서 세 모델 모두 세션을 다시 시작하지 않았습니다. 각 연산의 실행 장치까지 확인한 것은 아닙니다. 별도의 Safari 기기에서는 검증하지 않았습니다.

## 재현하기

저장소 최상위에서 Python 3.12와 Node.js로 공개 수치와 규칙을 확인합니다. 이 단계에는 모델 파일이나 창고 영상이 필요 없습니다.

```sh
python3 -S research/verify_ceiling.py
python3 -S research/ceiling_report.py
python3 -S -m unittest test_ceiling test_ceiling_release
node research/check-ceiling.cjs
node research/ceiling-agreement.cjs --check
```

모델마다 [이용 조건](ceiling.ko.md)이 다릅니다. [고정된 모델 파일 목록](../outputs/ceiling-assets.json)을 확인한 뒤 다음 명령으로 실행 환경과 가중치를 한 번 받습니다. 서버를 켠 채 `http://127.0.0.1:8848/ceiling.html?lang=ko`를 엽니다. 개인 파일과 카메라 화면은 브라우저 안에서 처리합니다. 공개 페이지는 처음 실행할 때 외부에서 모델과 실행 파일을 받습니다.

```sh
python3 offline.py prepare --profile ceiling
python3 offline.py check --profile ceiling
python3 offline.py serve --profile ceiling --port 8848
```

새 터미널에서 설치된 Chrome을 사용합니다. 마지막 명령에는 WebGPU를 쓸 수 있는 환경이 필요합니다. 실제 카메라 대신 모의 스트림으로 시작 지연, 권한 거부, 연결 끊김 등을 검사합니다.

```sh
npm install --prefix work/ce-browser playwright-core@1.66.0
export NODE_PATH="$PWD/work/ce-browser/node_modules"
base=http://127.0.0.1:8848/
node research/check-ceiling.cjs "$base"
node research/check-ceiling-live.cjs "$base"
TEST_PROVIDER=gpu node research/check-ceiling-live.cjs "$base"
```

WebKit 검사는 선택 사항입니다. 같은 터미널에서 이어서 실행합니다.

```sh
npm install --prefix work/ce-webkit playwright-core@1.59.1
node work/ce-webkit/node_modules/playwright-core/cli.js install webkit
export NODE_PATH="$PWD/work/ce-webkit/node_modules"
ENGINE=webkit node research/check-ceiling.cjs "$base"
ENGINE=webkit node research/check-ceiling-live.cjs "$base"
```

전체 비교에는 [창고 실험](ceiling.ko.md)의 Python 환경과 모델 6개가 필요합니다. 이 단계는 공개 예제만 읽습니다. `work/ceiling/decode`에 이전 결과가 없는 상태에서 시작하고 로컬 출력은 공개하지 마세요. 마지막 명령은 공개 결과와 일치하는지 확인합니다. 기기나 버전이 달라지면 차이가 날 수 있습니다. 기존 측정 파일은 덮어쓰지 않습니다.

```sh
export PYTHON="$PWD/work/ceiling/env/bin/python"
"$PYTHON" research/ceiling_examples.py
"$PYTHON" research/ceiling_reference.py
"$PYTHON" research/ceiling_pixels.py
for run in first second
do
  export NODE_PATH="$PWD/work/ce-browser/node_modules"
  node research/compare-ceiling.cjs chrome "$run" 8848
  node research/compare-ceiling.cjs gpu "$run" 8848
  export NODE_PATH="$PWD/work/ce-webkit/node_modules"
  node research/compare-ceiling.cjs webkit "$run" 8848
done
node research/ceiling-agreement.cjs --recount
```
