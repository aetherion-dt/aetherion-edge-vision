[English](field-streams.md)　·　**한국어**　·　[日本語](field-streams.ja.md)

# 표시 시각이 뒤섞이면 영상이 손상된 걸까요?

[**5개 화면의 순서를 따라가기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&archive=0&frame=4#field-streams) · [두 파일을 모두 제외한 이유](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&archive=4&frame=4#field-streams) · [집계 자료](../outputs/field-streams.json) · [원본과 기준값](../research/pit-sources.json)

**굴착 공사 영상 42편 중 38편이 기술 검사를 통과했습니다.** 그중 3편을 비공개 검토 대기 목록에 남겼습니다. 독립 평가에 등록한 영상은 0편이고, 검토가 끝난 무사건 시간도 0시간입니다. 화면 내용과 인원수를 살펴보거나 모델로 분석하지 않았습니다.

[![집계와 합성 예시. 파일에서 두 번째로 읽은 화면을 다섯 번째로 표시합니다.](images/streams/order.ko.jpg)](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&archive=0&frame=4#field-streams)

웹의 5개 화면은 **합성 예시**입니다. 160 ms를 누르면 파일을 읽을 때 두 번째인 화면이 표시할 때는 다섯 번째가 됩니다. 앞 장면을 복원할 때 뒤에 표시할 장면을 먼저 읽을 수 있기 때문입니다. [FFmpeg의 디코딩 시각과 표시 시각](https://ffmpeg.org/doxygen/8.0/structAVPacket.html)을 구분해야 합니다.

## 파일 내용과 시간은 따로 검사합니다

| 묶음 | 파일 | 패킷 | 읽기 순서 통과 | 표시 순서 통과 | 손상 제외 | 크기 미달 | 기술 검사 통과 | 대기 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 01 | 12 | 8,051 | 0 | 12 | 0 | 1 | 11 | 1 |
| 02 | 22 | 19,366 | 0 | 22 | 0 | 1 | 21 | 1 |
| 03 | 6 | 9,710 | 0 | 6 | 0 | 0 | 6 | 1 |
| 04 | 2 | 10,074 | 1 | 1 | 2 | 0 | 0 | 0 |
| **Σ** | **42** | **47,201** | **1** | **41** | **2** | **2** | **38** | **3** |

1. 압축 파일 4개의 크기와 SHA-256, 각 항목의 CRC-32가 일치했습니다. MP4 파일 전체의 바이트와 영상 패킷의 순서·길이·내용을 각각 대조했습니다. 둘 다 42개가 서로 달랐습니다. 편집본이나 재인코딩한 영상이 같은 촬영에서 나왔을 가능성은 남아 있습니다.
2. 40편은 파일 순서대로 읽으면 표시 시각이 역행하는 구간이 있었지만, 표시 순서에서는 모두 검사를 통과했습니다. 디코딩 시각이 증가하고 표시 시각은 중복 없이 시작점이 맞아야 합니다. 패킷의 위치 변화는 최대 8칸까지 허용했고, 실제 최댓값은 3칸이었습니다. 표시 간격은 중앙값의 두 배 이하여야 하며 250 ms 이하여야 합니다.
3. 두 파일에서 H.264 오류가 발생해 원본 위치와 패킷 해시를 대조하고 각 데이터 단위의 길이를 확인하는 검사를 추가했습니다. 묶음 04에서 각각 1개와 2개 패킷이 길이 검사에 실패했습니다. 이 중 한 파일은 시각이 정상이었지만 두 파일을 모두 제외했습니다. 오류를 고쳐서 다시 넣지 않았습니다.
4. 긴 변 1,920픽셀, 짧은 변 1,080픽셀에 미달한 두 파일을 더 제외했습니다. 시간 정보와 길이가 유효하고 양쪽 기준으로도 5초 이상인 파일 중 각 묶음에서 최대 1개를 시드와 파일 해시로 골랐습니다. 비공개 3편의 유효 구간 합계는 68.065초입니다. 디코딩한 3,243프레임 모두 표시 시각이 일치했습니다. 무사건 시간으로 계산하지 않았습니다.

<img src="images/streams/phone.ko.jpg" alt="모바일에서 네 번째 묶음을 선택하면 패킷 3개가 잘못되어 두 파일을 제외한 이유가 보입니다." width="295">

## 재현 방법

[집계 검사 코드](../research/pit_inventory.py)는 기본 실행 시 인터넷이나 원본 영상이 필요 없습니다.

~~~sh
python3 research/pit_inventory.py
python3 -m unittest test_pit_inventory
~~~

원본은 허용된 경우에만 별도로 받으세요. 위의 배포 목록과 같은 RAR 4개를 `work/field/pit-screen/archives/` 아래 두세요. 이 검사에는 FFmpeg 8.1.1의 ffprobe와 bsdtar 3.5.3을 썼습니다. 첫 명령은 임시 파일 한 개씩 처리합니다. 두 번째 명령은 `queue/`가 없을 때만 실행하세요. 검토용 사본과 비공개 목록을 만들고 화면을 저장하지 않고 디코딩해 시각을 대조합니다. 작업 폴더를 공유하지 마세요.

~~~sh
python3 research/pit_inventory.py --inspect pit-screen
python3 research/pit_inventory.py --inspect pit-screen --keep --decode
~~~

[웹 검사](../research/check-streams.cjs)는 `python3 quickstart.py --no-open --port 8787`로 데모를 연 뒤 다른 터미널에서 실행합니다. Node.js, playwright-core, Chrome과 playwright-core 버전에 맞는 WebKit 실행 환경이 필요합니다. 집계가 변조됐을 때의 동작과 키보드 조작을 포함합니다.

~~~sh
node research/check-streams.cjs http://127.0.0.1:8787/
ENGINE=webkit node research/check-streams.cjs http://127.0.0.1:8787/
~~~

## 출처와 제한

Cheng Zhao, Weiwei Ye, Jinquan Xing, Xingyu Zhang, Jialun Niu, Huiguan Chen (2025). [A Comprehensive Image and Video Dataset for Computer Vision-Based Safety Monitoring in Foundation Pit Construction, v2](https://data.mendeley.com/datasets/xjm2czccx9/2). Mendeley Data · [10.17632/xjm2czccx9.2](https://doi.org/10.17632/xjm2czccx9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

발췌 영상을 배포하지 않습니다. 공개한 자료는 파일 속성을 집계한 수치, 코드와 합성 도식입니다. 각 파일이 어느 장소에서 얼마나 멀리 떨어진 사람들을 촬영했는지, 다른 자료와 참여자가 겹치는지에 관한 판단은 남아 있습니다. [현장 평가 등록 기준](../research/field-intake.ko.md) · [원본 9개로 시간을 대조한 별도 연구](source-clock.ko.md) · [예측을 가리고 검토하는 방법](annotation.ko.md).
