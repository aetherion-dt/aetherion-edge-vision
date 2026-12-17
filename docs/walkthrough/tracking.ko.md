# 가림과 시점 변화 속에서 사람 추적하기

[English](tracking.md) · **한국어** · [日本語](tracking.ja.md)

[← 프로젝트 개요](../../README.ko.md)　·　[데모 찾기 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko)　·　실험 안내 4 / 7

연구용으로 공개한 예시입니다. 실제 안전 판정에 사용하지 마세요. 명령어는 저장소 최상위에서 실행합니다.

## 같은 상자에 두 가지 시간 간격을 적용하면?

긴 공백을 마지막에 두었다가 처음으로 옮겨 보세요. 24번에서 일정 간격을 기록된 간격으로 바꾸면 정답 수가 앞의 경우 **55쌍에서 49쌍**, 뒤의 경우 **57쌍에서 60쌍**이 됩니다. 공백을 옮기면 입력 이미지도 달라지므로 각 조건 안에서 비교하세요. 아래 표에서 ARC-SORT를 고르면 ARC-SORT와 기록 간격을 쓴 UT가 맞힌 수는 전체 279쌍에서 88쌍과 49쌍, 둘 다 시작한 66쌍에서는 47쌍과 49쌍입니다.

[두 시간축 비교하기 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/bands.html?lang=ko&study=elapsed&cam=24&pace=early&mask=1&step=3&rule=arc)　·　[실험 조건과 재현 방법](../elapsed.ko.md)

## 원거리에서 무엇이 잘 보이지 않을까요?

[물류센터·철도 작업장·공항 통로·주차장을 함께 열고](https://aetherion-dt.github.io/aetherion-edge-vision/dispatch.html?clip=distance&lang=ko) **AI 시작**을 누르세요. 기둥 뒤에서 다시 나타나는 작업자를 찾아보세요. 주차장에서는 그늘과 햇빛 아래의 차를 비교해 보세요. 공항은 이동하면서, 주차장은 드론이 한곳에 머물며 촬영했습니다. 네 영상은 각각 8초마다 처음부터 재생됩니다. [영상 한 편씩 살펴보기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ko)

[![물류센터에서 일부 가려진 작업자, 철도 작업장, 공항 무빙워크, 상공에서 본 주차장을 담은 라이브러리 화면](../images/cadence/distance.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?set=distance&lang=ko)

*원본 4편에서 발췌한 프레임을 축소한 실제 라이브러리 화면.* [domdomegg · ŠJů, Wikimedia Commons · Frank Vincentz · Lukas Sevcik · CC BY-SA 4.0](../../media/SOURCES.ko.md#distance)

**줄여 보면 안전모는 몇 픽셀일까요?** SARD v1의 주석을 너비 640픽셀로 환산하면 안전모 높이 중앙값이 **7.67픽셀**입니다. 주석 2,245,512개 중 8픽셀 미만인 비율은 50.94%입니다. 아래쪽 끝 픽셀까지 세면 46.22%로 달라집니다. 같은 대상을 여러 프레임에 걸쳐 표시한 주석도 포함합니다. [너비와 집계 기준 바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/inputs.html?view=scale&width=640&limit=8&lang=ko) · [계산 가정과 자료](../input-resolution.ko.md)

<details>
<summary><strong>무엇을 새 평가에 쓸 수 있을까요?</strong></summary>

[생산시설 자료의 MP4 항목 691개](https://data.mendeley.com/datasets/xjmtb22pff/1)를 배포처의 SHA-256으로 묶으면 658개입니다. 이 중 9개는 학습·시험 폴더 양쪽에 있습니다. 같은 장면이나 참여자가 겹치는지 별도로 확인해야 합니다. **이번에 독립 평가용으로 등록한 영상은 0편**입니다.

[![고유 해시 658개와 두 폴더에 공통인 해시 9개를 보여 주는 데이터 목록 화면](../images/field-intake/candidates.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko#field-check)

[집계 방식 바꾸기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko#field-check) · [등록·분리·독립 검토 절차](../../research/field-intake.ko.md)

**20초짜리 영상이 0.02초로 계산된 이유는?** 평균 프레임률로 계산한 시간과 영상에 기록된 시각을 비교해 보세요. 타임랩스를 포함한 원본 9개의 시간을 검증했습니다. 원본 이미지를 공개하거나 AI 분석을 하지는 않았습니다.

[![원본 9개 시간 정보 비교](../images/source-clock/airport.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=walkway&using=avg#source-clock)

[**시각표 비교하기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=walkway&using=avg#source-clock)　·　[간격이 길어진 순간](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=factory4&using=avg&packet=21#source-clock)　·　[제외한 타임랩스](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=park&using=avg#source-clock)　·　[검증 방법과 출처](../source-clock.ko.md)

**표시 시각이 뒤섞이면 영상이 손상된 걸까요?** 굴착 공사 영상 42편 중 40편에서 파일 순서와 표시 순서가 달랐지만, 모두 표시 시각 검사를 통과했습니다. 패킷이 손상된 영상은 나머지 2편이었습니다. 그중 한 편은 시각 정보도 정상이었습니다.

[![패킷 검사와 제외 기준](../images/streams/order.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&archive=0&frame=4#field-streams)

[합성 예시로 표시 순서 확인 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&archive=0&frame=4#field-streams) · [패킷 검사와 제외 기준](../field-streams.ko.md)

<!-- scene-audit -->
산업현장 장면표에서 이미지 수를 기재하고 사람이 두 명 이상인 행은 **68개**였습니다. 캠퍼스 자료에서는 배포처의 예외 목록을 적용하고 남은 카메라 파일 **35개 중 19개**에서 사람 항목 두 개 이상과 자동차 항목의 시간이 겹쳤습니다. 원본 검토 순서를 정하는 데 쓰는 수치입니다. 독립 평가에 새로 등록한 영상은 **0편**입니다.

[화면에서 직접 확인](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0#source-audit) · [집계 방법과 출처](../../research/scene-audit.ko.md)
<!-- /scene-audit -->

<!-- construction-labels -->
사진과 주석 12,135쌍을 대조했습니다. 모든 상자가 화면 안에 있고, 높이가 사진의 1/9 이하인 인물 상자가 두 개 이상인 사진은 9개 장면에서 178장이었습니다. 이 중 100장이 한 장면에 몰려 있었습니다. [경계 조건 바꿔 보기](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&place=both&campus=all&limited=0&edge=strict#source-audit) · [작게 찍힌 사람이 둘 이상으로 표시된 사진은 몇 장일까요?](../../research/site-labels.ko.md)
<!-- /construction-labels -->

</details>

<!-- field-pair -->
## 두 카메라와 산업현장 9개 장면

[**두 카메라 비교 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)　·　[**산업현장 9개 장면 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0)　·　[양쪽 모두 2회 추론 · 좌우 절반 → 중앙 겹침](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=halves-squares&t=180)

공통 타임라인에서 15초 동안의 두 화면을 나란히 봅니다. 분할선을 켜거나 브라우저에서 모델을 실행하고 경계선을 밀어 두 방식의 검출을 비교해 보세요. 미리보기는 초당 1장입니다. 아래 사전 측정은 원본을 사용했습니다.

[![축소한 두 화면에서 WASM으로 직접 추론하고 경계선으로 두 조건의 검출 상자를 비교하는 화면](../images/field-pair/campus-actual.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/campus.html?lang=ko&model=scale&cut=0.35&subset=small&pair=full-squares&t=180)

표에는 전체 화면 → 중앙 겹침 순으로 작은 상자 일치 수를 표시했습니다. 빗금 뒤는 작은 주석 상자 수입니다. 점수 하한은 0.35이고 중앙 겹침은 사진당 한 번 더 추론합니다.

| 모델 | 캠퍼스 · 17 | 캠퍼스 · 24 | 산업현장 |
| --- | ---: | ---: | ---: |
| YOLO11n | 0 → 5 / 37 | 5 → 19 / 45 | 6 → 12 / 21 |
| YOLO26s | 4 → 8 / 37 | 17 → 30 / 45 | 8 → 14 / 21 |
| RT-DETRv4-S | 17 → 19 / 37 | 27 → 37 / 45 | 13 → 14 / 21 |

두 방식 모두 두 번씩 추론하면 어떨까요? YOLO26s에서 좌우 절반을 중앙이 겹치게 바꾸자 일치 건수가 17번에서는 7건에서 8건으로 늘고, 24번에서는 31건에서 30건으로 줄었습니다. 24번의 RT-DETRv4-S는 두 방식 모두 37건이었지만 한쪽에서만 찾은 상자가 서로 3개씩 있었습니다.

두 카메라는 한 장소에서 연출한 장면을 찍었습니다. 같은 사람이 여러 번 등장할 수 있습니다. 산업현장 열은 장면별 사진 한 장을 사용하고 사진 자체는 공개하지 않습니다. 개인별 안전모 정답이 없어 착용 여부나 현장 성능을 판단할 수 없습니다.

**안전모 신호는 추론 전에 표시한 장면에만 나왔습니다.** 점수 하한 0.35에서 중앙을 겹쳐 나누면 작은 상자 21개 중 착용 신호만 나온 상자는 YOLO11n PPE가 3개, YOLO26s PPE가 1개였습니다. 표시한 세 장면을 빼면 전체 화면과 중앙 겹침 모두에서 두 모델이 남은 15개 상자에 연결한 착용·미착용 신호는 0건이었습니다. 신호가 없을 때는 착용 여부를 판단할 수 없습니다.

[84개 조합 살펴보기](https://aetherion-dt.github.io/aetherion-edge-vision/worksite.html?lang=ko&view=squares&cut=0.35&scope=small&scene=0#ws-recheck) · [두 카메라 비교 · 실험 방법과 결과](../two-views.ko.md) · [산업현장 9개 장면 · 실험 방법과 결과](../site-trial.ko.md) · [원본 출처와 변경 내용](../../media/SOURCES.ko.md#field-pair-credits)
<!-- /field-pair -->

<!-- prior-history -->
## 직전 화면을 쓰면 추적이 얼마나 달라질까요?

[F2C24 · 03:08](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) · [F2C17 · 03:12](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) · [직전 1장 → 직전 5장](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=184&pair=3) · [실험 방법과 전체 표](../prior-history.ko.md)

**사전 측정** · A는 첫 검출 결과의 복사본을, B는 0.2초 전의 실제 검출 결과를 한 번 더 받습니다. YOLO26s와 ByteTrack을 사용했고 화면 중앙을 겹쳐 나눴습니다. 마지막 관측 간격이 800ms가 되도록 중간 검출을 뺐습니다.

<picture>
  <source media="(max-width: 600px)" srcset="../images/prior-history/phone.ko.jpg">
  <img src="../images/prior-history/compare.ko.jpg" alt="24번 카메라의 ByteTrack 입력 시점과 전체 27쌍 중 11쌍, 12쌍이 맞은 두 조건">
</picture>

| 카메라 | 전체 쌍 | 양 끝 검출 | 시작 번호 · A → B | 일치 · A → B | 일치 · 직전 5장 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=0) | 29 | 5 | 5 → 2 | 2 → 1 | [0](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=192&pair=3) |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0) | 27 | 17 | 17 → 13 | 11 → 12 | [16](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=3) |

한 카메라에서 1쌍이 늘고 다른 카메라에서 1쌍이 줄었습니다. 카메라별로 차이가 난 한 구간을 빼면 나머지 12개에서 총 차이는 0입니다. 이 장면에서 관측을 인위적으로 뺀 결과입니다. [추적기 6종과 시작 조건 5개 비교](https://aetherion-dt.github.io/aetherion-edge-vision/prefix.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0)에서 35,100행을 확인할 수 있습니다.
<!-- /prior-history -->

<!-- tracker-start -->
## 첫 입력을 두 번 주면 왜 추적 결과가 달라질까요?

[추적기 6종 비교](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) · [실험 방법과 대조 조건](../tracker-start.ko.md) · [추적 실험 전에 공개한 방법 · ef9adfb](https://github.com/aetherion-dt/aetherion-edge-vision/blob/ef9adfb3cc7ca87616d1ca04a3f832999d1576da/research/association-plan.json)

**시작 조건을 바꿔 미리 측정한 실험입니다.** 일부 추적기는 새로 발견한 상자를 다음 관측에서 확인하고 번호를 붙입니다. 1초 구간마다 초기화할 때 첫 순간에 번호를 받을 수 있는지와 그 번호가 기대한 상자까지 이어지는지를 나눠 봤습니다.

<picture>
  <source media="(max-width: 600px)" srcset="../images/tracker-start/phone.ko.jpg">
  <img src="../images/tracker-start/compare.ko.jpg" alt="첫 입력을 한 번 쓴 경우와 두 번 쓴 경우의 ByteTrack 결과 및 추적기 6종 비교 화면">
</picture>

같은 연출 장면을 찍은 두 카메라에 동일 인물이 여러 번 등장할 수 있습니다. 주요 조건은 YOLO26s, 중앙이 겹치는 두 영역, 마지막 관측 간격 800 ms입니다. 표는 17번의 32쌍과 24번의 29쌍에서 기대한 상자에 연결된 수를 보여 줍니다. 검출을 놓치거나 시작 번호를 받지 못한 쌍도 분모에 포함합니다.

첫 검출을 1회 → 2회 제공한 순서입니다. 같은 입력을 한 번 더 주는 인위적 조건이라 사진이나 움직임 정보가 늘지 않습니다. 대신 추적 시작 상태, 유지 횟수, 필터 상태가 달라질 수 있습니다. 시작 시점의 0만으로 검출 실패나 장기 추적 성능을 판단하기 어렵습니다.

| 추적기 | F2C17 · n = 32 | F2C24 · n = 29 |
| --- | ---: | ---: |
| [자체 복구 규칙](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=recovery&t=180) | [8 → 8](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=recovery&t=180) |
| [SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 1](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) | [0 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=SORTTracker&t=180) |
| [ByteTrack](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) | [0 → 12](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180) |
| [OC-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) | [0 → 10](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=OCSORTTracker&t=180) |
| [BoT-SORT](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) | [7 → 7](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=BoTSORTTracker&t=180) |
| [C-BIoU](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [2 → 2](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=17&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) | [8 → 9](https://aetherion-dt.github.io/aetherion-edge-vision/tracker.html?lang=ko&view=24&model=scale&layout=squares&omit=3&method=CBIoUTracker&t=180) |

**24번 카메라**에서 ByteTrack은 두 조건 모두 29쌍 중 18쌍의 양 끝에 검출이 있었습니다. 한 번만 입력했을 때는 이 18쌍에 시작 번호가 없었고, 같은 입력을 한 번 더 주면 18쌍 모두 시작 번호를 받아 12쌍이 올바르게 이어졌습니다. 자체 규칙은 두 조건 모두 8쌍이었습니다. 자체 규칙과의 일치 건수 차이는 −8에서 +4로, 17번에서는 −2에서 0으로 바뀌었습니다.
<!-- /tracker-start -->

<!-- one-second -->
## 0.8초 동안 관측이 끊겨도 같은 사람을 다시 찾을까요?

[1초 추적 비교 열기](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) · [실험 방법과 결과 보기](../one-second.ko.md) · [F2C24 · 800 ms](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180)

**사전 측정 결과입니다.** 연출 영상을 계속 촬영한 상태에서 추적기에 전달하는 중간 관측만 인위적으로 뺐습니다. 실제 가림에 대한 평가에는 별도 영상이 필요합니다.

<picture>
  <source media="(max-width: 600px)" srcset="../images/continuity/phone.ko.jpg">
  <img src="../images/continuity/compare.ko.jpg" alt="17번 카메라의 0.8초 공백 시험. 생략한 관측 세 개와 다섯 가지 연결 방식의 결과를 보여 주는 실제 화면">
</picture>

17번의 32쌍과 24번의 29쌍에는 같은 사람이 여러 번 등장할 수 있습니다. 추적기는 1초마다 초기화합니다. 사전에 정한 주요 비교는 YOLO26s, 중앙이 겹치는 두 영역, 양 끝 점수 하한 0.35, 관측 간격 0.8초입니다. 첫 번째 수치 열은 양 끝에서 모두 검출된 쌍을, 다음 세 열은 주석과 일치한 연결을 셉니다. 네 열 모두 검출을 놓친 쌍까지 분모에 포함합니다.

| 카메라 | 양 끝 검출 | 속도 예측 | 공백 후 복구 | 양방향 확인 |
| --- | ---: | ---: | ---: | ---: |
| [F2C17](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 5/32 | 0/32 | 2/32 | 1/32 |
| [F2C24](https://aetherion-dt.github.io/aetherion-edge-vision/continuity.html?lang=ko&view=24&model=scale&layout=squares&omit=3&policy=recovery&t=180) | 18/29 | 0/29 | 8/29 | 5/29 |

**사선 칸을 먼저 보세요.** 속도 예측은 마지막 관측 뒤 610 ms가 지나면 연결을 끊습니다. 공백이 800 ms이면 이 열의 값은 항상 0입니다. 복구 방식은 한도를 950 ms로 늘리고 연결 기준도 함께 바꿉니다. 유지 시간을 늘린 효과만 따로 측정할 수는 없습니다.

- F2C17 · 속도 예측에 복구 기능을 더했을 때 일치한 연결 수의 변화는 **+2**, 다른 주석 상자로 이어진 건수의 변화는 **0**입니다. 역순으로도 확인하면 일치한 연결 1건이 남고, 제안했던 연결 1건을 보류합니다.
- F2C24 · 속도 예측에 복구 기능을 더했을 때 일치한 연결 수의 변화는 **+8**, 다른 주석 상자로 이어진 건수의 변화는 **0**입니다. 역순으로도 확인하면 일치한 연결 5건이 남고, 제안했던 연결 3건을 보류합니다.
<!-- /one-second -->

<!-- parking-aerial -->
## 주차장 사진을 둘로 나누면 사람을 더 찾을까요?

세 모델에 **촬영분마다 첫 사진 한 장씩, 같은 11장**을 입력했습니다. 주차장 한 곳에서 촬영한 사진에 표시된 사람 상자 177개와 자동차 상자 679개가 기준입니다. 여러 장에 같은 사람과 차가 나올 수 있습니다. 웹에서는 사전 추론 결과만 표시합니다. 사진을 불러오거나 브라우저에서 모델을 실행하지 않습니다.

[![전체·좌우·중앙 겹침·9분할의 재현율, 정밀도, 오탐과 장당 처리 시간을 보여 주는 실제 비교 화면](../images/parking-aerial/compare.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1)

| 모델 | 정탐 / 177 | 재현율 | 오탐 | 추가 / 놓침 | 증가 / 동일 / 감소 | 장당 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [YOLO11n](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1) | 1 → 24 | 0.6% → 13.6% | 2 → 8 | 23 / 0 | 5 / 6 / 0 | 23.0 → 46.5 |
| [YOLO26s](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=scale&target=person&cut=0.35&view=squares&still=1) | 18 → 51 | 10.2% → 28.8% | 9 → 24 | 34 / 1 | 8 / 3 / 0 | 44.0 → 88.9 |
| [RT-DETRv4-S](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=rtv4&target=person&cut=0.35&view=squares&still=1) | 51 → 81 | 28.8% → 45.8% | 44 → 51 | 33 / 3 | 11 / 0 / 0 | 78.3 → 157.2 |

화살표는 전체 화면에서 중앙 겹침으로 바꾼 결과입니다. 추가와 놓침은 두 방식 중 한쪽만 맞힌 주석 상자 수입니다. 증가·동일·감소는 정탐 수가 늘거나 같거나 줄어든 사진 수입니다. 사진이나 예측을 보고 고르지 않고 11장을 모두 넣었습니다.

신뢰도 기준을 0.35로 두고 사진마다 두 번씩 추론했습니다. 중앙을 겹치자 세 모델 모두 단순 좌우 분할과 비교해 사람 정탐 수가 같거나 1개 줄었습니다. 반면 자동차 정탐 수는 같거나 늘었고, 11장을 통틀어 오탐은 20~28개 줄었습니다. 분할한 영역의 모양도 함께 바뀌었습니다.

[96개 조합 비교하기](https://aetherion-dt.github.io/aetherion-edge-vision/parking.html?lang=ko&model=vehicle&target=person&cut=0.35&view=squares&still=1) · [연구 방법과 전체 표](../parking-aerial.ko.md) · [입력 매니페스트](../../outputs/aerial-inputs.json) · [JSON](../../outputs/aerial-study.json)
<!-- /parking-aerial -->

---

[← 낙상 판정의 시점과 구간](falls.ko.md)　·　[네 채널의 갱신 간격 측정 →](channels.ko.md)
