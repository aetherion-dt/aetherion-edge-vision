# 어떤 실험부터 시작할까요?

[English](explore.md) · **한국어** · [日本語](explore.ja.md)

[데모 찾기](https://vision.atrn.ai/explore.html?lang=ko)에서 질문 14개 중 하나를 고르세요. 휴대폰에서는 질문을 누르면 관련 데모 목록이 나오고, 넓은 화면에서는 질문 옆에 추천 목록이 나옵니다. 검색창에 궁금한 점을 직접 적어도 됩니다. 미리보기를 확대해도 모델에 입력하는 영상은 그대로입니다.

[![왼쪽에 질문 14개, 오른쪽에 양손으로 도마를 내리는 장면과 로봇의 케이블 집기, 복도와 주차장 영상이 나옵니다.](images/explore/gallery.ko.jpg)](https://vision.atrn.ai/explore.html?lang=ko)

<sub>Humanola · CC BY 4.0 / Paddy Data · CC BY 4.0 / MEVA KF1 · Kitware Inc. / IARPA · CC BY 4.0 / Slleong · CC0 / Marius Nilsen · CC BY 3.0 / Alam et al. · GMDCSA-24 v2.0 · CC BY 4.0 / Mikael Maffei, Sounds of Changes · CC BY 3.0 / Ds02006 · Public domain · [영상 출처, 편집 내역과 이용 조건](../media/SOURCES.ko.md)</sub>

먼저 [도마 내려놓기](https://vision.atrn.ai/motion-stage/transfer.html?lang=ko&task=return)를 열어 보세요. 도마가 작업대 높이까지 내려온 시점에 영상을 멈추고 두 손과 도마 사이의 거리를 확인하세요. 영상이 끝날 때까지 두 손이 모두 떨어졌는지는 확인할 수 없습니다. 이어서 **조각 옮기기**를 선택해 손을 뗀 뒤에도 당근이 용기 안에 남는지 비교해 보세요. PC에서는 왼쪽 메뉴로, 휴대폰에서는 왼쪽 위 메뉴를 열어 다른 데모로 이동할 수 있습니다.

## 같은 사람을 두 화면에서 비교하기

[자세 모델 두 개 실행](https://vision.atrn.ai/browser.html?model=multi&clip=hall&pair=1&at=2.8&line=59&lang=ko)　**두 화면**을 선택하면 같은 시각의 결과를 나란히 봅니다. **뼈대만**을 누르면 원본이 가려집니다. 개인 입력을 끊으려면 사각형 종료 버튼을 누르세요.

[화면을 옮겨도 같은 자세가 나올까요?](https://vision.atrn.ai/browser.html?study=crop&frame=101&metric=repeat&lang=ko)　멀리서 찍은 공사 현장에서 미리 계산한 결과를 둘러보세요. 숫자가 달라지는 프레임을 찾아 그 자리에서 두 모델을 실행해 볼 수 있습니다.

[사용법·집계·한계](camera-lab.ko.md)

## 카드에 표시된 실행 방식

| 표시 | 첫 동작 |
| --- | --- |
| **AI 직접 실행** | [멀리 있는 작업자 찾기](https://vision.atrn.ai/tiles.html?lang=ko&view=local&still=s09-3)에서 모델을 고르고 **이 장면 분석**을 누르세요. 모델 하나가 전체 사진과 겹치는 네 조각을 분석합니다. 같은 후보를 두 방식으로 합쳐 봅니다. 이 사진에는 채점용 정답 상자가 없습니다. |
| **저장된 결과** | [연출한 낙상 다시 보기](https://vision.atrn.ai/fall-review.html?lang=ko&clip=backward&frame=76&mode=pose)는 원본 영상을 불러오지 않고 관절 그림과 저장된 결과만 사용합니다. 이 예시에서 두 규칙이 처음 반응한 3.80초와 4.20초를 오가며 확인하세요. |
| **연구 결과** | [JPEG 압축 실험](https://vision.atrn.ai/evidence.html?lang=ko&condition=jpeg#quality)을 열고 기준을 정할 때 보지 않은 사진에서 결과가 어떻게 바뀌었는지 살펴보세요. 차트를 볼 때 모델을 실행하지 않습니다. |
| **도구·안내** | [사건 구간 기록](https://vision.atrn.ai/annotation.html?lang=ko&clip=paver&tick=8#anWorkspace)에서 먼저 시작과 끝을 표시하고 모델 결과를 열어 비교하세요. 불확실한 구간은 구분해서 기록합니다. |

## 공개 예시에서 내 카메라로

1. [웹캠과 AI 직접 실행](https://vision.atrn.ai/explore.html?lang=ko&input=camera&mode=run)을 함께 고르면 카메라 입력을 받는 실험만 보입니다. 녹화 파일은 [내 파일](https://vision.atrn.ai/explore.html?lang=ko&input=file&mode=run)로 찾으세요. 검색 조건을 바꿔도 카메라가 켜지거나 모델이 실행되지 않습니다.
2. 해당 실험을 열어 입력을 선택하고 추론을 시작합니다. 촬영과 분석 권한이 있는 장소에서만 카메라 사용을 허용하세요. 처음 실행하면 추론 엔진과 가중치를 내려받을 수 있습니다. 인터넷 없이 시연하려면 [장치·오프라인 설치 안내](hardware.ko.md)를 먼저 읽으세요.
3. 4채널 화면에는 [선별 사건 다시 보기](https://vision.atrn.ai/dispatch.html?lang=ko&clip=inspect)와 [실시간 관제](https://vision.atrn.ai/dispatch.html?lang=ko&clip=inspect&view=monitor)가 있습니다. 선별한 사건은 서로 다른 시각에 촬영한 예시입니다. 실시간 관제는 영상이 재생 중이어도 **AI 시작**을 눌러야 분석합니다. 메타데이터만 보관하면 메모리에 있던 이벤트 캡처도 지워집니다.

[![웹캠 입력으로 좁힌 다크 테마 화면. 카메라 사용 권한을 요청하기 전입니다.](images/explore/camera.ko.jpg)](https://vision.atrn.ai/explore.html?lang=ko&input=camera&mode=run)

## 같은 자리로 돌아오기

데모 위쪽의 **데모 찾기**나 뒤로 가기를 누르면 보고 있던 질문과 카드, 스크롤 위치로 돌아옵니다. 질문, 입력, 실행 방식은 링크로 공유됩니다. 직접 쓴 검색어는 주소에 들어가지 않고 탭의 방문 기록에서 복원될 수 있습니다.

화면 언어와 상관없이 문장으로 검색할 수 있습니다. **안전모 안 쓴 사람 찾기**, **is it smoke or steam**, **遠くの人**을 입력해 보세요. 가장 가까운 데모가 맨 위에 나옵니다. 모든 낱말에 맞는 데모가 없으면 그렇다고 알려 줍니다.

**/** 키로 검색창에 들어가고 **Enter**로 첫 결과에 초점을 옮깁니다. **Esc**는 검색어를 지우거나 메뉴를 닫습니다. [휴대폰 화면](images/explore/phone.ko.jpg).

## 직접 검증하기

저장소 최상위에서 로컬 서버를 시작하세요. Node.js와 Playwright Core, Chrome을 갖춘 환경에서 다른 터미널로 아래 검사를 실행하세요. 마지막 명령은 Playwright 버전과 맞는 WebKit이 필요합니다.

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

~~~sh
node --test explore-search.test.mjs
node research/check-header.cjs
EXPLORE_ROUTES=1 node research/check-explore.cjs
ENGINE=webkit EXPLORE_ROUTES=1 node research/check-explore.cjs
~~~

[브라우저 검사](../research/check-explore.cjs) · [화면 캡처](../research/capture-explore.cjs) · [질문과 데모 목록](../explore-tasks.js) · [검색](../explore-search.js). 이동 경로와 표시 상태를 검사합니다. 검출 정확도는 별도로 평가해야 합니다. 연구용이며 실제 안전 판정에 사용하지 마세요.
