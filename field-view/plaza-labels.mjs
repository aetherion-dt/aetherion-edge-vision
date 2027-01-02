export const plazaTitle=[
  '드론이 돌아도 지게차의 이동을 구분할 수 있을까요?',
  'Did the forklift move, or did the drone turn?',
  '動いたのはフォークリフト？ それともドローン？']
export function plazaLabels(w){
  const title={
    lift:w('지게차가 나무 뒤로 사라지면?','What happens when the forklift disappears?','木の陰に入ったフォークリフトは？'),
    ref:w('제자리에 있는 통이 왜 움직일까요?','Why does a stationary bin seem to move?','置いたままのごみ箱が動いて見えるのは？'),
    walk:w('사람은 어느 쪽으로 걸어갔을까요?','Which way did the pedestrian walk?','人はどちらへ歩いた？'),
    robot:w('나무에 가린 배송 로봇을 다른 카메라로 볼 수 있을까요?','Can a second camera cover the gap?','木に隠れた配送ロボットを別のカメラで追える？')
  }
  const intro={
    lift:w('재생한 뒤 지게차 지붕을 보세요. 나뭇잎에 가리면 추적을 멈춥니다.',
      'Play the clip and watch the cab roof. Tracking stops as leaves cover it.',
      '再生して屋根に注目。葉に隠れると追跡が止まります。'),
    ref:w('끝까지 재생해 영상 속 이동량과 지면에서의 위치 차이를 비교하세요.',
      'Play to the end. Compare movement in the frame with displacement on the ground.',
      '最後まで再生し、画面上の移動と地面でのずれを比べます。'),
    walk:w('광장 가장자리를 걷는 한 사람의 발밑을 기준으로 경로를 그립니다.',
      'Follow the walking track along the plaza. It uses the base of each person box.',
      '広場の端を歩く人の検出枠の下端から、移動経路を描きます。'),
    robot:w('드론이 놓치는 구간입니다. B를 회전 추적으로 바꿔 사각지대가 줄어드는지 보세요.',
      'The drone loses sight of the route. Try tracking with B to cover the gap.',
      'ドローンの死角です。Bを追尾に替えて見えるか試しましょう。')
  }
  const names={
    lift:w('지게차','Forklift','フォークリフト'),
    ref:w('고정물','Fixed object','固定物'),
    walk:w('보행자','Pedestrian','歩行者'),
    robot:w('배송 로봇','Delivery robot','配送ロボット')
  }
  const labels={
    ground:w('지면','Ground','地面'),stage:w('행사장','Pavilion','会場'),
    stair:w('계단','Stairs','階段'),truck:w('푸드트럭','Food truck','キッチンカー'),
    van:w('차량','Van','車両'),booth:w('부스','Booth','売店'),tent:w('천막','Tent','テント'),
    tree:w('나무','Tree','樹木'),lift:names.lift,planter:w('화단','Planter','花壇')
  }
  const methods=[
    [w('촬영과 투영','Film and calibration','映像と投影'),
      w('도르트문트 행사장 입구의 드론 기록입니다. 4K 원본 1,380~1,800번에서 세 프레임마다 한 장씩 같은 영역을 잘라 141장으로 줄였습니다. 좌표 보정을 적용한 카메라 위치와 방향, 렌즈 왜곡을 반영했습니다. 화면 변위는 원본 픽셀 기준입니다.',
        'At the entrance to an event in Dortmund, we used the same crop every third frame from 1,380 to 1,800. These 141 views use corrected camera poses and calibrated radial distortion. Displacements use original 4K pixels.',
        'ドルトムントの会場入口の映像です。4Kの1,380〜1,800フレームから3枚ごとに同じ範囲を切り出した141枚に、補正済みのカメラ位置・姿勢とレンズの歪みを反映しました。画面の移動量は元の4K画素で表示します。')],
    [w('지게차와 보행자','Forklift and pedestrian','車両と歩行者'),
      w('지게차는 운전석 지붕 높이를 2.45m로 가정하고 영상의 특징점 움직임을 계산했습니다. 지붕을 덮는 녹색이 25%를 넘고 무채색 면적이 75% 아래로 줄면 멈춥니다. 가림 전후의 시작점은 각각 수동 지정했습니다. 보행자는 YOLO26n 검출 상자의 아래쪽 중앙을 지면에 투영한 60개 표본입니다. 화면 밖 이동이나 신원은 추정하지 않습니다.',
        'The forklift track uses optical flow at an assumed roof height of 2.45 m. It stops above 25% leaf colour and below 75% neutral colour. Each side of the gap has its own manual seed. The pedestrian track uses 60 YOLO26n box bases projected onto the ground. No identity or off-screen path is inferred.',
        '運転席の屋根を高さ2.45mと仮定し、特徴点の移動を計算しました。葉の色が25%を超え、無彩色が75%を下回ると停止します。遮蔽の前後で別々に始点を指定しました。歩行者はYOLO26nの検出枠の下端中央を地面に投影した60点です。人物の身元や画面外の移動は推定しません。')],
    [w('오차의 범위','Checks on this clip','この映像での検証'),
      w('첫 구간의 지붕 높이를 2.15~2.75m로 바꾸면 지면 변위 추정치는 5.15~5.84m입니다. 고정물 위치는 초반 9장으로 정하고 이후 60장으로 대조했습니다. 영상에 다시 투영한 중심과 실제 검출 중심의 차이는 중앙값 2.47px입니다. 이 수치는 다른 물체의 위치 정확도를 뜻하지 않습니다.',
        'With heights between 2.15 and 2.75 m the first displacement ranges from 5.15 to 5.84 m. We fitted the fixed bin to nine early samples. Over a later block of 60 frames its median centre reprojection error was 2.47 px. This check applies to that reference only.',
        '屋根の高さを2.15〜2.75mとすると、最初の区間の推定変位は5.15〜5.84mです。固定物の位置は序盤の9枚で求め、後半60枚では再投影した中心と検出中心のずれが中央値2.47pxでした。別の対象の精度は示しません。')],
    [w('시야 모의실험','Visibility model','視野シミュレーション'),
      w('배송 로봇과 카메라 B는 가상입니다. 시야는 로봇 높이 46cm 한 점에서 검사합니다. B는 0.30초 전 마지막으로 보인 위치를 향해 좌우 초당 최대 30°, 상하 20°로 회전합니다. 열려 있는 잎 사이도 하나로 묶은 수관, 부스와 차량의 근사 외곽을 사용하므로 실제 영상과 가림 판정이 다를 수 있습니다.',
        'The delivery robot and B are simulated. The test is a single point 46 cm above the ground. B turns toward delayed sightings after 0.30 s at up to 30°/s horizontally and 20°/s vertically. The canopy layers fill gaps between leaves. Approximated trees, booths and vehicles can disagree with the film.',
        '配送ロボットとBは仮想です。地上46cmの一点で判定します。Bは0.30秒前の観測位置を使い、水平最大30°/秒、上下20°/秒で回転します。葉の隙間を埋めた樹冠や車、建物の近似形状を用いるため、実写と遮蔽判定が異なる場合があります。')],
    [w('라이다 측량','LiDAR survey','LiDAR測量'),
      w('별도 시점의 라이다 점을 14cm 격자로 줄여 122,888점을 표시합니다. 지면에 가까운 영상 복원점과 주변 25cm 내 라이다 점 2,708쌍에서 높이 차이의 중앙값은 5.4cm였습니다. 촬영 시점에 다른 차량은 별도 측량 보기에만 나타납니다.',
        'The separate LiDAR view shows 122,888 points sampled on a 14 cm grid. For 2,708 nearby pairs of ground candidates from the reconstruction and survey, the median absolute height difference was 5.4 cm within a 25 cm horizontal gate. The parking layout differs between recordings.',
        '別時点の測量点を14cmの格子で間引いた122,888点を表示。水平25cm以内の復元点と測量点で、地面付近2,708組の高さの差は絶対値の中央値で5.4cmでした。駐車車両は撮影時点により異なります。')]
  ]
  return {title,intro,names,labels,methods}
}
