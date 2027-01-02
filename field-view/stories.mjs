export const examples=['corner','tallinn','songdo','depot','chicago','market','atrium','campus','tokyo','frick','parking']
const stories={
 tallinn:[
 ['배송 로봇','Delivery robot','配送ロボット'],
 ['배송 로봇이 두 번 사라진 이유는?','Why does the tracker lose the robot twice?','配送ロボットを2回見失った理由は？'],
 ['탈린의 횡단보도입니다. A는 촬영 영상이고 B는 길 건너에 놓은 가상 카메라입니다. 두 번의 가림을 비교해 보세요.',
 'A follows a real crossing in Tallinn. B is a virtual camera across the road. Compare the two interruptions.',
 'タリンの横断歩道です。Aは実際の映像、Bは道の向かいに置いた仮想カメラです。2回の遮蔽を比べましょう。'],
 [
 [['횡단','Crossing','横断'],['로봇 뒤로 버스가 지나갑니다','A bus passes behind the robot','ロボットの奥をバスが通過'],
 ['화면에서 가까워 보여도 차선은 멀리 떨어져 있습니다. 위에서 내려다보거나 버스를 선택해 위치를 비교하세요.',
 'The vehicles overlap horizontally in A. Look from above or select the bus to see how far the lanes are apart.',
 '映像では重なって見えます。真上から見たり、バスを選んだりして車線の位置を比べてください。']],
 [['기둥','Pole','支柱'],['신호등 기둥이 로봇의 중심을 가립니다','The signal pole hides the centre of the robot','信号柱でロボットの中心が隠れます'],
 ['자동 추적이 16프레임 동안 끊깁니다. B에서는 이 위치가 보이는지 확인하세요. 가려진 구간의 3D 위치는 영상에서 따로 추정했습니다.',
 'The tracker misses 16 frames. Check the view from B. The 3D position in this gap was estimated separately from the visible edges.',
 '自動追跡が16フレーム途切れます。Bからの見え方を確認してください。遮蔽中の3D位置は映像に残る輪郭から別途推定しました。']],
 [['보행자','Pedestrian','歩行者'],['이번에는 보행자가 앞을 지나갑니다','This time a pedestrian crosses the sightline','今度は歩行者が視線を遮ります'],
 ['두 번째 공백은 5프레임입니다. 잠깐 멈춘 뒤 3D를 돌려 P06과 로봇의 위치를 비교해 보세요.',
 'The second gap lasts five frames. Pause and rotate the model to compare P06 and the robot.',
 '2回目は5フレームです。停止して3Dを回転し、P06とロボットの位置を比べてください。']]
 ]],
 atrium:[
 ['로비 횡단','Atrium crossing','ロビー横断'],
 ['로봇 바로 옆을 지나는 사람도 카메라에 보일까요?','Can the robot still see a pedestrian at the closest pass?','最接近する瞬間、ロボットから歩行者は見える？'],
 ['A는 실제 영상, B는 가상 카메라입니다. ‘출발 비교’에서 로봇을 3초 늦게 출발시켜 보세요.',
 'A shows the real atrium. B starts on a simulated robot. Play the crossing, then delay departure by 3 seconds.',
 'Aは実際のロビーの映像、Bは仮想ロボットの視点です。再生した後、出発を3秒遅らせてみましょう。'],
 [
 [['가림','Hidden','遮蔽'],['위에서는 보이지만 로봇 앞에는 안내판이 있습니다','The overhead camera sees past the sign','上からは見えてもロボットの前には案内板があります'],
 ['A의 주황색 표시가 P06입니다. 3D로 돌려서 안내판이 어떻게 로봇의 시야를 가리는지 살펴보세요.',
 'Find P06 in the orange box in A. Rotate the model to see how the sign blocks the robot’s view.',
 'Aのオレンジ色の枠がP06です。3Dで回転させ、案内板が視界を遮る様子を確認してください。']],
 [['다시 보임','In view','再び見える'],['로봇 시야에 다시 들어왔습니다','P06 comes back into view','ロボットの視野に戻りました'],
 ['보행자는 기록된 경로를 따라갑니다. B를 맞은편 상단으로 바꾸면 안내판 너머까지 보입니다.',
 'P06 is following the recorded path. Switch B to an elevated position to compare the view.',
 '歩行者は記録された経路を進みます。Bを高い位置に切り替えて視野を比べてください。']],
 [['최근접','Closest','最接近'],['바로 옆을 지날 때 몸통은 전방 카메라에 안 잡힙니다','A pedestrian can pass right beside the robot and leave its forward view','すぐ横を通ると正面の視野から外れます'],
 ['출발 비교에서 같은 보행 기록을 두고 로봇만 늦게 출발시켜 보세요. 실제 주행이나 안전 판정에 사용할 수 없습니다.',
 'Compare departures with the same pedestrian tracks. This replay does not evaluate whether operation is safe.',
 '出発の比較では歩行記録を固定し、ロボットの出発だけを遅らせます。実機走行や安全判断には使えません。']]
 ]],
 depot:[
 ['버스 정류장','Bus stop','バス停'],
 ['드론에 안 보이는 사람, 어디서 확인할까요?','Where can you see the person the drone misses?','ドローンから見えない人はどこから見える？'],
 ['같은 정류장을 촬영한 영상 세 편입니다. 카메라 B를 길 건너에서 승강장 안으로 바꿔 보세요.','Three recordings of the same bus stop. Switch B from across the road to the platform.','同じバス停を撮った3本の映像です。Bを道路の向かいから乗り場の中に切り替えてみましょう。'],
 [
 [['접근','Approach','接近'],['버스는 아직 길 건너 화면에 없습니다','The bus has yet to enter view B','バスはまだBの画面外です'],
 ['드론 영상은 버스 지붕을 따라 확대합니다. 영상을 크게 열면 촬영한 전체 범위를 볼 수 있습니다.','The drone crop follows the bus roof. Expand the feed to see the whole recording.','ドローン映像はバスの屋根を追って拡大します。映像を開くと撮影範囲全体が見えます。']],
 [['도착','Arrival','到着'],['같은 버스가 두 화면에 잡혔습니다','Both cameras see the same bus','同じバスが両方に映りました'],
 ['두 영상의 시계를 맞춰야 버스 위치가 겹칩니다. 시차 비교에서 보정 전후를 확인하세요.','Align the clocks to match the bus positions. Compare the original and corrected times.','時刻を合わせるとバスの位置が重なります。補正前後の映像を比べましょう。']],
 [['사각지대','Under cover','死角'],['지붕 아래 사람은 어디 있나요?','Where is the person under the roof?','屋根の下の人はどこ？'],
 ['두 시점에서 몸통이 가려집니다. B를 승강장 안으로 바꾸면 P01의 자세를 볼 수 있습니다.','The roof hides the centre of the body from both views. Choose Platform to inspect P01’s pose.','両方から胴体が見えなくなります。Bを乗り場に切り替えるとP01の姿勢を確認できます。']]
 ]],
 songdo:[
 ['송도 교차로','Songdo','松島交差点'],
 ['가로수 아래로 들어간 배송로봇은 어디서 보일까요?','Who can see the robot under the trees?','街路樹の下の配送ロボットはどこから見える？'],
 ['A는 송도의 실제 드론 영상입니다. 보도에 가상 로봇을 놓았습니다. 보도를 확대하고 드론과 지상 카메라 B의 시야를 비교하세요.','A shows drone footage of Songdo. Zoom in on the sidewalk to compare what the drone and simulated camera B can see of a virtual robot.','Aは松島の実際のドローン映像です。歩道に仮想ロボットを配置しました。歩道を拡大し、地上の仮想カメラBと比べてください。'],
 [
 [['접근','Approach','接近'],['드론에는 보행자가 보입니다','A pedestrian is visible from above','上空から歩行者が見えます'],
 ['P01은 영상에서 표시한 보행자입니다. 주황색 R01은 같은 보도를 따라가는 모의 로봇으로, 원본 영상에 나오지 않습니다.','P01 marks a pedestrian in the recording. The orange robot R01 uses a simulated route and does not appear in the source video.','P01は映像に写った歩行者です。オレンジのR01は歩道上の仮想ロボットで、実写には映っていません。']],
 [['나무 아래','Under cover','木の下'],['위에서는 나뭇잎에 가려집니다','The tree blocks the aerial view','上からは葉に隠れます'],
 ['A만 보기를 선택하면 R01의 위치가 사각지대에 들어갑니다. B를 켜면 나뭇가지 아래에서 로봇을 볼 수 있습니다.','Select A only to see the blind spot. Add B to look under the canopy. The ground camera is simulated.','Aのみを選ぶとR01は死角に入ります。Bを加えると枝の下からロボットが見えます。地上カメラは仮想です。']],
 [['다른 쪽','Far side','木の先'],['나무 반대편에 사람이 다시 보입니다','A person appears beyond the tree','木の先で歩行者が見えます'],
 ['가려진 동안에는 보행자의 위치를 비웠습니다. 같은 사람인지 확인할 수 없어 새로 보이는 구간에는 P02를 붙였습니다.','There are no pedestrian positions in the gap. The later segment is labelled P02 because the recording cannot confirm a match.','隠れた間は歩行者の位置を空欄にしています。同じ人か確認できないため、次の区間はP02としました。']]
 ]],
 corner:[
 ['로봇과 보행자','Robot corner','ロボットと歩行者'],
 ['모퉁이 너머의 사람을 누가 먼저 볼까요?','Who sees the pedestrian around the corner first?','曲がり角の歩行者を先に捉えるのは？'],
 ['로봇의 화면 A와 벽 너머를 비추는 B를 비교하세요. 주황색 표시가 보행자 P03입니다.','Compare the robot’s view A with camera B across the wall. Look for P03 in orange.','ロボットの映像Aと、壁の向こうを映すBを比べましょう。オレンジの印は歩行者P03です。'],
 [
 [['벽 뒤','Wall','壁の奥'],['고정 카메라에는 이미 사람이 보입니다','The fixed camera sees P03 first','固定カメラにはすでに人が映っています'],
 ['벽이 로봇의 시야를 막습니다. A만 보기로 바꿔 보세요. B가 채운 파란 영역이 사라집니다.','The wall cuts off the robot’s view. Switch to A only to see which blue areas B covers.','壁がロボットの視界を遮ります。Aのみに切り替えると、Bが補う青い範囲が消えます。']],
 [['첫 단서','Edge','画面の端'],['화면 끝에 몸 일부가 먼저 들어옵니다','A fragment appears at the right edge','画面の右端に体の一部が見え始めます'],
 ['A의 오른쪽 가장자리에 탐지 상자가 생깁니다. 몸 중심이 가려진 상태에서도 일부는 보입니다. B에서 같은 시각의 위치를 확인하세요.','A detects a partial figure near the right edge even while the centre is blocked in 3D. Check the position in B at the same time.','3Dでは体の中心が隠れていても、Aの右端に検出枠が出ます。同時刻の位置をBで確認してください。']],
 [['근접','Closest','最接近'],['서로 가장 가까울 때 로봇 정면에서는 벗어납니다','The closest pass is outside the forward view','最も近づいたときには正面の視野外です'],
 ['로봇과 보행자의 기준점 사이 거리는 약 0.67m입니다. 이 거리는 물체 표면 사이의 간격과 다릅니다. 정면 영상만으로 두 대상의 간격을 판단하기 어려운 순간입니다.','The reference points are about 0.67 m apart. This is centre spacing. The front view alone cannot show the clearance between their surfaces.','ロボットと歩行者の基準点間は約0.67 mです。物体同士の隙間はこの値と異なり、正面の映像だけでは判断が困難です。']]
 ]],
 market:[
 ['로잔 거리','Lausanne','ローザンヌ'],
 ['로봇이 방향을 틀면 누가 시야에서 사라질까요?','Who leaves the frame when the robot turns?','ロボットが向きを変えると、誰が画面から消える？'],
 ['P03을 따라가며 로봇 영상 A와 가상 카메라 B를 비교하세요. 거리 측정을 누르면 같은 순간의 깊이 센서 기록을 볼 수 있습니다.','Follow P03 in the robot recording A and the simulated view B. Open Depth to inspect the sensor reading at that moment.','P03を追って、ロボットの映像Aと仮想カメラBを比べます。「奥行き」で同時刻のセンサー記録を確認できます。'],
 [
 [['접근','Approach','接近'],['사람이 로봇 정면으로 걸어옵니다','A pedestrian walks towards the robot','正面から人が歩いてきます'],
 ['주황색은 공개된 보행 경로를 영상에 겹친 표시입니다. 거리 측정에서 사람의 옷과 앞쪽 바닥을 차례로 눌러 보세요.','The amber mark projects a published track into the image. In Depth, tap the pedestrian’s coat, then the pavement in front of them.','オレンジの枠は公開された軌跡を映像に投影したものです。奥行き画面で歩行者の服と手前の地面を順に選んでみましょう。']],
 [['두 시야','Overlap','重なり'],['두 카메라가 P03을 함께 볼 때입니다','Both views now cover P03','両方の視野にP03が入ります'],
 ['3D 측정점을 켜고 로봇 뒤를 보세요. 정면 카메라의 화면 밖에도 라이다가 기록한 점과 보행자 경로가 있습니다.','Enable 3D points and look behind the robot. The laser scans and tracks extend beyond the front camera.','3D点群を表示して後ろを見てみましょう。正面の画角の外にも、LiDARの測定点と歩行者の軌跡があります。']],
 [['인계','Handoff','引継ぎ'],['로봇 시야 밖의 P03을 B에서는 볼 수 있습니다','P03 leaves A but remains in B','Aの画面から消えたP03は、Bに映っています'],
 ['로봇이 회전하면서 P03이 화면 왼쪽으로 사라집니다. A만 보기로 바꿨다가 B를 다시 켜면 두 번째 카메라가 어느 구간을 보완하는지 알 수 있습니다.','The robot turns and P03 exits on the left. Switch to A only and back to see which part of the route the second camera could cover.','旋回するとP03が画面の左から消えます。Aのみに切り替えてからBを戻し、もう一台で補える区間を確かめましょう。']]
 ]],
 chicago:[
 ['시카고 고가도로','Chicago ramps','シカゴの高架'],
 ['고가도로 아래로 사라진 차, 다시 보이면 같은 차일까요?','Is it the same car after the overpass?','高架の先に見えた車は同じ車でしょうか？'],
 ['드론 영상에서 C01을 따라가세요. 고가도로에 가려진 구간과 다시 나타난 후보를 구분합니다.','Follow C01 in the drone footage. Watch for the gap and the possible match that follows.','ドローン映像でC01を追い、高架で途切れる区間と再び現れる候補を比べます。'],
 [
 [['진입','Approach','進入'],['도로가 겹치면 차량의 높이도 중요합니다','The road level matters','重なり合う道路では高さが手がかりです'],
 ['주황색 표식은 영상에서 읽은 차량 위치입니다. 3D를 돌려 위쪽 도로와 차량이 달리는 도로의 높이를 비교하세요.','The orange mark follows an annotated car. Orbit the map and compare the height of its lane to the crossing above.','オレンジの印は映像で記録した車の位置です。3Dを回して、走行中の道路と高架の高さを比べてください。']],
 [['가림','Gap','遮蔽'],['도로 밑을 지나는 동안에는 추적을 보류합니다','The track pauses under the bridge','高架の下では追跡を保留します'],
 ['연속 12개 표본에서 C01 위치를 확인하지 못했습니다. 점선은 직전 이동을 연장한 예상 경로입니다. 이 구간은 가시 시간에서 빠집니다.','C01 has no confirmed mark for 12 samples. The dashed line extrapolates its last motion. These samples are excluded from time in view.','12コマ連続でC01を確認できません。点線は直前の動きから推定した経路です。この区間は可視時間から除外します。']],
 [['재등장','Candidate','再出現'],['다시 나타난 차량은 후보로 남깁니다','The next sighting stays unconfirmed','再び姿を見せた車は候補にとどめます'],
 ['진행 방향이 비슷해도 같은 차량이라는 근거가 부족합니다. B는 추가 카메라의 설치 예시입니다. 실제 다른 각도의 영상이 있어야 대조할 수 있습니다.','A similar direction does not establish a match. B models a second camera placement. An independent recording would be needed to check.','向きが似ていても同じ車かは分かりません。Bは追加カメラの配置例です。照合には別の地点からの実写が必要です。']]
 ]],
 frick:[
 ['스위스 회전교차로','Swiss roundabout','スイスの環状交差点'],
 ['교차로에서 버스를 놓치는 순간은 언제일까요?','Where do the cameras lose the bus?','バスが視野から外れるのはいつ？'],
 ['스위스 프리크에서 드론으로 측정한 차 15대의 경로입니다. 두 가상 카메라로 버스 B28을 따라가세요.','These 15 vehicle paths were measured by drone in Frick. Follow bus B28 through two virtual cameras.','スイスのフリックでドローンが計測した15台の軌跡です。2台の仮想カメラでバスB28を追います。'],
 [
 [['B 포착','B first','Bで確認'],['버스는 도로변 카메라에 먼저 들어옵니다','The roadside camera sees the bus first','先にバスを捉えるのは道路脇のカメラです'],
 ['드론이 높이 떠 있어도 화면 밖은 볼 수 없습니다. A만 보기에서 B를 추가하면 버스가 들어오는 구간을 확인할 수 있습니다.','An elevated view still has edges. Switch from A only to A + B to include the bus on approach.','上空にも画角の限界があります。Aのみに切り替えてからBを加え、進入するバスを確認しましょう。']],
 [['교차로','Circle','環状部'],['두 시야가 겹치는 구간입니다','Both cameras cover the bus here','両方の視野が重なります'],
 ['드론에서 본 경로와 도로변에서 본 차의 진행 방향을 맞춰 보세요. 시점만 달라지고 두 화면에 쓰인 위치 기록은 같습니다.','Compare the route from above with the direction seen at street level. The two views use the same recorded positions.','上空の軌跡と路上から見た進行方向を比べてください。両画面は同じ位置記録を使っています。']],
 [['이탈','Exit','退出'],['도로변 시야를 벗어나도 위에서는 보입니다','The drone view lasts a little longer','道路脇の視野を外れても上空からは見えます'],
 ['카메라 조정에서 B를 선택하고 대상을 향해 보세요. 버스를 따라가면 다른 차선이 시야에서 얼마나 빠지는지도 확인하세요.','Choose B under Adjust lens and aim at the bus. Look at which other lanes leave its field of view.','カメラ調整でBを選び、バスに向けてください。ほかの車線がどれだけ視野から外れるかも確認できます。']]
 ]],
 campus:[
 ['탈린공대 실내','TalTech floor','大学の廊下'],
 ['문 하나를 사이에 두고 시야가 어떻게 달라질까요?','What changes as someone passes a doorway?','ドアを通ると視野はどう変わる？'],
 ['탈린공대 실제 도면에 사람과 로봇의 모의 경로를 넣었습니다. 평면과 3D에서 같은 복도를 비교하세요.','Explore simulated people and a robot on a real TalTech floor plan. Switch between plan and 3D.','タリン工科大学の図面に人とロボットの動きを設定しました。平面と3Dで同じ廊下を比べます。'],
 [
 [['진입','Entry','進入'],['벽 반대편에서만 확인할 수 있습니다','Only the camera across the wall has a view','壁の反対側からだけ見えます'],
 ['평면으로 전환하고 B를 꺼 보세요. 문이 열린 곳과 벽 뒤의 차이가 드러납니다.','Switch to plan view and turn off B. Compare the opening with the area behind the wall.','平面に切り替えてBをオフにします。開口部と壁の奥の違いを確認してください。']],
 [['겹침','Overlap','重なり'],['두 시야가 겹칠 때 위치를 대조할 수 있습니다','Two viewing angles meet at the doorway','開口部で2つの視野が重なります'],
 ['A와 B 양쪽에서 P01의 중심이 보입니다. 로봇 R01을 선택하면 같은 배치에서 낮은 물체가 어떻게 보이는지 비교할 수 있습니다.','P01 is in sight of both cameras. Select R01 to compare a lower object from these camera positions.','両方からP01の中心が見えます。ロボットR01を選び、同じ場所から背の低い対象がどう映るか比べてください。']],
 [['통과','Handoff','通過'],['복도를 지나면 필요한 카메라가 바뀝니다','Coverage shifts to the other side','廊下を進むと必要なカメラが変わります'],
 ['벽 때문에 B의 시야가 끊겨도 A는 P01을 볼 수 있습니다. 배율을 높인 다음 가시 범위가 어떻게 줄어드는지 확인하세요.','A keeps sight of P01 when the wall blocks B. Increase the zoom to see how much coverage narrows.','壁でBの視野が遮られてもAからP01が見えます。ズームを上げて視野の狭まり方を確認します。']]
 ]],
 tokyo:[
 ['시부야 횡단보도','Shibuya crossing','渋谷交差点'],
 ['사람이 몰리는 횡단보도에 배송 로봇을 놓아 보면?','What if a delivery robot entered this crowd?','人混みに配送ロボットが入ったら？'],
 ['실제 횡단보도 영상에서 사람과 버스를 추적했습니다. 3D에만 넣은 가상 로봇 R01과 동선을 비교하세요.','Compare pedestrians and a bus from the footage with R01, a simulated robot added only to the 3D scene.','実写から歩行者とバスを追跡しました。3Dにだけ加えた仮想ロボットR01の経路と比べます。'],
 [
 [['출발','Start','出発'],['영상에 없는 로봇을 같은 공간에 넣었습니다','The robot is a what-if layer','ロボットは仮想の経路です'],
 ['A는 실제 촬영본입니다. B는 영상에서 추정한 위치와 로봇을 함께 그린 가상 화면입니다. 표시 항목에서 로봇만 끌 수 있습니다.','A is the recording. B renders estimated positions and a virtual robot. Use Layers to remove the robot.','Aは実写です。Bでは映像から推定した位置とロボットを重ねています。表示項目でロボットだけを消せます。']],
 [['교차','Crossing','交差'],['두 보행자가 로봇 경로 근처를 지납니다','Two paths pass near the robot','ロボットの近くを2人が通ります'],
 ['평면에서 P16과 P68을 찾아보세요. 도로를 평평하다고 가정해 계산한 위치여서 실제로 지나갈 수 있는 폭을 판단하기에는 부족합니다.','Find P16 and P68 in plan view. These positions assume level ground and cannot establish actual clearance.','平面でP16とP68を探してください。平らな路面を仮定した位置なので、実際の通行幅は判断できません。']],
 [['혼잡','Crowd','混雑'],['사람이 겹치면 짧은 경로가 여러 개 생깁니다','Crowding can split one track into several','人が重なると軌跡が分かれることがあります'],
 ['주황색 대상을 바꿔 개별 경로가 어디서 끊기는지 보세요. 영상 속의 번호는 잠시 붙인 표식이므로 개수를 세면 실제 인원과 다를 수 있습니다.','Select another object and check where its track ends. Temporary track IDs may change, so counting IDs does not give a headcount.','対象を切り替えて軌跡がどこで終わるか確認します。番号は一時的なものです。番号の数と人数は一致しない場合があります。']]
 ]],
 parking:[
 ['주차장 상공','Parking lot','駐車場上空'],
 ['주차된 차 뒤의 움직임은 어디서 보일까요?','Which angle reveals a car behind another?','車の陰の動きはどこから見える？'],
 ['드론 영상 A와 낮은 위치에 놓은 가상 카메라 B를 비교하세요. 차 한 대도 시야를 가립니다.','Compare the real aerial view A with a lower virtual camera B. Look for the effect of one car blocking another.','上空からの実写Aと、低い位置の仮想カメラBを比べます。車同士の重なりに注目してください。'],
 [
 [['접근','Approach','接近'],['같은 차량을 두 높이에서 봅니다','One car from two heights','同じ車を異なる高さから見ます'],
 ['주황색 C04가 어디로 이동하는지 확인하세요. A의 상자는 실제 영상에서 검출한 위치입니다.','Follow C04 in orange. The box on A comes from a detection in the video.','オレンジのC04を追います。Aの枠は実写から検出した位置です。']],
 [['가림','Blocked','遮蔽'],['낮은 카메라에서는 다른 차가 앞을 가립니다','A car blocks the lower camera','低いカメラではほかの車が手前に重なります'],
 ['모형에서 C21이 B와 C04 사이에 놓입니다. B의 높이를 조금 올려 보세요. 달라진 결과는 가상 배치의 계산값입니다.','In the model, C21 is between B and C04. Raise B slightly to test how the simulated line of sight changes.','模型ではBとC04の間にC21があります。Bの高さを少し上げて見通しの変化を試せます。']],
 [['통과','Clear','通過'],['두 카메라에서 다시 보입니다','Both views open up again','両方から見えるようになります'],
 ['C04가 이동해 B 시야를 가리던 차와 멀어집니다. 아래 두 줄에서 시야가 끊긴 구간을 비교하세요.','C04 moves out from behind the other vehicle. Compare the two time strips to locate the gap.','C04が移動して手前の車から離れます。下の2本の時間軸で途切れた区間を比べてください。']]
 ]],
 custom:[
 ['가져온 지도','Imported map','読込地図'],
 ['이 구역에서 건물이 시야를 가리는 곳은 어디일까요?','Where do these buildings block the view?','建物で視界が遮られるのはどこ？'],
 ['Open City에서 가져온 거리입니다. 두 카메라의 모의 배치를 확인하고 3D로 전환해 사각지대를 살펴보세요.','Explore a local Open City export with two simulated cameras and sample routes.','Open Cityから読み込んだ街を2台の仮想カメラと模擬経路で確認できます。'],
 [
 [['배치','Setup','配置'],['먼저 내려다보세요','Start with an overhead view','上から見てみましょう'],
 ['평면에서 건물과 두 카메라 사이의 가림을 확인하세요.','Look at how buildings obstruct each lens in plan view.','平面で建物がどちらのカメラを遮っているか確認します。']],
 [['비교','Compare','比較'],['한 대씩 비교하세요','Compare the two cameras','1台ずつ比べましょう'],
 ['B를 켜고 꺼서 추가로 보이는 범위를 확인하세요.','Toggle B to see how much coverage it adds.','Bを切り替えて、視野が広がる場所を確認します。']],
 [['조정','Adjust','調整'],['회전과 확대를 시험하세요','Try panning and zooming','向きと倍率を試しましょう'],
 ['카메라 조정에서 각도를 바꾸고 현재 시점의 결과를 저장하세요.','Adjust the lens and save a snapshot of the result.','カメラの向きを変えて、結果を保存します。']]
 ]]
}
export function story(id,t){
  const [tab,title,guide,parts]=stories[id]
  return {tab:t(tab),title:t(title),guide:t(guide),parts:parts.map(([name,label,note])=>({name:t(name),label:t(label),note:t(note)}))}
}
