[English](source-clock.md)　·　**한국어**　·　[日本語](source-clock.ja.md)

# 20초짜리 영상이 왜 0.02초로 계산될까요?

[**시각표 비교하기 ↗**](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=walkway&using=avg#source-clock)　·　[간격이 길어진 순간](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=factory4&using=avg&packet=21#source-clock)　·　[제외한 타임랩스](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=park&using=avg#source-clock)

공항 영상에서 ffprobe 8.1.1이 보고한 `avg_frame_rate`는 `30000/1`입니다. 599개 간격을 이 값으로 나누면 0.01997초입니다. 영상 패킷 600개의 첫 표시 시각(PTS)과 마지막 표시 시각의 차이는 **19.987초**입니다. 이 영상에서는 `r_frame_rate = 30000/1001`로 바꾸면 오차가 1ms보다 작아집니다. 하지만 역 대합실 영상에서는 두 필드 모두 같은 오차를 냅니다.

![Chrome에서 19.987초와 0.020초를 비교한 화면](images/source-clock/airport.ko.jpg)

원본 9개의 바이트를 검증하고 영상 패킷의 표시 시각을 읽었습니다. **후보 8개, 타임랩스 제외 1개, 독립 현장 평가 등록 0개, 검토를 마친 무사건 구간 0시간**입니다. 이 표본의 영상 내용을 육안으로 확인하거나 모델로 판정하지 않았습니다. 데모는 상대 시간 간격과 계산 결과만 보여 주며 원본 9개를 요청하지 않습니다.

## 한 구간의 차이를 살펴보기

두 번째 예시를 열면 22번째 패킷 직전의 막대가 68.984ms를 가리킵니다. 나머지 226개 간격은 모두 40ms입니다. 평균 프레임률을 고르면 마지막 시각의 오차는 0.127ms에 불과하지만 22번째 패킷에서는 26.315ms입니다. 간격이 길어진 원인은 알 수 없습니다. 영상 끝만 대조하면 중간의 큰 차이를 놓칠 수 있습니다.

<details>
<summary>24fps를 가정한 22번째 패킷의 모바일 화면</summary>

<img src="images/source-clock/interval.ko.jpg" width="345" alt="휴대전화에서 확인한 68.984ms 간격">

</details>

## 원본 9개의 시각표

표의 링크를 누르면 평균 프레임률을 선택한 상태로 마지막 패킷이 열립니다. 오차는 계산한 시간에서 PTS 간격을 뺀 값입니다. 양수면 더 늦게 계산한 것입니다. 공장 영상은 배포처 설명에 명시된 24fps도 대조했습니다. ‘—’는 그 자료의 명시 사양으로 다루지 않았다는 뜻입니다. 화면에서는 모든 파일에서 가정값 24fps를 시험할 수 있습니다.

| 파일 | 패킷 | 기록 시간(초) | avg_frame_rate | 오차(ms) | 24 가정(ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| [공장 01](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=factory1&using=avg&packet=322#source-clock) | 323 | 12.968184 | 2483/100 | 0 | +448.483 |
| [공장 02](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=factory2&using=avg&packet=299#source-clock) | 300 | 11.960000 | 25/1 | 0 | +498.333 |
| [공장 03](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=factory3&using=avg&packet=238#source-clock) | 239 | 9.585179 | 2483/100 | 0 | +331.487 |
| [공장 04](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=factory4&using=avg&packet=227#source-clock) | 228 | 9.108984 | 2918400/117107 | −0.127 | +349.349 |
| [공항](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=walkway&using=avg&packet=599#source-clock) | 600 | 19.987000 | 30000/1 | −19967.033 | — |
| [지하 통로](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=tunnel&using=avg&packet=2448#source-clock) | 2449 | 97.920000 | 25/1 | 0 | — |
| [대합실](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=concourse&using=avg&packet=604#source-clock) | 605 | 10.209000 | 21902/339 | −860.265 | — |
| [주차장](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=parking&using=avg&packet=1909#source-clock) | 1910 | 63.633000 | 30/1 | +0.333 | — |
| [타임랩스](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&clock=park&using=avg&packet=920#source-clock) | 921 | 30.697000 | 2997/100 | +0.364 | — |

## 어떤 시각을 기준으로 삼나요?

0부터 시작하는 번호 n에 대해 `(PTS[n] − PTS[0]) × time_base`를 계산합니다. 비교값은 `n ÷ rate`입니다. 화면은 첫 패킷을 1번으로 표시합니다. 한 패킷이 한 번의 촬영에 대응한다고 가정할 수 없습니다. 재생 시각이 정확해도 실제 현장 시각, 카메라 사이의 동기화, 추론 지연이나 브라우저의 렌더링 시각은 알 수 없습니다. 타임랩스도 재생 간격은 일정할 수 있습니다.

이 9개 파일은 읽은 순서대로 영상 표시 시각이 증가했습니다. 이 검사는 시각 누락·역전·반복, 손상 또는 폐기 표시, 큰 간격이 있으면 중단합니다. 일부 정상 파일도 제외될 수 있습니다. 영상 길이가 없는 WebM·Matroska는 첫 영상 표시 시각과 마지막 표시 시각 사이만 인정하고, 컨테이너가 먼저 끝나면 거기서 자릅니다. 마지막 이미지의 추정 시간과 남은 음성은 더하지 않습니다. 재인코딩, 참여자·장소 중복, 촬영 거리, 권한과 사건 정답은 별도로 확인해야 합니다.

FFmpeg · [AVPacket](https://ffmpeg.org/doxygen/trunk/structAVPacket.html) · [AVStream](https://ffmpeg.org/doxygen/trunk/structAVStream.html) · [ffprobe](https://ffmpeg.org/ffprobe.html)

## 선정 방법과 이용 조건

생산시설 자료에서는 전체 배포본에서 SHA-256이 한 번만 나오는 학습 폴더 항목만 골랐습니다. 미리 기록한 시드로 네 분류 안에서 각각 정렬해 첫 파일을 택했습니다. 네 파일의 해시가 모두 배포처와 일치합니다. 한 시설에서 뽑은 소수의 사례이므로 분류별 발생 빈도는 추정할 수 없습니다.

굴착 공사 영상 압축 파일 4개에서 처음에는 헤더만 읽어 MP4 항목 12, 22, 6, 2개를 확인했습니다. 이후 별도 조사에서 42개 모두 압축을 풀어 검사했습니다. 이 조사에 쓴 원본 9개와는 따로 집계합니다. [패킷 검사와 제외 기준](field-streams.ko.md) · [합성 예시로 표시 순서 확인 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/catalog.html?lang=ko&archive=0&frame=4#field-streams)

검증 코드는 Apache-2.0입니다. 모델 가중치를 사용하지 않았습니다. 상대 간격, 계산 결과, 표본 선택 규칙만 공개합니다. 영상 원본, 음성, 절대 시각과 공장 영상의 개별 파일 식별자는 포함하지 않습니다. 원본별 이용 조건은 별도로 적용됩니다.

- Oğuzhan Önal, Emre Dandıl (2024). [Video Dataset for Safe and Unsafe Behaviours, v1](https://data.mendeley.com/datasets/xjmtb22pff/1). Mendeley Data. [10.17632/xjmtb22pff.1](https://doi.org/10.17632/xjmtb22pff.1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Cheng Zhao, Weiwei Ye, Jinquan Xing, Xingyu Zhang, Jialun Niu, Huiguan Chen (2025). [A Comprehensive Image and Video Dataset for Computer Vision-Based Safety Monitoring in Foundation Pit Construction, v2](https://data.mendeley.com/datasets/xjm2czccx9/2). Mendeley Data. [10.17632/xjm2czccx9.2](https://doi.org/10.17632/xjm2czccx9.2) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Life-Of-Vids · [Airport moving walkway](https://commons.wikimedia.org/wiki/File:Airport_moving_walkway.webm) · 2017-03-13 · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- Sounds of Changes / Työväenmuseo Werstas / Laura Vaara · [The Station Tunnel of the Tampere Station](https://commons.wikimedia.org/wiki/File:The_Station_Tunnel_Of_The_Tampere_Station.webm) · 2018-12-10 · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Celsoazevedo · [King’s Cross Station, January 2025](https://commons.wikimedia.org/wiki/File:King%E2%80%99s_Cross_Station,_London,_UK_-_January_2025.webm) · 2026-01-28 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- HendrixHammer · [Vacuum-cleaning the roof of a shopping cart shed](https://commons.wikimedia.org/wiki/File:Vacuum-cleaning_the_roof_of_a_shopping_cart_shed.webm) · 2026-08-01 · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- YellowstoneNPS / Jacob W. Frank · [Tower Fall parking area timelapse](https://commons.wikimedia.org/wiki/File:Tower_Fall_parking_area_timelapse_%2836948468311%29.webm) · 2025-05-25 · [Public domain](https://commons.wikimedia.org/wiki/File:Tower_Fall_parking_area_timelapse_%2836948468311%29.webm)

[Apache-2.0](../LICENSE) · [JSON](../outputs/source-clock.json) · [SHA-256](../research/source-clock-sample.json) · [등록 기준](../research/field-intake.ko.md)

## 검사 재현

저장소 루트에서 Python 3.10 이상으로 각 시점의 차이를 다시 계산합니다. 인터넷, 원본과 추가 패키지가 필요 없습니다.

```sh
python3 research/source_clock.py
python3 -m unittest test_packet_clock test_source_clock
```

선택 사항입니다. 첫 명령은 배포 목록과 지정한 압축 헤더를 확인하고, 둘째는 `work/field/clock-check/`에 링크와 파일 해시를 담은 비공개 목록을 만듭니다. 두 명령 모두 배포처에 연결합니다. 허용된 경우에만 원본을 구하세요. 목록과 원본은 공개 폴더에 두지 마세요. 비공개 폴더 아래 `media/`에 원본을 확장자 없이 SHA-256 값으로 저장합니다. 마지막 명령은 ffprobe 8.1.1로 대조해 폴더마다 한 번만 결과를 기록합니다. 검사 통과 여부와 공개 권한은 별개입니다.

```sh
python3 research/source_clock.py --remote
python3 research/source_clock.py --index clock-check
```

```sh
python3 research/source_clock.py --local clock-check
```

[Python](../research/source_clock.py) · [PTS](../research/packet_clock.py) · [RAR5](../research/field_archives.py) · [Playwright Core / Chrome](../research/check-source-clock.cjs)
