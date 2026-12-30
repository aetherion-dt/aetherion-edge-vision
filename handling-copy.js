import { binNotes } from "./handling-bins.mjs";
import { rankNotes } from "./handling-rank.js";
import { translate } from "./handling-cases.mjs";

export function labels(locale) {
  const t = translate(locale);
  const copy = {
    families: "작업 종류|Task|作業の種類",
    case: "사례 선택|Choose a recording|事例を選択",
    nextCase: "다음 사례|Next case|次の事例",
    steps: "장면별 해설|What to look for|場面ごとの解説",
    action: "현장에서 확인할 점|What to check on site|現場での確認点",
    play: "재생|Play|再生",
    pause: "일시 정지|Pause|一時停止",
    again: "다시 재생|Replay|再生し直す",
    prev: "이전 장면|Previous sample|1コマ戻す",
    next: "다음 장면|Next sample|1コマ進む",
    speed: "재생 속도|Playback speed|再生速度",
    seek: "그래프에서 장면 찾기|Scrub through the recording|グラフで場面を選ぶ",
    home: "처음 각도로|Reset view|視点を戻す",
    in: "확대|Zoom in|拡大",
    out: "축소|Zoom out|縮小",
    loading:
      "영상을 불러오고 있습니다|Loading the recording|映像を読み込んでいます",
    failed:
      "영상을 불러오지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.|The recording could not be loaded. Check your connection and try again.|読み込めませんでした。接続を確認してから、もう一度お試しください。",
    unsupported:
      "이 브라우저에서는 깊이 데이터를 열 수 없습니다. 최신 버전으로 업데이트해 주세요.|This browser cannot open the depth data. Update your browser to continue.|このブラウザーでは深度データを開けません。最新版をお使いください。",
    retry: "다시 시도|Try again|再試行",
    related:
      "케이블을 놓친 순간 비교|Compare cable handoffs|ケーブルの受け渡しを比較",
    labs: "에테리온 오픈소스|Aetherion Open Source|エテリオンのオープンソース",
    research:
      "분석 코드와 검증 결과|Analysis code and results|解析コードと検証結果",
    sourceLink: "기록과 분석 방법 ↓|About the data ↓|データと解析方法 ↓",
    methodTitle:
      "데이터 출처와 분석 방법|Data, method and limitations|データの出典と解析方法",
    signalTitle: "그래프 읽는 법|Reading the traces|グラフの見方",
    limitsTitle:
      "이 기록으로 알 수 있는 범위|What the recording can tell us|記録から分かる範囲",
    inspect: "영상을 눌러 깊이 확인|Tap to inspect depth|タップで深度を確認",
    rotate: "드래그로 회전|Drag to rotate|ドラッグで回転",
    depth: "3D 깊이|3D depth|3D 深度",
    colour: "컬러 3D|3D colour|3D 実色",
    flat: "깊이 지도|Depth map|深度マップ",
    flow: "이동 방향|Motion|移動方向",
    bright: "화살표와 영상|Motion on film|映像と矢印",
    near: "가까운 곳 → 먼 곳|Near → far|近い → 遠い",
    probe: "측정값|Depth|深度値",
    blank: "측정값 없음|No reading|深度なし",
    film: "영상 크게 보기|Enlarge recording|映像を拡大",
    model: "분석 화면 크게 보기|Enlarge analysis|解析画面を拡大",
    restore: "나란히 보기|Show both views|並べて表示",
    viewLabel:
      "화면을 드래그하거나 방향키로 돌려 보세요. 두 손가락이나 +, −로 확대하고 축소할 수 있습니다.|Drag or use the arrow keys to rotate. Pinch or use + and − to zoom.|ドラッグまたは矢印キーで回転、ピンチまたは＋と−で拡大縮小できます。",
    cover: "깊이 측정 범위|Depth coverage|深度取得率",
    nearOnly: "가까운 곳|Near|近い",
    farOnly: "먼 곳|Far|遠い",
    marker: "표시|Highlight|印",
    frame: "프레임|Frame|フレーム",
    clock: "구간 재생 시간|Elapsed time in clip|クリップの経過時間",
    record: "녹화 영상|Recorded|録画",
    recorded: "실험 영상|Lab recording|実験記録",
    assembly: "부품 조립|Assembly|部品組み立て",
    parcel: "포장 검사|Packaging|梱包",
    shelf: "선반 정리|Shelving|棚入れ",
    bin: "로봇 경로|Tool paths|ロボットの軌跡",
    stow: "창고 적재|Stowing|倉庫格納",
    seen: "부품이 보임|Part visible|部品あり",
    empty: "손가락 사이에 부품이 안 보임|Appears empty|部品が見えません",
    open: "손가락이 벌어짐|Fingers apart|指が開いています",
    pending: "판단 보류|Inconclusive|判定保留",
    conflict:
      "영상과 관절 기록이 다름|Image and gap disagree|映像と指の開きが不一致",
    few: "추적할 점이 부족함|Few tracks|追跡点が不足",
    reference: "비교 기준 장면|Reference frame|基準のコマ",
    moving: "움직임 비교 중|Comparing motion|動きを比較",
    baseline: "감지 기준 이내|Below alert level|検出基準以下",
    alert: "예상보다 큰 움직임|Excess motion|予測を超える動き",
    uncertain: "판단 보류|Insufficient data|観測不足",
    still: "기록 사진|Snapshot|記録画像",
    guide:
      "장면별 해설과 점검 방법은 원본 기록을 검토해 작성했습니다. 이 데모에서는 실제 로봇을 제어하지 않습니다.|The scene notes and checks are editorial interpretations. The replay sends no commands to a robot.|場面の解説と確認項目は映像を見て作成しました。ロボットへの指令は送りません。",
    trail: "다음 사례 보기|Next case|次の事例",
    sourceEvent: "원본에 표시된 구간|Source annotation|元の注釈区間",
    sourceOnset: "원본에 표시된 시점|Source onsets|元の注釈の開始点",
  };
  return Object.fromEntries(Object.entries(copy).map(([k, v]) => [k, t(v)]));
}
export function notes(locale, family) {
  const t = translate(locale);
  if (family === "assembly")
    return {
      lens: t("손목 카메라|Wrist camera|手首カメラ"),
      second: t("작업대 카메라|Overhead|俯瞰カメラ"),
      toggle: t("분석 영역|Model area|解析範囲"),
      a: t("AI 인식 점수|Visual score|画像スコア"),
      b: t("손가락 간격 지표|Gap index|開き幅の指標"),
      how: t(
        "노란 테두리는 AI가 살펴보는 범위입니다. 손가락 사이에 부품이 있다고 판단할수록 점수가 높아집니다. 세 장면 연속으로 점수가 높고 손가락 간격도 일정해야 ‘부품이 보임’으로 표시합니다. 간격은 관절 기록을 1,000배 한 상대값입니다.|The yellow box is the model input. The score reflects evidence for material between the fingers. The “visible” cue requires three high scores and a stable joint reading. The finger gap is a relative joint value scaled by 1,000.|黄色の枠がAIの入力です。指の間に部品があると推定するほど点数が高くなります。3コマ連続で高得点かつ関節値が安定したときだけ部品ありと表示します。指の間隔は関節値を千倍した相対値です。",
      ),
      quality: t(
        "103회 실험에서 고른 307장을 실험별로 나눠 교차 검증했습니다. AI는 빈손인 장면 두 장을 잘못 판정했습니다. 별도 실험 9회에서 고른 27장은 모두 맞혔지만, 판독 시점은 제한적입니다. 막대를 처음 잡으려던 266번 프레임은 이 평가에 포함되지 않았습니다.|The classifier made two false positives on 307 labeled frames from 103 trials in grouped cross-validation. It matched all 27 sampled frames from nine held-out trials. Only selected instants were labeled. The error at frame 266 of the missed bar attempt falls outside those instants.|103試行の307枚を試行単位で交差検証し、空の手を2枚誤検出しました。別の9試行で選んだ27枚は一致しましたが、特定の時点だけの評価です。棒をつかみ損ねた例のフレーム266は含まれていません。",
      ),
      caveat: t(
        "실험자가 의도적으로 실수를 재현하고 원격 조작으로 수습한 기록입니다. 3D는 두 카메라에서 각각 측정한 깊이와 추정한 시야각을 사용합니다. 카메라를 바꿔도 그래프에는 손목 카메라로 분석한 점수가 표시됩니다. 빈 곳은 측정하지 못한 부분입니다. 거리나 잡는 힘을 잴 수 없습니다.|A teleoperator deliberately introduced errors and handled recovery on a research bench. Each view uses its own depth samples with approximate camera geometry. The visual score always uses the wrist image. Gaps are missing readings. The display cannot measure physical distance or gripping force.|研究用の作業台で遠隔操作者が意図的に失敗を再現し、復旧しました。3Dは各カメラの実測深度と推定画角を使います。スコアは常に手首の映像が基準です。空白は欠測です。実距離や把持力の測定には使えません。",
      ),
      origin: "REBOOT",
      url: "https://nanayawoa.github.io/REBOOT/",
    };
  if (family === "parcel")
    return {
      lens: t("상품 확대|Close-up|拡大映像"),
      second: t("전체 영상|Wide view|全体映像"),
      toggle: t("비교 영역|Regions|比較範囲"),
      a: t("A 구역 변화|Change in A|A の変化"),
      b: t("B 구역 변화|Change in B|B の変化"),
      how: t(
        "그래프는 직전 장면보다 밝기가 24단계 이상 달라진 픽셀의 비율입니다. 화살표는 두 장면에서 같은 무늬를 찾아 이동한 방향과 거리를 그린 것입니다. 2픽셀보다 짧은 움직임은 생략했습니다.|Each line shows the share of pixels whose brightness changed by at least 24 levels since the previous frame. Arrows follow matching features. Displacements below two pixels are omitted.|前のコマから明るさが24階調以上変わった画素の割合です。矢印は一致した特徴点の移動を表し、2画素未満の動きは省いています。",
      ),
      quality: t(
        "A와 B는 영상을 보고 고른 구역입니다. 화살표가 적으면 화면을 가린 물체가 있거나 따라갈 무늬가 부족할 수 있습니다. 어두운 배경과 원래 영상 사이를 전환해 확인하세요.|A and B were chosen by inspection. Few arrows may reflect occlusion or lack of texture. Switch between the dimmed and original views to check.|AとBは映像から選んだ領域です。矢印が少ない場合は遮りや模様の不足が考えられます。背景の明るさを切り替えて確認します。",
      ),
      caveat: t(
        "아마존 물류센터에서 촬영한 2D 영상입니다. 포장이 열리거나 일부가 분리된 시점은 원본에 표시돼 있습니다. 화살표만으로 낙하나 파손 여부, 실제 이동 거리를 판단할 수 없습니다.|These are 2D recordings from Amazon fulfilment centres. Packaging events come from the source labels. Arrows alone cannot establish a drop, damage or physical distance.|Amazonの物流拠点で撮影された2D映像です。開封や分離の時点は元の注釈です。矢印だけでは落下や破損、実際の距離は判断できません。",
      ),
      origin: "ARMBench",
      url: "https://huggingface.co/datasets/amazon/armbench-defect-video",
    };
  if (family === "bin") return binNotes(t);
  if (family === "stow") return rankNotes(t);
  return shelfNotes(t);
}

function shelfNotes(t) {
  return {
    lens: t("로봇 카메라|Head camera|頭部カメラ"),
    toggle: t("변화가 큰 곳|Highlight change|変化の大きい箇所"),
    a: t("측정한 변화|Observed change|実測変化率"),
    b: t("예상한 변화|Expected change|予測変化率"),
    how: t(
      "다섯 프레임 전과 비교해 움직이거나 깊이가 크게 달라진 부분의 비율을 구합니다. 이때 로봇팔을 가리고 카메라의 움직임을 보정합니다. 노란 테두리는 변화가 가장 큰 곳입니다. 정상 작업 48건으로 학습한 모델이 관절과 카메라 움직임으로 예상 변화량을 계산합니다.|The chart shows the share of the view that moved or changed depth over five frames. We mask the arm and compensate for camera motion. Yellow outlines the most active tile. A model trained on 48 normal trials predicts change from joint and camera motion.|5コマ前と比べ、動きや奥行きの変化が大きい部分の割合です。ロボットの腕を除外し、カメラの動きを補正します。黄色は変化の最も大きな領域です。正常な48試行から学習したモデルが、関節やカメラの動きから変化率を予測します。",
    ),
    quality: t(
      "변화 점수가 높을수록 모델의 예상을 크게 벗어난 움직임입니다. 별도로 남겨 둔 정상 작업 6건에서 감도별 기준을 정했습니다. 최근 세 장면 중 두 장면 이상에서 기준을 넘으면 경보를 표시합니다. 경고가 원본의 이상 구간과 한 장면이라도 겹치면 감지한 것으로 셉니다. 경고가 없어도 정상이라고 단정할 수 없습니다.|The score scales excess motion by typical prediction error. Six separate normal runs set the alert levels. Two of the last three frames must exceed the limit. An alert inside a labeled interval counts as a hit, even for one frame. Silence does not rule out a failure.|予測を上回る変化を通常の予測誤差で割ったスコアです。別の正常6試行で基準を決め、直近3コマのうち2コマで超えると表示します。記録された異常区間と1コマでも重なれば検出と数えます。警告がなくても正常とは限りません。",
    ),
    caveat: t(
      "책을 선반에 놓는 실험입니다. 3D는 카메라 보정값과 측정한 깊이로 그립니다. 관절의 위치와 손목에 가해진 힘의 변화는 장비가 기록한 단위로 표시합니다. 재생 속도는 비교를 위해 초당 24장으로 정했습니다. 원본의 프레임 번호는 각 실험의 첫 장면을 0으로 셉니다.|This is a book placement experiment. The 3D view uses published camera intrinsics and measured depth. Joint position and the five-frame change in wrist force use source units. Playback uses an illustrative 24 frames per second. Frame IDs count from zero within each trial.|本を棚に置く実験です。3Dには公開された内部パラメータと実測深度を使います。関節位置と5コマ間の手首の力の変化は記録時の単位です。再生は比較用に毎秒24コマとし、各試行の先頭を0とします。",
    ),
    origin: "HSR",
    url: "https://zenodo.org/records/4578539",
  };
}
