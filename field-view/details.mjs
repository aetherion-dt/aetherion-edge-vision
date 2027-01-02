import {atlas} from './atlas.mjs'
import {$,getData} from './film.mjs'
import {press,button} from './display.mjs'

const by=['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']
const same=['CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/']
const maps=[['© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'],['ODbL','https://opendatacommons.org/licenses/odbl/1-0/'],['OpenFreeMap','https://openfreemap.org/'],['OpenMapTiles','https://openmaptiles.org/']]
const credits={
 tallinn:['Sillerkiil · Maa- ja Ruumiamet',
   ['Sillerkiil · Tallinn 2022 · adapted','https://commons.wikimedia.org/wiki/File:Delivery_robot_of_Starship_Technologies_crossing_the_Suur-Ameerika_street_in_Tallinn_(Spring_2022).webm'],same,
   ['Republic of Estonia Land and Spatial Development Board · Orthophotos & elevation data 2022','https://geoportaal.maaruum.ee/opendata-licence']],
 atrium:['CMU · TBD Set 2',['TBDLab Admin · Set 2 v3','https://doi.org/10.1184/R1/25745987.v3'],by,
   ['Wang et al. · TBD Pedestrian Data Collection','https://arxiv.org/abs/2309.17187']],
 sion:['©swisstopo · PTZcalDB',['Gilbert Maître · PTZcalDB','https://doi.org/10.23728/b2share.1474166f2e024413a181089253d58a83'],by,
   ['©swisstopo · OGD','https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices'],
   ['SWISSIMAGE','https://www.swisstopo.admin.ch/en/orthoimage-swissimage-10'],
   ['swissBUILDINGS3D','https://www.swisstopo.admin.ch/en/landscape-model-swissbuildings3d-3-0-beta'],
   ['swissSURFACE3D','https://www.swisstopo.admin.ch/en/height-model-swisssurface3d-raster'],
   ['swissALTI3D','https://www.swisstopo.admin.ch/en/height-model-swissalti3d'],
   ['swissALTIRegio','https://www.swisstopo.admin.ch/en/height-model-swissaltiregio']],
 depot:['MEVA · Kitware / IARPA',['Kitware, Inc. & IARPA · MEVA','https://mevadata.org/'],['MUTC · 3D','https://mevadata-public-01.s3.amazonaws.com/mutc-3d-model/mutc_coarse.ply'],['KRTD','https://gitlab.kitware.com/meva/meva-data-repo/-/tree/master/metadata/camera-models'],by],
 songdo:['Songdo Traffic · © OSM',['Fonod et al. · Songdo Traffic v3','https://doi.org/10.5281/zenodo.24528900'],['Geo-trax','https://doi.org/10.1016/j.trc.2025.105205'],by,...maps],
 market:['CrowdBot v2',['Wojcikiewicz et al. · CrowdBot v2','https://zenodo.org/records/17694140'],['Qolo · 0424','https://zenodo.org/records/17719727'],['Paez-Granados et al.','https://doi.org/10.21227/ak77-d722'],by],
 corner:['NavWareSet',['J. Brayan et al. · NavWareSet','https://doi.org/10.25666/DATAUBFC-2025-05-22'],['Voxel51 · 17.mcap','https://huggingface.co/datasets/Voxel51/navwareset'],by],
 chicago:['Sea Cow · © OSM',['Sea Cow · Jane M. Byrne Interchange Traffic','https://commons.wikimedia.org/wiki/File:Jane_M._Byrne_Interchange_Traffic.webm'],same,...maps],
 campus:['TalTech · IFC',['A. Veliskaki et al. · SmartlivingEPC','https://doi.org/10.5281/zenodo.15782433'],by],
 frick:['EPFL · © OSM',['Espadaler-Clapés et al. · Frick F2','https://zenodo.org/records/15077435'],by,...maps],
 tokyo:['Basile Morin · © OSM',['Basile Morin · Shibuya Crossing','https://commons.wikimedia.org/wiki/File:Shibuya_Crossing,_Tokyo,_Japan_%28video%29.webm'],same,...maps],
 parking:['Lukas Sevcik',['Lukas Sevcik · Sc3 Parking lot','https://zenodo.org/records/10663664'],by],
 optics:['PTZcalDB',['Gilbert Maître · PTZcalDB','https://doi.org/10.23728/b2share.1474166f2e024413a181089253d58a83'],by]
}
function node(tag,text,cls=''){
  const el=document.createElement(tag)
  if(text!=null)el.textContent=text
  if(cls)el.className=cls
  return el
}
function link([name,url]){
  const item=node('a',name)
  item.href=url;item.target='_blank';item.rel='noreferrer noopener'
  return item
}
export function sources(scene,t){
  const [short,...list]=scene.id==='custom'?(scene.osm?['Open City · © OSM',...maps]:['CityJSON']):credits[scene.id]
  const links=document.createDocumentFragment()
  list.forEach((item,i)=>{if(i)links.append(' · ');links.append(link(item))})
  if(!list.length)links.append(t(['원본 모델 이용 조건 적용','Original model terms apply','元のモデルの利用条件が適用されます']))
  return {short,links,plain:list.map(item=>item.join(' ')).join(' · ')||short}
}
export function dialog(title){
  const el=$('dialogBody')
  el.replaceChildren()
  $('dialogTitle').textContent=title
  $('info').setAttribute('aria-labelledby','dialogTitle')
  if(!$('info').open)$('info').showModal()
  $('info').scrollTop=0
  return el
}
const descriptions={
 tallinn:[
 ['탈린 수르아메리카 거리에서 정차한 차량이 촬영한 23.6초입니다. 원본의 11초부터 소리를 빼고 일부를 흐리게 처리했습니다. A는 초당 10장, 추적 검토는 원본 기준 초당 25장입니다.',
 'This is 23.6 s from a stationary vehicle on Suur-Ameerika in Tallinn, starting at 11 s. Muted with local blurring. A replays 10 frames per second. The tracking audit uses all 25 original frames per second.',
 'タリンのスール・アメリカ通りで停車中の車両から撮影された映像です。11秒から23.6秒間を消音し一部をぼかしています。Aは毎秒10枚、追跡の分析は元の毎秒25枚です。'],
 ['2022년 항공 정사영상과 라이다 지면에 횡단보도와 기둥을 맞췄습니다. 현장 측량 장비로 이동체를 잰 자료는 아닙니다. 지면 높이는 1m 간격이며 수목과 건물은 단순화했습니다. 잎과 케이블은 가림 계산에서 제외합니다.',
 'We aligned the crossing and poles to 2022 orthophotos and laser returns. The one-metre ground grid and simplified structures describe the site, not surveyed actor positions. Canopies and cables are excluded from obstruction tests.',
 '2022年のオルソ画像とレーザー測量に横断歩道と柱を合わせました。地表は1m間隔で、移動体の位置は実測ではありません。構造物は簡略化し、枝葉や架線は遮蔽の計算に含めていません。'],
 ['배송 로봇 1대, 보행자 6명, 승용차 7대와 버스 2대의 일부 구간을 골랐습니다. 윤곽이 남은 21프레임은 수동 판독을 보조로 이용했습니다. 경로와 관절은 추정이며 B는 가상입니다. 거리나 충돌 위험을 판단하는 도구가 아닙니다.',
 'Selected segments cover one delivery robot, six pedestrians, seven cars and two buses. Partial silhouettes were reviewed separately in 21 missed frames. Tracks and joints are estimates. B is simulated. Do not infer clearance or collision risk.',
 '配送ロボット1台、歩行者6人、乗用車7台、バス2台の一部区間を抽出。自動追跡が途切れた21フレームでは残った輪郭を別途確認しました。軌跡と関節は推定、Bは仮想です。安全距離や衝突の判断には使えません。']
 ],
 atrium:[
 ['카네기멜런대 TBD Set 2의 10_2 구간입니다. 고정 카메라 A의 14.5초와 공개 바닥 좌표를 맞췄습니다. 화면 일부는 흐리게 처리했습니다. 전체 방문자 수를 집계한 자료가 아닙니다.',
 'Carnegie Mellon TBD Set 2, segment 10_2. Fixed camera A and published floor positions span 14.5 seconds. Parts of the picture are blurred. The tracks cover a subset of people.',
 'カーネギーメロン大学のTBD Set 2、区間10_2です。固定カメラAと床面の公開座標を14.5秒間同期し、一部をぼかしました。来場者全員の集計ではありません。'],
 ['P06의 발밑 좌표를 A에 투영해 영상 속 사람과 대조했습니다. 두 모델 모두 95회 중 95회에서 41픽셀 이내의 검출이 있었습니다. 같은 영상에서 검토한 수치이며 새 환경의 검출률은 아닙니다.',
 'Both models found a foot-box match within 41 pixels of the projected P06 label on 95 of 95 samples. This describes one recorded trajectory. It does not estimate detection rates elsewhere.',
 'P06の足元の投影位置から41画素以内に両モデルとも95回中95回の検出がありました。1本の経路での照合結果で、別の環境での検出率を示しません。'],
 ['B는 가상 로봇에 달거나 보정 자료에 있는 높은 위치에 둔 모의 카메라입니다. 실내 구조와 안내판 높이, 몸동작은 추정한 값입니다. 로봇의 움직임에 따라 사람이 비켜 가는 반응은 계산하지 않습니다.',
 'B is a virtual camera on a simulated robot or at one of two surveyed mounts. Interior fittings, sign heights and gestures are illustrative. Pedestrians never react to the robot in this replay.',
 'Bは仮想ロボット上または校正データにある2か所の高所からの模擬映像です。室内設備や案内板の高さ、身体動作は推定です。歩行者がロボットに反応する動きは含みません。']],
 depot:[
 ['미국 인디애나주 MUTC에서 2018년 3월 7일에 연출한 장면입니다. 드론과 고정 카메라 G341·G506에서 14초씩 추려 일부를 흐리게 처리했습니다. A의 작은 화면은 영상 안에서 버스를 따라가는 디지털 확대입니다.',
 'Staged at MUTC in Indiana on 7 March 2018. The UAV and fixed views G341 and G506 are 14-second excerpts with selective blurring. The small view A is a digital crop following the bus.',
 '2018年3月7日に米国インディアナ州のMUTCで撮影した演習です。ドローンと固定カメラG341・G506の14秒を抜粋し、一部をぼかしています。Aの小画面はバスを追うデジタル拡大です。'],
 ['지형과 점은 공개 3D 모델에서 추출했습니다. 촬영 당시의 승강장과 지붕, 나무는 영상을 보고 근사했습니다. 드론은 지형 기준점과 프레임 간 움직임으로 맞추고, G506은 지붕 아래에서 바닥을 향하도록 보정했습니다.',
 'Terrain and points come from the public 3D model. The platform, roof and trees are estimated from the footage. Ground references and image motion set the UAV pose. G506 was refitted under the canopy using ground projections.',
 '地形と点群は公開3Dモデルから抽出し、乗り場や屋根、木は映像から推定しました。ドローンは地形の基準点と画像の動きで合わせ、G506は地面への投影に基づき屋根の下に補正しました。'],
 ['정류장 카메라에서 발 위치와 관절을 추정했습니다. 서로 다른 세 범위에서 MediaPipe로 추정한 결과가 두 번 이상 일치한 관절을 씁니다. 이 구간에서 평균 자세는 똑바로 서 있다고 보고 3D 몸의 기울기를 한 번 보정했습니다. 길 건너 영상의 P01은 같은 지점을 다시 투영한 표시입니다. 몸통이 가려져도 다리는 일부 보일 수 있습니다.',
 'Foot placement and pose come from the platform camera, using joints supported by at least two of three MediaPipe crops. A single rotation aligns the typical standing posture in this clip with the vertical. The P01 mark across the road is reprojected. Legs can remain visible when the torso is hidden.',
 '乗り場のカメラで足元と姿勢を推定しました。3通りの切り出しのうち2つ以上でMediaPipeの結果が一致した関節を使い、区間内の標準的な立ち姿が垂直になるよう一度だけ傾きを補正しました。向かいの映像にはP01を再投影しています。胴体が隠れても脚の一部が見える場合があります。'],
 ['버스 높이를 3m로 가정해 각 영상에서 지붕 중심을 지면에 투영했습니다. 파일명 시각 기준으로 지상 영상을 약 11.3초 뒤의 프레임에 맞췄습니다. 두 추정값의 차이로 실제 위치 오차를 알 수는 없습니다.',
 'The two roof centres are projected separately assuming a 3 m bus height. The ground clips use frames about 11.3 s later than the filenames suggest. Agreement is not an absolute position measurement.',
 'バスの高さを3mと仮定し、各映像の屋根の中心を地面に投影しました。地上映像はファイル名より約11.3秒後のコマを使っています。推定値の差から絶対位置の誤差は分かりません。']],

 songdo:[
 ['2022년 10월 7일 인천 송도 교차로 B에서 촬영했습니다. 17시 44분 41.419초부터 드론 1번의 첫 301장을 세 장에 한 장씩 봅니다. 차종과 좌표는 공개된 영상 분석 기록에서 가져왔습니다.','Drone 1 above intersection B in Songdo, Incheon, 7 October 2022. Every third frame of the first 301 is shown, starting at 17:44:41.419 on the drone clock. Vehicle positions and classes come from the published video analysis.','2022年10月7日、仁川・松島の交差点Bでドローン1が撮影しました。機体時刻17時44分41.419秒から301枚を3枚ごとに表示します。車種と位置は公開の映像解析記録に基づきます。'],
 ['보행자는 원본을 보고 구간별로 표시했습니다. 가려진 동안에는 위치를 추정하지 않습니다. R01 경로와 카메라 B는 모의 실험이고 가로수의 높이와 모양은 추정값입니다.','Pedestrians are marked from the footage with a gap at the tree. R01 and camera B are simulated. Crown height and shape are approximate.','映像から歩行者の区間を記録し、木で隠れた間の位置は補っていません。R01とカメラBは仮想で、樹冠の高さと形は推定です。'],
 ['드론의 시야는 지면 좌표와 영상 특징점을 이용해 복원했습니다. 건물은 현재 지도에 기반해 촬영 당시와 다를 수 있습니다. 차량 속도는 영상에서 계산한 값입니다.','Camera motion is fitted from the ground footprint and image features. Buildings from a later map may differ from the recording. Speeds are estimated from video.','地面座標と映像の特徴点からカメラの動きを復元しました。建物は撮影当時と異なる場合があります。速度は映像からの推定です。']],

 market:[
 ['스위스 로잔 시장에서 Qolo가 기록한 얼굴 흐림 처리 영상과 깊이 지도, 앞뒤 라이다, 로봇의 위치와 방향을 맞췄습니다. 정면 카메라 A는 장비의 렌즈 정보와 자세를 사용합니다. 주변 건물 모양과 회전형 B는 예시입니다.',
  'Face-obscured footage, depth, front and rear laser returns, and Qolo poses come from a market in Lausanne. A uses the recorded camera intrinsics and mount. Façade details and the rotating camera B are illustrative.',
  'ローザンヌの市場を移動したQoloの映像（顔はぼかし済み）、奥行き、前後のLiDAR、位置と向きを合わせました。Aは記録された内部パラメータと取付位置を使用しています。建物の外観と旋回カメラBは仮想です。'],
 ['보행자 표시는 공개 데이터의 추정 경로를 투영한 결과입니다. 영상만으로 사람을 식별하지 않습니다. 몸을 단순한 입체로 가정해 사람끼리 가리는 구간도 계산합니다. 추정 경로가 끊기거나 겹칠 수 있어 실제 인원수로 쓸 수 없습니다.',
  'Pedestrian marks project published track estimates. No identification is performed. Body proxies can block other people’s sight lines in this study. Track loss and overlapping proposals preclude a headcount.',
  '歩行者のマークは公開された推定軌跡を投影したものです。個人の識別は行いません。人体を単純な立体で近似し、人どうしの遮蔽も計算します。軌跡の途切れや重複があり、実人数は分かりません。'],
 ['재생 시각과 촬영 시각이 118ms보다 멀면 영상을 비웁니다. 거리 측정은 같은 시각의 영상과 깊이값만 씁니다. 색은 카메라 정면 방향의 깊이이고 보행자 중심까지의 거리와 다를 수 있습니다.',
  'An RGB frame more than 118 ms away is left blank. The depth tool uses only paired colour and depth frames. Colour indicates forward depth to a surface, which may differ from the distance to a track centre.',
  '撮影時刻が再生時刻から118 msを超えて離れると、映像を空欄にします。奥行き画面では対応する映像と深度のみを使います。色は表面までの光軸方向の奥行きで、歩行者の中心までの距離とは異なります。']
 ],
 corner:[
 ['로봇의 위치 기록과 사람이 표시된 경로를 10Hz로 맞췄습니다. 두 촬영본은 NavWareSet 17번 구간에서 가져온 6초입니다. 크기를 줄이고 일부 얼굴을 흐리게 했습니다. 벽과 장비는 지도·거리 측정점·사진을 참고해 단순화했습니다.',
  'The two six-second recordings are from NavWareSet run 17. Robot poses and pedestrian labels were aligned at 10 Hz. Images were resized and some faces softened. Map, range returns and photos inform the simplified geometry.',
  'NavWareSetの走行17から6秒間を抜き出し、ロボットの位置と人の注釈を10 Hzで揃えました。画像は縮小し、一部の顔をぼかしています。地図、測距点、写真から壁や設備を簡略化しました。'],
 ['두 카메라의 로그 시각 차이는 중앙값 10.5ms, 최대 19.4ms입니다. 위치 기록과 카메라 사이의 차이는 중앙값 21.3ms입니다. 노출 시각은 확인할 수 없습니다. 약 0.126초 보정 후 같은 장면의 발 위치 18점으로 고정 카메라를 맞췄고, 따로 둔 17점에서 투영 오차 중앙값은 3.81px, 90백분위수는 10.28px입니다. 원본 1280×720 기준입니다.',
  'The two camera logs differ by 10.5 ms at the median, 19.4 ms at most. The median pose-to-camera log difference is 21.3 ms. Exposure timing is unknown. After an empirical 0.126 s correction, 18 ground contacts were used to fit the fixed view. On 17 separate points in the same clip the pixel error was 3.81 median and 10.28 at p90, at 1280 × 720.',
  '2台の記録時刻の差は中央値10.5 ms、最大19.4 msです。位置とカメラの記録時刻の差は中央値21.3 msです。露光時刻は不明です。約0.126秒を補正し、足元18点で固定カメラを調整しました。同じ映像で別に取った17点の投影誤差は中央値3.81 px、90パーセンタイル10.28 pxです。元画像は1280×720です。']
 ],
 chicago:[
 ['드론 영상 약 12초를 무음으로 잘라 축소했습니다. COLMAP으로 63개 시점과 6,478개 공간 특징점을 복원했습니다. 평균 재투영 오차 0.597px은 장면 내부 정합도이며, 실제 위치나 고도 오차는 알 수 없습니다.',
 'A silent, resized 12-second excerpt. COLMAP recovered 63 poses and 6,478 sparse points. Mean reprojection error of 0.597 px measures internal image fit. Absolute position and altitude errors are unknown.',
 '約12秒の無音映像を切り出し、縮小しました。COLMAPで63視点、6,478点を復元しました。平均再投影誤差0.597 pxは画像間の整合性で、実際の位置や標高の誤差は不明です。'],
 ['원본에 표시한 차 4대의 위치를 명암으로 보정한 뒤 도로에 맞췄습니다. 촬영 경로는 25개 시점을 보간했습니다. 도로 높이는 지도상의 층 관계에서 추정했습니다. B는 가상 카메라입니다. 자동 재식별은 수행하지 않았습니다.',
 'Four vehicle paths use manual image marks refined with local contrast, then constrained to the roads. The flight path interpolates 25 poses. Deck heights approximate map layers. B is virtual. No automatic re-identification is performed.',
 '車4台の目印を手動で付け、明暗で補正して道路に合わせました。カメラは25視点を補間しています。高架の高さは地図の上下関係からの推定です。Bは仮想で、再識別は行っていません。']
 ],
 frick:[
 ['프리크 회전교차로의 드론 실측 경로 D1_AM7_F2.csv에서 10시 33분 34초부터 20초를 골랐습니다. 차량 15대의 위치 표본 5,691개를 정리해 10Hz로 재생합니다. 두 카메라 모두 재구성한 시점입니다.',
  'From D1_AM7_F2.csv, 20 seconds starting at 10:33:34. The 5,691 drone-measured positions of 15 vehicles were smoothed and resampled at 10 Hz. Both camera views are rendered.',
  'D1_AM7_F2.csvの10時33分34秒から20秒間です。ドローンで計測した15台、5,691点の位置を平滑化し、10 Hzで再生します。両方の映像は仮想視点です。']
 ],
 tokyo:[
 ['시부야 교차로 영상 1.4~6.1초를 축소해 사용했습니다. 영상에서 검출한 상자 하단을 평면에 투영한 뒤 짧은 구간을 연결했습니다. 가림으로 한 사람에게 여러 번호가 붙을 수 있습니다. R01과 B는 가상입니다.',
 'Resized Shibuya clip from 1.4 to 6.1 s. The lower edges of detection boxes were projected onto a plane and linked over short intervals. Occlusion can split a person across IDs. R01 and B are simulated.',
 '渋谷交差点の映像から1.4〜6.1秒を縮小して使いました。検出枠の下部を平面に投影し、短い区間をつなぎました。遮蔽によって1人に複数の番号が付く場合があります。R01とBは仮想です。']
 ],
 parking:[
 ['정지 비행 중 촬영한 Sc3에서 약 8초를 추출해 축소했습니다. 차의 위치와 건물 경계, 카메라 높이는 영상에 맞춰 추정했습니다. B는 가상 배치입니다. 실제 주차장의 측량 자료는 없습니다.',
 'About eight seconds resized from Sc3, filmed by a hovering drone. Vehicle paths, building edges and camera height are estimates from the footage. B is virtual. No site survey is available.',
 'ホバリング中に撮影されたSc3から約8秒を切り出して縮小しました。車の位置、建物の輪郭、カメラの高さは映像からの推定です。Bは仮想で、測量資料は使っていません。']
 ],
 custom:[
 ['Open City에서 저장한 지도를 이 브라우저 안에서 읽었습니다. 건물 높이와 도로 폭은 근삿값일 수 있습니다. 사람·차량·로봇은 지도에서 빈 구간을 골라 배치한 예시입니다. 실제 보행로와 통행 허용 여부는 확인하지 않았습니다.',
 'The Open City map was read locally. Building heights and road widths may be estimates. People, vehicles and robots follow synthetic paths along unobstructed segments. These are not verified lanes or sidewalks.',
 'Open Cityの地図をこのブラウザ内で読み込みました。建物の高さや道路幅は概算の場合があります。人・車・ロボットは空いている区間の模擬経路を通ります。実際の車線や歩道は検証していません。']
 ]
}
import {storeyName} from './storeys.mjs'
export function explain(s,t){
  const el=dialog(t('limits'))
  const h=key=>el.append(node('h3',t(key))),p=key=>el.append(node('p',t(key)))
  h(['영상과 도면','Recording and model','映像と図面'])
  if(s.id==='campus'){
    el.append(node('p',t([
     '탈린공대 {0} BIM에서 실 {1}개와 문 {2}곳을 추출했습니다. 벽과 문의 높이는 단순화했습니다. 사람 3명과 로봇 1대의 이동과 두 카메라의 위치 및 회전은 모의 실험입니다.',
     '{0} of the TalTech IFC includes {1} room boundaries and {2} doorways. Heights are schematic. The three pedestrians, the robot and both camera setups are simulated.',
     'タリン工科大学{0}のIFCから{1}室と{2}か所の開口を抽出し、高さは簡略化しました。3人とロボット1台の動き、カメラの設置と向きはシミュレーションです。'
    ],storeyName(s.level,t),s.rooms.length,s.doors.length)))
    p(['처음에 보이는 비율은 복도 주변 구역 기준입니다. 층 전체로 바꾸면 바닥 전체를 다시 계산합니다. 문은 열린 상태로 가정합니다.',
     'The initial coverage figure applies to the corridor area. Switching to the whole floor recalculates it on the complete slab. Doorways are open.',
     '最初の割合は廊下周辺だけを対象にした値です。フロア全体に切り替えると床全体で再計算します。扉は開いていると仮定します。'])
  }else for(const row of descriptions[s.id])p(row)
  if(s.id==='custom')p('sliceNote')
  if(s.id==='corner'){
    h(['움직임을 읽는 방법','Reading body motion','姿勢の読み方'])
    p(['고정 카메라에 잡힌 세 사람의 영상에서 MediaPipe Pose Landmarker로 관절을 추정했습니다. 한 사람을 네 가지 범위로 잘라 결과가 둘 이상 일치하고 가시도 기준을 넘은 관절만 사용합니다. P03의 61개 표본 중 57개가 몸통 기준을 통과했고 그중 31개에서 주요 12개 관절을 모두 표시했습니다.',
      'We used MediaPipe Pose Landmarker on three people in the fixed recording. Only joints supported by at least two of four crops and passing visibility checks are retained. For P03, 57 of 61 samples passed the torso gate. All 12 primary joints were retained in 31 samples.',
      '固定映像の3人にMediaPipe Pose Landmarkerを使いました。4通りの切り出しのうち2つ以上で一致し、可視性の基準を超えた関節を使います。P03は61コマ中57コマで体幹の条件を満たし、31コマで主要12関節を表示できました。'])
    p(['동작은 한 시점에서 추정했기 때문에 관절의 실제 깊이는 알 수 없습니다. 회색 부분은 기본 동작입니다. 위치 기록은 자세 추정과 별도로 유지합니다.',
      'Single-view pose depth is estimated. Grey segments use a generic animation. The original position track is independent of the joint estimates.',
      '単眼映像からの奥行きは推定です。灰色部分には基本動作を使用します。位置の記録は関節推定とは別に保持します。'])
  }
  el.append(sources(s,t).links)
  h(['시야와 사각지대','Coverage and blind spots','視野と死角'])
  p(['카메라의 방향·화각·거리 안에 들어와도 벽·도로·차량·로봇에 막히면 가림으로 표시합니다. 사람에 의한 가림은 계산하지 않습니다. 시야 안에 있어도 탐지에 실패하거나, 일부만 보여도 검출될 수 있습니다.',
 'We test orientation, field of view, range and obstruction by walls, roads, vehicles and robots. Pedestrians do not act as occluders. Detection can fail in clear view or succeed on a partial figure.',
 '向き、画角、距離、壁・道路・車両・ロボットによる遮蔽を計算します。人同士の遮蔽は含みません。視野内でも検出に失敗したり、一部が見えるだけで検出したりする場合があります。'])
  p(s.decks?['가시율은 각 도로 중심선 위 1.05m의 표본 중 보이는 비율입니다. 도로마다 높이를 구분합니다.','Coverage is the share of visible samples 1.05 m above individual road centre lines at their own deck heights.','道路ごとの高さを使い、中心線から1.05 m上の点で見通せる割合を示します。']:
    ['바닥의 표본점에서 1.05m 위까지 시야가 닿는 비율을 계산합니다. 화면에 잡히지 않는 구역도 분모에 포함합니다. B의 추가분은 A에서 가려지거나 시야 밖이던 지점입니다.',
     'Coverage counts samples 1.05 m above the site surface, including out-of-frame points in the denominator. The gain from B counts only samples missed by A.',
     '床面から1.05 mの高さの点を使い、画面の外も分母に含めます。Bの増加分はAから見えなかった点だけです。'])
  p(['시간 막대의 초록·파랑은 대상 중심이 보이는 시간, 주황 빗금은 가림, 회색은 시야 밖입니다. 연한 빗금은 미확인 구간입니다. 차량 번호와 사람의 신원은 사용하지 않습니다.',
     'On the time strips, teal and blue show line of sight to the centre. Orange hatching means blocked, grey means outside and faint hatching indicates an unconfirmed interval. No identity or plate data are used.',
     '時間軸で緑と青は対象の中心が見える時間、オレンジの斜線は遮蔽、灰色は視野外です。薄い斜線は未確認区間です。個人情報やナンバーによる識別は行いません。'])
  el.append(node('p',t(['기록을 재생하고 가상 배치를 계산합니다. 현장 실시간 연결, 통행 안전 판정, 기기 제어 기능은 없습니다.','Replay and placement simulation only. No live feed, safety decisions or device control.','記録の再生と配置の試算です。実時間の接続、安全判定、機器の制御は行いません。']),'notice'))
  h(['조작법','Controls','操作'])
  p('canvasLabel')
  p(['빈 화면을 누르면 영상이 확대됩니다. 대상의 표식을 누르면 해당 경로가 선택됩니다. 재생 막대에서 좌우 방향키로 한 프레임씩 이동할 수 있습니다.',
     'Select a mark to follow its track. Tap elsewhere on a feed to enlarge it. Left and right arrows step through samples on the time slider.',
     '印を押すと軌跡が選択されます。映像のほかの部分を押すと拡大します。時間軸では左右キーでコマ送りができます。'])
}

export function filePicker(t,accept,places){
  const el=dialog(t(places?'locations':'upload'))
  if(places){
    const list=node('div')
    list.append(node('p',t('loading')))
    el.append(list,node('h3',t('upload')))
    places.data().then(data=>{
      if(!list.isConnected)return
      list.replaceChildren()
      atlas(list,data,t,(key,site)=>{
        $('info').close()
        places.pick(key,site)
      },places.current)
      const compare=node('button',t(['탈린공대 4개 층의 시야와 카메라 각도 비교 →','Compare camera angles across four TalTech levels →','タリン工科大学の4フロアで視野を比較 →']),'compareFloors')
      compare.id='compareFloors'
      compare.onclick=()=>{$('info').close();places.compare()}
      list.querySelectorAll('h3')[1].after(compare)
      const at=node('div','','attribution')
      at.append(sources({id:'custom',osm:true},t).links,' · ',sources({id:'campus'},t).links)
      list.append(at)
    }).catch(()=>{list.textContent=t('error')})
  }
  el.append(node('p',t(['Open City에서 구역과 건물을 고른 뒤 카메라 시야 분석용 지도를 저장하고 그 JSON 파일을 여세요. 브라우저 안에서만 처리합니다.',
 'Select an area and building in Open City. Export the camera coverage map, then open that JSON here. The file is processed in your browser.',
 'Open Cityで地区と建物を選び、カメラ視野分析用の地図を書き出します。そのJSONを開いてください。ブラウザ内だけで処理します。'])))
  const input=node('input'),notice=node('p','','notice')
  input.type='file';input.accept='application/json,.json'
  input.setAttribute('aria-label',t('upload'));notice.role='status'
  input.onchange=async()=>{
    const file=input.files[0]
    if(!file)return
    try {
      if(file.size>2000000)throw Error('size')
      const raw=await file.text()
      if(!input.isConnected||!$('info').open)return
      accept(raw);$('info').close()
    }catch{
      notice.textContent=t(['지도를 읽을 수 없습니다. open-city.sight/1 형식의 2MB 이하 지도인지 확인해 주세요.','Cannot read the map. Use an open-city.sight/1 file of 2 MB or less.','地図を読み込めません。2 MB以下のopen-city.sight/1形式をご利用ください。'])
      input.value=''
    }
  }
  el.append(input,notice)
}
function actions(el,items,draw,initial=0){
  const row=node('div',null,'choices'),body=node('div')
  const select=index=>{
    for(const [i,b] of [...row.children].entries())press(b,i===index)
    body.replaceChildren()
    draw(body,index)
  }
  items.forEach((item,i)=>{
    const b=node('button',item)
    b.onclick=()=>select(i)
    row.append(b)
  })
  el.append(row,body);select(initial)
}
function picture(parent,src,w,h,caption,paint){
  const fig=node('figure')
  const canvas=node('canvas')
  canvas.width=w;canvas.height=h
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',caption)
  const image=new Image()
  image.onload=()=>{
    const c=canvas.getContext('2d')
    if(!paint)c.drawImage(image,0,0,w,h)
    else paint(c,image)
  }
  image.src=src
  fig.append(canvas,node('figcaption',caption))
  parent.append(fig)
}
export async function calibration(t,options){
  const el=dialog(t('optics'))
  const loading=node('p',t('loading'))
  el.append(loading)
  let raw
  try{raw=await getData('optics')}catch{loading.textContent=t('error');return}
  if(!loading.isConnected)return
  loading.remove()
  el.append(node('p',t(['실제 회전식 카메라로 같은 장소를 촬영했습니다. 주황색 테두리는 두 번째 사진이 첫 번째 사진에서 차지하는 범위입니다.',
    'These photographs come from one physical PTZ camera. The orange outline maps the second image onto the first.',
    '実際のPTZカメラで同じ場所を撮影しました。オレンジの枠は2枚目に写る範囲を1枚目に重ねたものです。'])))
  const choices=[
    ['정면 확대','Zoom forward','正面ズーム'],['옆쪽 확대','Zoom to one side','横方向ズーム'],
    ['좌우 45°','Pan 45°','左右45°'],['상하 22.5°','Tilt 22.5°','上下22.5°'],
    ['회전 + 확대','Pan + zoom','旋回＋ズーム']
  ].map(q=>t(q))
  actions(el,choices,(box,i)=>{
    const k=[0,2,3,4,1][i],r=raw.pairs[k]
    const [a,b]=[r.fromId,r.toId].map(id=>raw.images.find(img=>img.id===id))
    const panel=node('div',null,'side-by-side')
    const name=row=>t('pan')+' '+row.angle+'° · '+t('tilt')+' '+row.pitch+'°'
    picture(panel,a.photo,960,540,name(a),(ctx,img)=>{
      ctx.drawImage(img,0,0,960,540)
      ctx.fillStyle='rgba(13,26,41,.47)'
      ctx.beginPath();ctx.rect(0,0,960,540)
      const draw=()=>{r.outline.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x/2,y/2));ctx.closePath()}
      draw();ctx.fill('evenodd')
      ctx.beginPath();draw();ctx.strokeStyle='#ffb750';ctx.lineWidth=6;ctx.stroke()
    })
    picture(panel,b.photo,960,540,name(b))
    box.append(panel)
    if(i<2)box.append(node('h3',t(['중심부 확대율 {0}배','Central scale {0}×','中心部の倍率 {0}倍'],r.zoom.toFixed(3))))
    box.append(node('p',t(['특징점 {0}쌍 중 {1}쌍이 정합에 쓰였습니다. 이 점들의 오차 중앙값은 원본에서 {2}px입니다.',
     '{1} of {0} feature pairs fit the homography. Median inlier error was {2} px at source resolution.',
     '特徴点{0}組のうち{1}組が対応しました。対応点の誤差の中央値は元画像で{2}pxです。'],r.pairs,r.n,r.err)))
  })
  const stats=raw.calibration.summary
  if(options){
    const studies=options.evaluate(raw.calibration)
    el.append(node('h3',t(['이 화각으로 카메라 B를 바꿔 보면?','What if B used this field of view?','Bの画角を変えると？'])))
    const controls=node('div',null,'lenses')
    for(const [i,value]of studies.entries()){
      if(!value?.enabled)continue
      const btn=node('button')
      const label=i?t(['망원','Telephoto','望遠']):t(['광각','Wide angle','広角'])
      btn.append(node('strong',label+' · '+value.angle.toFixed(1)+'°'))
      if(value.total)btn.append(node('span',t('two')+' · '+(100*value.visible/value.total).toFixed(1)+'%'))
      btn.append(node('span',t(['B에 적용 →','Apply to B →','Bに適用 →'])))
      btn.dataset.lens=i?'narrow':'wide'
      btn.onclick=()=>{$('info').close();options.change(value.options)}
      controls.append(btn)
    }
    el.append(controls,node('p',t([
      '현재 시점에서 A와 B가 함께 확보하는 범위입니다. 사진에서 추정한 수평 화각만 가상 카메라에 적용합니다.',
      'Each percentage covers the union of A and B at this instant. Only the equivalent horizontal field of view is transferred to the virtual camera.',
      '今の時点でAかBのどちらかに映る割合です。画像から推定した水平画角のみを仮想カメラに移します。'
    ]),'small-print'))
  }
  const verification=node('details',null,'ptz-details')
  verification.append(node('summary',t(['다른 방향에서 촬영한 사진 6장으로 검증','Check against six other photographs','別の方向で撮った6枚で検証'])))
  const pair=node('div',null,'side-by-side')
  for(const image of raw.check.filter(p=>p.photo)){
    const label=image.zoomCode===1?0:1
    const h=2*Math.atan(960/raw.calibration.focal[label])*180/Math.PI
    picture(pair,image.photo,640,360,t('pan')+' '+image.angle+'° · '+h.toFixed(1)+'°')
  }
  verification.append(pair,node('p',t([
   '같은 카메라로 다른 방향을 촬영한 사진 6장에서 대응점 {0}쌍을 대조했습니다. 두 번째 사진에 투영한 위치의 오차는 중앙값 {1}px, 90백분위수 {2}px입니다. 원본 해상도는 1920×1080입니다.',
   'On six separate photos from the same head, {0} matched points were projected onto their paired photographs. Median residual {1} px, 90th percentile {2} px at 1920 × 1080.',
   '同じカメラで向きを変えて撮影した別の6枚から、対応点{0}組を照合しました。1920×1080の画像で再投影誤差の中央値は{1}px、90パーセンタイルは{2}pxです。'
  ],stats.n,stats.med.toFixed(2),stats.p90.toFixed(2))))
  el.append(verification)
  el.append(node('p',t(['PTZcalDB의 사진 6장으로 렌즈를 추정하고 6장으로 검증했습니다. 위쪽 사진 비교의 윤곽선과 중심부 확대율은 두 사진 사이의 투영 변환으로 계산했습니다.',
    'Six PTZcalDB images were used for lens fitting and six more for validation. The outline and centre scale above use a separate pairwise homography.',
    'PTZcalDBの写真6枚からレンズ特性を推定し、別の6枚で検証しました。上部の輪郭と中心倍率は画像ペア間の射影変換から算出しています。'])),sources({id:'optics'},t).links)
}
export function detectors(s,t,show){
  const el=dialog(t('checkModel'))
  const frames=s.timeline,names=['YOLO26n','YOLO11n']
  const count=names.map((_,i)=>frames.filter(row=>row.fixed.P03[4+i]).length)
  const diff=frames.flatMap((row,i)=>!!row.fixed.P03[4]===!!row.fixed.P03[5]?[]:[i])
  el.append(node('p',t(['고정 카메라의 같은 61장에 두 모델을 적용했습니다. P03의 발 위치를 기준으로 탐지 결과가 달랐던 시점을 골라 보세요.',
   'We ran both detectors on the same 61 fixed-camera frames. Choose a time when their matches near P03’s feet differed.',
   '固定カメラの同じ61コマに2つのモデルを適用しました。P03の足元との照合結果が異なる時刻を選んでください。'])))
  actions(el,diff.map(k=>(k*.1).toFixed(1)+t('seconds')),(box,i)=>{
    const now=diff[i],r=frames[now].fixed.P03
    const grid=node('div',null,'side-by-side')
    names.forEach((name,j)=>{
      const hit=r[4+j]
      picture(grid,s.clip.B[now],480,416,name+' · '+t(hit?'matched':'noHit'),(c,img)=>{
        const factor=img.naturalWidth/1280
        const ox=r[0]-150,oy=r[1]-206
        c.drawImage(img,ox*factor,oy*factor,300*factor,260*factor,0,0,480,416)
        if(hit){
          c.strokeStyle='#ffb443';c.lineWidth=4
          c.strokeRect((hit[0]-ox)*1.6,(hit[1]-oy)*1.6,(hit[2]-hit[0])*1.6,(hit[3]-hit[1])*1.6)
        }
        c.beginPath();c.arc(240,206*1.6,9,0,Math.PI*2)
        c.fillStyle='#70ffe8';c.fill();c.strokeStyle='#12363f';c.lineWidth=3;c.stroke()
      })
    })
    const go=node('button',null,'go')
    button(go,'forward',t(['이 시점으로 이동','See this frame','この場面へ']))
    go.onclick=()=>{$('info').close();show(now/10)}
    box.append(grid,node('h3',names[0]+'　'+count[0]+'/61　 ·　 '+names[1]+'　'+count[1]+'/61'),go)
  })
  el.append(node('p',t(['하늘색 점은 P03의 발 위치를 투영한 값입니다. 신뢰도 0.18 이상인 사람 상자의 하단 중심이 이 점과 원본에서 35px 미만이면 일치로 셌습니다. 한 장면의 한 사람에 대한 비교라 전체 탐지 정확도를 뜻하지 않습니다.',
   'The cyan point is the projected foot location for P03. We counted person boxes with confidence ≥ 0.18 and bottom centre less than 35 original pixels away. This concerns one person in one clip and cannot measure overall detector accuracy.',
   '水色の点はP03の足元の投影です。信頼度0.18以上の人物枠で、下辺の中心が元画像で35 px未満なら一致としました。1場面の1人だけの比較であり、全体の検出精度は示しません。'])))
  el.append(sources(s,t).links)
}
