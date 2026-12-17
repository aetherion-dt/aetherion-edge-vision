# 로컬 실행과 검증, 배포 파일 만들기

[English](local.md) · **한국어** · [日本語](local.ja.md)

[← 프로젝트 개요](../../README.ko.md)　·　[데모 찾기 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko)　·　실험 안내 7 / 7

연구용으로 공개한 예시입니다. 실제 안전 판정에 사용하지 마세요. 명령어는 저장소 최상위에서 실행합니다.

## 로컬 실행과 재현

저장소를 내려받아 최상위 폴더에서 Python 3.9 이상으로 실행합니다. 공개 사이트와 내려받은 코드의 버전이 다르면 아래 로컬 주소에서 같은 화면을 확인할 수 있습니다.

~~~sh
python3 quickstart.py --no-open --port 8787
~~~

[112번 프레임](http://127.0.0.1:8787/evidence.html?frame=112&lang=ko) · [평가 결과](http://127.0.0.1:8787/evidence.html?lang=ko#holdout) · [JPEG 재압축](http://127.0.0.1:8787/evidence.html?lang=ko&condition=jpeg#quality)

- **오프라인 실행**　[장비와 설치 안내](../hardware.ko.md)에서 기본 모델과 전체 모델의 캐시 준비 방법을 확인하세요. 외부 접속 없이 실행하려면 먼저 해당 프로필의 다운로드와 검증을 마쳐야 합니다.
- **RT-DETRv4-S 실추론**　기본 실행 화면에서는 이 연구의 집계값을 살펴볼 수 있습니다. 직접 추론하려면 [연구 환경](../detector-trial.ko.md)에서 공식 체크포인트를 변환하고 `study` 프로필을 실행하세요. 공개 배포물에는 가중치가 없습니다.
- **검증**　`python3 -m unittest test_home test_detector_evidence test_offline`과 `python3 research/render_guide.py --check`로 기준 상자, 집계값, 로컬 제공 범위와 도표를 확인합니다. [브라우저 검사](../../research/check-evidence.cjs) · [화면 재촬영](../../research/capture-guide.cjs)
- **검증용 ZIP 만들기**　Python 3.10 이상에서 `python3 research/package_demo.py --check`로 파일과 문서 링크를 검사합니다. `--check`를 빼고 실행하면 `work/release/`에 데모와 [공개 측정 자료](../../data/browser-timing-v1/README.ko.md)를 담은 ZIP이 생성됩니다. 압축을 푼 뒤 `python3 research/verify_browser_timing.py`로 검산하세요. 개인 자료와 모델 가중치는 포함하지 않습니다.

[동작·낙상 구간 분석](../pose-actions.ko.md)은 Python 3.12와 NumPy, Node를 사용합니다. `python -m unittest test_action_study test_alert_study test_cadence`로 오프라인 검사를 실행하고 `python3 research/render_fall_brief.py`로 웹 연구 요약을 다시 만듭니다. [PDF·공유용 미리보기](../../research/print-fall-brief.cjs)와 [실제 브라우저 캡처](../../research/capture-studies.cjs)에는 Chrome과 `playwright-core`가 필요합니다.

## 개인정보와 이용 조건

비교 홈은 영상과 소리를 녹화하지 않으며 영상 프레임을 서버로 전송하지 않습니다. 탭을 숨기면 홈의 카메라 입력이 종료됩니다. 관제 화면은 이벤트 캡처를 메모리에 최대 40장 보관합니다. **메타데이터만 보관**을 켜면 기존 캡처도 지웁니다. 개인 영상을 다룰 때는 권한을 먼저 확인하세요. 합성하거나 서로 다른 영상을 이어 붙인 장면은 독립적인 현장 관측으로 집계하지 않습니다.

- [프로젝트 코드와 자체 도표 · Apache-2.0](../../LICENSE) · [영상별 원본·라이선스·변경 사항](../../media/SOURCES.ko.md) · [브라우저 모델의 출처와 해시](../../browser-models.json). 외부 모델 가중치와 영상에는 각각의 이용 조건이 적용됩니다.
- [데이터 매니페스트](../../research/data-manifest.ko.md) · [대상자별 분할과 이벤트 평가 계획](../../research/validation-protocol.ko.md) · [쓰러짐 파일럿](../../outputs/GMDCSA24-PILOT.ko.md) · [연구 기록 전체](../notebook.ko.md)

---

[← 입력 조건별 검출기 비교](detectors.ko.md)　·　[데모 찾기 ↗](https://aetherion-dt.github.io/aetherion-edge-vision/explore.html?lang=ko)
