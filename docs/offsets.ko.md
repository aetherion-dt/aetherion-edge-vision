[English](offsets.md)　·　**한국어**　·　[日本語](offsets.ja.md)

# 주차장 두 화면이 12초 어긋난 이유

[검증 계획](../research/offsets-plan.json) · [배포처의 시각표](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/meva-clip-camera-and-time-table.txt) · [보정식 설명](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/metadata/clip-table-readme.md) · [동작 주석 목록](https://gitlab.kitware.com/meva/meva-data-repo/-/blob/421841a75577b697c314e952e585aecbb1b99e17/annotation/DIVA-phase-2/MEVA/kitware/list-of-annotated-meva-clips.txt)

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
