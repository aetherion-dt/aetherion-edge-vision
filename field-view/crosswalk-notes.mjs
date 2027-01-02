export const sourceLink='https://commons.wikimedia.org/wiki/File:Delivery_robot_of_Starship_Technologies_crossing_the_Suur-Ameerika_street_in_Tallinn_(Spring_2022).webm'
export const licence='https://geoportaal.maaruum.ee/opendata-licence'
export const filmCredit=`<a href="${sourceLink}" target="_blank" rel="noopener noreferrer">Sillerkiil · Tallinn 2022</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>`
export const landCredit=`<a href="${licence}" target="_blank" rel="noopener noreferrer">Republic of Estonia Land and Spatial Development Board · Orthophotos &amp; elevation data 2022</a>`
export function methods(w,data,gaps,match,world){
  const classes=[
    w('대응 없음','No match','対応なし'),w('자동차','Car','車'),w('트럭','Truck','トラック'),w('이륜차','Motorbike','二輪車')]
  const ms=data.median.toFixed(1),p90=data.p90.toFixed(1)
  const missed=data.frames-data.accepted
  return `<div class="line"><h2>${w('추적은 어디서 끊겼나요?','Where does tracking stop?','追跡が途切れた場所')}</h2><button id="back" aria-label="${w('비교로 돌아가기','Back to the comparison','比較に戻る')}">×</button></div>
  <h3>${w('영상에서 확인한 두 구간','Two gaps in the recorded video','実際の映像で途切れた2区間')}</h3>
  <p>${w(
    '23.6초 동안 로봇이 신호등 뒤를 지나고, 나중에는 보행자가 로봇 앞을 지납니다. 8개 장면에서 고른 외형을 비교해 '+data.frames+'장 중 '+data.accepted+'장을 추적했습니다. 주황색 구간의 점선은 일부 보이는 윤곽으로 따로 추정한 범위입니다.',
    'The robot passes behind a signal pole. A pedestrian later walks between it and the camera. Matching eight templates from this 23.6 s clip found the robot in '+data.accepted+' of '+data.frames+' frames. Dashed outlines in the gaps are separate estimates from the remaining visible edges.',
    '23.6秒の間にロボットが信号柱の裏を通り、その後、歩行者がロボットの前を通ります。この映像の8枚から選んだ外観を照合し、'+data.frames+'枚中'+data.accepted+'枚を追跡しました。点線は、一部見えている輪郭から別途推定した範囲です。')}</p>
  <table><thead><tr><th>${w('원인 후보','Obstruction','遮蔽物')}</th><th>${w('원본 프레임','Source frame','元のフレーム')}</th><th>${w('추적 공백','Gap','中断時間')}</th><th>${w('중심 가림','Ray blocked','中心が遮蔽')}</th></tr></thead>
  <tbody>${gaps.map(({start,end,frames},j)=>`<tr><td>${[w('신호등 기둥','Signal pole','信号柱'),'P06'][j]}</td><td>${world(start).source}–${world(end).source}</td><td>${(frames/25).toFixed(2)} s</td><td>${match[j]} / ${frames}</td></tr>`).join('')}</tbody></table>
  <p>${w(
    '카메라 A에서 로봇 중심을 향해 선을 그으면 추적이 끊긴 '+missed+'장 중 '+match.reduce((a,b)=>a+b,0)+'장에서 다른 물체와 먼저 만납니다. 실제 추적이 끊기는 시점과 중심이 가려지는 시점은 일치하지 않을 수 있습니다. 이 위치에 놓은 가상 B에서는 두 구간 모두 중심까지 선이 닿습니다.',
    'During the '+missed+' missed frames, a ray from A to the robot centre hits another object first in '+match.reduce((a,b)=>a+b,0)+'. Geometric obstruction and image tracking loss do not always coincide. The virtual B has a clear centre ray throughout both gaps.',
    '追跡が途切れた'+missed+'枚のうち、Aからロボットの中心へ引いた線が先に別の物体に当たるのは'+match.reduce((a,b)=>a+b,0)+'枚です。遮蔽と追跡の失敗は必ずしも同時には起きません。仮想Bからは両区間とも中心が見えます。')}</p>
  <h3>${w('같은 로봇을 일반 인식 모델에 넣어보면','What general detectors call the same robot','一般的な物体検出モデルの出力')}</h3>
  <table><thead><tr><th>${w('모델','Model','モデル')}</th>${classes.map(x=>`<th>${x}</th>`).join('')}</tr></thead>
  <tbody>${data.byClass.map((row,j)=>`<tr><td>${j?'YOLO26s':'YOLO26n'}</td>${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p>${w(
    '두 모델의 기본 분류에 배송 로봇은 없습니다. 사람·차량 등 6개 분류에서 신뢰도 0.25 이상, 비교 상자와의 겹침 비율이 0.5 이상인 결과만 셌습니다. 이 한 영상의 결과로 로봇 인식 성능을 일반화할 수 없습니다.',
    'Neither default label set contains delivery robots. Counts use six enabled classes, scores of at least 0.25 and box IoU of at least 0.50 with the reference. These are results from one clip, not an estimate of robot detection performance.',
    'どちらの標準ラベルにも配送ロボットはありません。対象は6クラスで、スコア0.25以上かつ比較枠とのIoUが0.50以上の結果を数えています。1本の映像の結果を一般化することはできません。')}</p>
  <h3>${w('실측과 추정의 경계','What the measurements cover','実測と推定の範囲')}</h3>
  <p>${w(
    '로봇 상자의 아래쪽 중앙을 직접 표시한 '+data.checks+'장과 비교했습니다. 차이는 중앙값 '+ms+'픽셀, 90백분위 '+p90+'픽셀입니다. 같은 장면 안에서의 대조이며 실제 도로 위 위치 오차를 뜻하지 않습니다. 3D에는 2022년 지면 레이저 자료와 항공 사진을 썼습니다. 이동 경로와 차체 크기, 보행자의 관절은 추정값입니다.',
    'At '+data.checks+' manual checks, the bottom centre of the robot box differed by '+ms+' px at the median and '+p90+' px at the 90th percentile. This within-clip check does not establish absolute position accuracy. 2022 elevation returns and orthophotos describe the road. Routes, actor dimensions and joints are inferred.',
    '映像上で別途確認した'+data.checks+'枚では枠の下辺中央の差が中央値'+ms+'ピクセル、90パーセンタイル'+p90+'ピクセルでした。映像内の比較で、実際の測位精度ではありません。地面には2022年のレーザー測量と航空写真を使用。経路、物体の大きさ、関節は推定です。')}</p>
  <p>${w('가시 비율은 로봇 중심을 지나는 직사각형에 77개 점을 찍고 보이는 점을 센 모의 값입니다. 화면에서 실제로 보이는 픽셀 비율이나 안전 판정은 아닙니다.',
 'The view bars count clear rays to 77 points on a vertical rectangle through the robot. They do not measure image pixels or operational safety.',
 '可視率はロボット中心を通る垂直面上の77点への視線で計算しています。実際の画素数や安全性を示すものではありません。')}</p>
  <h3 class="cut">${w('자료와 이용 조건','Sources and terms','資料と利用条件')}</h3>
  <p>${filmCredit} · ${w('일부 확대·흐림 처리, 무음, 추적 표시','Cropped, locally blurred, muted, annotated','切り抜き・一部ぼかし・消音・追跡表示')}<br>${landCredit}</p>`
}
