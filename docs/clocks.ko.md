[English](clocks.md)　·　**한국어**　·　[日本語](clocks.ja.md)

# 같은 장면인데 왜 시각이 세 가지일까요?

[**마지막 화면에서 시작**](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ko&view=read&sample=S04&step=4) · [바로 다음 패킷](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ko&view=trace&sample=S04&packet=1081) · [다른 영상에서 사람 찾기](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local&still=s09-3) · [모바일 화면](images/clocks/phone.ko.jpg)

공사 현장 영상 S04의 **821번째 화면**은 재생을 시작한 지 **43.315초**에 나타납니다. 평균 프레임률로 계산하면 **33.598초**이고, 영상에 찍힌 시계는 **170초**가 지났다고 표시합니다. 다시 볼 장면을 찾으려면 파일의 표시 시각(PTS)을 써야 합니다. 사람이 경보를 받기까지 얼마나 걸렸는지 측정하려면 신뢰할 수 있는 촬영 시각과 수신 시각이 따로 필요합니다.

[![깨진 띠가 보이는 공사 현장 화면과 평균 FPS, 재생 시각, 화면 속 시계로 구한 세 값](images/clocks/read.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ko&view=read&sample=S04&step=4)

## 세 숫자를 직접 확인하는 법

| 기준 | S04에서 계산하는 방법 | 해석 |
| --- | --- | --- |
| 평균 프레임률 | 820 × 45.480초 / 패킷 1,110개 = 33.598초 | 읽힌 순번을 0부터 세고, 화면이 일정한 간격으로 나온다고 가정한 값입니다. |
| 파일 재생 시각 | 1,080번째 패킷 → 821번째 화면 → PTS 43,315 ms | 이 장면을 보여 줄 시점입니다. 평균 프레임률로 구한 값보다 9.717초 늦습니다. |
| 영상에 찍힌 시계 | 18:07:02 → 18:09:52 | 초 단위로 읽은 두 표시의 차이입니다. 현장에서 실제로 얼마나 지났는지는 알 수 없습니다. |

**시계 확대**를 눌러 직접 읽어 보세요. [S09의 같은 순번](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ko&view=read&sample=S09&step=4)에서는 파일에서 구한 두 시각의 차이가 1 ms보다 작습니다. 화면 속 시계는 33초가 지났다고 표시합니다. 두 파일 모두 시계가 정확히 맞았는지 알 수 없습니다. 이 기록만으로 카메라 고장, 배속 녹화, 전송 중 손실, AI 처리 지연 중 어느 것이 원인이라고 판단할 수 없습니다.

## 패킷을 하나 더 넘기면 어떻게 될까요?

[![1,081번째 패킷부터 재생 끝까지 화면이 빠진 S04와 11편의 누락 구간](images/clocks/gap.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/clocks.html?lang=ko&view=trace&sample=S04&packet=1081)

43.355초에는 압축 영상 데이터인 패킷이 있습니다. 그러나 같은 시각에 디코더가 돌려준 화면은 없습니다. 이때 데모는 판정을 보류합니다. **다음 누락 구간**으로 이동하거나 방향키로 패킷을 하나씩 살펴보세요. **시각 차이가 가장 큰 곳**을 누르면 평균 프레임률로 계산한 값과 파일 재생 시각이 가장 크게 어긋난 지점으로 이동합니다. 목록에서 다른 영상을 선택하면 첫 누락 구간이 열립니다. 각 줄은 해당 영상 전체 길이에 맞춰 그렸습니다.

| 파일 | 패킷 | 읽힌 화면 | 누락 | 누락 구간 | 차이 250 ms 초과 | 최대 차이(ms) |
|:--|--:|--:|--:|--:|--:|--:|
| S01 | 50 | 50 | 0 | 0 | 0 | 0.800 |
| S02 | 2638 | 2638 | 0 | 0 | 0 | 0.635 |
| S03 | 338 | 186 | 152 | 4 | 148 | 4160.077 |
| S04 | 1110 | 821 | 289 | 11 | 626 | 9717.162 |
| S05 | 179 | 179 | 0 | 0 | 0 | 0.894 |
| S06 | 997 | 997 | 0 | 0 | 0 | 0.946 |
| S07 | 607 | 607 | 0 | 0 | 0 | 40.909 |
| S08 | 610 | 610 | 0 | 0 | 0 | 39.348 |
| S09 | 1813 | 1813 | 0 | 0 | 0 | 0.712 |
| S10 | 1644 | 1644 | 0 | 0 | 0 | 1.895 |
| S11 | 1556 | 1510 | 46 | 1 | 107 | 1849.308 |

영상 11편에서 패킷 **11,542개**와 화면 **11,055장**을 읽었습니다. 대응하는 화면이 없는 패킷 **487개**는 세 파일에서 나왔습니다. 화면 **881장**은 재생 시각과 평균 프레임률로 구한 값이 250 ms 넘게 달랐습니다. 250 ms는 이 탐색에서 차이를 살펴보기 위해 정한 예시 기준입니다. 한 장소에서 수집한 표본이며 사건 주석과 사람이 검토한 무사건 시간은 없습니다.

이 파일들은 패킷의 PTS가 0에서 시작해 밀리초 단위로 증가하며 중복이 없습니다. 읽힌 화면의 시각은 모두 패킷 목록에 있습니다. 연속된 누락 구간은 첫 누락 시각을 포함하고 다음 화면이 나온 시각은 포함하지 않습니다. 끝까지 화면이 없으면 영상 트랙 끝에서 끊습니다. 패킷 간격이 길다는 이유만으로 누락으로 세거나 이전 판정을 그대로 이어 가지 않습니다. 디코더가 다르면 일부 화면이 복구되거나 깨짐이 덜 보일 수 있습니다.

## 이 거리에서도 모델이 작업자를 찾을까요?

[![Chrome에서 YOLO26s로 공사 현장 작업자를 검출한 뒤 두 방식으로 상자를 합쳐 본 결과](images/clocks/inference.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local&still=s09-3)

[공사 현장 S09의 32.886초](https://aetherion-dt.github.io/aetherion-edge-vision/tiles.html?lang=ko&view=local&still=s09-3)를 열고 **이 장면 분석**을 누르세요. YOLO26s나 YOLO11n 중 하나를 선택합니다. 전체 이미지와 서로 겹치는 네 조각에서 같은 모델로 후보를 구한 뒤 상자를 합치는 방식만 바꿉니다. 모델을 바꾸면 다시 분석해야 합니다. 점수가 0.005인 약한 신호부터 남기므로 배경에도 상자가 생길 수 있습니다.

선택한 상자가 기준입니다. IoU는 반대편 상자와 겹치는 정도입니다. 정답 주석이 없어 정확도나 총인원, 안전모 착용 여부는 알 수 없습니다. 육안으로 확인한 결과 S04의 마지막 화면은 아래쪽이 크게 깨져 AI 체험에서 제외했습니다. 다른 화면에도 작은 손상이 남아 있을 수 있습니다.

시각 비교 화면에는 미리 계산한 값이 나옵니다. 별도의 검출 화면에서 실행 버튼을 눌러야 모델을 불러옵니다. 주소에 넣을 수 있는 이미지는 검토한 공개 사진 일곱 장으로 제한했습니다. 내 파일이나 카메라로 전환하면 공개 사진 선택값을 지우고 사용자 영상은 탭 안에서만 처리합니다. [실행 방식과 가중치 이용 조건](tiles.ko.md) · [기존 자료 중복 검사](../research/field-intake.ko.md)

## 표본 선정과 이용 조건

Arman Keresh · [IITU Multi-Temporal Building Floor-Count Dataset, v1](https://data.mendeley.com/datasets/ww7rt2rnk6/1) · 2026-06-01 · [DOI 10.17632/ww7rt2rnk6.1](https://doi.org/10.17632/ww7rt2rnk6.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

ZIP의 파일 목록을 확인하고 필요한 부분만 받았습니다. `__MACOSX` 밖의 MP4·MOV 108개를 파일명 앞 여섯 자리로 묶어 압축 전 크기가 가장 작은 파일을 그룹마다 하나씩 골랐습니다. 크기가 같으면 ZIP에 먼저 들어 있는 항목을 씁니다. 작은 파일 위주로 뽑은 표본입니다. 그룹 11개를 실제 촬영 월로 간주하지 않습니다. 같은 공사 현장을 한 방향에서 찍었으며 원래는 건물 층수를 추정하는 연구용으로 공개됐습니다.

선택한 11편은 모두 길이와 CRC-32가 목록과 일치했고, 각 파일의 SHA-256을 계산했습니다. 합계는 91,275,302바이트입니다. [입력 목록](../research/site-clock-inputs.json)의 ZIP 전체 해시는 배포처가 제공한 값입니다. ZIP 전체는 받지 않았습니다. 공개 [정지 화면 8장](../outputs/site-stills.json)은 두 영상에서 일부 영역을 잘라 축소한 것이며 시각은 사람이 읽을 수 있는 초 단위로 기록했습니다. [시각 데이터](../outputs/site-clock.json)에는 이미지가 없습니다. [출처와 변경 내용](../media/SOURCES.ko.md#clock-credits) · [코드 라이선스](../LICENSE)

## 같은 결과 확인하기

저장소 루트에서 Python 3.12와 최근 버전의 Node.js로 실행합니다. 첫 검사는 영상·모델·인터넷 연결 없이 할 수 있습니다. Python은 공개 자료에서 집계값과 시각 차이를 다시 계산합니다. 자바스크립트는 모든 패킷과 해당 위치를 여는 링크를 따로 검증합니다.

~~~sh
python3.12 -S research/site_clock.py
python3.12 -S research/site_frames.py
python3.12 -S research/field_intake.py history
python3.12 -S -m unittest test_site_clock test_field_intake
node research/check-clocks.cjs
~~~

원본 대조에는 FFmpeg와 ffprobe 8.1.1을 사용했습니다. 이용 조건을 검토한 뒤 `IITU_ZIP`에 배포처 원본 ZIP의 로컬 경로를 지정하세요. 이 경로는 파일을 열기 전에 ZIP 전체 해시를 확인합니다. 이번 검증에서는 같은 표본 11개만 담은 폴더를 `--members`로 지정했습니다. 이 방식은 입력 목록 순서대로 `sample-001.mp4`부터 `sample-011.mp4`까지 이름을 붙입니다. 원래 확장자가 MOV여도 파일 내용은 바꾸지 않습니다.

~~~sh
python3.12 -S research/site_clock.py --archive "$IITU_ZIP" --threads 1
python3.12 -S research/site_clock.py --archive "$IITU_ZIP" --threads 2
python3.12 -S research/site_frames.py --archive "$IITU_ZIP"
~~~

[오프라인 실행 안내](offsets.ko.md)에 따라 offsets 프로필을 8787 포트에서 실행합니다. Playwright Core, Chrome, WebKit으로 브라우저 추론을 확인하고 캡처합니다. 캡처 명령은 `work/clocks-captures` 폴더를 새로 만듭니다. 기기에 따라 WebGPU 지원과 이미지 디코딩 결과가 다를 수 있습니다.

~~~sh
CLOCKS_LIVE=1 node research/check-clocks.cjs http://127.0.0.1:8787/
ENGINE=webkit CLOCKS_LIVE=1 node research/check-clocks.cjs http://127.0.0.1:8787/
node research/capture-clocks.cjs http://127.0.0.1:8787/
~~~

[시각 검증 코드](../research/site_clock.py) · [사진 추출](../research/site_frames.py) · [브라우저 검사](../research/check-clocks.cjs) · [캡처 코드](../research/capture-clocks.cjs)

**연구·교육용입니다. 실제 안전 판정에 사용하지 마세요.**
