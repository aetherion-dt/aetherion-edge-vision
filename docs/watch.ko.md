# 한 프레임이 빠지면 무엇이 달라질까요?

[English](watch.md) · [한국어](watch.ko.md) · [日本語](watch.ja.md)

[Field desk ↗](https://vision.atrn.ai/watch.html?lang=ko)　연구용입니다. 실제 안전 판정에 쓰지 마세요.

매초 한 번씩 추적 표본을 빼고 구역을 옮겨 1초 체류 장면을 찾아보세요. SigLIP 2로 영상 네 편을 검색하거나 세 동작의 자세 표본을 가려 볼 수 있습니다.

![연출된 자세와 검색 점수순 영상 네 편](images/watch-study.ko.jpg)

**추적.** 세 번째 표본부터 다섯 번에 한 번씩 관측을 뺐습니다. 상자 중심의 속도가 일정하다고 가정해 두 번의 누락까지 연결합니다. 복도 G423에서 누락 전후에 모두 검출되고 대상이 명확한 21쌍이 모두 이어졌습니다. 인접 프레임만 잇는 규칙은 구조상 공백을 넘지 못합니다. 한쪽이라도 놓친 사람은 평가에서 빠지고 같은 사람이 여러 번 포함될 수 있습니다. 번호는 영상 안에서만 유효합니다. 상자 하단 중앙이 세로 구역에 연속 여섯 번 들어오면 1초 체류로 셉니다.

**자세.** GMDCSA-24 한 명의 연출 동작 세 가지에서 몸통이 60도 이상 기울면 순간 후보로 표시합니다. 시계열은 기울기 0.35초 이상, 유효한 이력 0.40초, 1.5초 내 화면 높이의 10% 이상 골반 하강을 더 확인합니다. 어깨나 골반 점수가 0.4 미만이면 보류합니다. 5Hz에서 1.8초 이상 2.8초 미만의 자세 표본을 지우니 넘어짐 후보가 사라졌습니다. 실제 물체로 가리는 효과는 측정하지 않았습니다.

**검색.** 초당 한 장씩 총 40장을 문장과 비교해 영상별 최고 점수 장면을 고릅니다. 영상 확인 후 언어별 네 문장을 만들었습니다. 웹은 저장된 유사도 점수를 재생합니다. 새 문장은 아래 마지막 명령으로 로컬에서 검색합니다.

## YOLO26s × RT-DETRv4-S

두 모델은 디코딩한 같은 프레임을 0.2초마다 봅니다. YOLO26s는 여백을 채워 비율을 유지하고 0.35를 기준으로 씁니다. RT-DETRv4-S는 정사각형으로 늘려 0.51을 적용합니다. 두 입력 모두 640 × 640입니다. 점수가 높은 순으로 IoU 0.50 이상인 표기에 한 번씩 대응시킵니다. 일부 인물만 표기돼 있고 같은 인물이 여러 프레임에 포함됩니다. 교량은 정답 표기가 없습니다.

**정정.** 첫 배포에서 프레임 안의 동일 좌표가 중복 집계됐습니다. 중복 57건을 제거하니 G340에서 A의 일치 수가 104건에서 59건으로 바뀌었습니다. 추적 평가에서도 대상이 모호한 표기를 제외합니다. 기존에 살펴본 원본 중 일부를 골라 비교한 결과라 모델의 일반적인 우열을 가릴 수 없습니다.

| MEVA | YOLO26s | RT-DETRv4-S |
|---|---:|---:|
| G424 | 5 / 400 | 26 / 400 |
| G423 | 113 / 210 | 110 / 210 |
| G340 | 59 / 394 | 73 / 394 |

[JSON](../outputs/watch.json) · [SigLIP 2](../outputs/watch-search.json) · [Node.js](../outputs/watch-review.json) · [ONNX](detector-trial.ko.md)

```sh
node research/watch-review.cjs
python research/watch_search.py work/siglip2 "two people in the hallway"
```

[SigLIP 2 · Apache-2.0](https://huggingface.co/google/siglip2-base-patch16-224/tree/75de2d55ec2d0b4efc50b3e9ad70dba96a7b2fa2) → `work/siglip2/` · [Python 3.12](../research/detector-requirements.txt) · [Transformers 4.57.6](../research/watch_search.py)

[MEVA · Kitware Inc. / IARPA · CC BY 4.0 · Mikael Maffei / Sounds of Changes · CC BY 3.0 · GMDCSA-24 v2.0 · Alam et al. · CC BY 4.0](../media/SOURCES.ko.md)
