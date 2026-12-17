[English](offsets.md)　·　**한국어**　·　[日本語](offsets.ja.md)

# 주차장 두 화면이 12초 어긋난 이유

[검증 계획](../research/offsets-plan.json) · [배포처의 시각표](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/meva-clip-camera-and-time-table.txt) · [보정식 설명](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/clip-table-readme.md) · [동작 주석 목록](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware/list-of-annotated-meva-clips.txt)

[두 카메라 열기](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=pair&at=36.0&clock=filename) · [시각 비교 결과](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=study) · [내 영상 두 편](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=local)

[![A에 36초를 고정하고 B를 30초에 맞춘 주차장 두 화면과 화소 변화 그래프](images/offsets/turn.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=pair&at=36.0&clock=filename)

## 직접 해 보기

- A에서 흰 차가 방향을 바꾸는 구간을 재생하세요. 기준을 바꾸면 A는 그대로이고 B의 위치만 바뀝니다. 상단의 시각은 각 **원본 파일에서 지난 시간**입니다. 영상을 누르면 확대되고 화살표 키로 이동합니다. 차를 자동으로 따라가거나 두 화면에서 같은 차량인지 확인하는 기능은 없습니다.
- 아래 그래프는 0.1초 사이에 밝기가 20 이상 바뀐 화소의 비율입니다. 영상에서 **미리 계산**했습니다. 같은 높이라고 같은 사건이 일어났다는 뜻은 아닙니다. [휴대전화 화면](images/offsets/phone.ko.jpg)
- **차량 AI 체험**에서 YOLO11n, YOLO26s 또는 두 모델을 고른 뒤 **두 화면 분석**을 누르세요. 실행 시점에 정지한 두 프레임에서 브라우저가 직접 추론합니다. 재생하거나 시각을 바꾸면 이전 상자가 사라집니다. 확대는 표시만 바꿉니다. 첫 실행 때 런타임과 선택한 가중치를 받습니다. 영상과 파일명은 보내지 않습니다.
- **내 영상 두 편** 탭에서 지원되는 파일 두 편을 고르고 B의 시각을 앞뒤로 최대 60초 옮겨 보세요. 겹치는 구간만 재생됩니다. 로컬 파일의 탐색 시각은 근삿값입니다. 링크로 공유하거나 브라우저에 저장하지 않습니다.

[![두 프레임을 실제로 분석한 뒤 YOLO26s 상자를 표시한 화면](images/offsets/direct.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=pair&at=36.0&clock=filename)

점수 0.35 이상인 승용차·버스·트럭을 대상으로 같은 분류에서 IoU가 0.50을 넘는 상자를 줄였습니다. YOLO26s는 내부에서도 후보를 거릅니다. 같은 영상의 같은 시점도 브라우저의 디코더에 따라 상자가 달라질 수 있습니다. 상자 수를 정확도나 모델 순위로 해석하지 마세요. 연구용이며 실제 안전 판정에 사용할 수 없습니다.

[![세 시각에서 동작 시작 기록의 일치 건수와 쌍별 차이](images/offsets/study.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/offsets.html?lang=ko&view=study)

## 같은 시각을 가리키는 세 가지 방법

[MEVA](https://mevadata.org/)의 2018년 3월 7일 주차장 예시입니다. A(G340)의 파일명은 16시 55분 00초에, B(G424)는 6초 뒤에 시작합니다. A에서 40초가 지난 장면은 B의 몇 초에 있을까요?

| 적용한 기준 | B에서 찾을 시점 | 계산 |
|---|---:|---|
| 파일명에 적힌 시작 시각 | 34초 | B가 6초 늦게 시작했다고 가정 |
| 재생한 시간 | 40초 | 두 파일의 0초를 나란히 놓음 |
| 문서의 보정식 | 46초 | A에 표의 180프레임을 더함, 초당 30프레임 |

첫 번째와 세 번째 결과는 12초 차이입니다. 보정식과 파일명에서 읽은 방향이 다르다는 뜻입니다. 실제 촬영 시각이나 카메라 고장을 이 차이만으로 판단할 수는 없습니다.

시각표 4,220행 중 2,275행은 자기 자신을 참조하고 721행은 기준 영상이 없습니다. 다른 영상을 가리키는 1,224행 중 484행은 시작 시각이 같고 740행은 다릅니다. 초당 30프레임으로 환산하면 이 740행에서 두 방식의 부호가 모두 반대입니다. 이 중 한 행은 기준 영상 이름만 있고 대응하는 별도 행을 찾지 못했습니다.

## 동작 기록으로 검증하는 방법

이 시각표와 주차장 일부를 먼저 확인한 뒤 아래 비교를 정했습니다. 주차장 G340과 G424의 16쌍은 탐색용입니다. 나머지 중 보정값이 0이 아닌 **80쌍**이 주 비교 대상입니다. 보정값이 0인 59쌍은 세 계산의 답이 같아야 합니다.

- A의 15초부터 285초 직전까지 같은 종류의 동작이 시작한 시각을 비교합니다. 각 기준으로 B에 예상한 시각에서 앞뒤 1초 이내인 기록을 한 번씩만 연결합니다.
- 허용 폭을 0.5초와 2초로 바꾸고, B의 기록을 75초·150초·225초씩 순환 이동한 경우도 계산합니다. 날짜와 카메라 쌍별 결과, 어느 기준에서도 짝이 없는 경우를 남깁니다.
- 80쌍은 시간대 40개를 공유합니다. 같은 행동 이름이 비슷한 시각에 나타나도 같은 사건이나 인물이라고 단정할 수 없습니다. 시각표를 수정하거나 현장 성능을 평가하는 용도로 사용하지 않습니다.

계획 파일의 SHA-256은 `c54752da872ee683d881962cbe3212253c812ce4d6d0378071348f1039c0bd5d`입니다. 이 검증은 동작 주석만 사용합니다. 사람을 식별하거나 카메라 사이에서 개인을 연결하지 않습니다.

[MEVA KF1 1.0](https://mevadata.org/resources/README-meva-kf1-data.html) · Kitware Inc. 및 Intelligence Advanced Research Projects Activity (IARPA) · [CC BY 4.0](https://mevadata.org/resources/MEVA-data-license.txt). 원자료에서 시각과 건수를 계산했습니다. [코드 이용 조건](../LICENSE)은 별도입니다.

## 주 비교 80쌍에서 확인한 차이

촬영 시작 시각을 파일명대로 읽었을 때 같은 종류의 동작이 앞뒤 1초 안에 시작한 경우가 **373건**이었습니다. 두 파일을 동시에 틀면 156건, 문서의 보정식을 적용하면 77건이었습니다. 보정식보다 296건 많았지만 모든 쌍에서 늘어난 것은 아닙니다.

| 허용 범위와 대상 | 파일명 | 재생 시간 | 문서 보정식 | 세 방법 모두 0건인 쌍 |
|---|---:|---:|---:|---:|
| ±0.5초 | 245 | 60 | 32 | 38/80 |
| **±1초** | **373** | **156** | **77** | **34/80** |
| ±2초 | 467 | 271 | 184 | 34/80 |
| B에 75초를 더해 순환 이동, ±1초 | 31 | 34 | 36 | 63/80 |
| 탐색용 주차장, ±1초 | 37 | 16 | 17 | 10/16 |
| 시작 시각이 같은 대조군, ±1초 | 1,626 | 1,626 | 1,626 | 14/59 |

- 파일명 기준과 문서 보정식을 쌍별로 비교하면 43쌍에서 늘고 2쌍에서 줄었고 35쌍은 같았습니다. 9쌍은 한쪽 이상에서 비교할 기록이 없었습니다. A의 시작 기록은 1,919개, B는 1,848개입니다. 영상이 여러 번 쓰이므로 이를 고유한 사건 수로 해석할 수 없습니다.
- 시간대별로 합치면 31개에서 늘고 9개에서 같았습니다. 날짜별로는 6일 모두 늘었습니다. 하루씩 제외해도 차이는 154~293건이었습니다. 한 시설에서 연출한 활동이며, 같은 종류의 동작이 우연히 겹치거나 다른 각도에서 보이지 않을 수도 있습니다.
- 기록 299개 파일에서 종류와 시작 시각이 같은 중복 212건을 합치고 시작 기록 11,181개를 남겼습니다. 빈 파일 19개도 포함했습니다. 앞에서부터 짝을 짓는 계산과 별도 동적 계획법의 결과가 같았습니다.

## 직접 확인하기

[집계 결과](../outputs/offsets.json) · [비교 코드](../research/offsets_eval.py) · [영상 자르기와 픽셀 변화량](../research/offsets_media.py) · [출처와 편집 내역](../media/SOURCES.ko.md#offsets-credits) · [다음 실험](tiles.ko.md)

아래 명령은 내려받은 공개 파일만 검사합니다. 영상 확인에는 FFmpeg와 ffprobe가 필요합니다. 모델은 쓰지 않습니다.

```sh
python -S research/offsets_eval.py
python -S research/offsets_media.py
python -m unittest test_offsets test_offsets_release
```

원본에서 다시 계산하려면 Python 3.12와 PyYAML 6.0.4를 사용하세요. 처음 세 명령은 공개 시각표와 동작 주석을 읽습니다. 마지막 두 명령만 원본 영상 두 편을 추가로 받아 편집본을 다시 만듭니다. 이때 비교한 FFmpeg 버전은 8.1.1이며 다른 빌드에서는 인코딩 결과가 달라질 수 있습니다. 원본과 중간 자료는 `work/offsets`에 보관하고 공유하지 마세요.

```sh
python research/offsets_inputs.py --fetch table
python research/offsets_inputs.py --fetch actions
python -S research/offsets_eval.py --recount
python -S research/offsets_media.py --fetch
python -S research/offsets_media.py --rebuild
```

## 브라우저 검증

Chrome 159와 WebKit 26.4에서 각각 520쌍을 확인했습니다. 세 가지 기본 시간차에서 160시점씩, ±8초에서 경계 20시점씩입니다. 브라우저마다 1,040장의 표시 시각이 목표값에서 2ms 이내였고, 색상 경계 패턴이 FFmpeg의 바로 앞뒤 프레임보다 예상 프레임에 더 가까웠습니다. 이는 공개 편집본 탐색 검사입니다. 원본 두 카메라의 시계가 서로 맞는다는 증거는 아닙니다.

로컬에 모델을 미리 받으려면 아래 명령을 사용하세요. 첫 두 명령에는 Python 3.9 이상이 필요합니다. 추가 검증에는 Node.js, Playwright Core, Chrome, WebKit과 FFmpeg를 사용합니다. 화면 캡처는 새 `work/offsets-captures` 폴더에 남습니다.

```sh
python offline.py prepare --profile offsets
python offline.py serve --profile offsets --port 8787
```

[http://127.0.0.1:8787/offsets.html?lang=ko](http://127.0.0.1:8787/offsets.html?lang=ko)

```sh
node research/check-offsets.cjs
INFER=1 node research/check-offsets.cjs http://127.0.0.1:8787/
node research/check-offsets-sync.cjs http://127.0.0.1:8787/
ENGINE=webkit node research/check-offsets-sync.cjs http://127.0.0.1:8787/
node research/capture-offsets.cjs http://127.0.0.1:8787/
```
