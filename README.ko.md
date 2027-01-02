# Aetherion Edge Vision

[English](README.md)　·　**한국어**　·　[日本語](README.ja.md)

**25초 영상으로 보기:** [AI가 두 손을 찾았다는데, 왼손은 어디로 갔을까?](https://www.youtube.com/shorts/wUpR6jIPyIU)　·　[English](https://www.youtube.com/shorts/Qqx1u2SXpvo)　·　[日本語](https://www.youtube.com/shorts/HOsMqemLnFU)

[**오른쪽 앞에서 사라진 자전거, 어디로 갔을까요?**](https://vision.atrn.ai/street/?lang=ko) 2.2초 뒤의 장면을 돌려 보고 후방 영상과 대조해 보세요. 라이다를 함께 쓰면 위치 추정이 어떻게 달라지는지도 볼 수 있습니다.

## 로봇이 막대를 떨어뜨렸을까요, 처음부터 못 잡았을까요?

[**첫 시도**](https://vision.atrn.ai/handling.html?lang=ko#miss)에서 검은 막대가 어디 있는지 보세요. AI는 두 손가락 사이에 막대가 있다고 판단했지만, 실제로는 오른쪽 손가락 바깥에 있습니다. **0.4초 뒤**에는 두 손끝만 맞닿고 인식 점수는 **92점에서 3점**으로 떨어집니다. **다시 잡기**를 누르면 이번에는 막대가 손가락 사이에 끼어 함께 올라옵니다.

[![로봇 손목에 달린 카메라로 본 막대와 같은 시점에 측정한 깊이, 부품 인식 점수와 손가락 간격의 변화](docs/images/handling.ko.jpg)](https://vision.atrn.ai/handling.html?lang=ko#miss)

실험실과 물류센터에서 기록한 **사례 26건**을 작업별로 살펴보세요.

| 작업 | 직접 확인해 볼 내용 |
| --- | --- |
| [부품 조립](https://vision.atrn.ai/handling.html?lang=ko#roll) | 두 카메라의 영상과 깊이 측정값을 비교해 로봇이 언제 부품을 놓쳤고, 부품이 어디까지 굴러갔는지 확인하세요. |
| [포장 검사](https://vision.atrn.ai/handling.html?lang=ko#carton) | 상자에서 떨어진 조각과 뒤쪽 운반함의 움직임을 2D 화살표로 구분해 보세요. |
| [선반 정리](https://vision.atrn.ai/handling.html?lang=ko#fall) | 책이 떨어졌는데도 경보가 울리지 않았습니다. 감지 기준을 바꾸고 [옆 책이 밀려난 장면](https://vision.atrn.ai/handling.html?lang=ko#neighbour)과 비교해 보세요. |
| [창고 적재](https://vision.atrn.ai/handling.html?lang=ko#tin) | 72,652건 중 점검할 비율을 정하세요. 상위 10%를 보면 실패한 작업 3,342건을 찾지만 6,877건은 놓칩니다. |
| [로봇 경로](https://vision.atrn.ai/handling.html?lang=ko#pouch) | 사진 세 장에서 노란 봉투가 밀린 방향을 찾고 로봇팔과 밀판이 움직인 경로를 3D로 돌려 보세요. |

AI가 두 손가락 사이에 부품이 있다고 판단할수록 인식 점수가 높아집니다. 실제로 부품을 들어 올렸는지는 이어지는 영상에서 확인해야 합니다. 경보와 순위는 미리 계산했고, 원인에 대한 설명과 점검 방법은 해당 장면을 검토해 작성했습니다. 로봇 경로 사례의 사진 세 장과 이동 좌표는 같은 작업에서 얻었습니다. 다만 사진마다 정확히 어느 시점의 좌표에 해당하는지는 알 수 없습니다.

<sub>화면 예시 · REBOOT · Nana Yaw Owusu Ofori-Ampofo, Samira Ebrahimi Kahou, Joseph Thekinen · 손목 영상 발췌 및 분석 영역 표시 · [원본과 이용 조건](media/SOURCES.ko.md) · [분석 방법과 재현 절차](research/handling/README.md)</sub>

## 모퉁이 너머의 사람을 먼저 본 카메라는 어느 쪽일까요?

[![로봇이 모퉁이로 다가갈 때 두 카메라에 찍힌 같은 순간](media/previews/field-corner.jpg)](field-view/README.md)

로봇 앞에는 벽만 보입니다. 다른 카메라에는 모퉁이로 다가오는 사람이 보입니다. 로봇 화면에 사람의 몸이 처음 보일 때 멈춰 보세요. 두 번째 카메라를 돌리면 이번에는 복도 어디가 보이지 않을까요? 시카고 드론 영상에서는 고가도로 아래로 사라진 차가 다시 나타나더라도 같은 차량인지 확인할 수 없는 구간을 따로 표시합니다.

**로비 횡단**에서 고정 카메라와 가상 로봇이 보행자를 보는 시점을 비교해 보세요. **출발 비교**를 누르면 실제 보행 경로는 그대로 두고 로봇만 늦게 출발시킬 수 있습니다.

[시부야 영상](https://vision.atrn.ai/field-view/?site=tokyo&lang=ko&at=0.7&focus=P01#crowd)에서 **3명 연속 추적**을 눌러 보세요. P01을 선택하고 전체 화면을 분석하면 같은 사람이 연속 두 표본에서 자세를 보인 횟수가 37회에서 45회로 늘어납니다. 분석 요청 수는 두 방식 모두 144회입니다. 이 비교로 관절의 위치 정확도는 알 수 없습니다.

**시부야 횡단보도**에서 **군중 속 3D 동작**을 열고 한 사람을 골라 보세요. 영상에서 팔짱을 낀 모습이 옆에서 보면 어떨까요? 3.1초에 두 사람이 겹치면 관절 위치를 확신하기 어려워 위치만 표시합니다. [자세를 표시하는 기준과 처리 시간](field-view/SOURCES.md#shibuya-pose-comparison)

**송도 교차로**에서 **보도 확대**를 누르고 5.7초로 옮겨 보세요. 드론에서 가려진 가상 배송로봇이 지상 카메라에서는 보입니다. 속도 그래프를 누르면 같은 시각에 해당 차량이 어디에 있었는지도 확인할 수 있습니다. [영상과 차량 기록, 가정한 조건](field-view/SOURCES.md#songdo-junction)

**버스 정류장**에서 9.9초에 카메라 B를 승강장 안으로 바꿔 보세요. 지붕에 가렸던 승객이 보입니다. **시옹 옥상**에서는 카메라 높이를 6m 높였을 때 어느 지붕 너머까지 보이는지 단면으로 확인할 수 있습니다. [정류장 영상](field-view/SOURCES.md#mutc-bus-shelter) · [옥상 사진과 측량 자료](field-view/SOURCES.md#sion-rooftop)

‘실내 드론’에서 51.96초에 멈춰 보세요. 두 카메라에 드론이 한 대씩 보이지만 서로 다른 기체입니다. ‘4대 전체’를 선택하면 각 기체의 위치를 계산해 모션캡처 기록과 대조할 수 있습니다. [실내 비행 기록과 측정 방법](field-view/SOURCES.md#four-camera-drone-recording)

**드론과 지게차**에서 운전석 지붕이 나무에 가려지는 순간을 찾으세요. **고정물**로 바꾸면 제자리에 서 있는 주황색 통이 [화면에서 329픽셀 움직이는 이유](field-view/SOURCES.md#dortmund-entrance-plaza)를 확인할 수 있습니다.

**배송 로봇**에서 [탈린의 횡단보도](field-view/SOURCES.md#tallinn-crossing)를 확인하세요. **가림 확대**를 누르면 신호등 기둥과 보행자 뒤로 로봇이 가려진 두 순간을 한 프레임씩 비교할 수 있습니다. A는 촬영본, B는 모의 화면입니다.

[차량 주변 3D](field-view/README.md#around-the-car) · 차량이 자전거를 추월하는 순간, 옆 카메라에서 사라진 자전거는 어느 화면에 보일까요? [FZI-AURA 주행 기록](field-view/SOURCES.md#a-car-with-eight-cameras)의 카메라 8대와 지붕 라이다 2대로 거리를 재구성했습니다. 같은 장면에서 실제 영상과 3D를 겹쳐 보고, AI가 자전거를 놓치는 순간도 확인할 수 있습니다.

[주행 장면 화풍 비교](field-view/README.md#street-in-motion)에서 경계선을 밀어 같은 자전거가 어떻게 보이는지 살펴보세요. 주행을 멈춰도 카메라는 차 주위를 돕니다. 2.2초에서 **오른쪽 뒤**를 선택하면 실제 영상과 3D 모델을 같은 각도에서 비교할 수 있습니다.

[![두 화풍으로 본 같은 거리](media/previews/field-styles-drive.jpg)](field-view/README.md#street-in-motion)

[물류창고의 사각지대](field-view/SOURCES.md#an-indoor-drone-and-a-worker) · 카메라 두 대가 촬영한 사진과 3D 장면을 겹쳐 보세요. 드론의 실제 비행 경로를 따라가며 적재함이 언제 시야를 가리는지 확인할 수 있습니다.

[광각·줌·열화상으로 본 주차장](field-view/SOURCES.md#three-lenses-on-a-drone) · **광각·줌·열화상**에서 주차된 차를 한 대 골라 다른 렌즈에도 찍혔는지 확인하세요. 보행자가 어느 화면에서 먼저 사라지는지도 비교할 수 있습니다.

[카메라 시야 분석 실행 방법](field-view/README.md) · [측정 방법과 한계, 자료 출처](field-view/SOURCES.md)

## 물건을 내려놓고 언제 손을 뗐을까요?

[첫 화면](https://vision.atrn.ai/?lang=ko)에서 주제 다섯 가지를 살펴보거나 [도마 내려놓기](https://vision.atrn.ai/motion-stage/transfer.html?lang=ko&task=return)를 바로 열어 보세요. 동작 화면 세 곳에서 왼쪽 메뉴로 이동할 수 있습니다. 화면이 좁을 때는 **☰ 전체 메뉴**를 누르세요.

[**양손으로 물건 옮기기**](https://vision.atrn.ai/motion-stage/transfer.html?lang=ko)에서 **도착**과 **손 떼기**를 번갈아 눌러 보세요. 당근 조각을 용기까지 옮긴 뒤에도 손은 잠시 그 자리에 머뭅니다. **도마 내려놓기**에서는 도마가 작업대에 닿지만, 영상이 끝날 때까지 두 손을 뗐는지는 확인할 수 없습니다.

**안착 확인**을 누르면 손이 멀어진 뒤에도 물체가 제자리에 남았는지 볼 수 있습니다. **내 기록**에서는 같은 시간에 기록한 MP4와 [3D 측정값](docs/motion-stage.md#local-3d-recordings)을 브라우저에서 분석합니다.

[![양손으로 당근을 옮기는 모습과 입체 영상에서 추정한 이동 경로, 같은 시각의 높이 그래프](docs/images/hand-transfer.ko.jpg)](https://vision.atrn.ai/motion-stage/transfer.html?lang=ko)

- [**두 사람이 겹치는 장면**](https://vision.atrn.ai/motion-stage/?clip=exchange&lang=ko)에서 겹치기 전과 다시 보일 때의 번호를 비교하세요. 사람이 보이지 않는 동안은 좌표를 비워 둡니다. **추적 대상**을 선택하면 그 사람의 손목 궤적만 볼 수 있습니다. 영상 파일의 영역 탐색에서는 각 사람을 따로 검출한 근거가 있을 때 최대 세 명의 자세를 추정합니다.
- [**가려진 손**](https://vision.atrn.ai/motion-stage/hands.html?case=2&lang=ko)에서는 처음에 양손을 한곳에서 찾았습니다. 뒤에서 왼손이 선명하게 보이는 장면을 단서로 앞부분을 다시 분석한 결과를 원래 추정과 비교해 보세요.

물건의 이동 경로는 두 카메라 영상으로 추정한 표면과 기록된 손 관절을 바탕으로 계산합니다. 접촉력은 측정하지 않습니다. 직접 연 영상과 카메라 영상은 브라우저에서 분석하며, 처음 사용할 때 Google에서 모델을 내려받습니다.

<sub>화면 예시 · Humanola, Egocentric Sample · 4번 영상 발췌 및 3D 경로 표시 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [출처, 계산 방법과 재현 절차](docs/motion-stage.md)</sub>

## USB 플러그를 놓친 순간, 손끝은 어디에 있었을까요?

[두 시도 나란히 보기](https://vision.atrn.ai/retry.html?lang=ko) · [기준 시점과 측정 방법](research/handling/README.md)

![같은 플러그를 향한 두 시도의 손목 영상과 깊이 표본](docs/images/usb.ko.jpg)

손목 카메라에서 플러그가 두 손끝의 가운데를 기준으로 얼마나 벗어났는지 살펴보세요. 손가락을 오므리는 같은 신호에서 첫 시도는 왼쪽으로 **159.5 px**, 두 번째는 오른쪽으로 **10.5 px** 차이가 납니다. 원격 조작으로 재현한 실험이며 화면에서 잰 거리를 실제 이동 거리로 환산할 수 없습니다.

## 광고가 바뀐 걸까요, 카메라가 움직인 걸까요?

[광고판 추적](https://vision.atrn.ai/signs.html?lang=ko&view=track) · [포스터 교체 비교](https://vision.atrn.ai/signs.html?lang=ko&view=switch&n=180) · [3D에서 기둥 옮기기](https://vision.atrn.ai/signs.html?lang=ko&view=block) · [측정 방법과 한계](research/signs/README.md)

[![카메라와 광고판 사이에 기둥을 세웠을 때 가리는 곳을 보여 주는 원본 사진과 3D 모형](docs/images/signs.ko.jpg)](https://vision.atrn.ai/signs.html?lang=ko&view=block)

광고 교체 화면에서 **0180번** 사진을 보세요. 안쪽 테두리를 따라간 영역은 기준 영역과 **58.0%** 겹칩니다. 바깥 틀을 기준으로 보정하면 **94.5%**까지 높아집니다. 3D에서 가상의 기둥을 옮겨 광고판의 어느 부분이 가려지는지도 확인하세요. 사진에서 보이는 면적만으로 실제 광고를 본 사람 수나 주목도를 알 수는 없습니다.

<sub>광고판 영상에 추적 결과와 가상의 기둥을 표시한 화면 · [AddArt Billboards](https://huggingface.co/datasets/vogloblinsky/addart-billboards/tree/5ed4324ced2fe163fcf9a11c7b9ffba2e5b982e7) · © Vincent Ogloblinsky · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)</sub>

## 두 모델은 같은 영상을 어떻게 볼까요?

**[현장 영상 네 편 비교하기 ↗](https://vision.atrn.ai/watch.html?lang=ko)**　주차장 영상의 6초 지점에서 YOLO26s는 두 곳, RT-DETRv4-S는 네 곳에 사람이 있다고 표시합니다. **다음 차이**를 누르면 한 모델만 찾은 곳을 확대해 볼 수 있습니다. 많이 찾는 쪽이 늘 맞을까요? 7.4초에서는 YOLO26s가 소화전을 사람으로 잘못 인식합니다. 영상은 네 편 모두 원본에서 10초씩 발췌했습니다.

**최대 차이**를 누르면 2.2초 지점으로 이동합니다. 한쪽에서만 표시한 곳이 모델 A에 한 곳, 모델 B에 세 곳 있습니다. **다음 차이**를 눌러 3.4초 지점도 확인해 보세요. 두 모델이 표시한 개수는 같은데 서로 다른 곳을 한 곳씩 짚었습니다. **이전 차이**로 돌아갈 수 있습니다. 차이가 가장 큰 장면이 여러 개라면 **최대 차이**를 누를 때마다 한 장면씩 넘어갑니다.

2.2초 지점에서 **영역 비교 4 ↗**를 누르면 두 화면에서 같은 구역을 확대합니다. **A만 #1**을 고른 뒤 2.0초, 2.2초, 2.4초를 차례로 눌러 보세요. 두 모델이 표시한 개수(A/B)가 0/0 → 1/0 → 1/1로 바뀝니다. 표시된 사각형의 중심이 이 구역 안에 있으면 한 건으로 셉니다. 세 장면에 같은 사람이 나오는지는 따로 판단하지 않습니다. 비교를 닫으면 2.2초 지점으로 돌아갑니다.

로컬 서버에서 원하는 시각으로 이동할 수 없으면 선택한 영상 한 편만 메모리에 다시 불러옵니다(최대 8 MiB). 카메라를 바꾸면 재시도를 취소하고 임시 URL을 해제합니다. 장면을 불러올 수 없다는 안내가 뜨면 페이지를 새로고침하세요.

[![주차장 영상 6초 지점에서 두 모델이 같은 두 사람을 표시했고, RT-DETRv4-S만 두 사람을 더 표시했습니다. 두 사람을 확대해 보여줍니다.](docs/images/watch.ko.jpg)](https://vision.atrn.ai/watch.html?lang=ko)

<sub>MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 · [Mikael Maffei / Sounds of Changes · CC BY 3.0](media/SOURCES.ko.md) · [JSON](outputs/watch.json)</sub>

**[한 프레임이 빠지면 무엇이 달라질까요?](docs/watch.ko.md)** 매초 추적 기록을 한 번씩 빼 보세요. 구역을 옮겨 가며 사람이 1초 동안 머무는 장면을 찾아보세요. SigLIP 2로 영상 네 편을 검색하거나 세 가지 동작에서 자세 정보 일부를 가려 볼 수도 있습니다.

[내 기기와 비교하기 ↗](https://vision.atrn.ai/watch.html?lang=ko#results)　[WASM 측정 결과를 JSON으로 저장하면 Apple M4 Pro 측정값과 로컬에서 비교할 수 있습니다.](docs/hardware.ko.md)

**주차장에서 한 곳만 확대한다면 어디를 고르시겠어요?** 에테리온 엣지 비전은 브라우저와 엣지 기기에서 영상 AI를 실험하는 오픈소스 프로젝트입니다. 15개 구역 중 한 곳을 골라 전체 사진에서는 놓쳤던 사람을 찾아보세요. 같은 구역을 두 모델로 분석해 결과를 비교할 수 있습니다.

[**구역 선택하기 ↗**](https://vision.atrn.ai/transfer.html?lang=ko&camera=G340&choice=tap&region=01)　·　[두 모델 비교](https://vision.atrn.ai/transfer.html?lang=ko&camera=G423&choice=tap&region=08&pair=1#tfPair)　·　[897장 결과 살펴보기](https://vision.atrn.ai/transfer.html?lang=ko&study=1#tfStudy)　·　[데모 전체 보기](https://vision.atrn.ai/explore.html?lang=ko)

<a href="https://vision.atrn.ai/transfer.html?lang=ko&amp;camera=G340&amp;choice=tap&amp;region=01">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/transfer/phone.ko.jpg">
    <img src="docs/images/transfer/camera.ko.jpg" alt="G340의 10초 장면입니다. YOLO26s가 전체 사진에서 놓친 여덟 곳 중 다섯 곳을 01번 구역에서 찾아냈습니다. 오른쪽은 확대 화면입니다." width="100%">
  </picture>
</a>

**01번 구역을 골라 보세요.** 이 사진에는 사람의 위치를 미리 표시해 둔 곳이 여덟 군데 있습니다. YOLO26s는 전체 사진에서 여덟 곳을 모두 놓쳤지만, 01번 구역을 확대하자 **다섯 곳**을 찾았습니다. 가상 창고에서 확대할 위치를 학습한 모델은 04번을 골랐고 한 곳도 찾지 못했습니다. 처음에는 CPU로 미리 계산한 결과가 보입니다. **AI 직접 실행**을 누르면 내 브라우저에서 다시 분석합니다.

**다른 장면에서는 어땠을까요?** 카메라 세 대로 찍은 사진 897장에서 사람이 작게 찍힌 위치 1,074곳을 비교했습니다. 움직임을 따라 확대하면 **151곳**, 학습한 모델이 고른 곳을 확대하면 **80곳**을 찾았습니다. 같은 검출기로 확대할 곳만 바꾸자 17곳을 새로 찾고 88곳을 놓쳤습니다. 연출한 장면이라 같은 사람이 여러 번 나올 수 있고, 사람이 있어도 원본에 표시가 없는 곳도 있습니다. [실험 방법과 한계](docs/transfer.ko.md) · [집계표](outputs/zoom-transfer.json)

<sub>연구용입니다. 실제 안전 판정에 쓰지 마세요. · MEVA KF1 1.0 · Kitware Inc. / IARPA · CC BY 4.0 · [출처와 변경 사항](media/SOURCES.ko.md)</sub>

<details>
<summary>두 방법이 고른 구역 비교</summary>

[![사람이 작게 찍힌 위치 1,074곳 중 움직임을 따라가면 151곳, 학습 모델을 쓰면 80곳을 찾았습니다. 두 격자는 897장에서 구역을 고른 횟수입니다.](docs/images/transfer/card.ko.jpg)](https://vision.atrn.ai/transfer.html?lang=ko&study=1#tfStudy)

</details>

## 로봇은 케이블을 제대로 잡았을까요?

[![두 집게 사이에서 케이블이 떨어지는 순간을 실제 영상과 3D로 나란히 재생한 화면](docs/images/industry.ko.jpg)](https://vision.atrn.ai/industry.html?lang=ko&trial=drop&frame=982#stop)

* [로봇 집기](https://vision.atrn.ai/industry.html?lang=ko#pick) — 두 번 모두 로봇 손가락 사이의 간격이 4 mm까지 좁아졌지만, 케이블을 들어 올린 건 두 번째뿐입니다. **다시 벌리기**와 **들어 올림**을 번갈아 눌러 차이를 확인하세요.
* [분류 로봇](https://vision.atrn.ai/industry.html?lang=ko#stop) — 6.00초에 오른쪽 집게는 20 mm 간격을 유지했지만 케이블은 떨어졌습니다. **오른손**과 **정면**에서 같은 순간을 보고 **분류함 투입**을 눌러 성공한 사례와 비교하세요.
* [분류함 전후 비교](https://vision.atrn.ai/industry.html?lang=ko&receiver=0#stop) — 케이블을 하나 더 넣었는데 검은 면적은 3.1%p 줄었습니다. **3 겹침**에서 색과 깊이가 함께 바뀐 지점을 찾고 **영상 + 3D**로 집게가 열린 순간을 확인하세요. **4 가림**에서는 팔이 통을 가려 집계를 보류합니다.
* [통로 폭](https://vision.atrn.ai/industry.html?lang=ko#aisle) — 첫 라이다 기록에서 중심선을 따라 이동할 수 있는 폭은 115 cm입니다. 로봇 폭을 바꿔 경로를 옮기면 네 구간 모두 여유가 있는지 확인하세요. 입구와 회전 구간은 분석 범위 밖입니다.

왼쪽 로봇팔이 케이블을 집어 오른쪽 로봇팔에 건네는 과정을 따라가 보세요. 영상의 한 점을 누르면 깊이가 mm로 표시됩니다. 3D에서 실측 표면과 점군도 볼 수 있습니다. 카메라 4대와 양팔 관절, 오른쪽 손목 센서의 시각을 맞췄습니다. 로봇 외장과 케이블 모양은 추정했습니다.

**해설 따라보기**를 누르면 각 장면의 근거가 잘 보이는 카메라로 전환합니다. **두 영상 비교**에서는 같은 동작을 기준으로 영상을 맞춘 뒤 원하는 시점을 3D로 열 수 있습니다. [25회 작업 기록](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample)에서 손목 영상으로 고른 집기 후보와 실제 성공은 각각 24건이었지만, 작업별로는 3건을 더 세고 3건을 놓쳤습니다.

작업 21회로 팔의 동작 단계를 학습하고, 나머지 4회에서 작업자가 단계를 표시한 4,024개 시점으로 평가했습니다. 집기·인계·분류 이동을 구분한 균형정확도는 93.6%입니다. 낙하 기록이 한 건이라 이탈 감지 정확도는 평가할 수 없습니다. 실제 장비에는 명령을 보내지 않습니다.

[창고에서 여러 개를 함께 집은 사례](https://vision.atrn.ai/industry.html?lang=ko&view=record#pick) · [분류 로봇이 잠시 멈춘 장면](https://vision.atrn.ai/industry.html?lang=ko&view=record#stop) · [조건 실험(합성)](https://vision.atrn.ai/industry.html?lang=ko&view=sim#pick) · [자료 출처와 재현 방법](media/industry/README.md)

<sub>[Paddy Data](https://huggingface.co/datasets/PaddyDataCollection/cable_sorting_sample_full) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · 영상 발췌·축소 · [three.js r180 · MIT](three-LICENSE.txt)</sub>

## 한 사람에게 번호가 다섯 개 붙은 이유

선별한 4초 구간에서 한 보행자의 추적 번호가 1초마다 바뀌었습니다. 같은 검출 상자로 다음 위치를 예측하자 다섯 시점에 모두 같은 번호가 붙었습니다. 오프라인 연구 결과이며 실시간 데모에는 기존 방식을 유지했습니다.

| 추가 6개 구간 | 직전 상자 기준 | 이동 예측 적용 | 비교 가능한 쌍 / 전체 대상 쌍 |
|---|---:|---:|---:|
| RT-DETRv4-S | 27/39 | **32/39** | 39/110 |
| YOLO26s | 17/19 | **18/19** | 19/110 |

같은 보행자에게 1초 뒤에도 같은 임시 번호가 붙은 횟수입니다. 양쪽 시점에서 모두 대조할 수 있었던 쌍은 전체의 일부입니다. RT-DETRv4-S 한 구간에서는 3/5에서 2/5로 줄었습니다. 한 연출 상황에서 같은 사람이 반복해 등장하므로 중간에 추적이 끊기지 않았는지, 다른 사람에게도 효과가 있는지는 알 수 없습니다.

[비교 실험](research/overlap_trial.py) 실행 명령은 `python -m research.overlap_trial --motion`입니다. [연결 코드](research/motion_link.cjs) · [구간별 집계](research/motion-counts.json)

[다섯 시점의 번호 변화 재생](https://vision.atrn.ai/motion.html?lang=ko)

0.2초 비교를 열어 184.4초와 184.6초를 살펴보세요. 직전 상자는 새 검출 상자와 겹치지 않습니다. 예상 위치에서는 겹침 비율이 0.85이고 가중 점수는 0.68로 연결 기준 0.16을 넘습니다. 슬라이더를 움직여 앞뒤 구간과 비교할 수 있습니다. 이 그림은 상자의 상대 위치와 영상 안에서만 쓰는 임시 번호를 보여 줍니다.

[![185초에 직전 상자 방식은 27번을 부여하고 이동 예측은 14번을 유지합니다.](docs/images/motion.ko.jpg)](https://vision.atrn.ai/motion.html?lang=ko)

<sub>Malon et al. · [ToCaDa 2.0.0](https://doi.org/10.5281/zenodo.3697806) · CC BY 4.0 · Scenario 2 · F2C24 · 183–187 s · YOLO26s</sub>

## [기록이 1분 빠지면 늘어난 수치가 줄어든 것처럼 보일까요?](https://vision.atrn.ai/crossings.html?lang=ko)

멜버른 현지 시각 17시 14분에 끝나는 두 5분 구간에서 통행 횟수는 **157회에서 170회**로 늘었습니다. 마지막 1분의 55회를 가리고 빈칸에 0을 넣으면 **13회 증가가 42회 감소**로 바뀝니다. 가린 값을 복원하거나 다음 역전 사례로 이동해 보세요.

실외 센서의 한 시간 기록을 1분씩 옮겨 가며 같은 실험을 반복했습니다. 10분 구간 51개 중 25개에서 증가가 감소로 바뀌었습니다. 각 구간은 서로 겹칩니다. 영상 추론과 별개인 집계 실험으로, 같은 사람의 반복 통행이 포함될 수 있습니다. 재실 인원이나 검출 정확도를 판단할 수 없습니다.

**막대를 선택하면 결측 위치가 바뀝니다.** 첫 화면의 원본은 13회 증가입니다. 첫 1분을 0으로 채우면 54회 증가, 마지막 1분을 0으로 채우면 42회 감소로 나타납니다. 구간마다 열 위치를 한 번씩 가려 본 **510개 조합 중 210개**에서 증감 방향이 뒤집혔습니다. 변화량이 0인 경우는 역전에서 제외했습니다. 이 수치는 결측 위치에 따른 민감도를 보여줍니다. 실제 장애 발생률을 추정한 값은 아닙니다.

**분별 증감 상세**를 열면 전체 증감에 영향을 준 시점을 찾을 수 있습니다. 17시 9분과 17시 14분의 통행 횟수는 25회와 55회로, 이 두 시각의 차이는 +30회입니다. 55회를 0으로 바꾸면 차이는 −25회가 됩니다. 나머지 네 쌍은 그대로여서 전체 오차는 −55회입니다. 이 분석으로 실제 거리의 통행량이 변한 이유까지 알 수는 없습니다.

**누락된 1분을 복구해야 방향을 알 수 있을까요?** 나머지 9분만 사용해 판단 기준을 계산합니다. 17시 14분의 통행 횟수가 0~41회면 감소, 42회면 동일, 43회 이상이면 증가입니다. 510개 조합 중 41개는 누락값이 0 이상인 한 방향이 바뀌지 않았습니다. 나머지 469개는 결과를 확정하려면 원자료를 확인해야 합니다. 표시한 범위는 누락값의 추정치가 아닙니다.

**누락값 범위로 판단하기**에서 확인한 값만 입력하세요. 17시 14분의 통행 횟수가 최소 43회라면 5분 합계는 적어도 1회 증가합니다. 최대 41회라면 감소합니다. 최소 42회라는 정보만으로는 두 구간이 같을 수도 있어 추가 확인이 필요합니다. 최소를 비우면 0부터, 최대를 비우면 상한 없이 계산합니다. 43~55회를 입력하면 1~13회 증가로 범위가 좁아집니다. 시점을 바꾸면 입력이 초기화되고 원본 집계는 그대로 유지됩니다.

**검토 기준**에는 두 5분 구간 사이의 증감 폭을 입력합니다. 누락값을 43~55회로 가정하면 1~13회 증가합니다. 기준이 1회면 모든 경우가 검토 대상이고, 10회면 일부만 해당해 원자료 확인이 필요합니다. 14회면 모두 기준 미만입니다. 기준과 같은 값은 포함하고 감소도 같은 방식으로 판단합니다. 기본값 10회는 연구용 예시이며 안전 판단에는 사용할 수 없습니다.

**검토 누락**과 **추가 검토**를 누르면 원본과 0 대입 결과가 다른 다음 사례로 이동합니다. 검토 기준 10회에서 결측을 모의한 510개 조합 중 66개는 검토 대상에서 빠졌고 138개는 새로 포함됐습니다. 306개는 판정이 같았습니다. 예를 들어 31회 증가가 4회 감소로 바뀌면 검토 기준에 미달합니다. 이 수치는 서로 겹치는 구간의 판정 비교이며 실제 사건 건수가 아닙니다. 전체 비교에는 가정한 최소·최대 횟수를 사용하지 않고 검토 기준만 적용합니다.

**결측 1분 추적**에서 첫 화면의 17시 14분을 가린 채 검토 기준을 30회로 바꿔 보세요. 종료 시각이 17시 15분이면 +31회가 −24회로 바뀌어 검토가 누락됩니다. 17시 16분에는 +12회가 −43회가 되어 검토가 추가됩니다. 17시 24분에는 결측이 비교 구간에서 빠져 두 결과 모두 +39회입니다.

**우선 확인**은 같은 결측으로 검토에서 빠진 구간 중 원본 변화 폭이 가장 큰 곳으로 이동합니다. 기준 30회에서는 17시 15분(+31 → −24)보다 17시 18분(+42 → −13)을 먼저 보여 줍니다. 누락이 없으면 추가 검토 중 0 대입 후 변화 폭이 가장 큰 구간을 선택합니다. 변화 폭이 같으면 이른 시각을 우선합니다.

**복구 대기와 0 대입 비교**에서 17시 14분 기록이 5분 늦게 도착한다고 가정하고 검토 기준을 30회로 설정하세요. 즉시 0을 넣으면 검토 2건이 누락되고 3건이 추가됩니다. 원본을 기다리면 5개 구간의 판정이 각각 5·4·3·2·1분씩 평균 3분 늦어집니다. 17시 19분부터는 원본이 도착한 것으로 봅니다.

**0 대입 후 복구**에서는 원본이 도착하면 검토 여부가 바뀌는 구간만 살펴봅니다. 우선 확인과 같은 순서로 검토 누락부터 보고 추가 검토를 재확인합니다. 위 5분 지연 사례에서는 복구 1분 전인 17시 18분(−13 → +42)이 첫 정정 대상입니다. 서로 겹치는 구간을 이용한 모의 실험입니다.

**결측 시작 시각 비교**에서는 한 번에 한 시각만 가립니다. 지연 5분, 기준 30회에서 60개 시각 중 47개에 비교할 구간 5개가 모두 있습니다. 17시 18분을 0으로 채우면 검토 누락 3건과 추가 2건, 17시 14분이면 누락 2건과 추가 3건입니다. 누락 수, 추가 수가 많은 순으로 정렬하고 동률이면 이른 시각부터 표시합니다. 시각을 선택하면 정정 대상을 확인할 수 있습니다. 실제 장애 확률을 추정하지 않습니다.

**감소량**은 같은 시작 시각에서 지연을 10분에서 5분 또는 5분에서 1분으로 줄였을 때의 효과를 비교합니다. 검토 기준 30회에서 5분 지연의 영향은 17시 18분이 가장 큽니다. 하지만 1분으로 단축하면 17시 20분의 누락이 3건에서 0건으로 줄어 17시 18분(3건 → 1건)보다 개선 폭이 큽니다. 복구 단축은 모의 조건입니다.

**구간별 판정**에서는 각 종료 시각의 검토 여부를 원본과 대조합니다. 위 17시 18분 결측 사례에서 복구를 1분으로 단축해도 17시 18분은 원본 +42회가 −3회로 보여 검토가 누락됩니다. 17시 21분과 22분의 누락은 해소됩니다. 검토 여부가 같아도 증감 수치는 다를 수 있습니다.

**연속 결측 비교**에서 1~5분 연속으로 가린 값을 0으로 채웠을 때 검토 대상이 어떻게 달라지는지 확인하세요. 기준 10회에서 2분 결측이 한쪽 5분 구간 안에 있으면 408개 조합 중 5개(1.2%), 경계에 걸치면 51개 중 9개(17.6%)가 검토 대상에서 빠졌습니다. 비율의 분모는 원래 검토 대상이 아니었던 경우도 포함한 각 행의 전체 조합 수입니다. 한 시간의 기록에서 구간을 겹쳐 계산한 모의 결과입니다.

[![2분 결측이 경계에 걸친 51개 조합에서 검토 누락 9개, 추가 검토 7개](docs/images/crossings.ko.jpg)](https://vision.atrn.ai/crossings.html?lang=ko)

<sub>[City of Melbourne · Pedestrian Counting System – Past Hour (counts per minute)](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-past-hour-counts-per-minute/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · 2026-12-21 · 3번 지점 · 분당 양방향 합계를 시각순으로 정렬 · 결측 모의 · [JSON](outputs/crossings.json) · [`node --test crossings.test.mjs`](crossings.test.mjs)</sub>

## 합성 창고에서도 실험하기

**팔레트 너머 작업자 네 명이 보이시나요?** 합성 창고에서 한 구역을 골라 전체 화면과 확대 화면에 같은 모델을 실행해 보세요.

[**이 장면 살펴보기 ↗**](https://vision.atrn.ai/zoom.html?lang=ko)　·　[내 파일로 실행](https://vision.atrn.ai/zoom.html?lang=ko&view=local&input=file)　·　[데모 전체 보기](https://vision.atrn.ai/explore.html?lang=ko)

<a href="https://vision.atrn.ai/zoom.html?lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/zoom/phone.ko.jpg">
    <img src="docs/images/zoom/scene.ko.jpg" alt="가상 창고에서 RF-DETR Seg Nano가 찾은 위치가 04번 구역을 확대한 뒤 세 곳에서 일곱 곳으로 늘어났습니다. 새로 찾은 네 명의 윤곽을 표시한 화면입니다." width="100%">
  </picture>
</a>

03번 카메라의 2.50초 지점에 표시된 19곳 중 **전체 화면에서는 세 곳을, 04번 구역까지 확대하면 일곱 곳을 찾습니다.** 결과를 보고 고른 예시입니다. 다른 구역을 고르거나 놓친 위치를 표시해 보세요. **AI 직접 실행**을 누르면 저장된 결과 대신 지금 브라우저에서 계산한 결과가 표시됩니다.

<sub>RF-DETR Seg Nano · NVIDIA Physical AI Smart Spaces · 020/021 · CC BY 4.0 · [실험 방법·출처·모델 검증](docs/zoom.ko.md) · [움직임으로 구역 고르기](https://vision.atrn.ai/zoom.html?lang=ko&cam=16&frame=225&policy=residual&motion=1)</sub>

**76개 장면에서 한 곳씩 더 보기.** 앞의 예시와 다른 합성 영상 네 쌍을 비교했습니다. YOLO26s가 사람을 찾은 영역을 제외하고 움직임이 큰 곳을 확대했습니다. 사람이 작게 찍힌 2,872곳 중 두 화면 모두에서 찾아낸 곳은 **0개**였습니다. 무작위로 고르자 평균 **1.73개**였습니다. 움직임을 따라가면 양쪽에서 찾은 비율이 **0.06%p** 낮았고, 모든 크기에서 기준 표시와 일치하지 않는 검출은 이미지 100장당 **2.09개** 더 많았습니다. [**여덟 가지 방식 비교**](https://vision.atrn.ai/zoom.html?lang=ko&study=1#zStudy) · [80가지 조건 검산](https://vision.atrn.ai/zoom.html?lang=ko&study=1&detail=verify#zStudy) · [원본 집계표](outputs/zoom-results.json)

<details>
<summary>장면별 결과와 실행 시간 살펴보기</summary>

[![두 화면에서 모두 찾은 상자 수와 자동 선택으로 새로 찾거나 놓친 위치](docs/images/zoom/study.ko.jpg)](https://vision.atrn.ai/zoom.html?lang=ko&study=1#zStudy)

[CPU 2회 측정과 실험 방법](docs/zoom.ko.md)

</details>

**확대 위치를 학습하면 어떨까요?** 합성 화면에서 한 구역씩 더 봤습니다. YOLO26s가 두 화면에서 모두 찾은 작은 상자는 움직임을 따라가면 **0개**, 다른 장면에서 학습한 모델로 고르면 **2,872개 중 11개(0.38%)**였습니다. RF-DETR Seg Nano는 4개를 새로 찾고 4개를 놓쳐 합계는 **5개**로 같았습니다. YOLO26s는 48~95픽셀에서 30개를 더 찾고 96픽셀 이상에서 27개를 덜 찾았습니다.

[**학습 모델로 구역 선택**](https://vision.atrn.ai/selector.html?lang=ko) · [RF-DETR이 놓친 예](https://vision.atrn.ai/selector.html?lang=ko&detector=rf&filter=loss#slStudy) · [내 기기에서 실행](https://vision.atrn.ai/zoom.html?lang=ko&policy=learned&model=1&refs=1) · [실험 방법과 계수](docs/selector.ko.md)

<details>

<summary>고른 위치와 놓친 상자 살펴보기</summary>

<a href="https://vision.atrn.ai/selector.html?lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/selector/mobile.ko.jpg">
    <img src="docs/images/selector/compare.ko.jpg" alt="가상 창고에서 학습 모델과 움직임 규칙이 각각 찾거나 놓친 사람의 위치" width="100%">
  </picture>
</a>

YOLO26s가 두 화면에서 모두 찾은 곳은 위치만 학습하면 **두 곳**, 움직임과 검출 개수만 학습하면 **여덟 곳**이었습니다. 전체 단서를 쓴 모델은 **2,280장 중 2,066장**에서 움직임 규칙과 다른 구역을 골랐습니다. A와 B에서 같은 구역을 고른 경우는 **1,140쌍 중 769쌍**이었습니다. 비슷한 카메라 구도가 반복되면 한 곳만 골라도 유리할 수 있습니다. 움직임의 효과를 판단할 때는 각 장면의 결과도 살펴보세요.

[결과와 계수](outputs/zoom-selector.json)

</details>

> **연구·교육용 공개판입니다. 실제 안전 판정이나 긴급 경보에 사용하지 마세요.**

<details>
<summary>실제 공사 현장 사진에서도 확대해 보기</summary>

**빨간 옷을 입은 작업자가 보이시나요?** 공사 현장 사진에 검출 모델을 실행하고 같은 작업자를 확대해, 상자를 합치는 두 방식의 차이를 살펴보세요. 에테리온 엣지 비전은 브라우저와 엣지 기기에서 영상 AI를 실험하는 오픈소스 연구 프로젝트입니다.

[**이 장면으로 직접 실행 ↗**](https://vision.atrn.ai/tiles.html?view=local&still=s09-3&lang=ko)　·　[데모 찾기](https://vision.atrn.ai/explore.html?lang=ko)

<a href="https://vision.atrn.ai/tiles.html?view=local&amp;still=s09-3&amp;lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/clocks/worker-phone.ko.jpg">
    <img src="docs/images/clocks/inference.ko.jpg" alt="Chrome에서 YOLO26s를 실행한 실제 화면. 현장 전경과 같은 작업자를 확대한 NMS 및 SCAHI F2 결과입니다." width="100%">
  </picture>
</a>

**이 장면 분석**을 누르세요. 같은 모델이 사진 전체와 서로 겹치는 네 조각을 분석합니다. 상자를 하나 고르면 반대편에서 가장 많이 겹치는 후보를 보여줍니다. 이 사진에는 사람의 위치가 미리 표시돼 있지 않습니다. **표시된 사각형 개수만으로 실제 인원수를 알 수 없습니다.**

<sub>Chrome · YOLO26s · WebGPU + WASM · Arman Keresh · IITU v1 · CC BY 4.0 · [발췌·확대·표시 추가](docs/clocks.ko.md) · [촬영 화면의 시각 비교](https://vision.atrn.ai/clocks.html?view=read&sample=S09&step=4&lang=ko)</sub>

</details>

**화면을 4픽셀 옮겨도 같은 자세가 나올까요?** 멀리서 찍은 공사 현장 한 장면에서 한 자세가 세 방향 이상 일치한 프레임을 셌습니다. 250프레임 중 전체 화면의 평가 구역에서는 두 모델 모두 0개, 중앙을 3배로 확대하면 **YOLO11n은 39개, YOLO26n은 8개**였습니다. 여러 번 일치한 자세도 틀릴 수 있습니다. [저장된 결과 탐색](https://vision.atrn.ai/browser.html?study=crop&frame=101&metric=repeat&lang=ko) · [확대해 직접 실행](https://vision.atrn.ai/browser.html?model=multi&clip=slab&pair=1&panes=both&zoom=3&at=4.071&inspect=1&lang=ko) · [방법과 집계](docs/camera-lab.ko.md)

## 두 화면에 표시된 세 곳, 위치도 같을까요?

합성 창고의 같은 시각을 두 가지로 렌더링했습니다. YOLO11n이 양쪽에서 세 개씩 찾았지만 **두 화면에서 같은 위치를 찾은 경우는 두 곳**입니다. 선반 옆 작업자를 확대하고 점수 기준을 0.35에서 0.15로 낮춰 보세요. 같은 위치에서 결과가 달라지는 이유를 확인할 수 있습니다.

<a href="https://vision.atrn.ai/warehouse.html?lang=ko&amp;cam=16&amp;frame=225&amp;model=vehicle&amp;box=2">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/warehouse/phone.ko.jpg">
    <img src="docs/images/warehouse/pair.ko.jpg" alt="합성 창고 16번 카메라. 선택한 위치의 점수가 한쪽은 0.206, 다른 쪽은 0.500입니다." width="100%">
  </picture>
</a>

[**브라우저에서 비교 ↗**](https://vision.atrn.ai/warehouse.html?lang=ko&cam=16&frame=225&model=vehicle&box=2)　·　[카메라 16대 결과](https://vision.atrn.ai/warehouse.html?lang=ko&chart=scale#whStudy)　·　[방법과 한계](docs/warehouse.ko.md)

가상 창고 한 곳에서 작업자의 위치를 총 7,754번 표시했습니다. 여러 장면에 같은 작업자가 반복해서 나옵니다. 사전 계산 결과를 보거나 YOLO 세 모델을 직접 실행할 수 있습니다. RT-DETRv4-S를 실행하려면 로컬에서 별도로 변환해야 합니다.

<sub>Chrome · NVIDIA Physical AI Smart Spaces · MTMC_Tracking_2026 · CC BY 4.0 · [020 / 021](media/SOURCES.ko.md)</sub>

## 공개 장면과 내 영상으로 실험하기

설치 없이 바로 열 수 있습니다. [내 파일](https://vision.atrn.ai/explore.html?lang=ko&input=file&mode=run)이나 [웹캠](https://vision.atrn.ai/explore.html?lang=ko&input=camera&mode=run)으로 가능한 실험을 찾은 뒤 입력을 고르고 모델을 실행하세요. 처음에는 가중치와 추론 엔진을 내려받을 수 있습니다. 화면과 검색은 한국어·영어·일본어를 지원합니다.

**[매번 같은 곳에 찍힌 관절도 틀릴 수 있을까요?](https://vision.atrn.ai/browser.html?study=torso&detail=1&lang=ko)** · 자세 모델 3종<br>
비교선을 뒤쪽 승객 위로 옮겨 RF-DETR Keypoint Preview와 YOLO 두 모델을 비교하세요. 296장으로 확인해 보니 같은 수의 자세를 고를 때 다섯 번 실행하는 방법이 점수순으로 고르는 방법보다 낫다는 뚜렷한 근거는 없었습니다. [검증 차트](https://vision.atrn.ai/browser.html?study=torso&panel=labels&lang=ko) · [실행 방법과 판정 기준](docs/pose-check.ko.md) · [결과 파일](outputs/torso-check.json)

**[같은 역 사진에서 왜 한 번은 9건, 한 번은 11건일까요?](https://vision.atrn.ai/browser.html?study=torso&panel=pixels&lang=ko)** · 브라우저 추론<br>
비교선을 움직이면 눈으로 구별하기 어려운 색상 차이가 드러납니다. 두 입력에 RF-DETR을 실행해 한쪽에만 남은 자세 후보를 살펴보세요. 같은 기기에서 Chrome은 9건과 11건, WebKit은 둘 다 9건이었습니다. [296장 집계](https://vision.atrn.ai/browser.html?study=torso&panel=pixels&lang=ko#pxStudy) · [실험 재현 방법](docs/pixels.ko.md)

**[역에서 같은 사람의 자세 비교](https://vision.atrn.ai/browser.html?model=multi&clip=hall&at=2.8&pair=1&line=59&lang=ko)** · 브라우저 추론<br>
YOLO11n과 YOLO26n을 함께 실행하세요. 비교선을 옮기거나 **두 화면**을 선택하세요. 내 영상의 원본을 감추려면 **뼈대만**을 선택하세요.

**[드라이아이스도 연기로 보일까요?](https://vision.atrn.ai/plume.html?view=indoor&lang=ko&take=R15&models=1)** · 브라우저 추론과 센서 기록<br>
**AI 비교**를 누르고 1×와 2×를 바꾸며 같은 프레임을 확인하세요. [불꽃이 보이는데 센서 기록이 끊긴 장면](https://vision.atrn.ai/plume.html?view=indoor&lang=ko&take=R22&frame=275)도 있습니다. [실험 33회의 결과와 한계](docs/indoor.ko.md)

**[주차장 차량 화재](https://vision.atrn.ai/plume.html?view=local&task=smoke&lang=ko)** · 브라우저 추론<br>
연기 모델 두 개를 실행해 같은 프레임에서 점수를 비교합니다.

**[먼 거리의 안전모](https://vision.atrn.ai/focus.html?sample=bridge&at=9&slot=1&lang=ko)** · 결과 재생<br>
교량 위 작업자를 골라 전체 화면과 확대 화면을 비교합니다. [직접 실행](https://vision.atrn.ai/focus.html?lang=ko&sample=road&slot=4)

**[연출한 낙상](https://vision.atrn.ai/fall-review.html?clip=backward&frame=76&mode=pose&lang=ko)** · 결과 재생<br>
원본 영상 없이 관절 그림으로 첫 경보 시점을 비교합니다. [프레임을 일부 빼고 보기](https://vision.atrn.ai/dropouts.html?lang=ko&clip=forward&tick=20)

**[교차하는 보행자](https://vision.atrn.ai/field.html?clip=hall&lang=ko)** · 결과 재생<br>
통로에서 사람이 스쳐 갈 때의 추적 결과를 봅니다. [가림 조건으로 비교](https://vision.atrn.ai/bands.html?lang=ko&cam=24&rate=3&mask=1#paired) · [긴 공백 옮기기](https://vision.atrn.ai/bands.html?lang=ko&study=elapsed&cam=24&pace=early&mask=1&step=3) ([연구 노트](docs/elapsed.ko.md))

**[두 카메라에 찍힌 차량](https://vision.atrn.ai/offsets.html?view=pair&at=36.0&clock=filename&lang=ko)** · 브라우저 추론<br>
두 영상의 재생 시점을 맞추고 양쪽에서 차량을 검출합니다.

**[4채널 관제](https://vision.atrn.ai/dispatch.html?clip=inspect&view=monitor&lang=ko)** · 브라우저 추론<br>
AI를 시작하고 이벤트를 눌러 해당 장면을 다시 봅니다. [사례 네 편 재생](https://vision.atrn.ai/dispatch.html?lang=ko&clip=inspect)은 가중치가 필요 없습니다.

<a href="https://vision.atrn.ai/browser.html?study=torso&amp;detail=1&amp;lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/pose-check/phone.ko.jpg">
    <img src="docs/images/pose-check/live.ko.jpg" alt="Chrome에서 역 통로를 확대했습니다. 넓은 화면은 직접 실행한 결과이며 휴대폰 화면은 저장된 뼈대입니다." width="100%">
  </picture>
</a>

<sub>Chrome · 넓은 화면은 WebGPU + WASM 직접 실행 · 좁은 화면은 WASM 저장 결과 · Slleong · Kwasa Damansara Station 2 · CC0 · [무음 발췌·결과 표시](media/SOURCES.ko.md) · [화면 사용법](docs/explore.ko.md)</sub>

## 브라우저가 두 모델을 비교하는 과정

[비교 화면](https://vision.atrn.ai/?lang=ko&clip=mdina&frame=20)에서 **두 모델 동시 실행**을 누르세요. 같은 프레임을 두 웹 워커에 전달하고 두 결과가 모두 도착하면 화면을 갱신합니다. 기본 조합은 ONNX Runtime Web과 WASM을 사용합니다. 일부 실험에서는 WebGPU를 먼저 시도하고, 지원되지 않으면 WASM으로 실행합니다.

<a href="https://vision.atrn.ai/?clip=mdina&amp;frame=20&amp;lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/pipeline-narrow.ko.svg">
    <img src="docs/images/guide/pipeline.ko.svg" alt="같은 프레임을 별도 워커의 YOLO11n과 YOLO26n으로 보내 두 결과가 도착하면 비교 화면을 갱신합니다." width="100%">
  </picture>
</a>

선택한 파일과 웹캠의 프레임은 서버로 보내지 않고 탭 안에서 처리합니다. 4채널 관제 화면은 이벤트 이미지 최대 40장을 메모리에 둘 수 있습니다. **메타데이터만 보관**을 켜면 기존 이미지를 지우고 새 이미지도 남기지 않습니다. 사용 권한이 있는 영상으로만 실험하세요.

## 트럭 한 대를 열 시점에서 비교하면

5.60초의 [112번 프레임](https://vision.atrn.ai/evidence.html?lang=ko&frame=112)을 열어 보세요. 두 모델 모두 트럭을 찾았습니다. YOLO26n이 그린 상자와 사람이 표시한 기준 상자의 겹침 비율(IoU)은 소수점 넷째 자리까지 **0.4998**입니다. 기준을 **0.50에서 0.49로** 낮추면 사각형의 위치는 그대로인데도 판정이 ‘일치’로 바뀝니다.

<a href="https://vision.atrn.ai/evidence.html?frame=112&amp;lang=ko">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/frames-narrow.ko.svg">
    <img src="docs/images/guide/frames.ko.svg" alt="IoU 0.50 이상을 만족한 프레임은 YOLO11n 10개, YOLO26n 7개입니다. 두 판정은 48, 112, 144번 프레임에서 다릅니다." width="100%">
  </picture>
</a>

IoU 0.50 이상으로 집계하면 YOLO11n은 **10/10**, YOLO26n은 **7/10**입니다. 한 차량을 반복해서 관찰했으므로 다른 도로에서의 우열을 판단할 근거는 부족합니다.

[**실제 검출 상자 ↗**](https://vision.atrn.ai/evidence.html?frame=112&lang=ko)　·　[수동 기준 상자](outputs/truck-reference.json)　·　Ds02006 · NewAsphaltToleBi · [Public domain](media/SOURCES.ko.md)

## 어떤 조건에서 결과가 달라질까요?

<a href="https://vision.atrn.ai/evidence.html?condition=jpeg&amp;lang=ko#quality">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/images/guide/compression-narrow.ko.svg">
    <img src="docs/images/guide/compression.ko.svg" alt="JPEG 품질 30으로 다시 압축하자 작게 찍힌 사람을 찾은 횟수가 YOLO26s는 284건에서 145건, RT-DETRv4-S는 259건에서 170건으로 줄면서 두 모델의 순서가 바뀌었습니다." width="100%">
  </picture>
</a>

**[작게 보이는 사람](docs/detector-trial.ko.md)**<br>
원본에서 YOLO26s와 RT-DETRv4-S는 작게 찍힌 사람을 각각 **284건, 259건** 찾았습니다. JPEG 품질 30으로 다시 압축하자 각각 **145건, 170건**을 찾았습니다. COCO 사진 300장으로 기준을 각각 0.35, 0.51로 정하고 별도 300장으로 평가했습니다. 압축본은 평가 사진을 변환한 것입니다.

**[안전모 미착용](docs/focus.ko.md)**<br>
사진 200장에서 미착용으로 표시된 179건 중 YOLO26s PPE가 전체 화면에서 **30건**, 사람별 확대에서 **56건**을 맞혔습니다. 확대 후에도 **123건**을 놓쳤습니다. 이전에 본 자료를 재사용한 예비 실험입니다. 안전모 상자가 없다는 이유만으로 미착용을 판정할 수 없습니다.

**[불꽃 신호](docs/plume.ko.md)**<br>
FIRESENSE에서 Flame 640과 Fire Viewer YOLO26s 928 모두 불꽃이 있는 **11편 전부**에 반응했습니다. 불꽃이 없는 16편 중에서는 각각 **15편과 2편**에 반응했습니다. 초당 5회 관찰하고 최대 세 시점 중 두 번 점수가 0.25 이상이면 영상 한 편을 한 건으로 셌습니다. 이 주석으로는 탐지 지연을 알 수 없습니다.

**[30쌍이 모두 동점인데 평균이 오른 이유](docs/indoor-windows.ko.md)**<br>
모든 실험에서 처음 175초를 남기고 영상 점수 0.25 미만을 0으로 바꾸자 8월 10일의 30쌍이 모두 동점이 됐습니다. 동점에 반 점씩 주기 때문에 두 날짜의 평균 순위 점수는 **68.3%에서 75.0%**로 올랐습니다. [직접 바꿔 보기](https://vision.atrn.ai/plume.html?view=indoor&lang=ko&rank=C&precision=cut#iwChart)

**[연출한 낙상](docs/fall-review.ko.md)**<br>
같은 관절 좌표를 쓴 두 규칙 중 시계열 규칙은 **3.80초**, 순간 자세 규칙은 **4.20초**에 처음 반응했습니다. 뒤로 넘어지는 연출 한 사례입니다. 두 숫자는 영상 속 시각입니다. 지연을 재려면 낙상 시작점부터 정해야 합니다.

**[오탐은 줄고, 놓친 낙상은 늘었습니다](docs/fall-transfer.ko.md)**<br>
실내 영상 87편에서 같은 YOLO11n-pose 자세를 초당 5번씩 사용했습니다. 순간 자세에서 시계열로 바꾸자 일상 동작 69편 중 오탐은 **40편에서 11편**으로, 연출한 낙상 18편 중 검출은 **13편에서 5편**으로 줄었습니다. 보류는 1편에서 6편으로 늘었습니다. 영상 단위로 비교한 소규모 외부 평가입니다. [같은 영상의 판정 변화 보기](https://vision.atrn.ai/fall-transfer.html?lang=ko)

**실험 결과 파일**　[JPEG](outputs/detector-stress.json)　·　[PPE](outputs/focus-study.json)　·　[FIRESENSE](outputs/plume.json)　·　[자세 신호](outputs/alert-playback.json)

[연구 노트](https://vision.atrn.ai/findings.ko.html)　·　[PDF](docs/research/Edge-Vision-Study-KO.pdf)　·　[낙상 연구](https://vision.atrn.ai/fall-study.ko.html)　·　[PDF](docs/research/Fall-Study-KO.pdf)

## 주제별 실험 안내

| 실험 안내 | 브라우저에서 열기 |
| --- | --- |
| [먼 거리의 카메라에서 보이는 것](docs/walkthrough/views.ko.md) | [카메라 시간차 확인](https://vision.atrn.ai/offsets.html?view=pair&clock=filename&at=36.0&lang=ko) |
| [모델 실행부터 이벤트 검토까지](docs/walkthrough/browser.ko.md) | [사건 구간 기록](https://vision.atrn.ai/annotation.html?clip=paver&tick=8&lang=ko#anWorkspace) |
| [낙상 판정의 시점과 구간](docs/walkthrough/falls.ko.md) | [프레임 저하 실험](https://vision.atrn.ai/dropouts.html?clip=forward&tick=20&lang=ko) |
| [가림과 시점 변화 속에서 사람 추적하기](docs/walkthrough/tracking.ko.md) | [추적기 6종 비교](https://vision.atrn.ai/tracker.html?view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180&lang=ko) |
| [네 채널의 갱신 간격 측정](docs/walkthrough/channels.ko.md) | [30분 실행 기록 확인](https://vision.atrn.ai/timing.html?longRun=2&longMinute=1&longMeasure=shown&lang=ko#worker-minutes) |
| [입력 조건별 검출기 비교](docs/walkthrough/detectors.ko.md) | [압축 조건 전환](https://vision.atrn.ai/evidence.html?condition=jpeg&lang=ko#quality) |
| [로컬 실행과 검증, 배포 파일 만들기](docs/walkthrough/local.ko.md) | [내 기기에서 측정](https://vision.atrn.ai/devices.html?lang=ko) |

**기기 지연 측정**에는 공개 이미지 3장을 반복 사용합니다. 모델당 12회에서는 순위 방식의 P95가 최댓값과 같습니다. 120회를 선택하면 P95(오름차순 114번째)와 가장 느린 6회의 평균을 따로 표시합니다. 비교 화면에서 120회 측정 파일을 열면 12회 기준값은 숨깁니다.

[화면 이동과 단축키](docs/explore.ko.md)　·　[여러 사람을 직접 추적](https://vision.atrn.ai/browser.html?model=multi&lang=ko)　·　[대상자 분할과 사건 단위 평가](research/validation-protocol.ko.md)　·　[실험 기록](docs/notebook.ko.md)

## 내 컴퓨터에서 실행하기

[장치와 설치 안내](docs/hardware.ko.md)

저장소를 내려받고 Python 3.9 이상으로 최상위 폴더에서 실행하세요.

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[로컬 데모 찾기](http://127.0.0.1:8787/explore.html?lang=ko)를 여세요. 오프라인에서 사용하려면 연결을 끊기 전에 [모델 캐시를 준비하고 검증](docs/hardware.ko.md)하세요. 웹의 JPEG 실험은 저장된 결과를 보여줍니다. RT-DETRv4-S를 직접 실행하려면 [가중치를 로컬에서 변환](docs/detector-trial.ko.md)하세요.

## 코드·영상·가중치 이용 조건

- **자체 코드와 도표**에는 [Apache-2.0](LICENSE)을 적용합니다.
- **영상과 주석**의 이용 조건은 자료마다 다릅니다. 재사용 전 [출처와 편집 내역](media/SOURCES.ko.md), [데이터 매니페스트](research/data-manifest.ko.md)를 확인하세요. 연출·합성·편집으로 만든 예시는 따로 표시합니다.
- **외부 모델**은 각 배포처의 라이선스를 따릅니다. 외부 모델의 가중치는 포함하지 않습니다. 자체 학습한 [구역 선택 계수](outputs/zoom-weights.json)는 Apache-2.0으로 함께 공개합니다. [브라우저 모델 출처와 해시](browser-models.json), [불꽃·연기 모델 목록](outputs/plume-assets.json)을 참고해 사용과 재배포 조건을 원본에서 확인하세요.

**Aetherion Co., Ltd.**　[홈페이지](https://atrn.ai/)　·　[YouTube](https://www.youtube.com/@aetherion-dt)
