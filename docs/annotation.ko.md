[English](annotation.md)　·　**한국어**　·　[日本語](annotation.ja.md)

# 어디서부터 사건으로 볼까요?

[**AI 신호를 가리고 먼저 표시하기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=site)　·　[주차장 화재 2.80초](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=windsor&tick=56&reveal=1#anWorkspace)　·　[안전모 신호 비교](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=paver&tick=8&reveal=1#anLesson)　·　[현장 자료 등록](../research/field-intake.ko.md)

도로 포장 영상의 0.40초에서 오른쪽 작업자를 보세요. 한 모델은 안전모가 보이는 위치에 **17 × 17픽셀** 상자를 그렸고 다른 모델은 신호를 내지 않았습니다. 화면을 확대하기 전에도 착용 여부를 판단할 수 있었나요?

[![주차장 화재를 Chrome에서 캡처한 화면. 같은 장면의 불꽃을 감싼 두 상자를 나란히 확대했습니다. Marius Nilsen, CC BY 3.0.](images/annotation/scene.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=windsor&tick=56&reveal=1#anWorkspace)

## 브라우저에서 직접 확인하기

1. 장면을 고르고 잠시 멈춥니다. 시간 막대를 선택하고 방향키로 한 프레임씩 이동해 시작과 끝을 지정하세요. 끝을 누른 프레임까지 포함합니다. 첫 화면부터 사건이 진행 중이거나 마지막까지 이어지는 경우 해당 칸에 표시하세요.
2. 화면 전체를 기준으로 같은 종류의 사건이 하나라도 보이는 동안은 한 구간으로 기록합니다. 다른 종류라면 시간이 겹쳐도 됩니다. 머리 부분이 잘 안 보이거나 연기인지 불분명하면 **판독 어려움**을 고르세요. 완전히 가린 대상을 확인했다고 기록할 수 없습니다.
3. 필요하면 **높이 측정**을 켜고 위에서 아래로 드래그하거나 해당 프레임에서 높이를 정수로 입력합니다. 확대해도 기록은 원본 픽셀 기준입니다. 측정값은 높이와 시각뿐입니다. 좌표는 남기지 않습니다.
4. **구간 추가**를 누른 뒤 기록 아래에서 AI 신호와 비교하세요. 기록할 사건이 없으면 해당 칸에 표시합니다. AI 신호부터 살펴보는 것도 가능합니다. 이때는 모델이 무엇을 표시했는지만 볼 수 있습니다. 연습 기록을 현장 검토에 제출할 수 없습니다.

[![도로 포장 영상의 안전모 신호. 40번의 관측 중 각각 8번과 0번 신호가 나왔습니다.](images/annotation/compare.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=paver&tick=8&reveal=1#anLesson)

## 숫자의 의미

각 칸은 **이미 개발에 쓴** 한 영상에서 신호가 나온 횟수를 전체 관측 횟수와 함께 표시합니다. 검출기는 장면과 종류별로 점수 0.25 이상인 상자 중 가장 높은 것 하나만 남깁니다. 점수를 정답일 확률로 해석할 수 없습니다. 두 모델이 서로 다른 대상을 가리킬 수도 있습니다. 화면 안에 안전모와 드러난 머리가 동시에 보일 수도 있고, 안전모 신호가 없다고 해서 미착용을 확인할 수 있는 것도 아닙니다.

| 장면 | 대상과 비교 순서 | 신호가 나온 횟수 | 원본 제작자와 이용 조건 |
|---|---|---|---|
| [주차장 화재](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=windsor&reveal=1) | 불꽃 · 불꽃 640 / 불꽃·연기 320 | 37/40 · 38/40 | [Marius Nilsen](https://commons.wikimedia.org/wiki/File:Car_fire_in_Parking_Lot,_WINDSOR,_03-24-2019.webm) · CC BY 3.0 |
| [주차장 전경](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=parking&reveal=1) | 차량 · YOLO11n / YOLO26n | 30/30 · 30/30 | [Supercircuits](https://commons.wikimedia.org/wiki/File:BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm) · Public domain |
| [도로 포장](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=paver&reveal=1) | 안전모 착용 · YOLO11n PPE / YOLO26s PPE | 8/40 · 0/40 | [Alexis Jazz](https://commons.wikimedia.org/wiki/File:Las_Vegas,_Nevada_-_Paving_the_road_with_asphalt,_Weiler_E2850B.webm) · CC BY 4.0 |
| [선로 작업](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=railcrew&reveal=1) | 안전모 착용 · 같은 순서 | 2/40 · 0/40 | [ŠJů, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Bubene%C4%8D,_zast%C3%A1vka_Praha-Podbaba,_kolejov%C3%BD_je%C5%99%C3%A1b_EDK_750.webm) · CC BY 4.0 |
| [창고 연기](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=warehouse&reveal=1) | 연기 · 불꽃·연기 320만 지원 | 40/40 | [Huangdan2060](https://commons.wikimedia.org/wiki/File:Smoke_from_a_warehouse_fire_in_Changsha,_Hunan,_China_2021060501.webm) · CC BY 3.0 |
| [연출 낙상](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=forward&reveal=1) | 순간 자세 / 자세 시계열 | 17/33 · 17/33 | [Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo, Ibrahim A. Hameed](https://zenodo.org/records/12921216) · CC BY 4.0 |
| [작업자](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=site&reveal=1) | 머리가 드러남 · YOLO11n PPE / YOLO26s PPE | 11/27 · 1/27 | [Akum20](https://commons.wikimedia.org/wiki/File:Men_at_work_in_building_site.webm) · CC0 |
| [도로 차량](https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=berlin&reveal=1) | 차량 · YOLO11n / YOLO26n | 40/40 · 40/40 | [LarsMueller](https://commons.wikimedia.org/wiki/File:Berlin_Bundesautobahn_100_2026-03-25_mov03.webm) · CC0 |

넘어짐은 연출 장면입니다. 같은 자세 입력에 두 규칙을 적용한 [기존 판정 기록](../outputs/alert-playback.json)에서 가림이나 프레임 누락을 추가하지 않은 5 Hz 조건을 사용합니다. 회색 빗금은 모델이 판정을 보류했거나 사람이 판독하기 어렵다고 기록한 부분입니다. 내려가는 동작이 끝나도 자세 신호가 이어질 수 있습니다. 충격 시점과 바닥에 머문 시간은 확인할 수 있을 때 따로 기록합니다.

<a href="https://aetherion-dt.github.io/aetherion-edge-vision/annotation.html?lang=ko&clip=paver&tick=8&reveal=1#anWorkspace"><img src="images/annotation/phone.ko.jpg" width="316" alt="휴대전화 너비로 설정한 Chrome에서 도로 포장 영상 0.40초를 4배 확대한 화면. Alexis Jazz, CC BY 4.0."></a>

공개 페이지는 선택한 영상, 공개 미리보기와 [미리 계산한 신호](../outputs/practice-signals.json)를 불러옵니다. 구간을 짝짓는 계산은 이 기기에서 합니다. **이 페이지에서 모델을 실시간으로 돌리지는 않습니다.** 직접 추론하려면 [브라우저 실행 화면](https://aetherion-dt.github.io/aetherion-edge-vision/focus.html?lang=ko&sample=bridge&at=9&slot=1)을 이용하세요. 연습 페이지에서는 비공개 원본을 열 수 없습니다.

### 비교표 읽기

발췌본은 초당 20프레임입니다. 네 프레임마다 한 번씩 관측하고 각각 200 ms 또는 영상 끝까지로 표시합니다. 표본 시각 버튼을 누르면 해당 프레임으로 이동합니다. 표본 사이의 점선은 최대 150 ms 전 위치입니다. 두 확대 화면에는 똑같은 영역을 담았습니다. 배율을 바꿔도 모델을 다시 실행하지 않습니다.

- 막대에는 실제 관측값을 표시합니다. 비교할 때는 신호 사이의 공백이 300 ms 이하면 하나로 합칩니다. 두 구간의 합집합에서 교집합이 차지하는 비율이 0.30 이상이어야 한 쌍이 됩니다. 한 구간은 한 번만 사용합니다. 쌍의 수가 가장 많은 조합 중 겹침 비율의 합이 가장 큰 것을 고릅니다.
- 짝지은 구간마다 AI 신호 시작 시각에서 사람이 표시한 시작 시각을 뺀 뒤 중앙값을 구합니다. 음수면 AI 신호가 먼저 나왔다는 뜻입니다. 계산이나 전송에 걸린 시간은 포함하지 않습니다. 짝이 없으면 시작 차이도 비워 둡니다.
- 선택한 종류에 판독하기 어려운 구간이나 영상 밖으로 이어지는 사건이 있거나 검토 전체에 추가 확인이 필요하면 비교 수치를 보류합니다. 해당 종류의 기록이 없으면 명시적으로 빈 기록을 제출한 경우에만 비교합니다. **직접 표시한 연습 구간과의 비교입니다. 실제 안전 판정, 긴급 경보, 개인별 근무 평가에는 사용하지 마세요.**

## 비공개 원본을 독립적으로 검토하기

[검증하고 확정한 등록부](../research/field-intake.ko.md)에서 시작합니다. 외부와 동기화하지 않는 별도 작업 공간에서 같은 커밋을 유지하고 최신 보안 패치가 반영된 Python과 FFmpeg를 사용하세요. 양식은 배정된 구간만 표시하지만 원본 파일 자체를 다른 플레이어로 여는 것까지 막을 수는 없습니다. **원본 전체에 접근할 권한이 있는 사람**만 검토하세요. 비공개 자료는 공개 데모, 이슈나 저장소에 올리지 않습니다.

아래에서 `example`은 연구 코드, `1`은 첫 번째 등록 행입니다. 두 독립 검토자에게 이 연구에서만 쓰는 서로 다른 임의의 소문자 16진수 16자리 코드를 배정하고 `REVIEWER_A`와 `REVIEWER_B`에 각각 설정합니다. 코드와 담당자의 대응표는 관리자만 보관합니다. 한 번에 한 명의 관리자만 같은 장부를 수정하세요.

```sh
python3 research/blind_review.py status example
python3 research/blind_review.py assign example 1 primary "$REVIEWER_A"
python3 research/blind_review.py assign example 1 second "$REVIEWER_B"
python3 research/blind_review.py status example
```

- 검토자에게는 `work/field/example/blind/forms/`의 본인용 HTML과 확인된 원본만 허용된 비공개 방식으로 전달합니다. HTML 파일을 디스크에서 직접 여세요. 서버가 필요 없고 모델과 다른 사람의 답이 들어 있지 않습니다. 원본은 8 MiB 단위로 대조하고 소리는 끕니다. 브라우저가 Web Crypto와 영상 프레임 표시 시점을 알려 주는 기능을 지원해야 합니다. 코덱이나 재생 시각, 화면 방향을 확인할 수 없으면 원본을 보존하고 별도로 점검하세요.
- [기록 기준](../research/annotation-policy.json)에 따라 원본의 화면 표시 시각을 밀리초로 사용합니다. 시작 시각부터 끝 시각 직전까지가 한 구간입니다. 높이는 그 안의 한 프레임에서 측정합니다. 안전모 관련 항목은 머리, 동작은 화면에 보이는 인체, 나머지는 대상이 보이는 영역을 기준으로 삼습니다. 정확히 잴 수 없으면 비워 둡니다.
- 구간 전체를 독립적으로 검토했음을 확인하고 JSON을 배정된 이름 그대로 `blind/returns/`에 보관합니다. 답안에는 영상이나 자유 입력 문장이 들어 있지 않습니다. 동의와 접근 권한, 예측 비공개 여부, 검토자 간 독립성은 관리자가 실제로 확인해야 합니다.
- `status`로 남은 검토를 확인합니다. 모호한 모든 사례와 각 그룹에서 미리 선정한 표본은 두 번째 독립 검토가 필요합니다. 두 답이 다르면 제3의 검토자 코드에 `resolution`을 배정하고 판단 근거를 `blind/notes/<ticket>.txt`에 비공개로 남깁니다. 처음 배정한 양식과 두 답안을 그대로 보관합니다. 집계 기록에는 판단 근거의 해시만 들어갑니다.

```sh
python3 research/blind_review.py assemble example
python3 research/blind_review.py assemble example --install
python3 research/field_intake.py finalize example
python3 research/blind_review.py audit example
```

첫 명령은 파일을 변경하지 않고 점검합니다. 설치할 때는 빈 원본을 백업하고 수정하지 않은 빈 양식만 채웁니다. 마지막 감사 단계에서 장부로부터 결과를 다시 만듭니다. 답안과 양식이 맞지 않거나 양식이 바뀐 경우, 한 사람이 두 역할을 맡거나 연습 파일이 섞인 경우, 의견 차이가 해소되지 않은 경우에는 완료할 수 없습니다. 최종 판단이 불확실한 시간은 무사건 시간으로 인정하지 않습니다.

## 재현과 시험

Python 3.12와 libx264를 지원하는 FFmpeg를 사용하세요. 브라우저 시험에는 Node와 `playwright-core`, 그 버전과 호환되는 시스템 Chrome 및 WebKit이 필요합니다. 두 번째 명령 묶음은 별도 터미널에서 실행합니다. 캡처 폴더명을 지정하면 `work/` 아래에 새로 만듭니다. 답이 입력되지 않은 공개 장면만 캡처합니다.

```sh
python3 -m unittest test_annotation
node research/check-intervals.cjs
python3 quickstart.py --no-open --port 8787
```

```sh
node research/check-annotation.cjs http://127.0.0.1:8787/ annotation-shots
ENGINE=webkit node research/check-annotation.cjs http://127.0.0.1:8787/
```

CPU에서 다시 계산하려면 먼저 가중치 6개의 이용 조건을 확인하세요. 측정 환경은 NumPy 2.2.6, OpenCV 4.12.0, ONNX Runtime 1.32.0입니다. 첫 명령에서 버전을 고정한 가중치를 내려받습니다. 생성기는 오프라인에서 실행하며 기존 자세 판정 파일을 재사용합니다. 새 파일명을 지정하세요. 실행 환경이나 영상 디코더가 다르면 수치가 달라질 수 있습니다.

```sh
python3 - <<'PY'
from research.compare_data import download, CACHE
import json
from pathlib import Path
pins = json.loads(Path("browser-models.json").read_bytes())
for key in ["fire", "smoke", "vehicle", "newcar", "ppe", "newppe"]:
    url, digest = pins[key]
    download("https://huggingface.co/"+url, CACHE/(key+".onnx"), digest)
PY
python3 research/practice_signals.py work/practice-local.json
cmp work/practice-local.json outputs/practice-signals.json
```

Mac 한 대의 Chrome 159와 WebKit 26.4에서 가변 프레임 간격의 합성 시험 영상을 사용했습니다. 첫 프레임과 마지막 프레임 중간에서 구간이 잘리는 조건을 포함해 각각 56번 실제 프레임 번호를 확인했습니다. 시간 구간 7,921가지 조합에서 모든 짝을 대입한 결과와도 일치했습니다. 소프트웨어와 시각 처리를 점검한 결과입니다. 이번 예시에 새 현장 검토 결과는 포함하지 않았습니다.

## 출처와 공개 범위

[발췌본 목록](../media/provenance.json)에 원본별 발췌와 크기 조정, 음소거, 인코딩 변경을 기록했습니다. 위 이미지는 영역 확대, 상자 또는 시간 막대를 표시한 실제 Chrome 화면입니다. 주차장 화재는 Marius Nilsen의 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 영상이고 도로 포장은 Alexis Jazz의 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 영상입니다. 재사용할 때 출처와 변경 내용을 유지하세요. [CC0](https://creativecommons.org/publicdomain/zero/1.0/)와 퍼블릭 도메인은 표에서 구별했습니다.

[프로젝트 코드 · Apache-2.0](../LICENSE) · [영상과 모델 이용 조건](../media/SOURCES.ko.md) · [가중치 버전과 해시](../browser-models.json) · [신호 생성기](../research/practice_signals.py) · [오프라인 양식](../research/blind_review.py)

안전모·차량 모델 카드에는 AGPL-3.0, 불꽃·연기 모델 카드에는 MIT가 표시돼 있습니다. 학습 자료 출처와 기반 모델 이용 조건은 별도 확인이 필요합니다. 이번 공개물에 검출기 가중치는 포함하지 않았습니다.
