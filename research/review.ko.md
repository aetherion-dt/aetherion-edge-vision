# 이벤트 검토와 샘플링 시작점

[English](review.md) · [한국어](review.ko.md) · [日本語](review.ja.md)

[Demo](https://aetherion-dt.github.io/aetherion-edge-vision/review.html) · [JSON](../outputs/review-check.json) · [Media](../media/SOURCES.ko.md)

키워드 검색 후 첫 후보를 확인하고 검토 결과를 선택해 전체 여섯 조건을 내보냅니다. 20 Hz 타임라인의 주황색은 관절 신뢰도 부족을 뜻합니다. 정형 일지에는 영상과 좌표가 포함되지 않습니다. 메모는 현재 탭에서만 유지됩니다.

기존 GMDCSA-24 대상자 1의 안전모 데모용 앉기 영상에서 RTMPose-s 관절을 추출하고, 연출 낙상 영상의 아래 20%를 검게 처리한 후 재추론했습니다. 20 Hz 원본 낙상은 12/117, 가림 낙상은 0/117(보류 57), 앉기는 0/126 샘플에서 후보가 나왔습니다. 이전 23 FPS 파일럿과 입력이 다릅니다.

+f 버튼은 재표본화 시작 프레임을 바꿉니다. 가림 10 Hz에서 시작점 0은 후보 2개, 1은 0개였습니다. 과거 최대 1.5초를 보며 round(0.4 × Hz)개 연속 관측을 요구합니다. 표본 간격이 달라지면 실제 지속시간도 달라지며 신뢰도가 낮은 프레임을 건너뛸 수 있습니다. 저속 샘플링이 유리하다는 결론을 내릴 수 없습니다.

다음 실험은 동일 이벤트 구간에서 시간 규칙만 사용한 조건과 로컬 시각언어모델을 추가한 조건을 비교합니다. 근거 시각과 보류를 허용하고 최종 확인은 사람이 수행합니다. 미사용 대상자에서 시간당 오경보, 누락, 근거 없는 설명, 지연, 검토 시간을 측정합니다. 현재는 키워드 검색과 정형 일지를 구현했고 모델 기반 재검증은 연구 계획입니다.

```sh
node research/review-check.cjs
# Optional · RTMPose-s + jq
python research/extract_pose.py media/ppe.mp4 work/sit-full.json
python research/extract_pose.py media/fall.mp4 work/masked-full.json --mask-bottom .2
for clip in sit masked; do
  jq -c '[.frames|to_entries[]|[.key/20, (.value[5:]|map(map(. *10000|round/10000)))]]' work/$clip-full.json > work/$clip.json
done
```
