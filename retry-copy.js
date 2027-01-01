// One description per visible observation. Keep the image measurement
// separate from the hypothetical response to it.
export const labels = {
  expand:"크게 보기|Enlarge|拡大表示", pair:"나란히 보기|Compare|並べて表示",
  title:
    "로봇은 왜 USB 플러그를 놓쳤을까요?|Why did the robot miss the USB plug?|ロボットはなぜUSBプラグをつかみ損ねた？",
  intro:
    "두 장면을 함께 재생하고 손끝 사이를 보세요.|Play both attempts and watch the fingertips.|両方を再生して指先を比べましょう。",
  cases: "다른 작업 보기 →|More robot tasks →|他の作業を見る →",
  loading:
    "카메라 영상과 깊이 기록을 불러오고 있습니다.|Loading camera frames and depth samples.|カメラ映像と深度記録を読み込み中です。",
  error:
    "기록을 읽지 못했습니다. 연결을 확인하고 다시 시도해 주세요.|Could not read the recording. Check your connection and try again.|記録を読み込めません。接続を確認して再試行してください。",
  retry: "다시 불러오기|Reload|再読み込み",
  wrist: "손목 카메라|Wrist|手元カメラ",
  bench: "작업대|Workbench|作業台",
  depth: "깊이 3D|3D depth|3D深度",
  marks: "위치 표시|Markers|位置表示",
  tone: "깊이 색상|Depth colors|深度の色",
  first: "첫 시도|First try|1回目",
  second: "재시도|Retry|2回目",
  frame: "F|F|F",
  home: "처음 각도|Reset|初期位置",
  left: "왼쪽으로 회전|Rotate left|左に回転",
  right: "오른쪽으로 회전|Rotate right|右に回転",
  near: "확대|Zoom in|拡大",
  far: "축소|Zoom out|縮小",
  move: "드래그로 회전 · 점을 눌러 깊이 확인.|Drag to turn both. Tap for depth.|ドラッグで回転、点を押すと深度を表示。",
  bar: "노랑은 가깝고 파랑은 멉니다.|Yellow is near, blue is far.|黄は手前、青は奥です。",
  pixel: "상대 깊이|Raw depth|相対深度",
  missing:
    "이곳은 측정값이 없습니다.|No sample here.|ここには測定点がありません。",
  valid: "유효한 깊이|Depth coverage|有効な深度",
  noDepth:
    "작업대 카메라는 오른쪽 로봇 팔의 움직임을 보여줍니다. 수치는 손목 영상 기준입니다.|Follow the arm on the right. Offsets come from the wrist camera.|右のアームに注目。ずれは手元カメラで測定しています。",
  fig: "플러그 중심|Plug center|プラグの中心",
  jaw: "두 손끝 사이의 중심|Midpoint of tips|指先の中点",
  off: "손목 영상에서 두 손끝의 중간과 플러그 중심을 비교합니다.|Compare the plug center with the midpoint of the tips.|プラグの中心と両指の中点を比べます。",
  stop: "플러그와 두 손끝이 모두 구분될 때만 위치 차이를 표시합니다.|Offsets appear only when both tips and the plug are distinguishable.|両方の指先とプラグを区別できるときだけずれを表示します。",
  toward: "접근 중|Approaching|接近中",
  leftOf: "왼쪽|Left|左",
  rightOf: "오른쪽|Right|右",
  center: "가운데|Centered|中央",
  firstContact: "손끝 사이가 비었어요|Nothing between tips|指の間は空",
  nextContact: "손끝 사이에 플러그가 있어요|Plug between tips|指の間にプラグ",
  stay: "작업대에 남음|Left on tray|トレーに残る",
  held: "함께 올라감|Moves with hand|一緒に上がる",
  late: "다음 동작|Next move|次の動作",
  look: "어디를 볼까요?|What to watch|注目するところ",
  hint0:
    "플러그가 어느 쪽에 있나요?|Which side is the plug on?|プラグはどこにある？",
  hint1:
    "첫 시도에선 플러그가 왼쪽에 있어요.|The plug starts left of both tips.|1回目はプラグが両指の左にあります。",
  hint2:
    "두 번 다 손끝이 가까워집니다.|The tips move together both times.|どちらも指の間隔が狭まります。",
  hint3:
    "두 번째에만 플러그가 따라 올라갑니다.|Only the retry lifts the plug.|2回目だけプラグが上がります。",
  reason0:
    "오른쪽 로봇 팔이 같은 플러그에 다가가는 중입니다. 손끝 사이를 보세요.|The right arm approaches the same plug twice. Watch the gap between the tips.|右のアームがプラグに近づきます。指先の間を見てください。",
  reason1:
    "두 번째에는 플러그가 두 손끝 사이에 들어왔습니다. ‘집는 순간’을 눌러 보세요.|First the plug is left of both tips. On the retry it sits between them.|最初はプラグが両指の左側にあり、次は指の間に入っています。",
  reason2:
    "첫 시도에서는 빈손입니다. ‘들어 올린 뒤’를 눌러 플러그가 어디에 남는지 보세요.|The first grip is empty. Select “After lift” to see where the plug ends up.|最初は空振りです。「持ち上げた後」でプラグの位置を確認しましょう。",
  reason3:
    "첫 시도에서는 플러그가 멀어져 보입니다. 두 번째엔 손끝 사이에 그대로 보입니다.|The plug recedes in the first wrist view. On the retry it stays between the tips.|最初の映像ではプラグが遠ざかり、2回目は指の間に残ります。",
  before: "집기 직전|Reach|つかむ直前",
  during: "집는 순간|Grip|つかんだ時",
  after: "들어 올린 뒤|After lift|持ち上げた後",
  joint: "손가락 관절 신호|Finger joint signal|指の関節信号",
  time: "집기 직전 기준|Time from alignment|基準からの時間",
  play: "함께 재생|Play both|同時再生",
  pause: "일시 정지|Pause|一時停止",
  replay: "다시 재생|Replay|もう一度",
  rewind: "맨 처음으로|First frame|先頭に戻る",
  back: "이전 장면|Previous sample|ひとコマ戻る",
  next: "다음 장면|Next sample|ひとコマ進む",
  speed: "재생 속도|Playback speed|再生速度",
  act: "다음 시도에서 확인할 점|What to check on a retry|次の試行での確認点",
  action:
    "손을 오므리기 전에 플러그가 양쪽 손끝 사이에 있는지 확인하세요. 들어 올린 뒤에도 플러그가 손과 함께 움직이는지 살펴보세요.|Before closing, check whether the plug sits between both tips. After lifting, verify it moves with the hand.|指を閉じる前にプラグが指の間にあるか、持ち上げた後は手と一緒に動くかを確認します。",
  why: "기록으로 알 수 있는 범위|What this shows|この映像で分かる範囲",
  limit:
    "사람이 실험실에서 로봇을 원격 조작한 기록입니다. 영상 속 좌우 차이는 픽셀 단위입니다. 집는 힘이나 실제 이동 거리는 알 수 없습니다.|One teleoperated lab trial. The horizontal offset is measured in image pixels. It does not give physical distance or grip force.|研究室で遠隔操作した1件の記録です。左右のずれは画像上のピクセル数で、実際の移動距離や把持力は分かりません。",
  how: "두 장면의 시간을 맞춘 방법과 원본 기록|Timing, method and source files|時刻の合わせ方と元データ",
  timing:
    "REBOOT의 USB-A 실험 0번에서 오른손 관절 신호(13번 값 × 1,000)가 10을 넘어선 상태에서 10 이하로 내려가는 첫 두 지점을 골랐습니다. 원본 154·267프레임은 3.77초 차이입니다. 각 지점을 0초로 맞추고 초당 30장 중 한 장씩 건너뛰어 55쌍을 보여줍니다.|In USB-A episode 0, we aligned the first two downward crossings of 10 in right finger state (channel 13 × 1,000). Source frames 154 and 267 are 3.77 s apart. Each crossing is time zero. Every other frame at 30 Hz gives 55 pairs.|USB-Aの記録0で右指の関節信号（チャンネル13 × 1,000）が10を超えた状態から10以下になる最初の2点を基準としました。154コマ目と267コマ目は3.77秒差です。各点を0秒とし、毎秒30コマから1コマおきに55組を抽出しました。",
  pixels:
    "원본 손목 영상(640 × 480)에서 300번째 가로선의 어두운 구간(밝기 51 미만)을 찾아 플러그 중심과 두 손끝 안쪽의 중간을 비교했습니다. −0.8초부터 +0.2초까지만 측정합니다. 이 영상에 맞춘 기준이라 카메라 위치가 달라지면 결과도 달라집니다.|In the 640 × 480 source wrist view, the dark runs at row 300 (gray < 51) locate the plug and inner edges of the fingers. We measure only from −0.8 to +0.2 s. These settings are specific to this view. Moving the camera changes the result.|元の手元映像（640 × 480）の300行目で暗い部分（輝度51未満）からプラグと指の内側を読み取ります。測定は−0.8～+0.2秒のみです。この映像専用の設定で、カメラの位置によって結果は変わります。",
  variation:
    "0초에서 밝기 기준을 45, 51, 65로 바꿔 본 결과입니다.|At zero, using thresholds of 45, 51 and 65 gives these absolute offsets.|0秒でしきい値を45、51、65に変えたときのずれの絶対値です。",
  cloud:
    "깊이 카메라가 기록한 값 중 3×3 칸마다 중심값을 뽑고 460~3,600 범위만 표시합니다. 빈 곳은 채우지 않았습니다. 카메라 보정값이 없어 원근감은 근사치이며, 색 영상과 깊이의 경계가 다를 수 있습니다. 표면의 기울기에 따라 음영을 넣었습니다.|The 3D view uses the center sample in each 3 × 3 cell and retains raw values 460–3,600. Gaps stay empty. Projection is approximate without camera calibration. Color and depth edges can disagree. Shading depicts local slopes.|3×3画素ごとの中心の深度を抽出し、記録値460～3,600のみを表示します。欠測箇所は補間しません。投影はカメラ校正値がないため概算で、色と深度の境界はずれることがあります。局所的な傾きに応じて陰影を付けています。",
  credit:
    "출처 · 실험 영상에서 일부 구간을 골라 소리를 빼고 다시 인코딩했습니다. 작업대 영상을 자르고 깊이, 관절 신호, 표시를 추가했습니다.|Source credit · Selected silent excerpts, re-encoded frames, cropped overhead view, sampled depth, joint traces and derived markers.|出典 · 実験映像から無音の抜粋を再符号化し、作業台映像の切り抜き、深度の抽出、関節信号と印の追加を行いました。",
  source: "계산 코드 ↗|Analysis code ↗|解析コード ↗",
};
