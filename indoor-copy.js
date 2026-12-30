// Shared, human-readable labels for the lab recordings and the day-held-out test.
const messages = {
  title: [
    "Flame, smoke or mist?",
    "불꽃, 연기, 물안개",
    "炎、煙、それとも霧？",
  ],
  subtitle: [
    "Follow one camera and six physical sensors. Can they tell a fire experiment from a cloud of mist?",
    "카메라 영상과 센서 여섯 개의 기록을 나란히 보면 연기와 물안개를 구분할 수 있을까요?",
    "カメラ映像と6種類のセンサー記録を見比べると、煙と霧を区別できるでしょうか。",
  ],
  films: ["Watch the clips", "실험 영상", "実験映像"],
  records: ["33 recordings", "실험 33회", "全33回の記録"],
  windows: ["Equal time", "시간 맞추기", "時間をそろえる"],
  score: ["Compare days", "날짜별 비교", "日別の比較"],
  top: ["Back to clips", "영상으로 돌아가기", "映像に戻る"],
  studyNote: [
    "Research only · recorded in a lab",
    "연구용 · 실험실 녹화",
    "研究用・実験室で収録",
  ],
  material: ["Fire material", "연소 실험", "燃焼実験"],
  control: ["Control", "대조 실험", "対照実験"],
  cotton: ["Cotton rope", "면 로프", "綿ロープ"],
  heptane: ["Heptane", "헵테인", "ヘプタン"],
  polyurethane: ["Polyurethane", "폴리우레탄", "ポリウレタン"],
  wood: ["Wood", "목재", "木材"],
  hiddenHeptane: [
    "Heptane · obstructed",
    "헵테인 · 가림",
    "ヘプタン・遮蔽あり",
  ],
  hiddenPolyurethane: [
    "Polyurethane · obstructed",
    "폴리우레탄 · 가림",
    "ポリウレタン・遮蔽あり",
  ],
  mist: ["Humidifier", "가습기", "加湿器"],
  dryIce: ["Dry ice", "드라이아이스", "ドライアイス"],
  blank: ["Empty room", "빈 방", "空室"],
  flame: ["Flame", "불꽃", "炎"],
  smoke: ["Smoke", "연기", "煙"],
  density: ["Smoke sensor", "연기 센서", "煙センサー"],
  temp: ["Temperature", "온도 센서", "温度センサー"],
  uv: ["UV count", "자외선 계수", "紫外線計数"],
  ir: ["IR {0} μm", "적외선 {0} μm", "赤外線 {0} μm"],
  corpus: [
    "Lab recordings · August 2022",
    "실험실 기록 · 2022년 8월",
    "実験室の記録・2022年8月",
  ],
  day: ["Aug {0}", "8월 {0}일", "8月{0}日"],
  clock: ["Camera clock", "영상 시각", "映像の時刻"],
  replay: ["Recorded excerpt", "실험 영상 발췌", "収録映像の抜粋"],
  pause: ["Pause", "일시 정지", "一時停止"],
  play: ["Play", "재생", "再生"],
  rewind: ["Replay", "다시 재생", "もう一度再生"],
  frame: ["Frame {0} of {1}", "{1}프레임 중 {0}번째", "{1}フレーム中{0}番目"],
  timeline: [
    "Move through the excerpt",
    "영상에서 시점 선택",
    "映像の時点を選択",
  ],
  seek: ["Go to sample {0}", "표본 {0}로 이동", "標本{0}に移動"],
  waiting: ["Opening the clip…", "영상을 여는 중…", "映像を読み込んでいます…"],
  mediaFail: [
    "This clip did not load. Try again or choose another clip.",
    "영상을 열 수 없습니다. 다시 시도하거나 다른 영상을 고르세요.",
    "映像を開けません。もう一度試すか、別の映像を選んでください。",
  ],
  retry: ["Retry", "다시 시도", "再試行"],
  raw: ["Show frame", "영상만 보기", "映像のみ"],
  boxes: ["Show boxes", "상자 보기", "枠を表示"],
  zoom: ["Show 2× detail", "지정 영역을 2배로 확대", "指定範囲を2倍に拡大"],
  matchedClip: [
    "View the sampled frame · {0}",
    "이 구간의 영상 보기 · {0}",
    "この区間のフレームを見る・{0}",
  ],
  otherClip: [
    "See a different part of {0}",
    "{0}의 다른 구간 영상 보기",
    "{0} の別の区間を見る",
  ],
  quickAction: ["Run AI", "AI 비교", "AIで比較"],
  wide: ["Full view", "전체 화면", "映像全体"],
  tight: ["2× crop", "2배 확대", "2倍拡大"],
  options: ["Settings", "설정", "設定"],
  tryWasm: ["Check settings", "설정을 확인하세요", "設定を確認してください"],
  twoViews: ["Full view + 2× crop", "전체 화면과 2배 확대", "全体と2倍拡大"],
  readR22: [
    "Try 11 seconds. The camera still sees a flame, but there are too few sensor readings to combine the two.",
    "11초로 이동해 보세요. 불꽃은 보이지만 센서 기록이 부족해 두 자료를 함께 분석할 수 없습니다.",
    "11秒の時点では炎が見えますが、センサーの記録が足りず、映像と組み合わせて解析できません。",
  ],
  readR03: [
    "Look for the small flame on the stand. Compare the full view with a 2× crop of the same frame.",
    "받침대 위 작은 불꽃을 보세요. 같은 프레임에서 전체 화면과 2배 확대 영역을 비교할 수 있습니다.",
    "台の上の小さな炎に注目してください。同じフレームで全体と2倍拡大した部分を比べられます。",
  ],
  readR15: [
    "The cloud above the tray comes from a dry ice experiment. Does a smoke score rise just once, or twice in a row?",
    "쟁반 위 흰 안개는 드라이아이스 실험에서 생겼습니다. 연기 점수가 한 번만 오르는지, 두 번 연속 오르는지 살펴보세요.",
    "トレーの上の白い霧はドライアイスの実験で生じたものです。煙のスコアが一度だけ上がるか、続けて上がるかを見てください。",
  ],
  readR28: [
    "This is a humidifier. Compare its mist with the dry ice clip and watch the smoke sensor.",
    "가습기에서 뿜어져 나오는 물안개입니다. 드라이아이스 영상과 번갈아 보며 연기 센서의 기록을 비교해 보세요.",
    "加湿器から出る霧です。ドライアイスの映像と見比べ、煙センサーの値を確かめてください。",
  ],
  readR23: [
    "Wood was used in this experiment. Haze alone cannot tell us when combustion started.",
    "목재를 사용한 실험입니다. 화면이 뿌옇다는 사실만으로는 언제 연소가 시작됐는지 알 수 없습니다.",
    "木材を使った実験です。映像のかすみだけでは燃焼が始まった時刻は分かりません。",
  ],
  readR33: [
    "The view is obstructed in the original. The picture barely changes. Follow the three infrared channels instead.",
    "원본부터 시야가 가려져 화면 변화가 거의 없습니다. 적외선 세 채널의 값은 어떻게 달라지는지 살펴보세요.",
    "元の映像で視界が遮られているため、画面はほぼ動きません。赤外線の3つの値がどう変わるかを追ってみてください。",
  ],
  fit: ["Fit", "원래 크기", "元の大きさ"],
  picture: [
    "Video and detections in the lab",
    "실험 영상과 감지 후보",
    "実験映像と検出候補",
  ],
  choice: ["Choose a lab scene", "실험 장면 선택", "実験映像を選択"],
  anchors: [
    "Jump to a sampled frame",
    "분석한 프레임으로 이동",
    "解析したフレームへ移動",
  ],
  saved: ["Precomputed · CPU", "사전 계산 · CPU", "計算済み・CPU"],
  local: ["On this device", "이 기기에서 실행", "この端末で実行"],
  savedPlot: [
    "One sample every five seconds",
    "5초마다 한 프레임",
    "5秒ごとに1フレーム",
  ],
  sensorPlot: ["Six sensor traces", "센서 여섯 채널", "6種類のセンサー記録"],
  labClock: [
    "One camera, six sensors",
    "카메라 한 대와 센서 여섯 개",
    "カメラ1台と6種類のセンサー",
  ],
  nearby: ["Nearest sample", "가장 가까운 표본", "最も近い標本"],
  fromLog: ["Recorded values", "기록값", "記録値"],
  rawInfo: [
    "Each line uses its own range for this recording. The number is the lower median over five seconds, in device units.",
    "선마다 이 실험에서 기록한 최솟값과 최댓값을 사용합니다. 숫자는 5초간 센서가 기록한 값의 하위 중앙값입니다.",
    "各線の目盛りは、この実験での最小値から最大値までです。数値は5秒分のセンサー出力の中央値で、中央に2値あるときは小さい方を使います。",
  ],
  cpuInfo: [
    "YOLO26s at 928 px scored one original frame per five seconds. The cursor follows the nearest of three sampled frames.",
    "원본에서 5초마다 한 장을 골라 YOLO26s로 분석했습니다. 입력 크기는 928픽셀이며, 세 표본 중 현재 시점에 가장 가까운 값을 표시합니다.",
    "元の映像を5秒ごとに1枚、YOLO26sに928ピクセルで入力しました。3つの標本のうち、再生位置に最も近い値を表示します。",
  ],
  viewSession: [
    "Follow this recording",
    "이 실험 전체 보기",
    "この実験の全記録を見る",
  ],
  palette: ["Choose a sensor", "센서 선택", "センサーを選択"],
  compareLive: [
    "Run two models on this frame",
    "현재 프레임에 모델 두 개 실행",
    "このフレームで2モデルを実行",
  ],
  playRun: ["Analyze frame", "이 장면 분석", "フレームを解析"],
  runAgain: ["Run again", "다시 분석", "再解析"],
  liveChoice: ["Target", "분석 대상", "対象"],
  liveCompare: ["Model pair", "비교 모델", "比較モデル"],
  liveEngine: ["Runtime", "추론 엔진", "実行環境"],
  runNote: [
    "Each model runs here on the paused 1280 × 720 excerpt and on a hand-selected 640 × 360 crop from that frame. The crop changes the field of view. The CPU charts use the original recordings.",
    "두 모델이 이 기기에서 멈춘 영상 전체(1280 × 720)와 미리 지정한 일부 영역(640 × 360)을 각각 분석합니다. 확대하면 화면 밖 정보가 빠집니다. 위 CPU 그래프는 발췌 전 원본을 사용합니다.",
    "この端末で各モデルに一時停止した映像全体（1280 × 720）と、あらかじめ指定した範囲（640 × 360）を入力します。拡大時は周囲の情報が抜けます。上のCPUグラフは切り出す前の原画から計算しました。",
  ],
  downloads: [
    "First use may download the runtime and weights ({0} MB) from jsDelivr and Hugging Face.",
    "처음 실행할 때 jsDelivr와 Hugging Face에서 추론 엔진과 가중치 약 {0} MB를 받을 수 있습니다.",
    "初回は実行環境と重み（約{0} MB）をjsDelivrとHugging Faceからダウンロードすることがあります。",
  ],
  offline: [
    "Using local runtime and weights",
    "로컬 추론 엔진과 가중치 사용",
    "端末内の実行環境と重みを使用",
  ],
  loading: [
    "Checking runtime and models…",
    "엔진과 모델 파일 확인 중…",
    "実行環境とモデルを確認中…",
  ],
  running: [
    "Analyzing the same pixels…",
    "같은 프레임 분석 중…",
    "同じ画像を解析中…",
  ],
  cancel: ["Cancel", "취소", "キャンセル"],
  deviceError: [
    "Could not verify or run the model. Try WASM or check the files.",
    "모델을 확인하거나 실행하지 못했습니다. WASM을 선택하거나 파일을 확인하세요.",
    "モデルの検証または実行に失敗しました。WASMを選ぶかファイルを確認してください。",
  ],
  linked: [
    "This browser · frame {0}",
    "브라우저 추론 · {0}번째 프레임",
    "ブラウザで推論・{0}フレーム目",
  ],
  boxesNote: [
    "Boxes show the highest score for this class at or above 0.25. These scores are not probabilities of a fire.",
    "각 모델에서 선택한 종류의 최고 점수가 0.25 이상일 때만 상자를 표시합니다. 이 점수는 화재 발생 확률을 뜻하지 않습니다.",
    "各モデルで選択した種類の最高スコアが0.25以上のときだけ枠を表示します。スコアは火災の発生確率を表しません。",
  ],
  own: [
    "Use my video or camera",
    "내 파일·웹캠으로 실행",
    "手元の動画・カメラで試す",
  ],
  baseline: ["Earlier models", "기존 모델", "従来のモデル"],
  complete: ["All 33 recordings", "실험 기록 33회", "全33回の実験記録"],
  scanIntro: [
    "Choose a row to inspect the scores. One cell covers five seconds. Rows span different lengths of time.",
    "기록을 선택해 시간에 따른 변화를 살펴보세요. 한 칸은 5초입니다. 실험마다 전체 길이가 다릅니다.",
    "記録を選んで時間ごとの変化を確認できます。1区間は5秒で、収録時間は実験ごとに異なります。",
  ],
  methods: ["Camera model", "카메라 모델", "映像モデル"],
  cutoff: ["Score cutoff", "표시 기준", "スコアの基準"],
  rule: ["Marks needed", "표시 조건", "印を付ける条件"],
  once: ["One block", "한 구간", "1区間"],
  twice: ["Two adjacent blocks", "두 구간 연속", "2区間連続"],
  labelHits: ["Recordings with a mark", "후보가 나온 실험", "候補が出た実験"],
  groupMarks: [
    "{0} marked out of {1}",
    "{1}회 중 {0}회에 후보 표시",
    "{1}回中{0}回に印あり",
  ],
  marksInfo: [
    "The rule uses the higher of the flame and smoke scores, or smoke alone for Lookout. A mark anywhere counts once per recording. An experiment label says nothing about when a flame was visible.",
    "불꽃·연기 중 높은 점수를 씁니다. Lookout은 연기만 봅니다. 조건을 여러 번 만족해도 실험당 한 번만 셉니다. 실험 종류만으로 불꽃이 보인 시점을 알 수 없습니다.",
    "炎と煙のうち高いスコアを使います。Lookoutは煙のみです。条件を何度満たしても1回の実験につき1件と数えます。実験の種類だけでは炎が見えた時点はわかりません。",
  ],
  selectRecord: ["Select a recording", "전체 기록 선택", "記録を選択"],
  prev: ["Previous", "이전", "前へ"],
  next: ["Next", "다음", "次へ"],
  byTime: ["Five-second blocks", "5초 구간", "5秒区間"],
  step: ["Block {0} of {1}", "{1}구간 중 {0}번째", "{1}区間中{0}番目"],
  markers: ["Move the time marker", "시간 표시선 옮기기", "時間の目印を移動"],
  scoreTrace: ["Camera scores", "영상 모델 점수", "映像モデルのスコア"],
  missing: ["No sensor data", "센서 결측", "センサー欠測"],
  missingInfo: [
    "Too few sensor readings. The camera observation remains visible. Joint comparisons leave out this block.",
    "센서 기록이 부족해 결합 분석에서 뺀 구간입니다. 카메라 관측값은 그대로 표시합니다.",
    "センサー記録が不足しているため、組み合わせた分析からこの区間を除外しました。カメラの値は表示します。",
  ],
  gapJump: ["See the sensor gap", "센서 공백 보기", "欠測区間を見る"],
  eligible: [
    "{0} of {1} paired blocks",
    "{1}구간 중 {0}구간 일치",
    "{1}区間中{0}区間で両方を取得",
  ],
  timingLink: [
    "Look 30 seconds to either side",
    "앞뒤 30초를 비교하면",
    "前後30秒と比較",
  ],
  lagInfo: [
    "Do the camera scores move with the change in this channel over 10 seconds? Compare rank correlation on the same usable moments across recordings. A constant series has no correlation value.",
    "영상 점수와 이 센서의 10초간 변화량이 함께 움직였는지 살펴봅니다. 세 시점 모두 비교 가능한 구간에서 구한 순위 상관계수의 중앙값입니다. 값이 일정하면 계산할 수 없습니다.",
    "映像スコアとこのセンサーの10秒間の変化量が連動するかを調べます。3時点すべてで比較できる区間を使い、記録ごとの順位相関係数の中央値を示します。値が一定の場合は計算できません。",
  ],
  lagNote: [
    "YOLO26s · {0} comparable recordings. This check cannot measure detection delay.",
    "YOLO26s · 비교 가능한 실험 {0}회입니다. 이 수치로 탐지 지연을 측정할 수 없습니다.",
    "YOLO26s・比較できる実験は{0}回です。この値から検出の遅れは測れません。",
  ],
  sameTime: ["Same time", "같은 시각", "同時刻"],
  auditTitle: [
    "Do sensors help on another day?",
    "다른 날에도 센서가 도움이 될까요?",
    "別の日でもセンサーは役立つか",
  ],
  auditIntro: [
    "Each recording is scored by a model fitted on the other four dates. Compare a fire-material session and a control from the same day. Only two dates have both.",
    "하루치 기록을 빼고 나머지 나흘로 모델을 학습한 뒤, 빼 둔 날의 기록을 채점합니다. 같은 날의 연소 실험과 대조 실험을 짝지어 비교할 수 있는 날은 이틀입니다.",
    "評価する1日を除いた4日間の記録でモデルを学習します。同じ日に行った燃焼実験と対照実験を組にして比較できます。両方があるのは2日だけです。",
  ],
  fitted: ["Refitted in this tab", "이 탭에서 다시 학습", "このタブで再学習"],
  verify: ["Check the calculations", "계산 근거 확인", "計算の内訳を見る"],
  camera: ["Camera", "영상", "映像"],
  sensors: ["Sensors", "센서", "センサー"],
  fusion: ["Camera + sensors", "영상과 센서", "映像とセンサー"],
  onlyCamera: ["Camera only", "영상만", "映像のみ"],
  onlySensors: ["Sensors only", "센서만", "センサーのみ"],
  length: ["Duration only", "길이만", "時間の長さのみ"],
  shortcut: [
    "What can duration explain?",
    "영상 길이만으로도 두 실험을 구분할 수 있을까요?",
    "収録時間の長さだけでも区別できる？",
  ],
  schedule: [
    "On Aug 10, duration alone placed the fire-material session higher in {0} of {1} pairs. The camera alone did so in {2}. The experimental schedule may explain part of this result.",
    "8월 10일에는 녹화 길이만 써도 {1}쌍 중 {0}쌍에서 연소 실험의 점수가 높았습니다. 영상만 쓸 때는 {2}쌍이었습니다. 실험 일정이 결과에 영향을 줬을 수 있습니다.",
    "8月10日の記録では、収録時間の長さだけで{1}組中{0}組、映像だけで{2}組で燃焼実験のスコアが高くなりました。実験の進め方が結果に影響した可能性があります。",
  ],
  dateMean: ["Mean of two days", "이틀 평균", "2日間の平均"],
  metric: ["Same-day AUC", "같은 날의 AUC", "同日内のAUC"],
  metricHint: [
    "AUC is the share of pairs where the material session ranks higher. A tie earns half. Each date counts equally in the mean.",
    "연소 실험의 점수가 더 높은 쌍의 비율을 AUC로 표시합니다. 동점은 절반으로 세고, 이틀의 비율을 같은 비중으로 평균합니다.",
    "燃焼実験の得点が高い組の割合をAUCで示します。同点は0.5組として数え、2日分の割合を同じ重みで平均します。",
  ],
  shift: [
    "Change from camera alone",
    "영상만 썼을 때와의 차이",
    "映像のみとの差",
  ],
  point: ["{0} pp", "{0}%p", "{0}ポイント"],
  presets: ["Choose inputs", "입력 선택", "入力を選択"],
  selectFeatures: [
    "Try different inputs",
    "입력을 바꿔 보세요",
    "入力を変えてみる",
  ],
  reset: ["Reset", "초기화", "リセット"],
  useControls: ["Include the empty room", "빈 방 포함", "空室を含める"],
  blankInfo: [
    "Removing the blank changes the comparisons only. The training data stay the same.",
    "빈 방을 빼면 비교할 쌍만 달라집니다. 학습 자료는 그대로입니다.",
    "空室を外すと比較する組だけが変わります。学習データは同じです。",
  ],
  yourChoice: ["Your selection", "선택한 조합", "選択した組み合わせ"],
  original: ["Fixed comparison", "사전에 정한 비교", "事前に定めた比較"],
  optional: ["Exploratory choice", "추가 탐색", "探索的な比較"],
  days: ["Held-out day", "평가 날짜", "評価日"],
  gridLabel: ["Within-day pairs", "같은 날의 비교 쌍", "同日内の組み合わせ"],
  pairs: ["{0} pairs", "{0}쌍", "{0}組"],
  pairInfo: [
    "Each row is a material session, each column a control. Pick a cell to see the two scores.",
    "행은 연소 실험, 열은 대조 실험입니다. 한 칸을 누르면 두 점수를 볼 수 있습니다.",
    "行は燃焼実験、列は対照実験です。マスを選ぶと2つの得点を確認できます。",
  ],
  higher: ["Material higher", "연소 실험이 높음", "燃焼実験が高い"],
  lower: ["Control higher", "대조 실험이 높음", "対照実験が高い"],
  tie: ["Tie", "동점", "同点"],
  fitStats: [
    "Trained on {0} · scored on {1}",
    "학습 {0}회 · 평가 {1}회",
    "学習{0}回分・評価{1}回分",
  ],
  compareWhy: [
    "These are signed scores from a linear model. Compare their order within one day. They are neither probabilities nor evidence of when a fire started.",
    "선형 모델이 산출한 점수는 음수도 가능합니다. 같은 날의 두 실험 중 어느 쪽이 높은지 비교하세요. 이 값으로 화재 확률이나 발화 시점을 알 수 없습니다.",
    "線形モデルの得点には負の値もあります。同じ日の2つの実験で順位を比べてください。火災の確率や出火時刻は分かりません。",
  ],
  method: [
    "From precomputed CPU results we take the 95th percentile of each camera score and the 95th minus 5th percentile of each sensor. We fit a class-balanced ridge model on other dates, using only the training means and scales.",
    "미리 계산한 영상 점수는 종류별 95백분위수를, 센서마다 95백분위수와 5백분위수의 차이를 씁니다. 다른 날짜의 학습 자료에서만 평균과 표준편차를 구하고 두 집단에 같은 비중을 두어 릿지 회귀를 다시 학습합니다.",
    "CPUで計算済みの映像スコアには種類ごとの95パーセンタイル、各センサーには95パーセンタイルと5パーセンタイルの差を使います。他の日の学習データだけで平均と標準偏差を計算し、両クラスを等しく重み付けしてリッジ回帰を再学習します。",
  ],
  caveat: [
    "Recording length alone can reflect how the experiments were scheduled. A shared room, lighting, and day-specific conditions also limit what we can conclude. This study cannot establish field performance.",
    "녹화 길이에도 실험을 계획한 방식이 반영될 수 있습니다. 같은 공간을 공유하고 조명과 날짜별 조건이 달라, 이 결과로 실제 현장의 성능을 판단할 수 없습니다.",
    "収録時間だけでも実験の組み方が反映されることがあります。共通の実験室や照明、日ごとの条件にも左右されるため、現場での性能は判断できません。",
  ],
  inputSummary: [
    "Recalculated from scalar traces · all {0} original scores match",
    "기록값으로 재계산 · 공개 점수 {0}개 일치",
    "記録値から再計算・公開した{0}件の得点が一致",
  ],
  openSource: [
    "Study files and credits",
    "검증 파일과 출처",
    "検証ファイルと出典",
  ],
  paper: ["Data paper", "데이터 논문", "データ論文"],
  guide: ["Reproduction guide", "재현 방법", "再現手順"],
  source: ["Original data", "원본 데이터", "元データ"],
  plan: ["Fixed protocol", "사전 계획", "事前計画"],
  results: ["Results", "결과 파일", "結果"],
  provenance: ["Run records", "실행 기록", "実行記録"],
  edit: [
    "Short, silent excerpts. We cropped out the text overlays, resized the video and re-encoded it at 25 fps. The session counts and charts are derived from the original recordings and sensor logs.",
    "원본에서 짧은 구간을 발췌해 소리를 빼고 화면 글자가 있는 가장자리를 잘라냈습니다. 크기를 줄여 초당 25프레임으로 다시 인코딩했습니다. 집계와 차트는 원본 영상과 센서 기록에서 계산했습니다.",
    "元の映像から短い区間を切り出し、音声と文字が入った画面の端を除き、縮小して毎秒25フレームで再エンコードしました。集計とグラフは元の映像とセンサー記録から算出しました。",
  ],
  cameraInfo: [
    "24 material sessions and 9 controls across five dates. No labels for individual frames.",
    "닷새 동안 기록한 연소 실험 24회와 대조 실험 9회입니다. 프레임별 정답은 없습니다.",
    "5日間に収録した燃焼実験24回と対照実験9回の記録です。フレーム単位の正解はありません。",
  ],
};
export const lang = () =>
  ["en", "ko", "ja"].includes(document.documentElement.lang)
    ? document.documentElement.lang
    : "en";
export const t = (key, ...v) => {
  const entry = messages[key]?.[["en", "ko", "ja"].indexOf(lang())];
  if (!entry) throw Error("Missing lab message " + key);
  return entry.replace(/\{(\d+)\}/g, (_, i) => String(v[+i]));
};
export const labels = () => [
  t("density"),
  t("temp"),
  t("ir", "5.0"),
  t("ir", "4.4"),
  t("ir", "3.8"),
  t("uv"),
];
export const $ = (id) => document.getElementById("in" + id);
export const q = (k, n) => Math.min(n - 1, Math.max(0, k));
export const pressed = (el, state) =>
  el.setAttribute("aria-pressed", String(Boolean(state)));
export const name = (row) => row.id + " · " + t(row.condition);
export const hms = (v) =>
  [Math.floor(v / 3600) % 24, Math.floor(v / 60) % 60, Math.floor(v) % 60]
    .map((k) => String(k).padStart(2, "0"))
    .join(":");
export const option = (elem, items, value) => {
  elem.replaceChildren(...items.map(([key, v]) => new Option(v, key)));
  elem.value = value;
};
export const localize = (root) => {
  for (const n of root.querySelectorAll("[data-in]"))
    n.textContent = t(n.dataset.in);
  for (const n of root.querySelectorAll("[data-in-label]"))
    n.setAttribute("aria-label", t(n.dataset.inLabel));
};
export const glyph = (d) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" class="inIcon" fill="none"><path d="${d}"/></svg>`;
export const num = (v) =>
  v === null ? "—" : v.toLocaleString(lang(), { maximumFractionDigits: 2 });
