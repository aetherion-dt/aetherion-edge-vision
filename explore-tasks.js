// The badge describes the first action after opening the link. Samples do not start inference.
// Text is in English, Korean and Japanese. Use only fixed local demo routes.
window.demoTasks = [
  {
    key: "watch",
    to: "watch.html?cam=G423",
    tags: ["people"],
    kind: "saved",
    sources: "p",
    aliases: "field desk 현장 영상 분석 現場映像の分析 parking hallway bridge YOLO26s RT-DETRv4-S 주차장 복도 교량 駐車場 廊下 橋 count counting how many people number difference disagree two models 인원 인원수 세기 세는 몇 명 차이 다르게 人数 数える 違い",
    text: [
      ["Where do two models disagree?", "Step through four videos and enlarge each person only one of two models marked."],
      ["두 모델의 판단은 어디서 갈릴까요?", "영상 네 편에서 두 모델 중 한쪽만 표시한 사람을 장면마다 확대해 봅니다."],
      ["2つのモデルはどこで違う？", "4本の映像で、片方のモデルだけが検出した人物を場面ごとに拡大して見ます。"],
    ],
  },
  {
    key: "zoom",
    to: "zoom.html",
    tags: ["people"],
    kind: "run",
    sources: "scf",
    aliases:
      "zoom warehouse synthetic people onnx local browser segmentation mask RF-DETR Seg Nano YOLO26s crop motion tiling 15 regions WebGPU WASM 사람 탐지 멀리 창고 합성 마스크 영역 움직임 확대 원거리 분할 遠景 人物 倉庫 合成 マスク 拡大 動き 領域 分割 far away distant 먼 遠く 遠い",
    text: [
      [
        "Where would you zoom in?",
        "Pick one of 15 regions in a synthetic warehouse. See which people the model missed at first and inspect their outlines.",
      ],
      [
        "한 곳만 확대한다면 어디를 볼까요?",
        "합성 창고에서 15개 구역 중 하나를 골라 보세요. 전체 화면에서 놓친 사람을 확대해 윤곽까지 확인할 수 있습니다.",
      ],
      [
        "1か所だけ拡大するなら？",
        "合成した倉庫の映像から15区画のうち1つを選びます。全体では見逃していた人物を、輪郭まで確かめてみましょう。",
      ],
    ],
    own: [
      [
        "Give a distant person a closer look",
        "Choose a video, image or camera. Run the model in this tab on the full frame and one area you pick.",
      ],
      [
        "멀리 있는 사람을 한 번 더 찾아보세요",
        "영상이나 사진을 열거나 카메라를 연결하세요. 이 탭에서 전체 화면과 선택한 구역에 같은 모델을 실행합니다.",
      ],
      [
        "遠くの人物をもう一度探す",
        "動画・画像・カメラから入力を選びます。このタブで画面全体と選んだ1区画を同じモデルで解析します。",
      ],
    ],
    ownPath: "zoom.html?view=local",
  },
  {
    key: "fieldCoverage",
    to: "field-view/?site=corner",
    tags: ["channels", "tracking", "people"],
    kind: "study",
    sources: "p",
    aliases: "PTZ blind spot NavWareSet corner lidar field of view camera placement 사각지대 모퉁이 로봇 시야 死角 視野 ロボット",
    text: [
      ["Which camera sees the person first?", "Compare a robot’s recording and a fixed view against the same 3D path."],
      ["모퉁이 너머의 보행자를 누가 먼저 볼까요?", "로봇에 달린 카메라와 고정 카메라의 실제 영상을 3D 동선과 맞춰 봅니다."],
      ["曲がり角の歩行者を先に捉えるのは？", "ロボットと固定カメラの実写を、同じ3Dの軌跡と比べます。"],
    ],
  },
  {
    key: "streetSurround",
    to: "field-view/?site=drive",
    tags: ["tracking", "people", "vehicle", "channels"],
    kind: "study",
    sources: "p",
    aliases: "FZI AURA 8 cameras roadside bicycle cyclist motorcycle car lidar surround view driving pedestrian photomesh occlusion blind spots 사각지대 차량 주변 자전거 주행 오토바이 라이다 보행자 走行 車両 死角 自転車 バイク 歩行者",
    text: [
      ["Where did the bicycle go?", "Follow a bicycle across eight cameras. Compare the recording, the 3D street and four ways of running detection."],
      ["차 옆을 달리던 자전거, 어디로 갔을까요?", "카메라 8대의 영상에서 자전거를 따라가며 3D로 재구성한 거리와 AI 판독 결과를 비교합니다."],
      ["車の横を走っていた自転車はどこへ？", "8台のカメラで自転車を追い、実写と3Dで再構成した街路、AIの検出結果を見比べます。"],
    ],
  },
  {
    key: "streetStyles",
    to: "field-view/?site=drive&art=garden&before=stars&tick=10",
    tags: ["vehicle", "people", "channels"],
    kind: "study",
    sources: "p",
    aliases: "FZI AURA art styles surround render depth 3D orbit Van Gogh Monet Seurat cel animation impressionism 차량 주행 영상 화풍 자유시점 영상 고흐 모네 쇠라 셀 애니메이션 인상주의 3D 화가 점묘화 自由視点 画風 走行 印象派 ゴッホ モネ アニメ",
    text: [
      ["Can you spot the same cyclist in two styles?", "Orbit a reconstructed street or lock the view to the recording. Slide the divider across one instant."],
      ["화풍이 달라져도 같은 자전거를 알아볼 수 있을까요?", "차 주위를 돌며 두 화풍을 비교하세요. 실제 영상과 3D 모델을 같은 각도에서 볼 수도 있습니다."],
      ["画風が変わっても同じ自転車を見つけられる？", "車の周りを回りながら2つの画風を比べます。実写と3Dを同じ角度から見ることもできます。"],
    ],
  },
  {
    key: "warehouseFlight",
    to: "field-view/?site=warehouse",
    tags: ["tracking", "people", "channels"],
    kind: "study",
    sources: "p",
    aliases: "THUIL MD21 indoor UAV warehouse drone crates occlusion blind spots head helmet 물류창고 사각지대 드론 작업자 가림 안전모 실내 위치 재구성 倉庫 物流 ドローン 荷箱 視野 遮蔽",
    text: [
      ["Can another camera see behind the crates?", "Compare two photos with the 3D scene. Ride along a recorded drone path and find where the worker disappears from view."],
      ["적재함 뒤의 작업자는 어디서 보일까요?", "두 카메라의 사진을 3D 장면과 겹쳐 보세요. 드론이 날아간 경로를 따라가며 시야가 막히는 지점도 찾을 수 있습니다."],
      ["荷箱の陰の作業者はどこから見える？", "2台のカメラの写真と3Dを重ね、実際の飛行経路をたどりながら視界が遮られる地点を探します。"],
    ],
  },
  {
    key: "droneLenses",
    to: "field-view/?site=lenses",
    tags: ["tracking", "people", "vehicle", "channels"],
    kind: "study",
    sources: "p",
    aliases: "KIOS H20T drone thermal zoom registration parking DJI 드론 주차장 열화상 줌 광각 중복 시야 ドローン 駐車場 熱画像 重複",
    text: [
      ["Do 64 car marks mean 64 cars?", "Match the wide, zoom and thermal views from one drone, then see which view keeps a walker in sight."],
      ["표식이 64개면 차도 64대일까요?", "한 드론의 광각·줌·열화상에서 같은 차를 찾아보세요. 보행자가 어느 화면에서 먼저 사라지는지도 비교할 수 있습니다."],
      ["印が64個なら車も64台？", "1機のドローンで広角・ズーム・熱画像の同じ車を照合し、歩行者が先に消える画面を確かめます。"],
    ],
  },
  {
    key: "dronePlaza",
    to: "field-view/?site=plaza",
    tags: ["tracking", "people", "vehicle", "channels"],
    kind: "study",
    sources: "p",
    aliases: "Dortmund JB3D camera motion forklift lidar aerial PTZ drone 도르트문트 지게차 광장 드론 항공 촬영 라이다 ドルトムント ドローン フォークリフト",
    text: [
      ["Is it the vehicle or the camera that moved?", "Follow a forklift from a moving drone. Use the surveyed plaza to separate the camera’s motion from the vehicle’s."],
      ["드론이 움직였을까요, 지게차가 움직였을까요?", "도르트문트 광장을 촬영한 영상을 실측 지형에 맞춰 지게차가 실제로 이동한 거리를 살펴봅니다."],
      ["動いたのはドローン、それともフォークリフト？", "ドルトムントの広場の空撮映像を測量データに重ねて、車両の動きとカメラの動きを見分けます。"],
    ],
  },
  {
    key: "tallinnRobot",
    to: "field-view/?site=tallinn",
    tags: ["tracking", "people", "vehicle", "channels"],
    kind: "study",
    sources: "p",
    aliases: "Tallinn delivery robot occlusion crosswalk lidar blind spots dashcam 탈린 신호등 배송 로봇 횡단보도 차량 카메라 タリン 配送ロボット 横断歩道",
    text: [
      ["Why does tracking stop twice at this crossing?", "Compare a delivery robot in a dashcam recording with sightlines from the other side."],
      ["배송 로봇을 왜 두 번 놓쳤을까요?", "탈린의 횡단보도에서 차량 카메라가 놓친 순간을 길 건너 시점과 비교합니다."],
      ["配送ロボットを2回見失った理由は？", "タリンの横断歩道で追跡が途切れた瞬間を、車載映像と向かい側の視点で比べます。"],
    ],
  },
  {
    key: "busShelter",
    to: "field-view/?site=depot",
    tags: ["tracking", "people", "vehicle", "channels"],
    kind: "study",
    sources: "p",
    aliases: "정류장 버스 승강장 지붕 카메라 동기화 드론 MEVA MUTC bus stop canopy platform UAV sync ground Indiana バス停 屋根 同期",
    text: [
      ["Who can see under the bus shelter?", "Match the drone to two street cameras. Switch views to find the passenger under the roof."],
      ["정류장 지붕 아래는 어디서 보일까요?", "드론과 지상 카메라 두 대의 시간을 맞추고, 가려진 승객이 어느 쪽에서 보이는지 확인하세요."],
      ["バス停の屋根の下はどこから見える？", "ドローンと地上カメラ2台の時刻を合わせ、屋根の下の人がどこから見えるか確認します。"],
    ],
  },
  {
    key: "sionMast",
    to: "field-view/?site=sion",
    tags: ["channels", "tracking"],
    kind: "study",
    sources: "p",
    aliases: "회전형 옥상 스위스 시옹 건물 가림 사각지대 카메라 PTZ mast elevation survey Swiss Sion optical zoom PTZcalDB swisstopo 屋上 シオン 画角",
    text: [
      ["Can a taller camera mast clear the roofline?", "Inspect 35 rooftop photos and a surveyed 3D district. Try raising the camera 6 m."],
      ["옥상 카메라를 높이면 가려진 곳이 보일까요?", "스위스 시옹에서 촬영한 사진 35장을 실제 건물 모형과 맞춰 보고 카메라 높이를 바꿔 보세요."],
      ["屋上カメラを高くすると死角は減る？", "シオンで撮った35枚の写真と測量データを重ね、カメラの高さを変えてみます。"],
    ],
  },
  {
    key: "canopySight",
    to: "field-view/?site=songdo",
    tags: ["vehicle", "tracking", "people", "channels"],
    kind: "study",
    sources: "p",
    aliases: "인천 송도 드론 차량 영상 나무 가로수 사각지대 배송로봇 Songdo Incheon delivery robot road bus drone aerial blind spot canopy Fonod traffic Geo-trax 松島 配送ロボット 街路樹",
    text: [
      ["Can the drone see a robot under the trees?", "Follow a simulated delivery on a real Songdo sidewalk. Compare the views from the air and the street."],
      ["가로수 아래로 들어간 배송로봇은 어디서 보일까요?", "송도의 실제 드론 영상에 맞춰 가상 로봇을 움직이고 지상 카메라가 보완하는 구간을 찾습니다."],
      ["街路樹の下の配送ロボットはどこから見える？", "松島のドローン映像に合わせて仮想ロボットを動かし、地上カメラの視野と比べます。"],
    ],
  },
  {
    key: "dronePair",
    to: "field-view/?site=flight",
    tags: ["channels", "tracking"],
    kind: "study",
    sources: "p",
    aliases: "실내 드론 두 대 모션캡처 3차원 삼각측량 Bytom Vicon indoor drone 3D triangulation four cameras flight 室内 ドローン モーションキャプチャ",
    text: [
      ["Did both cameras see the same drone?", "Compare four recordings. Check each 3D estimate against a motion-capture marker."],
      ["두 카메라가 본 건 같은 드론일까요?", "네 방향의 실제 영상으로 드론 두 대의 위치를 추정하고 모션캡처 기록과 비교합니다."],
      ["2台のカメラに映ったのは同じドローン？", "4方向からの実写で2機の位置を推定し、モーションキャプチャの記録と比べます。"],
    ],
  },
  {
    key: "lobbyCrossing",
    to: "field-view/?site=atrium",
    tags: ["people", "tracking", "channels"],
    kind: "study",
    sources: "p",
    aliases: "로비 출발 지연 배송로봇 보행자 안내판 CMU atrium crossing blind aisle delay departure robot ロビー ロボット 歩行者 出発",
    text: [
      ["What if a robot leaves three seconds later?", "Follow an actual pedestrian in a lobby. Change a virtual robot’s departure time and check the closest pass."],
      ["로봇이 3초 늦게 출발하면?", "실제 로비 영상 속 보행자를 따라가며 가상 로봇의 출발 시각에 따라 두 경로가 얼마나 가까워지는지 비교하세요."],
      ["ロボットの出発を3秒遅らせたら？", "ロビーの映像にいる歩行者を追い、仮想ロボットの出発時刻を変えて最接近の距離を比べます。"],
    ],
  },
  {
    key: "streetDepth",
    to: "field-view/?site=market",
    tags: ["people", "tracking", "channels"],
    kind: "study",
    sources: "p",
    aliases: "robot market Lausanne Qolo lidar point cloud CrowdBot RGB-D camera depth 거리 측정 포인트 클라우드 로잔 시장 로봇 군중 카메라 라이다 ローザンヌ 市場 奥行き",
    text: [
      ["Who leaves the robot’s view as it turns?", "Pick a point in Lausanne footage to see its depth, then rotate the measured points."],
      ["로봇이 돌면 누가 시야에서 사라질까요?", "로잔 거리 영상에서 두 지점의 깊이를 비교하고 3D 측정점을 돌려 보세요."],
      ["ロボットが向きを変えると、誰が画面から消える？", "ローザンヌの映像で2点の奥行きを比べ、3D点群を回してみましょう。"],
    ],
  },
  {
    key: "ringTracks",
    to: "field-view/?site=frick",
    tags: ["vehicle", "tracking"],
    kind: "study",
    sources: "p",
    aliases: "Swiss roundabout Frick drone routes bus road traffic 프리크 스위스 회전교차로 실측 라운드어바웃 交差点 スイス",
    text: [
      ["When does the bus leave the camera’s field of view?", "Replay 15 vehicle tracks from a Swiss roundabout and adjust the second camera."],
      ["버스는 언제 카메라 시야를 벗어날까요?", "스위스 회전교차로의 차량 15대가 움직인 경로를 재생하고 두 번째 카메라의 방향을 바꿔 보세요."],
      ["バスが画角から外れるのはいつ？", "スイスの環状交差点を走った15台の軌跡を再生し、2台目の向きを調整します。"],
    ],
  },
  {
    key: "lotFlight",
    to: "field-view/?site=parking",
    tags: ["vehicle", "tracking"],
    kind: "study",
    sources: "p",
    aliases: "parking lot hovering drone aerial flight height car 주차장 상공 드론 높이 駐車場 ドローン",
    text: [
      ["Which vehicles are outside the aerial frame?", "Compare recorded parking footage with a second simulated viewpoint."],
      ["주차장 상공에서 보이지 않는 차도 있을까요?", "드론 촬영본과 다른 각도에서 바라본 가상 화면을 비교합니다."],
      ["上空から見えない車はある？", "駐車場のドローン映像と、別の角度から見た仮想映像を比べます。"],
    ],
  },
  {
    key: "rampGap",
    to: "field-view/?site=chicago",
    tags: ["tracking", "vehicle"],
    kind: "study",
    sources: "p",
    aliases: "drone flyover Open City ramp Chicago Frick aerial highway 시카고 드론 고가도로 프리크 スイス ドローン シカゴ 高架",
    text: [
      ["Is it the same car after the overpass?", "Use drone footage and road levels to separate a gap from a possible match."],
      ["고가도로 아래로 사라진 차가 다시 보이나요?", "드론 영상과 도로 높이를 대조해 추적이 끊긴 구간과 재등장 후보를 구분합니다."],
      ["高架の先に現れた車は同じ車？", "ドローン映像と道路の高さを照合し、見失った区間と再出現の候補を区別します。"],
    ],
  },
  {
    key: "indoorSight",
    to: "field-view/?site=campus",
    tags: ["channels", "tracking"],
    kind: "study",
    sources: "s",
    aliases: "BIM IFC TalTech PTZ doorway indoor camera tilt pan corridors 실내 복도 도면 회전 카메라 室内 旋回 廊下",
    text: [
      ["What changes on the other side of a doorway?", "Aim two simulated cameras on a TalTech floor plan to find blind spots along a corridor."],
      ["문을 통과하면 어디서 보일까요?", "탈린공대 실제 도면 위에서 가상 카메라 두 대를 조정해 복도의 사각지대를 찾습니다."],
      ["ドアを通ると視野はどう変わる？", "タリン工科大学の図面で仮想カメラ2台を調整し、廊下の死角を探します。"],
    ],
  },
  {
    key: "streetRobot",
    to: "field-view/?site=tokyo",
    tags: ["people", "tracking", "vehicle"],
    kind: "study",
    sources: "p",
    aliases: "Shibuya crossing crowds delivery bus pedestrian sidewalk Shibuya 시부야 배송 로봇 횡단보도 인파 渋谷 交差点 配送 人混み 3D selected poses RTMPose GEM-X 군중 자세 동작 사람 선택 姿勢 推定",
    text: [
      ["What if a robot entered Shibuya crossing?", "Compare a simulated delivery route to recorded traffic, then pick a pedestrian to inspect their 3D pose."],
      ["횡단보도에 배송 로봇이 들어오면?", "시부야 영상에 가상의 배송 경로를 겹쳐 보고, 보행자를 골라 3D로 동작을 확인합니다."],
      ["渋谷の交差点に配送ロボットが入ったら？", "実写に仮想の配送経路を重ね、歩行者を選んで3Dで動きを確かめます。"],
    ],
  },
  {
    key: "boardReturn",
    to: "motion-stage/transfer.html?task=return",
    tags: ["tracking", "channels"],
    kind: "study",
    sources: "p",
    aliases: "cutting board chopping board board return lower release Humanola stereo depth 3D 도마 내려놓기 도마를 손 놓는 순간 양손 손동작 まな板 俎板 下ろす 手を離す 両手",
    text: [
      ["Did the hands let go of the cutting board?", "Compare the original video with the 3D replay. Pause at the end and check the distance between each hand and the board."],
      ["도마를 내려놓고 손을 뗐을까요?", "원본 영상과 3D 동작을 나란히 보세요. 마지막에 멈춰 두 손이 도마에서 얼마나 떨어졌는지 확인해 보세요."],
      ["まな板を下ろしたとき、手は離れた？", "元の映像と3Dの動きを並べて再生します。最後で止めて、左右の手とまな板の距離を確かめてみましょう。"],
    ],
  },
  {
    key: "handTransfer",
    to: "motion-stage/transfer.html?task=transfer",
    tags: ["tracking", "channels"],
    kind: "study",
    sources: "p",
    aliases: "carrot pieces transfer 당근 조각 옮기기 잘라 놓은 당근 にんじん ニンジン 運ぶ 3D object pickup pick and place occlusion hands joints release Humanola stereo RGB-D depth hand pose 손가락 놓기 물체 집기 가림 입체 영상 手の動き つかむ 置く 遮蔽 深度",
    text: [
      ["When do the carrot pieces land in the tray?", "Replay all three moves. Hide one hand for five or eight frames and see which events still have enough evidence."],
      ["당근 조각은 언제 용기에 담겼을까요?", "세 번의 동작을 비교해 보세요. 한 손을 5프레임 또는 8프레임 가리면 어느 순간까지 확인할 수 있을까요?"],
      ["にんじんが容器に入ったのはいつ？", "3回の動きを比べます。片手を5フレーム、8フレームと隠しても、どこまで確かめられるでしょうか。"],
    ],
  },
  {
    key: "bodyStage",
    to: "motion-stage/?clip=exchange",
    tags: ["tracking", "people"],
    kind: "run",
    sources: "pcf",
    own: [
      ["Track a person in your video", "Open a video or turn on your camera. Follow one person in 3D and check where the track breaks."],
      ["내 영상에서 한 사람을 따라가 보세요", "동영상 파일을 열거나 카메라를 켜세요. 한 사람을 고르면 3D 동작과 추적이 끊긴 구간을 확인할 수 있습니다."],
      ["自分の映像で一人の動きを追う", "動画を開くかカメラをオンにします。一人を選び、3Dの動きと追跡が途切れた区間を確認します。"],
    ],
    aliases: "3D avatar body pose tracking overlap GEM-X camera hands expression MediaPipe 사람 겹침 추적 동작 표정 아바타 모션 캡처 姿勢 追跡 重なり アバター 表情",
    text: [
      ["Do two people keep their IDs as they cross?", "Compare IDs on the same two people. Orbit the 3D scene or process your own video on this device."],
      ["두 사람이 겹쳤다가 다시 보이면 번호가 바뀔까요?", "같은 장면에서 추적 번호를 비교하세요. 3D 모형을 돌려 보거나 내 영상도 기기에서 분석할 수 있습니다."],
      ["重なった二人の追跡番号はどうなる？", "同じ場面の番号を比べます。3Dモデルを回したり、手元の動画を端末内で解析したりできます。"],
    ],
  },
  {
    key: "handStage",
    to: "motion-stage/hands.html?case=2",
    tags: ["tracking", "channels"],
    kind: "study",
    sources: "p",
    aliases: "3D EgoHand MediaPipe lenses hand pose fingers wrist 手首 指 遮蔽 손가락 손목 렌즈 가림",
    text: [
      ["Can a later frame separate two hands?", "Compare left and right lenses, joint distances and an offline correction against recorded motion."],
      ["한곳에 잡힌 두 손을 다시 구분할 수 있을까요?", "양쪽 렌즈에서 가려진 손을 다시 찾고 보정 전후의 관절 위치를 기록과 비교하세요."],
      ["後の映像から両手を見分けられる？", "左右のレンズを切り替えて、補正前後の関節位置と記録との差を確かめます。"],
    ],
  },
  {
    key: "signs",
    to: "signs.html",
    tags: ["tracking"],
    kind: "study",
    sources: "p",
    aliases: "advertising poster billboard outdoor display AddArt DOOH digital signage street frame occlusion housing Rennes virtual post 옥외광고판 옥외광고 디지털 사이니지 기둥 전광판 가림 포스터 옥외 광고 디지털 광고물 屋外広告 看板 デジタルサイネージ ポスター 柱 遮蔽",
    text: [
      ["Did the camera move or did the poster change?", "Track a street display across recorded frames and test how a virtual post blocks it in 3D."],
      ["카메라가 움직였을까요, 광고가 바뀌었을까요?", "거리에서 촬영한 광고판의 테두리를 추적하고 가상의 기둥이 어느 부분을 가리는지 3D로 확인하세요."],
      ["動いたのはカメラ、それともポスター？", "街頭で撮影した広告の外枠を追い、仮想の柱でどこが隠れるかを3Dで確かめます。"],
    ],
  },
  {
    key: "retry",
    to: "retry.html",
    tags: ["tracking", "channels"],
    kind: "study",
    sources: "p",
    aliases: "REBOOT USB-A robot wrist RGB-D depth gripper grasp manipulation recovery retry insertion 집기 실패 재시도 플러그 손끝 로봇 손목 깊이 把持 つかみ直し ロボット 深度",
    text: [
      ["Why did the robot miss the USB plug?", "Play two attempts together. Compare the wrist cameras, then turn both depth views to inspect the gap."],
      ["로봇은 왜 USB 플러그를 놓쳤을까요?", "두 번의 시도를 나란히 재생합니다. 손목 영상에서 손끝 사이를 확인하고 3D로 돌려 보세요."],
      ["USBプラグをつかめなかったのはなぜ？", "2回の動作を同時に再生。手元カメラで指先を比べ、3Dで角度を変えて確認します。"],
    ],
  },
  {
    key: "handling",
    to: "handling.html",
    tags: ["tracking", "channels"],
    kind: "study",
    sources: "ps",
    aliases: "REBOOT Toyota HSR ARMBench Vulcan robot robot arm manipulation gripper recovery regrasp retry stow insert warehouse packaging defect shelf book drop RGB-D depth point cloud 3D 부품 로봇 집기 낙하 놓침 다시 잡기 집게 밀판 선반 적재 포장 파손 창고 물류 물류센터 책 상자 시도 실패 ロボット 部品 把持 落下 失敗 再試行 物流 倉庫 梱包 破損 棚",
    text: [
      ["Can the robot recover a dropped part?", "Follow 26 recorded cases. Compare a retry from two cameras, review shelf alerts, inspect packaging damage and replay measured tool paths."],
      ["로봇이 놓친 부품을 다시 잡을 수 있을까요?", "실제 작업과 실험 26건을 살펴보세요. 로봇이 다시 시도하는 장면을 두 카메라로 비교하고, 포장이 벌어지거나 상품이 밀려난 순간을 찾을 수 있습니다."],
      ["落とした部品をつかみ直せる？", "実験と倉庫の26事例。2台の映像で再試行を比較し、棚の異常や包装の破損、押し板の軌跡を確認できます。"],
    ],
  },
  {
    key: "industry",
    to: "industry.html",
    tags: ["tracking", "channels"],
    kind: "study",
    sources: "ps",
    aliases: "Paddy Data cable wrist torque depth point cloud RGB-D gripper handoff xArm7 집게 케이블 이탈 낙하 토크 실측 手首 落下 仕分け 受け渡し MPLog ARMBench LiDAR EnAS AMR robot double pick industrial conveyor jam bottleneck gate signal digital twin aisle carton logistics 창고 물류센터 스마트공장 로봇 겹쳐 집기 통로 폭 라인 정지 분기판 물류 倉庫 工場 ロボット 物流センター ピッキング 通路幅 ライン停止",
    text: [
      ["Did the robot lift the cable?", "Check four video views against 3D depth, compare a dropped cable with a delivery, or test aisle clearance on a LiDAR scan."],
      ["로봇은 케이블을 제대로 잡았을까요?", "네 방향 영상과 깊이값으로 케이블을 놓친 순간을 찾고, 분류함에 넣은 장면과 비교하세요. 창고 통로 폭도 라이다로 확인할 수 있습니다."],
      ["ケーブルを持ち上げられた？", "4台の映像と実測3Dで落下と投入成功を比べます。LiDARで倉庫の通路幅も確認できます。"],
    ],
  },
  {
    key: "handoff",
    to: "industry.html#stop",
    tags: ["tracking", "channels"],
    kind: "study",
    sources: "p",
    aliases: "robot arm cable handoff missed drop sorting wrist torque depth 케이블 인계 로봇 분류함 떨어뜨린 낙하 ロボット 受け渡し 落下 ケーブル 仕分け",
    text: [
      ["Did the second arm take the cable?", "Compare the wrist view with the depth readings as the first arm opens. Check the receiving bin before counting a delivery."],
      ["다른 로봇 팔이 케이블을 받았을까요?", "첫 번째 팔이 케이블을 놓는 순간, 손목 카메라와 깊이값을 비교하세요. 케이블이 분류함까지 갔는지도 확인해 보세요."],
      ["もう一方のアームはケーブルを受け取れた？", "最初のアームが開く瞬間に手首カメラと深度を比較し、ケーブルが仕分け箱まで届いたか確かめます。"],
    ],
  },
  {
    key: "warehouse",
    to: "warehouse.html?cam=16&frame=225&model=vehicle",
    tags: ["people"],
    kind: "saved",
    sources: "s",
    aliases:
      "warehouse factory industry synthetic simulation rendering Cosmos Transfer 2.5 WebGPU WASM YOLO11n YOLO26n YOLO26s RT-DETRv4-S AI 16 views 창고 공장 물류 합성 조명 倉庫 物流 合成 照明",
    text: [
      [
        "Three boxes in each view. Do they match?",
        "Slide between two renders of one warehouse. Zoom in on a person, run a detector here or explore all 16 camera views.",
      ],
      [
        "두 화면에 표시된 세 곳, 위치도 같을까요?",
        "가운데 선을 움직여 같은 창고를 그린 두 장면을 비교해 보세요. 한 사람을 확대해 AI로 분석하거나 16개 시점의 결과를 볼 수 있습니다.",
      ],
      [
        "どちらも3件。同じ位置で見つかったのは？",
        "合成倉庫の映像をスライドして人物を拡大。手元のブラウザで推論したり、全16視点の結果を比較したりできます。",
      ],
    ],
  },
  {
    key: "crew",
    to: "tiles.html?view=local&still=s09-3",
    tags: ["people"],
    kind: "run",
    sources: "pcf",
    aliases:
      "CCTV S09 IITU YOLO26s YOLO11n 원거리 현장 멀리 작게 アルマトイ 遠景 far away distant tiny small 먼 작은 遠く 遠い 小さい",
    text: [
      [
        "Spot the crew in a wide shot",
        "Run one detector on the full photo and four crops. Pick a box and compare two ways of merging the results.",
      ],
      [
        "공사 현장에서 멀리 있는 사람 찾기",
        "한 모델로 사진 전체와 네 조각을 분석합니다. 상자를 골라 결과를 합치는 방식에 따라 무엇이 달라지는지 보세요.",
      ],
      [
        "遠景の作業員を探す",
        "同じモデルで写真全体と4分割した画像を解析します。枠を一つ選んで、統合方法による違いを確認しましょう。",
      ],
    ],
    own: [
      [
        "Find small people in the distance",
        "Choose a camera or a local file. Pause on a frame and compare two ways to merge overlapping boxes.",
      ],
      [
        "작게 보이는 사람 찾기",
        "카메라나 파일을 선택해 한 장면을 분석하세요. 겹치는 상자를 합치는 두 방식을 비교할 수 있습니다.",
      ],
      [
        "小さく写った人物を探す",
        "カメラかファイルを選び、1フレームを解析します。重なる枠をまとめる2通りの方法を比べます。",
      ],
    ],
    ownPath: "tiles.html?view=local",
  },
  {
    key: "smoke",
    to: "plume.html?view=local&task=smoke",
    tags: ["fire"],
    kind: "run",
    sources: "pcf",
    aliases: "Windsor parking 연기 불 화염 주차장 車両火災",
    text: [
      [
        "Is that smoke above the car?",
        "Run two smoke models on a parking lot video. Pause to compare their scores on the same frame.",
      ],
      [
        "차 위로 피어오르는 연기",
        "주차장 영상을 두 모델로 분석합니다. 같은 순간에 멈춰 연기 점수를 비교해 보세요.",
      ],
      [
        "車の上に立ち上る煙",
        "駐車場の映像で2つのモデルを実行します。一時停止して、同じフレームで煙のスコアを比べてみましょう。",
      ],
    ],
    own: [
      [
        "Compare smoke signals",
        "Select a video or camera and run both models. Compare their scores on the same input.",
      ],
      [
        "연기 신호 비교하기",
        "내 영상이나 카메라를 선택하고 두 모델을 실행하세요. 같은 입력에서 연기 점수를 비교할 수 있습니다.",
      ],
      [
        "煙のスコアを比較",
        "動画かカメラを選び、両方のモデルを実行します。同じ入力に対する煙のスコアを比べます。",
      ],
    ],
  },
  {
    key: "pose",
    to: "fall-review.html?clip=backward&frame=76&mode=pose",
    tags: ["fall"],
    kind: "saved",
    sources: "p",
    aliases:
      "GMDCSA 3.8 skeleton pose privacy 개인정보 관절 뼈대 포즈 転ぶ 姿勢 骨格",
    text: [
      [
        "When does a fall first register?",
        "Replay a staged fall as a skeleton. Compare the first alert from a single pose with one that uses motion.",
      ],
      [
        "쓰러짐을 처음 잡은 순간",
        "연출한 낙상을 뼈대로만 재생합니다. 한 프레임의 자세와 직전 움직임을 함께 봤을 때의 경보 시점을 비교하세요.",
      ],
      [
        "転倒にいつ気づくか",
        "演技による転倒を骨格だけで再生します。姿勢だけで判定した場合と、直前の動きも使った場合の検出時刻を比べます。",
      ],
    ],
  },
  {
    key: "hat",
    to: "focus.html?sample=bridge&at=9&slot=1",
    tags: ["ppe", "people"],
    kind: "saved",
    sources: "p",
    aliases:
      "bridge ROI hardhat helmet ppe zoom 미착용 작업자 보호구 拡大 未着用",
    text: [
      [
        "Look closer at a hard hat",
        "Select a bridge worker. Compare the full frame and a crop, then check when the model withholds a decision.",
      ],
      [
        "다리 위 작업자의 안전모",
        "한 사람을 골라 전체 화면과 확대 화면을 비교하고, 어떤 경우에 판정을 보류하는지 확인하세요.",
      ],
      [
        "橋の作業員を拡大する",
        "作業員を1人選び、全画面と切り出した画像を比べます。ヘルメットの判定が保留になった理由も確認できます。",
      ],
    ],
  },
  {
    key: "street",
    to: "street/",
    tags: ["vehicle"],
    kind: "saved",
    sources: "p",
    aliases: "FZI-AURA bicycle cyclist lidar 3D car orbit 자전거 라이다 차량 주행 후방 카메라 시점 自転車 後方カメラ 車載 走行",
    text: [
      ["Where did the bicycle go?", "Turn a recorded street in 3D, check the rear camera and compare two position estimates."],
      ["자전거가 어디로 사라졌을까요?", "주행 장면을 3D로 돌려 보고 후방 영상과 두 가지 위치 추정 결과를 비교합니다."],
      ["自転車はどこへ消えた？", "走行シーンを3Dで回して、後方映像と2種類の推定位置を見比べます。"],
    ],
  },
  {
    key: "truck",
    to: "evidence.html?frame=112",
    tags: ["vehicle"],
    kind: "saved",
    sources: "p",
    aliases:
      "IoU threshold YOLO11n YOLO26n truck car 자동차 트럭 덤프트럭 상자 交差 重なり 車",
    text: [
      [
        "Two boxes on the same truck",
        "Both detectors found the truck. Move the overlap threshold to see why just one box counts at 0.50.",
      ],
      [
        "같은 트럭에 그은 두 상자",
        "두 모델 모두 트럭을 찾았습니다. 겹침 기준을 바꾸면 왜 0.50에서 한쪽만 정답으로 인정되는지 보입니다.",
      ],
      [
        "同じトラックを囲む二つの枠",
        "どちらのモデルもトラックを検出しました。重なりの基準を変えて、0.50では片方しか正解にならない理由を確かめましょう。",
      ],
    ],
  },
  {
    key: "desk",
    to: "dispatch.html?clip=inspect",
    tags: ["channels", "fall", "ppe", "fire", "vehicle"],
    kind: "saved",
    sources: "p",
    aliases:
      "4ch 4 CCTV event recording alarm 관제 4채널 이벤트 제출 カメラ 4画面",
    text: [
      [
        "Return to the frame behind an event",
        "Pick one of four events and step through nearby frames. The clips were recorded at different times.",
      ],
      [
        "네 장면에서 사건의 단서 찾기",
        "확인할 장면을 고르고 앞뒤 프레임을 살펴보세요. 네 영상은 서로 다른 시각에 촬영됐습니다.",
      ],
      [
        "4画面から気になる場面を選ぶ",
        "1つ選んで前後のフレームを確認します。4本の映像は別々の時刻に撮影したものです。",
      ],
    ],
  },
  {
    key: "cameraZoom",
    to: "transfer.html",
    tags: ["people"],
    kind: "run",
    sources: "p",
    aliases:
      "small person parking cameras corridor MEVA staged field distant learned motion location zoom RF-DETR YOLO26s crop WebGPU WASM 주차장 통로 복도 원거리 작은 사람 구역 확대 학습 駐車場 遠景 人物 通路 拡大 学習 far away 멀리 遠く 遠い",
    text: [
      [
        "From warehouses to a parking lot",
        "Choose one area in a staged camera photo. Run two passes in your browser or compare results across 897 frames.",
      ],
      [
        "창고에서 배운 AI가 주차장에서도 통할까요?",
        "연출 장면을 촬영한 실제 사진에서 한 곳을 확대해 보세요. 브라우저에서 AI를 실행하거나 897장의 결과를 비교할 수 있습니다.",
      ],
      [
        "倉庫で学んだAIは駐車場でも役立つ？",
        "実際のカメラで撮影した演出場面から、1か所を拡大します。ブラウザでAIを動かすか、897枚の結果を比較できます。",
      ],
    ],
  },
  {
    key: "selector",
    to: "selector.html",
    tags: ["people"],
    kind: "study",
    sources: "s",
    aliases:
      "warehouse synthetic person small crops budget scoring position movement selector regression YOLO26s RF-DETR 선택 학습 창고 작은 사람 시점 합성 확대 合成 倉庫 小さな人物 拡大 位置 学習",
    text: [
      [
        "Can a camera learn where to zoom?",
        "A motion rule and a learned model each get one extra look. Try your choice on a diagram of a synthetic scene.",
      ],
      [
        "어디를 확대할지 학습할 수 있을까요?",
        "움직임을 따라간 경우와 학습으로 고른 경우를 비교합니다. 합성 장면의 위치도에서 직접 한 곳을 선택해 보세요.",
      ],
      [
        "拡大する場所は学習できる？",
        "動きで選ぶ場合と学習モデルで選ぶ場合を比較します。合成場面の配置図で、自分でも1区画選んでみましょう。",
      ],
    ],
  },
  {
    key: "transfer",
    to: "fall-transfer.html",
    tags: ["fall"],
    kind: "study",
    sources: "p",
    aliases: "HARE 87 abstention motion low light posture indoor transfer lighting hold blackout censor 가림 저조도 판정 보류 자세 실내 오탐 低照度 遮蔽 誤検出 保留 night dark false alarm wrong 야간 밤 어두운 오경보 夜 夜間 暗い 誤報",
    text: [
      [
        "When does the fall decision change?",
        "Trace same-clip decisions on 87 indoor recordings. See which flags disappear and which turn into abstentions.",
      ],
      [
        "같은 영상에서 달라진 낙상 판정",
        "실내 영상 87편의 집계표에서 순간 자세와 시계열을 비교하세요. 낙상 후보가 사라진 경우와 판정이 보류된 경우를 구분합니다.",
      ],
      [
        "動きも見ると転倒の判定はどう変わる？",
        "室内映像87本の集計から、姿勢のみで転倒の候補になった映像が、動きも考慮すると候補から外れるのか、判定保留になるのかをたどります。",
      ],
    ],
  },
  {
    key: "indoor",
    to: "plume.html?view=indoor",
    tags: ["fire"],
    kind: "run",
    sources: "p",
    aliases:
      "MmodalFire fire steam smoke mist sensor detector fusion day room 물안개 수증기 연기 화재 센서 가습기 드라이아이스 센서 융합 霧 煙 加湿器 ドライアイス 火災 センサー false alarm steam vapour vapor mist fog 안개 김 水蒸気 蒸気 오탐 오경보 誤報 誤検出 湯気",
    text: [
      [
        "Smoke or mist?",
        "Compare two models at 1× and 2×. Follow six sensor readings as mist spreads across the room.",
      ],
      [
        "연기일까요, 물안개일까요?",
        "두 모델에 전체 화면과 2배 확대 영역을 넣어 보세요. 안개가 퍼질 때 센서 여섯 채널의 변화를 비교합니다.",
      ],
      [
        "煙か、それとも霧か",
        "2つのモデルで全体と2倍拡大した部分を比べます。霧が広がるときの6つのセンサー値を追ってみましょう。",
      ],
    ],
  },
  {
    key: "triopose",
    to: "browser.html?study=torso",
    tags: ["people", "tracking"],
    kind: "run",
    sources: "pcf",
    aliases:
      "RF-DETR Keypoint Preview YOLO11n YOLO26n pose repeatability torso joints pixels camera webcam 자세 뼈대 세 모델 가림 웹캠 姿勢推定 骨格 比較 ウェブカメラ",
    text: [
      [
        "Three models, one frame",
        "Slide between two sets of joints, then run all three on one image. See what survives four tiny shifts.",
      ],
      [
        "한 장면, 세 가지 자세 모델",
        "비교선을 움직여 관절 위치를 맞대 보세요. 같은 장면을 4픽셀씩 옮겨도 자세가 유지되는지 직접 확인할 수 있습니다.",
      ],
      [
        "同じ場面で3つの姿勢推定モデルを比較",
        "境界線を動かして関節の位置を見比べ、映像を上下左右に4画素ずつずらしても同じ姿勢が残るか試せます。",
      ],
    ],
    own: [
      [
        "Test three models on your device",
        "Choose a video or webcam and check the same frame with RF-DETR and the two lighter models.",
      ],
      [
        "내 영상으로 자세 모델 3종 비교",
        "동영상이나 웹캠에서 같은 프레임을 골라 RF-DETR과 두 경량 모델로 분석합니다.",
      ],
      [
        "手元の映像で3モデルを実行",
        "動画やウェブカメラの同じコマを、RF-DETRと2つの軽量モデルで解析します。",
      ],
    ],
  },
  {
    key: "pixelread",
    to: "browser.html?study=torso&panel=pixels",
    tags: ["people"],
    kind: "run",
    sources: "p",
    aliases:
      "JPEG RGB ICC pixels camera canvas willReadFrequently browser pose RF-DETR keypoints WebKit ONNX joint 색상 캔버스 비교 자세 브라우저 화질 画素 ブラウザ 色の差 読み取り",
    text: [
      [
        "Same JPEG, different pixels?",
        "Compare how your browser reads the same file twice. Run one pose model on both inputs and zoom in on any unpaired boxes.",
      ],
      [
        "같은 JPEG 사진을 다르게 읽을 수 있을까요?",
        "브라우저가 같은 사진을 읽는 방식을 바꿔 보세요. 두 입력을 한 모델로 분석하고 한쪽에만 남은 자세 후보를 확대할 수 있습니다.",
      ],
      [
        "同じJPEGでも画素は変わる？",
        "ブラウザで同じ写真を2通りの方法で読み取ります。同じモデルで姿勢を推定し、片方にしかない候補を拡大してみましょう。",
      ],
    ],
  },
  {
    key: "torsoaudit",
    to: "browser.html?study=torso&panel=labels",
    tags: ["people"],
    kind: "study",
    sources: "p",
    aliases:
      "landmark calibration COCO visibility pose abstention labels score 정답 주석 가림 관절 정확도 검증 위치 誤差 遮蔽 検証 accuracy accurate 精度",
    text: [
      [
        "Can a repeatable pose be wrong?",
        "Compare the shoulder and hip estimates with human annotations. Hold the number of accepted poses constant.",
      ],
      [
        "매번 같은 자세로 인식하면 정확한 걸까요?",
        "같은 수의 자세를 골랐을 때 어느 방법이 사람이 표시한 어깨와 골반 위치에 더 가까운지 확인합니다.",
      ],
      [
        "同じ姿勢が何度も出れば正確？",
        "採用する件数をそろえ、人が付けた肩と腰の位置に近い推定がどれだけ残るか比べます。",
      ],
    ],
  },
  {
    key: "pairpose",
    to: "browser.html?model=multi&clip=hall&at=2.8&pair=1",
    tags: ["tracking", "people", "fall"],
    kind: "run",
    sources: "pcf",
    aliases:
      "YOLO11n YOLO26n pose split compare webcam WebGPU 관절 뼈대 비교 슬라이더 자세 포즈 스켈레톤 골격 比較 骨格 同時",
    text: [
      [
        "Two pose models, one frame",
        "Run both models on a busy concourse. Drag the divider over a person or hide the video to compare just the skeletons.",
      ],
      [
        "같은 프레임에서 자세 모델 두 개 비교",
        "사람이 오가는 장면에서 두 모델을 실행하세요. 비교선을 움직이거나 원본을 가리고 뼈대만 볼 수 있습니다.",
      ],
      [
        "同じコマで姿勢推定を比較",
        "人が行き交う場面で両モデルを実行します。境界線を動かしたり、映像を隠して骨格だけを比べたりできます。",
      ],
    ],
    own: [
      [
        "Compare pose models on your device",
        "Open a file or connect a webcam. Both models see the same frame. Try the skeleton view or pause for the four-pixel test.",
      ],
      [
        "내 영상에서 자세 추정 비교",
        "파일이나 웹캠으로 두 모델을 실행합니다. 뼈대만 보거나 한 프레임에서 멈춰 4픽셀씩 옮겨 보세요.",
      ],
      [
        "手元の映像で姿勢を比較",
        "動画やウェブカメラの同じ映像で両モデルを動かします。骨格だけを表示したり、静止画を4画素ずらして試したりできます。",
      ],
    ],
  },
  {
    key: "posecrop",
    to: "browser.html?study=crop&frame=101&metric=repeat",
    tags: ["people", "tracking"],
    kind: "study",
    sources: "p",
    aliases:
      "S09 IITU CC BY YOLO11n YOLO26n pose test-time translations 4px 3x 원거리 공사 현장 4픽셀 흔들림 확대 자세 4画素 拡大 遠景 保持 画角",
    text: [
      [
        "Can four pixels change a pose?",
        "Compare a distant construction scene with a 3× crop over 250 frames. Pick a moment and run both models in your browser.",
      ],
      [
        "사진을 4픽셀만 옮겨도 자세를 다르게 인식할까요?",
        "멀리서 찍은 공사 현장 250프레임에서 전체와 중앙 확대로 나온 결과를 비교하세요. 원하는 장면에서 두 모델을 직접 실행할 수 있습니다.",
      ],
      [
        "画像を4画素ずらすと姿勢は変わるか",
        "遠くから撮影した工事現場の250コマで全景と3倍表示を比べます。選んだコマで両モデルを実行できます。",
      ],
    ],
  },
  {
    key: "monitor",
    to: "dispatch.html?clip=inspect&view=monitor",
    tags: ["channels"],
    kind: "run",
    sources: "pcf",
    aliases:
      "4ch 4 CCTV multi camera event monitoring four 모니터링 관제 4채널 다중 카메라 실시간 이벤트 マルチカメラ 監視",
    text: [
      [
        "Monitor four feeds",
        "Start live inference, open an event and look back at the frame that triggered it. Use the four samples or bring your own.",
      ],
      [
        "한 화면에서 네 채널 보기",
        "실시간 분석을 시작하고 이벤트를 누르면 검출 당시의 화면을 볼 수 있습니다. 공개 영상이나 직접 고른 입력을 사용하세요.",
      ],
      [
        "4つの映像をまとめて確認",
        "推論を開始し、イベントを選んで検出時の画面を見直します。公開映像のほか、手元の映像も利用できます。",
      ],
    ],
    own: [
      [
        "Set up four feeds",
        "Choose an input for each channel before starting AI. Use a single webcam alongside sample videos to try the layout.",
      ],
      [
        "여러 입력을 한 화면에",
        "채널별로 입력을 정하고 AI를 시작하세요. 웹캠 한 대에 공개 영상을 섞어 관제 화면을 먼저 시험해 볼 수 있습니다.",
      ],
      [
        "複数の入力を一画面に",
        "チャンネルごとに入力を選んでから推論を開始します。カメラ1台と公開映像を組み合わせても試せます。",
      ],
    ],
  },
  {
    key: "helmet",
    to: "focus.html?sample=road&slot=4",
    tags: ["ppe", "people"],
    kind: "run",
    sources: "pcf",
    aliases:
      "helmet hardhat nohat ppe zoom webcam 보호구 미착용 안전모 확대 로컬 未着用 道路",
    text: [
      [
        "Check a hard hat on your device",
        "Run the full image and a person crop through a helmet model. Try the road photo first.",
      ],
      [
        "내 기기에서 안전모 분석",
        "도로 공사 사진으로 먼저 실행하세요. 같은 모델이 전체 사진과 한 사람만 확대한 사진에서 무엇을 찾는지 확인합니다.",
      ],
      [
        "手元の端末でヘルメットを検出",
        "道路工事の写真から始めます。同じモデルに全体と1人分の切り出し画像を入力し、結果を比べます。",
      ],
    ],
    own: [
      [
        "Look for hard hats in a crop",
        "Open a photo or video, or connect a webcam. Compare a close-up of one person with the full view.",
      ],
      [
        "안전모 확대 비교",
        "사진·영상을 열거나 웹캠을 연결하세요. 한 사람을 확대한 결과와 전체 화면의 검출 결과를 비교합니다.",
      ],
      [
        "ヘルメットを拡大して確認",
        "写真や動画を開くか、カメラを接続します。1人分の切り出しと画面全体の検出結果を比べます。",
      ],
    ],
  },
  {
    key: "livefall",
    to: "browser.html?model=fall&clip=backward",
    tags: ["fall"],
    kind: "run",
    sources: "pcf",
    aliases: "pose YOLO11n webcam onnx 낙상 쓰러짐 관절 자세 転倒 姿勢",
    text: [
      [
        "Follow a change in posture",
        "Run a pose model on a sample or your own video. Treat a fall signal as a prompt for review.",
      ],
      [
        "내 영상으로 자세 변화 따라가기",
        "예시나 내 영상에 포즈 모델을 실행합니다. 쓰러짐 신호가 뜬 구간은 사람이 다시 확인해야 합니다.",
      ],
      [
        "姿勢の変化を追う",
        "サンプルや手元の映像で姿勢推定を試します。転倒の候補が出た場面は人の目で確認してください。",
      ],
    ],
  },
  {
    key: "cars",
    to: "browser.html?model=newcar&clip=tipper",
    tags: ["vehicle"],
    kind: "run",
    sources: "pcf",
    aliases: "vehicle car YOLO26n 교통 주행 차 트럭 자동차 車両 自動車",
    text: [
      [
        "Follow vehicles in motion",
        "Run YOLO26n on moving vehicles. Pause to check which vehicles received boxes.",
      ],
      [
        "이동 중인 차량 검출",
        "YOLO26n으로 차량을 찾습니다. 잠시 멈춰 어떤 차량에 상자가 표시됐는지 확인하세요.",
      ],
      [
        "走行中の車両を検出",
        "YOLO26nで車両を検出します。一時停止し、検出枠が付いた車両を確認しましょう。",
      ],
    ],
  },
  {
    key: "compare",
    to: "./?clip=mdina&frame=20",
    tags: ["people", "vehicle"],
    kind: "saved",
    sources: "p",
    aliases:
      "slider split screen YOLO11n YOLO26n 마스크 경계선 공사장 건설 スライダー compare difference better 차이 비교 더 나은 比較 違い",
    text: [
      [
        "Slide between two detectors",
        "Drag the divider across the crew. Jump to the next frame where the two box counts differ.",
      ],
      [
        "경계선을 밀어 비교하기",
        "작업자 위로 경계선을 옮기고, 두 모델이 그린 상자 수가 다시 달라지는 지점으로 건너뜁니다.",
      ],
      [
        "境界線を動かして比較",
        "作業員の上で境界線を動かします。2つのモデルで枠の数が異なる次の場面にも移れます。",
      ],
    ],
  },
  {
    key: "heads",
    to: "ceiling.html?view=local&model=ppe&sample=bridge&at=4",
    tags: ["ppe"],
    kind: "run",
    sources: "pcf",
    aliases:
      "pixels decoding PPE helmet hardhat RGB 안전모 미착용 픽셀 画素 未着用",
    text: [
      [
        "Check the exact pixels",
        "Compare a decoded frame with its lossless reference before running the hard hat model.",
      ],
      [
        "모델에 들어간 픽셀 확인",
        "안전모 모델을 실행하기 전에 브라우저가 읽은 프레임과 무손실 기준 이미지를 비교합니다.",
      ],
      [
        "入力画素を確かめる",
        "ヘルメットのモデルを実行する前に、ブラウザで復号した映像と無損失の参照画像を比べます。",
      ],
    ],
    own: [
      [
        "Compare helmet signals with posture",
        "Choose your input and a protective equipment model. Check how a change in posture affects the interpretation of a detection.",
      ],
      [
        "자세와 안전모 신호 함께 보기",
        "입력과 안전장비 모델을 선택하세요. 자세가 달라지면 같은 검출 신호의 해석이 어떻게 바뀌는지 비교합니다.",
      ],
      [
        "姿勢とヘルメットを一緒に見る",
        "入力と保護具の検出モデルを選びます。姿勢によって検出結果の解釈がどう変わるか比べます。",
      ],
    ],
  },
  {
    key: "flame",
    to: "plume.html?view=scene&clip=windsor&tick=15",
    tags: ["fire", "vehicle"],
    kind: "saved",
    sources: "p",
    aliases:
      "flames smoke score windsor fire 자동차 불꽃 연기 시간 주차장 駐車場 火事",
    text: [
      [
        "Why did the smoke scores diverge?",
        "Pause a car fire at three seconds. Change the cutoff or require more than one positive frame.",
      ],
      [
        "3초 지점의 연기 점수",
        "차량 화재 영상을 멈춰 점수를 대조하세요. 기준값이나 연속 검출 조건을 바꾸면 표시가 어떻게 달라지는지도 볼 수 있습니다.",
      ],
      [
        "3秒時点の煙のスコア",
        "車両火災の映像を止めて、しきい値や判定に必要なフレーム数を変えてみましょう。",
      ],
    ],
  },
  {
    key: "labfire",
    to: "plume.html?view=study&task=flame",
    tags: ["fire"],
    kind: "study",
    sources: "p",
    aliases:
      "FIRESENSE firesense false positive frames data smoke 불꽃 연기 오탐 불 화재 火炎 誤検出 false alarm wrong 오경보 誤報",
    text: [
      [
        "Which fires passed the rule?",
        "Inspect the positive and control clips separately. Test how often a second observation filters out a false signal.",
      ],
      [
        "불꽃 신호와 오탐 구별",
        "불꽃이 있는 영상과 대조 영상을 나눠 봅니다. 두 번째 관측을 요구할 때 걸러지는 오탐을 확인하세요.",
      ],
      [
        "炎の検出と誤検出を分けて見る",
        "炎が映る動画と対照動画を分けて、もう一度検出する条件でどの誤検出が減るかを調べます。",
      ],
    ],
  },
  {
    key: "drop",
    to: "dropouts.html?clip=forward&tick=20",
    tags: ["fall"],
    kind: "saved",
    sources: "p",
    aliases:
      "GMDCSA occlusion missing FPS 프레임 누락 가림 앉기 줍기 フレーム 欠落 間引き late delay skip 늦게 늦은 놓친 遅れ",
    text: [
      [
        "What if a frame goes missing?",
        "Skip observations around a staged fall and see whether the first alert arrives later or disappears.",
      ],
      [
        "프레임을 건너뛰면",
        "연출한 낙상 전후의 관측을 빼고 첫 경보가 늦어지는지, 아예 사라지는지 확인하세요.",
      ],
      [
        "フレームが抜けたら",
        "演技による転倒の前後で観測を間引きます。最初の検出が遅れるか、検出されなくなるかを確かめます。",
      ],
    ],
  },
  {
    key: "gap",
    to: "clocks.html?view=read&sample=S04&step=4",
    tags: ["channels", "people"],
    kind: "study",
    sources: "p",
    aliases:
      "fps PTS S04 IITU clock construction time industrial timestamp 감시 시간 공사장 시각 누락 타임스탬프 カメラ 時刻 工事現場",
    text: [
      [
        "Three times for one frame",
        "Read the clock in a construction video, then compare it with the file timestamp and the estimate from frame rate.",
      ],
      [
        "한 프레임, 세 가지 시각",
        "공사 현장 영상에 찍힌 시계, 파일에 기록된 시각, 프레임률로 계산한 시각을 대조합니다.",
      ],
      [
        "同じフレームに三つの時刻",
        "工事現場の映像に写った時計を読み、ファイルの再生時刻とフレームレートからの推定値を比べます。",
      ],
    ],
  },
  {
    key: "crossingCounts",
    to: "crossings.html",
    tags: ["people", "channels"],
    kind: "study",
    sources: "d",
    aliases: "Melbourne pedestrian counts missing minute sensor record trend footfall gaps 멜버른 보행자 통행량 유동 인구 센서 결측 누락 メルボルン 通行量 欠測 歩行者 センサー",
    text: [
      ["Can one missing minute reverse a trend?", "Hide one minute of pedestrian counts in Melbourne. Compare filling the gap with zero and withholding the result."],
      ["통행량 기록이 1분만 빠져도 추세가 바뀔까요?", "멜버른의 보행자 집계에서 1분을 가려 보세요. 0명으로 채웠을 때와 판단을 보류했을 때를 비교합니다."],
      ["通行量の記録が1分抜けたら？", "メルボルンの歩行者数の記録を1分隠し、0人で埋める場合と集計を保留する場合を比べます。"],
    ],
  },
  {
    key: "cameras",
    to: "offsets.html?view=pair&at=36.0&clock=filename",
    tags: ["vehicle", "channels"],
    kind: "run",
    sources: "p",
    aliases:
      "MEVA parking synchronization offset timestamp 주차장 동기화 차량 시각 駐車場 同期 時刻",
    text: [
      [
        "Match a turn across two cameras",
        "Switch between the file clocks, then run a vehicle model on both views of the parking lot.",
      ],
      [
        "두 카메라에서 차가 도는 순간 찾기",
        "주차장 카메라 두 대의 시간 기준을 바꾸고, 양쪽 화면에 차량 검출 모델을 실행해 보세요.",
      ],
      [
        "2台のカメラで曲がる車を探す",
        "駐車場の映像をどの時刻で合わせるか切り替えてから、両方で車両検出を実行します。",
      ],
    ],
  },
  {
    key: "dual",
    to: "offsets.html?view=local",
    tags: ["vehicle", "channels"],
    kind: "run",
    sources: "f",
    aliases:
      "offset files vehicle local alignment 동기화 영상 파일 저속 두 개 動画 同期 ずれ",
    text: [
      [
        "Line up your own two videos",
        "Open two files and shift the second video. Inspect the same instant in both views with a vehicle detector.",
      ],
      [
        "영상 파일 두 개 맞춰 보기",
        "파일을 두 개 열고 두 번째 영상의 재생 시점을 조절하세요. 두 화면에서 차량 모델을 함께 실행할 수 있습니다.",
      ],
      [
        "手元の動画2本を合わせる",
        "2本目の再生位置を調整して、そろえた画面で車両検出を試します。",
      ],
    ],
  },
  {
    key: "split",
    to: "tiles.html?view=frame&cam=G424&box=4",
    tags: ["people"],
    kind: "saved",
    sources: "p",
    aliases: "MEVA SAHI tiling SCAHI cones 원거리 분할 타일 遠景 分割 far away distant tiny small 멀리 먼 작은 遠く 遠い 小さい",
    text: [
      [
        "Find the person beside the cones",
        "Select a small person and compare the full view with overlapping tiles. Inspect the candidates before they merge.",
      ],
      [
        "고깔 옆 사람 찾기",
        "한 사람을 선택하고 전체 화면과 분할 화면을 비교하세요. 상자를 합치기 전의 후보도 볼 수 있습니다.",
      ],
      [
        "コーンのそばにいる人を探す",
        "1人を選んで、全体と分割した画像を比較します。統合前の検出枠も確認できます。",
      ],
    ],
  },
  {
    key: "intervals",
    to: "bands.html?study=elapsed&cam=24&pace=early&mask=1",
    tags: ["people", "tracking"],
    kind: "saved",
    sources: "p",
    aliases:
      "clock timestamps irregular timing dropped frames PTS Ultralytics Tracker cadence gaps 3 Hz ToCaDa ARC-SORT OC-SORT ByteTrack fps 시간 불규칙 간격 누락 관측 추적 주차장 時刻 不規則 間隔 追跡 駐車場",
    text: [
      [
        "Three frames, uneven gaps",
        "Compare a fixed time step with the recorded gaps. Check which one-second links changed.",
      ],
      [
        "1초에 세 장씩 봐도 간격에 따라 결과가 달라질까요?",
        "일정한 간격과 영상에 기록된 간격을 비교하고 1초 뒤의 연결 결과가 몇 쌍이나 달라졌는지 확인하세요.",
      ],
      [
        "同じ毎秒3枚でも、間隔が違うと？",
        "等間隔と映像の記録時刻で、1秒後の追跡結果が何組変わるかを比べます。",
      ],
    ],
  },
  {
    key: "occlusion",
    to: "bands.html?cam=24&rate=3&mask=1#paired",
    tags: ["people", "tracking"],
    kind: "saved",
    sources: "p",
    aliases:
      "ToCaDa tracking occlusion FPS mask gap 추적 가림 누락 트래킹 遮蔽 追跡 lost lose behind hidden cover same person 가려진 가려지면 가리면 숨은 놓치면 끊기면 같은 사람 隠れ 見失 途切れ 同じ人",
    text: [
      [
        "Hide part of the scene",
        "Cover a strip of the image and thin out observations. Check whether the tracker returns to the right person.",
      ],
      [
        "일부를 가리고 다시 추적하기",
        "화면에 가림막을 놓고 관측 횟수를 줄입니다. 추적기가 같은 사람을 다시 찾는지 확인하세요.",
      ],
      [
        "画面の一部を隠して追跡",
        "帯状に映像を隠し、観測回数を減らします。追跡器が同じ人を再び捉えるか確認します。",
      ],
    ],
  },
  {
    key: "motion",
    to: "browser.html?model=multi",
    tags: ["tracking", "people"],
    kind: "run",
    sources: "pcf",
    aliases:
      "YOLO26n pose tracker multi real time webcam 동시 여러 명 사람 동작 포즈 다중 추적 トラッキング 骨格",
    text: [
      [
        "Track several people",
        "Run pose estimation and switch motion prediction on or off. Watch where short tracks break.",
      ],
      [
        "여러 사람의 움직임 추적",
        "포즈 모델을 실행한 뒤 움직임 예측을 켜고 끄며 어디서 추적이 끊기는지 살펴보세요.",
      ],
      [
        "複数人の動きを追う",
        "姿勢推定を実行し、動きの予測を切り替えます。どこで追跡が途切れるかを見てみましょう。",
      ],
    ],
  },
  {
    key: "fiveIds",
    to: "motion.html",
    tags: ["tracking", "people"],
    kind: "saved",
    sources: "p",
    aliases: "ToCaDa F2C24 YOLO26s RT-DETRv4-S 5 IDs five numbers number switches motion prediction 한 사람 번호 5개 다섯 개 이동 예측 1人 番号 5つ 移動予測",
    text: [
      [
        "Why did one pedestrian get five IDs?",
        "Step through four seconds of detections. Check six more intervals, including one where motion prediction kept fewer IDs.",
      ],
      [
        "한 사람에게 왜 번호가 5개 붙었을까요?",
        "4초 동안 번호가 바뀐 순간을 찾고 다른 여섯 구간에서 이동 예측이 오히려 불리했던 경우도 확인하세요.",
      ],
      [
        "なぜ1人に5つの番号が付いた？",
        "4秒間の番号の変化を追い、別の6区間で移動予測が逆効果になった例も確認できます。",
      ],
    ],
  },
  {
    key: "trackers",
    to: "tracker.html?view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=180",
    tags: ["people", "tracking"],
    kind: "saved",
    sources: "p",
    aliases:
      "ToCaDa ByteTrack OC-SORT six initial motion 6종 첫 프레임 알고리즘 トラッカー 追跡",
    text: [
      [
        "Compare six trackers",
        "Keep the detections fixed. Repeat the first observation to see how each tracker starts a track.",
      ],
      [
        "추적기 6종 비교",
        "검출 결과를 고정하고 첫 관측을 두 번 입력했을 때 추적 시작이 달라지는지 확인하세요.",
      ],
      [
        "6種類の追跡器を比較",
        "検出結果は固定したまま、最初の観測を2回入力して追跡の始まり方を比べます。",
      ],
    ],
  },
  {
    key: "before",
    to: "prefix.html?view=24&model=scale&layout=squares&omit=3&method=ByteTrackTracker&t=188&pair=0",
    tags: ["tracking"],
    kind: "saved",
    sources: "p",
    aliases: "ToCaDa ByteTrack context history 시간 이전 과거 直前の観測",
    text: [
      [
        "Does an earlier frame help?",
        "Compare a real earlier observation with a second copy of the starting frame.",
      ],
      [
        "직전 프레임의 효과",
        "시작 화면을 복제해 입력했을 때와 실제 이전 프레임을 입력했을 때를 비교합니다.",
      ],
      [
        "直前のフレームは役立つか",
        "開始フレームを複製した場合と、実際の直前のフレームを使った場合を比べます。",
      ],
    ],
  },
  {
    key: "after",
    to: "continuity.html?view=17&model=scale&layout=squares&omit=3&policy=recovery&t=180",
    tags: ["tracking"],
    kind: "saved",
    sources: "p",
    aliases:
      "gap loss dropout recovery tracking ToCaDa 누락 복구 1초 追跡 中断 lost lose missing reconnect same person 끊긴 끊기면 사라진 사라지면 다시 나타나면 놓치면 같은 사람 見失 途切れ 同じ人",
    text: [
      [
        "Follow a track across a gap",
        "Remove intermediate observations. Compare five ways of linking boxes when the person reappears.",
      ],
      [
        "빈 구간을 지나 이어지는 추적",
        "중간 관측을 빼고 사람이 다시 나타날 때 상자를 연결하는 다섯 가지 방법을 비교합니다.",
      ],
      [
        "観測の途切れをまたいで追う",
        "途中の観測を外し、人が再び現れたときに枠を結ぶ5通りの方法を比べます。",
      ],
    ],
  },
  {
    key: "pair",
    to: "campus.html?model=scale&cut=0.35&subset=small&pair=full-squares&t=180",
    tags: ["people", "tracking"],
    kind: "saved",
    sources: "p",
    aliases:
      "ToCaDa camera pair campus far view CCTV 교정 두 카메라 캠퍼스 작은 사람 遠景 大学",
    text: [
      [
        "One campus, two viewpoints",
        "Inspect small people from two angles. Switch between full images and tiles over the same interval.",
      ],
      [
        "캠퍼스 두 방향에서 보기",
        "같은 구간을 찍은 두 카메라로 작게 찍힌 사람을 살펴봅니다. 전체 화면과 분할 화면을 바꿔 보세요.",
      ],
      [
        "同じキャンパスを別の角度から",
        "2台のカメラで遠くの人を見比べます。同じ区間で全画面と分割表示を切り替えてください。",
      ],
    ],
  },
  {
    key: "park",
    to: "parking.html?model=vehicle&target=person&cut=0.35&view=squares&still=1",
    tags: ["people", "vehicle"],
    kind: "saved",
    sources: "p",
    aliases:
      "parking aerial drone overhead cars airport 드론 주차장 항공 사진 상공 駐車場 空撮",
    text: [
      [
        "Look down on a parking lot",
        "Change the grid and the confidence threshold. Check the tiny people between parked cars.",
      ],
      [
        "위에서 내려다본 주차장",
        "화면을 나누는 방식과 점수 기준을 바꾸며 주차된 차 사이의 작게 찍힌 사람을 찾아보세요.",
      ],
      [
        "上空から見た駐車場",
        "画像の分け方とスコアのしきい値を変えて、駐車車両の間にいる人を探します。",
      ],
    ],
  },
  {
    key: "site",
    to: "worksite.html",
    tags: ["ppe", "people"],
    kind: "saved",
    sources: "p",
    aliases:
      "industry construction helmet PPE hardhats safety industrial distant 미착용 안전 장비 산업 현장 安全 作業現場",
    text: [
      [
        "When is a helmet too small?",
        "Review nine worksite scenes. Separate people the detector missed from helmet decisions it withheld.",
      ],
      [
        "안전모가 너무 작을 때",
        "산업현장 아홉 장면에서 사람 자체를 놓친 경우와 안전모 판정을 보류한 경우를 구분합니다.",
      ],
      [
        "ヘルメットが小さすぎるとき",
        "作業現場の9場面で、人物の見落としとヘルメット判定の保留を区別します。",
      ],
    ],
  },
  {
    key: "stamp",
    to: "annotation.html?clip=paver&tick=8#anWorkspace",
    tags: ["ppe", "vehicle", "fire", "fall"],
    kind: "tool",
    sources: "p",
    aliases:
      "blind label review event annotation timing uncertainty 정답 라벨 검토 시작 끝 표시 사건 보류 アノテーション 記録",
    text: [
      [
        "Mark an event before seeing the model",
        "Choose a start and end. Flag uncertainty, then reveal the comparison.",
      ],
      [
        "AI 결과를 보기 전에 직접 표시",
        "사건의 시작과 끝을 고르고 불확실한 부분을 표시하세요. 그다음 비교 결과를 열어 봅니다.",
      ],
      [
        "AIの結果を見る前に印を付ける",
        "開始と終了を選び、判断が難しい箇所を記録してから比較結果を表示します。",
      ],
    ],
  },
  {
    key: "score",
    to: "tiles.html?view=audit",
    tags: ["people"],
    kind: "study",
    sources: "p",
    aliases:
      "MEVA ToCaDa SCAHI SAHI NMS CSV threshold audit count 중복 점수 합치기 비교 검증 統合 閾値",
    text: [
      [
        "Check which boxes survive merging",
        "Compare score rules by camera. Export the counts and inspect where the change reverses.",
      ],
      [
        "상자를 합친 뒤 남는 후보",
        "점수 규칙의 영향을 카메라별로 비교합니다. 결과를 내려받아 차이가 반대로 나타나는 조건을 찾을 수 있습니다.",
      ],
      [
        "統合後に残る検出枠",
        "スコアの決め方をカメラ別に比べます。件数をダウンロードして、傾向が逆転する条件を確認できます。",
      ],
    ],
  },
  {
    key: "field",
    to: "field.html?clip=hall",
    tags: ["tracking", "people"],
    kind: "saved",
    sources: "p",
    aliases:
      "site station crossing corridor pedestrians construction parking hall crowd 통로 복도 주차장 보행자 군중 공사장 駅 通路 群衆 same person follow walk overlap 스쳐 겹치는 따라가기 같은 사람 同じ人 すれ違い",
    text: [
      [
        "Follow pedestrians through a crossing",
        "Step through a group scene and inspect how the tracks move when people cross paths.",
      ],
      [
        "서로 스쳐 지나는 보행자",
        "여러 사람이 지나가는 장면에서 경로가 겹칠 때 추적 결과가 어떻게 달라지는지 확인합니다.",
      ],
      [
        "すれ違う人を追う",
        "複数の歩行者が行き交う映像を進め、動線が重なるところで追跡結果を確認します。",
      ],
    ],
  },
  {
    key: "wall",
    to: "wall.html",
    tags: ["channels"],
    kind: "saved",
    sources: "p",
    aliases:
      "four quad screens 4 CCTV video playback 멀티 네 개 채널 관제 재생 複数 カメラ",
    text: [
      [
        "Play four samples together",
        "Start four independent clips together and toggle the overlays. Their recording times differ.",
      ],
      [
        "공개 영상 네 편 동시 재생",
        "따로 촬영한 영상을 시작점에 맞춰 재생하고 분석 표시를 켜고 끕니다. 각 영상의 촬영 시각은 다릅니다.",
      ],
      [
        "公開映像を4画面で再生",
        "別々に撮影した映像を冒頭でそろえて再生し、検出表示を切り替えます。撮影時刻は異なります。",
      ],
    ],
  },
  {
    key: "review",
    to: "review.html",
    tags: ["channels", "fall", "ppe", "fire"],
    kind: "saved",
    sources: "p",
    aliases:
      "event review journal label JSON 사건 검토 일지 내보내기 事象 日誌",
    text: [
      [
        "Review a candidate event",
        "Replay a signal, check its timing and export your review journal as JSON.",
      ],
      [
        "이벤트를 확인하고 기록하기",
        "후보가 표시된 영상을 다시 보고 시점을 확인한 뒤 검토 일지를 JSON으로 내려받습니다.",
      ],
      [
        "検出候補を見直して記録",
        "映像を再生して検出時刻を確認し、確認記録をJSONで保存します。",
      ],
    ],
  },
  {
    key: "ops",
    to: "operations.html",
    tags: ["channels"],
    kind: "tool",
    sources: "s",
    aliases:
      "demo operator control console alerts 관제 운영 센터 설정 モニタリング 通知",
    text: [
      [
        "Sort a sample alert queue",
        "Filter the demo queue by channel or event type. Acknowledging a notice only marks it as seen.",
      ],
      [
        "샘플 알림 분류",
        "예시 목록을 채널이나 유형별로 좁혀 보세요. 수신 확인은 알림을 읽었다는 뜻입니다.",
      ],
      [
        "通知のサンプルを絞り込む",
        "チャンネルや種類で通知を選びます。既読にしても事象の判定は変わりません。",
      ],
    ],
  },
  {
    key: "clock",
    to: "timing.html?longRun=2&longMinute=1&longMeasure=shown#worker-minutes",
    tags: ["channels"],
    kind: "study",
    sources: "p",
    aliases:
      "worker latency fps 4 performance speed 30 min overhead 시간 지연 벤치마크 속도 프레임 갱신 処理 遅延 slow fast delay 느린 끊김 遅い 速度",
    text: [
      [
        "Inspect a half-hour run",
        "Step through each minute of the four-channel measurements and compare gaps on each feed.",
      ],
      [
        "30분 동안 끊긴 구간 확인",
        "4채널 연속 실행 기록을 1분씩 살펴보며 채널별 갱신 공백을 비교합니다.",
      ],
      [
        "30分間の記録を確認",
        "4チャンネルの実行記録を1分ずつ見て、各映像の更新が途切れた区間を比べます。",
      ],
    ],
  },
  {
    key: "signal",
    to: "dispatch.html?clip=signal",
    tags: ["channels"],
    kind: "run",
    sources: "s",
    aliases:
      "virtual camera test webcam recovery pause synthetic 가상 카메라 재연결 신호 복구 切断 復帰",
    text: [
      [
        "Pause and recover a virtual feed",
        "Run a real model on a synthetic signal. Pause the input and time the first new result after resuming.",
      ],
      [
        "입력이 끊겼다가 돌아오면",
        "합성 영상에 실제 모델을 실행합니다. 입력을 멈췄다가 다시 켜고 첫 결과가 나올 때까지의 시간을 확인합니다.",
      ],
      [
        "映像が途切れてから復帰するまで",
        "合成映像で実際のモデルを実行します。入力を止め、再開後の最初の結果が出るまでを測ります。",
      ],
    ],
  },
  {
    key: "sets",
    to: "catalog.html?set=distance",
    tags: ["people", "vehicle", "fire", "fall", "ppe"],
    kind: "tool",
    sources: "p",
    aliases:
      "dataset library samples clips media credits CCTV footage source download hardware 라이선스 공개 샘플 영상 데이터셋 자료 출처 クリップ 素材 出典 night dark license licence 야간 밤 어두운 저작권 夜 夜間 ライセンス",
    text: [
      [
        "Find a recording and its source",
        "Filter the clip library by scene. Check the credit and choose a replay or a browser model.",
      ],
      [
        "공개 영상과 출처 찾기",
        "상황에 맞는 영상을 골라 출처를 읽고 재생 화면이나 브라우저 추론으로 이동하세요.",
      ],
      [
        "公開映像と出典を探す",
        "場面から映像を絞り込み、出典を確認してから再生画面やブラウザ推論を開けます。",
      ],
    ],
  },
  {
    key: "distance",
    to: "range.html?overview=1",
    tags: ["people", "vehicle", "fire", "ppe"],
    kind: "saved",
    sources: "p",
    aliases:
      "distant samples wide small objects model scale 원거리 영상 멀리 산업현장 遠景 遠距離 far away 먼 遠く 遠い",
    text: [
      [
        "Compare distant scenes",
        "Switch between wide shots to see which small details each model retains.",
      ],
      [
        "먼 거리의 장면 비교",
        "여러 원경을 바꿔 가며 어떤 작은 대상까지 모델이 찾는지 확인해 보세요.",
      ],
      [
        "遠景でモデルを比較",
        "遠くから撮った場面を切り替え、各モデルがどこまで小さな対象を捉えるか確認します。",
      ],
    ],
  },
  {
    key: "side",
    to: "compare.html",
    tags: ["people", "vehicle"],
    kind: "saved",
    sources: "p",
    aliases:
      "models algorithms comparison public benchmarks 성능 비교 모델별 정확도 アルゴリズム 比較 better best compare difference accuracy 더 좋은 나은 좋나요 차이 精度 性能 違い",
    text: [
      [
        "Compare detectors side by side",
        "Review saved boxes from two models and change the scene to test a different setting.",
      ],
      [
        "두 모델을 나란히 보기",
        "저장된 두 모델의 검출 상자를 나란히 보고 다른 장면에서는 무엇이 달라지는지 살펴봅니다.",
      ],
      [
        "検出結果を左右に並べる",
        "2つのモデルの検出枠を並べ、場面によって違いがどう変わるか確認します。",
      ],
    ],
  },
  {
    key: "quality",
    to: "evidence.html?condition=jpeg#quality",
    tags: ["people"],
    kind: "study",
    sources: "p",
    aliases:
      "COCO YOLO26s RT-DETRv4-S transformer JPEG ECCV ranking false positives compression 화질 압축 오탐 최신 화질 성능 모델 圧縮 画質 accuracy accurate better best precision recall 정확도 정확한 정밀도 재현율 더 좋은 나은 좋나요 精度 正確 誤検出",
    text: [
      [
        "When JPEG changes the result",
        "Compare the same two detectors on original photos and compressed copies at fixed cutoffs.",
      ],
      [
        "압축하면 달라지는 검출 결과",
        "두 모델의 기준값을 고정하고 원본 사진과 JPEG로 다시 압축한 사진의 결과를 비교합니다.",
      ],
      [
        "JPEG圧縮でどう変わるか",
        "モデルごとにしきい値を固定し、元の写真とJPEGで再圧縮した写真で検出結果を比べます。",
      ],
    ],
  },
  {
    key: "poseRules",
    to: "pose.html",
    tags: ["fall"],
    kind: "tool",
    sources: "sf",
    aliases:
      "JSON synthetic skeleton causal posture temporal FPS pose 좌표 규칙 시계열 앉기 무릎 줍기 뼈대 합성 骨格 時系列 しゃがむ rule 넘어짐 転倒",
    text: [
      [
        "Change only the pose rule",
        "Use synthetic coordinates or load pose JSON. Compare one frame with a history of the same joints.",
      ],
      [
        "물건을 줍는 걸까요, 넘어지는 걸까요?",
        "예시 동작을 고르거나 관절 좌표 파일(JSON)을 여세요. 한 장면만 볼 때와 직전 동작까지 볼 때 판정에 어떤 차이가 있는지 확인하세요.",
      ],
      [
        "同じ骨格で判定ルールを変える",
        "合成座標で始めるか、姿勢データのJSONを開きます。1フレームでの判定と動きも使う判定を比べます。",
      ],
    ],
  },
  {
    key: "input",
    to: "inputs.html?view=actions",
    tags: ["fall"],
    kind: "study",
    sources: "p",
    aliases:
      "CAUCAFall GMDCSA action pose sit kneel pickup 앉기 무릎 꿇기 줍기 동작 분류 動作 ひざまずく 拾う",
    text: [
      [
        "Tell falls from everyday actions",
        "Inspect which activities a model confuses. Keep participant splits and evaluation datasets separate.",
      ],
      [
        "쓰러짐과 일상 동작 구분",
        "어떤 동작을 서로 혼동했는지 살펴보고 참가자 분할과 별도 데이터셋 평가를 구분해 읽습니다.",
      ],
      [
        "転倒と日常動作を見分ける",
        "どの動作を取り違えたかを確認します。被験者別の分割と別データセットでの評価は分けて読みます。",
      ],
    ],
  },
  {
    key: "fusion",
    to: "fusion.html",
    tags: ["fall"],
    kind: "saved",
    sources: "p",
    aliases:
      "SigLIP TCN temporal pose models image motion embedding 융합 이미지 자세 시계열 결합 画像 特徴量",
    text: [
      [
        "Compare motion and image cues",
        "Inspect the signals from a temporal model and an image model during the same staged activity.",
      ],
      [
        "동작과 영상이 주는 단서",
        "같은 연출 동작에 대해 시계열 모델과 이미지 모델이 어떤 신호를 냈는지 확인합니다.",
      ],
      [
        "動きと画像を手がかりにする",
        "同じ動作を演じた映像で、時系列モデルと画像モデルの出力を見比べます。",
      ],
    ],
  },
  {
    key: "extra",
    to: "experiments.html",
    tags: ["fall"],
    kind: "study",
    sources: "p",
    aliases:
      "validation daily activities everyday subjects labels 공개 검증 일상 활동 연구 추가 動作 行動 実験",
    text: [
      [
        "Check another set of activities",
        "Inspect the clip labels and results for additional falls and daily activities from the same test participants.",
      ],
      [
        "같은 참가자의 다른 동작",
        "같은 평가 참가자가 촬영한 추가 낙상과 일상 동작 영상에서 영상 단위로 기록한 결과를 봅니다.",
      ],
      [
        "同じ被験者の別の動作",
        "同じ評価対象者が演じた別の転倒と日常動作について、映像ごとのラベルと結果を確認します。",
      ],
    ],
  },
  {
    key: "lab",
    to: "lab.html",
    tags: ["fall", "tracking", "channels"],
    kind: "study",
    sources: "p",
    aliases:
      "validation evidence research cross domain environment room reliability benchmark 연구 평가 성능 검증 환경 복구 検証 実験 accuracy precision recall 정확도 정밀도 재현율 精度",
    text: [
      [
        "Read the validation results",
        "Inspect a change of environment, tracking results and tests of what happens after an interruption.",
      ],
      [
        "환경을 바꾼 검증 결과",
        "촬영 공간을 바꿨을 때의 결과와 추적 실험, 입력 중단 후 복구 시험을 살펴봅니다.",
      ],
      [
        "環境を変えたときの検証結果",
        "撮影場所を変えた場合の結果、追跡の実験、入力が途切れた後の復帰試験を読めます。",
      ],
    ],
  },
  {
    key: "scene",
    to: "replay.html",
    tags: ["fall", "vehicle", "fire", "ppe"],
    kind: "saved",
    sources: "p",
    aliases:
      "video public clips playback demo seek analysis 사전 영상 재생 탐지 再生 動画 解析",
    text: [
      [
        "Step through a public clip",
        "Pause playback and inspect saved detections along the timeline.",
      ],
      [
        "공개 영상을 한 장면씩 보기",
        "영상을 멈추고 타임라인을 움직이며 미리 계산한 검출 결과를 확인합니다.",
      ],
      [
        "公開映像を少しずつ再生",
        "再生を止め、タイムラインを動かしながら計算済みの検出結果を確認します。",
      ],
    ],
  },
  {
    key: "sim",
    to: "simulation.html",
    tags: ["channels"],
    kind: "tool",
    sources: "s",
    aliases:
      "3D synthetic scene logistics digital twin heatmap 물류 창고 시뮬레이션 히트맵 공간 物流 倉庫 合成 空間",
    text: [
      [
        "Explore a simulated warehouse",
        "Pause the synthetic scene and turn on the heat map to see where activity clusters.",
      ],
      [
        "가상 물류센터 둘러보기",
        "합성 장면을 일시정지하고 히트맵을 켜서 움직임이 집중된 곳을 살펴보세요.",
      ],
      [
        "仮想の物流倉庫を歩く",
        "合成シーンを一時停止してヒートマップを表示し、動きの多い場所を確認します。",
      ],
    ],
  },
  {
    key: "kit",
    to: "devices.html",
    tags: ["channels"],
    kind: "tool",
    sources: "d",
    aliases:
      "installation setup hardware camera edge offline GPU WebGPU WASM CPU buy quickstart 미니PC 하드웨어 구매 설치 오프라인 엣지 장비 購入 機器 導入 speed fast slow latency benchmark performance measure my device 속도 느린 빠른 빠르기 측정 벤치마크 성능 내 기기 速度 速い 遅い 計測 性能",
    text: [
      [
        "Choose a device and get started",
        "Check setup options for a first browser test or a local installation.",
      ],
      [
        "장치를 고르고 시작하기",
        "브라우저로 먼저 체험하거나 로컬 환경을 마련할 때 필요한 장치와 설치 절차를 확인합니다.",
      ],
      [
        "機器を選んで始める",
        "ブラウザで試す場合やローカル環境を用意する場合の機器と導入手順を確認できます。",
      ],
    ],
  },
];

// Questions a visitor arrives with. The first demo answers without a download or
// a camera; the others follow in the order they build on it. Subject keys that
// match a tag also list every other demo with that tag.
window.demoQuestions = [
  {
    key: "motion",
    ask: ["How do hands and bodies move in 3D?", "손과 몸의 움직임을 3D로 볼까요?", "手や体の動きを3Dで見るには？"],
    picks: ["boardReturn", "handTransfer", "bodyStage", "handStage"],
    words: "3d motion hands body finger reach 3D 손동작 전신 인체 관절 손가락 手の動き 全身 指 関節",
  },
  {
    key: "coverage",
    ask: ["Where are the camera blind spots?", "카메라가 놓치는 곳은 어디일까요?", "カメラの死角はどこ？"],
    picks: ["fieldCoverage", "tallinnRobot", "streetSurround", "streetStyles", "warehouseFlight", "dronePlaza", "droneLenses", "busShelter", "canopySight", "sionMast", "dronePair", "rampGap", "streetDepth", "lobbyCrossing", "indoorSight", "streetRobot", "ringTracks", "lotFlight"],
    words: "3D drone PTZ visibility Open City blind spots coverage 드론 회전형 카메라 시야 사각지대 ドローン 死角 視野",
  },
  {
    key: "robot",
    ask: ["Did the robot finish the job?", "로봇이 작업을 끝까지 해냈을까요?", "ロボットは作業を完了できた？"],
    picks: ["industry", "handoff", "handling", "retry", "warehouse", "cameraZoom", "zoom"],
    words: "robot warehouse automation arm cable logistics pick 로봇 물류 자동화 창고 케이블 ロボット 物流 倉庫 自動化",
  },
  {
    key: "safety",
    ask: ["What hazards could go unnoticed?", "현장에서 어떤 위험을 놓치기 쉬울까요?", "現場で見落としやすい危険は？"],
    picks: ["site", "hat", "pose", "flame", "helmet", "indoor"],
    words: "site hazards industrial safety 현장 위험 산업안전 안전 점검 現場 安全 点検",
  },
  {
    key: "compare",
    ask: ["Where do two models disagree?", "두 모델의 판단은 어디서 갈릴까요?", "2つのモデルはどこで違う？"],
    picks: ["watch", "compare", "street", "signs", "truck", "side", "pairpose", "warehouse", "transfer", "fusion", "pixelread", "triopose"],
    words: "compare comparison versus vs difference differ disagree better best which two both side by side 비교 차이 다른 다르게 다른점 더 좋은 나은 좋나요 두개 比較 違い 差 比べる",
  },
  {
    key: "people",
    ask: ["Can it find people far away?", "멀리 있는 사람도 찾을까요?", "遠くの人も見つけられる？"],
    picks: ["split", "crew", "cameraZoom", "zoom", "distance", "park", "pair", "warehouse", "selector", "score"],
    words: "far away distant distance small tiny zoom crop 멀리 먼 원거리 작은 작게 확대 遠く 遠い 遠景 小さい 拡大",
  },
  {
    key: "tracking",
    ask: ["Does it follow the same person?", "잠시 가려졌던 사람을 다시 알아볼까요?", "隠れた後も同じ人を追える？"],
    picks: ["field", "occlusion", "after", "bodyStage", "handStage", "motion", "fiveIds", "trackers", "before", "intervals", "pair"],
    words: "",
  },
  {
    key: "fall",
    ask: ["When does it notice a fall?", "넘어진 순간을 언제 알아챌까요?", "転倒にいつ気づく？"],
    picks: ["pose", "drop", "livefall", "transfer", "poseRules", "input", "fusion", "extra"],
    words: "",
  },
  {
    key: "ppe",
    ask: ["Is that person wearing a hard hat?", "안전모를 썼는지 알 수 있을까요?", "ヘルメットの有無が分かる？"],
    picks: ["hat", "helmet", "site", "heads"],
    words: "",
  },
  {
    key: "fire",
    ask: ["Can it spot fire or smoke?", "불이나 연기를 알아볼까요?", "炎や煙を見つけられる？"],
    picks: ["flame", "smoke", "indoor", "labfire"],
    words: "",
  },
  {
    key: "vehicle",
    ask: ["How well does it find vehicles?", "차량은 얼마나 잘 찾을까요?", "車両はどこまで見つかる？"],
    picks: ["street", "truck", "cars", "park", "cameras", "dual"],
    words: "",
  },
  {
    key: "channels",
    ask: ["Can I watch several cameras?", "카메라 여러 대를 함께 볼 수 있나요?", "複数のカメラを一緒に見られる？"],
    picks: ["desk", "monitor", "wall", "cameras", "crossingCounts", "signal", "review", "ops", "clock", "gap"],
    words: "",
  },
  {
    key: "own",
    ask: ["Can I use my own video or webcam?", "내 영상이나 웹캠으로 해볼 수 있나요?", "自分の動画やカメラで試せる？"],
    picks: ["motion", "bodyStage", "crew", "livefall", "helmet", "smoke", "cars", "zoom", "monitor", "dual", "pairpose", "triopose", "heads", "poseRules"],
    words: "my own mine video file upload webcam camera live try test 내 영상 동영상 파일 사진 웹캠 노트북 테스트 직접 自分 手元 動画 ウェブカメラ 試す",
  },
  {
    key: "trust",
    ask: ["How were the results tested?", "결과는 어떻게 확인했나요?", "結果はどう確かめた？"],
    picks: ["quality", "score", "torsoaudit", "posecrop", "labfire", "input", "transfer", "selector", "lab", "extra", "clock", "gap"],
    words: "accuracy accurate precision recall false alarm alarms wrong reliable trust evaluation test 정확도 정확한 정밀도 재현율 오탐 오경보 신뢰 믿을 검증 평가 精度 正確 誤検出 誤報 検証 評価 信頼",
  },
  {
    key: "start",
    ask: ["Need sample clips or setup help?", "예시 영상과 설치 방법은 어디 있나요?", "サンプル映像と導入手順は？"],
    picks: ["sets", "kit", "scene", "stamp", "review", "ops", "sim"],
    words: "install setup download source license licence hardware device guide speed benchmark 설치 준비 자료 출처 라이선스 저작권 장치 기기 하드웨어 속도 導入 設定 出典 機器 速度",
  },
];
