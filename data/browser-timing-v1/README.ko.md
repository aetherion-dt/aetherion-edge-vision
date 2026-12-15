# 브라우저 화면 갱신 측정 데이터 · v1

[English](README.md) · **한국어** · [日本語](README.ja.md)

[검증용 ZIP 내려받기](https://github.com/aetherion-dt/aetherion-edge-vision/releases/download/browser-timing-v1/aetherion-browser-timing-v1.zip) · [파일 해시](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1) · [측정 결과 탐색](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?lang=ko#method) · [실험 방법](https://github.com/aetherion-dt/aetherion-edge-vision/blob/browser-timing-v1/docs/channel-cadence.ko.md)

**한 구간에서 동작 점수 표시율이 41.3%까지 떨어진 이유는 무엇일까요?** [분별 표](minute-totals.csv)에서 1회차, 4번 채널의 11분째 행을 찾아보세요. 첫 WASM 측정에서 10분이 지난 뒤 1분 동안 유효한 자세가 121번 잡혔고 그중 50번 점수가 표시됐습니다. 50회 모두 새로 계산한 값이었습니다. 영상에서 자세를 읽은 간격의 95백분위수는 880.6ms였습니다. 이 간격이 550ms를 넘으면 모델은 이전 동작 기록을 지우고 다시 쌓습니다. [데모에서 해당 구간 보기](https://aetherion-dt.github.io/aetherion-edge-vision/timing.html?provider=WASM&repeat=1&metric=coverage&minute=11&lang=ko#long)

한 대의 Mac에서 브라우저 탭 하나를 화면에 띄우고 같은 영상을 반복 재생했습니다. 385,193행은 브라우저가 화면에 분석 결과를 반영한 횟수입니다. 이 수치로 낙상 탐지 정확도나 사람 수, 사건 수, 다른 기기의 처리 성능을 판단할 수 없습니다. 두 자세 영상의 채널을 바꾼 8회는 후속 실험이므로 별도로 집계했습니다.

| 폴더 | 조건 | 측정 횟수 | 화면 갱신 |
|---|---|---:|---:|
| `regression/` | 처리 순서 회귀 검사, 회당 75초 | 10 | 4,142 |
| `matrix/` | 채널 구성·처리 순서·추론 환경 비교, 회당 75초 | 48 | 93,188 |
| `soak/` | 간격 자동 조정으로 회당 30분 연속 측정 | 4 | 268,187 |
| `crossover/` | 두 자세 영상의 채널을 교환해 회당 75초 측정 | 8 | 19,676 |

## 인터넷 연결 없이 보고서 두 개를 검산하는 방법

저장소 최상위 폴더 또는 ZIP을 푼 폴더에서 Python 3.10 이상으로 아래 명령을 실행하세요. Python 표준 라이브러리로 기존 기록을 다시 집계합니다. 브라우저나 모델, 카메라를 실행할 필요가 없습니다.

~~~sh
python3 -B research/verify_browser_timing.py
~~~

[검증 도구](../../research/verify_browser_timing.py)는 압축 파일별 SHA-256을 앞서 공개한 [본 실험 62회 보고서](../../outputs/cadence.json)와 [후속 실험 8회 보고서](../../outputs/crossover.json)에 기록된 값과 대조합니다. 실험 순서와 분석 코드도 확인한 뒤 [기존 집계 함수](../../research/summarize_cadence.py)로 각 회차의 지표를 다시 계산합니다. 보고서 두 개와 아래 세 표가 바이트 단위로 일치해야 통과합니다. 명령 끝에 `--export reproduced`를 붙이면 새 폴더에 결과를 저장합니다. 불일치가 있으면 0이 아닌 종료 코드를 반환합니다.

전체 이력이 있는 Git 저장소에서 `--git-sources`를 붙이면 측정에 사용한 두 커밋에서 각각 파일 35개와 36개의 해시도 대조합니다. ZIP에는 원본 영상 대신 해시가 들어 있습니다. 내 기기에서 직접 추론해 보려면 위 실험 방법을 따라 하세요. 측정값은 기기와 실행 여건에 따라 달라집니다.

## 파일과 열을 읽는 방법

- [파일 색인](trace-index.csv)에는 이 폴더 기준 경로 70개와 측정 조건, 바이트 수, SHA-256이 있습니다. `suite`와 `trial`을 함께 써야 한 회차를 지정할 수 있습니다. 각 폴더의 `manifest.json`에는 측정 당시 커밋과 소스 해시, 실행 순서가 있습니다. `NN.json.gz`를 풀면 JSON 객체가 하나 나옵니다. `fields`의 열 이름과 `rows`의 각 행을 순서대로 짝지어 읽으세요.
- [채널별 표](all-channels.csv)는 214행입니다. `pass`는 30분 실험 한 회차의 전체 결과로 네 채널에 같은 값이 반복됩니다. 빈칸은 해당 항목을 평가하지 않았다는 뜻입니다. `loops`는 영상이 처음으로 돌아간 횟수, `discarded`는 이 경계에서 폐기한 결과 수입니다.
- [분별 표](minute-totals.csv)는 4회 × 4채널 × 30분으로 총 480행입니다. 첫 1분을 1로 셉니다. `p95_ms`에는 같은 분 안에서 반복 재생 경계를 넘지 않는 인접 표본 쌍만 들어갑니다. 회차 전체 값에는 분 경계를 넘는 쌍도 들어가므로 분별 백분위수의 평균과 다를 수 있습니다.

| 원시 기록의 열 | 의미 |
|---|---|
| `channel`, `media`, `loop` | 채널 번호 1~4, 영상 내 시각(초), 새 반복 재생 구간의 시작 여부입니다. |
| `captured`, `completed`, `received`, `shown`, `compute` | 측정 시작을 기준으로 프레임을 읽은 시각, 처리 완료 시각, 결과 수신 시각, DOM·캔버스에 반영한 시각입니다. `compute`는 연산 소요 시간입니다. 단위는 모두 ms입니다. 측정 시작 직전에 읽은 프레임은 음수가 될 수 있습니다. 실제 패널이 빛을 낸 시점은 측정하지 않았습니다. |
| `provider`, `policy`, `pressure`, `limited` | 추론 환경, 처리 순서 규칙, 처리 일정이 빠듯했는지, 선택 기능을 줄였는지 나타냅니다. |
| `kind`, `eligible`, `held`, `sparse` | 채널 상태, 유효한 자세 존재 여부, 보류하거나 놓친 궤적 존재 여부, 550ms를 넘는 입력 공백 여부입니다. 한 화면에 여러 명이 있으면 서로 다른 상태가 동시에 나타날 수 있습니다. |
| `fresh`, `reused`, `domScore`, `domLabel` | 새 점수 존재 여부, 이전 점수 재사용 여부, 화면의 점수 표시 여부, 화면의 상태 문구와 기록이 일치하는지 나타냅니다. 여러 명이 있어도 한 번의 갱신은 한 번만 셉니다. `visible / eligible`에는 재사용한 점수도 들어갑니다. |

## 검증 이력과 이용 조건

[소프트웨어 검사 48개 그룹](quality-checks.csv)은 2026년 12월 15일 한국 시각 15시 23분부터 15시 27분까지 [당시 커밋](https://github.com/aetherion-dt/aetherion-edge-vision/commit/d7dce01a31fbc17872ae56f83bc3cd102db5e613)에서 모두 통과했습니다. `seconds`는 초 단위로 잰 소요 시간입니다. 검증 도구는 보관한 검사표의 해시를 확인합니다. 검사 자체를 다시 실행하지는 않습니다. 이 검사 48개 그룹과 단기 비교 실험 48회는 별개입니다.

기록에는 Chrome 버전, 확인 가능한 그래픽 장치의 일반 정보, 기기 발열 상태와 영상 약칭이 있습니다. 영상·음성, 관절 좌표, 개인 추적 번호, 사람 이름, 접근 토큰은 들어 있지 않습니다. 프로젝트 코드와 자체 측정 자료에는 [저장소 라이선스](../../LICENSE)가 적용됩니다. [별도 이용 조건](https://github.com/aetherion-dt/aetherion-edge-vision/blob/browser-timing-v1/media/SOURCES.ko.md)이 있는 외부 영상과 모델 가중치는 데이터 ZIP에서 제외했습니다.

인용할 때는 Aetherion Co., Ltd., *Aetherion Edge Vision, Browser timing data v1*, [browser-timing-v1](https://github.com/aetherion-dt/aetherion-edge-vision/releases/tag/browser-timing-v1)과 함께 사용한 실험 종류와 회차를 적어 주세요.
